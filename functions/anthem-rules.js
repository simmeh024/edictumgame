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
 * The lyrics (anthL) and the drafts (anthD) live in the private and own halves, which only their player writes and
 * whose size the save already bounds; the page cleans them on every read (NORM_HOOKS).
 */
export const AN = {
  VERSION: 1,
  STYLES: ['orchestral', 'march', 'royal', 'medieval', 'folk', 'revolutionary', 'classical', 'modern', 'chorale', 'fanfare', 'waltz'],
  CLUB_STYLES: ['chorale', 'fanfare', 'waltz'],
  MOODS: ['triumphant', 'peaceful', 'solemn', 'patriotic', 'imperial', 'melancholic', 'heroic', 'mysterious'],
  INSTS: ['brass', 'strings', 'drums', 'piano', 'organ', 'flute', 'harp', 'choir', 'timpani', 'horns', 'bells', 'glock'],
  CLUB_INSTS: ['timpani', 'horns', 'bells', 'glock'],
  PERC: ['drums', 'timpani'],
  DURS: [15, 30, 45, 60],
  CLUB_DURS: [45, 60],
  TITLE: 60,
};
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const title = t => typeof t === 'string' ? t.replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, AN.TITLE) : '';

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
  const o = { nm: title(a.nm), s, v, st: a.st, mo: a.mo, k, sc: a.sc, bpm, du, ins };
  if (a.ly) o.ly = 1;
  return o;
}
/* the music alone (what the Club's rule looks at), and with the title (what a new adoption is) */
export const anMusic = a => a ? JSON.stringify([a.s, a.v, a.st, a.mo, a.k, a.sc, a.bpm, a.du, a.ins]) : '';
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
