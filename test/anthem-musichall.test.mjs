// Music hall (14 December 2026), the Anthem Studio's style for finishing the citizens' story Letters from Willow Street:
// the composer (src/anthem.js), the game (game/parts/js/1140-canals.js, "the Anthem Studio") and the server
// (functions/anthem-rules.js) know it, last in their lists that day; every table with an entry per style has one; it composes as
// a music-hall singalong (the piano's oom-pah, a bass on one and three, a light kit with a woodblock, the band singing
// the refrains), on the beat at its tempo; and the Studio keeps it closed until the story is finished.
// Run with: node --test test/anthem-musichall.test.mjs
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AN as SV, anNorm, anNeed, anPremium, anSettle } from '../functions/anthem-rules.js';
import { gameSource } from '../game/source.mjs';

const E = createRequire(import.meta.url)('../src/anthem.js');
const src = gameSource();
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const J = x => JSON.parse(JSON.stringify(x));
const fp = a => createHash('sha256').update(JSON.stringify(a.tracks)).digest('hex').slice(0, 16);
const MH = 'musichall';
/* the style's own band at its own tempo, and a minor one in a minute with the military drums */
const rec = { s: 91, v: 2, st: MH, mo: 'playful', k: 0, sc: 'major', bpm: 120, du: 30, ins: ['piano', 'trumpet', 'flute', 'choir', 'bassgtr', 'kit'] };
const recMin = { s: 92, v: 2, st: MH, mo: 'nostalgic', k: 9, sc: 'minor', bpm: 116, du: 60, ins: ['piano', 'brass', 'flute', 'choir', 'drums'] };
/* the styles before it, in their order: none of them moves */
const BEFORE = ['orchestral', 'march', 'royal', 'medieval', 'folk', 'revolutionary', 'classical', 'modern', 'chorale', 'fanfare', 'waltz', 'rock', 'kpop', 'cyberpunk',
  'baroque', 'shanty', 'lullaby', 'opera', 'bigband', 'tango', 'mariachi', 'samba', 'reggae', 'reel', 'gospel', 'chiptune', 'epic', 'space'];

/* the Studio's rules, cut from the game's source, over stubs (wsAct3Done is Letters from Willow Street's, set per test) */
function game() {
  const ctx = vm.createContext({ DAY: 864e5, OBS: null, S: { nation: null }, NORM_HOOKS: [], console, window: {}, document: {},
    clone: o => JSON.parse(JSON.stringify(o)), shopMember: () => false, anRand: () => 4242, anTitleIdea: () => 'Hymn',
    esc: s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), CZ_LOCK: '<i class="lock"></i>', list: L => L.join(', '),
    saveSoon: () => {}, sdrDrop: () => {}, sfx: () => {}, anPaint: () => {}, toasts: [] });
  ctx.toast = m => ctx.toasts.push(m);
  ctx.commit = n => { ctx.S.nation = n; };
  vm.runInContext([
    cut('const AN_ID=', '\n/* the Studio is open to a nation').replace(/^const /gm, 'var '),
    cut('function anOpen(n){', '\n/* ── the composer:').replace(/^const /gm, 'var '),
    cut('const anWork=', '\nfunction anFrom(').replace(/^const /gm, 'var '),
    cut('function anSeg(', '\n/* the band the style suggests'),
    cut('function anRandAll(', '\nfunction anRetire('),
    'var AN={d:null,slot:-1,hist:[],fut:[],ask:"",src:""};',
  ].join('\n'), ctx);
  return ctx;
}
const G = game();

test('Music hall comes after every older style in the composer, the game and the server: free, of version 2, nothing before it moved', () => {
  assert.equal(E.STYLES[BEFORE.length], MH); assert.deepEqual(E.STYLES.slice(0, BEFORE.length), BEFORE, 'every older style keeps its index');
  assert.deepEqual(J(G.AN_STY), E.STYLES, 'the game'); assert.deepEqual(SV.STYLES, E.STYLES, 'the server');
  assert.equal(E.NAMES[MH], 'Music hall'); assert.equal(G.AN_NM[MH], 'Music hall');
  /* version 2, as every style from the third edition on: an older page keeps it as it came */
  assert.ok(E.V2_STY.includes(MH) && J(G.AN_V2.st).includes(MH));
  assert.equal(E.need({ ...rec, v: 1 }), 2); assert.equal(G.anClean({ ...rec, v: 1 }).v, 2, 'the game reads it as version 2');
  assert.ok(anNorm(rec)); assert.equal(anNeed(anNorm(rec)), 2); assert.equal(anNorm({ ...rec, v: 1 }), null, 'saved as version 1: not a recipe the server takes');
  /* free: never the Club's (the story opens it, which is the game's to show) */
  assert.ok(!E.CLUB_STYLES.includes(MH) && !G.AN_STY_C.includes(MH)); assert.ok(!anPremium(anNorm(rec)));
  assert.deepEqual(J(G.anClubBits(rec)), []);
  const n = { anth: { ...rec, nm: 'Down Willow Street' } };
  assert.equal(anSettle(n, {}, 5000), 'stamped'); assert.equal(n.anth.st, MH);
});

test('every table with an entry per style has one for Music hall, with sensible values', () => {
  /* the composer's tables (names, styles, chords, rhythms, drums, kit grooves) and the game's (names, lines, tempos,
     bands): each that has the Tango and Space ambient has Music hall */
  const tables = (o, name) => Object.entries(o).filter(([, v]) => v && typeof v === 'object' && !Array.isArray(v) && ('tango' in v || 'space' in v)).map(([k, v]) => [name + '.' + k, v]);
  const T = [...tables(E, 'composer'), ...tables(G, 'game')];
  assert.ok(T.length >= 10, T.map(t => t[0]).join());
  for (const [k, v] of T) assert.ok(MH in v, `${k} has Music hall`);
  for (const k of ['NAMES', '_ST', '_YPROG', '_RH', '_DR', '_KIT']) assert.ok(T.some(t => t[0] === 'composer.' + k), k);
  for (const k of ['AN_NM', 'AN_STY_SUB', 'AN_BPM', 'AN_BAND']) assert.ok(T.some(t => t[0] === 'game.' + k), k);
  /* the style: four beats, straight, its own chords, rhythms, drums and kit groove */
  const S = E._ST[MH];
  assert.equal(S.bpb, 4); assert.equal(S.sub, 2); assert.equal(S.yp, 1); assert.ok(!S.xp);
  assert.equal(S.rh, MH); assert.equal(S.dr, MH); assert.equal(S.kt, MH); assert.ok(E._RH[S.rh] && E._DR[S.dr] && E._KIT[S.kt] && E._YPROG[MH]);
  assert.equal(S.bass[0], 'bassgtr', 'a bass guitar takes the bass, as everywhere');
  assert.deepEqual(S.lead.slice(0, 3), ['trumpet', 'brass', 'flute'], 'a cornet’s tune');
  for (const i of E.INSTS.filter(i => !E.PERC.includes(i))) assert.ok(S.lead.includes(i), `any instrument may lead: ${i}`);
  assert.equal(S.acc.piano, 'oompah'); assert.equal(S.acc.flute, 'counter'); assert.equal(S.acc.brass, 'stab'); assert.equal(S.ob, 1);
  assert.ok(S.sing.includes('choir'));
  /* every progression four bars of chords the composer has, A and B ending on the dominant, the rest on the tonic; a
     secondary dominant or two among them */
  const P = E._YPROG[MH], used = new Set();
  for (const k of ['A', 'C', 'B', 'R', 'E2', 'E3']) {
    assert.ok(P[k].length >= 2, k);
    for (const [str, w, tag] of P[k]) {
      const bars = str.split(' '), last = bars[bars.length - 1].split('.').pop();
      assert.equal(bars.length, k === 'E2' ? 2 : k === 'E3' ? 3 : 4, `${k} ${str}`); assert.ok(w > 0); assert.equal(tag, MH);
      for (const b of bars) for (const c of b.split('.')) { assert.ok(E._CH[c], c); used.add(c); }
      assert.ok(k === 'A' || k === 'B' ? ['V', 'V7'].includes(last) : last === 'I', `${k} ${str} ends where its kind ends`);
    }
  }
  for (const c of ['I7', 'VI7', 'III7', 'VV7']) assert.ok(used.has(c), c + ': a secondary dominant');
  /* the secondary dominants are major chords with a minor seventh, in a major key and a minor one */
  const pcs = (sym, sc) => { const C = E._CH[sym], alt = (sc === 'minor' ? C.m : C.M) || {}, SC = sc === 'minor' ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
    return C.t.map(x => { const d = C.r + x; return ((12 * Math.floor(d / 7) + SC[d % 7] + (alt[d % 7] || 0)) % 12 + 12) % 12; }); };
  for (const sc of ['major', 'minor']) for (const c of ['I7', 'VI7', 'III7', 'VV7']) {
    const [r, ...up] = pcs(c, sc); assert.deepEqual(up.map(p => (p - r + 12) % 12), [4, 7, 10], `${c} in ${sc}: a dominant seventh`);
  }
  assert.deepEqual(pcs('VI7', 'major'), [9, 1, 4, 7], 'A7 in C'); assert.deepEqual(pcs('VV7', 'major'), [2, 6, 9, 0], 'D7 in C');
  /* each rhythm fills its bar of four */
  const rh = E._RH[S.rh];
  for (const kind of ['m', 'f', 'h', 'e']) for (const r of rh[kind]) assert.equal(E._rhTicks(r, rh.u).reduce((a, b) => a + b, 0), 4 * E.TPB, `${kind} ${r}`);
  assert.ok(rh.m.some(r => r.includes('3 1')), 'dotted skips');
  /* the drums' and the kit's lanes are all ones they have a sound for; the woodblock is the kit's */
  for (const pat of [E._DR[MH], E._KIT[MH]]) for (const k of ['g1', 'g2', 'f']) for (const [L, str] of Object.entries(pat[k])) assert.equal(str.replace(/ /g, '').length, 16, `${k} ${L}`);
  assert.ok(Object.values(E._KIT[MH].g2).length && 'W' in E._KIT[MH].g2, 'a woodblock in the full groove');
  assert.ok(!Object.values(E._DR[MH]).some(p => p && typeof p === 'object' && 'W' in p), 'the military drums have no woodblock');
  /* the game: its line, a tempo of a singalong, its own group, marked New, a band with a tune and nothing of the Club's */
  assert.match(G.AN_STY_SUB[MH], /singalong/); assert.ok(G.AN_BPM[MH] >= 116 && G.AN_BPM[MH] <= 126);
  assert.deepEqual(J(G.AN_STY_G.find(g => g[0] === 'Willow Street')), ['Willow Street', [MH]]);
  assert.equal(G.AN_STY_G.flatMap(g => g[1]).filter(s => s === MH).length, 1, 'in one group, once');
  assert.ok(G.AN_NEW.includes(MH)); if (Date.now() < G.AN_NEW_TO) assert.ok(G.anIsNew(MH));
  assert.deepEqual(J(G.AN_BAND[MH]), ['piano', 'trumpet', 'flute', 'choir', 'bassgtr', 'kit']);
  for (const mem of [true, false]) assert.deepEqual(J(G.anBandOf(MH, mem)), ['piano', 'flute', 'choir', 'bassgtr', 'kit', 'trumpet'], 'in the instruments’ order, none of the Club’s');
  /* the sequencer draws the woodblock in the kit's lane */
  assert.match(cut('function anLane(a,i){', '\n/* ── the melody, note by note'), /76:10\.5,/);
});

test('it composes: the oom-pah, a bass on one and three, the kit’s woodblock and the band singing the refrains, pinned', () => {
  const a = E.compose(rec), b = E.compose(recMin), barT = a.barT, beat = E.TPB;
  /* pinned like every style: a change here changes anthems nations have adopted */
  assert.equal(fp(a), 'c55607c6220ea5f9'); assert.equal(fp(b), '8b1ea5bfb60e5ba0');
  assert.deepEqual(E.compose(J(rec)), a, 'the same recipe, the same notes');
  assert.equal(a.bpb, 4); assert.equal(a.sub, 2); assert.equal(barT, 48);
  assert.deepEqual(J(a.roles), { piano: 'oompah', flute: 'counter', choir: 'pad', bassgtr: 'bass', kit: 'rhythm', trumpet: 'lead' });
  assert.deepEqual(J(b.roles), { brass: 'lead', drums: 'rhythm', piano: 'oompah', flute: 'counter', choir: 'pad' });
  for (const x of [a, b]) {
    for (const [i, tr] of Object.entries(x.tracks)) {
      assert.ok(tr.length > 4, `${i} plays`);
      for (const n of tr) assert.ok(n[0] >= 0 && n[1] > 0 && n[0] + n[1] <= x.endT + 1 && (PERC(i) || (n[2] >= 24 && n[2] <= 108)), `${i}: a note inside the anthem`);
    }
    assert.ok(Object.values(x.tracks).flat().some(n => n[0] + n[1] >= x.endT - 1), 'it ends on the held last chord');
  }
  assert.ok(a.sec > 27 && a.sec < 34, `about thirty seconds (${a.sec.toFixed(1)})`); assert.ok(b.sec > 55 && b.sec < 66, `about a minute (${b.sec.toFixed(1)})`);
  /* it is not any other style with the same settings */
  const sig = c => JSON.stringify(E.compose(c).tracks), me = sig(rec);
  for (const st of BEFORE) assert.notEqual(sig({ ...rec, st }), me, `not ${st}`);
  /* the chords: secondary dominants are heard */
  assert.ok([a, b].flatMap(x => x.chords.map(c => c.s)).some(s => ['I7', 'VI7', 'III7', 'VV7'].includes(s)), 'a secondary dominant');
  /* the piano's oom-pah: a single bass note on one and three (the root, then the fifth), a chord on two and four */
  const on = new Map();
  for (const n of a.tracks.piano) if (n[0] < a.finT) { if (!on.has(n[0])) on.set(n[0], []); on.get(n[0]).push(n[2]); }
  assert.ok(on.size > 40);
  for (const [t, ms] of on) {
    assert.equal(t % beat, 0, `the piano on the beat (${t})`);
    if (t % (2 * beat) === 0) assert.equal(ms.length, 1, `oom: one bass note at ${t}`); else assert.equal(ms.length, 3, `pah: a chord at ${t}`);
  }
  for (let bar = 0; bar < a.bars - 1; bar++) {
    const t0 = bar * barT, one = on.get(t0), three = on.get(t0 + 2 * beat), two = on.get(t0 + beat), four = on.get(t0 + 3 * beat);
    assert.ok(one && three && two && four, `bar ${bar}: oom, pah, oom, pah`);
    assert.ok(one[0] < Math.min(...two) && three[0] < Math.min(...four), `bar ${bar}: the oom below the pah`);
    const ch = a.chords.filter(c => c.t >= t0 && c.t < t0 + barT);
    if (ch.length === 1) assert.notEqual(three[0], one[0], `bar ${bar}: the fifth on three`);
  }
  /* the bass guitar on one and three; the woodblock and the kick of the kit, a light snare on two and four */
  assert.ok(a.tracks.bassgtr.filter(n => n[0] < a.finT).every(n => n[0] % (2 * beat) === 0), 'the bass on one and three');
  const kit = a.tracks.kit.filter(n => n[0] < a.finT), lastOf = new Set();
  for (const s of a.secs) if (s.k !== 'coda') lastOf.add(s.k === 'intro' ? s.b1 - 1 : s.b0 + 3);
  assert.ok(kit.filter(n => n[2] === 35).every(n => n[0] % (2 * beat) === 0), 'the kick on one and three');
  assert.ok(kit.filter(n => (n[2] === 38 || n[2] === 37) && !lastOf.has(Math.floor(n[0] / barT))).every(n => n[0] % (2 * beat) === beat), 'a light snare on two and four, but in the fills');
  assert.ok(kit.some(n => n[2] === 37) && kit.some(n => n[2] === 38), 'a brush’s tap in the verse, the snare in the refrain');
  const wb = kit.filter(n => n[2] === 76);
  assert.ok(wb.length >= 8 && wb.filter(n => !lastOf.has(Math.floor(n[0] / barT))).every(n => n[0] % beat === beat / 2), 'the woodblock’s clip-clop on the off-beats');
  /* the singalong: in every refrain the choir sings each note of the tune (with the melody's pitch); in the verses it holds chords */
  for (const [x, also] of [[a, []], [b, []], [E.compose({ ...rec, du: 60, ins: [...rec.ins, 'brass'] }), ['brass']]]) {
    /* (the part's last beat left out: an upbeat there is the next part's) */
    const mel = x.mel, sings = (i, s) => { const S0 = s.b0 * x.barT, S1 = s.b1 * x.barT - beat, M = mel.filter(n => n[0] >= S0 && n[0] < S1);
      return M.length && M.every(n => x.tracks[i].some(c => c[0] === n[0] && c[4] === 0 && (c[2] - n[2]) % 12 === 0)); };
    const refrains = x.secs.filter(s => s.k === 'C' || s.k === 'R'), verses = x.secs.filter(s => s.k === 'A' || s.k === 'B');
    assert.ok(refrains.length && verses.length);
    for (const i of ['choir', ...also]) {
      for (const s of refrains) assert.ok(sings(i, s), `the ${i} sings the ${s.k} at bar ${s.b0}`);
      for (const s of verses) assert.ok(!sings(i, s), `the ${i} leaves the tune of the ${s.k} at bar ${s.b0} to the lead`);
      /* never twice on one note */
      const seen = new Set(); for (const c of x.tracks[i]) if (c[4] === 0) { const k = c[0] + ':' + c[2]; assert.ok(!seen.has(k), `${i}: ${k} once`); seen.add(k); }
    }
  }
  /* in each time signature too */
  for (const ts of E.METRES) { const c = E.compose({ ...rec, ts }); assert.ok(c && c.ts === ts && c.tracks.piano.length > 10, ts); }
});

function PERC(i) { return E.PERC.includes(i); }

test('on the beat at its tempo: every note of the event stream falls on the grid of sixteenths, the oom on one and three', () => {
  for (const c of [rec, { ...rec, bpm: 126, s: 5 }, { ...recMin, bpm: 116 }]) {
    const a = E.compose(c), ev = E.events(a), beatS = 60 / c.bpm, grid = beatS / 4, slow = E.secAt(a, a.rit.t0);
    const before = ev.filter(e => e.s < slow - .01);
    assert.ok(before.length > 100);
    /* the composer's human touch is a few milliseconds; nothing is off the grid by more (a roll's strokes, a 4, on
       the thirty-seconds between) */
    for (const e of before) { const g = e.a === 4 ? grid / 2 : grid, d = Math.abs(e.s - Math.round(e.s / g) * g); assert.ok(d < .008, `${e.i} at ${e.s.toFixed(3)} s: on the grid at ${c.bpm} BPM (${d.toFixed(4)})`); }
    /* the piano's oom (one note, low) and the bass on the first and the third beat of the bar */
    const lows = before.filter(e => (e.i === 'piano' && !before.some(f => f !== e && f.i === 'piano' && Math.abs(f.s - e.s) < .02)) || e.i === 'bassgtr');
    assert.ok(lows.length > 10);
    for (const e of lows) { const k = Math.round(e.s / beatS); assert.ok(Math.abs(e.s - k * beatS) < .02 && k % 2 === 0, `${e.i} on one or three (${e.s.toFixed(3)} s)`); }
    /* bars of four beats at the tempo asked for */
    assert.ok(Math.abs(E.secAt(a, a.barT) - 4 * beatS) < 1e-9);
  }
});

test('closed until Letters from Willow Street is finished: locked in the Studio, never saved, adopted or drawn at random; anyone may listen', () => {
  const MSG = 'Music hall opens when you finish Letters from Willow Street';
  const done = { name: 'Willowby', ws3: true }, notYet = { name: 'Elsewhere', ws3: false };
  /* without the story's code (an older build, a test): closed */
  delete G.wsAct3Done;
  assert.equal(G.anCvWhy(MH, done), MSG);
  G.wsAct3Done = n => !!n.ws3;
  assert.equal(G.anCvWhy(MH, notYet), MSG); assert.equal(G.anCvWhy(MH, done), '');
  G.S.nation = done; assert.equal(G.anCvWhy(MH), '', 'the playing nation by default'); G.S.nation = notYet; assert.equal(G.anCvWhy(MH), MSG);
  G.S.nation = null; assert.equal(G.anCvWhy(MH), MSG, 'no nation: closed');
  G.wsAct3Done = () => { throw new Error('x'); }; assert.equal(G.anCvWhy(MH, done), MSG, 'a failure: closed');
  G.wsAct3Done = n => !!n.ws3;
  /* nothing else moved: the other styles open, the Conservatory's still closed without one */
  for (const st of BEFORE.filter(s => !G.AN_CV.includes(s))) assert.equal(G.anCvWhy(st, done), '', st);
  assert.equal(G.anCvWhy('baroque', done), 'Baroque opens with a Conservatory');

  /* the Studio's buttons: locked, with the reason in its title, until it opens */
  const btn = () => { const h = G.anSeg('st', G.AN_STY, 'orchestral', G.AN_STY_C, 'Musical style', G.AN_STY_G); const m = h.match(/<button[^>]*data-v="musichall"[^>]*>.*?<\/button>/); assert.ok(m, 'a button'); return { h, b: m[0] }; };
  G.S.nation = notYet;
  let { h, b } = btn();
  assert.match(b, /class="an-opt lk"/); assert.ok(b.includes(`title="${G.AN_STY_SUB[MH]}. ${MSG}."`), b); assert.match(b, /class="an-cl an-cv" title="Music hall opens when you finish Letters from Willow Street"/);
  assert.ok(h.indexOf('>Willow Street<') < h.indexOf('data-v="musichall"') && h.indexOf('>Conservatory<') < h.indexOf('>Willow Street<'), 'in its own group, after the Conservatory');
  G.S.nation = done; ({ b } = btn());
  assert.ok(!/ lk/.test(b) && !/an-cv/.test(b), 'open: no lock');

  /* Randomise all draws only open styles: never Music hall before, now and then after */
  const draws = nat => { G.S.nation = nat; const seen = new Set(); for (let k = 0; k < 600; k++) { const d = {}; G.anRandAll(d, nat); seen.add(d.st); } return seen; };
  assert.ok(!draws(notYet).has(MH), 'Surprise me never picks it while it is closed');
  const after = draws(done); assert.ok(after.has(MH), 'and picks it once open');
  for (const st of after) assert.equal(G.anCvWhy(st, done), '', st + ': open');

  /* save and adopt: refused while closed, unless it is the anthem adopted already; adopted once open */
  const work = { ...rec, nm: 'Down Willow Street', ly: '' };
  const tryIt = (nat, f) => { G.toasts.length = 0; G.S.nation = J(nat); G.AN.d = J(work); G.AN.slot = -1; G[f](); return G.S.nation; };
  let n = tryIt(notYet, 'anAdopt');
  assert.ok(!n.anth && G.toasts.at(-1) === MSG + '.', 'not adopted, and told why');
  n = tryIt(notYet, 'anSaveDraft');
  assert.ok(!n.anthD && G.toasts.at(-1) === MSG + '.', 'not saved as a draft');
  n = tryIt({ ...notYet, anth: { ...rec, nm: 'Down Willow Street', at: 5 } }, 'anSaveDraft');
  assert.equal(n.anthD && n.anthD.length, 1, 'the anthem adopted already may be kept as a draft');
  n = tryIt(done, 'anAdopt');
  assert.equal(n.anth && n.anth.st, MH, 'open: adopted'); assert.equal(n.anth.v, 2);
  n = tryIt(done, 'anSaveDraft'); assert.equal(n.anthD[0].st, MH);

  /* anyone may listen: another nation's Music hall anthem is read, cleaned and kept like any other */
  const other = { name: 'Willowby', anth: { ...rec, nm: 'Down Willow Street', at: 7 } };
  G.S.nation = notYet;
  assert.equal(G.anOf(other).st, MH);
  const m = {}; for (const hk of G.NORM_HOOKS) hk(m, other); assert.equal(m.anth.st, MH); assert.equal(m.anth.at, 7);
  assert.ok(G.anWork(other.anth), 'and composed for its listeners');
});
