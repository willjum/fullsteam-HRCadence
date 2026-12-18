import {IdCard,Files,MessagesSquare,Scale,NotebookPen,Map,ShieldAlert,Award,type LucideIcon} from "lucide-react";


export type RequestKind="i9"|"tps"|"incident"|"staff";
export type Tool=RequestKind|"territories"|"awards";
export type Person={email:string;displayName:string;role:"admin"|"hr"|"submitter";tools:Tool[];branch:string;position:string;manager?:boolean};
const everyone:Tool[]=["territories","i9","tps","incident","staff","awards"];
export type Resource={id:Tool|"action"|"concerns";title:string;summary:string;terms:string;icon:LucideIcon;page:"guides"|"recognition"|"requests";};
export const library:Resource[]=[
  {id:"territories",page:"requests",title:"Territory update",icon:Map,terms:"monthly mid month urgent flag",summary:"File a monthly report, share a mid-month update or flag an urgent issue."},
  {id:"i9",page:"requests",title:"I-9 document review",icon:IdCard,terms:"I9 work authorization EAD extension receipt notice",summary:"Ask HR to review a receipt, an extension or other work authorization documents."},
  {id:"tps",page:"requests",title:"TPS review",icon:Files,terms:"Temporary protected status work authorization",summary:"Send Temporary Protected Status documents to HR for guidance."},
  {id:"incident",page:"requests",title:"Incident report",icon:ShieldAlert,terms:"IR incident injury report workplace safety",summary:"Describe what happened, who was involved and what’s been done so far."},
  {id:"staff",page:"requests",title:"Overhead staff request",icon:MessagesSquare,terms:"pregnancy medical conditions leave attendance supervisor bereavement",summary:"Get HR support for an internal employee matter, leave or accommodation."},
  {id:"awards",page:"recognition",title:"Recognize a colleague",icon:Award,terms:"recognition award HR hero nominate employee of the quarter",summary:"Nominate someone for HR Hero or Employee of the Quarter."},
  {id:"concerns",page:"guides",title:"Employee concerns & performance",icon:NotebookPen,terms:"coaching SOP performance training guidance",summary:"Check what support an employee has received, plan a coaching conversation and document expectations."},
  {id:"action",page:"guides",title:"Disciplinary action",icon:Scale,terms:"corrective action personnel file SOP",summary:"Check when HR review or pre-approval is required and how to submit documentation."}
];
function person(key:string,displayName:string,position:string,branch:string,role:Person["role"],tools:Tool[],manager=false):Person{
  return {displayName,position,branch,role,tools:[...tools],manager,email:key+"@example.invalid",};
}
// Fresh, independent fictional accounts each time the preview opens.
export const samplePeople=()=>[
  person("admin","Jamie Park","HR admin","Central office","admin",everyone,true),
  person("manager","Morgan Ellis","Branch manager","Pine Grove","submitter",everyone,true),
  person("territory","Avery Stone","Territory manager","Redwood","submitter",["territories"],true),
  person("staff","Riley West","Branch staff","North Harbor","submitter",["i9","tps","incident","awards"]),
  person("hr","Alex Reed","HR reviewer","Central office","hr",["awards"])
];

export type View = Resource["page"] | "inbox" | "access";
export const reviewMode=(who:Person)=>who.role==="admin"||who.role==="hr";
export function allowedPage(who:Person,page:View) {
  switch(page){
    case "access": return who.role==="admin";
    case "inbox": return reviewMode(who);
    case "guides": return !!who.manager;
    case "recognition": return reviewMode(who)||who.tools.includes("awards");
    case "requests": return true;
  }
}
export const resourcesFor=(who:Person)=>library.filter(r=>r.page==="guides" ?
  who.manager : who.tools.includes(r.id as Tool) && (r.id!=="staff" || who.manager));
