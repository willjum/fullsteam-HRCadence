// Offline regression checks for the three reviewer views. No Firebase or app session.
import assert from "node:assert/strict";
import { buildSync } from "esbuild";

const {outputFiles} = buildSync({
  stdin: {
    contents: [
      'export * from "./src/rework/analyticsReview.ts";',
      'export {reviewScope, summarizeTrends} from "./src/rework/analytics.ts";',
      'export {bucketize} from "./src/rework/queue.ts";',
      'export {monthlyPayload} from "./src/forms/monthly.ts";',
    ].join("\n"),
    resolveDir: process.cwd(),
  },
  bundle:true, platform:"node", format:"esm", write:false,
});
const { activityAge, comparison, filingGrid, managerAnswer, openWork, reviewScope, summarizeTrends,
  bucketize, monthlyPayload } = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"));

const me = {role:"hr",email:"reviewer@example.invalid",territories:["A","B","C"],ownTerritory:"D"};
const current = "2027-01";
const now = Date.parse("2027-01-17T19:00:00Z");
const ago = h => new Date(now - h * 3600000).toISOString();
const make = (id, fields={}) => ({
  id,type:"monthly_update",territory:"A",reportingMonth:"2026-12",submitterName:"Manager",
  submittedBy:"manager@example.invalid",createdAt:ago(500),updatedAt:ago(1),status:"pending",
  formData:{},notes:[],urgent:false,...fields,
});
const payload = monthlyPayload({
  hrResponseDelays:"Yes", delayedRequest:"First line\nSecond line",waiting:"Yes",
  sopUpdates:"Yes",sopName:"Timecards",training:"Yes",update:"Yes",
  protectedLeave:"Yes",leaveNames:"Private name",leaveUpdate:"Private note",
  exitInterview:"Yes",exitSummary:"Private feedback",exitFollowUp:"Yes",
  supportNeeded:"Yes",supportRequest:"Send the guide.",supportBy:"2027-01-25",
  recurringQuestions:"No",additionalContext:"Separate context",
});
const record = make("full",payload);
const old = make("old",{territory:"B",imported:true,formData:{sopUpdates:"No",protectedLeave:"Private note"}});
const urgent = make("urgent",{type:"urgent_flag",imported:true});
const own = make("own",{territory:"D",submittedBy:me.email});
const former = make("former",{territory:"Former",type:"mid_month"});
const previous = make("earlier",{reportingMonth:"2026-10",imported:true});
const reports = [record,record,old,urgent,own,former,previous,make("future",{reportingMonth:"2027-02"})];
const scope = reviewScope(me,reports,current);
assert.deepEqual(scope.territories,["A","B","C"]);
assert.ok(reviewScope({...me,role:"executive"},reports,current).territories.includes("Former"));
assert.ok(!scope.reports.some(r=>["own","urgent","former","future"].includes(r.id)));
const grid = filingGrid(scope.reports,scope.territories,current,6,"");
assert.deepEqual(grid.months,["2026-08","2026-09","2026-10","2026-11","2026-12","2027-01"]);
assert.deepEqual(grid.rows.map(r=>r.cells.map(c=>c.reports.length)),[[0,0,1,0,1,0],[0,0,0,0,1,0],[0,0,0,0,0,0]]);
const options = {territory:"",span:3,end:"2026-12",source:"answers"};
const byArea = comparison(scope.reports,scope.territories,options);
const months = comparison(scope.reports,scope.territories,{...options,territory:"A"});
assert.deepEqual(months.map(r=>r.month),["2026-12","2026-11","2026-10"]);
assert.equal(months[1].reports.length,0);
assert.deepEqual(byArea.map(c=>managerAnswer(c,"sopUpdates",false).label),["Yes","Text only","No report"]);
assert.equal(managerAnswer(byArea[1],"sopUpdates",true).text,"No");
assert.equal(managerAnswer(byArea[1],"protectedLeave",true).text,undefined);
const answer = (topic,reading=true,item=record) => managerAnswer({...byArea[0],reports:[item]},topic,reading);
assert.equal(answer("sopUpdates").context,"Update · Training");
assert.equal(answer("sopUpdates").text,"Timecards");
assert.equal(answer("hrResponseDelays").context,"Still waiting when filed");
assert.equal(answer("hrResponseDelays").text,"First line\nSecond line");
assert.equal(answer("hrResponseDelays",false).text,undefined);
assert.equal(answer("recurringQuestions").label,"No");
assert.equal(answer("supportNeeded").text,"Send the guide.");
assert.equal(answer("supportNeeded").context,"Requested by 2027-01-25");
assert.equal(answer("supportNeeded",true,{...record, monthlyResponses:{version:1,choices:{...payload.monthlyResponses.choices,
  supportBy:"2027-02-31"}}}).context,"");
assert.equal(answer("sopUpdates",true,{...record,formData:{sopUpdates:"Yes\nKeep this\nHelp requested: Other"}}).text,
  "Keep this\nHelp requested: Other");
for (const key of ["protectedLeave","exitInterview"]) {
  assert.deepEqual(answer(key,false),{label:"Private"});
  assert.equal(answer(key).label,"Yes");
  assert.equal(answer(key).text,undefined);
  assert.ok(!JSON.stringify(answer(key)).includes("Private"));
}
assert.equal(answer("exitInterview").context,"Follow-up requested");
assert.equal(answer("sopUpdates",true,make("ai",{flags:{sopUpdatesNeeded:true}})).label,"Unavailable");
assert.equal(answer("sopUpdates",true,{...record,monthlyResponses:{...payload.monthlyResponses,version:2}}).label,"Text only");
const conflicts = [...scope.reports,make("conflict")];
const cell = comparison(conflicts,scope.territories,options)[0];
assert.deepEqual(cell.reports.map(s=>s.id),["full","conflict"]);
assert.deepEqual(managerAnswer(cell,"sopUpdates",true),{label:"Multiple reports"});
const last = summarizeTrends(conflicts,options).coverage.at(-1);
assert.equal(last.received,2);
assert.deepEqual(last.conflicts,["A"]);
assert.equal(last.used.length,0);

const ask = {eventType:"status_change",createdAt:ago(96),bySubmitter:false,author:"Reviewer"};
const reply = {eventType:"note",createdAt:ago(50),bySubmitter:true,author:"Manager"};
const note = {eventType:"note",createdAt:ago(25),bySubmitter:false,author:"Reviewer"};
const echo = {eventType:"email_sent",createdAt:ago(1),author:"Kalends"};
const work = [old,urgent,own,former,
  make("self",{submittedBy:me.email,urgent:true}),
  make("resolved",{status:"resolved",urgent:true}),
  make("waiting",{status:"follow_up",notes:[ask,echo],territory:"B",urgent:true}),
  make("replied",{status:"follow_up",notes:[ask,reply,echo]}),
  make("hr-note",{status:"follow_up",notes:[ask,reply,note,echo]}),
  make("reopened",{imported:true,notes:[reply,echo]}),
  make("new",{reportingMonth:current,createdAt:ago(4),notes:[echo]}),
];
const grouped = openWork(work,me,current,now,"");
const buckets = bucketize(work,me,now);
const ids = rows => rows.map(r=>r.item.id).sort();
assert.deepEqual(ids(grouped.hr),ids(buckets.review));
assert.deepEqual(ids(grouped.manager),ids(buckets.waiting));
assert.deepEqual(ids(grouped.hr),["hr-note","new","reopened","replied","urgent"]);
assert.deepEqual(ids(grouped.manager),["waiting"]);
assert.deepEqual(ids(grouped.urgent),["urgent","waiting"]);
assert.equal(grouped.previous.length,5);
assert.equal(grouped.all[0].item.id,"urgent");
assert.equal(grouped.all.at(-1).item.id,"new");
assert.equal(grouped.all.find(r=>r.item.id==="hr-note").activity,note.createdAt);
assert.equal(grouped.all.find(r=>r.item.id==="replied").activity,reply.createdAt);
assert.deepEqual(ids(openWork(work,me,current,now,"B").all),["waiting"]);
assert.deepEqual(ids(openWork(work,{...me,role:"submitter"},current,now,"").all),[]);
assert.deepEqual(ids(openWork(work,{...me,role:"admin"},current,now,"Former").all),["former"]);
for (const [time,expected] of [[now,"Just now"],[now-120000,"2m ago"],[Date.parse(ago(3)),"3h ago"],
  [Date.parse(ago(25)),"1 day ago"],[Date.parse(ago(50)),"2 days ago"],[NaN,"Time unavailable"],[now+1,"Time unavailable"]]) {
  assert.equal(activityAge(time,now),expected);
}
console.log("Analytics review checks passed · comparisons, scope, history, privacy, open work and activity");
