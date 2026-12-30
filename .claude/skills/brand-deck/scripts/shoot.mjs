// Screenshots of every slide plus one contact sheet, only when the web fonts really loaded.
//   node shoot.mjs <template.html> <out dir>
// Also prints all headlines in a row, to read them together. Needs the project's Playwright.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const [file, dir] = process.argv.slice(2);
if (!file || !dir) { console.error('usage: shoot.mjs <template.html> <out dir>'); process.exit(1); }
const out = path.resolve(dir);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
let shots = [], ok = false;
for (let round = 1; round <= 5 && !ok; round++) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  page.on('requestfailed', (r) => errors.push(`failed: ${r.url().slice(0, 100)}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(pathToFileURL(path.resolve(file)).href);
  const n = await page.locator('.slide').count();
  shots = [];
  for (let i = 1; i <= n; i++) {
    await page.waitForTimeout(800);
    await page.evaluate(() => document.fonts.ready);
    const to = path.join(out, `${String(i).padStart(2, '0')}.png`);
    await page.screenshot({ path: to });
    shots.push(to);
    await page.keyboard.press('ArrowRight');
  }
  const fonts = await page.evaluate(() => [...document.fonts].map((f) => ({ name: f.family.replace(/["']/g, ''), status: f.status })));
  const loaded = new Set(fonts.filter((f) => f.status === 'loaded').map((f) => f.name));
  const missing = [...new Set(fonts.map((f) => f.name))].filter((f) => !loaded.has(f));
  ok = n > 0 && !errors.length && !missing.length;
  console.log(`round ${round}: ${n} slides, fonts ${[...loaded].join(', ') || 'none'}${missing.length ? `, NOT LOADED ${missing.join(', ')}` : ''}${errors.length ? `\n  ${[...new Set(errors)].slice(0, 5).join('\n  ')}` : ''}`);
  if (ok) {
    const heads = await page.$$eval('.slide', (s) => s.map((x) => [...x.querySelectorAll('h1, h2')].map((h) => (h.innerText || h.textContent).replace(/\s+/g, ' ').trim()).join(' / ')));
    console.log('\nheadlines in a row:'); heads.forEach((h, i) => console.log(String(i + 1).padStart(3), h || '-'));
  }
  await page.close();
  if (!ok && round < 5) await new Promise((r) => setTimeout(r, 5000));
}
const sheet = await browser.newPage({ viewport: { width: 2068, height: 1080 } });
await sheet.setContent(`<body style="margin:0;padding:56px;box-sizing:border-box;background:#e3e2df;display:grid;grid-template-columns:960px 960px;gap:36px;align-content:start">${shots.map((s) => `<img width="960" height="540" src="data:image/png;base64,${fs.readFileSync(s).toString('base64')}">`).join('')}</body>`);
await sheet.waitForFunction(() => [...document.images].every((i) => i.complete));
await sheet.screenshot({ path: path.join(out, 'overview.jpg'), type: 'jpeg', quality: 88, fullPage: true });
await browser.close();
console.log(`\n${path.join(out, 'overview.jpg')}`);
if (!ok) { console.error('some requests or fonts failed in every round: do not use these shots'); process.exitCode = 1; }
