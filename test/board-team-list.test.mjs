// The admin portal's "Topics signed by the team" after a post (cbaLoad): an answer that lacks the topics just posted is
// asked for again, a second later and three times at most. On GitHub's machines the first answer sometimes came back
// empty, and "None yet." stood until Refresh (26 December 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../game/parts/js/0590-community-board-round-two.js', import.meta.url), 'utf8');
const from = src.indexOf('async function cbaLoad('), body = src.slice(from, src.indexOf('async function cbaSend(', from));

// answers: what each round of queries finds on the home board, the last one from then on
function page(answers) {
  const CBA = { lseq: 0, lbusy: false, lerr: '', list: null }, S = { view: 'admin-board' }, waits = [];
  let rounds = 0;
  S.db = { collection: path => ({ where: () => ({ limit: () => ({ get: async () => {
    if (path === 'cb/general/posts') rounds++;
    const l = path === 'cb/home/posts' ? answers[Math.min(rounds, answers.length) - 1] : [];
    return { docs: l.map(id => ({ id, data: () => ({ t: 1 }) })) };
  } }) }) }) };
  const cbaLoad = new Function('CBA', 'S', 'CB_GEN', 'REGIONS', 'cbPost', 'render', 'setTimeout', body + '; return cbaLoad;')(
    CBA, S, { id: 'general' }, [{ id: 'home' }], (id, d) => ({ id, ...d }), () => {}, (f, ms) => { waits.push(ms); f(); });
  return { CBA, cbaLoad, waits, rounds: () => rounds, ids: () => CBA.list.map(p => p.id) };
}

test('an answer without the topic just posted is asked for again', async () => {
  const p = page([[], ['new']]);
  await p.cbaLoad([['home', 'new']]);
  assert.deepEqual(p.ids(), ['new']); assert.equal(p.rounds(), 2); assert.deepEqual(p.waits, [1000]); assert.equal(p.CBA.lbusy, false);
});
test('and three times at most: then it shows what there is', async () => {
  const p = page([['old']]);
  await p.cbaLoad([['home', 'new']]);
  assert.deepEqual(p.ids(), ['old']); assert.equal(p.rounds(), 4);
});
test('once is enough for a full answer, a plain visit, or a board this list does not ask for', async () => {
  for (const made of [[['home', 'new']], undefined, null, [['suggestions', 'other']]]) {
    const p = page([['new']]);
    await p.cbaLoad(made);
    assert.equal(p.rounds(), 1); assert.deepEqual(p.ids(), ['new']);
  }
});
