import { useEffect, useMemo, useRef, useState } from "react";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "../lib/auth";
import { useTheme } from "../theme/ThemeContext";
import { TERRITORIES } from "../lib/constants";
import { createSubmission, monthLabel } from "../lib/submissions";
import { isFieldVisible } from "../types/formConfig";
import {
  currentReportingMonth,
  getType,
  reportingMonthOptions,
  TYPES,
} from "./registry";
import type { Submission } from "../types/models";
import { useDialogFocus } from "../components/ui/useDialogFocus";
import { useDraftGuard } from "../components/ui/DraftGuard";
import FieldInput from "./FieldInput";
import MonthlyForm from "./MonthlyForm";
import QuickUpdate from "./QuickUpdate";
import { isQuickType, type QuickType } from "./quickFields";
import { loadDraft, type MonthlyDraft } from "../lib/monthlyDrafts";
import type { MonthlySlot } from "./monthly";
import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";

interface FormProps {
  initialType?: Submission["type"];
  draft?: MonthlyDraft;
  onClose: (submitted: boolean) => void;
}

export default function FormModal(props: FormProps) {
  const { appUser } = useAuth();
  const [monthly, setMonthly] = useState<{ slot: MonthlySlot; draft?: MonthlyDraft } | null>(() =>
    props.draft ? { slot: { territory: props.draft.territory, reportingMonth: props.draft.reportingMonth }, draft: props.draft } : null);
  const [basics, setBasics] = useState<MonthlySlot>();
  const [quick, setQuick] = useState<QuickType | null>(() => isQuickType(props.initialType) ? props.initialType : null);
  if (monthly && appUser?.dashboardRework && (!appUser.ownTerritory || appUser.ownTerritory === monthly.slot.territory)) {
    return <MonthlyForm me={appUser} slot={monthly.slot} initial={monthly.draft}
      onClose={props.onClose} onBack={() => { setBasics(monthly.slot); setMonthly(null); }} />;
  }
  if (quick && appUser?.dashboardRework) {
    return <QuickUpdate key={quick} type={quick} me={appUser} initial={basics}
      onClose={props.onClose} changeType={slot => { setBasics(slot); setQuick(null); }} />;
  }
  return <UpdatePicker {...props} initialType={appUser?.dashboardRework ? undefined : props.initialType}
    basics={basics} startMonthly={(slot, draft) => setMonthly({slot, draft})}
    startQuick={(type, slot) => { setBasics(slot); setQuick(type); }} />;
}

function UpdatePicker({ initialType, onClose, basics, startMonthly, startQuick }: FormProps & {
  basics?: MonthlySlot;
  startMonthly: (slot: MonthlySlot, draft?: MonthlyDraft) => void;
  startQuick: (type: QuickType, slot: MonthlySlot) => void;
}) {
  const { theme } = useTheme();
  const { appUser } = useAuth();

  const [typeId, setTypeId] = useState<string>(initialType ?? "monthly_update");
  const [territory, setTerritory] = useState(appUser?.ownTerritory ?? basics?.territory ?? "");
  const [reportingMonth, setReportingMonth] = useState(basics?.reportingMonth ?? currentReportingMonth());
  const [values, setValues] = useState<Record<string, string>>({});
  const [step, setStep] = useState(0); // 0 = Basics, then config.steps
  const [touchedNext, setTouchedNext] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const config = getType(typeId);
  // Urgent Flags are "right now" by definition — month auto-stamped, no picker.
  const monthLocked = config.id === "urgent_flag";
  const effectiveMonth = monthLocked ? currentReportingMonth() : reportingMonth;
  const totalSteps = config.steps.length + 1;
  const territoryLocked = Boolean(appUser?.ownTerritory);
  const monthlySetup = step === 0 && typeId === "monthly_update" && appUser?.dashboardRework;

  const [checking, setChecking] = useState(false);
  const { guard, confirmation } = useDraftGuard(!done && Object.values(values).some(v => v.trim()));
  const dismiss = () => { if (!submitting) guard(() => onClose(done)); };
  const dialog = useDialogFocus(dismiss);
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    body.current?.scrollTo(0, 0);
    dialog.current?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  }, [step, done, dialog]);
  useEffect(() => {
    if (error) body.current?.querySelector('[role="alert"]')?.scrollIntoView({ block: "nearest" });
    else if (touchedNext) body.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [error, touchedNext]);

  const stepFields = useMemo(
    () =>
      step === 0
        ? []
        : config.steps[step - 1].fields.filter((f) => isFieldVisible(f, values)),
    [step, config, values]
  );

  const basicsValid = territory !== "" && reportingMonth !== "";
  const stepValid =
    step === 0
      ? basicsValid
      : stepFields.every((f) => !f.required || (values[f.id] ?? "").trim() !== "");

  const next = async () => {
    setTouchedNext(true);
    if (!stepValid) return;
    setError(null);

    // Leaving Basics on a one-per-month type → early courtesy check against
    // the AUTHORITATIVE claim doc (sees any filer, not just records this
    // user can read — Council P1). The database still enforces it at submit
    // regardless of what this check sees.
    if (step === 0 && config.onePerMonth && appUser) {
      setChecking(true);
      try {
        const claim = await getDoc(doc(db, "monthlyClaims", `${territory}_${reportingMonth}`));
        if (claim.exists()) {
          setError(`A ${config.label} for ${territory} — ${monthLabel(reportingMonth)} is already on file. Use a Mid-Month Update to add more this month.`);
          return;
        }
        const snap = await getDocs(
          query(collection(db, "submissions"), where("submittedBy", "==", appUser.email))
        );
        const dup = snap.docs.some(d => {
          const s = d.data();
          return s.type === config.id && s.territory === territory && s.reportingMonth === reportingMonth;
        });
        if (dup) {
          setError(`A ${config.label} for ${territory} — ${monthLabel(reportingMonth)} was already submitted. Use a Mid-Month Update to add more this month.`);
          return;
        }
      } catch (e: any) {
        // A denied claim read (out-of-scope territory) is not a failure —
        // this check is a courtesy; the database enforces it at submit.
        if (e?.code !== "permission-denied") {
          setError("We couldn’t check for an existing update. Please try again.");
          return;
        }
      } finally {
        setChecking(false);
      }
      if (!dialog.current?.open) return;
      if (appUser.dashboardRework) {
        setChecking(true);
        try {
          const slot = { territory, reportingMonth };
          const draft = await loadDraft(appUser.email, slot);
          if (dialog.current?.open) startMonthly(slot, draft ?? undefined);
        } catch {
          setError("We couldn’t check your private drafts. Check your connection and try again.");
        } finally {
          setChecking(false);
        }
        return;
      }
    }

    setTouchedNext(false);
    setStep((s) => Math.min(s + 1, totalSteps - 1));
  };

  const submit = async () => {
    setTouchedNext(true);
    if (!stepValid || !appUser) return;
    setSubmitting(true);
    setError(null);
    try {
      const formData: Record<string, string> = {};
      for (const st of config.steps)
        for (const f of st.fields)
          if (isFieldVisible(f, values) && (values[f.id] ?? "").trim() !== "")
            formData[f.id] = values[f.id].trim();
      await createSubmission(appUser, {
        type: config.id,
        territory,
        reportingMonth: effectiveMonth,
        formData,
      });
      setDone(true);
    } catch (e: any) {
      // Distinguish a concurrent filing from an unrelated permission change.
      if (config.onePerMonth && e?.code === "permission-denied") {
        const receipt = await getDoc(doc(db, "monthlyClaims", `${territory}_${effectiveMonth}`)).catch(() => null);
        setError(receipt?.exists()
          ? `A ${config.label} for ${territory} — ${monthLabel(effectiveMonth)} is already on file. Use a Mid-Month Update to add more this month.`
          : "We couldn’t file this report. Your answers are still here. Check your access or try again.");
      } else {
        setError(e?.message ?? "Submission failed — try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const selectStyle = {
    background: theme.selectBg,
    border: `1px solid ${theme.selectBorder}`,
    color: theme.selectColor,
  };

  return (
    <dialog className={monthlySetup ? "k-dialog k-form mf-setup" : "k-dialog k-form"} ref={dialog} aria-labelledby="update-title"
      onClick={e => { if (e.target === e.currentTarget) dismiss(); }}>
        <div
          className="w-full flex flex-col overflow-hidden k-form-inner"
          style={{
            background: theme.drawerBg,
            border: `1px solid ${theme.drawerBorder}`,
            boxShadow: theme.drawerShadow,
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between px-6 py-4 shrink-0"
            style={{ borderBottom: `1px solid ${theme.drawerHeaderBorder}` }}
          >
            <div>
              <h2 id="update-title" tabIndex={-1} aria-live="polite" className="font-semibold" style={{ color: theme.drawerTitle }}>
                {done ? "Update submitted" : "New Update"}
              </h2>
              {!done && (
                <p className="text-xs mt-0.5" style={{ color: theme.drawerMeta }}>
                  {monthlySetup ? "Confirm the report type and month." :
                    <>Step {step + 1} of {totalSteps} · {step === 0 ? "Basics" : config.steps[step - 1].title}</>}
                </p>
              )}
            </div>
            <button
              aria-label="Close"
              onClick={dismiss} disabled={submitting}
              className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
              style={{
                background: theme.drawerCloseBg,
                border: `1px solid ${theme.drawerCloseBorder}`,
                color: theme.drawerCloseColor,
              }}
            >
              <X size={15} />
            </button>
          </div>

          {/* Body */}
          <div ref={body} className="flex-1 min-h-0 overflow-y-auto p-6">
            {done ? (
              <div className="flex flex-col items-center text-center gap-3 py-8">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center"
                  style={{ background: theme.approveBtnBg, border: `1px solid ${theme.approveBtnBorder}` }}
                >
                  <Check size={22} style={{ color: theme.approveBtnColor }} />
                </div>
                <h3 className="font-semibold" style={{ color: theme.panelTitle }}>
                  {config.label} — {territory}
                </h3>
                <p className="text-sm max-w-sm" style={{ color: theme.emptySub }}>
                  Submitted for {monthLabel(effectiveMonth)}. HR will review it;
                  an AI summary is generated automatically.
                </p>
              </div>
            ) : step === 0 ? (
              <fieldset disabled={checking} className="flex flex-col gap-5 min-w-0">
                {/* Type */}
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: theme.drawerDetailKey }}>
                    Submission type
                  </label>
                  <div className="flex flex-col gap-2">
                    {TYPES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        aria-pressed={monthlySetup && isQuickType(t.id) ? undefined : typeId === t.id}
                        onClick={() => {
                          if (typeId === t.id || checking) return;
                          guard(() => {
                            if (monthlySetup && isQuickType(t.id)) {
                              startQuick(t.id, { territory, reportingMonth });
                              return;
                            }
                            setTypeId(t.id);
                            setValues({});
                            setError(null);
                            setTouchedNext(false);
                          });
                        }}
                        className="text-left rounded-xl p-4 cursor-pointer relative"
                        style={
                          typeId === t.id
                            ? {
                                background: theme.navActiveBg,
                                border: `1px solid ${theme.navActiveBorder}`,
                              }
                            : {
                                background: theme.panelBg,
                                border: `1px solid ${theme.panelBorder}`,
                              }
                        }
                      >
                        <div
                          className="text-sm font-medium"
                          style={{ color: typeId === t.id ? theme.navActiveText : theme.rowTitle }}
                        >
                          {t.label}
                        </div>
                        <div className="text-xs mt-0.5" style={{ color: theme.emptySub }}>
                          {monthlySetup ? (t.id === "monthly_update" ? "Six questions. Your private draft saves automatically."
                            : t.id === "mid_month" ? "Share just the topics that changed."
                            : "Ask HR to address a time-sensitive issue.") : t.description}
                        </div>
                        {monthlySetup && isQuickType(t.id) &&
                          <ChevronRight className="qu-open" size={17} aria-hidden />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Territory */}
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: theme.drawerDetailKey }}>
                    Territory
                  </label>
                  <select
                    aria-label="Territory"
                    aria-invalid={touchedNext && !territory}
                    value={territory}
                    onChange={(e) => setTerritory(e.target.value)}
                    disabled={territoryLocked}
                    className="w-full text-sm rounded-xl px-3 py-2.5 cursor-pointer disabled:cursor-not-allowed disabled:opacity-70"
                    style={selectStyle}
                  >
                    <option value="">— select territory —</option>
                    {TERRITORIES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                  {territoryLocked && (
                    <p className="text-xs mt-1" style={{ color: theme.emptySub }}>
                      Locked to your territory.
                    </p>
                  )}
                  {touchedNext && territory === "" && (
                    <p className="text-xs mt-1" style={{ color: theme.urgentAlertText }}>
                      Select a territory.
                    </p>
                  )}
                </div>

                {/* Reporting month (auto-stamped for Urgent Flags) */}
                {!monthLocked && (
                  <div>
                    <label className="block text-sm font-medium mb-2" style={{ color: theme.drawerDetailKey }}>
                      Reporting month
                    </label>
                    <select
                      aria-label="Reporting month"
                      value={reportingMonth}
                      onChange={(e) => setReportingMonth(e.target.value)}
                      className="w-full text-sm rounded-xl px-3 py-2.5 cursor-pointer"
                      style={selectStyle}
                    >
                      {!reportingMonthOptions().some(m => m.value === reportingMonth) &&
                        <option value={reportingMonth}>{monthLabel(reportingMonth)}</option>}
                      {reportingMonthOptions().map((m) => (
                        <option key={m.value} value={m.value}>{m.label}</option>
                      ))}
                    </select>
                  </div>
                )}
              </fieldset>
            ) : (
              <div className="flex flex-col gap-6">
                {stepFields.map((f) => {
                  const invalid = touchedNext && !!f.required && (values[f.id] ?? "").trim() === "";
                  return (
                    <div key={f.id}>
                      <label htmlFor={"update-" + f.id} className="block text-sm font-medium mb-2 leading-snug" style={{ color: theme.drawerDetailKey }}>
                        {f.label}
                        {!f.required && (
                          <span className="ml-1 font-normal" style={{ color: theme.emptySub }}>
                            (optional)
                          </span>
                        )}
                      </label>
                      <FieldInput
                        field={f}
                        value={values[f.id] ?? ""}
                        onChange={(v) => setValues((prev) => ({ ...prev, [f.id]: v }))}
                        invalid={invalid}
                      />
                      {invalid && (
                        <p className="text-xs mt-1" style={{ color: theme.urgentAlertText }}>
                          Required — enter “N/A” if there's nothing to report.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {error && (
              <p role="alert"
                className="text-sm mt-4 rounded-xl p-3"
                style={{
                  background: theme.urgentAlertBg,
                  border: `1px solid ${theme.urgentAlertBorder}`,
                  color: theme.urgentAlertText,
                }}
              >
                {error}
              </p>
            )}
          </div>

          {/* Footer */}
          <div
            className="flex items-center justify-between px-6 py-4 shrink-0"
            style={{ borderTop: `1px solid ${theme.drawerActionBorder}` }}
          >
            {done ? (
              <button
                onClick={dismiss} disabled={submitting}
                className="ml-auto text-sm rounded-lg px-4 py-2 font-medium cursor-pointer"
                style={{ background: theme.ctaBg, border: `1px solid ${theme.ctaBorder}`, color: theme.ctaText }}
              >
                Done
              </button>
            ) : (
              <>
                {monthlySetup ? <button className="mf-cancel" onClick={dismiss}>Cancel</button> : <button
                  onClick={() => {
                    setTouchedNext(false);
                    setStep((s) => Math.max(0, s - 1));
                  }}
                  disabled={step === 0 || submitting}
                  className="flex items-center gap-1.5 text-sm rounded-lg px-3 py-2 cursor-pointer disabled:opacity-40"
                  style={{ background: theme.clearBg, border: `1px solid ${theme.clearBorder}`, color: theme.clearText }}
                >
                  <ChevronLeft size={14} /> Back
                </button>}
                {!monthlySetup && <div className="flex items-center gap-1.5">
                  {Array.from({ length: totalSteps }, (_, i) => (
                    <div
                      key={i}
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ background: i <= step ? theme.navActiveBarColor : theme.progressTrackBg }}
                    />
                  ))}
                </div>}
                {step < totalSteps - 1 ? (
                  <button
                    onClick={next} disabled={checking}
                    className="flex items-center gap-1.5 text-sm rounded-lg px-4 py-2 font-medium cursor-pointer"
                    style={monthlySetup ? undefined : { background: theme.ctaBg, border: `1px solid ${theme.ctaBorder}`, color: theme.ctaText }}
                  >
                    {checking ? "Checking…" : "Next"} <ChevronRight size={14} />
                  </button>
                ) : (
                  <button
                    onClick={submit}
                    disabled={submitting}
                    className="flex items-center gap-1.5 text-sm rounded-lg px-4 py-2 font-medium cursor-pointer disabled:opacity-60"
                    style={{ background: theme.approveBtnBg, border: `1px solid ${theme.approveBtnBorder}`, color: theme.approveBtnColor }}
                  >
                    {submitting ? "Submitting…" : "Submit update"}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      {confirmation}
    </dialog>
  );
}
