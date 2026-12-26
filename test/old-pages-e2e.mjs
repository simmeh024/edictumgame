// A tab of an older build over a newer build's save (docs/old-pages.md), as it went for Nilfgaard on 24 Dec 2026
// (VIT-AK0JE, VIT-VFSAG). The page here is this build's own script made an older one: it has never heard of the Gold Mine,
// nor of the number a record carries (bv). Another device on the new build saves a Gold Mine; the open tab takes that save
// up without it, its player changes something, and the tab may not save: it loads the new build, the mine stands, and what
// was changed is kept aside. Run with: npm run test:old-pages
import fs from 'node:fs';
import { PROJECT, FS_HOST, OUT, check, finish, until, sleep, player, open, found, restGet, fieldsText, clearEmulators } from './lib.mjs';

const DOCS = `http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents`;
const doc = async uid => {
  const r = await restGet('nations/' + uid);
  return r.status === 200 ? { f: r.body.fields, rev: Number(r.body.fields.rev.integerValue), rec: JSON.parse(fieldsText(r.body.fields)) } : null;
};
const mines = rec => (rec.cities || []).flatMap(c => c.b || []).filter(b => b.k === 'goldmine').length;
/* the nation is on the server and its saves have stopped: the same revision for 3 s (on a busy machine the first takes a while) */
async function quiet(uid) {
  let last = -1, same = 0;
  await until(async () => { const s = await doc(uid), r = s ? s.rev : -1; same = r >= 0 && r === last ? same + 1 : 0; last = r; return same >= 6; }, 60000, 500);
}

/* the older build: this one's script without the Gold Mine and without a word about bv */
const dir = new URL('../public/assets/', import.meta.url), file = fs.readdirSync(dir).find(f => /^game-test\.[0-9a-f]+\.js$/.test(f)), now = fs.readFileSync(new URL(file, dir), 'utf8');
/* the number this build's pages save with (game/parts/js/0190-regions-after-load.js), as the server knows it */
const SAVE_BV = JSON.parse(fs.readFileSync(new URL('../functions/civic-data.json', import.meta.url), 'utf8')).saveBv;
const id = (now.match(/,bv:([\w$]+),ready:/) || [])[1];
let cut = 0;
const older = now.replaceAll(`,bv:${id},`, () => (cut++, ',')).replace(/[\w$]+(?:\.[\w$]+)*\.bv=(?:[\w$]+\([\w$]+\)|[\w$]+)/g, () => (cut++, '0')).replace(/\bgoldmine:\{n:"Gold Mine"/, () => (cut++, 'zzmine:{n:"Gold Mine"'));
check('this build\'s script makes an older one: five places without bv, one without the Gold Mine', !!id && cut === 6, JSON.stringify({ id, cut }));

await clearEmulators();
const A = await player('old-page');
await A.ctx.route('**/assets/' + file, r => r.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: older }));
const uid = await open(A); await found(A, 'Nilfgard');
await quiet(uid);
const s0 = await doc(uid);
check('the older page founds and saves as ever, without a number', !!s0 && s0.rec.bv === undefined, JSON.stringify(s0 && s0.rec.bv));
await until(async () => { const r = A.locator('[data-ed="recovery-saved"]'); if (await r.isVisible()) await r.click(); return !(await A.evaluate(() => !!document.querySelector('dialog[open]'))); }, 15000, 500);

/* another device, on the new build, has built a Gold Mine */
let w = null, s1 = null;
for (let i = 0; i < 6 && !(w && w.ok); i++) {
  if (i) await sleep(700);
  const s = await doc(uid), f = s.f, rec = s.rec, t = Date.now();
  rec.bv = SAVE_BV; rec.updatedAt = t; rec.motto = 'Saved on the new build';
  rec.cities[0].b = [...(rec.cities[0].b || []), { k: 'goldmine', s: t - 9e7, d: t - 4e7 }];
  delete f.z; f.v = { integerValue: '1' }; f.j = { stringValue: JSON.stringify(rec) }; f.rev = { integerValue: String(s.rev + 1) }; f.updatedAt = { integerValue: String(t) };
  w = await fetch(`${DOCS}/nations/${uid}`, { method: 'PATCH', headers: { authorization: 'Bearer owner', 'content-type': 'application/json' }, body: JSON.stringify({ fields: f }) });
}
s1 = await doc(uid);
check('the newer build\'s save is in place, with its Gold Mine', w.ok && mines(s1.rec) === 1, String(w.status));
const took = await until(() => A.evaluate(rev => G.S.nation._rev === rev && { motto: G.S.nation.motto, fk: G.S.nation._fk || [], mines: G.S.nation.cities.flatMap(c => c.b || []).filter(b => b.k === 'goldmine').length }, s1.rev), 20000);
check('the open tab takes that save up and has lost the mine: the loss is one save away', !!took && took.mines === 0 && took.motto === 'Saved on the new build' && took.fk.includes('bv'), JSON.stringify(took));

/* its player goes on. The new build is what a reload loads */
await A.ctx.unroute('**/assets/' + file);
await A.evaluate(() => { window.__oldPage = 1; const n = G.clone(G.S.nation); n.motto = 'Typed on the old page'; G.commit(n); G.PG.saveSoon(); });
check('the tab may not save, and loads the new build by itself', !!(await until(() => A.evaluate(() => !window.__oldPage && !!(window.G && G.S.nation && G.S.ownIn)).catch(() => false), 40000)));
const s2 = await doc(uid);
check('the record still has its Gold Mine, and nothing of the old page', mines(s2.rec) === 1 && s2.rec.motto !== 'Typed on the old page' && s2.rec.bv === SAVE_BV, JSON.stringify({ rev: [s1.rev, s2.rev], mines: mines(s2.rec), motto: s2.rec.motto, bv: s2.rec.bv }));
const page = await A.evaluate(id => ({ mines: G.S.nation.cities.flatMap(c => c.b || []).filter(b => b.k === 'goldmine').length, motto: G.S.nation.motto, bv: G.S.nation.bv, dirty: G.S.nation._dirty,
  kept: (JSON.parse(localStorage.getItem('edictum.unsaved.' + id) || 'null') || { nation: {} }).nation.motto, toast: [...document.querySelectorAll('.toast, .ed-toast, [role="status"]')].map(e => e.textContent).join(' | ').slice(0, 400) }), uid);
check('the new page has the mine too', page.mines === 1 && page.motto === 'Saved on the new build' && page.bv === SAVE_BV, JSON.stringify(page));
check('what was changed on the old page is kept aside for the account menu', page.kept === 'Typed on the old page', JSON.stringify(page));
await A.screenshot({ path: OUT + '/old-pages.png' });

/* and the game goes on from there */
await A.evaluate(() => { const n = G.clone(G.S.nation); n.motto = 'On the new build'; G.commit(n); G.PG.saveSoon(); });
const s3 = await until(async () => { const s = await doc(uid); return s.rec.motto === 'On the new build' && s; }, 20000);
check('the new page saves, mine and number with it', !!s3 && mines(s3.rec) === 1 && s3.rec.bv === SAVE_BV, JSON.stringify(s3 && { rev: s3.rev, bv: s3.rec.bv }));
/* that copy lacks the mine, so the account menu's "Keep this copy instead" does not put it over the newer save */
check('the set-aside copy cannot be put over the newer save', (await A.evaluate(() => window.__edictum.useUnsaved())) === false && mines((await doc(uid)).rec) === 1);
await finish();
