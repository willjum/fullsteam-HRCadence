import { onSchedule } from "firebase-functions/v2/scheduler";
import * as logger from "firebase-functions/logger";
import { getFirestore } from "firebase-admin/firestore";
// SMTP config + transport shared with notifications.ts (params may only be
// defined ONCE per codebase — all definitions live in mail.ts).
import {
  publicAppOrigin,
  pilotTerritories,
  MAIL_FROM,
  MAIL_OVERRIDE_TO,
  SMTP_PASS,
  SMTP_USER,
  makeTransport,
  monthLabel,
} from "./mail";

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
    // Bound both individual reminders and the summary (including its totals)
    // to the same pilot. Keep the summary in the test inbox during override.
    const pilot = pilotTerritories();
    const managers: { email: string; name: string; territory: string }[] = [];
    const admins: string[] = [];
    usersSnap.forEach((d) => {
      const u = d.data();
      if (u.active !== true) return;
      if (u.ownTerritory && (!pilot.length || pilot.includes(u.ownTerritory))) {
        managers.push({ email: d.id, name: u.displayName, territory: u.ownTerritory });
      }
      if (u.role === "admin") admins.push(d.id);
    });

    const outstanding = managers.filter((m) => !submitted.has(m.territory));

    if (pilot.length && !managers.length) {
      logger.warn("No active managers matched the pilot. Skipping reminders and roll-up.");
      return;
    }
    const transport = makeTransport();

    const override = MAIL_OVERRIDE_TO.value().trim();
    if (override) logger.warn("MAIL_OVERRIDE_TO active — non-pilot mail redirected", { override });

    const mOverride = pilot.length ? "" : override;
    let sent = 0;
    for (const m of outstanding) {
      try {
        await transport.sendMail({
          from: MAIL_FROM.value(),
          to: mOverride || m.email,
          subject: `${mOverride ? `[TEST → ${m.email}] ` : ""}Reminder: ${label} Territory Update`,
          text:
            `Hi ${(m.name ?? "there").split(" ")[0]},\n\n` +
            `Your Full Monthly Update for ${label} (${m.territory}) hasn't been submitted yet. ` +
            `It takes about 5 minutes:\n\n${publicAppOrigin()}\n\n` +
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
          subject: `${override ? "[TEST] " : ""}${pilot.length ? "[PILOT] " : ""}${label} Territory Updates — ${outstanding.length} outstanding`,
          text:
            `${label} Full Monthly Updates as of today:\n\n` +
            `Submitted: ${managers.length - outstanding.length}/${managers.length}\n\n` +
            `Not yet submitted:\n${list}\n\n` +
            (outstanding.length ? (mOverride
              ? `${sent} test reminder(s) went to the test inbox. Managers were not emailed.\n\n`
              : `Reminders were emailed to ${sent} manager(s).\n\n`) : "") +
            `${publicAppOrigin()}/#/analytics`,
        });
      } catch (e: any) {
        logger.error("Admin roll-up failed", { error: e?.message });
      }
    }

    logger.info("monthlyReminder done", {
      month,
      submitted: managers.length - outstanding.length,
      outstanding: outstanding.length,
      remindersSent: sent,
    });
  }
);
