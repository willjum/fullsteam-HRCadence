import { createHash } from "node:crypto";
import { getFirestore } from "firebase-admin/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { warn } from "firebase-functions/logger";
import { makeTransport, MAIL_FROM, MAIL_OVERRIDE_TO, SMTP_PASS, SMTP_USER } from "./mail";
import { parseSupport, reference, subjectFor, supportText } from "./supportContract";

// Dedicated internal destination. This never enters the territory routing,
// reminder or HR submission pipelines, even during a pilot.
const owner = "wramirez@fullsteamstaffing.com";
const allowed = new Set([
  "fullsteamstaffing.com","atrainstaffing.com","fssstaffing.com","fsstaffing.com",
  "jolietstaffing.biz","laceytrainstaffing.com","lonestarstaffing.biz",
]);
const hash = (text:string) => createHash("sha256").update(text).digest("hex");
const hour = 3600000;

export const sendSupport = onCall({
  secrets:[SMTP_USER,SMTP_PASS],timeoutSeconds:90,maxInstances:3,
}, async request => {
  const token = request.auth?.token;
  const email = typeof token?.email==="string" ? token.email.toLowerCase() : "";
  if (!token || token.email_verified!==true || token.firebase?.sign_in_provider!=="google.com" ||
      !/^[a-z0-9._%+-]+@[a-z0-9.-]+$/.test(email) || !allowed.has(email.split("@")[1])) {
    throw new HttpsError("unauthenticated","Sign in with a verified work account.");
  }
  const data = parseSupport(request.data);
  if (!data) throw new HttpsError("invalid-argument","Check the report fields.");
  const test = MAIL_OVERRIDE_TO.value().trim().toLowerCase();
  if (test && test!==owner) throw new HttpsError("failed-precondition","Support delivery is paused.");

  const db = getFirestore();
  const account = db.doc("users/"+email);
  const key = hash(email);
  const limiter = db.doc("supportLimits/"+key);
  const receipt = db.doc("supportReceipts/"+hash(key+"/"+data.id));
  const digest = hash(JSON.stringify(data));
  const ref = reference(data.id);
  const now = Date.now();
  // Transactions only reserve delivery. SMTP must never run inside a
  // retried transaction. The server stores hashes and timing, no report copy.
  const status = await db.runTransaction(async tx=>{
    const profile = (await tx.get(account)).data();
    if (profile?.active!==true || profile.dashboardRework!==true ||
        !["hr","executive","admin","submitter"].includes(profile.role)) {
      throw new HttpsError("permission-denied","This account cannot send feedback.");
    }
    const existing = (await tx.get(receipt)).data();
    if (existing) {
      if (existing.digest!==digest) throw new HttpsError("already-exists","Reference in use.");
      if (existing.state==="sent") return "sent";
      return "unconfirmed";
    }
    const record = (await tx.get(limiter)).data();
    const times = ((record?.times ?? []) as number[]).filter(t=>t>now-24*hour);
    if (times.length>=20 || times.filter(t=>t>now-hour).length>=6) {
      throw new HttpsError("resource-exhausted","Please try again later.");
    }
    tx.set(limiter,{times:[...times,now]});
    tx.create(receipt,{digest,started:now,state:"sending"});
    return "send";
  });
  if (status!=="send") return {status,reference:ref};

  try {
    const message = await makeTransport().sendMail({
      from:MAIL_FROM.value(),to:owner,replyTo:email,
      subject:(test ? "[TEST] " : "")+"[Kalends] "+subjectFor[data.kind]+" · "+ref,
      text:supportText(data,email,new Date(now).toISOString()),
      disableFileAccess:true,disableUrlAccess:true,
    });
    if (!message.accepted?.length) throw new Error("No recipient accepted");
    await receipt.update({state:"sent"});
    return {status:"sent",reference:ref};
  } catch {
    // An SMTP timeout can follow acceptance. Preserve this reservation to
    // avoid duplicate emails and never log a user's text or SMTP response.
    warn("Kalends support delivery unconfirmed",{reference:ref});
    return {status:"unconfirmed",reference:ref};
  }
});
