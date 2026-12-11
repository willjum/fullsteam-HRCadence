import { onSchedule } from "firebase-functions/v2/scheduler";
import { defineSecret, defineString } from "firebase-functions/params";
import * as logger from "firebase-functions/logger";
import { getFirestore } from "firebase-admin/firestore";
import * as nodemailer from "nodemailer";

// SMTP config — host/port/from prompted at first deploy (stored in functions/.env),
// user + password in Secret Manager (reused from the Purchasing setup).
const SMTP_HOST = defineString("SMTP_HOST");
const SMTP_PORT = defineString("SMTP_PORT", { default: "465" });
const MAIL_FROM = defineString("MAIL_FROM", {
  description: "From header, e.g. \"HrCadence <no-reply@fullsteamstaffing.com>\"",
});
const APP_URL = defineString("APP_URL", { default: "https://hrcadence.web.app" });
/** TESTING: when non-empty, ALL mail is redirected to this address (subjects
 *  get a [TEST] prefix showing the real recipient). Empty = normal sending.
 *  Set/clear in functions/.env → MAIL_OVERRIDE_TO=... and redeploy. */
const MAIL_OVERRIDE_TO = defineString("MAIL_OVERRIDE_TO", { default: "" });
const SMTP_USER = defineSecret("SMTP_USER");
const SMTP_PASS = defineSecret("SMTP_PASS");

function monthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleString("en-US", { month: "long", year: "numeric" });
}

/**
 * 25th of every month, 9:00 AM Pacific: remind territory managers who haven't
 * submitted their Full Monthly Update for the current reporting month, and
 * send admins one roll-up. Outstanding = active users with an `ownTerritory`
 * whose territory has no monthly_update this month — so the list maintains
 * itself as users are added/removed in the Users tab.
 */
export const monthlyReminder = onSchedule(
  {
    schedule: "0 9 25 * *",
    timeZone: "America/Los_Angeles",
    secrets: [SMTP_USER, SMTP_PASS],
    timeoutSeconds: 300,
    retryCount: 2, // idempotent enough — worst case a duplicate reminder
  },
  async () => {
    const db = getFirestore();
    // Pacific-local month key, per PRACTICES (never UTC). "en-CA" → "YYYY-MM".
    const month = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Los_Angeles",
      year: "numeric",
      month: "2-digit",
    }).format(new Date());
    const label = monthLabel(month);

    // Territories with a Full Monthly this month
    const subsSnap = await db
      .collection("submissions")
      .where("reportingMonth", "==", month)
      .where("type", "==", "monthly_update")
      .get();
    const submitted = new Set(subsSnap.docs.map((d) => d.data().territory as string));

    // Managers (anyone with an ownTerritory) + admins
    const usersSnap = await db.collection("users").get();
    const managers: { email: string; name: string; territory: string }[] = [];
    const admins: string[] = [];
    usersSnap.forEach((d) => {
      const u = d.data();
      if (u.active === false) return;
      if (u.ownTerritory) {
        managers.push({ email: d.id, name: u.displayName, territory: u.ownTerritory });
      }
      if (u.role === "admin") admins.push(d.id);
    });

    const outstanding = managers.filter((m) => !submitted.has(m.territory));

    const port = Number(SMTP_PORT.value());
    const transport = nodemailer.createTransport({
      host: SMTP_HOST.value(),
      port,
      secure: port === 465,
      requireTLS: port !== 465, // never fall back to plaintext auth on 587
      auth: { user: SMTP_USER.value(), pass: SMTP_PASS.value() },
      // Fail fast on an unreachable host instead of hanging 2min per send
      connectionTimeout: 15_000,
      greetingTimeout: 15_000,
      socketTimeout: 30_000,
    });

    const override = MAIL_OVERRIDE_TO.value().trim();
    if (override) logger.warn("MAIL_OVERRIDE_TO active — all mail redirected", { override });

    // Individual reminders
    let sent = 0;
    for (const m of outstanding) {
      try {
        await transport.sendMail({
          from: MAIL_FROM.value(),
          to: override || m.email,
          subject: `${override ? `[TEST → ${m.email}] ` : ""}Reminder: ${label} Territory Update`,
          text:
            `Hi ${(m.name ?? "there").split(" ")[0]},\n\n` +
            `Your Full Monthly Update for ${label} (${m.territory}) hasn't been submitted yet. ` +
            `It takes about 5 minutes:\n\n${APP_URL.value()}\n\n` +
            `Sign in with your work account and click "+ New Update".\n\n` +
            `— Full Steam HR`,
        });
        sent += 1;
      } catch (e: any) {
        logger.error("Reminder email failed", { to: m.email, error: e?.message });
      }
    }

    // Admin roll-up (always — doubles as a monthly heartbeat that this runs)
    const list = outstanding.length
      ? outstanding.map((m) => `  • ${m.territory} (${m.name})`).join("\n")
      : "  Everyone has submitted. 🎉";
    if (admins.length) {
      try {
        await transport.sendMail({
          from: MAIL_FROM.value(),
          to: override ? [override] : admins,
          subject: `${override ? "[TEST] " : ""}${label} Territory Updates — ${outstanding.length} outstanding`,
          text:
            `${label} Full Monthly Updates as of today:\n\n` +
            `Submitted: ${managers.length - outstanding.length}/${managers.length}\n\n` +
            `Not yet submitted:\n${list}\n\n` +
            `${outstanding.length ? `Reminders were emailed to ${sent} manager(s).\n\n` : ""}` +
            `${APP_URL.value()}/#/analytics`,
        });
      } catch (e: any) {
        logger.error("Admin roll-up failed", { error: e?.message });
      }
    }

    logger.info("monthlyReminder done", {
      month,
      submitted: submitted.size,
      outstanding: outstanding.length,
      remindersSent: sent,
    });
  }
);
