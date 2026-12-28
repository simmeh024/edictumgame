// Shop round five (4 December 2026; the owner picked ideas 4, 5, 6, 7, 9, 16, 18, 19, 20, 22 and 24 of 24):
//   4  local prices rounded per country (Paddle's own price overrides; the page drops the cents of a whole amount)
//   5  Google Pay and iDEAL (Paddle's checkout settings), 6 saved cards (a customer auth token on each checkout)
//   7  the seven packs that had never sold now €1.99
//   9  the basket discount: two packs 15% off, three or more 25%, the Founder's Package neither counted nor discounted;
//      one discount a checkout, so with a pack on sale the basket gets whichever saves more, the same on page and server
//  16  "Finery spotted on" another player's nation page, with Try it on and the pack
//  18  a New mark for a fortnight, and sorting
//  19  Wear it all, after a purchase and in an owned pack's drawer, with Undo
//  20  Your purchases in Settings › Account, with Paddle's invoice for what the player paid for
//  22  the shop's funnel: Shop, product, checkout, paid, counted once a day per player, on the admin Shop statistics page
//  24  blocked: Paddle sends no recovery email for a checkout the game opens (transactionId), so there is nothing to build
// Run with: node --test test/shop-round-five.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CATALOGUE, PRODUCTS, BUNDLE, bundleOff, bundleLines, checkoutDiscount, saleOff} from '../functions/shop-core.js';
import {funnelSummary} from '../functions/shop-stats.js';
import { gameSource } from '../game/source.mjs';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const game=gameSource(),server=read('../functions/shop.js'),admin=read('../functions/admin.js'),rules=read('../firestore.rules'),shim=read('../src/shim.js');
const slice=(start,end)=>{const a=game.indexOf(start);assert(a>0,`the game still has ${start}`);const b=game.indexOf(end,a);assert(b>a,`${start} still ends with ${end}`);return game.slice(a,b+end.length);};
const upto=(start,end)=>{const a=game.indexOf(start);assert(a>0,`the game still has ${start}`);const b=game.indexOf(end,a);assert(b>a,`${end} still follows ${start}`);return game.slice(a,b);};
const arr=a=>Array.from(a);
const P=CATALOGUE.products,PACKS=Object.keys(P).filter(p=>P[p].kind==='once'&&!P[p].giftOnly);
/* during the catalogue's sale (the Founder's Package, 17 to 26 December 2026), and after it */
const SALE_ON=Date.parse('2026-12-20T12:00:00Z'),SALE_OFF=Date.parse('2026-12-28T12:00:00Z');

test('7: the seven packs that had never sold cost €1.99',()=>{
  for(const p of ['orpack','cbpack','tulippack','cartopack','embpack','mayapack','afripack'])assert.equal(P[p].amount,199,p);
  /* the public pricing page says so too */
  const page=read('../src/pricing.html');
  for(const p of ['orpack','cbpack','tulippack','cartopack','embpack','mayapack','afripack']){const at=page.indexOf('<h2>'+P[p].name+'</h2>');
    assert.ok(at>0,`${P[p].name} is on the pricing page`);assert.match(page.slice(at,page.indexOf('</div></div>',at)),/€1\.99/,P[p].name);}
});

test('18: every product says the day it went on sale, and the page marks the new ones for a fortnight',()=>{
  for(const [k,v] of Object.entries(P))assert.ok(Number.isFinite(Date.parse(v.added)),`${k} has an added date`);
  assert.ok(game.includes('const SHOP_NEW_DAYS=14;'));
  assert.ok(game.includes("return shopIsNew(c.p,t)?'New':'';")&&game.includes("cards.filter(c=>c.sell&&!c.own)"),'the New mark, on what the player does not own');
  assert.ok(/const SHOP_SORTS=\[\['','The Bureau’s order'\],\['new','Newest first'\],\['price','Price, lowest first'\],\['pieces','Most pieces'\]\];/.test(game));
  assert.ok(game.includes("const sale=shopSortCards(cards.filter("),'the sort orders the one grid');
  /* the saved sort is read before SHOP_SORTS exists (the Shop's state is set up first), so it is checked by its keys */
  assert.ok(game.includes("SHOP.sort=(v=>typeof v==='string'&&/^(new|price|pieces)$/.test(v)?v:'')(shopLs('sort',''));"));
  /* the sort itself */
  const ctx={SHOP_NEW_DAYS:14,SHOP:{sort:''},shopCatP:p=>P[p],shopAmt:p=>P[p]&&P[p].amount,shopNow:()=>SALE_OFF,DAY:86400000,Infinity};
  vm.runInNewContext(slice('function shopAdded(p){','return by?[...cs].sort((a,b)=>by(a)-by(b)||i.get(a)-i.get(b)):cs;}'),ctx);
  const cards=['founder','orpack','winterpack','sparpack','beastpack'].map(p=>({p}));
  assert.deepEqual(arr(ctx.shopSortCards(cards).map(c=>c.p)),cards.map(c=>c.p),'the Bureau’s order keeps the grid as laid out');
  ctx.SHOP.sort='new';assert.deepEqual(arr(ctx.shopSortCards(cards).map(c=>c.p).slice(0,3)),['sparpack','winterpack','beastpack']);
  ctx.SHOP.sort='price';assert.equal(ctx.shopSortCards(cards).at(-1).p,'founder','the dearest last');
  assert.equal(ctx.shopIsNew('sparpack',Date.parse('2026-12-16T12:00:00Z')),true);
  assert.equal(ctx.shopIsNew('sparpack',Date.parse('2026-12-17T12:00:00Z')),false,'a fortnight, no more');
  assert.equal(ctx.shopIsNew('orpack',SALE_OFF),false);
});

test('9: the basket discount, as the catalogue sets it',()=>{
  assert.deepEqual(CATALOGUE.bundle.tiers,[[2,15],[3,25]]);
  assert.deepEqual(BUNDLE.except,['founder','signpack']); /* the Signature Set is a set already */
  assert.equal(bundleOff(['orpack']),0);
  assert.equal(bundleOff(['orpack','cbpack']),15);
  assert.equal(bundleOff(['orpack','cbpack','tulippack']),25);
  assert.equal(bundleOff(['orpack','cbpack','tulippack','embpack','mayapack']),25,'three or more');
  assert.equal(bundleOff(['founder','orpack']),0,'the Founder’s Package does not count');
  assert.deepEqual(bundleLines(['founder','orpack','cbpack']),['orpack','cbpack'],'nor is it discounted');
});

test('9: one discount a checkout: the basket’s, or the sale’s when that saves more',()=>{
  const price=p=>'pri_'+p.padEnd(10,'x');
  const two=checkoutDiscount(['orpack','cbpack'],['orpack','cbpack'].map(price),SALE_OFF);
  assert.equal(two.key,'b15');assert.equal(two.discount.type,'percentage');assert.equal(two.discount.amount,'15');
  assert.deepEqual(two.discount.restrict_to,['orpack','cbpack'].map(price));
  const withF=checkoutDiscount(['founder','orpack','cbpack'],['founder','orpack','cbpack'].map(price),SALE_OFF);
  assert.deepEqual(withF.discount.restrict_to,['orpack','cbpack'].map(price),'the Founder’s line keeps its price');
  assert.equal(checkoutDiscount(['founder','orpack'],['founder','orpack'].map(price),SALE_OFF).discount,null);
  if(saleOff('founder',SALE_ON)){
    const s=checkoutDiscount(['founder','orpack','cbpack'],['founder','orpack','cbpack'].map(price),SALE_ON);
    assert.ok(!s.key.startsWith('b'),'half off the Founder’s Package saves more than 15% off two packs');
    assert.deepEqual(s.discount.restrict_to,[price('founder')],'so the sale’s discount is taken, on the Founder’s line alone');
  }
});

test('9: the page picks the same discount as the server, for every basket of two and three packs',()=>{
  const ctx={shopCat:()=>CATALOGUE,shopCatP:p=>P[p],shopSaleOff:p=>saleOff(p,ctx.now),now:SALE_OFF};
  vm.runInNewContext(upto('function shopBundle(){','function shopBundleNext(ps){'),ctx);
  const all=[...PACKS];let n=0;
  for(const now of [SALE_ON,SALE_OFF]){ctx.now=now;
    for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++)for(const k of [-1,...all.keys()].filter(k=>k<0||k>j)){
      const ps=[all[i],all[j],...(k<0?[]:[all[k]])],srv=checkoutDiscount(ps,ps.map(p=>'pri_'+p.padEnd(10,'x')),now),page=ctx.shopBagDisc(ps);
      assert.equal(page.b?'b'+page.b:'',srv.key.startsWith('b')?srv.key:'',ps.join('+'));n++;}}
  assert.ok(n>100,`${n} baskets`);
  assert.ok(server.includes('{ discount: disc, key: sk } = checkoutDiscount(products, prices, now);'),'the basket asks shop-core');
});

test('4: a whole local amount shows without its cents, on the page and in the checkout’s price labels',()=>{
  const ctx={Intl,Math};vm.runInNewContext(slice('function shopMoney(cur,minor){','catch(e){return \'\';}}'),ctx);
  assert.equal(ctx.shopMoney('MXN',3900),'MX$39');
  assert.equal(ctx.shopMoney('EUR',199),'€1.99');
  assert.equal(ctx.shopMoney('GBP',1000),'£10');
  assert.equal(ctx.shopMoney('USD',999),'US$9.99');
  assert.ok(shim.includes('n % d === 0 && n >= 10 * d'));
});

test('6: saved cards: each checkout carries a customer auth token for the transaction’s own customer',()=>{
  assert.ok(server.includes("if (!isId(ctm, 'ctm') || !t || t.customer_id !== ctm) return '';"),'never another customer’s');
  assert.ok(server.includes("api(cfg, 'POST', '/customers/' + ctm + '/auth-token')"));
  assert.equal((server.match(/\.\.\.\(auth \? \{ auth \} : \{\}\)/g)||[]).length,4,'every checkout and basket answer, new or reused');
  assert.ok(shim.includes('customerAuthToken'));
  assert.ok(game.includes("auth:typeof r.auth==='string'?r.auth:''"));
});

test('16: another player’s page lists the Shop pieces it wears, by what the server lists for it',()=>{
  assert.ok(game.includes('return n===S.nation?on:on.filter(id=>czHolds(n,id,n.cz));'),'only finery the server vouches for');
  assert.ok(game.includes('Finery spotted on ${esc(theName(n))}'));
  assert.ok(game.includes('data-act="shop-spot-try"')&&game.includes('data-act="shop-spot-pack"'));
  assert.ok(game.includes("else if(a==='shop-spot-try')spotTry(el.dataset.id,el.dataset.k);"));
  assert.ok(/if\(!n\|\|x\.npc\|\|x\.me\|\|x\.prev\|\|S\.mode!=='world'\)return '';/.test(game),'not on the player’s own page, an NPC’s or a preview');
});

test('19: Wear it all puts a pack’s pieces on in one change that Undo takes back',()=>{
  assert.ok(game.includes("const SHOP_WEAR_LB='your look from before the pack';"));
  assert.ok(game.includes('czSave(o=>{Object.assign(o,w.set);'));
  assert.ok(game.includes("act:{a:'shop-wear-undo',l:'Undo'}"));
  assert.ok(game.includes("act:{a:'shop-wear',l:'Wear it all'}"),'offered when a pack’s payment is confirmed');
  assert.ok(game.includes('const bar=own?`${shopWearBtn(p)}'),'and on an owned pack’s page');
  assert.ok(game.includes('if(e&&e.lb===SHOP_WEAR_LB&&CZ.undo.length===SHOP.wearN)'),'Undo only while it is the last change');
});

test('20: Your purchases: the caller’s own, gifts both ways, and invoices only for what they paid for',()=>{
  assert.ok(server.includes("if (d.step === 'purchases') return purchases(cfg, uid);"));
  assert.ok(server.includes("if (d.step === 'invoice') return invoice(cfg, uid, d);"));
  assert.ok(server.includes("db.collection('shopTx').where('uid', '==', uid).get(), db.collection('shopTx').where('payer', '==', uid).get()"));
  assert.ok(server.includes("...(got ? {} : { cur: String(d.cur || '').slice(0, 3), total: Number(d.total) || 0 })"),'a received gift shows no price');
  assert.ok(server.includes("payer !== uid || s.get('status') !== 'completed'"),'an invoice is its payer’s alone');
  assert.ok(server.includes("api(cfg, 'GET', '/transactions/' + txn + '/invoice')"));
  assert.ok(/field === 'r' \|\| field === 's' \|\| field === 'l' \|\| field === 'i'/.test(server),'both paced');
  assert.ok(game.includes('    ${buysSection()}\n    ${rcSection()}'),'in Settings › Account');
  const ctx={};vm.runInNewContext(slice('function sgTabOfId(id){',"return 'nation';\n}"),ctx);
  assert.equal(ctx.sgTabOfId('set-buys'),'account');
  assert.ok(game.includes("w=window.open('','_blank');if(w){w.opener=null;"),'the window opens on the tap');
});

test('22: the funnel: once a day per player and step, counted with the checkouts and payments',()=>{
  assert.ok(server.includes("if (!cfg.on) return { ok: true };\n  if (d.step === 'seen') return seen(uid, d);"),'cheap: no account lookup');
  assert.ok(server.includes("if (had.includes(key) || had.length >= SEEN_MAX) return;"));
  assert.ok(server.includes("'shopGrant/', 'shopSeen/'].map(c => db.doc(c + uid).delete())"),'gone with the account');
  assert.ok(rules.includes('match /shopSeen/{uid} { allow read, write: if false; }'));
  assert.ok(rules.includes('match /shopFunnel/{day} { allow read, write: if false; }'));
  assert.ok(admin.includes('out.funnel = funnelSummary('));
  for(const s of ["if(SHOP.cfg.on)shopSeen('view');","shopSeen('drawer',p);","shopSeen('spot',p);"])assert.ok(game.includes(s),s);
  assert.ok(read('../game/lazy/shopstats.js').includes('${d.funnel?shFunnel(d.funnel):\'\'}'),'the admin page draws it (a lazy page since 19 Dec 2026)');
  const now=Date.parse('2026-12-04T12:00:00Z'),H=3600000;
  const f=funnelSummary({days:[{d:'2026-12-03',view:10,drawer:4,drawerP:{orpack:3,cbpack:1},spot:1,spotP:{orpack:1}},{d:'2026-10-01',view:99}],
    cks:[{id:'txn_a',uid:'u1',product:'orpack',at:now-24*H},{id:'txn_b',uid:'u2',product:'basket',products:['orpack','cbpack'],at:now-2*H},{id:'txn_c',uid:'u3',product:'cbpack',at:now-60000},
      {id:'txn_d',uid:'u4',product:'orpack',at:now-40*24*H},{id:'txn_e',uid:'u5',product:'orpack',at:now-H*3,env:'sandbox'}],
    txs:[{id:'txn_a',status:'completed'}]},now,'live');
  assert.equal(f.view,10,'October is outside the 30 days');assert.equal(f.drawer,4);assert.equal(f.spot,1);
  assert.equal(f.opened,3,'the old one and the sandbox one are left out');assert.equal(f.paid,1);assert.equal(f.left,1);assert.equal(f.waiting,1,'opened a minute ago: may still be paid');
  assert.equal(f.openers,3);assert.equal(f.payers,1);
  const op=f.products.find(p=>p.k==='orpack'),cb=f.products.find(p=>p.k==='cbpack');
  assert.deepEqual([op.drawer,op.spot,op.opened,op.paid,op.left],[3,1,2,1,1]);
  assert.deepEqual([cb.drawer,cb.opened,cb.paid,cb.left],[1,2,0,1]);
  assert.equal(f.days.length,30);assert.equal(f.days.find(x=>x.d==='2026-12-03').view,10);
});

test('24 is blocked by Paddle, and nothing pretends otherwise',()=>{
  /* Paddle's checkout recovery skips transactions created through the API and opened by transactionId, as every checkout
     here is: a recovery discount would never be sent, so none is configured */
  assert.ok(!/recovery/i.test(JSON.stringify(CATALOGUE)));
  assert.ok(PRODUCTS.length>=17);
});
