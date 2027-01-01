// "Keep your army, or stand it down?" (#809; docs/ca-stand.md), in a real game page on the emulators, in the Forbidden Reach at 4×:
//   - a test nation founded there, and Muster Day run from the admin portal's own op: 45 units in two divisions at a free base;
//   - the window opens by itself, once: what the army became, what each answer means, the price that comes back, until when;
//   - Decide later (Esc): the notice at the top of the Cities and Armed Forces pages; after a reload it does not open again; the notice
//     opens it, Tab stays inside it, and the focus goes back to the notice;
//   - keep: the divisions stay, the choice is in the ledger, the notice is gone;
//   - stand down: asked once more; the units and both divisions are gone, the price is in the stock, once, also after a reload; the
//     base stays; the choice and the refund are in the ledger;
//   - at a phone's width and in the dark, nothing is wider than the screen and every button can be reached.
// Every rule is test/ca-stand.test.mjs's; that nothing shows in a real region is the suite ca-dark's.
//   npm run test:ca-stand
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, settle, establish, sleep, fieldsText, OUT, FS_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' }, FR = 'forbidden', P45 = { iron: 165, oil: 30, goods: 53 };
await clearEmulators();
await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden/documents`, { method: 'DELETE' });
const wall = await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden:securityRules`, { method: 'PUT', headers: OWNER, body: JSON.stringify({ rules: { files: [{ name: WALL, content: readFileSync(new URL('../' + WALL, import.meta.url), 'utf8') }] } }) });
check('the Reach’s wall is on the emulator’s database forbidden', wall.status === 200, String(wall.status));

const at = (path, db = FR) => `http://${FS_HOST}/v1/projects/${PROJECT}/databases/${db}/documents/${path}`;
const getDoc = path => fetch(at(path), { headers: OWNER }).then(r => (r.status === 200 ? r.json() : null));
const plain = v => { if (!v) return v; if ('integerValue' in v) return Number(v.integerValue); if ('doubleValue' in v) return v.doubleValue; if ('stringValue' in v) return v.stringValue; if ('booleanValue' in v) return v.booleanValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(plain); if ('mapValue' in v) return Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, plain(x)])); return null; };
const doc = d => (d ? Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, plain(v)])) : null);
const enc = v => v === null || v === undefined ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : typeof v === 'string' ? { stringValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => [k, enc(x)])) } };
/* one field of a document written, the rest left */
const patch = (path, k, v) => fetch(at(path) + '?updateMask.fieldPaths=' + k, { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: { [k]: enc(v) } }) }).then(r => r.status === 200);
const view = p => p.evaluate(() => G.S.view), goTo = async (p, v) => { await p.evaluate(v => { location.hash = '#' + v; }, v); await until(async () => (await view(p)) === v, 15000); await sleep(300); };
const who = p => p.evaluate(() => ({ uid: G.S.uid, nation: G.S.nation && G.S.nation.name, role: G.S.frRole === true }));
const ask = (p, api, q) => p.evaluate(([api, q]) => window.claude.use(api).then(a => a.request(q)).then(r => r, e => ({ err: String((e && e.message) || e), code: e && e.details && e.details.code })), [api, q]);

/* ── 1. an admin with a test nation in the Reach, and another at the portal ── */
const O = await player('owner'), A = await player('staff');
const uidO = await open(O); await found(O, 'Ownerland'); await setClaims(uidO, { admin: true, dc: 'e2e-owner', dcn: 'Owner' }); await O.reload(); await ready(O);
const uidA = await open(A); await setClaims(uidA, { admin: true, dc: 'e2e-staff', dcn: 'Staff' }); await A.reload(); await ready(A);
await until(() => O.evaluate(() => G.S.isOwner === true), 15000);
check('the admin gives themself the Forbidden Reach role', (await ask(O, 'admin', { op: 'setFr', uid: uidO, on: true })).fr === true);
await O.reload(); await ready(O); await until(async () => (await who(O)).role, 15000);
await goTo(O, 'forbidden'); await O.click('.fbr-rules [data-act="fbr-ack"]'); await until(async () => !(await O.$eval('.fbr-enter [data-act="fbr-enter"]', b => b.disabled)), 15000);
for (let i = 0; i < 2; i++) { const load = O.waitForEvent('load', { timeout: 25000 }).then(() => true, () => false); await O.click('.fbr-enter [data-act="fbr-enter"]'); if (await load) break; }
await ready(O);
check('the tab is in the Reach, with a test nation of its own', await until(() => O.evaluate(() => G.WAKE().REG.id === 'forbidden'), 25000) && await until(async () => (await who(O)).nation === 'Ownerland', 40000), JSON.stringify(await who(O)));
const uid = (await who(O)).uid; await settle(O); await establish(O);
await until(async () => { const d = await getDoc('nations/' + uid); return !!d && JSON.parse(fieldsText(d.fields) || '{}').loc; }, 20000);
const dlg = () => text(O, '#csd-dlg'), army = async () => doc(await getDoc('caForces/' + uid)), sealed = async () => { const d = doc(await getDoc(`caLedger/${uid}/p/0`)); return ((d && d.e) || []).filter(e => e.o === 'stand'); };
await sleep(2500); check('before Muster Day nothing is asked', !(await O.$('#csd-dlg')) && !(await O.evaluate(() => !!(window.EdictumLazy || {}).castand)));

/* ── 2. Muster Day, from the portal ── */
await patch('nations/' + uid, 'army', 4.5);
const dry = await ask(A, 'admin', { op: 'caMusterDry', where: 'reach' }), run = await ask(A, 'admin', { op: 'caMuster', digest: dry.digest });
check('Muster Day gives the nation 45 units in two divisions and a free base', run.n >= 1 && Object.keys((await army()).div).length === 2 && !!(await army()).mu.base, JSON.stringify([dry.err, run]).slice(0, 500));
const mark = (await army()).mu;
check('the window opens by itself', await until(async () => /Keep your army, or stand it down\?/.test(await dlg()), 30000), await dlg());
const said = await dlg();
check('it says what the army became, and what each answer means', /your army became 45 units at Fort [^:]+: 30 Bolt-action rifles and 15 Landships\./.test(said) && /They use food, oil and iron every day\./.test(said) && /All 45 units are disbanded, and both divisions with them\./.test(said) && /their full price back: 165 iron, 30 oil, 53 goods\./.test(said) && /Your base stays, and your Home Guard still defends your land\./.test(said) && /If you do not, you keep your army\./.test(said), said);
check('its week has begun, on the Reach’s clock', await until(async () => { const q = (await army()).mu.q; return q && Math.abs(q.x - q.t - 7 * 864e5 / 4) < 5; }, 10000), JSON.stringify((await army()).mu));
const shot = async name => { await sleep(300); await O.screenshot({ path: `${OUT}/ca-stand-${name}.png` }); };
await shot('window');

/* ── 3. later, a reload, and the notice ── */
/* messages wait for their turn: those before it are closed */
const told = rx => until(async () => { if (rx.test(await text(O, '#toast'))) return true; await O.evaluate(() => { const b = document.querySelector('#toast:not([hidden]) .toast-x'); if (b) b.click(); }); return false; }, 20000, 250);
const card = () => text(O, '.csd-note');
await O.keyboard.press('Escape');
check('Esc puts it off, and says until when', !(await O.$('#csd-dlg')) && await told(/You can still decide until .*, on the Cities page\./), await text(O, '#toast'));
await O.reload(); await ready(O); await goTo(O, 'cities');
check('the notice is at the top of the Cities page', await until(async () => /Keep your army, or stand it down and get its price back\? You can decide until .* If you do nothing, you keep it\./.test(await card()), 25000), await card());
await sleep(3000); check('and the window does not open by itself again', !(await O.$('#csd-dlg')));
await shot('notice');
await goTo(O, 'army'); check('and of the Armed Forces page', await until(async () => /Keep your army, or stand it down/.test(await card()), 15000), (await text(O, 'main')).slice(0, 400));
await O.click('#csd-ask'); check('Decide opens it', await until(async () => /165 iron/.test(await dlg()), 15000), await dlg());
const inside = []; for (let i = 0; i < 6; i++) { await O.keyboard.press('Tab'); inside.push(await O.evaluate(() => !!document.activeElement.closest('#csd-dlg'))); }
check('Tab stays inside it', inside.every(Boolean), inside.join()); await O.keyboard.press('Escape');
check('and the focus goes back to Decide', await until(() => O.evaluate(() => document.activeElement && document.activeElement.id === 'csd-ask'), 4000), await O.evaluate(() => document.activeElement && (document.activeElement.id || document.activeElement.tagName)));

/* ── 4. keep ── */
await O.click('#csd-ask'); await until(() => O.$('#csd-dlg [data-csd="keep"]'), 15000); const before = await army(); await O.click('#csd-dlg [data-csd="keep"]');
check('kept: the window and the notice go', await until(async () => !(await O.$('#csd-dlg')) && !(await O.$('.csd-note')), 20000) && await told(/You keep your army\./), await text(O, '#toast'));
const kept = await army(); check('the divisions are as they were, and the choice is in the ledger', JSON.stringify(kept.div) === JSON.stringify(before.div) && kept.rv === before.rv && kept.mu.a.k === 'keep' && JSON.stringify((await sealed()).map(e => [e.k, e.x, e.v])) === '[["stand","keep",45]]', JSON.stringify([kept.mu, await sealed()]));

/* ── 5. stand down: the mark put back as Muster Day left it, as for a nation that was not asked yet; on a phone, in the dark ── */
await O.setViewportSize({ width: 375, height: 812 }); await O.emulateMedia({ colorScheme: 'dark' });
const stock = () => O.evaluate(() => window.EDICTUM_PROBE.caOrders.stock()), gained = (a, b) => Object.entries(P45).every(([r, v]) => b[r] - a[r] > v - 3 && b[r] - a[r] < v + 12);
await patch('caForces/' + uid, 'mu', mark);
check('the window opens by itself for the second nation', await until(async () => /165 iron/.test(await dlg()), 30000), await dlg());
const fits = () => O.evaluate(() => { const W = document.documentElement.clientWidth, b = document.querySelector('#csd-dlg .csd'), r = b.getBoundingClientRect(); return { wide: [b, ...b.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > W + 1).length, top: r.top >= 0, bottom: r.bottom <= innerHeight + 1, both: b.querySelector('[data-csd="sure"]').getBoundingClientRect().bottom <= r.bottom, small: [...b.querySelectorAll('.btn')].filter(x => x.getBoundingClientRect().height < 44).length }; });
const f1 = await fits(); check('on a phone it fits the screen, with both answers in sight and buttons of a thumb’s size', !f1.wide && f1.top && f1.bottom && f1.both && !f1.small, JSON.stringify(f1)); await shot('phone-dark');
await O.click('#csd-dlg [data-csd="sure"]');
check('standing down asks once more, and says it cannot be undone', await until(async () => /Stand down 45 units\?.*Into your stock: 165 iron, 30 oil, 53 goods\. You cannot undo this\./.test(await dlg()), 5000), await dlg()); await shot('phone-sure');
await O.click('#csd-dlg [data-csd="back"]'); check('Back goes back, and nothing is sent', /Keep it/.test(await dlg()) && !(await army()).mu.a); await O.click('#csd-dlg [data-csd="sure"]');
const s0 = await stock(); await O.click('#csd-dlg [data-csd="down"]');
check('stood down: the window goes, and the price is in the stock', await until(async () => !(await O.$('#csd-dlg')) && gained(s0, await stock()), 25000), JSON.stringify([s0, await stock(), await dlg()]));
const down = await army(), id = down.mu.a.r; check('the units and both divisions are gone', !Object.keys(down.div).length && !Object.keys(down.rs).length && down.mu.a.k === 'down' && down.mu.a.u === 45, JSON.stringify(down).slice(0, 600));
const E = (await sealed()).slice(1); check('the choice and the refund are in the ledger', JSON.stringify(E.filter(e => e.k !== 'div').map(e => [e.k, e.x || e.m, e.v || e.c]).sort()) === JSON.stringify([['disband', 'boltRifle', 30], ['disband', 'landship', 15], ['refund', 'goods', 53], ['refund', 'iron', 165], ['refund', 'oil', 30], ['stand', 'down', 45]]) && E.filter(e => e.k === 'div').length === 2, JSON.stringify(E));
check('the base stays', !!(await getDoc(`caForces/${uid}/bas/${mark.base}`)) && await O.evaluate(() => window.EDICTUM_PROBE.caBases.CAB.mine.length === 1));
await until(async () => { const d = await getDoc('nationp/' + uid), e = await getDoc('nationx/' + uid); return [d, e].some(x => (fieldsText((x || {}).fields) || '').includes(id)); }, 30000);
await O.reload(); await ready(O); await goTo(O, 'cities'); await sleep(4000);
check('after a reload it is there once, and nothing is asked', gained(s0, await stock()) && !(await O.$('#csd-dlg')) && !(await O.$('.csd-note')), JSON.stringify([s0, await stock()]));
await finish();
