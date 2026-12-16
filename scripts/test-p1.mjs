#!/usr/bin/env node
// Run from project root. Compile the real event handlers and template with
// in-memory data, parameter stubs and an SMTP double. No Firebase connections.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function readModule(filename, deps = {}, globals = {}) {
  const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  const ctx = vm.createContext({
    exports: {},
    require(name) {
      if (!Object.hasOwn(deps, name)) throw Error('Unexpected dependency: ' + name);
      return deps[name];
    },
    ...globals,
  });
  vm.runInContext(code, ctx, { filename, timeout: 1500 });
  return ctx.exports;
}

const addr = name => name + '@example.invalid';
const testers = addr('tester'), hr = addr('dual'), admin = addr('admin');
const second = addr('nonpilot'), empty = addr('inactive');
const actors = [
  [hr, { role: 'hr', ownTerritory: 'Cedar', territories: ['Cedar'], displayName: 'Dual', active: true }],
  [admin, { role: 'admin', displayName: 'Admin', active: true }],
  [second, { role: 'submitter', displayName: 'Manager', ownTerritory: 'Hill', active: true }],
  [empty, { role: 'submitter', displayName: 'Inactive', ownTerritory: 'Valley', active: false }],
];
let entries = [], pilot = '', override = testers, messages = [], updates = [];
const logged = [];
const logger = { warn() {}, info() {}, error() { logged.push('error'); } };
const makeDoc = (id, object) => ({ id, data: () => object });
const db = {
  collection(name) {
    if (name === 'users') return { get: async () => actors.map(([id, obj]) => makeDoc(id, obj)) };
    if (name !== 'submissions') throw Error('Unexpected collection: ' + name);
    const filters = [];
    return {
      where(key, op, value) {
        assert.equal(op, '==');
        filters.push(o => o[key] === value);
        return this;
      },
      async get() {
        const matches = entries.filter(o => filters.every(test => test(o)));
        return { docs: matches.map(o => makeDoc('fixture', o)) };
      },
    };
  },
};
const definition = (key, opts) => ({
  value() {
    if (key === 'MAIL_OVERRIDE_TO') return override;
    if (key === 'PILOT_TERRITORIES') return pilot;
    return opts?.default ?? 'stub';
  },
});
const mail = readModule('functions/src/mail.ts', {
  'node:crypto': { randomUUID },
  'firebase-functions/params': { defineString: definition, defineSecret: definition },
  'firebase-functions/logger': logger,
  'nodemailer': { createTransport: () => ({ sendMail: async msg => { messages.push(msg); } }) },
  'handlebars': createRequire(new URL('../functions/package.json', import.meta.url))('handlebars'),
  './emailTemplate': readModule('functions/src/emailTemplate.ts'),
});
const deps = {
  'firebase-admin/firestore': { getFirestore: () => db, FieldValue: { arrayUnion: v => v } },
  'firebase-functions/logger': logger,
  'firebase-functions/v2/firestore': { onDocumentWritten: (opts, cb) => cb },
  'firebase-functions/v2/scheduler': { onSchedule: (opts, cb) => cb },
  './mail': mail,
};
const notify = readModule('functions/src/notifications.ts', deps).notifyOnSubmissionWrite;
const reminder = readModule('functions/src/reminders.ts', deps).monthlyReminder;
const doc = data => ({ exists: !!data, data: () => data, ref: { update: async change => updates.push(change) } });
async function fire(before, after) {
  messages = [];
  updates = [];
  await notify({ data: { before: doc(before), after: doc(after) }, params: { id: 'fixture' } });
}
const month = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit',
}).format(new Date());
const draft = {
  type: 'monthly_update', submittedBy: hr, submitterName: 'Dual', territory: 'Cedar',
  status: 'pending', reportingMonth: month, notes: [],
};

let passed = 0;
function check(what, value) {
  assert.ok(value, what);
  passed++;
}
const only = who => messages.length === 1 && messages[0].to.length === 1 && messages[0].to[0] === who;
const timeline = () => messages[0].text.includes('https://hrcadence.fullsteamstaffing.ai/#/submissions?submission=fixture&tab=timeline');

// Open consecutive notifications in the same inbox. Only the single-play
// animation changes URL. Neither the PNG fallback nor the CTA gets a key.
function masthead(message, variant) {
  const images = [...message.html.matchAll(/<img src="([^"]+)"/g)].map(m => m[1]);
  const base = 'https://hrcadence.fullsteamstaffing.ai/email/kalends-' + variant;
  check(variant + ' static Outlook fallback', images.includes(base + '.png'));
  const gif = images.find(url => url.startsWith(base + '.gif?'));
  check(variant + ' anonymous animation key',
    gif && /^\?play=[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(new URL(gif).search));
  check(variant + ' animation key limited to GIF',
    !message.html.replace(gif, '').includes('?play=') && !message.text.includes('?play='));
  return gif;
}

await fire(null, draft);
check('test inbox with truthful receipt', only(testers) && updates[0].notes.content.includes('redirected'));
const firstAnimation = masthead(messages[0], 'standard');
await fire(null, { ...draft, type: 'mid_month' });
check('second standard message has independent playback',
  only(testers) && masthead(messages[0], 'standard') !== firstAnimation);
override = '';
await fire(null, draft);
check('sole reviewer filed, route to an independent admin', only(admin));
await fire(null, { ...draft, type: 'urgent_flag' });
check('urgent flag excludes the filer', only(admin));
const firstUrgent = masthead(messages[0], 'urgent');
await fire(null, { ...draft, imported: true });
check('silent import', !messages.length && !updates.length);
const follow = { ...draft, status: 'follow_up', notes: [
  { author: 'Admin', content: 'Status → Follow-Up: When?\nPlease confirm <date>.', eventType: 'status_change' }
] };
await fire(draft, follow);
check('multiline question and timeline link', only(hr) && timeline() &&
  messages[0].text.includes('When?\nPlease confirm <date>.') && !messages[0].text.includes('Status →'));
check('HTML escaping', messages[0].html.includes('&lt;date&gt;') && !messages[0].html.includes('<date>'));
const echoed = { ...follow, notes: [...follow.notes, updates[0].notes] };
await fire(follow, echoed);
check('no notification loop', !messages.length);
await fire(echoed, { ...echoed, urgent: true });
check('AI urgency survives email echo and uses independent reviewer', only(admin));
check('second urgent message has independent playback', masthead(messages[0], 'urgent') !== firstUrgent);
const answer = { author: 'Renamed', bySubmitter: true, content: 'Friday', eventType: 'note' };
const reply = { ...echoed, notes: [...echoed.notes, answer] };
await fire(echoed, reply);
check('renamed submitter still routed back to independent admin', only(admin) && timeline() && messages[0].text.includes('Friday'));
const general = { author: 'Dual', bySubmitter: false, eventType: 'note', content: 'Context' };
await fire(reply, { ...reply, notes: [...reply.notes, general] });
check('same-name reviewer is not the submitter', !messages.length);
await fire({ ...draft, notes: [answer] }, { ...follow, notes: [answer] });
check('no old quote on status-only event', !messages[0].text.includes('Friday'));
await fire(draft, { ...follow, submittedBy: empty });
check('inactive submitter excluded', !messages.length);
await fire(draft, { ...draft, status: 'resolved' });
check('resolution reaches active manager', only(hr));
await fire({ ...draft, status: 'resolved' }, { ...reply, status: 'resolved' });
check('closed ticket note stays local', !messages.length);

override = testers;
pilot = ' Cedar ';
await fire(null, draft);
check('pilot notification', only(admin));
await fire(null, { ...draft, territory: 'Hill', submittedBy: second });
check('non-pilot test notification', only(testers));
messages = [];
await reminder();
check('pilot reminders and scoped roll-up', messages.length === 2 && messages[0].to === hr &&
  messages[1].to[0] === testers && !messages[1].text.includes('Hill') && messages[1].text.includes('0/1'));
override = '';
await fire(null, { ...draft, territory: 'Hill', submittedBy: second });
check('pilot fails closed with no override', !messages.length);
entries = [{ ...draft, submittedBy: admin }];
await reminder();
check('proxy filing suppresses reminder', only(admin) && messages[0].text.includes('1/1'));
pilot = ''; override = testers; entries = []; messages = [];
await reminder();
check('all-test reminder and roll-up', messages.length === 3 && messages.every(m => [m.to].flat()[0] === testers)
  && messages[2].text.includes('test inbox'));
check('transport errors', logged.length === 0);

const { followUpBall, aiUnavailable } = readModule('src/lib/status.ts', { './constants': {} });
check('request begins with manager', followUpBall(echoed) === 'needs_reply');
check('general HR note does not reopen a question',
  followUpBall({ ...reply, notes: [...reply.notes, general] }) === 'waiting_on_hr');
check('new question resets reply state',
  followUpBall({ ...reply, notes: [...reply.notes, ...follow.notes] }) === 'needs_reply');
check('absent summary on old urgent flag',
  aiUnavailable({ ...draft, type: 'urgent_flag', createdAt: '2020-01-01' }));
class PacificNewYear extends Date {
  constructor(...args) { super(...(args.length ? args : ['2027-01-01T04:00:00Z'])); }
}
const registry = readModule('src/forms/registry.ts', { '../lib/constants': { QUESTIONS: [] } }, { Date: PacificNewYear });
check('Pacific reporting year and month agree',
  registry.currentReportingMonth() === "2026-12" && registry.reportingMonthOptions().some(o => o.value === "2026-12"));
console.log('PASS · ' + passed + ' local checks for notifications, reminders, reply state and reporting month');
