// Bug VIT-I286S (12 Dec 2026): a player saw Caed's brigades under Alliances while Caed's nation page and statistics
// marked the army classified. The Alliances pages (the members, the totals, the war room, its table and the war
// planner) and the map's nation panels printed brigades() with no clearance check. They now ask armyHid, the nation
// page's own rule (clsHide 'mil'). The game's own code runs here, cut from the joined page.
//   node --test test/classified-armies.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const cut = (from, to) => { const a = html.indexOf(from), b = html.indexOf(to, a + from.length); assert.ok(a >= 0 && b > a, from); return html.slice(a, b); };
const CLS = cut('const VL_SECS=[', "/* each section's HTML by key");
const ARMY = cut('function armyHid(x,now)', '\n}\n') + '\n}\n';

const DAY = 864e5, NOW = Date.UTC(2026, 11, 12, 20, 0);
const fmt0 = v => Math.round(v).toLocaleString('en-US');
function game(nations, over = {}) {
  const ctx = {
    DAY, OBS: '', S: { nation: { name: 'Visitor', ifl: {} } }, CV_KINDS: { g: { n: 'Gather intelligence' } },
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    pol: n => (n && n.policies) || {}, buLv: () => 0, obsStaff: () => false, pgAvailable: () => true,
    ibFile: (n, id) => (n && n.ifl && n.ifl[id]) || {}, ibFileSet: () => {}, rng: () => () => 0.5, hash: () => 1,
    fmtDate: t => new Date(t).toISOString().slice(0, 10), rel: () => 'just now', fmt0,
    brigades: n => n.b, brig: n => fmt0(n.b) + (n.b === 1 ? ' brigade' : ' brigades'),
    findNation: id => nations.find(x => x.id === id), ...over
  };
  vm.createContext(ctx);
  vm.runInContext(CLS + ARMY + '\n;this.G={armyHid,armyWords,armiesOf,armiesWords,CLS_TIP};', ctx);
  return ctx;
}
const me = { id: 'me', me: true, n: { name: 'Quorvale', b: 1200, vl: { c: ['mil'] } } };
const caed = { id: 'caed', n: { name: 'Caed', b: 4321, vl: { c: ['mil', 'eco'] } } };
const open = { id: 'ola', n: { name: 'Ola', b: 34, vl: { c: ['eco'] } } };
const npc = { id: 'npc1', npc: true, n: { name: 'Gravia', b: 77, npc: true } };
const ALL = [me, caed, open, npc];

test('a visitor without a file sees no figure for a classified army, only the stamp that says why', () => {
  const { G } = game(ALL);
  assert.equal(G.armyHid(caed, NOW), true);
  const w = G.armyWords(caed, NOW);
  assert.doesNotMatch(w, /4,321|brigade/);
  assert.match(w, /^Army <span class="cls-st sm" title="[^"]+">Classified<\/span>$/);
  assert.ok(w.includes('title="' + G.CLS_TIP + '"'));
});

test('the nation itself, a nation that keeps its army open, and a computer nation show their brigades', () => {
  const { G } = game(ALL);
  assert.equal(G.armyWords(me, NOW), '1,200 brigades');
  assert.equal(G.armyWords(open, NOW), '34 brigades');
  assert.equal(G.armyWords(npc, NOW), '77 brigades');
});

test('what agents read opens the army for 7 days, as on the nation page; being allies does not', () => {
  const g = game(ALL);
  g.S.nation.allyOf = 'caed';
  g.S.nation.ifl.caed = { r: { mil: NOW - 2 * DAY } };
  assert.equal(g.G.armyWords(caed, NOW), '4,321 brigades');
  g.S.nation.ifl.caed = { r: { mil: NOW - 8 * DAY } };
  assert.equal(g.G.armyHid(caed, NOW), true);
  g.S.nation.ifl.caed = { r: { eco: NOW - DAY } };
  assert.equal(g.G.armyHid(caed, NOW), true, 'reading the economy does not open the army');
});

test('staff observing see every army; a player observing a region sees what a stranger does', () => {
  assert.equal(game(ALL, { OBS: 'greywater', obsStaff: () => true }).G.armyHid(caed, NOW), false);
  assert.equal(game(ALL, { OBS: 'greywater' }).G.armyHid(caed, NOW), true);
});

test('a total counts the armies the reader may see and names the classified ones, so none can be had by subtraction', () => {
  const { G } = game(ALL);
  assert.equal(G.armiesWords(['me', 'caed', 'ola'], NOW), '1,234 brigades + 1 classified army');
  assert.equal(G.armiesWords(['me', 'ola', 'npc1'], NOW), '1,311 brigades');
  assert.equal(G.armiesWords(['caed'], NOW), '1 classified army');
  const two = { id: 'two', n: { name: 'Two', b: 9, vl: { c: ['mil'] } } };
  assert.equal(game([...ALL, two]).G.armiesWords(['caed', 'two', 'gone'], NOW), '2 classified armies');
  assert.equal(game([{ id: 'one', n: { name: 'One', b: 1 } }]).G.armiesWords(['one'], NOW), '1 brigade');
  assert.doesNotMatch(G.armiesWords(['me', 'caed'], NOW), /4,321|5,521/);
});

// every place on the Alliances pages and the map's panels that shows a nation's army asks armyHid first
const body = name => { const a = html.indexOf('function ' + name + '('); assert.ok(a >= 0, name); const b = html.indexOf('\nfunction ', a + 9); return html.slice(a, b < 0 ? undefined : b); };
test('the Alliances pages and the map panels print no army without asking armyHid', () => {
  assert.equal(html.includes('alBrigades('), false, 'the unchecked alliance total is gone');
  for (const f of ['alHead', 'alMembersHTML', 'alWarRoomHTML', 'alJoinHTML', 'alPlanHTML', 'alWarTableSVG']) {
    const s = body(f);
    assert.match(s, /armyHid\(|armyWords\(|armiesWords\(/, f + ' asks for clearance');
    assert.doesNotMatch(s, /\bbrig\(/, f + ' prints no army unchecked');
    for (const m of s.matchAll(/\bbrigades\(/g)) assert.match(s.slice(Math.max(0, m.index - 60), m.index), /armyHid\(/, f + ': brigades() only after armyHid');
  }
  for (const f of ['mapPanel0', 'obsMapPanel']) assert.ok(body(f).includes('<dt>Army</dt><dd>${armyHid(x)?CLS_BAR:brig(x.n)}</dd>'), f);
});

// Bug VIT-P7R4W (16 Dec 2026): "the ability to hide your brigades amount is kind of useless since you can see that
// number in the census." The Census's Army Strength scale ranked every nation by brigades and printed each count. It now
// asks armyHid, and so do the other rankings of armies: the Military part of a Potentia badge, the region page's
// strongest army and the map's Military strength lens. A classified army has no figure and no rank, and the ranks,
// bars and lens steps are counted from the armies the reader may see.
const lineOf = from => { const a = html.indexOf(from); assert.ok(a >= 0, from); return html.slice(a, html.indexOf('\n', a)) + '\n'; };
const CENSUS = cut('function potentiaStanding(', '\nfunction statVal(') + '\n'
  + cut('function censusView(now){', '\n}\n') + '\n}\n'
  + lineOf('function rankWords(') + lineOf('function cenHas(k,x)') + lineOf('function cenRankOf(') + lineOf('function cenRankText(') + lineOf('const ordinal=');
const LENS = cut('const LENS_INFO={', '/* the five colours') + cut('function lensRankText(', 'function lensTip(');
const LEADERS = cut('function rgnLeadersCard(', '\n/* the wars being fought');
const bram = { id: 'bram', n: { name: 'Bram', b: 2000 } };
const FIVE = [me, caed, open, npc, bram];
function census(nations, over = {}, S = {}) {
  const g = game(nations, {
    allNations: () => nations, REGION: 'Greywater', AREA_PER_HEX: 1000, STAT_KEYS: [],
    STATS: { army: { n: 'Army Strength', r: 'Strongest Armies', g: 0 }, potentia: { n: 'Potentia', r: 'Most Powerful', g: 0 } },
    CENSUS_GROUPS: [['National power', ['potentia']], ['The state', ['army']]], cenName: k => k === 'army' ? 'Army Strength' : 'Potentia',
    statVal: (k, x) => k === 'army' ? x.n.b : 5, statFmt: (k, x) => k === 'army' ? fmt0(x.n.b) + ' brigades' : '5',
    areaOf: () => 1, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), flagSVG: () => '', wrlTile: () => '', plural: s => s,
    cenMove: () => '', cenSpark: () => '', cenTrend: () => '', cenRankHist: () => '', armyCensusMath: () => '<details>how</details>',
    idHonoursCensus: () => '', cuCensus: () => '', fpCensus: () => '',
    potentiaSnapshot: all => {
      const scores = new Map(all.map(x => [x.id, x.n.b])), parts = new Map(all.map(x => [x.id, { Military: x.n.b / 100, Economy: 5 }]));
      const ranks = new Map(all.slice().sort((a, b) => b.n.b - a.n.b).map((x, i) => [x.id, i + 1]));
      return { scores, parts, ranks };
    },
    mapOpt: () => 'mil', myId: () => 'me', npcRev: 0, nationLink: (id, nm) => `<a data-id="${id}">${nm}</a>`, ...over
  });
  Object.assign(g.S, { censusKey: 'army', censusCmp: null }, S);
  vm.runInContext(CENSUS + LENS + LEADERS + '\n;this.C={censusView,potentiaBadge,lensInfo,lensLine,rgnLeadersCard};', g);
  return g;
}
const rowsOf = h => [...h.matchAll(/<li class="br[^"]*"><span class="br-r">([^<]*)<\/span>[\s\S]*?(?:<b>|data-act="visit"[^>]*>)([^<]+)<[\s\S]*?<span class="br-v">([\s\S]*?)<\/span><\/li>/g)].map(m => [m[1], m[2], m[3]]);
const armyRow = h => h.match(/<button class="cen-row[^"]*" id="cen-army"[\s\S]*?<\/button>/)[0];

test('VIT-P7R4W: the Census prints no figure for a classified army, and ranks it nowhere', () => {
  const h = census(FIVE).C.censusView(NOW);
  assert.doesNotMatch(h, /4,321/, 'Caed’s brigades appear nowhere on the page');
  assert.deepEqual(rowsOf(h).map(r => [r[0], r[1]]), [['1', 'Bram'], ['2', 'Quorvale'], ['3', 'Gravia'], ['4', 'Ola'], ['—', 'Caed']]);
  assert.match(rowsOf(h)[4][2], /^<span class="cls-bar in" role="img" aria-label="classified"/);
  assert.match(h, /One nation keeps its army classified: it stands at the foot of the list, without a rank\./);
});

test('VIT-P7R4W: your rank and your bar are counted from the armies you may see, so no gap gives the hidden one away', () => {
  const row = armyRow(census(FIVE).C.censusView(NOW));
  assert.match(row, /<span class="cen-r">#2 of 4<\/span>/);
  assert.match(row, /<i style="width:60\.0%"><\/i>/, '1,200 of the largest army the reader may see (2,000), not of 4,321');
  const two = { id: 'two', n: { name: 'Two', b: 9, vl: { c: ['mil'] } } };
  assert.match(census([...FIVE, two]).C.censusView(NOW), /2 nations keep their armies classified: they stand at the foot/);
});

test('VIT-P7R4W: comparing with a classified army shows the stamp and no marker; an open one shows both', () => {
  const hid = armyRow(census(FIVE, {}, { censusCmp: 'caed' }).C.censusView(NOW));
  assert.match(hid, /<small class="cen-cv">Caed: <span class="cls-bar in"/);
  assert.doesNotMatch(hid, /cen-mk/);
  const shown = armyRow(census(FIVE, {}, { censusCmp: 'ola' }).C.censusView(NOW));
  assert.match(shown, /<small class="cen-cv">Ola: 34 brigades<\/small>/);
  assert.match(shown, /<b class="cen-mk" style="left:1\.7%"><\/b>/);
});

test('VIT-P7R4W: what agents read opens the army in the Census for 7 days, as on the nation page', () => {
  const g = census(FIVE);
  g.S.nation.ifl.caed = { r: { mil: NOW - 2 * DAY } };
  const h = g.C.censusView(NOW);
  assert.deepEqual(rowsOf(h).map(r => [r[0], r[1], r[2]])[0], ['1', 'Caed', '4,321 brigades']);
  assert.match(armyRow(h), /<span class="cen-r">#3 of 5<\/span>/);
  assert.doesNotMatch(h, /keeps its army classified/);
});

test('VIT-P7R4W: an observer is led by the strongest army they may see; staff see every army', () => {
  const NOME = FIVE.filter(x => !x.me);
  const look = census(NOME, { OBS: 'greywater' }, { nation: null });
  assert.match(armyRow(look.C.censusView(NOW)), /Led by Bram/);
  assert.match(armyRow(census([caed, npc].map(x => x === npc ? { ...npc, n: { ...npc.n, b: 0 } } : x), { OBS: 'greywater' }, { nation: null }).C.censusView(NOW)), /Led by Gravia/);
  assert.match(armyRow(census([caed], { OBS: 'greywater' }, { nation: null }).C.censusView(NOW)), /Every army is classified/);
  assert.match(armyRow(census(NOME, { OBS: 'greywater', obsStaff: () => true }, { nation: null }).C.censusView(NOW)), /Led by Caed/);
});

test('VIT-P7R4W: a Potentia badge keeps the Military part of a classified army to itself', () => {
  const h = census(FIVE, {}, { censusKey: 'potentia' }).C.censusView(NOW);
  const badge = id => h.match(new RegExp(`data-id="${id}">[^<]+</button></span><span class="br-v"><span class="potentia-badge"[^>]* title="([^"]+)"`))[1];
  assert.match(badge('caed'), /Military classified · Economy 40/);
  assert.match(badge('ola'), /Military 3 · Economy 40/);
  assert.match(h, /<b>Quorvale<\/b><\/span><span class="br-v"><span class="potentia-badge"[^>]* title="[^"]*Military 96 ·/, 'your own badge keeps its Military part');
});

test('VIT-P7R4W: the region page’s strongest army is the strongest the reader may see', () => {
  const g = census(FIVE);
  const h = g.C.rgnLeadersCard(FIVE, NOW);
  assert.match(h, /Strongest army<\/span><span class="rgn-ld-n"><span class="mflag"><\/span><a data-id="bram">Bram<\/a><\/span><span class="rgn-ld-v">2,000 brigades/);
  assert.doesNotMatch(h, /4,321/);
});

test('VIT-P7R4W: the Military strength lens gives a classified army no figure, no rank and no part in its steps', () => {
  const T = { list: FIVE, byId: Object.fromEntries(FIVE.map((x, i) => [x.id, i])) };
  const g = census(FIVE);
  const I = g.C.lensInfo(T, 'mil');
  assert.equal(I.v.get('caed'), null);
  assert.equal(I.st.get('caed'), -1, 'drawn in the “no figure” colour');
  assert.equal(I.of, 4);
  assert.equal(I.max, 2000);
  assert.equal(g.C.lensLine(T, 'caed'), 'Army classified');
  assert.equal(g.C.lensLine(T, 'ola'), 'Army 34 brigades, 4th of 4');
  // lensInfo reads the clock itself, so the file's reading is dated from now
  const g2 = census(FIVE, {}, { nation: { name: 'Visitor', ifl: { caed: { r: { mil: Date.now() - DAY } } } } });
  assert.equal(g2.C.lensLine(T, 'caed'), 'Army 4,321 brigades, 1st of 5');
});
