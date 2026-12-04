// The Community Board: every region's board under Other, the player's own first and open, the rest collapsed;
// Registered Nations open topics and reply anywhere; posts show the author's flag, name, online state and badges;
// staff pin, lock, hide and delete from inside the board, and guests read only.
import { player, open, ready, found, register, until, check, finish, setClaims, text, clearEmulators, sleep, clickPast, FS_HOST, PROJECT, OUT } from './lib.mjs';
await clearEmulators();
const A = await player('admin'), B = await player('player'), C = await player('reader'), G = await player('guest');
const uidA = await open(A); await found(A, 'Adminland');
const uidB = await open(B); await found(B, 'Playerland');
const uidC = await open(C); await found(C, 'Readerland');
await open(G); await found(G, 'Guestland');
await register(A); await register(B); await register(C);
await setClaims(uidA, { admin: true }); await A.reload(); await ready(A);
// B bought the Founder's Package (only the shop's server writes this)
await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/shop/${uidB}`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' },
  body: JSON.stringify({ fields: { owns: { mapValue: { fields: { founder: { integerValue: String(Date.now()) } } } } } }) });
const go = (p, v) => p.evaluate(v => document.querySelector(`.nav [data-v="${v}"]`).click(), v);

// the page: under News and people; the latest of every board, then the player's own region, highlighted and open; the
// other boards with topics collapsed, and the empty ones behind a picker
check('the Community Board sits under News and people', /Community Board/.test(await text(B, '.side .nav-grp[data-g="news"] .nav-g')));
await go(B, 'community');
await B.waitForSelector('.cb-reg');
const regs = await B.$$eval('.cb-reg:not([data-reg="chancery"]):not([data-reg="latest"]):not([data-reg="general"])', l => l.map(s => ({ reg: s.dataset.reg, mine: s.classList.contains('mine'), open: s.querySelector('.cb-reg-tg').getAttribute('aria-expanded') === 'true' })));
const home = await B.evaluate(() => G.S.nation.reg);
check('Latest on every board comes first', await B.$eval('.cb-reg', s => s.dataset.reg) === 'latest');
check('then the own region, highlighted and open', regs[0].reg === home && regs[0].mine && regs[0].open, JSON.stringify(regs[0]));
check('any other board with topics is collapsed', regs.slice(1).every(r => !r.mine && !r.open), JSON.stringify(regs));
// General discussion (2026-11-29): one board that is no region's, right under the own region and open to begin with
const order = await B.$$eval('.cb-regs > .cb-reg', l => l.map(s => s.dataset.reg));
check('General discussion comes right after the own region', order[0] === home && order[1] === 'general', JSON.stringify(order));
check('it is open to begin with, says what it is for and that it is every region’s', await until(async () => await B.$eval('[data-act="cb-tg"][data-reg="general"]', b => b.getAttribute('aria-expanded')) === 'true'
  && /every region/i.test(await text(B, '.cb-reg[data-reg="general"] .cb-reg-h')) && /belongs to all of Edictum/.test(await text(B, '.cb-reg[data-reg="general"]'))));
const empties = await B.$$eval('#cb-goreg option', l => l.map(o => o.value));
check('the boards with no topics wait behind a picker', empties.length > 3 && !empties.includes(home), empties.length);
check('General discussion is not in the picker of empty regions', !empties.includes('general'));
// a board with no player's topics: empty, or holding only the debate the Assembly opened for its resolution at the vote
check('an empty board says so, or holds only the Assembly’s debate', await until(async () => { const t = await text(B, '.cb-reg.mine'); return /No topics yet/.test(t) || ((await B.$$('.cb-reg.mine .cb-row-m')).length === 1 && /Resolution No\. \d+/.test(t)); }));

// B opens a topic on another region's board
const far = empties[0];
await B.click('.cb-start [data-act="cb-new"]');
await B.selectOption('#cb-f-reg', far); await B.selectOption('#cb-f-tg', 'trade');
await B.fill('#cb-f-ti', 'Grain for steel'); await B.fill('#cb-f-x', 'Who sells steel?\nWe pay in grain.');
await clickPast(B, '#cb-nf button[type="submit"]');
check('posting opens the new topic', await until(async () => /Grain for steel/.test(await text(B, '.cb-post .cb-ti'))));
const au = await text(B, '.cb-post .cb-au');
check('the author column shows the flag, name, online state and the Founder badge', await B.$('.cb-post .cb-au .nw-fl svg') && /Playerland/.test(au) && /Online/.test(au) && /Founder/.test(au), au);
check('line breaks survive', await B.$eval('.cb-post .cb-x', e => e.innerHTML.includes('<br>')));
check('the topic has its own link', /^#community\/[a-z]+\/[A-Za-z0-9]{20}$/.test(await B.evaluate(() => location.hash)));
/* Every toast shown is kept (window.__cbToasts), so the pacing notice counts even if it came and went between two
   looks, and a toast that is not it is closed so the queue moves on. If after six seconds the notice has not come and
   the reply is still in its box, Post is pressed once more, still well inside the 30-second gap
   (CI, 4 Dec 2026: no notice in 30 s, once in 40 runs) */
await B.evaluate(() => { window.__cbToasts = []; clearInterval(window.__cbToastT); window.__cbToastT = setInterval(() => { const el = document.getElementById('toast'), t = el && !el.hidden ? el.textContent.trim() : ''; if (t && window.__cbToasts[window.__cbToasts.length - 1] !== t) window.__cbToasts.push(t); }, 80); });
const PACED = /Slow down a little\. You can post again in \d+ seconds/, said = () => B.evaluate(() => window.__cbToasts.join(' | '));
const reply = async () => { await B.fill('#cb-r-x', 'And iron, too.'); await clickPast(B, '#cb-rf button[type="submit"]');
  // a toast under the pointer stays until the pointer leaves it, and the next one waits behind it: move it off
  await B.mouse.move(2, 2); };
await B.waitForSelector('#cb-r-x'); await reply();
const sent = Date.now();let again = 0;
const paced = await until(async () => {
  if (PACED.test(await said())) return true;
  await B.evaluate(re => { const el = document.getElementById('toast'); if (el && !el.hidden && !new RegExp(re).test(el.textContent)) el.querySelector('.toast-x')?.click(); }, PACED.source);
  if (!again && Date.now() - sent > 6000 && (await B.inputValue('#cb-r-x').catch(() => '')).trim()) { again = 1; await reply(); }
  return false;
}, 30000);
check('posting again at once is paced, and says when it can', paced, { toasts: await said(), again, box: await B.inputValue('#cb-r-x').catch(e => e.message) });
await B.evaluate(() => clearInterval(window.__cbToastT));

// C, from their own region, finds it on the other board and replies
await go(C, 'community'); await C.waitForSelector('.cb-reg');
await C.click(`[data-act="cb-tg"][data-reg="${far}"]`);
check('opening a collapsed board lists its topics', await until(async () => /Grain for steel/.test(await text(C, `.cb-reg[data-reg="${far}"]`))));
check('the collapsed header counts its topics', /1 topic/.test(await text(C, `.cb-reg[data-reg="${far}"] .cb-reg-c`)));
await C.click(`.cb-reg[data-reg="${far}"] [data-act="cb-topic"]`);
await C.waitForSelector('#cb-r-x');
// C mentions B: typing @ offers the nations on the board, Enter picks one
await C.fill('#cb-r-x', 'Steel for sale, ten tons. '); await C.focus('#cb-r-x'); await C.keyboard.type('@Play');
check('typing @ offers matching nations', await until(async () => /@Playerland/.test(await text(C, '#cb-mn'))));
// a reply or the topic arriving redraws the page at any moment; the list must outlive it, or Enter breaks the line instead
await C.evaluate(() => G.render()); await sleep(150);
check('a redraw keeps the list open on the box, still focused', /@Playerland/.test(await text(C, '#cb-mn')) && await C.evaluate(() => document.activeElement && document.activeElement.id === 'cb-r-x'));
await C.keyboard.press('Enter');
const afterPick = await C.evaluate(() => ({ v: document.getElementById('cb-r-x').value, list: !!document.getElementById('cb-mn'), at: document.activeElement && document.activeElement.id }));
check('picking one writes the full name', /ten tons\. @Playerland $/.test(afterPick.v) && !afterPick.list, JSON.stringify(afterPick));
await C.keyboard.type('interested?'); await clickPast(C, '#cb-rf button[type="submit"]');
check('the reply appears for everyone', await until(async () => /ten tons/.test(await text(B, '.cb-reps'))));
check('the mention is marked in the post', await until(async () => /@Playerland/.test(await text(B, '.cb-reps .cb-at.me'))));
await B.evaluate(() => document.querySelector('.bell').click());
check('the mentioned player gets a notice in the bell', await until(async () => /Readerland mentioned you in a reply to “Grain for steel”/.test(await B.evaluate(() => [...document.querySelectorAll('.nt-item')].map(e => e.textContent).join(' | ')))));
await B.evaluate(() => document.querySelector('.bell').click());
check('B, who did not write it, may report it but not edit it', await until(async () => !!(await B.$('.cb-reps [data-act="cb-rep"]')) && !(await B.$('.cb-reps [data-act="cb-edit"]'))));

// the author edits their own reply
await C.click('.cb-reps [data-act="cb-edit"]'); await C.fill('#cb-e-x', 'Steel for sale, twelve tons.'); await clickPast(C, '#cb-ef button[type="submit"]');
check('an edit shows, marked as edited', await until(async () => /twelve tons/.test(await text(B, '.cb-reps')) && /edited/.test(await text(B, '.cb-reps .cb-when'))));

// players see no staff controls; the admin sees them inside the board
check('players see no moderation controls', !(await B.$('.cb-modbar')) && !(await C.$('.cb-modbar')));
await A.goto(await B.evaluate(() => location.href)); await ready(A);
check('the admin opens the shared link and sees staff controls on the topic and the reply', await until(async () => (await A.$$('.cb-modbar')).length === 2));
await A.click('.cb-post:not(.cb-reps .cb-post) [data-act="cb-mod"][data-v="lock"]');
check('a locked topic takes no more replies', await until(async () => /locked/.test(await text(C, '.main')) && !(await C.$('#cb-rf'))));
await A.click('.cb-reps [data-act="cb-mod"][data-v="hide"]');
check('a hidden reply disappears for players', await until(async () => !/twelve tons/.test(await text(B, '.main'))));
check('the admin still sees it, marked hidden, and can read what it said', await until(async () => /Hidden by staff/.test(await text(A, '.cb-reps'))) && (await A.click('.cb-reps [data-act="cb-was"]'), await until(async () => /twelve tons/.test(await text(A, '.cb-was')))));
await A.click('.cb-post:not(.cb-reps .cb-post) [data-act="cb-mod"][data-v="pin"]');
await A.click('[data-act="cb-back"]');
if (await A.$eval(`.cb-reg[data-reg="${far}"] .cb-reg-tg`, b => b.getAttribute('aria-expanded')) !== 'true') await A.click(`[data-act="cb-tg"][data-reg="${far}"]`);
check('a pinned topic is marked on the board', await until(async () => /Pinned/.test(await text(A, `.cb-reg[data-reg="${far}"]`))));

// a guest reads but cannot post
await go(G, 'community'); await G.waitForSelector('.cb-reg');
await G.click('.cb-start [data-act="cb-new"]');
check('a guest is told to link a sign-in to post', await until(async () => /Creating community topics|Registered|Link/i.test(await text(G, '.cb-start, .info'))));

// B deletes the topic, and its replies go with it
await B.waitForSelector('[data-act="cb-own-del"]'); await B.click('.cb-post [data-act="cb-own-del"]'); await B.click('[data-act="cb-del-yes"]');
check('the author deletes their topic', await until(async () => /deleted/i.test(await text(B, '.toast, .main')) || !(await B.$('.cb-post'))));
await sleep(500);
await C.click('[data-act="cb-back"]');
check('the board counts are back to nothing', await until(async () => /0 topics/.test(await text(C, `.cb-reg[data-reg="${far}"] .cb-reg-c`))));

// the admin portal's Community boards page: one topic on every open board, signed as the Edictum team
await A.click('.side-who .adm-pill'); await A.click('.adm-nav [data-v="admin-board"]');
await A.waitForSelector('#cba-f');
const picked = await A.$$eval('[name="cba-reg"]', l => l.filter(i => i.checked).map(i => i.value));
check('every open region and General discussion are chosen to begin with', picked.includes(home) && picked.includes(far) && picked.includes('general') && picked.length >= 3, picked.join());
check('players never see the portal page', !(await B.$('.adm-nav [data-v="admin-board"]')));
await A.click('[data-act="cba-pick"][data-v="none"]');
check('choosing no board leaves nothing to post', await A.$eval('#cba-go', b => b.disabled && /Choose a board/.test(b.textContent)));
await A.check(`#cba-r-${home}`); await A.check(`#cba-r-${far}`);
check('the button counts the boards', /Post on 2 boards/.test(await text(A, '#cba-go')));
await A.fill('#cba-nm', 'Pascal'); await A.fill('#cba-rl', 'Lead developer');
await A.fill('#cba-ti', 'Welcome to the boards'); await A.fill('#cba-x', 'Say hello to your neighbours.\nBe kind.');
await A.click('#cba-go');
check('posting asks first, naming the boards and the signature', await until(async () => /Welcome to the boards.*2 boards.*Pascal.*pinned/.test(await text(A, '#cba-ask'))));
await A.click('#cba-yes');
check('it reports a link for each board', await until(async () => (await A.$$('.cba-done [data-act="cba-open"]')).length === 2));
check('the team’s topics are listed below the form', await until(async () => (await A.$$('.tbl-wrap tbody tr')).length === 2 && /Welcome to the boards/.test(await text(A, '.tbl-wrap'))),
  await A.evaluate(() => { const h = document.querySelector('.cba-lh'); return h ? h.parentElement.innerText.split('Topics signed by the team').pop().slice(0, 300) : 'no list'; }));
await go(C, 'community'); await C.waitForSelector('.cb-reg');
check('players find it pinned on their own board', await until(async () => /Pinned\s*Welcome to the boards/.test(await text(C, `.cb-reg[data-reg="${home}"]`))));
await C.click(`.cb-reg[data-reg="${home}"] [data-act="cb-topic"]`);
check('the author column shows the team, the role and the staff badge, with no flag or online dot', await until(async () => {
  const t = await text(C, '.cb-post .cb-au'); return /Pascal/.test(t) && /Lead developer/.test(t) && !!(await C.$('.cb-post .cb-au.cb-team .staff-pill')) && !(await C.$('.cb-post .cb-au .nw-fl')) && !/Online|Offline/.test(t); }));
check('nobody reports the team, and players cannot edit it', !(await C.$('.cb-post [data-act="cb-rep"]')) && !(await C.$('.cb-post [data-act="cb-edit"]')));
// the admin replies on the board, as the team by default under the team's topic
await A.click(`.cba-done [data-act="cba-open"][data-reg="${home}"]`);
await A.waitForSelector('#cb-r-x');
check('under a team topic the admin replies as the team by default', await A.$eval('#cb-r-team', i => i.checked));
await A.fill('#cb-r-x', 'Questions welcome.'); await clickPast(A, '#cb-rf button[type="submit"]');
check('the reply is signed by the team', await until(async () => /Questions welcome/.test(await text(C, '.cb-reps')) && /Pascal/.test(await text(C, '.cb-reps .cb-au'))));
// the Chancery: B (a Founding Supporter) posts there from its own New topic button, and the topic stays there
await go(B, 'community'); await B.waitForSelector('.cb-reg[data-reg="chancery"]');
await B.click('[data-act="cb-tg"][data-reg="chancery"]');
await B.waitForSelector('[data-act="cb-new"][data-reg="chancery"]'); await B.click('[data-act="cb-new"][data-reg="chancery"]');
check('the Chancery\'s New topic button chooses the Chancery', await B.$eval('#cb-f-reg', s => s.value) === 'chancery');
await sleep(31000);
await B.fill('#cb-f-ti', 'Members only'); await B.fill('#cb-f-x', 'Hello, fellow members.'); await clickPast(B, '#cb-nf button[type="submit"]');
check('the topic is posted on the Chancery board and opens', await until(async () => /Members only/.test(await text(B, '.cb-post .cb-ti')) && /The Chancery/.test(await text(B, '.cb-back')) && /^#community\/chancery\//.test(await B.evaluate(() => location.hash))));
// a nation in another region (only its public summary) can be mentioned too: the list searches every region
for (const c of ['summaries', 'nations']) await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${c}/farNation0001`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' },
  body: JSON.stringify({ fields: { name: { stringValue: 'Zephyria' }, reg: { stringValue: 'frostmarch' } } }) });
await go(C, 'community'); if (await C.$('[data-act="cb-back"]')) await C.click('[data-act="cb-back"]'); await C.waitForSelector('.cb-start [data-act="cb-new"]'); await C.click('.cb-start [data-act="cb-new"]');
await C.focus('#cb-f-x'); await C.keyboard.type('Hello @zeph');
check('typing @ finds a nation in any region, named with its region', await until(async () => /@Zephyria · /.test(await text(C, '#cb-mn'))));
await C.keyboard.press('Enter');
await C.fill('#cb-f-ti', 'Far away'); await clickPast(C, '#cb-nf button[type="submit"]');
check('picking it mentions that nation', await until(async () => /@Zephyria/.test(await text(C, '.cb-post .cb-at'))));
// ── following a topic, reply notices and what is new; reactions, quotes, formatting; the author column and signature ──
const unpace = uid => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/cbPace/${uid}`, { method: 'DELETE', headers: { authorization: 'Bearer owner' } });
const bellText = p => p.evaluate(() => [...document.querySelectorAll('.nt-item')].map(e => e.textContent).join(' | '));
const badge = p => p.evaluate(() => { const b = document.querySelector('.nav [data-v="community"] .badge'); return b ? b.textContent.trim() : ''; });
await unpace(uidB); await unpace(uidC);
await go(B, 'community'); if (await B.$('[data-act="cb-back"]')) await B.click('[data-act="cb-back"]');
await B.waitForSelector('.cb-start [data-act="cb-new"]'); await B.click('.cb-start [data-act="cb-new"]');
await B.selectOption('#cb-f-reg', home);
await B.fill('#cb-f-ti', 'Trade fair');
await B.fill('#cb-f-x', `Come to the **great** fair, with *music*.\n- grain\n- steel\nAsk #visit/${uidC} for the way.`);
await B.click('[data-act="cb-pv"][data-for="cb-f-x"]');
check('Preview shows the post as it will read: bold, italic, a list and the linked nation as a card', await until(() => B.evaluate(() => {
  const p = document.getElementById('cb-f-x-pv'), c = p && p.querySelector('.cb-card');
  return !!p && p.querySelector('b')?.textContent === 'great' && p.querySelector('i')?.textContent === 'music' && p.querySelectorAll('ul.cb-ls li').length === 2 && !!c && /Readerland/.test(c.textContent) && document.getElementById('cb-f-x').hidden; })));
await B.click('[data-act="cb-pv"][data-for="cb-f-x"]');
await B.evaluate(() => { const t = document.getElementById('cb-f-x'); t.focus(); t.setSelectionRange(t.value.length, t.value.length); });
await B.click('[data-act="cb-fmt"][data-v="b"][data-for="cb-f-x"]');
check('the Bold button puts marks round new words, ready to type over', await B.$eval('#cb-f-x', t => /\*\*bold words\*\*$/.test(t.value) && t.value.slice(t.selectionStart, t.selectionEnd) === 'bold words'));
await B.evaluate(() => { const t = document.getElementById('cb-f-x'); t.value = t.value.replace(/\*\*bold words\*\*$/, ''); t.dispatchEvent(new Event('input', { bubbles: true })); });
await clickPast(B, '#cb-nf button[type="submit"]');
check('the topic shows its formatting, with the nation card', await until(() => B.evaluate(() => { const x = document.querySelector('.cb-post .cb-x'); return !!x && x.querySelector('b')?.textContent === 'great' && x.querySelectorAll('li').length === 2 && !!x.querySelector('.cb-card[data-act="visit"]'); })));
check('the author follows their own topic', await until(async () => /Following/.test(await text(B, '.cb-fw'))));
check('the author column counts the author’s posts', await until(async () => /\d+ posts?/.test(await text(B, '.cb-post .cb-au'))), await text(B, '.cb-post .cb-au'));
const fair = await B.evaluate(() => location.href);
await B.click('[data-act="cb-back"]');
check('the topics the player follows are listed above the boards', await until(async () => /Topics you follow.*Trade fair/.test(await text(B, '.cb-fwl'))));

// a topic the player has never opened is New on its board
await go(A, 'community'); if (await A.$('[data-act="cb-back"]')) await A.click('[data-act="cb-back"]');
check('a topic the player never opened is marked New on its board', await until(async () => /New\s*Trade fair/.test(await text(A, `.cb-reg[data-reg="${home}"]`))), await text(A, `.cb-reg[data-reg="${home}"]`));

// C opens it, reacts, quotes it and replies
await C.goto(fair); await ready(C); await C.waitForSelector('.cb-post .cb-x');
check('the card names the linked nation and opens its page', /Readerland/.test(await text(C, '.cb-post .cb-card')) && await C.$eval('.cb-post .cb-card', a => a.getAttribute('href').startsWith('#visit/')));
await C.click('.cb-post [data-act="cb-rx-pick"]'); await C.click('.cb-post [data-act="cb-rx"][data-v="heart"]');
check('a reaction shows at once, pressed, with its count', await until(() => C.evaluate(() => { const b = document.querySelector('.cb-post .cb-rx [data-v="heart"]'); return !!b && b.getAttribute('aria-pressed') === 'true' && /1/.test(b.textContent); })));
await C.click('.cb-post [data-act="cb-quote"]');
check('Quote puts the post above the reply box', await until(async () => /Quoting Playerland/.test(await text(C, '.cb-rq'))));
await C.fill('#cb-r-x', 'Count me in.'); await clickPast(C, '#cb-rf button[type="submit"]');
check('the reply carries the quote', await until(async () => /Playerland wrote.*great fair/.test(await text(C, '.cb-reps .cb-qt'))));

// B, on the boards, hears of it: the bell, the menu, the list of followed topics and the topic's row
check('the menu counts the followed topic with a new reply', await until(async () => (await badge(B)) === '1', 15000), await badge(B));
check('the list of followed topics says 1 new', /1 new/.test(await text(B, '.cb-fwl')));
check('the topic’s row on its board says 1 new', await until(async () => /1 new\s*Trade fair/.test(await text(B, `.cb-reg[data-reg="${home}"]`))));
await B.evaluate(() => document.querySelector('.bell').click());
check('the bell says who replied, and where', await until(async () => /Community Board.*Readerland replied on “Trade fair”/.test(await bellText(B))), await bellText(B));
await B.evaluate(() => [...document.querySelectorAll('.nt-item .nt')].find(e => /Trade fair/.test(e.textContent)).click());
check('the notice opens the topic at a New line before the reply', await until(() => B.evaluate(() => { const l = document.getElementById('cb-newl'), n = l && l.nextElementSibling; return !!n && /Count me in/.test(n.textContent); })));
check('a button jumps to the first unread reply, counting them', /1 new reply since you last read/.test(await text(B, '.cb-jump')));
check('the reaction is there for the author too, naming who', await until(() => B.evaluate(() => { const b = document.querySelector('.cb-post .cb-rx [data-v="heart"]'); return !!b && /Readerland/.test(b.title); })));
check('reading the topic clears the count', await until(async () => (await badge(B)) === ''));
await B.click('.cb-reps .cb-qt [data-act="cb-jump"]');
check('the quote jumps to the quoted post', await until(() => B.evaluate(() => document.querySelector('.cb-post.cb-flash') !== null)));

// B mutes it: C's next reply brings nothing
await B.click('[data-act="cb-follow"]');
check('stopping mutes the topic', await until(async () => /Muted/.test(await text(B, '.cb-fw')) && !/Following/.test(await text(B, '.cb-fw-b'))));
await B.click('[data-act="cb-back"]');
await unpace(uidC); await C.fill('#cb-r-x', 'See you there.'); await clickPast(C, '#cb-rf button[type="submit"]');
await until(async () => /See you there/.test(await text(C, '.cb-reps')));
await sleep(2500);
check('a muted topic brings no news', (await badge(B)) === '' && !/See you there/.test(await bellText(B)));

// C writes a signature in Customise; it shows under C's posts, and staff may take it away
await C.evaluate(() => { location.hash = '#customise/board'; });
await C.waitForSelector('#cz-sec-w', { state: 'visible', timeout: 15000 });
check('Customise has a Community Board section with the author column as readers see it', /Readerland/.test(await text(C, '#cz-sec-w .cbs-post')) && /No signature yet/.test(await text(C, '#cbs-pv')));
await C.fill('#cbs-x', 'Steel never sleeps.');
check('the preview follows the typing', /Steel never sleeps\./.test(await text(C, '#cbs-pv')));
await clickPast(C, '#cbs-form button[type="submit"]');
// the toast waits its turn: C's first topic and mention earn achievements (Open Letter, Name-Dropper), and the
// Customise step of the tutorial is done, so two toasts may stand before it, ten seconds or so
check('the signature is saved', await until(async () => /signature is saved/.test(await C.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | '))), 25000));
await C.goto(fair); await ready(C); await C.waitForSelector('.cb-reps .cb-post');
check('it shows under the player’s posts', await until(async () => /Steel never sleeps\./.test(await text(C, '.cb-reps .cb-sig'))));
// a reader who has not seen this profile in the last few minutes (the page keeps each one for five): a fresh page
await A.goto(fair); await A.reload(); await ready(A);
check('another reader sees it, and staff may remove it', await until(async () => /Steel never sleeps\./.test(await text(A, '.cb-reps .cb-sig')) && !!(await A.$('.cb-reps [data-act="cb-mod"][data-v="nosig"]'))));
await A.click('.cb-reps [data-act="cb-mod"][data-v="nosig"]');
check('removed, it is gone', await until(async () => !(await A.$('.cb-reps .cb-sig'))));

// round two: search, the flag and arms in a post, a trade offer and a picture
await unpace(uidB); await unpace(uidC);
await go(B, 'community'); if (await B.$('[data-act="cb-back"]')) await B.click('[data-act="cb-back"]');
await B.waitForSelector('#cb-sq'); await B.fill('#cb-sq', 'trade fair'); await B.press('#cb-sq', 'Enter');
check('search finds a topic on any board by its words', await until(async () => /1 topic found/.test(await text(B, '.cb-sr')) && /Trade fair/.test(await text(B, '.cb-sr .cb-rows'))), await text(B, '.main'));
await B.fill('#cb-sq', 'Readerland nothing-like-this'); await B.press('#cb-sq', 'Enter');
check('every word must match', await until(async () => /Nothing found/.test(await text(B, '.cb-sr'))));
await B.click('[data-act="cb-sq-no"]');
check('clearing the search shows the boards again', await until(async () => !(await B.$('.cb-sr')) && await B.isVisible('.cb-regs')));
await B.click('.cb-start [data-act="cb-new"]'); await B.selectOption('#cb-f-reg', home);
await B.fill('#cb-f-ti', 'Iron for sale'); await B.fill('#cb-f-x', 'Our colours and our goods.');
for (const v of ['flag', 'arms', 'offer']) await B.click(`#cb-nf [data-act="cb-ins"][data-v="${v}"]`);
check('the buttons write the embeds on lines of their own', /\n\[my flag\]\n\[my arms\]\n\[offer: 10 iron for 8 food\]/.test(await B.$eval('#cb-f-x', t => t.value)), await B.$eval('#cb-f-x', t => t.value));
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAABmklEQVR4nA3R0QBAIQxA0SGEMIQhhBDCEEIYwhBCGEKf9zOEEEJ4T+EcQYQmqGBCF4bgwhRCSGEJJWzhCFd4IkijNbRhjd4YDW/MRjSysRrV2I3TuI3XBFGaooopXRmKK1MJJZWllLKVo1zlqSBGM9QwoxvDcGMaYaSxjDK2cYxrPBOk0zrasU7vjI53Zic62Vmd6uzO6dzO64IM2kAHNuiDMfDBHMQgB2tQgz04gzt4QxCnOeqY053huDOdcNJZTjnbOc51ngsyaROd2KRPxsQncxKTnKxJTfbkTO7k/d4StEADC3owAg9mEEEGK6hgBye4wYv/IWmJJpb0ZCSezCSSTFZSyU5OcpOX/8OiLXRhi74YC1/MRSxysRa12IuzuIu3/oeiFVpY0YtReDGLKLJYRRW7OMUtXv0Pm7bRjW36Zmx8Mzexyc3a1GZvzuZu3v4fDu2gBzv0wzj4YR7ikId1qMM+nMM9vPM/XNpFL3bpl3Hxy7zEJS/rUpd9OZd7efd/eLSHPuzRH+Phj/mIRz7Wox77cR738d4HJoO4EDEGv5kAAAAASUVORK5CYII=', 'base64');
await B.setInputFiles('#cb-f-x-file', { name: 'p.png', mimeType: 'image/png', buffer: png });
check('a picture is prepared beside the post', await until(async () => /Picture added/.test(await text(B, '#cb-f-x-picbar'))));
await B.click('[data-act="cb-pv"][data-for="cb-f-x"]');
check('the preview shows the flag, the arms and the offer', await until(() => B.evaluate(() => !!document.querySelector('#cb-f-x-pv .cb-emb-flag svg') && !!document.querySelector('#cb-f-x-pv .cb-emb-arms svg') && /Offers 10\s*Iron a day for 8\s*Food/.test(document.querySelector('#cb-f-x-pv .cb-offer').textContent))));
await B.click('[data-act="cb-pv"][data-for="cb-f-x"]');
await clickPast(B, '#cb-nf button[type="submit"]');
check('the topic shows the flag, the arms, the offer and the picture', await until(() => B.evaluate(() => { const x = document.querySelector('.cb-post'); return !!x && /Iron for sale/.test(x.textContent) && !!x.querySelector('.cb-emb-flag svg') && !!x.querySelector('.cb-emb-arms svg') && !!x.querySelector('.cb-offer') && !!x.querySelector('.cb-pic img'); }), 20000));
check('the author sees it open to the region (trading from the board)', await until(async () => /Open to every nation/.test(await text(B, '.cb-post .cb-offer'))), await text(B, '.cb-post .cb-offer'));
const sale = await B.evaluate(() => location.href);
await C.goto(sale); await ready(C);
check('another player sees the picture, and it opens over the page', await until(async () => !!(await C.$('.cb-post .cb-pic img'))) && (await C.click('.cb-post .cb-pic [data-act="cb-pic-open"]'), await until(async () => !!(await C.$('#cb-lb[open] img')))));
await C.keyboard.press('Escape');
check('Propose this deal opens the Trade page filled in from their side', await until(async () => !!(await C.$('.cb-post .cb-offer [data-act="cb-deal"]'))) && (await C.click('.cb-post .cb-offer [data-act="cb-deal"]'), await until(() => C.evaluate(uid => { const t = G.S.trade || {}; return G.S.view === 'trade' && t.w === uid && t.gr === 'food' && +t.ga === 8 && t.rr === 'iron' && +t.ra === 10; }, uidB))), await C.evaluate(() => JSON.stringify(G.S.trade)));
// trading from the board (28 Nov 2026): a priced offer posted on the author's own region's board is open to the region,
// and the first nation to sign it gets the deal
check('the author’s record holds the open offer', await until(() => B.evaluate(() => (G.S.nation.deals || []).some(x => x.w === '*' && x.o === 1 && x.g[0] === 'iron' && x.g[1] === 10 && x.r[0] === 'food' && x.r[1] === 8))));
await C.goto(sale); await ready(C);
check('another nation of the region is offered to sign it, or to propose other terms', await until(async () => !!(await C.$('.cb-post .cb-offer [data-act="tr-sign"]')) && !!(await C.$('.cb-post .cb-offer [data-act="cb-deal"]'))), await text(C, '.cb-post .cb-offer'));
await C.click('.cb-post .cb-offer [data-act="tr-sign"]');
check('signed, the deal runs at once and the card says so', await until(async () => /Signed/.test(await text(C, '.cb-post .cb-offer')) && await C.evaluate(b => G.BT().economy().active.some(d => d.open && d.a === b && d.b === G.S.uid), uidB)), await text(C, '.cb-post .cb-offer'));
check('the signer’s record holds the acceptance', await C.evaluate(b => (G.S.nation.deals || []).some(x => x.a === 1 && x.w === b && x.g[0] === 'food' && x.g[1] === 8 && x.r[0] === 'iron' && x.r[1] === 10), uidB));
check('the author’s card shows it running with the signer, without a reload', await until(async () => /Running with Readerland/.test(await text(B, '.cb-post .cb-offer')), 20000), await text(B, '.cb-post .cb-offer'));
await A.goto(sale); await ready(A);
check('a third nation sees it taken, and may still propose the same terms', await until(async () => /Taken by Readerland/.test(await text(A, '.cb-post .cb-offer')) && !!(await A.$('.cb-post .cb-offer [data-act="cb-deal"]'))), await text(A, '.cb-post .cb-offer'));
check('nor can it sign it now', !(await A.$('.cb-post .cb-offer [data-act="tr-sign"]')));
await B.evaluate(() => { const n = JSON.parse(JSON.stringify(G.S.nation)); n.motto = 'Iron for all'; G.commit(n); });
check('the author’s next commit writes the taker in', await until(() => B.evaluate(c => (G.S.nation.deals || []).some(x => x.o === 1 && x.w === c && x.g[0] === 'iron'), uidC)));
check('and the deal still runs as an ordinary one', await until(() => B.evaluate(c => G.BT().economy().active.some(d => d.b === c && d.open), uidC)));
/* the toasts the deal brought the author (the signature, an achievement, a rank) take their turns before the next section's */
await until(() => B.evaluate(() => !document.querySelector('.toast')), 60000);
await B.screenshot({ path: OUT + '/board-following.png' });

// the daily picture limit (2026-11-26, Balbosa; 12 since that day, CB_PIC_DAY in functions/board.js): with twelve
// pictures in the last 24 hours a thirteenth is refused, and the toast says why and when the next can go up (not
// "could not be saved"); without the picture the words still post
const PIC_DAY = 12;
await unpace(uidB);
const t0 = Date.now(), toasts = p => p.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | '));
await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/cbPicPace/${uidB}`, { method: 'PATCH', headers: { authorization: 'Bearer owner', 'content-type': 'application/json' },
  body: JSON.stringify({ fields: { p: { arrayValue: { values: [...Array(PIC_DAY).keys()].map(i => ({ integerValue: String(t0 - 20 * 3600000 + i * 60000) })) } } } }) });
await B.waitForSelector('#cb-r-x'); await B.fill('#cb-r-x', 'One picture too many today.');
await B.setInputFiles('#cb-r-x-file', { name: 'p.png', mimeType: 'image/png', buffer: png });
check('a picture is prepared beside the reply', await until(async () => /Picture added/.test(await text(B, '#cb-r-x-picbar'))));
await clickPast(B, '#cb-rf button[type="submit"]');
check('a thirteenth picture in 24 hours says why, and when the next can go up', await until(async () => new RegExp(PIC_DAY + ' pictures on the boards in the last 24 hours.*next can go up in about 4 hours.*Remove the picture').test(await toasts(B)), 30000), await toasts(B));
check('the refused reply keeps its words and its picture', await B.$eval('#cb-r-x', t => t.value) === 'One picture too many today.' && /Picture added/.test(await text(B, '#cb-r-x-picbar')));
await B.click('[data-act="cb-pic-no"][data-for="cb-r-x"]'); await unpace(uidB);
await clickPast(B, '#cb-rf button[type="submit"]');
check('without the picture the words post', await until(async () => /One picture too many today\./.test(await text(B, '.cb-reps'))), await toasts(B));

// ── General discussion: any Registered Nation opens a topic there, every nation reads and answers it, staff move topics
// to it and from it ──
await unpace(uidB); await unpace(uidC);
await go(C, 'community'); if (await C.$('[data-act="cb-back"]')) await C.click('[data-act="cb-back"]');
await C.waitForSelector('[data-act="cb-new"][data-reg="general"]'); await C.click('[data-act="cb-new"][data-reg="general"]');
check('General discussion’s New topic button chooses it', await C.$eval('#cb-f-reg', s => s.value) === 'general');
check('the form offers it first', await C.$eval('#cb-f-reg', s => s.options[0].value === 'general' && /General discussion/.test(s.options[0].textContent)));
await C.fill('#cb-f-ti', 'Hello from every corner'); await C.fill('#cb-f-x', 'Where is everyone from?'); await clickPast(C, '#cb-nf button[type="submit"]');
check('the topic is posted on General discussion and opens', await until(async () => /Hello from every corner/.test(await text(C, '.cb-post .cb-ti')) && /General discussion/.test(await text(C, '.cb-back')) && /^#community\/general\/[A-Za-z0-9]{20}$/.test(await C.evaluate(() => location.hash))), await C.evaluate(() => location.hash));
const genT = await C.evaluate(() => location.hash.split('/').pop());
await go(B, 'community'); if (await B.$('[data-act="cb-back"]')) await B.click('[data-act="cb-back"]');
await B.waitForSelector('.cb-reg[data-reg="general"]');
if (await B.$eval('[data-act="cb-tg"][data-reg="general"]', b => b.getAttribute('aria-expanded')) !== 'true') await B.click('[data-act="cb-tg"][data-reg="general"]');
check('another nation finds it on General discussion', await until(async () => /Hello from every corner/.test(await text(B, '.cb-reg[data-reg="general"]'))));
check('the board counts it', /1 topic/.test(await text(B, '.cb-reg[data-reg="general"] .cb-reg-c')));
check('Latest on every board lists it under General discussion', await until(async () => /General discussion[\s\S]*Readerland|Hello from every corner[\s\S]*General discussion/.test(await text(B, '.cb-lt'))), (await text(B, '.cb-lt')).slice(0, 300));
await B.click(`.cb-reg[data-reg="general"] [data-act="cb-topic"][data-t="${genT}"]`);
await B.waitForSelector('#cb-r-x'); await B.fill('#cb-r-x', 'From the far north.'); await clickPast(B, '#cb-rf button[type="submit"]');
check('a reply there reaches the author', await until(async () => /From the far north\./.test(await text(C, '.cb-reps'))));
// the guest reads it too
await go(G, 'community'); await G.waitForSelector('.cb-reg[data-reg="general"]');
if (await G.$eval('[data-act="cb-tg"][data-reg="general"]', b => b.getAttribute('aria-expanded')) !== 'true') await G.click('[data-act="cb-tg"][data-reg="general"]');
check('a guest reads General discussion', await until(async () => /Hello from every corner/.test(await text(G, '.cb-reg[data-reg="general"]'))));
// the admin moves it to a region's board, and back
await go(A, 'community'); if (await A.$('[data-act="cb-back"]')) await A.click('[data-act="cb-back"]');
await A.waitForSelector('.cb-reg[data-reg="general"]');
if (await A.$eval('[data-act="cb-tg"][data-reg="general"]', b => b.getAttribute('aria-expanded')) !== 'true') await A.click('[data-act="cb-tg"][data-reg="general"]');
await until(async () => !!(await A.$(`.cb-reg[data-reg="general"] [data-act="cb-topic"][data-t="${genT}"]`)));
await A.click(`.cb-reg[data-reg="general"] [data-act="cb-topic"][data-t="${genT}"]`);
await A.waitForSelector('.cb-post [data-act="cb-move"]'); await A.click('.cb-post [data-act="cb-move"]');
check('Move… offers the regions, not the board it is on', await A.$$eval('#cb-move-to option', l => !l.some(o => o.value === 'general') && l.length > 3));
await A.selectOption('#cb-move-to', far); await A.click('[data-act="cb-move-yes"]');
check('the topic moves to the region with its reply', await until(async () => A.evaluate(f => location.hash.startsWith('#community/' + f + '/'), far)) && await until(async () => /From the far north\./.test(await text(A, '.cb-reps'))));
await A.waitForSelector('.cb-post [data-act="cb-move"]'); await A.click('.cb-post [data-act="cb-move"]');
check('from a region, Move… offers General discussion first', await A.$eval('#cb-move-to', s => s.options[0].value === 'general'));
await A.selectOption('#cb-move-to', 'general'); await A.click('[data-act="cb-move-yes"]');
check('and it moves back to General discussion', await until(async () => A.evaluate(() => location.hash.startsWith('#community/general/'))) && await until(async () => /General discussion/.test(await text(A, '.cb-back'))));
await finish();
