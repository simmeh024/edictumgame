// Settings › Numbers and units: the engine that writes amounts, dates, times and measures the way the player chose
// (game/parts/js/2026-12-31-numbers-core.js; docs/numbers-units.md). The page itself: test/numbers-units-e2e.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const core = fs.readFileSync(new URL('../game/parts/js/2026-12-31-numbers-core.js', import.meta.url), 'utf8');
const pageJs = fs.readFileSync(new URL('../game/parts/js/2026-12-31-numbers-page.js', import.meta.url), 'utf8');
function fn(name) {
  const at = html.indexOf('\nfunction ' + name + '(');
  if (at < 0) throw new Error('no function ' + name);
  let i = html.indexOf('{', html.indexOf(')', at)), depth = 0;
  for (; i < html.length; i++) { if (html[i] === '{') depth++; else if (html[i] === '}' && --depth === 0) break; }
  return html.slice(at + 1, i + 1);
}
const line = start => { const at = html.indexOf('\n' + start) + 1; if (!at) throw new Error('missing ' + start); return html.slice(at, html.indexOf('\n', at)); };
const NBSP = '\u00a0', THIN = '\u202f';
const plain = s => String(s).replace(/\u00a0/g, ' ');

function game({ lang = 'en', stored = null } = {}) {
  const store = new Map(stored ? [['statehood.fmt', JSON.stringify(stored)]] : []);
  const c = vm.createContext({
    console, Intl, Date, Map, WeakMap, NodeFilter: { SHOW_TEXT: 4 },
    document: { body: null, addEventListener() {} },
    localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, v) },
  });
  vm.runInContext(`${line('const NUMP_OPT=')}\n${fn('numpClean')}\n${line('const NUMP=')}\n${line('const NUMF=')}\n${fn('numFmt')}
    var LANG=${JSON.stringify(lang)};function uiLang(){return LANG;}function uiLocale(){return {en:'en-GB',fr:'fr-FR',es:'es-419'}[LANG];}
    function sgLS(k,v){if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}
    var S={nation:{currency:'crown'}},OBS=false,PV=false,FR_NO='.x',FR_ATTRS=['title'],FR_SET=new WeakMap(),FR_CACHE=new Map(),fpFmtD=null,RENDERS=0,SAVED=[];
    let FR_RAW=false;function render(){RENDERS++;}function shell(){}function dmSet(f){S.nation.dmx=S.nation.dmx||{};f(S.nation.dmx);SAVED.push(S.nation.dmx.nu);}
    function cuOf(n){return {crown:{sy:'K',sp:'b'},florin:{sy:'ƒ',sp:'a'}}[n.currency];}function frCurFr(w){return {crown:'couronne',crowns:'couronnes'}[w]||w;}
    function frTr(k){return {'701 million people':'701 millions d’habitants','701 million crowns':'701 millions de couronnes'}[k]||'';}
    ${fn('plural')}\n${line('const FMT_Z=')}\n${fn('fmtWith')}`, c);
  for (const n of ['fmtPop', 'fmtBig', 'fmtDate', 'fmtTime', 'dayTail', 'fmtDur', 'numShort']) vm.runInContext(fn(n), c);
  vm.runInContext(`${line('const numFull=')}\n${core}
    const fmtPop0=fmtPop,fmtBig0=fmtBig;
    this.api={P:NUMP,X:FMUX,OPT:NUMP_OPT,text:fmuText,set:o=>{Object.assign(NUMP,numpClean({...NUMP,...o}));fmuRefresh();FMU_CACHE.clear();},reset(){Object.assign(NUMP,numpClean(null));fmuRefresh();FMU_CACHE.clear();},
      pop:p=>numAs(p*1e6,'p',()=>fmtPop0(p)),big:x=>numAs(x,'m',()=>fmtBig0(x)),pow:numPow,words:numWords,short:numShort,pack:fmuPack,unpack:fmuUnpack,apply:fmuApply,choose:fmuSet,follow:fmuFollow,synced:fmuSynced,tr:k=>frTr(k),frIn:fmuFrIn,frOut:fmuFrOut,curPl,EX:FMU_EX};`, c);
  c.api.store = store; c.api.ctx = c;
  return c.api;
}
/* what a page shows: the text the game wrote, rewritten */
const see = (g, o, s, tr) => { g.reset(); g.set(o); return g.text(s, !!tr); };

test('as the game starts nothing is rewritten, and an unknown stored choice falls back to the standard', () => {
  const g = game({ stored: { n: 'zz', c: '24', nm: 'xx' } });
  assert.equal(g.X.on, false);
  assert.equal(g.pack(g.P), 'std');
  assert.equal(g.pop(1169.4), '1.17 billion');
  assert.equal(g.big(23.654e12), '23.65 trillion');
  assert.equal(game({ stored: { n: 's', c: '12' } }).pop(4.37), '4.37M', 'the choices players made before are kept');
});

test('names of big numbers: American, European long scale, Indian', () => {
  const g = game();
  assert.equal(see(g, { nm: 'eu' }, '1.17 billion people'), '1.17 milliard people');
  assert.equal(see(g, { nm: 'eu' }, '23.65 trillion crowns'), '23.65 billion crowns');
  assert.equal(see(g, { nm: 'eu' }, '2.50 quadrillion crowns'), '2.50 billiard crowns');
  assert.equal(see(g, { nm: 'eu' }, '4.37 million people'), '4.37 million people');
  assert.equal(see(g, { nm: 'in' }, '1.17 billion people'), '117 crore people');
  assert.equal(see(g, { nm: 'in' }, '4.37 million people'), '43.7 lakh people');
  assert.equal(see(g, { nm: 'in' }, '23.65 trillion crowns'), '23.65 lakh crore crowns');
  assert.equal(see(g, { nm: 'in' }, '1,234,567 crowns'), '12,34,567 crowns');
  assert.equal(see(g, { nm: 'eu', sp: 'eu' }, '1.17 billion people of 1,234.5'), '1,17 milliard people of 1.234,5');
});

test('styles and decimals, from the exact amount', () => {
  const g = game();
  g.set({ n: 's' }); assert.equal(g.pop(1169.4), '1.17B');
  g.set({ dc: '3' }); assert.equal(g.pop(1169.4), '1.169B');
  g.set({ n: 'f', dc: 'a' }); assert.equal(g.pop(1169.4), '1,169,400,000');
  g.set({ n: 'p' }); assert.equal(g.pop(1169.4), '1.17 × 10⁹');
  g.set({ n: 'w', dc: '0' }); assert.equal(plain(g.pop(1169.4)), '1 billion');
  g.set({ dc: '3' }); assert.equal(plain(g.pop(1169.4)), '1.169 billion');
  g.reset(); g.set({ m: 's' });
  assert.equal(plain(g.pop(1169.4)), '1.17 billion', 'money can have a style of its own');
  assert.equal(g.big(23.654e12), '23.7T');
  assert.equal(g.pow(999.9e6, 'a'), '1 × 10⁹', 'rounding up takes the next power');
  assert.equal(g.words(999.9996e6, 2), '1.00 billion');
  assert.equal(g.pow(12345), '12,345');
});

test('a number the game wrote in words follows the style too', () => {
  const g = game();
  assert.equal(see(g, { n: 's' }, 'Another city at 1.25 billion people'), 'Another city at 1.25B people');
  assert.equal(see(g, { n: 'f' }, 'at 300 million people'), 'at 300,000,000 people');
  assert.equal(see(g, { n: 'p' }, 'at 300 million people'), 'at 3 × 10⁸ people');
  assert.equal(see(g, { n: 's', nm: 'eu' }, 'at 1.25 billion people'), `at 1.25${NBSP}Md people`);
  assert.equal(see(g, { n: 's', nm: 'in' }, 'at 1.25 billion people'), `at 125${NBSP}Cr people`);
});

test('separators, and what is not an amount stays as it is', () => {
  const g = game();
  assert.equal(see(g, { sp: 'eu' }, '1,234.56'), '1.234,56');
  assert.equal(see(g, { sp: 'sp' }, '1,234.56'), `1${THIN}234,56`);
  assert.equal(see(g, { sp: 'ch' }, '1,234,567.5'), '1’234’567.5');
  assert.equal(see(g, { sp: 'eu' }, '12.4%'), '12,4%');
  for (const s of ['version 1.2.3', 'v1.5', 'towns 1,2 and 3', 'PR 1,23', '31 Dec 2026', '14:05', 'VIT-52A0C'])
    assert.equal(see(g, { sp: 'eu' }, s), s);
});

test('money by its symbol, before or after the amount', () => {
  const g = game();
  assert.equal(see(g, { cu: 's' }, '1,234 crowns a year'), `K${NBSP}1,234 a year`);
  assert.equal(see(g, { cu: 's' }, '23.65 trillion crowns'), `K${NBSP}23.65 trillion`);
  g.curPl({ currency: 'florin' });
  assert.equal(g.text('90 florins', false), `90${NBSP}ƒ`);
  assert.equal(g.text('the crowns of 1,234 people', false), 'the crowns of 1,234 people');
});

test('dates', () => {
  const g = game();
  assert.equal(see(g, { d: 'us' }, 'since 31 Dec 2026, 14:05'), 'since Dec 31, 2026, 14:05');
  assert.equal(see(g, { d: 'us' }, 'Thu 31 Dec'), 'Thu, Dec 31');
  assert.equal(see(g, { d: 'us' }, '3–7 Jan 2027'), 'Jan 3–7, 2027');
  assert.equal(see(g, { d: 'iso' }, 'since 1 January 2027'), 'since 2027-01-01');
  assert.equal(see(g, { d: 'iso' }, 'on 4 May'), 'on 4 May', 'without its year it keeps its order');
  assert.equal(see(g, { d: 'us' }, '31 March hares and 5 May'), 'March 31 hares and May 5');
  const f = game({ lang: 'fr' });
  assert.equal(see(f, { d: 'iso' }, 'le 31 déc. 2026', true), 'le 2026-12-31');
  assert.equal(see(f, { d: 'iso' }, 'le 1er janvier 2027', true), 'le 2027-01-01');
  assert.equal(see(game({ lang: 'es' }), { d: 'iso' }, 'el 5 de septiembre de 2027', true), 'el 2027-09-05');
});

test('the clock in a text that names UTC', () => {
  const g = game();
  assert.equal(see(g, { c: '12' }, 'at 18:00 UTC'), 'at 6:00 PM UTC');
  assert.equal(see(g, { c: '12' }, 'at 00:30 UTC'), 'at 12:30 AM UTC');
  assert.equal(see(g, { c: '12' }, 'a score of 18:00'), 'a score of 18:00');
});

test('kilometres, land, warmth and rain', () => {
  const g = game();
  assert.equal(see(g, { u: 'mi' }, '84 km away'), '52 miles away');
  assert.equal(see(g, { u: 'mi' }, '4,120,500 km²'), '1,590,934 sq mi');
  assert.equal(see(g, { u: 'mi' }, 'at 90 km/h'), 'at 56 mph');
  assert.equal(see(g, { u: 'mi' }, '4.12 million km²'), '1.59 million sq mi');
  assert.equal(see(g, { u: 'mi' }, '1.6 km'), '1 mile');
  assert.equal(see(g, { t: 'f' }, '12.4 °C'), '54.3 °F');
  assert.equal(see(g, { t: 'f' }, 'from −5 to 20 °C'), 'from 23 to 68 °F');
  assert.equal(see(g, { t: 'f' }, '18°C'), '64°F');
  assert.equal(see(g, { r: 'in' }, 'with 640 mm of rain a year'), 'with 25.2 inches of rain a year');
  assert.equal(see(g, { r: 'in' }, 'a note of 140 × 70 mm'), 'a note of 140 × 70 mm', 'a size stays');
  assert.equal(see(g, { u: 'mi', sp: 'eu' }, '4,120,500 km²'), '1.590.934 sq mi');
  assert.equal(see(game({ lang: 'fr' }), { u: 'mi' }, 'à 84 km', true), 'à 52 miles');
  assert.equal(see(game({ lang: 'es' }), { u: 'mi' }, 'a 84 km', true), 'a 52 millas');
});

test('how long still, or at what time', () => {
  const g = game();
  const at = ms => { const d = new Date(Date.now() + ms - 3e4); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const c = see(g, { w: 'c' }, 'The Farm is ready in 3 h 20 min.');
  assert.ok(c.startsWith(`The Farm is ready at ${at(12e6)}`), c);
  const b = see(g, { w: 'b' }, 'The Farm is ready in 3 h 20 min.');
  assert.ok(b.startsWith(`The Farm is ready in 3 h 20 min (${at(12e6)}`), b);
  for (const s of ['a rise of 3 in 20 min', 'born in 3 hours of labour', 'It takes 3 h 20 min.']) assert.equal(see(g, { w: 'c' }, s), s);
});

test('on a French page: French names, and styled amounts are still translated', () => {
  const g = game({ lang: 'fr' });
  assert.equal(see(g, { sp: 'eu' }, '1.17 milliard d’habitants', true), '1,17 milliard d’habitants');
  assert.equal(see(g, { n: 's' }, '1.5 billion de couronnes', true), `1,5${NBSP}Bn de couronnes`, 'a French billion is a million million');
  g.reset(); g.set({ n: 's' });
  assert.equal(g.tr('4.37M people'), '4.37M d’habitants');
  g.set({ n: 'f' });
  assert.equal(plain(g.tr('4,370,000 people')), '4,370,000 habitants', 'no "de" after a number in full');
  assert.equal(g.frOut(g.frIn(`1${THIN}234,5 km`)), `1${THIN}234,5 km`);
});

test('on a Spanish page: mil millones and billones, with short forms of their own', () => {
  const g = game({ lang: 'es' });
  assert.equal(see(g, { sp: 'eu' }, '1.17 mil millones de habitantes', true), '1,17 mil millones de habitantes');
  assert.equal(see(g, { n: 's' }, '1.17 mil millones de habitantes', true), `1,170${NBSP}M de habitantes`);
  assert.equal(see(g, { n: 's' }, '23.6 billones de coronas', true), `23.6${NBSP}B de coronas`, 'a Spanish billón is a million million');
  assert.equal(see(g, { n: 'f' }, '4.5 millones de habitantes', true), '4,500,000 habitantes');
  assert.equal(see(g, { n: 'p' }, '1.17 mil millones de habitantes', true), '1.17 × 10⁹ habitantes');
  assert.equal(see(g, { t: 'f' }, 'de 5 a 20 °C', true), 'de 41 a 68 °F');
  assert.equal(see(g, { r: 'in' }, 'con 640 mm de lluvia al año', true), 'con 25.2 pulgadas de lluvia al año');
});

test('the choices are kept: on this device, and with the nation when asked', () => {
  const g = game(), n = g.ctx.S.nation;
  g.choose({ nm: 'eu', c: '12' });
  assert.deepEqual(JSON.parse(g.store.get('statehood.fmt')).nm, 'eu');
  assert.equal(g.ctx.SAVED.length, 0, 'nothing goes to the account unless asked');
  g.store.set('statehood.fmtsync', '1'); g.choose({ u: 'mi' });
  assert.equal(n.dmx.nu, 'nm=eu;c=12;u=mi');
  assert.deepEqual({ ...g.unpack(n.dmx.nu) }, { ...g.P });
  // a phone that made no choice follows; one set to itself does not
  const phone = game(); phone.ctx.S.nation.dmx = { nu: 'nm=eu;c=12;u=mi' }; phone.follow();
  assert.equal(phone.P.nm, 'eu'); assert.equal(phone.P.u, 'mi');
  const own = game(); own.store.set('statehood.fmtsync', '0'); own.ctx.S.nation.dmx = { nu: 'nm=eu' }; own.follow();
  assert.equal(own.P.nm, 'us');
  // a broken value brings nothing in
  const bad = game(); bad.ctx.S.nation.dmx = { nu: 'nm=<b>;n=9' }; bad.follow();
  assert.equal(bad.pack(bad.P), 'std');
});

test('every choice has a way to be set on the page, and the account keeps the longest one', () => {
  const g = game();
  for (const k of Object.keys(g.OPT)) assert.ok(k === 'tp' ? pageJs.includes("data-fmu=\"tp\"") : pageJs.includes(`'${k}'`), k);
  const last = Object.fromEntries(Object.entries(g.OPT).map(([k, v]) => [k, v[v.length - 1]]));
  assert.match(g.pack(last), /^[a-z0-9=;]{3,120}$/, 'dmxClean (0090) accepts it');
});
