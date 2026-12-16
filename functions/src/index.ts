import { setGlobalOptions } from "firebase-functions";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { defineSecret } from "firebase-functions/params";
import * as logger from "firebase-functions/logger";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

initializeApp();
setGlobalOptions({ maxInstances: 10 });

export { monthlyReminder } from "./reminders";
export { notifyOnSubmissionWrite } from "./notifications";
export { sendSupport } from "./support";

const ANTHROPIC_API_KEY = defineSecret("ANTHROPIC_API_KEY");

// Easily swappable — one structured-output call per submission, low volume
// (≤ ~25/month), so quality > cost.
const MODEL = "claude-sonnet-5";

/** formData key → flag key (see MONTHLY_UPDATE_FORM.md). */
const FIELD_TO_FLAG: Record<string, string> = {
  hrResponseDelays: "hrResponseDelays",
  sopUpdates: "sopUpdatesNeeded",
  protectedLeave: "protectedLeave",
  exitInterview: "exitInterview",
  supportNeeded: "supportNeeded",
  recurringQuestions: "recurringQuestions",
};

const FIELD_LABELS: Record<string, string> = {
  hrResponseDelays: "Delayed HR response times this month",
  sopUpdates: "SOPs requiring clarification, updates, or training",
  protectedLeave: "Internal staff on protected leave needing an HR update",
  exitInterview: "Exit interview feedback relevant to HR",
  supportNeeded: "Support, guidance, or follow-up needed from HR",
  recurringQuestions: "Recurring questions from Operations / unclear processes",
  additionalContext: "Additional context",
  // urgent_flag type (TAB1)
  urgentIssue: "What's urgent / what's needed from HR",
  urgentWho: "Who's involved",
};

const ANALYSIS_TOOL = {
  name: "record_analysis",
  description: "Record the structured analysis of an HR territory update.",
  input_schema: {
    type: "object" as const,
    properties: {
      summary: {
        type: "string",
        description:
          "2-3 sentence factual summary of the update for an HR reviewer scanning a feed. Lead with the most actionable item. No preamble.",
      },
      flags: {
        type: "object",
        description:
          "true ONLY when the answer describes a genuine issue, request, or item needing HR attention. 'N/A', 'none', 'no', or blank ⇒ false. Judge by MEANING, not presence of text.",
        properties: {
          hrResponseDelays: { type: "boolean" },
          sopUpdatesNeeded: { type: "boolean" },
          protectedLeave: { type: "boolean" },
          exitInterview: { type: "boolean" },
          supportNeeded: { type: "boolean" },
          recurringQuestions: { type: "boolean" },
        },
        required: [
          "hrResponseDelays",
          "sopUpdatesNeeded",
          "protectedLeave",
          "exitInterview",
          "supportNeeded",
          "recurringQuestions",
        ],
      },
      urgent: {
        type: "boolean",
        description:
          "true only if any flagged item is time-sensitive (e.g. active protected-leave situation needing response, legal/compliance exposure, employee-relations issue that can't wait for the monthly cycle).",
      },
    },
    required: ["summary", "flags", "urgent"],
  },
};

export const aiSummary = onDocumentCreated(
  {
    document: "submissions/{id}",
    secrets: [ANTHROPIC_API_KEY],
    timeoutSeconds: 120,
  },
  async (event) => {
    const snap = event.data;
    if (!snap) return;
    const s = snap.data();

    // Idempotence: never overwrite an existing summary. NOTE: this guard reads
    // the CREATE-TIME snapshot, which can never contain aiSummary — it only
    // protects against manual re-invocation. If `retry: true` is ever enabled,
    // replace with a fresh getFirestore().doc(...).get() check, or retries
    // will double-call the API.
    if (s.aiSummary) return;
    // K3 import guard: never re-run AI over historical records (their
    // legacy AI summaries are imported into the aiSummary field directly).
    if (s.imported === true) return;

    const formData: Record<string, string> = s.formData ?? {};
    const answers = Object.entries(FIELD_LABELS)
      .filter(([k]) => formData[k] !== undefined)
      .map(([k, label]) => `### ${label}\n${formData[k] || "(blank)"}`)
      .join("\n\n");

    const typeLabel =
      s.type === "mid_month"
        ? "Mid-Month Update"
        : s.type === "urgent_flag"
          ? "Urgent Flag (manager-declared, off-cycle)"
          : "Full Monthly Update";

    let res: Response;
    try {
      res = await fetch("https://api.anthropic.com/v1/messages", {
        signal: AbortSignal.timeout(60_000), // fail fast, don't burn 120s
        method: "POST",
        headers: {
        "content-type": "application/json",
        "x-api-key": ANTHROPIC_API_KEY.value(),
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 1024,
        tools: [ANALYSIS_TOOL],
        tool_choice: { type: "tool", name: "record_analysis" },
        messages: [
          {
            role: "user",
            content: `You are analyzing a staffing-company territory manager's ${typeLabel} for the HR review dashboard.

Territory: ${s.territory}
Reporting month: ${s.reportingMonth}
Submitted by: ${s.submitterName}

Answers:

${answers || "(no answers provided)"}

Record your analysis with the record_analysis tool. Remember: flag by meaning — "N/A"/"none"/"nothing this month" means NO flag, even though the field is filled in.`,
            },
          ],
        }),
      });
    } catch (e: any) {
      logger.error("Anthropic fetch failed", {
        id: event.params.id,
        error: e?.message ?? String(e),
      });
      return; // leave doc untouched — UI shows "summary pending"
    }

    if (!res.ok) {
      logger.error("Anthropic API error", {
        id: event.params.id,
        status: res.status,
        body: (await res.text()).slice(0, 500),
      });
      return; // leave doc untouched — UI shows "summary pending"
    }

    const data = (await res.json()) as any;
    const toolUse = (data.content ?? []).find(
      (b: any) => b.type === "tool_use" && b.name === "record_analysis"
    );
    if (!toolUse) {
      logger.error("No tool_use block in response", { id: event.params.id });
      return;
    }

    const { summary, flags, urgent } = toolUse.input as {
      summary: string;
      flags: Record<string, boolean>;
      urgent: boolean;
    };

    // Belt & braces: only known flag keys, coerced to booleans.
    const cleanFlags: Record<string, boolean> = {};
    for (const key of Object.values(FIELD_TO_FLAG)) {
      cleanFlags[key] = flags?.[key] === true;
    }

    await getFirestore()
      .collection("submissions")
      .doc(event.params.id)
      .update({
        aiSummary: String(summary ?? "").trim(),
        flags: cleanFlags,
        urgent: urgent === true,
        updatedAt: new Date().toISOString(),
      });

    logger.info("aiSummary written", {
      id: event.params.id,
      urgent,
      flags: cleanFlags,
    });
  }
);
