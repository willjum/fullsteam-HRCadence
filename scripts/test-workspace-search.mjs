// Pure helpers and constructed records only. No Firebase or DOM.
import assert from "node:assert/strict";
import { buildSync } from "esbuild";
const {outputFiles} = buildSync({
  stdin:{contents:[
    'export * from "./src/components/shell/search";',
    'export * from "./src/components/help/faq";',
    'export {snapshot} from "./src/components/help/diagnostics";',
  ].join("\n"),resolveDir:process.cwd()},
  bundle:true,platform:"node",format:"esm",write:false,
});
const {suggestions,searchStatus,feedMatches,tokens,faqMatches,questionsFor,snapshot} =
  await import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].contents).toString("base64"));
const hr={email:"test@example.invalid",role:"hr",territories:["Cedar Valley"],ownTerritory:"Pine Grove"};
const manager={...hr,role:"submitter",territories:[]};
const admin={...hr,role:"admin",territories:[]};
const row={
  id:"assigned",territory:"Cedar Valley",submitterName:"Renée Wu",submittedBy:"other@example.invalid",
  type:"monthly_update",reportingMonth:"2026-12",status:"pending",aiSummary:"summaryword",
  formData:{private:"formword"},notes:[{content:"noteword"}],
};
const records=[
  row,{...row,id:"personal",territory:"Pine Grove",submitterName:"Luca",submittedBy:hr.email,type:"mid_month",status:"in_review"},
  {...row,id:"outside",territory:"Redwood",type:"urgent_flag",status:"follow_up"},
];
const ids=(viewer,q)=>suggestions(viewer,records,q).updates.map(s=>s.id);
assert.deepEqual(ids(hr,"2026"),["assigned","personal"]);
assert.deepEqual(ids(hr,"valley renee dec pending"),["assigned"]);
assert.deepEqual(ids(hr,"wu 2026-12 full"),["assigned"]);
assert.deepEqual(ids(manager,"2026"),["personal"]);
assert.deepEqual(ids(manager,"mid-month review"),["personal"]);
assert.deepEqual(ids({...hr,territories:[]},"Cedar"),[]);
assert.deepEqual(ids(admin,"2026"),["assigned","personal","outside"]);
assert.deepEqual(ids({...admin,role:"executive"},"flag follow up"),["outside"]);
const follow={...row,status:"follow_up",notes:[{eventType:"note",bySubmitter:true}]};
assert.equal(searchStatus(follow,false),"Manager replied");
assert.equal(searchStatus(follow,true),"Waiting for HR");
assert(feedMatches(follow,"manager replied",tokens("manager replied")));
assert.equal(searchStatus({...row,urgent:true,status:"resolved"},false),"Resolved");
assert.equal(searchStatus({...row,urgent:true},false),"Urgent · Pending");
assert.deepEqual(suggestions(hr,records,"Cedar").territories,hr.territories);
assert.deepEqual(suggestions(hr,records,"Red").territories,[]);
assert.deepEqual(suggestions(manager,records,"Pine").territories,[]);
for (const q of ["summaryword","formword","noteword","other@example.invalid","...",""]) {
  assert.deepEqual(ids(admin,q),[]);
}
assert(feedMatches(row,"summaryword",tokens("summaryword")));
assert(!feedMatches(row,"noteword",tokens("noteword")));
assert(!feedMatches(row,"formword",tokens("formword")));
assert(!questionsFor(manager).some(q=>q.category==="Review" || q.id==="users"));
assert(!questionsFor(hr).some(q=>q.id==="users"));
assert(questionsFor(admin).some(q=>q.id==="users"));
assert(faqMatches(manager,"how can I save my draft").some(q=>q.id==="draft"));
assert(faqMatches(hr,"compare months").some(q=>q.id==="compare"));
assert(faqMatches(manager,"diagnostics").some(q=>q.id==="privacy"));
assert(faqMatches(manager,"idea").some(q=>q.id==="feature"));
const now=Date.UTC(2026,11,15);
const recent=Array.from({length:10},(_,i)=>({event:"error",at:now-i*60000,stack:"sensitive"}));
const sample=snapshot({recent},"Chrome/109 Edg/120 full user agent",375,now);
assert.equal(sample.browser,"Edge");
assert.equal(sample.layout,"Mobile");
assert.equal(sample.recent.length,8);
assert.deepEqual(sample.recent[7],{event:"error",minutes:9});
assert(!JSON.stringify(sample).includes("sensitive"));
const aged=snapshot({recent:[{event:"help",at:now-1800001},{event:"online",at:now+2}]},"Firefox/125",1280,now);
assert.deepEqual(aged,{browser:"Firefox",layout:"Desktop",recent:[]});
console.log("Workspace search passed · role scoping, field exclusions, FAQ visibility and diagnostic bounds");
