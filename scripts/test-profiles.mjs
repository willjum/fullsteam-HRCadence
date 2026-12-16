// Offline checks for this page's role, history and monthly boundaries.
import assert from "node:assert/strict";
import {buildSync} from "esbuild";

const {outputFiles} = buildSync({
  stdin:{contents:[
    'export * from "./src/components/profile/territory.ts";',
    'export {TERRITORIES} from "./src/lib/constants.ts";',
    'export {monthlyPayload} from "./src/forms/monthly.ts";',
  ].join("\n"),resolveDir:process.cwd()},
  bundle:true, platform:"node", format:"esm", write:false,
});
const {territoryProfile,reviewAreas,monthlyTopics,TERRITORIES,monthlyPayload} =
  await import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].contents).toString("base64"));
const [assigned, own, hidden]=TERRITORIES;
const me={role:"hr",email:"hr@example.invalid",territories:[assigned],ownTerritory:own};
const end="2027-01", now=Date.parse(end+"-14T18:00:00Z");
const ago=hours=>new Date(now-hours*3600000).toISOString();
const make=(id,fields={})=>({
  id,territory:assigned,reportingMonth:end,submittedBy:"staff@example.invalid",submitterName:"Manager",
  type:"monthly_update",status:"pending",urgent:false,createdAt:ago(8),updatedAt:ago(1),notes:[],formData:{},...fields,
});
const reply={eventType:"note",bySubmitter:true,createdAt:ago(3)};
const echo={eventType:"email_sent",createdAt:ago(1)};
const data=[
  make("urgent",{type:"urgent_flag",imported:true,createdAt:ago(800)}),
  make("waiting",{type:"mid_month",status:"follow_up",notes:[echo]}),
  make("answered",{type:"mid_month",status:"follow_up",notes:[reply,echo]}),
  make("old",{imported:true,reportingMonth:"2026-12"}),
  make("done",{status:"resolved",urgent:true,reportingMonth:"2026-11"}),
  make("mine",{submittedBy:me.email,urgent:true}),
  make("outside",{territory:own,submittedBy:me.email}),
  make("private",{territory:own}),
  make("forbidden",{territory:hidden}),
];
const get=(name,user=me,rows=data)=>territoryProfile(user,rows,name,end,now);
assert.deepEqual(reviewAreas(me),[assigned]);
assert.deepEqual(reviewAreas({...me,role:"submitter"}),[]);
for(const role of ["admin","executive"]) assert.deepEqual(reviewAreas({...me,role}),TERRITORIES);
assert.equal(get(hidden),null);
assert.equal(get(assigned,{...me,role:"submitter"}),null);
assert.equal(get("Not on roster"),null);
const self=get(own);
assert.ok(self.personal);
assert.deepEqual(self.history.map(r=>r.item.id),["outside"]);
assert.equal(self.open.length+self.monthly.length,0);
const history=get("Former area",{...me,role:"admin"},[make("past",{territory:"Former area"})]);
assert.ok(!history.onRoster && history.history.length===1);
const profile=get(assigned);
assert.equal(profile.history.length,6);
assert.deepEqual(profile.open.map(r=>r.item.id),["urgent","answered","waiting"]);
assert.ok(profile.open[0].urgent);
assert.equal(profile.open[1].activity,reply.createdAt);
assert.equal(profile.open[1].state,"replied");
assert.equal(profile.open[2].state,"waiting");
assert.ok(profile.byId.get("old").historical);
assert.ok(profile.byId.get("mine").own);
assert.ok(!profile.resolved[0].urgent);
assert.equal(profile.calendar[5].reports[0].id,"mine");
assert.deepEqual(profile.calendar.map(c=>c.month),["2026-08","2026-09","2026-10","2026-11","2026-12","2027-01"]);

const payload=monthlyPayload({hrResponseDelays:"No",sopUpdates:"No",supportNeeded:"No",recurringQuestions:"No",
  protectedLeave:"Yes",leaveNames:"Fictional example",leaveUpdate:"Test only",
  exitInterview:"Yes",exitSummary:"Fictional feedback",exitFollowUp:"No"});
const flags={hrResponseDelays:false,sopUpdatesNeeded:true,supportNeeded:false,recurringQuestions:false,
  protectedLeave:false,exitInterview:false};
const reports=[
  make("full",{...payload,flags}),make("a",{...payload,flags,reportingMonth:"2026-12"}),
  make("b",{...payload,flags,reportingMonth:"2026-12"}),make("text",{reportingMonth:"2026-11",formData:{supportNeeded:"Yes"}})
];
const p=get(assigned,me,reports);
assert.equal(p.calendar[4].reports.length,2);
const answers=monthlyTopics(p,"answers"), ai=monthlyTopics(p,"flags");
const {differences}=answers;
assert.deepEqual(ai.differences,differences);
for (const trend of [answers,ai]) {
  assert.equal(trend.rows.length,5);
  assert.ok(trend.rows.every(r=>r.cells.slice(0,5).every(c=>c.count===null)));
}
const last=(trend,topic)=>trend.rows.find(r=>r.topic.key===topic).cells.at(-1).count;
assert.equal(last(answers,"events"),1);
assert.equal(last(ai,"events"),0);
assert.equal(last(ai,"sop"),1);
assert.equal(last(answers,"sop"),0);
const compact=items=>items.map(d=>[d.report.id,d.report.reportingMonth,d.topic.key,d.aiOnly]);
assert.deepEqual(compact(differences),[["full",end,"sop",true],["full",end,"events",false]]);
assert.deepEqual(monthlyTopics(self,"answers").differences,[]);

// No comparison if either side is missing or incomplete, or there is no unique filing.
const full=reports[0];
const invalid=[
  {...full,flags:undefined,aiSummary:"Summary only"}, {...full,flags:{...flags,protectedLeave:null}},
  {...full,monthlyResponses:undefined}, {...full,monthlyResponses:{...payload.monthlyResponses,
    choices:{...payload.monthlyResponses.choices,recurringQuestions:""}}},
  {...full,reportingMonth:"2026-07"},{...full,reportingMonth:"2027-02"},
  {...full,territory:hidden},{...full,type:"mid_month"},
];
const compare=rows=>monthlyTopics(get(assigned,me,rows),"answers").differences;
for(const report of invalid) assert.deepEqual(compare([report]),[]);
assert.deepEqual(compare([full,{...full,id:"another"}]),[]);
assert.deepEqual(compare([full,{...full}]),differences);
// Different events within the same positive group do not expose private subtopics.
const grouped={...full,flags:{...flags,sopUpdatesNeeded:false,exitInterview:true}};
assert.deepEqual(compare([grouped]),[]);
const older={...full,id:"older",reportingMonth:"2026-12",status:"resolved",flags:{...flags,protectedLeave:true}};
const original=structuredClone([older,full]);
assert.deepEqual(compact(compare([older,full])),[
  ["full",end,"sop",true],["older","2026-12","sop",true],["full",end,"events",false],
]);
assert.deepEqual([older,full],original);
console.log("Profiles passed · roles, history, queue, duplicates, source coverage, grouped topics, difference priority and ticket IDs");
