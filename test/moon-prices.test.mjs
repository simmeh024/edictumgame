// The Moon at five times the price (14 December 2026, the owner's call): every resource price on the road to the Moon and
// on it, the city buildings of the space agency, the Observatory, the Space Port and the Lunar Colony, the agency's
// teams, missions and surveys, the second dish, the landing, the colony buildings and their shipping. The mandate
// shortcuts keep their price, and Mars keeps its own. On 22 December 2026 the owner changed five colony buildings (the
// Habitat Dome, the Ice Mine, the Solar Array, the Oxygen Plant and the Hydroponic Farm). Run with: node --test test/moon-prices.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, 'section ' + a); return html.slice(i, j); };
const line = start => { const l = html.split('\n').find(x => x.startsWith(start)); assert.ok(l, start); return l; };
const plain = v => JSON.parse(JSON.stringify(v));
const bld = key => { const m = html.match(new RegExp(`\\n  ${key}:\\{n:'[^']+'[^\\n]*?cost:(\\{[^}]*\\})`)); assert.ok(m, key); return plain(vm.runInNewContext('(' + m[1] + ')')); };

test('the city buildings of the road to the Moon cost five times what they did', () => {
  assert.deepEqual(bld('mctrl'), { timber: 75, iron: 25, goods: 75 });
  assert.deepEqual(bld('dsts'), { timber: 75, iron: 150, goods: 100 });
  assert.deepEqual(bld('robo'), { iron: 225, oil: 75, goods: 200 });
  assert.deepEqual(bld('crewc'), { food: 300, iron: 600, oil: 300, goods: 600 });
  assert.deepEqual(bld('observ'), { timber: 100, iron: 75, goods: 75 });
  assert.deepEqual(bld('spaceport'), { iron: 300, oil: 150, goods: 300 });
  assert.deepEqual(bld('lunar'), { food: 2000, iron: 2000, oil: 2000, goods: 2000 });
});

test('the agency’s teams, missions, surveys and second dish cost five times as much; the mandate shortcuts do not', () => {
  const c = vm.createContext({});
  vm.runInContext(['const MC_SY=10;', cut('const MC_TEAMS=', '\nconst MC_TEAM_KEYS='), cut('const MC_MS=', '\nconst MC_CHAIN='), line('const MC_SCAN='),
    cut('const MC_SV=', '\nconst MC_XS_KEYS='), line('const MC_DISH='), line('const MC_MD='),
    'this.R={MC_TEAMS,MC_MS,MC_SCAN,MC_SV,MC_XS,MC_DISH,MC_MD};'].join('\n'), c);
  const R = plain(c.R);
  assert.deepEqual(Object.fromEntries(Object.entries(R.MC_TEAMS).map(([k, v]) => [k, v.cost])),
    { sci: { timber: 30, goods: 50 }, flt: { oil: 20, goods: 50 }, eng: { iron: 25, goods: 50 } });
  assert.deepEqual(Object.fromEntries(Object.entries(R.MC_MS).map(([k, v]) => [k, v.cost])), {
    scope: { goods: 15 }, cam: { oil: 10, goods: 15 }, trk: { timber: 20, iron: 10 }, orb: { oil: 30, goods: 40 },
    relay: { iron: 75, oil: 40, goods: 60 }, polar: { oil: 30, goods: 60 }, rover: { iron: 125, oil: 50, goods: 100 },
    cargo: { iron: 200, oil: 150, goods: 200 }, hab: { iron: 250, oil: 100, goods: 250 }, plan: { food: 200, goods: 200 },
    prep: { food: 300, oil: 200, goods: 300 } });
  assert.deepEqual(R.MC_MS.relay.cp, { goods: 80 }, 'the partner’s relay too');
  assert.deepEqual(R.MC_SCAN.cost, { oil: 10, goods: 25 });
  assert.deepEqual([R.MC_SV.wf.cost, R.MC_SV.os.cost, R.MC_SV.tv.cost],
    [{ timber: 20, oil: 20, goods: 70 }, { iron: 50, oil: 60, goods: 80 }, { iron: 60, oil: 30, goods: 50 }]);
  assert.deepEqual(Object.fromEntries(Object.entries(R.MC_XS).map(([k, v]) => [k, v.cost])), {
    fs1: { iron: 100, oil: 100, goods: 150 }, fs2: { iron: 120, oil: 120, goods: 180 }, fs3: { iron: 120, oil: 120, goods: 180 },
    fs4: { iron: 140, oil: 140, goods: 200 }, pn1: { food: 50, oil: 70, goods: 120 }, pn2: { food: 50, oil: 70, goods: 120 } });
  assert.deepEqual(R.MC_DISH.cost, { timber: 100, iron: 200, goods: 150 });
  assert.deepEqual(R.MC_MD, { mcStaff: 2, mcRelay: 3, mcReview: 4 });
});

test('the landing, the shipping and every colony building on the Moon cost five times as much; Mars keeps its prices', () => {
  const c = vm.createContext({});
  vm.runInContext([cut('const SP_SHIP=', '\nconst SP_CAP='), line('const SP_E0='), 'this.R={SP_SHIP,SP_BLDS,SP_LANDC};'].join('\n'), c);
  const R = plain(c.R);
  assert.deepEqual(R.SP_SHIP, { moon: { oil: 200, h: 6 }, mars: { oil: 90, h: 18 } });
  assert.deepEqual(R.SP_LANDC, { moon: { iron: 750, oil: 600, goods: 750 }, mars: { iron: 250, oil: 250, goods: 250 } });
  assert.deepEqual(Object.fromEntries(Object.entries(R.SP_BLDS.moon).map(([k, v]) => [k, v.cost])), {
    hd: { food: 208, iron: 640, goods: 300 }, rs: { goods: 250, food: 150 }, he: { iron: 350, goods: 200 }, im: { iron: 500, oil: 250, goods: 300 },
    sa: { iron: 800, goods: 200 }, md: { iron: 1000, goods: 600 }, ob: { goods: 600, iron: 300 }, sp: { iron: 1500, oil: 750, goods: 1500 },
    /* 20 Dec 2026: priced among the others from the start */
    ox: { food: 66, iron: 400, oil: 87, goods: 250 }, hf: { food: 41, iron: 300, goods: 200 }, rp: { iron: 800, goods: 500 }, eh: { goods: 700, iron: 350 }, fr: { iron: 2000, oil: 500, goods: 1500 } });
  assert.deepEqual(R.SP_BLDS.mars.pt.cost, { iron: 100, goods: 70 }, 'Mars is left alone');
  assert.deepEqual(R.SP_BLDS.mars.te.cost, { iron: 300, goods: 300, oil: 150 });
});

test('the agency’s letters quote the Lunar Colony at its new price', () => {
  assert.equal((html.match(/two thousand each of food, iron, oil and goods/g) || []).length, 7);
  assert.doesNotMatch(html, /four hundred each of food, iron, oil and goods/);
});
