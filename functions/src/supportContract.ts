// The browser and the callable share this closed vocabulary. No URLs, IDs of
// HR records, unfiltered exception messages, browser strings or console data.
export const areas = {
  dashboard:"Overview or My updates", submissions:"Submissions or History", form:"New update",
  ticket:"Update details or replies", analytics:"Analytics", territory:"Territory profile",
  users:"Users", search:"Search", account:"Account or sign-in", mail:"Email notifications",
  help:"Help center", other:"Something else",
} as const;
export const events = {
  dashboard:"Home opened", submissions:"Updates opened", analytics:"Analytics opened",
  users:"Users opened", territory:"Territory profile opened", help:"Help opened",
  offline:"Connection lost", online:"Connection restored", error:"Page error",
  resource:"Resource failed to load", rejected:"Unhandled request",
} as const;
export const browsers = ["Chrome","Edge","Firefox","Safari","Other"] as const;
export type Area = keyof typeof areas;
export type EventKey = keyof typeof events;
export type Diagnostics = {
  browser: typeof browsers[number];
  layout:"Desktop"|"Mobile";
  recent: { event: EventKey; minutes: number }[];
};
export type SupportKind = "problem"|"feature";
export type SupportRequest = {
  id:string; kind:SupportKind; area:Area; message:string; extra:string;
  diagnostics?:Diagnostics;
};
export const subjectFor = {problem:"Problem report",feature:"Feature request"} as const;
export const limit = { message:2000, extra:1200 };
export function reference(id:string) {
  return "K-" + id.replace(/-/g,"").slice(0,10).toUpperCase();
}

function object(value:unknown, keys:string[]): value is Record<string,unknown> {
  return !!value && typeof value==="object" && !Array.isArray(value) &&
    Object.keys(value).every(k=>keys.includes(k));
}
function validText(value:unknown, max:number):value is string {
  return typeof value==="string" && value.length<=max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value);
}
function known<T extends object>(source:T,key:unknown): key is keyof T {
  return typeof key==="string" && Object.prototype.hasOwnProperty.call(source,key);
}

export function parseSupport(value:unknown): SupportRequest|null {
  if (!object(value,["id","kind","area","message","extra","diagnostics"])) return null;
  const {id,kind,area,message,extra,diagnostics:d} = value;
  if (typeof id!=="string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id) ||
      !known(subjectFor,kind) || !known(areas,area) || !validText(message,limit.message) ||
      !message.trim() || !validText(extra,limit.extra)) return null;
  const request:SupportRequest = {id,kind,area,message:message.trim(),extra:extra.trim()};
  if (d===undefined) return request;
  if (kind!=="problem" || !object(d,["browser","layout","recent"]) ||
      (d.layout!=="Desktop" && d.layout!=="Mobile") || !Array.isArray(d.recent) || d.recent.length>8) return null;
  const browser = browsers.find(name=>name===d.browser);
  if (!browser) return null;
  const recent:Diagnostics["recent"] = [];
  for (const entry of d.recent) {
    if (!object(entry,["event","minutes"]) || !known(events,entry.event) ||
        typeof entry.minutes!=="number" || !Number.isInteger(entry.minutes) ||
        entry.minutes<0 || entry.minutes>30) return null;
    recent.push({ event:entry.event,minutes:entry.minutes });
  }
  request.diagnostics={browser,layout:d.layout,recent};
  return request;
}

export function logLines(d:Diagnostics) {
  return [d.browser+" · "+d.layout, ...d.recent.map(({event,minutes})=>
    (minutes ? minutes+" min earlier" : "Just now")+" · "+events[event])];
}

// Plain text only. User-supplied words never become mail headers.
export function supportText(request:SupportRequest, reporter:string, received:string) {
  const {kind,area,id,message,extra,diagnostics} = request;
  return [
    "Kalends  /  "+subjectFor[kind]+"  /  "+reference(id),
    "From  "+reporter+"\nReceived  "+received+"\nArea  "+areas[area],
    (kind==="problem" ? "What happened" : "Requested change")+"\n"+message,
    extra && (kind==="problem" ? "Steps to reproduce" : "How it would help")+"\n"+extra,
    diagnostics && "Optional diagnostics when selected\n"+logLines(diagnostics).join("\n"),
  ].filter(Boolean).join("\n\n");
}
