// Party names (game/edictum.html, "party names"): a player may give the parties names, short names, slogans, leaders,
// colours and emblems of their own. Only the labels change: votes, seats and coalitions still come from the scores.
// A name may carry {D} {N} {L} {A} {CAP}; it changes once a day per party; a whole style can be applied at once; every
// rename is logged for the region's happenings and kept for the Museum; a rebrand edict lets a party ask for a name;
// edicts name the governing party and the opposition; and all seven named earns a platinum achievement.
// Checked here with the game's own code cut from its source. Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const src = readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
const shim = readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8');
const split = readFileSync(new URL('../scripts/split-content.mjs', import.meta.url), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const line = k => { const i = src.indexOf('\n' + k) + 1; assert.ok(i > 0, `source has ${k}`); return src.slice(i, src.indexOf('\n', i)); };
const vars = s => s.replace(/^const /gm, 'var ').replace(/^let /gm, 'var ');
const PARL = cut('/* ── the parliament: seats grow with the population', '/* the half circle:');
const GOVLINE = cut('function gvGovLine(P){', '/* the statistics read the same parliament */');
const SECTION = cut('/* ───────── party names: the player', "if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.PTY=");
const HELP = ['function hash(', 'function rng(', 'const cap1 = ', 'const esc = ', 'function list(', 'const clamp = ', 'function c3CleanName(', 'const MIN_FIRST=', 'const MIN_LAST='].map(line).join('\n');
const DAY = 864e5;

function nation(over = {}) {
  return Object.assign({ name: 'Estmoor', demonym: 'Estmoorian', leader: 'President', ruler: '', capital: 'Port Vell', animal: 'otter', seed: 's1', pop: 50, policies: {}, log: [], answered: [], inbox: [],
    s: { cons: 60, relig: 50, equal: 55, econ: 45, civil: 60, env: 50, mil: 40, weird: 30, pol: 60, edu: 50 } }, over);
}
function world() {
  const toasts = [], ach = [], listeners = {};
  const ctx = vm.createContext({
    DAY, S: { nation: null, view: 'government' }, REGION: 'the Meridian Reach', toasts, ach,
    commit(n) { ctx.S.nation = JSON.parse(JSON.stringify(n)); }, render() {}, toast(m) { toasts.push(m); }, clone: v => JSON.parse(JSON.stringify(v)),
    fmtTime: () => '12:00', dayTail: () => ' tomorrow', fmtDate: t => 'day ' + Math.floor(t / DAY), fmt0: v => String(Math.round(v)), pctS: v => v.toFixed(1) + '%',
    cenName: k => ({ cons: 'Social Conservatism', relig: 'Religiousness', equal: 'Income Equality', econ: 'Economic Freedom', civil: 'Civil Rights', env: 'Eco-Friendliness', mil: 'Militarism', weird: 'Weirdness' })[k],
    pol: n => n.policies || {}, popNow: n => n.pop, gvHemi: () => '<svg class="gv-hemi"></svg>',
    EMBLEMS: { none: 'No emblem', star: 'Star', crown: 'Crown', tree: 'Tree' }, emblemSVG: () => '<g></g>',
    GV_ID_TAB: {}, GV: { tab: 'overview' }, go(v) { ctx.S.view = v; }, gvShow() {}, gvLegend() { return ''; },
    NORM_HOOKS: [], document: { addEventListener(t, f) { (listeners[t] = listeners[t] || []).push(f); }, getElementById: () => null, querySelector: () => null },
    ISSUES: [], ISSUE_BY_ID: {}, ISSUES_RANDOM: [], ADME_EXTRA: {}, DSP_LOG: {}, ST_LOG: {}, ST_LAST: {}, muDate: t => 'day ' + Math.floor(t / DAY),
    achDef: (...a) => { ach.push(a); return a; }, window: {},
    fill: t => String(t), nextEntry: m => ({ id: m.next, at: m.issueClock }), syncInbox: n => n,
    applyEffects(n, e) { for (const [k, v] of Object.entries(e)) if (typeof v === 'number' && k in n.s) n.s[k] += v; },
    answer(id) { const n = JSON.parse(JSON.stringify(ctx.S.nation)), is = ctx.ISSUE_BY_ID[id], o = is.o[ctx.pick || 0]; ctx.lastFx = ctx.fill(o.fx, n, n.inbox.find(x => x.id === id)); ctx.applyEffects(n, o.e); n.inbox = n.inbox.filter(x => x.id !== id); ctx.commit(n); }
  });
  vm.runInContext(vars(HELP) + '\n' + vars(PARL) + '\nvar partyVotes0=partyVotes,gvParl0=gvParl;\n' + vars(GOVLINE) + '\n' + vars(SECTION), ctx);
  return ctx;
}
const plain = v => JSON.parse(JSON.stringify(v));

test('the default names are the parliament’s own, and a law can change a default', () => {
  const c = world(), n = nation();
  const own = Object.fromEntries(c.partyVotes0(n).map(q => [q.k, q.nm]));
  assert.equal(Object.keys(own).length, 7, 'every party stands in the fixture');
  for (const k of c.PTY_KEYS) assert.equal(c.ptyName(n, k), own[k], k + ' keeps the parliament’s default name');
  assert.equal(c.ptyName(n, 'one'), 'Loyal Friends of the President');
  assert.equal(c.ptyName(nation({ policies: { monarchy: true } }), 'cons'), 'Estmoorian Royalist Union', 'a crown renames the conservatives');
  assert.equal(c.ptyName(nation({ policies: { conscription: true } }), 'def'), 'National Service League');
  assert.equal(c.ptyName(nation({ policies: { monarchy: true }, pty: { cons: { nm: 'Old Guard' } } }), 'cons'), 'Old Guard', 'a name of the player’s own wins over the law');
});

test('a name is only a label: votes, seats and the government stay as they were', () => {
  const c = world(), n = nation(), m = nation({ pty: { cons: { nm: 'Party of the {A}s of {CAP}' }, soc: { nm: 'Workers’ Front', c: 9 } } });
  const P = c.gvParl(n), Q = c.gvParl(m), strip = p => p.parties.map(q => [q.k, q.seats, Math.round(q.v * 1000)]);
  assert.deepEqual(strip(Q), strip(P));assert.deepEqual(plain(Q.gov), plain(P.gov));assert.equal(Q.seats, P.seats);
  assert.equal(Q.parties.find(q => q.k === 'cons').nm, 'Party of the Otters of Port Vell', 'placeholders are filled at each reading');
  assert.equal(c.ptyName(Object.assign({}, m, { capital: 'Vellmouth' }), 'cons'), 'Party of the Otters of Vellmouth', 'and follow a later change');
  const none = nation({ policies: { noElections: true }, pty: { one: { nm: 'The {L}’s Own' } } });
  assert.equal(c.gvParl(none).parties[0].nm, 'The President’s Own', 'the bloc of Suspended Elections takes its name');
  assert.equal(c.ptyShort(m, 'soc'), 'WF', 'a short name from the initials');
  assert.equal(c.ptyShort(nation({ pty: { soc: { nm: 'Workers’ Front', sh: 'WRK' } } }), 'soc'), 'WRK');
});

test('a name must have a letter, use only the five placeholders and not be another party’s', () => {
  const c = world(), n = nation();
  assert.match(c.ptyProblem(n, 'soc', 'X'), /at least two/);
  assert.match(c.ptyProblem(n, 'soc', '{PARTY} Front'), /curly brackets/);
  assert.match(c.ptyProblem(n, 'soc', 'green coalition'), /already called Green Coalition/);
  assert.equal(c.ptyProblem(n, 'soc', '{D} Labour'), '');
  assert.equal(c.ptyProblem(n, 'soc', ''), '', 'empty means the default');
});

test('renaming: once a day per party, the happenings and the Museum told, colour and emblem free at any time', () => {
  const c = world(), t0 = Date.now();
  c.S.nation = nation();
  c.ptySave('soc', { nm: 'Workers’ Front', sh: '', sl: 'Bread first', ld: 'Ada Bellweather', c: 1, e: 'star' });
  let n = c.S.nation;
  assert.equal(c.ptyName(n, 'soc'), 'Workers’ Front');
  assert.equal(n.pty.soc.sl, 'Bread first');assert.equal(n.pty.soc.ld, 'Ada Bellweather');assert.equal(n.pty.soc.e, 'star');
  assert.ok(!('c' in n.pty.soc), 'the party’s own colour is not stored');
  assert.equal(n.pty.soc.was, 'Social Democrats');
  assert.deepEqual(plain(n.log[0]), { t: n.log[0].t, k: 'ptyren', a: 'Workers’ Front', b: 'Social Democrats', fx: 'soc' });
  assert.equal(n.ptyH.length, 1);assert.deepEqual(plain(n.ptyE), ['soc']);
  /* a second name the same day is refused; the colour and the emblem may change */
  c.ptySave('soc', { nm: 'Bread Party', sh: '', sl: '', ld: '', c: 1, e: '' });
  assert.equal(c.ptyName(c.S.nation, 'soc'), 'Workers’ Front');assert.match(c.PTY_UI.err, /renamed again at 12:00 tomorrow/);
  c.ptySave('soc', { nm: 'Workers’ Front', sh: 'WF', sl: '', ld: '', c: 9, e: 'crown' });
  n = c.S.nation;assert.equal(n.pty.soc.c, 9);assert.equal(n.pty.soc.e, 'crown');assert.equal(n.pty.soc.sh, 'WF');
  assert.equal(n.log.filter(l => l.k === 'ptyren').length, 1, 'no rename, no second entry');
  /* another party may not take a colour already in use */
  c.ptySave('cons', { nm: '', sh: '', sl: '', ld: '', c: 9, e: '' });
  assert.match(c.PTY_UI.err, /Orange is already another party’s colour/);
  /* a day later it may be renamed again; a quick run back to the old name drops the entry */
  n = c.clone(c.S.nation);n.pty.soc.at = t0 - 2 * DAY;n.log[0].t = t0 - 2 * DAY;n.ptyH[0].t = t0 - 2 * DAY;c.S.nation = n;
  c.ptySave('soc', { nm: 'Bread Party', sh: '', sl: '', ld: '', c: 9, e: '' });
  assert.equal(c.ptyName(c.S.nation, 'soc'), 'Bread Party');assert.equal(c.S.nation.ptyH.length, 2);
  assert.ok(c.ptyNextAt(c.S.nation, 'soc', Date.now()) > Date.now());
});

test('a style names every party at once, skipping one renamed today; a reset brings the defaults back', () => {
  const c = world(), now = Date.now();
  c.S.nation = nation({ pty: { grn: { nm: 'Verdant Pact', at: now - 3600e3 } } });
  c.ptyStyleUse('royal', now);
  const n = c.S.nation;
  assert.equal(c.ptyName(n, 'cons'), 'Crown and Country');assert.equal(c.ptyName(n, 'ani'), 'Most Noble Order of the Otter');
  assert.equal(c.ptyName(n, 'one'), 'The Royal Household');
  assert.equal(c.ptyName(n, 'grn'), 'Verdant Pact', 'renamed in the last hour, so it keeps its name');
  assert.deepEqual(n.log.map(l => l.k), ['ptyset'], 'one entry for the lot');assert.equal(n.log[0].a, 'Royal court');assert.equal(n.log[0].b, '7');
  assert.equal(n.ptyE.length, 6, 'six of the seven parties have a name of the player’s own');
  c.ptyResetAll(now + 1000);
  assert.ok(!c.S.nation.pty, 'nothing of the player’s is left');
  assert.equal(c.ptyName(c.S.nation, 'cons'), 'Estmoorian Conservative Union');assert.equal(c.S.nation.log[0].k, 'ptydef');
  assert.equal(c.S.nation.ptyE.length, 6, 'the achievement keeps its count');
});

test('loading keeps what is sound and drops the rest', () => {
  const c = world(), n = {}, d = { pty: { soc: { nm: ' Workers’  Front <b> ', sh: 'TOOLONGNAME', c: 99, e: 'skull', at: 5, w: 1, x: 1 }, bad: { nm: 'X' }, def: 'no' },
    ptyH: [{ k: 'soc', a: 'Workers’ Front', b: 'Social Democrats', t: 5 }, { k: 'zz', a: 'a', b: 'b', t: 1 }], ptyE: ['soc', 'soc', 'one', 'zz'] };
  for (const h of c.NORM_HOOKS) h(n, d);
  assert.deepEqual(plain(n.pty), { soc: { nm: 'Workers’ Front b', sh: 'TOOLON', at: 5, w: 1 } });
  assert.equal(n.ptyH.length, 1);assert.deepEqual(plain(n.ptyE), ['soc']);
  const m = { pty: { x: 1 } };for (const h of c.NORM_HOOKS) h(m, {});assert.ok(!('pty' in m) && !('ptyH' in m) && !('ptyE' in m));
});

test('edicts name the governing party, the opposition and its leader', () => {
  const c = world(), n = nation({ pty: { lib: { nm: 'Open {N}', ld: 'Ines Okonkwo' } } }), G = c.ptyGovOpp(n), P = c.gvParl(n);
  assert.equal(G.gp, P.gov[0]);assert.ok(G.opp && !P.gov.includes(G.opp));
  const s = c.ptyFillText('The governing party, the {GP}, won. The opposition, led by the {OPP}, lost. Says {OPPL}.', n, null);
  assert.ok(s.includes('the ' + c.ptyName(n, G.gp).replace(/^the /i, '') + ','), s);
  assert.match(s, new RegExp('Says opposition leader ' + c.ptyLeader(n, G.opp) + ' of the '));
  assert.ok(!/\{/.test(s));
  assert.equal(c.ptyFillText('the {GP}', { npc: true, name: 'X' }, null), 'the governing party', 'a nation without a parliament reads plainly');
  /* the edicts carry the placeholders, and laws other nations pass never do */
  for (const t of ['funding of the governing party, the {GP},', 'The governing party, the {GP}, won 71 percent', 'campaign chief of the {GP}.', 'fx:\'the {GP} commissioned 9,000 adverts'])
    assert.ok(src.includes(t), t);
  assert.equal(src.split('says {OPPL}.').length - 1, 3);
  assert.ok(new RegExp(src.match(/const NPC_FX_RX=\/(.*)\/;/)[1]).test('the {GP} commissioned'));
});

test('the rebrand edict: the party and the name ride on the edict, and each answer does what it says', () => {
  const c = world(), now = Date.now();
  const is = c.ISSUE_BY_ID['pty-rebrand'];assert.ok(is && c.ISSUES_RANDOM.includes(is) && is.nr, 'drawn at random, never by other nations');
  assert.ok(is.req(nation()));assert.ok(!is.req(nation({ policies: { noElections: true } })));
  assert.ok(!is.req(nation({ answered: [{ id: 'pty-rebrand', t: now - DAY }] })), 'not twice in a month');
  const e = c.nextEntry(Object.assign(nation(), { next: 'pty-rebrand', issueClock: 777 }));
  assert.ok(c.PTY_KEYS.includes(e.pk) && typeof e.pn === 'string');
  assert.deepEqual(plain(c.ptyRbPick(nation(), 777)), { k: e.pk, nm: e.pn }, 'the same pick every time');
  /* option 1: the name it asked for */
  c.S.nation = nation({ inbox: [e] });c.pick = 0;const old = c.ptyName(c.S.nation, e.pk);
  c.answer('pty-rebrand');
  assert.equal(c.ptyName(c.S.nation, e.pk), c.ptyFill(e.pn, c.S.nation));
  assert.equal(c.lastFx, `the ${old.replace(/^the /i, '')} are now the ${c.ptyFill(e.pn, c.S.nation).replace(/^the /i, '')}, and every party mug in {N} has had to be reprinted`);
  assert.equal(c.S.nation.log[0].k, 'ptyren');
  /* option 2: the party waits for the leader's name, which may be given at once */
  c.S.nation = nation({ inbox: [e] });c.pick = 1;c.answer('pty-rebrand');
  assert.equal(c.S.nation.pty[e.pk].w, 1);assert.equal(c.PTY_UI.edit, e.pk);assert.ok(c.toasts.some(t => t && t.act && t.act.a === 'pty-open'));
  assert.equal(c.ptyNextAt(Object.assign(c.clone(c.S.nation), { pty: { [e.pk]: { w: 1, at: now } } }), e.pk, now), 0);
});

test('the record: the Dispatch, the Museum, the achievement and the wiring of the page', () => {
  const c = world(), now = Date.now();
  assert.ok(c.DSP_LOG.ptyren && c.DSP_LOG.ptyset && c.DSP_LOG.ptydef);
  const x = { n: nation({ ptyH: [{ k: 'soc', a: 'Workers’ Front', b: 'Social Democrats', t: now - DAY }, { k: 'soc', a: 'Bread Party', b: 'Workers’ Front', t: now }], pty: { soc: { nm: 'Bread Party' } } }) };
  const h = c.ptyMuHTML(x);assert.match(h, /Bread Party.*since.*Workers’ Front.*until.*Social Democrats/s);
  const a = c.ach.find(r => r[1] === 'gov-parties');assert.equal(a[2], 'p', 'platinum');assert.equal(a[5], 7);
  assert.equal(a[6]({ n: { ptyE: ['soc', 'cons', 'one'] } }), 2);
  assert.match(line('const GV_TABS='), /\['parliament','Parliament'\],\['parties','Parties'\],\['budget','Budget'\]/);
  assert.ok(src.includes('parties:ptyPane,') && src.includes('parties:ptyBadge(n)') && src.includes('${ptyChips(P)}') && src.includes('${ptyMuHTML(x)}'));
  assert.ok(src.includes("if(l.k==='ptyren')return `${nm} renamed") && src.includes("case 'ptyren':return"));
  assert.ok(src.includes("if(typeof x.pk==='string'&&/^[a-z]{2,4}$/.test(x.pk))o.pk=x.pk;"), 'the inbox keeps the rebrand’s party');
  assert.ok(src.includes('.gv[data-tab="parties"]>#gv-p-parties{display:block}'));
  assert.ok(/NX_KEYS\.ptyE = 1;/.test(shim), 'the achievement’s list is private');assert.ok(split.includes("'PTY_ISSUES'"));
});
