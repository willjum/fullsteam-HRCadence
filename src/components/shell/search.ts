import { STATUS_LABELS, TERRITORIES } from "../../lib/constants";
import { visibleSubmissions } from "../../lib/visibility";
import { isLiveUrgent } from "../../lib/status";
import { replyLabel } from "../../lib/ticket";
import type { AppUser, Submission } from "../../types/models";

export const tokens = (text:string) => text.toLowerCase().normalize("NFD")
  .replace(/\p{M}/gu,"").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
export function matches(text:string, terms:string[]) {
  const clean = tokens(text).join(" ");
  return terms.every(term=>clean.includes(term));
}

const monthNames = "January February March April May June July August September October November December".split(" ");
const types = {monthly_update:"Full Monthly",mid_month:"Mid Month",urgent_flag:"Urgent Flag"};
export function searchStatus(item:Submission,own:boolean) {
  const state = replyLabel(item,own) || STATUS_LABELS[item.status];
  return isLiveUrgent(item) && item.type!=="urgent_flag" ? "Urgent · "+state : state;
}
export function updateMatches(item:Submission,terms:string[],own=false) {
  const month = monthNames[Number(item.reportingMonth?.slice(5,7))-1];
  return terms.length>0 && matches([item.territory,item.submitterName,item.reportingMonth,month,
    types[item.type],STATUS_LABELS[item.status],searchStatus(item,own),item.imported ? "imported" : ""].join(" "),terms);
}

// The existing full results page also supports explicit summary lookups.
// Never expose summary, note, form or draft text in instant suggestions.
export function feedMatches(item:Submission, query:string, terms:string[],own=false) {
  return !query || updateMatches(item,terms,own) ||
    [item.territory,item.submitterName,item.reportingMonth,item.aiSummary ?? ""].join(" ").toLowerCase().includes(query);
}

export function suggestions(me:AppUser, records:Submission[], query:string) {
  const terms=tokens(query);
  if (!terms.length) return {territories:[] as string[],updates:[] as Submission[]};
  const rows=visibleSubmissions(records,me);
  const assigned=me.role==="hr" ? me.territories : me.role==="submitter" ? [] : TERRITORIES;
  const territories=Array.from(new Set(assigned)).filter(name=>matches(name,terms))
    .sort((a,b)=>a.localeCompare(b));
  const updates=rows.filter(s=>updateMatches(s,terms,s.submittedBy===me.email));
  return {territories,updates};
}
