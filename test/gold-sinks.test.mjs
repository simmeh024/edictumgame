// Gold sinks (game/parts/js/2026-12-15-gold-sinks.js, 15 December 2026): an alliance's gold vault, filled by members'
// gold pledges and spent on gildings, and sponsoring the Games with gold bars (the biggest offer wins and adds an
// event; every other comes back). The pledge hook and the record's pledge filter in "pledges to the treasury" take gold
// too, and the game's copy of the vault rules matches the server's (functions/alliance-rules.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as R from '../functions/alliance-rules.js';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const PART = fs.readFileSync(new URL('../game/parts/js/2026-12-15-gold-sinks.js', import.meta.url), 'utf8');
function fn(name) {
  const at = html.indexOf('\nfunction ' + name + '(');
  assert.ok(at >= 0, name + ' is found');
  let i = html.indexOf('{', at), depth = 0;
  for (; i < html.length; i++) { if (html[i] === '{') depth++; else if (html[i] === '}' && --depth === 0) break; }
  return html.slice(at + 1, i + 1);
}
function constOf(name) {
  const at = html.indexOf('const ' + name + '=');
  assert.ok(at >= 0, name + ' is found');
  let i = html.indexOf('{', at), depth = 0;
  for (; i < html.length; i++) { const ch = html[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return JSON.parse(JSON.stringify(vm.runInNewContext('(' + html.slice(html.indexOf('{', at), i + 1) + ')')));
}
const AL_RULES = constOf('AL_RULES');
const WEEK = 7 * 864e5, EPOCH = Date.UTC(2026, 0, 5);
const POOL = ['athletics', 'olympiad', 'cookery', 'song', 'chess', 'regatta', 'strongman', 'architecture', 'debate', 'tattoo', 'marathon', 'flowers'];

test('the game’s vault rules match the server’s', () => {
  assert.deepEqual(AL_RULES.gold, R.AL_GOLD);
  assert.deepEqual(AL_RULES.gild, R.AL_GILD);
  assert.ok(R.AL_GILD.hall.cost.every((c, i, a) => c > 0 && (i === 0 || c > a[i - 1])), 'each level of the hall costs more');
});

/* the part in a sandbox: the game around it stubbed, the world's nations in W */
function sandbox(o = {}) {
  const c = vm.createContext({ Math, JSON, Object, Array, Number, String, Date, isFinite });
  c.W = o.nations || [];
  c.HELD = o.held ?? 100;
  c.RARE = [];
  c.TOASTS = [];
  vm.runInContext(`
    const DAY=864e5,GAMES_EPOCH=${EPOCH},GAMES_WEEK=${WEEK};var OBS=false;
    const AL_RULES=${JSON.stringify(AL_RULES)};
    const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),num0=v=>Number(v)||0,fmt0=v=>String(Math.round(v)),esc=s=>String(s),cap1=s=>s[0].toUpperCase()+s.slice(1);
    ${fn('hash')}
    ${fn('rng')}
    const GAME_EVENTS=Object.fromEntries(['national',...${JSON.stringify(POOL)}].map(k=>[k,{n:k==='national'?'':k[0].toUpperCase()+k.slice(1)}]));
    const gmEvOk=k=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(GAME_EVENTS,k);
    const gmPool=e=>${JSON.stringify(POOL)};
    const edOf=t=>Math.floor((t-GAMES_EPOCH)/GAMES_WEEK),edStart=e=>GAMES_EPOCH+e*GAMES_WEEK,edName=e=>'the Games of week '+e;
    function edDrawn(e){return ['national','athletics','olympiad','cookery','song','chess'];}
    var SWAP=null;
    function edEvents(e){const d=edDrawn(e);if(SWAP){const i=d.indexOf(SWAP[0]);d[i]=SWAP[1];}return d;}
    function normGames(d){return {en:[],bids:[],ref:[],cl:[],hc:[],med:{g:0,s:0,b:0}};}
    function claimGames(n,now){return [];}
    function gamesPending(n,now){return false;}
    function gamesEnter(n,now){n.games=n.games||{en:[],bids:[],ref:[],cl:[],hc:[],med:{g:0,s:0,b:0}};}
    const S={nation:null,view:'games'},AL={};
    const myId=()=>'me',allNations=()=>W.map(x=>x.me?{...x,n:S.nation}:x),clone=o=>JSON.parse(JSON.stringify(o));
    function rareNow(n,r){return HELD+((n&&n._r)||0);}
    function rareAdd(n,r,by){RARE.push(by);n._r=(n._r||0)+by;}
    function commit(n){S.nation=n;}
    function render(){}
    function toast(t){TOASTS.push(t);}
    const flagSVG=()=>'<svg></svg>',resIco=()=>'',nameOf=id=>id;
    function alTreasuryHTML(A){return '<div>tr</div><h3 class="lbl-h dp-h3">Projects</h3>';}
    function alBanner(D,cls){return '<span class="al-ban'+(cls?' '+cls:'')+'"><svg></svg></span>';}
    function alSeatSVG(A){return '<svg class="al-seat al-th-def" aria-label="The seat">';}
    const AL_LOG={},AL_GLYPH={};
    const alPending=A=>[],alMay=()=>true,alWho=()=>'Second',alBusy=()=>'',alById=()=>null,alMine=()=>null;
    const document={addEventListener(){},getElementById(){return null;}},window={};
  ` + PART + `
  ;this.X={GSP_V,GSP_MIN,GSP_MAX,gamesSponsors,gamesSponsor,gspEventOf,gspEvent,gspOffer,gspRaise,gspPick,gspClaim,gspMine,alGildAt,alGoldDonors,alVaultHTML,setNation:n=>{S.nation=n;},S,setSwap:p=>{SWAP=p;}};`, c);
  return c;
}
const at = (e, h = 30) => EPOCH + e * WEEK + h * 3600e3;
const nation = (id, sp, extra) => ({ id, npc: false, n: { name: id.toUpperCase(), flag: {}, games: { spo: sp } }, ...extra });

test('sponsors: the biggest offer made before the week began wins, the earliest of equal ones; late, small, odd and computer offers do not count', () => {
  const c = sandbox({ nations: [
    nation('a', [{ e: 50, g: 20, t: at(49), ev: 'regatta' }]),
    nation('b', [{ e: 50, g: 30, t: at(49, 60), ev: 'tattoo' }]),
    nation('c', [{ e: 50, g: 30, t: at(49, 50), ev: 'debate' }]),
    nation('late', [{ e: 50, g: 90, t: at(50, 1), ev: 'debate' }]),
    nation('small', [{ e: 50, g: 4, t: at(49), ev: 'debate' }]),
    nation('nat', [{ e: 50, g: 99, t: at(49), ev: 'national' }]),
    { id: 'npc', npc: true, n: { games: { spo: [{ e: 50, g: 150, t: at(49), ev: 'debate' }] } } }
  ] });
  const X = c.X, L = X.gamesSponsors(50);
  assert.deepEqual([...L.map(o => o.id)], ['c', 'b', 'a']);
  assert.equal(X.gamesSponsor(50).id, 'c');
  assert.equal(X.gamesSponsor(X.GSP_V - 1), null, 'nobody sponsors a week before GSP_V');
});

test('the sponsor’s event joins the week: its pick, or the first free one in a fixed order when the host swapped it in; no sponsor, no change', () => {
  const c = sandbox({ nations: [nation('a', [{ e: 50, g: 10, t: at(49), ev: 'regatta' }])] });
  const ev = e => JSON.parse(JSON.stringify(vm.runInContext(`edEvents(${e})`, c)));
  assert.deepEqual(ev(50), ['national', 'athletics', 'olympiad', 'cookery', 'song', 'chess', 'regatta']);
  assert.equal(c.X.gspEvent(50), 'regatta');
  assert.deepEqual(ev(51), ['national', 'athletics', 'olympiad', 'cookery', 'song', 'chess'], 'a week nobody sponsors');
  c.X.setSwap(['chess', 'regatta']);
  const d = ev(50), k = d[d.length - 1];
  assert.equal(d.length, 7); assert.notEqual(k, 'regatta'); assert.ok(POOL.includes(k)); assert.equal(new Set(d).size, 7, 'no event twice');
  assert.equal(c.X.gspEvent(50), k, 'the same fallback every time');
});

test('the record keeps good offers and the weeks settled, and drops the rest', () => {
  const c = sandbox();
  const out = vm.runInContext(`normGames(${JSON.stringify({ games: { spo: [
    { e: 50, g: 12, t: 5, ev: 'regatta' }, { e: 51, g: 4, t: 5, ev: 'regatta' }, { e: 52, g: 201, t: 5, ev: 'regatta' }, { e: 53, g: 9, t: 5, ev: 'national' },
    { e: 54, g: 9, t: 5, ev: 'constructor' }, { e: 55, g: 9.5, t: 5, ev: 'regatta' }, { e: 56, g: 9, ev: 'regatta' }], spd: [49, 'x', 50] } })})`, c);
  assert.deepEqual(JSON.parse(JSON.stringify(out.spo)), [{ e: 50, g: 12, t: 5, ev: 'regatta' }]);
  assert.deepEqual(JSON.parse(JSON.stringify(out.spd)), [49, 50]);
  assert.equal(vm.runInContext(`'spo' in normGames({games:{}})`, c), false);
});

test('offering pays at once; a second offer, too little, more than held, an event already drawn are refused; raising caps at the most; the event can change', () => {
  const now = at(49), c = sandbox({ held: 40, nations: [{ id: 'me', me: true, npc: false }] }), X = c.X;
  X.setNation({ name: 'Me', games: { en: [], bids: [], ref: [], cl: [], hc: [], med: { g: 0, s: 0, b: 0 } } });
  vm.runInContext(`Date.now=()=>${now}`, c);
  assert.equal(X.gspOffer(3, 'regatta'), false); assert.match(X.S.gamesMsg, /5 gold bars or more/);
  assert.equal(X.gspOffer(41, 'regatta'), false); assert.match(X.S.gamesMsg, /You hold 40 gold bars/);
  assert.equal(X.gspOffer(10, 'chess'), false, 'the draw holds the chess already');
  assert.equal(X.gspOffer(10, 'national'), false);
  assert.equal(X.gspOffer(10, 'regatta'), true);
  assert.deepEqual([...c.RARE], [-10]);
  assert.deepEqual(JSON.parse(JSON.stringify(X.S.nation.games.spo)), [{ e: 50, g: 10, t: now, ev: 'regatta' }]);
  assert.equal(X.gspOffer(10, 'tattoo'), false); assert.match(X.S.gamesMsg, /already offered/);
  assert.equal(X.gspRaise(5), true); assert.equal(X.gspMine(X.S.nation, 50).g, 15); assert.deepEqual([...c.RARE], [-10, -5]);
  assert.equal(X.gspPick('tattoo'), true); assert.equal(X.gspMine(X.S.nation, 50).ev, 'tattoo');
  assert.equal(X.gspPick('song'), false, 'the draw holds the song already');
  c.HELD = 500; assert.equal(X.gspRaise(200), false); assert.match(X.S.gamesMsg, /can rise by 185 gold bars more/);
  assert.equal(X.gspRaise(185), true); assert.equal(X.gspMine(X.S.nation, 50).g, X.GSP_MAX);
  assert.equal(X.gspRaise(1), false); assert.match(X.S.gamesMsg, /at the most/);
});

test('once the week begins a lost offer comes back in full, a winning one is spent, and each week is settled once', () => {
  const c = sandbox({ nations: [
    { id: 'me', me: true, npc: false },
    nation('rich', [{ e: 50, g: 60, t: at(49), ev: 'debate' }])
  ] }), X = c.X;
  X.setNation({ name: 'Me', games: { spo: [{ e: 50, g: 25, t: at(49, 10), ev: 'regatta' }, { e: 51, g: 8, t: at(50, 2), ev: 'tattoo' }] } });
  const pend = t => vm.runInContext(`gamesPending(S.nation,${t})`, c);
  assert.equal(pend(at(49, 100)), false, 'not before the week begins');
  assert.equal(pend(at(50)), true);
  let notes = vm.runInContext(`claimGames(S.nation,${at(50)})`, c);
  assert.deepEqual([...c.RARE], [25]); assert.match(notes.join(' '), /was not the biggest, and your 25 gold bars came back/);
  assert.deepEqual([...X.S.nation.games.spd], [50]);
  notes = vm.runInContext(`claimGames(S.nation,${at(50, 50)})`, c);
  assert.deepEqual([...c.RARE], [25], 'settled once'); assert.equal(notes.length, 0);
  /* week 51: the only offer, so it wins: nothing comes back */
  notes = vm.runInContext(`claimGames(S.nation,${at(51)})`, c);
  assert.deepEqual([...c.RARE], [25]); assert.match(notes.join(' '), /Me sponsors the Games of week 51: .*Tattoo joins the programme/);
  assert.equal(pend(at(51, 40)), false);
});

test('the vault: gildings clamp to their levels, donors sort by gold, and the banner and the seat take the gilt', () => {
  const c = sandbox(), X = c.X;
  assert.equal(X.alGildAt({ gd: { hall: 7 } }, 'hall'), 3); assert.equal(X.alGildAt({ gd: {} }, 'banner'), 0); assert.equal(X.alGildAt({ gd: { nope: 2 } }, 'nope'), 0);
  assert.deepEqual(X.alGoldDonors({ dn: { a: { au: 3 }, b: { au: 12 }, c: { goods: 50 }, d: { au: 3 } } }).map(o => o.id + ':' + o.g), ['b:12', 'a:3', 'd:3']);
  const ban = D => vm.runInContext(`alBanner(${JSON.stringify(D)},'sm')`, c);
  assert.match(ban({ gd: { banner: 1 } }), /class="al-ban al-gilt sm"/);
  assert.doesNotMatch(ban({ gd: {} }), /al-gilt/);
  const seat = l => vm.runInContext(`alSeatSVG({doc:{gd:{hall:${l}}}})`, c);
  assert.match(seat(2), /class="al-seat als-gilt als-gilt-2 al-th-def"/); assert.match(seat(2), /gilded to its roofs/);
  assert.doesNotMatch(seat(0), /als-gilt/);
  X.setNation({ name: 'Me' });
  const tr = vm.runInContext(`alTreasuryHTML({id:'A1',name:'Gilt League',srv:true,doc:{au:30,gd:{banner:1},dn:{me:{au:30}}}})`, c);
  assert.ok(tr.indexOf('Gold vault') < tr.indexOf('Projects'), 'the vault stands before the projects');
  assert.match(tr, /<b>30<\/b> gold bars in the vault/); assert.match(tr, /Gilded Banner[\s\S]*Gilded\./); assert.match(tr, /Level 1: 40 gold bars from the vault · 10 gold bars short/);
  assert.match(tr, /Gold given: me \(30\)/);
});

test('the pledge hook takes whole gold bars from the gold held, at most a pledge’s worth, and the record keeps gold pledges', () => {
  const src = html.slice(html.indexOf('/* ── pledges to the treasury, goodwill reasons'), html.indexOf('  /* goodwill: each change'));
  assert.ok(src.includes("p.k==='gold'"));
  const c = vm.createContext({ Math, JSON, Number, Array, isFinite });
  vm.runInContext(`const COMMIT_HOOKS=[],DAY=864e5,RES=['food','timber','iron','oil','goods'],AL_RULES=${JSON.stringify(AL_RULES)},num0=v=>Number(v)||0;var HELD=0,ADDS=[];
    function rareNow(n){return HELD;} function rareAdd(n,r,by){ADDS.push([r,by]);} function stockNow(){return {}} function roundStock(s){return s}
    ${src}});this.H=COMMIT_HOOKS[0];`, c);
  const run = (q, held) => { c.HELD = held; vm.runInContext('ADDS=[]', c); const n = { _alp: { k: 'gold', q, a: 'A1' }, alp: [] }; c.H(n, null, 1000); return { n, adds: JSON.parse(JSON.stringify(vm.runInContext('ADDS', c))) }; };
  let r = run(7, 5.6); assert.deepEqual(r.adds, [['gold', -5]]); assert.deepEqual(JSON.parse(JSON.stringify(r.n.alp)), [{ t: 1000, k: 'gold', q: 5, a: 'A1' }]); assert.equal('_alp' in r.n, false);
  r = run(80, 200); assert.deepEqual(r.adds, [['gold', -AL_RULES.gold.give]]);
  r = run(3, 0.9); assert.deepEqual(r.adds, []); assert.equal(r.n.alp.length, 0);
  const keep = html.slice(html.indexOf('  if(Array.isArray(d.alp))n.alp='), html.indexOf('\n', html.indexOf('  if(Array.isArray(d.alp))n.alp=')));
  const kept = vm.runInNewContext(`(()=>{const RES=['food','timber','iron','oil','goods'],AL_RULES=${JSON.stringify(AL_RULES)},idOk=v=>typeof v==='string'&&v.length>0&&v.length<=128,tm=v=>typeof v==='number'&&isFinite(v)&&v>0,n={},d=${JSON.stringify({ alp: [
    { t: 1, k: 'gold', q: 3, a: 'A' }, { t: 2, k: 'gold', q: 2.5, a: 'A' }, { t: 3, k: 'gold', q: 51, a: 'A' }, { t: 4, k: 'goods', q: 2.5, a: 'A' }, { t: 5, k: 'silver', q: 1, a: 'A' }] })};${keep}return n.alp;})()`);
  assert.deepEqual(JSON.parse(JSON.stringify(kept)).map(e => e.t), [1, 4]);
});

test('the sponsor keeps its own fields on the Games record, and the vault its own list on the page', () => {
  // round four counts wooden spoons in games.sp, and the diplomacy test reads the projects list as .al-pjs
  const dir = new URL('../game/parts/js/', import.meta.url), mine = '2026-12-15-gold-sinks.js';
  const others = fs.readdirSync(dir).filter(f => f.endsWith('.js') && f !== mine).map(f => [f, fs.readFileSync(new URL(f, dir), 'utf8')]);
  for (const [f, s] of others) assert.doesNotMatch(s, /games\.(spo|spd)\b|\bg\.(spo|spd)\b/, `${f} uses the sponsor's fields`);
  assert.doesNotMatch(PART, /games\.(sp|spr)\b|\bg\.(sp|spr)\b/);
  assert.doesNotMatch(PART, /class="[^"]*\bal-pjs\b/);
});
