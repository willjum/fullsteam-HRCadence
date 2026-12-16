// Offline. Exercise the same calculations used by the reviewer screen.
import assert from "node:assert/strict";
import { buildSync } from "esbuild";

const {outputFiles} = buildSync({
  stdin: {
    contents: 'export * from "./src/rework/analytics.ts"; export * from "./src/components/shell/searchShortcut.ts";',
    resolveDir: process.cwd(),
  },
  bundle:true, platform:"node", format:"esm", write:false,
});
const { reviewScope, shiftMonth, monthsEnding, summarizeTrends, selectionFor, reportDifferences, searchShortcut } =
  await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"));

const user = {role:"hr", email:"reviewer@example.invalid", territories:["East", "West"], ownTerritory:"South"};
const current = "2027-02";
const filters = { end:shiftMonth(current,-1), span:3, territory:"", source:"answers" };
const full = (id, territory, reportingMonth, other={}) => ({
  id, territory, reportingMonth, type:"monthly_update", submittedBy:"manager@example.invalid",
  createdAt:"2027-02-01T02:00:00Z", status:"resolved", formData:{}, ...other,
});
const choices = {
  hrResponseDelays:"No", sopUpdates:"No", protectedLeave:"No", exitInterview:"No",
  supportNeeded:"No", recurringQuestions:"No",
};
const answers = patch => ({version:1, choices:{...choices, ...patch}});
const flags = {
  hrResponseDelays:false, sopUpdatesNeeded:false, protectedLeave:false, exitInterview:false,
  supportNeeded:false, recurringQuestions:false,
};
const east = [
  full("first","East","2026-11",{monthlyResponses:answers({sopUpdates:"Yes",protectedLeave:"Yes",exitInterview:"Yes"}), flags}),
  full("second","East","2026-12",{monthlyResponses:answers({}), flags:{...flags, sopUpdatesNeeded:true}}),
  full("third","East","2027-01",{submittedBy:user.email, monthlyResponses:answers({sopUpdates:"Yes",exitInterview:"Yes"})}),
];
const west = [
  full("archived","West","2026-11",{imported:true,formData:{sopUpdates:"Yes"}}),
  full("classic","West","2026-12",{flags:{...flags, sopUpdatesNeeded:true, exitInterview:true, protectedLeave:true}}),
  full("version2","West","2027-01",{monthlyResponses:{version:2,choices},flags:{sopUpdatesNeeded:false}}),
];
const south = full("own","South","2026-11",{submittedBy:user.email, monthlyResponses:answers({sopUpdates:"Yes"})});
const records = [...east, ...west, south, east[0],
  full("extra","West","2027-01",{type:"urgent_flag",flags}),
  full("note","West","2027-01",{type:"mid_month",flags}),
  full("bad","East","2026-19"), full("later","East","2027-03"), full("old","Former","2020-12",{imported:true}),
];
const scope = reviewScope(user, records, current);
assert.deepEqual(scope.territories, ["East","West"]);
assert.deepEqual(scope.reports.map(s => s.id), [...east,...west,east[0]].map(s => s.id));
assert.deepEqual(scope.ends.slice(0,3), ["2027-02","2027-01","2026-12"]);
assert.deepEqual(monthsEnding(filters.end,3),["2026-11","2026-12","2027-01"]);
assert.equal(monthsEnding(filters.end,12)[0], "2026-02");
assert.equal(shiftMonth("2024-02",1),"2024-03");
assert.deepEqual(reviewScope({...user,territories:[]},records,current).reports,[]);
assert.deepEqual(reviewScope({...user,role:"submitter"},records,current).reports,[]);
for (const role of ["admin","executive"]) {
  const broad = reviewScope({...user,role},records,current);
  assert.ok(broad.territories.includes("Former"));
  assert.ok(broad.reports.includes(south));
  assert.equal(broad.ends.at(-1),"2020-12");
}
const counts = (result,key) => {
  const row = result.rows.find(r => r.topic.key===key);
  return [...row.cells.map(c => c.count), row.repeatCount];
};
const data = summarizeTrends(scope.reports,filters);
assert.deepEqual(data.coverage.map(c=>[c.used.length,c.received]), [[1,2],[1,2],[1,2]]);
assert.equal(data.comparable,1);
assert.deepEqual(counts(data,"sop"), [1,0,1,1]);
assert.deepEqual(counts(data,"events"), [1,0,1,1]);
assert.deepEqual(counts(data,"delays"), [0,0,0,0]);
assert.deepEqual(selectionFor(data),{key:"sop",month:null});
assert.deepEqual(data.rows.find(r=>r.topic.key==="sop").recurring[0].map(s=>s.id),["first","third"]);
const ai = summarizeTrends(scope.reports,{...filters,source:"flags"});
assert.deepEqual(ai.coverage.map(c=>c.used.length),[1,2,0]);
assert.deepEqual(counts(ai,"sop"),[0,2,null,0]);
assert.deepEqual(counts(ai,"events"),[0,1,null,0]);
assert.deepEqual(selectionFor(ai),{key:"sop",month:"2026-12"});
assert.deepEqual(selectionFor(ai,{key:"events",month:"2027-01"}),{key:"coverage",month:"2027-01"});
const historic = summarizeTrends(scope.reports,{...filters,territory:"West"});
assert.deepEqual(counts(historic,"sop"),[null,null,null,null]);
assert.deepEqual(selectionFor(historic),{key:"coverage",month:"2027-01"});
const none = summarizeTrends([],{...filters,span:6});
assert.equal(none.coverage.length,6);
assert.ok(none.coverage.every(c=>!c.received));
assert.deepEqual(selectionFor(none),{key:"coverage",month:filters.end});
const mismatched = summarizeTrends([east[0],{...east[2],territory:"West"}], filters);
assert.deepEqual(counts(mismatched,"sop"),[1,null,1,null]);
const double = summarizeTrends([...east, {...east[0],id:"duplicate",monthlyResponses:answers({})}],filters);
assert.deepEqual(counts(double,"sop"),[null,0,1,0]);
assert.deepEqual(double.coverage[0].conflicts,["East"]);
assert.equal(double.coverage[0].received,1);
// Same monthly totals, two opposing answers. A report in both query results
// must still count once. Manager-only filings in another territory stay out.
const matched = full("agree","West","2026-11",{monthlyResponses:answers({protectedLeave:"Yes"}),flags:{...flags,exitInterview:true}});
const noFlag = full("manager","West","2026-12",{monthlyResponses:answers({sopUpdates:"Yes"}),flags});
const offRoster = {...south,flags};
const shared = reviewScope(user,[matched,noFlag,east[1],east[1],offRoster],current).reports;
const describe = result => result.differences.map(d=>[d.report.id,d.topic.key,d.aiOnly]);
for (const source of ["answers","flags"]) {
  const trend = summarizeTrends(shared,{...filters,source});
  assert.deepEqual(counts(trend,"sop").slice(0,3),[0,1,null]);
  assert.deepEqual(describe(trend),[["second","sop",true],["manager","sop",false]]);
  assert.equal(trend.rows.find(r=>r.topic.key==="sop").cells[1].differenceCount,2);
  assert.equal(trend.compared,3);
  assert.deepEqual(describe(summarizeTrends(shared,{...filters,source,territory:"East"})),[["second","sop",true]]);
  assert.deepEqual(describe(summarizeTrends(shared,{...filters,source,end:"2026-11"})),[]);
  assert.deepEqual(describe(summarizeTrends([...shared,{...noFlag,id:"other"}],{...filters,source})),[["second","sop",true]]);
  const disjoint = summarizeTrends([{...noFlag,flags:undefined},{...east[1],monthlyResponses:undefined}],{...filters,source});
  assert.equal(disjoint.compared,0);
  assert.equal(disjoint.differences.length,0);
  assert.equal(disjoint.coverage[1].used.length,1);
}
assert.deepEqual(reportDifferences(matched),[]);
assert.equal(reportDifferences({...matched,type:"mid_month"}),null);
assert.equal(reportDifferences({...matched,flags:{...flags,exitInterview:undefined}}),null);
assert.deepEqual(describe(data),[["second","sop",true],["first","sop",false],["first","events",false]]);
assert.deepEqual(describe(ai),describe(data));
assert.equal(data.compared,2);
assert.equal(none.compared,0);
for (const malformed of [undefined,"","no","N/A",false]) {
  const invalid = summarizeTrends([{...east[0],monthlyResponses:answers({sopUpdates:malformed})}],filters);
  assert.equal(invalid.coverage[0].used.length,0);
}
for (const [platform,display] of [["MacIntel","⌘ K"],["Win32","Ctrl K"],["Linux x86_64","Ctrl K"],["","Ctrl K"],["iPhone",""]]) {
  assert.equal(searchShortcut({platform,maxTouchPoints:0}),display);
}
assert.equal(searchShortcut({platform:"MacIntel",maxTouchPoints:5}),"");
assert.equal(searchShortcut({platform:"Linux",userAgentData:{platform:"macOS"}}),"⌘ K");
assert.equal(searchShortcut({platform:"Linux",userAgentData:{platform:"Android",mobile:true}}),"");
console.log("PASS · scope, coverage, repeat evidence, duplicates, history, AI sources, paired differences, grouped events and platform shortcuts");
