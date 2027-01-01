// The Anthem Studio (5 Dec 2026): the composer (src/anthem.js), the game's rules for a saved anthem (game/edictum.html,
// "the Anthem Studio"), the server's (functions/anthem-rules.js), and where the build and the save put them.
// Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AN, anNorm, anSettle, anNeedsClub, anPremium, anMusic, anNeed } from '../functions/anthem-rules.js';
import { gameSource } from '../game/source.mjs';

const E = createRequire(import.meta.url)('../src/anthem.js');
const src = gameSource();
const shim = readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8');
const build = readFileSync(new URL('../build.py', import.meta.url), 'utf8');
const civic = readFileSync(new URL('../functions/civic.js', import.meta.url), 'utf8');
const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const DAY = 864e5;
const base = { s: 829104, v: 1, st: 'orchestral', mo: 'triumphant', k: 2, sc: 'major', bpm: 96, du: 30, ins: ['brass', 'strings', 'drums', 'piano'] };
const fp = a => createHash('sha256').update(JSON.stringify(a.tracks)).digest('hex').slice(0, 16);

/* the game's rules for an anthem, cut from its source, over stubs */
const ctx = vm.createContext({ DAY, OBS: null, EDICT_KEEP: 10, S: { nation: null }, NORM_HOOKS: [], ADME_EXTRA: {}, console, window: {}, document: {},
  clone: o => JSON.parse(JSON.stringify(o)), shopMember: () => false, awayOn: () => false,
  decisions: n => n.dec != null ? n.dec : (n.answered || []).filter(a => a.o >= 0).length, deskN: l => (l || []).length,
  anRand: () => 4242, anTitleIdea: () => 'Hymn', pol: n => n.pol || {}, applyEffects: (n, e) => { n.got = e; } });
vm.runInContext([
  cut('const AN_ID=', '\n/* the Studio is open to a nation').replace(/^const /gm, 'var '),
  cut('function anOpen(n){', '\n/* ── the composer:'),
  cut('function anFresh(n){', '\nconst anWork='),
  cut('function anDue(n,now){', '\nsyncInbox=(f=>'),
  cut('const AN_ISSUES=[', '\nfunction anDue(').replace(/^const /gm, 'var '),
  cut("applyEffects=(f=>function(n,e){\n  if(!(e&&typeof e==='object'&&'an' in e))", '\n/* the answer given'),
].join('\n'), ctx);
const G = ctx, J = x => JSON.parse(JSON.stringify(x));
const norm = d => { const n = {}; for (const h of G.NORM_HOOKS) h(n, d); return n; };

test('the same recipe gives the same notes, and the composer keeps its anthems', () => {
  assert.deepEqual(E.compose(base), E.compose(JSON.parse(JSON.stringify(base))));
  /* fingerprints of composer version 1: a change here changes every nation's adopted anthem. A composer that writes
     differently is a new version (COMPOSERS[2]), never an edit of this one */
  assert.equal(fp(E.compose(base)), 'bd2f35b48d7cf6b2');
  assert.equal(fp(E.compose({ s: 7, v: 1, st: 'medieval', mo: 'mysterious', k: 9, sc: 'minor', bpm: 84, du: 45, ins: ['flute', 'harp', 'organ', 'choir', 'drums'] })), 'cfdfc1493748b048');
  assert.equal(fp(E.compose({ s: 2147483647, v: 1, st: 'waltz', mo: 'imperial', k: 10, sc: 'major', bpm: 150, du: 60, ins: ['horns', 'bells', 'glock', 'timpani', 'strings'] })), 'd068ab25b8c346a8');
});

test('no choice of the composer hangs on a browser’s own exp or sin', () => {
  const code = readFileSync(new URL('../src/anthem.js', import.meta.url), 'utf8'), body = code.slice(code.indexOf('function compose1('), code.indexOf('const COMPOSERS='));
  assert.ok(!/Math\.(exp|sin|cos|tan|pow|log|atan|cbrt|hypot)\b|Math\.random/.test(body), 'compose1 uses only + − × ÷ and exact functions');
  for (let x = -39; x <= 0; x += 0.37) assert.ok(Math.abs(E._pexp(x) - Math.exp(x)) <= 1e-12 * Math.exp(x) + 1e-300);
  for (let x = -40; x < 40; x += 0.53) assert.ok(Math.abs(E._psin(x) - Math.sin(x)) < 1e-8);
});

test('every setting changes the music', () => {
  const sig = c => JSON.stringify(E.compose(c).tracks) + E.compose(c).sec, b = sig(base);
  for (const [k, v] of [['s', 829105], ['st', 'folk'], ['mo', 'solemn'], ['k', 5], ['sc', 'minor'], ['bpm', 130], ['du', 15], ['ins', ['brass', 'strings', 'piano']]])
    assert.notEqual(sig({ ...base, [k]: v }), b, `${k} changes the arrangement`);
  /* the instruments chosen are the ones that play */
  const a = E.compose({ ...base, ins: ['organ', 'choir', 'timpani'] });
  assert.deepEqual(Object.keys(a.tracks).sort(), ['choir', 'organ', 'timpani']);
});

test('every style, atmosphere and length composes, and ends on a held chord', () => {
  for (const st of E.STYLES) for (const du of E.DURS) for (const mo of [E.MOODS[(st.length + du) % 8]]) {
    const a = E.compose({ ...base, st, du, mo, s: 1000 + du });
    assert.ok(a && a.bars >= 4, `${st} ${du}`);
    for (const [i, tr] of Object.entries(a.tracks)) for (const x of tr) {
      assert.ok(x[0] >= 0 && x[1] > 0 && x[0] + x[1] <= a.endT + 1, `${st} ${du} ${i}: a note inside the anthem`);
      assert.ok(i === 'drums' || (x[2] >= 24 && x[2] <= 108), `${st} ${i}: a pitch that can be played (${x[2]})`);
    }
    /* the length asked for, give or take the slowest tempos' four bars at the least */
    assert.ok(a.sec > du * 0.8 && a.sec < Math.max(du * 1.35, du + 12), `${st} ${du}: ${a.sec.toFixed(1)} s`);
    const last = Object.values(a.tracks).flat().reduce((m, x) => Math.max(m, x[0] + x[1]), 0);
    assert.ok(last >= a.finT, `${st} ${du}: the music reaches its last chord`);
  }
});

test('the composer refuses what is not a recipe', () => {
  assert.ok(E.norm(base));
  for (const bad of [{ bpm: 59 }, { bpm: 161 }, { du: 20 }, { k: 12 }, { sc: 'dorian' }, { st: 'jazz' }, { mo: 'angry' }, { s: 0 }, { s: 2 ** 31 }, { ins: ['drums'] }, { ins: ['drums', 'timpani'] }, { ins: [] }])
    assert.equal(E.norm({ ...base, ...bad }), null, JSON.stringify(bad));
  assert.equal(E.compose({ ...base, ins: ['kazoo'] }), null);
});

test('the game, the server and the composer know the same choices', () => {
  assert.deepEqual(J(G.AN_STY), E.STYLES); assert.deepEqual(J(G.AN_STY_C), E.CLUB_STYLES); assert.deepEqual(J(G.AN_MOOD), E.MOODS);
  assert.deepEqual(J(G.AN_INS), E.INSTS); assert.deepEqual(J(G.AN_INS_C), E.CLUB_INSTS); assert.deepEqual(J(G.AN_PERC), E.PERC);
  assert.deepEqual(J(G.AN_DUR), E.DURS); assert.deepEqual(J(G.AN_DUR_C), E.CLUB_DURS); assert.equal(G.AN_VER, E.VERSION);
  assert.deepEqual(AN.STYLES, E.STYLES); assert.deepEqual(AN.CLUB_STYLES, E.CLUB_STYLES); assert.deepEqual(AN.MOODS, E.MOODS);
  assert.deepEqual(AN.INSTS, E.INSTS); assert.deepEqual(AN.CLUB_INSTS, E.CLUB_INSTS); assert.deepEqual(AN.DURS, E.DURS); assert.equal(AN.VERSION, E.VERSION);
  for (const k of [...E.STYLES, ...E.MOODS, ...E.INSTS]) assert.equal(G.AN_NM[k], E.NAMES[k], k);
  /* the free studio: the spec's eight styles and eight instruments, then rock, K-pop and cyberpunk with a rock band and a synth,
     the Conservatory's six, the third edition's eight styles and thirteen instruments, and Music hall (Letters from
     Willow Street's, test/anthem-musichall.test.mjs), and Skald's Hall and Roller Rink (the Saga and the Retro Pack's, test/saga-pack.test.mjs, test/retro-pack.test.mjs); 15, 30 and 45 seconds */
  assert.deepEqual(E.STYLES.filter(s => !E.CLUB_STYLES.includes(s)), ['orchestral', 'march', 'royal', 'medieval', 'folk', 'revolutionary', 'classical', 'modern', 'rock', 'kpop', 'cyberpunk',
    'baroque', 'shanty', 'lullaby', 'opera', 'bigband', 'tango', 'mariachi', 'samba', 'reggae', 'reel', 'gospel', 'chiptune', 'epic', 'space', 'musichall', 'skald', 'rink', 'macabre', 'matsuri', 'tablemusic', 'galop']);
  assert.deepEqual(E.INSTS.filter(s => !E.CLUB_INSTS.includes(s)), ['brass', 'strings', 'drums', 'piano', 'organ', 'flute', 'harp', 'choir', 'guitar', 'bassgtr', 'kit', 'synth',
    'trumpet', 'sax', 'harpsi', 'marimba', 'steeldr', 'banjo', 'mandolin', 'sitar', 'koto', 'panflute', 'taiko', 'claps', 'chip']);
  assert.deepEqual(E.DURS.filter(d => !E.CLUB_DURS.includes(d)), [15, 30, 45], 'up to 45 seconds for everyone'); assert.deepEqual(E.CLUB_DURS, [60, 75, 90]);
  assert.deepEqual(AN.PERC, E.PERC); assert.deepEqual(J(G.AN_PERC), ['drums', 'timpani', 'kit', 'taiko', 'claps']);
  assert.deepEqual(AN.CLUB_DURS, E.CLUB_DURS);
  /* the third edition: time signatures, the parts, the mix, and what makes a recipe version 2 */
  assert.deepEqual(J(G.AN_TS), E.METRES); assert.deepEqual(AN.METRES, E.METRES); assert.deepEqual(E.METRES, ['6/8', '5/4', '7/8']);
  assert.deepEqual(J(G.AN_FM), E.FM_KEYS); assert.deepEqual(AN.FM_KEYS, E.FM_KEYS); assert.equal(G.AN_FM_MAX, E.FM_MAX); assert.equal(AN.FM_MAX, E.FM_MAX);
  assert.deepEqual(J(G.AN_SX), E.SX_KEYS); assert.deepEqual(AN.SX_KEYS, E.SX_KEYS); assert.equal(G.AN_MX_LV, E.MX_LV); assert.equal(AN.MX_LV, E.MX_LV);
  assert.deepEqual(J(G.AN_V2), { st: E.V2_STY, mo: E.V2_MOOD, ins: E.V2_INS, du: E.V2_DURS });
  assert.deepEqual(E.V2_STY, E.STYLES.slice(20)); assert.deepEqual(E.V2_MOOD, E.MOODS.slice(10)); assert.deepEqual(E.V2_INS, E.INSTS.slice(20)); assert.deepEqual(E.V2_DURS, [75, 90]);
  assert.equal(G.AN_MV_MAX, E.MV_MAX); assert.equal(G.AN_MV_STEP, E.MV_STEP); assert.equal(G.AN_MV_T, E.MV_T);
  assert.equal(AN.MV_MAX, E.MV_MAX); assert.equal(AN.MV_STEP, E.MV_STEP); assert.equal(AN.MV_T, E.MV_T);
});

test('the newer styles, atmospheres and instruments, each playing as its kind', () => {
  /* pinned like the first ones: a change here changes anthems nations have adopted */
  const rock = { s: 61, v: 1, st: 'rock', mo: 'energetic', k: 4, sc: 'minor', bpm: 120, du: 30, ins: ['brass', 'guitar', 'bassgtr', 'kit'] };
  const kpop = { s: 62, v: 1, st: 'kpop', mo: 'triumphant', k: 1, sc: 'major', bpm: 124, du: 45, ins: ['piano', 'synth', 'bassgtr', 'kit', 'synpad', 'epiano'] };
  const cyb = { s: 63, v: 1, st: 'cyberpunk', mo: 'dark', k: 9, sc: 'minor', bpm: 108, du: 60, ins: ['guitar', 'synth', 'bassgtr', 'kit', 'synpad'] };
  const folk = { s: 64, v: 1, st: 'folk', mo: 'peaceful', k: 7, sc: 'major', bpm: 96, du: 30, ins: ['flute', 'accord', 'pipes', 'drums'] };
  assert.equal(fp(E.compose(rock)), '8f1b75db59809b66'); assert.equal(fp(E.compose(kpop)), '1cf264475819b732');
  assert.equal(fp(E.compose(cyb)), 'aa2ef2f5f720b317'); assert.equal(fp(E.compose(folk)), '587e230df1ee3a16');
  const r = E.compose(rock), c = E.compose(cyb), f = E.compose(folk);
  /* rock: the brass sings over the guitar's power chords, which chug (2) in a verse and ring (1) in a chorus */
  assert.deepEqual(J(r.roles), { brass: 'lead', guitar: 'power', bassgtr: 'bass', kit: 'rhythm' });
  assert.ok(r.tracks.guitar.some(x => x[4] === 2) && r.tracks.guitar.some(x => x[4] === 1));
  assert.ok([35, 38, 42].every(k => r.tracks.kit.some(x => x[2] === k)), 'kick, snare and hi-hat');
  /* cyberpunk: the guitar over the synth's sixteenths and a bass leaping its octave */
  assert.equal(c.lead, 'guitar'); assert.equal(c.roles.synth, 'arp');
  const sy = c.tracks.synth, gaps = new Set(sy.slice(10, 80).map((x, i, A) => i ? x[0] - A[i - 1][0] : 3));
  assert.ok(gaps.has(3), 'sixteenth notes');
  assert.ok(c.tracks.bassgtr.some((x, i, A) => i && x[2] - A[i - 1][2] === 12), 'an octave bass');
  /* bagpipes drone under a folk tune, the accordion's oom-pah */
  assert.equal(f.roles.pipes, 'drone'); assert.equal(f.roles.accord, 'oompah');
  /* a newer instrument alone carries an anthem; the drum kit alone does not */
  for (const i of ['guitar', 'bassgtr', 'synth', 'synpad', 'epiano', 'pipes', 'accord']) assert.ok(E.compose({ ...base, ins: [i] }), i);
  assert.equal(E.norm({ ...base, ins: ['kit'] }), null); assert.equal(anNorm({ ...base, ins: ['kit', 'drums'] }), null);
  /* the newer styles' chords are theirs alone, each older style has a groove for the kit, and every voice has a sound */
  for (const st of ['rock', 'kpop', 'cyberpunk']) assert.equal(E._ST[st].xp, 1);
  for (const st of E.STYLES.filter(s => !['rock', 'kpop', 'cyberpunk'].includes(s))) { assert.ok(!E._ST[st].xp, st); assert.ok(E._KIT[E._ST[st].kt], st + ': a groove for the kit'); }
  for (const i of E.INSTS) assert.equal(typeof E._V[i], 'function', i);
});

test('the Conservatory’s six styles: their own chords, metres and grooves, pinned like the rest', () => {
  const CV = ['baroque', 'shanty', 'lullaby', 'opera', 'bigband', 'tango'];
  assert.deepEqual(E.STYLES.slice(14, 20), CV, 'after every older style, before the third edition');
  const R = {
    baroque: [{ s: 71, v: 1, st: 'baroque', mo: 'imperial', k: 2, sc: 'major', bpm: 104, du: 30, ins: ['strings', 'organ', 'flute', 'harp'] }, 'd92cbf73ecb374bd'],
    shanty: [{ s: 72, v: 1, st: 'shanty', mo: 'patriotic', k: 9, sc: 'minor', bpm: 100, du: 30, ins: ['choir', 'accord', 'strings', 'drums'] }, '7053d2ac60b7468e'],
    lullaby: [{ s: 73, v: 1, st: 'lullaby', mo: 'peaceful', k: 5, sc: 'major', bpm: 66, du: 45, ins: ['harp', 'flute', 'glock', 'strings'] }, '00329804fa20d7a0'],
    opera: [{ s: 74, v: 1, st: 'opera', mo: 'heroic', k: 7, sc: 'major', bpm: 80, du: 45, ins: ['choir', 'strings', 'brass', 'harp', 'timpani'] }, 'd7561a1431f1a454'],
    bigband: [{ s: 75, v: 1, st: 'bigband', mo: 'energetic', k: 10, sc: 'major', bpm: 132, du: 30, ins: ['brass', 'horns', 'piano', 'bassgtr', 'kit'] }, '48403bb177cf7bcc'],
    tango: [{ s: 76, v: 1, st: 'tango', mo: 'melancholic', k: 4, sc: 'minor', bpm: 118, du: 60, ins: ['accord', 'strings', 'piano', 'bassgtr'] }, '73c955273b8cef54'],
  };
  for (const st of CV) {
    const S = E._ST[st];
    assert.equal(S.yp, 1, st + ': chords of its own'); assert.ok(!S.xp, st);
    assert.ok(E._KIT[S.kt] && E._DR[S.dr], st + ': drums and a kit groove');
    assert.equal(S.bass[0], 'bassgtr', st + ': a bass guitar takes the bass, as in the older styles');
    for (const i of E.INSTS.slice(0, 20).filter(i => !E.PERC.includes(i))) assert.ok(S.lead.includes(i) && (i === 'glock' || i === 'bells' || i === 'flute' || i === 'pipes' || S.bass.includes(i) || i === 'guitar'), `${st} names ${i}`);
    for (const i of E.V2_INS.filter(i => !E.PERC.includes(i))) assert.ok(S.lead.includes(i), `${st} lets the ${i} lead`);
    /* every progression is four bars, of chords the composer has, A and B ending on the dominant, the rest on the tonic */
    const P = E._YPROG[st];
    for (const k of ['A', 'C', 'B', 'R', 'E2', 'E3']) for (const [str] of P[k]) {
      const bars = str.split(' '), last = bars[bars.length - 1].split('.').pop();
      assert.equal(bars.length, k === 'E2' ? 2 : k === 'E3' ? 3 : 4, `${st} ${k} ${str}`);
      for (const b of bars) for (const c of b.split('.')) assert.ok(E._CH[c], `${st}: ${c}`);
      assert.ok(k === 'A' || k === 'B' ? ['V', 'V7'].includes(last) : last === 'I', `${st} ${k} ${str} ends where its kind ends`);
    }
    /* each bar of each rhythm fills its bar */
    const rh = E._RH[S.rh], barT = S.bpb * E.TPB;
    for (const kind of ['m', 'f', 'h', 'e']) for (const r of rh[kind]) assert.equal(E._rhTicks(r, rh.u).reduce((a, b) => a + b, 0), barT, `${st} ${kind} ${r}`);
    const [cfg, f] = R[st], a = E.compose(cfg);
    assert.equal(fp(a), f, st + ' keeps its notes');
    assert.equal(a.bpb, S.bpb); assert.equal(a.sub, S.sub);
  }
  /* twelve to the bar in the shanty and the big band, three in the lullaby */
  assert.equal(E._ST.shanty.sub, 3); assert.equal(E._ST.bigband.sub, 3); assert.equal(E._ST.lullaby.bpb, 3);
  /* the big band's kit rides a swung cymbal; the tango's bass plays its 3-3-2 */
  const bb = E.compose(R.bigband[0]), tg = E.compose(R.tango[0]);
  assert.ok(bb.tracks.kit.some(x => x[2] === 42), 'the ride');
  const bar0 = tg.tracks.bassgtr.filter(x => x[0] >= 4 * tg.barT && x[0] < 5 * tg.barT).map(x => x[0] - 4 * tg.barT);
  assert.deepEqual(bar0.slice(0, 3), [0, 18, 36], 'three, three and two');
  /* the older styles draw from the older chords, never these */
  for (const st of E.STYLES.slice(0, 14)) assert.ok(!E._ST[st].yp, st);
});

const fp3 = {
  mariachi: [{ s: 81, v: 2, st: 'mariachi', mo: 'playful', k: 7, sc: 'major', bpm: 126, du: 30, ins: ['trumpet', 'strings', 'mandolin', 'harp', 'bassgtr'] }, '83aaa4cd91906a19'],
  samba: [{ s: 82, v: 2, st: 'samba', mo: 'energetic', k: 2, sc: 'major', bpm: 100, du: 30, ins: ['trumpet', 'mandolin', 'kit', 'claps', 'bassgtr'] }, '30b33e12014da0c0'],
  reggae: [{ s: 83, v: 2, st: 'reggae', mo: 'hopeful', k: 9, sc: 'minor', bpm: 76, du: 45, ins: ['organ', 'epiano', 'bassgtr', 'kit', 'sax'] }, '0fb7e9f4834b43f1'],
  reel: [{ s: 84, v: 2, st: 'reel', mo: 'playful', k: 2, sc: 'major', bpm: 112, du: 30, ins: ['strings', 'flute', 'banjo', 'mandolin', 'drums'] }, '6e7989292850766a'],
  gospel: [{ s: 85, v: 2, st: 'gospel', mo: 'hopeful', k: 5, sc: 'major', bpm: 72, du: 45, ins: ['choir', 'organ', 'piano', 'bassgtr', 'claps'] }, 'd3b7610f716acde9'],
  chiptune: [{ s: 86, v: 2, st: 'chiptune', mo: 'playful', k: 0, sc: 'major', bpm: 140, du: 30, ins: ['chip', 'kit'] }, '3bef84d3d903db4e'],
  epic: [{ s: 87, v: 2, st: 'epic', mo: 'defiant', k: 2, sc: 'minor', bpm: 84, du: 60, ins: ['strings', 'brass', 'choir', 'taiko', 'timpani'] }, 'c84a42b2ddceed66'],
  space: [{ s: 88, v: 2, st: 'space', mo: 'nostalgic', k: 4, sc: 'minor', bpm: 66, du: 45, ins: ['synth', 'choir', 'piano', 'koto'] }, '6c256811667eabb1'],
};
test('the third edition: eight styles, five atmospheres and thirteen instruments, pinned like the rest', () => {
  for (const [st, [cfg, f]] of Object.entries(fp3)) {
    const a = E.compose(cfg), S = E._ST[st];
    assert.equal(fp(a), f, st + ' keeps its notes'); assert.equal(E.need(cfg), 2, st + ': version 2');
    assert.equal(S.yp, 1, st + ': chords of its own'); assert.ok(E._KIT[S.kt], st + ': a groove for the kit');
    const P = E._YPROG[st];
    for (const k of ['A', 'C', 'B', 'R', 'E2', 'E3']) for (const [str] of P[k]) {
      const bars = str.split(' '), last = bars[bars.length - 1].split('.').pop();
      assert.equal(bars.length, k === 'E2' ? 2 : k === 'E3' ? 3 : 4, `${st} ${k} ${str}`);
      for (const b of bars) for (const c of b.split('.')) assert.ok(E._CH[c], `${st}: ${c}`);
      assert.ok(k === 'A' || k === 'B' ? ['V', 'V7'].includes(last) : last === 'I', `${st} ${k} ${str} ends where its kind ends`);
    }
    const rh = E._RH[S.rh], barT = S.bpb * E.TPB;
    for (const kind of ['m', 'f', 'h', 'e']) for (const r of rh[kind]) assert.equal(E._rhTicks(r, rh.u).reduce((x, y) => x + y, 0), barT, `${st} ${kind} ${r}`);
    for (const [i, tr] of Object.entries(a.tracks)) for (const x of tr) assert.ok(x[0] >= 0 && x[1] > 0 && x[0] + x[1] <= a.endT + 1 && x[2] >= 24 && x[2] <= 108, `${st} ${i}`);
  }
  /* each plays as its kind: the mariachi in three, the gospel in twelve, the reggae's and the samba's off-beat chords */
  assert.equal(E._ST.mariachi.bpb, 3); assert.equal(E._ST.gospel.sub, 3);
  const rg = E.compose(fp3.reggae[0]), sb = E.compose(fp3.samba[0]);
  assert.equal(rg.roles.epiano, 'comp'); assert.equal(sb.roles.mandolin, 'comp');
  const last = Math.max(...rg.tracks.epiano.map(x => x[0]));
  assert.ok(rg.tracks.epiano.every(x => x[0] === last || x[0] % E.TPB !== 0), 'the reggae’s chords off the beat, up to the held last one');
  /* the taiko's great drum and small one, the claps' one sound, never a pitch */
  const ep = E.compose(fp3.epic[0]), gs = E.compose(fp3.gospel[0]);
  assert.ok(ep.tracks.taiko.length > 10 && ep.tracks.taiko.every(x => x[2] === 36 || x[2] === 47));
  assert.ok(gs.tracks.claps.length > 10 && gs.tracks.claps.every(x => x[2] === 39));
  /* every new instrument with a tune carries an anthem alone, in every style; the drums alone never */
  for (const i of E.V2_INS.filter(i => !E.PERC.includes(i))) for (const st of E.STYLES) assert.ok(E.compose({ ...base, v: 2, st, ins: [i] }), `${st}: the ${i}`);
  for (const i of ['taiko', 'claps']) { assert.equal(E.norm({ ...base, v: 2, ins: [i] }), null); assert.equal(anNorm({ ...base, v: 2, ins: [i, 'kit'] }), null); }
  for (const i of E.INSTS) { assert.equal(typeof E._V[i], 'function', i); const m = E.MIX[i]; assert.ok(m && m[0] > 0 && m[0] <= 1 && Math.abs(m[1]) <= 1 && m[2] >= 0, i + ': a place in the orchestra'); }
  /* the new atmospheres each write their own music */
  const sig = c => fp(E.compose(c)), b0 = sig({ ...base, v: 2 });
  for (const mo of E.V2_MOOD) assert.notEqual(sig({ ...base, v: 2, mo }), b0, mo);
  /* the older styles draw from the older chords, the third edition from its own */
  for (const st of E.V2_STY) assert.ok(E._YPROG[st], st);
});

test('a time signature over any style: every bar full, and the beat it asks for', () => {
  const R = { '6/8': ['cac2d335f8b380d6', 2, 3], '5/4': ['ebbc6b245589200a', 5, 2], '7/8': ['7fb48a2b86386c18', 3.5, 2] };
  for (const ts of E.METRES) {
    const M = E._MT[ts], rh = E._RH[M.rh], barT = M.bpb * E.TPB, a = E.compose({ ...base, v: 2, ts });
    assert.equal(fp(a), R[ts][0], ts + ' keeps its notes'); assert.equal(a.bpb, R[ts][1]); assert.equal(a.sub, R[ts][2]); assert.equal(a.ts, ts);
    for (const kind of ['m', 'f', 'h', 'e']) for (const r of rh[kind]) assert.equal(E._rhTicks(r, rh.u).reduce((x, y) => x + y, 0), barT, `${ts} ${kind} ${r}`);
    for (const st of E.STYLES) for (const du of [15, 45, 90]) {
      const c = E.compose({ ...base, v: 2, st, ts, du, s: 3000 + du });
      assert.ok(c && c.bars >= 4 && c.barT === barT, `${st} in ${ts}`);
      for (const [i, tr] of Object.entries(c.tracks)) for (const x of tr) assert.ok(x[0] >= 0 && x[1] > 0 && x[0] + x[1] <= c.endT + 1, `${st} ${ts} ${du} ${i}`);
      /* one note of the tune at a time */
      for (let j = 1; j < c.mel.length; j++) assert.ok(c.mel[j][0] >= c.mel[j - 1][0] + c.mel[j - 1][1] - 1e-9, `${st} ${ts}: the tune sings one note at a time`);
    }
  }
  assert.equal(E.need({ ...base, ts: '5/4' }), 2); assert.equal(E.norm({ ...base, ts: '4/4' }).ts, undefined, 'only the three');
});

test('the order of the parts, who plays when and the mix', () => {
  /* the order: the parts played as listed, as many as the length holds */
  const c60 = { ...base, v: 2, du: 60 }, a0 = E.compose(c60);
  assert.ok(a0.q >= 4, 'a minute holds four parts');
  const a1 = E.compose({ ...c60, fm: ['C', 'C', 'R', 'A', 'B', 'B', 'A'] });
  assert.deepEqual(J(a1.form), ['C', 'C', 'R', 'A', 'B', 'B', 'A'].slice(0, a0.q)); assert.equal(a1.q, a0.q);
  assert.deepEqual(a1.secs.filter(s => s.k !== 'intro' && s.k !== 'coda').map(s => s.k), J(a1.form));
  /* fewer parts, a shorter anthem */
  const a2 = E.compose({ ...c60, fm: ['C'] });
  assert.ok(a2.sec < a0.sec * .6 && a2.form.length === 1);
  /* a part moved takes its tune: the first three bars of the middle parts are the same notes wherever they stand */
  const part = (a, k) => { const s = a.secs.find(x => x.k === k); return a.mel.filter(n => n[0] >= s.b0 * a.barT && n[0] < (s.b0 + 3) * a.barT).map(n => [n[0] - s.b0 * a.barT, n[2]]); };
  for (let s = 1; s < 40; s++) {
    const c = { ...c60, s: s * 977, st: E.STYLES[s % E.STYLES.length], mo: E.MOODS[s % E.MOODS.length] };
    const x = E.compose({ ...c, fm: ['A', 'C', 'B', 'R'] }), y = E.compose({ ...c, fm: ['A', 'B', 'C', 'R'] });
    for (const k of ['B', 'C']) { const p = part(x, k), q = part(y, k); assert.ok(p.length === q.length && p.every((n, j) => n[0] === q[j][0] && (n[1] - q[j][1]) % 12 === 0), `${c.st}: the ${k} keeps its tune`); }
  }
  assert.deepEqual(E.form(['A', 'X', 'C', 3]), ['A', 'C']); assert.equal(E.norm({ ...c60, fm: Array(30).fill('C') }).fm.length, E.FM_MAX);
  /* who plays when: an instrument sitting a part out has no notes there, and nothing else changes */
  const b = E.compose({ ...base, v: 2 }), sx = E.compose({ ...base, v: 2, sx: { C: ['strings'] } }), C = b.secs.find(s => s.k === 'C'), inC = x => x[0] >= C.b0 * b.barT && x[0] < C.b1 * b.barT;
  assert.ok(b.tracks.strings.some(inC) && !sx.tracks.strings.some(inC), 'the strings sit out the refrain');
  assert.deepEqual(J(sx.tracks.strings), J(b.tracks.strings.filter(x => !inC(x))));
  for (const i of ['brass', 'drums', 'piano']) assert.deepEqual(J(sx.tracks[i]), J(b.tracks[i]), i);
  assert.deepEqual(J(E.sits({ C: ['strings', 'kazoo', 'organ'], Z: ['brass'], A: [] }, base.ins)), { C: ['strings'] }, 'only parts there are, instruments that play');
  /* the mix: what is composed is the same, the mix is applied as it plays */
  const mx = { brass: [120, -40], drums: [0, 0] };
  assert.deepEqual(J(E.compose({ ...base, v: 2, mx }).tracks), J(b.tracks));
  assert.deepEqual(J(E.mixOf({ ...mx, piano: [151, 0], strings: [50, 101], organ: [50, 0] }, base.ins)), mx, 'whole numbers in range, instruments that play');
  assert.equal(E.mixLv('brass', mx), E.MIX.brass[0] * 1.2); assert.equal(E.mixLv('drums', mx), 0, 'level 0: muted');
  assert.equal(E.mixPan('brass', mx), -.4); assert.equal(E.mixPan('piano', mx), E.MIX.piano[1], 'not set: its own place');
  assert.equal(E.mixLv('piano', mx, 'brass'), 0, 'another played alone'); assert.equal(E.mixLv('brass', mx, 'brass'), E.MIX.brass[0] * 1.2);
  /* the game: the mix composes nothing again (anArrKey), but it is music to save (anMusic) */
  const g = G.anClean({ ...base, v: 2, mx });
  assert.equal(G.anArrKey(g), G.anArrKey(G.anClean({ ...base, v: 2 }))); assert.notEqual(G.anMusic(g), G.anMusic(G.anClean({ ...base, v: 2 })));
  /* a change of order or time signature writes another tune (moved notes go with the old one); the mix and who plays when do not */
  const k0 = G.anTuneKey(base);
  for (const [k, v] of [['ts', '7/8'], ['fm', ['C', 'A']]]) assert.notEqual(G.anTuneKey({ ...base, [k]: v }), k0, k);
  for (const [k, v] of [['mx', mx], ['sx', { C: ['brass'] }]]) assert.equal(G.anTuneKey({ ...base, [k]: v }), k0, k);
});

test('the version a recipe needs: composer, game and server agree, and an anthem without the third edition stays version 1', () => {
  const v1 = [base, { ...base, du: 45 }, { ...base, du: 60 }, { ...base, st: 'tango', ins: ['accord', 'strings'] }, { ...base, mo: 'dark' }, { ...base, ins: ['guitar', 'synpad'] }, { ...base, mv: [[3, 1]] }];
  const v2 = [{ ...base, st: 'samba' }, { ...base, mo: 'romantic' }, { ...base, du: 75 }, { ...base, du: 90 }, { ...base, ins: ['brass', 'chip'] }, { ...base, ins: ['piano', 'claps'] },
    { ...base, ts: '6/8' }, { ...base, fm: ['C', 'A'] }, { ...base, sx: { A: ['brass'] } }, { ...base, mx: { brass: [80, 0] } }];
  for (const c of v1) {
    assert.equal(E.need(c), 1, JSON.stringify(c)); assert.equal(G.anNeed(G.anClean(c)), 1); assert.equal(anNeed(anNorm(c)), 1);
    /* the music string an older page and server wrote: unchanged */
    assert.equal(G.anMusic(G.anClean(c)), JSON.stringify([c.s, 1, c.st, c.mo, c.k, c.sc, c.bpm, c.du, E.INSTS.filter(i => c.ins.includes(i))].concat(c.mv ? [c.mv] : [])));
  }
  for (const c of v2) {
    const c2 = { ...c, v: 2 };
    assert.equal(E.need(c), 2, JSON.stringify(c)); assert.equal(G.anNeed(G.anClean(c2)), 2); assert.equal(anNeed(anNorm(c2)), 2);
    assert.equal(anNorm(c), null, 'version 1 holding the third edition: not a recipe the server takes'); assert.ok(anNorm(c2));
    assert.equal(G.anClean(c).v, 2, 'the game reads it as the version it needs');
    assert.equal(G.anMusic(G.anClean(c2)), anMusic(anNorm(c2)), 'the game and the server write its music alike');
    assert.ok(E.compose(c2));
  }
  /* the server is strict: the parts and the mix as the page writes them, else nothing */
  for (const bad of [{ ts: '4/4' }, { fm: [] }, { fm: ['X'] }, { fm: Array(25).fill('A') }, { sx: { A: ['organ'] } }, { sx: { Z: ['brass'] } }, { sx: { A: [] } }, { sx: { A: ['brass', 'brass'] } },
    { mx: { brass: [151, 0] } }, { mx: { brass: [10, -101] } }, { mx: { organ: [10, 0] } }, { mx: { brass: [1.5, 0] } }, { mx: [] }])
    assert.equal(anNorm({ ...base, v: 2, ...bad }), null, JSON.stringify(bad));
  assert.deepEqual(anNorm({ ...base, v: 2, sx: { C: ['piano', 'brass'] } }).sx, { C: ['brass', 'piano'] }, 'in the list’s order');
  /* the Studio's composition: tidied after every change, version 1 again once the third edition is gone from it */
  const d = { ...base, ins: ['brass', 'chip', 'piano'], sx: { A: ['chip'], C: ['piano'] }, mx: { chip: [50, 0], brass: [80, 10] }, ts: '7/8', fm: ['A'] };
  G.anTidy(d); assert.equal(d.v, 2);
  d.ins = ['brass', 'piano']; delete d.ts; delete d.fm; delete d.mx.brass; G.anTidy(d);
  assert.deepEqual(J(d.sx), { C: ['piano'] }); assert.ok(!('mx' in d), 'the mix of an instrument taken out goes'); assert.equal(d.v, 2);
  delete d.sx; G.anTidy(d); assert.equal(d.v, 1, 'nothing of the third edition left: version 1, which an older page still plays');
  assert.equal(G.anFresh({ name: 'N' }).v, 1, 'a new anthem starts at version 1');
  /* an older page keeps a version 2 anthem as it came; this one plays it */
  assert.equal(G.AN_VER, 2); assert.ok(src.includes("else if(+a.v>AN_VER){try{const j=JSON.stringify(a);if(j.length<4000)n.anth=JSON.parse(j);}catch(e){}}"));
  const full = { ...base, v: 2, nm: 'All', st: 'epic', ts: '5/4', fm: ['A', 'C', 'C'], sx: { C: ['piano'] }, mx: { brass: [120, -20] }, at: 9 };
  const n = norm({ anth: full });
  assert.deepEqual(J(n.anth), { nm: 'All', s: base.s, v: 2, st: 'epic', mo: base.mo, k: base.k, sc: base.sc, bpm: base.bpm, du: base.du, ins: base.ins, ts: '5/4', fm: ['A', 'C', 'C'], sx: { C: ['piano'] }, mx: { brass: [120, -20] }, at: 9 });
  /* settled by the server like any other: the mix changed is a new adoption */
  const was = { anth: { ...full, at: 111 } };
  let m = { anth: { ...full } }; assert.equal(anSettle(m, was, 5000), 'kept');
  m = { anth: { ...full, mx: { brass: [100, -20] } } }; assert.equal(anSettle(m, was, 5000), 'stamped');
});

test('the Hall of Anthems: a nation stands for the anthems of its own region, counted for each adoption', () => {
  /* civic's anStand, paced, in the list of what civic answers */
  assert.ok(/'xmClock', 'anStand', \.\.\.ASSEMBLY_ACTS\]/.test(civic), 'civic answers it');
  assert.ok(civic.includes("...(op === 'anStand' ? [['as:' + uid, 20, 1 / 3]] : [])"), 'paced');
  assert.ok(civic.includes("if (d.op === 'anStand') return anStand(db, who, d);"));
  const fn = civic.slice(civic.indexOf('async function anStand('), civic.indexOf('/* what civic answers'));
  assert.ok(/if \(to === who\.uid\) refuse\('an_own'/.test(fn), 'never for its own');
  assert.ok(/eligibility\(tx, who, \{ linked: false \}\)/.test(fn), 'a guest stands too');
  assert.ok(/if \(x\.reg !== reg\) refuse\('an_region'/.test(fn), 'only its own region');
  assert.ok(/was\[0\] === at \?/.test(fn) && fn.includes("key = to + '@' + at"), 'a count for one adoption');
  assert.ok(fn.includes('.slice(-300)'), 'the latest 300 remembered');
  /* the counts are public and written by the server alone; what a player stood for is theirs */
  assert.match(rules, /match \/anHall\/\{reg\} \{\n      allow read: if true;\n    \}/);
  assert.match(rules, /match \/anHallMe\/\{uid\} \{\n      allow read: if signedIn\(\) && request\.auth\.uid == uid;\n    \}/);
  /* the page: from the Studio's bar and every anthem's card, open to observers too; its players stop when it closes */
  assert.ok(src.includes(`if(a==='hall'){e.preventDefault();e.stopPropagation();anHallOpen();return;}\n  if(!n)return;`));
  assert.ok(/data-an="hall">Hall of Anthems<\/button><\/div><\/div>`;/.test(src), 'on the anthem card');
  assert.ok(src.includes("${b('hall','Hall of Anthems',"), 'on the Studio bar');
  assert.ok(src.includes("const m=/^[ngh]:([\\w-]{1,128})$/.exec(id);"), 'its players play the nation’s anthem');
  assert.ok(src.includes("d.addEventListener('close',()=>{if(/^h:/.test(ANP.id)||ANP.paused&&/^h:/.test(ANP.paused.id))anStop();d.remove();},{once:true});"));
  assert.ok(src.includes("if(!AN.on)return;if(e.target&&e.target.closest&&e.target.closest('#an-hall'))return;"), 'the Studio’s keys leave the Hall alone');
  assert.ok(src.includes("cbCall({op:'anStand',to:id})"));
});

test('a melody’s notes moved up and down: only those notes change, and the server takes the moves', () => {
  const a = E.compose(base), M = a.mel, i = 5, t = M[i][0];
  assert.ok(M.length > 20 && M.every(x => x[3] === 0));
  const b = E.compose({ ...base, mv: [[t, 2]] });
  assert.equal(b.mel[i][3], 2); assert.ok(b.mel[i][2] > M[i][2], 'two scale steps higher');
  assert.ok(b.mel.every((x, j) => j === i || x[2] === M[j][2]), 'no other note of the tune moves');
  assert.equal(fp(E.compose({ ...base, mv: [] })), 'bd2f35b48d7cf6b2', 'no moves: the anthem as composed');
  assert.ok(E.compose({ ...base, mv: [[t, -7]] }).mel[i][2] < M[i][2]);
  /* the composer, the game and the server read the moves alike */
  const messy = [[5, 1], [3, -2], [5, 2], [9, 0], [1.5, 1], [2, 9], 'x', [7000, 1]];
  assert.deepEqual(E.moves(messy), [[3, -2], [5, 2]]); assert.deepEqual(J(G.anMv(messy)), [[3, -2], [5, 2]]);
  assert.deepEqual(J(G.anClean({ ...base, mv: messy }).mv), [[3, -2], [5, 2]]);
  assert.ok(!('mv' in G.anClean({ ...base, mv: [] })) && !('mv' in E.norm({ ...base, mv: [[9, 0]] })));
  assert.deepEqual(anNorm({ ...base, mv: [[3, -2], [5, 2]] }).mv, [[3, -2], [5, 2]]);
  for (const bad of [[[5, 1], [3, 1]], [[5, 1], [5, 2]], [[3, 0]], [[3, 8]], [[1.5, 1]], [[7000, 1]], 'x', Array.from({ length: 401 }, (_, j) => [j, 1])])
    assert.equal(anNorm({ ...base, mv: bad }), null, JSON.stringify(bad).slice(0, 40));
  /* moves are music: the same anthem moved is a new adoption, and an anthem without them reads as it did */
  assert.equal(G.anMusic(G.anClean(base)), anMusic(anNorm(base)));
  assert.equal(G.anMusic(G.anClean({ ...base, mv: [[3, 1]] })), anMusic(anNorm({ ...base, mv: [[3, 1]] })));
  assert.notEqual(anMusic(anNorm({ ...base, mv: [[3, 1]] })), anMusic(anNorm(base)));
  const was = { anth: { ...base, nm: 'A', at: 111 } }, n = { anth: { ...base, nm: 'A', mv: [[t, 1]] } };
  assert.equal(anSettle(n, was, 5000), 'stamped'); assert.deepEqual(n.anth.mv, [[t, 1]]);
  /* a change to what writes the tune leaves the moves with the old tune; the key, the instruments and the title keep them */
  const k0 = G.anTuneKey(base);
  for (const [k, v] of [['s', 1], ['st', 'folk'], ['mo', 'dark'], ['sc', 'minor'], ['bpm', 97], ['du', 15]]) assert.notEqual(G.anTuneKey({ ...base, [k]: v }), k0, k);
  for (const [k, v] of [['k', 7], ['ins', ['piano']], ['nm', 'B']]) assert.equal(G.anTuneKey({ ...base, [k]: v }), k0, k);
});

test('the Studio groups the styles and instruments, and offers each style its band', () => {
  const grp = J(G.AN_STY_G.flatMap(g => g[1]));
  assert.deepEqual([...grp].sort(), [...J(G.AN_STY)].sort(), 'every style in a group'); assert.equal(new Set(grp).size, grp.length, 'once');
  assert.deepEqual(J(G.AN_STY_G[0][1]), J(G.AN_STY.slice(0, 11)), 'the ceremonial styles first, in order');
  const fam = G.AN_FAM.flatMap(g => g[1]);
  assert.deepEqual([...fam].sort(), [...J(G.AN_INS)].sort(), 'every instrument in one family'); assert.equal(new Set(fam).size, fam.length);
  for (const st of G.AN_STY) {
    assert.ok(G.AN_STY_SUB[st] && G.AN_BPM[st] >= 60 && G.AN_BPM[st] <= 160, st);
    for (const mem of [true, false]) {
      const b = J(G.anBandOf(st, mem));
      assert.ok(b.some(i => !G.AN_PERC.includes(i)), `${st}: a band with a tune`);
      if (!mem) assert.deepEqual(J(G.anClubBits({ ...base, ins: b })), [], `${st}: outside the Club, nothing of the Club’s`);
      assert.ok(E.compose({ ...base, st, ins: b }), st);
    }
  }
  const ic = vm.runInNewContext(cut('const AN_IC={', '\nconst anIco=').replace('const AN_IC=', 'AN_IC='), {});
  for (const i of G.AN_INS) assert.ok(G.AN_INS_SUB[i] && ic[i], i + ': a picture and a line');
  assert.ok(G.AN_NEW.every(k => G.AN_NM[k] || G.AN_DUR.includes(k) || ['ts', 'mix', 'form', 'sits', 'four', 'hall'].includes(k)), 'what is marked New exists');
  /* the Club's offer names every instrument that is the Club's */
  const offer = cut('with eight more instruments (', ')');
  for (const i of G.AN_INS_C) assert.ok(offer.toLowerCase().includes(G.AN_NM[i].toLowerCase()), i + ' named in the Club’s offer');
  assert.equal(G.AN_INS_C.length, 8);
});

test('a saved anthem, its lyrics and drafts are cleaned on every read', () => {
  let n = norm({ anth: { ...base, nm: '  Glory\nof   Eternia ', at: 123, ly: 1 }, anthL: 'Rise, O land\r\nof the hills\u0000', anthU: 55,
    anthD: [{ ...base, nm: 'one', ly: 'words', t: 9 }, { ...base, bpm: 999 }, ...Array.from({ length: 7 }, (_, i) => ({ ...base, s: 10 + i }))] });
  assert.equal(n.anth.nm, 'Glory of Eternia'); assert.equal(n.anth.at, 123); assert.equal(n.anth.ly, 1);
  assert.equal(n.anthL, 'Rise, O land\nof the hills'); assert.equal(n.anthU, 55);
  assert.equal(n.anthD.length, 5, 'five drafts at the most, the unplayable one left out'); assert.equal(n.anthD[0].ly, 'words');
  n = norm({ anth: { ...base, ins: ['drums'] }, anthL: '   ', anthD: 'x' });
  assert.ok(!('anth' in n) && !('anthL' in n) && !('anthD' in n));
  assert.equal(norm({ anthL: 'x'.repeat(5000) }).anthL.length, 2000);
  assert.equal(norm({ anth: { ...base, nm: 'y'.repeat(200) } }).anth.nm.length, 60);
  /* a newer composer's anthem is kept as it came, to be played once the page is reloaded */
  const later = { ...base, v: 3, st: 'nocturne', at: 5 };
  assert.deepEqual(J(norm({ anth: later }).anth), later);
});

test('what is the Chancery Club’s', () => {
  assert.deepEqual(J(G.anClubBits(base)), []);
  assert.deepEqual(J(G.anClubBits({ ...base, st: 'waltz', ins: ['brass', 'bells'], du: 60 })), ['Court waltz', 'Carillon bells', '60 seconds']);
  assert.ok(!anPremium(anNorm(base)) && anPremium(anNorm({ ...base, du: 60 })) && anPremium(anNorm({ ...base, ins: ['glock'] })) && anPremium(anNorm({ ...base, st: 'chorale' })));
  /* 45 seconds is everyone's now; 75 and 90 are the Club's, as 60 is. The third edition's styles and instruments are free */
  assert.ok(!anPremium(anNorm({ ...base, du: 45 })), '45 seconds: free');
  for (const du of [75, 90]) assert.ok(anPremium(anNorm({ ...base, v: 2, du })), du + ' seconds: the Club’s');
  assert.deepEqual(J(G.anClubBits({ ...base, v: 2, du: 90 })), ['90 seconds']); assert.deepEqual(J(G.anClubBits({ ...base, du: 45 })), []);
  assert.ok(!anPremium(anNorm({ ...base, v: 2, st: 'samba', mo: 'playful', ins: [...E.V2_INS] })), 'the third edition is free');
});

test('the edict: after the fifteenth decision, back after a veto, never once answered; printed in royal blue', () => {
  const now = Date.UTC(2026, 11, 10), ans = (k, extra = []) => ({ inbox: [], answered: Array.from({ length: k }, (_, i) => ({ id: 'x' + i, o: 0, t: now - (30 - i) * 6e4 })).concat(extra) });
  assert.equal(G.AN_MIN, 15);
  assert.equal(G.anDue(ans(14), now), null, 'not before the fifteenth decision');
  const d = G.anDue(ans(15), now); assert.equal(d.id, 'an-academy'); assert.ok(d.at <= now);
  assert.equal(G.anDue({ ...ans(15), inbox: [{ id: 'an-academy' }] }, now), null, 'not twice on the desk');
  assert.equal(G.anDue(ans(15, [{ id: 'an-academy', o: -1, t: now - 2 * DAY }]), now), null, 'a veto: not for three days');
  assert.ok(G.anDue(ans(15, [{ id: 'an-academy', o: -1, t: now - 4 * DAY }]), now), 'a veto: back after three');
  for (const o of [0, 1, 2]) assert.equal(G.anDue(ans(15, [{ id: 'an-academy', o, t: now - 30 * DAY }]), now), null, `answered (${o}): never again`);
  assert.equal(G.anDue({ ...ans(20), anthU: 5 }, now), null, 'the Studio open: never again');
  assert.equal(G.anDue({ ...ans(20), npc: true }, now), null, 'never a computer nation');
  assert.match(src, /<span class="edict-an">The Anthem Studio<\/span>/, 'its place is named on the edict');
  assert.match(src, /is\.an\?'anthem'/); assert.match(src, /\.tc-anthem\{--kl:#1d3a8a;--kd:#7f9ef2\}/, 'the edict is printed in royal blue');
  assert.match(src, /:root\{--an-blue:#1d3a8a;--an-gold:#c9a227\}/);
  assert.match(src, /:root\[data-theme="dark"\]\{--an-blue:#7f9ef2\}/, 'a lighter blue in the dark');
});

test('every answer opens the Studio, in a style of its own that can still be changed', () => {
  const is = G.AN_ISSUES[0];
  assert.equal(is.t, 'The Sound of a Nation'); assert.equal(is.o.length, 3);
  assert.deepEqual(J(is.o.map(o => o.e.an)), [1, 2, 3], 'each answer opens the Studio, with its own style');
  assert.ok(/National Academy of Music/.test(is.q) && /\{CUL\}/.test(is.q) && /needs an anthem/.test(is.q));
  assert.ok(/\{CUL\}/.test(is.o[0].t) && /Odile Marchetti-Brook/.test(is.o[1].t) && /\{DEF\}/.test(is.o[2].t));
  assert.deepEqual(J(G.AN_PICK.map(p => p.st)), ['orchestral', 'folk', 'march']);
  for (const P of G.AN_PICK) {
    assert.deepEqual(J(G.anClubBits({ ...base, st: P.st, ins: P.ins })), [], P.st + ': nothing of the Club’s');
    assert.ok(anNorm({ ...base, st: P.st, mo: P.mo, ins: P.ins }), P.st + ': a recipe the server takes');
  }
  for (const o of [0, 1, 2]) assert.ok(G.anOpen({ answered: [{ id: 'an-academy', o, t: 1 }] }), `answer ${o} opens it`);
  assert.ok(!G.anOpen({ answered: [{ id: 'an-academy', o: -1, t: 1 }] }), 'a veto does not');
  /* the answer keeps the style a new anthem starts in, in the nation's own half */
  for (const k of [1, 2, 3]) {
    const n = {}; G.applyEffects(n, { culture: 1, an: k });
    assert.equal(n.anthP, k - 1); assert.ok(n.anthU > 0); assert.deepEqual(J(n.got), { culture: 1 }, 'the rest of the effects go on as usual');
  }
  assert.equal(G.anPickOf({ anthP: 2, answered: [{ id: 'an-academy', o: 0 }] }), 2);
  assert.equal(G.anPickOf({ answered: [{ id: 'an-academy', o: 1 }] }), 1, 'from the answer, for a save before anthP');
  assert.equal(G.anPickOf({ answered: [{ id: 'an-academy', o: -1 }] }), -1);
  for (const [k, st] of [[0, 'orchestral'], [1, 'folk'], [2, 'march']]) {
    const f = G.anFresh({ anthP: k, name: 'N' });
    assert.equal(f.st, st); assert.equal(f.bpm, G.AN_BPM[st]); assert.equal(f.du, 30); assert.deepEqual(J(f.ins), J(G.AN_PICK[k].ins));
    assert.notEqual(f.ins, G.AN_PICK[k].ins, 'a copy: changing it in the Studio changes nothing else');
  }
  assert.equal(G.anFresh({ pol: { monarchy: 1 } }).st, 'royal', 'with no answer, the government’s style');
  assert.equal(norm({ anthP: 1 }).anthP, 1);
  for (const bad of [3, -1, '1', 1.5]) assert.ok(!('anthP' in norm({ anthP: bad })), JSON.stringify(bad));
  assert.match(src, /answer=\(f=>function\(id,o\)\{\n  const r=f\.apply\(this,arguments\);\n  if\(id===AN_ID&&o>=0&&!OBS\)[^\n]*anStOpen\(\)/, 'the Studio opens once the answer is given');
  assert.match(src, /S\.result\.id===AN_ID[^\n]*data-an="open">Open the Anthem Studio/, 'and the result page opens it again');
});

test('from the edict on, the card at the top of the own Nation page has a line into the Studio; nobody else sees it before an anthem is adopted', () => {
  const fn = cut('function anHero(n){', '\nhero=(f=>function(n){');
  const hero = vm.runInContext(`(()=>{var AN_I={note:'<svg></svg>'},WAIT=false,sdrWaiting=()=>WAIT,esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
    ${fn}
    return (n,o={})=>{S.nation=o.other||n;S.view=o.view||'nation';OBS=o.obs||null;WAIT=!!o.wait;try{return anHero(n);}finally{OBS=null;}};})()`, ctx);
  const t = Date.now(), fresh = { name: 'Cantoria', dec: 16, answered: [] }, opened = { ...fresh, anthU: t, anthP: 1, answered: [{ id: G.AN_ID, o: 1, t }] };
  assert.equal(hero(fresh), '', 'before the edict: no line');
  const h = hero(opened);
  assert.match(h, /^<p class="hero-an">/);
  assert.match(h, /<button type="button" class="linkish small" data-an="open">Compose our anthem in the Anthem Studio<\/button>/, 'answered, no anthem yet: the way into the Studio');
  assert.ok(!/draft/i.test(h), 'no drafts: nothing said of them');
  /* the edict answered but anthU not kept (an older save): the answer alone opens the Studio, and the line with it */
  assert.match(hero({ ...fresh, answered: [{ id: G.AN_ID, o: 0, t }] }), /data-an="open"/);
  const dr = { ...opened, anthD: [{ ...base, nm: 'A', t }, { ...base, nm: 'B', t }] };
  assert.match(hero(dr), /<span class="hero-an-s">2 drafts saved<\/span>/);
  assert.match(hero({ ...opened, anthD: [{ ...base, nm: 'A', t }] }), /1 draft saved</);
  assert.match(hero(dr, { wait: true }), /<span class="hero-an-s">Draft waiting<\/span>/, 'work left unsaved on this device comes first');
  const ad = hero({ ...opened, anth: { ...base, nm: 'Song of <the> Hills', at: t } });
  assert.match(ad, /<span class="lbl">Anthem<\/span><span class="hero-an-nm">“Song of &#60;the&#62; Hills”<\/span><button type="button" class="linkish small" data-an="open">Anthem Studio<\/button>/, 'adopted: its name, escaped, and the Studio');
  /* nobody else: "As others see it" and visits (another view), another nation, an observer, a computer nation */
  assert.equal(hero(opened, { view: 'visit' }), '');
  assert.equal(hero(opened, { other: { name: 'Elsewhere' } }), '');
  assert.equal(hero(opened, { obs: { uid: 'x' } }), '');
  assert.equal(hero({ ...opened, npc: true }), '');
  /* the line goes on the card above the blurb; the Overview's card says where the drafts are kept */
  assert.ok(src.includes(`hero=(f=>function(n){const h=f.apply(this,arguments);let o='';try{o=anHero(n);}catch(e){o='';}return o&&typeof h==='string'?h.replace('<p class="hero-blurb">',()=>o+'<p class="hero-blurb">'):h;})(hero);`));
  assert.ok(src.includes("saved there.`:''}"), 'the Overview card counts the drafts');
});

test('the server: adopted at its own clock, Club music only in the Club, a bad recipe never saved', () => {
  const was = { anth: { ...base, nm: 'A', at: 111 } };
  let n = { anth: { ...base, nm: 'A', ins: ['piano', 'drums', 'strings', 'brass'], at: 999 } };
  assert.equal(anSettle(n, was, 5000), 'kept'); assert.equal(n.anth.at, 111, 'the same anthem keeps its adoption');
  n = { anth: { ...base, nm: 'B', at: 1 } }; assert.equal(anSettle(n, was, 5000), 'stamped'); assert.equal(n.anth.at, 5000, 'a new title is a new adoption, at the server’s clock');
  n = { anth: { ...base, s: 99, at: 1 } }; anSettle(n, was, 6000); assert.equal(n.anth.at, 6000);
  n = { anth: { ...base, st: 'waltz' } }; assert.ok(anNeedsClub(n, was)); assert.equal(anSettle(n, was, 7000, false), 'club'); assert.equal(n.anth.st, 'orchestral', 'outside the Club the old anthem stays');
  n = { anth: { ...base, st: 'waltz' } }; assert.equal(anSettle(n, was, 7000, true), 'stamped'); assert.equal(n.anth.st, 'waltz');
  /* an anthem adopted in the Club is kept after the membership, and may change its title */
  const clubWas = { anth: { ...base, st: 'waltz', du: 60, nm: 'C', at: 50 } };
  n = { anth: { ...base, st: 'waltz', du: 60, nm: 'C', at: 50 } }; assert.ok(!anNeedsClub(n, clubWas)); assert.equal(anSettle(n, clubWas, 9000, false), 'kept');
  n = { anth: { ...base, st: 'waltz', du: 60, nm: 'Renamed' } }; assert.equal(anSettle(n, clubWas, 9000, false), 'stamped'); assert.equal(n.anth.nm, 'Renamed');
  for (const bad of [{ bpm: 200 }, { ins: ['drums'] }, { v: 9 }, { s: 1.5 }, { ins: ['brass', 'kazoo'] }, { k: '2' }]) {
    n = { anth: { ...base, ...bad } }; assert.equal(anSettle(n, was, 1), 'refused', JSON.stringify(bad)); assert.deepEqual(n.anth, was.anth);
    n = { anth: { ...base, ...bad } }; anSettle(n, {}, 1); assert.ok(!('anth' in n), 'nothing before: nothing saved');
  }
  n = {}; anSettle(n, was, 1); assert.ok(!('anth' in n), 'an anthem retired stays retired');
  assert.equal(anNorm({ ...base, nm: 'x'.repeat(99) }).nm.length, AN.TITLE);
  assert.ok(/anSettle\(n, before, now, club, own\)/.test(civic) && /anNeedsClub\(n, before\)/.test(civic), 'every save settles the anthem');
});

test('where it is kept, and how the composer reaches the page', () => {
  assert.ok(/NX_KEYS\.anthL = NX_KEYS\.anthU = 1;/.test(shim), 'the lyrics and the unlock: the private half');
  assert.ok(/OWN_KEYS\.anthD = OWN_KEYS\.anthP = 1;/.test(shim), 'the drafts and the answer’s style: the own half');
  assert.ok(!/NX_KEYS\.anth\b(?!L|U|D)/.test(shim), 'the adopted anthem stays shared');
  assert.equal(src.split("/*ANTHEM_URL*/''").length, 2, 'one place for the engine’s address');
  assert.ok(/hashed\(out, 'anthem', 'js'/.test(build) && /\/\*ANTHEM_URL\*\/''/.test(build), 'the build writes the engine as a cached file and puts its address in the game');
  /* the edict comes after every older edict, so no number moves; only the Assembly's summons (assembly-summons.test.mjs), Bartholomew the snail's (snail.test.mjs), the Bigger Hammer's (bigger-hammer.test.mjs) and the canal edict (canals.test.mjs) came after it */
  const pushes = [...src.matchAll(/ISSUES\.push\(/g)].map(m => m.index);
  assert.equal(pushes.at(-23), src.indexOf('for(const is of AN_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of AN_ISSUES){is.fo=1;'.length, 'the anthem edict is pushed after every older one');
  assert.equal(pushes.at(-22), src.indexOf('for(const is of ASJ_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of ASJ_ISSUES){is.fo=1;'.length, 'then the Assembly’s summons');
  assert.equal(pushes.at(-21), src.indexOf('for(const is of SN_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of SN_ISSUES){is.fo=1;'.length, 'then Bartholomew the snail’s');
  assert.equal(pushes.at(-20), src.indexOf('for(const is of BH_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of BH_ISSUES){is.fo=1;'.length, 'then the Bigger Hammer’s (bigger-hammer.test.mjs)');
  assert.equal(pushes.at(-19), src.indexOf('for(const is of CNL_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of CNL_ISSUES){is.fo=1;'.length, 'then the canal edict (canals.test.mjs)');
  assert.equal(pushes.at(-18), src.indexOf('for(const is of EC_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of EC_ISSUES){is.fo=1;'.length, 'then the echo of war’s (war-echo.test.mjs)');
  assert.equal(pushes.at(-17), src.indexOf('for(const is of CSG_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of CSG_ISSUES){is.fo=1;'.length, 'then the siege edicts (city-sieges.test.mjs)');
  assert.equal(pushes.at(-16), src.indexOf('for(const is of GRU_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of GRU_ISSUES){is.fo=1;'.length, 'then the gold rush’s (gold-town.test.mjs)');
  assert.equal(pushes.at(-15), src.indexOf('for(const is of PLT_ISSUES){ISSUES.push(is)') + 'for(const is of PLT_ISSUES){'.length, 'then the provincial titles’ (province-titles.test.mjs)');
  assert.equal(pushes.at(-14), src.indexOf('for(const is of MNY_ISSUES){ISSUES.push(is)') + 'for(const is of MNY_ISSUES){'.length, 'then the money stories (money-stories.test.mjs)');
  assert.equal(pushes.at(-13), src.indexOf('for(const is of ALY_ISSUES){ISSUES.push(is)') + 'for(const is of ALY_ISSUES){'.length, 'then the Almanac’s holidays and calendar (almanac-year.test.mjs)');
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


test('adopting a draft preserves every arrangement field', () => {
  const draft = { ...base, v: 2, nm: 'Test', ts: '3/4', fm: ['a', 'b'], sx: { brass: [0] }, mx: { strings: [0, 0] }, mv: [[0, 1]], ly: '' };
  const c = vm.createContext({ S: { nation: { name: 'Testland' } }, AN: { d: draft, hist: [], fut: [] }, OBS: false, Date,
    anWork: d => d, anOf: n => n.anth, anClubBits: () => [], anClub: () => true, anCvWhy: () => '', anMusic: JSON.stringify,
    anTitleIdea: () => 'Test', clone: x => JSON.parse(JSON.stringify(x)), commit: n => { c.S.nation = n; },
    saveSoon: () => {}, anSig: JSON.stringify, sdrDrop: () => {}, sfx: () => {}, toast: () => {}, anPaint: () => {} });
  vm.runInContext(cut('function anAdopt(){', '\nfunction anRetire()'), c);
  c.anAdopt();
  for (const k of ['ts', 'fm', 'sx', 'mx', 'mv']) assert.deepEqual(J(c.S.nation.anth[k]), draft[k], k);
});
