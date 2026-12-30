// The strength of a bid to host the Games (VIT-NUYVO): it was cut to 600 when a nation was read and when a bid was raised,
// so every nation with some 100 buildings bid 600 and a raise added nothing. From GM_BID_V a bid counts in full; the weeks
// before keep the 600, so no host that has been chosen changes; a bid already cut gets its strength back.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
function fn(name) {
  const at = html.indexOf('\nfunction ' + name + '(');
  assert.ok(at >= 0, name + ' is found');
  let i = html.indexOf('{', at), depth = 0;
  for (; i < html.length; i++) { if (html[i] === '{') depth++; else if (html[i] === '}' && --depth === 0) break; }
  return html.slice(at + 1, i + 1);
}
function line(start) {
  const at = html.indexOf('\n' + start);
  assert.ok(at >= 0, start + ' is found');
  return html.slice(at + 1, html.indexOf('\n', at + 1));
}
const WEEK = 7 * 864e5, EPOCH = Date.UTC(2026, 0, 5), V = +line('const GM_BID_V=').match(/GM_BID_V=(\d+)/)[1];
/* the real functions around a region of nations: { id, dev, cities, bids }, culture 80, tourism 70, wealth 60 */
function region(rows, me = rows[0].id) {
  const c = vm.createContext({ ROWS: rows, ME: me });
  vm.runInContext(`
    const GAMES_EPOCH=${EPOCH},GAMES_WEEK=${WEEK},GAME_EVENTS={chess:{n:'Chess'}},GM_NAMES=[],NPC_HOSTS=['npc'],NPC_BY_ID={npc:{name:'Npc'}};
    const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),gmTrClean=()=>null,gmTacClean=()=>null,gmSwapParse=()=>null,gmMsOk=()=>false,myId=()=>ME,cabFx=()=>({games:0});
    ${line('const edOf=')}
    ${line('const edStart=')}
    ${line('const GM_BID_V=')}
    ${line('const C3_QMAX=')}
    ${fn('normGames')}
    ${fn('gamesBids')}
    ${fn('npcHost')}
    ${fn('gamesHost')}
    ${fn('bidStrength')}
    ${fn('gmBidMend')}
    ${fn('c3Raised')}
    const row=id=>ROWS.find(r=>r.id===id),ctxOf=id=>({dev:row(id).dev}),territory=()=>({byId:{[ME]:0}}),cityState=()=>({agg:[{cities:row(ME).cities}]});
    const NAT=ROWS.map(r=>({id:r.id,me:r.id===ME,n:{name:r.id,s:{culture:80,tour:70,wealth:60},games:normGames({games:{bids:r.bids}})}}));
    ROWS.forEach((r,i)=>r.bids.forEach((b,j)=>{if(b.r)NAT[i].n.games.bids[j].r=b.r;}));
    const allNations=()=>NAT;this.X={gamesBids,gamesHost,bidStrength,gmBidMend,c3Raised,gmBidCap,GM_BID_MAX,GM_BID_V,me:NAT.find(x=>x.me).n};`, c);
  return c.X;
}
const T = V => EPOCH + (V - 1) * WEEK + 2 * 864e5;

test('the first week in full is the one open for bids when it was fixed, Monday 4 January 2027', () => {
  assert.equal(EPOCH + V * WEEK, Date.UTC(2027, 0, 4));
});

test('two large nations: each bid keeps its own strength, and the strongest hosts', () => {
  const X = region([{ id: 'early', dev: 150, cities: 20, bids: [{ e: V, t: T(V), s: 730 }] }, { id: 'strong', dev: 300, cities: 30, bids: [{ e: V, t: T(V) + 5000, s: 1230 }] }]);
  assert.deepEqual([...X.gamesBids(V)].map(b => [b.id, b.s]), [['strong', 1230], ['early', 730]]);
  assert.equal(X.gamesHost(V).id, 'strong');
});

test('a raise adds its 12 points above 600, each time', () => {
  const X = region([{ id: 'big', dev: 200, cities: 20, bids: [{ e: V, t: T(V), s: 880 }] }]), b = X.me.games.bids[0];
  assert.equal(X.bidStrength(X.me), 880);
  const got = [];
  for (let i = 0; i < 3; i++) { b.s = X.c3Raised(X.me, b); b.r = (b.r || 0) + 1; got.push(b.s); }
  assert.deepEqual(got, [892, 904, 916]);
});

test('a bid cut to 600 gets its strength back, with the raises paid for; a smaller one stays', () => {
  const cut = r => { const X = region([{ id: 'big', dev: 200, cities: 20, bids: [{ e: V, t: T(V), s: 600, r }] }]); X.gmBidMend(X.me, T(V)); return X.me.games.bids[0].s; };
  assert.deepEqual([cut(0), cut(1), cut(3)], [880, 892, 916]);
  const small = region([{ id: 's', dev: 200, cities: 20, bids: [{ e: V, t: T(V), s: 410 }] }]); small.gmBidMend(small.me, T(V));
  assert.equal(small.me.games.bids[0].s, 410, 'only a cut bid is mended');
  const weak = region([{ id: 'w', dev: 10, cities: 1, bids: [{ e: V, t: T(V), s: 600 }] }]); weak.gmBidMend(weak.me, T(V));
  assert.equal(weak.me.games.bids[0].s, 600, 'never less than it was');
  const later = region([{ id: 'l', dev: 200, cities: 20, bids: [{ e: V + 1, t: T(V + 1), s: 600 }] }]); later.gmBidMend(later.me, T(V + 1));
  assert.equal(later.me.games.bids[0].s, 600, 'a true 600 in a later week stays');
  const none = region([{ id: 'n', dev: 1, cities: 1, bids: [] }]); none.gmBidMend(none.me, T(V)); none.gmBidMend({}, T(V));
  assert.match(fn('gamesEnter'), /gmBidMend\(n,now\);\n\}$/, 'at every save, through gamesEnter');
});

test('a week before keeps 600 and so its host: the first of two cut bids', () => {
  const e = V - 1, X = region([{ id: 'first', dev: 150, cities: 20, bids: [{ e, t: T(e), s: 730 }] }, { id: 'second', dev: 300, cities: 30, bids: [{ e, t: T(e) + 5000, s: 1230 }] }]);
  assert.deepEqual([...X.gamesBids(e)].map(b => [b.id, b.s]), [['first', 600], ['second', 600]]);
  assert.equal(X.gamesHost(e).id, 'first');
});

test('a made-up strength is still held, above what a nation with every city full can reach', () => {
  const X = region([{ id: 'x', dev: 1, cities: 1, bids: [{ e: V, t: T(V), s: 1e9 }, { e: V + 1, t: T(V), s: -5 }, { e: V + 2, t: T(V), s: 'x' }] }]);
  assert.deepEqual([...X.me.games.bids].map(b => b.s), [X.GM_BID_MAX, 0, 0]);
  assert.ok(X.GM_BID_MAX > 250 + (3 * 25 + 5) * 220, '220 cities of 25 buildings');
});
