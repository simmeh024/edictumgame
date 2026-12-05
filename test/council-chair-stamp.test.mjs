// The Council Chair's stamp on a nation's card (game/edictum.html, heroStamps + heroChair), 5 Dec 2026: Lavrya of Saffron
// Coast was voted Chair of the World Assembly Council. A gold stamp with a gavel stands for the Delegate's stamp on the one
// nation the Council's public record names as chair (council/state ch: the chair's region, whose seat holder is the chair),
// and only while it is still its region's Delegate. It goes when either seat goes.
// Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const src = readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
const fn = name => { const i = src.indexOf('function ' + name + '('); assert.ok(i > 0, name); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && !--d) break; } return src.slice(i, j + 1); };
const line = re => { const m = src.match(re); assert.ok(m, String(re)); return m[0]; };

/* the page's own pieces: the Council's record readers, the gavel, heroChair and heroStamps */
function kit({ pub = null, reg = 'saffron', delegate = 'lav', member = true } = {}) {
  const ctx = vm.createContext({
    REG: { id: reg, name: reg === 'saffron' ? 'Saffron Coast' : 'Greywater' }, WAC: { pub },
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'),
    heroDelegate: () => delegate, asmMember: () => member, allianceOf: () => null, alRoleOf: () => '', alTitle: () => '',
  });
  vm.runInContext([line(/\nconst wacSeats=[^\n]+/).trim(), fn('wacChairReg'), fn('wacChairId'), fn('wacGavelSVG'), fn('heroChair'), fn('heroStamps')].join('\n'), ctx);
  return ctx;
}
const pubOf = (chReg, seats) => ({ ch: chReg ? { reg: chReg, id: (seats[chReg] || {}).id, nm: 'x' } : null, seats });
const SEATS = { saffron: { id: 'lav', nm: 'Lavrya' }, greywater: { id: 'gw', nm: 'Greywater nation' } };
const stamps = (ctx, id, n = {}) => ctx.heroStamps({ npc: false, ...n }, id);

test('the chair wears the gold Council Chair stamp with a gavel, in place of the Delegate\'s', () => {
  const k = kit({ pub: pubOf('saffron', SEATS) });
  const h = stamps(k, 'lav');
  assert.match(h, /class="hs hs-chair"/);
  assert.match(h, /Council Chair/); assert.match(h, /World Assembly/); assert.match(h, /Delegate of Saffron Coast/);
  assert.match(h, /<svg[^>]*viewBox="0 0 24 24"/, 'the gavel');
  assert.doesNotMatch(h, /hs-del/, 'the chair\'s stamp supersedes the Delegate\'s');
  assert.doesNotMatch(h, /hs-asm/, 'and the member\'s');
});

test('no one else wears it: another nation of the region, a computer nation, or the chair seen from another region', () => {
  const k = kit({ pub: pubOf('saffron', SEATS), member: true });
  assert.doesNotMatch(stamps(k, 'someone'), /hs-chair/, 'a member of the chair\'s region');
  assert.doesNotMatch(stamps(k, 'lav', { npc: true }), /hs-chair/, 'a computer nation');
  const g = kit({ pub: pubOf('saffron', SEATS), reg: 'greywater', delegate: 'gw' });
  assert.doesNotMatch(stamps(g, 'gw'), /hs-chair/, 'another region\'s Delegate');
  assert.match(stamps(g, 'gw'), /hs-del/, 'who keeps its Delegate\'s stamp');
});

test('losing the Delegate\'s seat takes the chair\'s stamp at once, even before the Council\'s record is read again', () => {
  const k = kit({ pub: pubOf('saffron', SEATS), delegate: 'newdel' });
  const h = stamps(k, 'lav');
  assert.doesNotMatch(h, /hs-chair|hs-del/); assert.match(h, /hs-asm/, 'a member again');
  assert.doesNotMatch(stamps(k, 'newdel'), /hs-chair/, 'the new Delegate has it only once the record gives the chair to it');
  assert.match(stamps(k, 'newdel'), /hs-del/);
  /* the server gives the chair to the region's new Delegate (functions/council.js: the chair as the seats stand) */
  const r = kit({ pub: pubOf('saffron', { ...SEATS, saffron: { id: 'newdel', nm: 'New' } }), delegate: 'newdel' });
  assert.match(stamps(r, 'newdel'), /hs-chair/); assert.doesNotMatch(stamps(r, 'lav'), /hs-chair/);
});

test('losing the chair takes it too: another region chairs, the chair is empty, or the record has not come', () => {
  assert.doesNotMatch(stamps(kit({ pub: pubOf('greywater', SEATS) }), 'lav'), /hs-chair/);
  assert.match(stamps(kit({ pub: pubOf('greywater', SEATS) }), 'lav'), /hs-del/, 'back to the Delegate\'s stamp');
  assert.doesNotMatch(stamps(kit({ pub: pubOf('', SEATS) }), 'lav'), /hs-chair/);
  assert.doesNotMatch(stamps(kit({ pub: null }), 'lav'), /hs-chair/);
  assert.doesNotMatch(stamps(kit({ pub: { ch: { reg: 'saffron', id: 'lav' }, seats: {} } }), 'lav'), /hs-chair/, 'a chair whose seat is gone from the record');
});

test('the stamp is gold in both themes, and a visited nation\'s page is drawn again when the record comes', () => {
  assert.match(src, /\n\.hs-chair\{--hs-ink:#[0-9a-f]{6};/, 'a gold ink');
  assert.match(src, /:root\[data-theme="dark"\] \.hs-chair\{--hs-ink:#[0-9a-f]{6}\}/);
  assert.match(src, /@media \(prefers-color-scheme: dark\)\{:root:not\(\[data-theme="light"\]\) \.hs-chair\{--hs-ink:#[0-9a-f]{6}\}\}/);
  assert.match(fn('wacPubSet'), /\['council','world','region','nation','visit'\]\.includes\(S\.view\)/);
});
