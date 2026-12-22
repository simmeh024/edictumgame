// City names in the flavour of the region and the type of state (19 December 2026; game/lazy/citynames.js, the game's
// side in game/parts/js/2026-12-19-city-names.js and cityNameIdea in 0070-cities.js): the owner asked for a city name
// generator "more random, but fitting with the type of government and region". The generator is a lazy page, tested
// here from the file alone; the game's stand-in until it arrives, and the redraw when it does, from the game's source.
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const ROOT = new URL('../', import.meta.url);
const game = gameSource();
const FILE = readFileSync(new URL('game/lazy/citynames.js', ROOT), 'utf8');
const RV_BAD = new Function(/\nconst RV_BAD=[^\n]*/.exec(game)[0] + '\nreturn RV_BAD;')();
const load = (G = { bad: RV_BAD }) => { const ctx = { window: {} }; vm.runInNewContext(FILE, ctx); return ctx.window.EdictumLazy.citynames(G); };
const M = load();
const GOVS = [['rep', 'Republic'], ['crn', 'Kingdom'], ['crn', 'Queendom'], ['imp', 'Empire'], ['the', 'Theocracy'], ['peo', 'People’s Republic'], ['col', 'Colony'], ['bor', 'Borough'], ['sul', 'Sultanate']];
const many = (o, n = 600, salt = '') => Array.from({ length: n }, (_, i) => M.idea({ seed: 'nation-' + salt + i, cell: 1000 + i * 31, k: 0, nc: i % 4, ...o }));
const share = (names, re) => names.filter(s => re.test(s)).length / names.length;

test('every naming family the regions and languages use has its names, so no region falls back to the mixed bag unseen', () => {
  const fams = new Set();
  const reg = /\nconst FK_REG_FAM=(\{[\s\S]*?\});/.exec(game); assert.ok(reg, 'FK_REG_FAM is in the game');
  for (const f of Object.values(new Function('return ' + reg[1])())) fams.add(f);
  const lang = /\nconst FK_LANG=([\s\S]*?\]\]);/.exec(game); assert.ok(lang, 'FK_LANG is in the game');
  for (const [, f] of new Function('return ' + lang[1])()) fams.add(f);
  for (const f of fams) assert.ok(M.F[f], `the family ${f} has city names`);
  assert.ok(Object.keys(M.F).length >= 17);
});

test('the same nation, hex, count of cities and draw give the same name; Suggest (k) and another hex give others', () => {
  const o = { seed: 'abc', cell: 42, k: 0, nc: 1, fam: 'nor', gov: 'crn', pt: 'Kingdom', coast: true };
  assert.equal(M.idea(o), M.idea({ ...o }), 'the suggestion holds still while the page is drawn again');
  const draws = new Set([0, 1, 2, 3, 4, 5, 6, 7].map(k => M.idea({ ...o, k })));
  assert.ok(draws.size >= 6, 'Suggest gives a different name nearly every time: ' + [...draws].join(', '));
  assert.ok(new Set([1, 2, 3, 4, 5].map(cell => M.idea({ ...o, cell }))).size >= 4, 'another hex, another name');
  assert.notEqual(M.idea({ ...o, nc: 2 }), M.idea(o), 'a new city founded, new ideas');
});

test('a name already in the region is never suggested again', () => {
  const o = { seed: 'abc', cell: 42, fam: 'en', gov: 'rep' };
  const first = M.idea(o), taken = new Set([first.toLowerCase()]);
  assert.notEqual(M.idea({ ...o, taken }), first);
  assert.notEqual(M.idea({ ...o, taken: [first.toUpperCase()] }), first, 'a list will do, in any case');
  /* a region crowded with this nation's own first ideas still gets a fresh one */
  const crowd = new Set(Array.from({ length: 30 }, (_, k) => M.idea({ ...o, k }).toLowerCase()));
  assert.ok(!crowd.has(M.idea({ ...o, taken: crowd }).toLowerCase()));
});

test('names are tidy: letters, spaces and dashes, 3 to 24 long, no word the filter catches, and varied', () => {
  for (const fam of Object.keys(M.F)) {
    const names = [];
    for (const [gov, pt] of GOVS) names.push(...many({ fam, gov, pt, coast: true }, 60, pt + 'c'), ...many({ fam, gov, pt, high: true }, 60, pt + 'h'), ...many({ fam, gov, pt }, 60, pt));
    for (const s of names) {
      assert.match(s, /^[A-Z][A-Za-z]*(?:[ -][A-Za-z]+)*$/, `${fam}: ${s}`);
      assert.ok(s.length >= 3 && s.length <= 24, `${fam}: ${s} is 3 to 24 long`);
      assert.ok(!RV_BAD.test(s.toLowerCase()), `${fam}: ${s} passes the word filter`);
      assert.ok(!/[a-z][A-Z]/.test(s), `${fam}: ${s} has no word glued to another`);
    }
    assert.ok(new Set(names).size >= names.length * 0.4, `${fam}: varied (${new Set(names).size} of ${names.length})`);
  }
  assert.equal(load({}).idea({ seed: 'x', cell: 1, fam: 'en' }).length > 2, true, 'without a filter it still names');
});

test('the region shows: each family sounds like itself', () => {
  const ends = (fam, re, min, o = {}) => { const v = share(many({ fam, gov: '', ...o }), re); assert.ok(v >= min, `${fam}: ${(v * 100).toFixed(0)}% match ${re}`); };
  ends('nor', /(by|heim|dal|stad|berg|rud|mark|land|voll|aker|set|lia|vang|mo|bo|vik|sund|havn|nes|strand|fjord|holm|vag|oy|sjo|fjell|tind|li|haug)$/, 0.85);
  ends('jpn', /(shima|gawa|yama|saki|hara|zawa|oka|kura|sawa|mori|no|da|ta|ba|naka|tsuka|sato|hata|kawa)$/, 0.85);
  ends('ita', /(o|a|e|i)$/, 0.9);
  ends('ger', /(burg|berg|heim|dorf|hausen|stadt|bach|feld|tal|au|ingen|brunn|hof|wald|wil|ikon|egg|furt|bruck)$/, 0.75);
  ends('dut', /(dam|wijk|veen|horst|dijk|hoven|drecht|zijl|sloot|burg|berg|huizen|lo|holt|broek|woude|warden|rode|recht|meer|beek)$/, 0.75);
  ends('ita', /^(Porto |Marina di |Lido di )| al Mare$/, 0.3, { coast: true });
  ends('ita', /^(Monte|Rocca|Castel) | in Colle$/, 0.25, { high: true });
  ends('en', /(haven|mouth|port|hithe|cliffe)$|^Port | (Bay|Sands|Quay|Head)$/, 0.3, { coast: true });
  ends('wst', / (Springs|Creek|Gulch|Junction|Flats|Falls|Bend|Wells|Crossing|Gap|Hollow|Fork|Station|Landing|Harbor|Point|Bay|Cove)$|ville$|ton$|^Fort /, 0.9);
  /* English-flavoured forms that are glued to the root stay out of the other families: a Japanese kingdom is never Kingsyama */
  for (const fam of Object.keys(M.F).filter(f => f !== 'en' && f !== 'wst'))
    for (const [gov, pt] of GOVS) for (const s of many({ fam, gov, pt }, 120))
      assert.ok(!/^(Kings|Queens|Princes|Dukes|Abbots|Bishops|Priors|Crown)[a-z]|minster$|^Kingsport$|^(Liberty|Concord|Independence|Freeport|Progress)$/.test(s), `${fam} ${pt}: ${s}`);
});

test('the type of state shows in about a third of the names, in the family’s own words where it has them', () => {
  const g = (fam, gov, pt, re, min, lead = '') => { const v = share(many({ fam, gov, pt, lead }), re); assert.ok(v >= min, `${fam} ${pt}${lead ? ' (' + lead + ')' : ''}: ${(v * 100).toFixed(0)}% match ${re}`); return v; };
  g('nor', 'crn', 'Kingdom', /^Kongs/, 0.15);
  g('nor', 'crn', 'Queendom', /^Dronnings/, 0.15);
  g('nor', 'crn', 'Republic', /^Dronnings/, 0.15, 'Queen');
  g('ger', 'crn', 'Principality', /^Fuersten/, 0.15);
  g('dut', 'crn', 'Grand Duchy', /^Hertogen/, 0.15);
  g('fre', 'the', 'Theocracy', /^Sainte?-/, 0.15);
  g('ita', 'imp', 'Empire', /^(Augusta|Colonia|Forum|Castra) /, 0.15);
  g('jpn', 'peo', 'People’s Republic', /^Aka/, 0.15);
  g('ara', 'sul', 'Sultanate', /^(Qasr|Madinat|Bab|Dar al-|Shah)|abad$/, 0.15);
  g('en', 'bor', 'Borough', /^(Little|Lower|Upper|Much) | (Green|End|Market|Parva|Magna|Cross)$/, 0.12);
  g('en', 'col', 'Colony', /^(New|Fort|Camp|Mission) | (Landing|Station|Settlement|Crossing)$/, 0.15);
  g('en', 'the', 'Theocracy', /^(St|Saint|Holy|Temple) |minster$|^(Abbots|Bishops|Priors)/, 0.15);
  const peo = g('en', 'peo', 'People’s Republic', /^(Red|October|Unity|Victory) |grad$| Commune$|^Progress$/, 0.15);
  assert.ok(peo < 0.55, 'and two thirds still plain names of the region');
  assert.equal(share(many({ fam: 'en', gov: 'rep', pt: 'Republic' }), /^Kings|^Royal |Regis$/), 0, 'a republic has no royal towns');
  /* the leader's title makes a crown of a nation fdFam calls a crown; a queen's names are not a king's */
  assert.equal(share(many({ fam: 'en', gov: 'crn', pt: 'Queendom' }), /^Kings/), 0);
});

test('a mixed region gives each nation one family of its own, English about half the time', () => {
  const fams = Array.from({ length: 400 }, (_, i) => M.famOf({ seed: 'n' + i, fam: 'mix' }));
  for (const f of fams) assert.ok(M.F[f]);
  const en = fams.filter(f => f === 'en').length / fams.length;
  assert.ok(en > 0.4 && en < 0.7, `English ${(en * 100).toFixed(0)}%`);
  assert.ok(new Set(fams).size >= 12, 'and the rest spread over the others');
  assert.equal(M.famOf({ seed: 'n7', fam: 'mix' }), M.famOf({ seed: 'n7', fam: 'nonsense' }), 'the same nation, the same family');
  assert.equal(M.famOf({ seed: 'n7', fam: 'gre' }), 'gre', 'a known family is kept');
});

test('pieces meet cleanly: a doubled letter once, two vowels as the family says', () => {
  assert.equal(M.join('Holm', 'mere'), 'Holmere');
  assert.equal(M.join('Rawda', 'iya'), 'Rawdiya');
  assert.equal(M.join('Taka', 'oka', 1), 'Takaoka');
  assert.equal(M.join('Copper', ' Springs'), 'Copper Springs');
});

/* ── the game's side ── */
const fn = name => { const i = game.indexOf('\nfunction ' + name + '('); assert.ok(i >= 0, name); let d = 0, j = game.indexOf('{', i); for (; j < game.length; j++) { if (game[j] === '{') d++; else if (game[j] === '}' && --d === 0) break; } return game.slice(i + 1, j + 1); };

test('the game lends the file only its word filter, and asks for it where a city name is first offered', () => {
  assert.match(game, /\nLZ_API\.citynames=\(\)=>\(\{bad:RV_BAD\}\);/);
  assert.match(FILE, /\nconst \{bad\} = G;\n/);
  assert.match(fn('cityNameIdea'), /lzMod\('citynames'\)/);
  const form = fn('foundCityForm'), panel = fn('hexPanel');
  assert.match(form, /if\(!S\.cityName\|\|ctnStale\(\)\)S\.cityName=cityNameIdea\(S\.citySite\)/);
  assert.match(panel, /if\(!S\.cityName\|\|S\.citySite!==cell\|\|ctnStale\(\)\)/);
  for (const [f, id] of [[form, 'city-name'], [panel, 'mc-name']])
    assert.match(f, new RegExp(`id="${id}"[^>]*>\\$\\{ctnSuggestBtn\\(\\)\\}<button class="btn" type="submit"`), `Suggest sits between the name and the Found button (${id})`);
  assert.match(game, /data-act="ct-suggest"/);
});

function gameSide() {
  const S = { nation: { seed: 'zz', pretitle: 'Kingdom', leader: 'King', cities: [{}], capital: 'Oldcap' }, ctnK: 0 };
  const LZ = { mods: {} }, asked = [];
  const code = [/\nconst CITY_ROOTS=[^\n]*/.exec(game)[0], /\nconst CITY_ENDS=[^\n]*/.exec(game)[0], fn('hash'), fn('cityNameIdea'), fn('ctnTaken'), fn('ctnArgs'), fn('ctnStale')].join('\n');
  const f = new Function('S', 'LZ', 'lzMod', 'isCoastal', 'MAP', 'fkFam', 'fdFam', 'stateBase', 'cityState', 'territory', 'allNations',
    code + '\nreturn {cityNameIdea,ctnArgs,ctnStale,hash,CITY_ROOTS,CITY_ENDS};');
  const G = f(S, LZ, n => { asked.push(n); return LZ.mods[n] || null; }, () => false, { T: { 5: 2, 6: 3 } }, () => 'nor', () => 'crn', n => n.pretitle,
    () => ({ all: [{ nm: 'Skerrvik' }, { nm: 'Lundhavn' }] }), () => ({}), () => [{ n: { capital: 'Grimstad' } }, { n: {} }]);
  return { S, LZ, asked, G };
}

test('until the file arrives the old roots and endings stand in, and an untouched stand-in is drawn again when it does', () => {
  const { S, LZ, asked, G } = gameSide();
  const old = G.cityNameIdea(5);
  assert.deepEqual(asked, ['citynames'], 'the first offer fetches the file');
  const h = G.hash('zz:city:5');
  assert.equal(old, G.CITY_ROOTS[h % G.CITY_ROOTS.length] + G.CITY_ENDS[(h >>> 5) % G.CITY_ENDS.length], 'the same stand-in as before');
  assert.equal(S.ctnOld, old);
  S.cityName = old;
  assert.equal(G.ctnStale(), false, 'not yet: nothing to draw it with');
  LZ.mods.citynames = M;
  assert.equal(G.ctnStale(), true, 'the file is here and the name is still the stand-in');
  S.cityName = 'My Own Town';
  assert.equal(G.ctnStale(), false, 'a name the player typed stays');
  S.cityName = G.cityNameIdea(5);
  assert.notEqual(S.cityName, old); assert.equal(G.ctnStale(), false);
  S.ctnK = 3; LZ.mods.citynames = null;
  assert.notEqual(G.cityNameIdea(5), old, 'Suggest varies the stand-in too');
});

test('the game hands the generator the nation, its family and type of state, the hex and the names already taken', () => {
  const { S, G } = gameSide();
  S.ctnK = 2;
  const a = G.ctnArgs(6);
  assert.equal(a.seed, 'zz'); assert.equal(a.cell, 6); assert.equal(a.k, 2); assert.equal(a.nc, 1);
  assert.equal(a.fam, 'nor'); assert.equal(a.gov, 'crn'); assert.equal(a.pt, 'Kingdom'); assert.equal(a.lead, 'King');
  assert.equal(a.coast, false); assert.equal(a.high, true);
  assert.deepEqual([...a.taken].sort(), ['grimstad', 'lundhavn', 'skerrvik']);
  assert.equal(G.ctnArgs(5).high, false);
});

test('the game hands the tests its probe once: a part adds its own as a property, never by calling it', () => {
  /* the browser suites' hook (test/lib.mjs) sets window.G to what EDICTUM_PROBE is called with, so a second call would
     put a part's object in place of the game's, and every suite would stop at its first step (19 Dec 2026, CTN) */
  const src = gameSource(), calls = src.match(/window\.EDICTUM_PROBE\(/g) || [];
  assert.equal(calls.length, 1, 'one call, the game’s own (0790)');
  assert.match(src, /window\.EDICTUM_PROBE\.CTN=\(\)=>\(\{cityNameIdea,ctnArgs,ctnStale,ctnTaken\}\)/);
});
