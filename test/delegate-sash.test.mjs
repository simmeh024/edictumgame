// The Delegate's sash is gone (bug report VIT-MVAKK, 13 Dec 2026). A Delegate's banner drew a gold bar across its flag
// (.hero.del-sash [data-vt="hero-flag"]::after). A player took it for a plank that no change of flag would shift. The
// owner chose to take it away: the banner's Delegate stamp, and the badge by its name in the chats, mark the Delegate
// already. The flag is drawn as the player made it, and the letter of appointment and the help promise the stamp.
// Run with: npm run test:fx
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const css = src.slice(src.indexOf('<style'), src.indexOf('</style>'));
const fn = name => { const i = src.indexOf('function ' + name + '('); assert.ok(i > 0, name); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && !--d) break; } return src.slice(i, j + 1); };

test('nothing is drawn over the banner\'s flag', () => {
  assert.doesNotMatch(src, /del-sash/, 'no sash class on the banner, and no rule for one');
  assert.doesNotMatch(css, /\[data-vt="hero-flag"\][^{,]*::?(after|before)\s*\{/, 'no layer laid over the flag');
});

test('the letter of appointment and the help promise the stamp, not a sash', () => {
  assert.doesNotMatch(src, /sash on (?:your|the) banner/i);
  assert.match(fn('asmLetterHTML'), /The Delegate’s stamp on your banner/);
  assert.match(src, /readier computer nations, the Delegate’s stamp on the banner/);
});

test('the Delegate\'s banner does carry that stamp', () => {
  const ctx = vm.createContext({
    REG: { id: 'mistral', name: 'Mistral Sea' }, WAC: { pub: null }, wacSeats: () => ({}),
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'),
    heroDelegate: () => 'val', heroChair: () => false, asmMember: () => true, allianceOf: () => null, alRoleOf: () => '', alTitle: () => '',
  });
  vm.runInContext(fn('heroStamps'), ctx);
  const h = ctx.heroStamps({ npc: false }, 'val');
  assert.match(h, /class="hs hs-del"/); assert.match(h, /Delegate/); assert.match(h, /of Mistral Sea/);
  assert.doesNotMatch(ctx.heroStamps({ npc: false }, 'someone'), /hs-del/, 'and no one else\'s');
});
