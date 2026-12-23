/* The Board of Trade in four tabs (1 December 2026): the Floor, Deals, Market and Ledger. The page had grown to carry
   six jobs at once, so it is now built the way the Nation page's tabs are (NV_TABS): only the open tab is drawn.
   What this suite watches is the seam rather than the trading itself (test/board-trade.test.mjs and test/market-e2e.mjs
   have that): which tab a jump lands on, what the address says, and the deep links whose targets now sit on
   different tabs, which would otherwise land on the page and find nothing. */
import {OUT,PROJECT,check,finish,sleep,until,player,open,found,nav,text,localNation,nationDoc,errors,clearEmulators} from './lib.mjs';
if(!PROJECT.startsWith('demo-'))throw Error('The Trade tests require demo emulators');
await clearEmulators();
const view=async(p,v)=>{await p.waitForFunction(v=>window.G?.S.view===v,v);await sleep(220);};
const tab=p=>p.evaluate(()=>document.getElementById('trv-tabs')?.dataset.tab||'');
const hash=p=>p.evaluate(()=>location.hash);
const has=async(p,sel)=>await p.locator(sel).count()>0;
const body=p=>text(p,'#main');
const openTab=async(p,k)=>{await p.click('#trv-tab-'+k);await p.waitForFunction(k=>document.getElementById('trv-tabs')?.dataset.tab===k,k,{timeout:8000});await sleep(180);};
/* a link of the kind the desk, a reward or the tutorial puts up: data-dl names the landing, worked out when it is
   clicked (dlPlan), and the target may now be on a tab other than the one the jump lands on */
const dlLink=async(p,spec,t)=>{await p.evaluate(([spec,t])=>{document.getElementById('dl-probe')?.remove();
  const b=document.createElement('button');b.id='dl-probe';b.dataset.act='go';b.dataset.v='nation';b.dataset.dl=spec;if(t)b.dataset.t=t;b.textContent='probe';
  document.querySelector('#main').prepend(b);},[spec,t||'']);await p.click('#dl-probe');};

const A=await player('trade tabs'),uidA=await open(A);await found(A,'TabsHarbor');await view(A,'nation');
await nav(A,'trade');await view(A,'trade');

check('the Board of Trade opens in four tabs, on the Floor',
  JSON.stringify(await A.locator('#trv-tabs .trv-tab').allTextContents())===JSON.stringify(['Floor','Deals','Market','Ledger'])
  &&await tab(A)==='floor'&&await hash(A)==='#trade',
  JSON.stringify({tabs:await A.locator('#trv-tabs .trv-tab').allTextContents(),tab:await tab(A),hash:await hash(A)}));
check('the tabs are the page’s index: no section menu above them',
  await A.locator('.ux-section-links').count()===0&&!await A.$('#ux-section-select'));
check('desktop: the tabs need no horizontal scrollbar',await A.locator('#trv-tabs').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
check('only the open tab is built: the Floor has the resources and the form, and none of the other tabs’ markup',
  await has(A,'#deal-form')&&await A.locator('.tr-strip .trs-c').count()===5&&await A.locator('.tr-eff b').count()===3
  &&!await has(A,'.tb-tbl')&&!await has(A,'#nation-market')&&!await has(A,'#gb-mkt')&&!(await body(A)).includes('Trade history'));

/* the headline figure is the gap the resource runs at, not its net trade: a nation importing iron against a shortage
   used to show a cheerful +2 directly above the word "Shortage" */
const strip=p=>p.$$eval('.tr-strip .trs-c',cs=>cs.map(c=>({st:[...c.classList].join('.'),v:c.querySelector('.trs-v').textContent.trim(),s:c.querySelector('.trs-s').textContent.trim()})));
{const S5=await strip(A);
 check('each resource shows the gap it runs at, so the figure, the colour and the word agree',
   S5.length===5&&S5.every(c=>/\bdown\b/.test(c.st)?c.v.startsWith('−')&&/^Shortage/.test(c.s):/\bup\b/.test(c.st)?c.v.startsWith('+')&&/^Surplus/.test(c.s):/^Balanced/.test(c.s)),
   JSON.stringify(S5));}

await openTab(A,'market');
check('Market holds the board, the world prices and the one-time exchanges, and the address names the tab',
  await has(A,'.tb-tbl')&&(await body(A)).includes('World prices')&&await has(A,'#nation-market')&&await has(A,'#mk-form')
  &&!await has(A,'#deal-form')&&await hash(A)==='#trade/market',
  JSON.stringify({hash:await hash(A)}));
check('a standing deal and a single swap are ruled apart, each saying which it is',
  (await text(A,'#nation-market h3')).includes('One-time exchanges')&&(await body(A)).includes('Market board'));
/* the two exchanges that need no standing deal open the tab, the one-time exchanges first and the Bureau's market
   under them; the rule falls below the pair, and the world prices and the board follow it */
check('the Bureau’s market stands with the one-time exchanges rather than above every tab',
  await has(A,'.tr-swaps #gb-mkt')&&await has(A,'.tr-swaps #nation-market')
  &&await A.evaluate(()=>[...document.querySelectorAll('.tr-swaps>*')].map(e=>e.id).join()==='nation-market,gb-mkt'));
check('the exchanges come before the world prices and the board, which close the tab',
  await A.evaluate(()=>{const q=s=>document.querySelector(s),at=e=>[...document.querySelectorAll('#main *')].indexOf(e);
    return at(q('#nation-market'))<at(q('#gb-mkt'))&&at(q('#gb-mkt'))<at(q('.tr-prices'))&&at(q('.tr-prices'))<at(q('.tb-tbl'));}));

await openTab(A,'ledger');
check('Ledger holds the trends and the history, and nothing of the market',
  (await body(A)).includes('Trends')&&(await body(A)).includes('Trade history')&&!await has(A,'.tb-tbl')&&await hash(A)==='#trade/ledger');

await openTab(A,'deals');
check('Deals shows the slot meter and, with nothing waiting, says where to start',
  await has(A,'.tr-slots')&&(await body(A)).includes('No trade deals yet')&&await hash(A)==='#trade/deals');
await A.click('.empty [data-act="trv-tab"][data-v="floor"]');await sleep(250);
check('its “Propose a deal” opens the Floor, and the address drops the tab name again',
  await tab(A)==='floor'&&await has(A,'#deal-form')&&await hash(A)==='#trade');

/* A refresh before the first save has landed reads back the record kept before the land was claimed, and an
   unsettled nation has nothing to trade and so no tabs: wait for the server to have the location. */
check('the nation’s land reaches the server before the refresh',!!await until(async()=>(await nationDoc(uidA))?.rec?.loc,30000));
await openTab(A,'market');await A.reload();await A.waitForSelector('.layout');await view(A,'trade');await A.waitForSelector('#trv-tabs',{timeout:20000});await sleep(200);
check('a refresh on a tab’s address opens that tab',!!await until(async()=>await tab(A)==='market'&&await has(A,'#mk-form'),10000),JSON.stringify({tab:await tab(A),hash:await hash(A)}));

await A.focus('#trv-tab-market');await A.keyboard.press('ArrowRight');await sleep(220);
check('the arrow keys move along the tabs, carrying the focus',
  await tab(A)==='ledger'&&await A.evaluate(()=>document.activeElement?.id)==='trv-tab-ledger');
await A.keyboard.press('Home');await sleep(220);
check('and Home returns to the first',await tab(A)==='floor');

/* the board's figures are the page's own way into the form, and the form is on another tab now */
await openTab(A,'market');
{const cell=A.locator('.tb-tbl [data-act="tr-fill"]').first(),n=await A.locator('.tb-tbl [data-act="tr-fill"]').count();
 const who=n?await cell.getAttribute('data-w'):'',what=n?await cell.getAttribute('data-r'):'';
 if(n)await cell.click();await sleep(350);
 check('a figure on the board fills the form in on the Floor, and the address follows',
   !!n&&await tab(A)==='floor'&&await A.inputValue('#tr-w')===who&&await A.inputValue('#tr-rr')===what&&await hash(A)==='#trade',
   JSON.stringify({cells:n,who,what,tab:await tab(A),hash:await hash(A)}));}

/* an offer waiting on an answer is the one thing that should pull a player past the Floor */
const B=await player('trade tabs neighbour'),uidB=await open(B);await found(B,'TabsVale');
/* each side knows the other once its record has come through; the page draws the partners it knew when it was drawn,
   so B comes back to the Floor afterwards rather than waiting on the list it already has */
const paired=!!await until(()=>B.evaluate(id=>G.allNations().some(n=>n.id===id),uidA),60000)
  &&!!await until(()=>A.evaluate(id=>G.allNations().some(n=>n.id===id),uidB),60000);
await nav(B,'trade');await view(B,'trade');await B.waitForSelector('#trv-tabs',{timeout:20000});
check('the two nations appear among each other’s trading partners',paired&&await B.locator(`#tr-w option[value="${uidA}"]`).count()===1,
  JSON.stringify({paired,opts:await B.$$eval('#tr-w option',o=>o.map(x=>x.value))}));
await B.selectOption('#tr-w',uidA);await B.selectOption('#tr-gr','food');await B.selectOption('#tr-rr','iron');
await B.fill('#tr-ga','2');await B.fill('#tr-ra','1');await B.click('#deal-form button[type="submit"]');
check('the neighbour’s offer is sent',await until(async()=>(await localNation(B)).deals?.some(d=>d.w===uidA)),JSON.stringify((await localNation(B)).deals));
const waiting=await until(()=>A.evaluate(id=>G.BT().economy().pending.some(p=>p.from===id&&p.to===G.myId()),uidB),60000);
check('and reaches the other side',!!waiting);
await nav(A,'nation');await nav(A,'trade');await view(A,'trade');
check('an offer waiting on an answer opens Trade on Deals, the tab counting it',
  await tab(A)==='deals'&&await hash(A)==='#trade/deals'&&(await text(A,'#trv-tab-deals')).includes('1')&&await has(A,'[data-act="tr-accept"]'),
  JSON.stringify({tab:await tab(A),hash:await hash(A),label:await text(A,'#trv-tab-deals')}));

/* The deep links are the part the split could have broken quietly. DL_DD.deal and the tutorial's trade step both
   point at #deal-form, which is on the Floor, while an offer waiting lands the jump on Deals; the offers notice
   points at .tr-in-h, which is on Deals. Each link opens the tab its target lives on (trvFind). */
await nav(A,'nation');await dlLink(A,'sel:trade:#deal-form');await view(A,'trade');await sleep(500);
check('a deep link to the form opens the Floor although an offer waits on Deals',
  await tab(A)==='floor'&&await has(A,'#deal-form'),JSON.stringify({tab:await tab(A)}));
await nav(A,'nation');await dlLink(A,'sel:trade:.tr-in-h','floor');await view(A,'trade');await sleep(500);
check('and a deep link to the offers heading opens Deals from the Floor',
  await tab(A)==='deals'&&await has(A,'.tr-in-h'),JSON.stringify({tab:await tab(A)}));

/* sanctions and war both bar a deal, but they are not the same thing, and the partner list said "at war" for both */
await A.evaluate(id=>{const n=G.clone(G.S.nation);n.emb={...(n.emb||{}),[id]:{t:Date.now()}};G.commit(n);G.render();},uidB);
await openTab(A,'floor');
{const o=await A.evaluate(id=>{const e=document.querySelector(`#tr-w option[value="${CSS.escape(id)}"]`);return e?{t:e.textContent,d:e.disabled}:null;},uidB);
 check('an embargoed partner is barred and says so, instead of being called at war',
   !!o&&o.d&&/\(embargo\)/.test(o.t)&&!/at war/.test(o.t),JSON.stringify(o));}

/* every link to the Bureau's market in the game, from the shortage chips to the expeditions' "Buy at the market",
   is this one action, so the probe stands in for all of them */
await A.evaluate(()=>{document.getElementById('gb-probe')?.remove();
  const b=document.createElement('button');b.id='gb-probe';b.type='button';b.dataset.act='gb-market';b.dataset.r='iron';b.textContent='probe';
  document.querySelector('#main').prepend(b);});
await A.click('#gb-probe');await sleep(500);
check('a link to the Bureau’s market opens the Market tab and lands on it',
  await tab(A)==='market'&&await has(A,'#gb-mkt')&&await hash(A)==='#trade/market',JSON.stringify({tab:await tab(A),hash:await hash(A)}));

/* the pictures: the Floor light and dark, then the other three */
const shot=async(p,n)=>{await p.evaluate(()=>{document.querySelector('#toast')?.style.setProperty('visibility','hidden');document.activeElement?.blur();window.scrollTo({top:0,left:0,behavior:'instant'});});await sleep(200);await p.screenshot({path:OUT+'/'+n});};
await A.evaluate(()=>document.getElementById('gb-probe')?.remove());
await openTab(A,'floor');await shot(A,'trade-floor-1280.png');
await A.evaluate(()=>document.documentElement.setAttribute('data-theme','dark'));await shot(A,'trade-floor-dark-1280.png');
await A.evaluate(()=>document.documentElement.removeAttribute('data-theme'));
await openTab(A,'deals');await shot(A,'trade-deals-1280.png');
await openTab(A,'market');await shot(A,'trade-market-1280.png');
await openTab(A,'ledger');await shot(A,'trade-ledger-1280.png');

/* what reaches past the window, named, so a sideways scroll says which element caused it */
const wide=p=>p.evaluate(()=>{const R=document.documentElement,w=R.clientWidth,out=[];
  for(const el of document.body.querySelectorAll('*')){const r=el.getBoundingClientRect();if(r.width>0&&r.right>w+1)
    out.push((el.id?'#'+el.id:typeof el.className==='string'&&el.className.trim()?'.'+el.className.trim().split(/\s+/).join('.'):el.localName)+'@'+Math.round(r.right));}
  return {scroll:R.scrollWidth,client:w,over:out.slice(0,8)};});
const C=await player('trade tabs phone',{vp:{width:390,height:844},storageState:await A.ctx.storageState({indexedDB:true})});
await open(C);await C.waitForSelector('.layout');await nav(C,'trade');await view(C,'trade');await C.waitForSelector('#trv-tabs',{timeout:20000});
{const w=await wide(C);
 check('on a phone the tab bar is there and the page does not scroll sideways',
   await C.locator('#trv-tabs').isVisible()&&w.scroll<=w.client+1,JSON.stringify(w));}
await openTab(C,'floor');
{const w=await wide(C);check('nor does the Floor',w.scroll<=w.client+1,JSON.stringify(w));}
check('and the resource strip wraps into columns rather than five squeezed cells',
  await C.locator('.tr-strip .trs-c').count()===5&&await C.locator('.tr-strip').evaluate(e=>e.firstElementChild.getBoundingClientRect().width>e.getBoundingClientRect().width/5+10),
  JSON.stringify(await C.locator('.tr-strip').evaluate(e=>({strip:Math.round(e.getBoundingClientRect().width),cell:Math.round(e.firstElementChild.getBoundingClientRect().width)}))));
await shot(C,'trade-floor-390.png');
await openTab(C,'market');await shot(C,'trade-market-390.png');

check('no page errors',errors.length===0,errors.join('; '));await finish();
