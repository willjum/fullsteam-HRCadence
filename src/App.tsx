import { useState } from "react";
import { useAuth } from "./lib/auth";
import { useTheme } from "./theme/ThemeContext";
import { useNav } from "./lib/navigation";
import PulseSignIn from "./components/auth/PulseSignIn";
import UsersTab from "./components/users/UsersTab";
import SubmissionsPage from "./components/feed/SubmissionsPage";
import AnalyticsPage from "./components/analytics/AnalyticsPage";
import DashboardPage from "./components/dashboard/DashboardPage";
import AppShell from "./components/shell/AppShell";
import FormModal from "./forms/FormModal";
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
        className="max-w-md mx-4 rounded-2xl p-8 text-center flex flex-col items-center gap-4"
        style={{ background: theme.panelBg, border: `1px solid ${theme.panelBorder}` }}
      >
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center"
          style={{ background: theme.urgentAlertBg, border: `1px solid ${theme.urgentAlertBorder}` }}
        >
          <ShieldAlert size={22} style={{ color: theme.urgentAlertIconColor }} />
        </div>
        <h1 className="font-semibold" style={{ color: theme.panelTitle }}>
          Account not set up yet
        </h1>
        <p className="text-sm" style={{ color: theme.emptySub }}>
          You're signed in as <strong>{user?.email}</strong>, but this account
          hasn't been added to HrCadence. Ask an admin (Will, Carmen, Jennifer,
          Brenda, or Laz) to add you on the Users tab.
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

function Main() {
  const { page, setPage } = useNav();
  const [formOpen, setFormOpen] = useState(false);

  return (
    <AppShell onNewUpdate={() => setFormOpen(true)}>
      {formOpen && (
        <FormModal
          onClose={() => {
            setFormOpen(false);
            setPage("submissions");
          }}
        />
      )}
      {page === "users" && <UsersTab />}
      {page === "dashboard" && <DashboardPage />}
      {page === "submissions" && <SubmissionsPage />}
      {page === "analytics" && <AnalyticsPage />}
    </AppShell>
  );
}

export default function App() {
  const { user, appUser, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <PulseSignIn />;
  if (!appUser) return <NotProvisioned />;
  return <Main />;
}
