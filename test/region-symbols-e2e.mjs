// Regional symbols (docs/region-symbols.md), on the emulators, in the browser: a member makes a suggestion, the Delegate asks
// the region for more, fills the ballot and opens the vote; the region's chat shows its card, which leads to the ballot;
// members choose and change; the last call shows to who has not voted, and to nobody else; at the close the result is
// in the chat, and the seal and the flag are on the Region page, over the Assembly and at the head of the chat.
//   npm run test:region-symbols-e2e      SYM_SHOTS=<folder> keeps pictures
import { player, open, found, register, until, check, finish, text, clearEmulators, sleep, nav, ownSave, FS_HOST, PROJECT, restListAdmin } from './lib.mjs';
import { mkdirSync } from 'node:fs';
const SHOTS = process.env.SYM_SHOTS; if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const shot = (p, n, sel) => !SHOTS ? null : sel ? p.locator(sel).first().screenshot({ path: `${SHOTS}/${n}.png` }).catch(e => console.log('no picture', n, String(e).slice(0, 120))) : p.screenshot({ path: `${SHOTS}/${n}.png` });
await clearEmulators();
const owner = { authorization: 'Bearer owner', 'content-type': 'application/json' }, DAY = 864e5;
const url = path => `http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`;
const get = path => fetch(url(path), { headers: owner }).then(r => r.status === 200 ? r.json() : null);
const V = v => v === null ? { nullValue: null } : typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : Number.isInteger(v) ? { integerValue: String(v) } : typeof v === 'number' ? { doubleValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(V) } } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, V(x)])) } };
const U = x => 'stringValue' in x ? x.stringValue : 'integerValue' in x ? +x.integerValue : 'doubleValue' in x ? x.doubleValue : 'booleanValue' in x ? x.booleanValue : 'arrayValue' in x ? (x.arrayValue.values || []).map(U) : 'mapValue' in x ? Object.fromEntries(Object.entries(x.mapValue.fields || {}).map(([k, y]) => [k, U(y)])) : null;
const read = async path => { const d = await get(path); return d ? U({ mapValue: { fields: d.fields || {} } }) : null; };
const write = (path, o) => fetch(url(path), { method: 'PATCH', headers: owner, body: JSON.stringify({ fields: Object.fromEntries(Object.entries(o).map(([k, x]) => [k, V(x)])) }) }).then(r => r.status);

const A = await player('one'), B = await player('two', { dark: true, vp: { width: 390, height: 844 } });
const uidA = await open(A); await found(A, 'Torrevela'); const uidB = await open(B); await found(B, 'Vantessa');
await register(A, { old: true }); await register(B, { old: true });
const reg = await A.evaluate(() => G.S.nation.reg);
check('the two nations share one region', reg === await B.evaluate(() => G.S.nation.reg), reg);

/* the server reads a region afresh when its document changes; then both have a seat, and one is its Delegate */
const bump = () => write('assemblyRegions/' + reg, { touched: Date.now() });
await bump();
const st = p => p.evaluate(async () => { const c = await window.claude.use('civic'); return c.request({ op: 'symState' }); });
const first = await until(async () => { const s = await st(A).catch(() => null); if (s && s.D && s.m >= 2) return s; await bump(); return null; }, 60000, 3000);
check('both have a seat, and the region a Delegate', !!first, JSON.stringify(first));
const [D, M] = first.D.id === uidA ? [A, B] : [B, A], [uD, uM] = D === A ? [uidA, uidB] : [uidB, uidA];
const press = async (p, sel) => { await p.waitForSelector(sel, { state: 'visible', timeout: 15000 }); await p.locator(sel).first().click(); };
const tab = async (p, k) => { await p.evaluate(k => { location.hash = '#assembly/' + k; window.dispatchEvent(new PopStateEvent('popstate')); }, k); if (!(await p.$('#asmx-tab-' + k))) await nav(p, 'assembly'); await p.click('#asmx-tab-' + k); await sleep(200); };

/* ── 1. a suggestion ── */
await tab(M, 'prop');
check('the Proposals tab asks a member for a suggestion', await until(async () => /Any member can send in a suggestion/.test(await text(M, '#sym-round')) && !!(await M.$('[data-sym="make"]')), 30000), await text(M, '#sym-round'));
check('and shows it nothing of the Delegate’s', !/For the Delegate/.test(await text(M, '#sym-round')));
await press(M, '[data-sym="make"]');
check('the maker shows 64 things and three rows of colours', (await M.$$('[data-sym="th"]')).length === 64 && (await M.$$('.sym-sws')).length === 3);
await press(M, '[data-sym="th"][data-k="lemon"]'); await press(M, '[data-sym="co"][data-i="0"][data-k="blue"]'); await press(M, '[data-sym="co"][data-i="1"][data-k="gold"]'); await press(M, '[data-sym="co"][data-i="2"][data-k="white"]');
check('it draws the seal and the flag of the choice', /Lemon/.test(await text(M, '.sym-mkp')) && /Blue, gold and white/.test(await text(M, '.sym-mkp')) && !!(await M.$('.sym-mkp .sym-seal')) && !!(await M.$('.sym-mkp .sym-flag')));
check('colours that do not show on the field cannot be pressed', await M.isDisabled('[data-sym="co"][data-i="1"][data-k="purple"]'));
await shot(M, 'maker', '.sym-mk');
await press(M, '[data-sym="send"]');
check('the suggestion is in the list', await until(async () => /Lemon/.test(await text(M, '.sym-sgs')) && /The lemon is in/.test(await text(M, '#sym-round')), 15000), await text(M, '#sym-round'));

/* ── 2. the Delegate asks, adds its own, and opens the vote ── */
await tab(D, 'chair');
check('the Delegate’s tab leads to the suggestions', await until(async () => /Open the suggestions/.test(await text(D, '.sym-chair')), 20000), await text(D, '.sym-chair'));
await press(D, '.sym-chair .btn');
await press(D, '[data-sym="call"]');
check('the region is asked in the chat', await until(async () => (await restListAdmin(`rchat/${reg}/chat`)).some(d => /^sym-.*-c$/.test(d.id)), 15000));
const make = async (th, co) => { await press(D, '[data-sym="make"]'); await press(D, `[data-sym="th"][data-k="${th}"]`); for (let i = 0; i < 3; i++) await press(D, `[data-sym="co"][data-i="${i}"][data-k="${co[i] || ''}"]`); await press(D, '[data-sym="send"]'); await until(async () => !(await D.$('.sym-mk')), 15000); };
await make('swordfish', ['sky', 'navy', 'white']); await make('olive', ['white', 'pine', 'sage']); await make('amphora', ['amber', 'black', 'sand']);
check('four suggestions are in', (await D.$$('.sym-sg')).length === 4, await text(D, '.sym-sgs'));
for (const k of [uM + ':lemon', uD + ':swordfish', uD + ':olive', uD + ':amphora']) await press(D, `[data-sym="list"][data-k="${k}"]`);
await D.fill('#sym-q', 'Four good ideas and only one flag.');
await shot(D, 'round', '#sym-round');
await press(D, '[data-sym="ask"]');
check('what was said of a suggestion stays with the suggestions', /The amphora is in\./.test(await text(D, '#sym-round')));
check('opening the vote asks once more', /It cannot be called back/.test(await text(D, '.sym-ask')));
await press(D, '[data-sym="open"]');
check('the ballot opens for the Delegate, on the vote tab', await until(async () => /Which symbol shall stand for/.test(await text(D, '#sym-ballot')) && await D.isVisible('#sym-ballot'), 20000), await text(D, '#sym-round'));
check('and no notice of before stands on it', !(await D.$('#sym-ballot .sym-note')) && /You\s*put these four to the vote/.test(await text(D, '#sym-ballot')), await text(D, '#sym-ballot .sym-by'));
check('with four to choose from, and none of these', (await D.$$('#sym-ballot [data-sym="pick"]')).length === 5);

/* ── 3. the chat's card, and through it to the ballot ── */
const chatOn = async p => { if (!(await p.$('#rgc-dock:not([hidden])'))) await p.click('.rgc-btn'); await p.waitForSelector('#rgc-dock:not([hidden])'); };
await chatOn(M);
check('the chat shows the vote as a card', await until(async () => /Your region votes/i.test(await text(M, '.sym-open')) && (await M.$$('.sym-open .sym-four li')).length === 4, 20000), await text(M, '#rgc-list'));
check('with the Delegate’s sentence, the time left and who voted', await until(async () => { const t = await text(M, '.sym-open'); return /Four good ideas and only one flag/.test(t) && /Closes in/.test(t) && /0 of \d+ have voted/.test(t); }, 15000), await text(M, '.sym-open'));
check('the call for suggestions is a card as well', /asks for symbols for/.test(await text(M, '#rgc-list')));
await shot(M, 'chat-open', '#rgc-dock');
await press(M, '.sym-open [data-sym="to-vote"]');
check('Go and vote closes the chat and shows the ballot', await until(async () => await M.isVisible('#sym-ballot') && !(await M.$('#rgc-dock:not([hidden])')), 15000));
check('nothing to send before a choice', await M.isDisabled('[data-sym="vote"]') && /Choose one first/.test(await text(M, '[data-sym="vote"]')));
await shot(M, 'ballot-phone', '#sym-ballot');

/* ── 4. voting, and changing it ── */
await press(M, '[data-sym="pick"][data-i="1"]'); check('the button names the choice', /Vote for the swordfish/.test(await text(M, '[data-sym="vote"]')));
await press(M, '[data-sym="vote"]'); check('the vote is in', await until(async () => /You voted for the swordfish/.test(await text(M, '#sym-ballot')), 15000), await text(M, '#sym-ballot .sym-go'));
await press(M, '[data-sym="pick"][data-i="0"]'); check('and can be changed', /Change to the lemon/.test(await text(M, '[data-sym="vote"]')));
await press(M, '[data-sym="vote"]'); check('once counted', await until(async () => /You voted for the lemon/.test(await text(M, '#sym-ballot')) && /1 of \d+/.test(JSON.stringify((await st(M)).v.k) + ' of 2'), 15000), JSON.stringify((await st(M)).v));
await shot(D, 'ballot', '#sym-ballot');

/* ── 5. the last call: to the Delegate, who has not voted, and not to the member who has ── */
const move = async t1 => { const r = await read('regionSymbols/' + reg), i = await read('regionIdentity/' + reg); r.v.t1 = t1; r.end = t1; i.sv.t1 = t1; return [await write('regionSymbols/' + reg, r), await write('regionIdentity/' + reg, i)]; };
check('the close is moved to nine hours away', (await move(Date.now() + 9 * 36e5)).every(x => x === 200));
await D.reload(); await ownSave(D); await chatOn(D);
check('a last call for who has not voted', await until(async () => /closes in/.test(await text(D, '.sym-last')) && /Only you see this line/.test(await text(D, '.sym-last')), 30000), await text(D, '#rgc-list'));
check('at the end of the chat', await D.evaluate(() => { const l = [...document.querySelectorAll('#rgc-list .rgc-l')]; return !!l.length && l[l.length - 1].classList.contains('sym-last'); }));
await shot(D, 'chat-last', '#rgc-dock');
await M.reload(); await ownSave(M); await chatOn(M); await until(async () => /1 of \d+ have voted, you among them/.test(await text(M, '.sym-open')), 20000);
check('and none for who has', !(await M.$('.sym-last')), await text(M, '.sym-last'));
await press(D, '.sym-last [data-sym="hide"]'); check('it can be put away', await until(async () => !(await D.$('.sym-last')), 8000));

/* ── 6. the close ── */
await move(Date.now() - 1000);
await st(M);
check('the result comes into the chat', await until(async () => /The lemon wins/.test(await text(M, '.sym-res')), 20000), await text(M, '#rgc-list'));
check('with every count', /1 of 2 voted/.test(await text(M, '.sym-res')) && (await M.$$('.sym-res .sym-bars li')).length >= 4, await text(M, '.sym-res'));
await shot(M, 'chat-result', '#rgc-dock');
check('the flag is at the head of the chat', await until(async () => !!(await M.$('.rgc-hfl .sym-flag')), 15000));
await shot(M, 'chat-head', '.rgc-head');
await press(M, '.sym-res [data-sym="to-region"]');
check('the Region page shows the seal and the flag', await until(async () => !!(await M.$('.sym-card .sym-seal')) && !!(await M.$('.sym-card .sym-flag')) && /The lemon/.test(await text(M, '.sym-card')), 20000), await text(M, '.asm-rbox'));
await shot(M, 'region-phone', '.asm-rbox');
await D.reload(); await ownSave(D); await nav(D, 'region');
check('for the Delegate as well', await until(async () => !!(await D.$('.sym-card .sym-seal')), 20000));
await shot(D, 'region', '.asm-rbox');
await tab(D, 'vote'); check('and the flag hangs over the chamber', await until(async () => !!(await D.$('.asm-ch-bn .sym-flag')), 15000) && !(await D.$('#sym-ballot')));
await shot(D, 'chamber', '.asm-ch-h');
await tab(D, 'prop'); check('no new round before the 60 days are over', await until(async () => /The lemon stands for .* until at least/.test(await text(D, '#sym-round')), 15000) && !(await D.$('[data-sym="make"]')), await text(D, '#sym-round'));
/* nothing sticks out of a phone's screen */
check('nothing is wider than the phone', await B.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), String(await B.evaluate(() => document.documentElement.scrollWidth)));
await finish();
