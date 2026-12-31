// Ten new icons, free: charges for the coat of arms and the same ten as flag emblems; five new shields, the Mural
// shield opening with five cities (emulators). Five more free icons came on 2026-11-14: portcullis, escallop,
// cornucopia, windmill and elephant. On 2026-11-20 a motorbike and a volcano, which come with honouring the result
// of the edict “Designed by a Nine-Year-Old”.
import { OUT, check, finish, until, player, open, found, czSection, flagStudio, closeFlagStudio, armsStudio, armsSet, closeArmsStudio } from './lib.mjs';
const KS = ['acorn', 'torch', 'scales', 'hourglass', 'quill', 'helm', 'grapes', 'lighthouse', 'dove', 'pine', 'portcullis', 'escallop', 'cornucopia', 'windmill', 'elephant'];
const SH = ['kite', 'round', 'polish', 'tudor', 'mural'];
const A = await player('icons', { recovery: true });
await open(A); await found(A, 'Iconia');
const openCz = async () => { await A.evaluate(() => { G.S.view = 'customise'; G.render(); }); await armsStudio(A, 'charges'); await A.waitForSelector('#as-c-c-lighthouse'); };
// the arms are designed in the Arms Studio: a charge or a shield chosen there, and saved
const wear = (f, v) => armsSet(A, f === 's' ? 'shield' : 'charges', f, v), blazon = () => A.evaluate(() => document.querySelector('#ar-st .as-blazon').textContent);
await openCz();
check('the fifteen free charges can be chosen at once', await A.evaluate(ks => ks.every(k => { const b = document.querySelector('#as-c-c-' + k + '[data-ars="set"]'); return b && b.querySelector('svg path'); }), KS));
await closeArmsStudio(A);
// the flag's emblems are chosen in the Flag Studio
await flagStudio(A, 'charges');
check('and the fifteen free flag emblems', await A.evaluate(ks => ks.every(k => { const b = document.querySelector('button#c-e-e-' + k); return b && b.querySelector('svg path'); }), KS));
const emblemSvgs = await A.evaluate(ks => ks.map(k => (document.querySelector('#c-e-e-' + k + ' svg') || {}).outerHTML || ''), KS);
await closeFlagStudio(A);
await openCz(); await armsStudio(A, 'shield');
check('four new shields can be chosen at once', await A.evaluate(sh => sh.slice(0, 4).every(s => document.querySelector('#as-s-' + s + '[data-ars="set"]')), SH));
check('the Mural shield is locked, saying five cities open it', await A.evaluate(() => { const t = document.querySelector('#as-s-mural'); return t && t.dataset.ars === 'locked' && /five cities/.test(t.title); }));
await wear('c', 'c-lighthouse');
check('choosing a new charge puts it on the arms, with its blazon', await until(() => A.evaluate(() => G.S.nation.cz && G.S.nation.cz.a && G.S.nation.cz.a.c === 'c-lighthouse' && /a lighthouse/.test(document.querySelector('#ar-st .as-blazon').textContent))), await blazon());
await wear('c', 'c-portcullis');
check('the portcullis is blazoned chained', await until(() => A.evaluate(() => G.S.nation.cz.a.c === 'c-portcullis' && /a portcullis chained/.test(document.querySelector('#ar-st .as-blazon').textContent))));
await wear('s', 'tudor');
check('choosing a new shield uses it', await until(() => A.evaluate(() => G.S.nation.cz.a.s === 'tudor')));
// five cities open the Mural shield
await A.evaluate(() => { const n = G.clone(G.S.nation), c = n.cities[0]; while (n.cities.length < 5) n.cities.push({ ...G.clone(c), id: 'x' + n.cities.length, name: 'Town ' + n.cities.length }); G.commit(n); });
await closeArmsStudio(A); await armsStudio(A, 'shield');
check('with five cities the Mural shield can be chosen', !!await A.$('#as-s-mural[data-ars="set"]'));
await wear('s', 'mural'); await closeArmsStudio(A);
check('and it is used', await until(() => A.evaluate(() => G.S.nation.cz.a.s === 'mural')));
// the motorbike and the volcano (20 Nov 2026) come with honouring the result of “Designed by a Nine-Year-Old”
const ED = ['motorbike', 'volcano'];
const edict = o => A.evaluate(o => { const n = G.clone(G.S.nation); n.inbox.push({ id: 'prv-flag-contest', at: Date.now() }); G.commit(n); G.answer('prv-flag-contest', o); }, o);
const lockedNamingEdict = () => A.evaluate(ks => ks.every(k => { const t = document.querySelector('#as-c-c-' + k + '[data-ars="locked"]'); return t && /one answer to the edict “Designed by a Nine-Year-Old”/.test(t.getAttribute('title')); }), ED);
await openCz();
check('before the edict, the motorbike and volcano charges are locked, naming the edict', await lockedNamingEdict()); await closeArmsStudio(A);
await edict(2);
check('lowering every province flag instead gives nothing', await until(() => A.evaluate(() => G.S.nation.answered.some(a => a.id === 'prv-flag-contest' && a.o === 2) && !(G.S.nation.ppx || []).some(id => /motorbike|volcano/.test(id)))));
await A.evaluate(() => { G.S.result = null; G.render(); });
await openCz();
check('so the charges stay locked', await lockedNamingEdict()); await closeArmsStudio(A);
await edict(0);
check('honouring the result gives both, as charges and emblems', await until(() => A.evaluate(() => ['c-motorbike', 'e-motorbike', 'c-volcano', 'e-volcano'].every(id => (G.S.nation.ppx || []).includes(id)))));
await A.evaluate(() => { G.S.view = 'issues'; G.render(); });
check('the result names them', await until(() => A.evaluate(() => [...document.querySelectorAll('.polchg span')].some(s => /^Flag makers · New for your flag and arms: the Motorbike and the Volcano, each a charge for the arms and an emblem for the flag\./.test(s.textContent)))));
await A.evaluate(() => { const b = document.querySelector('[data-ed="recovery-saved"]'); if (b) b.click(); });
await A.evaluate(() => { const p = document.querySelector('.polchg'); if (p) p.scrollIntoView({ block: 'center' }); });
await A.screenshot({ path: OUT + '/flag-contest-result.png' });
await A.evaluate(() => { G.S.result = null; G.render(); });
await openCz();
check('the two charges can now be chosen', await A.evaluate(ks => ks.every(k => { const b = document.querySelector('#as-c-c-' + k + '[data-ars="set"]'); return b && b.querySelector('svg path'); }), ED));
await wear('c', 'c-volcano');
check('the volcano is blazoned in eruption', await until(() => A.evaluate(() => G.S.nation.cz.a.c === 'c-volcano' && /a volcano in eruption/.test(document.querySelector('#ar-st .as-blazon').textContent)))); await closeArmsStudio(A);
await flagStudio(A, 'charges');
check('and the two flag emblems', await A.evaluate(ks => ks.every(k => { const b = document.querySelector('button#c-e-e-' + k); return b && b.querySelector('svg path'); }), ED));
emblemSvgs.push(...await A.evaluate(ks => ks.map(k => (document.querySelector('#c-e-e-' + k + ' svg') || {}).outerHTML || ''), ED));
KS.push(...ED);
await closeFlagStudio(A);
await armsStudio(A, 'shield'); const shieldSvgs = await A.evaluate(sh => sh.map(s => (document.querySelector('#as-s-' + s + ' svg') || {}).outerHTML || ''), SH); await armsStudio(A, 'charges');
// a sheet of everything new, for the pull request, drawn on a page of its own
const html = await A.evaluate(([ks, sv, em]) => {
  const svg = sel => (document.querySelector(sel + ' svg') || {}).outerHTML || '';
  const row = (sels, w, h) => `<div style="display:flex;gap:10px;margin:0 0 10px">${sels.map(s => `<div style="width:${w}px;height:${h}px">${svg(s)}</div>`).join('')}</div>`;
  return `<div id="ic-all" style="display:inline-block;padding:10px;background:#eee">${row(ks.map(k => '#as-c-c-' + k), 90, 100)}<div style="display:flex;gap:10px;margin:0 0 10px">${em.map(x => `<div style="width:90px;height:60px">${x}</div>`).join('')}</div><div style="display:flex;gap:10px">${sv.map(x => `<div style="width:90px;height:100px">${x}</div>`).join('')}</div></div>`; }, [KS, shieldSvgs, emblemSvgs]);
const P = await A.context().newPage(); await P.setContent(html);
await P.locator('#ic-all').screenshot({ path: OUT + '/icons-shields.png' }); await P.close();
await finish();
