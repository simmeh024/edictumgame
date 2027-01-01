/* ───────── lazy pages: code fetched the first time its page is opened (docs/game-source.md › Lazy pages; #784) ─────────
   Every player downloads and runs the game's script before they can play, so code that only some players open (a page
   few visit, an admin's tool, Citadel Ares's military pages) goes into a file of its own, game/lazy/<name>.js. The build
   makes it a long-cached asset (assets/lazy-<name>.<hash>.js, its address in LZ_URL) and the game fetches it the first
   time a page needs it, once per page load.
   - The file registers one function under its own name:
       (window.EdictumLazy||(window.EdictumLazy={}))['<name>']=function(G){ … return {view(){…}, …}; };
   - The game is one function, so a lazy file cannot see the game's names. LZ_API['<name>'] hands it, as one object (G),
     the game's own state and functions it may use, and only those: that list is what the file depends on. It is
     written beside the code that draws the page (an object's keys survive minification; the game's names do not).
   - lzMod(name) is the module once it has arrived, or null. The first call fetches it; the page is drawn again when it
     arrives. lzWait(name,label) is what the page shows meanwhile, and the way to try again if the download failed.
   - Keep in the game what must work before the page is opened (a save hook, a menu entry, the button that opens the
     page, a check of who may see it): only the page's own drawing and actions move to the file. */
const LZ_URL=/*LAZY_URLS*/{};
const LZ={mods:Object.create(null),ld:Object.create(null),bad:Object.create(null),soon:Object.create(null),dt:0,n:0}; /* dt: the redraw to come (lzDraw); n: how many there were; soon: 1 for a file fetched quietly (lzSoon), 2 once a page waits for it */
const LZ_API=Object.create(null);
const LZ_SLOW=25000;
/* Files that arrive together share one redraw. Customise > Banner asks for eight at once (the packs' art), and the page was
   drawn whole for each: twelve times in a row, frozen for 10 s and more (27 Dec 2026). A file that arrives with no other
   under way draws at once, as does the last of several; before that the page is drawn LZ_GAP after the first of them, so
   that one slow file holds up nothing. A file fetched quietly (lzSoon) is not waited for. */
const LZ_GAP=300;
function lzDraw(){
  const go=()=>{LZ.dt=0;LZ.n++;try{render();}catch(e){}};
  if(!Object.keys(LZ.ld).some(k=>LZ.soon[k]!==1)){clearTimeout(LZ.dt);go();}else if(!LZ.dt)LZ.dt=setTimeout(go,LZ_GAP);
}
function lzLoad(name){
  if(LZ.mods[name])return Promise.resolve(LZ.mods[name]);if(LZ.ld[name])return LZ.ld[name];
  const api=LZ_API[name],url=LZ_URL[name]||(typeof name==='string'&&/^[a-z0-9-]+$/.test(name)?'/game/lazy/'+name+'.js':'');
  if(typeof api!=='function'||!url){LZ.bad[name]='unknown';return Promise.reject(new Error('no lazy page '+name));}
  const p=new Promise((ok,no)=>{
    const done=window.EdictumLazy&&window.EdictumLazy[name];
    const take=f=>{try{const m=f(api());if(!m||typeof m!=='object')throw new Error('empty');LZ.mods[name]=m;ok(m);}catch(e){no(e);}};
    if(typeof done==='function'){take(done);return;}
    const s=document.createElement('script');s.src=url;s.async=true;
    const t=setTimeout(()=>{s.onload=s.onerror=null;s.remove();no(new Error('slow'));},LZ_SLOW);
    s.onload=()=>{clearTimeout(t);const f=window.EdictumLazy&&window.EdictumLazy[name];if(typeof f==='function')take(f);else no(new Error('missing'));};
    s.onerror=()=>{clearTimeout(t);s.remove();no(new Error('failed'));};
    document.head.appendChild(s);
  });
  LZ.ld[name]=p;
  p.then(()=>{delete LZ.bad[name];},e=>{LZ.bad[name]=String(e&&e.message||e||'failed');})
    .finally(()=>{delete LZ.ld[name];if(LZ.soon[name]!==1)lzDraw();});
  return p;
}
function lzMod(name){const m=LZ.mods[name];if(m)return m;if(!LZ.bad[name]&&!LZ.ld[name])lzLoad(name).catch(()=>{});return null;}
/* A file of whole pages (/*@lazy-page pages*\/: docs/game-source.md › Pages marked one by one) is fetched for every player, quietly:
   once the files the first page uses have arrived, and the page is drawn again only if one of its pages was opened
   meanwhile and waits for it (lzWait). Such a page fetches the file itself, at once (lzMod), and again if the quiet try
   failed. */
function lzSoon(name){
  if(!LZ.soon[name])LZ.soon[name]=1;
  const go=()=>{lzLoad(name).catch(()=>{if(LZ.soon[name]===1)delete LZ.bad[name];});},w=Object.keys(LZ.ld).filter(k=>k!==name).map(k=>LZ.ld[k]);
  if(w.length)Promise.all(w.map(p=>p.catch(()=>{}))).then(go);else go();
}
function lzWait(name,label){
  LZ.soon[name]=2;
  const what=esc(label||'this page');
  if(LZ.bad[name])return `<div class="lz-wait lz-bad" role="alert"><p>${what[0].toUpperCase()+what.slice(1)} could not be loaded. Check the connection and try again.</p><button type="button" class="btn small" data-act="lz-retry" data-lz="${esc(name)}">Try again</button></div>`;
  return `<div class="lz-wait" role="status" aria-live="polite"><span class="lz-dot" aria-hidden="true"></span> Loading ${what}…</div>`;
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="lz-retry"]');if(!el)return;const n=el.dataset.lz||'';if(!LZ_API[n])return;delete LZ.bad[n];lzLoad(n).catch(()=>{});render();});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.lazy=()=>({LZ,LZ_URL,LZ_API,lzLoad,lzMod,lzWait});}catch(e){}
