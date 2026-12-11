// ─── The type/form-config engine (the scalability mechanism) ─────────────────
// A new submission kind = a new SubmissionTypeConfig in src/forms/registry.ts.
// No schema migration, no new components — field values land in
// submission.formData[field.id].

export interface FormField {
  id: string;
  label: string;
  type: "text" | "textarea" | "number" | "date" | "select" | "radio";
  required?: boolean;
  options?: string[];
  hint?: string;
  /** Render + validate only when another field has (or doesn't have) a value. */
  showIf?: { field: string; value?: string | string[]; notValue?: string | string[] };
}

export interface FormStep {
  title: string;
  fields: FormField[];
}

export interface SubmissionTypeConfig {
  id: "monthly_update" | "mid_month" | "urgent_flag";
  label: string;
  description: string;
  steps: FormStep[];
  /** Enforce one submission per (territory, reportingMonth)? */
  onePerMonth: boolean;
}

export function isFieldVisible(
  field: FormField,
  values: Record<string, string>
): boolean {
  if (!field.showIf) return true;
  const v = values[field.showIf.field] ?? "";
  if (field.showIf.value !== undefined) {
    const want = Array.isArray(field.showIf.value) ? field.showIf.value : [field.showIf.value];
    return want.includes(v);
  }
  if (field.showIf.notValue !== undefined) {
    const not = Array.isArray(field.showIf.notValue) ? field.showIf.notValue : [field.showIf.notValue];
    return !not.includes(v);
  }
  return true;
}
