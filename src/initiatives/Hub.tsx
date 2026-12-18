import {useState} from "react";
import {ArrowUpRight, ArrowRight, BookOpen, ChevronRight, ShieldCheck, Check, LockKeyhole, NotebookPen, Inbox} from "lucide-react";
import {resourcesFor, reviewMode, library, type Resource, type Tool, type Person, type View} from "./resources";
import {RequestDesk, type Case} from "./Requests";
import {Recognition, type Award} from "./Recognition";
import {Panel} from "./Shared";
import Intake from "./Intake";
import Territory from "./Territory";
import welcome from "../components/brand/watercolor/welcome.webp";

type AccessProps = {
  people:Person[];
  switchTo:(who:Person)=>void;
  saveTools:(who:Person, tools:Tool[])=>void;
};
function Access({people, switchTo, saveTools}:AccessProps){
  const staff=people.filter(p=>p.role==="submitter");
  const [email,select]=useState(staff[0].email);
  const person=staff.find(p=>p.email===email)!;
  const [tools,edit]=useState(person.tools);
  const [done,saved]=useState(false);
  function view(next:Person){select(next.email);edit(next.tools);saved(false)}
  return <div className="ih-access">
    <div className="ih-heading"><div><h3>Who can submit what?</h3><p className="ih-meta">Choose the tools each sample account sees on Home. These settings only last for this preview.</p></div></div>
    <div className="ih-matrix">
      <div className="ih-persons">{staff.map(p=><button key={p.email} onClick={()=>view(p)} aria-pressed={p===person}>
        <span><strong>{p.displayName}</strong><small>{p.position} · {p.branch}</small></span><ChevronRight size={16}/></button>)}</div>
      <section><h3>{person.displayName}</h3><p className="ih-meta">Review permissions are separate from access to forms.</p>
      {library.filter(r=>r.page!=="guides"&&(r.id!=="staff"||person.manager)).map(r=>{
        const tool=r.id as Tool;
        return <label key={tool} className="ih-grant"><r.icon size={18}/>{r.title}<input type="checkbox" role="switch" checked={tools.includes(tool)}
          onChange={e=>{edit(e.target.checked?[...tools,tool]:tools.filter(t=>t!==tool));saved(false)}}/></label>
      })}
      <div className="ih-actions">{done&&<span role="status" className="ih-success"><Check size={15}/>Saved in preview</span>}
        <button className="ih-plain" disabled={person.tools!==tools} onClick={()=>switchTo(person)}>View as {person.displayName.split(" ")[0]}</button>
        <button className="ih-primary" disabled={person.tools===tools} onClick={()=>{saveTools(person,tools);saved(true)}}>Save access</button></div>
      </section>
    </div>
  </div>
}

type DeskProps = {
  me:Person;
  cases:Case[];
  saveCases:(cases:Case[])=>void;
  awards:Award[];
  visit:(page:View, reviewId?:string)=>void;
};

function Home({me,cases,saveCases,awards,visit,guides}:{guides:boolean}&DeskProps){
  const tools=resourcesFor(me).filter(r=>(r.page==="guides")===guides);
  const [open,choose]=useState<Resource|null>(null);
  const close=()=>choose(null);
  const onSend=(item:Case)=>saveCases([item,...cases]);
  const reviewer=reviewMode(me);
  return <>
    <div className={"ih-hero"+(guides?" ih-book-hero":"")}>
      {!guides?<img className="ih-paint" src={welcome} alt=""/>:
        <div className="ih-books" aria-hidden="true"><i/><i/><div><NotebookPen size={30}/><span/><span/><span/></div></div>}
      <div className="ih-hero-copy">
        <div className="ih-label">{guides?<LockKeyhole size={14}/>:<ShieldCheck size={16}/>}{guides?"Managers only":"Full Steam Staffing"}</div>
        <h2>{guides?"Manager guides":"Welcome, "+me.displayName.split(" ")[0]+"."}</h2>
        <p>{guides?"Explore how a manager could find guidance and ask HR for support.":reviewer?"Start a request or see what needs your attention across HR.":"Choose a tool to get started. Follow your requests and replies below."}</p>
        {reviewer&&!guides&&<button className="ih-primary" onClick={()=>visit("inbox")}><Inbox size={17}/>Open HR queue <ArrowRight size={16}/></button>}
      </div>
    </div>
    <div className="ih-heading"><h3>{guides?"Policies & procedures":"Your tools"}</h3>
      {!guides&&me.manager&&<button className="ih-inline" onClick={()=>visit("guides")}><BookOpen size={16}/>Manager guides<ArrowRight size={15}/></button>}
    </div>
    <div className="ih-tools" data-guides={guides}>{tools.map(r=>
      <button key={r.id} className="ih-resource" data-kind={r.id} onClick={()=>r.id==="awards"?visit("recognition"):choose(r)}>
        <span className="ih-tile"><r.icon size={22} strokeWidth={1.7}/></span>
        <span className="ih-about"><strong>{r.title}</strong><span className="ih-summary">{r.summary}</span></span>
        <ArrowUpRight size={17} aria-hidden/>
      </button>)}
      {!tools.length&&<p className="ih-meta">No tools assigned. Contact your administrator for access.</p>}
    </div>
    {guides&&me.tools.includes("staff")&&<button className="ih-next" onClick={()=>choose(library.find(r=>r.id==="staff")!)}>
      <span>Need HR to review a specific situation?</span><strong>Overhead staff request <ArrowRight size={15}/></strong></button>}
    {!guides&&<RequestDesk data={cases} save={saveCases} awards={awards} me={me} personal/>}
    {open && (open.id==="action"||open.id==="concerns"?
      <Panel close={close} title={open.title} kicker="Manager guide">
        <div className="ih-copy"><p>{open.summary}</p>
          {open.id==="concerns"?<p>A sample guide could include a conversation checklist, training history and a follow-up plan.</p>:
            <p>A sample guide could show who reviews the proposed action, what documentation they need and where to follow up.</p>}
          <p className="ih-meta">Example only. Continue using your current HR procedures.</p>
        </div>
        <div className="ih-actions"><button className="ih-primary" onClick={close}>Done</button></div>
      </Panel>:open.id==="territories"?<Territory me={me} onSend={onSend} close={close}/>:
      open.id!=="awards"&&<Intake kind={open.id} me={me} onSend={onSend} close={close}/>)}
  </>;
}

export default function Hub(props:DeskProps & AccessProps & {
  page:View; reviewId?:string; saveAwards:(items:Award[])=>void;
}){
  const {me,page,visit,cases,saveCases,awards,saveAwards,reviewId}=props;
  const reviewer=reviewMode(me);
  if(page==="access" && me.role==="admin")return <Access {...props}/>;
  if(page==="inbox" && reviewer)return <RequestDesk me={me} data={cases} save={saveCases} awards={awards}
    review={id=>visit("recognition",id)}/>;
  if(page==="recognition")return <Recognition key={reviewId||"awards"} reviewer={reviewer}
    records={reviewer?awards:awards.filter(a=>a.email===me.email).map(({feedback,decision,reviewedBy,...a})=>({...a,status:"Received"}))}
    save={next=>saveAwards(reviewer?next:[...next.filter(a=>!awards.some(b=>a.id===b.id)),...awards])}
    me={me} openId={reviewer?reviewId:undefined} back={()=>visit("inbox")}/>;
  return <Home {...props} guides={page==="guides"}/>;
}
