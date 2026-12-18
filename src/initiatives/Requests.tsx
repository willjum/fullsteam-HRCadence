import { useState, useEffect } from "react";
import { ChevronRight, Clock3, CheckCircle2, ShieldCheck, Mail, SlidersHorizontal } from "lucide-react";
import {Panel} from "./Shared";
import type {Award} from "./Recognition";
import {library, type RequestKind, type Person} from "./resources";

const steps=["Pending Review","Under Review","Pending Additional Information","Completed/Closed"] as const;
type Status=typeof steps[number];
type Reply={text:string;author:string;date:number;status:Status;outcome:string};
export type Case={
  filer?:string; by?:string; details?:Record<string,string>;
  id:string; kind:RequestKind|"territories"; updateType?:"monthly_update"|"mid_month"|"urgent_flag"; branch:string; submitted:number; owner:string; prompt:string;
  status:Status; history:Reply[]; document?:string;
};
const types={monthly_update:"Full monthly",mid_month:"Mid-month",urgent_flag:"Urgent flag"};
const topic=(c:Case)=>c.updateType ? "Territory · "+types[c.updateType] : library.find(item=>item.id===c.kind)!.title;
const hour=3600000;
const date=(ms:number)=>new Date(ms).toLocaleString("en-US",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"});
export function sampleCases():Case[]{
  const ago=(h:number)=>Date.now()-h*hour;
  return [
    {id:"HR-111",kind:"incident",branch:"North Harbor",submitted:ago(1),owner:"Unassigned",prompt:"A pallet shifted near the receiving bay. The supervisor secured the area.",status:steps[0],history:[],by:"Riley West",filer:"staff@example.invalid",details:{"Incident type":"Near miss","Immediate actions":"Area secured and supervisor notified."}},
    {id:"HR-112",kind:"territories",updateType:"mid_month",branch:"Cedar Valley",submitted:ago(4),owner:"Territory HR",prompt:"Could HR share the dates for the next orientation?",status:steps[0],history:[],by:"Jordan Reed",filer:"examplebranch@example.invalid"},
    {id:"HR-108",kind:"tps",branch:"Cedar Valley",submitted:ago(50),owner:"Jamie Park",prompt:"The branch received a notice and needs HR to review the supporting documents.",status:steps[1],document:"Supporting notice",history:[]},
    {id:"HR-109",kind:"i9",branch:"North Harbor",submitted:ago(42),owner:"Unassigned",prompt:"A team member presented an extension notice. Could HR review the paperwork and let us know the next step?",status:steps[0],document:"Extension notice",history:[]},
    {id:"HR-110",by:"Morgan Ellis",filer:"manager@example.invalid",kind:"staff",branch:"Pine Grove",submitted:ago(18),owner:"Alex Reed",prompt:"We’d like HR to join a follow-up conversation with a supervisor. Which times work this week?",status:steps[2],history:[{date:ago(15),author:"Alex Reed",status:steps[2],outcome:"",text:"Please share two times that work for the supervisor."}]},
    {id:"HR-107",kind:"i9",branch:"Cedar Valley",submitted:ago(86),owner:"Jamie Park",prompt:"Please confirm whether the branch needs to provide another copy of the notice.",status:steps[3],document:"Receipt notice",history:[{date:ago(70),author:"Jamie Park",status:steps[3],outcome:"Guidance provided",text:"We received the copy. No additional copy is needed."}]}
  ];
}
function timer(c:Case){
  if(c.status===steps[3])return "Closed";
  if(c.kind!=="i9" && c.kind!=="tps")return "";
  const left=48-(Date.now()-c.submitted)/hour;
  return left<=0?Math.max(1,Math.floor(-left))+"h overdue":Math.ceil(left)+"h left";
}
function Decision({item,me,finish,close}:{item:Case;me:Person;finish:(next:Case)=>void;close:()=>void}){
  const [status,change]=useState<Status>(item.status===steps[0]?steps[1]:item.status);
  const [text,type]=useState("");
  const [outcome,pick]=useState("Guidance provided");
  const [preview,show]=useState(false);
  const [saved,confirm]=useState(false);
  const done=status===steps[3];
  const mustReply=done || status===steps[2];
  const notify=!!text.trim();
  const statement=notify?"Save response":"Save review";
  return <Panel title={topic(item)} kicker={item.id+" · "+item.branch} close={close}>
    <p className="ih-meta">{[date(item.submitted),timer(item),item.owner].filter(Boolean).join(" · ")}</p>
    <blockquote className="ih-quote">{item.by&&<small>From {item.by}</small>}{item.prompt}
      {Object.entries(item.details||{}).map(([k,v])=><p key={k}><small>{k}</small>{v}</p>)}{item.document&&<small>{item.document} · Sample attachment, contents omitted</small>}</blockquote>
    {item.history.map((entry,i)=><div key={i} className="ih-event"><strong>{entry.status}{entry.outcome&&" · "+entry.outcome}</strong>
      <small>{entry.author} · {date(entry.date)}</small>{entry.text&&<p>{entry.text}</p>}</div>)}
    {saved?<><div className="ih-notice" role="status"><CheckCircle2 size={18}/>Updated in this preview. No email was sent.</div>
      {notify&&<div className="ih-quote"><small>To {item.branch} · {item.id}</small><strong>{item.status}</strong><p>{text}</p></div>}
      <div className="ih-actions"><button className="ih-primary" onClick={close}>Done</button></div></>:
    item.filer===me.email?<p className="ih-notice">Another HR reviewer must handle your request.</p>:item.status!==steps[3]&&<form className="ih-form" autoComplete="off" onSubmit={e=>{
      e.preventDefault();
      if(mustReply&&!notify)return;
      const update={author:me.displayName,date:Date.now(),text:text.trim(),outcome:done?outcome:"",status};
      finish({...item,status,owner:me.displayName,history:[...item.history,update]});confirm(true);
    }}>
      <label>Review status<select value={status} onChange={e=>change(e.target.value as Status)}>{steps.map(s=><option key={s}>{s}</option>)}</select></label>
      {done&&<label>Decision<select value={outcome} onChange={e=>pick(e.target.value)}>
        <option>Guidance provided</option><option>Approved</option><option>Declined</option>
      </select></label>}
      <label>Response to {item.branch}{!mustReply&&" (optional)"}<textarea maxLength={1500} rows={3} value={text} onChange={e=>type(e.target.value)} placeholder="Describe the next step for the branch." required={mustReply}/></label>
      <p className="ih-meta">Saving assigns this example to you. Use fictional details only.</p>
      {preview&&<div className="ih-quote"><small>Sample branch email · {item.id}</small><strong>{status}{done&&" · "+outcome}</strong><p>{text||"Add a message to preview it."}</p></div>}
      <div className="ih-actions"><button className="ih-plain" type="button" aria-pressed={preview} onClick={()=>show(!preview)}><Mail size={16}/>{preview?"Hide email":"Preview email"}</button>
      <button className="ih-primary" disabled={mustReply&&!notify}>{statement}</button></div>
    </form>}
  </Panel>
}


import {Search, ArrowRight, ChevronDown, X} from "lucide-react";

function Personal({item,update,close}:{item:Case;update:(c:Case)=>void;close:()=>void}){
  const [text,type]=useState("");
  return <Panel title={topic(item)} kicker={item.id+" · "+item.branch} close={close}>
    <p className="ih-meta">{item.status} · {date(item.submitted)}</p>
    <div className="ih-quote">{item.prompt}{Object.entries(item.details||{}).map(([k,v])=><p key={k}><small>{k}</small>{v}</p>)}{item.document&&<small>{item.document}</small>}</div>
    {item.history.map((entry,i)=><div className="ih-event" key={i}>
      <strong>{entry.status}{entry.outcome&&" · "+entry.outcome}</strong>
      <small>{entry.author} · {date(entry.date)}</small><p>{entry.text}</p></div>)}
    {item.status===steps[2]&&<form className="ih-form" autoComplete="off" onSubmit={e=>{
      e.preventDefault(); if(!text.trim())return;
      update({...item,status:steps[1],history:[...item.history,{text:text.trim(),author:item.by!,date:Date.now(),status:steps[1],outcome:""}]});
    }}><label>Reply to HR<textarea required rows={3} value={text} onChange={e=>type(e.target.value)} maxLength={1500}/></label>
      <button className="ih-primary" disabled={!text.trim()}>Send reply <ArrowRight size={16}/></button></form>}
  </Panel>
}

const phase=(s:string)=>steps[3]===s||s==="Selected"||s==="Not Selected"?"Closed":
  s===steps[2]||s==="Pending Management Feedback"?"Waiting":s===steps[1]?"In review":"New";
function nextStep(s:string){
  return s===steps[2]?"Await requester":s==="Pending Management Feedback"?"Await management":
    phase(s)==="Closed"?"View outcome":s==="Received"?"Review nomination":s===steps[1]?"Respond":"Start review";
}
type Row={id:string;type:string;branch:string;by:string;status:string;owner:string;at:number;deadline?:string;open:()=>void;kind:string};
export function RequestDesk({data,save,me,awards,personal=false,review}:{review?:(id:string)=>void;data:Case[];save:(data:Case[])=>void;me:Person;awards:Award[];personal?:boolean}){
  const [selected,select]=useState("");
  const [status,filter]=useState("Open");
  const [branch,byBranch]=useState("");
  const [owner,byOwner]=useState("");
  const [day,byDay]=useState("");
  const [kind,byKind]=useState("");
  const [search,find]=useState("");
  const [filters,show]=useState(false);
  const [,tick]=useState(0);
  useEffect(()=>{const id=setInterval(()=>tick(n=>n+1),60000);return()=>clearInterval(id)},[]);
  const current=data.find(c=>c.id===selected);
  const dayKey=(n:number)=>new Date(n).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"});
  const store=(next:Case)=>save(data.map(c=>next.id===c.id?next:c));
  const all:Row[]=[
    ...data.filter(c=>!personal||c.filer===me.email).map(c=>({
      id:c.id,type:topic(c),kind:c.kind,branch:c.branch,by:c.by||"Branch team",at:c.submitted,owner:c.owner,status:c.status,
      deadline:c.status!==steps[3]?timer(c):"",open:()=>select(c.id)
    })),
    ...(personal?[]:awards.map(a=>({
      id:a.id,kind:"awards",type:a.program,branch:a.location,by:a.by,at:a.submitted,owner:a.reviewedBy||"Unassigned",
      status:a.status,open:()=>review?.(a.id)
    })))
  ].sort((a,b)=>{
    const priority=(c:Row)=>c.deadline?.includes("overdue")||c.type==="Territory · Urgent flag"&&phase(c.status)!=="Closed"?1:0;
    return (personal?0:priority(b)-priority(a))||b.at-a.at
  });
  const filtered=!!(owner||branch||day||kind||search);
  const match=all.filter(c=>(!branch||c.branch===branch)&&(!owner||c.owner===owner)&&(!day||dayKey(c.at)===day)&&(!kind||kind===c.kind)&&
    [c.type,c.branch,c.by,c.id,c.owner].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  const rows=personal?all:match.filter(c=>status==="All"||(status==="Open"?phase(c.status)!=="Closed":phase(c.status)===status));
  const reset=()=>{filter("Open");byKind("");byBranch("");byDay("");byOwner("");find("")};
  return <div className="ih-desk" data-personal={personal}>
    {personal?<div className="ih-heading"><h3>My requests</h3></div>:<>
      <div className="ih-heading ih-desk-title"><div><h3>Requests for HR</h3><p className="ih-meta">Sample target for I-9 and TPS reviews · 48 hours</p></div>
      <label className="ih-find"><Search size={16}/><input type="search" value={search} onChange={e=>find(e.target.value)} aria-label="Search requests" placeholder="Search requests"/></label></div>
      <div className="ih-controls">
        <div className="ih-tabs" role="group" aria-label="Queue status">{["Open","New","In review","Waiting","Closed","All"].map(x=>
          <button key={x} aria-pressed={status===x} onClick={()=>filter(x)}>{x}{x==="Open"&&<span>{match.filter(r=>phase(r.status)!=="Closed").length}</span>}</button>)}</div>
        <div className="ih-filters">
          <select aria-label="Request type" value={kind} onChange={e=>byKind(e.target.value)}><option value="">All types</option>
            {library.filter(r=>r.page!=="guides").map(r=><option key={r.id} value={r.id}>{r.id==="awards"?"Recognition":r.title}</option>)}</select>
          <button className="ih-plain" onClick={()=>show(!filters)} aria-expanded={filters}><SlidersHorizontal size={15}/>Filters{(branch||owner||day)&&" on"}</button>
        </div>
      </div>
      {(filters||filtered)&&<div className="ih-filters ih-extra">
       {filters&&([
        ["All branches",branch,byBranch,all.map(c=>c.branch)],["All dates",day,byDay,all.map(c=>dayKey(c.at))],
        ["All reviewers",owner,byOwner,all.map(c=>c.owner)]
       ] as const).map(([title,value,set,options])=><select key={title} aria-label={title} value={value} onChange={e=>set(e.target.value)}>
        <option value="">{title}</option>{Array.from(new Set(options)).map(x=><option key={x}>{x}</option>)}</select>)}
       {filtered&&<button className="ih-inline" onClick={reset}><X size={14}/>Clear filters</button>}
      </div>}
    </>}
    <div className="ih-catalog">
      {rows.length>0&&<div className="ih-case ih-cols"><span>Request</span><span>Status</span><span>Reviewer</span><span>{personal?"Next step":"Action"}</span></div>}
      <ul>{rows.map(c=>{
        const Icon=library.find(r=>r.id===c.kind)!.icon;
        return <li key={c.kind+c.id}><button className="ih-case" data-kind={c.kind} onClick={c.open}>
          <span className="ih-subject"><span className="ih-tile"><Icon size={19}/></span><span className="ih-about"><strong>{c.type}</strong>
          <span className="ih-summary">{c.branch} · {date(c.at)}</span></span></span>
          <span className="ih-status" data-phase={phase(c.status)}>{c.status===steps[3]?"Closed":c.status}</span>
          <span className="ih-who">{c.owner}</span>
          <span className="ih-task">{personal?(c.status===steps[2]?"Reply":"View details"):nextStep(c.status)}
            {c.deadline&&<small data-late={c.deadline.includes("overdue")}><Clock3 size={12}/>{c.deadline}</small>}</span>
          <ChevronRight size={16}/></button></li>})}
      {!rows.length&&<li className="ih-empty">{personal?"Your submitted requests and replies will appear here.":"No requests match this view."}</li>}</ul>
    </div>
    {current&&(personal?<Personal item={current} update={store} close={()=>select("")}/>:<Decision item={current} me={me} close={()=>select("")} finish={store}/>)}
  </div>;
}
