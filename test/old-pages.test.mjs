// A page of an older build over a newer build's save (docs/old-pages.md). 24 Dec 2026, Nilfgaard (VIT-AK0JE, VIT-VFSAG): a
// tab that still ran the build of 5 December read the nation, left out what that build did not know (every Gold Mine,
// Aqueduct and Temple, 49 buildings in all, and the claims past its 3,000) and saved that over it. Every record now says
// which SAVE_BV its page had (n.bv), and the server refuses an older page: newer_map, which stops it and loads the new
// build. What an older page left unsaved in the browser is set aside: test/first-read-own-save.test.mjs. The save itself:
// test/server-save.test.mjs, and in a browser test/old-pages-e2e.mjs. Run with: node --test test/old-pages.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { gameSource } from '../game/source.mjs';
import { buildBehind, SAVE_NOW } from '../functions/civic.js';
import { BQ_B } from '../functions/build-rules.js';

const src = gameSource(), shim = fs.readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8'), J = v => JSON.parse(JSON.stringify(v));
const SAVE_BV = Number(src.match(/\nconst SAVE_BV=(\d+);/)[1]);
const buildOf = eval(src.match(/\nconst buildOf=([^\n]+);\n/)[1]);
const between = (s, a, b) => { const i = s.indexOf(a); assert.ok(i >= 0, a); const j = s.indexOf(b, i); assert.ok(j > i, b); return s.slice(i, j + b.length); };

/* What an older page leaves out of a nation, for each SAVE_BV: the kinds of building and the most claims it keeps.
   If this fails you added a kind of building (or raised CLAIM_MAX): raise SAVE_BV by one in
   game/parts/js/0190-regions-after-load.js, run node tools/build-civic.mjs, and add the new line the failure prints below
   the last one. Do not change a line that has been in the game: pages of that build are still open somewhere. */
const KNOWS = { 1: '101 kinds 5c94, 7000 claims',
  2: '101 kinds 5c94, 7000 claims', // and captured hexes without their signatures (ok; docs/nation-size.md)
  3: '101 kinds 5c94, 7000 claims', // and the Airport's tiers II and III, and joint air routes in n.jvp (docs/air-routes.md)
  4: '101 kinds 5c94, 7000 claims', // and tier III's two lines, long-haul flights in n.air, and shared airlines in n.jvp
  5: '101 kinds 5c94, 7000 claims', // and the Airport's tier IV, and what is paid for links with other regions in n.gwq (docs/world-gateway.md)
  6: '101 kinds 5c94, 7000 claims', // and a portrait's new keys and pieces in n.rpt, n.cpt and n.cdc
  8: '101 kinds 5c94, 7000 claims', // and up to 224 air routes in n.air, not twelve (docs/air-routes.md)
  9: '101 kinds 5c94, 7000 claims', // and a script's finer pen, new families and locked letters (n.scr), and the script on the flag (docs/script-studio.md)
  10: '102 kinds d079, 7000 claims', // the Materials Laboratory (docs/materials-centre.md)
  11: '102 kinds d079, 7000 claims', // and tiers III and IV of the Production and Society buildings, and the gold on their works (docs/city-tiers.md)
  12: '102 kinds d079, 7000 claims', // and claims on land a fallen computer nation left (docs/npc-falls.md)
  13: '102 kinds d079, 7000 claims', // and a passport's own layout, print, colours and versions, and what is new about the stamps collected, and pages XXI to XL (docs/customise.md)
  14: '102 kinds d079, 7000 claims', // and the gates an Airport has from edicts, gx on the building (docs/gate-edicts.md)
  15: '102 kinds d079, 7000 claims', // and the keepsakes a hundred edicts bring, ids in n.ppx (docs/edict-keepsakes.md)
  16: '102 kinds d079, 7000 claims' }; // and a capital its government moved, n.cpm (docs/move-capital.md)
test('a new kind of building, or room for more claims, raises SAVE_BV', () => {
  const kinds = Object.keys(BQ_B).sort(), max = Number(src.match(/\nconst CLAIM_MAX=(\d+);/)[1]);
  const now = `${kinds.length} kinds ${crypto.createHash('sha256').update(kinds.join()).digest('hex').slice(0, 4)}, ${max} claims`;
  const last = Math.max(...Object.keys(KNOWS).map(Number));
  assert.equal(KNOWS[last], now, `an older page would drop what is new here: SAVE_BV must become ${last + 1}, with ${last + 1}: '${now}' added to KNOWS`);
  assert.equal(SAVE_BV, last, 'SAVE_BV is the newest line of KNOWS');
  assert.equal(SAVE_NOW, SAVE_BV, 'the server knows the same number (node tools/build-civic.mjs)');
});

test('the server refuses a page older than the one that saved the record, and no page as new as itself', () => {
  assert.equal(buildBehind({}, { bv: 1 }, 1), true, 'a page from before the number');
  assert.equal(buildBehind({ bv: 1 }, { bv: 2 }, 2), true);
  assert.equal(buildBehind({ bv: 1 }, { bv: 1 }, 1), false);
  assert.equal(buildBehind({ bv: 2 }, { bv: 1 }, 2), false, 'the new page over an older one\'s save');
  assert.equal(buildBehind({}, {}, 1), false, 'a record no numbered page saved is judged as before');
  assert.equal(buildBehind({ bv: 1 }, { bv: 1 }, 2), false, 'nor is a page refused while the record is its own build\'s');
  assert.equal(buildBehind({ bv: 1 }, { bv: 2 }, 1), false, 'a build taken back: its page and its server both say 1, and it saves on');
  for (const bad of ['2', NaN, -1, 1.5, null, 1e9, { a: 1 }]) assert.equal(buildBehind({ bv: 1 }, { bv: bad }, 2), false, JSON.stringify(bad) + ' in a record is no number');
  for (const n of [null, undefined]) assert.equal(buildBehind(n, null, 2), false);
});

test('the number a page keeps is its own: what it only read, as a field it does not know, does not count', () => {
  assert.equal(buildOf({ bv: 3 }), 3); assert.equal(buildOf({}), 0); assert.equal(buildOf(null), 0); assert.equal(buildOf({ bv: '3' }), 0);
  assert.equal(buildOf({ bv: 3, _fk: ['xyz'] }), 3); assert.equal(buildOf({ bv: 3, _fk: ['xyz', 'bv'] }), 0, 'a page that lists it in _fk');
  /* and such a page's save has none in the shared half, the only one the server judges */
  const ctx = vm.createContext({ isObj: v => !!v && typeof v === 'object' && !Array.isArray(v), OWN_KEYS: {}, NX_KEYS: {} });
  vm.runInContext(between(shim, '  var SHARED_ONLY = [', '];') + '\n' + between(shim, '  function splitNation(d) {', '\n  }\n'), ctx);
  const has = (d, k) => J(ctx.splitNation(d)).map(h => { const o = typeof h === 'string' ? JSON.parse(h) : h; return !!o && k in o; });
  const old = has({ name: 'Nilfgaard', bv: 1, _fk: ['bv'] }, 'bv'), own = has({ name: 'Nilfgaard', bv: 1 }, 'bv');
  assert.equal(old[0], false, 'an older page: not in the shared half'); assert.equal(old[1], true, 'but in the private one');
  assert.equal(own[0], true, 'this page: in the shared half');
});

test('every nation this page reads or founds says its SAVE_BV; this browser\'s copy says the page\'s that left it', () => {
  assert.match(src, /cv:MAP_VER,bv:SAVE_BV,ready:/, 'normalizeBase');
  assert.match(between(src, '\nfunction found(){', '\n}\n'), /updatedAt:now,bv:SAVE_BV,/, 'found');
  const load = stored => {
    const ctx = vm.createContext({ OBS: false, PV: false, LS_KEY: 'k', JSON, localStorage: { getItem: () => stored && JSON.stringify(stored) }, mapAhead: () => false, mapOlder: () => false,
      mapStaleStop() {}, buildOf, normalize: d => ({ ...d, bv: SAVE_BV }) });
    vm.runInContext('var localOld,spillIn=null;' + src.match(/\nfunction loadLocal\(\)[^\n]+/)[0], ctx);
    return ctx.loadLocal();
  };
  assert.equal(load({ name: 'a', bv: SAVE_BV }).bv, SAVE_BV); assert.equal(load({ name: 'a' }).bv, 0); assert.equal(load({ name: 'a', bv: 9, _fk: ['bv'] }).bv, 0); assert.equal(load(null), null);
  /* once the region's record is read, or a save has landed, what this page holds is as whole as it knows */
  assert.match(between(src, '\nasync function connect(){', '\n}\n'), /else if\(S\.nation&&S\.mode==='world'\)\{S\.nation\.bv=SAVE_BV;/);
  assert.match(src, /const landed=result=>\{[^\n]+\n[^\n]+S\.nation\._rev=result\.rev;S\.nation\.bv=SAVE_BV;/);
  /* the number is no action of the player's to replay, and an older copy is not put back over a newer save */
  assert.match(src, /const ACT_SKIP=new Set\(\[[^\]]*'bv'\]\)/);
  assert.match(between(src, 'useUnsaved=async()=>{', '\n};\n'), /if\(buildOf\(c\.nation\)<buildOf\(raw\)\)return false;/);
});
