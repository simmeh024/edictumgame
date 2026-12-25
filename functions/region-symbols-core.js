// Regional symbols, the rules (docs/region-symbols.md; 2026-12-24): what a set may be made of, when a region may vote and
// how a vote is counted. No reads and no writes, so the tests run it as it is. The drawings are the page's own
// (game/lazy/regsym.js), which holds the same things, colours and rules; test/region-symbols.test.mjs compares the two.
const DAY = 86400000, HOUR = 3600000;

/* the things a region may choose from: 64, each drawn in game/lazy/regsym.js */
export const SYM_THINGS = { owl: 'Owl', turtle: 'Sea turtle', swordfish: 'Swordfish', fox: 'Fox', stag: 'Stag', bear: 'Bear', hare: 'Hare', bull: 'Bull', ram: 'Ram',
  elephant: 'Elephant', camel: 'Camel', penguin: 'Penguin', whale: 'Whale', dolphin: 'Dolphin', octopus: 'Octopus', crab: 'Crab', seahorse: 'Seahorse', rooster: 'Rooster',
  swan: 'Swan', bee: 'Bee', butterfly: 'Butterfly', snail: 'Snail', frog: 'Frog', horse: 'Horse', lemon: 'Lemon', acorn: 'Acorn', olive: 'Olive branch', pine: 'Pine tree',
  palm: 'Palm tree', wheat: 'Ear of wheat', grapes: 'Bunch of grapes', pomegranate: 'Pomegranate', thistle: 'Thistle', tulip: 'Tulip', sunflower: 'Sunflower',
  mushroom: 'Mushroom', cactus: 'Cactus', pumpkin: 'Pumpkin', cherry: 'Cherry', chilli: 'Chilli pepper', windmill: 'Windmill', lantern: 'Lantern', amphora: 'Amphora',
  anchor: 'Anchor', lighthouse: 'Lighthouse', ship: 'Sailing ship', bell: 'Bell', key: 'Key', compass: 'Compass rose', helm: 'Ship’s wheel', hourglass: 'Hourglass',
  teapot: 'Teapot', book: 'Open book', anvil: 'Anvil', cogwheel: 'Cogwheel', castle: 'Castle', lyre: 'Lyre', drum: 'Drum', kite: 'Kite', barrel: 'Barrel',
  balloon: 'Hot-air balloon', candle: 'Candle', shell: 'Scallop shell', snowflake: 'Snowflake' };
/* and the colours: 24 */
export const SYM_COLS = { red: ['Red', '#C8102E'], crimson: ['Crimson', '#8E1B2F'], coral: ['Coral', '#F08D70'], amber: ['Amber', '#E07A2F'], gold: ['Gold', '#F2C230'],
  primrose: ['Primrose', '#F6E58D'], sand: ['Sand', '#CFAE72'], brown: ['Brown', '#6B4226'], green: ['Green', '#1E7B3C'], pine: ['Pine', '#15523C'], sage: ['Sage', '#87A37E'],
  mint: ['Mint', '#A9DCC3'], teal: ['Teal', '#0F6E67'], turq: ['Turquoise', '#35A79C'], sky: ['Sky blue', '#57A6DE'], ice: ['Ice', '#D3E7F2'], blue: ['Blue', '#1C4D9E'],
  navy: ['Navy', '#152450'], purple: ['Purple', '#5A2D82'], lilac: ['Lilac', '#B79AD6'], pink: ['Pink', '#E58FB0'], slate: ['Slate', '#44535F'], white: ['White', '#FFFFFF'],
  black: ['Black', '#1A1A1A'] };

/* vote: how long a vote runs; last: the last call before it closes; hold: how long a winner stays at least; again: the wait
   after a vote that changed nothing; call: the wait between two calls for suggestions; picks: the most suggestions on a
   ballot, min: the fewest; own: how many the Delegate may have in at once; line: the Delegate's sentence */
export const SYM = { vote: 3 * DAY, last: 12 * HOUR, hold: 60 * DAY, again: 7 * DAY, call: 3 * DAY, picks: 4, min: 2, own: 4, line: 100, max: 120 };

/* ── a set: a thing and two or three colours, [the field, the thing, the trim] ── */
const lum = hex => { const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
export const symContrast = (a, b) => { const x = lum(SYM_COLS[a][1]), y = lum(SYM_COLS[b][1]); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
/* the thing must read on its field, the trim must show on it */
export const SYM_READ = 3, SYM_SHOW = 1.25;
/* why a set cannot be: '' when it can, else what is wrong (th, co, same, read, show) */
export function symSetWhy(th, co) {
  if (!own(SYM_THINGS, th)) return 'th';
  if (!Array.isArray(co) || co.length < 2 || co.length > 3 || !co.every(c => own(SYM_COLS, c))) return 'co';
  if (new Set(co).size !== co.length) return 'same';
  if (symContrast(co[0], co[1]) < SYM_READ) return 'read';
  if (co[2] && symContrast(co[0], co[2]) < SYM_SHOW) return 'show';
  return '';
}
/* no two regions have the same thing, nor the same colours, in whatever order */
export const symKey = co => co.slice().sort().join('-');
/* taken: {region: {th, co}}. Which region has this thing, or these colours, other than reg itself: {th: region, co: region} */
export function symTakenBy(taken, reg, th, co) {
  const out = {};
  for (const [r, s] of Object.entries(taken || {})) {
    if (r === reg || !s) continue;
    if (s.th === th) out.th = r;
    if (Array.isArray(s.co) && symKey(s.co) === symKey(co)) out.co = r;
  }
  return out;
}

/* ── the count: v.o the suggestions on the ballot, v.vo {uid: {v: the one chosen (its place), or -1 for none of them}}.
   Only the votes of members with a seat at the close count (seats, a Set), one each. The most votes win. On a tie the
   Delegate decides: the one of the tied it voted for, else the one it put higher on the ballot, and none of these last.
   A suggestion another region took while the vote ran (gone, a Set of places) cannot win: the next one does.
   → {w: the winner's place, or -1, n: votes for each, nn: votes for none of these, k: votes in all, tie: 1 when the Delegate
   decided} ── */
export function symCount(v, seats, D, gone = new Set()) {
  const o = v.o || [], n = o.map(() => 0);
  let nn = 0, k = 0;
  for (const [u, x] of Object.entries(v.vo || {})) {
    if (!seats.has(u) || !x) continue;
    if (x.v === -1) { nn++; k++; } else if (Number.isInteger(x.v) && x.v >= 0 && x.v < o.length) { n[x.v]++; k++; }
  }
  if (!k) return { w: -1, n, nn, k };
  const rows = n.map((c, i) => ({ i, c })).filter(r => !gone.has(r.i)).concat({ i: -1, c: nn });
  const top = Math.max(...rows.map(r => r.c)), tied = top > 0 ? rows.filter(r => r.c === top) : [{ i: -1 }];
  const dv = D && v.vo && v.vo[D] ? v.vo[D].v : null, w = (tied.find(r => r.i === dv) || tied[0]).i;
  return { w, n, nn, k, ...(tied.length > 1 ? { tie: 1 } : {}) };
}

/* ── words, for the chat's lines ── */
export const symThe = th => 'the ' + SYM_THINGS[th].charAt(0).toLowerCase() + SYM_THINGS[th].slice(1);
export const symAnd = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1];
export const symColWords = co => { const w = symAnd(co.map(c => SYM_COLS[c][0].toLowerCase())); return w.charAt(0).toUpperCase() + w.slice(1); };
