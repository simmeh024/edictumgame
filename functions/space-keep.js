/* A settled colony never leaves a nation by a save (VIT-LPG31, 22 December 2026).
   A tab keeps the build it loaded, for days on a phone, and an older build drops what it does not know. The five Moon
   buildings of 21 December (an Oxygen Plant, say) made the whole colony unreadable to a tab from before that day: the
   tab took up the record its player had just saved on another device, dropped the colony, and its next save, on the
   right revision, wrote the nation without it. The player's Moon was empty and asked for a new landing.
   Demolishing a building (1 January 2027) takes its levels along, so levels are put back only where their building still
   stands as the record had it: otherwise the next building on that tile would have had them for nothing.
   The game has no way to give a settled colony up, so the server holds the saved one: whatever a page sends, a colony
   that has claimed land, put up a building or set out for a new site stays as the record had it, and so do its move,
   crates and levels where a page does not know them. The page is told (sp in the answer) and takes the colony up again
   (the game's spTakeBack). A fresh landing with nothing on it may still go: two landers can race for a site, and the
   later one is given back. Pure: the record is changed in place, nothing is read or written. */
const isPlain = v => !!v && typeof v === 'object' && !Array.isArray(v);
const KS = /^[0-9a-zA-M.:~]*$/, BS = /^[a-z]{2}[0-9a-z]{1,5}\.[0-9a-z]{1,5}\.[0-9a-z]{1,4}$/;
/* a body the game reads (spNorm: time, tile, claims, buildings) with something on it. One it cannot read is never held:
   the page would drop it at every load, and the player could not land again */
export function settledColony(o) {
  if (!isPlain(o) || !Number.isFinite(o.t) || o.t < 1.75e12 || !Number.isInteger(o.c) || o.c < 0) return false;
  if (typeof o.k !== 'string' || o.k.length > 3600 || !KS.test(o.k) || typeof o.b !== 'string' || o.b.length > 1200) return false;
  if (o.b && !o.b.split(',').every(e => BS.test(e))) return false;
  return !!(o.k || o.b || isPlain(o.mv));
}
/* an upgrade that has begun: it can no longer be called off, so only a page that does not know levels leaves them out */
const begun = (u, t, now) => u.split(',').some(e => { const m = parseInt(e.split('.')[1], 36); return m >= 0 && t + m * 60000 <= now; });
/* the saved record's upgrades ("<tile>.<start>.<minutes>") of the buildings ("<code><tile>.<start>.<minutes>") that the
   sent one still has, letter for letter; the others were demolished */
function standing(was, is) {
  if (typeof was.u !== 'string' || typeof was.b !== 'string') return '';
  const now = new Set(typeof is.b === 'string' ? is.b.split(',') : []), gone = new Set(was.b.split(',').filter(e => e && !now.has(e)).map(e => e.slice(2).split('.')[0]));
  return was.u.split(',').filter(e => !gone.has(e.split('.')[0])).join(',');
}
/* n: the record as sent, changed in place; before: the saved one. → what was put back, [] when nothing was */
export function spaceKeep(n, before, now) {
  const kept = [];
  if (!isPlain(n) || !isPlain(before) || !isPlain(before.sp) || n.founded !== before.founded) return kept;
  for (const id of ['moon', 'mars']) {
    const was = before.sp[id];
    if (!settledColony(was)) continue;
    const sp = isPlain(n.sp) ? n.sp : (n.sp = {}), is = sp[id];
    /* its landing time is the colony's own for life: another one is a new landing made by a page that had lost it */
    if (!isPlain(is) || is.t !== was.t) { sp[id] = was; if (id === 'moon') delete sp.op; kept.push(id); continue; }
    if (isPlain(was.mv) && !isPlain(is.mv)) { is.mv = was.mv; kept.push(id + '.mv'); if (was.cr && !is.cr) { is.cr = was.cr; kept.push(id + '.cr'); } }
    const moved = (isPlain(is.mv) ? is.mv.t : 0) !== (isPlain(was.mv) ? was.mv.t : 0);
    const u = was.u && !is.u && !moved ? standing(was, is) : '';
    if (u && begun(u, was.t, now)) { is.u = u; kept.push(id + '.u'); }
  }
  return kept;
}
/* the part of a nation every region reads (src/shim.js spaceText; test/colony-kept.test.mjs holds the two equal) */
export function spaceText(d) {
  if (!isPlain(d) || (!d.sp && !d.belt)) return '';
  const s = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
  return JSON.stringify({ sp: d.sp || null, belt: d.belt || null, mapc: s(d.mapc, 20), flag: { c: d.flag && Array.isArray(d.flag.c) ? d.flag.c.slice(0, 3) : [] }, pretitle: s(d.pretitle, 40) });
}
