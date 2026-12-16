import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, ArrowRight, BookOpen, ChevronDown, Lightbulb, MessageSquareWarning, Search, X } from "lucide-react";
import { useNav } from "../../lib/navigation";
import type { AppUser } from "../../types/models";
import Feedback from "./Feedback";
import { useDiagnostics } from "./diagnostics";
import { faqMatches, type Question } from "./faq";
import "./help.css";

// Keep the in-memory forms mounted across ordinary page changes. Main
// resets them when the account or its permissions change.
export default function HelpCenter({me}:{me:AppUser}) {
  const {page,params}=useNav();
  const trail=useDiagnostics(me.email,page);
  const view=page==="help"?params.view:"";
  const landing=page==="help" && view!=="problem" && view!=="feature";
  return <>
    {(landing || page==="faq") && <Questions key={page+"-"+(params.question??"")} me={me}
      all={page==="faq"} selected={params.question}/>}
    <Feedback active={view==="problem"} kind="problem" me={me} trail={trail}/>
    <Feedback active={view==="feature"} kind="feature" me={me} trail={trail}/>
  </>;
}

const actions=[
  {view:"problem",icon:MessageSquareWarning,title:"Report a problem",hint:"Tell us what went wrong. You can include a short diagnostic log."},
  {view:"feature",icon:Lightbulb,title:"Request a feature",hint:"Suggest a change that would make your work easier."},
] as const;

function Questions({me,all,selected}:{me:AppUser;all:boolean;selected?:string}) {
  const {setPage}=useNav();
  const [query,type]=useState("");
  const [category,filter]=useState("All");
  const [open,toggle]=useState(selected);
  const linked=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if (!selected) return;
    const frame=requestAnimationFrame(()=>{
      const button=linked.current;
      if (!button || button.getAttribute("aria-expanded")!=="true") return;
      button.focus({preventScroll:true});
      button.closest("li")?.scrollIntoView({block:"center"});
    });
    return ()=>cancelAnimationFrame(frame);
  },[selected]);
  const items=faqMatches(me,query);
  const searching=!!query.trim();
  const popular=me.role==="submitter"?["choose","draft","receipt","reply","access"]:
    ["queue","ask","compare","draft","choose"];
  const visible=all ? items.filter(q=>category==="All" || category===q.category) :
    searching?items:popular.map(id=>items.find(q=>q.id===id)!).filter(Boolean);
  const categories=["All",...new Set(faqMatches(me,"").map(q=>q.category))];
  const topic=(q:Question)=><li key={q.id}>
    <h3><button ref={selected===q.id?linked:undefined} aria-expanded={open===q.id} aria-controls={"hc-"+q.id}
      onClick={()=>toggle(open===q.id?undefined:q.id)}>
      {q.title}<ChevronDown aria-hidden size={17}/></button></h3>
    <p id={"hc-"+q.id} hidden={open!==q.id}>{q.answer}</p>
  </li>;
  return <div className="hc">
    {all && <button className="hc-back" onClick={()=>setPage("help")}><ArrowLeft size={16} aria-hidden/>Help center</button>}
    <div className="hc-head" data-all={all}>
      <h2>{all?"Frequently asked questions":"How can we help?"}</h2>
      <div className="hc-find" role="search">
        <Search size={19} aria-hidden/>
        <input type="search" value={query} maxLength={100} autoComplete="off" aria-label="Search help"
          placeholder="Search FAQs" onChange={e=>{type(e.target.value);filter("All");toggle(undefined);}}/>
        {query && <button aria-label="Clear help search" onClick={()=>{type("");filter("All");}}><X size={17}/></button>}
      </div>
      {!all && <div className="hc-art" aria-hidden>
        <div>{Array.from({length:12},(_,i)=><i key={i} style={{transform:"rotate("+(i*20-110)+"deg)"}}/>)}</div>
      </div>}
    </div>
    <div className="hc-columns">
      <section className="hc-faq" aria-label="Questions">
        {all ? <div className="hc-cats" role="group" aria-label="FAQ categories">
          {categories.map(name=><button key={name} aria-pressed={category===name}
            onClick={()=>{filter(name);toggle(undefined);}}>{name}</button>)}
        </div> : <div className="hc-bar">
          <h3>{searching?"Search results":"Common questions"}</h3>
          <button onClick={()=>setPage("faq")}>All FAQs <ArrowRight size={15} aria-hidden/></button>
        </div>}
        <div className="sr-only" role="status">{visible.length} questions</div>
        {visible.length ? <ul className="hc-list">{visible.map(topic)}</ul> :
          <div className="hc-empty"><BookOpen aria-hidden size={23}/>
            <h3>No matching questions</h3>
            <p>Try a shorter search or send a message to Will.</p>
            <button onClick={()=>{type("");filter("All");}}>Clear filters</button>
          </div>}
      </section>
      <aside className="hc-contact" aria-label="Contact support">
        <h3>Contact support</h3>
        <div className="hc-surface">
          {actions.map(({icon:Icon,title,hint,view})=>
            <button key={view} onClick={()=>setPage("help",{view})}>
              <Icon size={20} strokeWidth={1.8} aria-hidden/>
              <span>{title}<small>{hint}</small></span>
              <ArrowUpRight size={17} aria-hidden/>
            </button>)}
        </div>
        <p>Messages go to Will Ramirez for Kalends support. Use New Update for HR matters.</p>
      </aside>
    </div>
  </div>;
}
