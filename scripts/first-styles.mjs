// The first page's own styles (docs/load-speed.md, "The first page carries its own styles").
//
// index.html holds two things to look at before the game runs: the front page and the returning player's loading screen
// (build.py, BOOT). Until 27 December 2026 neither was painted before all of app.css was in, 253 KB of brotli and 1.7 MB
// to parse, of which they use one rule in a hundred. build.py now asks this script for those rules, writes them into the
// page and lets the loader add app.css after the first frame.
//
//   echo '{"css": "<app.css>", "html": "<the page's body>"}' | node scripts/first-styles.mjs      → the rules, as CSS
//
// A rule is kept when one of its selectors can match something on the page. When in doubt it is kept: a rule too many
// costs bytes, one too few shows (test/startup-e2e.mjs compares every element's style with and without app.css). What
// counts as a match:
//   - tags, ids, classes and attributes, with the combinators between them, on the page's own elements;
//   - <html> also with every class and attribute src/stub.js may give it before the first frame (ROOT);
//   - :is(), :where() and :has() by what is in them; any other pseudo-class (:hover, :not(), :nth-child()…) always.
// Of the kept rules, a custom property stays only if a kept declaration reaches it, @keyframes and @property only if they
// are used, and @font-face only for a family used here that covers a character of the page's text. app.css keeps everything:
// it comes later in the page with the same rules in the same order, so it changes nothing on the first page.
import { pathToFileURL } from 'node:url';

// what src/stub.js puts on <html> before the first frame (test/first-styles.test.mjs holds the two together)
export const ROOT = { classes: ['ed-back', 'ed-boot-pending'], attrs: { 'data-theme': ['light', 'dark'], 'data-fest': null } };

// ───────── the page ─────────
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
const text = s => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e] ?? m);
const el = (tag, attrs, parent) => ({ tag, attrs, classes: new Set((attrs.class || '').split(/\s+/).filter(Boolean)), parent, kids: [], at: 0 });

/** The page's elements: {root: html, all: [element], text}. html is the inside of <body>, well formed, as build.py writes it. */
export function page(html) {
  const root = el('html', { lang: 'en-GB' }, null), body = el('body', {}, root), all = [root, body];
  root.kids.push(body);
  let at = body, words = '', last = 0;
  for (const m of html.matchAll(/<(\/?)([a-z][a-z0-9-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>/gi)) {
    words += html.slice(last, m.index); last = m.index + m[0].length;
    const tag = m[2].toLowerCase();
    if (m[1]) {
      if (at.tag !== tag) throw new Error(`the page closes <${tag}> inside <${at.tag}>`);
      at = at.parent;
      continue;
    }
    const attrs = {};
    for (const a of m[3].matchAll(/([^\s=>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) attrs[a[1].toLowerCase()] = text(a[2] ?? a[3] ?? a[4] ?? '');
    const e = el(tag, attrs, at);
    e.at = at.kids.length; at.kids.push(e); all.push(e);
    if (!VOID.has(tag) && !m[4]) at = e;
  }
  if (at !== body) throw new Error(`the page leaves <${at.tag}> open`);
  return { root, all, text: text(words + html.slice(last)) };
}

// ───────── the stylesheet ─────────
/* past a string, a comment or an escape that starts at i, or i itself */
function skip(s, i) {
  const c = s[i];
  if (c === '\\') return i + 2;
  if (c === '/' && s[i + 1] === '*') { const e = s.indexOf('*/', i + 2); return e < 0 ? s.length : e + 2; }
  if (c === '"' || c === "'") { for (i++; i < s.length && s[i] !== c; i++) if (s[i] === '\\') i++; return i + 1; }
  return i;
}
/* s cut at every `sep` that stands outside strings, brackets and braces */
export function cut(s, sep) {
  const out = []; let depth = 0, from = 0;
  for (let i = 0; i < s.length;) {
    const j = skip(s, i);
    if (j !== i) { i = j; continue; }
    const c = s[i];
    if (c === '(' || c === '[' || c === '{') depth++; else if (c === ')' || c === ']' || c === '}') depth--;
    else if (c === sep && !depth) { out.push(s.slice(from, i)); from = i + 1; }
    i++;
  }
  out.push(s.slice(from));
  return out.map(x => x.trim()).filter(Boolean);
}
const bare = s => s.replace(/\/\*[\s\S]*?\*\//g, ' ').trim();
const GROUP = /^@(media|supports|container|layer|scope)\b/i;

/** A sheet as a tree: {group, rules} for @media and the like, {head, body} for every other rule. */
export function sheet(css) {
  let i = 0;
  const block = inside => {
    const out = []; let from = i;
    while (i < css.length) {
      const j = skip(css, i);
      if (j !== i) { i = j; continue; }
      const c = css[i];
      if (c === '(' || c === '[') { let d = 0; do { const k = skip(css, i); if (k !== i) { i = k; continue; } if (css[i] === '(' || css[i] === '[') d++; else if (css[i] === ')' || css[i] === ']') d--; i++; } while (d && i < css.length); continue; }
      if (c === ';') { from = ++i; continue; } /* @import, @charset, @layer a, b; none of the page's */
      if (c === '}') { if (!inside) throw new Error('the stylesheet closes a block it never opened'); i++; return out; }
      if (c === '{') {
        const head = bare(css.slice(from, i)); i++;
        if (GROUP.test(head)) out.push({ group: head, rules: block(true) });
        else {
          const start = i; let d = 1;
          while (d && i < css.length) { const k = skip(css, i); if (k !== i) { i = k; continue; } if (css[i] === '{') d++; else if (css[i] === '}') d--; i++; }
          if (d) throw new Error('the stylesheet ends inside a rule: ' + head.slice(0, 80));
          out.push({ head, body: css.slice(start, i - 1) });
        }
        from = i; continue;
      }
      i++;
    }
    if (inside) throw new Error('the stylesheet ends inside a block');
    return out;
  };
  return block(false);
}

// ───────── selectors ─────────
const NAME = /^(?:\\.|[\w-]|[^\x00-\x7f])+/;
const unescape = s => s.replace(/\\([0-9a-f]{1,6})\s?|\\(.)/gi, (m, h, c) => h ? String.fromCodePoint(parseInt(h, 16)) : c);
/* the pseudo-elements the first frame can show; any other waits for app.css */
const DRAWN = /^(before|after|marker|first-letter|first-line|selection|-webkit-scrollbar.*)$/i;

/* one compound (div.a#b[c]:is(…)::before) as {tag, ids, classes, attrs, any: [[selector]], has: [[selector]], drawn} */
function compound(s) {
  const c = { tag: '', ids: [], classes: [], attrs: [], any: [], has: [], drawn: true };
  const name = () => { const m = NAME.exec(s); if (!m) throw new Error('a selector this script cannot read: ' + s); s = s.slice(m[0].length); return unescape(m[0]); };
  while (s) {
    if (s[0] === '*' || s[0] === '&') s = s.slice(1);
    else if (s[0] === '.') { s = s.slice(1); c.classes.push(name()); }
    else if (s[0] === '#') { s = s.slice(1); c.ids.push(name()); }
    else if (s[0] === '[') {
      const m = /^\[\s*([\w-]+)\s*(?:([~|^$*]?=)\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^\]\s]+)\s*([is])?\s*)?\]/i.exec(s);
      if (!m) throw new Error('an attribute selector this script cannot read: ' + s);
      s = s.slice(m[0].length);
      c.attrs.push({ k: m[1].toLowerCase(), op: m[2] || '', v: m[3] == null ? '' : unescape(/^["']/.test(m[3]) ? m[3].slice(1, -1) : m[3]) });
    } else if (s[0] === ':') {
      const element = s[1] === ':'; s = s.slice(element ? 2 : 1);
      const n = name().toLowerCase(); let args = null;
      if (s[0] === '(') { let d = 0, i = 0; do { const j = skip(s, i); if (j !== i) { i = j; continue; } if (s[i] === '(') d++; else if (s[i] === ')') d--; i++; } while (d && i < s.length); args = s.slice(1, i - 1); s = s.slice(i); }
      if (element || /^(before|after|first-letter|first-line)$/.test(n)) { if (!DRAWN.test(n)) c.drawn = false; }
      else if (n === 'root') c.tag = 'html';
      else if (args != null && /^(is|where|-webkit-any|matches)$/.test(n)) c.any.push(cut(args, ',').map(selector));
      else if (args != null && n === 'has') c.has.push(cut(args, ',').map(selector));
    } else c.tag = name().toLowerCase();
  }
  return c;
}
/** A selector as [{by, ...compound}], left to right; by is the combinator before it (' ', '>', '+', '~', or '' for the first). */
export function selector(s) {
  const out = []; let by = '', from = 0, i = 0;
  s = bare(s);
  const push = to => { const t = s.slice(from, to).trim(); if (t) { out.push({ by, ...compound(t) }); by = ''; } };
  while (i < s.length) {
    const j = skip(s, i);
    if (j !== i) { i = j; continue; }
    const c = s[i];
    if (c === '(' || c === '[') { let d = 0; do { const k = skip(s, i); if (k !== i) { i = k; continue; } if (s[i] === '(' || s[i] === '[') d++; else if (s[i] === ')' || s[i] === ']') d--; i++; } while (d && i < s.length); continue; }
    if (/[\s>+~]/.test(c)) {
      push(i);
      let k = i, sign = ' '; while (k < s.length && /[\s>+~]/.test(s[k])) { if (s[k] !== ' ' && /[>+~]/.test(s[k])) sign = s[k]; k++; }
      by = sign; i = from = k; continue;
    }
    i++;
  }
  push(s.length);
  return out;
}
const OPS = { '=': (a, v) => a === v, '~=': (a, v) => a.split(/\s+/).includes(v), '|=': (a, v) => a === v || a.startsWith(v + '-'), '^=': (a, v) => !!v && a.startsWith(v), '$=': (a, v) => !!v && a.endsWith(v), '*=': (a, v) => !!v && a.includes(v) };
function hasAttr(e, { k, op, v }) {
  const vals = [];
  if (k in e.attrs) vals.push(e.attrs[k]);
  if (e.tag === 'html') {
    if (k === 'class') vals.push(...ROOT.classes);
    if (k in ROOT.attrs) { if (!ROOT.attrs[k]) return true; vals.push(...ROOT.attrs[k]); }
  }
  return op ? vals.some(a => OPS[op](a, v)) : vals.length > 0;
}
const hasClass = (e, c) => e.classes.has(c) || e.tag === 'html' && ROOT.classes.includes(c);
function fits(e, c, all) {
  return c.drawn && (!c.tag || c.tag === e.tag) && c.ids.every(x => e.attrs.id === x) && c.classes.every(x => hasClass(e, x)) && c.attrs.every(a => hasAttr(e, a)) &&
    c.any.every(list => list.some(s => matches(e, s, all))) &&
    /* :has() roughly: something on the page fits the last part of what it asks for */
    c.has.every(list => list.some(s => s.length && all.some(x => fits(x, s[s.length - 1], all))));
}
/** Whether element e can match a selector (as selector() gives it), from its last part back. */
export function matches(e, sel, all, i = sel.length - 1) {
  if (i < 0 || !fits(e, sel[i], all)) return false;
  if (!i) return true;
  const by = sel[i].by, before = p => matches(p, sel, all, i - 1);
  if (by === '>') return !!e.parent && before(e.parent);
  if (by === '+') return !!e.parent && e.at > 0 && before(e.parent.kids[e.at - 1]);
  if (by === '~') return !!e.parent && e.parent.kids.slice(0, e.at).some(before);
  for (let p = e.parent; p; p = p.parent) if (before(p)) return true;
  return false;
}

// ───────── what stays ─────────
const uses = s => [...s.matchAll(/var\(\s*(--[\w-]+)/g)].map(m => m[1]);
const keyOf = d => d.slice(0, d.indexOf(':')).trim();
/* whether an @font-face's unicode-range (none: all) covers one of the characters */
function covers(body, chars) {
  const r = /unicode-range\s*:\s*([^;}]+)/i.exec(body);
  if (!r) return true;
  return r[1].split(',').some(x => {
    const m = /U\+([0-9a-f?]+)(?:-([0-9a-f]+))?/i.exec(x.trim());
    if (!m) return true;
    const lo = parseInt(m[1].replace(/\?/g, '0'), 16), hi = parseInt(m[2] || m[1].replace(/\?/g, 'f'), 16);
    return chars.some(c => c >= lo && c <= hi);
  });
}

/** The rules of css that the page (the inside of <body>) can show: {css, kept, of}. */
export function firstStyles(css, html) {
  const P = page(html), tree = sheet(css), kept = [];
  let of = 0;
  const pick = rules => rules.flatMap(r => {
    if (r.group) { if (/^@media\s+print\b/i.test(r.group)) return []; const k = pick(r.rules); return k.length ? [{ group: r.group, rules: k }] : []; }
    if (r.head[0] === '@') return [r];
    of++;
    const sel = cut(r.head, ',').filter(s => { const t = selector(s); return P.all.some(e => matches(e, t, P.all)); });
    if (!sel.length) return [];
    const k = { sel: sel.join(','), decl: cut(r.body, ';').map(bare).filter(Boolean) };
    kept.push(k);
    return [k];
  });
  const picked = pick(tree), at = [];
  (function walk(rules) { for (const r of rules) if (r.group) walk(r.rules); else if (r.head) at.push(r); })(picked);
  /* the custom properties a kept declaration reaches, through others and through the animations it names */
  const need = new Set(), def = new Map(), todo = [];
  const want = s => { for (const v of uses(s)) if (!need.has(v)) { need.add(v); todo.push(v); } };
  for (const k of kept) for (const d of k.decl) {
    if (!d.startsWith('--')) want(d);
    else { const n = keyOf(d); def.has(n) || def.set(n, []); def.get(n).push(d); }
  }
  const settle = () => { while (todo.length) for (const d of def.get(todo.pop()) || []) want(d.slice(d.indexOf(':') + 1)); };
  settle();
  const live = () => kept.flatMap(k => k.decl.filter(d => !d.startsWith('--') || need.has(keyOf(d))));
  const frames = r => /^@(?:-webkit-)?keyframes\s+["']?([^"'\s]+)/i.exec(r.head)?.[1];
  const named = new Set(live().filter(d => /^(-webkit-)?animation(-name)?\s*:|^--/i.test(d)).flatMap(d => d.slice(d.indexOf(':') + 1).match(/[\w-]+/g) || []));
  for (const r of at) if (named.has(frames(r))) want(r.body);
  settle();
  const fonts = live().filter(d => /^(font|font-family|--[\w-]+)\s*:/i.test(d)).join('\n').toLowerCase(), chars = [...new Set(P.text)].map(c => c.codePointAt(0));
  const stays = r => {
    if (/^@font-face$/i.test(r.head)) { const f = /font-family\s*:\s*["']?([^;"'}]+)/i.exec(r.body); return !!f && fonts.includes(f[1].trim().toLowerCase()) && covers(r.body, chars); }
    if (/^@property\s/i.test(r.head)) return need.has(r.head.split(/\s+/)[1]);
    const f = frames(r); return !!f && named.has(f);
  };
  const write = rules => rules.map(r => {
    if (r.group) { const k = write(r.rules); return k && `${r.group}{${k}}`; }
    if (r.head) return stays(r) ? `${r.head}{${r.body}}` : '';
    const d = r.decl.filter(x => !x.startsWith('--') || need.has(keyOf(x)));
    return d.length ? `${r.sel}{${d.join(';')}}` : '';
  }).filter(Boolean).join('\n');
  return { css: write(picked), kept: kept.length, of };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let s = '';
  process.stdin.setEncoding('utf8');
  for await (const c of process.stdin) s += c;
  const { css, html } = JSON.parse(s);
  process.stdout.write(JSON.stringify(firstStyles(css, html)));
}
