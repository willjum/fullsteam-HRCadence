#!/usr/bin/env node
/**
 * K3 — legacy responses-Sheet import. Contract: docs/K3-IMPORT.md.
 *
 *   node scripts/import-legacy.mjs <export.csv>                      # DRY RUN (offline, no credentials)
 *   node scripts/import-legacy.mjs <export.csv> --cutover 2026-12    # dry run w/ explicit status cutover
 *   node scripts/import-legacy.mjs <export.csv> --decisions d.json --apply
 *
 * Dry run parses, validates, maps and prints the full plan + every issue.
 * --apply refuses to run while ANY issue is unresolved. Issues are resolved
 * via the decisions sidecar (JSON): {"skip":[<row#>...], "retype":[<row#>...]}
 * — skip drops the row; retype imports a duplicate monthly as mid_month.
 *
 * Apply writes ONE Admin-SDK create per record (imported: true, preserved
 * timestamps, no AI fields, empty notes) — the shipped guards keep ingestion
 * silent (no mail, no AI, no queue placement). Claims are NOT written here:
 * run scripts/reconcile-monthly-claims.mjs afterwards (see contract).
 * Idempotent: deterministic doc ids; an existing id reports "already
 * imported" and is never overwritten.
 */
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";

// ── Configuration (edit to match the REAL export before the live run) ──────
const COLUMNS = {
  timestamp: "Timestamp",
  email: "Email Address",
  territory: "Territory",
  type: "Submission Type",
  month: "Reporting Month",
  questions: {
    hrResponseDelays:
      "Did you or your team experience delayed HR response times this month? If yes, note the item(s) — incident reports, reasonable accommodations, FMLA, consolidated spreadsheets — and explain.",
    sopUpdates: "Are there any SOPs that require clarification, updates, or additional training?",
    protectedLeave:
      "List the name(s) of internal staff on protected leave for whom you're requesting an HR update.",
    exitInterview: "Summarize any exit interview feedback relevant to HR.",
    supportNeeded: "What support, guidance, or follow-up is needed from HR?",
    recurringQuestions:
      "Are there questions that keep coming up from Operations, or processes that seem unclear?",
    additionalContext:
      "Any additional context or information HR should be aware of related to this month's update.",
  },
};
const TYPE_MAP = { "Full Monthly Update": "monthly_update", "Mid-Month Update": "mid_month" };
// Legacy → current territory names. UNMAPPED NAMES BLOCK — Will approves every
// entry (docs/K3-IMPORT.md). Identity entries are listed on purpose so the map
// is the complete, reviewed vocabulary of the legacy data.
const TERRITORY_MAP = {
  "Amanda Calvert": "Amanda Calvert",
  "Areli Guerrero": "Areli Guerrero",
  "Adrianna Zepeda": "Adrianna Zepeda",
  "Daisy Pena": "Daisy Pena",
  "Gloria Arce": "Gloria Arce",
  "Juan Brand": "Juan Brand",
  "Maria Apolonio": "Maria Apolonio",
  "Maria Zarco": "Maria Zarco",
  "Mayra Aguilar": "Mayra Aguilar",
  "Nicole Olmos": "Nicole Olmos",
  "Gloristela Morales-Juarez": "Gloristela Morales-Juarez",
  "Sasha Daing": "Sasha Daing",
  // "Venetzy Martinez": retired — awaiting Will's policy (import-as-historical vs successor)
};

// ── CSV (RFC 4180: quoted fields, embedded commas/newlines/quotes) ──────────
function parseCsv(text) {
  const rows = [];
  let row = [], field = "", inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQ = false;
      } else field += c;
    } else if (c === '"') inQ = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return rows;
}

const MONTHS = ["january","february","march","april","may","june","july","august","september","october","november","december"];
function parseMonth(raw) {
  const s = String(raw ?? "").trim();
  let m = s.match(/^(\d{4})-(0[1-9]|1[0-2])$/);                    // 2025-12
  if (m) return s;
  m = s.match(/^(0?[1-9]|1[0-2])\/(\d{4})$/);                       // 12/2025
  if (m) return `${m[2]}-${String(m[1]).padStart(2, "0")}`;
  m = s.toLowerCase().match(/^([a-z]+)\s+(\d{4})$/);                // December 2025
  if (m && MONTHS.includes(m[1])) return `${m[2]}-${String(MONTHS.indexOf(m[1]) + 1).padStart(2, "0")}`;
  m = s.match(/^(0?[1-9]|1[0-2])\/(0?[1-9]|[12]\d|3[01])\/(\d{4})/); // 12/1/2025 (Sheets date)
  if (m) return `${m[3]}-${String(m[1]).padStart(2, "0")}`;
  return null;
}

function parseTimestamp(raw) {
  // Sheets timestamps are Pacific wall-clock. A constant -08:00 offset keeps
  // ordering and the Pacific month key correct; a possible 1h DST skew on the
  // instant itself is immaterial for historical records.
  const s = String(raw ?? "").trim();
  const m = s.match(/^(0?\d|1[0-2])\/(0?\d|[12]\d|3[01])\/(\d{4})[ T]?(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (!m) {
    const d = new Date(s);
    return isNaN(d.getTime()) ? null : d.toISOString();
  }
  const iso = `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}T${m[4].padStart(2, "0")}:${m[5]}:${m[6] ?? "00"}-08:00`;
  const d = new Date(iso);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

function titleCase(s) {
  return s.replace(/[._]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).trim();
}

export function plan(csvText, { cutover, decisions = { skip: [], retype: [] } }) {
  const rows = parseCsv(csvText);
  if (!rows.length) return { records: [], issues: ["Empty file"], duplicates: [] };
  const header = rows[0].map((h) => h.trim());
  const col = (name) => header.indexOf(name);
  const issues = [];

  // Header parity check — every mapped column must exist in the export.
  for (const [key, name] of Object.entries({
    timestamp: COLUMNS.timestamp, email: COLUMNS.email, territory: COLUMNS.territory,
    type: COLUMNS.type, month: COLUMNS.month, ...COLUMNS.questions,
  })) {
    if (col(name) === -1) issues.push(`Missing column for "${key}": header not found — edit COLUMNS to match the export`);
  }
  if (issues.length) return { records: [], issues, duplicates: [] };

  const records = [];
  const byKey = new Map(); // territory_month → row numbers (monthlies only)
  for (let r = 1; r < rows.length; r++) {
    const rowNum = r + 1; // 1-based incl. header, matches what a human sees in Sheets
    if (decisions.skip.includes(rowNum)) continue;
    const get = (name) => (rows[r][col(name)] ?? "").trim();

    const email = get(COLUMNS.email).toLowerCase();
    const rawTerritory = get(COLUMNS.territory);
    const territory = TERRITORY_MAP[rawTerritory];
    const rawType = get(COLUMNS.type);
    let type = TYPE_MAP[rawType];
    const month = parseMonth(get(COLUMNS.month));
    const createdAt = parseTimestamp(get(COLUMNS.timestamp));

    if (!email.includes("@")) issues.push(`Row ${rowNum}: bad email "${get(COLUMNS.email)}"`);
    if (!territory) issues.push(`Row ${rowNum}: unmapped territory "${rawTerritory}" — needs a TERRITORY_MAP ruling`);
    if (!type) issues.push(`Row ${rowNum}: unmapped submission type "${rawType}"`);
    if (!month) issues.push(`Row ${rowNum}: unparseable reporting month "${get(COLUMNS.month)}"`);
    if (!createdAt) issues.push(`Row ${rowNum}: unparseable timestamp "${get(COLUMNS.timestamp)}"`);
    if (!territory || !type || !month || !createdAt || !email.includes("@")) continue;

    if (decisions.retype.includes(rowNum)) type = "mid_month";

    const formData = {};
    for (const [id, headerName] of Object.entries(COLUMNS.questions)) {
      const v = get(headerName);
      if (v !== "") formData[id] = v;
    }

    const docId = "legacy_" + createHash("sha1")
      .update([email, territory, month, createdAt].join("|")).digest("hex").slice(0, 20);
    const status = month < cutover ? "resolved" : "pending";

    if (type === "monthly_update") {
      const key = `${territory}_${month}`;
      if (!byKey.has(key)) byKey.set(key, []);
      byKey.get(key).push(rowNum);
    }

    records.push({
      rowNum, docId,
      data: {
        type, territory, reportingMonth: month, formData,
        submittedBy: email,
        submitterName: titleCase(email.split("@")[0]), // roster lookup refines this at --apply
        status, urgent: false, notes: [], imported: true,
        createdAt, updatedAt: createdAt,
      },
    });
  }

  const duplicates = [...byKey.entries()].filter(([, v]) => v.length > 1)
    .map(([key, rowsIn]) => ({ key, rows: rowsIn }));
  for (const d of duplicates)
    issues.push(`Duplicate monthly for ${d.key} — rows ${d.rows.join(", ")}: add all but one to decisions (skip or retype)`);

  return { records, issues, duplicates };
}

// ── CLI ─────────────────────────────────────────────────────────────────────
import { pathToFileURL } from "node:url";
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith("--"));
  if (!file) { console.error("Usage: node scripts/import-legacy.mjs <export.csv> [--cutover YYYY-MM] [--decisions d.json] [--apply]"); process.exit(2); }
  const apply = args.includes("--apply");
  const flag = (name) => { const i = args.indexOf(name); return i === -1 ? undefined : args[i + 1]; };
  const cutover = flag("--cutover") ?? new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit",
  }).format(new Date());
  if (!/^\d{4}-\d{2}$/.test(cutover)) { console.error(`Bad --cutover "${cutover}"`); process.exit(2); }
  const decisions = flag("--decisions")
    ? JSON.parse(readFileSync(flag("--decisions"), "utf8"))
    : { skip: [], retype: [] };
  decisions.skip ??= []; decisions.retype ??= [];

  const result = plan(readFileSync(file, "utf8"), { cutover, decisions });
  console.log(`${apply ? "APPLY" : "DRY RUN"} — cutover ${cutover}`);
  for (const rec of result.records)
    console.log(`  row ${rec.rowNum} → ${rec.docId}  ${rec.data.type}  ${rec.data.territory}  ${rec.data.reportingMonth}  ${rec.data.status}  by ${rec.data.submittedBy}`);
  for (const i of result.issues) console.warn("ISSUE: " + i);
  console.log(`${result.records.length} record(s) planned, ${result.issues.length} issue(s), ${result.duplicates.length} duplicate month(s).`);

  if (result.issues.length) { process.exitCode = 1; if (apply) console.error("APPLY REFUSED — resolve every issue first."); }
  else if (apply) {
    const require = createRequire(new URL("../functions/package.json", import.meta.url));
    const { initializeApp, applicationDefault } = require("firebase-admin/app");
    const { getFirestore } = require("firebase-admin/firestore");
    const db = getFirestore(initializeApp({ credential: applicationDefault(), projectId: "hrcadence" }));

    // Refine submitterName from the roster (displayName by email doc id).
    const users = await db.collection("users").get();
    const nameOf = new Map(users.docs.map((d) => [d.id, String(d.data().displayName ?? "")]));

    let created = 0, existing = 0;
    for (const rec of result.records) {
      const known = nameOf.get(rec.data.submittedBy);
      if (known) rec.data.submitterName = known;
      try {
        // ONE create per record — never set-then-update (would diff-fire mail).
        await db.collection("submissions").doc(rec.docId).create(rec.data);
        created += 1;
      } catch (e) {
        if (e?.code === 6 /* ALREADY_EXISTS */) { existing += 1; }
        else throw e;
      }
    }
    console.log(`Applied: ${created} created, ${existing} already imported (skipped). ` +
      `Now run scripts/reconcile-monthly-claims.mjs (dry-run, then --apply) to mint receipts.`);
  }
}
