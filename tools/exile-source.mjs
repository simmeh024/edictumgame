// The trusted game model the server runs (functions/exile-world.js): the page's own script, which never starts, connects,
// renders or saves, with the maps baked beside it as every page has its own. Without its baked map the model generates a
// region's map itself, which took about 18 seconds of its 30 for Cloudspine once the Southern Reaches (4 Dec 2026) grew it;
// with it, the map is decoded in milliseconds, and bakedMap checks it against the grid as a page does.
//
// Cloudspine's map is always there (the exile vote needs it at once). The other regions', which the weekly settling of the
// Games needs (functions/games-settle.js), are taken from the site's build where that is newer than the game's source, as
// it is in every deploy: baking all 37 again would add two minutes. Elsewhere (the emulators) the model generates them.
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {bakeMaps} from '../scripts/bake-maps.mjs';
import {PARTS_DIR} from '../game/source.mjs';
export const EXILE_BOOT="if(hot&&typeof hot.ready==='function')hot.ready(start);else start((hot&&hot.data)||{});";
const ROOT=fileURLToPath(new URL('..',import.meta.url));
/* {region: the script that adds its map} from a build's assets, or null when there is none or it is older than the source */
export function builtMaps(dir=join(ROOT,'public','assets'),parts=[PARTS_DIR,join(ROOT,'scripts','bake-maps.mjs')]){
  if(!existsSync(dir))return null;
  const files=readdirSync(dir).filter(f=>/^maps-[a-z0-9]+\.[0-9a-f]+\.js$/.test(f)&&!f.startsWith('maps-reach.'));
  if(!files.length)return null;
  const newest=p=>statSync(p).isDirectory()?Math.max(...readdirSync(p).map(f=>newest(join(p,f)))):statSync(p).mtimeMs;
  if(Math.min(...files.map(f=>statSync(join(dir,f)).mtimeMs))<Math.max(...parts.map(newest)))return null;
  return Object.fromEntries(files.map(f=>[f.slice(5).split('.')[0],readFileSync(join(dir,f),'utf8')]));
}
export function exileSource(html,maps=null){
  let source=html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>'));
  if(!source.includes(EXILE_BOOT))throw new Error('The server world boot marker changed.');
  source=source.replace(EXILE_BOOT,'/* Server world: never start, connect, render or save. */');
  if(maps&&maps.cloudspine)return 'window.__edictum={};\n'+Object.values(maps).join('')+source;
  return 'window.__edictum={maps:'+JSON.stringify(bakeMaps(source,['cloudspine']))+'};\n'+source;
}
