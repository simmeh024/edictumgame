// The Diplomacy page in six tabs and alliances kept by the server (emulators): what waits for the player with its own
// buttons; an alliance founded from the page with a type, a banner and a map colour; a request with a note, approved
// by the leader; an office (the Registrar); the members' channel; a pledge to the treasury credited once the nation saves, and a
// project built from it; the Relations tab with the reasons goodwill moved; a gift; treaties offered, accepted,
// signed by a computer nation and broken; the charter edited and the alliance's relations; the Diplomacy
// and Alliances map lenses; the public alliance page and the Region's ranking; a call to arms answered and shown in
// the war room; the leader leaving and the office holder taking over; tabs that live in the address.
import { check, finish, sleep, until, player, open, found, nav, text, errors, clearEmulators, ready, register, nationDoc, restGet, FS_HOST, PROJECT, OUT, dpTab, fieldsText } from './lib.mjs';
import { deflateRawSync } from 'node:zlib';
const shot = (p, name) => p.screenshot({ path: OUT + '/diplomacy-' + name + '.png', fullPage: true }).catch(() => {});
await clearEmulators();
const shown = (p, sel) => p.locator(sel).first().isVisible().catch(() => false);
const tab = p => p.evaluate(() => document.getElementById('dp')?.dataset.tab || '');
const owner = { authorization: 'Bearer owner', 'content-type': 'application/json' };
const docUrl = path => `http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`;
/* the saved record of a mission made older: when the server first saw it (functions/embassy-rules.js), days ago */
async function ageMission(uid, host, days) {
  const d = await adminGet('nations/' + uid), n = JSON.parse(fieldsText(d.fields)), m = n.ems[host]; m.v -= days * 864e5;
  const j = JSON.stringify(n), f = d.fields.j ? { j: { stringValue: j } } : { z: { bytesValue: deflateRawSync(Buffer.from(j)).toString('base64') } };
  const r = await fetch(docUrl('nations/' + uid) + '?updateMask.fieldPaths=' + Object.keys(f)[0], { method: 'PATCH', headers: owner, body: JSON.stringify({ fields: f }) }); return r.ok;
}
async function adminGet(path) { const r = await fetch(docUrl(path), { headers: owner }); return r.status === 200 ? r.json() : null; }
/* a nation of 12 million, so it may found an alliance: the record and the saved figure the server checks */
async function grow(p, uid) {
  /* a save of the smaller nation still on its way can land after the saved figure is raised, and the rules then
     refuse the jump: raise it again until the record that says 12 million is in */
  for (let i = 0; i < 5; i++) {
    await fetch(docUrl('nations/' + uid) + '?updateMask.fieldPaths=pop', { method: 'PATCH', headers: owner, body: JSON.stringify({ fields: { pop: { doubleValue: 12 } } }) });
    await p.evaluate(() => { const n = G.clone(G.S.nation); n.pop = 12; n.popAt = Date.now(); G.commit(n); });
    if (await until(async () => { const d = await nationDoc(uid); return d && d.rec && d.rec.pop >= 11.9; }, 8000)) return true;
  }
  return false;
}
const clickAct = (p, act, extra = '') => p.click(`[data-act="${act}"]${extra}`);
const alDoc = async aid => { const d = await adminGet('alliances/' + aid); return d ? d.fields : null; };

const A = await player('dip-a', { vp: { width: 1366, height: 900 } }), B = await player('dip-b', { vp: { width: 1366, height: 900 } });
const ua = await open(A); await found(A, 'Concordia');
const ub = await open(B); await found(B, 'Bramblemoor');
await register(A, { old: true }); await register(B, { old: true });
check('the first nation reaches 12 million', await grow(A, ua));

// the page: six tabs, the Overview first, nothing waiting, the spy die gone to Intelligence
await nav(A, 'diplomacy'); await A.waitForSelector('#dp');
/* eleven pages in five groups: the groups make the row, each group's pages a row of their own under it */
const dpRows = await A.evaluate(() => [...document.querySelectorAll('.dp-grp')].map(g => g.childNodes[0].textContent.trim() + ': ' + g.dataset.tabs.split(' ').map(k => { const b = document.getElementById('dp-tab-' + k); return b ? b.childNodes[0].textContent.trim() : k; }).join(', ')));
check('Diplomacy has five groups of its eleven pages, Foreign Affairs after Alliance', JSON.stringify(dpRows) === JSON.stringify(['Overview: overview', 'Alliance: Alliance, Foreign Affairs', 'Nations: Relations, Embassies, Gifts', 'Agreements: Treaties, Ventures, Land', 'Conflict: Wars, Sanctions']), JSON.stringify(dpRows));
check('only the open group shows its pages, and a group of one page has no row of its own', await A.evaluate(() => { const open = document.querySelector('.dp-grp.on').dataset.v; return [...document.querySelectorAll('.dp-subt')].every(r => r.hidden === (r.dataset.g !== open)) && !document.getElementById('dp-subt-overview'); }));
check('it opens on the Overview, one pane at a time', await tab(A) === 'overview' && await shown(A, '#dp-p-overview .dp-cards') && !await shown(A, '#dp-p-relations .dp-rel-top'));
check('the strip says nothing is waiting', /Nothing is waiting for you/.test(await text(A, '.dp-wait')));
check('the spy die is no longer on this page', !await A.$('#dp #spy-form'));
await shot(A, 'overview');
check('the how-alliances-work box opens and closes', await (async () => { await clickAct(A, 'dp-how'); const o = /longest-serving/.test(await text(A, '.dp-how')); await clickAct(A, 'dp-how'); return o && !/longest-serving/.test(await text(A, '.dp-how')); })());

// founding: a name, a motto, a type, who may join, a banner and a map colour
await dpTab(A, 'alliance');
check('the Alliance tab shows its pane and the address says so', await tab(A) === 'alliance' && await A.evaluate(() => location.hash) === '#diplomacy/alliance');
await A.fill('#al-f-name', 'The Test Concord'); await A.fill('#al-f-mo', 'Strength in numbers');
/* alliance types: a trade bloc is founded from its own type tab */
await A.click('.al-tyt [data-act="dp-alty"][data-v="trade"]'); await A.fill('#al-f-name', 'The Test Concord'); await A.fill('#al-f-mo', 'Strength in numbers');
await A.click('[data-act="dp-acc"][data-pre="f"][data-v="apply"]');
await A.selectOption('#al-f-p', 'tri-h'); await A.click('[data-act="dp-col"][data-pre="al-f"]:nth-of-type(3)');
check('the banner preview is drawn', await shown(A, '.al-ban-pv svg'));
await A.click('#al-form button[type="submit"]');
await shot(A, 'found-form');
check('the alliance is founded on the server, and its leader sees it', await until(() => shown(A, '.al-head .al-name'), 15000) && /The Test Concord/.test(await text(A, '.al-head')));
const aid = await A.evaluate(() => G.ALX().alMine().id);
const D0 = await alDoc(aid);
check('the record holds the charter: leader, type, access, motto', D0 && D0.ld.stringValue === ua && D0.ty.stringValue === 'trade' && D0.acc.stringValue === 'apply' && D0.mo.stringValue === 'Strength in numbers');
check('the index names the alliance for the referee', (await adminGet('allyOf/' + ua))?.fields?.a?.stringValue === aid);
check('the leader’s record marks the alliance, and its log the founding', await until(async () => { const d = await nationDoc(ua); return d && d.rec.alm === aid && d.rec.log.some(l => l.k === 'alfound'); }, 25000));
check('the head shows the level, the renown and the places', /Level 1/.test(await text(A, '.al-head')) && /of 15 places/.test(await text(A, '.al-head')));

// a request with a note, from the other nation's Alliance tab
await nav(B, 'diplomacy'); await dpTab(B, 'alliance'); await B.click('.al-tyt [data-act="dp-alty"][data-v="trade"]');
check('the other player sees the alliance in the list', await until(async () => /The Test Concord/.test(await text(B, '.al-cards2'))));
await B.click(`[data-act="dp-ask"][data-id="${aid}"]`); await B.fill(`#al-note-${aid}`, 'We share a river.');
await B.click(`.al-ask [data-act="dp-join"][data-id="${aid}"]`);
check('the request is sent', await until(async () => /Request sent/.test(await text(B, '.al-cards2'))));
await shot(B, 'browser');
check('the leader’s strip shows the request, with its note', await until(async () => /asks to join The Test Concord: “We share a river.”/.test(await text(A, '.dp-wait')), 10000));
check('the menu counts it on Diplomacy', await until(async () => (await text(A, '.nav [data-v="diplomacy"] .badge')) === '1', 8000));
await shot(A, 'waiting');
await A.click(`.dp-wait [data-act="dp-approve"][data-id="${ub}"]`);
check('approved, the nation is a member', await until(async () => (await alDoc(aid))?.mem?.mapValue?.fields?.[ub] !== undefined, 10000));
check('the new member sees its alliance', await until(() => shown(B, '.al-head .al-name'), 10000) && /Your trade bloc · Member/.test(await text(B, '.al-head')));

// roles: an office (alliance roles, 4 December 2026), chosen from the member's row
await A.click('[data-act="dp-sub"][data-v="members"]');
check('no officer is made any more: the row offers the type’s offices', await until(() => shown(A, '#al-off-' + ub)) && !(await A.locator(`[data-r="o"]`).count()) && /Registrar/.test(await text(A, '#al-off-' + ub)));
await A.selectOption('#al-off-' + ub, 'g');
check('the leader makes the member the Registrar', await until(async () => (await alDoc(aid))?.mem?.mapValue?.fields?.[ub]?.mapValue?.fields?.r?.stringValue === 'g', 10000));
check('the member list says so, in a trade bloc’s words', await until(async () => /Registrar/.test(await text(A, '.al-mems'))));

// the channel: only members read it
await A.click('[data-act="dp-sub"][data-v="channel"]');
await A.fill('#al-chat-x', 'Hello, allies.'); await A.click('#al-chat-form button[type="submit"]');
check('a message reaches the channel', await until(async () => /Hello, allies\./.test(await text(A, '#al-chat')), 10000));
check('the other member is told of it', await until(async () => /new message/.test(await text(B, '.dp-wait')) || /Channel\s*1/.test(await text(B, '.al-subs')), 10000));
await B.click('[data-act="dp-sub"][data-v="channel"]');
check('and reads it there', /Hello, allies\./.test(await text(B, '#al-chat')));
await shot(B, 'channel');
check('a stranger cannot read the channel', (await restGet(`alliances/${aid}/chat`)).status === 403);

// the treasury: a pledge taken from the stock, credited once the nation has saved; then a project
await A.click('[data-act="dp-sub"][data-v="treasury"]');
const before = await A.evaluate(() => G.RC().stock(G.S.nation).timber);
await A.selectOption('#al-give-k', 'timber'); await A.fill('#al-give-q', '40'); await A.click('#al-give button[type="submit"]');
check('the pledge comes out of the stock at once', Math.abs((await A.evaluate(() => G.RC().stock(G.S.nation).timber)) - (before - 40)) < 1.5 && await A.evaluate(() => (G.S.nation.alp || []).some(p => p.k === 'timber' && p.q === 40)));
await A.selectOption('#al-give-k', 'goods'); await A.fill('#al-give-q', '30'); await A.click('#al-give button[type="submit"]');
check('the treasury counts both once the nation has saved', await until(async () => { const d = await alDoc(aid); const tr = d?.tr?.mapValue?.fields || {}; return Number(tr.timber?.integerValue ?? tr.timber?.doubleValue) === 40 && Number(tr.goods?.integerValue ?? tr.goods?.doubleValue) === 30; }, 60000, 1000));
/* 10 for the member admitted, 7 for the 70 given (one for every 10) */
check('and earns the alliance renown', await until(async () => Number((await alDoc(aid))?.xp?.integerValue) === 17 && /17 renown/.test(await text(A, '.al-head')), 10000));
await until(() => shown(A, '[data-act="dp-build"][data-v="hall"]:not([disabled])'), 10000);
await A.click('[data-act="dp-build"][data-v="hall"]');
await shot(A, 'treasury');
check('the Alliance Hall is built, and adds two places', await until(async () => /of 17 places/.test(await text(A, '.al-head')), 10000) && Number((await alDoc(aid))?.pj?.mapValue?.fields?.hall?.integerValue) === 1);
check('a trade bloc lists its own projects and every alliance’s, each waiting for its level', await until(async () => { const t = await text(A, '.al-pjs'); return /Bloc Exchange[\s\S]*needs alliance level 3/.test(t) && /Hall of Chronicles[\s\S]*needs alliance level 2/.test(t) && !/Beacon Towers|Alliance Academy/.test(t); }, 10000)
  && await A.evaluate(() => ['exchange', 'chronicle'].every(k => document.querySelector(`[data-act="dp-build"][data-v="${k}"]`)?.disabled)));

// relations: the ally, with the reasons goodwill moved; a gift from the Relations tab
await dpTab(A, 'relations');
check('the Relations tab lists the ally', await until(async () => /Bramblemoor/.test(await text(A, '.dp-rels')) && /Ally/.test(await text(A, '.dp-rels'))));
await A.click(`[data-act="dp-relf"][data-v="allies"]`);
check('the Allies filter keeps it', /Bramblemoor/.test(await text(A, '.dp-rels')));
await A.click(`[data-act="dp-gift"][data-id="${ub}"]`);
check('Gift opens the Gifts tab with the form for that nation', await until(async () => await tab(A) === 'gifts' && await shown(A, '.gf-send')));
await A.click('[data-act="gf-send"]');
check('the gift is sent', await until(() => A.evaluate(ub => (G.S.nation.gft || []).some(g => g.to === ub), ub)));
await dpTab(A, 'relations'); await A.click(`[data-act="dp-why"][data-id="${ub}"]`);
check('Why? says the gift raised goodwill', await until(async () => /\+3\s*You sent them a gift/.test(await text(A, '.dp-rel.open'))));
await shot(A, 'relations');
check('the other player is asked to answer the gift', await until(async () => /sent you/.test(await text(B, '.dp-wait')), 10000));

// treaties: one offered to a player from the Relations tab and accepted from the strip; a computer nation signs at once;
// a non-aggression pact bars war until it is broken, which costs goodwill and goes on the record
await dpTab(A, 'relations'); await A.click(`[data-act="dp-relf"][data-v="all"]`);
await A.click(`[data-act="dp-ty-go"][data-id="${ub}"]`);
check('Treaty opens the Treaties tab with that nation chosen', await until(async () => await tab(A) === 'treaties' && await A.inputValue('#dpt-to') === ub));
await A.click('[data-act="dp-ty-offer"]');
const tidAB = 'nap_' + [ua, ub].sort().join('_'), tst = async tid => (await adminGet('treaties/' + tid))?.fields?.st?.stringValue;
check('the offer reaches the server', await until(async () => await tst(tidAB) === 'offered', 10000));
await nav(B, 'diplomacy');
check('the other player sees it waiting, with its buttons', await until(async () => /offers you a non-aggression pact/.test(await text(B, '.dp-wait')), 10000));
await B.click(`.dp-wait [data-act="dp-ty-yes"][data-id="${tidAB}"]`);
check('accepted, it is in force for both', await until(async () => await tst(tidAB) === 'active', 10000) && await until(() => A.evaluate(ub => !!G.TYX().tyOf(G.myId(), ub, 'nap'), ub), 10000));
check('the Relations tab marks it', await until(async () => { await dpTab(A, 'relations'); return /Non-aggression/.test(await text(A, '.dp-rels')); }, 8000));

// joint military training between the two players: offered with its kind chosen, idle while neither holds a Barracks,
// then at work once A finishes one: A's army grows (half of it in an attack), the save declares it, the Treaties tab and
// the war panel say so, it bars war like a non-aggression pact, and B's page on A shows A's army in full
await dpTab(A, 'treaties'); await A.selectOption('#dpt-to', ub);
await A.check('input[name="dpt-k"][value="drill"]');
check('the form names the kind and warns that neither has a Barracks', await until(async () => /Neither of you has a Barracks yet/.test(await text(A, '.dpt-note')) && /Joint military training/.test(await text(A, '.dpt-kinds'))));
await A.click('[data-act="dp-ty-offer"]');
const tidD = 'drill_' + [ua, ub].sort().join('_');
check('the training offer reaches the server', await until(async () => await tst(tidD) === 'offered', 10000));
await nav(B, 'diplomacy');
check('B sees a joint military training pact offered', await until(async () => /offers you a joint military training pact/.test(await text(B, '.dp-wait')), 10000));
await B.click(`.dp-wait [data-act="dp-ty-yes"][data-id="${tidD}"]`);
check('joint training is in force for both', await until(async () => await tst(tidD) === 'active', 10000) && await until(() => A.evaluate(ub => !!G.TYX().tyOf(G.myId(), ub, 'drill'), ub), 10000));
check('idle without a Barracks', await until(async () => { await dpTab(A, 'treaties'); return /idle until one of you has a Barracks/.test(await text(A, '#dp-p-treaties')); }, 8000) && await A.evaluate(() => !(G.TYX().econOf(G.S.nation) || {}).drill));
await A.evaluate(() => { const n = structuredClone(G.S.nation), now = Date.now(); n.cities[0].b.push({ k: 'barracks', s: now - 2e6, d: now - 1e6 }); G.commit(n); });
const dr = await until(async () => { const e = await A.evaluate(() => { const e = G.TYX().econOf(G.S.nation) || {}; return { drill: e.drill || 0, n: e.drillN || 0, s: e.drillS || 0, host: !!(e.drillL && e.drillL[0] && e.drillL[0].host) }; }); return e.drill > 0 ? e : null; }, 10000);
check('with A’s Barracks the training works: base and host, as supply allows', dr && dr.n === 1 && dr.host && dr.drill >= 0.03 * dr.s - 1e-9 && dr.drill <= 0.07 + 1e-9, JSON.stringify(dr));
check('the army grows by it, an attack by half of it', await A.evaluate(() => { const T = G.TYX(), n = G.S.nation, e = T.econOf(n), d = e.drill, p = n.policies || {};
  const pm = (p.drones ? 1.1 : 1) * (p.mercenaries ? 1.1 : 1) * (p.lowMorale ? 0.9 : 1);
  return Math.abs(T.armyPower(n) / T.armyRaw(n, e) - (1 + d)) < 1e-9 && Math.abs(T.attackMult(n) - pm * (1 + d / 2) / (1 + d)) < 1e-9; }));
check('readiness comes 5% sooner', await A.evaluate(() => G.TYX().readyMs(G.S.nation) === Math.round(((G.S.nation.policies || {}).rapidMobilisation ? 10 : 15) * 60000 * 0.95)));
await A.evaluate(() => G.commit(structuredClone(G.S.nation)));
check('the save declares the trained army', await until(() => A.evaluate(() => { const T = G.TYX(), n = G.S.nation, d = (T.econOf(n) || {}).drill || 0, want = T.armyRaw(n, T.econOf(n)) * (1 + d); return d > 0 && Math.abs(n.apw - want) <= 0.01 * want + 0.002; }), 8000));
check('the Treaties tab says what it adds', await until(async () => { await dpTab(A, 'treaties'); return /to your army, with your Barracks/.test(await text(A, '#dp-p-treaties')) && /⚔️/.test(await text(A, '#dp-p-treaties')); }, 8000));
check('war on a training partner is refused, and says why', /joint military training pact/.test(await A.evaluate(id => G.TYX().tyWarBlock(id), ub)) || /non-aggression pact with/.test(await A.evaluate(id => G.TYX().tyWarBlock(id), ub)));
let lastSeen = null;
const seen = await until(async () => { const r = await B.evaluate(id => { try { const x = G.allNations().find(y => y.id === id), h = G.TYX().relationCard(x); return { ok: /Their army, from joint training/.test(h), ty: !!G.TYX().tyOf(G.myId(), id, 'drill'), x: !!x, len: h.length }; } catch (e) { return { ok: false, err: String(e && e.message) }; } }, ua); return r.ok ? r : (lastSeen = r, null); }, 10000);
check('B’s page on A shows A’s army, from the training', !!seen, JSON.stringify(seen || lastSeen));
/* the form goes back to a non-aggression pact for the computer nation below */
await dpTab(A, 'treaties'); await A.check('input[name="dpt-k"][value="nap"]');
/* a computer nation with values close to ours (not the one that will attack later): signed at once */
const tnpc = await A.evaluate(() => { const P = G.ALX().politics(), skip = G.allNations().find(x => x.npc && !P.of.get(x.id))?.id;
  return G.allNations().filter(x => x.npc && x.id !== skip).map(x => ({ id: x.id, nm: x.n.name, af: G.TYX().affinity(x.n, G.S.nation) })).sort((a, b) => b.af - a.af)[0]; });
check('a computer nation would sign a non-aggression pact', tnpc && tnpc.af >= 35, JSON.stringify(tnpc));
await dpTab(A, 'treaties'); await A.selectOption('#dpt-to', tnpc.id);
check('the form says it would sign', await until(async () => /would sign/.test(await text(A, '.dpt-note'))));
await A.click('[data-act="dp-ty-offer"]');
const tidN = 'nap_' + [ua, tnpc.id].sort().join('_');
check('it signs at once', await until(async () => await tst(tidN) === 'active', 10000));
check('In force lists both treaties', await until(async () => { const t = await text(A, '#dp-p-treaties'); return t.includes(tnpc.nm) && /Bramblemoor/.test(t); }, 10000));
check('declaring war on it is refused, and says why', await until(async () => /non-aggression pact with/.test(await A.evaluate(id => G.TYX().tyWarBlock(id), tnpc.id)), 10000));
const gw0 = await A.evaluate(id => (G.S.nation.gw || {})[id] || 0, tnpc.id);
await A.click(`[data-act="dp-ty-brk-ask"][data-id="${tidN}"]`);
check('breaking asks first, saying what it costs', /Break your non-aggression pact/.test(await text(A, '.dpt-brk')));
await shot(A, 'treaties');
await A.click(`[data-act="dp-ty-brk"][data-id="${tidN}"]`);
check('broken on the server', await until(async () => await tst(tidN) === 'broken', 10000));
check('goodwill falls, and Why? would say it was the broken treaty', await until(() => A.evaluate(([id, g]) => ((G.S.nation.gw || {})[id] || 0) <= Math.max(-40, g - 15) && (G.S.nation.gwl || []).some(e => e.i === id && /broke your treaty/.test(e.w)), [tnpc.id, gw0]), 8000));
check('the record says so', await until(async () => /Your record/.test(await text(A, '#dp-p-treaties')) && /You broke your non-aggression pact/.test(await text(A, '#dp-p-treaties'))));
check('and war may be declared again', await A.evaluate(id => G.TYX().tyWarBlock(id), tnpc.id) === '');

// the charter: a new motto, a new type
await dpTab(A, 'alliance'); await A.click('[data-act="dp-sub"][data-v="charter"]');
check('the short code starts empty, the initials as its placeholder and badge', await A.inputValue('#al-ed-tg') === '' && await A.getAttribute('#al-ed-tg', 'placeholder') === 'TC' && (await text(A, '#al-ed-tg-pv')).trim() === 'TC');
await A.fill('#al-ed-tg', 'od-1');
check('a short code keeps to capitals and digits as it is typed, and its badge follows', await A.inputValue('#al-ed-tg') === 'OD1' && (await text(A, '#al-ed-tg-pv')).trim() === 'OD1');
await A.fill('#al-ed-mo', 'One for all'); await A.click('[data-act="dp-ty"][data-pre="ed"][data-v="def"]');
await A.click('#al-charter button[type="submit"]');
await shot(A, 'charter');
/* with two members, a new type goes to their vote: the other member's yes carries it */
check('the new type is put to the members’ vote', await until(async () => (await alDoc(aid))?.tv?.mapValue?.fields?.ty?.stringValue === 'def', 10000));
await nav(B, 'diplomacy');
await until(async () => /votes on becoming a defence pact/.test(await text(B, '.dp-wait')), 10000);
await B.click(`.dp-wait [data-act="dp-vote"][data-aid="${aid}"][data-v="yes"]`);
check('the charter is saved and shown', await until(async () => /One for all/.test(await text(A, '.al-head')) && /Defence pact/.test(await text(A, '.al-head')), 15000));
check('the short code is saved, and stands in the alliance’s head', (await alDoc(aid))?.tg?.stringValue === 'OD1' && (await text(A, '.al-head .al-tg')).trim() === 'OD1');
check('a defence pact makes members’ land harder to take', await A.evaluate(ub => G.ALX().alFx(ub).def === 0.1, ub));
/* relations with other alliances: none here yet, so the list says so */
await A.click('[data-act="dp-sub"][data-v="relations"]');
check('the alliance’s Relations say there is no other alliance yet, and what pacts and rivals do', await until(async () => /No other alliance in this region yet/.test(await text(A, '#al-pane-relations')) && /A pact: no member/.test(await text(A, '#al-pane-relations'))));

// the map lenses
await dpTab(A, 'relations'); await A.click('#dp-p-relations [data-act="dp-lens"][data-v="dip"]');
check('Show on the map opens the Diplomacy lens with its key', await until(async () => (await A.evaluate(() => G.S.view)) === 'map' && /Your allies/.test(await text(A, '#ml-sheet'))));
await sleep(800); await shot(A, 'lens');
await A.selectOption('select[data-lens]', 'ally').catch(() => {});
check('the Alliances lens names the alliance in its key', await until(async () => /The Test Concord/.test(await text(A, '#ml-sheet')), 5000));
await A.selectOption('select[data-lens]', 'pol').catch(() => {});

// the public page and the Region's ranking
await nav(B, 'diplomacy'); await dpTab(B, 'alliance'); await B.click(`.al-links [data-act="al-page"]`);
check('the public page opens at its own address', await until(async () => (await B.evaluate(() => location.hash)) === '#alliance/' + aid && /Concordia/.test(await text(B, '.alp'))));
await shot(B, 'public');
check('with its members and its history', /Bramblemoor/.test(await text(B, '.alp')) && /founded The Test Concord/.test(await text(B, '.al-log')));
await nav(B, 'region');
check('the Region page ranks the alliance', await until(async () => /Alliances of/.test(await text(B, '.al-rank')) && /The Test Concord/.test(await text(B, '.al-rank'))));

// a call to arms: a computer nation declares war on the Registrar; the leader answers
const npc = await B.evaluate(() => G.allNations().find(x => x.npc && !G.ALX().politics().of.get(x.id))?.id);
await B.evaluate(id => { const n = G.clone(G.S.nation); n.wars = { ...(n.wars || {}), [id]: { t: Date.now(), by: 1 } }; G.commit(n); }, npc);
await nav(A, 'diplomacy');
check('the leader gets a call to arms in the strip', await until(async () => /Call to arms\./.test(await text(A, '.dp-wait')), 20000));
await A.click('.dp-wait [data-act="dp-cta"]');
check('answering opens the war map and goes on record', await until(async () => (await A.evaluate(() => G.S.view)) === 'map') && await A.evaluate(ub => (G.S.nation.cta || []).some(c => c.w === ub) && G.S.nation.log.some(l => l.k === 'cta'), ub));
await nav(A, 'diplomacy'); await dpTab(A, 'wars');
await shot(A, 'warroom');
check('the war room says who answered', await until(async () => /attacked Bramblemoor/.test(await text(A, '.dp-wr')) && /You answered/.test(await text(A, '.dp-wr'))));
check('Stood Together is earned', await until(() => A.evaluate(() => !!(G.S.nation.ach && G.S.nation.ach['dip-cta'])), 15000));
await B.evaluate(id => { const n = G.clone(G.S.nation); n.peace = { ...(n.peace || {}), [id]: Date.now() }; G.commit(n); }, npc);

// the leader leaves; the office holder leads
await dpTab(A, 'alliance'); await A.click('[data-act="dp-sub"][data-v="members"]');
await A.click('[data-act="al-leave-ask"]');
check('leaving names who takes over', /Bramblemoor takes over/.test(await text(A, '.war-box')));
await A.click('[data-act="al-leave"]');
check('the office holder becomes the leader', await until(async () => (await alDoc(aid))?.ld?.stringValue === ub, 10000));
check('the old leader is no longer a member, on the page or in the index', await until(async () => /Found a defence pact/.test(await text(A, '#dp-p-alliance'))) && !(await adminGet('allyOf/' + ua)));
check('the new leader sees the role', await until(async () => { await nav(B, 'diplomacy'); await dpTab(B, 'alliance'); return /Your defence pact · Marshal/.test(await text(B, '.al-head')); }, 10000));

// embassies: an outpost in another player's nation, built in stages from the stock; goodwill each day; the host
// sees it and may expel it, and let it return
await nav(A, 'diplomacy'); await dpTab(A, 'embassies');
check('the Embassies tab offers an outpost', await until(async () => /Open a mission/.test(await text(A, '#dp-p-embassies'))));
await A.selectOption('#em-to', ub); await A.click('[data-act="em-open"]');
check('the outpost is being set up, stage 1 of 3', await until(async () => /Outpost in Bramblemoor/.test(await text(A, '#dp-p-embassies')) && /stage 1 of 3/.test(await text(A, '#dp-p-embassies'))));
/* its builders wait for materials: something waiting, on the menu's Diplomacy ball, the Embassies tab and its group */
check('a stage waiting for materials lights the menu, the Embassies tab and the Nations group', await until(async () => await A.evaluate(ub => G.EMX().emWaiting(G.S.nation, Date.now()).includes(ub), ub)
  && /embassy waiting for materials/.test(await A.evaluate(() => document.querySelector('.nav [data-v="diplomacy"]').outerHTML))
  && Number(await text(A, '#dp-tab-embassies .gv-tab-n')) >= 1 && Number(await text(A, '#dp-grp-nations .gv-tab-n')) >= 1));
await A.evaluate(() => { const n = G.clone(G.S.nation); n.stock = { food: 400, timber: 400, iron: 400, oil: 400, goods: 400 }; n.stockAt = Date.now(); n._stockSet = true; G.commit(n); G.render(); });
for (const r of ['food', 'goods']) await A.click(`#dp-p-embassies [data-act="em-give"][data-r="${r}"][data-v="max"]`);
/* the first stage asks 15 food and 20 goods, a fifth less of each from a player in the Delegate's chair (emStage) */
check('the stage delivered, its works begin and the stock pays', await until(() => A.evaluate(ub => { const m = G.S.nation.ems[ub], B = G.EMX().emStage(m), del = window.EDICTUM_PROBE.DLG().asmIamDel(), f = del ? 12 : 15, g = del ? 16 : 20; return !!m.u && B.m.food === f && B.m.goods === g && m.g.food === f && m.g.goods === g && G.S.nation.stock.food <= 400 - f + 0.5; }, ub)), JSON.stringify(await A.evaluate(ub => { const m = G.S.nation.ems[ub]; return { m, need: G.EMX().emStage(m)?.m, del: window.EDICTUM_PROBE.DLG().asmIamDel(), food: G.S.nation.stock.food }; }, ub)));
check('works begun, the stage no longer waits on you', await A.evaluate(ub => !G.EMX().emWaiting(G.S.nation, Date.now()).includes(ub), ub));
/* mandate halves what is left of the works, once a stage */
await A.evaluate(() => { const n = G.clone(G.S.nation); n.mdt = { v: 8, t: Date.now() }; G.commit(n); G.render(); });
const left = () => A.evaluate(ub => { const m = G.S.nation.ems[ub]; return [m.u - Date.now(), m.h || 0, G.S.nation.mdt.v]; }, ub), was = await left();
await A.click('#dp-p-embassies [data-act="em-hurry"]');
check('two mandate halve the time the builders have left, and the offer goes', await until(async () => { const [u, h, v] = await left(); return h === 1 && Math.abs(u - was[0] / 2) < 60e3 && v < was[2] && !(await A.$('#dp-p-embassies [data-act="em-hurry"]')); }), JSON.stringify([was, await left()]));
await A.evaluate(ub => { const n = G.clone(G.S.nation), now = Date.now(); n.ems[ub] = { ...n.ems[ub], s: 2, g: { food: 30, goods: 25 }, u: now - 1000, us: now - 4 * 36e5 }; G.commit(n); }, ub);
check('the last stage finishes by itself and the outpost opens', await until(() => A.evaluate(ub => G.S.nation.ems[ub].l === 1 && G.S.nation.emh === 1, ub), 15000) && await until(async () => /OPEN|Open/.test(await text(A, '#dp-p-embassies .em-card'))));
check('the outpost opening is on the bell, and no stage waits any more', await A.evaluate(ub => { const now = Date.now(); return G.RGNX().notifItems(now).ev.some(e => e.k === 'emb' && /Your outpost in Bramblemoor is open/.test(e.txt)) && !G.EMX().emWaiting(G.S.nation, now).length; }, ub));
check('A Flag Abroad comes in the same save that opens the outpost', await A.evaluate(ub => { const n = G.S.nation; return n.ems[ub].l === 1 && !!(n.ach && n.ach['dip-emb1']); }, ub));
/* the server's clock: a mission minutes old cannot stand open, whatever the page says; one old enough can */
const kept = async () => { const d = await nationDoc(ua), m = d && d.rec && d.rec.ems && d.rec.ems[ub]; return m ? [m.l, m.s, !!m.v] : null; };
check('the server keeps the mission to its age: still being set up in the saved record', await until(async () => JSON.stringify(await kept()) === '[0,1,true]', 15000), JSON.stringify(await kept()));
check('the saved mission is made two days older', await ageMission(ua, ub, 2));
await A.evaluate(() => { G.commit(G.clone(G.S.nation)); });
check('old enough, the open outpost is let in', await until(async () => JSON.stringify(await kept()) === '[1,0,true]', 15000), JSON.stringify(await kept()));
await A.evaluate(ub => { const n = G.clone(G.S.nation); n.gw = { ...(n.gw || {}), [ub]: 0 }; n.ems[ub] = { ...n.ems[ub], dt: Date.now() - 2 * 864e5 - 60e3 }; G.commit(n); }, ub);
await A.evaluate(() => { G.commit(G.clone(G.S.nation)); });
/* an outpost warms by 1 a day, by 2 for a player in the Delegate's chair (as if the host kept a mission too: emDrift) */
check('two days at an outpost: +2 goodwill, with its reason', await until(() => A.evaluate(ub => { const d = window.EDICTUM_PROBE.DLG().asmIamDel() ? 4 : 2; return (G.S.nation.gw || {})[ub] === d && (G.S.nation.gwl || []).some(e => e.i === ub && e.d === d && /Your outpost in Bramblemoor/.test(e.w)); }, ub)));
/* the page loaded again, and saved before it has read the region's nations: the days counted so far stay (0870-embassies.js, emAllIn) */
const emGw = () => A.evaluate(ub => (G.S.nation.gw || {})[ub] || 0, ub), emGw0 = await emGw(), emDt0 = await A.evaluate(ub => { const n = G.clone(G.S.nation), dt = Date.now() - 864e5 + 45e3; n.ems[ub] = { ...n.ems[ub], dt }; G.commit(n); return dt; }, ub);
check('a mission a day less 45 seconds along, saved', await until(async () => { const d = await nationDoc(ua); return d && d.rec && d.rec.ems[ub].dt === emDt0; }, 15000));
await A.addInitScript(ub => { const t = setInterval(() => { const g = window.G; if (window.__early || !g || !g.S || !g.S.nation || !g.S.nation.ems) return; clearInterval(t); const w = !!(g.S.world || {})[ub]; g.commit(g.clone(g.S.nation)); window.__early = { host: w, dt: g.S.nation.ems[ub].dt || 0 }; }, 1); }, ub);
await A.reload(); await ready(A); await A.waitForSelector('#dp');
const early = await A.evaluate(() => window.__early);
check('a save before the region is read leaves the mission’s day running', !!early && !early.host && early.dt === emDt0, JSON.stringify([early, emDt0]));
check('and once the region is in, the day is paid when it is full', await until(async () => { await A.evaluate(ub => { if (G.S.world[ub]) G.commit(G.clone(G.S.nation)); }, ub); return await emGw() > emGw0; }, 60000), JSON.stringify([emGw0, await emGw()]));
check('the Relations tab marks the mission', await until(async () => { await dpTab(A, 'relations'); return /Outpost/.test(await text(A, '.dp-rels')); }));
await nav(B, 'diplomacy'); await dpTab(B, 'embassies');
check('the host sees the foreign mission', await until(async () => { await dpTab(B, 'embassies'); return /Foreign missions in Bramblemoor/.test(await text(B, '#dp-p-embassies')) && /Concordia/.test(await text(B, '.em-host')); }, 20000));
/* what it brings its host: goods, and the Census's place among the diplomatic capitals */
const hosts = p => p.evaluate(ub => { const E = G.EMX(); return [E.emHostOf(ub).c, E.emHostOf(ub).g, E.emHostGoods(G.S.nation)]; }, ub);
check('the outpost brings its host 0.3 goods a day', await until(async () => (await hosts(B)).join() === '1,0.3,0.3', 20000), JSON.stringify(await hosts(B)));
check('the host is the region’s diplomatic capital', await until(async () => /Bramblemoor is the diplomatic capital of .*, with 1 foreign mission\./.test(await text(B, '.em-cap')) && /#1/.test(await text(B, '.em-hosted .em-figs')), 15000), await text(B, '.em-cap'));
await B.click('[data-act="em-census"]');
check('and first in the Census’s Foreign Missions', await until(async () => /Diplomatic Capitals/.test(await text(B, '#board h2')) && /^1\s*Bramblemoor\s*1 mission/.test((await text(B, '#board .br-list li'))), 15000), await text(B, '#board .br-list li'));
await nav(B, 'diplomacy'); await dpTab(B, 'embassies');
await B.click(`.em-host [data-act="em-expel"][data-id="${ua}"]`);
check('expelling costs the host 5 goodwill, with its reason', await until(() => B.evaluate(ua => !!(G.S.nation.emx && G.S.nation.emx[ua]) && (G.S.nation.gwl || []).some(e => e.i === ua && e.d === -5 && e.w === 'You expelled their mission'), ua)));
check('the opener sees its mission expelled', await until(async () => { await dpTab(A, 'embassies'); return /Expelled|EXPELLED/.test(await text(A, '#dp-p-embassies .em-card')); }, 20000));
check('and it brings the host nothing while it is out', await until(async () => (await hosts(B)).join() === '0,0,0'), JSON.stringify(await hosts(B)));
await B.click(`.em-host [data-act="em-readmit"][data-id="${ua}"]`);
check('let back, the mission opens again', await until(async () => { await dpTab(A, 'embassies'); return /OPEN|Open/.test(await text(A, '#dp-p-embassies .em-card .chip')); }, 20000));
await shot(A, 'embassies');

// reputation: your own on the Overview, every player's on Relations and on its page, as the rules name it
const repName = id => A.evaluate(id => { const X = G.REPX(), r = X.repNation(id); return r ? X.REP_NAME[r.k] : ''; }, id);
await nav(A, 'diplomacy'); await dpTab(A, 'overview');
const myRep = await repName(ua);
check('the Overview shows your reputation', !!myRep && await until(async () => (await text(A, '#dp-p-overview .rep-card')).includes(myRep)), myRep);
const bRep = await repName(ub);
await dpTab(A, 'relations'); await A.click('[data-act="dp-relf"][data-v="all"]');
check('Relations shows each player’s reputation', !!bRep && await until(() => A.evaluate(([ub, name]) => [...document.querySelectorAll('.dp-rel')].some(li => li.querySelector(`[data-act="visit"][data-id="${ub}"]`) && [...li.querySelectorAll('.rep-chip')].some(c => c.textContent.trim() === name)), [ub, bRep])), bRep);
await A.click(`#dp-p-relations [data-act="visit"][data-id="${ub}"]`);
check('and so does its page', await until(async () => (await text(A, '.rep-visit')).includes(bRep)));

// the address opens a tab after a reload
await A.evaluate(() => { location.hash = '#diplomacy/relations'; }); await A.reload(); await ready(A); await A.waitForSelector('#dp');
check('#diplomacy/relations opens the Relations tab after a reload', await tab(A) === 'relations' && await shown(A, '.dp-rel-top'));
await A.setViewportSize({ width: 390, height: 844 }); await sleep(300);
await shot(A, 'phone');
check('on a phone the page does not scroll sideways', await A.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));

check('no page errors', !errors.length, errors.slice(0, 5).join(' | '));
await finish();
