// The first day: what nations did in their first twenty-four hours, and whether their players were still there a week later.
// The game keeps the first time a nation ever did each thing (n.tlf, the lifetime tally's), so this can be told for nations
// long after the day, however full their lists have grown. Stayed is as the page counts it elsewhere: saved a week or more
// after founding. It shows what goes together, never what caused it: a player who means to stay also does more.
// Pure: rowFirst is handed the record as functions/stats.js nationRow joins it, firstDay the rows.
const DAY = 86400000;
export const FIRST_BACK = 60, FIRST_OLD = 7;   // nations founded in the last sixty days, and a week ago or more
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : null;
/* the things looked at, each by the tally keys that tell it; a page is counted when its player first opened it */
export const FIRST = {
  topics2: ['iss:', 2], topics4: ['iss:', 4],
  claim: ['claim'], build: ['build'], exp: ['exp'], desk: ['ddt'], brief: ['brf'], market: ['mkt'], cache: ['svc'],
  trade: ['deal', 'dealok', 'log:trade'], letter: ['dm'], peep: ['flk'], ally: ['log:alfound', 'log:aljoin', 'log:aladmit'], vote: ['asm:vote'], spy: ['spy'],
  design: ['cz'], certamen: ['ctin', 'ctvote'], riddle: ['rdl'],
  pmap: ['view:map'], pregion: ['view:region'], pnation: ['view:nation'], pcustom: ['view:customise'], pshop: ['view:shop'], pachs: ['view:achievements'], phelp: ['view:help'],
};
export const FIRST_KEYS = Object.keys(FIRST);
/* the subjects an edict can be about: iss:<subject>, not iss:chain, iss:nb or iss:ny */
const NOT_TOPIC = new Set(['iss:chain', 'iss:nb', 'iss:ny']);
/* a row's part: fd, what it did on its first day (positions in FIRST_KEYS), or nothing for a nation too old, without a
   tally, or not past its first day yet */
export function rowFirst(r, now) {
  const f0 = Number(r.founded) || 0, F = obj(r.tlf);
  if (!F || !(f0 > now - FIRST_BACK * DAY) || f0 > now - DAY) return {};
  const in1 = t => typeof t === 'number' && t >= f0 - 60000 && t <= f0 + DAY, fd = [];
  const topics = Object.keys(F).filter(k => k.startsWith('iss:') && !NOT_TOPIC.has(k) && in1(F[k])).length;
  FIRST_KEYS.forEach((k, i) => { const w = FIRST[k]; if (w[1] > 0 ? topics >= w[1] : w.some(x => in1(F[x]))) fd.push(i); });
  return { fd };
}
/* {of, stayed, k: {<thing>: [did it, of them stayed]}, by: [[things done from, to, nations, stayed] …]} */
export const FIRST_BANDS = [[0, 2], [3, 5], [6, 9], [10, FIRST_KEYS.length]];
export function firstDay(R, now) {
  const L = R.filter(x => x.fd && x.founded <= now - FIRST_OLD * DAY), stay = x => x.t - x.founded >= FIRST_OLD * DAY, k = {};
  const two = l => [l.length, l.filter(stay).length];
  FIRST_KEYS.forEach((key, i) => { k[key] = two(L.filter(x => x.fd.includes(i))); });
  return { of: L.length, stayed: L.filter(stay).length, k, by: FIRST_BANDS.map(([a, b]) => [a, b, ...two(L.filter(x => x.fd.length >= a && x.fd.length <= b))]) };
}
