import { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown, ArrowRight, ArrowUp, ArrowUpRight, BookOpen, Bug, Clock3, CornerDownLeft,
  FileText, Lightbulb, MapPin, Plus, Search, UserRound, X, type LucideIcon,
} from "lucide-react";
import { useNav, type Page } from "../../lib/navigation";
import { useDesktopLayout, useSectionNavigation, useWorkspace } from "../../lib/workspace";
import { useSubmissions, monthLabel, TYPE_LABELS } from "../../lib/submissions";
import type { AppUser } from "../../types/models";
import { useDialogFocus } from "../ui/useDialogFocus";
import { faqMatches } from "../help/faq";
import { sectionNames, sectionsFor } from "./sections";
import { suggestions, tokens, matches, searchStatus } from "./search";
import "../../styles/global-search.css";

type Result = { key:string; group:string; title:string; icon:LucideIcon; detail?:string; run:()=>void };
type Props = { me:AppUser; close:()=>void; create:()=>void };

export default function GlobalSearch({me,close,create}:Props) {
  const {page,setPage} = useNav();
  const workspace = useWorkspace();
  const wide = useDesktopLayout();
  const {visit} = useSectionNavigation();
  const dialog = useDialogFocus(close);
  const input = useRef<HTMLInputElement>(null);
  const [text,setText] = useState("");
  const [chosen,choose] = useState("");
  const [keyboard,setKeyboard] = useState(true);
  const {submissions,loading,error} = useSubmissions(me);
  const query = text.trim();
  const terms = tokens(query);
  const current = useMemo(()=>suggestions(me,loading||error?[]:submissions,query),[me,loading,error,submissions,query]);
  const labels = sectionNames(me);
  const manager = me.role==="submitter";
  const list:Result[]=[];
  const pages = sectionsFor(me,true).flatMap(group=>group.items);
  const recent = (workspace?.recent ?? []).filter(id=>id!==page);
  const go = (id:Page) => page===id ? setPage(id) : visit(id);
  const submitAll = () => setPage("submissions",query ? {q:query} : {});
  const action = (view:string) => setPage("help",{view});
  const allowed = (s:string) => !query || (terms.length>0 && matches(s,terms));

  if (!query) {
    for (const id of recent) {
      if (id!=="faq" && id!=="profile" && !pages.some(item=>item.id===id)) continue;
      list.push({key:id,title:labels[id],group:"Recent pages",icon:Clock3,run:()=>go(id)});
    }
  } else if (!error && !loading) {
    for (const name of current.territories.slice(0,3)) {
      list.push({key:"area-"+name,title:name,group:"Territories",icon:MapPin,detail:"Territory profile",
        run:()=>setPage("territory",{t:name})});
    }
    for (const s of current.updates.slice(0,5)) {
      const mine = s.submittedBy===me.email;
      const owner = mine ? "Your update" : s.territory===s.submitterName ? "" : s.submitterName;
      list.push({key:"update-"+s.id,title:s.territory+" · "+TYPE_LABELS[s.type],
        detail:[monthLabel(s.reportingMonth),owner,searchStatus(s,mine)].filter(Boolean).join(" · "),
        group:manager?"Your updates":"Updates",icon:FileText,
        run:()=>setPage("submissions",{submission:s.id,scope:mine?"own":"review"})});
    }
  }
  for (const item of pages) {
    const id=item.id;
    if (!query && (recent.includes(id) || page===id)) continue;
    if (allowed(labels[id]+(id==="help"?" support help center":""))) {
      list.push({key:id,title:labels[id],group:"Go to",icon:item.icon,run:()=>go(id)});
    }
  }
  if (allowed("My profile work account settings appearance my territories access") &&
      (query || (!recent.includes("profile") && page!=="profile"))) {
    list.push({key:"profile",title:labels.profile,group:"Go to",icon:UserRound,run:()=>go("profile")});
  }
  if (allowed("FAQs help questions answers")) {
    if (query || (!recent.includes("faq") && page!=="faq"))
      list.push({key:"faq",title:"Frequently asked questions",group:"Go to",icon:BookOpen,run:()=>go("faq")});
  }
  if (allowed("New update submit create monthly report mid month urgent flag"))
    list.push({key:"create",title:"New update",group:"Actions",icon:Plus,run:create});
  if (allowed("Report a problem bug error broken technical support issue"))
    list.push({key:"problem",title:"Report a problem",group:"Actions",icon:Bug,run:()=>action("problem")});
  if (allowed("Request a feature suggestion idea improvement feedback"))
    list.push({key:"feature",title:"Request a feature",group:"Actions",icon:Lightbulb,run:()=>action("feature")});
  if (query && terms.length) {
    for (const q of faqMatches(me,query).slice(0,3))
      list.push({key:"help-"+q.id,title:q.title,group:"Help",icon:BookOpen,run:()=>setPage("faq",{question:q.id})});
  }
  const index = Math.max(0,list.findIndex(op=>op.key===chosen));
  const active = list[index];
  useLayoutEffect(()=>{ input.current?.focus(); },[]);
  useLayoutEffect(()=>{
    if (keyboard) dialog.current?.querySelector("[aria-selected=true]")?.scrollIntoView({block:"nearest"});
  },[keyboard,index,query,dialog]);

  function run(fn:()=>void) {
    close();
    fn();
  }
  return <dialog className="gs-panel k-dialog" ref={dialog} aria-label="Search Kalends"
    onClick={e=>{if(e.target===dialog.current) close();}}>
    <div className="gs-body">
      <div className="gs-field"><Search aria-hidden size={22}/>
        <input ref={input} type="search" role="combobox" aria-label="Search Kalends"
          autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="search"
          maxLength={100} placeholder={!wide?"Search Kalends":manager?"Search updates and help":"Search updates, territories and help"}
          aria-autocomplete="list" aria-expanded aria-controls="gs-options"
          aria-activedescendant={active ? "gs-"+index : undefined}
          value={text} onChange={e=>{setText(e.target.value);choose("");setKeyboard(true);}}
          onKeyDown={e=>{
            if (e.nativeEvent.isComposing) return;
            if (e.key==="Enter") {
              e.preventDefault();
              if (query && (e.ctrlKey || e.metaKey || !active)) run(submitAll);
              else if (active) run(active.run);
            }
            if ((e.key==="ArrowUp" || e.key==="ArrowDown") && list.length) {
              e.preventDefault();setKeyboard(true);
              choose(list[(index+(e.key==="ArrowDown"?1:-1)+list.length)%list.length].key);
            }
          }}/>
        <button aria-label="Close search" onClick={close}><X size={19} aria-hidden/></button>
      </div>
      <div className="gs-scroll">
        {query && (error || loading) && <p className="gs-message" role="status">
          {error?"Updates couldn’t load. You can still open pages and help.":"Checking updates…"}</p>}
        {!list.length && !loading && !error && <p className="gs-message">No quick matches. Try a name or reporting month.</p>}
        <div id="gs-options" role="listbox" aria-label="Search suggestions">
          {list.map(({key,group,title,detail,icon:Icon,run:select},i)=>
            <div key={key} role="presentation">
              {list[i-1]?.group!==group && <p className="gs-label" aria-hidden>{group}</p>}
              <button tabIndex={-1} type="button" role="option" aria-selected={index===i} id={"gs-"+i}
                onPointerMove={e=>{if (e.pointerType==="mouse") {choose(key);setKeyboard(false);}}}
                onMouseDown={e=>e.preventDefault()} onClick={()=>run(select)}>
                <Icon size={17} aria-hidden/>
                <span><span className="sr-only">{group}, </span>{title}{detail && <small>{detail}</small>}</span>
                {index===i ? <CornerDownLeft size={16} aria-hidden/> : <ArrowUpRight size={15} aria-hidden/>}
              </button>
            </div>)}
        </div>
      </div>
      <div className="gs-footer">
        {query ? <button onClick={()=>run(submitAll)}>
          Search all {manager?"my updates":"submissions"}<ArrowRight size={15} aria-hidden/></button>
          : <span>Search only shows pages and updates you can access.</span>}
        <span className="gs-keys" aria-hidden><kbd><ArrowUp size={12}/></kbd><kbd><ArrowDown size={12}/></kbd> Move <kbd>↵</kbd> Open <kbd>Esc</kbd> Close</span>
      </div>
    </div>
  </dialog>;
}
