// The basket discount made plain to the buyer (4 December 2026, "make bulk discounts more clear to the buyer"):
//   - a line at the top of the Shop with the tiers (two packs 15% off, three or more 25%)
//   - on each pack's card and in its drawer, what putting it in the basket brings ("Add it: 15% off both packs")
//   - in the basket's bar and drawer: the full sum struck through, the discount and what it saves, what one more pack
//     would bring, the tiers with the one reached marked, each line's own price, and what is not counted
//   - with a pack on sale, why the sale's price is the one taken (one discount a checkout, whichever saves more)
//   - a toast when adding or taking out a pack changes the discount
// The page's words are worked out by the same functions it draws with, run here against the real catalogue.
// Run with: node --test test/shop-basket-deal.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CATALOGUE, saleOff} from '../functions/shop-core.js';
import { gameSource } from '../game/source.mjs';

const game=gameSource();
const upto=(start,end)=>{const a=game.indexOf(start);assert(a>0,`the game still has ${start}`);const b=game.indexOf(end,a);assert(b>a,`${end} still follows ${start}`);return game.slice(a,b);};
const slice=(start,end)=>{const a=game.indexOf(start);assert(a>0,`the game still has ${start}`);const b=game.indexOf(end,a);assert(b>a,`${start} still ends with ${end}`);return game.slice(a,b+end.length);};
const P=CATALOGUE.products;
/* during the catalogue's sale (the Founder's Package, 17 to 26 December 2026), and after it */
const SALE_ON=Date.parse('2026-12-20T12:00:00Z'),SALE_OFF=Date.parse('2026-12-28T12:00:00Z');
const ORDER=Object.keys(P);

/* the page's basket functions, with the Shop's state as a stub: what the player could still buy is `sells` */
function page({now=SALE_OFF,bag=[],sells=ORDER.filter(p=>P[p].kind==='once'&&!P[p].giftOnly),local=null}={}){
  const toasts=[];
  const ctx={Intl,Math,Number,String,Date,
    shopCat:()=>CATALOGUE,shopCatP:p=>P[p]||null,shopSaleOff:p=>saleOff(p,now),shopCut:(p,m)=>Math.round(m*(100-saleOff(p,now))/100),
    SHOP:{cfg:{on:true},bag:[...bag],local},S:{mode:'world'},SHOP_PRODUCTS:ORDER,
    shopBagOk:p=>sells.includes(p)&&P[p]&&P[p].kind==='once'&&!P[p].giftOnly,
    esc:v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),
    cap1:s=>s?s.charAt(0).toUpperCase()+s.slice(1):s,toast:m=>toasts.push(m),toasts};
  ctx.shopBag=()=>ORDER.filter(p=>ctx.SHOP.bag.includes(p)&&ctx.shopBagOk(p));
  ctx.shopBagVia=p=>ctx.shopBag().find(q=>q!==p&&(P[q].includes||[]).includes(p))||'';
  vm.runInNewContext(slice('function shopMoney(cur,minor){','catch(e){return \'\';}}'),ctx);
  vm.runInNewContext(upto('function shopBundle(){','function shopBagBtn(p,card){'),ctx);
  vm.runInNewContext(upto('function shopDealToast(was){','function shopBagDel(p){'),ctx);
  return ctx;
}

test('the Shop names the tiers, while the player could still put two packs in a basket',()=>{
  const g=page();
  assert.equal(g.shopBundleText(),'two packs 15% off, three or more packs 25% off');
  assert.equal(g.shopDealOn(),true);
  assert.equal(page({sells:['orpack','founder']}).shopDealOn(),false,'one pack left to buy (the Founder’s does not count): nothing to say');
  const at=game.indexOf("if(!SHOP.dr&&shopDealOn())out.push(`<p class=\"notice shop-note shop-deal-n\"");
  assert.ok(at>0,'the line at the top of the Shop, not in a drawer');
  assert.match(game.slice(at,at+700),/Basket discount: \$\{esc\(shopBundleText\(\)\)\}\./);
  assert.match(game.slice(at,at+700),/The Founder’s Package and gifts are not counted\./);
});

test('each pack says what putting it in the basket brings',()=>{
  assert.equal(page().shopDeal('orpack'),'15% off with a second pack, 25% with a third','an empty basket: the tiers');
  assert.equal(page().shopDeal('founder'),'','the Founder’s Package is not counted');
  let g=page({bag:['orpack']});
  assert.equal(g.shopDeal('cbpack'),'Add it: 15% off both packs');
  assert.equal(g.shopDeal('orpack'),'','in the basket, with nothing off yet: its Added button says enough');
  g=page({bag:['orpack','cbpack']});
  assert.equal(g.shopDeal('tulippack'),'Add it: 25% off all three packs');
  assert.equal(g.shopDeal('orpack'),'15% off in your basket');
  g=page({bag:['orpack','cbpack','tulippack']});
  assert.equal(g.shopDeal('embpack'),'Add it: 25% off this one too');
  assert.equal(page({bag:['founder']}).shopDeal('orpack'),'15% off with a second pack, 25% with a third','the Founder’s in the basket counts for nothing');
  assert.ok(game.includes("const deal=card?'':shopDeal(p);"),'a drawer’s Buy row says it too');
  assert.ok(game.includes("(c.own||c.gift||!c.sell||SHOP.dr?'':shopDeal(c.p))"),'and each card, unless owned, a gift, not sold or behind a drawer');
});

test('the basket says what it saves, each line’s own price, and what one more pack brings',()=>{
  let g=page({bag:['orpack','cbpack']});
  let sum=g.shopBagSum(['orpack','cbpack']);
  assert.equal(sum.b,15);assert.equal(sum.eur,'€3.38');assert.equal(sum.was,'€3.98');assert.equal(sum.save,'€0.60');
  assert.equal(sum.rows.orpack.full,'€1.99');assert.equal(sum.rows.orpack.pay,'€1.69');assert.equal(sum.rows.orpack.off,true);
  assert.equal(g.shopBagDealNow(['orpack','cbpack'],sum),'<b>Basket discount: 15% off both packs</b> · you save €0.60');
  assert.equal(g.shopBundleNudge(['orpack']),'One more pack and both are 15% off.');
  assert.equal(g.shopBundleNudge(['orpack','cbpack']),'One more pack and all three are 25% off.');
  assert.equal(g.shopBundleNudge(['orpack','cbpack','tulippack']),'','the last tier reached');
  assert.equal(page({sells:['orpack','cbpack']}).shopBundleNudge(['orpack','cbpack']),'','no third pack left to buy: no promise');
  /* in the player's own currency where Paddle priced every line */
  g=page({local:{cur:'MXN',a:{orpack:3900,cbpack:3900},p:{}}});
  sum=g.shopBagSum(['orpack','cbpack']);
  assert.equal(sum.pay,'MX$66.30');assert.equal(sum.wasLoc,'MX$78');assert.equal(sum.save,'MX$11.70');
  assert.equal(sum.rows.cbpack.full,'MX$39');assert.equal(sum.rows.cbpack.pay,'MX$33.15');
  /* the founder's line is never cut, and the drawer says so */
  g=page({bag:['founder','orpack','cbpack']});
  sum=g.shopBagSum(['founder','orpack','cbpack']);
  assert.equal(sum.rows.founder.off,false);assert.equal(sum.rows.orpack.off,true);
  assert.ok(game.includes("not counted for the basket discount and ${out.length===1?'keeps its':'keep their'} own price."));
  assert.ok(game.includes('<ol class="shop-tiers" aria-label="The basket discount">'),'the tiers, the one reached marked');
});

test('with a pack on sale, the basket says why the sale’s price is the one taken',()=>{
  if(!saleOff('sparpack',SALE_ON))return;
  const g=page({now:SALE_ON,bag:['sparpack']});
  assert.equal(g.shopDeal('sparpack'),'','on sale and alone in the basket: no claim');
  assert.equal(page({now:SALE_ON}).shopDeal('sparpack'),'','its sale price may beat a pair’s discount, so its card makes no promise');
  assert.equal(g.shopDeal('orpack'),'','half off the Spartan Pack saves more than 15% off two: no claim either');
  const sum=g.shopBagSum(['sparpack','orpack']);
  assert.equal(sum.b,0);
  assert.match(g.shopBagDealNow(['sparpack','orpack'],sum),/^<b>Sale price<\/b>: it takes more off than the 15% basket discount, so it is the one you get · you save /);
  assert.equal(g.shopBundleNudge(['sparpack']),'','one more pack would not bring 15% off: the sale still wins');
});

test('a toast says when adding or taking out a pack changes the discount',()=>{
  const step=(was,now)=>{const g=page({bag:now});g.shopDealToast(was);return g.toasts.join(' | ');};
  assert.equal(step([],['orpack']),'In your basket. Add a second pack and both are 15% off.');
  assert.equal(step(['orpack'],['orpack','cbpack']),'Basket discount: 15% off both packs. One more pack and all three are 25% off.');
  assert.equal(step(['orpack','cbpack'],['orpack','cbpack','tulippack']),'Basket discount: 25% off all three packs.');
  assert.equal(step(['orpack','cbpack','tulippack'],['orpack','cbpack','tulippack','embpack']),'','still 25%: nothing to say');
  assert.equal(step(['orpack','cbpack','tulippack'],['orpack','cbpack']),'Basket discount now 15% off. One more pack and all three are 25% off.');
  assert.equal(step(['orpack','cbpack'],['orpack']),'No basket discount with one pack. One more pack and both are 15% off.');
  assert.equal(step([],['founder']),'','the Founder’s Package alone: nothing about the discount');
  assert.ok(game.includes("  else shopDealToast(was);\n  render();"),'adding');
  assert.ok(game.includes('const was=shopBag();SHOP.bag=SHOP.bag.filter(q=>q!==p);shopBagSave();shopDealToast(was);render();'),'taking out');
});
