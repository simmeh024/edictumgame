// Startup, update-cache reuse and saved themes, on the built site with the local emulators.
import {readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {brotliCompressSync} from 'node:zlib';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {BASE,OUT,browser,player,open,ready,found,nav,until,check,finish,localNation,clearEmulators} from './lib.mjs';
await clearEmulators();
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','public');
const html=readFileSync(path.join(root,'index.html'),'utf8');
/* a test's page takes the tests' copy of the game (docs/game-source.md, "The players' file and the tests' file") */
const core=html.match(/"(\/assets\/game-test\.[0-9a-f]+\.js)"/)[1],content=html.match(/\/assets\/content\.[a-f0-9]+\.js/)[0];
/* since 19 December 2026 only the regions' and computer nations' texts (texts.js) load before the game; the edicts' text
   (content.js) and each story's file load once it runs (scripts/split-content.mjs, game/parts/js/0005-late-texts.js) */
const late=JSON.parse(html.match(/E\.lateUrls=(\{.*?\});/)[1]);
/* the front page paints before the game's scripts run: they are preloaded, then added in order after the first frame */
const L=JSON.parse(html.match(/var L=(\[\[.*?\]\])[,;]/)[1]),list=L.map(x=>x[0].split('/').pop().split('.')[0]);
/* the Firebase SDK is one bundle without re2js, and each region's map a file of its own (14 Dec 2026, docs/load-speed.md) */
const maps=L.filter(x=>x[2]==='@map').map(x=>x[0].split('/').pop().split('.')[0]);
check('the game scripts load after the first paint, in order',list.filter(n=>!/^(maps-(?!reach$)|regx-)/.test(n)).join()==='firebase,maps-reach,texts,fr,es,game,shim'&&
  list.slice(1,1+maps.length).join()===maps.join()&&!/<script[^>]+src="\/(assets|vendor)\//.test(html),list.join());
check('the edicts’ text and each story’s load after the game runs, not before',late.main===content&&['ws','mc','xm','nu'].every(k=>/^\/assets\/story-[a-z]+\.[a-f0-9]+\.js$/.test(late[k]))&&!list.includes('content')&&!list.some(n=>n.startsWith('story-')),JSON.stringify(late));
check('every region has a map file of its own, and only a region’s map is one',maps.length>=27&&maps.every(n=>/^maps-[a-z0-9-]+$/.test(n)&&n!=='maps-reach')&&new Set(maps).size===maps.length,maps.join());
check('the Firebase SDK is bundled without re2js',(()=>{const fb=readFileSync(path.join(root,L[0][0]),'utf8');return /firestore/i.test(fb)&&!/RE2JSSyntaxException|RE2JSCompile/.test(fb);})());
/* every region but Meridian, and the Forbidden Reach, keeps its details in a file of its own, after the maps and before the game (docs/game-source.md, "Lazy regions") */
check('a lazy region’s details load only in a tab in that region, after the maps and before the game',(()=>{const rx=L.filter(x=>x[2]==='@regx').map(x=>x[0].split('/').pop().split('.')[0]);
  return rx.length===maps.length&&rx.filter(n=>n!=='regx-forbidden').length===maps.length-1&&rx.every(n=>/^regx-[a-z0-9]+$/.test(n))&&list.indexOf(rx[0])>list.indexOf('maps-reach')&&list.indexOf(rx.at(-1))<list.indexOf('texts')&&html.includes('x[2]==="@regx"');})(),list.join());
check('the Forbidden Reach’s map loads only in a tab that is in the Reach',L.filter(x=>x[2]==='@reach').map(x=>x[0].split('/').pop().split('.')[0]).join()==='maps-reach'&&html.includes('x[2]==="@reach"'));
check('the French and the Spanish for the everyday screens load only for a page set to that language',L.filter(x=>x[2]==='fr').map(x=>x[0].split('/').pop().split('.')[0]).join()==='fr'&&L.filter(x=>x[2]==='es').map(x=>x[0].split('/').pop().split('.')[0]).join()==='es'&&html.includes('localStorage.getItem("statehood.lang.v1")===x[2]'));
/* until the first paint only the page downloads: the fonts are preloaded unless the line is slow
   (the game's scripts are kept out, so these pages only look) */
{const fonts=async connection=>{const P=await player('startup-fonts',{block:/\/assets\/(maps[.-]|content\.|game(-test)?\.|shim\.|firebase\.)|\/vendor\/firebase\//});
   await P.addInitScript(c=>Object.defineProperty(navigator,'connection',{value:c||undefined,configurable:true}),connection);  // null: no estimate, as in Safari
   await P.goto(BASE,{waitUntil:'domcontentloaded'});
   const r=await P.evaluate(()=>[...document.querySelectorAll('link[rel="preload"][as="font"]')].filter(l=>l.crossOrigin==='anonymous'&&/\/assets\/fonts\/.+\.woff2$/.test(l.href)).length);
   await P.ctx.close();return r;};
 const fast=await fonts({effectiveType:'4g',saveData:false}),none=await fonts(null),slow=await fonts({effectiveType:'3g',saveData:false}),saver=await fonts({effectiveType:'4g',saveData:true});
 check('the first screen’s fonts are preloaded on a fast line and where the browser makes no estimate',fast===2&&none===2,`${fast} ${none}`);
 check('but not on 3G or with Data Saver, where they would share the line with the page',slow===0&&saver===0,`${slow} ${saver}`);}
/* the page carries the rules of app.css that it uses itself, so it is painted without waiting for app.css, which the loader
   adds after the first frame (scripts/first-styles.mjs; docs/load-speed.md, "The first page carries its own styles") */
check('no stylesheet of its own holds the page back',!/<link[^>]+rel="stylesheet"/.test(html)&&/K="\/assets\/app\.[a-f0-9]+\.css"/.test(html));
check('the page and its styles come in the first round trip, about 14 KB',brotliCompressSync(Buffer.from(html)).length<13000,String(brotliCompressSync(Buffer.from(html)).length));
/* and it looks the same with those rules alone as with all of app.css: every element's style, on a phone, a tablet and a
   computer, for a newcomer and a returning player, in both themes and on a festive day (no script runs here, but the
   classes and attributes src/stub.js gives <html> are set by hand) */
{const P=await player('startup-first-styles',{block:/\/assets\/(maps[.-]|content\.|game(-test)?\.|shim\.|firebase\.|texts\.)/}),css=readFileSync(path.join(root,html.match(/K="(\/assets\/app\.[a-f0-9]+\.css)"/)[1]),'utf8');
 const still=html.replace(/<script>[\s\S]*?<\/script>/g,'').replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/,'');
 await P.emulateMedia({reducedMotion:'reduce'});await P.route(BASE+'/first-styles',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:still}));
 const styles=()=>P.evaluate(()=>[...document.querySelectorAll('html,body,body *')].flatMap(e=>['','::before','::after'].map(ps=>{const c=getComputedStyle(e,ps);if(ps&&(c.content==='none'||c.content==='normal'))return null;
   const o={};for(const k of c)if(!k.startsWith('--'))o[k]=c.getPropertyValue(k);return [e.tagName.toLowerCase()+(typeof e.className==='string'&&e.className?'.'+e.className.replace(/ /g,'.'):'')+ps,o];}).filter(Boolean)));
 const states=[{},{'data-theme':'dark'},{class:'ed-back'},{class:'ed-back ed-boot-pending','data-theme':'dark'},{'data-fest':'christmas'},{'data-fest':'mexico','data-theme':'dark'}],bad=[];let seen=0;
 for(const vp of [{width:390,height:844},{width:820,height:1180},{width:1440,height:900}]){await P.setViewportSize(vp);
   for(const st of states){await P.goto(BASE+'/first-styles');await P.evaluate(s=>{for(const k in s)document.documentElement.setAttribute(k,s[k]);return document.fonts.ready.then(()=>1);},st);
     const own=await styles();await P.addStyleTag({content:css});await P.evaluate(()=>document.fonts.ready.then(()=>1));const all=await styles();seen+=own.length;
     if(own.length!==all.length)bad.push(`${own.length} and ${all.length} boxes`);
     own.forEach(([n,o],i)=>{const q=all[i]&&all[i][1];for(const k in o)if(q&&q[k]!==o[k])bad.push(`${vp.width} ${JSON.stringify(st)} ${n} ${k}: ${o[k]} / ${q[k]}`);});}}
 check('the first page looks the same with its own styles as with the whole stylesheet',seen>1000&&!bad.length,`${seen} boxes; ${bad.length} differences; ${bad.slice(0,6).join(' | ')}`);
 await P.ctx.close();}
/* the stylesheet held back: the page is on screen, its game waiting; and once the sheet is in, the game runs */
{const P=await player('startup-late-styles');await P.ctx.unrouteAll();let release;const gate=new Promise(r=>release=r);
 await P.route(/\/assets\/app\./,async r=>{await gate;await r.continue();});await P.goto(BASE,{waitUntil:'commit'});
 check('the front page is painted before the full stylesheet is in',await until(()=>P.evaluate(()=>!!performance.getEntriesByName('first-contentful-paint')[0]&&!!document.querySelector('.home-static')&&getComputedStyle(document.querySelector('.boot')).display==='none')));
 const scripts=()=>P.evaluate(()=>[...document.scripts].map(s=>s.src.split('/').pop().split('.')[0]).filter(Boolean));
 await until(async()=>(await scripts()).includes('texts'));await P.waitForTimeout(1500);
 check('the game does not run before the full stylesheet is in',!(await scripts()).some(s=>/^game/.test(s))&&!(await P.$('#found-btn')),(await scripts()).join());
 release();check('and runs once it is',await until(()=>P.isVisible('#found-btn'),30000));
 await P.ctx.close();
 const Q=await player('startup-no-styles');await Q.route(/\/assets\/app\./,r=>r.abort());await Q.goto(BASE);
 check('a stylesheet that fails to download does not keep the game out',await until(async()=>!!(await Q.$('#found-btn')),30000));
 await Q.ctx.close();}
const A=await player('startup-desktop');await A.ctx.unrouteAll();
await open(A);await found(A,'Quickland');
/* a page fetches its own region's map and no other: Meridian, a newcomer's region on the emulators (FIRST_REG) */
check('the page loaded its own region’s map alone, and no lazy region’s details',await A.evaluate(()=>{const got=performance.getEntriesByType('resource').map(e=>e.name).filter(u=>/\/assets\/maps-/.test(u)).map(u=>u.split('/').pop().split('.')[0]);
  return got.join()==='maps-meridian'&&Object.keys(window.__edictum.maps.r).join()==='meridian'&&!!window.__edictum.mapUrls.greywater
    &&!performance.getEntriesByType('resource').some(e=>/\/assets\/regx-/.test(e.name));}),
  await A.evaluate(()=>performance.getEntriesByType('resource').map(e=>e.name).filter(u=>/maps/.test(u)).join(' ')));
await until(async()=>{const n=await localNation(A);return n?._rev>0&&!n._dirty;},15000);
await A.evaluate(()=>localStorage.setItem('statehood.theme','dark'));

// Hold the real game download to inspect the page before the game can apply any preferences.
let release;const gate=new Promise(r=>release=r);
const hold=async route=>{await gate;await route.continue();};await A.route(/\/assets\/game-test\./,hold);
const loading=A.reload({waitUntil:'domcontentloaded'});
await A.waitForSelector('html.ed-back[data-theme="dark"]');
check('a returning dark-theme player has the right background before game execution',await A.evaluate(()=>getComputedStyle(document.body).backgroundColor==='rgb(12, 22, 21)'));
/* both at once: the loading screen is there from the start, and the page's own styles hide the front page */
check('a genuinely slow download still reveals useful loading feedback',await until(async()=>await A.isVisible('.boot')&&!(await A.isVisible('.home-static'))));
await A.screenshot({path:path.join(OUT,'startup-dark-loading.png')});
release();await loading;await A.waitForSelector('.layout');await ready(A);await A.unroute(/\/assets\/game-test\./,hold);
check('the actual game replaces the loader and clears its startup state',!(await A.$('.boot'))&&await A.evaluate(()=>!document.documentElement.classList.contains('ed-boot-pending')));
await nav(A,'settings');await A.click('#sg-tab-display');await A.click('[data-act="theme"][data-v="auto"]');
check('Automatic theme still follows a light system after early dark preference',await A.evaluate(()=>!document.documentElement.hasAttribute('data-theme')&&getComputedStyle(document.body).backgroundColor==='rgb(232, 238, 235)'));

// Use real browser caching: Playwright request interception disables the HTTP cache.
await A.ctx.unrouteAll();await A.reload();await A.waitForSelector('.layout');await ready(A);
/* the loading screen is on screen before the game runs, on every returning visit: until 26 December 2026 it waited for a
   350 ms timer that game.js held up, so it was painted early or not at all by chance (docs/load-speed.md). The timer is
   put far off here, so that a screen waiting for it would be late every time */
{const P=await player('startup-first-paint',{storageState:await A.ctx.storageState({indexedDB:true})});await P.ctx.unrouteAll();
 await P.addInitScript(()=>{const st=window.setTimeout;window.setTimeout=function(f,ms,...a){return st.call(window,f,ms===350?60000:ms,...a);};
   let E;Object.defineProperty(window,'__edictum',{configurable:true,get(){return E;},set(v){E=v;const p=v.painted;v.painted=function(){if(window.__drawn==null)window.__drawn=performance.now();return p.apply(this,arguments);};}});});
 const seen=[];
 for(let i=0;i<4;i++){await P.goto(BASE,{waitUntil:'domcontentloaded'});await P.waitForSelector('.layout');
   seen.push(await until(()=>P.evaluate(()=>{const f=performance.getEntriesByName('first-contentful-paint')[0];return f&&window.__drawn!=null&&[Math.round(f.startTime),Math.round(window.__drawn)];})));}
 check('a returning player sees the loading screen before the game draws, on every visit',seen.every(x=>x&&x[0]<x[1]),JSON.stringify(seen));
 await P.ctx.close();}
const update=readFileSync(path.join(root,core.slice(1)),'utf8')+'\nwindow.__edictum.updateProbe=true;';
const updateURL='/assets/game-test.'+createHash('sha256').update(update).digest('hex').slice(0,10)+'.js';
const updateFile=path.join(root,updateURL.slice(1)),updatePage=path.join(root,'startup-update.html');
try{
  /* the loader names the game's file, so its hash in the page's Content-Security-Policy changes with it (build.py) */
  const hashOf=s=>"'sha256-"+createHash('sha256').update(s.replace(/\r\n/g,'\n')).digest('base64')+"'";  // as a browser reads it: CRLF as LF
  let swapped=html.replaceAll(core,updateURL);
  for(const [,s] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))if(s.includes(core))swapped=swapped.replace(hashOf(s),hashOf(s.replaceAll(core,updateURL)));
  writeFileSync(updateFile,update);writeFileSync(updatePage,swapped);
  await A.goto(BASE+'/startup-update');await A.waitForSelector('.layout');await ready(A);
  const timing=await A.evaluate(()=>{
    const list=performance.getEntriesByType('resource'),story=list.find(x=>/\/assets\/content\./.test(x.name)),code=list.find(x=>/\/assets\/game-test\./.test(x.name));
    return {storyBytes:story?.transferSize,codeBytes:code?.transferSize,updated:window.__edictum.updateProbe===true};
  });
  check('a simulated code-only update loads the new code',timing.updated&&timing.codeBytes>0,JSON.stringify(timing));
  check('the unchanged story catalog is reused from the browser cache',timing.storyBytes===0,JSON.stringify(timing));
}finally{unlinkSync(updateFile);unlinkSync(updatePage);}

const B=await player('startup-phone',{vp:{width:390,height:844},dark:true,storageState:await A.ctx.storageState({indexedDB:true})});
await B.addInitScript(()=>localStorage.setItem('statehood.theme','light'));
await open(B);await B.waitForSelector('.layout');
check('a saved light theme also wins over a dark system on a phone',await B.evaluate(()=>document.documentElement.dataset.theme==='light'&&getComputedStyle(document.body).backgroundColor==='rgb(232, 238, 235)'));
check('the phone layout stays within the viewport',await B.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await nav(B,'settings');await B.click('#sg-tab-display');await B.click('[data-act="theme"][data-v="auto"]');
check('Automatic theme can return to the dark system on the same phone session',await B.evaluate(()=>!document.documentElement.hasAttribute('data-theme')&&getComputedStyle(document.body).backgroundColor==='rgb(12, 22, 21)'));

const F=await player('startup-download-failure',{storageState:await A.ctx.storageState({indexedDB:true})});
await F.route(/\/assets\/texts\./,r=>r.abort());await open(F);
check('a missing texts download gives a visible retry message without a partial game',await until(()=>F.isVisible('.boot [role="alert"]'))&&/could not be downloaded/.test(await F.locator('.boot').textContent())&&!(await F.$('.layout')));
check('a failed texts download preserves the local nation',(await localNation(F)).name==='Quickland');
/* the edicts' text failing to download does not stop the game: it says so, keeps trying and saves nothing without it */
{const T=await player('startup-late-failure',{storageState:await A.ctx.storageState({indexedDB:true})});
  /* on the context, so the service worker's own copy (its install fetches the file too) fails as well; only the page's
     own requests are counted as tries */
  let tries=0;await T.ctx.route(/\/assets\/content\./,r=>{if(!r.request().serviceWorker())tries++;return r.abort();});await open(T);
  check('without the edicts’ text the game still starts',await until(()=>T.isVisible('.layout'),15000));
  check('and says the text has not downloaded yet',await until(async()=>/has not downloaded yet/.test(await T.locator('#toast').textContent().catch(()=>'')),8000));
  /* an edict on the desk opened now says its text is coming (or offers to try again), not motions with nothing on them;
     anywhere else the page holds text it waits for, a note says so */
  const desk=await T.evaluate(()=>{const x=(G.S.nation.inbox||[])[0];if(!x)return null;G.S.view='issues';G.S.openIssue=x.id;G.render();return x.id;});
  check('an edict opened before its text is in says so',!!desk&&await until(()=>T.isVisible('.edict .lz-wait'),8000)&&!(await T.locator('.edict .opts').count()),String(desk));
  check('a page waiting for text has a note that says so',await until(()=>T.evaluate(()=>!document.body.textContent.includes('\u2063')||!!document.querySelector('.lt-pill')),8000));
  check('it tries again',await until(()=>tries>=2,15000),String(tries));
  check('a nation is not saved with text it does not have',(await localNation(T)).name==='Quickland'&&!JSON.stringify(await T.evaluate(()=>Object.values(localStorage))).includes('\u2063'));
  await T.ctx.unroute(/\/assets\/content\./);
  /* the tries come 3, 10 and 30 seconds apart, then once a minute */
  check('once the text arrives the page has no placeholder left',await until(()=>T.evaluate(()=>!document.body.innerText.includes('\u2063')&&!document.querySelector('.lt-pill')),75000,500));
  await T.ctx.close();}

const noJS=await browser.newContext({javaScriptEnabled:false});const page=await noJS.newPage();await page.goto(BASE);
check('without JavaScript, the game keeps a visible explanation and legal links',await page.isVisible('noscript .boot-load')&&!!(await page.$('a[href="/privacy"]'))&&!(await page.isVisible('#ef')));
await noJS.close();// A visitor who has not touched the front page reads the region once and is not sent its live changes; the first tap starts them.
// Since the front page has figures of its own (home/live), such a visitor reads none of the region until then.
{const V=await player('startup-visitor');await open(V);await new Promise(r=>setTimeout(r,3000));
 check('an untouched visitor reads none of the region and opens no live feed',await V.evaluate(()=>!G.S.worldAll&&!G.HMB().hmEngaged()));
 const W=await player('startup-founder');await open(W);await found(W,'Latecomer');const uidW=await ready(W);
 await until(async()=>!(await localNation(W))?._dirty,15000);await new Promise(r=>setTimeout(r,4000));
 check('an untouched visitor is not sent the region’s live changes',await V.evaluate(id=>!(G.S.worldAll||{})[id],uidW));
 await V.mouse.click(3,3);
 check('the first tap brings them in',await until(()=>V.evaluate(id=>!!(G.S.worldAll||{})[id],uidW),20000));}
await finish();
