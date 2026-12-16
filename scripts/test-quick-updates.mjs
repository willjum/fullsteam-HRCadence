// Exercise the short forms with the actual registry. No Firebase runtime.
import assert from "node:assert/strict";
import { buildSync } from "esbuild";

const result = buildSync({
  entryPoints: ["src/forms/quickFields.ts"], bundle: true, platform: "node", format: "esm", write: false,
});
const { quickFields, quickPayload, isQuickType } =
  await import("data:text/javascript;base64," + Buffer.from(result.outputFiles[0].contents).toString("base64"));

const mid = "mid_month";
const urgent = "urgent_flag";
assert.ok(isQuickType(mid) && isQuickType(urgent));
assert.ok(!isQuickType(undefined) && !isQuickType("monthly_update"));
const ids = ["hrResponseDelays", "sopUpdates", "protectedLeave", "exitInterview", "supportNeeded", "recurringQuestions", "additionalContext"];
assert.deepEqual(quickFields(mid).map(f => f.id), ids);
assert.deepEqual(quickFields(urgent).map(f => f.id), ["urgentIssue", "urgentWho"]);
for (const type of [mid, urgent]) {
  assert.equal(quickPayload(type, {}), null);
  for (const f of quickFields(type)) {
    assert.ok(f.title && f.question, "Missing prompt for " + f.id);
    assert.equal(f.required, f.id === "urgentIssue");
  }
}
for (const id of ids) {
  assert.deepEqual(quickPayload(mid, { [id]: "  Sample  ", urgentIssue: "unrelated" }), { [id]: "Sample" });
  assert.equal(quickPayload(mid, { [id]: " \t\n" }), null);
  assert.equal(quickPayload(mid, { [id]: "x".repeat(5001) }), null);
}
const all = Object.fromEntries(ids.map(id => [id, "Sample " + id]));
assert.deepEqual(quickPayload(mid, all), all);
assert.deepEqual(quickPayload(mid, { ...all, protectedLeave: "", urgentWho: "unrelated", waiting: "Yes" }),
  Object.fromEntries(Object.entries(all).filter(([id]) => id !== "protectedLeave")));
assert.equal(quickPayload(urgent, { ...all, urgentWho: "Example", urgentIssue: " \t" }), null);
assert.deepEqual(quickPayload(urgent, { urgentIssue: " Needed\n today ", urgentWho: " ", ...all }), { urgentIssue: "Needed\n today" });
const flag = { urgentIssue: "x".repeat(5000), urgentWho: "Shift lead" };
assert.deepEqual(quickPayload(urgent, flag), flag);
assert.equal(quickPayload(urgent, { ...flag, urgentWho: "x".repeat(5001) }), null);
assert.equal(quickPayload(urgent, { ...flag, urgentIssue: "x".repeat(5001) }), null);
console.log("PASS · short forms, legacy field names, optional topics, required urgent issue, ignored answers and length limits");
