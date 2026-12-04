// The trusted game model the server runs (functions/exile-world.js): the page's own script, which never starts, connects,
// renders or saves, with Cloudspine's map baked beside it as every page has it. Without the baked map the model
// generated the map itself, which took about 18 seconds of its 30 once the Southern Reaches (4 Dec 2026) grew it; with
// it, the map is decoded in milliseconds, and bakedMap checks it against the grid as a page does.
import {bakeMaps} from '../scripts/bake-maps.mjs';
export const EXILE_BOOT="if(hot&&typeof hot.ready==='function')hot.ready(start);else start((hot&&hot.data)||{});";
export function exileSource(html){
  let source=html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>'));
  if(!source.includes(EXILE_BOOT))throw new Error('The server world boot marker changed.');
  source=source.replace(EXILE_BOOT,'/* Server world: never start, connect, render or save. */');
  return 'window.__edictum={maps:'+JSON.stringify(bakeMaps(source,['cloudspine']))+'};\n'+source;
}
