// The picture of every edict (docs/edict-pictures.md): writes game/lazy/edpics.js from tools/edict-pics/edicts.txt, the
// table of which drawings fit which edict, and from the drawings made for the edicts themselves (src/edart). An edict that
// waits for a drawing of its own (the table's last column) gets it as its first choice as soon as both files of it, dark
// and light, are in src/edart. test/edict-pictures.test.mjs fails while the file is not current. After any change run:
//   node tools/edict-pics.mjs
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const TABLE = 'tools/edict-pics/edicts.txt', WANTED = 'tools/edict-pics/drawings.txt', OUT = 'game/lazy/edpics.js';
export const DIRS = { b: 'bld', r: 'rsart', e: 'edart' };
const root = new URL('../', import.meta.url);
export const read = p => readFileSync(new URL(p, root), 'utf8');

/* the table: [{id, c, p: [three drawings], fit, want}] */
export function table(text = read(TABLE)) {
  return text.split('\n').filter(l => l && l[0] !== '#').map(l => {
    const [id, c, p, fit, want] = l.split('|');
    return { id, c, p: p.split(' '), fit: +fit, want: want || '' };
  });
}
/* the drawings still to be made: [{key, title, what, n}] */
export function wanted(text = read(WANTED)) {
  return text.split('\n').filter(l => l && l[0] !== '#').map(l => { const [key, title, what, n] = l.split('|'); return { key, title, what, n: +n }; });
}
/* the drawings of a folder of src that are there in both themes */
export function drawn(dir) {
  const u = new URL('src/' + dir + '/', root); if (!existsSync(u)) return new Set();
  const f = new Set(readdirSync(u));
  return new Set([...f].filter(x => x.endsWith('-dark.webp') && f.has(x.replace(/-dark\.webp$/, '-light.webp'))).map(x => x.slice(0, -10)));
}

const code = i => i.toString(36).padStart(2, '0');

/* a topic's drawings, for an edict that is not in the table (a new one) and for a desk whose edicts want the same few:
   those that fit the topic's edicts well, the most used first */
export function spares(rows, has) {
  const by = {};
  for (const r of rows) { const m = by[r.c] || (by[r.c] = new Map()); r.p.forEach((p, k) => { if (r.fit >= 2 && k < 2) m.set(p, (m.get(p) || 0) + (k ? 1 : 3)); }); }
  return Object.fromEntries(Object.entries(by).map(([c, m]) => [c, [...m].filter(([p]) => has(p)).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 40).map(([p]) => p)]));
}

export function lazyOf(rows = table(), own = drawn(DIRS.e)) {
  const lists = rows.map(r => [r.id, [...(r.want && own.has(r.want) ? ['e/' + r.want] : []), ...r.p]]);
  const names = [...new Set(lists.flatMap(l => l[1]))].sort(), at = new Map(names.map((n, i) => [n, i]));
  if (names.length > 1295) throw new Error('more drawings than two characters can number');
  const sp = spares(rows, p => at.has(p));
  const T = lists.map(([id, p]) => id + ' ' + p.map(x => code(at.get(x))).join('')).join('\n');
  return `// GENERATED from ${TABLE} and src/edart by tools/edict-pics.mjs: do not edit. After changing them, run
//   node tools/edict-pics.mjs
// The picture of every edict as a lazy page (docs/edict-pictures.md): the Edicts page fetches it when it is first shown.
(window.EdictumLazy||(window.EdictumLazy={})).edpics=function(G){
'use strict';
const {} = G;/* it needs nothing of the game */
const N=${JSON.stringify(names.join(' '))}.split(' ');
const SPARE=${JSON.stringify(Object.fromEntries(Object.entries(sp).map(([c, l]) => [c, l.map(x => code(at.get(x))).join('')])))};
const T=new Map(\`${T}\`.split('\\n').map(l=>{const i=l.indexOf(' ');return [l.slice(0,i),l.slice(i+1)];}));
const at=s=>{const o=[];for(let i=0;i<(s||'').length;i+=2)o.push(N[parseInt(s.slice(i,i+2),36)]);return o;};
const own=id=>at(T.get(id));
/* a topic's drawings, beginning at a place of the edict's own, so an edict that is not in the table keeps its picture */
function spare(id,c){const l=at(SPARE[c]||SPARE.weird);let h=7;for(const x of id)h=(h*31+x.charCodeAt(0))>>>0;const k=l.length?h%l.length:0;return l.slice(k).concat(l.slice(0,k));}
/* never the same picture twice on a desk. desk: [[id, topic]] in the desk's order; memo {id: drawing}: what they had, which
   an edict keeps for as long as it lies there; seen: the drawings of the edicts decided last, avoided while there is a choice */
function desk(list,memo,seen){
  const out={},used=new Set(),late=new Set(seen);
  for(const [id] of list)if(memo[id]&&!used.has(memo[id])&&(own(id).includes(memo[id])||!T.has(id)&&N.includes(memo[id])))used.add(out[id]=memo[id]);
  for(const [id,c] of list){
    if(out[id])continue;
    const free=own(id).filter(p=>!used.has(p));let p=free.find(x=>!late.has(x))||free[0];
    if(!p){const s=spare(id,c).filter(x=>!used.has(x));p=s.find(x=>!late.has(x))||s[0]||N[0];}
    used.add(out[id]=p);
  }
  return out;
}
return {desk,own,spare,names:N};
};
`;
}
export const current = () => lazyOf();

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = table(), own = drawn(DIRS.e), n = rows.filter(r => r.want && own.has(r.want)).length;
  writeFileSync(new URL(OUT, root), current());
  console.log(`wrote ${OUT}: ${rows.length} edicts, ${own.size} drawings of their own used by ${n}, ${rows.filter(r => r.want && !own.has(r.want)).length} edicts still waiting for one`);
}
