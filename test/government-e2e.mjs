// The Government page in seven tabs (emulators): Overview with the leader's record, approval explained and the mandate;
// a parliament whose seats follow the population and the edicts; the budget beside the region with an emergency shift
// and a tax decree; what income tax does, where it came from, a spending cut, a tax ceiling, funding an edict without
// new taxes (income tax, round two);
// the laws by topic with where each came from, repeal and restore paid for from the mandate; the daily cabinet briefing
// and a quiet word with a restless minister; the private half keeps the new fields; visitors see another cabinet.
import { check, finish, sleep, until, player, open, found, nav, text, localNation, errors, clearEmulators, ready, nationDoc, regionTab } from './lib.mjs';
await clearEmulators();
const shown = (p, sel) => p.locator(sel).first().isVisible();
const tab = p => p.evaluate(() => document.getElementById('gv')?.dataset.tab || '');
const A = await player('government', { recovery: true, vp: { width: 1366, height: 900 } });
const uid = await open(A); await found(A, 'Curia Magna');
await A.waitForSelector('#ed-recovery-code', { timeout: 25000 }); await A.click('[data-ed="recovery-saved"]');

// seven tabs (Parties since 29 Nov 2026, Government Actions since 3 Dec 2026), the Overview first, one pane at a time, no old section menu
await nav(A, 'government'); await A.waitForSelector('#gv');
check('the Government page has seven tabs', JSON.stringify(await A.$$eval('.gv-tab', b => b.map(x => x.childNodes[0].textContent))) === JSON.stringify(['Overview', 'Cabinet', 'Parliament', 'Parties', 'Budget', 'Laws', 'Government Actions']));
check('it opens on the Overview, with the other panes hidden', await tab(A) === 'overview' && await shown(A, '#gv-md') && !await shown(A, '#gov-pols') && !await shown(A, '#gv-shift'));
check('no section menu or fold controls any more', !await A.$('#ux-section-select') && !await A.$('.ux-fold-toggle'));
check('four figures, the mandate full', (await A.$$('#gv-p-overview .gv-figs .fig')).length === 4 && /10 of 10/.test(await text(A, '#gv-p-overview .gv-figs .fig:nth-child(4)')));
const appr = await A.evaluate(() => Math.round(G.S.nation && (() => { const s = G.S.nation.s; return Math.max(3, Math.min(97, s.happy * 0.45 + (100 - s.corrupt) * 0.25 + s.pol * 0.1 + s.civil * 0.05 + (s.wealth - 50) * 0.15 + 10)); })()));
check('approval is explained in five parts that add up', await A.evaluate(a => { const v = [...document.querySelectorAll('.gv-apl b')].map(b => parseFloat(b.firstChild.textContent)); return v.length === 5 && Math.abs(Math.max(3, Math.min(97, v.reduce((x, y) => x + y, 0) + 2.5)) - a) <= 1; }, appr) && new RegExp(`Why approval is ${appr}%`).test(await text(A, '#gv-ap-h')));
check('the leader’s record starts with this leader', /In office since today/.test(await text(A, '.gv-rec .gv-who')) && /Portraits of past leaders/.test(await text(A, '.gv-rec')));
check('a briefing is waiting, on the Overview and on the Cabinet tab', /briefing waiting/.test(await text(A, '.gv-notes')) && !!await A.$('#gv-tab-cabinet .gv-dot'));

// the parliament: seats from the cube root of the population, every seat a dot
const seats0 = await A.evaluate(() => G.GV().seats(G.S.nation).seats);
const base0 = await A.evaluate(() => Math.round(Math.cbrt(G.S.nation.pop * 1e6)));
check('seats follow the cube root of the population, an odd number', seats0 % 2 === 1 && Math.abs(seats0 - base0) <= 1);
await A.click('#gv-tab-parliament');
check('the Parliament tab shows its pane, and the address says so', await tab(A) === 'parliament' && await A.evaluate(() => location.hash) === '#government/parliament' && await shown(A, '.gv-pl .gv-hemi'));
check('one dot per seat in the half circle, and the legend adds up', await A.$$eval('#gv-p-parliament .gv-pl .gv-hemi circle', c => c.length) === seats0 && await A.$$eval('#gv-p-parliament .gv-pl .gv-leg b', b => b.reduce((a, x) => a + Number(x.textContent.replace(/,/g, '')), 0)) === seats0);
check('the tab and the figure give the same count', (await text(A, '#gv-tab-parliament .gv-tab-n')) === String(seats0) && (await text(A, '.gv-pl .fig:first-child .fig-v')) === String(seats0));
check('a government with a majority, or a line that says it is short', /governs/.test(await text(A, '.gv-pl .gv-govl')));
// edicts change it: direct democracy shrinks it, a second chamber adds a senate, suspended elections leave one bloc
const setPol = (p, pols) => p.evaluate(pols => { const n = G.clone(G.S.nation); n.policies = Object.assign({}, n.policies, pols); for (const k of Object.keys(pols)) if (!pols[k]) delete n.policies[k]; G.commit(n); G.render(); }, pols);
await setPol(A, { directDemocracy: true, upperHouse: true });
const s1 = await A.evaluate(() => G.GV().seats(G.S.nation).seats);
check('Direct Democracy and a Second Chamber shrink the house', s1 < seats0 && Math.abs(s1 - Math.round(base0 * 0.6 * 0.9)) <= 2 && /Direct Democracy/.test(await text(A, '.gv-why')) && /Second Chamber/.test(await text(A, '.gv-why')));
check('and the Senate appears, a quarter of the size', await shown(A, '.gv-sen .gv-hemi') && /The Senate/.test(await text(A, '#gv-p-parliament .gv-th')));
await setPol(A, { directDemocracy: false, upperHouse: false, noElections: true });
check('with elections suspended one bloc holds every seat', /Loyal Friends of the/.test(await text(A, '.gv-pl .gv-leg')) && /No elections/.test(await text(A, '.gv-pl .gv-figs')) && (await A.$$('.gv-pl .gv-leg li')).length === 1);
await setPol(A, { noElections: false, proportionalRep: true });
check('proportional representation shares seats out by the vote', await A.evaluate(() => { const P = G.GV().parl(G.S.nation); return P.sys === 'pr' && P.parties.every(q => Math.abs(q.seats / P.seats * 100 - q.v) < 1.5); }));
const bigSeats = await A.evaluate(() => { const n = G.clone(G.S.nation); n.pop = 5000; return G.GV().seats(n).seats; });
check('a nation of five billion has a far larger parliament', bigSeats > 1500 && bigSeats <= 3001);
await setPol(A, { proportionalRep: false });

// party names: a name of the player's own, previewed as it is typed; the seats do not move; once a day
await A.click('#gv-tab-parties');
check('the Parties tab shows its pane, and the address says so', await tab(A) === 'parties' && await A.evaluate(() => location.hash) === '#government/parties' && await shown(A, '#pty-c-soc'));
const seatsBy = () => A.evaluate(() => G.GV().parl(G.S.nation).parties.map(q => q.k + ':' + q.seats).join(','));
const before = await seatsBy();
await A.click('[data-act="pty-edit"][data-k="soc"]'); await A.waitForSelector('#pty-form');
await A.fill('#pty-nm', 'Workers’ Front of {CAP}');
const capName = await A.evaluate(() => G.S.nation.capital);
check('the preview fills the name in as it is typed', await until(async () => (await text(A, '#pty-prev')).includes('Workers’ Front of ' + capName), 5000), await text(A, '#pty-prev'));
await A.check('#pty-form input[name="pty-c"][value="9"]', { force: true });
await A.click('#pty-form button[type="submit"]');
check('the party carries the new name, its colour and what it stands for', await until(async () => (await text(A, '#pty-c-soc .pty-n')).includes('Workers’ Front of ' + capName), 5000) && /Social democratic/.test(await text(A, '#pty-c-soc .pty-tags')) && await A.evaluate(() => G.S.nation.pty.soc.c === 9));
check('the Parliament legend uses it, says what it was, and the seats stay where they were', /Workers’ Front of/.test(await text(A, '#gv-p-parliament .gv-leg')) && /Formerly the Social Democrats/.test(await text(A, '#gv-p-parliament .gv-leg')) && await seatsBy() === before);
check('the rename is in the log for the region’s happenings', await A.evaluate(() => { const l = G.S.nation.log[0]; return l.k === 'ptyren' && l.b === 'Social Democrats' && l.fx === 'soc'; }));
await A.click('[data-act="pty-edit"][data-k="soc"]'); await A.waitForSelector('#pty-form');
await A.fill('#pty-nm', 'Bread Party'); await A.click('#pty-form button[type="submit"]');
check('a second name the same day waits until tomorrow', await until(async () => /renamed again at/.test(await text(A, '#pty-form .err')), 5000) && /Workers’ Front/.test(await text(A, '#pty-c-soc .pty-n')));
await A.click('[data-act="pty-edit-no"]');

// the address opens a tab after a reload; Statistics count the same seats. The toggles above must reach the server
// first: a reload drops a save still waiting, and the next save then meets the older server copy and replays only
// this page's actions onto it, so the policies toggled above (Second Chamber among them) vanish from "Repealed this
// week" (seen on CI: the restore below took 18 s, and the check after it failed)
const savedA = await until(async () => { const n = await localNation(A); return !!n && n._rev > 0 && !n._dirty; }, 15000);
check('the policy toggles are saved before the reload', savedA, savedA ? '' : JSON.stringify(await localNation(A))?.slice(0, 300));
await A.evaluate(() => { location.hash = '#government/laws'; }); await A.reload(); await ready(A); await A.waitForSelector('#gv');
check('#government/laws opens the Laws tab after a reload', await tab(A) === 'laws' && await shown(A, '#gov-pols'));
await A.evaluate(() => { G.S.statsTab = 'government'; }); await nav(A, 'stats');
await A.evaluate(() => document.querySelector('[data-act="st-tab"][data-k="government"]')?.click()); await sleep(300);
const seatsNow = await A.evaluate(() => G.GV().seats(G.S.nation).seats);
check('the Statistics page counts the same seats', new RegExp(`Parliament: ${seatsNow.toLocaleString('en-US')} seats`).test(await A.evaluate(() => document.body.innerText)));

// laws: an edict enacts a policy, which the Laws tab files under its topic with the edict's name
const pick = await A.evaluate(() => {
  const n = G.S.nation, I = G.NB.ISSUE_BY_ID;
  for (const id of Object.keys(I)) { const is = I[id]; if (!is || !Array.isArray(is.o) || is.req || id.startsWith('fd-') || id.startsWith('ws-')) continue; for (let o = 0; o < is.o.length; o++) { const p = is.o[o] && is.o[o].e && is.o[o].e.p; if (!p) continue; const ks = Object.keys(p).filter(k => p[k] && !n.policies[k]); if (ks.length && Object.keys(p).every(k => p[k])) return { id, o, k: ks[0], c: is.c }; } }
  return null;
});
check('an edict that enacts a policy exists', !!pick);
const e0 = await A.evaluate(() => G.GV().ldr(G.S.nation).e);
await A.evaluate(({ id, o }) => { const n = G.clone(G.S.nation); n.inbox.push({ id, at: Date.now() }); G.commit(n); G.answer(id, o); }, pick);
await nav(A, 'government'); await A.click('#gv-tab-laws');
const card = `#pol-${pick.k}`;
check('the new policy is in force, on the Laws tab', await shown(A, card));
check('and it says which edict enacted it', /Enacted by the edict “.+”/.test(await text(A, card + ' .gv-src')));
check('under the topic of the edicts that enact it', await A.evaluate(([sel, k]) => { const h = document.querySelector(sel).closest('.pols').previousElementSibling; return h && h.classList.contains('gv-th'); }, [card, pick.k]));
check('the count of policies in force', new RegExp(`^${await A.evaluate(() => Object.keys(G.S.nation.policies).length)} of \\d+ policies in force`).test(await text(A, '.gv-count')));
check('the leader’s record counts the edict', await A.evaluate(() => G.S.nation.ldr && G.S.nation.ldr.e) === e0 + 1);

// repeal it by decree: 3 mandate, then it waits under "Repealed this week" and can be restored for 4
await A.click(`[data-act="pol-repeal-ask"][data-k="${pick.k}"]`);
check('the confirmation names the cost', /costs 3 mandate/.test(await text(A, '.pol-conf')));
await A.click(`[data-act="pol-repeal"][data-k="${pick.k}"]`);
check('repealed: the mandate falls by 3', await until(async () => !(await localNation(A)).policies[pick.k]) && Math.abs((await A.evaluate(() => G.GV().md(G.S.nation))) - 7) < 0.05);
check('and it is listed as repealed this week, with a restore for 4', /Repealed by decree/.test(await text(A, '#gv-recent')) && /Restore… 4/.test(await text(A, `#gv-recent [data-act="gv-restore-ask"][data-k="${pick.k}"]`)));
check('the tutorial’s repeal mark is still set', await A.evaluate(() => G.S.nation.rpAt > 0));
await A.click(`[data-act="gv-restore-ask"][data-k="${pick.k}"]`); await A.click(`[data-act="gv-restore"][data-k="${pick.k}"]`);
check('restored by decree: back in force, the mandate down to 3', await until(async () => !!(await localNation(A)).policies[pick.k]) && Math.abs((await A.evaluate(() => G.GV().md(G.S.nation))) - 3) < 0.05);
check('the card now says it came back by decree', /Restored by decree/.test(await text(A, card + ' .gv-src')) && !await A.$(`#gv-recent [data-k="${pick.k}"]`));
check('policies that went another way are listed too (the toggles above)', /Second Chamber/.test(await text(A, '#gv-recent')) && /Repealed|Ended/.test(await text(A, '#gv-recent')));
check('two decrees on the leader’s record', await A.evaluate(() => G.S.nation.ldr.d) === 2);
check('the region hears of the restoration', await A.evaluate(() => G.S.nation.log.some(l => l.k === 'restore')));
check('with 3 left a repeal is still possible, but not twice', await A.evaluate(k => { const b = document.querySelector('[data-act="pol-repeal-ask"]'); return !!b && !b.disabled; }, pick.k));

// the budget: a region median on each bar, then an emergency shift for 3 mandate
await A.click('#gv-tab-budget');
check('the Budget tab shows each department beside the region median', await tab(A) === 'budget' && (await A.$$('#gv-bud .gv-med')).length === 12);
/* a department at its cap (the largest may hold at most about 45%) is refused: nothing moves, and no mandate is spent
   (the decree once took the five points from the giver anyway, spread them over every department, and charged in full) */
const md0 = await A.evaluate(() => G.GV().md(G.S.nation));
const budget0 = await A.evaluate(() => { const n = G.clone(G.S.nation), b0 = { ...n.budget }, rest = Object.keys(b0).filter(k => k !== 'health').reduce((a, k) => a + b0[k], 0);
  n.budget = { ...b0, health: Math.round(rest * 0.82 * 10) / 10 }; G.commit(n); G.render(); return b0; });
await A.selectOption('#gv-from', 'defence'); await A.selectOption('#gv-to', 'health');
check('a department at its cap is refused before any mandate is spent', /Healthcare is at its cap/.test(await text(A, '.gv-shift-pv')) && await A.$eval('[data-act="gv-shift"]', b => b.disabled)
  && (await A.evaluate(() => G.GV().md(G.S.nation))) >= md0 - 1e-9, await text(A, '.gv-shift-pv'));
await A.evaluate(b0 => { const n = G.clone(G.S.nation); n.budget = b0; G.commit(n); G.render(); }, budget0);
await A.selectOption('#gv-from', 'defence'); await A.selectOption('#gv-to', 'health');
check('the choice survives the redraw and previews the shift', await A.$eval('#gv-from', s => s.value) === 'defence' && /Defence .* → .*; Healthcare .* → /.test(await text(A, '.gv-shift-pv')) && /Public Health \+1, Militarism −1/.test(await text(A, '.gv-shift-pv')));
const b0 = await A.evaluate(() => { const n = G.S.nation, t = Object.values(n.budget).reduce((a, b) => a + b, 0); return { d: n.budget.defence / t * 100, h: n.budget.health / t * 100 }; });
await A.click('[data-act="gv-shift"]');
const b1 = await A.evaluate(() => { const n = G.S.nation, t = Object.values(n.budget).reduce((a, b) => a + b, 0); return { d: n.budget.defence / t * 100, h: n.budget.health / t * 100 }; });
check('five points move from defence to healthcare', b1.d < b0.d - 3 && b1.h > b0.h + 3 && /By decree, Defence gives 5 points/.test(await text(A, '#gv-shift .war-msg')));
check('the mandate is spent, and the button now waits', (await A.evaluate(() => G.GV().md(G.S.nation))) < 0.05 && await A.$eval('[data-act="gv-shift"]', b => b.disabled) && /Enough in/.test(await text(A, '#gv-shift')));
await A.click('#gv-tab-laws');
check('and a repeal must wait too', await A.$eval('[data-act="pol-repeal-ask"]', b => b.disabled) && /enough for a repeal in/.test(await text(A, '.pol-intro')));

// the cabinet: today's briefing, answered once; a quiet word for a restless minister
await A.click('#gv-tab-cabinet');
const st = await A.evaluate(() => G.GV().brief(G.S.nation, Date.now()));
check('today’s briefing comes from one minister with two answers', await shown(A, '#gv-brief') && (await A.$$('[data-act="gv-brief"]')).length === st.it.o.length && st.it.o.length >= 2);
check('every answer lists its pros and cons', (await A.$$('#gv-brief .gv-bf-c')).length === st.it.o.length && (await A.$$('#gv-brief .gv-bf-pro')).length === st.it.o.length && (await A.$$('#gv-brief .gv-bf-con')).length === st.it.o.length);
// an answer the stockpile can pay (every briefing keeps one without a cost)
await A.click('[data-act="gv-brief"]:not([disabled])');
check('answered: the briefing is settled for today and says what changed', await until(async () => !!(await localNation(A)).brf) && /settled/.test(await text(A, '#gv-brief')) && !await A.$('[data-act="gv-brief"]'));
check('and the dot on the tab is gone', !await A.$('#gv-tab-cabinet .gv-dot') || await A.evaluate(() => Object.values(G.S.nation.cab).some(m => m.lo < 20)));
const pf = await A.evaluate(() => { const n = G.clone(G.S.nation), k = Object.keys(n.cab).find(p => !n.cab[p].tr.includes('loyal') && !n.cab[p].tr.includes('honest')); n.cab[k].lo = 30; n.mdt = { v: 10, t: Date.now() }; G.commit(n); G.render(); return k; });
await A.evaluate(pf => { document.getElementById('cv-tog-' + pf)?.click(); }, pf);
check('a restless minister can be reassured, for 2 mandate', /Reassure\s*2/.test(await text(A, `.gv-calm[data-pf="${pf}"]`)));
await A.click(`.gv-calm[data-pf="${pf}"]`);
check('loyalty +15, the mandate −2', await A.evaluate(pf => G.S.nation.cab[pf].lo, pf) === 45 && Math.abs((await A.evaluate(() => G.GV().md(G.S.nation))) - 8) < 0.05 && /quiet word/.test(await text(A, '.cv-cab>.war-msg')));

// the tax decree: below 40% a cut takes three points, every 3 days; a rise three, once a week; 3 mandate (with a Finance
// Minister who neither helps nor hinders: skill 3, loyalty 50); every department moves by the same part
await A.evaluate(() => { const n = G.clone(G.S.nation); n.s.tax = 36; n.cab.fin.sk = 3; n.cab.fin.lo = 50; n.cab.fin.tr = []; G.commit(n); G.render(); });
await A.click('#gv-tab-budget');
const tx = () => text(A, '#gv-tax');
check('the tax decree previews both ways', await shown(A, '#gv-tax') && /Tax cut from 36\.0% to 33\.0%/.test(await tx()) && /Tax rise from 36\.0% to 39\.0%/.test(await tx()), await tx());
check('every department moves by the same part, with the side effects named', /every department −8\.3%/.test(await tx()) && /every department \+8\.3%/.test(await tx()) && /Economic Freedom \+1, Income Equality −1/.test(await tx()) && /Income Equality \+1, Economic Freedom −1, Happiness −1/.test(await tx()), await tx());
const txBtns = await A.$$eval('[data-act="gv-tax"]', b => b.map(x => [x.disabled, x.textContent.replace(/\s+/g, ' ').trim()]));
check('both buttons ready, for 3 mandate', JSON.stringify(txBtns) === JSON.stringify([[false, 'Cut by decree 3'], [false, 'Raise by decree 3']]), JSON.stringify(txBtns) + ' mandate ' + await A.evaluate(() => G.GV().md(G.S.nation)));
check('the Finance Minister’s line says what they do for tax decrees', /Finance Minister .+ \(skill 3 of 5, loyalty 50\): no help with tax decrees\./.test(await text(A, '.tx-fin')), await text(A, '.tx-fin'));
const shares0 = await A.evaluate(() => JSON.stringify(G.S.nation.budget));
await A.click('[data-act="gv-tax"][data-v="-1"]');
check('a cut: income tax 36% → 33%, the shares untouched, 3 mandate spent', await A.evaluate(() => Math.abs(G.S.nation.s.tax - 33) < 0.01) && await A.evaluate(() => JSON.stringify(G.S.nation.budget)) === shares0
  && Math.abs((await A.evaluate(() => G.GV().md(G.S.nation))) - 5) < 0.05 && /By decree, income tax is cut from 36\.0% to 33\.0%\. Every department gets 8\.3% less\./.test(await text(A, '#gv-tax .war-msg')), await tx());
check('in the record as a decree, for the paper and the happenings', await A.evaluate(() => { const l = G.S.nation.log[0]; return l.k === 'tax' && l.a === 'cut' && l.b === '33' && l.fx === '3' && Array.isArray(G.S.nation.txd) && G.S.nation.txd[1] === -1 && G.S.nation.txk && G.S.nation.txk.c > 0; }));
check('the next cut waits 3 days; a rise does not wait for it', (await A.$$eval('[data-act="gv-tax"]', b => b.map(x => x.disabled))).join() === 'true,false' && /One tax cut every 3 days while income tax is 50% or less: the next in 2 days/.test(await tx()), await tx());
check('the mandate card lists it, on the Budget tab', await A.evaluate(() => [...document.querySelectorAll('.gv-md-c li')].some(li => /Cut or raise income tax/.test(li.textContent) && /Budget/.test(li.textContent) && /3$/.test(li.textContent.trim()))));

// what is saved: the new fields stay in the private half
await A.evaluate(() => G.PG.saveSoon());
check('mandate, briefing, origins and the record are saved privately', await until(async () => { const d = await nationDoc(uid); return d && d.rec.mdt && d.rec.brf && d.rec.pso && d.rec.ldr && d.rec.aph && d.rec.txd && !('mdt' in d.shared) && !('brf' in d.shared) && !('pso' in d.shared) && !('txd' in d.shared); }, 15000));
await A.reload(); await ready(A); await A.waitForSelector('.layout');
check('and survive a reload', await A.evaluate(() => { const n = G.S.nation; return !!(n.mdt && n.brf && n.ldr && n.ldr.d === 4 && n.aph.length >= 1 && n.txd && n.txd[1] === -1); }));

// income tax, round two (29 Nov 2026): what tax does, where it came from, a spending cut, a ceiling, an edict's tax
// mark and funding it without new taxes, the Finance Minister, the lines, the links
await nav(A, 'government'); await A.click('#gv-tab-budget');
const txw = () => text(A, '#gv-txw');
check('the Budget tab opens with what income tax does', await shown(A, '#gv-txw') && /What your income tax does/.test(await txw()) && /33\.0%/.test(await txw()), await txw());
check('a gauge with the lines, the rate marked on it', await A.$$eval('.tx-g-m', m => m.map(x => x.textContent).join()) === '20,35,45,50,70' && /33%/.test(await text(A, '.tx-g-you')));
check('what it does at 33%: growth not slowed, migrants not put off, services funded, the mandate faster',
  (await A.$$('.tx-e')).length === 8 && /Population growth\s*not slowed/.test(await txw()) && /Migrants\s*not put off/.test(await txw()) && /Public services\s*fully funded/.test(await txw())
  && /Mandate\s*refills 25% faster/.test(await txw()) && /Happiness, approval, income and output\s*not affected/.test(await txw()), await txw());
/* the policy edict answered above may have moved tax too: it is listed under Edicts, by name; setting the rate by hand
   here is not an edict, so it falls under everything else */
check('the ledger lists the decree', /Tax decrees \(1\)\s*−3\.0/.test(await text(A, '#gv-txl')) && /→ 33\.0%/.test(await text(A, '#gv-txl')), await text(A, '#gv-txl'));

// a spending cut: five points of the budget from defence, and income tax by the same part
await A.evaluate(() => { const n = G.clone(G.S.nation); n.mdt = { v: 10, t: Date.now() }; G.commit(n); G.render(); });
await A.selectOption('#gv-txs-k', 'defence');
check('the spending cut previews the department and the tax', /Defence .*% → .*% of the budget; income tax 33\.0% → 3[12]\.\d%/.test(await text(A, '#gv-txs .gv-shift-pv')) && /Militarism −1/.test(await text(A, '#gv-txs .gv-shift-pv')), await text(A, '#gv-txs .gv-shift-pv'));
const spend0 = await A.evaluate(() => { const n = G.S.nation, t = Object.values(n.budget).reduce((a, b) => a + b, 0); return { tax: n.s.tax, health: n.s.tax * n.budget.health / t }; });
await A.click('[data-act="gv-txs"]');
const spend1 = await A.evaluate(() => { const n = G.S.nation, t = Object.values(n.budget).reduce((a, b) => a + b, 0); return { tax: n.s.tax, health: n.s.tax * n.budget.health / t, log: n.log[0] }; });
/* five points of the budget, or all Defence has left (the emergency shift above took five from it) */
const cutPts = parseFloat(String(spend1.log && spend1.log.fx));
check('tax falls by the points’ part, and Healthcare keeps its money', cutPts > 0 && cutPts <= 5 && Math.abs(spend1.tax - spend0.tax * (1 - cutPts / 100)) < 0.02 && Math.abs(spend1.health - spend0.health) < 0.01 && spend1.log.k === 'tax' && spend1.log.a === 'scut' && /\|defence$/.test(spend1.log.fx), JSON.stringify([spend0, spend1]));
check('the ledger lists the spending cut', /Spending cuts \(1\)/.test(await text(A, '#gv-txl')), await text(A, '#gv-txl'));

// the ceiling: 30%, for 3 mandate; it holds back an edict's rise
await A.selectOption('#gv-txc-v', '30'); await A.click('[data-act="gv-txc"]');
check('a 30% ceiling is in force', await A.evaluate(() => G.S.nation.txc && G.S.nation.txc.v === 30) && /In force: 30%/.test(await text(A, '#gv-txc')) && /may not rise above 30%/.test(await text(A, '#gv-txc .war-msg')), await text(A, '#gv-txc'));
const rise = await A.evaluate(() => { const I = G.NB.ISSUE_BY_ID; for (const id of Object.keys(I)) { const is = I[id]; if (!is || !Array.isArray(is.o) || is.req || is.crs || id.startsWith('fd-') || id.startsWith('ws-')) continue; const o = is.o.findIndex(x => x && x.e && x.e.tax >= 2 && !x.g && !x.e.p); if (o >= 0) return { id, o }; } return null; });
check('an edict that raises tax exists', !!rise);
const openRise = async () => { await nav(A, 'issues'); await A.evaluate(({ id }) => { const n = G.clone(G.S.nation); if (!n.inbox.some(x => x.id === id)) n.inbox.push({ id, at: Date.now() }); G.commit(n); G.S.result = null; G.S.openIssue = id; G.render(); }, rise); await A.waitForSelector('.paper.edict .opts'); };
await A.evaluate(() => { const n = G.clone(G.S.nation); n.s.tax = 29.5; G.commit(n); });
await openRise();
check('its motion is marked as raising tax', /Tax ▲/.test(await text(A, `.opts>.opt:nth-child(${rise.o + 1}) .tx-mk`)), await text(A, `.opts>.opt:nth-child(${rise.o + 1})`));
await A.evaluate(({ id, o }) => G.answer(id, o), rise);
check('the ceiling holds it at 30%', await A.evaluate(() => Math.abs(G.S.nation.s.tax - 30) < 0.01), String(await A.evaluate(() => G.S.nation.s.tax)));
await nav(A, 'government'); await A.click('#gv-tab-budget');
check('and the ledger says how much it kept out', /kept out by your ceiling/.test(await text(A, '#gv-txl')), await text(A, '#gv-txl'));

// lifted (free), a motion that raises tax can be funded without new taxes, for 1 mandate
await A.click('[data-act="gv-txc-off"]');
check('the ceiling is lifted, at no cost', await A.evaluate(() => !(G.S.nation.txc && G.S.nation.txc.v)) && /lifted/.test(await text(A, '#gv-txc .war-msg')));
await A.evaluate(() => { const n = G.clone(G.S.nation); n.mdt = { v: 10, t: Date.now() }; G.commit(n); });
await openRise();
await A.click(`[data-act="tx-free"][data-o="${rise.o}"]`);
check('the motion offers to fund it without new taxes, and the choice shows', await A.$eval(`[data-act="tx-free"][data-o="${rise.o}"]`, b => b.getAttribute('aria-pressed')) === 'true' && /Fund it without new taxes\s*1/.test(await text(A, `[data-act="tx-free"][data-o="${rise.o}"]`)));
const free0 = await A.evaluate(() => ({ tax: G.S.nation.s.tax, md: G.GV().md(G.S.nation) }));
await A.evaluate(({ id, o }) => G.answer(id, o), rise);
const free1 = await A.evaluate(() => ({ tax: G.S.nation.s.tax, md: G.GV().md(G.S.nation), txb: G.S.nation.txb }));
check('funded: tax stays, 1 mandate spent, public debt rises instead', Math.abs(free1.tax - free0.tax) < 0.01 && Math.abs(free0.md - free1.md - 1) < 0.05 && Array.isArray(free1.txb) && free1.txb[0] > 0, JSON.stringify([free0, free1]));
check('and the result page says so', /Funded without new taxes: income tax stayed where it was/.test(await text(A, 'main')), await text(A, 'main'));

// a skilled, loyal Finance Minister: cuts a point further, decrees a mandate cheaper
await A.evaluate(() => { const n = G.clone(G.S.nation); n.cab.fin.sk = 4; n.cab.fin.lo = 70; n.s.tax = 62; n.txk = {}; delete n.txd; G.commit(n); G.S.result = null; G.render(); });
await nav(A, 'government'); await A.click('#gv-tab-budget');
check('with a skilled, loyal Finance Minister a cut from 62% takes 9 points, for 2 mandate', /Tax cut from 62\.0% to 53\.0%/.test(await tx()) && /Cut by decree\s*2/.test(await text(A, '[data-act="gv-tax"][data-v="-1"]'))
  && /tax cuts by decree go 1 point further and tax decrees cost 1 mandate less/.test(await text(A, '.tx-fin')), await tx());

// the lines: passing 70% goes in the record, for the bell; above 50% a cut never waits
await A.evaluate(() => { const n = G.clone(G.S.nation); n.s.tax = 80; G.commit(n); G.render(); });
check('passing 70% is noted in the record, for the bell', await until(() => A.evaluate(() => G.S.nation.log.some(l => l.k === 'txline' && l.a === '70' && l.b === 'up')), 5000));
await A.click('[data-act="gv-tax"][data-v="-1"]');
check('above 50% the next cut is ready at once', await A.evaluate(() => Math.abs(G.S.nation.s.tax - 71) < 0.05) && /Tax cut from 71\.0% to 62\.0%/.test(await tx()) && !await A.$eval('[data-act="gv-tax"][data-v="-1"]', b => b.disabled), await tx());

// the links: the Overview's figure, and How to play
await A.click('#gv-tab-overview');
await A.click('#gv-p-overview .gv-figs [data-dl="tax"]');
check('the Overview’s tax figure opens what it does', await until(async () => await tab(A) === 'budget' && await shown(A, '#gv-txw'), 5000));
await A.click('#gv-txw [data-dl="sel:help:#hh-tax"]');
check('and How to play has a section on income tax', await until(() => shown(A, '#hh-tax'), 8000) && /Income tax/.test(await text(A, '#hh-tax')));
await A.evaluate(() => G.PG.saveSoon());
check('the ledger, the ceiling’s week, the clocks, the debt and the line are saved privately', await until(async () => { const d = await nationDoc(uid); return d && d.rec.txl && d.rec.txc && d.rec.txk && d.rec.txb && Number.isInteger(d.rec.txn) && !['txl', 'txc', 'txk', 'txb', 'txn'].some(k => k in d.shared); }, 15000));

// visitors see another nation's cabinet: offices and names, never loyalty
await nav(A, 'region'); await regionTab(A); await A.click('.tbl [data-act="visit"]'); await A.waitForSelector('.gv-pub');
check('another nation’s page shows its cabinet', (await A.$$('.gv-pub-l li')).length === 8 && /Head of government/.test(await text(A, '.gv-pub')) && /Finance Minister/.test(await text(A, '.gv-pub')));
check('without loyalty or skill', !/Devoted|Steady|Restless|Plotting|Skill/.test(await text(A, '.gv-pub-l')));

// a phone: the tabs scroll sideways, the page does not
await A.setViewportSize({ width: 390, height: 844 }); await nav(A, 'government'); await A.click('#gv-tab-overview').catch(() => {});
check('on a phone the page never scrolls sideways', await A.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
/* read in one step, and again if the page was redrawn: $eval finds the strip and reads it in two, and a strip replaced
   in between reads as no style at all */
check('and the tabs keep to one row', await until(() => A.evaluate(() => { const e = document.querySelector('#gv-tab-overview')?.closest('.gv-tabs'); return !!e && getComputedStyle(e).flexWrap === 'nowrap'; }), 5000));
// arrow keys move between tabs
await A.focus('#gv-tab-overview'); await A.keyboard.press('ArrowRight');
check('arrow keys move along the tabs', await tab(A) === 'cabinet' && await A.evaluate(() => document.activeElement.id) === 'gv-tab-cabinet');
check('no page errors', !errors.length, errors.join('\n'));
await finish();
