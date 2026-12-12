// Alliance roles (emulators, 4 December 2026): offices chosen from a member's row in the type's own words, with the
// recruit's rank and the offices' seats; the purse: a grant from the treasury filed as a sealed Alliance Supply Cache
// that the member opens, paid by the treasury and written in the open ledger; a member's request for supplies, seen in
// the leader's strip and declined; pinned orders in the channel; the member of the week; the tithe; a defence pact's war
// planner, which only its members read; leaving soon after a grant: warned, marked and barred for 30 days.
import { check, finish, until, player, open, found, nav, text, clearEmulators, register, nationDoc, restListAdmin, FS_HOST, PROJECT, OUT, dpTab } from './lib.mjs';
const shot = (p, name) => p.screenshot({ path: OUT + '/alroles-' + name + '.png', fullPage: true }).catch(() => {});
await clearEmulators();
const DAY = 86400000;
const owner = { authorization: 'Bearer owner', 'content-type': 'application/json' };
const docUrl = path => `http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`;
async function adminGet(path) { const r = await fetch(docUrl(path), { headers: owner }); return r.status === 200 ? r.json() : null; }
async function adminPatch(path, fields) {
  const q = Object.keys(fields).map(k => 'updateMask.fieldPaths=' + encodeURIComponent(k)).join('&');
  return (await fetch(docUrl(path) + '?' + q, { method: 'PATCH', headers: owner, body: JSON.stringify({ fields }) })).ok;
}
/* a document's fields as plain values, and back */
const plain = v => v == null || typeof v !== 'object' ? v : 'mapValue' in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, plain(x)]))
  : 'arrayValue' in v ? (v.arrayValue.values || []).map(plain) : 'integerValue' in v ? Number(v.integerValue) : 'doubleValue' in v ? v.doubleValue
  : 'stringValue' in v ? v.stringValue : 'booleanValue' in v ? v.booleanValue : 'nullValue' in v ? null : 'timestampValue' in v ? v.timestampValue : v;
const toVal = x => x === null ? { nullValue: null } : Array.isArray(x) ? { arrayValue: { values: x.map(toVal) } } : typeof x === 'object' ? { mapValue: { fields: Object.fromEntries(Object.entries(x).map(([k, v]) => [k, toVal(v)])) } }
  : typeof x === 'number' ? (Number.isInteger(x) ? { integerValue: String(x) } : { doubleValue: x }) : typeof x === 'boolean' ? { booleanValue: x } : { stringValue: String(x) };
const al = async aid => { const d = await adminGet('alliances/' + aid); return d ? plain({ mapValue: { fields: d.fields } }) : null; };
const shown = (p, sel) => p.locator(sel).first().isVisible().catch(() => false);
async function grow(p, uid, pop) {
  for (let i = 0; i < 5; i++) {
    await fetch(docUrl('nations/' + uid) + '?updateMask.fieldPaths=pop', { method: 'PATCH', headers: owner, body: JSON.stringify({ fields: { pop: { doubleValue: pop } } }) });
    await p.evaluate(pop => { const n = G.clone(G.S.nation); n.pop = pop; n.popAt = Date.now(); G.commit(n); }, pop);
    if (await until(async () => { const d = await nationDoc(uid); return d && d.rec && d.rec.pop >= pop - 0.1; }, 8000)) return true;
  }
  return false;
}
const tabTo = async (p, ty) => { await p.click(`.al-tyt [data-act="dp-alty"][data-v="${ty}"]`); await until(async () => (await p.evaluate(() => G.ALX().AL.ty)) === ty, 4000); };
const subTo = (p, v) => p.click(`.al-subs [data-act="dp-sub"][data-v="${v}"]`);
async function foundAl(p, ty, name, acc) {
  await tabTo(p, ty);
  await p.fill('#al-f-name', name);
  if (acc) await p.click(`[data-act="dp-acc"][data-pre="f"][data-v="${acc}"]`);
  await p.click('#al-form button[type="submit"]');
  return until(async () => /Your /.test(await text(p, '.al-head')) && (await text(p, '.al-head')).includes(name), 15000);
}
const mine = (p, ty) => p.evaluate(ty => { const A = G.ALX().seatsOf(G.myId())[ty]; return A ? A.id : ''; }, ty);
const toasts = p => p.ctx.addInitScript(() => { window.__toasts = []; addEventListener('DOMContentLoaded', () => new MutationObserver(() => { const t = document.getElementById('toast'); if (t && !t.hidden) window.__toasts.push(t.textContent); }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true })); });

const A = await player('alroles-a', { vp: { width: 1366, height: 900 } }), B = await player('alroles-b', { vp: { width: 1366, height: 900 } });
await toasts(B);
const ua = await open(A); await found(A, 'Coinhold');
const ub = await open(B); await found(B, 'Wardale');
await register(A, { old: true }); await register(B, { old: true });
check('the leader’s nation reaches 12 million (two seats)', await grow(A, ua, 12));

// a trade bloc, founded and joined
await nav(A, 'diplomacy'); await dpTab(A, 'alliance'); await A.waitForSelector('.al-tyt');
check('a trade bloc is founded', await foundAl(A, 'trade', 'The Copper Purse', 'open'));
const T = await mine(A, 'trade');
check('its leader is its Steward', /Your trade bloc · Steward/.test(await text(A, '.al-head')));
await nav(B, 'diplomacy'); await dpTab(B, 'alliance'); await B.waitForSelector('.al-tyt'); await tabTo(B, 'trade');
check('the other player finds it', await until(async () => /The Copper Purse/.test(await text(B, '.al-cards2')), 15000));
await B.click(`.al-cards2 [data-act="dp-join"][data-id="${T}"]`);
check('and joins it', await until(async () => !!(await al(T))?.mem?.[ub], 12000));

// offices: chosen from the member's row, in the trade bloc's words; the recruit's rank; the seats
await tabTo(A, 'trade'); await subTo(A, 'members');
check('the member’s row offers the trade bloc’s offices, and marks a recruit', await until(() => shown(A, '#al-off-' + ub), 10000)
  && /Treasurer/.test(await text(A, '#al-off-' + ub)) && /Customs Master/.test(await text(A, '#al-off-' + ub)) && /Deputy Steward/.test(await text(A, '#al-off-' + ub))
  && /Recruit/.test(await text(A, '.al-mems')) && !(await A.locator('[data-r="o"]').count())
  && !(await A.locator(`[data-act="alr-motw"][data-id="${ua}"]`).count()));
await A.selectOption('#al-off-' + ub, 'x');
check('the leader makes the member its Customs Master', await until(async () => (await al(T))?.mem?.[ub]?.r === 'x', 10000));
check('the list names the office, and the offices say who holds each and how many seats', await until(async () => /Customs Master/.test(await text(A, '.al-mems')) && /Customs Master 1 of 1/.test(await text(A, '#dp-p-alliance'))
  && await A.evaluate(ub => /Customs Master \(1 of 1\)/.test(document.querySelector('#al-off-' + ub).selectedOptions[0].textContent), ub)));
check('the member sees its office in the head', await until(async () => /Your trade bloc · Customs Master/.test(await text(B, '.al-head')), 10000));
await shot(A, 'offices');

// the purse: a grant of 500 from the treasury, as a sealed Alliance Supply Cache
/* four days' service: the nation founded before it joined (a nation founded after its join is another nation) */
await B.evaluate(t => { const n = G.clone(G.S.nation); n.founded = t; G.commit(n); G.PG.saveSoon(); }, Date.now() - 5 * DAY);
await until(async () => { const d = await nationDoc(ub); return d && d.rec && d.rec.founded < Date.now() - 4.5 * DAY; }, 15000);
const D0 = await al(T); D0.mem[ub].t = Date.now() - 4 * DAY;
check('(the member has served four days, and the treasury holds 6,500)', await adminPatch('alliances/' + T, { mem: toVal(D0.mem), tr: toVal({ food: 2000, timber: 500, iron: 2000, oil: 0, goods: 2000 }) })
  && await until(() => A.evaluate(([T, ub]) => { const X = G.ALX().politics().al.get(T); return !!X && X.members.includes(ub) && X.doc.tr.food === 2000; }, [T, ub]), 20000));
await subTo(A, 'treasury');
check('the purse explains itself and offers the member', await until(async () => /The purse/.test(await text(A, '.al-purse')) && /up to 600 materials/.test(await text(A, '.al-purse'))
  && await A.evaluate(ub => !!document.querySelector(`#al-gr-to option[value="${ub}"]`), ub), 15000));
await A.selectOption('#al-gr-to', ub);
check('choosing the member says what its stores hold', await until(async () => /Wardale’s stores hold \d+ of each material/.test(await text(A, '#al-grant'))));
await A.fill('#al-gr-q-food', '200'); await A.fill('#al-gr-q-goods', '150'); await A.fill('#al-gr-m', 'For the new mills');
await A.click('#al-grant button[type="submit"]');
const cache = async () => (await restListAdmin('supply')).find(d => d.fields.f?.stringValue === T && d.fields.to?.stringValue === ub);
check('the grant is filed as a sealed Alliance Supply Cache', await until(async () => { const c = await cache(); return !!c && Number(c.fields.q?.integerValue) === 350 && c.fields.al?.mapValue?.fields?.k?.stringValue === 'g'; }, 15000));
check('the treasury pays it, the day’s budget counts it, and the ledger shows it', await until(async () => { const d = await al(T); return d.tr.food === 1800 && d.tr.goods === 1850 && d.gl?.[0]?.to === ub && d.gd?.used === 350; }, 10000)
  && await until(async () => /The ledger/.test(await text(A, '.al-purse')) && /Wardale/.test(await text(A, '.al-gledger')), 10000));
await shot(A, 'purse');

// the member opens it
check('the cache reaches the member', await until(() => B.evaluate(() => G.SC().scWaiting(Date.now()).length === 1), 30000));
await dpTab(B, 'gifts'); await B.waitForSelector('#sc-sec');
await B.click('[data-act="sc-crate"]'); await B.waitForSelector('#sc-crate #scc-box');
check('a crate from the alliance', /The Copper Purse/.test(await text(B, '#scc-h')));
await B.click('#scc-box');
check('it opens, with the note', await until(() => B.evaluate(() => document.getElementById('sc-crate')?.classList.contains('open')), 20000) && /For the new mills/.test(await text(B, '#scc-note')));
const cid = (await cache()).id;
check('the record is paid for it once', await until(() => B.evaluate(id => (G.S.nation.sco || []).includes(id), cid), 10000));
await B.click('#scc-ok');

// a request for supplies, seen by the leader and declined
await dpTab(B, 'alliance'); await tabTo(B, 'trade'); await subTo(B, 'treasury');
await B.waitForSelector('.al-askd summary'); await B.click('.al-askd summary');
await B.fill('#al-ask-q-iron', '120'); await B.selectOption('#al-ask-why', 'rebuild');
await B.click('#al-ask button[type="submit"]');
check('the request is filed', await until(async () => { const d = await al(T); return d.sr?.[ub]?.why === 'rebuild' && d.sr[ub].r.iron === 120; }, 10000));
check('the member sees it waiting', await until(async () => /You asked for/.test(await text(B, '.al-purse')), 10000));
check('the leader’s strip tells of it', await until(async () => /asks The Copper Purse’s treasury for supplies/.test(await text(A, '.dp-wait')), 15000));
check('and the purse lists it with its reason', await until(async () => /Requests/.test(await text(A, '.al-purse')) && /Rebuilding|rebuild/i.test(await text(A, '.al-reqs')), 10000));
await A.click(`.al-reqs [data-act="alr-askno"][data-id="${ub}"]`);
check('declined, the member is told', await until(async () => !!(await al(T)).sr?.[ub]?.no, 10000) && await until(async () => /declined your request/.test(await text(B, '.al-purse')), 10000));

// the tithe
await B.selectOption('#al-tithe-p', '5');
check('a tithe of 5% is kept in the member’s record', await until(() => B.evaluate(T => G.S.nation.alt && G.S.nation.alt.a === T && G.S.nation.alt.p === 5, T), 5000));
check('and set aside once today', await until(() => B.evaluate(() => G.S.nation.alt && G.S.nation.alt.d === new Date().toISOString().slice(0, 10)), 40000));
check('its pledges are marked as a tithe, never as gifts', await B.evaluate(() => (G.S.nation.alp || []).filter(p => p.ti).every(p => p.ti === 1 && p.q > 0)));

// pinned orders: the Customs Master pins a line, and everyone sees it at the top
await subTo(B, 'channel');
await B.fill('#al-chat-x', 'Tariffs rise on Monday.'); await B.click('#al-chat-form button[type="submit"]');
check('the line reaches the channel', await until(async () => /Tariffs rise on Monday\./.test(await text(B, '#al-chat')), 10000));
await B.waitForSelector('#al-chat [data-act="alr-pin"]');
await B.click('#al-chat [data-act="alr-pin"]');
check('the Customs Master pins it', await until(async () => ((await al(T)).pin || []).length === 1, 10000));
await subTo(A, 'channel');
check('the leader sees it pinned at the top', await until(async () => /Pinned orders/.test(await text(A, '.al-pins')) && /Tariffs rise on Monday\./.test(await text(A, '.al-pins')), 10000));

// the member of the week
const xp0 = (await al(T)).xp || 0;
await subTo(A, 'members');
await A.click(`[data-act="alr-motw"][data-id="${ub}"]`);
check('the leader names the member of the week, and the alliance earns renown', await until(async () => { const d = await al(T); return d.mw?.id === ub && d.xp === xp0 + 15; }, 10000));
check('the given-and-received table counts the grant', /Given and received/.test(await text(A, '.al-contrib')));

// a defence pact's war planner, read only by its members
await tabTo(A, 'def');
check('a defence pact is founded beside it', await foundAl(A, 'def', 'The Iron Watch', 'open'));
const D = await mine(A, 'def');
await subTo(A, 'war');
check('the war room offers the planner', await until(() => shown(A, '#al-plan'), 10000) && /The war planner/.test(await text(A, '#al-pane-war')));
const tg = await A.evaluate(() => [...document.querySelectorAll('#al-plan-tg option')].map(o => o.value).find(v => v.startsWith('npc-')) || '');
await A.selectOption('#al-plan-tg', tg); await A.selectOption('#al-plan-in', '2'); await A.selectOption('#al-plan-h', '6'); await A.fill('#al-plan-nt', 'Hold the passes');
await A.click('#al-plan button[type="submit"]');
check('the march is planned, for the members only', await until(async () => { const d = await adminGet(`alliances/${D}/priv/plan`); return d && d.fields.tg?.stringValue === tg && d.fields.nt?.stringValue === 'Hold the passes'; }, 10000));
check('the war room shows it, its form folded away with the plan’s own target and hours', await until(async () => /A march is planned/.test(await text(A, '#al-pane-war')), 10000)
  && await until(() => A.evaluate(tg => { const d = document.querySelector('.al-plan-d'); return !!d && !d.open && document.getElementById('al-plan-tg').value === tg && document.getElementById('al-plan-h').value === '6'; }, tg), 8000));
await A.click('#al-pane-war [data-act="alr-plan-join"]');
check('the leader marches with it', await until(async () => { const d = await adminGet(`alliances/${D}/priv/plan`); return !!d?.fields?.p?.mapValue?.fields?.[ua]; }, 10000));
check('a nation outside the pact cannot read the plan', await B.evaluate(D => G.S.db.doc('alliances/' + D + '/priv/plan').get().then(() => false, () => true), D));
await shot(A, 'planner');

// leaving soon after a grant: warned, marked, barred
await tabTo(B, 'trade'); await subTo(B, 'members');
await B.click('[data-act="al-leave-ask"]');
check('leaving warns of the supplies received', /You received 350 in supplies/.test(await text(B, '.war-box')) && /closed to you for 30 days/.test(await text(B, '.war-box')));
await B.click('[data-act="al-leave"]');
check('the member leaves', await until(async () => !(await al(T)).mem[ub], 10000));
check('the ledger marks it, and the nation’s marks show it to alliances', await until(async () => { const d = await al(T), m = await adminGet('alMarks/' + ub); return d.gl[0].lf > 0 && d.bar?.[ub] > Date.now() + 29 * DAY && Number(m?.fields?.l?.arrayValue?.values?.[0]?.mapValue?.fields?.q?.integerValue) === 350; }, 10000));
await tabTo(B, 'trade');
await until(async () => /The Copper Purse/.test(await text(B, '.al-cards2')), 10000);
await B.click(`.al-cards2 [data-act="dp-join"][data-id="${T}"]`);
/* the refusal is the page's own message at once, and a toast that can wait behind up to four others (each shown up to
   8 s, the long "You have left" first): either says it (12 Dec 2026, PR #1089 run: no toast within 30 s) */
const barSaid = () => B.evaluate(() => [...(window.__toasts || []), String(G.ALX().AL.msg || ''), document.querySelector('.war-msg')?.textContent || ''].some(t => /may not join again until/.test(t)));
const barOk = await until(barSaid, 45000);
check('joining again is refused for 30 days', barOk && !(await al(T)).mem[ub], barOk ? '' : JSON.stringify(await B.evaluate(() => ({ toasts: (window.__toasts || []).slice(-8), msg: String(G.ALX().AL.msg || ''), busy: G.ALX().AL.busy || '', at: location.hash }))).slice(0, 900));

await finish();
