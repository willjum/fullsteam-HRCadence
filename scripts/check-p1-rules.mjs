#!/usr/bin/env node
// Local only. Requires Java and a cached firebase-tools Firestore emulator.
// Run from the checkout with node scripts/check-p1-rules.mjs.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { once } from "node:events";
import assert from "node:assert/strict";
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
