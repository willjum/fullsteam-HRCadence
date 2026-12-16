import { useEffect, useRef, useState, type ComponentType } from "react";
import { ArrowLeftRight, BookOpen, BriefcaseBusiness, ChevronDown, Inbox, Plus, Search, Send, ShieldCheck, X } from "lucide-react";
import type { Role } from "../../lib/constants";
import { initials } from "../../lib/users";
import type { AppUser } from "../../types/models";
import "./accessDirectory.css";

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin", executive: "Executive", hr: "HR reviewer", submitter: "Submitter",
};

const roles = {
  hr: { icon: Inbox, description: "Reviews updates for assigned territories." },
  submitter: { icon: Send, description: "Files updates and replies on their own submissions." },
  admin: { icon: ShieldCheck, description: "Reviews all territories and manages users." },
  executive: { icon: BriefcaseBusiness, description: "Reviews all territories without managing users." },
} satisfies Record<Role, unknown>;

const filters = {
  all: "Everyone", hr: "HR reviewers", submitter: "Submitters", admin: "Admins",
  executive: "Executives", both: "Reviews & submits", inactive: "Inactive",
};
type Filter = keyof typeof filters;

// A reporting assignment is independent of the account role. An HR account
// without review assignments cannot review even if it has a reporting territory.
function assignments(user: AppUser) {
  const global = user.role === "admin" || user.role === "executive";
  const areas = user.active && user.role === "hr" ? [...new Set(user.territories)] : [];
  const reporting = user.active ? user.ownTerritory?.trim() : undefined;
  const both = user.active && !!reporting && (global || areas.length > 0);
  return { user, global, areas, reporting, both };
}

function RoleLabel({ role }: { role: Role }) {
  const Icon = roles[role].icon;
  return <span className="ua-role"><Icon size={16} aria-hidden />{ROLE_LABELS[role]}</span>;
}

function ReviewList({ areas, query }: { areas: string[]; query: string }) {
  const [expanded, setExpanded] = useState(false);
  if (!areas.length) return <span className="ua-muted">None assigned</span>;
  const limit = 2;
  const showAll = expanded || !!query;
  return <>
    {(showAll ? areas : areas.slice(0, limit)).join(", ")}
    {areas.length > limit && !query && <button type="button" className="ua-more" aria-expanded={expanded}
      onClick={() => setExpanded(!expanded)}>{expanded ? "Show less" : `+${areas.length - limit} more`}</button>}
  </>;
}

type Props = {
  users: AppUser[];
  me: AppUser;
  Controls: ComponentType<{ user: AppUser; self: boolean; onFailure: () => void }>;
  AddForm: ComponentType<{ onDone: () => void; users: AppUser[] }>;
};

export default function AccessDirectory({ users, me, Controls, AddForm }: Props) {
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [guide, setGuide] = useState(false);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [problem, setProblem] = useState("");
  const searchField = useRef<HTMLInputElement>(null);
  const query = search.trim().toLowerCase();
  const matches = users.map(assignments).filter(({ user, areas, reporting }) =>
    !query || [user.displayName, user.email, reporting, ...areas].some(value => value?.toLowerCase().includes(query)));
  function inGroup({user, both}: ReturnType<typeof assignments>, group: Filter) {
    if (group === "all") return true;
    if (group === "inactive") return !user.active;
    return group === "both" ? both : user.active && user.role === group;
  }
  const groups = (Object.keys(filters) as Filter[])
    .filter(key => key !== "inactive" || filter === key || users.some(u => !u.active))
    .map(key => ({ key, count: matches.filter(row => inGroup(row, key)).length }));
  const rows = matches.filter(row => inGroup(row, filter));
  // A live update can move the edited account outside the current filter.
  const lostRow = editing !== null && !rows.some(row => row.user.email === editing);
  useEffect(() => {
    if (!lostRow) return;
    setEditing(null);
    if (document.activeElement === document.body) searchField.current?.focus();
  }, [lostRow]);
  function select(group: Filter) {
    setEditing(null);
    setFilter(group);
  }

  return <section className="ua" aria-label="User roles and assignments">
    <div className="ua-tools">
      <div className="ua-search">
        <Search size={17} aria-hidden />
        <input ref={searchField} type="search" aria-label="Search users by name, email or territory" placeholder="Name, email or territory"
          value={search} onChange={e => { setEditing(null); setSearch(e.target.value); }} />
      </div>
      <button className="ua-guide-toggle" aria-expanded={guide} onClick={() => setGuide(!guide)}>
        <BookOpen size={16} aria-hidden />Role guide<ChevronDown size={14} aria-hidden />
      </button>
      <button className="ua-add" aria-expanded={adding} onClick={() => { setEditing(null); setAdding(!adding); }}>
        {adding ? <X size={16} aria-hidden /> : <Plus size={16} aria-hidden />}{adding ? "Close" : "Add user"}
      </button>
    </div>
    {guide && <div className="ua-guide">
      {(Object.keys(roles) as Role[]).map(role => <div key={role}>
        <RoleLabel role={role} /><p>{roles[role].description}</p>
      </div>)}
      <p><strong>Reviews &amp; submits</strong> includes anyone who reviews and has a reporting territory.
        With no fixed territory, people choose one when filing. Nobody changes the status of their own update.</p>
    </div>}
    {adding && <div className="ua-form"><AddForm users={users} onDone={() => setAdding(false)} /></div>}
    {problem && <div className="ua-error" role="alert">
      {problem}<button aria-label="Dismiss error" onClick={() => setProblem("")}><X size={17} aria-hidden /></button>
    </div>}
    <div className="ua-list">
      <div className="ua-filters" role="group" aria-label="Filter users">
        {groups.map(({ key, count }) => <button key={key} aria-pressed={key === filter} onClick={() => select(key)}>
          {key === "both" && <ArrowLeftRight size={15} aria-hidden />}{filters[key]}
          <span>{count}</span>
        </button>)}
      </div>
      <select className="ua-select" aria-label="Filter users" value={filter} onChange={e => select(e.target.value as Filter)}>
        {groups.map(({ key, count }) => <option key={key} value={key}>{filters[key]} ({count})</option>)}
      </select>
      <p className="sr-only" role="status">{rows.length} {rows.length === 1 ? "person" : "people"} shown</p>
      <div className="ua-grid ua-labels" aria-hidden>
        <span>Person</span><span>Role</span><span>Reviews</span><span>Submits for</span>
      </div>
      <ul>
        {rows.map(({ user, areas, global, reporting, both }) => {
          const self = user.email === me.email;
          const expanded = editing === user.email;
          return <li key={user.email} data-editing={expanded}>
            <div className="ua-grid">
              <div className="ua-person">
                <span className="ua-avatar" aria-hidden>{initials(user.displayName)}</span>
                <div><h3>{user.displayName}{self && <span> (you)</span>}</h3><p>{user.email}</p></div>
              </div>
              <div className="ua-access">
                <RoleLabel role={user.role} />
                {!user.active ? <span className="ua-muted">Inactive</span> : both &&
                  <span className="ua-dual"><ArrowLeftRight size={13} aria-hidden />Reviews &amp; submits</span>}
              </div>
              <div className="ua-scope">
                <span className="ua-key">Reviews</span>
                {!user.active ? "—" : global ? "All territories" : user.role === "submitter" ?
                  <span className="ua-muted">No review access</span> : <ReviewList areas={areas} query={query} />}
              </div>
              <div className="ua-scope">
                <span className="ua-key">Submits for</span>
                {!user.active ? "—" : reporting || (user.ownTerritory === undefined ?
                  <span className="ua-muted">No fixed territory</span> : <strong>Needs setup</strong>)}
              </div>
              <button className="ua-manage" aria-expanded={expanded} aria-label={`Manage ${user.displayName}`}
                onClick={() => setEditing(expanded ? null : user.email)}>
                Manage<ChevronDown size={15} aria-hidden />
              </button>
            </div>
            {expanded && <div className="ua-edit" role="group" aria-label={`Settings for ${user.displayName}`}>
              <p>Changes apply immediately. {user.role === "hr" && "Territory assignments here control review access only."}</p>
              <Controls user={user} self={self} onFailure={() => setProblem(`Couldn’t save changes for ${user.displayName}. Check the current settings and try again.`)} />
            </div>}
          </li>;
        })}
      </ul>
      {!rows.length && <div className="ua-empty">No users match these filters.
        <button onClick={() => { setSearch(""); select("all"); }}>Clear filters</button>
      </div>}
    </div>
  </section>;
}
