// Offline only. Exercise the real handler with in-memory transactions and a mail double.
import assert from "node:assert/strict";
import {createHash, randomUUID} from "node:crypto";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import ts from "typescript";

function compile(file, deps={}) {
  const filename="functions/src/"+file+".ts";
  const code=ts.transpileModule(readFileSync(filename,"utf8"),{
    compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS},
  }).outputText;
  const exports={};
  vm.runInNewContext(code,{exports,require:name=>{
    assert(Object.hasOwn(deps,name),"Unexpected module "+name);
    return deps[name];
  },Date:class extends Date { static now() {return now;} }},{filename,timeout:1500});
  return exports;
}
let now=Date.UTC(2026,11,15);
const contract=compile("supportContract");
const destination="wramirez@fullsteamstaffing.com";
const reporter="fictional@jolietstaffing.biz";
const profile={role:"submitter",active:true,dashboardRework:true};
const records=new Map(), sent=[], logs=[];
const configure=(props={})=>records.set("users/"+reporter,{...profile,...props});
let transaction=Promise.resolve(), outcome="ok", override=destination;
const db={
  doc(path) {return {path,update:async patch=>{
    if (outcome==="update") throw Error("Internal details");
    records.set(path,{...records.get(path),...patch});
  }};},
  runTransaction(action) {
    const run=transaction.then(async()=>{
      const edits=new Map();
      const result=await action({
        get:async ref=>({data:()=>records.get(ref.path)}),
        set:(ref,value)=>edits.set(ref.path,value),
        create:(ref,value)=>{assert(!records.has(ref.path));edits.set(ref.path,value);},
      });
      for(const [key,value] of edits) records.set(key,value);
      return result;
    });
    transaction=run.catch(()=>{});
    return run;
  },
};
class HttpsError extends Error {
  constructor(code,message) { super(message);this.code=code; }
}
const {sendSupport}=compile("support",{
  "node:crypto":{createHash},
  "./supportContract":contract,
  "firebase-admin/firestore":{getFirestore:()=>db},
  "firebase-functions/logger":{warn:(...args)=>logs.push(args)},
  "firebase-functions/v2/https":{HttpsError,onCall:(_,fn)=>fn},
  "./mail":{
    MAIL_FROM:{value:()=>"dev@example.invalid"},MAIL_OVERRIDE_TO:{value:()=>override},
    SMTP_PASS:{},SMTP_USER:{},
    makeTransport:()=>({sendMail:async mail=>{
      sent.push(mail);
      if (outcome==="timeout") throw Error("Sensitive transport details");
      return {accepted:outcome==="rejected"?[]:[mail.to]};
    }}),
  },
});
const token={email:reporter.toUpperCase(),email_verified:true,firebase:{sign_in_provider:"google.com"}};
const problem=()=>({id:randomUUID(),kind:"problem",area:"search",message:"  Filters stayed on.  ",extra:"Clear all"});
const diagnostics={browser:"Edge",layout:"Desktop",recent:[{event:"dashboard",minutes:5},{event:"offline",minutes:0}]};
const send=(data,auth=token)=>sendSupport({auth:{token:auth},data});
const denied=(promise,code)=>assert.rejects(promise,err=>err instanceof HttpsError && err.code===code);

await denied(sendSupport({}),"unauthenticated");
for(const patch of [{email_verified:false},{email:"example@unknown.invalid"},{email:"a@b@fullsteamstaffing.com"},{firebase:{sign_in_provider:"password"}}]) {
  await denied(send(problem(),{...token,...patch}),"unauthenticated");
}
await denied(send(problem()),"permission-denied");
for(const patch of [{active:false},{dashboardRework:false},{role:"other"}]) {
  configure(patch);
  await denied(send(problem()),"permission-denied");
}
configure();
override="other@example.invalid";
await denied(send(problem()),"failed-precondition");
override=destination;
for(const patch of [
  {to:reporter},{replyTo:reporter},{id:"not-a-uuid"},{area:"toString"},{kind:"other"},
  {message:42},{message:"  "},{message:"\0"},{message:"a".repeat(2001)},{extra:"a".repeat(1201)},
  {kind:"feature",diagnostics},{diagnostics:{...diagnostics,url:"private"}},
  {diagnostics:{...diagnostics,browser:"Full user agent string"}},
  ...[Array(9).fill({event:"help",minutes:0}),[{event:"unknown",minutes:0}],
    [{event:"error",minutes:1,stack:"private"}],...[31,-1,0.3,Infinity].map(minutes=>[{event:"error",minutes}])]
    .map(recent=>({diagnostics:{...diagnostics,recent}})),
]) await denied(send({...problem(),...patch}),"invalid-argument");
assert.equal(sent.length,0);
assert.equal(records.size,1);

const request={...problem(),diagnostics};
const [first,duplicate]=await Promise.all([send(request),send(request)]);
assert.equal(first.status,"sent");
assert.equal(first.reference,contract.reference(request.id));
assert.equal(duplicate.reference,first.reference);
assert.equal((await send(request)).status,"sent");
assert.equal(sent.length,1);
const mail=sent[0];
assert.equal(mail.to,destination);
assert.equal(mail.replyTo,reporter);
assert.equal(mail.subject,"[TEST] [Kalends] Problem report · "+first.reference);
assert(!mail.html && mail.disableFileAccess && mail.disableUrlAccess);
assert(mail.text.includes("Filters stayed on.") && mail.text.includes("Clear all"));
for(const line of contract.logLines(diagnostics)) assert(mail.text.includes(line));
await denied(send({...request,message:"Changed"}),"already-exists");
configure({active:false});
await denied(send(request),"permission-denied");
configure({role:"hr"});
override="";
const idea={...problem(),kind:"feature",message:"New columns\nSubject: user-supplied text"};
await send(idea);
assert.match(sent[1].subject,/^\[Kalends\] Feature request · K-[A-F0-9]{10}$/);
assert.equal(sent[1].to,destination);
assert(!sent[1].text.includes("diagnostics") && sent[1].text.includes("New columns"));
for(const scenario of ["timeout","rejected","update"]) {
  outcome=scenario;
  const report=problem();
  const result=await send(report);
  assert.equal(result.status,"unconfirmed");
  const attempts=sent.length;
  assert.equal((await send(report)).reference,result.reference);
  assert.equal(sent.length,attempts);
}
assert.equal(logs.length,3);
assert(!/Filters|Sensitive|Internal|fictional/.test(JSON.stringify(logs)));
const stored=JSON.stringify([...records].filter(([id])=>id.startsWith("support")));
assert(!/Filters|Clear all|fictional|New columns|offline/.test(stored));
outcome="ok";
configure({role:"admin"});
await send(problem()); // six reservations, including uncertain ones
await denied(send(problem()),"resource-exhausted");
assert.equal((await send(request)).status,"sent");
assert.equal(sent.length,6);
for (const count of [6,6,2]) {
  now+=3600001;
  for(let i=0;i<count;i++) await send(problem());
}
await denied(send(problem()),"resource-exhausted");
now+=24*3600000;
configure({role:"executive"});
assert.equal((await send(problem())).status,"sent");
console.log("Support passed · access, safe inputs, routing, opt-in log, duplicate prevention, delivery failures and limits");
