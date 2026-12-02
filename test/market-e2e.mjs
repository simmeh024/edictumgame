import { player, open, found, register, nav, until, nationDoc, check, finish, clearEmulators } from './lib.mjs';

await clearEmulators();
const a=await player('Market A'), b=await player('Market B');
const ua=await open(a); await found(a,'Market Aldoria'); await register(a);
const ub=await open(b); await found(b,'Market Borvia'); await register(b);
/* the one-time exchanges are on the Board of Trade's Market tab (TR_TABS, 1 December 2026) */
const market=async p=>{await nav(p,'trade'); await p.click('#trv-tab-market'); await p.waitForSelector('#mk-form');};
await market(a); await market(b);
await a.selectOption('#mk-giver','iron'); await a.selectOption('#mk-wantr','goods');
await a.fill('#mk-give','15'); await a.fill('#mk-want','20');
await a.click('#mk-form button[type=submit]');
const posted=await until(async()=>{const d=await nationDoc(ua);return d?.rec?.mkr?.find(x=>x.role==='maker');},45000);
check('posting reserves the maker’s resources',!!posted);
const offer=posted&&`${ua}_${posted.id}`;
const visible=offer&&await until(async()=>await b.locator(`[data-act="mk-accept"][data-id="${offer}"]`).count(),45000);
check('another nation sees the offer',!!visible);
if(visible){
  check('the seller or buyer flag is shown',await b.locator(`#mk-results [data-id="${offer}"]`).locator('..').locator('svg').count()>0);
  await b.fill('#mk-search','No matching nation');
  check('search filters the offer list',(await b.locator('#mk-results').textContent()).includes('No matching'));
  await b.fill('#mk-search','Market Aldoria');
  check('search finds the nation',await b.locator(`[data-act="mk-accept"][data-id="${offer}"]`).count()>0);
  await b.fill('#mk-search',''); await b.selectOption('#mk-resource','oil');
  check('resource filter hides unrelated offers',(await b.locator('#mk-results').textContent()).includes('No matching'));
  await b.selectOption('#mk-resource','');
}
if(visible){b.once('dialog',d=>d.accept());await b.click(`[data-act="mk-accept"][data-id="${offer}"]`);}
const paid=visible&&await until(async()=>{
  const [x,y]=await Promise.all([nationDoc(ua),nationDoc(ub)]);
  return x?.rec&&!x.rec.mkr?.length&&y?.rec&&!y.rec.mkr?.length&&x.rec.stock.goods>=80&&y.rec.stock.iron>=40;
},90000);
check('both nations receive their resources and clear their reservations',!!paid);
await finish();
