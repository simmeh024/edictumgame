/* The Anthem Studio's rules on the server (game/edictum.html, "the Anthem Studio"; the composer is src/anthem.js).
 *
 * A nation's adopted anthem (n.anth, in the shared half every player in the region reads) is a recipe: a seed, the
 * composer's version, a style, an atmosphere, a key and scale, a tempo, a length and the instruments, with its title.
 * Every save settles it here, in the save's transaction (functions/civic.js, settleSave):
 *  - an anthem that is not a sound recipe is not saved: the one saved before stays;
 *  - its adoption (at) is this server's clock when the anthem is new or its music or title changed, else the time saved
 *    before, whatever the page sent;
 *  - music that uses the Chancery Club's styles, instruments or lengths is adopted only by a member: a nation outside the
 *    Club keeps the anthem it had. An anthem adopted in the Club is kept, and plays, after the membership ends: only new
 *    music is held to it (anNeedsClub says when the Club must be read, so an ordinary save reads nothing more).
 * The Conservatory's six styles (baroque to tango, 6 December 2026) are opened in the game by a nation's Conservatory and
 * its upgrades; the server takes them as it takes any free style (a building's unlocks are the game's to show).
 * The melody's moved notes (mv: [tick, scale steps], the Studio's note editor) are part of the music: in time order, each
 * tick once, each a move of 1 to MV_STEP steps, at most MV_MAX of them.
 * The third edition (7 December 2026, composer version 2): eight more styles, five atmospheres, thirteen instruments, a
 * time signature over any style (ts), the player's own order of the parts (fm), the parts an instrument sits out (sx),
 * the mix (mx: each instrument's level and place) and lengths of 75 and 90 seconds. All of it is free but the lengths
 * of 60 seconds and more, which are the Club's (45 seconds moved out of the Club). A recipe holding any of it must say
 * version 2 (anNeed): an older page keeps such an anthem as it is, to be played once it is reloaded.
 * Music hall (14 December 2026), the last style, is of version 2 as well (V2 is STYLES.slice(20)). The game opens it once a
 * nation has finished the citizens' story Letters from Willow Street; the server takes it as a free style, as it takes the
 * Conservatory's (a story's rewards are the game's to show).
 * Skald's Hall (23 December 2026), after it, is of version 2 too and is sold: the Saga Pack's in the Shop (SHOP_STYLES).
 * Roller Rink (24 December 2026) is the Retro Pack's, held the same way, Danse Macabre (25 December 2026) the Medieval Pack's
 * Summer Festival (28 December 2026) the Floating World Pack's and
 * Table Music (29 December 2026) the State Banquet Pack's and
 * Midnight Galop (9 January 2027) the Once Upon a Nation Pack's.
 * New music in it is adopted only by a nation whose finery (finery/{uid} c, which the Shop's server writes from what was
 * paid for) lists its piece; an anthem already adopted is kept, as the Club's is (anNeedsPiece says which piece to ask for).
 * The lyrics (anthL) and the drafts (anthD) live in the private and own halves, which only their player writes and
 * whose size the save already bounds; the page cleans them on every read (NORM_HOOKS).
 */
export const AN = {
  VERSION: 2,
  STYLES: ['orchestral', 'march', 'royal', 'medieval', 'folk', 'revolutionary', 'classical', 'modern', 'chorale', 'fanfare', 'waltz', 'rock', 'kpop', 'cyberpunk',
    'baroque', 'shanty', 'lullaby', 'opera', 'bigband', 'tango', 'mariachi', 'samba', 'reggae', 'reel', 'gospel', 'chiptune', 'epic', 'space', 'musichall', 'skald', 'rink', 'macabre', 'matsuri', 'tablemusic', 'galop'],
  SHOP_STYLES: { skald: 'an-skald', rink: 'an-rink', macabre: 'an-macabre', matsuri: 'an-matsuri', tablemusic: 'an-tablemusic', galop: 'an-galop' },
  CLUB_STYLES: ['chorale', 'fanfare', 'waltz'],
  MOODS: ['triumphant', 'peaceful', 'solemn', 'patriotic', 'imperial', 'melancholic', 'heroic', 'mysterious', 'energetic', 'dark',
    'playful', 'hopeful', 'nostalgic', 'defiant', 'romantic'],
  INSTS: ['brass', 'strings', 'drums', 'piano', 'organ', 'flute', 'harp', 'choir', 'timpani', 'horns', 'bells', 'glock',
    'guitar', 'bassgtr', 'kit', 'synth', 'synpad', 'epiano', 'pipes', 'accord',
    'trumpet', 'sax', 'harpsi', 'marimba', 'steeldr', 'banjo', 'mandolin', 'sitar', 'koto', 'panflute', 'taiko', 'claps', 'chip'],
  CLUB_INSTS: ['timpani', 'horns', 'bells', 'glock', 'synpad', 'epiano', 'pipes', 'accord'],
  PERC: ['drums', 'timpani', 'kit', 'taiko', 'claps'],
  DURS: [15, 30, 45, 60, 75, 90],
  CLUB_DURS: [60, 75, 90],
  TITLE: 60,
  MV_MAX: 400,
  MV_STEP: 7,
  MV_T: 6000,
  /* the third edition (version 2) */
  METRES: ['6/8', '5/4', '7/8'],
  FM_KEYS: ['A', 'C', 'B', 'R'],
  FM_MAX: 24,
  SX_KEYS: ['intro', 'A', 'C', 'B', 'R', 'coda'],
  MX_LV: 150,
  /* the recorded anthems (src/anthems/, AN_REC in the game): only an admin adopts one (anRecSettle) */
  REC: ['boomboom', 'legions'],
  /* … except one made for a nation, which only that nation's player adopts (its uid; AN_REC's "for" in the game):
     "Legions at Dawn" for the Roman Empire in the Sunken Kingdoms (the owner's ask of 14 December 2026) */
  RECFOR: { legions: '6ZJ6htyGsKaHuNqQtGCaOcdZgNe2' },
};
const V2 = { st: AN.STYLES.slice(20), mo: AN.MOODS.slice(10), ins: AN.INSTS.slice(20), du: [75, 90] };
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const title = t => typeof t === 'string' ? t.replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, AN.TITLE) : '';

/* the moved notes as the page saves them, or null when they are not */
function anMoves(v) {
  if (v === undefined) return [];
  if (!Array.isArray(v) || v.length > AN.MV_MAX) return null;
  let last = -1;
  for (const x of v) {
    if (!Array.isArray(x) || x.length !== 2) return null;
    const [t, d] = x;
    if (!Number.isInteger(t) || t <= last || t > AN.MV_T || !Number.isInteger(d) || d === 0 || Math.abs(d) > AN.MV_STEP) return null;
    last = t;
  }
  return v.map(([t, d]) => [t, d]);
}
/* the order of the parts, the parts sat out and the mix as the page saves them: undefined (none), the value, or null when
   it is not one */
function anForm(v) {
  if (v === undefined) return undefined;
  if (!Array.isArray(v) || !v.length || v.length > AN.FM_MAX || !v.every(x => AN.FM_KEYS.includes(x))) return null;
  return v.slice();
}
function anSits(v, ins) {
  if (v === undefined) return undefined;
  if (!isObj(v)) return null;
  for (const [k, L] of Object.entries(v)) {
    if (!AN.SX_KEYS.includes(k) || !Array.isArray(L) || !L.length || L.length > ins.length || new Set(L).size !== L.length || !L.every(i => ins.includes(i))) return null;
  }
  const o = {};
  for (const k of AN.SX_KEYS) if (v[k]) o[k] = ins.filter(i => v[k].includes(i));
  return Object.keys(o).length ? o : null;
}
function anMix(v, ins) {
  if (v === undefined) return undefined;
  if (!isObj(v)) return null;
  for (const [i, x] of Object.entries(v)) {
    if (!ins.includes(i) || !Array.isArray(x) || x.length !== 2) return null;
    const [lv, pn] = x;
    if (!Number.isInteger(lv) || lv < 0 || lv > AN.MX_LV || !Number.isInteger(pn) || pn < -100 || pn > 100) return null;
  }
  const o = {};
  for (const i of ins) if (v[i]) o[i] = [v[i][0], v[i][1]];
  return Object.keys(o).length ? o : null;
}
/* the composer version a recipe needs: 2 once it holds anything of the third edition (as src/anthem.js need) */
export function anNeed(a) {
  if (!a) return 1;
  return V2.st.includes(a.st) || V2.mo.includes(a.mo) || V2.du.includes(a.du) || a.ins.some(i => V2.ins.includes(i)) || !!a.ts || !!a.fm || !!a.sx || !!a.mx ? 2 : 1;
}
/* an anthem as it may be saved, or null */
export function anNorm(a) {
  if (!isObj(a)) return null;
  const { s, k, bpm, du, v } = a;
  if (!Number.isInteger(s) || s < 1 || s > 2147483647) return null;
  if (!Number.isInteger(k) || k < 0 || k > 11 || !Number.isInteger(bpm) || bpm < 60 || bpm > 160) return null;
  if (!AN.DURS.includes(du) || !AN.STYLES.includes(a.st) || !AN.MOODS.includes(a.mo) || (a.sc !== 'major' && a.sc !== 'minor')) return null;
  if (!Number.isInteger(v) || v < 1 || v > AN.VERSION) return null;
  if (!Array.isArray(a.ins) || a.ins.length > AN.INSTS.length || !a.ins.every(i => AN.INSTS.includes(i))) return null;
  const ins = AN.INSTS.filter(i => a.ins.includes(i));
  if (!ins.some(i => !AN.PERC.includes(i))) return null;
  const mv = anMoves(a.mv);
  if (!mv) return null;
  if (a.ts !== undefined && !AN.METRES.includes(a.ts)) return null;
  const fm = anForm(a.fm), sx = anSits(a.sx, ins), mx = anMix(a.mx, ins);
  if (fm === null || (a.sx !== undefined && !sx) || (a.mx !== undefined && !mx)) return null;
  const o = { nm: title(a.nm), s, v, st: a.st, mo: a.mo, k, sc: a.sc, bpm, du, ins };
  if (mv.length) o.mv = mv;
  if (a.ts) o.ts = a.ts;
  if (fm) o.fm = fm;
  if (sx) o.sx = sx;
  if (mx) o.mx = mx;
  /* a version 1 holding what only version 2 plays is not a recipe */
  if (v < anNeed(o)) return null;
  if (a.ly) o.ly = 1;
  return o;
}
/* the music alone (what the Club's rule looks at), and with the title (what a new adoption is). The third edition's
   fields follow as one object, and only when there are any: an anthem without them is the string it always was */
const anExtra = a => { const o = {}; for (const k of ['ts', 'fm', 'sx', 'mx']) if (a[k]) o[k] = a[k]; return Object.keys(o).length ? [o] : []; };
export const anMusic = a => a ? JSON.stringify([a.s, a.v, a.st, a.mo, a.k, a.sc, a.bpm, a.du, a.ins].concat(a.mv && a.mv.length ? [a.mv] : [], anExtra(a))) : '';
const anWhole = a => a ? anMusic(a) + '|' + a.nm : '';
export const anPremium = a => !!a && (AN.CLUB_STYLES.includes(a.st) || a.ins.some(i => AN.CLUB_INSTS.includes(i)) || AN.CLUB_DURS.includes(a.du));

/* whether this save's anthem needs the Club read: new Club music */
export function anNeedsClub(n, before) {
  if (!isObj(n) || !('anth' in n)) return false;
  const a = anNorm(n.anth), b = before && anNorm(before.anth);
  return !!a && anPremium(a) && anMusic(a) !== anMusic(b);
}

/* the Shop piece this save's anthem needs, '' for none: new music in a style that is sold */
export function anNeedsPiece(n, before) {
  if (!isObj(n) || !('anth' in n)) return '';
  const a = anNorm(n.anth), b = before && anNorm(before.anth), id = a && Object.prototype.hasOwnProperty.call(AN.SHOP_STYLES, a.st) ? AN.SHOP_STYLES[a.st] : '';
  return id && anMusic(a) !== anMusic(b) ? id : '';
}

/* settle the record's anthem (n, changed in place) against the one saved before; club: whether the player is in the Club
   now (asked only when anNeedsClub); own: the Shop pieces the nation holds (asked only when anNeedsPiece). Returns what
   was done, for the logs: 'kept', 'stamped', 'refused', 'club', 'pack', '' */
export function anSettle(n, before, now, club = false, own = []) {
  if (!isObj(n)) return '';
  const was = before && isObj(before.anth) ? before.anth : null, wasOk = anNorm(was);
  if (!('anth' in n) || n.anth == null) { delete n.anth; return ''; }
  const a = anNorm(n.anth);
  /* not a recipe: the one saved before stays (a newer composer's, which this server cannot read, is not new here) */
  if (!a) { if (was) n.anth = was; else delete n.anth; return 'refused'; }
  if (anPremium(a) && anMusic(a) !== anMusic(wasOk) && !club) { if (was) n.anth = was; else delete n.anth; return 'club'; }
  const piece = anNeedsPiece(n, before);
  if (piece && !(Array.isArray(own) && own.includes(piece))) { if (was) n.anth = was; else delete n.anth; return 'pack'; }
  const same = wasOk && anWhole(a) === anWhole(wasOk) && Number.isFinite(was.at) && was.at > 0;
  a.at = same ? was.at : now;
  n.anth = a;
  return same ? 'kept' : 'stamped';
}

/* a recorded anthem (n.anthR = {id, at}, the owner's ask of 7 December 2026): adopted only by an admin, for their own
   nation, or, when it was made for a nation (AN.RECFOR), by that nation's player (uid) alone; at is this server's clock
   when the recording is new, else the time saved before. Anyone may take theirs off. Anyone else's save keeps what was
   saved before. Returns what was done, for the logs: 'kept', 'stamped', 'off', 'refused', '' */
export function anRecSettle(n, before, now, admin = false, uid = '') {
  if (!isObj(n)) return '';
  const ok = r => isObj(r) && typeof r.id === 'string' && AN.REC.includes(r.id);
  const was = before && ok(before.anthR) ? { id: before.anthR.id, at: Number.isFinite(before.anthR.at) && before.anthR.at > 0 ? before.anthR.at : now } : null;
  if (!('anthR' in n) || n.anthR == null) { delete n.anthR; return was ? 'off' : ''; }
  const r = n.anthR;
  const forOne = ok(r) && Object.prototype.hasOwnProperty.call(AN.RECFOR, r.id) ? AN.RECFOR[r.id] : '';
  const may = forOne ? typeof uid === 'string' && uid !== '' && uid === forOne : admin;
  if (!ok(r) || (!may && (!was || r.id !== was.id))) { if (was) n.anthR = was; else delete n.anthR; return 'refused'; }
  const same = !!was && was.id === r.id;
  n.anthR = { id: r.id, at: same ? was.at : now };
  return same ? 'kept' : 'stamped';
}
