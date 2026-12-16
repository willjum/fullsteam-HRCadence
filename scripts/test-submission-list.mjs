// Offline checks against the same list model used by the reviewer preview.
import assert from "node:assert/strict";
import { buildSync } from "esbuild";

const { outputFiles } = buildSync({
  entryPoints: ["src/rework/submissionList.ts"], platform: "node", bundle: true, format: "esm", write: false,
});
const { defaults, entriesFor, inScope, listResults, listTab, ticketPosition } =
  await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"));

const now = Date.parse("2026-12-14T20:00:00Z");
const me = { email: "test@example.invalid", role: "hr", territories: ["South", "North"] };
const ago = h => new Date(now - h * 3600000).toISOString();
const reply = { eventType: "note", author: "Mártin Lee", bySubmitter: true, createdAt: ago(1) };
const echo = { eventType: "email_sent", createdAt: ago(0) };
const report = (id, fields) => ({
  id, territory: "South", type: "monthly_update", submitterName: "Mártin Lee",
  submittedBy: "sample@example.invalid", status: "pending", reportingMonth: "2026-12",
  urgent: false, createdAt: ago(2), updatedAt: ago(0), notes: [], ...fields,
});
const items = [
  report("new", { notes: [echo] }),
  report("reply", { territory: "North", status: "follow_up", reportingMonth: "2026-11",
    createdAt: "2026-12-01T07:59:59Z", notes: [reply, echo] }),
  report("waiting", { status: "follow_up", createdAt: ago(4), urgent: true, notes: [echo] }),
  report("historic", { imported: true, createdAt: ago(9), flags: { protectedLeave: true, exitInterview: true, secret: true } }),
  report("oldFlag", { type: "urgent_flag", imported: true, createdAt: ago(8) }),
  report("done", { type: "urgent_flag", status: "resolved", createdAt: ago(10),
    notes: [{ eventType: "status_change", createdAt: ago(5) }, echo] }),
  report("overdue", { createdAt: ago(240), flags: { supportNeeded: true } }),
  report("review", { status: "in_review", createdAt: ago(6), notes: [{ ...reply, bySubmitter: false, createdAt: ago(3) }] }),
  report("own", { submittedBy: me.email, status: "follow_up" }),
  report("outside", { territory: "West" }),
];
const entries = entriesFor(items, me, now);
const reviewed = entries.filter(r => inScope(r, me, "review"));
const ids = (changes = {}, rows = reviewed) => listResults(rows, { ...defaults, ...changes }).map(r => r.item.id);
assert.deepEqual(ids(), ["reply", "new", "review", "waiting", "done", "oldFlag", "historic", "overdue"]);
assert.deepEqual(ids({ lookup: "LEE Martin nor" }), ["reply"]);
assert.deepEqual(ids({ lookup: "  north " }), ["reply"]);
assert.deepEqual(ids({ territoryFilter: "North", monthFilter: "2026-11" }), ["reply"]);
assert.deepEqual(ids({ monthFilter: "2026-12", territoryFilter: "North" }), []);
assert.deepEqual(ids({ from: "2026-11-30", to: "2026-11-30" }), ["reply"]);
assert.deepEqual(ids({ from: "2026-12-01" }).includes("reply"), false);
assert.deepEqual(ids({ statusFilter: "pending" }), ["new", "overdue"]);
assert.deepEqual(ids({ statusFilter: "new" }), ["new"]);
assert.deepEqual(ids({ statusFilter: "overdue" }), ["overdue"]);
assert.deepEqual(ids({ statusFilter: "waiting" }), ["waiting"]);
assert.deepEqual(ids({ statusFilter: "replied" }), ["reply"]);
assert.deepEqual(ids({ statusFilter: "follow_up" }), ["reply", "waiting"]);
assert.deepEqual(ids({ urgentOnly: true }), ["waiting", "oldFlag"]);
assert.deepEqual(ids({ typeFilter: "urgent_flag" }), ["done", "oldFlag"]);
assert.deepEqual(ids({ origin: "imported" }), ["oldFlag", "historic"]);
assert.deepEqual(ids({ origin: "imported", statusFilter: "open" }), ["oldFlag"]);
assert.deepEqual(ids({ statusFilter: "legacy" }), ["historic"]);
assert.deepEqual(ids({ topic: "Employee events" }), ["historic"]);
assert.deepEqual(reviewed.find(r => r.item.id === "historic").topics, ["Employee events"]);
assert.deepEqual(ids({ topic: "HR support" }), ["overdue"]);
assert.deepEqual(ids({ sort: "newest" }).slice(0, 3), ["new", "waiting", "review"]);
assert.equal(ids({ sort: "oldest" })[0], "reply");
assert.equal(ids({ sort: "quiet" })[0], "overdue");
assert.deepEqual(ids({ grouped: true, sort: "newest" }).slice(0, 3), ["reply", "new", "waiting"]);
assert.deepEqual(ids({ replyOnly: true }, entries.filter(r => inScope(r, me, "own"))), ["own"]);
for (const role of ["admin", "executive"]) {
  const allowed = entries.filter(r => inScope(r, { ...me, role }, "review"));
  assert(ids({}, allowed).includes("outside") && !ids({}, allowed).includes("own"));
}
assert.equal(listTab({ ...defaults, urgentOnly: true }), "open");
assert.equal(listTab({ ...defaults, statusFilter: "legacy" }), "all");
const incomplete = entriesFor([report("missingDate", { createdAt: "" })], me, now);
assert.deepEqual(ids({ to: "2026-12-14" }, incomplete), []);
assert.equal(ids({ sort: "oldest" }, incomplete.concat(reviewed)).at(-1), "missingDate");
const order = ids({ statusFilter: "open" });
const moved = listResults(reviewed, { ...defaults, statusFilter: "open", sort: "oldest" });
const position = ticketPosition(order, moved, "review");
assert.equal(position.previous.item.id, "new");
assert.equal(position.next.item.id, "waiting");
assert.equal(moved[position.returnIndex].item.id, "review");
const remaining = moved.filter(r => !["review", "waiting"].includes(r.item.id));
const afterClose = ticketPosition(order, remaining, "review");
assert.equal(afterClose.matches, false);
assert.equal(afterClose.next.item.id, "oldFlag");
assert.equal(remaining[afterClose.returnIndex], afterClose.next);
assert.equal(ticketPosition(order, remaining, "new").next.item.id, "oldFlag");
assert.equal(ticketPosition(order, [], "review").returnIndex, -1);
assert.equal(ticketPosition(order, reviewed, "outside"), null);
assert.equal(ticketPosition(order, reviewed, order[0]).previous, undefined);
assert.equal(ticketPosition(order, reviewed, order.at(-1)).next, undefined);
console.log("PASS · submission lookup, scopes, human activity, Pacific date, sorting, history, urgency, status, topics and navigation");
