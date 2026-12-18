import {useLayoutEffect, useRef, useState, type CSSProperties} from "react";
import {ArrowLeft, Award, BookOpen, ChevronDown, House, Inbox, MessageSquareText, SlidersHorizontal, Users} from "lucide-react";
import {useTheme} from "../theme/ThemeContext";
import KalendsLogo from "../components/brand/KalendsLogo";
import {allowedPage, reviewMode, samplePeople, type Person, type View} from "./resources";
import {sampleAwards} from "./Recognition";
import {sampleCases} from "./Requests";
import Hub from "./Hub";
import "./hub.css";
import "./awards.css";
import "./preview.css";

const tabs = [
  ["requests","Home",House], ["inbox","HR queue",Inbox], ["recognition","Recognition",Award],
  ["guides","Manager guides",BookOpen], ["access","Tool access",SlidersHorizontal]
] as const;

// Never use the viewer's account as an example. The live app supplies a separate
// feedback control that receives no props or state from the fictional workspace.
export default function Preview({exit, feedback}:{exit:()=>void; feedback:()=>void}) {
  const {theme:t}=useTheme();
  const [people,setPeople]=useState(samplePeople);
  const [identity,setIdentity]=useState(people[1].email);
  const [awards,saveAwards]=useState(sampleAwards);
  const [cases,saveCases]=useState(sampleCases);
  const [location,navigate]=useState<{page:View; reviewId?:string}>({page:"requests"});
  const me=people.find(p=>p.email===identity)!;
  const page=allowedPage(me,location.page)?location.page:"requests";
  const title=useRef<HTMLHeadingElement>(null);

  function switchTo(who:Person) {
    setIdentity(who.email);
    navigate({page:reviewMode(who)?"inbox":"requests"});
  }
  useLayoutEffect(()=>{
    if(!document.querySelector("dialog[open]")) {
      window.scrollTo(0,0);
      title.current?.focus({preventScroll:true});
    }
  },[page,identity]);

  return <section className="ih" aria-label="HR tools preview" data-theme={t.id} style={{
    "--i-surface":t.panelBg,"--i-raise":t.notifBg,"--i-wash":t.brandAccentBg,"--i-pink":t.brandAccentText,
    "--i-ink":t.headerTitle,"--i-muted":t.navInactiveText,"--i-line":t.panelBorder,"--i-edge":t.filterBtnBorder,
    "--i-bg":t.appBg,"--i-soft":t.notifItemHoverBg,"--i-shadow":t.notifShadow,"--i-cta":t.ctaBg,"--i-oncta":t.ctaText,
    "--i-green":t.badgeApprovedText,"--i-gold":t.badgePendingText,"--i-blue":t.badgeCompletedText,
    "--i-purple":t.badgeEquipmentText,"--i-red":t.badgeRejectedText,"--i-teal":t.badgeShippingText
  } as CSSProperties}>
    <header className="ih-bar">
      <div className="ih-brand">
        <KalendsLogo width={108} onDark={t.isDark}/>
        <h1 ref={title} tabIndex={-1}>HR tools preview<span className="sr-only"> · {me.position} · {tabs.find(([id])=>id===page)?.[1]}</span></h1>
      </div>
      <div className="ih-utilities">
        <button className="ih-primary" aria-haspopup="dialog" onClick={()=>feedback()}>
          <MessageSquareText size={16} aria-hidden/>Feedback
        </button>
        <button className="ih-plain" onClick={exit}><ArrowLeft size={16} aria-hidden/>Exit preview</button>
      </div>
      <p>Use fictional details only. <span>Sample requests stay in this tab and reset when you leave or refresh.</span></p>
    </header>
    <div className="ih-navigation">
      <nav aria-label="Preview pages">
        {tabs.filter(([id])=>allowedPage(me,id)).map(([id,label,Icon])=>
          <button key={id} aria-current={id===page?"page":undefined} onClick={()=>navigate({page:id})}>
            <Icon size={17} aria-hidden/>{label}
          </button>)}
      </nav>
      <label className="ih-switch">
        <Users size={17} aria-hidden/><span>View as <b>{me.position}</b></span><ChevronDown size={16} aria-hidden/>
        <select aria-label="Preview as" value={identity} onChange={e=>switchTo(people.find(p=>p.email===e.target.value)!)}>
          {people.map(p=><option key={p.email} value={p.email}>{p.position} · {p.displayName}</option>)}
        </select>
      </label>
    </div>
    <Hub key={identity+page} page={page} me={me} people={people} cases={cases} awards={awards}
      saveCases={saveCases} saveAwards={saveAwards} switchTo={switchTo} reviewId={location.reviewId}
      saveTools={(person,tools)=>setPeople(people.map(p=>p===person?{...p,tools}:p))}
      visit={(next,reviewId)=>navigate({page:next,reviewId})}/>
    <footer className="ih-demo">Sample account · {me.displayName} · {me.position}</footer>
  </section>;
}
