// The regions whose details load lazily (all but Meridian Reach; docs/game-source.md, "Lazy regions"). In the
// source they are whole, between /*REGX*/ and /*REGX_END*/ in REGIONS_EXTRA (game/parts/js/0010-known-world.js), so
// every tool, test and the server's data (tools/build-civic.mjs, jobs/fx/world.mjs) reads them as it reads any region.
// The built game keeps in its own script only what every page shows of a region it is not in: the name, the one-line
// summary, the climate (geo) and its computer nations' names (nn, for counts and name checks), with lz (1: it has a
// frontier and Southern Reaches; 2: neither, as Terra). The rest
// (the description, alliances, the names of its lands, frontier and Southern Reaches, and its computer nations in
// full) goes into a file of its own, regx-<region>.<hash>.js, which the page loader adds before the game only in a tab
// that shows that region (build.py, game_loader's '@regx'), and which the game merges in as it decides its region
// (regxFill), or later, when the World page opens that region (regxLoad).
// What the Moon's landmarks and Par Pari's flags show of every region's computer nations (id, name, motto, flag) is one
// more file, regn.<hash>.js, fetched the first time either is drawn (regnOf).
// The Forbidden Reach is split the same way (REGION_FR, between /*FRX*/ and /*FRX_END*/ in 0020-forbidden-reach.js): its
// details are regx-forbidden.<hash>.js, which only a page in the Reach loads. It is in no list, so not in the brief file.
//   node scripts/split-regions.mjs < game-script.js > split.json   {code: the script, files: {region: its file}, brief: the nations' file}
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const A = '/*REGX*/', B = '/*REGX_END*/', FA = '/*FRX*/', FB = '/*FRX_END*/';
// what stays in the game's script, and what goes into the region's own file; a field in neither stops the build, so a
// new field is never dropped unseen
const LEAN = ['id', 'name', 'the', 'short', 'geo', 'soon', 'cap', 'rp'];
const LAZY = ['desc', 'blocs', 'lands', 'frontier', 'south', 'npcs'];

export function splitRegions(src) {
  const a = src.indexOf(A), b = src.indexOf(B);
  if (a < 0 || b < a || src.indexOf(A, a + 1) >= 0 || src.indexOf(B, b + 1) >= 0)
    throw new Error(`split-regions: the game must mark its lazy regions once (${A} … ${B})`);
  const list = vm.runInNewContext('(' + src.slice(a + A.length, b) + ')');
  if (!Array.isArray(list) || !list.length) throw new Error('split-regions: the lazy regions are not a list of regions');
  const pick = (o, keys) => Object.fromEntries(keys.filter(k => k in o).map(k => [k, o[k]]));
  const files = {}, slim = R => {
    for (const k of Object.keys(R)) if (!LEAN.includes(k) && !LAZY.includes(k))
      throw new Error(`split-regions: ${R.id} has a field the split does not know (${k}); add it to LEAN or LAZY`);
    if (!/^[a-z0-9]+$/.test(R.id || '')) throw new Error(`split-regions: a lazy region needs an id of letters and digits (${R.id})`);
    // regGrid reads lz: 1, the region has a frontier and Southern Reaches; 2, it has neither
    const has = k => Array.isArray(R[k]) && R[k].length > 0, wide = has('frontier') && has('south');
    if (!wide && ('frontier' in R || 'south' in R) || !Array.isArray(R.lands) || !Array.isArray(R.npcs))
      throw new Error(`split-regions: ${R.id} needs lands, computer nations, and a frontier and Southern Reaches or neither`);
    files[R.id] = `(window.__edictum.regx||(window.__edictum.regx={}))[${JSON.stringify(R.id)}]=` +
      JSON.stringify(pick(R, LAZY)) + ';';
    if (R.npcs.some(n => !n || typeof n.name !== 'string' || !n.name)) throw new Error(`split-regions: ${R.id} has a computer nation with no name`);
    return Object.assign(pick(R, LEAN), { nn: R.npcs.map(n => n.name), lz: wide ? 1 : 2 });
  };
  const lean = list.map(slim);
  const brief = 'window.__edictum.regn=' + JSON.stringify(Object.fromEntries(list.map(R => [R.id, R.npcs.map(n => [n.id, n.name, n.motto || '', n.flag])]))) + ';';
  /* the Forbidden Reach, a region by itself and not in the list */
  const fa = src.indexOf(FA), fb = src.indexOf(FB), fr = fa < 0 && fb < 0 ? null : /^\s*const REGION_FR=([\s\S]*);\s*$/.exec(src.slice(fa + FA.length, fb));
  if (fa >= 0 || fb >= 0) {
    if (!fr || fa < b || src.indexOf(FA, fa + 1) >= 0 || src.indexOf(FB, fb + 1) >= 0)
      throw new Error(`split-regions: the game must mark the Forbidden Reach once, after the lazy regions (${FA} const REGION_FR={…}; ${FB})`);
    const R = vm.runInNewContext('(' + fr[1] + ')');
    if (files[R.id] || list.some(x => x.id === R.id)) throw new Error('split-regions: the Forbidden Reach is in the list of regions');
    src = src.slice(0, fa) + 'const REGION_FR=' + JSON.stringify(slim(R)) + ';' + src.slice(fb + FB.length);
  }
  return { code: src.slice(0, a) + JSON.stringify(lean) + src.slice(b + B.length), files, brief };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.stdout.write(JSON.stringify(splitRegions(readFileSync(0, 'utf8'))));
}
