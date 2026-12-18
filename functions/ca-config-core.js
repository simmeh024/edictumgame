/* The Citadel Ares config's pure half (#785; docs/ca-config.md): the entries of functions/ca-config.json, what a value
   of each may be, and every entry's value given what an admin set. Nothing here touches Firebase, so three readers use
   it: the server (functions/ca-config.js), build.py (the entries players may see, which it writes into the game:
   node functions/ca-config-core.js --public) and the tests.

   The game has its own small copy of valueError() and effective() (game/parts/js/2026-12-12-ca-config.js), because the
   game is one closure that cannot import; test/ca-config.test.mjs proves the two answer the same for every entry. */
import SCHEMA from './ca-config.json' with { type: 'json' };
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

/* int and num are one number; ints and nums a list of them; bool yes or no */
export const TYPES = Object.freeze(['int', 'num', 'bool', 'ints', 'nums']);
/* words joined by dots: bases.popFor */
export const KEY_RE = /^[a-z][a-zA-Z0-9]*(\.[a-z][a-zA-Z0-9]*)+$/;
const FIELDS = ['part', 'type', 'min', 'max', 'len', 'rising', 'unit', 'def', 'label', 'secret', 'issue'];
/* what the game is given of an entry players may see */
export const PUB_FIELDS = Object.freeze(['part', 'type', 'min', 'max', 'len', 'rising', 'unit', 'def', 'label']);
/* a list holds 1 to 50 values unless its entry says fewer */
export const LIST_LEN = Object.freeze([1, 50]);

const has = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const isList = t => t === 'ints' || t === 'nums';
const freeze = v => { if (v && typeof v === 'object') { Object.values(v).forEach(freeze); Object.freeze(v); } return v; };

/* why v cannot be entry e's value, as the words after "must be", or '' when it can */
export function valueError(e, v) {
  if (!e) return 'a known number';
  if (e.type === 'bool') return typeof v === 'boolean' ? '' : 'yes or no';
  const whole = e.type === 'int' || e.type === 'ints', list = isList(e.type);
  const one = x => typeof x !== 'number' || !Number.isFinite(x) || (whole && !Number.isInteger(x)) || x < e.min || x > e.max;
  const what = `${whole ? 'whole numbers' : 'numbers'} from ${e.min} to ${e.max}`;
  if (!list) return one(v) ? (whole ? 'a whole number' : 'a number') + ` from ${e.min} to ${e.max}` : '';
  const [lo, hi] = e.len || LIST_LEN;
  if (!Array.isArray(v) || v.length < lo || v.length > hi) return `a list of ${lo === hi ? lo : `${lo} to ${hi}`} ${what}`;
  if (v.some(one)) return `a list of ${what}`;
  if (e.rising && v.some((x, i) => i && x < v[i - 1])) return 'a list where each is no smaller than the one before';
  return '';
}

/* every entry's value: the admin's where it is a valid one, else the entry's default, else null (not set yet) */
export function effective(entries, over) {
  const o = over && typeof over === 'object' && !Array.isArray(over) ? over : {};
  const out = {};
  for (const k of Object.keys(entries).sort()) {
    const e = entries[k];
    const v = has(o, k) && valueError(e, o[k]) === '' ? o[k] : has(e, 'def') ? e.def : null;
    out[k] = Array.isArray(v) ? Object.freeze(v.slice()) : v;
  }
  return Object.freeze(out);
}

/* Pax Aeterna's numbers (#931): the Pax parts' (pa1, pas, pa2, pal: the part keys that begin with pa, which never change)
   are keyed pax.<feature>.<what>, and no other entry is keyed pax.; pax.<word> alone is a Pax switch, in the switches'
   document beside the part switches (functions/ca-gate.js PAX_SW), never a number */
export const isPaxPart = p => typeof p === 'string' && /^pa[a-z0-9]$/.test(p);
const PAX_KEY = /^pax\./, PAX_SWITCH_KEY = /^pax\.[a-z][a-zA-Z0-9]*$/;

/* what is wrong with the file, as one line each (none: an empty list). parts: the gate's part keys (functions/ca-gate.js) */
export function checkSchema(s, parts) {
  if (!s || typeof s !== 'object' || !s.entries || typeof s.entries !== 'object' || Array.isArray(s.entries)) return ['the file has no entries'];
  const bad = [];
  for (const [k, e] of Object.entries(s.entries)) {
    const at = m => bad.push(`${k}: ${m}`);
    if (!KEY_RE.test(k) || k.length > 60) at('a key is words joined by dots, at most 60 characters');
    if (!e || typeof e !== 'object' || Array.isArray(e)) { at('not an entry'); continue; }
    for (const f of Object.keys(e)) if (!FIELDS.includes(f)) at('unknown field ' + f);
    if (parts && !has(parts, e.part)) at('unknown part ' + e.part);
    if (PAX_KEY.test(k) !== isPaxPart(e.part)) at(isPaxPart(e.part) ? 'a number of Pax Aeterna is keyed pax.<feature>.<what>' : 'only a number of Pax Aeterna (parts pa1, pas, pa2, pal) is keyed pax.');
    if (PAX_SWITCH_KEY.test(k)) at('pax.<word> alone is a Pax switch, kept beside the part switches: key the number pax.<feature>.<what>');
    if (!TYPES.includes(e.type)) { at('unknown type ' + e.type); continue; }
    if (typeof e.label !== 'string' || !e.label.trim() || e.label.length > 120) at('a label of 1 to 120 characters');
    if (e.unit !== undefined && (typeof e.unit !== 'string' || e.unit.length > 20)) at('a unit of at most 20 characters');
    if (e.type === 'bool') { if (has(e, 'min') || has(e, 'max')) at('a yes-or-no entry has no range'); }
    else if (typeof e.min !== 'number' || typeof e.max !== 'number' || !Number.isFinite(e.min) || !Number.isFinite(e.max) || e.min > e.max) at('a range: min and max, min no more than max');
    if (isList(e.type)) {
      if (e.len !== undefined && !(Array.isArray(e.len) && e.len.length === 2 && e.len.every(n => Number.isInteger(n) && n >= LIST_LEN[0] && n <= LIST_LEN[1]) && e.len[0] <= e.len[1])) at('len is [fewest, most], from 1 to 50');
      if (e.rising !== undefined && e.rising !== true) at('rising is true or left out');
    } else if (has(e, 'len') || has(e, 'rising')) at('len and rising are for lists');
    if (e.secret !== undefined && e.secret !== true) at('secret is true or left out');
    if (e.secret === true && has(e, 'def')) at('a number players must not see has no value in this public repository: set it in the portal');
    if (has(e, 'def') && valueError(e, e.def)) at('its default must be ' + valueError(e, e.def));
    if (e.issue !== undefined && !(Number.isInteger(e.issue) && e.issue > 0)) at('issue is a GitHub issue number');
  }
  return bad;
}

/* the same entries give the same hash, whatever order the file lists them in */
const canon = v => Array.isArray(v) ? '[' + v.map(canon).join(',') + ']'
  : v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}' : JSON.stringify(v);
export const hashOf = entries => createHash('sha256').update(canon(entries)).digest('hex').slice(0, 12);

export const ENTRIES = freeze(structuredClone(SCHEMA.entries || {}));
/* the entries as this build has them: a deploy that changes them starts a new version of the numbers */
export const HASH = hashOf(ENTRIES);

/* the entries players may see, as the game is given them (build.py writes them in; never one marked secret) */
export const publicEntries = (entries = ENTRIES) => Object.fromEntries(Object.entries(entries).filter(([, e]) => e.secret !== true)
  .map(([k, e]) => [k, Object.fromEntries(PUB_FIELDS.filter(f => has(e, f)).map(f => [f, e[f]]))]));
/* the parts with numbers players may see: each has its document caCfg/<part> */
export const pubParts = (entries = ENTRIES) => [...new Set(Object.values(entries).filter(e => e.secret !== true).map(e => e.part))].sort();
/* a part's document, caCfg/<part>: the version, its time, and what the admin set of that part's numbers players may see */
export function pubDoc(entries, over, part, v, t) {
  const o = {};
  for (const [k, e] of Object.entries(entries)) if (e.part === part && e.secret !== true && has(over, k)) o[k] = over[k];
  return { v, t, over: o };
}

/* build.py: node functions/ca-config-core.js --public */
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url) && process.argv.includes('--public')) {
  process.stdout.write(JSON.stringify(publicEntries()));
}
