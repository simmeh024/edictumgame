// Joint enterprises (18 Dec 2026): 150 random edicts that ask a nation to work with a neighbour (a shared enterprise,
// life on an open joint venture, an invitation to build one), each with a respectable way to say no, and 50 random
// edicts whose answers reach into the game's systems (stockpile, incomes, Productivity, mandate, land, blocks,
// cabinet, research, the sea). docs/joint-enterprises.md.
// Run with: node --test test/joint-enterprises.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const source = gameSource();
const fn = name => { const i = source.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, k = source.indexOf('{', i);
  for (; k < source.length; k++) { if (source[k] === '{') d++; else if (source[k] === '}' && !--d) break; } return source.slice(i, k + 1); };
const START = '/* ───────── joint enterprises', JVE = (() => { const a = source.indexOf(START); assert.ok(a >= 0, 'the section is in the game');
  const b = [source.indexOf('\n/* ───────── ', a + START.length), source.indexOf('\nif(hot&&typeof hot.ready', a)].filter(x => x > a);
  assert.ok(b.length, 'the section ends'); return source.slice(a, Math.min(...b)); })();
const STAT_KEYS = JSON.parse(source.match(/const STAT_KEYS = (\[[^\]]+\])/)[1].replace(/'/g, '"'));
const BUDGET_KEYS = [...source.slice(source.indexOf('const BUDGET = ['), source.indexOf('];', source.indexOf('const BUDGET = ['))).matchAll(/\['([a-z]+)','/g)].map(m => m[1]);
const RES = ['food', 'timber', 'iron', 'oil', 'goods'];
const OLDER = 3000, DAY = 864e5, HOUR = 3600e3;

/* the section on its own, over stand-ins for the game it hooks into */
function game(opt = {}) {
  const ctx = vm.createContext({ console });
  vm.runInContext(`
    const DAY=864e5,RES=${JSON.stringify(RES)},BF_MIN=4,NB_RE=/\\{NB(D|L|CAP)?\\}/;
    const ISSUES=new Array(${OLDER}).fill(null).map((x,i)=>({id:'old'+i})),ISSUE_BY_ID={},ISSUES_RANDOM=[];
    const BF_ADDS=[],COMMIT_HOOKS=[],NORM_HOOKS=[],HELP_EXT=[],ADME_EXTRA={nb:'Goodwill'},PF={fin:['fin','Finance','Finance Minister'],int:['int','the Interior','Interior Minister'],for:['for','Foreign Affairs','Foreign Minister'],wrk:['wrk','Public Works','Minister of Public Works'],hea:['hea','Health and Education','Minister of Health and Education'],cul:['cul','Culture','Minister of Culture'],def:['def','Defence','Defence Minister']};
    const JV_K={road:['Road'],rail:['Railway'],bridge:['Bridge'],tunnel:['Tunnel']},JV_RULES={max:4,kinds:['road','rail','bridge','tunnel']};
    const JV={docs:new Map(),ready:true,to:'',k:'road',msg:''};
    const S={mode:'world',nation:null,result:null};const OBS='';const window={};
    const DOCS=new Map(),NPC_SET=new Set();let ME='me',RS=null,LINK=1,regionIn=true;
    const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),num0=v=>typeof v==='number'&&isFinite(v)?v:0,cap1=s=>s?s.charAt(0).toUpperCase()+s.slice(1):s;
    const esc=s=>String(s),fmt0=v=>Math.round(v).toLocaleString('en-US'),fmtAmt=x=>{const v=Math.round(x*10)/10;return Number.isInteger(v)?String(v):v.toFixed(1);};
    const resName=r=>r,regMs=ms=>ms,regionSince=()=>regionIn,fmtDate=t=>'day '+Math.floor(t/DAY);
    function list(a){return a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];}
    ${fn('hash')}${fn('rng')}
    function myId(){return ME;}
    function docOf(id){return DOCS.get(id)||null;}
    function findNation(id){const n=DOCS.get(id);return n?{id,n,npc:NPC_SET.has(id)}:null;}
    function nameOf(id){const n=DOCS.get(id);return n?n.name:'someone';}
    function hasNb(n){return !!(n&&n.geo&&n.geo.nb&&n.geo.nb.length);}
    function geo(n,tag){return !!(n&&n.geo&&n.geo.tags&&n.geo.tags.includes(tag));}
    function reqText(is){return is.reqSrc||(is.req?String(is.req):'');}
    function gwOf(n,id){return (n.gw&&n.gw[id])||0;}
    function coChance(gw){return clamp(0.55+gw/60,0.1,0.95);}
    function territory(){return {};}
    function jvMembers(V){return V.m;}
    function jvState(V){return V.st||'open';}
    function jvNet(){return {same:()=>LINK===1.25};}
    function jvList(id){return [...JV.docs.values()].filter(V=>V.m.includes(id));}
    function jvNowLine(V){return {m:V.m};}
    function jvName(V){return V.nm;}
    function jvLive(V){return true;}function jvWaiting(V){return false;}function jvHeld(){return 0;}
    function jvNeighbours(){return [...DOCS.keys()].filter(id=>id!==ME).map(id=>({id,n:DOCS.get(id)}));}
    function civicRegistered(){return true;}
    function rsOf(n){return RS;}const rseOpen=n=>!!RS;
    const RSE=[];function rseApply(n,e,id,now){RSE.push({e,id,now});return [['Research','boost']];}
    function bfBase(n,r,lump){return lump?40:20;}
    function bfOwn(n){return Array.isArray(n&&n.bfx)?n.bfx:[];}
    function bfList(n){let o=bfOwn(n);for(const g of BF_ADDS)o=o.concat(g(n)||[]);return o;}
    function stockNow(n){return {...n.stock};}
    function stockLimit(n,r,v,was){return Math.min(v,100);}
    function roundStock(s){const o={};for(const r in s)o[r]=Math.round(s[r]*10)/10;return o;}
    let fill=(t,n,x)=>String(t).replace(/\\{N\\}/g,n.name).replace(/\\{NB\\}/g,x&&x.nb?nameOf(x.nb):'?');
    let nextEntry=m=>({id:m.next,at:1});
    let geoAfter=()=>[];
    let gmbOdds=()=>'',resultView=()=>'<div class="row"></div>',jvTab=()=>'<tab>',rbdParts=(n,r)=>({stock:[['Cities',5],['Cabinet briefings',3],['Other effects',1]]}),admeEffects=o=>[];
    ${JVE}
    this.G={ISSUES,ISSUE_BY_ID,ISSUES_RANDOM,JVE_ISSUES,SYS_ISSUES,JVE,COMMIT_HOOKS,NORM_HOOKS,BF_ADDS,HELP_EXT,ADME_EXTRA,DOCS,NPC_SET,JV,S,RSE,
      set:(k,v)=>{if(k==='ME')ME=v;if(k==='RS')RS=v;if(k==='LINK')LINK=v;},
      geoAfter:(...a)=>geoAfter(...a),nextEntry:(...a)=>nextEntry(...a),fill:(...a)=>fill(...a),gmbOdds:(...a)=>gmbOdds(...a),resultView:(...a)=>resultView(...a),
      jvTab:(...a)=>jvTab(...a),rbdParts:(...a)=>rbdParts(...a),admeEffects:(...a)=>admeEffects(...a),
      region:v=>{regionIn=v;},bfList,jveList,jveIncomes,jveVb,jveChance,jveDay,jveLink,jveAskOf,jveMineOf,jveReply,jvePickNb,jveVenturePick,jveInvitePick,jveTabHTML,
      normalize(d){const n=JSON.parse(JSON.stringify(d));delete n.jve;delete n.jvb;delete n.edi;for(const h of NORM_HOOKS)h(n,d);return n;},
      commit(n,now){const out=[];for(const h of COMMIT_HOOKS)out.push(...h(n,null,now));return out;}};`, ctx);
  return ctx.G;
}
const J = x => JSON.parse(JSON.stringify(x));
const nation = (name, nb = []) => ({ name, seed: name + '-seed', issueSeq: 1, geo: { nb }, gw: {}, log: [], stock: { food: 50, timber: 50, iron: 50, oil: 50, goods: 50 }, stockAt: 1 });
const kindOf = is => is.fo ? 'follow-up' : is.vjv ? 'venture' : is.ivt ? 'invite' : /^sys-/.test(is.id) ? 'system' : 'enterprise';
const G0 = game();
const ALL = [...G0.JVE_ISSUES, ...G0.SYS_ISSUES];
const opts = is => is.o;
const effects = o => Object.keys(o.e || {});

test('a hundred and fifty joint venture edicts and fifty system edicts, all random', () => {
  const by = k => ALL.filter(is => kindOf(is) === k);
  assert.equal(by('enterprise').length, 100, 'a hundred joint enterprises');
  assert.equal(by('venture').length, 30, 'thirty edicts about an open joint venture');
  assert.equal(by('invite').length, 20, 'twenty invitations to build one');
  assert.equal(by('enterprise').length + by('venture').length + by('invite').length, 150);
  assert.equal(by('system').length, 50, 'fifty system edicts');
  assert.deepEqual(by('follow-up').map(is => is.id).sort(), ['jve-ask', 'jve-no', 'jve-yes']);
  for (const is of ALL) {
    if (is.fo) { assert.ok(!G0.ISSUES_RANDOM.includes(is), is.id + ' is only ever sent'); continue; }
    assert.ok(G0.ISSUES_RANDOM.includes(is), is.id + ' is drawn at random');
    if (/^jve-/.test(is.id)) assert.equal(typeof is.req, 'function', is.id + ' needs its neighbour');
    assert.ok(is.w >= 1, is.id + ' has a weight');
  }
  assert.equal(G0.ISSUES_RANDOM.length, 200);
});

test('every one is new, numbered after every older edict, kept out of the computer nations’ replays', () => {
  const ids = new Set();
  for (const [i, is] of ALL.entries()) {
    assert.ok(!ids.has(is.id), 'one ' + is.id); ids.add(is.id);
    assert.match(is.id, /^(jve|sys)-[a-z0-9-]+$/);
    assert.ok(is.id.length <= 40, is.id);
    assert.equal(is.no, OLDER + 1 + G0.ISSUES.slice(OLDER).indexOf(is), is.id + ' numbered in order');
    assert.equal(is.nr, true, is.id + ' is not replayed by the computer nations');
    assert.equal(G0.ISSUE_BY_ID[is.id], is);
  }
  const older = source.replace(JVE, '');
  for (const is of ALL) {
    assert.ok(!older.includes(`id:'${is.id}'`), is.id + ' is not an older edict');
    assert.ok(!older.includes(`t:'${is.t}'`), is.t + ' is not an older title');
  }
  const titles = new Set(ALL.map(is => is.t));
  assert.equal(titles.size, ALL.length, 'every title is its own');
});

test('the writing: three answers, typographic quotes, the placeholders the game fills', () => {
  const PH = new Set(['HUE', 'HUE2', 'N', 'D', 'C', 'Cs', 'L', 'CAP', 'NB', 'NBD', 'NBCAP', 'NBL', 'FIN', 'INT', 'FOR', 'WRK', 'HEA', 'CUL', 'DEF', 'JV', 'JVP', 'JVT', 'JVK', 'JVN', 'RSSTUDY']);
  for (const is of ALL) {
    assert.equal(is.o.length, 3, is.id + ' has three answers');
    const texts = [is.t, is.q, ...is.o.flatMap(o => [o.t, o.fx])].concat(is.jv ? [is.jv.nm, is.jv.p] : []);
    for (const t of texts) {
      assert.equal(typeof t, 'string', is.id); assert.ok(t.length > 0, is.id);
      assert.doesNotMatch(t, /["']/, is.id + ': typographic quotes only: ' + t.slice(0, 50));
      assert.doesNotMatch(t, /postcode/i, is.id);
      for (const [, k] of t.matchAll(/\{([A-Za-z]+)\}/g)) assert.ok(PH.has(k), `${is.id}: {${k}}`);
    }
    for (const o of is.o) assert.match(o.t, /^“/, is.id + ': an answer is spoken by someone');
    if (!is.fo) { const w = is.q.split(/\s+/).length; assert.ok(w >= 40 && w <= 150, `${is.id}: ${w} words`); }
  }
});

test('the effects are the game’s own, within bounds', () => {
  const SYS = ['stk', 'inc', 'pd', 'md', 'land', 'blk', 'cab', 'rcb', 'rcp', 'rqn', 'rqs', 'rec'];
  for (const is of ALL) for (const o of opts(is)) {
    for (const [k, v] of Object.entries(o.e || {})) {
      if (STAT_KEYS.includes(k)) { assert.ok(typeof v === 'number' && v && Math.abs(v) <= 6, `${is.id} ${k}:${v}`); continue; }
      if (k === 'b') { for (const [bk, bv] of Object.entries(v)) assert.ok(BUDGET_KEYS.includes(bk) && Math.abs(bv) <= 2, `${is.id} b.${bk}`); continue; }
      if (k === 'nb') { assert.ok(Math.abs(v) <= 8, is.id); continue; }
      if (k === 'stk') { for (const [r, d] of Object.entries(v)) assert.ok(RES.includes(r) && d && Math.abs(d) <= 2, `${is.id} stk.${r}:${d}`); continue; }
      if (k === 'inc') { const [r, s, d] = v; assert.ok((RES.includes(r) || r === '*' && is.id === 'jve-no') && s && Math.abs(s) <= 0.3 && d >= 1 && d <= 7, `${is.id} inc`); continue; }
      if (k === 'vb') { assert.equal(kindOf(is), 'venture', is.id + ': vb only on a venture’s edict'); const [x, d] = v; assert.ok(x && Math.abs(x) <= 0.75 && d >= 1 && d <= 14, is.id); continue; }
      if (k === 'pd') { assert.ok(v > 0 && v <= 3, is.id); continue; }
      if (k === 'md') { assert.ok(Number.isInteger(v) && v && Math.abs(v) <= 3, is.id); continue; }
      if (k === 'land') { assert.equal(v, 1, is.id); continue; }
      if (k === 'blk') { assert.ok(Object.keys(v).every(x => x === 'cap' || x === 'all'), is.id); continue; }
      if (k === 'cab') { for (const [ck, cv] of Object.entries(v)) assert.ok(['fin', 'int', 'for', 'wrk', 'hea', 'cul', 'def', 'all'].includes(ck) && Math.abs(cv) <= 10, is.id); continue; }
      if (['rcb', 'rcp', 'rqn', 'rqs'].includes(k)) { assert.match(is.reqSrc || String(is.req), /rseOpen/, is.id + ': research only where a laboratory works'); continue; }
      if (k === 'rec') { assert.match(is.reqSrc || String(is.req), /coast/, is.id + ': land from the sea only on a coast'); continue; }
      assert.fail(`${is.id}: unknown effect ${k}`);
    }
    for (const k of Object.keys(o)) assert.ok(['t', 'e', 'fx', 'hue', 'jv', 'jvo', 'nr', 'jvr'].includes(k), `${is.id}: answer field ${k}`);
    if (o.e && 'nb' in o.e && !is.fo) assert.ok(kindOf(is) !== 'system' || /hasNb/.test(is.reqSrc || String(is.req)), is.id + ': goodwill needs a neighbour');
  }
  for (const is of G0.SYS_ISSUES) {
    const n = is.o.filter(o => effects(o).some(k => SYS.includes(k))).length;
    assert.ok(n >= 2, `${is.id}: at least two answers reach a system (${n})`);
  }
  const used = new Set(G0.SYS_ISSUES.flatMap(is => is.o.flatMap(effects)));
  for (const k of ['stk', 'inc', 'pd', 'md', 'land', 'blk', 'cab', 'rcb']) assert.ok(used.has(k), 'the system edicts use ' + k);
});

test('a joint enterprise can always be turned down, and saying no is respectable', () => {
  for (const is of G0.JVE_ISSUES.filter(is => kindOf(is) === 'enterprise')) {
    assert.ok(is.jv && is.jv.nm && is.jv.p && [...RES, 'rc'].includes(is.jv.k), is.id + ' names its enterprise');
    assert.match(is.q, /\{NB\}/, is.id + ' names the neighbour');
    assert.ok(is.o.some(o => [1, 2, 3].includes(o.jv)), is.id + ' can propose it');
    const no = is.o.filter(o => !o.jv);
    assert.ok(no.length >= 1, is.id + ' can say no');
    assert.ok(no.some(o => Object.entries(o.e || {}).some(([k, v]) => (STAT_KEYS.includes(k) && v > 0 && !['crime', 'corrupt', 'tax'].includes(k)) || k === 'stk' || k === 'inc' || k === 'pd')), is.id + ': going it alone has an upside');
  }
  for (const is of G0.JVE_ISSUES.filter(is => kindOf(is) === 'invite')) {
    assert.ok(is.o.some(o => o.jvo === 'road' || o.jvo === 'rail'), is.id + ' opens the Ventures form');
    assert.ok(is.o.some(o => !o.jvo), is.id + ' can decline');
  }
  for (const is of G0.JVE_ISSUES.filter(is => kindOf(is) === 'venture')) {
    assert.ok(['road', 'rail', 'bridge', 'tunnel', 'any'].includes(is.vjv), is.id);
    assert.match(is.q, /\{JVN\}/, is.id + ' names the venture');
  }
  const kinds = {}; for (const is of G0.JVE_ISSUES) if (is.jv) kinds[is.jv.k] = (kinds[is.jv.k] || 0) + 1;
  for (const k of [...RES, 'rc']) assert.ok(kinds[k] >= 5, `enterprises that yield ${k}: ${kinds[k]}`);
});

test('drawn with a neighbour: a player three times as likely as a computer nation', () => {
  const G = game();
  G.DOCS.set('me', nation('Ourland', ['p1', 'c1', 'c2', 'c3'])); G.DOCS.set('p1', nation('Playerland')); for (const c of ['c1', 'c2', 'c3']) { G.DOCS.set(c, nation('Bot ' + c)); G.NPC_SET.add(c); }
  const is = G.JVE_ISSUES.find(is => kindOf(is) === 'enterprise' && is.reqSrc === 'n=>hasNb(n)'), m = G.DOCS.get('me');
  /* the sea's enterprises need a coast as well */
  const sea = G.JVE_ISSUES.find(is => /geo\(n,'coast'\)/.test(is.reqSrc));
  assert.ok(sea, 'a sea enterprise'); assert.equal(sea.req(m), false); m.geo.tags = ['coast']; assert.equal(sea.req(m), true); assert.equal(sea.req(nation('Alone')), false);
  let p = 0; const N = 3000;
  for (let i = 0; i < N; i++) { m.issueSeq = i; m.next = is.id; const e = G.nextEntry(m); assert.ok(e.nb && e.nbn, 'a neighbour is named'); if (e.nb === 'p1') p++; }
  assert.ok(Math.abs(p / N - 0.5) < 0.04, `the player is drawn half the time (3 of 6): ${p / N}`);
  assert.equal(is.req(m), true); assert.equal(is.req(nation('Alone')), false, 'not without a neighbour');
  /* an older edict is left alone */
  m.next = 'old1'; assert.equal(G.nextEntry(m).nb, undefined);
  /* a venture's edict, with the venture's partner */
  const v = G.JVE_ISSUES.find(is => is.vjv === 'any');
  assert.equal(v.req(m), false, 'no venture, no venture edict');
  G.JV.docs.set('V1', { id: 'V1', k: 'rail', m: ['me', 'c2'], nm: 'the Ourland–Bot Railway' });
  assert.equal(v.req(m), true); m.next = v.id; const e = G.nextEntry(m); assert.equal(e.nb, 'c2'); assert.equal(e.jv, 'V1');
  assert.equal(G.fill('{JVN} with {NB}', m, e), 'the Ourland–Bot Railway with Bot c2');
});

test('a computer neighbour answers by goodwill, a few hours on; the pact pays both for ten days', () => {
  const G = game(), now = 100 * DAY;
  const me = nation('Ourland', ['c1']); G.DOCS.set('me', me); G.DOCS.set('c1', nation('Botland')); G.NPC_SET.add('c1');
  const is = G.JVE_ISSUES.find(is => kindOf(is) === 'enterprise' && is.jv.k === 'food');
  const o = is.o.find(o => o.jv === 1);
  /* equal shares by default, the larger share is harder to get, the smaller easier */
  assert.ok(G.jveChance(me, 'c1', 2) < G.jveChance(me, 'c1', 1) && G.jveChance(me, 'c1', 1) < G.jveChance(me, 'c1', 3));
  me.gw = { c1: 30 }; assert.ok(G.jveChance(me, 'c1', 1) > 0.9, 'a friend nearly always agrees');
  const notes = G.geoAfter(me, o, { id: is.id, nb: 'c1', nbn: 'Botland' }, now, null);
  assert.ok(notes.some(n => n[0] === 'Joint enterprise' && /Botland is weighing/.test(n[1])), J(notes));
  const P = me.jve[0];
  assert.equal(P.w, 'a'); assert.equal(P.to, 'c1'); assert.equal(P.tm, 1); assert.ok(P.d >= now + 3 * HOUR && P.d <= now + 6 * HOUR);
  assert.equal(me.chain.length, 1); assert.equal(me.chain[0].id, P.y ? 'jve-yes' : 'jve-no'); assert.equal(me.chain[0].at, P.d);
  /* nothing before the answer is due */
  assert.deepEqual(J(G.commit(me, now + HOUR)), []); assert.ok(!me.jve[0].s);
  /* force a yes, then settle */
  me.jve[0].y = 1; const t = me.jve[0].d + HOUR, msg = G.commit(me, t);
  assert.match(msg[0], /Botland agreed to/);
  const E = me.jve[0]; assert.equal(E.s, t); assert.equal(E.u, t + 10 * DAY); assert.equal(E.r, 'food');
  assert.equal(E.v, Math.round(0.15 * 20 * 10) / 10, '15% of a day’s food');
  assert.deepEqual(J(G.bfList(me)), [['food', E.v, E.s, E.u]], 'the stockpile counts it like a briefing');
  /* the answer on the desk opens nothing twice */
  const yes = G.ISSUE_BY_ID['jve-yes'];
  G.geoAfter(me, yes.o[1], { id: 'jve-yes', nb: 'c1' }, t + 2 * HOUR, null);
  assert.equal(me.jve[0].s, t, 'it began once'); assert.equal(me.jve[0].x, 1);
  /* the larger share for us: half as much again, joined by a venture half as much again on top */
  G.set('LINK', 1.5); G.JV.docs.set('V', { id: 'V', k: 'road', m: ['me', 'c1'], nm: 'road' });
  assert.equal(G.jveDay(me, is, 2, 0, G.jveLink('me', 'c1', now)).v, Math.round(0.15 * 1.5 * 1.5 * 20 * 10) / 10);
  assert.equal(G.jveDay(me, is, 3, 0, 1).v, Math.round(0.15 * 0.6 * 20 * 10) / 10);
});

test('a player neighbour finds the offer on its own desk; its answer starts both halves', () => {
  const G = game(), now = 200 * DAY;
  const a = nation('Ourland', ['p1']), b = nation('Theirland', ['me']); G.DOCS.set('me', a); G.DOCS.set('p1', b);
  const is = G.JVE_ISSUES.find(is => kindOf(is) === 'enterprise' && is.jv.k === 'timber'), o = is.o.find(o => o.jv);
  G.geoAfter(a, o, { id: is.id, nb: 'p1', nbn: 'Theirland' }, now, null);
  assert.deepEqual(J(a.sent), [{ to: 'p1', id: 'jve-ask', t: now }]); assert.equal(a.log[0].k, 'shared');
  const P = a.jve[0]; assert.equal(P.d, undefined); assert.equal(P.y, undefined);
  /* on Theirland's desk */
  G.set('ME', 'p1');
  const x = { id: 'jve-ask', nb: 'me', sh: 'me:' + now }, A = G.jveAskOf(x);
  assert.equal(A.is, is); assert.equal(A.e.t, now);
  assert.match(G.fill('{JV}: {JVT}', b, x), new RegExp(is.jv.nm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  const ask = G.ISSUE_BY_ID['jve-ask'], yes = ask.o.find(o => o.jvr === 1);
  b.sent = [{ to: 'me', id: 'jve-yes', t: now + DAY }];
  const notes = G.geoAfter(b, yes, x, now + DAY, null);
  const B = b.jve[0]; assert.equal(B.w, 'b'); assert.equal(B.y, 1); assert.equal(B.s, now + DAY); assert.equal(B.r, 'timber');
  assert.ok(notes.some(n => /until/.test(n[1])), J(notes));
  /* back on Ourland's: the commit sees the answer in Theirland's record */
  G.set('ME', 'me');
  assert.deepEqual(J(G.jveReply(a.jve[0])), { y: 1, at: now + DAY });
  const msg = G.commit(a, now + DAY + HOUR); assert.match(msg[0], /Theirland agreed/);
  assert.equal(a.jve[0].s, now + DAY + HOUR); assert.equal(a.jve[0].y, 1);
  /* the jve-yes on Ourland's desk names this proposal */
  assert.equal(G.jveMineOf(a, { id: 'jve-yes', nb: 'p1', sh: 'p1:' + (now + DAY) }), a.jve[0]);
});

test('an offer too old to answer goes back as a no, and an unanswered one lapses', () => {
  const G = game(), now = 300 * DAY;
  const a = nation('Ourland', ['p1']), b = nation('Theirland', ['me']); G.DOCS.set('me', a); G.DOCS.set('p1', b);
  const is = G.JVE_ISSUES.find(is => kindOf(is) === 'enterprise'), o = is.o.find(o => o.jv);
  G.geoAfter(a, o, { id: is.id, nb: 'p1' }, now, null);
  G.set('ME', 'p1'); const late = now + 6 * DAY, x = { id: 'jve-ask', nb: 'me', sh: 'me:' + now };
  b.sent = [{ to: 'me', id: 'jve-yes', t: late }];
  G.geoAfter(b, G.ISSUE_BY_ID['jve-ask'].o[0], x, late, null);
  assert.equal(b.jve[0].y, 0, 'too late to agree'); assert.equal(b.jve[0].s, undefined); assert.equal(b.sent[0].id, 'jve-no', 'the reply is a no');
  /* a fresh offer nobody answers */
  /* (not before the region has been heard since: the answer may be in it) */
  const G2 = game(), c = nation('Ourland', ['p2']); G2.DOCS.set('me', c); G2.DOCS.set('p2', nation('Silentland'));
  G2.geoAfter(c, o, { id: is.id, nb: 'p2' }, now, null);
  assert.deepEqual(J(G2.commit(c, now + 4 * DAY)), []);
  G2.region(false); assert.deepEqual(J(G2.commit(c, now + 5 * DAY + 1)), [], 'its answer may be in the region, not heard since'); G2.region(true);
  assert.match(G2.commit(c, now + 5 * DAY + 1)[0], /never answered/); assert.equal(c.jve[0].y, 0);
  assert.deepEqual(J(G2.commit(c, now + 6 * DAY)), [], 'said once');
});

test('the stockpile at once, an income for some days, a venture’s share of output', () => {
  const G = game(), now = 400 * DAY, n = nation('Ourland', ['c1']); G.DOCS.set('me', n); G.DOCS.set('c1', nation('Botland')); G.NPC_SET.add('c1');
  /* stk: days of income (bfBase lump 40 here), within the store’s room (100) */
  let notes = G.geoAfter(n, { e: { stk: { food: 1, iron: -0.5, oil: 2 } } }, { id: 'sys-x' }, now, null);
  assert.equal(n.stock.food, 90); assert.equal(n.stock.iron, 30); assert.equal(n.stock.oil, 100, 'no further than the store holds'); assert.equal(n.stockAt, now); assert.equal(n._stockSet, true);
  assert.ok(notes.some(x => x[0] === 'Stockpile'));
  /* inc: a share of a day’s income (bfBase 20) for some days, counted like a briefing */
  G.geoAfter(n, { e: { inc: ['timber', 0.2, 5] } }, { id: 'sys-x' }, now, null);
  assert.deepEqual(J(n.edi), [['timber', 4, now, now + 5 * DAY]]);
  assert.deepEqual(J(G.jveIncomes(n)), [['timber', 4, now, now + 5 * DAY]]);
  G.geoAfter(n, { e: { inc: ['oil', -0.3, 2] } }, { id: 'sys-x' }, now, null); assert.equal(n.edi[1][1], -6, 'a cost too');
  /* vb: on both sides of the venture, while it lasts */
  G.JV.docs.set('V1', { id: 'V1', k: 'road', m: ['me', 'c1'], nm: 'the road' });
  G.geoAfter(n, { e: { vb: [0.5, 4] } }, { id: 'jve-v-x', nb: 'c1', jv: 'V1' }, now, null);
  assert.deepEqual(J(n.jvb), [{ v: 'V1', x: 0.5, a: now, u: now + 4 * DAY }]);
  const V = G.JV.docs.get('V1');
  assert.equal(G.jveVb(V, now + DAY), 1.5); assert.equal(G.jveVb(V, now + 5 * DAY), 1, 'it ends');
  G.DOCS.get('c1').jvb = [{ v: 'V1', x: -0.75, a: now, u: now + 9 * DAY }];
  assert.equal(G.jveVb(V, now + DAY), 0.75, 'the partner’s edicts count too');
  /* the save drops what is over */
  G.commit(n, now + 10 * DAY); assert.equal(n.jvb, undefined);
});

test('the shared half is cleaned on load', () => {
  const G = game(), now = Date.now();
  const d = { jve: [{ i: 'jve-x', w: 'a', to: 'p1', t: now, tm: 2, y: 1, s: now, u: now + 10 * DAY, r: 'food', v: 3.33 },
    { i: 'jve-y', w: 'q', to: 'p1', t: now }, { w: 'a', to: '', t: now }, { i: 'jve-z', w: 'b', to: 'p2', t: now, tm: 9, s: now, u: now + 90 * DAY, r: 'food', v: 1 }],
    jvb: [{ v: 'V', x: 0.5, a: now, u: now + DAY }, { v: 'V', x: 3, a: now, u: now + DAY }, { v: 'V', x: 0.5, a: now, u: now + 99 * DAY }],
    edi: [['food', 2, now, now + DAY], ['gold', 2, now, now + DAY], ['iron', 2, now, now + 30 * DAY]] };
  const n = G.normalize(d);
  assert.equal(n.jve.length, 2);
  assert.deepEqual(J(n.jve[0]), { i: 'jve-x', w: 'a', to: 'p1', t: now, tm: 2, y: 1, s: now, u: now + 10 * DAY, r: 'food', v: 3.3 });
  assert.deepEqual(J(n.jve[1]), { i: 'jve-z', w: 'b', to: 'p2', t: now, tm: 1 }, 'a pact longer than ten days is not believed');
  assert.deepEqual(J(n.jvb), [{ v: 'V', x: 0.5, a: now, u: now + DAY }]);
  assert.deepEqual(J(n.edi), [['food', 2, now, now + DAY]]);
});

test('what an answer does is on its card before the vote', () => {
  const G = game(), n = nation('Ourland', ['c1']); G.DOCS.set('me', n); G.DOCS.set('c1', nation('Botland')); G.NPC_SET.add('c1');
  const is = G.JVE_ISSUES.find(is => kindOf(is) === 'enterprise' && is.jv.k === 'oil'), o = is.o.find(o => o.jv);
  const h = G.gmbOdds(o, n, { id: is.id, nb: 'c1' });
  assert.match(h, /class="opt-jve"/); assert.match(h, /Proposes/); assert.match(h, /computer nation/); assert.match(h, /% likely to agree/);
  const s = G.SYS_ISSUES.find(is => is.o.some(o => o.e && o.e.stk)), so = s.o.find(o => o.e && o.e.stk);
  assert.match(G.gmbOdds(so, n, { id: s.id }), /at once/);
  assert.equal(G.gmbOdds({ e: { stk: { food: 1 } } }, n, { id: 'old5' }), '', 'older edicts unchanged');
  assert.equal(G.gmbOdds(o, { ...n, npc: true }, { id: is.id, nb: 'c1' }), '', 'not for a computer nation');
  /* an invitation's answer opens the Ventures form, and its result has the button */
  const inv = G.JVE_ISSUES.find(is => kindOf(is) === 'invite'), io = inv.o.find(o => o.jvo);
  G.geoAfter(n, io, { id: inv.id, nb: 'c1' }, 5, null);
  assert.equal(G.JV.to, 'c1'); assert.equal(G.JV.k, io.jvo);
  G.S.result = { id: inv.id, t: 5 }; assert.match(G.resultView(), /data-act="jv-go" data-id="c1"/);
  G.S.result = { id: inv.id, t: 6 }; assert.doesNotMatch(G.resultView(), /jv-go/);
});

test('the Ventures tab lists the enterprises, and the stockpile breakdown gives them their own lines', () => {
  const G = game(), now = Date.now(), n = nation('Ourland', ['c1']); G.DOCS.set('me', n); G.DOCS.set('c1', nation('Botland'));
  const is = G.JVE_ISSUES.find(is => kindOf(is) === 'enterprise' && is.jv.k === 'food');
  n.jve = [{ i: is.id, w: 'a', to: 'c1', t: now - DAY, tm: 1, y: 1, s: now - DAY, u: now + 9 * DAY, r: 'food', v: 2 }];
  n.edi = [['food', 0.5, now - HOUR, now + DAY]];
  G.S.nation = n;
  const h = G.jvTab(now); assert.match(h, /^<tab>/); assert.match(h, /Joint enterprises/); assert.match(h, /Running/); assert.match(h, /Botland/);
  const P = G.rbdParts(n, 'food');
  assert.deepEqual(J(P.stock), [['Cities', 5], ['Cabinet briefings', 0.5], ['Joint enterprises', 2], ['Edicts in force', 0.5], ['Other effects', 1]]);
});

test('the admin catalogue and Help know the new effects', () => {
  const G = game();
  for (const k of ['stk', 'inc', 'vb']) assert.ok(G.ADME_EXTRA[k], k);
  assert.ok(G.admeEffects({ jv: 2 }).some(s => /Proposes/.test(s)));
  assert.ok(G.HELP_EXT.some(h => h.k === 'enterprises' && /joint enterprise/.test(h.body())));
});

test('the game around it: incomes ride with the briefings, ventures read the boost, the desk keeps the venture', () => {
  assert.match(source, /const BF_ADDS=\[\];/);
  assert.match(fn('bfList'), /BF_ADDS/);
  assert.match(fn('bfActive'), /bfOwn\(n\)/, 'the briefing card shows only the briefings’ own');
  assert.match(source, /n\.bfx=bfOwn\(n0\)/, 'a briefing never copies the pacts into n.bfx');
  assert.match(fn('jvCityFx'), /jveVb\(V,now\)/);
  assert.match(source, /if\(typeof x\.jv==='string'&&x\.jv\.length>0&&x\.jv\.length<=160\)o\.jv=x\.jv;/, 'the inbox keeps the venture an edict is about');
  const split = readFileSync(new URL('../scripts/split-content.mjs', import.meta.url), 'utf8');
  assert.match(split, /'JVE_ISSUES','SYS_ISSUES'/);
  const css = readFileSync(new URL('../game/parts/css/2026-12-18-joint-enterprises.css', import.meta.url), 'utf8');
  assert.match(css, /\.opt-jve\{/);
  const order = readFileSync(new URL('./edict-order.txt', import.meta.url), 'utf8').trim().split('\n');
  assert.ok(order.length + ALL.length > 3500, `over 3,500 edicts: ${order.length} pinned older ones and these ${ALL.length}`);
  assert.match(source, /Rule on over 3,800 edicts/, 'and the front page counts them');
  const doc = readFileSync(new URL('../docs/joint-enterprises.md', import.meta.url), 'utf8');
  assert.match(doc, /JVE_ISSUES/);
});
