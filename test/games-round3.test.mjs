// The Games, round three (game/edictum.html, GAMES_V3): seven more events and six events a week (the national sport and
// five drawn) from the week of Mon 14 Dec 2026. Every earlier week must draw exactly what it drew before, so no old podium
// moves; the host's swap may hold a new event only from GAMES_V3; every event has its hint, training, "Why this score"
// sum and Medal Cabinet keepsake; and a Collection set finished before an artefact was added stays finished.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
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
function block(start) {
  const at = html.indexOf('\n' + start);
  assert.ok(at >= 0, start + ' is found');
  return html.slice(at + 1, html.indexOf('\n};', at) + 3);
}
const WEEK = 7 * 864e5, EPOCH = Date.UTC(2026, 0, 5);
const COMMON = `
  const GAMES_EPOCH=${EPOCH},GAMES_WEEK=${WEEK};
  const edOf=t=>Math.floor((t-GAMES_EPOCH)/GAMES_WEEK),edStart=e=>GAMES_EPOCH+e*GAMES_WEEK;
  const STATS=new Proxy({},{get:(o,k)=>({n:String(k)})});
  ${fn('hash')}
  ${fn('rng')}
  ${line('const gevB=')}
  ${block('const GAME_EVENTS={')}
  ${line('const EV_HINT=')}
  ${line('const GAMES_V2=')}
  ${line('const TRAIN_COST=')}
  ${line('const TRAIN_WHAT=')}
  ${line('const GAMES_V3=')}
  ${line('const gmPool=')}
  ${line('const gmDrawN=')}
  ${line('const gmNumW=')}
  ${line('const gmEvOk=')}
  ${fn('edDrawn')}
  ${fn('gmSwapParse')}
  ${fn('gmSwapFits')}
  ${block('const GEV_PARTS={')}
  ${line('const GEV_BLD=')}
  ${fn('gevPart')}
`;
function ctx(extra) {
  const c = vm.createContext({});
  vm.runInContext(COMMON + extra, c);
  return c;
}
const NEW = ['marathon', 'flowers', 'fire', 'tug', 'choir', 'inventors', 'paperwork'];

test('round three starts with edition 49 (the 50th Games), the week of Mon 14 Dec 2026, with the seven new events last', () => {
  const C = ctx(`this.r={v3:GAMES_V3,start:edStart(GAMES_V3),keys:Object.keys(GAME_EVENTS),fresh:GEV_NEW};`);
  assert.equal(C.r.v3, 49);
  assert.equal(new Date(C.r.start).toISOString(), '2026-12-14T00:00:00.000Z');
  assert.deepEqual([...C.r.fresh], NEW);
  assert.deepEqual([...C.r.keys.slice(-7)], NEW, 'appended after the first eleven, so older draws shuffle the same list');
  assert.equal(C.r.keys.length, 18);
});

test('every week before GAMES_V3 draws exactly what it drew before: the national sport and four of the first ten', () => {
  const C = ctx(`
    /* the draw as it was until round three, word for word, over the first eleven events */
    const OLD=Object.keys(GAME_EVENTS).slice(0,11);
    function oldDrawn(e){const r=rng(hash('games:'+e)),pool=OLD.filter(k=>k!=='national');for(let i=pool.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}return ['national'].concat(pool.slice(0,4));}
    const diff=[];for(let e=0;e<GAMES_V3;e++)if(edDrawn(e).join()!==oldDrawn(e).join())diff.push(e);
    this.r={diff,old:OLD.includes('tattoo')&&!OLD.includes('marathon'),pool:gmPool(GAMES_V3-1).length};`);
  assert.equal(C.r.old, true);
  assert.deepEqual([...C.r.diff], [], 'no earlier week changes its events');
  assert.equal(C.r.pool, 10, 'before round three the pool is the first ten');
});

test('from GAMES_V3 a week holds six different events, the new ones among them, each drawn about as often', () => {
  const C = ctx(`
    const W=[];for(let e=GAMES_V3;e<GAMES_V3+400;e++)W.push(edDrawn(e));
    const seen={};for(const d of W)for(const k of d.slice(1))seen[k]=(seen[k]||0)+1;
    this.r={six:W.every(d=>d.length===6&&new Set(d).size===6&&d[0]==='national'),pool:gmPool(GAMES_V3).length,seen,
      first:edDrawn(GAMES_V3),n:[gmDrawN(GAMES_V3-1),gmDrawN(GAMES_V3)],w:[gmNumW(6),gmNumW(5)]};`);
  assert.equal(C.r.six, true, 'the national sport first, then five more, none twice');
  assert.equal(C.r.pool, 17);
  assert.deepEqual([...C.r.n], [4, 5]);
  assert.deepEqual([...C.r.w], ['six', 'five']);
  for (const k of NEW) assert.ok(C.r.seen[k] > 80, k + ' is drawn (' + C.r.seen[k] + ' of 400 weeks)');
  for (const [k, v] of Object.entries(C.r.seen)) assert.ok(v > 80 && v < 160, `${k}: ${v} of 400, near 5/17`);
});

test("the host's swap: a new event only from GAMES_V3, and only dropping an event that week drew", () => {
  const C = ctx(`
    const e0=GAMES_V3-1,e1=GAMES_V3,d0=edDrawn(e0),d1=edDrawn(e1);
    const outside0=gmPool(e0).find(k=>!d0.includes(k)),new1=GEV_NEW.find(k=>!d1.includes(k)),notDrawn1=gmPool(e1).find(k=>!d1.includes(k)&&k!==new1);
    this.r={
      oldOk:gmSwapFits(e0,gmSwapParse(d0[1]+'>'+outside0)),
      oldNew:gmSwapFits(e0,gmSwapParse(d0[1]+'>'+GEV_NEW[0])),
      newOk:gmSwapFits(e1,gmSwapParse(d1[2]+'>'+new1)),
      dropUndrawn:gmSwapFits(e1,gmSwapParse(notDrawn1+'>'+new1)),
      holdDrawn:gmSwapFits(e1,gmSwapParse(d1[1]+'>'+d1[3])),
      national:gmSwapFits(e1,gmSwapParse('national>'+new1)),none:gmSwapFits(e1,null)};`);
  assert.equal(C.r.oldOk, true, 'before round three a swap among the first ten still holds');
  assert.equal(C.r.oldNew, false, 'but not one of the new events');
  assert.equal(C.r.newOk, true, 'from round three a new event can be swapped in');
  assert.equal(C.r.dropUndrawn, false, 'the event dropped must be one of that week’s draw');
  assert.equal(C.r.holdDrawn, false, 'and the one held must not be drawn already');
  assert.equal(C.r.national, false);
  assert.equal(C.r.none, false);
});

test('every event has a hint, a training cost, what training buys, a keepsake, and a "Why this score" that adds up to its score', () => {
  const C = ctx(`
    const r=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),bad=[];
    for(const ev of Object.keys(GAME_EVENTS)){
      for(let i=0;i<60;i++){
        const s={},x={coast:[0,0.5,1][r(0,2)],dev:r(0,40),forts:r(0,4),barracks:r(0,4),cities:r(0,9),farm:r(0,8),hospital:r(0,5),halls:r(0,6),works:r(0,9),univ:r(0,5)};
        for(const k of ['civil','econ','pol','wealth','equal','health','edu','safety','crime','env','relig','cons','happy','mil','corrupt','tax','culture','tour','sci','weird'])s[k]=r(0,100);
        const want=GAME_EVENTS[ev].f(s,x),got=(GEV_PARTS[ev]||[]).reduce((a,[k,w])=>a+gevPart(k,w,s,x)[1],0);
        if(Math.abs(want-got)>1e-9){bad.push([ev,want,got]);break;}
        if((GEV_PARTS[ev]||[]).some(([k,w])=>/undefined|NaN/.test(gevPart(k,w,s,x)[0]))){bad.push([ev,'words']);break;}
      }
    }
    this.r={bad,evs:Object.keys(GAME_EVENTS),hint:EV_HINT,cost:TRAIN_COST,what:TRAIN_WHAT};`);
  assert.deepEqual([...C.r.bad].map(b => [...b]), [], 'GEV_PARTS mirrors GAME_EVENTS');
  for (const ev of C.r.evs) {
    assert.ok(typeof C.r.hint[ev] === 'string' && C.r.hint[ev], ev + ' has a hint');
    assert.ok(C.r.cost[ev] && Object.keys(C.r.cost[ev]).length, ev + ' has a training cost');
    assert.ok(typeof C.r.what[ev] === 'string' && C.r.what[ev], ev + ' says what its training buys');
    assert.ok(html.includes(`['me-${ev}',`), ev + ' has a keepsake in the Medal Cabinet');
  }
  for (const ev of NEW) assert.ok(html.includes(`colMedNew('${ev}')`), ev + "'s keepsake is marked as added later");
  const [, y, m, d] = html.match(/const colMedNew=ev=>\(\{\.\.\.colMed\(ev\),nw:Date\.UTC\((\d+),(\d+),(\d+)\)\}\);/).map(Number);
  assert.equal(Date.UTC(y, m, d), EPOCH + 49 * WEEK, 'the keepsakes count as added when round three starts, edStart(GAMES_V3)');
});

test('a building bonus is worth at most 15 points, and the new sports count for the Sports Academy', () => {
  const C = ctx(`const s=new Proxy({},{get:()=>50});
    this.r={cap:gevB({cities:40},'cities',3),none:gevB({},'farm',3),some:gevB({hospital:2},'hospital',5),
      sport:GEV_NEW.filter(k=>GAME_EVENTS[k].sport),max:Math.max(...GEV_NEW.map(k=>GAME_EVENTS[k].f(s,{cities:99,farm:99,hospital:99,barracks:99,halls:99,works:99,univ:99})))};`);
  assert.equal(C.r.cap, 15); assert.equal(C.r.none, 0); assert.equal(C.r.some, 10);
  assert.deepEqual([...C.r.sport], ['marathon', 'fire', 'tug']);
  assert.equal(C.r.max, 65, 'a nation at 50 in everything scores 50 plus at most 15 from buildings');
});

test('a Collection set finished before an artefact was added to it stays finished; otherwise every artefact counts', () => {
  const c = vm.createContext({});
  vm.runInContext(`function colOwned(n){return (n&&n.coll&&typeof n.coll==='object')?n.coll:{};}
    ${fn('colSetDone')}
    const NW=1000,set={id:'medals',items:[{id:'a',q:{}},{id:'b',q:{}},{id:'c',q:{nw:NW}}]};
    this.r={
      before:colSetDone({coll:{a:1,b:1},colS:{medals:NW-5}},set),
      after:colSetDone({coll:{a:1,b:1},colS:{medals:NW+5}},set),
      never:colSetDone({coll:{a:1,b:1}},set),
      all:colSetDone({coll:{a:1,b:1,c:1}},set),
      missingOld:colSetDone({coll:{a:1,c:1},colS:{medals:NW-5}},set)};`, c);
  assert.equal(c.r.before, true, 'finished before the new artefact existed: still finished');
  assert.equal(c.r.after, false);
  assert.equal(c.r.never, false);
  assert.equal(c.r.all, true);
  assert.equal(c.r.missingOld, false, 'an artefact that was there all along is still needed');
});

test('French: the new events and their hints are translated, and the six-event sentences too', () => {
  const at = html.indexOf('/*FR_MORE*/const FR_MORE='), end = html.indexOf(';/*FR_MORE_END*/');
  const M = vm.runInNewContext('(' + html.slice(at + '/*FR_MORE*/const FR_MORE='.length, end) + ')');
  const C = ctx(`this.r={names:GEV_NEW.map(k=>GAME_EVENTS[k].n),hints:GEV_NEW.map(k=>EV_HINT[k])};`);
  for (const t of [...C.r.names, ...C.r.hints]) if (t !== 'Marathon') assert.ok(M.d[t], t + ' has French');
  assert.ok(M.p.some(([en]) => en.includes('send teams to six events')));
  assert.ok(M.p.some(([en]) => en.includes('one of those five for another event')));
});

test('the page counts the events instead of saying five, and the help page follows the week', () => {
  assert.ok(!html.includes('of ${REGION} send teams to five events'), 'the Games page no longer says five');
  assert.ok(html.includes('send teams to ${gmNumW(evs.length)} events'));
  assert.ok(html.includes('swap one of those ${gmNumW(gmDrawN(e+1))} for another event'));
  assert.ok(html.includes('meet at the Meridian Games in ${num(gmDrawN(edOf(Date.now()))+1)} events'));
});
