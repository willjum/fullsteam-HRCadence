import { lazy, Suspense, useEffect, useRef, useState } from "react";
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
import ReworkDashboard, { type NewUpdateHandler } from "./rework/ReworkDashboard";
import AppShell from "./components/shell/AppShell";
import HelpCenter from "./components/help/HelpCenter";
import Feedback from "./components/help/Feedback";
import { canPreviewTools } from "./components/shell/sections";
import FormModal from "./forms/FormModal";
import type { Submission } from "./types/models";
import type { MonthlyDraft } from "./lib/monthlyDrafts";
import { canManageUsers } from "./lib/visibility";
import { ShieldAlert } from "lucide-react";

// Keep navigation and any unsent work mounted if a tab predates a release.
function profileUnavailable() {
  return {default: () => <div role="alert">
    <p>This profile couldn’t load. Save any unfinished work before refreshing.</p>
    <button className="underline mt-2" onClick={()=>window.location.reload()}>Refresh Kalends</button>
  </div>};
}
const TerritoryWorkspace = lazy(() => import("./components/profile/TerritoryWorkspace").catch(profileUnavailable));
const PersonalProfile = lazy(() => import("./components/profile/PersonalProfile").catch(profileUnavailable));
const ToolsPreview = lazy<typeof import("./initiatives/Preview").default>(() => import("./initiatives/Preview").catch(() => ({
  default: ({exit}:{exit:()=>void}) => <div role="alert">
    <p>The preview couldn’t load. Refresh Kalends to try again.</p>
    <button className="underline mt-2" onClick={exit}>Back to dashboard</button>
  </div>
})));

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
  const [form, setForm] = useState<{ type?: Submission["type"]; draft?: MonthlyDraft } | null>(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const onNewUpdate: NewUpdateHandler = (type, draft) => setForm({ type, draft });
  const rework = appUser?.dashboardRework === true;
  const manager = rework && appUser?.role === "submitter";
  const unavailable = (page === "users" && !canManageUsers(appUser))
    || (page === "preview" && !canPreviewTools(appUser))
    || (!rework && (page==="help" || page==="faq" || page==="profile"))
    || (manager && (page === "analytics" || page === "territory"));

  // Preserve valid saved links. A hidden page should never mount its listeners.
  useEffect(() => {
    if (unavailable) setPage("dashboard");
  }, [unavailable, setPage]);

  // Browser Back can target the preview with a live monthly draft still open.
  // Preserve the form and return to the live shell without showing sample data.
  useEffect(() => {
    if (page === "preview" && form) setPage("dashboard");
    if (page !== "preview") setFeedbackOpen(false);
  }, [page,form,setPage]);

  if (unavailable) return <Spinner />;
  return (
    <AppShell onNewUpdate={() => onNewUpdate()}>
      {form && (
        <FormModal
          initialType={form.type}
          draft={form.draft}
          onClose={(submitted) => {
            setForm(null);
            if (submitted) setPage("submissions", rework ? { scope: "own" } : {});
          }}
        />
      )}
      {page === "users" && <UsersTab />}
      {page === "profile" && rework && <Suspense fallback={<p role="status">Loading profile…</p>}>
        <PersonalProfile me={appUser}/>
      </Suspense>}
      {rework && <HelpCenter key={JSON.stringify([appUser.email,appUser.role,appUser.territories,appUser.ownTerritory])} me={appUser}/>}
      {canPreviewTools(appUser) && <Feedback kind="feature" me={appUser} active={page==="preview" && feedbackOpen}
        trail={{recent:[],lastArea:"other"}} backToPreview={()=>setFeedbackOpen(false)}/>}
      {page === "preview" && !form && <Suspense fallback={<p role="status">Opening HR tools preview…</p>}>
        <ToolsPreview exit={()=>setPage("dashboard")} feedback={()=>setFeedbackOpen(true)}/>
      </Suspense>}
      {page === "dashboard" && (rework ? <ReworkDashboard onNewUpdate={onNewUpdate} /> : <DashboardPage />)}
      {page === "submissions" && <SubmissionsPage deferTicket={deferTicket} />}
      {page === "analytics" && <AnalyticsPage />}
      {page === "territory" && (rework ?
        <Suspense fallback={<p role="status">Loading territory…</p>}><TerritoryWorkspace me={appUser}/></Suspense>
        : <TerritoryProfile />)}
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
