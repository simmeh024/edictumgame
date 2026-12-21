// The chat's categories (game/edictum.html "the channels in categories", functions/regionchat.js), on the emulators: a player
// sees Region, World and Happenings as plain tabs, and "Need a mentor?" small under the Discord button. An admin has World ▾
// (the World chat, the Council) and Staff ▾ (the ambassadors', the mentors'), each list with its channels. A mentor's Region ▾
// lists their own region and every region with nations or a chat that talked lately, the busiest chats first; they read another region's chat, write in
// it (their line shows their own region to the nations there) and come home. While there (2026-12-07) the writing box,
// the intro and a Welcome name that region, its nations' lines show their flags (the server keeps them on every line),
// and none of the lines the mentor's game draws from its own region (the Games, premieres) are mixed into it. A newcomer's question answered by the mentor
// is closed for everyone (✓, no Take it, off the questions waiting), counts on the mentor's figures once, and a second
// answer from them counts nothing more.
//   npm run test:chat-categories
import { player, open, ready, found, register, until, check, finish, setClaims, text, restListAdmin, clearEmulators, sleep, OUT, FS_HOST, PROJECT } from './lib.mjs';
await clearEmulators();
const A = await player('admin'), M = await player('mentor'), P = await player('newcomer'), F = await player('north'), Q = await player('quiet');
/* a nation in Greywater that never says a word, founded first, so every later count of the regions has it */
await open(Q); await Q.evaluate(() => localStorage.setItem('statehood.region', 'greywater')); await Q.reload(); await ready(Q); await found(Q, 'Hushland'); await register(Q);
const uidA = await open(A); await found(A, 'Adminland');
const uidM = await open(M); await found(M, 'Mentorland');
const uidP = await open(P); await found(P, 'Newcomia');
const uidF = await open(F); await F.evaluate(() => localStorage.setItem('statehood.region', 'frostmarch')); await F.reload(); await ready(F); await found(F, 'Frostia');
await register(A); await register(M); await register(P); await register(F);
await setClaims(uidA, { admin: true }); await A.reload(); await ready(A);
const home = await M.evaluate(() => G.S.nation.reg);
check('the mentor, the newcomer and the admin share a region; the north is another', (await P.evaluate(() => G.S.nation.reg)) === home && (await F.evaluate(() => G.S.nation.reg)) === 'frostmarch', home);
/* Mentorland is an Edictum Mentor (functions/mentors.js writes the record on an accepted application) */
const ownerPatch = (path, fields) => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields }) });
await ownerPatch('mentors/' + uidM, { nm: { stringValue: 'Mentorland' }, reg: { stringValue: home }, lang: { arrayValue: { values: [{ stringValue: 'en' }] } }, t: { integerValue: String(Date.now()) } });
check('the mentor’s game knows', await until(() => M.evaluate(() => !!window.EDICTUM_PROBE.mtr.may()), 15000));

const openChat = async p => { if (!(await p.$('#rgc-dock:not([hidden])'))) await p.click('.rgc-btn'); await p.waitForSelector('#rgc-dock:not([hidden])'); };
const row = p => p.$$eval('#rgc-tabs > *', l => l.map(e => ({ id: (e.matches('[role="tab"]') ? e : e.querySelector('[role="tab"]')).id, caret: !!e.querySelector?.('.rgc-catc') || e.classList.contains('rgc-catc'), on: e.classList.contains('on') || !!e.querySelector?.('.on') })));
const menu = p => p.$$eval('#rgc-cmenu .rgc-ci', l => l.map(b => ({ v: b.dataset.v || b.dataset.r, t: b.textContent.replace(/\s+/g, ' ').trim(), on: b.getAttribute('aria-checked') === 'true' })));
const say = async (p, x) => { await p.fill('#rgc-x', x); await p.press('#rgc-x', 'Enter'); };
const lineOf = (p, x) => p.$$eval('#rgc-list .rgc-l', (l, x) => { const li = l.find(li => li.querySelector('.rgc-x')?.textContent === x); return li ? { id: li.dataset.id, from: li.querySelector('.rgc-from')?.textContent || '', hq: li.querySelector('.rgc-hq')?.textContent || '', done: !!li.querySelector('.rgc-hqw.done'), take: !!li.querySelector('[data-mtr="take-chat"]'), st: li.querySelector('.rgc-nqs')?.textContent || '' } : null; }, x);

/* ── 1. a player: Region, World ▾ (the World chat and, since 21 Dec 2026, the Par Pari chat) and Happenings, and "Need a
   mentor?" small under the Discord button ── */
await openChat(P);
const rp = await row(P);
check('a player has Region, World ▾ and Happenings, the Par Pari chat in the World list', JSON.stringify(rp.map(r => r.id)) === JSON.stringify(['rgc-tab-region', 'rgc-cat-world', 'rgc-tab-haps']) && rp.filter(r => r.caret).length === 1, JSON.stringify(rp));
await P.click('#rgc-catc-world');
check('a player’s World lists the World chat, then Par Pari', await until(async () => { const m = await menu(P); return m.length === 2 && m[0].v === 'world' && m[1].v === 'pp' && /Par Pari/.test(m[1].t); }, 5000), JSON.stringify(await menu(P)));
await P.keyboard.press('Escape');
check('a player’s World tab opens the World chat', await (async () => { await P.click('#rgc-cat-world'); return until(async () => (await P.evaluate(() => G.CHAT().tab)) === 'world', 5000); })());
await P.click('#rgc-tab-region');
check('“Need a mentor?” sits under the Discord button', !!(await P.$('.rgc-hside .rgc-dc + .rgc-mtr[data-mtr="need"]')) && !(await P.$('.rgc-ht .rgc-mtr')));

/* ── 2. an admin: World ▾ and Staff ▾ ── */
await openChat(A);
const ra = await row(A);
check('an admin has Region ▾, World ▾, Staff ▾ and Happenings', JSON.stringify(ra.map(r => r.id)) === JSON.stringify(['rgc-tab-region', 'rgc-cat-world', 'rgc-cat-staff', 'rgc-tab-haps']) && ra.filter(r => r.caret).length === 3, JSON.stringify(ra));
await A.click('#rgc-catc-world');
check('World lists the World chat, the Council and Par Pari', await until(async () => { const m = await menu(A); return m.length === 3 && /World chat/.test(m[0].t) && /Council/.test(m[1].t) && /Par Pari/.test(m[2].t); }, 5000), JSON.stringify(await menu(A)));
await A.click('#rgc-cmenu [data-v="wac"]');
check('choosing the Council reads it, and the list closes', await until(async () => /Council chat/.test(await text(A, '.rgc-ht .eyebrow')) && !(await A.$('#rgc-cmenu')), 5000), await text(A, '.rgc-ht'));
check('the World tab says which channel it is on', /World.*Council/.test(await text(A, '#rgc-cat-world')), await text(A, '#rgc-cat-world'));
await A.click('#rgc-tab-region');
await A.click('#rgc-cat-world');
check('the World tab opens the channel last read in it', await until(async () => /Council chat/.test(await text(A, '.rgc-ht .eyebrow')), 5000));
await A.click('#rgc-catc-staff');
check('Staff lists the ambassadors’ and the mentors’ chats', await until(async () => { const m = await menu(A); return m.length === 2 && /Ambassadors/.test(m[0].t) && /Mentors/.test(m[1].t); }, 5000), JSON.stringify(await menu(A)));
await A.keyboard.press('Escape');
check('Escape closes the list, not the chat', await until(async () => !(await A.$('#rgc-cmenu')) && !!(await A.$('#rgc-dock:not([hidden])')), 3000));

/* ── 3. the north talks; the mentor's Region list has it, busiest first, and they write there ── */
await openChat(F); await say(F, 'Hello from the north'); await sleep(1800); await say(F, 'Anyone trading timber?');
check('the north’s chat keeps its activity', await until(async () => { const d = (await restListAdmin('rchat')).find(x => x.id === 'frostmarch'); return !!d && !!d.fields.t; }, 15000));
await openChat(M);
check('the mentor’s “Questions waiting” is small, under the Discord button', !!(await M.$('.rgc-hside .rgc-dc + .rgc-mtr[data-mtr="chat-q"]')));
check('a mentor has a Region list', !!(await M.$('#rgc-catc-region')));
await M.click('#rgc-catc-region');
check('it lists their own region first, then the north with its lines', await until(async () => { const m = await menu(M); return m.length >= 2 && m[0].v === home && /Your region/.test(m[0].t) && m.some(x => x.v === 'frostmarch' && Number((/(\d+) lines in the last day/.exec(x.t) || [])[1]) >= 2); }, 15000), JSON.stringify(await menu(M)));
check('and every region with nations, quiet ones too, after those that talked', await until(async () => { const m = await menu(M), f = m.findIndex(x => x.v === 'frostmarch'), g = m.findIndex(x => x.v === 'greywater');
  return f > 0 && g > f && /Quiet lately · 1 nation$/.test(m[g].t) && !m.some(x => x.v === 'terra'); }, 20000), JSON.stringify(await menu(M)));
check('the quiet region’s chat opens like any other', await (async () => { await M.click('#rgc-cmenu [data-r="greywater"]'); return until(async () => /Greywater/.test(await text(M, '#rgc-h')), 10000); })(), await text(M, '.rgc-ht'));
await M.click('#rgc-catc-region');
await M.click('#rgc-cmenu [data-r="frostmarch"]');
check('choosing the north reads its chat', await until(async () => !!(await lineOf(M, 'Hello from the north')) && /Frostmarch/.test(await text(M, '#rgc-h')), 15000), await text(M, '.rgc-ht'));
check('the Region tab names the region being read, and the head the way home', /Frostmarch/.test(await text(M, '#rgc-tab-region')) && !!(await M.$('#rgc-sub [data-rgc="reg-pick"]')), await text(M, '#rgc-tab-region'));
check('a line there shows no region of its own (it is that region’s chat)', (await lineOf(M, 'Hello from the north'))?.from === '');
/* reading the north: its name, its nations' flags, and nothing of the mentor's own region */
const away = () => M.evaluate(() => ({ ph: document.getElementById('rgc-x')?.placeholder || '', intro: document.querySelector('#rgc-list .rgc-intro')?.textContent || '',
  mine: [...document.querySelectorAll('#rgc-list .rgc-l')].filter(li => /^(gm-|cb3-pm-)/.test(li.dataset.id || '')).length, mix: G.CHAT().mix([{ id: 'z', t: 1 }]).length }));
check('the writing box and the intro name the north, not the mentor’s own region', await until(async () => { const a = await away(); return /Write to the Frostmarch/.test(a.ph) && /Everyone in the Frostmarch/.test(a.intro); }, 8000), JSON.stringify(await away()));
check('the Games and premieres the mentor’s game draws for its own region stay out of the north’s chat', await (async () => { const a = await away(); return a.mine === 0 && a.mix === 1; })(), JSON.stringify(await away()));
const flagOf = x => M.$$eval('#rgc-list .rgc-l', (l, x) => { const li = l.find(li => li.querySelector('.rgc-x')?.textContent === x); const f = li?.querySelector('.rgc-lh .mflag'); return f ? { svg: !!f.querySelector('svg'), none: f.classList.contains('rgc-nofl') } : null; }, x);
check('a nation of the north shows its flag (its line carries it)', await until(async () => { const f = await flagOf('Hello from the north'); return !!f && f.svg && !f.none; }, 8000), JSON.stringify(await flagOf('Hello from the north')));
const hello = () => M.evaluate(u => { const b = document.querySelector(`#rgc-list [data-rgc="welcome"][data-id="${u}"]`), li = b?.closest('.rgc-l'); return li ? { ch: li.querySelector('.rgc-ch')?.textContent || '', svg: !!li.querySelector('.rgc-sw .mflag svg') } : null; }, uidF);
check('Frostia’s welcome line names the north, with its flag', await until(async () => { const h = await hello(); return !!h && h.ch === '#Frostmarch' && h.svg; }, 15000), JSON.stringify(await hello()));
await M.click(`#rgc-list [data-rgc="welcome"][data-id="${uidF}"]`);
check('its Welcome greets Frostia to the north, and the mentor stays there', await until(async () => (await M.inputValue('#rgc-x')) === 'Welcome to the Frostmarch, @Frostia!' && /Frostmarch/.test(await text(M, '#rgc-h')), 5000), await M.inputValue('#rgc-x'));
await M.fill('#rgc-x', '');
await say(M, 'Welcome to the north, I am a mentor');
check('the north reads the mentor’s line, from their own region', await until(async () => /of /.test((await lineOf(F, 'Welcome to the north, I am a mentor'))?.from || ''), 15000), JSON.stringify(await lineOf(F, 'Welcome to the north, I am a mentor')));
await M.click('#rgc-sub [data-rgc="reg-pick"]');
check('“Back to” brings the mentor home', await until(async () => !(await M.$('#rgc-sub [data-rgc="reg-pick"]')) && !/Frostmarch/.test(await text(M, '#rgc-tab-region')), 8000));
check('at home the writing box names the mentor’s own region again', await until(async () => { const a = await away(); return !/Frostmarch/.test(a.ph) && /^Write to /.test(a.ph); }, 8000), JSON.stringify(await away()));
await M.keyboard.press('Alt+2');
check('Alt+2 goes to the second channel (World)', await until(async () => /World chat/.test(await text(M, '.rgc-ht .eyebrow')), 4000));
await M.click('#rgc-tab-region');

/* ── 4. a newcomer's question, answered by the mentor: closed for everyone, counted once ── */
await P.click('[data-rgc="qa"]');
await say(P, 'How do I build a farm?');
check('the mentor sees the (!) and Take it', await until(async () => { const l = await lineOf(M, 'How do I build a farm?'); return !!l && l.hq === '!' && l.take; }, 15000), JSON.stringify(await lineOf(M, 'How do I build a farm?')));
const q = await lineOf(M, 'How do I build a farm?');
await M.click(`#rgc-list .rgc-l[data-id="${q.id}"] .rgc-nqb [data-rgc="reply"]`);
check('Answer sets the reply', await until(() => M.evaluate(id => G.CHAT().RGC.re?.id === id, q.id), 4000), JSON.stringify(await M.evaluate(() => G.CHAT().RGC.re || null)));
await sleep(1600); /* the chat's own pace: a line every second and a half (rcWait) */
await say(M, 'Open Cities, choose a city, then Build › Farm.');
check('the answer is sent', await until(() => M.evaluate(() => !G.CHAT().RGC.busy && !document.getElementById('rgc-x').value), 10000), JSON.stringify(await M.evaluate(() => ({ msg: G.CHAT().RGC.msg, x: document.getElementById('rgc-x').value, reg: G.CHAT().RGC.reg, re: G.CHAT().RGC.re || null }))));
check('answered, the question is closed for the newcomer (✓, answered by the mentor)', await until(async () => { const l = await lineOf(P, 'How do I build a farm?'); return !!l && l.done && l.hq === '✓' && /Answered by Mentorland/.test(l.st); }, 15000), JSON.stringify(await lineOf(P, 'How do I build a farm?')));
check('and for the mentor: no Take it, nothing waiting', await until(async () => { const l = await lineOf(M, 'How do I build a farm?'); return !!l && l.done && !l.take && await text(M, '.rgc-mtr-n') === '0'; }, 15000), JSON.stringify(await lineOf(M, 'How do I build a farm?')));
const stats = async () => (await restListAdmin('mentorStats')).find(d => d.id === uidM)?.fields || {};
const num = f => Number(f?.integerValue ?? f?.doubleValue ?? 0);
check('the answer counts on the mentor’s figures: answered and solved', await until(async () => { const f = await stats(); return num(f.ans) === 1 && num(f.solved) === 1; }, 15000), JSON.stringify(await stats()));
await M.click(`#rgc-list .rgc-l[data-id="${q.id}"] .rgc-nqb [data-rgc="reply"]`);
await sleep(1600); await say(M, 'And a Granary helps too.');
check('the second answer is sent', await until(() => M.evaluate(() => !G.CHAT().RGC.busy && !document.getElementById('rgc-x').value), 10000), JSON.stringify(await M.evaluate(() => G.CHAT().RGC.msg)));
await sleep(2000);
const qd = async () => (await restListAdmin('rchat/' + home + '/chat')).find(d => d.id === q.id)?.fields || {};
check('a second answer from the same mentor counts nothing more', num((await qd()).qn) === 1 && num((await stats()).ans) === 1 && ((await qd()).qa?.arrayValue?.values || []).length === 1, JSON.stringify({ qn: (await qd()).qn, ans: (await stats()).ans }));
await M.screenshot({ path: OUT + '/chat-categories-mentor.png' });
await A.click('#rgc-catc-staff'); await A.screenshot({ path: OUT + '/chat-categories-admin.png' });
await finish();
