/* Shoots tools/mockups/trade-floor.html: each tab, light and dark, plus the phone width. */
import {chromium} from 'playwright';
import path from 'node:path';
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/(?=[A-Za-z]:)/, ''));
const file = path.join(here, 'trade-floor.html');
const out = path.resolve(process.argv[2] || path.join(here, 'built'));
mkdirSync(out, { recursive: true });

const jobs = [
  ['floor', 'floor', 'light', 1280, 900],
  ['floor-dark', 'floor', 'dark', 1280, 900],
  ['floor-mobile', 'floor', 'light', 390, 844],
  ['deals', 'deals', 'light', 1280, 900],
  ['deals-mobile', 'deals', 'light', 390, 844],
  ['market', 'market', 'light', 1280, 900],
  ['market-mobile', 'market', 'light', 390, 844],
  ['ledger', 'ledger', 'light', 1280, 900],
  ['key', 'key', 'light', 1280, 900],
];

const b = await chromium.launch();
for (const [name, tab, theme, width, height] of jobs) {
  const page = await b.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
  await page.goto(pathToFileURL(file).href);
  await page.evaluate(([t, th]) => {
    document.documentElement.dataset.theme = th;
    const btn = document.querySelector('.gv-tab[data-t="' + t + '"]');
    if (btn) btn.click();
  }, [tab, theme]);
  try { await page.waitForFunction(() => document.fonts.status === 'loaded', { timeout: 8000 }); }
  catch (e) { console.log(name + ': the web fonts did not load, so the type is a fallback'); }
  await page.waitForTimeout(350);
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.screenshot({ path: path.join(out, 'trade-' + name + '.png'), fullPage: true });
  console.log('trade-' + name + '.png  ' + width + 'px wide, page ' + h + 'px tall');
  await page.close();
}
await b.close();
