import { useMemo, useEffect } from "react";
import type { Diagnostics, EventKey, Area } from "../../../functions/src/supportContract";
import type { Page } from "../../lib/navigation";

type Event = { event:EventKey; at:number };
export type Trail = { recent:Event[]; lastArea:Area };

export function useDiagnostics(account:string, page:Page) {
  // Only this signed-in Preview session. Never inspect the DOM, the URL,
  // the triggering exception, the request, or the content of an update.
  const trail = useMemo<Trail>(()=>({recent:[],lastArea:"other"}),[account]);
  useEffect(()=>{
    if (!account) return;
    const add = (event:EventKey) => {
      const last = trail.recent[trail.recent.length-1];
      const at = Date.now();
      if (last && last.event===event && at-last.at<1500) return;
      trail.recent = [...trail.recent.filter(item=>at-item.at<=1800000),{event,at}].slice(-8);
    };
    // Account is already a support area. Keep profile visits out of the event log.
    if (page==="preview") trail.lastArea="other";
    else if (page==="profile") trail.lastArea="account";
    else {
      if (page!=="help" && page!=="faq") trail.lastArea=page;
      add(page==="faq"?"help":page);
    }
    const offline=()=>add("offline"), online=()=>add("online"), rejected=()=>add("rejected");
    const error=(event:globalThis.Event)=>add(event.target===window ? "error" : "resource");
    window.addEventListener("offline",offline);
    window.addEventListener("online",online);
    window.addEventListener("error",error,true);
    window.addEventListener("unhandledrejection",rejected);
    return ()=>{
      window.removeEventListener("offline",offline);
      window.removeEventListener("online",online);
      window.removeEventListener("error",error,true);
      window.removeEventListener("unhandledrejection",rejected);
    };
  },[account,page,trail]);
  return trail;
}

export function snapshot(trail:Trail, agent=navigator.userAgent, width=window.innerWidth, now=Date.now()):Diagnostics {
  return {
    browser:/Edg(e|A|iOS)?\//.test(agent)?"Edge":/Firefox|FxiOS/.test(agent)?"Firefox":
      /Chrome|CriOS/.test(agent)?"Chrome":/Safari/.test(agent)?"Safari":"Other",
    layout:width<960?"Mobile":"Desktop",
    recent:trail.recent.filter(({at})=>at<=now && now-at<=1800000)
      .slice(-8).map(({event,at})=>({event,minutes:Math.floor((now-at)/60000)})),
  };
}
