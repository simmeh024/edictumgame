// The Spanish interface (19 Dec 2026): Settings › Display › Language › Español, ES_MORE in 0365-spanish.js, read by the
// same text swap as the French (0370, UI_ES), cut into es.js by build.py.
import { gameSource } from '../game/source.mjs';
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const src = gameSource();
const block = src.slice(src.indexOf('// ===== French interface'), src.indexOf('frStart();\n'));
const store = {}; globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
/* the block as a page set to lang would run it; es replaces ES_MORE, fr FR_MORE */
const load = (lang, { es, fr } = {}) => {
  store['statehood.lang.v1'] = lang; let b = block;
  const swap = (mark, obj) => { if (!obj) return; const a = b.indexOf(`/*${mark}*/`), e = b.indexOf(`/*${mark}_END*/`) + mark.length + 8; b = b.slice(0, a) + `const ${mark}=` + JSON.stringify(obj) + ';' + b.slice(e); };
  swap('ES_MORE', es); swap('FR_MORE', fr);
  return new Function(b + ';return {uiLang,setUiLang,uiLocale,frText,frTr,FR_UI,FR_MORE,ES_MORE,frPats,UI_ES};')();
};

test('Spanish: the setting, and a page in Spanish swaps to Spanish', () => {
  assert.match(src, /\[\['en','English'\],\['fr','Français'\],\['es','Español'\]\]/, 'Settings › Display has Español');
  const f = load('es');
  assert.equal(f.uiLang(), 'es'); assert.equal(f.UI_ES, true); assert.equal(f.uiLocale(), 'es-MX');
  f.setUiLang('de'); assert.equal(f.uiLang(), 'en', 'a language the game does not have is English'); f.setUiLang('es');
  const n = { nodeValue: '  Settings ', parentNode: null }; f.frText(n); assert.equal(n.nodeValue, '  Configuración ');
  const u = { nodeValue: 'Your nation', parentNode: null }; f.frText(u); assert.equal(u.nodeValue, 'Tu nación');
  const w = { nodeValue: 'my own words', parentNode: null }; f.frText(w); assert.equal(w.nodeValue, 'my own words');
});

test('Spanish: the French the parts add to FR_UI never shows on a Spanish page', () => {
  const f = load('es', { es: { d: { Cancel: 'Cancelar' }, p: [] } });
  f.FR_UI['Close'] = 'Fermer';  // as a part does: for(…)if(!(k in FR_UI))FR_UI[k]=v
  const n = { nodeValue: 'Close', parentNode: null }; f.frText(n); assert.equal(n.nodeValue, 'Close', 'no French, no Spanish: English');
  const c = { nodeValue: 'Cancel', parentNode: null }; f.frText(c); assert.equal(c.nodeValue, 'Cancelar');
  // and the French page still reads the French, with its base words from fr.js (FR_MORE.u)
  const g = load('fr'); assert.equal(g.UI_ES, false); assert.equal(g.frTr('Settings'), 'Paramètres');
  assert.equal(g.FR_UI['Cancel'], 'Annuler', 'FR_MORE.u fills FR_UI');
});

test('Spanish: patterns, plurals for exactly 1, numbers as written, the currency as corona', () => {
  globalThis.plural = w => /s$/.test(w) ? w : w + 's'; globalThis.S = { nation: { currency: 'crown' } };
  try {
    const f = load('es', { es: { d: { Red: 'Rojo' }, p: [['Colour {n}: {t}', 'Color {n}: {t}'], ['{n} cities', '{n} ciudad{n?es}'],
      ['{n} new laws', '{n} {n?ley nueva|leyes nuevas}'], ['{n} {c}', '{n} {c}'], ['{n} billion {c} a year', '{n} mil millones de {c} al año']] } });
    const tr = k => f.frTr(k);
    assert.equal(tr('Colour 2: Red'), 'Color 2: Rojo', 'no French no-break space before the colon');
    assert.equal(tr('1 cities'), '1 ciudad'); assert.equal(tr('0 cities'), '0 ciudades', 'zero is plural in Spanish');
    assert.equal(tr('1.5 cities'), '1.5 ciudades'); assert.equal(tr('2 new laws'), '2 leyes nuevas'); assert.equal(tr('1 new laws'), '1 ley nueva');
    assert.equal(tr('21,213 crowns'), '21,213 coronas', 'numbers stay as written (Mexico), the default crown is a corona');
    assert.equal(tr('1 crown'), '1 corona');
    assert.equal(tr('106.1 billion crowns a year'), '106.1 mil millones de coronas al año');
    assert.equal(tr('3 billion people'), '', 'only the nation’s own currency counts as money');
  } finally { delete globalThis.S; delete globalThis.plural; }
});

test('Spanish: the dictionary is sound', () => {
  const f = load('es'), M = f.ES_MORE;
  assert.equal(src.split('/*ES_MORE*/').length, 2, 'one ES_MORE block, which build.py cuts out');
  assert.match(src, /\/\*ES_MORE\*\/const ES_MORE=\{[\s\S]*?\};\/\*ES_MORE_END\*\//);
  assert.ok(src.indexOf('/*ES_MORE*/') < src.indexOf('const UI_ES='), 'ES_MORE is there before the swap reads it');
  assert.ok(Object.keys(M.d).length > 3000 && M.p.length > 800, 'the everyday screens: ' + Object.keys(M.d).length + ' texts, ' + M.p.length + ' patterns');
  for (const [k, v] of Object.entries(M.d)) { assert.ok(v.trim(), k); assert.equal(k, k.replace(/\s+/g, ' ').trim(), 'a key with folded spaces: ' + k); }
  for (const [en, es] of M.p) {
    const has = new Set(en.match(/\{[ntxc]\d?\}/g) || []);
    for (const s of es.match(/\{[ntxc]\d?(?:\?[^}]*)?\}/g) || []) assert.ok(has.has(s.replace(/\?.*\}/, '}')), `${es}: ${s} is not in the English`);
    assert.ok(!/\{[ntxc]\d?\}\{[ntxc]\d?\}/.test(es), 'two slots side by side: ' + es);
  }
  assert.equal(f.frPats().length, M.p.length, 'every pattern compiles and has words of its own');
  // every French text has its Spanish (the Spanish was made from the French's English)
  const fr = load('fr').FR_UI, miss = Object.keys(fr).filter(k => !(k in M.d));
  assert.ok(miss.length < 20, 'French texts without Spanish: ' + miss.slice(0, 20).join(' | '));
  assert.ok(!Object.values(M.d).some(v => /\bvosotros\b|\bvuestr[oa]s?\b/i.test(v)), 'Latin American Spanish: ustedes, never vosotros');
});

test('Spanish: build.py cuts it into es.js, loaded only by a page in Spanish', () => {
  const py = readFileSync(new URL('../build.py', import.meta.url), 'utf8');
  assert.match(py, /\('es', 'Spanish', 'ES_MORE'\)/);
  assert.match(py, /\[\(u, False, lang\) for lang, u in lang_urls\.items\(\)\]/);
  assert.match(py, /return localStorage\.getItem\("statehood\.lang\.v1"\)===x\[2\]/);
  // the French base words moved to fr.js too (FR_MORE.u), out of everyone's game.js
  assert.match(src, /const FR_UI=\{\};/);
  assert.match(src, /\/\*FR_MORE\*\/const FR_MORE=\{u:\{/);
});
