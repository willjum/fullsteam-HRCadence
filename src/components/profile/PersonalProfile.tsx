import { ArrowUpRight, Check, ChevronRight, CircleHelp, History, LogOut, MapPin, Moon, Sun } from "lucide-react";
import { useAuth } from "../../lib/auth";
import { useNav } from "../../lib/navigation";
import { initials } from "../../lib/users";
import { useWorkspace } from "../../lib/workspace";
import { canManageUsers } from "../../lib/visibility";
import { useTheme } from "../../theme/ThemeContext";
import { THEMES } from "../../theme/themes";
import type { AppUser } from "../../types/models";
import { roleName } from "../shell/sections";
import { reviewAreas } from "./territory";
import "./profiles.css";

// The active profile already contains the assignments. This page never
// needs the Users collection, a photo URL or another person's account.
export default function PersonalProfile({me}: {me: AppUser}) {
  const {setPage} = useNav();
  const {signOutUser} = useAuth();
  const workspace = useWorkspace();
  const manager = me.role==="submitter";
  const roster = reviewAreas(me);
  function myUpdates() {
    // On a dual account, Overview normally opens with personal work folded.
    if (!manager && workspace) workspace.views.personal = true;
    setPage("dashboard");
  }
  return <div className="pf pf-personal">
    <section className="pf-panel pf-id" aria-labelledby="pf-name">
      <div className="pf-initials" aria-hidden>{initials(me.displayName)}</div>
      <div className="pf-identity">
        <h2 id="pf-name">{me.displayName}</h2>
        <strong>{roleName(me)}</strong>
        <p>{me.email}</p>
      </div>
    </section>
    <div className="pf-layout">
      <section className="pf-panel pf-assignments">
        <h3>Territory updates</h3>
        {(manager || me.ownTerritory) && <div className="pf-responsibility">
          <h4>You submit for</h4>
          {me.ownTerritory ? <button className="pf-dest pf-own" aria-label={"My updates for "+me.ownTerritory} onClick={myUpdates}>
            <MapPin size={17} aria-hidden/><strong>{me.ownTerritory}</strong>
            <span>My updates</span><ChevronRight size={15} aria-hidden/>
          </button> : <p>No reporting territory assigned.</p>}
        </div>}
        {!manager && <div className="pf-responsibility">
          <h4>{me.role==="hr" ? "You review" : "You review all territories"} <span>{roster.length}</span></h4>
          {roster.length ? <div className="pf-areas">
            {roster.map(t=><button key={t} className="pf-dest" onClick={()=>setPage("territory",{t})}>
              {t}<ChevronRight size={15} aria-hidden/>
            </button>)}
          </div> : <p>No territories assigned for review.</p>}
        </div>}
        <div className="pf-links">
          <button className="pf-dest" onClick={()=>setPage("submissions",{scope:"own"})}>
            <History size={17} aria-hidden/>My submission history<ChevronRight size={15} aria-hidden/>
          </button>
          {canManageUsers(me) && <button className="pf-dest" onClick={()=>setPage("users")}>
            Manage users<ArrowUpRight size={15} aria-hidden/>
          </button>}
        </div>
      </section>
      <div className="pf-side">
        <Appearance/>
        <section className="pf-panel pf-access">
          <h3>Account access</h3>
          <p>An administrator manages your name, role and territory assignments.</p>
          <button className="pf-dest" onClick={()=>setPage("help",{view:"problem"})}>
            <CircleHelp size={17} aria-hidden/>Report an access issue<ArrowUpRight size={15} aria-hidden/>
          </button>
        </section>
        <button className="pf-dest pf-signout" onClick={signOutUser}><LogOut size={16} aria-hidden/>Sign out</button>
      </div>
    </div>
  </div>;
}

function Appearance() {
  const {themeId,setTheme} = useTheme();
  return <section className="pf-panel pf-themes">
    <h3>Appearance</h3>
    <p>Saved in this browser.</p>
    <div className="pf-options" role="group" aria-label="Theme">
      {Object.values(THEMES).map(t=><button key={t.id} aria-pressed={themeId===t.id} onClick={()=>setTheme(t.id)}>
        <span className="pf-swatch" aria-hidden style={{background:t.appBg,color:t.navInactiveText,borderColor:t.panelBorder}}>
          <span style={{background:t.sidebarBg,borderColor:t.panelBorder}}>
            <i style={{background:t.brandAccent}}/><i/><i/>
          </span>
          <span><strong style={{color:t.headerTitle}}>Aa</strong>
            <span style={{background:t.panelBg,borderColor:t.panelBorder}}><i/><i/></span>
          </span>
        </span>
        <span>{t.isDark?<Moon aria-hidden size={15}/>:<Sun aria-hidden size={15}/>}
          {t.label}{themeId===t.id && <Check aria-hidden size={15}/>}</span>
      </button>)}
    </div>
  </section>;
}
