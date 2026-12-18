import {useId, useState} from "react";
import {ArrowRight, CheckCircle2, ChevronRight, LockKeyhole, Mail, Megaphone} from "lucide-react";
import {Panel, Tabs} from "./Shared";

const programs = [
  {title:"HR Hero", value:"$1,000", traits:"sound judgment, compliance and a positive workplace",
    story:"Who used sound judgment to uphold a policy and make work better for someone else?",
    prompt:"How did they handle the situation, uphold a policy and support a positive workplace?"},
  {title:"Employee of the Quarter", value:"$2,500", traits:"teamwork, performance and initiative",
    story:"Who took the initiative, brought teammates together and improved the team’s results?",
    prompt:"What did they initiate, how did they involve the team and what improved?"}
];
const stages = ["Received","Pending Management Feedback","Under Review","Selected","Not Selected"];
const date = (time:number) => new Date(time).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"America/Los_Angeles"});
export type Award = {
  id:string; program:string; name:string; location:string; status:string; submitted:number;
  reason:string; by:string; email:string; feedback?:string; decision?:string; reviewedBy?:string;
};
type Props = {reviewer:boolean;records:Award[];save:(items:Award[])=>void;me:{displayName:string;email:string};openId?:string;back:()=>void};

export function sampleAwards():Award[] {
  const entry=(n:number,p:number,name:string,location:string,reason:string,stage:number,by:string):Award=>({
    id:"AW-"+n,program:programs[p].title,name,location,reason,status:stages[stage],
    by,email:by.toLowerCase().replace(" ",".")+"@example.invalid",submitted:Date.now()-(208-n)*86400000
  });
  return [
    entry(207,0,"Casey Morgan","Cedar Valley","Casey noticed that our new hire checklist skipped a verification step. They paused the handoff, checked the policy and walked the whole team through the fix.",0,"Avery Stone"),
    entry(206,1,"Robin Chen","North Harbor","Robin organized a cross-training rotation for the morning crew. We can now cover absences without slowing the first shift.",1,"Drew Kim"),
    {...entry(205,0,"Ellis Brooks","Pine Grove","Ellis created a private space for onboarding conversations and helped every coordinator learn the confidentiality procedure.",2,"Alex Reed"),
      feedback:"The regional manager confirmed that two other branches adopted the same process."},
    {...entry(204,1,"Sam Rivera","Brookside","Sam brought the scheduling and dispatch teams together. Their shared checklist cut missed handoffs in half.",3,"Jordan Cruz"),
      decision:"The team sustained the improvement throughout the quarter.",reviewedBy:"Alex Reed"}
  ];
}

// Layered ribbon, pleated rosette and engraved gilt rim. Every instance has its own SVG paint servers.
function Medal({hero}:{hero:boolean}){
  const id = useId().replace(/:/g,"");
  const paint = (part:string) => "url(#"+id+part+")";
  return <svg className="aw-medal" viewBox="0 0 200 206" aria-hidden="true" fill="none">
    <defs>
      <linearGradient id={id+"gold"} x1="0" y1="0" x2=".72" y2="1">
        <stop stopColor="var(--i-gold)"/><stop offset=".27" stopColor="var(--aw-shine)"/>
        <stop offset=".62" stopColor="var(--aw-coin)"/><stop offset=".85" stopColor="var(--aw-shade)"/>
        <stop offset="1" stopColor="var(--aw-shine)"/>
      </linearGradient>
      <linearGradient id={id+"silk"} x1=".16" y1="0" x2=".8" y2="1">
        <stop stopColor="var(--aw-glint)"/><stop offset=".52" stopColor="var(--aw-color)"/>
        <stop offset="1" stopColor="var(--aw-dark)"/>
      </linearGradient>
    </defs>
    <g transform={hero?"rotate(-9 100 86)":"rotate(9 100 86)"}>
      {[-1,1].map(side=><g key={side} transform={"translate(100 0) scale("+side+" 1)"}>
        <path d="M2 103 39 96 69 181 44 171 30 195Z" fill={paint("silk")}/>
        <path d="M2 103 20 105 44 171 30 195Z" fill="var(--aw-dark)" opacity=".48"/>
        <path d="M10 112 32 183 M35 108 59 173" stroke="var(--aw-shine)" strokeWidth="1.5"/>
      </g>)}
      <g transform="translate(100 84)">
        {Array.from({length:24},(_,i)=><g key={i} transform={"rotate("+i*15+")"}>
          <path d="M-8 -48 -9 -63 0 -69 9 -63 8 -48Z" fill={paint("silk")}/>
          <path d="M-9 -63 0 -69 0 -48 -8 -48Z" fill="var(--aw-glint)" opacity=".45"/>
          <path d="M0 -68 1 -51" stroke="var(--aw-shine)" opacity=".45"/>
        </g>)}
        <circle r="54" fill={paint("gold")} stroke="var(--aw-shade)"/>
        <circle r="49" stroke="var(--aw-shade)" strokeDasharray="1.3 3.1" strokeWidth="4"/>
        <circle r="44" fill={paint("silk")} stroke="var(--aw-shine)" strokeWidth="2"/>
        <circle r="40" stroke="var(--aw-shine)" opacity=".7"/>
        {[-1,1].map(side=><g key={side} transform={"scale("+side+" 1)"} fill={paint("gold")}>
          <path d="M-3 31 Q28 30 31 -7" stroke="var(--aw-shine)" fill="none"/>
          {Array.from({length:6},(_,i)=><path key={i} transform={"rotate("+i*15+")"} d="M30 -2Q26 -9 31 -14 Q36 -8 30 -2Z"/>)}
        </g>)}
        {hero?<path fill={paint("gold")} d="M0 17 -17 1C-30 -13 -11 -28 0 -14C11 -28 30 -13 17 1Z"/>:
          <path fill={paint("gold")} d="M0 -26 6 -10 24 -9 10 2 15 20 0 10 -15 20 -10 2 -24 -9 -6 -10Z"/>}
        {hero?<path stroke="var(--aw-dark)" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round" d="m-9 -4 6 6 12 -12"/>:
          <path fill="var(--aw-shade)" opacity=".56" d="M0 -26 0 -3 6 -10ZM24 -9 0 -3 10 2ZM15 20 0 -3 0 10ZM-15 20 0 -3 -10 2ZM-24 -9 0 -3 -6 -10Z"/>}
      </g>
    </g>
    {[[24,39,1],[170,23,.68],[180,116,1.12],[10,101,.54],[146,9,.45]].map(([x,y,s])=>
      <path key={x} transform={`translate(${x} ${y}) scale(${s})`} d="M0 -12Q1 -1 9 0Q1 1 0 12Q-1 1 -9 0Q-1 -1 0 -12Z" fill="var(--i-gold)"/>)}
  </svg>;
}

function Nominate({index,finish,close,me}:{index:number;finish:(record:Award)=>void;close:()=>void;me:Props["me"]}){
  const program=programs[index];
  const [receipt,setReceipt]=useState<Award>();
  return <Panel kicker={program.value+" award"} title={program.title} close={close}>
    {receipt?<><div className="ih-notice" role="status"><CheckCircle2 size={18}/>
      <span>Nomination saved in this preview. No email was sent.</span></div>
      <p className="ih-quote">{receipt.name} · {receipt.location}<small>{receipt.id} · {date(receipt.submitted)}</small></p>
      <div className="ih-actions"><button className="ih-primary" onClick={close}>Done</button></div></>:
      <form className="ih-form" autoComplete="off" onSubmit={e=>{
        e.preventDefault();
        const data=new FormData(e.currentTarget);
        const read=(key:string)=>String(data.get(key)??"").trim();
        const entry={id:"AW-"+Date.now().toString(36).slice(-6).toUpperCase(),program:program.title,name:read("employee"),
          location:read("location"),reason:read("reason"),submitted:Date.now(),status:stages[0],by:me.displayName,email:me.email};
        finish(entry);setReceipt(entry);
      }}>
        <p className="ih-meta">Nominating as {me.displayName}. Use fictional examples only.</p>
        <label>Employee name<input name="employee" required maxLength={90} pattern=".*\S.*" autoComplete="off" placeholder="Full name"/></label>
        <label>Location<input name="location" required maxLength={90} pattern=".*\S.*" autoComplete="off" placeholder="Branch or office"/></label>
        <label>Reason for nomination<textarea name="reason" required rows={5} maxLength={1800} placeholder={program.prompt}
          onChange={e=>e.currentTarget.setCustomValidity(e.currentTarget.value.trim()?"":"Describe what the employee did.")}/></label>
        <div className="ih-actions"><button type="button" className="ih-plain" onClick={close}>Cancel</button>
          <button className="ih-primary">Submit nomination<ArrowRight size={16}/></button></div>
      </form>}
  </Panel>;
}

function Review({item,close,save,me}:{item:Award;close:()=>void;save:(item:Award)=>void;me:Props["me"]}){
  const [status,change]=useState(item.status);
  const [feedback,setFeedback]=useState(item.feedback??"");
  const [decision,setDecision]=useState(item.decision??"");
  const [preview,show]=useState(status===stages[1]);
  const [saved,confirm]=useState(false);
  return <Panel title={item.name} kicker={item.id+" · "+item.program} close={close}>
    <p className="ih-meta">{item.location} · Nominated by {item.by} · {date(item.submitted)}</p>
    <blockquote className="ih-quote">{item.reason}</blockquote>
    {item.email===me.email?<p className="ih-notice">Another HR reviewer must handle your nomination.</p>:saved?<><div className="ih-notice" role="status"><CheckCircle2 size={18}/>{status} · Saved locally. No email was sent.</div>
      <div className="ih-actions"><button className="ih-primary" onClick={close}>Done</button></div></>:
      <form className="ih-form" autoComplete="off" onSubmit={e=>{e.preventDefault();save({...item,status,feedback:feedback.trim(),decision:decision.trim(),reviewedBy:me.displayName});confirm(true)}}>
        <div className="aw-private"><LockKeyhole size={14}/>Example HR notes · Fictional details only{item.reviewedBy?" · Last review by "+item.reviewedBy:""}</div>
        <label>Review status<select value={status} onChange={e=>{change(e.target.value);show(e.target.value===stages[1]);}}>
          {stages.map(s=><option key={s}>{s}</option>)}</select></label>
        <button className="ih-inline" type="button" aria-expanded={preview} onClick={()=>show(!preview)}><Mail size={16}/>{preview?"Hide email":"Preview management email"}</button>
        {preview&&<section className="aw-mail"><strong>Feedback requested for {item.program}</strong>
          <small>To the area manager, regional manager and operations manager for {item.location}</small>
          <p>HR is reviewing {item.name}’s nomination. Please share a specific example of their {programs.find(p=>p.title===item.program)?.traits}. Reply directly to HR.</p>
          <small>Sample email only. Saving does not send it.</small></section>}
        <label>Management feedback<textarea rows={3} value={feedback} onChange={e=>setFeedback(e.target.value)} maxLength={1800} placeholder="Record the managers’ observations."/></label>
        <label>Decision notes<textarea rows={2} value={decision} onChange={e=>setDecision(e.target.value)} maxLength={1800} placeholder="Explain the decision for HR."/></label>
        <div className="ih-actions"><button type="button" className="ih-plain" onClick={close}>Cancel</button><button className="ih-primary">Save review</button></div>
      </form>}
  </Panel>;
}

export function Recognition({reviewer,records,save,me,openId,back}:Props){
  const direct=reviewer&&openId?records.find(item=>item.id===openId):undefined;
  const [view,setView]=useState("nominate");
  const [program,choose]=useState<number>();
  const [selected,select]=useState("");
  const [filter,filterBy]=useState("");
  const [campaign,show]=useState(false);
  const current=direct??(reviewer?records.find(item=>item.id===selected):undefined);
  const reviewing=reviewer&&(view==="review"||!!direct);
  const pending=records.filter(a=>!stages.slice(3).includes(a.status)).length;
  const mine=records.filter(a=>a.email===me.email);
  return <>
    {reviewer&&<Tabs items={[["nominate","Nominate"],["review","HR review",pending]]}
      active={reviewing?"review":"nominate"} select={setView}/>}
    {!reviewing?<div className="aw-page">
      <div className="aw-intro"><h2>Recognize a teammate</h2><p>Choose an award and tell HR what made their work stand out.</p></div>
      <div className="aw-cards">{programs.map(({title,value,story},index)=>
        <article key={title} className="aw-card" data-hero={index===0}>
          <div className="aw-art"><Medal hero={index===0}/></div>
          <div className="aw-copy"><span className="aw-value">{value} sample award</span>
            <h3>{title}</h3><p>{story}</p>
            <button className="ih-primary" aria-haspopup="dialog" aria-label={"Nominate for "+title} onClick={()=>choose(index)}>Nominate<ArrowRight size={16}/></button>
          </div>
        </article>)}</div>
      {mine.length>0&&<div className="aw-history"><h3>My nominations</h3>
        {mine.map(a=><div key={a.id}><strong>{a.name}</strong><span>{a.program} · {a.location}</span><small>Submitted {date(a.submitted)}</small></div>)}</div>}
      <p className="aw-private"><LockKeyhole size={14}/>In this example, only the HR view shows feedback and decisions.</p>
    </div>:<>
      <div className="ih-heading"><h3>Nominations</h3><button className="ih-inline" onClick={()=>show(true)} aria-haspopup="dialog"><Megaphone size={16}/>Campaign preview</button></div>
      <div className="ih-filters"><select aria-label="Filter nominations by status" value={filter} onChange={e=>filterBy(e.target.value)}>
        <option value="">All statuses</option>{stages.map(s=><option key={s}>{s}</option>)}</select></div>
      <ul className="aw-list">{records.filter(a=>!filter||a.status===filter).map(a=><li key={a.id}>
        <button onClick={()=>select(a.id)} aria-haspopup="dialog">
          <span className="aw-stamp" data-hero={a.program===programs[0].title}><Medal hero={a.program===programs[0].title}/></span>
          <span><strong>{a.name}</strong><small>{a.program} · {a.location}</small></span>
          <span>{date(a.submitted)}</span><strong className="aw-stage" data-stage={stages.indexOf(a.status)}>{a.status}</strong><ChevronRight size={17}/>
        </button>
      </li>)}
      {filter&&!records.some(a=>a.status===filter)&&<li className="ih-empty">No nominations with this status.</li>}</ul>
    </>}
    {program!=null&&<Nominate index={program} me={me} finish={entry=>save([entry,...records])} close={()=>choose(undefined)}/>}
    {current&&<Review key={current.id} me={me} item={current} close={()=>direct?back():select("")} save={next=>save(records.map(a=>a.id===next.id?next:a))}/>}
    {reviewer&&campaign&&<Panel title="Recognize a teammate" kicker="Campaign email · Preview only" close={()=>show(false)}>
      <section className="aw-mail"><small>To all staff · Sample email</small>
        <p>Whose work made a difference this quarter? Nominate a colleague in Kalends and tell us what changed because of them.</p>
        {programs.map(p=><p key={p.title}><strong>{p.title} · {p.value}</strong><br/>Recognize {p.traits}.</p>)}
        <p>Open Recognition in Kalends to submit your nomination.</p></section>
      <div className="ih-actions"><button className="ih-primary" onClick={()=>show(false)}>Done</button></div>
    </Panel>}
  </>;
}
