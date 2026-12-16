import { randomUUID } from "node:crypto";
import { defineSecret, defineString } from "firebase-functions/params";
import * as logger from "firebase-functions/logger";
import * as nodemailer from "nodemailer";

// ── Shared mail config (single definition point — params may not be
// defined twice across the codebase) ─────────────────────────────────────────
export const SMTP_HOST = defineString("SMTP_HOST");
export const SMTP_PORT = defineString("SMTP_PORT", { default: "465" });
export const MAIL_FROM = defineString("MAIL_FROM", {
  description: "From header, e.g. \"Full Steam HR <notifications@fullsteamstaffing.com>\"",
});
const DEFAULT_APP_ORIGIN = "https://hrcadence.fullsteamstaffing.ai";
const APP_URL = defineString("APP_URL", {
  default: DEFAULT_APP_ORIGIN,
  description: "Public app origin for email links and images, without a trailing slash.",
});
/** TESTING: when non-empty, non-pilot mail is redirected to this address (subjects
 *  get a [TEST → real-recipients] prefix). Empty = normal sending. */
export const MAIL_OVERRIDE_TO = defineString("MAIL_OVERRIDE_TO", { default: "" });
/** PILOT (Council P1): comma-separated territory names whose mail goes to the
 *  REAL recipients even while MAIL_OVERRIDE_TO is set — scopes both mail
 *  streams to a 1–2 territory pilot without a global flip. Empty = no pilot. */
export const PILOT_TERRITORIES = defineString("PILOT_TERRITORIES", { default: "" });

export function pilotTerritories(): string[] {
  return PILOT_TERRITORIES.value()
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

/** Scope the event before selecting recipients. A configured pilot must
 * never send outside its list, even if the override is accidentally empty. */
export function mailRoute(territory: string) {
  const pilot = pilotTerritories();
  if (pilot.includes(territory)) return { mode: "real" } as const;
  const override = MAIL_OVERRIDE_TO.value().trim();
  if (override) return { mode: "test", override } as const;
  return { mode: pilot.length ? "skip" : "real" } as const;
}
export const SMTP_USER = defineSecret("SMTP_USER");
export const SMTP_PASS = defineSecret("SMTP_PASS");

/** The deployment default can still be empty in a local email render. */
export function publicAppOrigin(): string {
  return APP_URL.value().trim().replace(/\/+$/, "") || DEFAULT_APP_ORIGIN;
}

export function monthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return ym;
  return new Date(y, m - 1, 1).toLocaleString("en-US", { month: "long", year: "numeric" });
}

export function makeTransport() {
  const port = Number(SMTP_PORT.value());
  return nodemailer.createTransport({
    host: SMTP_HOST.value(),
    port,
    secure: port === 465,
    requireTLS: port !== 465, // never fall back to plaintext auth on 587
    auth: { user: SMTP_USER.value(), pass: SMTP_PASS.value() },
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 30_000,
  });
}

// ── Branded card email — "Kalends Pulse" template (fka HrCadence) (Astra, 2026-12-12) ────
// Markup lives VERBATIM in emailTemplate.ts; Handlebars renders it with HTML
// escaping ON, so every slot below is safe for manager-authored free text.
import Handlebars = require("handlebars");
import { PULSE_EMAIL_TEMPLATE } from "./emailTemplate";

// The masthead GIF plays once. Give each message its own image URL so a
// second message in the same inbox can start at frame one. Adapt only the
// GIF slot before rendering. The supplied template, Outlook PNG and links
// stay unchanged.
const renderPulseEmail = Handlebars.compile(
  PULSE_EMAIL_TEMPLATE.replace(/(src="{{pulse_base_url}}\/kalends-[^"]+\.gif)"/, '$1?play={{animation_key}}"')
);

export interface CardEmail {
  to: string[];
  subject: string;
  /** Eyebrow badge, e.g. "New Submission", "URGENT FLAG", "Resolved". */
  subjectContext: string;
  intro: string;
  urgent: boolean; // flips masthead/CTA to the deep-red escalation variant
  territory: string;
  typeLabel: string;
  monthLabel: string;
  submittedBy: string;
  statusLabel: string;
  /** Optional quoted block (AI summary, note text, urgent description). */
  quote?: { label: string; text: string };
  cta: { label: string; url: string };
}

/** Sends one card email; returns the ACTUAL recipient list used (post-override)
 *  or null on failure. Caller handles the timeline echo. */
export async function sendCardEmail(
  transport: nodemailer.Transporter,
  e: CardEmail
): Promise<string[] | null> {
  // Pilot territories bypass the test override (scoping decided per
  // territory BEFORE the override, per Council P1) — everything else stays
  // redirected while MAIL_OVERRIDE_TO is set.
  const route = mailRoute(e.territory);
  if (route.mode === "skip") return null;
  const override = route.mode === "test" ? route.override : "";
  const to = override ? [override] : e.to;
  const subject = override ? `[TEST → ${e.to.join(", ")}] ${e.subject}` : e.subject;
  if (override) logger.warn("MAIL_OVERRIDE_TO active — mail redirected", { override });
  if (!to.length) return null;

  // Handlebars escapes every {{slot}}; pulse GIFs are served from hosting.
  const html = renderPulseEmail({
    subject_context: e.subjectContext,
    intro: e.intro,
    territory: e.territory,
    type: e.typeLabel,
    month: e.monthLabel,
    submitted_by: e.submittedBy,
    status: e.statusLabel,
    quote_label: e.quote?.label,
    quote_text: e.quote?.text,
    cta_label: e.cta.label,
    cta_url: e.cta.url,
    urgent: e.urgent,
    pulse_base_url: `${publicAppOrigin()}/email`,
    // Shared by all recipients of this message. Never derive from HR data
    // or record it in the timeline.
    animation_key: randomUUID(),
  });

  const rows: [string, string][] = [
    ["Territory", e.territory],
    ["Type", e.typeLabel],
    ["Month", e.monthLabel],
    ["Submitted by", e.submittedBy],
    ["Status", e.statusLabel],
  ];
  const text =
    `${e.intro}\n\n` +
    rows.map(([k, v]) => `${k}: ${v}`).join("\n") +
    (e.quote ? `\n\n${e.quote.label}:\n${e.quote.text}` : "") +
    `\n\n${e.cta.label}: ${e.cta.url}`;

  try {
    await transport.sendMail({ from: MAIL_FROM.value(), to, subject, text, html });
    return to;
  } catch (err: any) {
    logger.error("sendCardEmail failed", { subject: e.subject, error: err?.message });
    return null;
  }
}
