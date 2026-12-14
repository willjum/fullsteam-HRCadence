#!/usr/bin/env node
/**
 * Will runs this in a quiet filing window with hrcadence Admin credentials.
 *   node scripts/reconcile-monthly-claims.mjs            # plan only
 *   node scripts/reconcile-monthly-claims.mjs --apply    # create missing pairs
 * Run the plan again afterwards and after each historical import. A duplicate,
 * invalid slot or inconsistent receipt blocks apply until manually reviewed.
 * Never overwrite a receipt or change a submission. Only print IDs and counts.
 */
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const require = createRequire(new URL("../functions/package.json", import.meta.url));

export async function reconcile(db, apply = false) {
  const [reports, claims] = await Promise.all([
    db.collection("submissions").where("type", "==", "monthly_update")
      .select("territory", "reportingMonth").get(),
    db.collection("monthlyClaims").get(),
  ]);
  const expected = new Map();
  const duplicates = new Set();
  const issues = [];
  for (const row of reports.docs) {
    const { territory, reportingMonth } = row.data();
    if (typeof territory !== "string" || !territory.trim() || territory.includes("/")
        || typeof reportingMonth !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(reportingMonth)) {
      issues.push("Invalid territory or month for " + row.id);
      continue;
    }
    const key = territory + "_" + reportingMonth;
    const first = expected.get(key);
    if (first) {
      duplicates.add(key);
      issues.push("Duplicate month for " + first.submissionId + " and " + row.id);
    }
    else expected.set(key, { territory, reportingMonth, submissionId: row.id });
  }
  for (const row of claims.docs) {
    const entry = expected.get(row.id);
    const actual = row.data();
    // A duplicate already blocks apply. Don't assume document order
    // identifies the rightful receipt for a disputed month.
    if (duplicates.has(row.id)) { expected.delete(row.id); continue; }
    if (!entry || Object.keys(actual).length !== 3 ||
        Object.entries(entry).some(([field, value]) => actual[field] !== value)) {
      issues.push("Unmatched or inconsistent receipt for " + (actual.submissionId || "unknown ID"));
    }
    expected.delete(row.id);
  }
  if (apply && !issues.length) {
    for (const [key, data] of expected) {
      // create fails if a concurrent filing has already taken the slot.
      await db.collection("monthlyClaims").doc(key).create(data);
    }
  }
  return { filings: reports.size, existing: claims.size, missing: expected.size,
    created: apply && !issues.length ? expected.size : 0, issues };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 1 || args[0] !== "--apply"))
    throw new Error("Only --apply is supported. Omit it for a dry run.");
  const { initializeApp, applicationDefault } = require("firebase-admin/app");
  const { getFirestore } = require("firebase-admin/firestore");
  const app = initializeApp({ credential: applicationDefault(), projectId: "hrcadence" });
  const result = await reconcile(getFirestore(app), args.length > 0);
  console.log(args.length ? "Apply" : "Dry run", result);
  if (result.issues.length) process.exitCode = 1;
}
