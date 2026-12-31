// The war channel (#847; docs/ca-channel.md), in a real game page on the emulators, in the Forbidden Reach at 4x:
//   - no channel, no tab and nothing of it in a real region;
//   - a casus belli sent to a player's nation opens one: in the chat drawer, the war office and the war box, with the time to the
//     first possible attack; nowhere to type, and the database takes no line from the page;
//   - the demands as a card; the war begun; a ceasefire offered, as a card, and taken back; the neighbour's own offers of a
//     ceasefire and of peace refused on their cards (#848);
//   - a division's march fights its battle: its line opens the pop-up over the drawer; the hex taken; each side has its own copy;
//   - peace offered in its form, with the hex that was taken, and accepted by the neighbour: carried out once, the hex handed
//     back by the game itself, no fourth offer within the hour; the channel read only, and among the earlier ones;
//   - a computer nation's casus belli and its war without one: channels too, counted on the Chat button; the demands refused on
//     their card, peace accepted on its card, and a channel muted;
//   - in the dark theme and at a phone's width, with nothing wider than the screen; without the chat, in the war office itself.
// What every line says and who hears it is test/ca-channel.test.mjs's, the page's words test/ca-channel-page.test.mjs's.
//   npm run test:ca-channel
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, settle, establish, sleep, fieldsText, OUT, FS_HOST, AUTH_HOST, FN_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';
import { STAND_IN } from '../tools/ca-balance.mjs';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const FR = 'forbidden', EVEN = 'e2e-even';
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
const O = await player('owner');
const uidO = await open(O); await found(O, 'Ownerland');
await setClaims(uidO, { admin: true, dc: 'e2e-owner', dcn: 'Owner' }); await O.reload(); await ready(O);
await until(() => O.evaluate(() => G.S.isOwner === true), 15000);
/* a second admin, who stays in the real world: a test nation's account has no console */
const A = await player('admin');
await setClaims(await open(A), { admin: true, dc: 'e2e-admin', dcn: 'Admin' }); await A.reload(); await ready(A);
const admin = q => A.evaluate(q => window.claude.use('admin').then(a => a.request(q)).then(r => r, e => ({ err: String((e && e.message) || e) })), q);
await until(async () => !(await admin({ op: 'caCfg' })).err, 20000);
const page0 = await admin({ op: 'caCfg' }), set = await admin({ op: 'caCfgSet', base: page0.v, set: { ...STAND_IN, 'cease.max': 5, 'cease.offer': 20 }, note: 'Strength for the war channel’s suite' });
check('the portal takes the numbers of strength', set && set.v === page0.v + 1, JSON.stringify(set).slice(0, 400));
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
   capital, and the sea, a mountain or another nation's land can keep the two apart. The land is the page's own, worked out with the enemy set there for that one look (as
   test/ca-popup-e2e.mjs does) */
const enemySpot = at => O.evaluate(([foe, at]) => {
  const { MAP } = G, n = G.S.nation, w = G.S.world, loc = c => ({ ...(n.loc || { m: n.cv }), r: Math.floor(c / MAP.COLS), c: c % MAP.COLS });
  const cap = at === null ? n.loc.r * MAP.COLS + n.loc.c : at, nbrs = c => [0, 1, 2, 3, 4, 5].map(d => MAP.nbr[c * 6 + d]).filter(x => x >= 0);
  try {
    if (at !== null) G.S.nation = { ...n, loc: loc(at) };
    const T0 = G.territory(); let ring = new Set([cap]); const seen = new Set(ring);
    for (let k = 0; k < 5; k++) { const next = new Set(); for (const c of ring) for (const x of nbrs(c)) if (!seen.has(x)) { seen.add(x); next.add(x); } ring = next; }
    for (const c of ring) {
      if (MAP.T[c] < 2 || T0.owner[c] >= 0 || nbrs(c).length < 6 || nbrs(c).some(x => MAP.T[x] < 2)) continue;
      const e = { ...G.clone(n), name: 'Corvin', loc: loc(c), claims: [], conq: [], log: [], cities: [] };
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
}, [EVEN, at]);
await settle(O, async c => (await enemySpot(c)).best >= 0); await establish(O);
await until(async () => (await who(O)).adm, 30000);
const mineRec = async () => { const d = await frGet('nations/' + me); return d && JSON.parse(fieldsText(d.fields) || '{}'); };
await until(async () => !!((await mineRec()) || {}).loc, 20000);
/* the rules let a save grow 1.35 times a day from the last saved figure, so that figure is raised first (as ca-base-e2e does) */
const grow = async pop => { for (let i = 0; i < 5; i++) { await put('nations/' + me, { pop }, true); await O.evaluate(p => { const n = G.clone(G.S.nation); n.pop = p; n.popAt = Date.now(); G.commit(n); G.PG.saveSoon(); }, pop);
  if (await until(async () => ((await mineRec()) || {}).pop >= pop - 0.1, 8000)) return true; } return false; };

/* -- 2. the test nation, big enough for war, and a neighbour as big -- */
check('the test nation grows to 40 million people', await grow(40));
const t0 = Date.now(), slot = c => ({ m: 'landship', x: 0, pk: c, u: { 1: c }, wc: 0 });
const army = async (uid, c, hex) => { await put('caLedger/' + uid, { ...ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c }], { now: t0, o: 'e2e' }).head, reg: FR });
  await put('caForces/' + uid, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: { D1: { b: 'b1', n: 1, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [slot(c)] } } });
  await put(`caForces/${uid}/bas/b1`, { v: 1, t: t0, reg: FR, c: hex, lv: 1, at: t0, k: 'fort', w: 'Secret', nm: 'Fort Secret' }); };
/* its neighbour, five steps from its capital */
const spot = await enemySpot(null).catch(e => ({ best: -1, err: String(e) })), place = { ...spot, out: spot.best >= 0 ? [spot.best] : [] };
check('there is room for a neighbour', place.out.length === 1, JSON.stringify(place));
const src = await frGet('nations/' + me), rec = JSON.parse(fieldsText(src.fields)), at = c => ({ ...rec.loc, r: Math.floor(c / place.cols), c: c % place.cols });
const other = async (uid, name, c, pop) => { const n = { ...rec, name, capital: name + 'holm', founded: t0 - 5 * 86400000, loc: at(c), claims: [], conq: [], log: [], wars: {}, pop, pk: pop, popAt: Date.now(), cities: (rec.cities || []).slice(0, 1).map(x => ({ ...x, c, nm: name + 'holm' })) };
  for (const k of ['grc', 'shd', 'capAt', 'bx', 'frgd', 'frrs']) delete n[k];
  const { z: _z, ...fields } = src.fields;
  return (await fetch(root + 'nations/' + uid, { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: { ...fields, name: { stringValue: name }, pop: { doubleValue: pop }, j: { stringValue: JSON.stringify(n) }, army: { doubleValue: 0.1 } } }) })).status === 200; };
check('and it stands in the Reach', await other(EVEN, 'Corvin', place.out[0], 41));
/* as strong as the test nation's Home Guard, or it would be too weak to attack */
await army(EVEN, 20, place.out[0]);
await O.reload(); await ready(O);
await until(() => O.evaluate(ids => ids.every(id => !!G.S.world[id]), [EVEN]), 20000);
const visit = id => O.evaluate(id => { const b = document.createElement('button'); b.dataset.act = 'visit'; b.dataset.id = id; document.querySelector('.layout').appendChild(b); b.click(); b.remove(); }, id);
const box = () => text(O, '.rel-card'), dlg = () => text(O, '#cas-dlg'), shot = async (sel, name) => { const l = O.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await sleep(500); await l.screenshot({ path: `${OUT}/ca-channel-${name}.png` }); };
const casus = async id => doc(await frGet('caCasus/' + id)), war = async id => doc(await frGet('caWars/' + [me, id].sort().join('~')));

/* -- 3. nothing of it before, nor in a real region -- */
const CH = p => p.evaluate(() => { const X = window.EDICTUM_PROBE.caChannel; return { here: X.here(), n: X.WCH.heads.size, ready: X.WCH.ready, shown: X.shown(), l: window.__edictum.listeners().list.map(l => l.name).filter(n => /^ca\.channel/.test(n)) }; });
check('the page follows its channels, and has none yet', await until(async () => { const c = await CH(O); return c.here && c.ready && c.n === 0 && c.l.join() === 'ca.channels'; }, 20000), JSON.stringify(await CH(O)));
const real = await CH(A); check('in a real region there is no channel and nothing is asked for', !real.here && real.n === 0 && real.l.length === 0, JSON.stringify(real));
await O.evaluate(() => document.querySelector('[data-rgc="toggle"]').click()); await O.waitForSelector('#rgc-dock:not([hidden]) #rgc-list', { timeout: 15000 });
check('nor a War category in the chat', !(await O.$('#rgc-catc-war, [id^="rgc-tab-war-"]')) && !!(await O.$('#rgc-tabs [id^="rgc-tab-"]')), await text(O, '#rgc-tabs')); await O.click('#rgc-dock [data-rgc="close"]');

/* -- 4. a casus belli opens it -- */
const HOUR = 3600000, h = HOUR / 4, cb = 'cbE2eChan001', pair = [me, EVEN].sort().join('~');
/* the neighbour's own account, which answers as its player would */
await fetch(`http://${AUTH_HOST}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts`, { method: 'POST', headers: OWNER, body: JSON.stringify({ localId: EVEN, email: 'even@example.com', password: 'corvin-e2e' }) });
await setClaims(EVEN, { frt: uidO, frr: 1 });
const signed = await fetch(`http://${AUTH_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'even@example.com', password: 'corvin-e2e', returnSecureToken: true }) }).then(r => r.json());
const corvin = data => fetch(`http://${FN_HOST}/${PROJECT}/europe-west1/civic`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + signed.idToken }, body: JSON.stringify({ data }) }).then(r => r.json()).then(b => (b.error ? { err: b.error.message, code: b.error.details && b.error.details.code } : b.result));
/* what is on screen, as it is read */
const seen = sel => O.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, sel);
const civic = q => O.evaluate(q => window.claude.use('civic').then(a => a.request(q)).then(r => r, e => ({ err: String((e && e.message) || e), code: e && e.code })), q);
const list = () => seen('#rgc-list'), sub = () => seen('#rgc-sub'), title = () => seen('#rgc-h'), cards = () => O.$$eval('#rgc-list .wch-card', l => l.map(e => e.innerText.replace(/\s+/g, ' ').trim()));
const kinds = async (uid, c) => (await fetch(root.replace(/\/$/, '') + `/caForces/${uid}:runQuery`, { method: 'POST', headers: OWNER, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'chl' }], where: { fieldFilter: { field: { fieldPath: 'c' }, op: 'EQUAL', value: { stringValue: c } } } } }) }).then(r => r.json())).filter(x => x.document).map(x => doc(x.document)).sort((a, b) => a.at - b.at);
/* a hex of the neighbour's at the end of a way over this nation's own land, as the march rules find it */
const route = () => O.evaluate(foe => { const { MAP, territory } = G, T = territory(), X = window.EDICTUM_PROBE.caMarches.core(), my = T.byId[G.S.uid], en = T.byId[foe], l = G.S.nation.loc, base = l.r * MAP.COLS + l.c;
  if (!X || en === undefined) return { why: 'no core or no enemy', en, core: !!X };
  const cfg = X.marchCfg(() => undefined), p = X.marchPace([{ m: 'landship', u: { 1: 40 } }], X.CAT, cfg), ground = c => (T.owner[c] === my ? 'o' : T.owner[c] === en ? 'e' : '');
  let best = null; for (let c = 0; c < MAP.N; c++) { if (T.owner[c] !== en || T.isCap[c]) continue;
    const r = X.marchRoute({ from: base, to: c, cols: MAP.COLS, rows: MAP.N / MAP.COLS, groundOf: ground, p, cfg, last: X.MARCH_HOLD }); if (r && X.marchDist(base, c, MAP.COLS) > 1 && (!best || r.ms < best.ms)) best = r; }
  return best || { why: 'no route', mine: T.count[my], theirs: T.count[en] }; }, EVEN);
await until(async () => !!(await route()).h, 25000); const R = await route(), goal = R.h && R.h[R.h.length - 1];
check('its land borders Corvin’s, with a way there over its own', !!R.h && R.g.endsWith('e'), JSON.stringify([place, R]).slice(0, 400));
const sent = await civic({ op: 'caCasus', id: cb, d: EVEN, r: 'land', m: [{ k: 'hex', c: [goal] }, { k: 'sorry' }] });
check('a casus belli is sent to Corvin', sent.ok === true, JSON.stringify(sent).slice(0, 400));
check('and a channel opens between the two', await until(async () => { const c = await CH(O); return c.shown.join() === cb && c.l.join() === 'ca.channels,ca.channel-lines'; }, 20000), JSON.stringify(await CH(O)));
const hc = doc(await frGet(`caForces/${EVEN}/chn/${cb}`)), hm = doc(await frGet(`caForces/${me}/chn/${cb}`));
check('each of the two has its own copy, on its own side', hc && hc.s === 'd' && hm && hm.s === 'a' && [hc, hm].every(x => x.a === me && x.d === EVEN && x.st === 'cas' && x.w === hm.w), JSON.stringify([hc, hm]));
check('its own act is no news on the Chat button', await O.evaluate(c => window.EDICTUM_PROBE.caChannel.news(c), cb) === 0);
await visit(EVEN); check('the war box leads to it', await until(async () => /War channel/.test(await text(O, '.rel-card [data-wch="open"]')), 25000), await box()); await shot('.rel-card', 'box');
await O.click('.rel-card [data-wch="open"]'); await O.waitForSelector('#rgc-list .wch-card', { timeout: 20000 }).catch(() => {});
check('open: the two names, and the time to the first possible attack', await title() === 'Ownerland ⇄ Corvin' && /^First attack possible in (at most )?\d+ (h|min)/.test(await sub()) && !!(await O.$('#rgc-sub [data-cas-t]')) && /War channel/i.test(await seen('.rgc-ht .eyebrow')), JSON.stringify([await title(), await sub()]));
check('the demands are a card', await until(async () => /Demands You demand that Corvin (hands? over|cedes?|gives?)[\s\S]*apologise in public[\s\S]*See it in the war office/i.test((await cards()).join()), 15000), JSON.stringify([await cards(), await list()]));
const boxes = () => O.evaluate(() => [...document.querySelectorAll('#rgc-dock textarea, #rgc-dock input, #rgc-dock form, #rgc-dock select, #rgc-dock [contenteditable]')].filter(e => e.offsetParent).map(e => e.outerHTML.slice(0, 80)));
check('nowhere to type', (await boxes()).length === 0 && /The game writes this channel\. Nobody can type in it\./.test(await seen('#rgc-foot')), JSON.stringify([await boxes(), await seen('#rgc-foot')]));
check('its tab is in a category of its own', (await seen('#rgc-tabs')).includes('Corvin') && (await O.evaluate(() => document.querySelector('#rgc-dock').dataset.ch)) === 'war-' + cb && !!(await O.$('#rgc-tab-war-' + cb + '[aria-selected="true"]')), await seen('#rgc-tabs'));
await O.screenshot({ path: `${OUT}/ca-channel-open.png` });

/* -- 5. the war, and a ceasefire offered in it -- */
await put('caCasus/' + cb, { w: Date.now() - 1000 }, true);
check('its time to answer over, the title says so', await until(async () => /^The war may begin now, until /.test(await sub()), 45000), await sub());
await visit(EVEN); await until(async () => !!(await O.$('.rel-card [data-act="war-ask"]')), 25000);
await O.click('.rel-card [data-act="war-ask"]'); await O.waitForSelector('.rel-card [data-act="war-declare"]', { timeout: 10000 }); await O.click('.rel-card [data-act="war-declare"]');
check('the war begins, and its line is there', await until(async () => /You began the war\./.test(await list()) && /^At war since /.test(await sub()), 40000), JSON.stringify([await sub(), await list(), await war(EVEN)]));
const off = await civic({ op: 'caCease', d: EVEN, a: 'offer', n: 2 }); check('a ceasefire is offered', off.ok === true, JSON.stringify(off).slice(0, 300));
check('it is a card while it stands', await until(async () => (await cards()).some(c => /^Ceasefire You offer a ceasefire of 2 days\. It can be taken for another/i.test(c)), 20000), JSON.stringify(await cards()));
const back = await civic({ op: 'caCease', d: EVEN, a: 'off', t: (await war(EVEN)).co.at }); check('and a line once it is taken back', await until(async () => !(await cards()).some(c => /^Ceasefire/i.test(c)) && /You offered a ceasefire of 2 days\./.test(await list()), 20000), JSON.stringify(back).slice(0, 200) + await list());
/* the neighbour's own offers, answered on their cards */
const card = async re => (await cards()).find(c => re.test(c)) || '', onCard = (k, a) => O.click(`#rgc-list .wch-card [data-${k}="${a}"]`);
const his = await corvin({ op: 'caCease', d: me, a: 'offer', n: 1 }); check('Corvin offers a ceasefire of its own', his.ok === true, JSON.stringify(his).slice(0, 300));
check('its card has the answers on it', await until(async () => /^Ceasefire Corvin offers a ceasefire of one day\. .* Accept Refuse Make another offer…/i.test(await card(/^Ceasefire/i)), 20000), JSON.stringify(await cards())); await sleep(400); await O.screenshot({ path: `${OUT}/ca-channel-answers.png` });
await onCard('ccf', 'off'); check('refused there: the offer is gone, and the war goes on', await until(async () => { const w = await war(EVEN); return !w.co && w.cr && w.cr.u === me && w.st === 'war' && !(await card(/^Ceasefire/i)); }, 20000), JSON.stringify(await war(EVEN)).slice(0, 300));
const pc1 = await corvin({ op: 'caPeace', d: me, a: 'offer', g: [], k: [] }); check('Corvin offers peace', pc1.ok === true, JSON.stringify(pc1).slice(0, 300));
check('its card: what it means, and the answers', await until(async () => /^Peace Corvin offers peace\. Each side keeps the land it holds\. Left unanswered, it takes effect by itself in .* Accept Refuse/i.test(await card(/^Peace/i)), 20000), JSON.stringify(await cards()));
await visit(EVEN); check('and the war box has the same answers', await until(async () => /Accept peace/.test(await box()) && !!(await O.$('.rel-card [data-pce="off"]')), 20000), await box());
await onCard('pce', 'off'); check('refused there too', await until(async () => { const w = await war(EVEN); return !w.po && w.pr && w.pr.u === me && w.st === 'war' && /You refused the peace\./.test(await list()); }, 20000), JSON.stringify(await war(EVEN)).slice(0, 300) + await list());

/* -- 6. a march fights its battle -- */
await army(me, 120, place.cap); await put('caForces/' + me, { div: { D1: { b: 'b1', n: 1, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [slot(120)] } } }, true);
await put('caLedger/' + EVEN, { ...ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c: 20 }], { now: t0, o: 'e2e' }).head, reg: FR });
/* nor does the database take a line from the page */
const forged = await O.evaluate(([me, cb]) => Promise.all([['caForces/' + me + '/chl/forged1', { c: cb, k: 'war', at: Date.now(), t: Date.now(), reg: 'forbidden', x: 'Hello' }], ['caForces/' + me + '/chn/' + cb, { dn: 'Hello' }]].map(([p, d]) => Promise.resolve().then(() => G.S.db.doc(p).set(d)).then(() => 'written', e => String(e.code || e.message)))), [me, cb]);
check('the database takes no line from the page', forged.length === 2 && forged.every(x => /permission|not_granted/.test(x)) && !(await frGet(`caForces/${me}/chl/forged1`)), JSON.stringify(forged));
await O.reload(); await ready(O); await until(async () => (await CH(O)).shown.length === 1 && !!(await route()).h, 30000);
const go = await route(), to = go.h[go.h.length - 1], rv = async () => doc(await frGet('caForces/' + me)).rv, mar = async id => doc(await frGet(`caForces/${me}/mar/${id}`));
const set1 = await civic({ op: 'caMarch', rv: await rv(), d: 'D1', h: go.h, g: go.g, e: { [to]: EVEN } }); check('its division sets out', set1.ok === true && set1.k === 'at', JSON.stringify(set1).slice(0, 400));
await sleep(2500); check('a march of its own is no line: not for itself, and not for Corvin, who has not seen it', ![...(await kinds(me, cb)), ...(await kinds(EVEN, cb))].some(l => l.k === 'seen' || JSON.stringify(l).includes(set1.id)), JSON.stringify(await kinds(EVEN, cb)));
{ const m = await mar(set1.id), by = m.end - Date.now() + 500; await put('caDue/' + m.due, { at: m.end - by }, true); await put(`caForces/${me}/mar/${set1.id}`, { at: m.at.map(x => x - by), dep: m.dep - by, end: m.end - by }, true); }
check('the battle is fought', await until(async () => !!((await mar(set1.id)) || {}).bt, 90000), JSON.stringify(await mar(set1.id)).slice(0, 300));
const m1 = await mar(set1.id), won = m1.w === true; await until(() => O.evaluate(() => !!document.getElementById('crp-dlg')), 20000); await O.keyboard.press('Escape'); await until(() => O.evaluate(() => !document.getElementById('crp-dlg')), 8000);
if (!(await O.$('#rgc-dock:not([hidden]) #rgc-list'))) await O.evaluate(() => document.querySelector('[data-rgc="toggle"]').click());
check('after a reload the drawer is where it was', await until(async () => await title() === 'Ownerland ⇄ Corvin', 20000), await title());
check('its line says how it went', await until(async () => (won ? /You attacked the hex .* and won\. See the battle/ : /Your attack on the hex .* was beaten off\. See the battle/).test(await list()), 25000), await list());
check('and the hex taken has one, with the way to the map', !won || (/You took the hex .*Show it on the map/.test(await list()) && !!(await O.$(`#rgc-list [data-wch="map"][data-c="${to}"]`))), await list());
await sleep(500); await O.screenshot({ path: `${OUT}/ca-channel-battle.png` });
await O.click(`#rgc-list [data-crp="see"][data-id="${m1.bt}"]`);
check('See the battle opens the pop-up, over the drawer', await until(() => O.evaluate(() => { const d = document.querySelector('#crp-dlg [role="dialog"]'); if (!d) return false; const r = d.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + 20); return d.contains(t) && !!document.querySelector('#rgc-dock:not([hidden])'); }), 15000)); await O.screenshot({ path: `${OUT}/ca-channel-popup.png` }); await O.keyboard.press('Escape'); await sleep(400);
const mineL = await kinds(me, cb), hisL = await kinds(EVEN, cb), bm = mineL.find(l => l.k === 'battle'), bh = hisL.find(l => l.k === 'battle');
check('Corvin has the same battle from its own side, and its own report', bm.as === 'a' && bm.w === won && bh.as === 'd' && bh.w === !won && !!(await frGet(`caForces/${EVEN}/rep/${bh.b}`)), JSON.stringify([bm, bh]));
check('what only one side knows is in the other’s copy nowhere', !mineL.some(l => l.k === 'seen') && !/D1|Secret|"p"|readiness/.test(JSON.stringify([mineL, hisL])) && !(await frGet(`caForces/${EVEN}/chn/none`)), JSON.stringify([mineL, hisL]));
if (won) { await O.click(`#rgc-list [data-wch="map"][data-c="${to}"]`); check('Show it on the map goes there', await until(() => O.evaluate(c => G.S.view === 'map' && G.S.mapCell === c, to), 10000)); }

/* -- 7. dark, and at a phone's width -- */
const wide = sel => O.evaluate(sel => { const W = document.documentElement.clientWidth, all = [...document.querySelectorAll(sel + ', ' + sel + ' *')].filter(e => e.getBoundingClientRect().width > 0 && !e.closest('.sr,.u-sr')); return { n: all.length, over: all.filter(e => e.getBoundingClientRect().right > W + 1).map(e => String(e.className.baseVal ?? e.className) || e.tagName).slice(0, 5) }; }, sel);
await O.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark')); await sleep(600); await O.screenshot({ path: `${OUT}/ca-channel-dark.png` });
await O.setViewportSize({ width: 375, height: 812 }); await sleep(600); if (!(await O.$('#rgc-dock:not([hidden]) #rgc-list'))) await O.evaluate(() => document.querySelector('[data-rgc="toggle"]').click()); await until(async () => !!(await list()), 8000);
let w = await wide('#rgc-body'); check('at phone width nothing of it is wider than the screen', w.n > 20 && !w.over.length, JSON.stringify(w)); await sleep(400); await O.screenshot({ path: `${OUT}/ca-channel-phone-dark.png` });
await O.evaluate(() => document.documentElement.removeAttribute('data-theme')); await sleep(400); await O.screenshot({ path: `${OUT}/ca-channel-phone.png` });
await O.click('#rgc-foot [data-wch="office"]'); check('the way to the war office: the drawer steps aside', await until(async () => (await view(O)) === 'war' && !(await O.$('#rgc-dock:not([hidden]) #rgc-list')) && /War channels/.test(await text(O, '.wch-office')), 15000), await text(O, 'main'));
w = await wide('.wch-office'); check('nor is any of the war office’s part', w.n > 10 && !w.over.length, JSON.stringify(w)); await shot('.wch-office', 'office-phone'); await O.setViewportSize({ width: 1280, height: 900 }); await sleep(400);
check('there it has the last lines', /Ownerland ⇄ Corvin[\s\S]*At war since[\s\S]*Open the channel/.test(await text(O, '.wch-office')) && (await O.$$('.wch-office .wch-l')).length === 3, await text(O, '.wch-office'));

/* -- 8. peace offered and accepted; read only after it -- */
await visit(EVEN); const askPeace = `.rel-card [data-${won ? 'pce="ask"' : 'act="peace"'}]`; await until(async () => !!(await O.$(askPeace)), 25000); await O.click(askPeace);
if (won) { await O.waitForSelector('#pce-go', { timeout: 15000 }); check('the form names the hex that was taken', /Offer Corvin peace[\s\S]*You withdraw from one hex of their land[\s\S]*Your army holds its fire while the offer stands\./.test(await dlg()), await dlg()); await O.click('#pce-g'); check('and says what handing it back means', await until(async () => /You hand over one hex: your games do that by themselves, within three days\./.test(await dlg()), 5000), await dlg()); await shot('#cas-dlg [role="dialog"]', 'peace-form');
  await O.setViewportSize({ width: 375, height: 812 }); await O.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark')); await sleep(600); w = await wide('#cas-dlg'); check('the form fits a phone', w.n > 10 && !w.over.length, JSON.stringify(w)); await O.screenshot({ path: `${OUT}/ca-channel-peace-form-phone.png` }); await O.evaluate(() => document.documentElement.removeAttribute('data-theme')); await O.setViewportSize({ width: 1280, height: 900 }); await sleep(400);
  await O.click('#pce-go'); }
check('peace is offered', await until(async () => { const w = await war(EVEN); return w.po && w.po.u === me && (w.po.g || []).join() === (won ? String(to) : '') && !(await O.$('#cas-dlg')); }, 20000), JSON.stringify(await war(EVEN)).slice(0, 400));
check('and the army holds its fire: the page knows it at once', await O.evaluate(id => window.EDICTUM_PROBE.caCards.pairWar(G.S.uid, id).offA === true, EVEN).catch(e => String(e)) === true);
const four = await civic({ op: 'caPeace', d: EVEN, a: 'offer', g: [], k: [goal], cv: 0 }); check('the casus belli, the ceasefire and the peace were three offers: a fourth has to wait', /three offers in the last hour/.test(four.err || ''), JSON.stringify(four).slice(0, 300));
const at1 = (await war(EVEN)).po.at, two = await Promise.all([corvin({ op: 'caPeace', d: me, a: 'take', t: at1 }), corvin({ op: 'caPeace', d: me, a: 'take', t: at1 })]), W1 = await war(EVEN), sealed = async uid => { const h = doc(await frGet('caLedger/' + uid)); return h && h.n; }, n1 = [await sealed(me), await sealed(EVEN)];
check('Corvin accepts it, twice at once: one peace, by agreement', two.every(x => x.ok === true) && two.filter(x => x.dup === true).length === 1 && W1.st === 'peace' && W1.pc.w === 'terms' && W1.pc.ok === EVEN && W1.pc.by === me, JSON.stringify([two, W1]).slice(0, 700));
const third = await corvin({ op: 'caPeace', d: me, a: 'take', t: at1 }); check('and sent once more nothing is sealed again', third.dup === true && [await sealed(me), await sealed(EVEN)].join() === n1.join() && (await war(EVEN)).pc.t === W1.pc.t, JSON.stringify([third, n1]).slice(0, 300));
check('the peace is told as a sealed card', await until(async () => /Sealed peace[\s\S]*Peace by agreement[\s\S]*Corvin took your offer of peace\./i.test(await dlg()), 25000), await dlg()); await shot('#cas-dlg [role="dialog"]', 'peace-sealed'); await O.click('#cas-close').catch(() => {});
if (won) { check('the hex goes back by itself, and the peace notes it', await until(async () => !!(await war(EVEN)).pc.lk && await O.evaluate(([c, id]) => { const T = G.territory(); return T.owner[c] === T.byId[id]; }, [to, EVEN]), 60000), JSON.stringify([(await war(EVEN)).pc, doc(await frGet(`land/${me}_${cb.toLowerCase()}p`))]).slice(0, 700)); }
await goTo(O, 'war'); await until(async () => (await view(O)) === 'war', 10000);
check('the war office has it among the earlier channels', await until(async () => /No war channel of yours is open\.[\s\S]*Earlier channels[\s\S]*Ownerland ⇄ Corvin[\s\S]*Peace by agreement · .* · read only[\s\S]*Read it/.test(await text(O, '.wch-office')), 20000), await text(O, '.wch-office')); await shot('.wch-office', 'office-after');
await O.click('.wch-office [data-wch="open"]');
check('it can be read, with its end, and is read only', await until(async () => /The two sides made peace\. The war is over\./.test(await list()) && /read only$/.test(await sub()) && /This channel is read only\./.test(await seen('#rgc-foot')) && (await boxes()).length === 0 && !(await cards()).length, 20000), JSON.stringify([await sub(), await seen('#rgc-foot'), await list()]));
check('both copies are closed, and delete themselves in 90 days', [doc(await frGet(`caForces/${me}/chn/${cb}`)), doc(await frGet(`caForces/${EVEN}/chn/${cb}`))].every(x => x.st === 'end' && x.ed.w === 'terms'), '');
await O.screenshot({ path: `${OUT}/ca-channel-after.png` }); await O.click('#rgc-dock [data-rgc="close"]');

/* -- 9. a computer nation's casus belli, and its war without one -- */
const npcs = await O.evaluate(() => window.EDICTUM_PROBE.frScen().frsNpcs().map(x => x.id)), scen = (s, npc) => civic({ op: 'frScenario', s, npc });
const c1 = await scen('casus', npcs[2]), c2 = await scen('undecl', npcs[npcs.length - 1]); check('two computer nations act', c1.ok === true && c2.ok === true, JSON.stringify([c1, c2]).slice(0, 500));
check('each opens a channel, counted as news on the Chat button', await until(async () => (await CH(O)).shown.length === 3 && await O.evaluate(() => { const X = window.EDICTUM_PROBE.caChannel; return X.shown().slice(0, 2).every(c => X.news(c) >= 1) && Number(document.querySelector('[data-rgc="toggle"] .rgc-n').textContent) >= 2; }), 30000), JSON.stringify(await CH(O)));
check('a computer nation keeps no copy', !(await frGet(`caForces/${npcs[2]}/chn/${c1.id}`)) && !(await frGet(`caForces/${npcs[npcs.length - 1]}/chn/${c2.id}`)));
/* their pop-ups, one after the other, a second and a half apart: four quiet seconds before the drawer is used */
const shut = async () => { for (let i = 0, clear = 0; i < 30 && clear < 8; i++) { if (await O.$('#cas-dlg')) { clear = 0; await O.keyboard.press('Escape'); } else clear++; await sleep(500); } }; await shut();
const openCh = async c => { await O.evaluate(c => window.EDICTUM_PROBE.caChannel.open(c), c); await until(async () => (await O.evaluate(() => document.querySelector('#rgc-dock').dataset.ch)) === 'war-' + c && !!(await list()), 10000); };
await openCh(c1.id); check('the demands on it are a card to answer', await until(async () => (await cards()).some(c => /^Demands .* demands? that you .* Accept… Refuse Make a counter-offer…/i.test(c)), 15000), JSON.stringify([await cards(), await list()])); await sleep(400); await O.screenshot({ path: `${OUT}/ca-channel-received.png` });
await O.click('#rgc-list .wch-card [data-cas="give"]'); check('Accept opens the terms over the drawer first', await until(async () => !!(await O.$('#cas-dlg #cas-go, #cas-dlg [data-cas="send"], #cas-dlg .cas-foot')) && await O.evaluate(() => { const d = document.querySelector('#cas-dlg [role="dialog"]'); if (!d) return false; const r = d.getBoundingClientRect(); return d.contains(document.elementFromPoint(r.left + r.width / 2, r.top + 20)); }), 15000), await dlg()); await O.keyboard.press('Escape'); await until(async () => !(await O.$('#cas-dlg')), 8000);
await O.click('#rgc-list .wch-card [data-cas="no"]'); check('refused on the card: it is told, and they can still be met', await until(async () => !!(await casus(c1.id)).no && (await casus(c1.id)).st === 'on' && /You refused the demands\./.test(await list()) && (await cards()).some(c => /You refused them\. They can be met until the war begins\..* Accept… Make a counter-offer…/i.test(c)), 20000), JSON.stringify([await casus(c1.id), await cards()]).slice(0, 700));
/* muted: its lines are no news, its cards are */
await O.click('#rgc-foot [data-wcm="1"]'); check('the nation that is attacked can mute its channel', await until(async () => (doc(await frGet(`caForces/${me}/chn/${c1.id}`)) || {}).mu === true && /It is muted: only offers count as new\./.test(await seen('#rgc-foot')) && !!(await O.$('#rgc-foot [data-wcm="0"]')), 15000), await seen('#rgc-foot')); await O.screenshot({ path: `${OUT}/ca-channel-muted.png` });
await openCh(c2.id); check('the war without one says so', await until(async () => /declared war on you without a casus belli\./.test(await list()), 15000), await list());
/* that computer nation offers peace in it, and this nation accepts on the card */
const foe2 = npcs[npcs.length - 1], c3 = await scen('peace', foe2); check('it offers peace', c3.ok === true && (await war(foe2)).po.u === foe2, JSON.stringify(c3).slice(0, 300));
check('a card, with the answers', await until(async () => (await cards()).some(c => /^Peace .* offers peace\. Each side keeps the land it holds\. It stands until it is answered\. Accept Refuse/i.test(c)), 20000), JSON.stringify(await cards()));
await onCard('pce', 'take'); check('accepted there: the war is over', await until(async () => { const w = await war(foe2); return w.st === 'peace' && w.pc.w === 'terms' && w.pc.ok === me && /read only$/.test(await sub()); }, 30000), JSON.stringify([await war(foe2), await sub()]).slice(0, 600)); check('and its own press brings no pop-up about it', !/Sealed peace/i.test(await dlg()), await dlg());
check('read: no news any more', await O.evaluate(c => window.EDICTUM_PROBE.caChannel.news(c), c1.id) === 0 && await O.evaluate(c => window.EDICTUM_PROBE.caChannel.news(c), c2.id) === 0);
await shut(); await O.click('#rgc-catc-war'); await O.waitForSelector('#rgc-cmenu .rgc-ci', { timeout: 8000 }); check('the category lists all three', (await O.$$('#rgc-cmenu [id^="rgc-tab-war-"]')).length === 3 || (await O.$$('#rgc-dock [id^="rgc-tab-war-"]')).length >= 3, await text(O, '#rgc-cmenu')); await O.screenshot({ path: `${OUT}/ca-channel-menu.png` }); await O.keyboard.press('Escape');

await finish();
