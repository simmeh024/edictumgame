// The Community Board, part three (game/parts/js/2026-12-15-board-features.js, functions/board.js, 15 December 2026):
// a poll as the author sends it, the steps in which views reach the topic, YouTube and Spotify links on a line of their
// own (a plain button until the reader presses play), and the page's frame-src that lets those two players in.
//   node --test test/board-features.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
import { pollIn, vwStep, CB_POLL_O, CB_SS } from '../functions/board.js';

const game = gameSource();
const START = '/* ── YouTube and Spotify', END = '/* the editor\'s Media button';
const at = game.indexOf(START), end = game.indexOf(END, at);
assert.ok(at > 0 && end > at, 'the players’ part of the board');
const ctx = vm.createContext({ CB: { emb: new Set() }, esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'),
  cbEmbedOf: () => ({ k: 'flag' }), cbEmbedHTML: () => '<p>older embed</p>' });
vm.runInContext(game.slice(at, end) + '\nthis.X={cbfMedia,cbfStart,cbEmbedOf,cbEmbedHTML};', ctx);
const { cbfMedia, cbfStart, cbEmbedOf, cbEmbedHTML } = ctx.X;
const plain = o => JSON.parse(JSON.stringify(o));

test('a poll: two to eight different answers, open one to fourteen days, the title as its question when it has none', () => {
  assert.equal(pollIn({}, 'T'), null);
  assert.deepEqual(pollIn({ poll: { o: ['Yes', ' No ', 'yes', 'Yes'] } }, 'Shall we?'), { q: 'Shall we?', o: ['Yes', 'No', 'yes'], days: 7 });
  assert.equal(pollIn({ poll: { q: 'Q', o: ['a', 'b'], days: 99 } }, 'T').days, 14);
  assert.equal(pollIn({ poll: { q: 'Q', o: ['a', 'b'], days: 0 } }, 'T').days, 1);
  assert.throws(() => pollIn({ poll: { o: ['a', ' a '] } }, 'T'), /at least two/);
  assert.throws(() => pollIn({ poll: { o: [...Array(CB_POLL_O + 1).keys()].map(String) } }, 'T'), /up to 8/);
  assert.deepEqual(CB_SS, ['planned', 'building', 'live', 'declined']);
});

test('views reach the topic in steps, so a topic many read does not redraw every list that shows it', () => {
  const steps = n => [...Array(n).keys()].map(i => i + 1).filter(vwStep).length;
  assert.equal(steps(20), 20);
  assert.equal(steps(200), 20 + 36);
  assert.equal(steps(2000), 20 + 36 + 36);
  assert.ok(vwStep(2500) && !vwStep(2550));
});

test('YouTube and Spotify links on a line of their own, with a start time', () => {
  assert.deepEqual(plain(cbfMedia('https://www.youtube.com/watch?v=dQw4w9WgXcQ')), { k: 'yt', id: 'dQw4w9WgXcQ', s: 0 });
  assert.deepEqual(plain(cbfMedia('  https://youtu.be/dQw4w9WgXcQ?t=90 ')), { k: 'yt', id: 'dQw4w9WgXcQ', s: 90 });
  assert.equal(cbfMedia('https://m.youtube.com/watch?feature=share&v=dQw4w9WgXcQ&t=1m30s').s, 90);
  assert.equal(cbfMedia('https://www.youtube.com/shorts/dQw4w9WgXcQ').id, 'dQw4w9WgXcQ');
  assert.equal(cbfStart('?t=1h2m3s'), 3723);
  assert.deepEqual(plain(cbfMedia('https://open.spotify.com/intl-nl/track/4uLU6hMCjMI75M1A2tKUQC?si=abc')), { k: 'sp', ty: 'track', id: '4uLU6hMCjMI75M1A2tKUQC' });
  assert.equal(cbfMedia('https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M').ty, 'playlist');
  for (const no of ['Look: https://youtu.be/dQw4w9WgXcQ', 'https://youtu.be/short', 'https://evil.example/youtube.com/watch?v=dQw4w9WgXcQ', 'https://open.spotify.com/user/abc',
    'https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ', 'javascript:alert(1)//youtu.be/dQw4w9WgXcQ'])
    assert.equal(cbfMedia(no), null, no);
  assert.deepEqual(plain(cbEmbedOf('[my flag]')), { k: 'flag' }, 'other embeds as before');
});

test('a player is a plain button until pressed: nothing comes from YouTube or Spotify before then', () => {
  const E = cbfMedia('https://youtu.be/dQw4w9WgXcQ?t=5'), p = { id: 'P1' };
  const off = cbEmbedHTML(E, p);
  assert.ok(!off.includes('<iframe') && !/youtube-nocookie|i\.ytimg/.test(off), off);
  assert.match(off, /data-act="cbf-embed" data-k="P1:yt:dQw4w9WgXcQ"/);
  ctx.CB.emb.add('P1:yt:dQw4w9WgXcQ');
  const on = cbEmbedHTML(E, p);
  assert.match(on, /<iframe src="https:\/\/www\.youtube-nocookie\.com\/embed\/dQw4w9WgXcQ\?autoplay=1&amp;rel=0&amp;start=5"/);
  assert.match(on, /sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"/);
  assert.ok(!/allow-top-navigation/.test(on), 'a player never moves the game’s page');
  const S = cbfMedia('https://open.spotify.com/album/1DFixLWuPkv3KT3TnV35m3');
  assert.ok(!cbEmbedHTML(S, p).includes('<iframe'));
  ctx.CB.emb.add('P1:sp:1DFixLWuPkv3KT3TnV35m3');
  assert.match(cbEmbedHTML(S, p), /<iframe class="tall" src="https:\/\/open\.spotify\.com\/embed\/album\/1DFixLWuPkv3KT3TnV35m3"/);
  assert.equal(cbEmbedHTML({ k: 'flag' }, p), '<p>older embed</p>');
});

test('the page lets in only these two players, and the privacy notice tells of them', () => {
  const b = fs.readFileSync(new URL('../build.py', import.meta.url), 'utf8'), fr = /\('frame-src', \[([^\]]*)\]\)/.exec(b);
  assert.ok(fr, 'frame-src');
  assert.match(fr[1], /'https:\/\/www\.youtube-nocookie\.com', 'https:\/\/open\.spotify\.com'/);
  assert.ok(!/'https:\/\/(www\.)?youtube\.com'/.test(fr[1]), 'not the cookie-setting youtube.com');
  for (const f of ['privacy.html', 'privacidad.html'])
    assert.match(fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8'), /<li id="players">[^<]*<strong>[^<]+<\/strong>[^<]*youtube-nocookie\.com/, f);
});
