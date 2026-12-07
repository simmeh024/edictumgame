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
 * The lyrics (anthL) and the drafts (anthD) live in the private and own halves, which only their player writes and
 * whose size the save already bounds; the page cleans them on every read (NORM_HOOKS).
 */
export const AN = {
  VERSION: 1,
  STYLES: ['orchestral', 'march', 'royal', 'medieval', 'folk', 'revolutionary', 'classical', 'modern', 'chorale', 'fanfare', 'waltz', 'rock', 'kpop', 'cyberpunk',
    'baroque', 'shanty', 'lullaby', 'opera', 'bigband', 'tango'],
  CLUB_STYLES: ['chorale', 'fanfare', 'waltz'],
  MOODS: ['triumphant', 'peaceful', 'solemn', 'patriotic', 'imperial', 'melancholic', 'heroic', 'mysterious', 'energetic', 'dark'],
  INSTS: ['brass', 'strings', 'drums', 'piano', 'organ', 'flute', 'harp', 'choir', 'timpani', 'horns', 'bells', 'glock',
    'guitar', 'bassgtr', 'kit', 'synth', 'synpad', 'epiano', 'pipes', 'accord'],
  CLUB_INSTS: ['timpani', 'horns', 'bells', 'glock', 'synpad', 'epiano', 'pipes', 'accord'],
  PERC: ['drums', 'timpani', 'kit'],
  DURS: [15, 30, 45, 60],
  CLUB_DURS: [45, 60],
  TITLE: 60,
  MV_MAX: 400,
  MV_STEP: 7,
  MV_T: 6000,
  /* the recorded anthems (src/anthems/, AN_REC in the game): only an admin adopts one (anRecSettle) */
  REC: ['boomboom'],
};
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
  const o = { nm: title(a.nm), s, v, st: a.st, mo: a.mo, k, sc: a.sc, bpm, du, ins };
  if (mv.length) o.mv = mv;
  if (a.ly) o.ly = 1;
  return o;
}
/* the music alone (what the Club's rule looks at), and with the title (what a new adoption is) */
export const anMusic = a => a ? JSON.stringify([a.s, a.v, a.st, a.mo, a.k, a.sc, a.bpm, a.du, a.ins].concat(a.mv && a.mv.length ? [a.mv] : [])) : '';
const anWhole = a => a ? anMusic(a) + '|' + a.nm : '';
export const anPremium = a => !!a && (AN.CLUB_STYLES.includes(a.st) || a.ins.some(i => AN.CLUB_INSTS.includes(i)) || AN.CLUB_DURS.includes(a.du));

/* whether this save's anthem needs the Club read: new Club music */
export function anNeedsClub(n, before) {
  if (!isObj(n) || !('anth' in n)) return false;
  const a = anNorm(n.anth), b = before && anNorm(before.anth);
  return !!a && anPremium(a) && anMusic(a) !== anMusic(b);
}

/* settle the record's anthem (n, changed in place) against the one saved before; club: whether the player is in the Club
   now (asked only when anNeedsClub). Returns what was done, for the logs: 'kept', 'stamped', 'refused', 'club', '' */
export function anSettle(n, before, now, club = false) {
  if (!isObj(n)) return '';
  const was = before && isObj(before.anth) ? before.anth : null, wasOk = anNorm(was);
  if (!('anth' in n) || n.anth == null) { delete n.anth; return ''; }
  const a = anNorm(n.anth);
  /* not a recipe: the one saved before stays (a newer composer's, which this server cannot read, is not new here) */
  if (!a) { if (was) n.anth = was; else delete n.anth; return 'refused'; }
  if (anPremium(a) && anMusic(a) !== anMusic(wasOk) && !club) { if (was) n.anth = was; else delete n.anth; return 'club'; }
  const same = wasOk && anWhole(a) === anWhole(wasOk) && Number.isFinite(was.at) && was.at > 0;
  a.at = same ? was.at : now;
  n.anth = a;
  return same ? 'kept' : 'stamped';
}

/* a recorded anthem (n.anthR = {id, at}, the owner's ask of 7 December 2026): adopted only by an admin, for their own
   nation; at is this server's clock when the recording is new, else the time saved before. Anyone may take theirs off.
   Anyone else's save keeps what was saved before. Returns what was done, for the logs: 'kept', 'stamped', 'off', 'refused', '' */
export function anRecSettle(n, before, now, admin = false) {
  if (!isObj(n)) return '';
  const ok = r => isObj(r) && typeof r.id === 'string' && AN.REC.includes(r.id);
  const was = before && ok(before.anthR) ? { id: before.anthR.id, at: Number.isFinite(before.anthR.at) && before.anthR.at > 0 ? before.anthR.at : now } : null;
  if (!('anthR' in n) || n.anthR == null) { delete n.anthR; return was ? 'off' : ''; }
  const r = n.anthR;
  if (!ok(r) || (!admin && (!was || r.id !== was.id))) { if (was) n.anthR = was; else delete n.anthR; return 'refused'; }
  const same = !!was && was.id === r.id;
  n.anthR = { id: r.id, at: same ? was.at : now };
  return same ? 'kept' : 'stamped';
}
