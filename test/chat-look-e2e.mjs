// The chat's look and feel (18 Dec 2026), on the emulators: four new nations in a row fold into one line that names them,
// opens, folds again and welcomes them all at once; your own line wears a You and a tint; names are plain until pointed
// at; times within the hour read in minutes, with the clock time in the tooltip, and a day in the week by its name; each
// channel has its colour on Send and the open tab; the Region tab's head draws the region's landscape and the World
// tab's a globe; a line sent comes back with a tick, another nation's slides in, and a refused one shakes the box red; a
// quiet chat offers first lines that fill the writing box; reduced motion keeps every line still; and Settings › Sound
// has the quiet chat's own note, off until chosen.
//   npm run test:chat-look
import { player, open, found, register, until, check, finish, text, clearEmulators, sleep, nav, FS_HOST, PROJECT, OUT, restListAdmin, chatTab } from './lib.mjs';
await clearEmulators();
const B = await player('writer'), C = await player('reader');
const uidB = await open(B); await found(B, 'Chatterly');
const uidC = await open(C); await found(C, 'Quillmark');
await register(B); await register(C);
const reg = await C.evaluate(() => G.S.nation.reg);
check('the two nations share one region', reg && reg === await B.evaluate(() => G.S.nation.reg), reg);

const owner = { authorization: 'Bearer owner', 'content-type': 'application/json' };
const docUrl = path => `http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`;
const put = (path, fields) => fetch(docUrl(path), { method: 'PATCH', headers: owner, body: JSON.stringify({ fields }) }).then(r => r.status);
const s = v => ({ stringValue: v }), n = v => ({ integerValue: String(v) });
const line = (a, nm, x, t, extra = {}) => ({ a: s(a), nm: s(nm), x: s(x), t: n(t), exp: { timestampValue: new Date(t + 30 * 864e5).toISOString() }, ...extra });

/* the setup's own welcomes put away, so the lines below are the whole chat */
const hellos = await until(async () => { const w = (await restListAdmin(`rchat/${reg}/chat`)).filter(d => d.fields.sys?.stringValue === 'found'); return w.length >= 2 ? w : null; }, 30000);
for (const d of hellos || []) await fetch(docUrl(`rchat/${reg}/chat/${d.id}`), { method: 'DELETE', headers: owner });
const now = Date.now(), DAY = 864e5, MIN = 60000;
const NEW = ['Vellmora', 'Ostrakia', 'Brindlemark', 'Saltmere'];
/* the four stand on one side of midnight, or the day's own line would part them and they would not fold: just after midnight they
   go a few minutes back, still within the hour */
const midnight = new Date(now).setHours(0, 0, 0, 0), first = now - 50 * MIN < midnight && now - 44 * MIN >= midnight ? midnight - 7 * MIN : now - 50 * MIN;
const written = await Promise.all([
  put(`rchat/${reg}/chat/old1`, line(uidB, 'Chatterly', 'The grain fleet is in. Anyone short of food this week?', now - 3 * DAY)),
  put(`rchat/${reg}/chat/old2`, line(uidC, 'Quillmark', 'We could use some, thank you!', now - 3 * DAY + 4 * MIN)),
  ...NEW.map((nm, i) => put(`rchat/${reg}/chat/new${i}`, line('far' + i, nm, nm + ' has been founded.', first + i * 2 * MIN, { sys: s('found') }))),
  put(`rchat/${reg}/chat/t1`, line(uidB, 'Chatterly', 'Morning all! Anyone trading timber?', now - 30 * MIN)),
  put(`rchat/${reg}/chat/t2`, line(uidC, 'Quillmark', 'I have timber to spare, Chatterly.', now - 25 * MIN)),
  put(`rchat/${reg}/chat/t3`, line(uidB, 'Chatterly', 'Lovely, I will send you an offer.', now - 2 * MIN - 5000))
]);
check('the test lines are written', written.every(x => x === 200), JSON.stringify(written));

const openChat = async p => { if (!(await p.$('#rgc-dock:not([hidden])'))) await p.click('.rgc-btn'); await p.waitForSelector('#rgc-dock:not([hidden])'); };
/* a style read in one go, in the page: $eval finds the element first and reads it in a second step, and the chat list
   may be drawn again in between, which leaves the element found out of the page, its styles all empty */
const css = (p, sel, prop) => p.evaluate(([sel, prop]) => { const el = document.querySelector(sel); return el ? getComputedStyle(el)[prop] : ''; }, [sel, prop]).catch(() => '');
await openChat(C);
check('the chat opens with its lines', await until(async () => /Lovely, I will send you an offer/.test(await text(C, '#rgc-list')), 20000));

/* ── 1. four new nations in a row: one line ── */
const bun = '#rgc-list .rgc-bun.rgc-bun-found';
/* folded, none of the four is drawn on its own (the Games' and the season's own notices are there too) */
const alone = () => C.$$eval('#rgc-list .rgc-l.rgc-sys:not(.rgc-bun)', (l, N) => l.filter(li => N.some(nm => li.textContent.includes(nm + ' has been founded'))).length, NEW);
/* waited for, not read once: the lines written above reach the page's listener a while after their writes are answered,
   not all in one answer, so the newest line on screen (the check before) does not mean the others are. From about
   14:10 UTC on 20 Dec 2026 every CI run read the chat in between: three of the four new nations, two older lines
   not in yet, the setup's welcomes not yet gone; the checks below, which wait, then found the fold of four */
check('four new nations in a row are one line that names them', await until(async () => /4 new nations: Vellmora, Ostrakia, Brindlemark and Saltmere/.test(await text(C, bun)) && (await alone()) === 0, 15000), await text(C, '#rgc-list'));
check('it offers to welcome them all, and to show them', /Welcome all/.test(await text(C, bun + ' [data-rgc="welcome-all"]')) && (await C.getAttribute(bun + ' [data-rgc="bun"]', 'aria-expanded')) === 'false' && /Show all 4/.test(await text(C, bun + ' [data-rgc="bun"]')));
const slimOf = () => C.evaluate(sel => { const li = document.querySelector(sel); if (!li) return { d: 'none found' }; const s = getComputedStyle(li); return { d: s.display, b: s.borderTopWidth, f: li.querySelectorAll('.rgc-bfl .mflag').length }; }, bun).catch(e => ({ err: String(e.message || e).slice(0, 200) }));
let slim = {};
check('it is a slim row: the flags beside the words, no card around it', await until(async () => { slim = await slimOf(); return slim.d === 'grid' && slim.b === '0px' && slim.f === 3; }, 5000), JSON.stringify(slim));
await C.locator('#rgc-dock').screenshot({ path: OUT + '/chat-look-region.png' });
await C.click(bun + ' [data-rgc="bun"]');
check('Show all opens the four, set in under it', await until(async () => (await C.$$('#rgc-list .rgc-l.rgc-sys.rgc-bin')).length === 4) && (await C.getAttribute(bun + ' [data-rgc="bun"]', 'aria-expanded')) === 'true');
const one = '#rgc-list .rgc-l.rgc-sys.rgc-bin.rgc-cmp';
const oneOf = () => C.evaluate(sel => { const li = document.querySelector(sel), sh = li && li.querySelector('.rgc-sh > span'), sx = li && li.querySelector('.rgc-sx');
  return li ? { d: getComputedStyle(li).display, w: sh ? sh.getBoundingClientRect().width : -1, x: sx ? sx.textContent : '' } : { d: 'none found' }; }, one).catch(e => ({ err: String(e.message || e).slice(0, 200) }));
let oneRow = {};
check('each is a slim row too, its kind kept for screen readers', await until(async () => { oneRow = await oneOf(); return oneRow.d === 'grid' && oneRow.w >= 0 && oneRow.w <= 1 && /Vellmora has been founded/.test(oneRow.x); }, 5000), JSON.stringify(oneRow));
await C.locator('#rgc-dock').screenshot({ path: OUT + '/chat-look-unfolded.png' });
await C.click(bun + ' [data-rgc="bun"]');
check('Hide folds them again, the focus kept on the button', await until(async () => (await C.$$('#rgc-list .rgc-bin')).length === 0) && await C.evaluate(() => document.activeElement?.dataset?.rgc === 'bun'));
await C.click(bun + ' [data-rgc="welcome-all"]');
const regIn = await C.evaluate(() => document.getElementById('rgc-h')?.textContent || '');
check('Welcome all writes one welcome to the four in the box, not sent', await until(async () => /^Welcome to .+, @Vellmora, @Ostrakia, @Brindlemark and @Saltmere!$/.test(await C.inputValue('#rgc-x'))) && await C.evaluate(() => document.activeElement?.id === 'rgc-x'), await C.inputValue('#rgc-x') + ' / ' + regIn);
await C.fill('#rgc-x', '');

/* ── 2. your own line, plain names, times and days ── */
const mine = await C.evaluate(() => [...document.querySelectorAll('#rgc-list .rgc-l.me:not(.rgc-sys)')].map(li => ({ you: li.querySelector('.rgc-you')?.textContent || '', nm: li.querySelector('.rgc-nm')?.textContent || '', bg: getComputedStyle(li).backgroundColor, sh: getComputedStyle(li).boxShadow })));
check('your own line keeps your name and wears a You, with a tint and an edge', mine.length >= 2 && mine.every(m => m.you === 'You' && m.nm === 'Quillmark' && m.bg !== 'rgba(0, 0, 0, 0)' && /inset/.test(m.sh)), JSON.stringify(mine));
check('another nation’s line has no You', !(await C.$('#rgc-list .rgc-l:not(.me) .rgc-you')));
const nm = `#rgc-list button.rgc-nm[data-act="visit"][data-id="${uidB}"]`;
check('a name is plain words', (await css(C, nm, 'textDecorationLine')) === 'none');
await C.hover(nm);
check('pointed at, it is underlined (and still opens the page)', (await css(C, nm, 'textDecorationLine')) === 'underline');
const times = await C.$$eval('#rgc-list .rgc-l:not(.rgc-sys) .rgc-lh time', l => l.map(t => ({ x: t.textContent, title: t.title })));
check('a line from two minutes ago says so, and its tooltip has the date and clock time', times.some(t => t.x === '2 min' && /\d\d:\d\d/.test(t.title)), JSON.stringify(times));
check('older than an hour, the clock time as before', times.some(t => /^\d\d:\d\d$/.test(t.x)), JSON.stringify(times));
const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'long' }).format(new Date(now - 3 * DAY));
const days = await C.$$eval('#rgc-list .rgc-day', l => l.map(d => d.textContent.trim()));
check('three days ago is named by its weekday', days.includes(weekday) && days.includes('Today'), JSON.stringify(days));

/* ── 3. each channel's colour, and the head ── */
const send = async () => css(C, '#rgc-send', 'backgroundColor');
const accent = await C.evaluate(() => { const d = document.createElement('i'); d.style.color = 'var(--accent)'; document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; });
check('the Region chat’s Send is in the game’s own colour', (await C.getAttribute('#rgc-dock', 'data-ch')) === 'region' && (await send()) === accent, (await send()) + ' vs ' + accent);
const motif = await C.getAttribute('#rgc-dock', 'data-motif');
check('the Region tab’s head draws the region’s landscape', ['isles', 'peaks', 'forest', 'dunes', 'hills'].includes(motif) && (await C.$eval('.rgc-head', el => getComputedStyle(el, '::before').maskImage || getComputedStyle(el, '::before').webkitMaskImage)) !== 'none', motif);
await chatTab(C, 'world');
check('the World chat has its own colour and a globe', await until(async () => (await C.getAttribute('#rgc-dock', 'data-ch')) === 'world' && (await send()) === 'rgb(47, 95, 179)' && (await C.getAttribute('#rgc-dock', 'data-motif')) === 'globe'), await send());
check('its open tab is underlined in it', (await css(C, '#rgc-cat-world', 'borderBottomColor')) === 'rgb(47, 95, 179)', await css(C, '#rgc-cat-world', 'borderBottomColor'));

/* ── 4. a quiet chat: the empty World chat keeps its words and offers first lines ── */
check('an empty chat keeps its words and offers first lines', await until(async () => /No lines yet\. Say hello to every region\./.test(await text(C, '#rgc-list .rgc-empty')) && (await C.$$('#rgc-list .rgc-empty .rgc-chip')).length === 3), await text(C, '#rgc-list'));
await C.locator('#rgc-dock').screenshot({ path: OUT + '/chat-look-world-quiet.png' });
await C.click('#rgc-list .rgc-chip >> nth=0');
check('a first line fills the box, ready to change or send', await until(async () => /^👋 Hello from .+!$/.test(await C.inputValue('#rgc-x'))) && await C.evaluate(() => document.activeElement?.id === 'rgc-x'), await C.inputValue('#rgc-x'));
check('and is not sent by itself', !(await restListAdmin('rchat/world/chat')).length);
await C.fill('#rgc-x', '');
await C.click('#rgc-tab-region');
check('back on Region: its colour and landscape again', await until(async () => (await C.getAttribute('#rgc-dock', 'data-ch')) === 'region' && (await C.getAttribute('#rgc-dock', 'data-motif')) === motif));
check('a chat that spoke within three hours offers no first lines', !(await C.$('#rgc-list .rgc-quiet')));

/* ── 5. a line sent comes back with a tick; another nation's slides in; a refused one shakes the box ── */
await C.fill('#rgc-x', 'Offer received, thank you!'); await C.press('#rgc-x', 'Enter');
check('your line, back from the server, shows a tick and does not slide', !!(await C.waitForSelector('#rgc-list .rgc-l.me.rgc-sent', { timeout: 15000 }).catch(() => null)) && !(await C.$('#rgc-list .rgc-l.me.rgc-sent.rgc-in')));
check('its time reads now', await until(async () => (await C.$$eval('#rgc-list .rgc-l.me .rgc-lh time', l => l.map(t => t.textContent))).includes('now')));
await sleep(1800);
await openChat(B); await B.fill('#rgc-x', 'Glad to help, neighbour.'); await B.press('#rgc-x', 'Enter');
check('another nation’s new line slides in', !!(await C.waitForSelector('#rgc-list .rgc-l.rgc-in:not(.me)', { timeout: 15000 }).catch(() => null)));
check('sliding, it is animated', (await C.$eval('#rgc-list .rgc-l.rgc-in:not(.me)', el => getComputedStyle(el).animationName).catch(() => 'gone')) !== 'none');
await sleep(1600);
await C.fill('#rgc-x', 'Offer received, thank you!'); await C.press('#rgc-x', 'Enter');
check('the same words again are refused: the box shakes and turns red, the reason under it', !!(await C.waitForSelector('#rgc-form.rgc-bad', { timeout: 15000 }).catch(() => null)) && /just|sent|wrote/i.test(await text(C, '#rgc-msg')) && (await css(C, '#rgc-x', 'borderTopColor')) !== (await css(C, '#rgc-send', 'borderTopColor')), await text(C, '#rgc-msg'));
await C.locator('#rgc-dock').screenshot({ path: OUT + '/chat-look-refused.png' });
await C.fill('#rgc-x', 'x');
check('typing again clears the red edge', await until(async () => !(await C.$('#rgc-form.rgc-bad'))));
await C.fill('#rgc-x', '');

/* ── 6. reduced motion: no slide, no shake ── */
await C.emulateMedia({ reducedMotion: 'reduce' });
const still = await C.evaluate(() => { const li = document.querySelector('#rgc-list .rgc-l:not(.rgc-sys)'), f = document.getElementById('rgc-form'); li.classList.add('rgc-in'); f.classList.add('rgc-shake');
  const a = getComputedStyle(li).animationName, b = getComputedStyle(f).animationName; li.classList.remove('rgc-in'); f.classList.remove('rgc-shake'); return a + ' ' + b; });
check('with reduced motion nothing slides or shakes', still === 'none none', still);
await C.emulateMedia({ reducedMotion: 'no-preference' });

/* ── 7. dark, and on a phone ── */
await C.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
await sleep(200);
check('in the dark theme the World colour is a lighter blue', await (async () => { await chatTab(C, 'world'); const ok = await until(async () => (await send()) === 'rgb(143, 178, 240)'); await C.click('#rgc-tab-region'); return ok; })(), await send());
await until(async () => (await C.getAttribute('#rgc-dock', 'data-ch')) === 'region');
await C.locator('#rgc-dock').screenshot({ path: OUT + '/chat-look-dark.png' });
await C.evaluate(() => { delete document.documentElement.dataset.theme; });
await C.setViewportSize({ width: 390, height: 800 }); await sleep(400);
await C.screenshot({ path: OUT + '/chat-look-phone.png' });
await C.setViewportSize({ width: 1280, height: 900 }); await sleep(200);

/* ── 8. Settings › Sound: a quiet chat's own note, off until chosen ── */
await C.click('#rgc-dock [data-rgc="close"]').catch(() => {});
await nav(C, 'settings'); await C.waitForSelector('#sg'); await C.click('#sg-tab-sound');
check('Sound lists a quiet chat waking up, off until chosen, with Hear it', await until(async () => !!(await C.$('#sg-p-sound [data-sgs="chat"]'))) && !(await C.$eval('#sg-p-sound [data-sgs="chat"]', e => e.checked)) && !!(await C.$('#sg-p-sound [data-act="snd-try"][data-v="chat"]')) && /A quiet chat wakes up/.test(await text(C, '#sg-p-sound')));
await C.click('#sg-p-sound [data-sgs="chat"]');
check('turned on, it is kept on this device', await until(async () => (await C.evaluate(() => JSON.parse(localStorage.getItem('edictum.sfx.p') || '{}').k?.chat)) === 1));
await C.click('#sg-p-sound [data-sgs="chat"]');
check('and off again', await until(async () => (await C.evaluate(() => JSON.parse(localStorage.getItem('edictum.sfx.p') || '{}').k?.chat)) === 0));

await finish();
