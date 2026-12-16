import { useRef, useState } from "react";
import {
  ArrowDownWideNarrow, CalendarDays, ChevronDown, Files, Flag, Layers, MapPin,
  SlidersHorizontal, UserRound, X, type LucideIcon,
} from "lucide-react";
import { monthLabel, TYPE_LABELS } from "../../lib/submissions";
import { useNav } from "../../lib/navigation";
import { useDialogFocus } from "../ui/useDialogFocus";
import { defaults, matchesFor, listTab, SORT_LABELS, type FeedFilters, type ListEntry } from "../../rework/submissionList";
import { TOPICS } from "../../rework/topics";
import type { FeedProps } from "./SubmissionsPage";

type Selection = Record<string, string>;
const tabs = { all: "All submissions", open: "Open", resolved: "Resolved" } as const;
const sources = { all: "All sources", kalends: "Kalends", imported: "Imported" };
const statuses = {
  all: "All statuses", open: "All open", new: "New", pending: "Pending review",
  overdue: "Overdue review", in_review: "In review", follow_up: "Open follow-ups",
  waiting: "Waiting for manager", replied: "Manager replied", resolved: "Resolved", legacy: "Legacy pending",
};
const scopes = { review: "Review records", own: "My submissions", all: "All visible" };
const allTypes = { all: "All types", ...TYPE_LABELS };
const topics = { "": "All categories", ...Object.fromEntries(TOPICS.map(t => [t, t])) };
const choices = (values: Selection) => Object.entries(values).map(([value, text]) =>
  <option key={value} value={value}>{text}</option>);

type Props = Pick<FeedProps, "filters" | "updateFilters" | "clearSearch"> & {
  rows: ListEntry[];
  count: number;
  showScope: boolean;
  query: string;
};

function Picker<T extends string>({ label, options, value, change, icon: Icon, clear, short }: {
  label: string; options: Record<T, string>; value: T; change: (value: T) => void;
  icon: LucideIcon; clear?: () => void; short?: boolean;
}) {
  return (
    <div className={"sl-control sl-picker" + (short ? " sl-sort" : "")} data-active={!!clear || (short && value !== defaults.sort) || undefined}
      title={label + " · " + options[value]}>
      <Icon size={16} aria-hidden /><span>{options[value]}</span>
      <select aria-label={label} value={value} onChange={e => change(e.target.value as T)}>{choices(options)}</select>
      {clear ? <button aria-label={"Remove " + options[value]} onClick={clear}><X size={14} aria-hidden /></button>
        : <ChevronDown size={14} aria-hidden />}
    </div>
  );
}

function reset(f: FeedFilters): FeedFilters {
  return { ...defaults, scope: f.scope, sort: f.sort, grouped: f.grouped };
}

type DialogProps = Omit<Props, "count" | "showScope" | "clearSearch"> & {
  months: Selection;
  territories: Selection;
  close: () => void;
};

function FilterDialog({ filters, rows, months, territories, query, updateFilters, close }: DialogProps) {
  const ref = useDialogFocus(close);
  const [draft, setDraft] = useState(filters);
  const edit = (change: Partial<FeedFilters>) => setDraft(prev => ({ ...prev, ...change }));
  const invalid = draft.from && draft.to && draft.to < draft.from;
  const count = matchesFor(rows, draft, query).length;
  const personal = draft.scope === "own";
  const labels: Selection = personal ? { ...statuses, waiting: "Needs your reply", replied: "Waiting for HR" } : statuses;
  return (
    <dialog className="k-dialog sl-dialog" ref={ref} aria-labelledby="sl-dlg-title"
      onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <form onSubmit={e => {
        e.preventDefault();
        if (!invalid) { updateFilters({ ...draft, limit: defaults.limit }); close(); }
      }}>
        <header>
          <h2 id="sl-dlg-title">Filters</h2>
          <button type="button" className="k-icon" aria-label="Close filters" onClick={close}><X size={19} /></button>
        </header>
        <div className="sl-fields" tabIndex={0} role="region" aria-label="Filter options">
          {draft.lookup && <button type="button" className="sl-term" onClick={() => edit({ lookup: "" })}>
            Territory or manager “{draft.lookup}” <X size={14} aria-hidden />
          </button>}
          <div className="sl-field-grid">
            <label>Territory
              <select value={draft.territoryFilter} onChange={e => edit({ territoryFilter: e.target.value, lookup: "" })}>
                {choices(territories)}
              </select>
            </label>
            <label>Reporting month
              <select value={draft.monthFilter} onChange={e => edit({ monthFilter: e.target.value })}>{choices(months)}</select>
            </label>
            <label>Update type
              <select value={draft.typeFilter} onChange={e => edit({ typeFilter: e.target.value })}>{choices(allTypes)}</select>
            </label>
            <label>Status
              <select value={draft.replyOnly ? "waiting" : draft.statusFilter}
                onChange={e => edit({ statusFilter: e.target.value as FeedFilters["statusFilter"],
                  replyOnly: false, urgentOnly: draft.urgentOnly && !["resolved", "legacy"].includes(e.target.value) })}>
                {choices(labels)}
              </select>
            </label>
            <label>Issue category
              <select value={draft.topic} onChange={e => edit({ topic: e.target.value })}>{choices(topics)}</select>
            </label>
            <label>Source
              <select value={draft.origin} onChange={e => edit({ origin: e.target.value as FeedFilters["origin"] })}>
                {choices(sources)}
              </select>
            </label>
          </div>
          <label className="sl-urgent-toggle">
            <input type="checkbox" checked={draft.urgentOnly}
              onChange={e => edit({ urgentOnly: e.target.checked,
                statusFilter: e.target.checked && ["resolved", "legacy"].includes(draft.statusFilter) ? "all" : draft.statusFilter })}/>
            <Flag size={15} aria-hidden /> Urgent only <span>Unresolved</span>
          </label>
          <fieldset>
            <legend>Submission date <span>Pacific time</span></legend>
            <div className="sl-field-grid">
              <label>From<input type="date" value={draft.from} onChange={e => edit({ from: e.target.value })} /></label>
              <label>To<input type="date" value={draft.to} onChange={e => edit({ to: e.target.value })} /></label>
            </div>
            {invalid && <p role="alert">End date must be on or after the start date.</p>}
          </fieldset>
        </div>
        <footer>
          <button type="button" className="sl-reset" onClick={() => setDraft(reset(draft))}>Reset filters</button>
          <button className="sl-apply" disabled={!!invalid} aria-live="polite">Show {count} {count === 1 ? "result" : "results"}</button>
        </footer>
      </form>
    </dialog>
  );
}

const dateLabel = (day: string) => new Date(day + "T12:00:00").toLocaleDateString("en-US", {
  month: "short", day: "numeric", year: "numeric",
});

export default function SubmissionFilters({ filters: f, updateFilters: edit, rows, count, showScope, query, clearSearch }: Props) {
  const { setPage, params } = useNav();
  const [dialog, setDialog] = useState(false);
  const lookup = useRef<HTMLInputElement>(null);
  const months: Selection = { all: "All months" };
  const territories: Selection = { all: "All territories" };
  const monthKeys = new Set(rows.map(r => r.item.reportingMonth));
  const names = new Set(rows.map(r => r.item.territory));
  if (f.monthFilter !== "all") monthKeys.add(f.monthFilter);
  if (f.territoryFilter !== "all") names.add(f.territoryFilter);
  for (const key of [...monthKeys].sort().reverse()) months[key] = monthLabel(key);
  for (const name of [...names].sort((a, b) => a.localeCompare(b))) territories[name] = name;

  const tab = listTab(f);
  const exact = f.territoryFilter !== "all";
  const active: { key: string; text: string; clear: Partial<FeedFilters> }[] = [];
  if (f.monthFilter !== "all") active.push({ key: "month", text: months[f.monthFilter], clear: { monthFilter: "all" } });
  if (f.typeFilter !== "all") active.push({ key: "type", text: allTypes[f.typeFilter], clear: { typeFilter: "all" } });
  if (f.replyOnly || (f.statusFilter !== tab && f.statusFilter !== "all")) {
    const personal = f.scope === "own";
    const text = f.replyOnly || (personal && f.statusFilter === "waiting") ? "Needs your reply"
      : personal && f.statusFilter === "replied" ? "Waiting for HR" : statuses[f.statusFilter];
    active.push({ key: "status", text,
      clear: { statusFilter: "all", replyOnly: false } });
  }
  if (f.urgentOnly) active.push({ key: "urgent", text: "Urgent only", clear: { urgentOnly: false } });
  if (f.topic) active.push({ key: "topic", text: f.topic, clear: { topic: "" } });
  if (f.origin !== "all") active.push({ key: "origin", text: sources[f.origin], clear: { origin: "all" } });
  if (f.from || f.to) active.push({ key: "dates", text: "Submitted " + (f.from && f.to
    ? dateLabel(f.from) + " – " + dateLabel(f.to) : f.from ? "from " + dateLabel(f.from) : "through " + dateLabel(f.to)),
    clear: { from: "", to: "" } });
  const search = exact ? f.territoryFilter : f.lookup;
  const canReset = active.length + Number(!!search) + Number(!!query) > 1;
  const inlineOnly = !query && active.every(({ key }) => key === "month" || key === "type");
  const clearAll = () => query ? setPage("submissions") : edit(reset(f));
  return (
    <>
      <div className="sl-top">
        <div className="sl-tabs" role="group" aria-label="Submission lists">
          {(Object.keys(tabs) as (keyof typeof tabs)[]).map(key => (
            <button key={key} aria-pressed={key === tab}
              onClick={() => edit({ statusFilter: key, urgentOnly: false, replyOnly: false })}>
              <span>{key === "all" ? <>All<span className="sl-full"> submissions</span></> : tabs[key]}</span>
              {key === tab && <span className="sl-count">{count.toLocaleString("en-US")}</span>}
            </button>
          ))}
        </div>
        <div className="sl-view-options">
          <button className="sl-control sl-group" aria-label="Group by territory" title="Group by territory"
            aria-pressed={f.grouped} onClick={() => edit({ grouped: !f.grouped })}>
            <Layers size={16} aria-hidden /><span>Group by territory</span>
          </button>
          <Picker short icon={ArrowDownWideNarrow} label="Sort submissions" options={SORT_LABELS} value={f.sort}
            change={sort => edit({ sort })} />
        </div>
      </div>
      <div className="sl-tools">
        <div className="sl-lookup">
          <MapPin size={16} aria-hidden />
          <input ref={lookup} type="search" autoComplete="off" aria-label="Find territory or manager"
            placeholder="Territory or manager" value={search} enterKeyHint="done"
            onKeyDown={e => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) e.currentTarget.blur();
            }}
            onChange={e => edit({ lookup: e.target.value, territoryFilter: "all" })} />
          {search && <button aria-label="Clear territory or manager" onClick={() => {
            edit({ lookup: "", territoryFilter: "all" }); lookup.current?.focus();
          }}><X size={15} /></button>}
          <label title="Choose a territory">
            <ChevronDown size={15} aria-hidden />
            <select aria-label="Filter by territory" value={f.territoryFilter}
              onChange={e => edit({ territoryFilter: e.target.value, lookup: "" })}>{choices(territories)}</select>
          </label>
        </div>
        <Picker icon={CalendarDays} label="Filter by month" options={months} value={f.monthFilter}
          clear={f.monthFilter === "all" ? undefined : () => edit({ monthFilter: "all" })}
          change={monthFilter => edit({ monthFilter })} />
        <Picker icon={Files} label="Filter by update type" options={allTypes} value={f.typeFilter}
          clear={f.typeFilter === "all" ? undefined : () => edit({ typeFilter: "all" })}
          change={typeFilter => edit({ typeFilter })} />
        {showScope && <div className="sl-scope">
          <Picker icon={UserRound} label="Submission scope" options={scopes} value={f.scope ?? "all"}
            change={value => edit({ ...reset(f), scope: value === "all" ? null : value })} />
        </div>}
        <button className="sl-control sl-filters" aria-haspopup="dialog" aria-expanded={dialog}
          onClick={() => setDialog(true)} data-active={active.length > 0 || undefined}>
          <SlidersHorizontal size={16} aria-hidden />Filters{active.length > 0 && <span>{active.length}</span>}
        </button>
        {canReset && inlineOnly && <button className="sl-reset" onClick={clearAll}>Clear all</button>}
      </div>
      {(active.length > 0 || query) && <div className="sl-applied" role="group" aria-label="Active filters">
        {query && <button aria-label="Clear search" onClick={clearSearch}>
          Search “{params.q}” <X size={13} aria-hidden />
        </button>}
        {active.map(({ key, text, clear }) =>
          <button key={key} data-inline={key === "month" || key === "type" || undefined}
            onClick={() => edit(clear)} aria-label={"Remove " + text}>{text}<X size={13} aria-hidden /></button>)}
        {canReset && <button className="sl-reset" data-inline={inlineOnly || undefined} onClick={clearAll}>Clear all</button>}
      </div>}
      {dialog && <FilterDialog filters={f} updateFilters={edit} query={query} rows={rows}
        months={months} territories={territories} close={() => setDialog(false)} />}
    </>
  );
}
