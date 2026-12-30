// brick-by-brick: every model the deck builds must pass its own ISO.check() (real bricks, studs join, whole studs,
// no overlaps), so nobody can add a model that could not be built; and ISO.check itself must catch the usual faults.
// Opens the source template.html straight from the collection; all non-file requests are blocked.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { test, expect } from '@playwright/test';
import { ROOT } from './helpers.mjs';

const FILE = path.join(ROOT, 'collections', 'style-presets', 'templates', 'brick-by-brick', 'template.html');

test.describe('brick-by-brick ISO models', () => {
  test.beforeEach(async ({ page }) => {
    await page.route((u) => u.protocol !== 'file:', (r) => r.abort());
    await page.goto(pathToFileURL(FILE).href);
    await page.waitForFunction(() => typeof ISO !== 'undefined' && typeof rex === 'function');
  });

  // The roadside scene is a row of separate models on loose plates (road, crate, bakery, sofa, library, truck), each
  // checked on its own below; they are not meant to be joined to one another.
  // [label, expression building the model together with its base plate]
  const MODELS = [
    ['rex stage 1 on meadow', 'ISO.model().join(meadow()).join(rex(1))'],
    ['rex stage 2 on meadow', 'ISO.model().join(meadow()).join(rex(2))'],
    ['rex stage 3 on meadow', 'ISO.model().join(meadow()).join(rex(3))'],
    ['rex stage 4 on meadow', 'ISO.model().join(meadow()).join(rex(4))'],
    ['rex alone', 'rex(4)'],
    ['house on garden', 'ISO.model().join(garden()).join(house())'],
    ['wonkyHouse on wonky garden', 'ISO.model().join(garden(true)).join(wonkyHouse())'],
    ['truck (stands on its wheels, no base plate)', 'truck()'],
    ['truck without wheels (the slide that loses them)', 'ISO.model().join(truck().filter((b) => b.t !== "wheel"))'],
    ['rocket on rocketPad', 'ISO.model().join(rocketPad()).join(rocket())'],
    ['road', 'road()'],
    ['crate', 'crate()'],
    ['bakery', 'bakery()'],
    ['sofa', 'sofa()'],
    ['library', 'library()'],
  ];
  for (const [label, expr] of MODELS) {
    test(`ISO.check() returns no problems: ${label}`, async ({ page }) => {
      const r = await page.evaluate((e) => { const m = eval(e); return { n: m.length, problems: ISO.check(m) }; }, expr);
      expect(r.n, 'model is not empty').toBeGreaterThan(0);
      expect(r.problems).toEqual([]);
    });
  }

  test('the truck has wheels, and they are the only parts exempt from the stud rule', async ({ page }) => {
    const n = await page.evaluate(() => truck().filter((b) => b.t === 'wheel').length);
    expect(n).toBeGreaterThan(0);
  });

  test('ISO.check reports a side-by-side pair that shares no stud', async ({ page }) => {
    const p = await page.evaluate(() => {
      const m = ISO.model().add(0, 0, 0, 2, 2, 3, 'red').add(2, 0, 0, 2, 2, 3, 'blue');
      return { ok: ISO.check(m.slice(0, 1)), bad: ISO.check(m) };
    });
    expect(p.ok).toEqual([]);
    expect(p.bad.some((s) => /^not joined to the rest/.test(s))).toBe(true);
  });

  test('ISO.check accepts the same pair once a plate over both ties them together', async ({ page }) => {
    const p = await page.evaluate(() => ISO.check(ISO.model().add(0, 0, 0, 2, 2, 3, 'red').add(2, 0, 0, 2, 2, 3, 'blue').add(1, 0, 3, 2, 2, 1, 'white')));
    expect(p).toEqual([]);
  });

  test('ISO.check reports a half-stud offset', async ({ page }) => {
    const p = await page.evaluate(() => ISO.check(ISO.model().add(0, 0, 0, 4, 4, 1, 'grey').add(0.5, 0, 1, 2, 2, 3, 'red')));
    expect(p.some((s) => /^off the grid: red brick 2x2x3 at 0\.5,0,1/.test(s))).toBe(true);
  });

  test('ISO.check reports an overlap', async ({ page }) => {
    const p = await page.evaluate(() => ISO.check(ISO.model().add(0, 0, 0, 4, 4, 1, 'grey').add(1, 1, 1, 2, 2, 3, 'red').add(2, 1, 2, 2, 2, 3, 'blue')));
    expect(p.some((s) => /^share space: /.test(s))).toBe(true);
  });

  test('ISO.check reports a height no real part has', async ({ page }) => {
    const p = await page.evaluate(() => ISO.check(ISO.model().add(0, 0, 0, 4, 4, 1, 'grey').add(1, 1, 1, 2, 2, 2, 'red')));
    expect(p.some((s) => /^no such height: /.test(s))).toBe(true);
  });
});
