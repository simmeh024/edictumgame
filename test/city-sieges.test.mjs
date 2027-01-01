// City sieges (7 December 2026). The owner asked: "each city to take over needs a siege, but base this on the population
// of the city, <1m only 30m, between 1> and 3m 1hr, above 3m 2,5 hours). Force push an edict that can add or delay the
// timer with 50% / write 50 different edicts to make it more random". The game's section is cut from its source and run
// with the page around it stubbed: a map of two nations, this one ('me') and its enemy ('nb'), with a town of nb's on hex
// 5 and nb's capital on hex 9. The referee's half (functions/war-rules.js) is imported and held to the same figures.
// Run with: node --test test/city-sieges.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { csgMs, csgReady as refReady, csgLive as refLive, csgCityAt, CSG_HOLD as REF_HOLD, CSG_MULTS as REF_MULTS } from '../functions/war-rules.js';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const cut = (from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); assert.ok(a > 0 && b > a, `the game still has ${from} … ${to}`); return src.slice(a, b); };
const line = start => { const a = src.indexOf(start); assert.ok(a > 0, `the game still has ${start}`); return src.slice(a, src.indexOf('\n', a)); };
const SEC = cut('/* ───────── city sieges (7 December 2026) ─────────', '/* The questions a pass keeps (see passRun)');
const PUSH = line('for(const is of CSG_ISSUES){is.fo=1;ISSUES.push(is)');
const NOW = 1800000000000, MIN = 60000, H = 3600000, DAY = 864e5;
const TOWN = 5, CAP = 9, FIELD = 6;

function page({ people = 0.5, db = null, raid = false } = {}) {
  const n = { name: 'Ardent', seed: 's-me', inbox: [], answered: [], log: [] };
  const T = { byId: { me: 0, nb: 1 }, list: [{ id: 'me', me: true, n }, { id: 'nb', n: { name: 'Bramble' }, npc: false }], owner: new Int16Array(12).fill(1), isCap: new Uint8Array(12) };
  T.owner[0] = T.owner[1] = 0; T.isCap[CAP] = 1;
  const CS = { byCell: new Map([[TOWN, { c: TOWN, nm: 'Millbrook', hi: 1 }], [CAP, { c: CAP, nm: 'Bramble', hi: 1, cap: true }]]) };
  const S = { nation: n, db, mode: db ? 'world' : 'local', view: 'map', mapTarget: TOWN };
  const toasts = [], calls = [], ls = {};
  class FixedDate extends Date { static now() { return ctx.now; } }
  const ctx = vm.createContext({
    now: NOW, Date: FixedDate, Math, JSON, Map, Set, Number, String, Array, Object, Promise, isFinite, console,
    S, DAY, REG: { id: 'meridian' }, regMs: ms => ms, OBS: '', FADE: { neglect: 30 }, COMING_SOON: 'soon', MAINTENANCE: 'maint', HID_WAR: 'hidden',
    clamp: (x, a, b) => Math.max(a, Math.min(b, x)), clone: x => JSON.parse(JSON.stringify(x)), esc: s => String(s),
    myId: () => 'me', territory: () => T, frontier: () => new Map([[TOWN, {}], [CAP, {}], [FIELD, {}]]), cityState: () => CS,
    ppHex: (T, c) => c === TOWN ? people : 0.01, cpFmt: v => v + ' million', fmtTime: t => new Date(t).toISOString().slice(11, 16), dayTail: () => '',
    fmtDur: ms => Math.round(ms / MIN) + ' min', peaceWhen: t => new Date(t).toISOString().slice(11, 16), nameOf: id => id,
    wrRaidOn: () => raid, wrAttackWhy: () => '', iAmHidden: () => false, toast: m => toasts.push(m), updateMapPanel() {}, redrawMaps() {}, quietRender() {},
    warWith: () => ({ war: ctx.atWar }), atWar: true, flushNow: async () => { ctx.flushed++; }, flushed: 0,
    commit: x => { S.nation = x; }, sleep: () => Promise.resolve(), setTimeout: () => 0, clearTimeout() {},
    localStorage: { getItem: k => ls[k] ?? null, setItem: (k, v) => { ls[k] = v; } }, document: { addEventListener() {} }, window: {},
    NOTIF_SOURCES: [], NORM_HOOKS: [], ISSUES: [], ISSUE_BY_ID: {}, gmbRoll: () => ({ ok: ctx.gamble }), gamble: true,
    /* what the section wraps, as plain stand-ins */
    wrConnect: () => 'wr', warNotice: () => '<base>', logLine: () => 'base line', fill: (t, n, x) => String(t).replace(/\{N\}/g, n.name), gmbOdds: () => '<odds>',
    attack: async () => { calls.push('attack'); }, answer(id) { const v = ctx.clone(S.nation); v.inbox = v.inbox.filter(e => e.id !== id); v.answered.push({ id }); ctx.commit(v); },
    targetPanel: () => '<p>x</p><dl class="mp-dl"><div><dt>Your attacking force</dt><dd>9</dd></div></dl><div class="row"><button class="btn danger solid" data-act="attack">Attack</button><button class="btn ghost" data-act="map-untarget">Cancel</button></div><p class="hint" style="margin-top:10px">Uses 1 readiness point.</p>',
  });
  vm.runInContext(line('function hash(str){') + '\n' + line('function rng(seed){') + '\n' + line('function wrStill(x,d){'), ctx);
  vm.runInContext(SEC + '\n' + PUSH, ctx);
  const run = code => vm.runInContext(code, ctx);
  return { ctx, run, S, T, n, toasts, calls, ls };
}

test('the siege takes as long as the city’s people say, in the game and on the referee alike', () => {
  const { run } = page();
  for (const [p, m] of [[0, 30], [0.2, 30], [0.999, 30], [1, 60], [2, 60], [3, 60], [3.01, 150], [12, 150], [800, 150]]) {
    assert.equal(run(`csgMsFor(${p})`), m * MIN, p + ' million');
    assert.equal(csgMs(p), m * MIN, 'the referee: ' + p + ' million');
  }
  assert.equal(csgMs('3'), 30 * MIN, 'the referee counts what is not a number as nothing');
  assert.deepEqual([run('CSG_HOLD'), [...run('CSG_MULTS')]], [REF_HOLD, [...REF_MULTS]]);
  assert.deepEqual([run('csgDurWord(30*60000)'), run('csgDurWord(3600000)'), run('csgDurWord(9000000)')], ['30 minutes', 'an hour', 'two and a half hours']);
  for (const s of [{ t: NOW, ms: H }, { t: NOW, ms: H, m: 0.5 }, { t: NOW, ms: H, m: 1.5 }, { t: NOW, ms: H, m: 2 }]) {
    const g = run(`csgReady(${JSON.stringify(s)})`);
    assert.equal(g, refReady(s));
    assert.equal(g, NOW + H * (s.m === 0.5 ? 0.5 : s.m === 1.5 ? 1.5 : 1), 'only a half or a half again');
  }
  const s = { t: NOW, ms: H, st: 'on' };
  assert.equal(refLive(s, NOW + H + REF_HOLD), true); assert.equal(refLive(s, NOW + H + REF_HOLD + 1), false, 'it holds a day after it is ready');
  assert.equal(run(`csgLive(${JSON.stringify(s)},${NOW + H + REF_HOLD + 1})`), false);
  assert.equal(refLive({ ...s, st: 'took' }, NOW), false, 'a city taken ends its siege');
  assert.equal(csgCityAt({ cities: [{ c: 3 }, { c: 7 }] }, 7), true); assert.equal(csgCityAt({ cities: [{ c: 3 }] }, 7), false); assert.equal(csgCityAt(null, 7), false);
});

test('fifty edicts, each motion hastening the siege by half or drawing it out by half again', () => {
  const { run } = page();
  const L = run('CSG_ISSUES');
  assert.equal(L.length, 50, 'fifty of them');
  assert.equal(new Set(L.map(i => i.id)).size, 50); assert.equal(new Set(L.map(i => i.t)).size, 50, 'every title its own');
  for (const is of L) {
    assert.match(is.id, /^csg-[a-z-]+$/);
    assert.equal(src.split(`{id:'${is.id}',`).length, 2, is.id + ' is a new id');
    assert.equal(is.o.length, 3, is.id);
    assert.ok(['econ', 'society', 'rights', 'gov', 'welfare', 'nature', 'tech', 'culture', 'world', 'weird'].includes(is.c), is.id + ' has a topic');
    assert.ok(!/\{/.test(is.t), is.id + ' has a plain title');
    assert.match(is.q, /\{SC\}/, is.id + ' names the city');
    const outs = is.o.flatMap(o => o.g ? [o.sg, o.g.sg] : [o.sg]);
    assert.ok(outs.every(m => m === 0.5 || m === 1.5), is.id + ': every outcome hastens or draws out');
    assert.ok(outs.includes(0.5) && outs.includes(1.5), is.id + ': it can go either way');
    for (const o of is.o) {
      const txt = [o.t, o.fx, o.g && o.g.w, o.g && o.g.l, o.g && o.g.fx].filter(Boolean).join(' ');
      assert.ok(!/['"]/.test(txt + is.q + is.t), is.id + ' uses typographic quotes and apostrophes');
      for (const m of (txt + is.q).matchAll(/\{([A-Za-z:]+)\}/g)) assert.ok(['N', 'D', 'CAP', 'SC', 'SN', 'DEF', 'FIN', 'FOR', 'INT', 'WRK', 'HEA', 'CUL'].includes(m[1]), is.id + ' uses {' + m[1] + '}');
      assert.ok(o.e && Object.keys(o.e).length, is.id + ' does something');
      if (o.g) { assert.ok([0.33, 0.5, 0.67].includes(o.g.p), is.id + ' odds'); assert.ok(o.g.w && o.g.l && o.g.fx && o.g.e, is.id + ' gamble'); }
      assert.ok(!/[.!]$/.test(o.fx) && (!o.g || !/[.!]$/.test(o.g.fx)), is.id + ' decree reads on after “and”, with no full stop');
    }
  }
  assert.ok(L.filter(is => is.o.some(o => o.g)).length === 50, 'every edict has a gamble between the two');
  /* the order of the motions varies, so the hastening one is not always first */
  assert.ok(new Set(L.map(is => is.o.map(o => o.g ? 'g' : o.sg).join())).size >= 4, 'the motions come in different orders');
  /* pushed last, never drawn at random */
  const I = run('ISSUES');
  assert.equal(I.length, 50); assert.ok(I.every(is => is.fo === 1 && is.nr === true && is.csg === 1 && is.nbx === false));
  assert.equal(run('ISSUE_BY_ID["csg-goats"].no'), I.findIndex(i => i.id === 'csg-goats') + 1);
});

test('the map: a city is besieged before it is stormed, and the referee is asked for it', async () => {
  const { run, S, toasts, calls, ctx } = page({ people: 2.4 });
  assert.equal(run(`csgCity(territory(),${CAP})`), null, 'a capital is besieged the old way');
  assert.equal(run(`csgCity(territory(),${FIELD})`), null, 'a field is no city');
  assert.equal(run(`csgCity(territory(),${TOWN})`).nm, 'Millbrook');
  let h = run(`targetPanel(territory(),${TOWN},{})`);
  assert.match(h, /<button class="btn danger solid" data-act="csg-start" data-c="5">Lay siege to Millbrook<\/button>/);
  assert.ok(!/data-act="attack"/.test(h), 'no Attack button before the siege');
  assert.match(h, /Millbrook has 2\.4 million people, so its siege takes an hour; laying it uses no readiness\./);
  assert.match(run(`targetPanel(territory(),${FIELD},{})`), /data-act="attack">Attack</, 'a field is attacked as before');
  /* the attack itself waits too */
  await run('attack()');
  assert.deepEqual(calls, [], 'the battle is not fought'); assert.match(S.warMsg, /Millbrook is a city: lay siege to it/);
  /* laying the siege (a local game: kept in this browser) */
  await run(`csgStart(${TOWN})`);
  const sg = run('csgOn(Date.now())');
  assert.equal(sg.length, 1); assert.deepEqual([sg[0].d, sg[0].c, sg[0].ms, sg[0].st, sg[0].cn, sg[0].reg], ['nb', TOWN, H, 'on', 'Millbrook', 'local']);
  assert.match(toasts.at(-1), /The siege of Millbrook has begun/);
  assert.equal(S.nation.log[0].k, 'csiege'); assert.equal(run('logLine(S.nation.log[0],S.nation)'), 'Ardent laid siege to Millbrook of Bramble.');
  /* the edict is on the desk at once, with its siege */
  const ent = S.nation.inbox[0];
  assert.ok(ent && run(`CSG_SET.has(${JSON.stringify(ent.id)})`), 'a siege edict');
  assert.deepEqual([ent.at, ent.sg, ent.sc, ent.sn, ent.s0, ent.ms], [NOW, sg[0].id, 'Millbrook', 'Bramble', NOW, H]);
  assert.match(JSON.parse(ctx.localStorage.getItem('edictum-csg'))[0].id, /^me_nb_5_/, 'kept in this browser');
  /* while it stands: no assault */
  h = run(`targetPanel(territory(),${TOWN},{})`);
  assert.match(h, /data-act="attack" disabled>Besieged until 09:00</);
  assert.match(h, /Your army besieges Millbrook\.<\/b> The assault can go in at 09:00, in 60 min\./);
  ctx.now = NOW + 30 * MIN; await run('attack()'); assert.deepEqual(calls, []); assert.match(S.warMsg, /under way: the assault can go in at 09:00/);
  /* laying it again changes nothing */
  await run(`csgStart(${TOWN})`); assert.equal(run('csgOn(Date.now())').length, 1); assert.equal(S.nation.inbox.length, 1);
  /* ready: the Attack button is back, and the battle goes ahead */
  ctx.now = NOW + H;
  h = run(`targetPanel(territory(),${TOWN},{})`);
  assert.match(h, /data-act="attack">Attack</); assert.match(h, /The siege of Millbrook has stood\.<\/b> Storm it now: the siege holds until 09:00/);
  await run('attack()'); assert.deepEqual(calls, ['attack']);
  /* a day after it was ready it is over: lay it again */
  ctx.now = NOW + H + DAY + 1;
  assert.match(run(`targetPanel(territory(),${TOWN},{})`), /data-act="csg-start"/);
});

test('a raid needs no siege, and an army holds at most eight', async () => {
  { const { run, calls } = page({ raid: true });
    assert.match(run(`targetPanel(territory(),${TOWN},{})`), /data-act="attack">Attack</); await run('attack()'); assert.deepEqual(calls, ['attack']); }
  { const { run, S, toasts } = page();
    S.nation.inbox = []; run(`for(let i=0;i<8;i++)csgPut(csgNorm('me_nb_'+(100+i)+'_1',{reg:'local',a:'me',d:'nb',c:100+i,t:${NOW},ms:${H},st:'on'}))`);
    const h = run(`targetPanel(territory(),${TOWN},{})`);
    assert.match(h, /data-act="csg-start" data-c="5" disabled>/); assert.match(h, /Your army already holds 8 sieges: storm one of them first\./);
    await run(`csgStart(${TOWN})`); assert.match(toasts.at(-1), /already holds 8 sieges/); }
});

test('a war declared a moment ago: the page sends its save and asks the referee once more (CI, 7 Dec 2026)', async () => {
  const mk = (whys, atWar) => {
    const P = page({ people: 2, db: {} }), asked = [];
    P.ctx.atWar = atWar;
    P.ctx.window.claude = { use: async () => ({ csiege: async d => { asked.push(P.ctx.flushed);
      const why = whys.shift(); return why ? { ok: false, why } : { ok: true, id: 'me_nb_5_' + NOW, doc: { reg: 'meridian', a: 'me', d: d.d, c: d.c, t: NOW, ms: H, p: d.p, st: 'on', cn: d.cn, dn: d.dn } }; } }) };
    return { ...P, asked };
  };
  { const { run, S, ctx, asked } = mk(['war'], true);
    await run(`csgStart(${TOWN})`);
    assert.deepEqual(asked, [0, 1], 'refused before the save, laid after it');
    assert.equal(ctx.flushed, 1); assert.equal(run('csgOn(Date.now())').length, 1); assert.equal(S.nation.inbox.length, 1); }
  { const { run, ctx, toasts, asked } = mk(['war', 'war'], true);
    await run(`csgStart(${TOWN})`);
    assert.deepEqual(asked, [0, 1], 'once more only'); assert.equal(ctx.flushed, 1);
    assert.match(toasts.at(-1), /You are not at war with Bramble/); assert.equal(run('csgOn(Date.now())').length, 0); }
  { const { run, ctx, asked } = mk(['war'], false);
    await run(`csgStart(${TOWN})`);
    assert.deepEqual(asked, [0], 'no war here either: no save to wait for'); assert.equal(ctx.flushed, 0); }
  { const { run, ctx, asked } = mk(['grace'], true);
    await run(`csgStart(${TOWN})`);
    assert.deepEqual(asked, [0], 'any other refusal stands'); assert.equal(ctx.flushed, 0); }
});

test('the edict: drawn by the siege, under each motion its clock, the answer hastens or draws out once', async () => {
  const { run, S, ctx, toasts } = page({ people: 5 });
  /* the draw: fixed by the siege's id, never one on the desk or answered lately */
  const n = { inbox: [], answered: [] }, a = run(`csgPick(${JSON.stringify(n)},'x_1')`).id;
  assert.equal(run(`csgPick(${JSON.stringify(n)},'x_1')`).id, a, 'the same siege, the same edict');
  const ids = new Set(Array.from({ length: 40 }, (_, i) => run(`csgPick({inbox:[],answered:[]},'s${i}')`).id));
  assert.ok(ids.size >= 20, 'and different sieges draw widely: ' + ids.size);
  const all = run('CSG_ISSUES.map(i=>i.id)');
  assert.equal(run(`csgPick(${JSON.stringify({ inbox: [{ id: all[0] }], answered: all.slice(1, 49).map(id => ({ id })) })},'z')`).id, all[49], 'the one left');
  assert.equal(run(`csgPick(${JSON.stringify({ inbox: all.map(id => ({ id })), answered: [] })},'z')`), null, 'none, with all fifty on the desk');
  /* a siege of a city of five million: two and a half hours */
  await run(`csgStart(${TOWN})`);
  const ent = S.nation.inbox[0], is = run(`ISSUE_BY_ID[${JSON.stringify(ent.id)}]`);
  assert.equal(ent.ms, 2.5 * H);
  const plain = is.o.find(o => !o.g), gam = is.o.find(o => o.g);
  assert.equal(run(`csgOptLine(${JSON.stringify(plain)},S.nation.inbox[0])`).includes(plain.sg < 1 ? 'The siege is hastened by half: the assault at 09:15 instead of 10:30.' : 'The siege is drawn out by half again: the assault at 11:45 instead of 10:30.'), true);
  assert.match(run(`csgOptLine(${JSON.stringify(gam)},S.nation.inbox[0])`), /If it comes off, the siege is hastened by half \(the assault at 09:15\); if not, drawn out by half again \(at 11:45\)\. It is due at 10:30\./);
  assert.match(run(`gmbOdds(${JSON.stringify(gam)},S.nation,S.nation.inbox[0])`), /csg-opt[\s\S]*<odds>$/, 'above the odds');
  assert.equal(run(`gmbOdds(${JSON.stringify(gam)},S.nation,{id:'other'})`), '<odds>', 'only for a siege edict');
  /* {SC} and {SN} */
  assert.equal(run(`fill('{N} besieges {SC} of {SN}',S.nation,S.nation.inbox[0])`), 'Ardent besieges Millbrook of Bramble');
  assert.equal(run(`fill('{SC}',S.nation,null)`), 'the city', 'in the record, where the desk entry is gone');
  /* the gamble lost: drawn out by half again, on the referee's record (here, this browser's) */
  ctx.gamble = false;
  const gi = is.o.indexOf(gam);
  run(`answer(${JSON.stringify(ent.id)},${gi})`);
  await new Promise(r => setImmediate(r));
  const s = run('csgOn(Date.now())[0]');
  assert.equal(s.m, 1.5); assert.equal(run('csgReady(csgOn(Date.now())[0])'), NOW + 3.75 * H);
  assert.match(toasts.at(-1), /The siege of Millbrook is drawn out: the assault can go in at 11:45/);
  /* once only: another answer changes nothing */
  await run(`csgAdjust({sg:${JSON.stringify(s.id)},sc:'Millbrook'},0.5)`); assert.equal(run('csgOn(Date.now())[0]').m, 1.5);
});

test('an edict still on the desk when its siege is ready, or over, is struck off; the desk keeps what it carries', () => {
  const { run, ctx } = page();
  const e = { id: 'csg-goats', at: NOW, sg: 'me_nb_5_1', sc: 'Millbrook', sn: 'Bramble', s0: NOW, ms: H };
  assert.equal(run(`csgStale(${JSON.stringify(e)},${NOW + H - 1})`), false);
  assert.equal(run(`csgStale(${JSON.stringify(e)},${NOW + H})`), true, 'ready');
  assert.equal(run(`csgStale(${JSON.stringify({ ...e, sg: undefined })},${NOW})`), true, 'no siege');
  assert.equal(run(`csgStale({id:'other',at:1},${NOW + 9 * DAY})`), false, 'any other edict stays');
  run(`CSG.docs.set('me_nb_5_1',{id:'me_nb_5_1',st:'took'})`); assert.equal(run(`csgStale(${JSON.stringify(e)},${NOW})`), true, 'the city taken');
  /* the record as read keeps the siege on the desk entry */
  const hook = run('NORM_HOOKS[0]'), n = { inbox: [{ id: 'csg-goats', at: NOW }] };
  hook(n, { inbox: [{ ...e, sc: 'M'.repeat(80) }] });
  assert.deepEqual(JSON.parse(JSON.stringify(n.inbox[0])), { id: 'csg-goats', at: NOW, sg: 'me_nb_5_1', sc: 'M'.repeat(40), sn: 'Bramble', s0: NOW, ms: H });
  /* the desk's wrapper sits inside its memo */
  const w = src.indexOf("syncInbox=(f=>function(n,now){\n  const v=f.apply(this,arguments);\n  try{if(typeof csgStale==='function'"), memo = src.indexOf('const SI_KEEP=new WeakMap(),SI_GONE={};');
  assert.ok(w > 0 && w < memo, 'before the desk’s memo');
  assert.equal(ctx.now, NOW);
});

test('the defender is told, by a notice and the bell', () => {
  const { run, S, ctx } = page();
  S.mode = 'world'; ctx.S.db = null;
  run(`CSG.docs.set('nb_me_3_1',csgNorm('nb_me_3_1',{reg:'meridian',a:'nb',d:'me',c:3,t:${NOW},ms:${H},st:'on',an:'Bramble',dn:'Ardent',cn:'Eastwick'}))`);
  run(`CSG.docs.set('nb_me_4_1',csgNorm('nb_me_4_1',{reg:'meridian',a:'nb',d:'me',c:4,t:${NOW},ms:${2.5 * H},st:'on',an:'Bramble',dn:'Ardent',cn:'Westwick'}))`);
  const h = run('warNotice()');
  assert.match(h, /Bramble has laid siege to Eastwick\. Its assault can come from 09:00\. One more of your cities is under siege\./);
  assert.ok(h.endsWith('<base>'));
  const N = run('NOTIF_SOURCES[0](S.nation,Date.now())');
  assert.deepEqual([...N.map(x => x.txt)], ['Bramble has laid siege to Eastwick. The assault can come from 09:00.', 'Bramble has laid siege to Westwick. The assault can come from 10:30.']);
});

test('the page sends a city’s battle with ct: 1, and the referee, the rules and the shim know city sieges', () => {
  assert.match(src, /\.\.\.\(capHit\?\{cap:1,occ:wrOccIds\(T,en\.id\)\}:\{\}\),\.\.\.\(!capHit&&!raid&&typeof csgCity==='function'&&csgCity\(T,cell\)\?\{ct:1\}:\{\}\)/);
  assert.match(src, /why==='csiege'\?'The referee counts no siege of this city ready for the assault\./);
  assert.match(src, /<h3 class="help-h3">Sieges of cities<\/h3>\n {6}<p>Every enemy city but a capital is besieged before it is stormed\./);
  const idx = readFileSync(new URL('../functions/index.js', import.meta.url), 'utf8');
  assert.match(idx, /if \(data\.op === 'csiege'\) \{ pace\(\[\['rq:' \+ uid, 20, 1 \/ 20\]\]\); return csiege\(uid, data\); \}/);
  assert.match(idx, /if \(data\.op === 'csiegeAdj'\)/);
  assert.match(idx, /const ctHit = data\.cap !== 1 && \(data\.ct === 1 \|\| \(!npc && !!rest\[0\] && csgCityAt\(record\(rest\[0\]\), c\)\)\);/, 'a city the defender’s record lists needs a siege whatever the game says');
  assert.match(idx, /if \(!cs\) return \{ ok: false, why: 'csiege' \};/);
  assert.match(idx, /if \(took && cs\) tx\.set\(cs\.ref, \{ \.\.\.cs\.data\(\), st: 'took', tt: now \}\);/);
  assert.match(readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'), /match \/csieges\/\{sid\} \{ allow read: if true; \}/);
  const shim = readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8');
  assert.match(shim, /csiege: function \(d\) \{ return A\.frozen \? hang\(\) : call\('referee', Object\.assign\(\{\}, isObj\(d\) \? d : \{\}, \{ op: 'csiege' \}\)\); \}/);
  assert.match(shim, /csiegeAdj: function \(d\)/);
  assert.match(readFileSync(new URL('../scripts/split-content.mjs', import.meta.url), 'utf8'), /'CSG_ISSUES'/);
  /* the edicts are the last pushed, after the echo of war's (war-echo.test.mjs), so no number moves */
  const pushes = [...src.matchAll(/ISSUES\.push\(/g)].map(m => m.index);
  assert.equal(pushes.at(-18), src.indexOf('for(const is of EC_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of EC_ISSUES){is.fo=1;'.length);
  assert.equal(pushes.at(-17),src.indexOf('for(const is of CSG_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of CSG_ISSUES){is.fo=1;'.length);
  assert.equal(pushes.at(-16),src.indexOf('for(const is of GRU_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of GRU_ISSUES){is.fo=1;'.length,'then the gold rush’s (gold-town.test.mjs)');
  assert.equal(pushes.at(-15),src.indexOf('for(const is of PLT_ISSUES){ISSUES.push(is)') + 'for(const is of PLT_ISSUES){'.length,'then the provincial titles’ (province-titles.test.mjs)');
  assert.equal(pushes.at(-14),src.indexOf('for(const is of MNY_ISSUES){ISSUES.push(is)') + 'for(const is of MNY_ISSUES){'.length,'then the money stories (money-stories.test.mjs)');
  assert.equal(pushes.at(-13),src.indexOf('for(const is of ALY_ISSUES){ISSUES.push(is)') + 'for(const is of ALY_ISSUES){'.length,'then the Almanac’s holidays and calendar (almanac-year.test.mjs)');
  assert.equal(pushes.at(-12), src.indexOf('for(const is of LNU_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of LNU_ISSUES){is.fo=1;'.length, 'then the colony union’s edict (colony-union.test.mjs)');
  assert.equal(pushes.at(-11), src.indexOf('for(const is of JVE_ISSUES){ISSUES.push(is)') + 'for(const is of JVE_ISSUES){'.length, 'then the joint enterprises’ of 18 December (joint-enterprises.test.mjs)');
  assert.equal(pushes.at(-10), src.indexOf('for(const is of SYS_ISSUES){ISSUES.push(is)') + 'for(const is of SYS_ISSUES){'.length, 'and the system edicts');
  assert.equal(pushes.at(-9), src.indexOf('for(const is of IFX_ISSUES){ISSUES.push(is)') + 'for(const is of IFX_ISSUES){'.length, 'then the Public Works Act of 21 December (infra-reach.test.mjs)');
  assert.equal(pushes.at(-8), src.indexOf('for(const is of ECN_ISSUES){ISSUES.push(is)') + 'for(const is of ECN_ISSUES){'.length, 'then the economy edicts of 22 December (economy-edicts.test.mjs)');
  assert.equal(pushes.at(-7), src.indexOf('for(const is of XD_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of XD_ISSUES){is.fo=1;'.length, 'then the Christmas parcel of 23 December (christmas-day.test.mjs)');
  assert.equal(pushes.at(-6), src.indexOf('for(const is of NU_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of NU_ISSUES){is.fo=1;'.length, 'then the letters from Nobody United of 29 December (nobody-united.test.mjs)');
  assert.equal(pushes.at(-5), src.indexOf('for(const is of ALN_ISSUES){is.req=n=>nbWorks(n,\'airport\');') + 'for(const is of ALN_ISSUES){is.req=n=>nbWorks(n,\'airport\');'.length, 'then the airline edicts of 30 December (airline-edicts.test.mjs)');
  assert.equal(pushes.at(-4), src.indexOf('for(const is of MOF_ISSUES){is.fo=1;') + 'for(const is of MOF_ISSUES){is.fo=1;'.length, 'then the Mountain of Faces’ edicts of 2 January (mountain-of-faces.test.mjs)');
  assert.equal(pushes.at(-3), src.indexOf('for(const is of RNO_ISSUES){is.fo=1;') + 'for(const is of RNO_ISSUES){is.fo=1;'.length, 'then the Great Renovation’s of 3 January (great-renovation.test.mjs)');
  assert.equal(pushes.at(-2), src.indexOf('for(const is of GWY_ISSUES){is.req=n=>!!(n.psp&&Object.keys(n.psp).length);') + 'for(const is of GWY_ISSUES){is.req=n=>!!(n.psp&&Object.keys(n.psp).length);'.length, 'then the edicts about visitors from other regions (gateway-edicts.test.mjs)');
  assert.equal(pushes.at(-1), src.indexOf('for(const is of GAT_ISSUES){is.req=n=>gatOpen(n);') + 'for(const is of GAT_ISSUES){is.req=n=>gatOpen(n);'.length, 'then the edicts about an Airport’s gates (gate-edicts.test.mjs)');
});
