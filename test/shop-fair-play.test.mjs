// Fair play in the Shop (issue #868, Citadel Ares 1f; docs/shop.md › Fair play): the Shop and the Club never touch
// materials, gold, rare materials, timers, queue slots or units. This holds the catalogue (functions/shop-catalogue.json:
// what the server sells, and what build.py puts into the game) to that rule:
//   - every piece a product grants is a look the game draws, of a kind the audit has read;
//   - every field of a product is one the audit has read, and a field that sounds like a forbidden thing has its reason;
//   - the audit table in docs/shop.md has a row for every product and every Club perk, so a new one is audited first;
//   - the Shop's looks for the armed forces are paint schemes, never camouflage, and the page says so only where
//     Citadel Ares 1 is on (real regions unchanged while its switch is off).
// One perk breaks the rule today and waits for the owner's decision: the Club's construction queue (eight works instead
// of five). It is pinned where it is (AWAITING_OWNER), so it cannot grow or spread to another product while it waits.
//   node --test test/shop-fair-play.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { CATALOGUE, CLUB_IDS } from '../functions/shop-core.js';
import { BQ_BASE, BQ_CLUB } from '../functions/build-rules.js';
import { gameSource } from '../game/source.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const src = gameSource(), doc = read('docs/shop.md'), json = JSON.parse(read('functions/shop-catalogue.json'));
const P = CATALOGUE.products, IDS = Object.keys(P);

/* the kinds of piece the Shop and the Club may grant: each is a look, and where it shows */
const LOOKS = {
  badge: 'a mark beside the nation’s name', title: 'an epithet after the nation’s name', accent: 'the accent colour',
  card: 'the nation card', pattern: 'the banner’s pattern', frame: 'the flag’s frame', fpat: 'the flag’s pattern',
  emblem: 'an emblem on the flag', shield: 'the shield of the arms', charge: 'a charge on the arms',
  stamp: 'the stamp on decided edicts', pin: 'a marker beside the capital on the map', territory: 'the land’s finish on the map',
  boundary: 'the border line on the map', mapcol: 'a map colour', poster: 'the poster’s look', portrait: 'a portrait piece',
  paper: 'letter paper', seal: 'the wax seal on letters', sign: 'the signature on letters', postmark: 'the postage stamp on letters',
  inscription: 'the passport’s inscription', ppshape: 'the shape of a passport stamp',
  cunote: 'a banknote engraving', custrip: 'a banknote’s strip', cumetal: 'a coin’s metal', cushape: 'a coin’s shape',
};
/* every field a product may have, and what it is: terms (how it is sold and delivered), looks (what it grants), convenience (the Club's
   comforts, none of them one of the six), owner (breaks the rule, waits for the owner) */
const FIELDS = {
  name: 'terms', kind: 'terms', added: 'terms', amount: 'terms', from: 'terms', until: 'terms', graceMinutes: 'terms', optional: 'terms',
  giftable: 'terms', giftOnly: 'terms', club: 'terms', includes: 'terms', grantsV: 'terms', pickGraceDays: 'terms',
  grants: 'looks', collection: 'looks', drops: 'looks', seals: 'looks', certificate: 'looks',
  edicts: 'convenience', presets: 'convenience', chronicleMonths: 'convenience', clubDays: 'convenience',
  queue: 'owner',
};
/* a field's name that sounds like one of the six things: allowed only with a reason here */
const SIX = /food|timber|iron|oil|goods|material|resource|stock|gold|bars?\b|rare|timer|hour|minute|speed|fast|rush|skip|boost|instant|slot|queue|room|unit|troop|army|brigade|division|battalion|soldier|ship|plane|tank|force|militar/i;
const SOUNDS_LIKE = {
  graceMinutes: 'the Founder’s Package’s checkout grace after its deadline, a time of the sale, not of the game',
  queue: 'AWAITING_OWNER',
};
/* breaks the rule today; waits for the owner's decision (docs/shop.md › Fair play, the audit's first finding) */
const AWAITING_OWNER = { 'vip.queue': BQ_CLUB };

/* each piece's kind, as the game registers it */
const KIND = new Map(), NAME = new Map();
for (const m of src.matchAll(/\['([a-z]{1,3}(?:-[a-z])?-[a-z0-9]+)','([a-z]+)','([^']+)'\]/g)) if (!KIND.has(m[1])) { KIND.set(m[1], m[2]); NAME.set(m[1], m[3]); }
for (const m of src.matchAll(/'([a-z]{1,3}(?:-[a-z])?-[a-z0-9]+)':\{k:'([a-z]+)'/g)) if (!KIND.has(m[1])) KIND.set(m[1], m[2]);
for (const m of src.matchAll(/\['(cd-[a-z]+)','[^']+'\]/g)) if (!KIND.has(m[1])) KIND.set(m[1], 'card');
for (const m of src.matchAll(/\['(lp-i-[a-z]+)','[^']+'\]/g)) if (!KIND.has(m[1])) KIND.set(m[1], 'paper');
const SEAL_INFO = (src.match(/const SEAL_INFO=\{([\s\S]*?)\};/) || ['', ''])[1];

/* everything a product hands over: [piece, where in the product] */
const piecesOf = p => [
  ...(p.grants || []).map(id => [id, 'grants']),
  ...(p.collection || []).map(id => [id, 'collection']),
  ...(p.drops || []).flatMap((d, i) => (d.ids || []).map(id => [id, `drops[${i}]`])),
];

test('the server sells this very file, and the game shows it', () => {
  assert.deepEqual(CATALOGUE, json, 'functions/shop-core.js sells functions/shop-catalogue.json');
  assert.ok(src.includes('const SHOP_CAT=/*SHOP_CATALOGUE*/null;'), 'build.py puts the same file into the game');
  assert.ok(IDS.length >= 18, 'the products: ' + IDS.join());
});

test('every piece the Shop and the Club grant is a look the game draws, of a kind the audit has read', () => {
  let n = 0;
  for (const [p, X] of Object.entries(P)) for (const [id, at] of piecesOf(X)) {
    const k = KIND.get(id);
    assert.ok(k, `${p}.${at}: ${id} is not a piece the game draws`);
    assert.ok(Object.hasOwn(LOOKS, k), `${p}.${at}: ${id} is a “${k}”, a kind the audit has not read. Add it to LOOKS only if it is a look (docs/shop.md › Fair play)`);
    n++;
  }
  assert.ok(n > 250, 'the pieces were all read: ' + n);
  for (const id of CLUB_IDS) assert.ok(Object.hasOwn(LOOKS, KIND.get(id)), 'the Club’s pick ' + id + ' is a look');
  /* the seals: marks beside the name, drawn in the game; months of membership are their only key */
  for (const [id, months] of Object.entries(P.vip.seals)) {
    assert.match(id, /^csl-[a-z]+$/); assert.ok(SEAL_INFO.includes(`'${id}':{n:`), id + ' is drawn');
    assert.ok(Number.isInteger(months) && months >= 0, id + ': months of membership');
  }
  /* a product that includes another, and the founders’ gift, hand over only other products’ looks */
  for (const [p, X] of Object.entries(P)) for (const q of X.includes || []) assert.ok(Object.hasOwn(P, q) && P[q].grants.every(id => X.grants.includes(id)), `${p} includes ${q}, whose looks it grants`);
  for (const q of CATALOGUE.founderGift.packs) assert.ok(Object.hasOwn(P, q) && P[q].kind === 'once', 'the founders’ gift is a pack: ' + q);
});

test('every field of a product is one the audit has read; one that sounds like the six things has its reason', () => {
  for (const [p, X] of Object.entries(P)) for (const k of Object.keys(X)) {
    assert.ok(Object.hasOwn(FIELDS, k), `${p}.${k}: a field the audit has not read. Read it against the rule and add it to the audit table in docs/shop.md and to FIELDS here`);
    if (SIX.test(k)) assert.ok(Object.hasOwn(SOUNDS_LIKE, k), `${p}.${k} sounds like materials, gold, rare materials, timers, queue slots or units`);
    if (FIELDS[k] === 'owner') assert.ok(Object.hasOwn(AWAITING_OWNER, `${p}.${k}`), `${p}.${k} breaks the rule and is not the one perk waiting for the owner`);
  }
  for (const d of P.vip.drops) assert.deepEqual(Object.keys(d).sort(), ['from', 'ids'], 'a drop is a date and its pieces');
  /* nowhere else in the catalogue: a sale, the basket's discount and the founders' gift are prices and packs */
  const only = (o, keys, what) => { for (const k of Object.keys(o || {})) assert.ok(keys.includes(k), `${what}.${k}: a field the audit has not read`); };
  only(CATALOGUE, ['v', 'currency', 'sale', 'bundle', 'founderGift', 'products'], 'the catalogue');
  only(CATALOGUE.sale, ['pct', 'from', 'until', 'kinds', 'products', 'name'], 'sale');
  only(CATALOGUE.bundle, ['tiers', 'except', 'name'], 'bundle');
  only(CATALOGUE.founderGift, ['until', 'packs'], 'founderGift');
});

test('the Club’s comforts stay what the audit read', () => {
  const v = P.vip;
  assert.equal(v.edicts, 10, 'ten waiting edicts (the audit’s row, docs/shop.md)');
  assert.ok(src.includes('const CAP_BASE = 5, CAP_VIP = 10, EDICT_KEEP = CAP_VIP,'), 'the game’s desk: five, ten for the Club, as the catalogue says');
  assert.equal(v.presets, 5, 'five design presets');
  assert.equal(v.chronicleMonths, 12, 'the Expanded Chronicle, twelve months');
  assert.equal(P.founder.clubDays, 30, 'the Founder’s Package’s thirty days of the Club');
  for (const p of IDS.filter(p => p !== 'vip')) for (const k of ['edicts', 'presets', 'chronicleMonths', 'queue']) assert.ok(!(k in P[p]), `${p}.${k}: only the Club carries its comforts`);
});

test('waiting for the owner: the Club’s construction queue breaks the rule, pinned where it is until decided', () => {
  /* when the owner decides, either take the perk out (vip.queue, BQ_CLUB = BQ_BASE) and this entry with it, or change
     the rule in docs/shop.md and say why. Until then it may not grow, and no other product may carry it */
  for (const [at, value] of Object.entries(AWAITING_OWNER)) {
    const [p, k] = at.split('.');
    assert.equal(P[p][k], value, `${at} is pinned at ${value} while the owner decides`);
  }
  assert.equal(BQ_CLUB, 8); assert.equal(BQ_BASE, 5);
  assert.ok(IDS.filter(p => 'queue' in P[p]).join() === 'vip', 'only the Club');
  const row = doc.split('\n').find(l => /^\|\s*C1\s*\|/.test(l)) || '';
  assert.match(row, /construction queue/i, 'the audit’s first finding is the queue');
  assert.match(row, /Breaks the rule/, 'and says it breaks the rule');
  assert.match(row, /owner/i, 'and waits for the owner');
});

test('the rule and the audit are in docs/shop.md, with a row for every product and every Club perk', () => {
  const i = doc.indexOf('\n## Fair play'), j = doc.indexOf('\n## ', i + 5);
  assert.ok(i > 0, 'docs/shop.md has a “Fair play” section');
  const sec = doc.slice(i, j > 0 ? j : undefined);
  assert.match(sec, /never touch materials, gold, rare materials, timers, queue slots or units/, 'the rule, in its words');
  for (const p of IDS) assert.ok(sec.includes('`' + p + '`'), 'the audit has a row for ' + p);
  for (const k of ['edicts', 'queue', 'presets', 'chronicleMonths', 'collection', 'drops', 'seals', 'clubDays']) assert.ok(sec.includes('`' + k + '`'), 'the audit reads the Club’s `' + k + '`');
  assert.match(sec, /owner’s sign-off/i, 'it waits for the owner’s sign-off');
});

test('the Shop’s looks for the armed forces are paint schemes, never camouflage', () => {
  const names = [];
  for (const [p, X] of Object.entries(P)) {
    names.push(X.name);
    for (const [id] of piecesOf(X)) {
      assert.doesNotMatch(id, /camo/i, `${p}: ${id}`);
      if (NAME.has(id)) names.push(NAME.get(id));
    }
  }
  assert.ok(names.length > 250, 'the names were read: ' + names.length);
  for (const n of names) assert.doesNotMatch(n, /camoufl/i, 'the Shop sells no “camouflage”: ' + n);
  /* the one flag pattern called Camouflage comes with an edict (Patriotic Pattern), never from the Shop */
  assert.match(src, /'fp-camo':\{k:'fpat',n:'Camouflage',src:'edict',ed:'flag-camo'\}/);
  assert.ok(!JSON.stringify(json).includes('fp-camo'));
});

/* the page's gate (from its first mark to its probe, as test/ca-dark.test.mjs reads it) and the fair-play line */
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, 'the game has ' + a); return src.slice(i, j); };
const GATE = cut('/* ca-core */', "if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ca=");
const FAIR = cut('const SHOP_PAINT=', "if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.shopFair=");
function page(reg, { lang = 'en', parts = null } = {}) {
  const states = parts ? { _ca: { parts, t: 1 } } : {};
  const c = vm.createContext({ RCTRL: { states }, REG: { id: reg }, esc: s => String(s), uiLang: () => lang });
  vm.runInContext((GATE + FAIR).replace(/^const /gm, 'var ') + '\nthis.X={shopFairLine,shopPaintWord,SHOP_PAINT,CA_REG,CA_DOC};', c);
  return c.X;
}

test('dark: the Shop says “paint schemes” only where Citadel Ares 1 is on; real regions are unchanged', () => {
  assert.equal(page('meridian').CA_REG, 'forbidden'); assert.equal(page('meridian').CA_DOC, '_ca', 'the switches, as the page hears them');
  for (const reg of ['meridian', 'greywater', 'sunken']) {
    assert.equal(page(reg).shopFairLine(), '', reg + ': nothing while the switch is off');
    assert.equal(page(reg, { lang: 'fr' }).shopFairLine(), '', reg + ', in French: nothing');
    assert.equal(page(reg, { parts: { ca2: true, pa1: true } }).shopFairLine(), '', reg + ': other parts on change nothing');
  }
  const en = page('forbidden').shopFairLine(), fr = page('forbidden', { lang: 'fr' }).shopFairLine();
  assert.match(en, /^<p class="shop-fair" data-ca="ca1">/, 'marked as Citadel Ares 1’s, for the dark browser suite');
  assert.match(en, /are called paint schemes: they change how a unit looks, never what it can do\./);
  assert.match(fr, /s’appellent des schémas de peinture\u00a0: elles changent l’allure d’une unité, jamais ce qu’elle peut faire\./);
  for (const s of [en, fr]) assert.doesNotMatch(s, /camoufl/i);
  assert.equal(page('meridian', { parts: { ca1: true } }).shopFairLine(), en, 'at go-live, every real region gets it');
  assert.deepEqual({ ...page('meridian').SHOP_PAINT }, { en: 'paint schemes', fr: 'schémas de peinture' });
  assert.equal(page('meridian', { lang: 'fr' }).shopPaintWord(), 'schémas de peinture');
  /* the line is true on the day it shows: it promises nothing about queues while the Club's queue waits for the owner */
  if ('queue' in P.vip) for (const s of [en, fr]) assert.doesNotMatch(s, /queue|file d’attente/i);
  /* and it sits under the Shop's heading */
  assert.match(src, /Your citizens will remain unimpressed\.<\/p>\$\{typeof shopFairLine==='function'\?shopFairLine\(\):''\}<\/div>/);
});
