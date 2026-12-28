// A Shop sale: the catalogue's sale takes pct off products of its kinds between its from and its until, and, when it
// names products, off those alone. The server adds it to each checkout as a Paddle discount on the lines on sale, and
// the page shows the lower price beside the full one, struck through.
//   The first sale (2026-11-16, the owner: "Lets give 50% of everything from now until 23rd of Nov") named no products
//   and so took half off every pack. The second (2026-12-03) was the Spartan Pack's launch week alone. The one running
//   now (2026-12-17, the owner: 50% off the Founder's Package from now until the 26th at midnight) is the Founder's
//   Package alone, until the end of 26 December (UTC).
// Run with: node --test test/shop-sale.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CATALOGUE, SALE, saleOff, saleKey, saleDiscount} from '../functions/shop-core.js';
import { gameSource } from '../game/source.mjs';

const game=gameSource();
const server=readFileSync(new URL('../functions/shop.js',import.meta.url),'utf8');
const line=start=>{const a=game.indexOf(start);assert(a>0,`the game still has ${start}`);return game.slice(a,game.indexOf('\n',a));};
const DURING=Date.parse('2026-12-20T12:00:00Z'),BEFORE=Date.parse('2026-12-16T23:59:59Z'),END=Date.parse('2026-12-27T00:00:00Z');
const PACKS=Object.keys(CATALOGUE.products).filter(p=>CATALOGUE.products[p].kind==='once');

test('the sale: the Founder’s Package at half price from 17 December until the end of 26 December (UTC)',()=>{
  assert.equal(CATALOGUE.sale.pct,50);
  assert.equal(SALE.from,Date.parse('2026-12-17T00:00:00Z'));
  assert.equal(SALE.until,END,'up to 26 December, 23:59:59 UTC');
  assert.deepEqual(SALE.kinds,['once']);
  assert.deepEqual(SALE.products,['founder']);
  assert.ok(SALE.name.includes('Founder’s Package'),'the banner names it');
});

test('the sale is the Founder’s Package’s alone: every other pack, and the Chancery Club, keep their price',()=>{
  assert.ok(PACKS.length>=10&&PACKS.includes('founder')&&PACKS.includes('sparpack'));
  assert.equal(saleOff('founder',DURING),50);
  for(const p of PACKS)if(p!=='founder')assert.equal(saleOff(p,DURING),0,p);
  for(const p of ['vip','vipyear','giftvip'])assert.equal(saleOff(p,DURING),0,p);
  assert.equal(saleOff('founder',BEFORE),0,'not before it starts');
  assert.equal(saleOff('founder',END-1),50,'the last millisecond of 26 December');
  assert.equal(saleOff('founder',END),0,'over at midnight');
  assert.equal(saleOff('nosuch',DURING),0);
});

test('a sale with no products named takes its kinds whole, as the November one did',()=>{
  const src=readFileSync(new URL('../functions/shop-core.js',import.meta.url),'utf8');
  assert.match(src,/\(!SALE\.products\.length \|\| SALE\.products\.includes\(p\)\)/);
  const g=line('function shopSaleOff(');
  assert.match(g,/only=\[\]\.concat\(s\.products\|\|\[\]\)/);
  assert.match(g,/\(!only\.length\|\|only\.includes\(p\)\)/);
});

test('a checkout under the sale carries its key, so an older full-price one is not reused (nor a sale one after it)',()=>{
  assert.equal(saleKey(['founder'],DURING),'50@'+END);
  assert.equal(saleKey(['founder','orpack'],DURING),'50@'+END,'a basket with one line on sale');
  assert.equal(saleKey(['orpack'],DURING),'','a basket with none');
  assert.equal(saleKey(['vip'],DURING),'');
  assert.equal(saleKey(['founder'],END),'');
  assert.equal(saleKey(['founder'],BEFORE),'');
});

test('the Paddle discount: 50% off the lines on sale only, and it names the pack',()=>{
  const d=saleDiscount(['founder','orpack'],['pri_f','pri_a'],DURING);
  assert.equal(d.type,'percentage');assert.equal(d.amount,'50');
  assert.deepEqual(d.restrict_to,['pri_f'],'a line not on sale keeps its price');
  assert.match(d.description,/50% off Founder’s Package until 2026-12-26/);
  assert.equal(saleDiscount(['orpack','vip'],['pri_a','pri_v'],DURING),null);
  assert.equal(saleDiscount(['founder'],['pri_f'],END),null,'none after the sale');
});

test('the server adds it to every checkout and basket, and keeps which sale a checkout was opened under',()=>{
  assert.equal((server.match(/const disc = saleDiscount\(\[product\], \[price\], now\);if \(disc\) body\.discount = disc;/g)||[]).length,1);
  assert.equal((server.match(/\{ discount: disc, key: sk \} = checkoutDiscount\(products, prices, now\);/g)||[]).length,1);
  assert.equal((server.match(/\(s\.get\('sale'\) \|\| ''\) === sk/g)||[]).length,2,'reused only under the same sale');
  assert.equal((server.match(/\.\.\.\(disc \? \{ sale: sk \} : \{\}\)/g)||[]).length,2,'recorded with the checkout');
});

/* the page's price helpers, on the real catalogue, at a given moment */
function page(now,local){
  const ctx={Date,Math,Number,Object,Intl,SHOP:{local:local||null},shopCat:()=>CATALOGUE,shopNow:()=>now,esc:s=>String(s)};
  vm.createContext(ctx);
  const fns=['function shopSaleOff(','function shopSaleOn(','const shopCut=','function shopAmt(','function shopPrice(','function shopWas(','function shopPay(','function shopMoney('].map(line);
  vm.runInContext(fns.join('\n').replace(/^const /gm,'var '),ctx);
  return ctx;
}

test('the page shows half price, the full price struck through beside it',()=>{
  const G=page(DURING);
  assert.equal(G.shopSaleOn(),true);
  assert.equal(G.shopPrice('founder'),'€5.00');assert.equal(G.shopPrice('founder',true),'€9.99');
  assert.equal(G.shopAmt('founder'),500);
  assert.equal(G.shopWas('founder'),'<s class="shop-was">€9.99</s> ');
  assert.equal(G.shopPrice('orpack'),'€1.99','every other pack is its usual price');
  assert.equal(G.shopPrice('sparpack'),'€1.49');assert.equal(G.shopPrice('vip'),'€4.99','the Club is its usual price');
  assert.equal(G.shopWas('orpack'),'');assert.equal(G.shopWas('vip'),'');
});

test('in the player’s own currency too',()=>{
  const G=page(DURING,{cur:'MXN',p:{founder:'MX$209.39',vip:'MX$104.66'},a:{founder:20939,vip:10466}});
  assert.equal(G.shopPay('founder'),'MX$104.70');
  assert.equal(G.shopPay('vip'),'MX$104.66');
  assert.equal(G.shopWas('founder',true),'<s class="shop-was">MX$209.39</s> ');
});

test('before and after the sale, the usual prices and nothing struck',()=>{
  for(const t of [BEFORE,END]){
    const G=page(t);
    assert.equal(G.shopSaleOn(),false);assert.equal(G.shopPrice('founder'),'€9.99');assert.equal(G.shopWas('founder'),'');
  }
});

test('what a pack is worth stays its full price: the founders’ free pack, the Card Pack in the Founder’s Package',()=>{
  const ctx={Date,Math,Number,Object,Intl,SHOP:{local:null},shopCat:()=>CATALOGUE,shopNow:()=>DURING,esc:s=>String(s)};
  vm.createContext(ctx);
  vm.runInContext(['function shopSaleOff(','const shopCut=','function shopPrice(','function shopPayFull('].map(line).join('\n').replace(/^const /gm,'var '),ctx);
  assert.equal(ctx.shopPayFull('cbpack'),'€1.99');
  ctx.SHOP.local={cur:'MXN',p:{cbpack:'MX$52.25'},a:{cbpack:5225}};assert.equal(ctx.shopPayFull('cbpack'),'MX$52.25');
  assert.match(game,/pieces · worth \$\{esc\(shopPayFull\(p\)\)\}/);
  assert.ok(game.includes("more pieces, ${esc(shopPayFull('idpack'))} on its own. "),'the Card Pack’s full price on the Founder’s page');
});

test('the basket, the banner and the headline prices use it',()=>{
  /* each line as Paddle takes it: the sale's cut, unless the basket discount saves more (test/shop-round-five.test.mjs) */
  assert.match(game,/const cut=\(p,m\)=>d\.b\?\(d\.lines\.includes\(p\)\?Math\.round\(m\*\(100-d\.b\)\/100\):m\):shopCut\(p,m\);/);
  assert.match(game,/eur=shopMoney\(cur,ps\.reduce\(\(a,p\)=>a\+cut\(p,\(shopCatP\(p\)\|\|\{\}\)\.amount\|\|0\),0\)\)/);
  assert.match(game,/ps\.reduce\(\(a,p\)=>a\+cut\(p,L\.a\[p\]\),0\)/);
  assert.ok(game.includes('if(shopSaleOn()){const s=shopCat().sale,end=Date.parse(s.until)-1000,on=cards.filter(c=>c.sell&&!c.own&&shopSaleOff(c.p));'),'the strip at the top, for a pack on sale the player could buy');
  assert.ok(game.includes('on.length===1?`${on[0].name}, ${shpCut(s.pct)}`'),'which names the one pack on sale');
  assert.equal((game.match(/\$\{shopWas\((?:c\.)?p,true\)\}(?:<b>)?\$\{esc\(shopPay\((?:c\.)?p\)\)\}/g)||[]).length,5,'the price on every card, page and saved row (and the Signature Set’s own card and page), struck through during a sale');
});
