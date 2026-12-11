import type { Role, Status } from "../lib/constants";

export interface AppUser {
  email: string; // doc id = email
  displayName: string;
  role: Role;
  territories: string[]; // hr scoping; admin/executive see all; submitter ignores
  /** For submitters (and hr who also submit): the territory THEY report on.
   *  Drives the form default + reminder emails (territory → manager email). */
  ownTerritory?: string;
  /** Feature flag: sees the reworked dashboard (DASHBOARD-REWORK.md).
   *  Admin-toggled per user in the Users tab; remove gate at default-on. */
  dashboardRework?: boolean;
  active: boolean;
}

export interface SubmissionFlags {
  hrResponseDelays: boolean;
  sopUpdatesNeeded: boolean;
  protectedLeave: boolean;
  exitInterview: boolean;
  supportNeeded: boolean;
  recurringQuestions: boolean;
}

export interface TimelineNote {
  author: string;
  avatar: string;
  content: string;
  eventType: string; // "note" | "status_change" | "created" | ...
  createdAt: string; // ISO
}

export interface Submission {
  id: string;
  type: "monthly_update" | "mid_month" | "urgent_flag";
  territory: string; // scoping key + heatmap dimension
  submittedBy: string; // email
  submitterName: string;
  reportingMonth: string; // "2026-07"
  status: Status;
  urgent: boolean; // AI-derived; MUST be created false (rules enforce)
  /** AI-derived. ABSENT on create (rules reject client-sent values);
   *  written only by the Cloud Function via Admin SDK. */
  flags?: SubmissionFlags;
  aiSummary?: string;
  formData: Record<string, string>;
  notes: TimelineNote[];
  createdAt: string;
  updatedAt: string;
}
