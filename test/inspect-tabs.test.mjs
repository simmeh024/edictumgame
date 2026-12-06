// Inspect player on a page of its own (5 Dec 2026; game/edictum.html, "the player page"): a sticky header with the
// actions, a "Worth a look" strip, six tabs, one Roles row, one Give panel, and a timeline that filters and shows ten
// at a time. Checked with the game's own code, cut from its source. Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const src = readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
function fn(name) {
  const at = src.indexOf('\nfunction ' + name + '(');
  assert.ok(at >= 0, name + ' is found');
  let i = src.indexOf('{', at), depth = 0;
  for (; i < src.length; i++) { const ch = src[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return src.slice(at + 1, i + 1);
}
const line = start => { const i = src.indexOf('\n' + start); assert.ok(i >= 0, start + ' is found'); return src.slice(i + 1, src.indexOf('\n', i + 1)).replace(/^const /, 'var '); };
const DAY = 86400000;

function page(extra = {}) {
  const ctx = vm.createContext({ ADMX: {}, S: { uid: 'me' }, DAY, Date, Math, JSON, Object, Array, String, Number,
    esc: s => String(s), adminTime: t => 'T' + t, admEdict: id => id, REPORT_WHY: { chat: 'Chat' }, ...extra });
  vm.runInContext([line('const ADM_PTABS='), line('const admPtab='), line('const ADM_PRODUCT='), line('const admProd='), line('const ADP_TLK='), line('const admEvList='),
    fn('admFlags'), fn('admEvents'), fn('adminTimeline')].join('\n'), ctx);
  return ctx;
}

test('six tabs, in order, and an unknown tab opens the Overview', () => {
  const G = page();
  assert.deepEqual(JSON.parse(JSON.stringify(G.ADM_PTABS.map(t => t[0]))), ['overview', 'nation', 'money', 'history', 'staff', 'mod']);
  G.ADMX.ptab = 'mod'; assert.equal(G.admPtab(), 'mod');
  G.ADMX.ptab = 'nope'; assert.equal(G.admPtab(), 'overview');
});

test('Worth a look names what needs a look, each with the tab that has it', () => {
  const G = page(), now = Date.now();
  const p = { banned: true, reports: { against: [{ t: now - DAY }, { t: now - 2 * DAY }, { t: now - 30 * DAY }] },
    alts: [{ name: 'Northmark' }, { name: '' }], account: { disabled: true },
    purchases: { tx: [{ ok: true, refund: 'duplicate', adj: [] }, { ok: false, adj: [{ action: 'chargeback' }] }] },
    rc: { h: 'dev' }, watch: { why: 'x' } };
  assert.deepEqual(JSON.parse(JSON.stringify(G.admFlags(p))), [
    ['Banned', 'mod'], ['2 reports in the last 7 days', 'history'], ['Same address as Northmark and 1 more', 'money'],
    ['Account disabled', 'money'], ['Refund asked', 'money'], ['A purchase not delivered', 'money'], ['Chargeback', 'money'],
    ['Recruit held: same device', 'nation'], ['On the watchlist', 'mod']]);
  assert.deepEqual(JSON.parse(JSON.stringify(G.admFlags({ reports: { against: [{ t: now - 9 * DAY }] }, purchases: { tx: [{ ok: true, adj: [] }] } }))), [], 'a quiet player has no strip');
  assert.equal(G.admFlags({ rename: true, hidden: true })[0][0], 'Hidden until a new name', 'one moderation flag, the strongest');
});

test('the timeline shows ten, then the rest; a filter keeps one kind, with counts on each', () => {
  const G = page(), s = (t, i) => ({ t, device: 'phone', status: 'ok' });
  const p = { sessions: Array.from({ length: 22 }, (_, i) => s(1000 + i)), purchases: { tx: [{ t: 5000, product: 'bfpack', adj: [] }] },
    reports: { tickets: [{ t: 4000, topic: 'Lost save' }] } };
  let h = G.adminTimeline(p);
  assert.equal((h.match(/<li>/g) || []).length, 10);
  assert.match(h, /Show 14 more/);
  assert.match(h, /data-v="all" aria-pressed="true">All · 24</);
  assert.match(h, />Play · 22</); assert.match(h, />Money · 1</); assert.match(h, />Reports · 1</);
  assert.ok(!/data-v="staff"/.test(h), 'no button for a kind with nothing in it');
  assert.ok(h.indexOf('Bought Black Friday Pack') < h.indexOf('Support ticket'), 'newest first');
  G.ADMX.tlMore = true; h = G.adminTimeline(p);
  assert.equal((h.match(/<li>/g) || []).length, 24); assert.ok(!/Show \d+ more/.test(h));
  G.ADMX.tlF = 'money'; h = G.adminTimeline(p);
  assert.equal((h.match(/<li>/g) || []).length, 1); assert.match(h, /data-v="money" aria-pressed="true"/);
  G.ADMX.tlF = 'staff'; h = G.adminTimeline(p);
  assert.match(h, /data-v="all" aria-pressed="true"/, 'a filter with nothing left falls back to All');
  assert.match(G.adminTimeline({}), /Nothing recorded yet/);
});

test('the page: its own place, a link per tab, every panel drawn and the others hidden', () => {
  const body = fn('adminPlayerDetail');
  assert.match(body, /role="tabpanel" id="adp-p-\$\{k\}" aria-labelledby="adp-t-\$\{k\}"\$\{k===cur\?'':' hidden'\}/);
  for (const k of ['overview', 'nation', 'money', 'history', 'staff', 'mod']) assert.ok(body.includes(`panel('${k}',`), 'a panel for ' + k);
  assert.match(src, /VIEW_HASH_FN\['admin-players'\]=\(\)=>ADMX\.player\?'admin-players\/'\+encodeURIComponent\(ADMX\.player\.uid\)\+\(admPtab\(\)!=='overview'\?'\/'\+admPtab\(\):''\):'admin-players';/);
  assert.match(src, /try\{admShow\(await adminRequest\(\{op:'player',uid:id\}\)\);\}/, 'Inspect in the portal opens the page');
  assert.match(fn('adminExtraView'), /data-act="adp-back"/, 'with Back');
  assert.equal((src.match(/id="admin-packs"/g) || []).length, 1, 'what they own is listed once');
  assert.ok(!/function adminWikiRole\(|function adminAmbRole\(|function adminModRole\(/.test(src), 'the three role sections became one Roles row');
  const roles = fn('adminRoles');
  for (const a of ['admin-modrole', 'admin-ambrole', 'admin-wikirole']) assert.ok(roles.includes(`sw('${a}'`), a + ' is a switch');
  assert.match(fn('adminMentorRole'), /role="switch" class="adp-sw"[^>]*data-mta="set"/);
  assert.match(fn('adminGive'), /\$\{form\('club',adminClub\(p\)\)\}\$\{form\('pack',adminPacks\(p\)\)\}\$\{form\('land',adminLand\(p\)\)\}\$\{admOwns\(p\)\}/);
});
