// Holding the hex, and supply by range (#831; docs/ca-marches.md › Holding the hex), in a real game page on the emulators,
// in the Forbidden Reach at 4×:
//   - an admin sets the battle's numbers in the portal (CI's stand-in set, tools/ca-balance.mjs: they have no defaults);
//   - their own test nation in the Reach, with a base, three divisions and an enemy nation next door (written to the
//     Reach's database: founding a base is test/ca-base-e2e.mjs's), sees each division in supply at its base;
//   - win: a division marches on the enemy's border hex (op caMarch: picking it on the map is #826), the page asks the
//     server for the battle when it falls due, and the hex is the nation's on the map;
//   - what it cost and taught (#830; docs/ca-losses.md): units lost, their crews wounded or killed, experience on the way
//     to the next band, on the card and as the server has it; the enemy's too, who never signs in; the dead off the pool;
//   - hold: the card says the division holds it, in supply, then out of it once the portal's range is shorter, with what
//     that costs; it offers no Move and no Disband;
//   - then order home: asked once more, the division turns home, and is free again when it is back; the land stays;
//   - the phone's width, with nothing wider than the screen.
// That none of it shows in a real region while ca1 is off is the suite ca-dark's; every rule is test/ca-hold.test.mjs's.
//   npm run test:ca-hold
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, settle, establish, pastBattles, sleep, fieldsText, OUT, FS_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';
import { STAND_IN } from '../tools/ca-balance.mjs';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const FR = 'forbidden', FOE = 'e2e-foe';
await clearEmulators();
const root = `http://${FS_HOST}/v1/projects/${PROJECT}/databases/${FR}/documents/`;
await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden/documents`, { method: 'DELETE' });
const wall = await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden:securityRules`, {
  method: 'PUT', headers: OWNER, body: JSON.stringify({ rules: { files: [{ name: WALL, content: readFileSync(new URL('../' + WALL, import.meta.url), 'utf8') }] } }),
});
check('the Reach’s wall is on the emulator’s database forbidden', wall.status === 200, String(wall.status));

const frGet = path => fetch(root + path, { headers: OWNER }).then(r => (r.status === 200 ? r.json() : null));
const plain = v => { if (!v) return v; if ('integerValue' in v) return Number(v.integerValue); if ('doubleValue' in v) return v.doubleValue; if ('stringValue' in v) return v.stringValue; if ('booleanValue' in v) return v.booleanValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(plain); if ('mapValue' in v) return Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, plain(x)])); return null; };
const doc = d => (d ? Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, plain(v)])) : null);
const enc = v => v === null || v === undefined ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : typeof v === 'string' ? { stringValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: encAll(v) } };
const encAll = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, enc(v)]));
/* a document written, whole or only the fields named */
const put = (path, o, some) => fetch(root + path + (some ? '?' + Object.keys(o).map(k => 'updateMask.fieldPaths=' + k).join('&') : ''), { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: encAll(o) }) }).then(r => r.status === 200);
const view = p => p.evaluate(() => G.S.view);
const reg = p => p.evaluate(() => G.WAKE().REG.id);
const who = p => p.evaluate(() => ({ uid: G.S.uid, nation: G.S.nation && G.S.nation.name, role: G.S.frRole === true, adm: G.S.frAdmin === true }));
const goTo = (p, v) => p.evaluate(v => { location.hash = '#' + v; }, v);
async function press(p, sel) {
  for (let i = 0; i < 2; i++) {
    const load = p.waitForEvent('load', { timeout: 25000 }).then(() => true, () => false);
    await p.click(sel);
    if (await load) return true;
  }
  return false;
}

/* ── 1. an admin, who sets the battle's numbers in the portal, and their own test nation in the Reach ── */
const O = await player('owner'); await pastBattles(O);
const uidO = await open(O); await found(O, 'Ownerland');
await setClaims(uidO, { admin: true, dc: 'e2e-owner', dcn: 'Owner' }); await O.reload(); await ready(O);
await until(() => O.evaluate(() => G.S.isOwner === true), 15000);
/* a second admin, who stays in the real world: a test nation's account has no console */
const A = await player('admin');
await setClaims(await open(A), { admin: true, dc: 'e2e-admin', dcn: 'Admin' }); await A.reload(); await ready(A);
const admin = q => A.evaluate(q => window.claude.use('admin').then(a => a.request(q)).then(r => r, e => ({ err: String((e && e.message) || e) })), q);
await until(async () => !(await admin({ op: 'caCfg' })).err, 20000);
/* a section off screen is not drawn (content-visibility): the card is brought on screen, and drawn, before its picture */
const shot = async (id, name) => { const l = O.locator(`.cdv-div[data-id="${id}"]`); await l.scrollIntoViewIfNeeded(); await sleep(600); await l.screenshot({ path: `${OUT}/ca-hold-${name}.png` }); };
const page0 = await admin({ op: 'caCfg' }), set = await admin({ op: 'caCfgSet', base: page0.v, set: { ...STAND_IN, 'loss.win': [0.2, 0.2], 'exp.battle': 1 }, note: 'Battles for the e2e suite: dear and instructive ones, so one shows' });
check('the portal takes the battle’s numbers', set && set.v === page0.v + 1, JSON.stringify(set).slice(0, 400));
const role = await admin({ op: 'setFr', uid: uidO, on: true });
check('the admin gives themself the Forbidden Reach role', role.fr === true, JSON.stringify(role));
await O.reload(); await ready(O);
await until(async () => (await who(O)).role, 15000);
await goTo(O, 'forbidden');
await until(async () => (await view(O)) === 'forbidden', 15000);
await O.click('.fbr-rules [data-act="fbr-ack"]');
await until(async () => !(await O.$eval('.fbr-enter [data-act="fbr-enter"]', b => b.disabled)), 15000);
check('the way in takes them in', await press(O, '.fbr-enter [data-act="fbr-enter"]'));
await ready(O);
check('the tab is in the Reach, with a test nation of its own', await until(async () => (await reg(O)) === FR, 25000) && await until(async () => (await who(O)).nation === 'Ownerland', 40000), JSON.stringify(await who(O)));
const me = await O.evaluate(() => G.S.uid);
/* an enemy capital five steps from one's own (at: a hex to look from, or the nation's own capital) whose land one can march
   to: over one's own land to a hex of theirs that is not their capital. Each nation's first land is 16 hexes round its
   capital, and the sea, a mountain or another nation's land can keep the two apart, which failed this suite at random ("no
   route", 22 Dec 2026). The land is the page's own, worked out with the enemy set there for that one look */
const enemySpot = at => O.evaluate(([foe, at]) => {
  const { MAP } = G, n = G.S.nation, w = G.S.world, loc = c => ({ ...(n.loc || { m: n.cv }), r: Math.floor(c / MAP.COLS), c: c % MAP.COLS });
  const cap = at === null ? n.loc.r * MAP.COLS + n.loc.c : at, nbrs = c => [0, 1, 2, 3, 4, 5].map(d => MAP.nbr[c * 6 + d]).filter(x => x >= 0);
  try {
    if (at !== null) G.S.nation = { ...n, loc: loc(at) };
    const T0 = G.territory(); let ring = new Set([cap]); const seen = new Set(ring);
    for (let k = 0; k < 5; k++) { const next = new Set(); for (const c of ring) for (const x of nbrs(c)) if (!seen.has(x)) { seen.add(x); next.add(x); } ring = next; }
    for (const c of ring) {
      if (MAP.T[c] < 2 || T0.owner[c] >= 0 || nbrs(c).length < 6 || nbrs(c).some(x => MAP.T[x] < 2)) continue;
      const e = { ...G.clone(n), name: 'Brask', loc: loc(c), claims: [], conq: [], log: [], cities: [] };
      for (const k of ['grc', 'shd', 'capAt', 'bx', 'frgd', 'frrs']) delete e[k];
      G.S.world = { ...w, [foe]: e };
      const T = G.territory(), my = T.byId[G.S.uid], en = T.byId[foe]; if (my === undefined || en === undefined) continue;
      const been = new Set([cap]), todo = [cap], near = new Set(nbrs(cap));
      while (todo.length) for (const y of nbrs(todo.pop())) {
        if (T.owner[y] === en && !T.isCap[y] && !near.has(y)) return { cap, best: c, cols: MAP.COLS, loc: loc(cap) };
        if (T.owner[y] === my && !been.has(y)) { been.add(y); todo.push(y); }
      }
    }
    return { cap, best: -1, cols: MAP.COLS, ring: ring.size };
  } finally { G.S.nation = n; G.S.world = w; }
}, [FOE, at]);
await settle(O, async c => (await enemySpot(c)).best >= 0); await establish(O);
await until(async () => (await who(O)).adm, 30000);
await until(async () => { const d = await frGet('nations/' + me); return !!d && JSON.parse(fieldsText(d.fields) || '{}').loc; }, 20000);

/* ── 2. an enemy nation next door, a base, and three divisions of landships ── */
const place = await enemySpot(null).catch(e => ({ best: -1, err: String(e) }));
check('there is room for an enemy nation five hexes from the capital, with a way to its land', place.best >= 0, JSON.stringify(place));
const mine = await frGet('nations/' + me), rec = JSON.parse(fieldsText(mine.fields)), t0 = Date.now(), at = c => ({ ...rec.loc, r: Math.floor(c / place.cols), c: c % place.cols });
const foe = { ...rec, name: 'Brask', capital: 'Braskholm', founded: t0 - 5 * 86400000, loc: at(place.best), claims: [], conq: [], log: [], cities: (rec.cities || []).slice(0, 1).map(c => ({ ...c, c: place.best, nm: 'Braskholm' })), wars: { [me]: { t: t0 - 3600000, g: 'c' } } };
for (const k of ['grc', 'shd', 'capAt', 'bx', 'frgd', 'frrs']) delete foe[k];
const { z: _z, ...fields } = mine.fields;
const wrote = await fetch(root + 'nations/' + FOE, { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: { ...fields, name: { stringValue: 'Brask' }, j: { stringValue: JSON.stringify(foe) }, army: { doubleValue: 0.1 } } }) });
check('the enemy nation is in the Reach, at war with the test nation', wrote.status === 200, String(wrote.status));
const slot = c => ({ m: 'landship', x: 0, pk: c, u: { 1: c }, wc: 0 }), ids = ['D1', 'D2', 'D3'];
const head = ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c: 120 }], { now: t0, o: 'e2e' }).head;
await put('caLedger/' + me, { ...head, reg: FR });
await put('caForces/' + me, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: Object.fromEntries(ids.map((id, i) => [id, { b: 'b1', n: i + 1, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [slot(40)] }])) });
await put(`caForces/${me}/bas/b1`, { v: 1, t: t0, reg: FR, c: place.cap, lv: 5, at: t0, k: 'fort', w: 'Secret', nm: 'Fort Secret' });
/* the enemy's own division, in range of its border: four landships against forty */
await put('caLedger/' + FOE, { ...ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c: 4 }], { now: t0, o: 'e2e' }).head, reg: FR });
await put('caForces/' + FOE, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: { E1: { b: 'b1', n: 1, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [slot(4)] } } });
await put(`caForces/${FOE}/bas/b1`, { v: 1, t: t0, reg: FR, c: place.best, lv: 1, at: t0, k: 'fort', w: 'Secret', nm: 'Fort Brask' });
await O.reload(); await ready(O);
check('the page follows its own marches, and the war', await until(() => O.evaluate(() => !!window.EDICTUM_PROBE.caMarches.CMR.all && window.__edictum.listeners().list.some(l => l.name === 'ca.marches') && !!(G.S.world['e2e-foe'])), 30000),
  JSON.stringify(await O.evaluate(() => ({ err: window.EDICTUM_PROBE.caMarches.CMR.err, w: Object.keys(G.S.world) }))));
await goTo(O, 'cities');
const sec = () => text(O, '#cdv-sec'), div = id => text(O, `.cdv-div[data-id="${id}"]`);
check('each division is in supply at its base, with how far it reaches', await until(async () => /Supply In supply reaches and defends hexes up to 18 from its base/.test(await div('D1')), 25000), (await sec()).slice(0, 900));
await shot('D1', 'home');

/* ── 3. win: the march, the battle, and the hex on the map ── */
/* the fastest route the march rules give from the base to one of the enemy's border hexes, as #826 will offer it */
const route = () => O.evaluate(foe => { const { MAP, territory } = G, T = territory(), X = window.EDICTUM_PROBE.caMarches.core(), my = T.byId[G.S.uid], en = T.byId[foe], base = window.EDICTUM_PROBE.caBases.CAB.mine[0].c;
  if (!X || en === undefined) return { why: 'no core or no enemy', en, core: !!X };
  const cfg = X.marchCfg(() => undefined), p = X.marchPace([{ m: 'landship', u: { 1: 40 } }], X.CAT, cfg), ground = c => (T.owner[c] === my ? 'o' : T.owner[c] === en ? 'e' : '');
  let best = null; for (let c = 0; c < MAP.N; c++) { if (T.owner[c] !== en || T.isCap[c]) continue;
    const r = X.marchRoute({ from: base, to: c, cols: MAP.COLS, rows: MAP.N / MAP.COLS, groundOf: ground, p, cfg, last: X.MARCH_HOLD }); if (r && X.marchDist(base, c, MAP.COLS) > 1 && (!best || r.ms < best.ms)) best = r; }
  return best || { why: 'no route', mine: T.count[my], theirs: T.count[en] }; }, FOE);
await until(async () => !!(await route()).h, 20000);
const R = await route();
check('a route over its own land to the enemy’s border', Array.isArray(R.h) && R.g.endsWith('e'), JSON.stringify(R).slice(0, 300));
const to = R.h[R.h.length - 1], owner = () => O.evaluate(c => { const T = G.territory(), o = T.owner[c]; return o < 0 ? '' : T.list[o].id; }, to);
check('the hex is the enemy’s', (await owner()) === FOE, await owner());
const civic = q => O.evaluate(q => window.claude.use('civic').then(a => a.request(q)).then(r => r, e => ({ err: String((e && e.message) || e), code: e && e.code })), q);
const army = async () => doc(await frGet('caForces/' + me)), mar = async id => doc(await frGet(`caForces/${me}/mar/${id}`));
/* a march's time put forward to now: its record and its due event (the Reach's clock is four times real time, not a hundred) */
const hurry = async (id, key) => { const m = await mar(id), by = m[key] - Date.now() + 500; await put('caDue/' + m.due, { at: m[key] - by }, true); await put(`caForces/${me}/mar/${id}`, { at: m.at.map(x => x - by), dep: m.dep - by, end: m.end - by, ...(key === 'hm' ? { hm: m.hm - by } : {}) }, true); };
/* the odds are 95% at most: a division that loses its battle leaves the next one to try */
/* a division that has defended rests (DEF_REST), and meanwhile only the Home Guard meets an attack, which costs next to
   nothing: after a battle lost the enemy's division is made ready again, so the battle won is always one against it */
const standTo = async () => { const f = doc(await frGet('caForces/' + FOE)); delete f.div.E1.df; await put('caForces/' + FOE, f); };
let D = '', id = '', won = null;
for (const d of ids) {
  const r = await civic({ op: 'caMarch', rv: (await army()).rv, d, h: R.h, g: R.g, e: { [to]: FOE } });
  check(`the ${d} division sets out: an attack, a readiness point spent`, r.ok === true && r.k === 'at' && r.rd.p === 2, JSON.stringify(r).slice(0, 300));
  if (!r.ok) break;
  check('its card says where it is going', await until(async () => /In the field On its way to attack a hex .*: there in \d+ min/.test(await div(d)), 15000), await div(d));
  await hurry(r.id, 'end');
  check('the page asks the server when the march falls due, and the battle is fought', await until(async () => { won = await mar(r.id); return won.bt && won.st !== 'go'; }, 60000), JSON.stringify(won).slice(0, 400));
  if (won.w) { D = d; id = r.id; break; }
  await standTo();
}
check('a battle is won', !!D, JSON.stringify(won).slice(0, 300));
check('the march holds the hex, with the conquest the referee sealed', won.st === 'in' && won.hd === true && won.cq && won.cq.c === to && won.cq.d === FOE && !!won.cq.s2, JSON.stringify(won).slice(0, 500));
check('and the hex is the test nation’s on the map', await until(async () => (await owner()) === me, 20000), await owner());
const logged = () => O.evaluate(c => ({ log: G.S.nation.log.filter(l => l.k === 'conq' && l.c === c).length, conq: G.S.nation.conq.filter(e => e.c === c).length, caq: G.S.nation.caq }), to);
check('in its record once', JSON.stringify(await logged()) === JSON.stringify({ log: 1, conq: 1, caq: won.cq.t }), JSON.stringify(await logged()));

/* ── 3b. what it cost, and taught (#830) ── */
const after = await army(), S0 = after.div[D].s[0], n0 = v => v.toLocaleString('en-US'), pct = Math.round(won.p * 100);
check('the winner lost a fifth of its landships, their crews wounded or killed', won.lu === 8 && S0.u['1'] === 32 && won.lw + won.lk === 1600 && won.lw === 960 && S0.wc === won.lw && after.kd.n >= won.lk, JSON.stringify({ won, S0, kd: after.kd }).slice(0, 600));
check('and it has experience now, which it had none of', S0.x > 0 && S0.x === won.xg && S0.x < 1, JSON.stringify([S0.x, won.xg]));
const learnt = Math.floor(S0.x * 100 + 1e-6), told = new RegExp(`Last battle Won, at an? ${pct}% chance\\. It lost 8 units: 960 soldiers wounded and 640 soldiers killed\\. Its battalions gained ${Math.round(won.xg * 100)}% of a band of experience\\.`);
check('the card says so', await until(async () => told.test(await div(D)), 15000), await div(D));
check('its battalion: the units left, its way to the next band, and its wounded', await until(async () => new RegExp(`32 of 40 tanks\\s*Green \\(OR-1\\), ${learnt}% of the way to Trained · Mk 1 · 960 soldiers wounded`).test(await div(D)), 15000), await div(D));
const foeArmy = doc(await frGet('caForces/' + FOE)), E = foeArmy.div.E1;
check('the enemy, who never signed in, lost units and learned too', (E.s[0].u['1'] || 0) < 4 && E.s[0].wc > 0 && E.s[0].x > 0 && foeArmy.kd.n > 0, JSON.stringify(foeArmy).slice(0, 500));
check('the soldiers killed are missing from the manpower pool', await until(async () => new RegExp(`${n0(after.kd.n)} soldiers killed in battle are missing from your manpower pool`).test(await text(O, '#cmp-sec')), 15000), (await text(O, '#cmp-sec')).slice(0, 600));

/* ── 4. hold: the card, in supply and out of it ── */
check('the card: it holds the hex, in supply', await until(async () => /In the field Holds a hex .*It defends it, and can march on from there\.[\s\S]*Supply In supply \d+ hex(es)? from its base; it reaches 18/.test(await div(D)), 15000), await div(D));
check('no Move and no Disband while it is away; the divisions at home keep theirs', !(await O.$(`.cdv-div[data-id="${D}"] [data-cdv="dis"], .cdv-div[data-id="${D}"] [data-cdv="mv"]`)) && !!(await O.$('.cdv-div [data-cdv="dis"]')));
await shot(D, 'holds');
const cfg1 = await admin({ op: 'caCfg' }), short = await admin({ op: 'caCfgSet', base: cfg1.v, set: { 'march.range.tanks': [1, 2, 3] }, note: 'A short range for the e2e suite' });
check('the portal makes the landships’ range one hex', short && short.v === cfg1.v + 1, JSON.stringify(short).slice(0, 300));
const less = Math.round(STAND_IN['battle.supply'] * 100);
check('out of supply, with what it costs', await until(async () => new RegExp(`Supply Out of supply \\d+ hexes from its base; it reaches 1, and fights with ${less}% less strength beyond that`).test(await div(D)), 60000), await div(D));
await shot(D, 'out-of-supply');

/* ── 5. a phone's width ── */
await O.setViewportSize({ width: 375, height: 812 });
await sleep(500);
await O.locator(`.cdv-div[data-id="${D}"] .cdv-sup`).scrollIntoViewIfNeeded(); await sleep(600);
const wide = await O.evaluate(id => { const W = document.documentElement.clientWidth, seen = [...document.querySelectorAll('#cdv-sec, #cdv-sec *')].filter(e => e.getBoundingClientRect().width > 0);
  return { seen: seen.length, sup: !!document.querySelector(`.cdv-div[data-id="${id}"] .cdv-sup`).getBoundingClientRect().width, over: seen.filter(e => e.getBoundingClientRect().right > W + 1).map(e => e.className || e.tagName).slice(0, 5) }; }, D);
check('at phone width nothing of the divisions is wider than the screen', wide.sup && wide.seen > 40 && wide.over.length === 0, JSON.stringify(wide));
await O.screenshot({ path: OUT + '/ca-hold-phone.png' });
await O.setViewportSize({ width: 1280, height: 900 });

/* ── 6. then order home ── */
await O.click(`.cdv-div[data-id="${D}"] [data-cdv="home"]`);
check('it asks once more: the hex is given up, and the way back is the whole way', await until(async () => /It gives up the hex it holds and goes the whole way back to its base\./.test(await div(D)), 8000), await div(D));
await O.click(`.cdv-div[data-id="${D}"] [data-cdv="home-go"]`);
check('ordered home, it is on its way', await until(async () => /In the field On its way home: there in \d+ min/.test(await div(D)), 15000) && !(await O.$(`.cdv-div[data-id="${D}"] [data-cdv="home"]`)), await div(D));
const back = await mar(id);
check('as the server has it: turned back, the hex held no more, the way home as long as the way there', back.st === 'back' && back.hd === false && back.hm - back.bk === back.at[back.at.length - 1] - back.at[0], JSON.stringify(back).slice(0, 400));
await hurry(id, 'hm');
check('home again, and free', await until(async () => (await mar(id)).st === 'home' && !(await army()).div[D].mr, 60000), JSON.stringify(await mar(id)).slice(0, 300));
check('its card is a division’s at its base again', await until(async () => { const t = await div(D); return !/In the field/.test(t) && /reaches and defends hexes up to 1 from its base/.test(t); }, 15000), await div(D));
check('the land it took stays the nation’s, in the record once', (await owner()) === me && (await logged()).conq === 1, await owner());
await O.reload(); await ready(O);
check('and after a reload', await until(async () => (await owner()) === me, 20000) && (await logged()).log === 1, JSON.stringify(await logged()));

await finish();
