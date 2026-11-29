// A fallen nation stands still (29 Nov 2026; game/edictum.html, "a fallen nation stands still"): a nation whose last
// capital fell gains nothing until it rises again. Its population, Productivity and materials stop at the fall, its
// player gets no new edicts and sees the fall screen on the pages where a nation grows, every link to its page is marked
// Fallen, and its page tells of the fall. The currency job values it as it stood at the fall.
// Checked with the game's own code, cut from its source. Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fellAt, atFall } from '../jobs/fx/daily.mjs';

const src = readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
const code = src.slice(src.indexOf('<script>') + 8, src.lastIndexOf('</script>'));
const cut = (a, b) => { const i = code.indexOf(a), j = code.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, `source has ${a.slice(0, 50)} … ${b.slice(0, 30)}`); return code.slice(i, j); };
const vars = s => s.replace(/^const /gm, 'var ').replace(/^let /gm, 'var ');
function fn(name) {
  const at = code.indexOf('\nfunction ' + name + '(');
  assert.ok(at >= 0, name + ' is found');
  let i = code.indexOf('{', at), depth = 0;
  for (; i < code.length; i++) { const ch = code[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return code.slice(at + 1, i + 1);
}
const HEAD = '/* ───────── a fallen nation stands still (29 November 2026)';
const SEC = cut(HEAD, '/* ───────── dormant decay (29 November 2026)');
const DAY = 864e5, T0 = Date.UTC(2026, 10, 20), FT = T0 + 5 * DAY;

/* the game around the section: a region with two players, a fallen one (Vesad) and its conqueror (Axetere) */
function world({ mine = 'uid-a', falls } = {}) {
  const c = vm.createContext({ console, Math, Date, JSON, Object, Array, String, Number, Set, Map, WeakMap, Infinity, isFinite });
  const pre = `
    var DAY=${DAY},OBS=null,PV=null,REGION='Saffron',TOASTS=[];
    var HIDN={w:{}},FADE_ID=new WeakMap(),WR={docs:new Map(),rev:1,ready:true},S={mode:'world',uid:${JSON.stringify(mine)},world:{},nation:null,view:'nation',visit:null};
    var wrFallMemo={rev:-1,at:undefined,v:[]},wrEndMemo={v:null,e:[]};
    function myId(){return S.uid;}
    function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));}
    function fmtDate(t){return new Date(t).toISOString().slice(0,10);}
    function relDays(){return '';}
    function fullName(n){return 'The Republic of '+n.name;}
    function hash(s){let h=7;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))>>>0;return h;}
    function flagSVG(f,t){return '<svg aria-label="'+esc(t)+'"></svg>';}
    function fmtPop(p){return p.toFixed(2)+' million';}
    function obsStaff(){return false;}
    function uiLang(){return S.lang||'en';}
    function nameOf(id){const x=findNation(id);return x?x.n.name:'a former nation';}
    function nationLink(id,name,me){return me?'<button data-act="go" data-v="nation">'+esc(name)+'</button>':'<button class="linkish" data-act="visit" data-id="'+esc(id)+'">'+esc(name)+'</button>';}
    function allNations(){const o=Object.keys(S.world).map(id=>({id,n:S.world[id]}));if(S.nation)o.push({id:S.uid,n:S.nation,me:true});return o;}
    function findNation(id){return allNations().find(x=>x.id===id);}
    /* the clocks the section stops, simply: a million people, a crate of food and a day of Productivity a day */
    function popNow(n,now){now=now||Date.now();return n.pop+Math.max(0,now-n.popAt)/DAY;}
    function growth(n){return 1;}
    function totalGrowth(n){return 1.5;}
    function gcDays(n,now){return Math.max(0,((now||Date.now())-n.gcAt)/DAY);}
    function pdNow(n,now){return gcDays(n,now)*0.01;}
    function stockNow(n,now){now=now||Date.now();const at=n.stockAt||now;return {food:n.stock.food+Math.max(0,now-at)/DAY};}
    function syncInbox(n,now){const m=JSON.parse(JSON.stringify(n));m.inbox.push({id:'new-edict',at:now});return m;}
    function mainView(v,now){return 'page:'+S.view;}
    function wrFallenView(F){return 'FALL SCREEN of '+F.dn;}
    function visitView(now){return 'living page of '+S.visit;}
    function shell(){return S.html||'';}
    function rgnListHTML(all,now){return S.html||'';}
    var window={EDICTUM_PROBE:null};
  `;
  vm.runInContext(vars(pre), c);
  vm.runInContext([fn('wrFallsAt'), fn('wrEndsAt'), fn('wrFellOf'), fn('myFall')].join('\n'), c);
  vm.runInContext(vars(SEC), c);
  const rec = (name, over = {}) => Object.assign({ name, founded: T0 - 20 * DAY, pop: 10, popAt: T0, gcAt: T0, stock: { food: 100 }, stockAt: T0, inbox: [], hist: [], flag: {}, seed: 3 }, over);
  const put = (id, n) => { c.S.world[id] = n; c.FADE_ID.set(n, id); return n; };
  const fall = (id, d, over = {}) => { const x = Object.assign({ id, a: 'uid-a', d, c: 77, t: FT - DAY, st: 'fell', ft: FT, an: 'Axetere', dn: 'Vesad', df: 0, cn: 'Port Vesad', reg: 'saffron', foes: [] }, over); c.WR.docs.set(id, x); c.WR.rev++; return x; };
  for (const f of falls || []) fall(...f);
  return { c, rec, put, fall };
}

test('the section sits before the dormant decay, and wraps every clock that grows a nation', () => {
  assert.ok(code.indexOf(HEAD) < code.indexOf('/* ───────── dormant decay (29 November 2026)'));
  for (const w of ['popNow', 'growth', 'totalGrowth', 'gcDays', 'stockNow', 'syncInbox', 'mainView', 'shell', 'rgnListHTML', 'visitView'])
    assert.match(SEC, new RegExp('\\n' + w + '=\\(f=>function'), w + ' is wrapped');
  /* the last wrappers of popNow (people of the place) come before this one, so the fall stops them too */
  assert.ok(code.lastIndexOf('\npopNow=(f=>') === code.indexOf('\npopNow=(f=>', code.indexOf(HEAD)), 'the outermost popNow');
  assert.ok(code.lastIndexOf('\nstockNow=(f=>') > code.indexOf(HEAD) && code.lastIndexOf('\ngcDays=(f=>') > code.indexOf(HEAD));
  for (const k of ['wrFrozenOf', 'wrFzId', 'wrFzAt', 'wrFzHistPop', 'wrFzMine', 'wrFlIds', 'wrFlMark', 'wrFallenVisit'])
    assert.equal(code.split('\nfunction ' + k + '(').length, 2, k + ' is defined once');
  assert.match(src, /\[data-fl\]::after\{content:attr\(data-fl\);/, 'the mark is drawn, in the word the link carries');
});

test('a fallen nation’s people, Productivity and materials stop at the fall; a living one grows on', () => {
  const { c, rec, put } = world({ falls: [['s1', 'uid-c']] });
  const fallen = put('uid-c', rec('Vesad')), alive = put('uid-b', rec('Bevton'));
  const later = FT + 30 * DAY;
  assert.ok(c.wrFrozenOf(fallen), 'Vesad has fallen');
  assert.equal(c.wrFrozenOf(alive), null, 'Bevton has not');
  assert.equal(c.popNow(fallen, later), 15, 'five days of growth up to the fall, none after');
  assert.equal(c.popNow(fallen, FT - DAY), 14, 'before the fall it grew as ever');
  assert.equal(c.popNow(alive, later), 45, 'the living nation grows on');
  assert.equal(c.growth(fallen), 0); assert.equal(c.totalGrowth(fallen), 0);
  assert.equal(c.growth(alive), 1); assert.equal(c.totalGrowth(alive), 1.5);
  assert.equal(c.gcDays(fallen, later), 5); assert.equal(c.pdNow(fallen, later), 0.05);
  assert.equal(c.gcDays(alive, later), 35);
  assert.equal(c.stockNow(fallen, later).food, 105);
  assert.equal(c.stockNow(alive, later).food, 135);
  /* saved after the fall (its player came back): nothing accrues from that save on */
  const saved = put('uid-c', rec('Vesad', { pop: 15, popAt: FT + 2 * DAY, stock: { food: 105 }, stockAt: FT + 2 * DAY, gcAt: FT + 2 * DAY }));
  assert.equal(c.popNow(saved, later), 15); assert.equal(c.stockNow(saved, later).food, 105); assert.equal(c.gcDays(saved, later), 0);
});

test('a record saved after the fall with more people than it had counts the people its history had at the fall', () => {
  const { c, rec, put } = world({ falls: [['s1', 'uid-c']] });
  const hist = [{ t: FT - 9 * 3600e3, p: 14.6 }, { t: FT - 3 * 3600e3, p: 14.9 }, { t: FT + 3 * DAY, p: 18 }];
  const grown = put('uid-c', rec('Vesad', { pop: 22, popAt: FT + 7 * DAY, hist }));
  assert.equal(c.popNow(grown, FT + 9 * DAY), 14.9, 'the last count at or before the fall');
  const before = put('uid-c', rec('Vesad', { pop: 10, popAt: T0, hist }));
  assert.equal(c.popNow(before, FT + 9 * DAY), 15, 'a record from before the fall runs to the fall itself');
  const noHist = put('uid-c', rec('Vesad', { pop: 22, popAt: FT + 7 * DAY, hist: [] }));
  assert.equal(c.popNow(noHist, FT + 9 * DAY), 22, 'with no history, as it was saved');
});

test('a record rewritten as it was read (the capital moves) is known by its place in the region, not only by FADE_ID', () => {
  const { c, rec, put } = world({ falls: [['s1', 'uid-c']] });
  put('uid-c', rec('Vesad'));
  const rewritten = rec('Vesad', { cities: [] });
  assert.equal(c.wrFrozenOf(rewritten), null, 'read before it takes its place in the region: nobody’s yet');
  c.S.world = Object.assign({}, c.S.world, { 'uid-c': rewritten });
  assert.equal(c.FADE_ID.get(rewritten), undefined);
  assert.equal(c.wrFzId(rewritten), 'uid-c');
  assert.ok(c.wrFrozenOf(rewritten));assert.equal(c.popNow(rewritten, FT + 9 * DAY), 15);
  const hidden = rec('Vesad');c.HIDN.w = { 'uid-c': hidden };assert.equal(c.wrFzId(hidden), 'uid-c', 'a hidden nation’s record too');
  assert.equal(c.wrFzId(rec('Stranger', { founded: T0 - 99 * DAY })), null, 'a record of nobody here');
});

test('a capital that only moved freezes nothing; a nation founded again grows from its new founding', () => {
  const { c, rec, put, fall } = world({ falls: [['s1', 'uid-c', { ni: 'c2', nn: 'Brill' }]] });
  const moved = put('uid-c', rec('Vesad'));
  assert.equal(c.wrFrozenOf(moved), null, 'the government moved to Brill: the war goes on');
  fall('s2', 'uid-c', { df: T0 - 20 * DAY });
  const old = put('uid-c', rec('Vesad'));
  assert.ok(c.wrFrozenOf(old), 'the last capital fell');
  const risen = put('uid-c', rec('Vesad', { founded: FT + DAY, popAt: FT + DAY, pop: 5 }));
  assert.equal(c.wrFrozenOf(risen), null, 'risen again: a new founding');
  assert.equal(c.popNow(risen, FT + 3 * DAY), 7);
  /* an old fall without df matches only a nation founded before it */
  const W = world({ falls: [['s9', 'uid-d', { df: 0 }]] }), younger = W.put('uid-d', W.rec('Dornia', { founded: FT + 2 * DAY }));
  assert.equal(W.c.wrFrozenOf(younger), null);
  /* a region with no falls, or the falls not read yet: nothing changes */
  const E = world(), x = E.put('uid-c', E.rec('Vesad'));
  assert.equal(E.c.wrFrozenOf(x), null);assert.equal(E.c.popNow(x, FT + 30 * DAY), 45);
});

test('its player: no new edicts, the fall screen where a nation would grow, and its own save copies stand still', () => {
  const { c, rec } = world({ mine: 'uid-c', falls: [['s1', 'uid-c']] });
  c.S.nation = rec('Vesad');
  const copy = JSON.parse(JSON.stringify(c.S.nation));
  assert.ok(c.wrFrozenOf(copy), 'a save’s copy is known by its founding');
  assert.equal(c.popNow(copy, FT + 10 * DAY), 15);
  assert.equal(c.syncInbox(c.S.nation, Date.now()), c.S.nation, 'no edict arrives');
  assert.equal(c.syncInbox(c.S.nation, Date.now()).inbox.length, 0);
  for (const v of c.WR_FZ_VIEWS) { c.S.view = v; assert.equal(c.mainView(), 'FALL SCREEN of Vesad', v); }
  for (const v of ['region', 'census', 'messages', 'settings', 'help', 'map', 'visit']) { c.S.view = v; assert.equal(c.mainView(), 'page:' + v, v + ' stays open'); }
  /* a living player's game is untouched */
  const L = world({ mine: 'uid-b', falls: [['s1', 'uid-c']] });
  L.c.S.nation = L.rec('Bevton', { founded: T0 - 9 * DAY });
  assert.equal(L.c.syncInbox(L.c.S.nation, Date.now()).inbox.length, 1);
  L.c.S.view = 'issues'; assert.equal(L.c.mainView(), 'page:issues');
});

test('every link to a fallen nation’s page is marked once, and its page tells of the fall', () => {
  const { c, rec, put } = world({ falls: [['s1', 'uid-c']] });
  put('uid-c', rec('Vesad')); put('uid-b', rec('Bevton')); c.S.nation = rec('Axetere', { founded: T0 - 30 * DAY });
  const link = id => `<button class="linkish" data-act="visit" data-id="${id}">x</button>`;
  c.S.html = `<ol><li>${link('uid-c')}</li><li>${link('uid-b')}</li><li>${link('uid-c')}</li></ol>`;
  const h = c.shell();
  assert.equal(h.split('data-fl="Fallen"').length - 1, 2, 'both links to Vesad');
  assert.ok(!h.includes('data-id="uid-b" data-fl'), 'not Bevton');
  assert.equal(c.wrFlMark(h), h, 'marked once, however often it is drawn');
  assert.equal(c.rgnListHTML([], 0).split('data-fl="Fallen"').length - 1, 2, 'the region list, redrawn on its own, too');
  c.S.lang = 'fr';assert.equal(c.shell().split('data-fl="Tombée"').length - 1, 2, 'in French');c.S.lang = 'en';
  c.S.visit = 'uid-c';
  const page = c.visitView(FT + 30 * DAY).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(page, /Fallen nation Vesad/);
  assert.match(page, /the army of Axetere broke through the walls of Port Vesad/);
  assert.match(page, /Population at the fall 15\.00 million/);
  assert.match(page, /Nothing grows in a fallen nation/);
  assert.match(page, /Leave a letter/);
  c.S.visit = 'uid-b';
  assert.equal(c.visitView(), 'living page of uid-b');
});

test('the currency job values a fallen nation as it stood at its fall', () => {
  const falls = new Map([['uid-c', [{ ft: FT, df: T0 - 20 * DAY }]], ['uid-old', [{ ft: FT, df: 0 }]]]);
  assert.equal(fellAt(falls, 'uid-c', { founded: T0 - 20 * DAY }), FT);
  assert.equal(fellAt(falls, 'uid-c', { founded: FT + DAY }), 0, 'risen again');
  assert.equal(fellAt(falls, 'uid-old', { founded: T0 }), FT);
  assert.equal(fellAt(falls, 'uid-old', { founded: FT + DAY }), 0);
  assert.equal(fellAt(falls, 'uid-b', { founded: T0 }), 0);
  const hist = [{ t: FT - 3600e3, p: 14.9 }, { t: FT + DAY, p: 20 }];
  assert.equal(atFall({ pop: 22, popAt: FT + 2 * DAY, hist }, FT).pop, 14.9);
  const kept = { pop: 12, popAt: FT - DAY, hist };assert.equal(atFall(kept, FT), kept, 'saved before the fall: the job projects it to the fall');
  const job = readFileSync(new URL('../jobs/fx/daily.mjs', import.meta.url), 'utf8');
  assert.match(job, /indicators\(id, at < now \? atFall\(rec, ft\) : rec, at,/);
});
