import AccessDirectory, { ROLE_LABELS } from "./AccessDirectory";
import { useState } from "react";
import { useAuth } from "../../lib/auth";
import { useTheme } from "../../theme/ThemeContext";
import { useUsers, upsertUser, updateUser, removeUser, initials } from "../../lib/users";
import { TERRITORIES, Role } from "../../lib/constants";
import type { AppUser } from "../../types/models";
import { Plus, Sparkles, Trash2, X } from "lucide-react";

const ROLES: Role[] = ["admin", "executive", "hr", "submitter"];

function RoleBadge({ role }: { role: Role }) {
  const { theme } = useTheme();
  const bg: Record<Role, string> = {
    admin: theme.badgeRejectedBg, // warm/red family — stands out
    executive: theme.badgeTravelBg,
    hr: theme.badgeApprovedBg,
    submitter: theme.badgePendingBg,
  };
  const text: Record<Role, string> = {
    admin: theme.badgeRejectedText,
    executive: theme.badgeTravelText,
    hr: theme.badgeApprovedText,
    submitter: theme.badgePendingText,
  };
  return (
    <span
      className="inline-block text-xs font-medium rounded-full px-2.5 py-1"
      style={{
        background: bg[role],
        color: text[role],
        border: `1px solid color-mix(in srgb, ${text[role]} 25%, transparent)`,
      }}
    >
      {ROLE_LABELS[role]}
    </span>
  );
}

function TerritoryEditor({ user, save }: { user: AppUser; save: (patch: Partial<AppUser>) => void }) {
  const { theme } = useTheme();

  if (user.role === "admin" || user.role === "executive") {
    return (
      <span className="text-sm" style={{ color: theme.emptySub }}>
        All territories
      </span>
    );
  }

  if (user.role === "submitter") {
    return (
      <select
        aria-label={`Reporting territory for ${user.displayName}`}
        value={user.ownTerritory ?? ""}
        onChange={(e) => save({ ownTerritory: e.target.value })}
        className="text-sm rounded-lg px-2 py-1.5"
        style={{
          background: theme.selectBg,
          border: `1px solid ${theme.selectBorder}`,
          color: theme.selectColor,
        }}
      >
        <option value="">— own territory —</option>
        {TERRITORIES.map((t) => (
          <option key={t} value={t}>{t}</option>
        ))}
      </select>
    );
  }

  // hr — chips + add
  const remaining = TERRITORIES.filter((t) => !user.territories.includes(t));
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {user.territories.map((t) => (
        <span
          key={t}
          className="inline-flex items-center gap-1 text-xs rounded-full pl-2.5 pr-1.5 py-1"
          style={{
            background: theme.chipBg,
            border: `1px solid ${theme.chipBorder}`,
            color: theme.chipText,
          }}
        >
          {t}
          <button
            aria-label={`Remove ${t}`}
            onClick={() =>
              save({
                territories: user.territories.filter((x) => x !== t),
              })
            }
            className="cursor-pointer rounded-full p-0.5"
            style={{ color: theme.chipRemove }}
          >
            <X size={11} />
          </button>
        </span>
      ))}
      {remaining.length > 0 && (
        <select
          aria-label={`Assign review territory to ${user.displayName}`}
          value=""
          onChange={(e) => {
            if (e.target.value)
              save({
                territories: [...user.territories, e.target.value],
              });
          }}
          className="text-xs rounded-full px-2 py-1 cursor-pointer"
          style={{
            background: theme.selectBg,
            border: `1px dashed ${theme.selectBorder}`,
            color: theme.selectColor,
          }}
        >
          <option value="">+ assign…</option>
          {remaining.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      )}
    </div>
  );
}

function AddUserForm({ onDone, users }: { onDone: () => void; users: AppUser[] }) {
  const { theme } = useTheme();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("submitter");
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");
  const address = email.trim().toLowerCase();
  // An upsert of a listed email would overwrite its role and review assignments.
  const duplicate = users.some(user => user.email.toLowerCase() === address);

  const inputStyle = {
    background: theme.searchBg,
    border: `1px solid ${theme.searchBorder}`,
    color: theme.searchColor,
  };

  const save = async () => {
    if (!address.includes("@") || !name.trim() || duplicate || saving) return;
    setSaving(true);
    setProblem("");
    try {
      await upsertUser({ email: address, displayName: name.trim(), role, territories: [], active: true });
      onDone();
    } catch {
      setProblem("Couldn’t add this user. Check the email and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="flex flex-wrap items-center gap-2 rounded-xl p-3 mb-4"
      style={{ background: theme.tableHeaderBg, border: `1px solid ${theme.panelBorder}` }}
    >
      <input
        aria-label="Full name"
        placeholder="Full name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="text-sm rounded-lg px-3 py-2 flex-1 min-w-40"
        style={inputStyle}
      />
      <input
        aria-label="Work email"
        placeholder="Work email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="text-sm rounded-lg px-3 py-2 flex-1 min-w-52"
        style={inputStyle}
      />
      <select
        aria-label="New user role"
        value={role}
        onChange={(e) => setRole(e.target.value as Role)}
        className="text-sm rounded-lg px-2 py-2"
        style={{
          background: theme.selectBg,
          border: `1px solid ${theme.selectBorder}`,
          color: theme.selectColor,
        }}
      >
        {ROLES.map((r) => (
          <option key={r} value={r}>{ROLE_LABELS[r]}</option>
        ))}
      </select>
      <button
        onClick={save}
        disabled={saving || duplicate}
        className="text-sm rounded-lg px-4 py-2 font-medium cursor-pointer"
        style={{
          background: theme.ctaBg,
          border: `1px solid ${theme.ctaBorder}`,
          color: theme.ctaText,
        }}
      >
        {saving ? "Adding…" : "Add user"}
      </button>
      <button
        onClick={onDone}
        className="text-sm rounded-lg px-3 py-2 cursor-pointer"
        style={{ background: theme.clearBg, border: `1px solid ${theme.clearBorder}`, color: theme.clearText }}
      >
        Cancel
      </button>
      {(duplicate && !saving || problem) && <p role="alert" className="w-full text-sm" style={{ color: theme.urgentAlertText }}>
        {duplicate ? "This account already exists. Find it in Users to check its role." : problem}
      </p>}
    </div>
  );
}

// Both layouts use the same account controls and self-protection.
function UserControls({ user: u, self: isSelf, onFailure }: { user: AppUser; self: boolean; onFailure: () => void }) {
  const { theme } = useTheme();
  const save = (patch: Partial<AppUser>) => updateUser(u.email, patch).catch(onFailure);
  return <>
    <div className="w-36">
      {isSelf ? (
        <RoleBadge role={u.role} />
      ) : (
        <select
          aria-label={`Role for ${u.displayName}`}
          value={u.role}
          onChange={(e) => save({ role: e.target.value as Role })}
          className="text-sm rounded-lg px-2 py-1.5 cursor-pointer"
          style={{
            background: theme.selectBg,
            border: `1px solid ${theme.selectBorder}`,
            color: theme.selectColor,
          }}
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>{ROLE_LABELS[r]}</option>
          ))}
        </select>
      )}
    </div>

    <div className="flex-1 min-w-0 basis-56">
      <TerritoryEditor user={u} save={save} />
    </div>

    <button
      aria-pressed={!!u.dashboardRework}
      title="New-dashboard preview (feature flag)"
      aria-label={`Toggle dashboard preview for ${u.displayName}`}
      onClick={() =>
        save({ dashboardRework: !u.dashboardRework })
      }
      className="flex items-center gap-1.5 text-xs rounded-full px-2.5 py-1 cursor-pointer shrink-0"
      style={
        u.dashboardRework
          ? {
              background: theme.brandAccentBg,
              border: `1px solid ${theme.brandAccentBorder}`,
              color: theme.brandAccentText,
            }
          : {
              background: theme.filterBtnBg,
              border: `1px solid ${theme.filterBtnBorder}`,
              color: theme.filterBtnText,
            }
      }
    >
      <Sparkles size={11} />
      {u.dashboardRework ? "Preview on" : "Preview off"}
    </button>

    {!isSelf && (
      <button
        aria-label={`Remove ${u.displayName}`}
        onClick={() => {
          if (confirm(`Remove ${u.displayName}? They'll lose all access.`))
            removeUser(u.email).catch(onFailure);
        }}
        className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer shrink-0"
        style={{
          background: theme.rejectBtnBg,
          border: `1px solid ${theme.rejectBtnBorder}`,
          color: theme.rejectBtnColor,
        }}
      >
        <Trash2 size={14} />
      </button>
    )}
  </>;
}

export default function UsersTab() {
  const { theme } = useTheme();
  const { appUser } = useAuth();
  const { users, loading, error } = useUsers();
  const [adding, setAdding] = useState(false);

  if (loading)
    return <p className="text-sm p-4" style={{ color: theme.emptySub }}>Loading users…</p>;
  if (error)
    return <p className="text-sm p-4" style={{ color: theme.urgentAlertText }}>Couldn't load users: {error}</p>;

  if (appUser?.dashboardRework) {
    return <AccessDirectory users={users} me={appUser} Controls={UserControls} AddForm={AddUserForm} />;
  }

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ background: theme.panelBg, border: `1px solid ${theme.panelBorder}`, boxShadow: theme.panelShadow }}
    >
      <div
        className="flex flex-wrap gap-2 items-center justify-between px-5 py-4"
        style={{ borderBottom: `1px solid ${theme.panelHeaderBorder}` }}
      >
        <div>
          <h2 className="font-semibold" style={{ color: theme.panelTitle }}>Users</h2>
          <p className="text-xs mt-0.5" style={{ color: theme.panelCount }}>
            {users.length} people · roles &amp; territory assignments
          </p>
        </div>
        {!adding && (
          <button
            onClick={() => setAdding(true)}
            className="flex items-center gap-2 text-sm rounded-lg px-3 py-2 font-medium cursor-pointer"
            style={{ background: theme.ctaBg, border: `1px solid ${theme.ctaBorder}`, color: theme.ctaText }}
          >
            <Plus size={14} /> Add user
          </button>
        )}
      </div>

      <div className="p-5">
        {adding && <AddUserForm users={users} onDone={() => setAdding(false)} />}

        <div className="flex flex-col">
          {users.map((u) => {
            const isSelf = u.email === appUser?.email;
            return (
              <div
                key={u.email}
                className="flex flex-wrap items-center gap-4 py-3"
                style={{ borderBottom: `1px solid ${theme.rowBorder}` }}
              >
                <div className="flex items-center gap-3 w-64 max-w-full min-w-0">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
                    style={{
                      background: theme.rowAvatarBg,
                      border: `1px solid ${theme.rowAvatarBorder}`,
                      color: theme.rowAvatarColor,
                    }}
                  >
                    {initials(u.displayName)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate" style={{ color: theme.rowTitle }}>
                      {u.displayName} {isSelf && <span style={{ color: theme.emptySub }}>(you)</span>}
                    </div>
                    <div className="text-xs truncate" style={{ color: theme.rowRequester }}>
                      {u.email}
                    </div>
                  </div>
                </div>

                <UserControls user={u} self={isSelf} onFailure={() => alert("Couldn’t save this account change. Please try again.")} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
