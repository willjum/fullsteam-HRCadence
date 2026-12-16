// Offline. Run node scripts/test-review-queue.mjs from the checkout root.
// Bundle the frontend rules directly so these checks exercise the same logic as Overview.
import assert from "node:assert/strict";
import { buildSync } from "esbuild";

const { outputFiles } = buildSync({
  entryPoints: ["src/rework/queue.ts"], platform: "node", bundle: true, format: "esm", write: false,
});
const { bucketize, legacyPending, businessDaysSince, reviewTicket } =
  await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"));

const now = Date.parse("2026-12-14T20:00:00Z");
const ago = hours => new Date(now - hours * 3_600_000).toISOString();
const me = { role: "hr", email: "reviewer@example.invalid", territories: ["Test"] };
const report = (id, edits = {}) => ({
  id, territory: "Test", type: "monthly_update", submittedBy: "sender@example.invalid",
  submitterName: "Manager", status: "pending", notes: [], createdAt: ago(2), updatedAt: ago(2),
  urgent: false, ...edits,
});
const event = (eventType, hours, edits = {}) => ({ eventType, createdAt: ago(hours), ...edits });
const echo = event("email_sent", 1);
const question = event("status_change", 3);
const response = event("note", 2, { bySubmitter: true });
const internal = event("note", 1, { bySubmitter: false, author: "Manager" });
const imported = { imported: true, createdAt: ago(300) };
const records = [
  report("new", { notes: [echo] }),
  report("urgent", { type: "urgent_flag" }),
  report("overdue", { createdAt: ago(126) }),
  report("inProgress", { status: "in_review", updatedAt: ago(500), createdAt: ago(550) }),
  report("waiting", { status: "follow_up", notes: [question, echo] }),
  report("urgentWaiting", { status: "follow_up", urgent: true, notes: [question, echo] }),
  report("reply", { status: "follow_up", notes: [question, response, internal, echo] }),
  report("oldFormat", { notes: [event("note", 1, { author: "Manager" }), echo] }),
  report("finished", { status: "resolved", notes: [question, echo] }),
  report("expired", { status: "resolved", notes: [event("status_change", 168), internal] }),
  report("legacy", imported),
  report("legacyUrgent", { ...imported, urgent: true }),
  report("legacyReply", { ...imported, notes: [response, echo] }),
  report("legacyHistory", { ...imported, status: "resolved" }),
  report("legacyResolvedHere", { ...imported, status: "resolved", notes: [event("status_change", 2)] }),
  report("own", { submittedBy: me.email, urgent: true }),
  report("unassigned", { territory: "Other" }),
];
const lists = bucketize(records, me, now);
const ids = tickets => tickets.map(t => t.item.id);
assert.deepEqual(ids(lists.review), ["legacyUrgent", "urgent", "overdue", "oldFormat", "legacyReply", "reply", "new", "inProgress"]);
assert.deepEqual(ids(lists.waiting), ["urgentWaiting", "waiting"]);
assert.deepEqual(ids(lists.resolved), ["legacyResolvedHere", "finished"]);
assert.deepEqual(legacyPending(me, records).map(s => s.id), ["legacy"]);
assert.equal(lists.review.find(t => t.item.id === "new").state, "new");
assert.equal(lists.review.find(t => t.item.id === "reply").at, response.createdAt);
assert.equal(lists.waiting[0].at, question.createdAt);
assert.equal(lists.resolved[0].at, ago(2));

for (const role of ["admin", "executive", "hr", "submitter"]) {
  const viewer = { ...me, role };
  const live = ids(Object.values(bucketize(records, viewer, now)).flat());
  assert(!live.includes("own"), "Cannot review own submissions");
  assert.equal(live.includes("unassigned"), role === "admin" || role === "executive");
  assert.equal(new Set(live).size, live.length);
  if (role === "submitter") assert.equal(live.length + legacyPending(viewer, records).length, 0);
}
assert.equal(reviewTicket(report("sameName", { notes: [internal] }), now).state, "pending");
assert.equal(reviewTicket(report("reasked", { status: "follow_up", notes: [response, question, echo] }), now).state, "waiting");

// Friday night Pacific through Monday/Tuesday, including both DST transitions.
for (const [filed, monday, tuesday] of [
  ["2026-03-07T07:30:00Z", "2026-03-09T07:00:00Z", "2026-03-10T07:00:00Z"],
  ["2026-10-31T06:30:00Z", "2026-11-02T08:00:00Z", "2026-11-03T08:00:00Z"],
]) {
  assert.equal(businessDaysSince(filed, Date.parse(monday)), 1);
  assert.equal(businessDaysSince(filed, Date.parse(tuesday) - 1), 1);
  assert.equal(businessDaysSince(filed, Date.parse(tuesday)), 2);
}
console.log("PASS · review priority, ownership, resolution timing and import separation");
