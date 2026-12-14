import { useEffect, useRef, useState } from "react";
import { useAuth } from "./lib/auth";
import { useTheme } from "./theme/ThemeContext";
import { useNav } from "./lib/navigation";
import PulseSignIn from "./components/auth/PulseSignIn";
import KalendsLogo from "./components/brand/KalendsLogo";
import KalendsEntry from "./components/brand/KalendsEntry";
import UsersTab from "./components/users/UsersTab";
import SubmissionsPage from "./components/feed/SubmissionsPage";
import AnalyticsPage from "./components/analytics/AnalyticsPage";
import DashboardPage from "./components/dashboard/DashboardPage";
import TerritoryProfile from "./components/territory/TerritoryProfile";
import ReworkDashboard from "./rework/ReworkDashboard";
import AppShell from "./components/shell/AppShell";
import FormModal from "./forms/FormModal";
import type { Submission } from "./types/models";
import { canManageUsers } from "./lib/visibility";
import { ShieldAlert } from "lucide-react";

function Spinner() {
  const { theme } = useTheme();
  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: theme.appBg }}>
      <div
        className="w-8 h-8 rounded-full border-2 border-t-transparent"
        style={{
          borderColor: theme.panelBorder,
          borderTopColor: "transparent",
          animation: "spin 0.8s linear infinite",
        }}
      />
    </div>
  );
}

/** Signed in with a Full Steam account but no users/{email} doc (or deactivated). */
function NotProvisioned() {
  const { user, signOutUser } = useAuth();
  const { theme } = useTheme();
  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: theme.appBg }}>
      <div
        className="max-w-md min-w-0 [overflow-wrap:anywhere] mx-4 rounded-2xl p-8 text-center flex flex-col items-center gap-4"
        style={{ background: theme.panelBg, border: `1px solid ${theme.panelBorder}` }}
      >
        <KalendsLogo onDark={theme.isDark} width={142} />
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center"
          style={{ background: theme.urgentAlertBg, border: `1px solid ${theme.urgentAlertBorder}` }}
        >
          <ShieldAlert size={22} style={{ color: theme.urgentAlertIconColor }} />
        </div>
        <h1 className="font-semibold" style={{ color: theme.panelTitle }}>
          Account not set up yet
        </h1>
        <p className="text-sm" style={{ color: theme.navInactiveText }}>
          You're signed in as <strong>{user?.email}</strong>, but this account
          hasn't been added to Kalends. Ask an administrator to add you on the Users tab.
        </p>
        <button
          onClick={signOutUser}
          className="text-sm rounded-lg px-4 py-2 cursor-pointer"
          style={{ background: theme.clearBg, border: `1px solid ${theme.clearBorder}`, color: theme.clearText }}
        >
          Sign out
        </button>
      </div>
    </div>
  );
}

function Main({ deferTicket }: { deferTicket: boolean }) {
  const { page, setPage } = useNav();
  const { appUser } = useAuth();
  const [form, setForm] = useState<{ type?: Submission["type"] } | null>(null);
  const onNewUpdate = (type?: Submission["type"]) => setForm({ type });
  const rework = appUser?.dashboardRework === true;
  const manager = rework && appUser?.role === "submitter";
  const unavailable = (page === "users" && !canManageUsers(appUser))
    || (manager && (page === "analytics" || page === "territory"));

  // Preserve valid saved links. A hidden page should never mount its listeners.
  useEffect(() => {
    if (unavailable) setPage("dashboard");
  }, [unavailable, setPage]);

  if (unavailable) return <Spinner />;
  return (
    <AppShell onNewUpdate={() => onNewUpdate()}>
      {form && (
        <FormModal
          initialType={form.type}
          onClose={(submitted) => {
            setForm(null);
            if (submitted) setPage("submissions", rework ? { scope: "own" } : {});
          }}
        />
      )}
      {page === "users" && <UsersTab />}
      {page === "dashboard" && (rework ? <ReworkDashboard onNewUpdate={onNewUpdate} /> : <DashboardPage />)}
      {page === "submissions" && <SubmissionsPage deferTicket={deferTicket} />}
      {page === "analytics" && <AnalyticsPage />}
      {page === "territory" && <TerritoryProfile />}
    </AppShell>
  );
}

export default function App() {
  const { user, appUser, loading, error } = useAuth();
  const sawLogin = useRef(false);
  const sawAccount = useRef(false);
  useEffect(() => {
    if (user) sawAccount.current = true;
    else if (!loading) sawLogin.current = true;
  }, [user, loading]);

  if (!loading && user && !appUser) return <NotProvisioned />;
  if (!user && !loading && sawAccount.current) return <PulseSignIn />;

  // Keep the same entry mounted through session restoration. A successful
  // interactive login starts a fresh one. Navigation and live role changes
  // never remount the entry or interrupt a draft.
  const interactive = !!user && sawLogin.current;
  return (
    <KalendsEntry key={interactive ? user.uid ?? user.email : "initial"}
      interactive={interactive} signedIn={!!user} ready={!loading}
      failed={!!error} preview={!!appUser?.dashboardRework}>
      {covered => appUser ? <Main key={appUser.email} deferTicket={covered} /> : <PulseSignIn />}
    </KalendsEntry>
  );
}
