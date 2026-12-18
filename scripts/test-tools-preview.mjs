// Offline only. Verify the live entry policy separately from simulated permissions.
import assert from "node:assert/strict";
import { buildSync } from "esbuild";
import { readFileSync } from "node:fs";

const {outputFiles} = buildSync({
  stdin: {resolveDir:process.cwd(), contents:[
    'export * from "./src/components/shell/sections";',
    'export * from "./src/initiatives/resources";',
    'export {sampleCases} from "./src/initiatives/Requests";',
    'export {sampleAwards} from "./src/initiatives/Recognition";',
  ].join("\n")},
  bundle:true, platform:"node", format:"esm", write:false, jsx:"automatic"
});
const {canPreviewTools,sectionsFor,samplePeople,allowedPage,resourcesFor,sampleCases,sampleAwards} =
  await import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].contents).toString("base64"));

assert.equal(canPreviewTools(null),false);
for (const role of ["admin","executive","hr","submitter","unrecognized"]) {
  for (const active of [false,true]) for (const dashboardRework of [undefined,false,true]) {
    const account={role,active,dashboardRework,territories:[],ownTerritory:"Example"};
    const expected=active && !!dashboardRework && ["admin","hr","executive"].includes(role);
    assert.equal(canPreviewTools(account),expected);
    const entries=sectionsFor(account,true).flatMap(g=>g.items).filter(item=>item.id==="preview");
    assert.equal(entries.length,expected?1:0);
    assert(!entries.some(item=>item.mobileTab));
  }
}

const sample=samplePeople();
for(const who of sample){
  assert(who.email.endsWith("@example.invalid"));
  assert.equal(canPreviewTools(who),false);
  assert.equal(allowedPage(who,"access"),who.role==="admin");
  assert.equal(allowedPage(who,"inbox"),who.role==="admin"||who.role==="hr");
  assert.equal(allowedPage(who,"guides"),!!who.manager);
}
const tools=who=>resourcesFor(who).filter(t=>t.page==="requests").map(t=>t.id);
const single=sample.find(p=>p.tools.length===1 && p.tools.includes("territories"));
assert.deepEqual(tools(single),["territories"]);
single.tools.push("i9");
assert.deepEqual(tools(single),["territories","i9"]);
assert.deepEqual(tools(samplePeople().find(p=>p.email===single.email)),["territories"]);
assert.deepEqual(new Set(sampleCases().map(c=>c.kind)),new Set(["i9","tps","incident","staff","territories"]));
const item=sampleCases()[0];
item.history.push({});
assert.equal(sampleCases()[0].history.length,0);
assert(sampleAwards().every(a=>a.email.endsWith("@example.invalid")));

// Check the full preview module graph, including transitive imports. Only
// the real shell may open support. No live data or draft clients in samples.
const {metafile}=buildSync({
  entryPoints:["src/initiatives/Preview.tsx"],bundle:true,jsx:"automatic",write:false,
  metafile:true,outdir:"unused",loader:{".svg":"dataurl",".webp":"dataurl"}
});
for (const path of Object.keys(metafile.inputs)) {
  assert.doesNotMatch(path,/node_modules\/(?:@firebase|firebase)\/|src\/lib\/(?:auth|firebase|users|submissions|monthlyDrafts)\.|src\/components\/help\//);
  if (path.startsWith("src/initiatives/")) {
    assert.doesNotMatch(readFileSync(path,"utf8"),/\b(?:fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|httpsCallable)\b|\/open-resource\/|https?:\/\//);
  }
}
console.log("HR tools preview passes audience, simulated tools, fresh session and data isolation checks.");
