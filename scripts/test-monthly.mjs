// Exercise the actual form definitions, cleanup and reader payload offline.
import assert from "node:assert/strict";
import { buildSync } from "esbuild";

const { outputFiles } = buildSync({
  entryPoints: ["src/forms/monthly.ts"], bundle: true, platform: "node", write: false, format: "esm",
});
const { topics, progress, visibleAnswers, monthlyPayload } =
  await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"));
const ids = ["hrResponseDelays", "sopUpdates", "protectedLeave", "exitInterview", "supportNeeded", "recurringQuestions"];
assert.deepEqual(topics.map(t => t.id), ids);
const no = Object.fromEntries(ids.map(id => [id, "No"]));
assert.equal(progress({}), 0);
assert.equal(progress(no), 6);
assert.deepEqual(monthlyPayload(no), { formData: no, monthlyResponses: { version: 1, choices: no } });

const all = {
  hrResponseDelays: "Yes", delayedRequest: "  Sample request  ", waiting: "No",
  sopUpdates: "Yes", sopName: "Sample orientation", training: "Yes", clarification: "Yes",
  protectedLeave: "Yes", leaveNames: "Sample Name", leaveUpdate: "Sample scheduling request",
  exitInterview: "Yes", exitSummary: "Example feedback", exitFollowUp: "Yes",
  supportNeeded: "Yes", supportRequest: "Request", supportBy: "2028-02-29",
  recurringQuestions: "Yes", recurringDetail: "Example question", additionalContext: " Extra ",
};
assert.equal(progress(all), 6);
for (const id of ids) {
  for (const value of ["", "N/A", "yes", undefined]) {
    const invalid = { ...no, [id]: value };
    assert.equal(progress(invalid), 5);
    assert.throws(() => monthlyPayload(invalid), /Incomplete/);
  }
  const missing = { ...no, [id]: "Yes" };
  assert.equal(progress(missing), 5);
  assert.throws(() => monthlyPayload(missing), /Incomplete/);
}
for (const id of ["delayedRequest", "waiting", "sopName", "leaveNames", "leaveUpdate", "exitSummary", "exitFollowUp",
  "supportRequest", "recurringDetail"]) {
  assert.throws(() => monthlyPayload({ ...all, [id]: " " }), /Incomplete/);
}
assert.throws(() => monthlyPayload({ ...all, training: "", clarification: "" }), /Incomplete/);
for (const supportBy of ["2026-02-29", "2026-04-31", "2026-15-01", "later"])
  assert.throws(() => monthlyPayload({ ...all, supportBy }), /Incomplete/);
assert.ok(!("supportBy" in monthlyPayload({ ...all, supportBy: "" }).monthlyResponses.choices));
for (const id of ["leaveNames", "delayedRequest", "additionalContext"]) {
  assert.throws(() => monthlyPayload({ ...all, [id]: "X".repeat(5001) }), /Incomplete/);
  assert.ok(monthlyPayload({ ...all, [id]: "X".repeat(5000) }));
}

const { formData, monthlyResponses } = monthlyPayload(all);
assert.deepEqual(monthlyResponses, { version: 1, choices: {
  ...Object.fromEntries(ids.map(id => [id, "Yes"])),
  waiting: "No", training: "Yes", clarification: "Yes", exitFollowUp: "Yes", supportBy: "2028-02-29",
} });
assert.deepEqual(Object.keys(formData), [...ids, "additionalContext"]);
assert.equal(formData.additionalContext, "Extra");
assert.equal(formData.hrResponseDelays, "Yes\nSample request\nStill waiting for HR: No");
assert.match(formData.sopUpdates, /Clarification, Training/);
assert.match(formData.protectedLeave, /Sample Name\nSample scheduling request/);
assert.match(formData.exitInterview, /Follow-up requested: Yes/);
assert.match(formData.supportNeeded, /Deadline: 2028-02-29/);
assert.match(formData.recurringQuestions, /Example question/);

// A change of mind must remove hidden responses from saved drafts and both final representations.
const reverted = { ...all, ...no, additionalContext: "", unexpected: "ignored" };
assert.deepEqual(visibleAnswers(reverted), no);
assert.deepEqual(monthlyPayload(reverted), monthlyPayload(no));
assert.deepEqual(monthlyPayload({ ...no, additionalContext: "  " }), monthlyPayload(no));
console.log("PASS · monthly choices, required details, dates, limits, clean drafts, legacy answers and structured selections");
