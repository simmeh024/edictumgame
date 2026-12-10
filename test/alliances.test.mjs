// Alliances are kept by the server (functions/alliances.js), and the game draws and sums them from the same rules
// (functions/alliance-rules.js and AL_RULES in game/edictum.html): these checks keep the two copies in step, and the
// rules for alliances from before (kept in founders' records until they move over) in place.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as R from '../functions/alliance-rules.js';

const html = fs.readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
function constOf(name) {
  const at = html.indexOf('const ' + name + '=');
  assert.ok(at >= 0, name + ' is found');
  let i = html.indexOf('{', at), depth = 0;
  for (; i < html.length; i++) { const ch = html[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  /* through JSON, so its arrays and objects belong to this realm (deepEqual compares prototypes) */
  return JSON.parse(JSON.stringify(vm.runInNewContext('(' + html.slice(html.indexOf('{', at), i + 1) + ')')));
}
const G = constOf('AL_RULES');

test('the game and the server share the levels, officers, projects and renown rules', () => {
  assert.deepEqual(G.levels, R.AL_LEVELS);
  assert.equal(G.officers, R.AL_OFFICERS);
  assert.deepEqual(G.projects, R.AL_PROJECTS);
  assert.deepEqual(G.xp, R.AL_XP);
  assert.equal(G.places, R.AL_PLACES);
  assert.deepEqual(Object.keys(constOf('AL_TYPES')), R.AL_TYPES);
  assert.deepEqual(Object.keys(constOf('AL_ACCESS')), R.AL_ACCESS);
});

test('alliance types: the game and the server share the projects of each type, the seats, the clash, the vote, each type’s renown and the studies', () => {
  assert.deepEqual(G.tyPj, R.AL_TY_PJ);
  assert.deepEqual(Object.keys(R.AL_TY_PJ).sort(), Object.keys(R.AL_PROJECTS).sort(), 'every project has a type');
  assert.deepEqual(G.seatPop, R.AL_SEAT_POP);
  assert.equal(G.clash, R.AL_CLASH); assert.equal(G.vote, R.AL_VOTE); assert.equal(G.typeWait, R.AL_TYPE_WAIT);
  assert.deepEqual(G.xpTy, R.AL_XP_TY);
  assert.deepEqual(G.studies, R.AL_STUDIES); assert.equal(G.studyDays, R.AL_STUDY_DAYS);
  assert.deepEqual(G.ctLevels, R.AL_CT_LEVELS, 'the customs union’s tariff levels');
  /* seats: one at any size, the fourth at 50 million */
  assert.deepEqual([0, 9.9, 10, 24, 25, 49, 50, 900].map(R.alSeats), [1, 1, 2, 2, 3, 3, 4, 4]);
  /* every study the game describes is one the server runs, and the other way round */
  const ui = vm.runInNewContext('(' + html.match(/const AL_STUDY_UI=(\{[\s\S]*?\});/)[1] + ')');
  assert.deepEqual(Object.keys(ui).sort(), Object.keys(R.AL_STUDIES).sort());
  /* a defence pact alone gives allies in war: the referee reads its seat, and the game's allianceOf is that seat */
  assert.match(html, /if\(ty==='def'\)of\.set\(e\.uid,e\.A\);/);
  const ref = fs.readFileSync(new URL('../functions/index.js', import.meta.url), 'utf8');
  assert.match(ref, /alliances = ixs\.map\(ixDef\)/);
});

test('founding an alliance opens at 7.5 million people, in the game and on the server', () => {
  assert.equal(R.AL_FOUND_POP, 7.5);
  const fa = vm.runInNewContext('(' + html.match(/const FEATURE_AT=(\{[^}]*\})/)[1] + ')');
  assert.equal(fa.alli, R.AL_FOUND_POP);
  /* no milestone claims it any more: the 10 million one still opens war, and no milestone moved */
  assert.match(html, /\{p:10,c:3,b:\['oilwell','fortress'\],war:1\},/);
  assert.doesNotMatch(html, /alli:1\}/);
  assert.match(html, /function featureAt\(f\)\{if\(FEATURE_AT\[f\]\)return FEATURE_AT\[f\];/);
  /* the Diplomacy guide names each threshold on its own: war still opens at 10 million */
  assert.match(html, /Founding an alliance opens at \$\{fmtPopShort\(goal\)\} people, and declaring war at \$\{fmtPopShort\(featureAt\('war'\)\)\}\./);
  assert.doesNotMatch(html, /Founding an alliance and declaring war open at/);
});

test('levels and member places agree at every renown and Hall level', () => {
  const src = html.match(/const alLevel=xp=>\{[^\n]*?\};\nconst alPlaces=D=>[^\n]*?;\n/);
  assert.ok(src, 'alLevel and alPlaces are found');
  const ctx = vm.createContext({ AL_RULES: G, num0: v => Number(v) || 0 });
  vm.runInContext(src[0].replace(/const /g, 'var '), ctx);
  for (const xp of [0, 1, 99, 100, 249, 250, 899, 900, 5199, 7500, 99999])
    for (const hall of [0, 1, 2, 3, 7]) {
      assert.equal(ctx.alLevel(xp), R.alLevel(xp), 'level at ' + xp);
      assert.equal(ctx.alPlaces({ xp, pj: { hall } }), R.alPlaces(xp, { hall }), `places at ${xp} with a Hall of ${hall}`);
    }
  assert.equal(R.alLevel(7500), 10);
  /* fifteen nations from the start, players and computer nations alike */
  assert.equal(R.alPlaces(0, {}), 15);
  assert.equal(R.alPlaces(7500, { hall: 3 }), 39);
});

test('the three later buildings: Beacon Towers, the Alliance Academy and the Hall of Chronicles', () => {
  for (const k of ['beacon', 'academy', 'chronicle']) {
    assert.ok(R.AL_PROJECTS[k], k + ' is a project');
    assert.equal(R.AL_PROJECTS[k].max, 3, k);
    assert.ok(R.AL_PROJECTS[k].lv[0] >= 2, k + ' waits for a grown alliance');
  }
  /* every project has a name and a line in the game */
  const PJ = vm.runInNewContext('(' + html.slice(html.indexOf('{', html.indexOf('const AL_PJ=')), html.indexOf('};', html.indexOf('const AL_PJ=')) + 1) + ')');
  assert.deepEqual(Object.keys(PJ).sort(), Object.keys(R.AL_PROJECTS).sort());
  for (const [k, v] of Object.entries(PJ)) assert.ok(v[0] && v[1], k);
  /* what each does for a member, through the game's alFx */
  const at = html.indexOf('let alFxMemo='), end = html.indexOf('\n}\n', html.indexOf('function alFx(')) + 3;
  assert.ok(at > 0 && end > at, 'alFx is found');
  const fxOf = (ty, pj) => {
    const D = { ty, pj }, A = { srv: true, ty, members: ['me'], doc: D };
    const ctx = vm.createContext({ AL_RULES: G, AL: { rev: 0 }, polMemo: { k: Math.random() }, alliancesOf: () => [A], alFest: () => ({ on: false }), AL_FEST: {}, AL_STUDY_FX: {}, Date, num0: v => Number(v) || 0, clamp: (v, a, b) => Math.max(a, Math.min(b, v)) });
    vm.runInContext(html.slice(at, end).replace(/^(const|let) /gm, 'var '), ctx);
    return ctx.alFx('me');
  };
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  /* each building works in an alliance of its type (alliance types): the Beacon in a defence pact, the Academy in a research accord */
  const none = fxOf('def', {}), b2 = fxOf('def', { beacon: 2 }), r0 = fxOf('research', {}), a3 = fxOf('research', { academy: 3 });
  assert.ok(near(b2.def - none.def, 0.08) && near(b2.defHelp - none.defHelp, 0.4), 'Beacon Towers: 4% and a fifth a level');
  assert.ok(near(a3.prosper - r0.prosper, 0.045), 'the Academy: 1.5% prosperity a level');
  assert.ok(near(fxOf('def', { beacon: 9 }).def - none.def, 0.12) && near(fxOf('research', { academy: 9 }).prosper - r0.prosper, 0.045), 'never past the last level');
  assert.equal(fxOf('culture', { beacon: 2, academy: 3 }).def, 0, 'a building of another type, built before the type changed, gives nothing');
  assert.ok(near(fxOf('def', { beacon: 1 }).def, 0.14), 'on top of a defence pact');
});

test('each project can be built level by level, and asks for no more than the levels allow', () => {
  for (const [k, P] of Object.entries(R.AL_PROJECTS)) {
    assert.equal(P.lv.length, P.max, k);
    assert.equal(P.cost.length, P.max, k);
    assert.ok(P.lv.every((l, i) => l >= 1 && l <= R.AL_LEVELS.length && (!i || l >= P.lv[i - 1])), k + ' needs rising levels');
    for (const c of P.cost) assert.ok(Object.keys(c).every(r => R.AL_RES.includes(r)) && Object.values(c).every(v => v > 0), k);
  }
});

test('alliances from before still count until they move to the server', () => {
  /* politics(): a member of a founder's alliance is one whose invitation came after it last left */
  assert.match(html, /if\(A\.inv\.some\(e=>e\.id===id&&e\.t>\(d\.alLeft\|\|0\)\)\)A\.members\.push\(id\)/);
  /* and one the server has moved (same id as its founder) is never counted twice */
  assert.match(html, /const moved=id=>al\.has\(id\)&&al\.get\(id\)\.srv;/);
  assert.match(html, /if\(!A\|\|A\.npc\|\|A\.srv\)continue;/);
});

test('alliance roles: the game and the server share the offices, their seats, each duty, the ranks, grants, the reserve, pins, the planner and mergers', () => {
  assert.deepEqual(G.offices, R.AL_OFFICES);
  assert.deepEqual(G.officeSeats, R.AL_OFFICE_SEATS);
  assert.deepEqual(G.duty, R.AL_DUTY);
  assert.deepEqual(G.tyDuty, R.AL_TY_DUTY);
  assert.equal(G.secondActs, R.AL_SECOND_ACTS); assert.equal(G.officeName, R.AL_OFFICE_NAME);
  assert.deepEqual(G.ranks, R.AL_RANKS);
  assert.deepEqual(G.grant, R.AL_GRANT);
  assert.equal(R.AL_GRANT.max, 600, 'the owner’s grant: up to 600 materials');
  assert.deepEqual(G.grantKinds, R.AL_GRANT_KINDS); assert.deepEqual(G.askWhy, R.AL_ASK_WHY);
  assert.equal(G.reserve, R.AL_RESERVE); assert.equal(G.pins, R.AL_PINS); assert.deepEqual(G.plan, R.AL_PLAN);
  assert.equal(G.motwXp, R.AL_MOTW_XP); assert.equal(G.mergeShare, R.AL_MERGE_SHARE);
  /* every type gives its office a duty, and every office has a seat at every level */
  assert.deepEqual(Object.keys(R.AL_TY_DUTY).sort(), [...R.AL_TYPES].sort());
  for (const k of R.AL_OFFICES) for (const l of [1, 4, 7, 10]) assert.ok(R.alOfficeSeats(k, R.AL_LEVELS[l - 1]) >= 1, k + ' at level ' + l);
  assert.deepEqual(['s', 'p', 'g', 'w', 'x'].map(k => R.alOfficeSeats(k, R.AL_LEVELS[6])), [1, 2, 3, 2, 2], 'seats at level 7');
  /* ranks: a recruit for 3 days, a veteran after 30, an elder after 90 */
  const D = 86400000, now = Date.UTC(2026, 11, 4);
  assert.deepEqual([0, 2.9, 3, 29, 30, 89, 90, 400].map(d => R.alRank(now - d * D, now)), ['r', 'r', 'm', 'm', 'v', 'v', 'e', 'e']);
});

test('alliance roles: the game and the server name each type’s offices alike, and agree who holds each duty', () => {
  const srv = fs.readFileSync(new URL('../functions/alliances.js', import.meta.url), 'utf8');
  const objAt = (s, name) => { const at = s.indexOf(name); assert.ok(at >= 0, name); let i = s.indexOf('{', at), d = 0, j = i; for (; j < s.length; j++) { if (s[j] === '{') d++; else if (s[j] === '}' && --d === 0) break; } return JSON.parse(JSON.stringify(vm.runInNewContext('(' + s.slice(i, j + 1) + ')'))); };
  const T = objAt(srv, 'const TITLES = {'), GT = objAt(html, 'const AL_TITLES={');
  assert.deepEqual(GT, T);
  for (const ty of R.AL_TYPES) assert.deepEqual(Object.keys(T[ty]).sort(), ['d', 'g', 'ld', 'o', 'p', 's', 'w', 'x'], ty);
  /* the Diplomatic Officer (Diplomatic Relations, 10 December 2026) */
  assert.deepEqual(R.AL_TYPES.map(ty => T[ty].d), ['Legate', 'Consul', 'Emissary', 'Attaché']);
  assert.equal(T.def.p, 'Quartermaster'); assert.equal(T.trade.x, 'Customs Master'); assert.equal(T.culture.x, 'Master of Revels'); assert.equal(T.research.s, 'Vice-Chancellor');
  /* the game's alDutyRoles is the server's dutyRoles: the type office holds its type's duty (and pins) only */
  const dutyRoles = (ty, duty) => (R.AL_DUTY[duty] || []).filter(k => k !== 'x' || duty === 'pin' || R.AL_TY_DUTY[ty] === duty);
  assert.match(srv, /return \(AL_DUTY\[duty\] \|\| \[\]\)\.filter\(k => k !== 'x' \|\| duty === 'pin' \|\| AL_TY_DUTY\[ty\] === duty\);/);
  assert.match(html, /return \(AL_RULES\.duty\[duty\]\|\|\[\]\)\.filter\(k=>k!=='x'\|\|duty==='pin'\|\|AL_RULES\.tyDuty\[ty\]===duty\);/);
  assert.deepEqual(dutyRoles('def', 'plan'), ['s', 'x']); assert.deepEqual(dutyRoles('trade', 'plan'), ['s']);
  assert.deepEqual(dutyRoles('research', 'study'), ['s', 'x', 'o']); assert.deepEqual(dutyRoles('def', 'study'), ['s', 'o']);
  assert.deepEqual(dutyRoles('culture', 'purse'), ['s', 'p']); assert.deepEqual(dutyRoles('trade', 'pin'), ['s', 'x']);
  /* the leader's title rises with the alliance */
  assert.match(html, /return l>=10\?'High '\+T:l>=5\?'Grand '\+T:T;/);
  /* no officer is made any more: the leader gives an office, and the game no longer asks for 'o' */
  assert.match(srv, /if \(d\.r === 'o'\) refuse\('al_office'/);
  assert.doesNotMatch(html, /data-r="o"/);
  assert.match(html, /data-al-office="\$\{eid\}"/);
  /* every role check the game made on officers now names a duty */
  assert.equal((html.match(/alCan\(/g) || []).length, 1, 'only its definition is left');
});

test('alliance roles: a grant is a sealed Alliance Supply Cache, and the game reads one of up to 1,200 materials', () => {
  const srv = fs.readFileSync(new URL('../functions/alliances.js', import.meta.url), 'utf8');
  assert.match(srv, /tx\.create\(db\.doc\('supply\/' \+ aid \+ '_' \+ id\), \{ f: aid,/);
  assert.match(html, /const SC_AL_MAX=1200;/);
  assert.match(html, /r:scContents\(d\.r,al\?SC_AL_MAX:0\)\|\|\{\}/);
  assert.match(html, /const r=scContents\(p\.r,p\.al\?SC_AL_MAX:0\)\|\|\{\}/);
  /* a tithe's pledges are marked, kept by the record's norm, and not counted as gifts */
  assert.match(html, /add\.push\(\{t:now,k,q,a:T\.a,ti:1\}\)/);
  assert.match(html, /\.map\(e=>\(\{t:e\.t,k:e\.k,q:e\.q,a:e\.a,\.\.\.\(e\.ti\?\{ti:1\}:\{\}\)\}\)\)/);
  assert.match(html, /const pledges=arr\(rec\.alp\)\.filter\(p=>p&&!p\.ti&&inWin\(p\.t,REP_WIN\)\)\.length;/);
});
