// Diplomatic Relations in the game (game/edictum.html, docs/diplomatic-relations.md): its copy of the server's tables
// (functions/diplomacy-rules.js) matches; the Foreign Affairs tab, the chat's Diplomacy category, the bell, the letters,
// the achievements and the admin page are where they belong; it is open with no switch. Run: node --test test/fa-client.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as R from '../functions/diplomacy-rules.js';
import { gameSource, partFiles, PARTS_DIR } from '../game/source.mjs';

const html = gameSource();
const objAt = (name) => { const at = html.indexOf(name); assert.ok(at >= 0, name); let i = html.indexOf('{', at), d = 0, j = i; for (; j < html.length; j++) { if (html[j] === '{') d++; else if (html[j] === '}' && --d === 0) break; } return JSON.parse(JSON.stringify(vm.runInNewContext('(' + html.slice(i, j + 1) + ')'))); };

test('the game’s copy of the diplomacy tables is the server’s', () => {
  const G = objAt('const FA_RULES={');
  for (const [k, v] of Object.entries(G.limits)) assert.equal(v, R.FA_LIMITS[k], 'limit ' + k);
  assert.deepEqual(G.cats, R.FA_CATS);
  assert.deepEqual(G.templates, R.FA_TEMPLATES);
  assert.deepEqual(G.react, R.FA_REACT);
  assert.deepEqual(G.freact, R.FA_FREACT);
  assert.deepEqual(G.anniv, R.FA_ANNIV);
  for (const k of ['regionsMember', 'regionsRep', 'days', 'negotiate', 'penChars', 'penPosts', 'penDays']) assert.deepEqual(G.ach[k], R.FA_ACH[k], 'achievement ' + k);
  /* every template has a title, every way a relationship ends has words */
  const tpl = objAt('const FA_TPL={'), ends = objAt('const FA_ENDS={');
  assert.deepEqual(Object.keys(tpl).sort(), [...R.FA_TEMPLATES].sort());
  assert.deepEqual(Object.keys(ends).sort(), [...R.FA_ENDS].sort());
  /* the channel's reactions are the chat's first eight */
  assert.match(html, /const RGC_RX=\[\['hear','👍','Hear, hear'\],\['ha','😄','Ha!'\],\['bravo','👏','Bravo'\],\['shame','👎','Shame'\],\['fire','🔥','Fire'\],\['love','❤️','Love'\],\['wow','😮','Wow'\],\['hmm','🤔','Hmm'\]/);
});

test('it is open with no switch, and closed or for testers only when an admin says so', () => {
  assert.match(html, /function faOpen\(\)\{const C=FA\.cfg\|\|\{\},m=\['on','staff','off'\]\.includes\(C\.mode\)\?C\.mode:'on';return m==='on'\|\|m==='staff'&&/);
  const srv = fs.readFileSync(new URL('../functions/diplomacy.js', import.meta.url), 'utf8');
  assert.match(srv, /const modeOf = C => \['on', 'staff', 'off'\]\.includes\(C && C\.mode\) \? C\.mode : 'on';/);
});

test('Foreign Affairs follows Alliance on the Diplomacy page, and the chat has a Diplomacy category before Happenings', () => {
  assert.match(html, /DP_TABS\.splice\(DP_TABS\.findIndex\(t=>t\[0\]==='alliance'\)\+1,0,\['foreign','Foreign Affairs'\]\);/);
  assert.match(html, /\.dp\[data-tab="foreign"\]>#dp-p-foreign\{display:block\}/);
  assert.match(html, /RGC_CATS\.splice\(RGC_CATS\.findIndex\(c=>c\[0\]==='haps'\),0,\['dip','Diplomacy'\]\);/);
  assert.match(html, /rgcCatOf=\(f=>function\(k\)\{return \/\^fa-\/\.test\(k\|\|''\)\?'dip':f\.apply\(this,arguments\);\}\)\(rgcCatOf\);/);
  /* its wrappers come before the render hold and the pass, which stay the outermost */
  const at = html.indexOf('/* ───────── Diplomatic Relations (10 December 2026) ─────────'), hold = html.indexOf('function scqByHand(){'), pass = html.indexOf('/* The questions a pass keeps (see passRun)');
  assert.ok(at > 0 && at < hold && at > pass, 'between the pass block’s start and the render hold');
});

test('the bell hears the server’s diplomatic notices, and the board’s mentions leave them out', () => {
  assert.match(html, /filter\(m=>typeof m\.t==='number'&&\(typeof m\.reg==='string'\|\|m\.k==='allianceChat'\|\|\/\^fa\/\.test\(m\.k\|\|''\)\)\);/);
  assert.match(html, /CB\.mns=all\.filter\(m=>CB_ID\.test\(m\.tid\|\|''\)&&!\/\^fa\/\.test\(m\.k\|\|''\)\);/);
  const srv = fs.readFileSync(new URL('../functions/diplomacy.js', import.meta.url), 'utf8');
  const events = [...srv.matchAll(/\{ e: '([a-z]+)'/g)].map(m => m[1]);
  const bell = html.slice(html.indexOf('const FA_BELL={'), html.indexOf('NOTIF_SOURCES.push((n,now)=>{const out=[];try{'));
  for (const e of new Set(events)) assert.match(bell, new RegExp('[{,]\\s*' +(e === 'req' ? 'ask' : e) + ':m=>'), 'the bell words ' + e);
  for (const k of ['faChat', 'faForum', 'faTopic']) assert.ok(srv.includes(`k: '${k}'`) && html.includes(`m.k==='${k}'`), k);
});

test('the Diplomatic Officer’s office is the server’s, and the alliance keeps its regions’ relationships', () => {
  assert.match(html, /offices:\['s','p','g','w','x','d'\],officeSeats:\{[^}]*d:\[1,1,1\]\}/);
  assert.match(html, /revels:\['s','x'\],dip:\['d'\]\}/);
  assert.match(html, /dp:Object\.fromEntries\(Object\.entries\(o\(d\.dp\)\)/);
  assert.match(html, /AL_OFFICE_DO\.d='Speaks for the alliance abroad/);
});

test('fourteen achievements, with names of their own', () => {
  const ids = [...html.matchAll(/achDef\('dip','(fa-[a-z0-9]+)','([bsg])','([^']+)'/g)].map(m => [m[1], m[3]]);
  assert.equal(ids.length, 14);
  for (const [, n] of ids) assert.equal(html.split(`'${n}'`).length - 1, 1, 'one achievement is called ' + n);
});

test('the admin portal has a Diplomatic relations page for admins, on the server’s faAdmin', () => {
  assert.match(html, /\['admin-diplomacy','Diplomacy',\(\)=>faaCount\(\)\]/);
  assert.match(html, /ADM_VIEWS\.push\('admin-diplomacy'\);/);
  assert.ok(!/MOD_VIEWS\.push\('admin-diplomacy'\)/.test(html), 'admins only: faAdmin refuses moderators');
  const adm = fs.readFileSync(new URL('../functions/admin.js', import.meta.url), 'utf8');
  assert.match(adm, /if \(d\.op === 'faAdmin'\) return faAdmin\(db, actor, d\);/);
  /* the page itself is a lazy page since 19 December 2026 (game/lazy/faadmin.js, test/admin-lazy.test.mjs) */
  const page = fs.readFileSync(new URL('../game/lazy/faadmin.js', import.meta.url), 'utf8');
  for (const act of ['dash', 'list', 'inspect', 'topic', 'suspend', 'audit', 'check', 'repair', 'stats', 'cfg', 'cqhide', 'del']) assert.ok(page.includes(`act:'${act}'`) || page.includes(`data-v="${act}"`) || (act === 'suspend' && page.includes("act:el.dataset.v")), 'the page uses ' + act);
});

test('no class Font Awesome styles: a browser extension that loads it squeezed the tab into a 20 px column (VIT-VJUHU)', () => {
  /* Font Awesome 7 makes .fa a 1.25em-wide, centred icon with line-height 1, in its own font; versions 4 to 6.4 put a
     glyph before .fa-list, .fa-l, .fa-n and .fa-q; the base and style classes are the same in every version */
  const FA = ['fa', 'fas', 'far', 'fab', 'fal', 'fat', 'fad', 'fak', 'fass', 'fasr', 'fasl', 'fast', 'fa-solid', 'fa-regular', 'fa-brands', 'fa-light', 'fa-thin',
    'fa-duotone', 'fa-sharp', 'fa-classic', 'fa-fw', 'fa-ul', 'fa-li', 'fa-border', 'fa-stack', 'fa-inverse', 'fa-spin', 'fa-pulse', 'fa-list', 'fa-l', 'fa-n', 'fa-q'];
  const parts = partFiles(), read = f => fs.readFileSync(PARTS_DIR + f, 'utf8');
  const css = parts.filter(f => f.startsWith('css/')).map(read).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  const styled = new Set([...css.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map(m => m[1]));
  const page = parts.filter(f => !f.startsWith('css/')).map(read).join('\n');
  const written = new Set([...page.matchAll(/class="([^"<>\n]*)"/g)].flatMap(m => m[1].split(/\s+/)));
  for (const c of FA) {
    assert.ok(!styled.has(c), `the stylesheet styles .${c}, a Font Awesome class`);
    assert.ok(!written.has(c), `the page writes class="${c}", a Font Awesome class`);
  }
  assert.match(html, /<div class="dip-fa">/, 'the Foreign Affairs tab is a .dip-fa');
  assert.match(html, /const mine=X===A\|\|Y===A\?' mine':' notmine'/, 'the alliance web’s other edges are .notmine, not .far');
});
