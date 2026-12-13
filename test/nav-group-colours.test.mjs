// A colour for each menu group (n.nav.c): what navNorm keeps of a saved choice, how the Navigation tab packs it
// (a group that goes takes its colour along, Reset clears it), the classes npTintMap hands the menu, the one style
// rule a picked colour gets, and the card's radio buttons. The browser test (test/nav-group-colours.mjs) covers the
// rest: trying, keeping, the picker, the themes and the phone.
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';
const src = gameSource();
const j = v => JSON.parse(JSON.stringify(v));
const section = (a, b) => { const i = src.indexOf(a), e = src.indexOf(b, i); assert(i >= 0 && e > i, a); return src.slice(i, e); };
const GROUPS = [
  { k: 'nation', l: 'Your nation', items: [['nation', 'Nation'], ['issues', 'Edicts']] },
  { k: 'land', l: 'Land and space', items: [['map', 'Map']] },
  { k: 'c2', l: 'Mine', items: [['shop', 'Shop']] },
  { k: 'opts', l: 'Options', items: [['settings', 'Settings']] }];

function load(nav) {
  const head = { kids: [], appendChild(e) { this.kids.push(e); } };
  const els = {};
  const document = { head, getElementById: id => els[id] || head.kids.find(e => e.id === id) || null, createElement: () => ({ id: '', textContent: '' }), addEventListener() {}, querySelectorAll: () => [] };
  const S = { nation: { name: 'T', nav } };
  const ctx = vm.createContext({
    S, document, JSON, Object, Set, Array, WeakMap, Map, String, RegExp, Math, NORM_HOOKS: [], NAV_TABS: ['nation', 'issues', 'map', 'region'],
    navCur: () => 'nation', esc: s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), navIcon: v => `<svg data-i="${v}"></svg>`,
    SG_SCOPE: {}, SG_WORDS: {}, UX_SETTINGS: [], FR_UI: {}, CSS: { escape: s => s }
  });
  /* navNorm and navPrefs as the game has them, the menu's groups fixed */
  vm.runInContext(section('const NAV_LOCK=', 'function navLayout(') + `
    function navGroups(){return ${JSON.stringify(GROUPS)};}
    const NPT_KEYS=new Set(['nation','land','abroad','news','coll','other','opts']);
    function npTintMap(){const m=Object.create(null);let i=0;for(const g of navGroups()){const c=NPT_KEYS.has(g.k)?'nvt-'+g.k:'nvt-c'+(i%6);i++;for(const [v] of g.items)m[v]=c;}return m;}
    function navModel(){return {g:navGroups().map(g=>({k:g.k,l:g.l,v:g.items.map(i=>i[0])})),x:new Set(),h:true,lab:{nation:'Nation',issues:'Edicts',map:'Map',shop:'Shop',settings:'Settings'}};}
    function navPack(M){return null;}
    function navPreset(M,k){}
    function navSub(){return 'The usual menu';}
    function navSettings(){return '<section class="sg-card" id="set-nav-tabs"></section><section class="sg-card" id="set-nav-reset"><p>Every page back in its usual place, with icons and labels, and the usual tab bar.</p></section>';}
    function navEdit(){}
    function navAfter(){}
  ` + section('const NGC_PAL=', '/* Settings: kept with the nation'), ctx);
  return { c: ctx, head };
}

test('a saved choice keeps sound group keys and known or #rrggbb colours, and nothing else', () => {
  const { c } = load();
  assert.equal(c.navNorm({ c: 'land:teal' }).c, 'land:teal');
  assert.equal(c.navNorm({ c: 'nation:#FF8800,land:teal,land:gold,Bad Key:teal,news:pink,opts:#fff,coll:#12345g,c3:url(x),other:#abcdef;}' }).c, 'nation:#ff8800,land:teal');
  assert.equal(c.navNorm({ c: 'x'.repeat(401) }), null);
  assert.equal(c.navNorm({ c: 5 }), null);
  assert.equal(c.navNorm({ c: '' }), null);
  const p = c.navNorm({ s: 'i', c: 'c2:rose' });
  assert.equal(p.s, 'i'); assert.equal(p.c, 'c2:rose');
  /* at most one colour a group, and no more groups than the menu may have */
  const many = Array.from({ length: 30 }, (_, i) => `c${i + 1}:teal`).join(',');
  assert.equal(c.navNorm({ c: many }).c.split(',').length, 16);
});

test('the menu takes the classes: the usual tint, a colour of the palette, or the group’s own picked colour', () => {
  const { c, head } = load({ c: 'nation:gold,c2:#3366cc' });
  const m = j(c.npTintMap());
  assert.deepEqual(m, { nation: 'nvc-gold', issues: 'nvc-gold', map: 'nvt-land', shop: 'nvc-u-c2', settings: 'nvt-opts' });
  const st = head.kids.find(e => e.id === 'ngc-css');
  assert.equal(st.textContent, '.nvc-u-c2{--npc-u:#3366cc}', 'a picked colour gets one style rule');
  const none = load({ s: 'i' });
  assert.deepEqual(j(none.c.npTintMap()).map, 'nvt-land');
  assert.equal(none.head.kids.length, 0, 'no style rule without a picked colour');
});

test('packing the Navigation tab: a group that goes takes its colour along, and Reset clears them all', () => {
  const { c } = load({ c: 'nation:gold,land:teal' });
  const M = c.navModel();
  assert.deepEqual(j({ ...M.c }), { nation: 'gold', land: 'teal' });
  M.g = M.g.filter(g => g.k !== 'land');
  M.c.c2 = '#aabbcc'; M.c.opts = 'not-a-colour';
  assert.equal(c.navPack(M).c, 'nation:gold,c2:#aabbcc');
  c.navPreset(M, 'def');
  assert.equal(c.navPack(M), null, 'Reset navigation: nothing left to save');
  assert.equal(c.navSub(), 'Your own colours');
});

test('the card: Usual, 14 colours and Custom for each group, as radio buttons, one in the tab order', () => {
  const { c } = load({ c: 'land:teal,c2:#3366cc' });
  const h = c.navSettings();
  assert.ok(h.indexOf('id="set-nav-colours"') < h.indexOf('id="set-nav-tabs"'), 'the card comes before the phone tab bar');
  assert.match(h, /the usual tab bar and the usual colours\./);
  const rows = h.split('<div class="ngc-r"').slice(1);
  assert.equal(rows.length, GROUPS.length);
  for (const r of rows) {
    assert.equal((r.match(/role="radio"/g) || []).length, 16);
    assert.equal((r.match(/aria-checked="true"/g) || []).length, 1);
    assert.equal((r.match(/tabindex="0"/g) || []).length, 1);
  }
  const land = rows.find(r => r.startsWith(' data-g="land"')), mine = rows.find(r => r.startsWith(' data-g="c2"')), nat = rows.find(r => r.startsWith(' data-g="nation"'));
  assert.match(land, /id="nv-col-land-teal"[^>]*aria-checked="true"/);
  assert.match(land, /class="ngc-now">Teal</);
  assert.match(mine, /id="nv-col-c2-own"[^>]*aria-checked="true"/);
  assert.match(mine, /aria-label="Custom colour #3366cc"/);
  assert.match(mine, /class="ngc-now">Custom</);
  assert.match(nat, /id="nv-col-nation-usual"[^>]*aria-checked="true"[^>]*aria-label="Usual \(Wine\)"/);
  assert.match(nat, /class="ngc-dot ngc-rainbow"/, 'Custom shows a rainbow until a colour is picked');
  assert.match(h, /class="ngc-pg nvc-u-c2" data-ngc-g="c2"/, 'the preview shows the picked colour');
  assert.match(h, /id="nv-col-reset" data-act="nv-col-reset">/, 'the button to clear them is live once a colour is chosen');
  assert.match(load().c.navSettings(), /id="nv-col-reset" data-act="nv-col-reset" disabled>/);
});
