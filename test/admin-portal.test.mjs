// The admin portal, round two (19 Nov 2026), in the parts that need no database:
//   - the report queue puts the tickets about one nation together, so brigading is one decision and not five;
//   - Needs attention gathers every queue into one list, the longest-waiting first;
//   - a ban's term reads as words;
//   - the balance page's counting (functions/balance.js) over the rows functions/stats.js builds.
// The rest of the round — timed bans, the case file, what an action would take — is in test/admin.test.mjs, which
// needs the emulators.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { balanceOf } from '../functions/balance.js';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const grab = (re, what) => { const m = re.exec(html); assert.ok(m, what + ' is in the game'); return m[0]; };
/* a top-level function: its first line, and its indented body down to the closing brace at the start of a line */
const fn = name => {
  const at = html.indexOf('\nfunction ' + name + '('); assert.ok(at >= 0, name + ' is in the game');
  const lines = html.slice(at + 1).split('\n'), out = [lines[0]];
  if (!lines[1].startsWith(' ') && lines[1] !== '}') return lines[0];
  for (const l of lines.slice(1)) { out.push(l); if (l === '}') break; }
  return out.join('\n');
};
const DAY = 86400000;
const ctx = vm.createContext({});
vm.runInContext([
  'const DAY=' + DAY + ';',
  'const esc=v=>String(v==null?"":v).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;"}[c]));',
  'const rel=t=>"a while ago";const regName=r=>({mer:"Meridian",saf:"Saffron Coast"}[r]||r);const fmtPop=p=>String(p)+"m";',
  'const REPORT_WHY={name:"Offensive name",content:"Offensive content",spam:"Spam or advertising"};',
  /* the parts of the page the queue leans on, stubbed: they are the subject of their own tests */
  'const admRepFlags=()=>{};const admRepDraw=r=>r.x?`<blockquote class="adm-quote">${esc(r.x)}</blockquote>`:"";const admImpactBox=()=>"";const admWhyBox=()=>"";const admKeysHint=()=>"";',
  'const S={isOwner:true,mod:{}};const ADM={d:null,ask:null,act:""};const ADMR={pick:0};const modPreview=()=>false;const portalRole=()=>S.isOwner?"admin":"mod";',
  'const ADMH={d:null},BGA={list:null},AW={a:null};',
  /* the ambassadors' notes, which a moderator sees in the queue as well (functions/ambassador.js, ambPass) */
  'const ABN={d:null};const ABN_KIND={threat:"Threat",scam:"Scam",trouble:"Trouble",broken:"Broken",silence:"Silence"};',
  grab(/const admRepKind=[\s\S]*?;\n/, 'admRepKind'),
  grab(/const admRepThing=[^\n]*\n/, 'admRepThing'),
  grab(/const admDaysWord=[^\n]*\n/, 'admDaysWord'),
  grab(/const admReportWhy=[^\n]*\n/, 'admReportWhy'),
  fn('admReports'), fn('admCases'), fn('triRows'), fn('admiWaiting'),
  'this.admReports=admReports;this.admCases=admCases;this.triRows=triRows;this.admDaysWord=admDaysWord;this.admReportWhy=admReportWhy;this.S=S;this.ADM=ADM;this.ADMH=ADMH;this.BGA=BGA;this.AW=AW;this.ADMR=ADMR;this.ABN=ABN;',
].join('\n'), ctx);
const { admReports, admCases, triRows, admDaysWord, admReportWhy } = ctx;

const now = Date.now();
const ticket = (id, target, over, extra = {}) => ({ id, target, name: 'Aldara', reg: 'mer', kind: 'post', post: 'cb:mer:' + id,
  reason: 'content', t: now - over, x: 'the reported words', ...extra });

test('tickets about one nation are one case', () => {
  ctx.ADM.d = { reports: [ticket('r1', 'u1', 1000), ticket('r2', 'u1', 2000), ticket('r3', 'u2', 3000)] };
  const cases = admCases();
  assert.equal(cases.length, 2, 'three tickets about two nations are two cases');
  assert.equal(cases.map(c => c.rows.length).join(' '), '2 1');
  const h = admReports(ctx.ADM.d.reports);
  assert.match(h, /3 tickets about 2 nations/, 'the queue says how many tickets and how many nations');
  assert.equal((h.match(/<li class="adm-rep/g) || []).length, 2, 'one entry per nation, not per ticket');
  assert.match(h, /Close all 2/, 'a case of several tickets can be closed at once');
});

test('a single ticket keeps its own entry and no Close all', () => {
  const list = [ticket('r1', 'u1', 1000)];
  const h = admReports(list);
  assert.equal((h.match(/<li class="adm-rep/g) || []).length, 1);
  assert.doesNotMatch(h, /Close all/);
  assert.doesNotMatch(h, /tickets about/, 'one ticket about one nation needs no count');
});

test('a case waiting over a day is marked, a fresh one is not', () => {
  assert.match(admReports([ticket('r1', 'u1', 2 * DAY)]), /<li class="adm-rep[^"]*old"/);
  assert.doesNotMatch(admReports([ticket('r1', 'u1', 1000)]), / old"/);
});

test('the open case is the one the keys work', () => {
  ctx.ADMR.pick = 1;
  const h = admReports([ticket('r1', 'u1', 1000), ticket('r2', 'u2', 2000)]);
  const items = h.match(/<li class="adm-rep[^"]*"/g);
  assert.doesNotMatch(items[0], /cur/);
  assert.match(items[1], /cur/, 'the second case is the open one');
  ctx.ADMR.pick = 0;
});

test('a moderator sees the actions that are theirs, and not the rest', () => {
  ctx.S.isOwner = false;
  const h = admReports([ticket('r1', 'u1', 1000)]);
  assert.match(h, /Remove the post/);
  assert.match(h, /Close ticket/);
  assert.doesNotMatch(h, /Ban the player/, 'banning stays with the admins');
  assert.doesNotMatch(h, /Hide the nation/);
  ctx.S.isOwner = true;
});

test('Needs attention gathers every queue, the longest waiting first', () => {
  ctx.ADM.d = { reports: [ticket('r1', 'u1', 2 * 3600000)] };
  ctx.ADMH.d = { open: [{ id: 't1', topic: 'I cannot sign in', w: 's', lt: now - 5 * 3600000 }, { id: 't2', topic: 'waiting on the player', w: 'p', lt: now - 9 * 3600000 }],
    /* email to support@ and privacy@ (the Inbox): only what waits on the team */
    mail: [{ id: 'm1', box: 'privacy', subj: 'Delete my data', name: 'Ana', email: 'ana@example.org', st: 'open', lt: now - 6 * 3600000 },
      { id: 'm2', box: 'support', subj: 'answered', email: 'bo@example.org', st: 'open', w: 'p', lt: now - 8 * 3600000 }, { id: 'm3', box: 'support', subj: 'done', email: 'cy@example.org', st: 'closed', lt: now - 30 * 3600000 }] };
  ctx.BGA.list = [{ id: 'b1', ti: 'The map will not draw', st: 'new', t: now - 3600000 }, { id: 'b2', ti: 'old news', st: 'fixed', t: now - 99 * 3600000 }];
  ctx.AW.a = { alerts: [{ id: 'a1', ti: 'A nation grew tenfold', x: 'Aldara', t: now - 4 * 3600000, seen: false }, { id: 'a2', ti: 'seen already', t: now - 50 * 3600000, seen: true }] };
  ctx.ABN.d = { waiting: [{ id: 'n1', kind: 'threat', nm: 'Envoyland', name: 'Tallowmere', target: 'u9', x: 'a threat in a letter', t: now - 7 * 3600000 }],
    recent: [{ id: 'n0', kind: 'broken', nm: 'Envoyland', name: 'Wyke', x: 'handled', t: now - 90 * 3600000, state: 'done' }] };
  const rows = triRows();
  assert.equal(rows.map(r => r.k).join(' '), 'ambnote privacy help alert report bug', 'oldest first, and only what is still waiting');
  assert.equal(rows[1].ti, 'Delete my data'); assert.match(rows[1].x, /Ana · ana@example.org/, 'an email shows its subject and sender');
  assert.equal(rows.length, 6, 'a ticket or email waiting on the player, a closed email, a fixed bug, a seen alert and a handled note are not waiting on the staff');
  assert.match(rows[0].x, /Threat . from Envoyland/, 'a note says what kind it is and which ambassador sent it');
});

test('a moderator\'s queue is the reports and the ambassadors notes', () => {
  ctx.S.isOwner = false;
  assert.equal(triRows().map(r => r.k).join(' '), 'ambnote report', 'help queries, bugs and alerts are the admins\'');
  ctx.S.isOwner = true;
});

test('an Act Now security notice heads Needs attention, for admins and moderators, and is not listed twice', () => {
  const notice = { id: 'mact1', act: true, box: 'management', subj: '[Act Now] Update your nodes', email: 'cloudplatform-noreply@google.com', st: 'open', t: now - 3600000, lt: now - 3600000 };
  ctx.actOpen = () => [notice];
  ctx.ADMH.d = { open: [], mail: [notice, { id: 'm1', box: 'support', subj: 'Help', email: 'ana@example.org', st: 'open', lt: now - 50 * 3600000 }] };
  let rows = triRows();
  assert.equal(rows[0].k, 'actnow', 'above everything, the oldest email included');
  assert.equal(rows[0].ti, '[Act Now] Update your nodes'); assert.match(rows[0].x, /cloudplatform-noreply@google\.com/);
  assert.equal(rows.filter(r => r.id === 'mact1').length, 1, 'not listed again as an ordinary email');
  ctx.S.isOwner = false;
  rows = triRows();
  assert.equal(rows[0].k, 'actnow', 'a moderator sees it too');
  ctx.S.isOwner = true;
  delete ctx.actOpen;
  assert.ok(!triRows().some(r => r.k === 'actnow'), 'nothing when none is open');
});

/* The [!] marks, the banner and the moderator's Inbox share one read of the open notices. A read that left just before a
   notice came knew nothing of it, and the Inbox's call for another was dropped, so they all stayed empty for up to a
   minute while the Inbox showed the notice (18 December 2026). */
test('a notice that comes while the notices are being read is read right after, and the Inbox asks once for it', async () => {
  const reads = [], timers = [], notice = { id: 'n1', st: 'open', t: 1, lt: 1, msgs: [] };
  let clock = 1000, painted = 0;
  const c = vm.createContext({ S: { isOwner: true, mode: 'world', view: 'admin-inbox' }, PV: null, performance: { now: () => clock }, setTimeout: f => { timers.push(f); },
    actPaint: () => { painted++; }, supApi: async () => ({ actNow: () => new Promise((ok, no) => reads.push({ ok, no })) }) });
  vm.runInContext([grab(/\nconst ACT=\{.*\};/, 'ACT'), grab(/\nconst ACT_TTL_PORTAL=.*;/, 'its pace'), grab(/\nconst actInPortal=.*;/, 'actInPortal'),
    ...['actStaff', 'actOpen', 'actLoad', 'actSync'].map(fn), 'globalThis.A={ACT,actOpen,actLoad,actSync};'].join('\n'), c);
  const { ACT, actOpen, actLoad, actSync } = c.A, settle = () => new Promise(r => setImmediate(r));
  const turn = async () => { await settle(); for (const f of timers.splice(0)) f(); await settle(); };
  const open = () => actOpen().map(t => t.id).join();

  actLoad(false); await turn(); assert.equal(reads.length, 1, 'the first read');
  actSync([notice]); await turn();                     // the Inbox has the notice already; the first read is still out
  assert.equal(reads.length, 1, 'one read at a time');
  reads[0].ok([]); await turn();
  assert.equal(reads.length, 2, 'the read asked for meanwhile goes as soon as the first is back');
  reads[1].ok([notice]); await turn();
  assert.equal(open(), 'n1'); assert.equal(painted, 1, 'and the portal draws it');

  const later = { ...notice, id: 'n2', t: 2 };
  clock += 100; actSync([notice, later]); await turn();
  assert.equal(reads.length, 3, 'a notice a moment after a finished read is read too, not only when the minute is up');
  reads[2].ok([notice]); await turn();                 // a read that still differs from the Inbox
  actSync([notice, later]); await turn();
  assert.equal(reads.length, 3, 'does not start another for the same notices, over and over');

  clock += 60001; actLoad(false); await turn(); assert.equal(reads.length, 4);
  clock += 30001; actLoad(true); await turn();
  assert.equal(reads.length, 5, 'a read that never comes back holds the next one no longer than 30 seconds');
  reads[4].ok([later]); await turn(); reads[3].ok([]); await turn();
  assert.equal(open(), 'n2', 'and its late answer does not replace the newer one');
  assert.equal(ACT.busy, false);
});

test('a ban\'s term reads as words', () => {
  assert.equal(admDaysWord(0), '', 'a ban until it is lifted says nothing extra');
  assert.equal(admDaysWord(1), ' for a day');
  assert.equal(admDaysWord(7), ' for a week');
  assert.equal(admDaysWord(30), ' for 30 days');
});

test('the ticket\'s own words are what the player is told, unless the admin writes otherwise', () => {
  assert.equal(admReportWhy({ reason: 'spam', note: 'links to a shop' }), 'Spam or advertising: links to a shop.');
  assert.equal(admReportWhy({ reason: 'name' }), 'Offensive name.');
  assert.equal(admReportWhy(null), '');
});

/* The portal's menu (12 Dec 2026) is one table, ADM_NAV (2026-12-12-admin-menu.js), sorted by job. A new page has to
   find a place in it, so the menu cannot quietly lose a page or pile them up in one group again; and every link has an
   icon of its own: two pages sharing the fallback look alike, which the end-to-end suite checks in the browser and this
   catches here, where it costs a second rather than a CI run. */
const navTable = () => {
  const at = html.indexOf('const ADM_NAV=['); assert.ok(at >= 0, 'the menu table is in the game');
  /* its names and marks, as plain data of this realm (the counts are functions, read as null) */
  return JSON.parse(JSON.stringify(vm.runInNewContext(html.slice(at + 'const ADM_NAV='.length, html.indexOf('];\n', at) + 1))));
};
const quoted = s => [...s.matchAll(/'((?:admin|amb)(?:-[a-z]+)*)'/g)].map(m => m[1]);
test('the admin menu: eleven groups by job, every page of the portal in one of them, eight at most a group', () => {
  const nav = navTable();
  /* the Ambassador's desk, a group of its own since the portal opened to ambassadors (18 Dec 2026) */
  assert.deepEqual(nav.map(G => G.l), ['Today', 'Ambassador’s desk', 'Players', 'Moderation', 'Support', 'Numbers', 'Events', 'World', 'Publishing', 'Health', 'System']);
  const home = nav.flatMap(G => G.items.filter(it => it[3] !== 'also').map(it => it[0]));
  assert.equal(new Set(home).size, home.length, 'each page has one home');
  for (const G of nav) {
    assert.ok(G.items.length <= 8, G.l + ' holds eight pages at most');
    for (const it of G.items.filter(it => it[3] === 'also')) assert.ok(home.includes(it[0]), it[0] + ', a second way in, has a home too');
  }
  /* the portal's pages: ADM_PAGES, the list made from it and every page pushed on later */
  const views = new Set([...quoted(grab(/const ADM_PAGES=\[[^\]]*\]/, 'ADM_PAGES')), ...quoted(grab(/const ADM_EXTRA=\[[^\]]*\]/, 'ADM_EXTRA')),
    ...quoted(grab(/const ADM_VIEWS=ADM_PAGES\.concat\([^)]*\)/, 'ADM_VIEWS')), ...[...html.matchAll(/ADM_VIEWS\.push\(([^)]*)\)/g)].flatMap(m => quoted(m[1])),
    ...quoted(grab(/const AMB_VIEWS=\[[^\]]*\]/, 'AMB_VIEWS'))]);
  assert.deepEqual([...views].filter(v => !home.includes(v)), [], 'every page of the portal is in the menu');
  assert.deepEqual(home.filter(v => !views.has(v)), [], 'and the menu names no page the portal lacks');
  /* Bug reports is the one page with a second way in, under Support */
  assert.deepEqual(nav.flatMap(G => G.items.filter(it => it[3] === 'also').map(it => G.l + ' › ' + it[0])), ['Support › admin-bugs']);
  /* a moderator's menu: the pages marked for moderators (m) and those marked for ambassadors and moderators alike (a);
     an ambassador's: a, and their own Passed to staff (A). test/role-parity.test.mjs holds the two together */
  const mods = new Set([...quoted(grab(/const MOD_VIEWS=\[[^\]]*\]/, 'MOD_VIEWS')), ...[...html.matchAll(/MOD_VIEWS\.push\(([^)]*)\)/g)].flatMap(m => quoted(m[1])),
    /* the desk's pages, but an ambassador's own Passed to staff (0520-portal-round-two.js) */
    ...quoted(grab(/const AMB_VIEWS=\[[^\]]*\]/, 'AMB_VIEWS')).filter(v => v !== 'amb-passed' && html.includes("MOD_VIEWS.push(...AMB_VIEWS.filter(v=>v!=='amb-passed'))"))]);
  const marked = k => [...new Set(nav.flatMap(G => G.items.filter(it => it[4] === k).map(it => it[0])))];
  const forMods = [...marked('m'), ...marked('a')];
  assert.deepEqual(forMods.filter(v => !mods.has(v)), [], 'moderators are shown only pages they may open');
  /* the Inbox for Google Cloud's Act Now security notices alone (2026-12-17-act-now.js); Statistics, Deployment
     Operations and the bug desk to read (18 Dec 2026) */
  assert.deepEqual(marked('m'), ['admin-triage', 'admin-bugs', 'admin-inbox', 'admin-ambnotes', 'admin-stats', 'admin-roleplay', 'admin-deploy']);
  assert.deepEqual(marked('a'), ['admin-online', 'amb', 'amb-welcome', 'amb-rooms', 'amb-silences', 'amb-praise', 'amb-asks', 'admin-players', 'admin-fading', 'admin-gone',
    'admin-reports', 'admin-chat', 'admin-flagup', 'admin-help', 'admin-colloquium', 'admin-council']);
  assert.deepEqual(marked('A'), ['amb-passed']);
  /* the bug desk is every moderator's to read now; its own moderators work it */
  assert.deepEqual(marked('d'), []);
  /* every page answers to some words in the search box */
  const words = grab(/const ADM_NAV_WORDS=\{[\s\S]*?\};/, 'ADM_NAV_WORDS');
  assert.deepEqual(home.filter(v => !words.includes(v === 'admin' ? '\n  admin:' : `'${v}':`)), [], 'every page has its words');
  /* the banknote design guide is gone from the portal */
  assert.ok(!views.has('admin-notes') && !html.includes('cuGuideHTML'));
});
test('every page in the admin menu has an icon of its own', () => {
  const tabs = [...new Set(navTable().flatMap(G => G.items.map(it => it[0])))];
  assert.ok(tabs.length > 30, 'the menu was found');
  const literal = html.slice(html.indexOf('const ADM_ICONS={'));
  const keys = new Set([...literal.slice(0, literal.indexOf('\nfunction admShell')).matchAll(/^\s*'?([a-z-]+)'?:/gm)].map(m => m[1]));
  /* the pages that are added further down the file bring their own icon with them */
  for (const m of html.matchAll(/ADM_ICONS\['([a-z-]+)'\]\s*=/g)) keys.add(m[1]);
  assert.deepEqual(tabs.filter(t => !keys.has(t)), [], 'every page named in the menu has an entry in ADM_ICONS');
});

/* ── the balance page's counting (functions/balance.js) ── */
const row = (o = {}) => ({ reg: 'mer', founded: now - 2 * DAY, pop: 10, cities: 1, claims: 5, dec: 3, f: ['settled'], f2: [], ach: [], pol: [], bld: [], ans: [], ...o });

test('nations are counted by the age they have reached', () => {
  const d = balanceOf([row({ founded: now - 3600000 }), row({ founded: now - 2 * DAY }), row({ founded: now - 45 * DAY })], now);
  assert.equal(d.nations, 3);
  assert.equal(d.ages.filter(a => a.n).map(a => a.label).join(' | '), 'First day | Days 1–3 | Months 1–3');
});

test('the middle nation of an age, and the quarter either side', () => {
  const pops = [1, 2, 3, 40, 50].map(p => row({ pop: p }));
  const age = balanceOf(pops, now).ages.find(a => a.label === 'Days 1–3');
  assert.equal(age.n, 5);
  assert.equal(age.pop, 3, 'the middle of five');
  assert.ok(age.lo <= age.pop && age.pop <= age.hi, 'the quarters sit either side of the middle');
});

test('an edict is counted by how its options were picked, and how often it was let go', () => {
  const d = balanceOf([row({ ans: [[now, 'tax', 0]] }), row({ ans: [[now, 'tax', 1], [now, 'war', -1]] }), row({ ans: [[now, 'tax', 0]] })], now);
  const tax = d.edicts.find(e => e.k === 'tax');
  assert.equal(tax.n, 3);
  assert.equal(tax.opts.join(' '), '2 1', 'the first option twice, the second once');
  assert.equal(tax.skip, 0);
  const war = d.edicts.find(e => e.k === 'war');
  assert.equal(war.skip, 1, 'an edict let go is counted as let go, not as an option');
  assert.equal(d.edicts[0].k, 'tax', 'the most answered first');
});

test('how far nations get, and what they build, as a share of them all', () => {
  const d = balanceOf([row({ f: ['settled', 'land'], bld: [['farm', 0, 1]] }), row({ f: ['settled'], bld: [['farm', 0, 1], ['farm', 1, 1]] }), row({ f: [] })], now);
  assert.deepEqual({ ...d.reach.find(x => x.k === 'settled') }, { k: 'settled', n: 2, pct: 66.7 });
  assert.equal(d.built.find(x => x.k === 'farm').n, 2, 'two farms in one nation are one nation with a farm');
});

test('a region with no nations counts to nothing rather than failing', () => {
  const d = balanceOf([], now);
  assert.equal(d.nations, 0);
  assert.equal(d.edicts.length, 0);
  assert.ok(d.ages.every(a => a.n === 0 && a.pop === 0));
});
