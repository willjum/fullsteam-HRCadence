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
export const APP_URL = defineString("APP_URL", { default: "https://hrcadence.web.app" });
/** TESTING: when non-empty, ALL mail is redirected to this address (subjects
 *  get a [TEST → real-recipients] prefix). Empty = normal sending. */
export const MAIL_OVERRIDE_TO = defineString("MAIL_OVERRIDE_TO", { default: "" });
export const SMTP_USER = defineSecret("SMTP_USER");
export const SMTP_PASS = defineSecret("SMTP_PASS");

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

// ── Branded card email (HrCadence identity: ember-rose on white card) ───────
export interface CardEmail {
  to: string[];
  subject: string;
  intro: string;
  rows: [string, string][];
  /** Optional quoted block (AI summary, note text, urgent description). */
  quote?: { label: string; text: string };
  cta?: { label: string; url: string };
}

function esc(s: string): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** Sends one card email; returns the ACTUAL recipient list used (post-override)
 *  or null on failure. Caller handles the timeline echo. */
export async function sendCardEmail(
  transport: nodemailer.Transporter,
  e: CardEmail
): Promise<string[] | null> {
  const override = MAIL_OVERRIDE_TO.value().trim();
  const to = override ? [override] : e.to;
  const subject = override ? `[TEST → ${e.to.join(", ")}] ${e.subject}` : e.subject;
  if (override) logger.warn("MAIL_OVERRIDE_TO active — mail redirected", { override });
  if (!to.length) return null;

  const rowsHtml = e.rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 12px;background:#faf7f7;font-weight:600;width:130px;border:1px solid #f0e4e5;color:#4b2e32;font-size:13px">${esc(k)}</td>` +
        `<td style="padding:8px 12px;border:1px solid #f0e4e5;color:#1f2937;font-size:13px">${esc(v)}</td></tr>`
    )
    .join("");

  const quoteHtml = e.quote
    ? `<div style="background:#fdf5f5;border-left:4px solid #E8707B;padding:12px 16px;border-radius:0 6px 6px 0;margin:0 0 20px">` +
      `<div style="font-size:11px;font-weight:700;color:#b25560;text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px">${esc(e.quote.label)}</div>` +
      `<div style="font-size:14px;line-height:1.6;color:#374151;white-space:pre-wrap">${esc(e.quote.text)}</div></div>`
    : "";

  const ctaHtml = e.cta
    ? `<a href="${esc(e.cta.url)}" style="display:inline-block;background:#E8707B;color:#ffffff;padding:10px 22px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px">${esc(e.cta.label)} →</a>`
    : "";

  const html =
    `<div style="font-family:Arial,Helvetica,sans-serif;max-width:620px;color:#1f2937">` +
    `<div style="background:#1c1217;padding:18px 24px;border-radius:10px 10px 0 0">` +
    `<span style="color:#E8707B;font-size:17px;font-weight:700;letter-spacing:-.3px">HrCadence</span>` +
    `<span style="color:#9b8e91;font-size:12px"> &nbsp;·&nbsp; HR Territory Updates</span></div>` +
    `<div style="border:1px solid #f0e4e5;border-top:none;padding:24px;border-radius:0 0 10px 10px;background:#ffffff">` +
    `<p style="margin:0 0 16px;font-size:14px;line-height:1.6">${esc(e.intro)}</p>` +
    `<table style="width:100%;border-collapse:collapse;margin-bottom:20px">${rowsHtml}</table>` +
    quoteHtml +
    ctaHtml +
    `</div>` +
    `<div style="font-size:11px;color:#9ca3af;margin-top:12px">Sent automatically by HrCadence · Full Steam Staffing · do not reply — respond in the dashboard.</div>` +
    `</div>`;

  const text =
    `${e.intro}\n\n` +
    e.rows.map(([k, v]) => `${k}: ${v}`).join("\n") +
    (e.quote ? `\n\n${e.quote.label}:\n${e.quote.text}` : "") +
    (e.cta ? `\n\n${e.cta.label}: ${e.cta.url}` : "");

  try {
    await transport.sendMail({ from: MAIL_FROM.value(), to, subject, text, html });
    return to;
  } catch (err: any) {
    logger.error("sendCardEmail failed", { subject: e.subject, error: err?.message });
    return null;
  }
}
