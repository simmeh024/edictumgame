// A discovery on free land can be claimed on its own (VIT-VAF17, 18 December 2026). A click on a hex with a discovery
// showed only the discovery's panel, which stood in for the land office's offer: the hex could be had only by claiming
// its whole block from another hex, and a lone shore hex not at all. Now the map panel shows the offer for that hex
// (claimPanel: "Claim this hex", "Only this hex") with the discovery under it, and the discovery's Close closes both.
// Run with: npm run test:fx
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const PANEL0 = cut('function mapPanel0(){', '\nfunction territorySection(');
const DESEL = (() => { const s = cut("  /* Close on a discovery shown with the land office's offer", "\n  if(a==='exp-send')"); return s; })();

const SITE_CELL = 412;
/* the map panel as a player on the map sees it, with the discovery at SITE_CELL; claim: what claimPanel offers */
function panel({ site = 0, claim = { b: 7, c: SITE_CELL }, offer = '<p class="eyebrow">Land office</p><button data-act="lc-one">Only this hex (1 credit)</button>' } = {}) {
  const ctx = {
    S: { nation: { name: 'Eternia', loc: 'x' }, mpMode: '', mapMsg: '', warMsg: '', mapTarget: null, mapSite: site, mapClaim: claim, mapSel: null, mapCell: null, mapInspect: null },
    SITES: [{ c: SITE_CELL, k: 'oil' }], cellOf: () => 1, myId: () => 'me', esc: s => String(s),
    territory: () => ({ byId: { me: 0 }, owner: [], list: [] }),
    sitePanel: si => `<p class="eyebrow">Discovery</p><h2>the Iron Seep ${si}</h2><button data-act="map-desel">Close</button>`,
    claimPanel: () => { ctx.asked++; return ctx.OFFER; }, asked: 0, OFFER: offer
  };
  vm.createContext(ctx);
  vm.runInContext(PANEL0 + '\nthis.mapPanel0=mapPanel0;', ctx);
  return ctx;
}

test('a free discovery hex you can claim shows the land office’s offer, with the discovery under it', () => {
  const ctx = panel();
  const h = ctx.mapPanel0();
  assert.equal(ctx.asked, 1, 'the land office is asked what it offers for the hex');
  assert.match(h, /^<p class="eyebrow">Land office<\/p><button data-act="lc-one">Only this hex \(1 credit\)<\/button><div class="mp-site-also"><p class="eyebrow">Discovery<\/p>/);
  assert.match(h, /the Iron Seep 0/, 'the discovery is still there');
});

test('a discovery with nothing to claim shows the discovery alone, as before', () => {
  /* no claim on this hex: held land, no credits, out of reach (mapClick leaves S.mapClaim empty) */
  const none = panel({ claim: null });
  assert.equal(none.mapPanel0(), '<p class="eyebrow">Discovery</p><h2>the Iron Seep 0</h2><button data-act="map-desel">Close</button>');
  assert.equal(none.asked, 0);
  /* a claim chosen elsewhere is not shown on a discovery's panel */
  const other = panel({ claim: { b: 7, c: SITE_CELL + 1 } });
  assert.doesNotMatch(other.mapPanel0(), /Land office|mp-site-also/);
  /* the land office has nothing after all (no credits left, the land gone): the discovery alone */
  const empty = panel({ offer: '' });
  assert.equal(empty.mapPanel0(), '<p class="eyebrow">Discovery</p><h2>the Iron Seep 0</h2><button data-act="map-desel">Close</button>');
});

test('mapClick still works out the claim on a discovery hex, as on any free hex', () => {
  const click = cut('function mapClick(cv,cell,ev){', '\n/* jumping the map');
  const a = click.indexOf('S.mapSite=SITE_AT.has(cell)'), b = click.indexOf('S.mapClaim=o<0&&claimLand(cell)');
  assert.ok(a >= 0 && b > a, 'the site is chosen, then the claim worked out for the same hex');
  assert.doesNotMatch(click.slice(b, click.indexOf('\n', b)), /SITE_AT|mapSite/, 'a discovery does not stop the claim');
});

test('Close on the discovery closes the offer for its hex too, and nothing else', () => {
  const run = (a, S) => { const ctx = { S, SITES: [{ c: SITE_CELL }] }; vm.createContext(ctx); vm.runInContext(`(a=>{${DESEL}})(${JSON.stringify(a)})`, ctx); return ctx.S; };
  const closed = run('map-desel', { mapSite: 0, mapClaim: { b: 7, c: SITE_CELL } });
  assert.equal(closed.mapSite, null);assert.equal(closed.mapClaim, null);
  /* the nation's button on a discovery on held land, or a claim on another hex: the claim is left alone */
  const sel = run('map-select', { mapSite: 0, mapClaim: { b: 7, c: SITE_CELL } });
  assert.deepEqual({ ...sel.mapClaim }, { b: 7, c: SITE_CELL });assert.equal(sel.mapSite, null);
  const elsewhere = run('map-desel', { mapSite: 0, mapClaim: { b: 7, c: 9 } });
  assert.deepEqual({ ...elsewhere.mapClaim }, { b: 7, c: 9 });
  const noSite = run('map-desel', { mapSite: null, mapClaim: { b: 7, c: SITE_CELL } });
  assert.deepEqual({ ...noSite.mapClaim }, { b: 7, c: SITE_CELL });
});

test('the discovery under the offer sits below a rule', () => {
  assert.match(src, /\.mp-site-also\{margin-top:18px;padding-top:14px;border-top:1px solid var\(--rule\)\}/);
});
