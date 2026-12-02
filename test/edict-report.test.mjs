import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
const start = src.indexOf("document.addEventListener('click',async e=>{\n  const b=e.target.closest&&e.target.closest('[data-act=\"edict-report-send\"]')");
const end = src.indexOf('function bgVersion()', start);
assert.ok(start >= 0 && end > start);

test('an edict report sends the displayed text and confirms success', async () => {
  let handler, sent;
  const status = {}, description = { value: 'The second option has a typo.' }, kind = { value: 'Spelling or grammar' };
  const form = { querySelector: s => ({ '#er-status': status, '#er-text': description, '#er-kind': kind })[s], innerHTML: '' };
  const article = { querySelector: s => ({ h1: { textContent: 'A title' }, '.issue-q': { textContent: 'The question' } })[s], querySelectorAll: () => [{ textContent: 'First option' }, { textContent: 'Second option' }] };
  const button = { dataset: { id: 'edict-1' }, closest: s => s === '.edict' ? article : form };
  const ctx = { document: { addEventListener: (_, fn) => { handler = fn; }, documentElement: { lang: 'en' } }, S: { db: {}, mode: 'world', nation: { name: 'Testland' } }, REG: { id: 'meridian' }, BG: {}, bgApi: async () => ({ send: async r => { sent = r; } }), bgEnv: () => [], bgEnvText: () => '' };
  vm.runInNewContext(src.slice(start, end), ctx);
  await handler({ target: { closest: () => button } });
  assert.equal(sent.ti, 'Edict: A title');
  for (const value of ['edict-1', 'en', 'The question', 'Second option', description.value]) assert.ok(sent.x.includes(value));
  assert.match(form.innerHTML, /Thank you, your report has been sent\./);
});
