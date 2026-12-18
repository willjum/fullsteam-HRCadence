import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, Check, ChevronDown, CircleAlert, FileText, Mail, Send, ShieldCheck } from "lucide-react";
import { app, auth } from "../../lib/firebase";
import { useNav } from "../../lib/navigation";
import type { AppUser } from "../../types/models";
import { areas, limit, logLines, reference, type Area, type Diagnostics, type SupportKind, type SupportRequest } from "../../../functions/src/supportContract";
import { snapshot, type Trail } from "./diagnostics";
import PreviewFeedback from "./PreviewFeedback";

type Receipt = {status:"sent"|"unconfirmed"; reference:string; sample?:string};
type Draft = {
  area:Area; message:string; extra:string; diagnostics?:Diagnostics;
  sending?:boolean; error?:string; attempt?:SupportRequest; result?:Receipt;
};
type FormProps = {me:AppUser; kind:SupportKind; active:boolean; trail:Trail; backToPreview?:()=>void};

// Keep an unfinished message in this mounted session only. Navigating to a
// different workspace page can't lose a pending request or create a second one.
export default function Feedback({me,kind,active,trail,backToPreview}:FormProps) {
  const {setPage}=useNav();
  const problem=kind==="problem";
  const [draft,save]=useState<Draft|null>(null);
  const [confirming,confirm]=useState<"discard"|"retry"|null>(null);
  const locked=useRef(false);
  const receiptSeen=useRef(false);
  const title=useRef<HTMLHeadingElement>(null);
  const current = draft ?? {area:problem ? trail.lastArea : "other", message:"", extra:""};
  const {area,message,extra,diagnostics,sending,error,attempt,result} = current;
  const dirty=!!(message.trim() || extra.trim() || sending);
  const home=backToPreview ?? (()=>setPage("help"));
  const prefix=backToPreview ? "[HR tools preview]\n" : "";
  useEffect(()=>{
    if (!dirty) return;
    const guard=(e:BeforeUnloadEvent)=>{e.preventDefault(); e.returnValue="";};
    window.addEventListener("beforeunload",guard);
    return ()=>window.removeEventListener("beforeunload",guard);
  },[dirty]);
  useEffect(()=>{if (!active) confirm(null);},[active]);
  useEffect(()=>{
    if (active && result?.status==="sent") {
      receiptSeen.current=true;
      title.current?.focus();
    } else if (receiptSeen.current) {
      receiptSeen.current=false;
      save(null);
    }
  },[active,result]);
  if (!active) return null;
  const heading=backToPreview?"Feedback on the HR tools preview":problem?"Report a problem":"Request a feature";
  const sent=result?.status==="sent";
  const sample=result?.sample;
  const uncertain=result?.status==="unconfirmed";
  const change=(patch:Partial<Draft>)=>{
    confirm(null);
    save({...current,...patch,error:undefined,attempt:undefined});
  };
  async function submit(e:FormEvent) {
    e.preventDefault();
    if (locked.current || !message.trim()) return;
    locked.current=true;
    const request:SupportRequest=attempt ?? {
      id:crypto.randomUUID(),kind,area,message:prefix+message.trim(),extra:extra.trim(),
      ...(diagnostics?{diagnostics}:{}),
    };
    save({...current,attempt:request,sending:true,error:undefined});
    confirm(null);
    try {
      const {getFunctions,httpsCallable}=await import("firebase/functions");
      if (auth.currentUser?.email?.toLowerCase()!==me.email.toLowerCase()) {
        throw {code:"functions/unauthenticated"};
      }
      const send=httpsCallable<SupportRequest,Receipt>(getFunctions(app),"sendSupport",{timeout:95000});
      const {data}=await send(request);
      if (data?.reference!==reference(request.id) || !["sent","unconfirmed"].includes(data.status)) throw Error();
      save(data.status==="sent" ? {area,message:"",extra:"",result:data} :
        {...current,attempt:request,sending:false,result:data});
    } catch (err) {
      const code=(err as {code?:string})?.code;
      const reason = code==="functions/resource-exhausted" ? "You’ve reached the sending limit. Please try again later." :
        code==="functions/permission-denied" || code==="functions/unauthenticated" ? "Check your work account and sign in again." :
        code==="functions/failed-precondition" ? "Support delivery is paused. Your message is still here." :
        code==="functions/invalid-argument" ? "Please check your entries and try again." : "";
      save({...current,attempt:request,sending:false,error:reason || undefined,
        result:reason ? undefined : {status:"unconfirmed",reference:reference(request.id)}});
    } finally {
      locked.current=false;
    }
  }

  const content = <div className="hc-feedback">
    <button className="hc-back" onClick={home}><ArrowLeft size={16} aria-hidden/>{backToPreview?"Back to preview":"Help center"}</button>
    {sent ? <section className="hc-confirm hc-surface" role="status">
      <Check aria-hidden size={27}/>
      <h2 tabIndex={-1} ref={title}>{sample?"Preview complete":backToPreview?"Feedback sent":problem?"Problem report sent":"Feature request sent"}</h2>
      <p>{sample?"No email was sent. This is a local example.":"The mail service accepted your message for Will. He can reply to your work email."}</p>
      <p>Reference <strong>{result.reference}</strong></p>
      {sample && <details><summary>View sample email</summary><pre>{sample}</pre></details>}
      <button className="hc-primary" onClick={()=>{save(null);home();}}>Done</button>
    </section> : <>
      <h2 ref={title} tabIndex={-1}>{heading}</h2>
      <div className="hc-columns">
        <form className="hc-form hc-surface" onSubmit={submit}>
          <fieldset disabled={sending || uncertain}>
            {backToPreview ? <p>This sends a real message to Will from your signed-in account. Sample forms and records stay out of the message.</p> :
            <label><span>{problem?"Where did this happen?":"Which area would this improve?"}</span>
              <span className="hc-select">
                <select value={area} onChange={e=>change({area:e.target.value as Area})}>
                  {(Object.keys(areas) as Area[]).filter(key=>
                    (key!=="users" || me.role==="admin") &&
                    (me.role!=="submitter" || (key!=="territory" && key!=="analytics")))
                    .map(key=><option value={key} key={key}>{areas[key]}</option>)}
                </select><ChevronDown size={16} aria-hidden/>
              </span>
            </label>}
            <label><span>{backToPreview?"What worked well or felt confusing?":problem?"What went wrong?":"What would you like to do?"}</span>
              <textarea rows={4} maxLength={limit.message-prefix.length} required value={message} aria-describedby="hc-privacy"
                placeholder={backToPreview?"While trying the HR queue, I noticed…":problem?"I expected… Instead…":"It would help if I could…"}
                onChange={e=>change({message:e.target.value})}/>
              <small className="hc-privacy" id="hc-privacy">Leave out employee names, HR details, passwords and report text.</small>
            </label>
            <label><span>{backToPreview?"What would you change?":problem?"How can we reproduce it?":"How would this help?"} <small>Optional</small></span>
              <textarea rows={3} maxLength={limit.extra} value={extra}
                placeholder={backToPreview?"I’d like to be able to…":problem?"Which steps led to the problem?":"What would be easier for your team?"}
                onChange={e=>change({extra:e.target.value})}/>
            </label>
            {problem && <div className="hc-log">
              <label><input type="checkbox" checked={!!diagnostics}
                onChange={e=>change({diagnostics:e.target.checked?snapshot(trail):undefined})}/>
                <span>Include a diagnostic log <small>Optional</small></span>
              </label>
              <p>Preview the browser, layout and up to eight recent events before sending. No screen contents or links.</p>
              {diagnostics && <div className="hc-events">
                <strong><FileText size={15} aria-hidden/>Log included with this report</strong>
                {logLines(diagnostics).map((line,i)=><span key={i}>{line}</span>)}
              </div>}
            </div>}
          </fieldset>
          <p className="hc-route"><Mail size={15} aria-hidden/>To Will Ramirez · Reply to {me.email}</p>
          {backToPreview && dirty && !sending && <p className="hc-draft">Unsent feedback stays in this tab until you refresh or sign out.</p>}
          {error && <p className="hc-error" role="alert">{error}</p>}
          {uncertain && <div className="hc-warning" role="alert">
            <strong><CircleAlert size={16} aria-hidden/>Delivery unconfirmed · {result.reference}</strong>
            <p>Will may already have your email. Retry with the same reference first. Starting a new message could send it twice.</p>
          </div>}
          {confirming ? <div className="hc-actions">
            <span role="alert">{confirming==="discard"?"Discard this message?":"Editing creates a new reference. Sending again could create a duplicate."}</span>
            <button type="button" onClick={()=>confirm(null)}>Cancel</button>
            <button className="hc-primary" type="button" onClick={()=>{
              if (confirming==="discard") {save(null);home();}
              else save({...current,result:undefined,attempt:undefined});
              confirm(null);
            }}>{confirming==="discard"?"Discard":"Return to editing"}</button>
          </div> : <div className="hc-actions">
            {uncertain ? <button type="button" onClick={()=>confirm("retry")}>Edit as new</button> :
              <button type="button" disabled={sending} onClick={()=>{if (dirty) confirm("discard"); else {save(null);home();}}}>
                {dirty?"Discard":"Cancel"}
              </button>}
            <button className="hc-primary" type="submit" disabled={!message.trim() || sending}>
              <Send size={16} aria-hidden/>{sending?"Sending…":uncertain?"Retry with reference":backToPreview?"Send feedback":"Send request"}
            </button>
          </div>}
        </form>
        {!backToPreview && <aside className="hc-aside">
          <h3><ShieldCheck size={19} aria-hidden/>For Kalends support</h3>
          <p>{problem?"Tell us what happened in the app and what you expected to see.":"Describe the task first. A practical example helps us understand your idea."}</p>
          <p>This goes directly to Will. It won’t create an HR submission or notify your reviewer.</p>
          <p>For an urgent HR issue, use <b>New Update</b> and select <b>Urgent Flag</b>.</p>
          {dirty && !sending && <p className="hc-draft">Unsent text stays in this tab until you refresh or sign out.</p>}
        </aside>}
      </div>
    </>}
  </div>;
  return backToPreview ? <PreviewFeedback close={backToPreview}>{content}</PreviewFeedback> : content;
}
