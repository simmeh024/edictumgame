// A small Cloudspine for the Games' tests: six player nations with teams and bids, and the packed game the server itself
// loads (functions/exile-world.js) to read them with, as the server and as a player's page.
import { gameSource } from '../game/source.mjs';
import { exileSource } from '../tools/exile-source.mjs';
import { createExileWorld } from '../functions/exile-world.js';
import { GAMES_EPOCH, GAMES_V5, weekStart } from '../functions/games-settle.js';

export const SRC = exileSource(gameSource()), V = GAMES_V5, DAY = 864e5;
export const same = v => JSON.parse(JSON.stringify(v));
const KEYS = ['civil', 'econ', 'pol', 'wealth', 'equal', 'health', 'edu', 'safety', 'crime', 'env', 'relig', 'cons', 'happy', 'mil', 'corrupt', 'tax', 'culture', 'tour', 'sci', 'weird'];
export const stats = v => Object.fromEntries(KEYS.map((k, i) => [k, Math.max(5, Math.min(95, v + (i * 7) % 11))]));
export const EVS = ['national', 'athletics', 'olympiad', 'cookery', 'song', 'chess', 'regatta', 'strongman', 'architecture', 'debate', 'tattoo', 'marathon', 'flowers', 'fire', 'tug', 'choir', 'inventors', 'paperwork'];
/* a nation of Cloudspine as it is saved: strength v, people pop, its team entered in the weeks given, its bids */
export const nation = (id, v, pop, { weeks = [V], bids = [], ...more } = {}) => ({
  id, hidden: false, n: { reg: 'cloudspine', name: 'Land of ' + id, capital: id + ' City', demonym: id, pop, popAt: weekStart(V), founded: GAMES_EPOCH, updatedAt: weekStart(V + 1) - DAY, s: stats(v), claims: [],
    games: { en: weeks.map(e => ({ e, t: weekStart(e) + DAY, f: '', sc: Object.fromEntries(EVS.map(k => [k, v])), es: 0 })), bids, ref: [], cl: [], hc: [], med: { g: 0, s: 0, b: 0 } }, ...more },
});
export const bid = (s, more = {}) => ({ e: V, t: weekStart(V) - 2 * DAY, s, ...more });
const pact = { alli: { name: 'The Pact', t: GAMES_EPOCH, inv: [{ id: 'ann', t: GAMES_EPOCH + 1 }] } };
/* bob and ann bid together (400 + 380); cat alone is stronger than either, and loses */
export const ROWS = () => [
  nation('bob', 60, 900, { ...pact, bids: [bid(400, { co: 'ann', ct: weekStart(V) - DAY })] }),
  nation('ann', 55, 400, { allyOf: 'bob', bids: [bid(380, { co: 'bob', ct: weekStart(V) - DAY + 1 })] }),
  nation('cat', 80, 700, { bids: [bid(500)] }),
  nation('dan', 40, 300), nation('eve', 90, 20), nation('fay', 20, 10),
];
export const world = (rows, now) => createExileWorld({ rows, sieges: [], dhaluun: null }, { now, source: SRC, timeout: 120e3 });
export const G5 = w => w.probe().G5, names = L => same(L.map(r => r.p.n.name));
/* a player's page: nation id with full stores, in the world, with the server's weeks behind S.db */
export function player(id, now, docs, change = r => r) {
  const w = world(ROWS().map(change), now), G = w.game(), n = G.S.world[id];
  delete G.S.world[id]; G.S.nation = n; G.S.uid = id;
  n.stock = { food: 0, timber: 0, iron: 0, oil: 0, goods: 0 };
  const asked = [];
  G.S.db = { doc: p => ({ get: async () => { asked.push(p); const d = docs[p]; return { exists: !!d, data: () => d }; } }) };
  return { w, G, n, asked, claim: () => same(G5(w).claimGames(n, now)) };
}
