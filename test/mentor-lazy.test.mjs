// The Mentor Desk's pages as a lazy page (14 December 2026; docs/game-source.md › Lazy pages): Get help, the desk's own
// tabs and the admin portal's Support › Mentors are game/lazy/mentor.js, fetched the first time one is shown, so the
// players who never open them do not download them with the game. The game (game/parts/js/1190-mentor-desk.js) keeps
// the listeners, the pills, the frame and its buttons, the chat's and the board's marks. Here: the game no longer draws
// the pages and asks for the file where they go; every button has exactly one handler, and the game's own buttons work
// before the file has come; and the file, given what the game lends it (cut from the game itself), draws the pages and
// acts on its buttons.
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const ROOT = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, ROOT), 'utf8');
const src = gameSource();
const part = read('game/parts/js/1190-mentor-desk.js');
const lazy = read('game/lazy/mentor.js');
const nwPart = read('game/parts/js/2027-01-13-newcomers.js');
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, 'the game has ' + a.slice(0, 50)); return s.slice(i, j); };
/* the actions a [data-mtr] click handler acts on */
const handler = s => cut(s, "document.addEventListener('click',e=>{\n  const el=e.target.closest&&e.target.closest('[data-mtr]');", '\n});');
const acts = h => [...h.matchAll(/if\(a==='([a-z-]+)'\)/g)].map(m => m[1]);
/* the actions a drawing offers: data-mtr="…" (the frame's tab row: tab, or amb for the ambassador's round) */
const drawn = s => new Set([...s.matchAll(/data-mtr="([a-z-]+)"/g)].map(m => m[1]).concat(/data-mtr="\$\{act\|\|'tab'\}"/.test(s) ? ['tab', 'amb'] : []));

test('the game no longer draws the pages: it asks for the lazy file where they go, and keeps what works without it', () => {
  for (const s of ['Need urgent help? These mentors are online now', 'Take the tour again', 'Applications to become an Edictum Mentor',
    'function mtrReqCard(', 'function mtrMineCard(', 'function mtrApplyHTML(', 'function mtrQsHTML(', 'const MT_TOUR=', "data-mtr-form=\"ask\""]) {
    assert.ok(!src.includes(s), 'not in the game: ' + s); assert.ok(lazy.includes(s), 'in game/lazy/mentor.js: ' + s);
  }
  assert.match(src, /function mtrHelpView\(\)\{\n  mtrListen\(\);const m=lzMod\('mentor'\);if\(m\)return m\.helpView\(\);/);
  assert.match(src, /const m=lzMod\('mentor'\);return m\?m\.deskView\(\):mtrFrame\('mentors',lzWait\('mentor','the Mentor Desk'\)\);/);
  assert.match(src, /function mtaView\(\)\{\n  const m=lzMod\('mentor'\);if\(m\)return m\.mtaView\(\);/);
  assert.match(src, /VIEWS_EXT\.gethelp=\(\)=>mtrHelpView\(\);/); assert.match(src, /VIEWS_EXT\.mentors=\(\)=>mtrDeskView\(\);/);
  /* a player who is not a mentor sees the desk's note without the file being fetched */
  assert.ok(cut(src, 'function mtrDeskView(){', '\n}').indexOf('if(!mtrMay())return') < cut(src, 'function mtrDeskView(){', '\n}').indexOf("lzMod('mentor')"));
  /* what works before the file has come stays: listeners, pills, the frame, the chat's and the board's marks, the bell, the letters */
  for (const s of ['function mtrListen(', 'function mtrPillOf(', 'function mtrFrame(v,body,top){', 'function mtrChatQs(', 'function mtrChatPanel(',
    'function mtrCbMark(', 'function mtrLetter(', 'function mtrDeskLoad(', 'async function mtrDo(', 'function mtaLoad(', 'function adminMentorRole(', 'function gifOpen('])
    assert.ok(src.includes(s), 'in the game: ' + s);
  /* LZ_API comes after the loader makes it, and the wrapped functions are lent as calls */
  assert.ok(src.indexOf('const LZ_API=Object.create(null);') < src.indexOf('LZ_API.mentor=()=>({'));
  for (const f of ['render', 'go', 'toast', 'findNation']) assert.match(src, new RegExp(`LZ_API\\.mentor=\\(\\)=>\\(\\{[^}]*\\b${f}:\\(\\.\\.\\.a\\)=>${f}\\(\\.\\.\\.a\\)`), f);
});

test('every button has one handler, and those the game draws work before the file has come', () => {
  const g = acts(handler(part)), m = acts(handler(lazy));
  assert.deepEqual(g.filter(a => m.includes(a)), [], 'no action is handled twice');
  assert.equal(new Set(g).size, g.length); assert.equal(new Set(m).size, m.length);
  const inGame = drawn(part), inFile = drawn(lazy);
  for (const a of ['tab', 'amb', 'duty', 'take-chat', 'show-chat', 'board-solve', 'chat-alert']) assert.ok(inGame.has(a), 'the game draws ' + a);
  /* the chat's head button: chat-q for a mentor, need for a player (its own handler) */
  assert.match(part, /b\.dataset\.mtr=may\?'chat-q':'need';/); inGame.add('chat-q');
  assert.match(part, /e\.target\.closest\('\[data-mtr="need"\]'\);if\(!el\)return;go\('gethelp'\);/); g.push('need');
  for (const a of inGame) assert.ok(g.includes(a), `the game's own button ${a} is the game's to handle`);
  for (const a of inFile) assert.ok(g.includes(a) || m.includes(a), `the page's button ${a} has a handler`);
  for (const a of m) assert.ok(inFile.has(a), `the file handles only its own buttons (${a})`);
  for (const s of ["const k=t.dataset.mtrF,a=t.dataset.mtrA;", "if(fm.dataset.mtrForm==='ask')", "if(k==='assign'&&t.value)"])
    assert.ok(!part.includes(s) && lazy.includes(s), 'the forms\u2019 handlers went with the forms: ' + s);
});

/* the game's own pieces the file uses, cut from the game, with the rest of the page standing in */
function desk() {
  const head = cut(part, '/* ───────── the Mentor Desk (5 Dec 2026)', '\n/* ── listening ── */');
  const speaks = cut(part, '\nfunction mtrSpeaks(', '\n');
  const frame = cut(part, '\n/* ── the Mentor Desk (#mentors) ── */', '\n/* help questions in the chats');
  const calls = [], on = {}, drawnN = { n: 0 }, went = [];
  const window = {};
  const document = {
    addEventListener: (t, f) => { (on[t] || (on[t] = [])).push(f); },
    getElementById: () => null, querySelector: () => null, querySelectorAll: () => []
  };
  const ctx = vm.createContext({});
  vm.runInContext([
    'const DAY=86400000;let PV=false,OBS=false;',
    'const esc=v=>String(v==null?"":v).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;"}[c]));',
    'const S={uid:"me",mode:"world",view:"gethelp",isOwner:false,nation:{name:"Askerland"},mentors:new Set(),ambs:new Set(),staff:new Set()};',
    'const myId=()=>S.uid;const isAmbId=id=>S.ambs.has(id);const isStaff=id=>S.staff.has(id);const isModId=()=>false;',
    'const findNation=id=>null;const dmFind=id=>null;const xnLoad=()=>{};const uiLang=()=>"en";const rel=()=>"a moment ago";',
    head, speaks, frame,
    /* the newcomers' state, its boxes and their words, as the game has them (2027-01-13-newcomers.js) */
    'const num0=v=>Number(v)||0;const resName=r=>r[0].toUpperCase()+r.slice(1);', cut(nwPart, '\nconst NWM_LOOK=', '\n/* ── the new nation: its letter ── */'), cut(nwPart, '\nfunction nwmFree(', '\n'),
    'const STAFF_PILL="<span class=\\"staff-pill\\">Staff</span>",AMB_PILL="<span class=\\"staff-pill amb\\">Ambassador</span>",MOD_PILL="<span class=\\"staff-pill mod\\">Moderator</span>";',
    'const REG={id:"mer"},REG_BY_ID={},RGC={reg:"mer",list:[]},SUP={msg:{}};',
    'this.S=S;this.MTR=MTR;this.NWM=NWM;this.G={NWM,NWM_BOX,nwmWords,nwmLangW,nwmZone:()=>"UTC",flagSVG:()=>"<svg data-flag></svg>",flagNorm:f=>f,fmtPop:p=>String(p),S,MTR,SUP,RGC,REG,REG_BY_ID,DAY,PV,OBS,AMB_PILL,MOD_PILL,STAFF_PILL,MT_TOPICS,MT_TEAM,MT_TOPIC,MT_OPEN_MAX,MT_OPEN_ST,MT_ST,MT_X,MT_LANGS,MT_ONLINE,MT_TABS,MT_AMB_TABS,',
    '  esc,rel,fmtDate:()=>"5 Dec",fmtTime:()=>"12:00",uiLang,myId,findNation,regName:r=>r||"",rgsOf:()=>null,rgcRoleIc:p=>p,isAmbId,isMentorId,mentorPillOf,',
    '  admShell:(v,b)=>"<main data-v=\\""+v+"\\">"+b+"</main>",admSkel:()=>"",civicRegistered:()=>true,supApi:async()=>null,supRefresh:async()=>{},supRedraw:()=>{},',
    '  mtrNow,mtrName,mtrLangW,mtrMonthKey,mtrLastMonth,mtrMonthW,mtrAmb,mtrOnline,mtrQueue,mtrHeld,mtrSecond,mtrChatQs:()=>[],mtrFrame};',
    'const mtrChatQs=()=>[];',
  ].join('\n'), ctx);
  Object.assign(ctx.G, {
    render: () => { drawnN.n++; }, go: v => { went.push(v); }, toast: () => {},
    mtrDo: (key, d, ok, after) => { calls.push([key, JSON.parse(JSON.stringify(d))]); if (after) after({}); },
    mtrDeskLoad: f => { calls.push(['desk', !!f]); }, mtaLoad: f => { calls.push(['mta', !!f]); },
    mtrCall: async d => { calls.push(['call', JSON.parse(JSON.stringify(d))]); return { until: Date.now() + 9e5 }; }, nwmLoad: f => { calls.push(['nw', !!f]); }, nwmFigLoad: () => { calls.push(['fig']); }, nwmCoverLoad: f => { calls.push(['cover', !!f]); },
    nwmSent: (r, x) => { calls.push(['sent', x]); }, nwmRedraw: () => {}, dmOpen: id => { went.push('dm:' + id); }, uxVisit: id => { went.push('visit:' + id); }
  });
  /* the file takes exactly what the game lends: every name it destructures is in G */
  const taken = /const \{([^}]*)\} = G;/.exec(lazy)[1].split(',').map(s => s.trim());
  for (const k of taken) assert.ok(k in ctx.G, 'the stand-in lends ' + k);
  /* the file runs on its own, as in a browser: it sees the page's globals and G, nothing of the game's */
  const later = [];
  vm.runInContext(lazy, vm.createContext({ window, document, localStorage: { getItem: () => null, setItem: () => {} }, CSS: { escape: s => s }, setTimeout: f => { later.push(f); } }));
  const M = window.EdictumLazy.mentor(ctx.G);
  const fire = (t, e) => (on[t] || []).forEach(f => f(e));
  const press = (mtr, data = {}) => fire('click', { target: { closest: q => (q === '[data-mtr]' ? { dataset: { mtr, ...data } } : null) } });
  const nwp = (nwm, data = {}) => fire('click', { target: { closest: q => (q === '[data-nwm]' ? { dataset: { nwm, ...data } } : null) } });
  return { M, ctx, nwp, NWM: ctx.NWM, S: ctx.S, MTR: ctx.MTR, calls, on, fire, press, drawn: drawnN, went, later };
}

test('Get help, from the file: nobody online, a request, and the way to apply', () => {
  const D = desk(); D.MTR.appRead = true;
  const h = D.M.helpView();
  assert.match(h, /<h1>Get help<\/h1>/); assert.match(h, /No mentor is online just now/);
  assert.match(h, /<form class="mtr-form" id="mtr-ask" data-mtr-form="ask">/); assert.match(h, /<select class="input" id="mtr-topic" data-mtr-f="topic">/);
  assert.match(h, /Become a mentor/); assert.match(h, /data-mtr="apply-open"/);
  /* a mentor on duty: ask them directly */
  D.S.mentors = new Set(['m1']); D.MTR.mentors = new Map([['m1', { nm: 'Mentorland', lang: ['en'] }]]); D.MTR.duty = new Map([['m1', { on: true, t: Date.now() }]]);
  assert.match(D.M.helpView(), /These mentors are online now[\s\S]*data-mtr="ask-to" data-id="m1"/);
  D.press('ask-to', { id: 'm1' }); assert.equal(D.MTR.f.to, 'm1'); assert.equal(D.drawn.n, 1);
  assert.match(D.M.helpView(), /<h2 id="mtr-ask-h">Ask Mentorland<\/h2>/);
  /* the question as it is typed, then sent */
  D.fire('input', { target: { closest: () => ({}), dataset: { mtrF: 'x' }, value: 'How do I build a port?' } });
  assert.equal(D.MTR.f.x, 'How do I build a port?');
  D.fire('submit', { target: { dataset: { mtrForm: 'ask' } }, preventDefault() {} });
  assert.deepEqual(D.calls.at(-1), ['ask', { op: 'mtAsk', topic: 'start', x: 'How do I build a port?', lang: 'en', to: 'm1' }]);
  D.press('apply-open'); assert.equal(D.MTR.applyOpen, true); assert.match(D.M.helpView(), /<form class="mtr-form" id="mtr-apply" data-mtr-form="apply">/);
});

/* VIT-50A96: the first reply by a moderator took the whole page down, "MOD_PILL is not defined" */
test('Get help, from the file: a reply by anyone who may answer is drawn with their own pill', () => {
  const D = desk(); D.MTR.appRead = true; D.S.mentors = new Set(['m1']);
  const now = Date.now(), answers = [['mentor', 'm1', 'Mentorland'], ['amb', 'a1', 'Ambassadia'], ['mod', 'o1', 'Moderatia'], ['admin', 's1', 'Adminia']];
  D.MTR.mine = [{ id: 'r1', by: 'me', nm: 'Askerland', reg: 'mer', lang: 'en', topic: 'econ', x: 'Where is iron?', t: now, la: now, st: 'claimed', aw: 'p', m: 'm1', mnm: 'Mentorland', mr: 'mentor',
    msgs: [{ a: 'p', by: 'me', nm: 'Askerland', x: 'Where is iron?', t: now }, ...answers.map(([r, by, nm]) => ({ a: 'm', by, nm, r, x: 'An answer', t: now }))] }];
  const h = D.M.helpView(), pill = nm => new RegExp(`<b>${nm}</b>([^\\n]*?) <time`).exec(h)[1];
  assert.match(pill('Mentorland'), /mentor/); assert.match(pill('Ambassadia'), />Ambassador</);
  assert.match(pill('Moderatia'), />Moderator</); assert.match(pill('Adminia'), />Staff</);
});

/* 2 Jan 2027: admins and moderators cannot win the award (functions/mentors.js mtPickWinner), so the page never says so */
test('Mentor of the Month, from the file: thanks count for a mentor or an ambassador, never for a moderator or an admin', () => {
  const D = desk(), now = Date.now(); D.MTR.appRead = true;
  const ask = mr => {
    D.MTR.mine = [{ id: 'r1', by: 'me', nm: 'Askerland', reg: 'mer', lang: 'en', topic: 'econ', x: 'Where is iron?', t: now, la: now, st: 'answered', aw: 'p', m: 'x1', mnm: 'Helperia', mr, msgs: [] }];
    D.MTR.ask = { id: 'r1', k: 'solve' };
    return /<p>(Did it help\?[^<]*)<\/p>/.exec(D.M.helpView())[1];
  };
  for (const r of ['mentor', 'amb']) assert.equal(ask(r), 'Did it help? You can thank Helperia: it counts towards Mentor of the Month.', r);
  for (const r of ['mod', 'admin']) assert.equal(ask(r), 'Did it help? You can thank Helperia.', r);
  D.S.mentors = new Set(['me']); D.S.view = 'mentors'; D.MTR.tab = 'stats';
  assert.match(D.M.deskView(), /Admins and moderators cannot win it\./);
});

test('the Mentor Desk, from the file: the frame the game draws, the tab, and the tour above it', () => {
  const D = desk();
  D.S.mentors = new Set(['me']); D.S.view = 'mentors';
  D.MTR.queue = [{ id: 'r1', by: 'p1', nm: 'Askerland', reg: 'mer', lang: 'en', topic: 'econ', x: 'Where is iron?', t: 1, la: 1, st: 'open', msgs: [], src: 'page' }];
  let h = D.M.deskView();
  assert.match(h, /<div class="mtr mtr-desk" data-v="mentors">/); assert.match(h, /<h1>Mentor Desk<\/h1>/);
  assert.match(h, /data-mtr="tab" data-v="queue" aria-selected="true"/); assert.match(h, /data-mtr="duty"/);
  assert.match(h, /Where is iron\?[\s\S]*data-mtr="take" data-id="r1"/);
  assert.ok(!h.includes('mtr-tour'), 'no tour unless it is on');
  assert.deepEqual(D.calls.at(-1), ['desk', false], 'the desk reads its figures');
  D.MTR.tour = 1; h = D.M.deskView();
  assert.match(h, /<aside class="mtr-tour"[\s\S]*A tour · 1 of 5[\s\S]*<\/aside>\s*<div class="mtr-body"/, 'the tour, between the tabs and the body');
  D.press('tour', { v: '1' }); assert.equal(D.MTR.tour, 2);
  D.press('tour', { v: '0' }); assert.equal(D.MTR.tour, 0);
  D.press('take', { id: 'r1' }); assert.deepEqual(D.calls.at(-1), ['take', { op: 'mtTake', id: 'r1' }]); assert.equal(D.MTR.tab, 'mine');
  /* the game's own buttons are not the file's: nothing happens here for them */
  const n = D.calls.length; D.press('duty'); D.press('take-chat', { id: 'q1', rc: 'mer' }); D.press('tab', { v: 'qs' });
  assert.equal(D.calls.length, n); assert.equal(D.MTR.tab, 'mine');
});

test('Newcomers, from the file: the list, the letter and its box, and one\u2019s own newcomers', () => {
  const D = desk(), now = Date.now(); D.S.mentors = new Set(['me']); D.S.view = 'mentors'; D.MTR.tab = 'new';
  let h = D.M.deskView(); assert.match(h, /Reading the list/); assert.deepEqual(D.calls.find(c => c[0] === 'nw'), ['nw', false]);
  const row = (uid, o = {}) => ({ uid, name: uid, reg: 'mer', pop: 1, f: now - 6e4, t: now, on: now, st: '', ...o });
  D.NWM.desk = { reg: 'mer', left: 7, mine: [{ uid: 'm1', name: 'Mineland', reg: 'mer', f: now - 5 * 864e5, at: now - 5 * 864e5, save: now, on: now, rp: now, sn: 0, bx: 'b', o1: 1, o2: 0 }, { uid: 'm2', name: 'Quietland', reg: 'sea', f: 1, at: 1, save: 2, on: 0, rp: 0, sn: 5, bx: '' }],
    rows: [row('Free<b>'), row('Held', { st: 'hold', by: 'x', nm: 'Otherland', until: now + 9e5 }), row('Done', { st: 'done', by: 'x', nm: 'Otherland', at: now, wrote: true }), row('Later', { reg: 'sea', from: now + 3 * 6e4 - 500 }), row('Swap', { reg: 'sea', st: 'other', by: 'me' }), row('Left', { reg: 'sea', st: 'other', left: true, by: 'me' })] };
  h = D.M.deskView();
  assert.match(h, /data-v="new" aria-selected="true">Newcomers <span class="rgn-tab-n">1</); assert.match(h, /Free&lt;b&gt;/); assert.ok(!h.includes('Free<b>'));
  assert.match(h, /data-nwm="hold" data-id="Free&lt;b&gt;">Write a welcome/); assert.match(h, /Otherland is writing to it/); assert.match(h, /sea’s own mentor goes first\. Yours in 3 min\./);
  assert.match(h, /Asks for another mentor/); assert.ok(!/data-nwm="hold" data-id="Swap"/.test(h), 'not by the mentor they had'); assert.match(h, /Its mentor has stopped/); assert.match(h, /data-nwm="hold" data-id="Left"/, 'one who has the role again may'); assert.match(h, /Already welcomed \(1\)/);
  assert.match(h, /Mineland[\s\S]*Wrote back[\s\S]*Came back another day[\s\S]*Half the box opened/); assert.match(h, /Quietland[\s\S]*Read your letter[\s\S]*Gone quiet/);
  /* taken: what it has done, one's own saved welcome with its name in it, and the line for it alone */
  D.MTR.stats = { wl: 'Hello {name}!\n\nI am here to help.' }; D.nwp('hold', { id: 'Free' }); assert.deepEqual(D.calls.at(-2), ['nwhold', { op: 'nwHold', uid: 'Free' }]);
  D.NWM.hold = { uid: 'Free', name: 'Freeland', until: now + 9e5, left: 7, box: '', about: { cap: 'Porta', cities: 2, motto: 'On', fx: ['tea is free'], flag: {} } };
  h = D.M.deskView(); assert.match(h, /Its capital is <b>Porta<\/b>, one of 2 cities\./); assert.match(h, /tea is free/); assert.match(h, /data-flag/); assert.match(h, /30 timber and 30 iron/); assert.match(h, /2 land credits/); assert.match(h, /7 of your 20 boxes/);
  D.nwp('send'); assert.match(D.MTR.err, /Add a line for this nation only/);
  D.fire('input', { target: { dataset: { nwmF: 'p' }, value: 'Porta is a lovely name.', closest: () => null } }); D.nwp('send');
  const sent = D.calls.find(c => c[0] === 'nwsend')[1]; assert.equal(sent.x, 'Hello Freeland!\n\nPorta is a lovely name.\n\nI am here to help.'); assert.equal(sent.box, 'b'); assert.ok(!D.calls.some(c => c[0] === 'call' && c[1].op === 'nwWords'), 'a welcome that has not changed is not saved again');
  /* no box can go: the letter goes without it */
  D.NWM.hold = { uid: 'Free', name: 'Freeland', until: now + 9e5, left: 0, box: 'day', why: 'No more today.', about: { fx: [], shut: true } }; h = D.M.deskView(); assert.match(h, /No more today\./); assert.match(h, /Its laws are classified/);
  D.nwp('send'); assert.equal(D.calls.filter(c => c[0] === 'nwsend').at(-1)[1].box, '');
  D.nwp('write', { id: 'm1' }); D.nwp('view', { id: 'm1' }); assert.deepEqual(D.went.slice(-3), ['dm:m1', 'nation', 'visit:m1']);
  /* the portal draws the same list */
  assert.match(D.M.newView(), /^<div class="mtr">[\s\S]*My newcomers/);
});

test('Newcomers, from the file: the figures say when there are too few to tell', () => {
  const D = desk(); D.S.mentors = new Set(['me']); D.S.view = 'mentors'; D.MTR.tab = 'stats'; assert.match(D.M.deskView(), /Counting the newcomers/);
  const k = (n, k2) => ({ n, k: k2 }); D.NWM.fig = { mine: { n: 3, got: 3, fast: 1, rep: 2, keptGot: k(0, 0), keptNot: k(0, 0), keptOn: k(0, 0), keptOff: k(0, 0) }, all: { n: 200, got: 50, fast: 20, rep: 25, keptGot: k(40, 20), keptNot: k(100, 25), keptOn: k(5, 4), keptOff: k(30, 6) } };
  const h = D.M.deskView(); assert.match(h, /50 of 200 \(25%\) new nations/); assert.match(h, /With a welcome<\/th><td>20 of 40 \(50%\)/); assert.match(h, /4 of 5: too few to say yet/); assert.match(h, /none yet/); assert.ok(!/NaN|undefined/.test(h));
});

test('Newcomers, from the file: handing one over, what is handed to you, and the language', () => {
  const D = desk(), now = Date.now(); D.S.mentors = new Set(['me']); D.S.view = 'mentors'; D.MTR.tab = 'new'; D.MTR.mentors.set('h1', { nm: 'Helperia', reg: 'sea' });
  const mine = (uid, o = {}) => ({ uid, name: uid, reg: 'mer', f: now - 8 * 864e5, at: now - 8 * 864e5, save: now, on: now, rp: now, sn: 5, bx: '', until: now + 864e5, ...o });
  D.NWM.desk = { reg: 'mer', left: 7, hrs: false, rows: [{ uid: 'F1', name: 'Frland', reg: 'mer', pop: 1, f: now, t: now, on: now, st: '', lg: 'fr' }, { uid: 'G1', name: 'Gaveland', reg: 'sea', pop: 1, f: now, t: now, on: now, st: 'other', gave: true, by: 'me' }],
    mine: [mine('m1', { th: now }), mine('m2', { o: { to: 'h1', nm: 'Helperia', t: now } }), mine('m3', { until: now - 1 })], give: [{ uid: 'g1', name: 'Givenland', reg: 'sea', f: now, save: now, on: 0, by: 'h1', nm: 'Helperia', t: now, x: 'Likes <trade>', lg: 'es' }] };
  let h = D.M.deskView(); assert.match(h, /Newcomers <span class="rgn-tab-n">2</, 'the one handed over counts'); assert.match(h, /Handed to you[\s\S]*Givenland[\s\S]*Reads Spanish[\s\S]*Helperia asked[\s\S]*Likes &lt;trade&gt;[\s\S]*data-nwm="hold" data-id="g1"[\s\S]*I cannot take it/);
  assert.match(h, /Frland[\s\S]{0,80}Reads French|Reads French/); assert.match(h, /Needs another mentor/); assert.match(h, /data-nwm="hold" data-id="G1"/, 'its old mentor may take it back'); assert.match(h, /Thanked you/); assert.match(h, /Still playing after a week/); assert.match(h, /You asked Helperia to take over/); assert.ok(!/data-nwm="give" data-id="m[23]"/.test(h)); assert.match(h, /data-nwm="hours">Add your hours/);
  D.nwp('give', { id: 'm1' }); h = D.M.deskView(); assert.match(h, /Who takes over m1\?[\s\S]*Anyone: put it back on the list[\s\S]*Helperia · sea/); D.fire('change', { target: { dataset: { nwmF: 'gt' }, value: 'h1', closest: () => null } }); D.fire('input', { target: { dataset: { nwmF: 'gx' }, value: ' Be kind. ', closest: () => null } });
  D.nwp('give-yes', { id: 'm1' }); assert.deepEqual(D.calls.find(c => c[0] === 'nwgive')[1], { op: 'nwGive', uid: 'm1', to: 'h1', x: 'Be kind.' }); D.nwp('give-back', { id: 'm2' }); assert.deepEqual(D.calls.find(c => c[0] === 'nwno')[1], { op: 'nwNo', uid: 'm2' });
  /* a letter to somebody who reads French: that welcome, its example, and what the mentor before wrote */
  D.MTR.stats = { wl: 'Hello {name}', wlfr: 'Bonjour {name}' }; D.NWM.w = null; D.NWM.hold = { uid: 'F1', name: 'Frland', until: now + 9e5, left: 0, box: 'day', lg: 'fr', from: { nm: 'Helperia', x: 'My letter', note: 'A note' }, about: { fx: [] } }; h = D.M.deskView();
  assert.match(h, /Frland reads French best/); assert.match(h, /Bonjour \{name\}<\/textarea>/); assert.match(h, /data-nwm="ex" data-l="fr"/); assert.match(h, /Helperia was its mentor before you[\s\S]*A note[\s\S]*My letter/); D.nwp('ex', { l: 'fr', v: '0' }); assert.match(D.NWM.w, /^Bonjour \{name\}, et bienvenue/); D.NWM.keep = true; D.fire('input', { target: { dataset: { nwmF: 'p' }, value: 'Votre capitale est belle.', closest: () => null } }); D.nwp('send'); assert.equal(D.calls.find(c => c[0] === 'call' && c[1].op === 'nwWords')[1].l, 'fr');
});

test('the hours, from the file: one’s own, and where nobody is around', () => {
  const D = desk(); D.S.mentors = new Set(['me']); D.S.view = 'mentors'; D.MTR.tab = 'stats'; let h = D.M.deskView(); assert.match(h, /No hours chosen yet\./); assert.match(h, /Counting the hours/);
  const b = { dataset: { nwm: 'hr', k: 'd', h: '23' }, setAttribute: () => {} }; D.fire('click', { target: { closest: q => (q === '[data-nwm]' ? b : null) } }); b.dataset.h = '0'; D.fire('click', { target: { closest: q => (q === '[data-nwm]' ? b : null) } });
  h = D.M.deskView(); assert.match(h, /Weekdays: 23:00–01:00\./, 'over midnight is one span'); D.nwp('hr-save'); assert.deepEqual(D.calls.find(c => c[0] === 'nwhours')[1], { op: 'nwHours', d: 1 << 23 | 1, e: 0, z: 'UTC' });
  const z = () => Array(24).fill(0), C = D.NWM.cover = { n: 2, of: 5, days: 30, m: { d: z().map((_, i) => i < 12 ? 1 : 0), e: z().fill(1) }, f: { d: z().fill(1), e: z().fill(1) } }; h = D.M.deskView();
  assert.match(h, /Nobody is usually around on weekdays \(12:00–00:00\)\. 36% of new nations are founded in those hours\./); assert.match(h, /2 of the 5 on the desk/); assert.equal((h.match(/class="c gap"/g) || []).length, 12); assert.match(h, /12:00 to 13:00: 1 nations founded a day, nobody around/); assert.match(h, /The same as a table/); assert.ok(!/NaN|undefined/.test(h));
  C.m.d.fill(2); assert.match(D.M.deskView(), /Somebody is usually around at every hour/); C.n = 0; C.m = { d: z(), e: z() }; h = D.M.deskView(); assert.match(h, /Nobody has given their hours yet/); assert.ok(!h.includes('class="c gap"'));
});

test('Support › Mentors, from the file: the applications, the mentors and the month', () => {
  const D = desk();
  D.S.isOwner = true; D.S.view = 'admin-mentors';
  assert.match(D.M.mtaView(), /<main data-v="admin-mentors"><p class="eyebrow">Support<\/p><h1 class="display">Mentors<\/h1>/);
  D.later.forEach(f => f()); assert.deepEqual(D.calls.at(-1), ['mta', false], 'it reads the applications');
  D.MTR.adm.apps = [{ uid: 'p9', nm: 'Hopefulia', reg: 'mer', t: 1, lang: ['en'], why: 'I like helping', exp: 'Trade', when: 'Evenings', st: 'new', en: [] }];
  D.MTR.adm.list = [{ uid: 'm1', nm: 'Mentorland', reg: 'mer', lang: ['fr'], stats: { ans: 3, kept: 4, hrs: { d: 1 << 9, e: 0, z: 'UTC' } } }]; D.MTR.adm.done = []; D.MTR.adm.at = Date.now();
  const h = D.M.mtaView();
  assert.match(h, /Applications <span class="chip">1<\/span>/); assert.match(h, /Hopefulia/); assert.match(h, /data-mta="ok" data-uid="p9" disabled/);
  assert.match(h, /Mentors <span class="chip">1<\/span>/); assert.match(h, /Mentorland/); assert.match(h, /Français/); assert.match(h, /4 newcomers who stayed/); assert.match(h, /Usually around weekdays 09:00–10:00/); assert.match(h, /Who is around when nations are founded/);
});
