// Diplomatic Relations in the browser (emulators, 10 December 2026; docs/diplomatic-relations.md): two cultural unions
// and a trade bloc. The directory explains who cannot be asked; one union asks, the other accepts from Incoming; the
// shared channel on the relationship's page and in the chat drawer's Diplomacy category; a forum topic and its reply; a
// joint communique drafted, approved by both and published on the public page; the admin page lists it and finds the
// record sound; the leader severs, and both slots are free; Foreign Affairs fits a phone. No page errors.
import { check, finish, until, player, open, found, nav, text, clearEmulators, register, setClaims, ready, nationDoc, FS_HOST, PROJECT, OUT, dpTab } from './lib.mjs';
const shot = (p, name) => p.screenshot({ path: OUT + '/fa-' + name + '.png', fullPage: false }).catch(() => {});
await clearEmulators();
const owner = { authorization: 'Bearer owner', 'content-type': 'application/json' };
const docUrl = path => `http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`;
const plain = v => v == null || typeof v !== 'object' ? v : 'mapValue' in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, plain(x)]))
  : 'arrayValue' in v ? (v.arrayValue.values || []).map(plain) : 'integerValue' in v ? Number(v.integerValue) : 'doubleValue' in v ? v.doubleValue
  : 'stringValue' in v ? v.stringValue : 'booleanValue' in v ? v.booleanValue : 'nullValue' in v ? null : 'timestampValue' in v ? v.timestampValue : v;
const get = async path => { const r = await fetch(docUrl(path), { headers: owner }); if (r.status !== 200) return null; const d = await r.json(); return plain({ mapValue: { fields: d.fields } }); };
/* a nation of pop million people: the record and the saved figure the server checks (as test/alliance-types-e2e.mjs) */
async function grow(p, uid, pop) {
  for (let i = 0; i < 5; i++) {
    await fetch(docUrl('nations/' + uid) + '?updateMask.fieldPaths=pop', { method: 'PATCH', headers: owner, body: JSON.stringify({ fields: { pop: { doubleValue: pop } } }) });
    await p.evaluate(pop => { const n = G.clone(G.S.nation); n.pop = pop; n.popAt = Date.now(); G.commit(n); }, pop);
    if (await until(async () => { const d = await nationDoc(uid); return d && d.rec && d.rec.pop >= pop - 0.1; }, 8000)) return true;
  }
  return false;
}
const tabTo = async (p, ty) => { await p.click(`.al-tyt [data-act="dp-alty"][data-v="${ty}"]`); await until(async () => (await p.evaluate(() => G.ALX().AL.ty)) === ty, 4000); };
async function foundAl(p, ty, name) {
  await nav(p, 'diplomacy'); await dpTab(p, 'alliance'); await p.waitForSelector('.al-tyt');
  await tabTo(p, ty); await p.fill('#al-f-name', name);
  await p.click('#al-form button[type="submit"]');
  return until(async () => (await text(p, '.al-head')).includes(name), 15000);
}
const mine = (p, ty) => p.evaluate(ty => { const A = G.ALX().seatsOf(G.myId())[ty]; return A ? A.id : ''; }, ty);
const foreign = async (p, sub) => { await nav(p, 'diplomacy'); await dpTab(p, 'foreign'); await p.waitForSelector('#dp-p-foreign .fa-nav', { timeout: 15000 }); if (!sub) return; if (await p.$('#dp-p-foreign [data-act="fa-back"]')) await p.click('#dp-p-foreign [data-act="fa-back"]'); await p.click(`#dp-p-foreign [data-act="fa-sub"][data-v="${sub}"]`); };
const pane = p => text(p, '#dp-p-foreign');
const openChat = async p => { if (!(await p.$('#rgc-dock:not([hidden])'))) await p.click('.rgc-btn'); await p.waitForSelector('#rgc-dock:not([hidden])'); };

const A = await player('fa-a', { vp: { width: 1366, height: 900 } }), B = await player('fa-b', { vp: { width: 1366, height: 900 } }), C = await player('fa-c', { vp: { width: 1366, height: 900 } });
const ua = await open(A); await found(A, 'Lanternmark');
const ub = await open(B); await found(B, 'Pagehollow');
const uc = await open(C); await found(C, 'Saltreach');
await register(A, { old: true }); await register(B, { old: true }); await register(C, { old: true });
check('the three nations are big enough to found alliances', await grow(A, ua, 12) && await grow(B, ub, 12) && await grow(C, uc, 12));
check('three alliances are founded: two cultural unions and a trade bloc',
  await foundAl(A, 'culture', 'The Lantern Circle') && await foundAl(B, 'culture', 'The Open Page') && await foundAl(C, 'trade', 'The Salt Road'));
const aA = await mine(A, 'culture'), aB = await mine(B, 'culture'), aC = await mine(C, 'trade');

// Foreign Affairs, live with no switch
await foreign(A);
check('Foreign Affairs follows Alliance on the Diplomacy page, in the Alliance group', await A.evaluate(() => document.getElementById('dp-grp-alliance').dataset.tabs + ' | ' + [...document.querySelectorAll('#dp-subt-alliance [role="tab"]')].map(b => b.id).join(' ')).then(s => s === 'alliance foreign | dp-tab-alliance dp-tab-foreign'));
check('its overview speaks for the leader’s alliance, with the Patron’s title', await until(async () => /The Lantern Circle/.test(await pane(A)) && /Patron/.test(await pane(A)), 10000));
await shot(A, 'overview');

// the directory
await A.click('#dp-p-foreign [data-act="fa-sub"][data-v="directory"]');
check('the directory opens on the alliances of its own type', await until(async () => /The Open Page/.test(await pane(A)), 20000) && !/The Salt Road/.test(await pane(A)));
await A.selectOption('#fa-ty', 'all');
check('every type, and the directory lists the other alliances of every region', await until(async () => /The Open Page/.test(await pane(A)) && /The Salt Road/.test(await pane(A)), 20000));
check('a trade bloc cannot be asked, and says why', /Diplomatic relations cannot be established between alliances of different types\./.test(await pane(A))
  && !(await A.$(`#dp-p-foreign [data-act="fa-ask"][data-id="${aC}"]`)));
await shot(A, 'directory');
await A.click(`#dp-p-foreign [data-act="fa-ask"][data-id="${aB}"]`);
await A.fill('#fa-ask-x', 'Lanterns and pages belong together. Shall we read by the same light?');
await A.click('#fa-ask-form button[type="submit"]');
check('the request is sent', await until(async () => !!(await get('faPair/' + [aA, aB].sort().join('~')))?.q, 15000));
await A.click('#dp-p-foreign [data-act="fa-sub"][data-v="outgoing"]');
check('Outgoing shows it, with a way to withdraw', await until(async () => /The Open Page/.test(await pane(A)) && !!(await A.$('#dp-p-foreign [data-act="fa-cancel"]')), 10000));

// the other leader hears of it and accepts
check('the other leader is told on the bell', await until(async () => B.evaluate(() => { document.querySelector('.bell').click(); const t = document.querySelector('.notif-pop')?.textContent || ''; document.querySelector('.bell').click(); return /The Lantern Circle/.test(t); }), 20000));
await foreign(B, 'incoming');
check('Incoming shows the request and its words', await until(async () => /Shall we read by the same light/.test(await pane(B)), 15000));
await shot(B, 'incoming');
await B.click('#dp-p-foreign [data-act="fa-yes"]');
let rid = '';
check('accepted: the relationship is established, and both alliances hold its slot', await until(async () => {
  const X = await get('alliances/' + aA), Y = await get('alliances/' + aB);
  rid = Object.values(X?.dp || {})[0] || ''; return !!rid && Object.values(Y?.dp || {})[0] === rid && (await get('faRel/' + rid))?.st === 'active';
}, 20000));

// the channel on the relationship's page
await foreign(A, 'relations');
await until(async () => !!(await A.$(`#dp-p-foreign [data-act="fa-open"][data-id="${rid}"]`)), 15000);
await A.click(`#dp-p-foreign [data-act="fa-open"][data-id="${rid}"]`);
check('the relationship’s page opens on its channel', await until(async () => !!(await A.$('#fa-chat-form')), 10000));
await A.fill('#fa-chat-x', 'Greetings from the Lantern Circle!');
await A.click('#fa-chat-form button[type="submit"]');
check('a line is written to the shared channel', await until(async () => /Greetings from the Lantern Circle!/.test(await text(A, '#fa-lines')), 15000));
await shot(A, 'channel');

// and in the chat drawer's Diplomacy category, for the other alliance
await openChat(B);
check('the drawer has a Diplomacy channel', await until(async () => !!(await B.$('#rgc-tab-fa-' + rid)) || !!(await B.$('#rgc-catc-dip')) || !!(await B.$('#rgc-cat-dip')), 15000));
if (await B.$('#rgc-tabs #rgc-tab-fa-' + rid)) await B.click('#rgc-tabs #rgc-tab-fa-' + rid);
else { if (await B.$('#rgc-catc-dip')) await B.click('#rgc-catc-dip'); else await B.click('#rgc-cat-dip'); await B.waitForSelector('#rgc-tab-fa-' + rid, { timeout: 5000 }).catch(() => {}); if (await B.$('#rgc-cmenu #rgc-tab-fa-' + rid)) await B.click('#rgc-cmenu #rgc-tab-fa-' + rid); }
check('it shows the line, under the two alliances’ names', await until(async () => /Greetings from the Lantern Circle!/.test(await text(B, '#rgc-list')) && /The Open Page & The Lantern Circle/.test(await text(B, '#rgc-h')), 15000), await text(B, '#rgc-h'));
await B.fill('#rgc-fx', 'And greetings from the Open Page.');
await B.press('#rgc-fx', 'Enter');
check('an answer from the drawer reaches the page', await until(async () => /And greetings from the Open Page\./.test(await text(A, '#fa-lines')), 15000));
await shot(B, 'drawer');
await B.click('.rgc-btn').catch(() => {});

// the forum
await A.click('#dp-p-foreign [data-act="fa-rsub"][data-v="forum"]');
const CATS = ['General Diplomacy', 'Treaties and Agreements', 'International Cooperation', 'Cultural Exchange', 'International Summits', 'Events and Competitions'];
check('the forum has its six categories', await until(async () => { const t = await pane(A); return CATS.every(c => t.includes(c)); }, 10000));
await A.click('#dp-p-foreign [data-act="fa-topic-new"][data-v="1"]');
await A.fill('#fa-t-ti', 'A festival of lights and letters');
await A.fill('#fa-t-x', 'Let us hold a joint festival next month: lanterns by night, readings by day. Who will host the first evening?');
await A.click('#fa-topic-form button[type="submit"]');
check('a topic is opened', await until(async () => /A festival of lights and letters/.test(await pane(A)), 15000));
await foreign(B, 'relations');
await until(async () => !!(await B.$(`#dp-p-foreign [data-act="fa-open"][data-id="${rid}"]`)), 15000);
await B.click(`#dp-p-foreign [data-act="fa-open"][data-id="${rid}"]`);
await B.click('#dp-p-foreign [data-act="fa-rsub"][data-v="forum"]');
await until(async () => !!(await B.$('#dp-p-foreign [data-act="fa-topic"][data-id]:not([data-id=""])')), 15000);
await B.click('#dp-p-foreign [data-act="fa-topic"][data-id]:not([data-id=""])');
await B.waitForSelector('#fa-r-x', { timeout: 10000 });
await B.fill('#fa-r-x', 'We will host the first evening, with readings from our founders’ letters.');
await B.click('#fa-reply-form button[type="submit"]');
check('the other alliance replies', await until(async () => /readings from our founders’ letters/.test(await pane(B)), 15000));
await shot(B, 'forum');

// a joint communique
await A.click('#dp-p-foreign [data-act="fa-rsub"][data-v="cq"]');
await A.click('#dp-p-foreign [data-act="fa-cq-edit"][data-id="new"]');
await A.waitForSelector('#fa-cq-form');
await A.selectOption('#fa-cq-tpl', 'friend');
await A.fill('#fa-cq-ti', 'The Declaration of Lanterns and Pages');
await A.fill('#fa-cq-x', 'The Lantern Circle and the Open Page declare their lasting friendship, and their wish to share light and learning across every border.');
await A.click('#fa-cq-form button[type="submit"]');
check('a communique is drafted', await until(async () => !!(await A.$('#dp-p-foreign [data-act="fa-cq"][data-v="submit"]')), 15000));
await A.click('#dp-p-foreign [data-act="fa-cq"][data-v="submit"]');
check('and submitted, which is its drafters’ approval: theirs to withdraw, not to approve again', await until(async () => !!(await A.$('#dp-p-foreign [data-act="fa-cq"][data-v="withdraw"]')), 15000)
  && !(await A.$('#dp-p-foreign [data-act="fa-cq"][data-v="approve"]')));
await B.click('#dp-p-foreign [data-act="fa-rsub"][data-v="cq"]');
await until(async () => !!(await B.$('#dp-p-foreign [data-act="fa-cq"][data-v="approve"]')), 15000);
await B.click('#dp-p-foreign [data-act="fa-cq"][data-v="approve"]');
check('approved by both, either may publish', await until(async () => !!(await B.$('#dp-p-foreign [data-act="fa-cq"][data-v="publish"]')), 15000));
await B.click('#dp-p-foreign [data-act="fa-cq"][data-v="publish"]');
check('published', await until(async () => { const r = await get('faRel/' + rid); return (r?.pc || 0) >= 1; }, 15000));
await shot(B, 'communique');

// the public page, read by someone of neither alliance
await C.evaluate(a => { location.hash = '#alliance/' + a; }, aA); await C.waitForTimeout(800);
check('the public page shows the relationship and the communique', await until(async () => { const t = await text(C, 'main'); return /The Open Page/.test(t) && /The Declaration of Lanterns and Pages/.test(t); }, 20000), (await text(C, 'main')).slice(0, 200));
await shot(C, 'public');

// the admin page
await setClaims(uc, { admin: true }); await C.reload(); await ready(C);
await C.waitForSelector('.side-who .adm-pill', { timeout: 20000 }); await C.click('.side-who .adm-pill');
await C.click('.adm-nav [data-v="admin-diplomacy"]');
check('the admin page lists the relationship', await until(async () => /The Lantern Circle/.test(await text(C, '.adm-main')) && /The Open Page/.test(await text(C, '.adm-main')), 20000), (await text(C, '.adm-main')).slice(0, 200));
await C.click('[data-act="faa-check"]');
check('and finds the record sound', await until(async () => /Everything is consistent\./.test(await text(C, '.adm-main')), 20000), (await text(C, '.adm-main')).slice(0, 300));
await shot(C, 'admin');

// a phone
await A.setViewportSize({ width: 375, height: 812 });
await foreign(A, 'overview');
await A.waitForTimeout(400);
check('Foreign Affairs fits a phone: nothing wider than the screen', await A.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1), String(await A.evaluate(() => document.scrollingElement.scrollWidth)));
await shot(A, 'phone');
await A.setViewportSize({ width: 1366, height: 900 });

// the leader severs
await foreign(A, 'relations');
await until(async () => !!(await A.$(`#dp-p-foreign [data-act="fa-open"][data-id="${rid}"]`)), 15000);
await A.click(`#dp-p-foreign [data-act="fa-open"][data-id="${rid}"]`);
await A.click('#dp-p-foreign [data-act="fa-rsub"][data-v="about"]');
await A.click(`#dp-p-foreign [data-act="fa-sever-ask"][data-id="${rid}"]`);
check('severing asks first, naming the partner', await until(async () => /Sever diplomatic relations with The Open Page\?/.test(await text(A, '#dp-p-foreign .fa-sever')), 8000));
await A.click(`#dp-p-foreign [data-act="fa-sever"][data-id="${rid}"]`);
check('severed: the relationship ends and both slots are free', await until(async () => {
  const R = await get('faRel/' + rid), X = await get('alliances/' + aA), Y = await get('alliances/' + aB);
  return R?.st === 'ended' && !Object.keys(X?.dp || {}).length && !Object.keys(Y?.dp || {}).length;
}, 20000));
await A.click('#dp-p-foreign [data-act="fa-rsub"][data-v="chat"]').catch(() => {});
check('the channel stays as a read-only archive', await until(async () => !(await A.$('#fa-chat-form')) && /Greetings from the Lantern Circle!/.test(await pane(A)), 10000));
await shot(A, 'severed');

await finish();
