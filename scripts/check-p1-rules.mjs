#!/usr/bin/env node
// Local only. Requires Java and a cached firebase-tools Firestore emulator.
// Run from the checkout with node scripts/check-p1-rules.mjs.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { once } from "node:events";
import assert from "node:assert/strict";
import { buildSync } from "esbuild";
import * as clientStore from "firebase/firestore";
import { initializeApp, deleteApp } from "firebase/app";
import {
  doc, getFirestore, connectFirestoreEmulator, getDoc, setDoc, updateDoc,
  deleteDoc, writeBatch, arrayUnion, setLogLevel,
} from "firebase/firestore";
import { reconcile } from "./reconcile-monthly-claims.mjs";

const host = "127.0.0.1", port = 41835, projectId = "demo-kalends-p1";
process.env.FIRESTORE_EMULATOR_HOST = host + ":" + port;
const require = createRequire(new URL("../functions/package.json", import.meta.url));
const admin = require("firebase-admin/app");
const adminStore = require("firebase-admin/firestore");
const jar = process.env.FIRESTORE_EMULATOR_JAR ||
  homedir() + "/.cache/firebase/emulators/cloud-firestore-emulator-v1.19.8.jar";
const server = spawn("java", ["-jar", jar, "--host", host, "--port", String(port),
  "--rules", "firestore.rules", "--project_id", projectId, "--single_project_mode", "true"],
  { stdio: ["ignore", "pipe", "pipe"] });
let log = "";
const apps = [];
const killTimer = setTimeout(() => { server.kill(); console.error(log.slice(-1600)); process.exit(1); }, 60000);
setLogLevel("silent");
let seed;
try {
  await new Promise((resolve, reject) => {
    server.on("error", reject);
    server.on("exit", code => reject(Error("Emulator exited: " + code)));
    for (const stream of [server.stdout, server.stderr]) stream.on("data", data => {
      log = (log + data).slice(-8000);
      if (/Dev App Server is now running|API endpoint: http/.test(log)) resolve();
    });
  });
  seed = admin.initializeApp({ projectId });
  const db = adminStore.getFirestore(seed);
  const territory = "Sample_Harbor", reportingMonth = "2026-12";
  async function client(name, role, data = {}) {
    const email = name + "@fullsteamstaffing.com";
    const app = initializeApp({ projectId, apiKey: "demo-only" }, name);
    apps.push(app);
    const store = getFirestore(app);
    connectFirestoreEmulator(store, host, port, {
      mockUserToken: { sub: name, email, email_verified: true },
    });
    await db.doc("users/" + email).create({
      email, displayName: name, role, active: true, territories: [], ...data,
    });
    return { store, email, name };
  }
  const manager = await client("writer", "submitter", { ownTerritory: territory });
  const dual = await client("dual", "hr", { territories: [territory], ownTerritory: "Elsewhere" });
  const first = await client("one", "admin"), second = await client("two", "admin");
  const exec = await client("reader", "executive");
  const outsider = await client("other", "submitter", { ownTerritory: "Other" });
  const sub = (who, id) => doc(who.store, "submissions", id);
  const slot = (who, month = reportingMonth) => doc(who.store, "monthlyClaims", territory + "_" + month);
  const body = (who, month = reportingMonth) => ({
    type: "monthly_update", territory, reportingMonth: month, submittedBy: who.email,
    submitterName: who.name, status: "pending", urgent: false, notes: [], formData: {},
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  });
  const pair = (who, id, month = reportingMonth) => {
    const batch = writeBatch(who.store);
    batch.set(sub(who, id), body(who, month));
    batch.set(slot(who, month), { territory, reportingMonth: month, submissionId: id });
    return batch.commit();
  };
  const denied = promise => assert.rejects(promise, { code: "permission-denied" });
  const change = (who, id, status, content) => updateDoc(sub(who, id), {
    status, updatedAt: new Date().toISOString(),
    notes: arrayUnion({ author: who.name, eventType: "status_change", content }),
  });
  assert.equal((await getDoc(slot(manager))).exists(), false);
  assert.equal((await getDoc(slot(dual))).exists(), false);
  await denied(getDoc(slot(outsider)));
  await denied(setDoc(sub(manager, "unpaired"), body(manager)));
  await denied(pair(first, "bad-month", "2026-13"));
  const race = await Promise.allSettled([pair(manager, "first"), pair(first, "second")]);
  assert.equal(race.filter(r => r.status === "fulfilled").length, 1, JSON.stringify(race));
  assert.equal((await db.collection("submissions").get()).size, 1);
  await denied(pair(second, "third"));
  const receipt = (await getDoc(slot(manager))).data();
  assert.deepEqual(Object.keys(receipt).sort(), ["reportingMonth", "submissionId", "territory"]);
  await denied(getDoc(slot(outsider)));
  await denied(deleteDoc(slot(first)));
  await denied(deleteDoc(sub(first, receipt.submissionId)));
  await pair(first, "proxy", "2026-10");
  assert.ok((await getDoc(slot(manager, "2026-10"))).exists());
  await denied(getDoc(sub(manager, "proxy")));
  await denied(change(first, "proxy", "resolved", "Status → Resolved"));
  await change(second, "proxy", "in_review", "Status → In Review");
  await pair(manager, "sample", "2026-11");
  await denied(change(dual, "sample", "follow_up", "Status → Follow-Up"));
  await change(dual, "sample", "follow_up", "Status → Follow-Up: When?\nPlease confirm.");
  await db.doc("submissions/sample").update({
    notes: adminStore.FieldValue.arrayUnion({ author: "Kalends", eventType: "email_sent", content: "Test" }),
  });
  await updateDoc(sub(manager, "sample"), {
    updatedAt: new Date().toISOString(),
    notes: arrayUnion({ author: manager.name, eventType: "note", content: "Today", bySubmitter: true }),
  });
  await change(exec, "sample", "resolved", "Status → Resolved");
  assert.equal((await getDoc(sub(manager, "sample"))).data().notes.length, 4);
  for (const who of [dual, exec, first]) {
    const id = "own-" + who.name;
    await setDoc(sub(who, id), { ...body(who), territory: who === dual ? "Elsewhere" : territory, type: "urgent_flag" });
    await denied(change(who, id, "resolved", "Status → Resolved"));
    await updateDoc(sub(who, id), { updatedAt: "now",
      notes: arrayUnion({ author: who.name, eventType: "note", content: "Reply", bySubmitter: true }) });
  }
  await db.doc("submissions/historical").create({ ...body(manager, "2026-09"), imported: true });
  assert.equal((await reconcile(db)).missing, 1);
  assert.equal((await reconcile(db, true)).created, 1);
  assert.equal((await reconcile(db)).missing, 0);
  await denied(pair(first, "duplicate-legacy", "2026-09"));
  await db.doc("submissions/duplicate").create(body(manager, "2026-09"));
  await db.doc("submissions/unclaimed").create(body(manager, "2026-08"));
  const conflict = await reconcile(db, true);
  assert.equal(conflict.issues.length, 1);
  assert.equal(conflict.created, 0);
  assert.equal(conflict.missing, 1);
  await db.doc("monthlyClaims/" + territory + "_2026-07").create({
    territory, reportingMonth: "2026-07", submissionId: "stale",
  });
  await denied(setDoc(sub(manager, "stale"), body(manager, "2026-07")));
  assert.equal((await reconcile(db)).issues.length, 2);
  // Bundle the actual client write path with only the demo store injected.
  // Never import the app's Firebase initializer or its production configuration.
  const monthlyModule = buildSync({
    stdin: { contents: 'export * from "./src/lib/submissions"; export * from "./src/lib/monthlyDrafts"; export * from "./src/forms/monthly";', resolveDir: process.cwd() },
    platform: "node", bundle: true, format: "cjs", write: false,
    external: ["./firebase", "firebase/firestore", "react"],
  });
  const module = { exports: {} };
  const offline = id => {
    if (id === "firebase/firestore") return clientStore;
    if (id === "./firebase") return { db: manager.store };
    if (id === "react") return {};
    throw Error("Unexpected module in local test: " + id);
  };
  new Function("module", "require", monthlyModule.outputFiles[0].text)(module, offline);
  const { loadDraft, saveDraft, discardDraft, DraftConflict, monthlyPayload, createSubmission } = module.exports;
  const user = { email: manager.email, displayName: manager.name };
  const period = { territory, reportingMonth: "2026-06" };
  const root = "users/" + manager.email + "/monthlyDrafts";
  const path = root + "/" + territory + "_2026-06";
  const person = db.doc("users/" + manager.email);
  await denied(loadDraft(user.email, period));
  await person.update({ dashboardRework: true });
  assert.equal(await loadDraft(user.email, period), null);
  const initial = { sopUpdates: "Yes", training: "Yes", sopName: "Onboarding" };
  const firstRev = await saveDraft(user.email, period, null, 0, initial);
  assert.deepEqual((await loadDraft(user.email, period)).answers, initial);
  assert.equal((await clientStore.getDocs(clientStore.collection(manager.store, root))).size, 1);
  assert.equal((await getDoc(slot(manager, period.reportingMonth))).exists(), false);
  for (const who of [dual, first, exec, outsider]) {
    await db.doc("users/" + who.email).update({ dashboardRework: true });
    await denied(getDoc(doc(who.store, path)));
    await denied(clientStore.getDocs(clientStore.collection(who.store, root)));
    await denied(updateDoc(doc(who.store, path), { step: 2 }));
    await denied(deleteDoc(doc(who.store, path)));
  }
  await person.update({ active: false });
  await denied(loadDraft(user.email, period));
  await person.update({ active: true });
  await denied(saveDraft(user.email, { ...period, territory: "Elsewhere" }, null, 1, initial));
  await denied(saveDraft(user.email, period, firstRev, 1, { ...initial, sopName: "a".repeat(5001) }));
  await denied(saveDraft(user.email, period, firstRev, 6, initial));
  await denied(saveDraft(user.email, period, firstRev, 1, { ...initial, supportNeeded: "Maybe" }));
  const answers = { ...initial, hrResponseDelays: "Yes", waiting: "No", delayedRequest: "Training",
    protectedLeave: "No", exitInterview: "Yes", exitSummary: "Sample", exitFollowUp: "No",
    supportNeeded: "Yes", supportRequest: "Guide", supportBy: "2026-06-29", recurringQuestions: "No" };
  const rev = await saveDraft(user.email, period, firstRev, 3, answers);
  const filing = { ...period, type: "monthly_update", ...monthlyPayload(answers) };
  const omitDelete = (who, month) => {
    const batch = writeBatch(who.store);
    const ref = sub(who, "unlinked-" + who.name);
    batch.set(ref, { ...body(who, month), formData: filing.formData, monthlyResponses: filing.monthlyResponses });
    batch.set(slot(who, month), { territory, reportingMonth: month, submissionId: ref.id });
    return batch.commit();
  };
  await denied(omitDelete(manager, period.reportingMonth));
  await denied(omitDelete(manager, "2026-04"));
  await person.update({ dashboardRework: false });
  await denied(omitDelete(manager, "2026-04"));
  await person.update({ dashboardRework: true });
  await denied(createSubmission(user, { ...filing, ...monthlyPayload({ ...answers, waiting: "Yes" }) }, rev));
  await assert.rejects(saveDraft(user.email, period, firstRev, 0, initial), DraftConflict);
  await assert.rejects(discardDraft(user.email, period, firstRev), DraftConflict);
  await assert.rejects(createSubmission(user, filing, firstRev), DraftConflict);
  await denied(createSubmission(user, { ...filing, monthlyResponses: { version: 1, choices: {} } }, rev));
  assert.equal((await loadDraft(user.email, period)).revision, rev);
  await createSubmission(user, filing, rev);
  assert.equal(await loadDraft(user.email, period), null);
  const id = (await getDoc(slot(manager, period.reportingMonth))).data().submissionId;
  const persisted = (await getDoc(sub(manager, id))).data();
  await denied(updateDoc(sub(first, id), { monthlyResponses: clientStore.deleteField() }));
  assert.deepEqual(persisted.formData, filing.formData);
  assert.deepEqual(persisted.monthlyResponses, filing.monthlyResponses);
  await denied(saveDraft(user.email, period, null, 0, initial));
  const raceSlot = { ...period, reportingMonth: "2026-05" };
  const raceRev = await saveDraft(user.email, raceSlot, null, 2, answers);
  await pair(first, "filed-elsewhere", raceSlot.reportingMonth);
  const scoped = await client("scoped", "hr", { dashboardRework: true, territories: ["Elsewhere"] });
  for (const month of [raceSlot.reportingMonth, "2026-04"]) {
    await denied(getDoc(slot(scoped, month)));
    const own = doc(scoped.store, "users", scoped.email, "monthlyDrafts", territory + "_" + month);
    await setDoc(own, { version: 1, territory, reportingMonth: month, answers: initial, step: 0,
      revision: "a".repeat(20), savedAt: clientStore.serverTimestamp() });
    await deleteDoc(own);
  }
  await denied(createSubmission(user, { ...filing, ...raceSlot }, raceRev));
  assert.equal((await loadDraft(user.email, raceSlot)).revision, raceRev);
  await discardDraft(user.email, raceSlot, raceRev);
  assert.equal(await loadDraft(user.email, raceSlot), null);
  console.log("PASS · private draft isolation, restore, stale writes, atomic submit, proxy conflict, discard");
  console.log("PASS · monthly race, receipt scope, proxy, self-review, conversation and historical reconciliation");
} catch (error) {
  console.error(log.slice(-1800));
  throw error;
} finally {
  await Promise.all(apps.map(app => deleteApp(app)));
  if (seed) await admin.deleteApp(seed);
  if (server.exitCode === null && !server.signalCode) {
    const exited = once(server, "exit");
    server.kill();
    await exited;
  }
  clearTimeout(killTimer);
}
