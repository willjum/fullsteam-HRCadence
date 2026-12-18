import { useState, useRef, useEffect } from "react";
import { ArrowRight, ArrowLeft, Check, Paperclip, ShieldCheck, FileCheck2, CheckCircle2 } from "lucide-react";
import {Panel} from "./Shared";
import {library,type Person,type RequestKind} from "./resources";

import type {Case} from "./Requests";

const kinds={
  i9:["Receipt notice","Extension notice","Automatic extension","Expired EAD with supporting documents","Other document"],
  tps:["TPS notice","Employment authorization document","Extension notice","Other TPS documentation"],
  staff:["Pregnancy disclosure","Medical condition or accommodation","Protected leave","Bereavement","Domestic violence disclosure","Attendance","Other staff matter"],
  incident:["Injury or illness","Near miss","Property damage","Workplace conduct","Safety concern","Other incident"]
};
const labels={i9:"Document type",tps:"Document type",incident:"Incident type",staff:"Support needed"};
const prompts={i9:"What needs clarification?",tps:"What would you like HR to review?",staff:"How can HR help?",incident:"What happened?"};
const context={
  i9:"Try asking HR to review a sample document or receipt.",
  tps:"Try asking HR about a sample TPS notice.",
  staff:"Try requesting HR support for a fictional team member.",
  incident:"For practice only. This example does not alert HR or emergency services."
};

export default function Intake({kind,me,onSend,close}:{kind:RequestKind;me:Person;onSend:(item:Case)=>void;close:()=>void}){
  const [step,go]=useState(0);
  const [branch,place]=useState(me.branch);
  const [category,select]=useState("");
  const [employee,name]=useState("");
  const [happened,when]=useState("");
  const [action,record]=useState("");
  const [message,edit]=useState("");
  const [attachment,attach]=useState(false);
  const [ref,setRef]=useState("");
  const start=useRef<HTMLDivElement>(null);
  const form=library.find(r=>r.id===kind)!;
  const ir=kind==="incident";
  const docs=kind==="i9"||kind==="tps";
  const details:Record<string,string>={[labels[kind]]:category,
    [ir?"People involved":"Employee"]:employee.trim(),
    ...(ir?{"When":happened?new Date(happened).toLocaleString("en-US"):"","Immediate actions":action.trim()}:{})};
  const docName=attachment?(ir?"Sample incident record":docs?"Sample supporting notice":"Sample staff document"):undefined;
  const valid=!!(branch.trim()&&category&&employee.trim()&&message.trim()&&(!ir||happened&&action.trim())&&(!docs||attachment));
  useEffect(()=>{if(step>0)start.current?.focus();},[step]);
  function send(){
    if(!valid || ref)return;
    const id="HR-"+crypto.randomUUID().slice(0,6).toUpperCase();
    onSend({id,kind,branch:branch.trim(),submitted:Date.now(),owner:"Unassigned",status:"Pending Review",history:[],
      filer:me.email,by:me.displayName,details,prompt:message.trim(),document:docName});
    setRef(id);go(2);
  }
  function example(){
    place("Pine Grove");select(kinds[kind][0]);name("Taylor Morgan");
    if(ir){
      const d=new Date(Date.now()-7200000);
      when(new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16));
      record("The supervisor secured the area and logged the incident.");
      edit("A team member tripped over packaging near the loading area. The supervisor was present.");
    } else if(kind==="staff"){select("Attendance");edit("Please help us prepare for an attendance follow-up with our supervisor.");}
    else edit("We received a notice this morning. Please review the attached example and advise us on the next step.");
    attach(docs);
  }
  return <Panel title={step===2?"Sample request created":form.title} kicker={step===2?ref:step?"Review before sending":"New request"} close={close}>
    <div className="ih-step" ref={start} tabIndex={-1}>
    {step===0?<form className="ih-form" autoComplete="off" onSubmit={e=>{e.preventDefault();if(valid)go(1)}}>
      <div className="ih-example"><span>Use fictional details only.</span><button className="ih-inline" type="button" onClick={example}>Fill example</button></div>
      <p className="ih-meta">{context[kind]}</p>
      <div className="ih-pair">
        <label>{ir?"Branch / incident location":"Branch or location"}<input value={branch} onChange={e=>place(e.target.value)} maxLength={100} required/></label>
        <label>{labels[kind]}<select required value={category} onChange={e=>select(e.target.value)}><option value="">Choose a type</option>{kinds[kind].map(t=><option key={t}>{t}</option>)}</select></label>
      </div>
      <label>{ir?"People involved":"Employee name"}<input placeholder={ir?"Names or roles":"First and last name"} value={employee} onChange={e=>name(e.target.value)} maxLength={120} required/></label>
      {ir&&<label>Date and time of incident<input type="datetime-local" value={happened} onChange={e=>when(e.target.value)} required/></label>}
      <label>{prompts[kind]}<textarea rows={3} value={message} onChange={e=>edit(e.target.value)} maxLength={2600} required/></label>
      {ir&&<label>What actions were taken?<textarea rows={2} value={action} onChange={e=>record(e.target.value)} maxLength={1200} required/></label>}
      <button type="button" className="ih-doc" aria-pressed={attachment} onClick={()=>attach(!attachment)}>{attachment?<><FileCheck2 size={18}/>{docName}<span>Remove</span></>:<><Paperclip size={17}/>Attach a sample document {docs?"(required)":"(optional)"}</>}</button>
      <div className="ih-actions"><button type="button" className="ih-plain" onClick={close}>Cancel</button><button disabled={!valid} className="ih-primary">Review request <ArrowRight size={16}/></button></div>
    </form>:step===1?<><p className="ih-meta">{branch} · {me.displayName}</p>
      <div className="ih-quote">{Object.entries(details).map(([k,v])=><p key={k}><small>{k}</small>{v}</p>)}<p><small>{prompts[kind]}</small>{message}</p>{docName&&<p><small>Attachment</small>{docName}</p>}</div>
      <div className="ih-notice"><ShieldCheck size={17}/>This goes to the sample HR queue only. No email will be sent.</div>
      <div className="ih-actions"><button className="ih-plain" onClick={()=>go(0)}><ArrowLeft size={15}/>Edit</button><button className="ih-primary" onClick={send}><Check size={16}/>Submit request</button></div>
    </>:<><div className="ih-notice" role="status"><CheckCircle2 size={20}/>Pending review · {form.title}</div>
      <p className="ih-meta">Track this example under My requests. Switch to HR admin to review it in the HR queue.</p>
      <div className="ih-actions"><button className="ih-primary" onClick={close}>Done</button></div></>}
    </div>
  </Panel>;
}
