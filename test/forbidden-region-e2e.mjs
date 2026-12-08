// The region itself, hidden (docs/forbidden-reach.md › The pull requests of part 0, 5. The region itself, hidden), in a
// real game page on the emulators. The Forbidden Reach is in no list of regions, so no real player meets it; the one
// door into it is Admin › Forbidden Reach, and it leads to the observer's read-only view of the region:
//   - a player's game has the 27 regions it always had, nothing in it names the Forbidden Reach, the World page offers
//     neither a move to it nor a visit, and the door is not on their page;
//   - the admin's Forbidden Reach page says what the region is, and offers the way in;
//   - observing, the page is the Reach's: its map is generated in the page (it is in no baked maps file) and drawn, and
//     its computer nations are on the map and in the region's own lists;
//   - the Reach's data is read from the database forbidden, through src/shim.js (window.__edictum.frDb), and the tab
//     asks the real database for nothing while it observes; a game not observing asks forbidden for nothing at all;
//   - and the way back leads home, to the admin's own region.
// The emulator loads firebase.json's rules for (default) only, so this puts firestore.forbidden.rules
// (tools/forbidden-rules.mjs) on forbidden, as Deploy does with firebase.forbidden.json.
//   npm run test:forbidden-region
import { readFileSync } from 'node:fs';
import { player, open, ready, found, nav, until, check, finish, setClaims, text, clearEmulators, OUT, FS_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const FR = 'forbidden', FR_NAME = 'the Forbidden Reach';

await clearEmulators();
await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden/documents`, { method: 'DELETE' });
const wall = await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden:securityRules`, {
  method: 'PUT', headers: OWNER, body: JSON.stringify({ rules: { files: [{ name: WALL, content: readFileSync(new URL('../' + WALL, import.meta.url), 'utf8') }] } })
});
check('the Reach’s wall is on the emulator’s database forbidden', wall.status === 200, String(wall.status));

const O = await player('owner'), P = await player('player');
/* which database each page asks for anything, so what the observing tab reads can be told apart */
const seen = { O: [], P: [] };
const watch = (p, k) => p.on('request', r => { const m = /databases(?:\/|%2F)([-\w()]+)/.exec(r.url()); if (m) seen[k].push({ db: m[1], url: r.url().slice(0, 180) }); });
watch(O, 'O'); watch(P, 'P');
const count = (k, db) => seen[k].filter(x => x.db === db).length;
/* what a failing count was looking at, so a future failure names the request and not just the database */
const asked = (k, db) => seen[k].filter(x => x.db === db).map(x => x.url).join(' | ');

const uidO = await open(O); await found(O, 'Ownerland');
const uidP = await open(P); await found(P, 'Playerland');
check('an admin and a player, each with a nation', !!uidO && !!uidP && uidO !== uidP);
await setClaims(uidO, { admin: true }); await O.reload(); await ready(O);
check('the admin’s page knows it', await until(() => O.evaluate(() => G.S.isOwner === true), 15000));

const regions = p => p.evaluate(() => G.WAKE().REGIONS.map(r => r.id));
const reg = p => p.evaluate(() => { const R = G.WAKE().REG; return { id: R.id, name: R.name }; });
const nations = p => p.evaluate(() => G.allNations().map(x => ({ id: x.id, name: x.n.name, npc: !!x.npc })));
const says = (p, sel = '.main') => text(p, sel);

/* ── 1. a real player’s game: the 27 regions, and nothing of the Reach ── */
const list = await regions(P);
check('a player’s game has the 27 regions it always had', list.length === 27 && !list.includes(FR), list.length + ' ' + list.filter(x => x === FR));
check('and nothing drawn in it names the Forbidden Reach', !(await P.evaluate(() => document.body.innerHTML.includes('Forbidden Reach'))));
await nav(P, 'world');
check('the World page lists the regions it always listed', await until(async () => /Meridian/.test(await says(P)), 15000), (await says(P)).slice(0, 200));
check('and offers neither a move to the Reach nor a visit', !(await P.$(`[data-act="wr-sel"][data-id="${FR}"]`)) && !(await P.$(`[data-act="obs-go"][data-id="${FR}"]`)) && !/Forbidden Reach/.test(await says(P)));
check('the player has no door to it', !(await P.$('[data-act="fbra-observe"]')));
check('and a game not observing asked the database forbidden for nothing', count('P', FR) === 0, asked('P', FR));

/* ── 2. the admin’s Forbidden Reach page offers the way in ── */
await O.evaluate(() => { location.hash = '#admin-forbidden'; });
check('the page has a section for the region', await until(async () => !!(await O.$('.fbra-obs')) && /The region/.test(await says(O, '.fbra-obs h2')), 20000), await says(O, '.adm-main'));
const facts = await says(O, '.fbra-facts');
check('with its computer nations named', /6 computer nations/.test(facts) && /Nullmark/.test(facts) && /Overleaf/.test(facts), facts);
check('what the region is', /appears on no map/.test(facts), facts);
check('and the room it has', /Room for 350 active nations/.test(facts), facts);
check('the way in is a button', !!(await O.$('[data-act="fbra-observe"]')));
await O.locator('.fbra-obs').scrollIntoViewIfNeeded();
await O.screenshot({ path: OUT + '/forbidden-region-admin.png' });
check('and the admin’s own game, before observing, asked the database forbidden for nothing', count('O', FR) === 0, asked('O', FR));

/* ── 3. observing: the region’s own page, read from its own database ── */
seen.O.length = 0;
await Promise.all([O.waitForEvent('load'), O.click('[data-act="fbra-observe"]')]);
await ready(O);
check('the tab reloads into the Reach', await until(async () => (await reg(O)).id === FR, 25000), JSON.stringify(await reg(O)));
check('under its name', (await reg(O)).name === FR_NAME, (await reg(O)).name);
check('read-only, with the way home in the banner', await until(async () => /Observing the Forbidden Reach/.test(await says(O, '.obs-bar')) && !!(await O.$('.obs-bar [data-act="obs-exit"]')), 20000), await says(O, '.obs-bar'));
check('and the region is still in no list of regions', (await regions(O)).length === 27 && !(await regions(O)).includes(FR));

/* the map: generated in the page, never baked (scripts/bake-maps.mjs bakes REGIONS alone) */
const map = await O.evaluate(() => {
  const B = window.__edictum && window.__edictum.maps;
  let land = 0; for (const t of G.MAP.T) if (t) land++;
  return { land, baked: !!(B && B.r && Object.prototype.hasOwnProperty.call(B.r, 'forbidden')), real: !!(B && B.r && B.r.meridian) };
});
check('the maps file the page loads has the real regions', map.real);
check('and not the Reach, whose map is generated in the page', map.baked === false);
check('with land enough for a region', map.land > 40000, String(map.land));
check('and the map is drawn', await until(() => O.evaluate(() => {
  const c = document.querySelector('canvas[data-map="main"]');
  if (!c || !c.width) return false;
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, set = new Set();
  for (let i = 0; i < d.length; i += 4 * 211) set.add(d[i] >> 4 << 8 | d[i + 1] >> 4 << 4 | d[i + 2] >> 4);
  return set.size > 6;
}), 25000));
await O.locator('canvas[data-map="main"]').screenshot({ path: OUT + '/forbidden-region-map.png' });

/* the computer nations: the region's own, and no real region's */
const npcs = await nations(O);
check('the region’s computer nations are on the map', npcs.length === 6 && npcs.every(x => x.npc), JSON.stringify(npcs.map(x => x.name)));
check('each one the Reach’s own', npcs.every(x => /^npc-forbidden-/.test(x.id)), npcs.map(x => x.id).join(' '));
await nav(O, 'region');
check('and in the region’s own lists', await until(async () => {
  const t = await says(O);
  return npcs.every(x => t.includes(x.name));
}, 20000), (await says(O)).slice(0, 300));
await O.screenshot({ path: OUT + '/forbidden-region-nations.png' });

/* where the region's data comes from */
check('the observing tab reads the Reach from the database forbidden', count('O', FR) > 0);
/* src/shim.js points the whole tab at the Reach's database and leaves (default)'s offline cache alone (boot), so an
   observing tab asks the real database for nothing at all: not a document, not a channel of its own */
check('and asks the real database for nothing while it observes', count('O', '(default)') === 0, asked('O', '(default)'));

/* ── 4. the way home ── */
await Promise.all([O.waitForEvent('load'), O.click('.obs-bar [data-act="obs-exit"]')]);
await ready(O);
check('the way back leads home, to the admin’s own region', await until(async () => (await reg(O)).id === 'meridian' && !(await O.$('.obs-bar')), 25000), JSON.stringify(await reg(O)));
check('and the player’s game never went near any of it', count('P', FR) === 0 && !(await P.evaluate(() => document.body.innerHTML.includes('Forbidden Reach'))));

await finish();
