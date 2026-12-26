// Mouse wheel over the preview pages the deck and never scrolls the outer page.
import { test, expect } from './font-cache.mjs';
import { ALL_SLUGS, isOverlay } from './helpers.mjs';

test.describe.configure({ mode: 'parallel' });

async function setup(page, slug) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`t/${slug}/`);
  const counter = page.locator('#counter');
  await expect(counter).toHaveText(/^1 \/ \d+$/);
  const N = Number((await counter.textContent()).split('/')[1]);
  await page.evaluate(() => scrollTo(0, 120));
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(120);
  const box = await page.locator('iframe#preview').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  return { counter, N };
}
const scrollY = (page) => page.evaluate(() => scrollY);
// The bridge ignores wheel input for 620 ms after a gesture (plus inertia); wait it out, with room for
// a renderer that lags behind when many browsers share the CPU (700 ms was flaky in full runs).
const LOCK = 1500;

for (const slug of ALL_SLUGS.filter((s) => !isOverlay(s))) {
  test(`[en] ${slug}: wheel pages one slide per gesture and leaves the page alone`, async ({ page }) => {
    const { counter, N } = await setup(page, slug);

    await page.mouse.wheel(0, 120);
    await expect(counter, 'wheel down').toHaveText(`2 / ${N}`, { timeout: 15_000 });
    expect(await scrollY(page), 'outer page scrolled by the wheel').toBe(120);

    await page.waitForTimeout(LOCK);
    // A small burst, 60 px in total, sent back to back like a trackpad does. Awaiting each event would wait for the
    // renderer in between; on a heavy deck under load that is over 200 ms, and then it is no longer one gesture.
    await Promise.all(Array.from({ length: 6 }, () => page.mouse.wheel(0, 10)));
    await expect(counter, 'burst of 6 small wheel events').toHaveText(`3 / ${N}`, { timeout: 15_000 });
    await page.waitForTimeout(1800); // negative check: the burst must not keep paging
    await expect(counter, 'burst moved more than one slide').toHaveText(`3 / ${N}`);
    expect(await scrollY(page)).toBe(120);

    await page.mouse.wheel(0, -120);
    await expect(counter, 'wheel up').toHaveText(`2 / ${N}`, { timeout: 15_000 });
    expect(await scrollY(page)).toBe(120);
  });
}

for (const slug of ['coral', 'broadside', 'studio']) {
  test(`[en] ${slug}: clicking the template's own nav dot moves the counter, not the page`, async ({ page }) => {
    const { counter, N } = await setup(page, slug);
    const frame = await (await page.locator('iframe#preview').elementHandle()).contentFrame();
    const dots = frame.locator('.nav-dot');
    expect(await dots.count(), 'nav dots in the deck').toBeGreaterThanOrEqual(3);
    // Some templates ignore dot clicks while their own intro animation runs (isAnimating),
    // so click again until the deck reacts.
    const clickUntil = async (i, text) => {
      await expect.poll(async () => { await dots.nth(i).click(); return counter.textContent(); },
        { timeout: 20_000, intervals: [200, 800, 1500], message: `counter after clicking dot ${i + 1}` }).toBe(text);
    };
    await clickUntil(2, `3 / ${N}`);
    expect(await scrollY(page)).toBe(120);
    await clickUntil(0, `1 / ${N}`);
    expect(await scrollY(page)).toBe(120);
  });
}

test('[en] daisy-days: navigating does not scroll the outer page', async ({ page }) => {
  const { counter, N } = await setup(page, 'daisy-days');
  await page.locator('#next').click();
  await expect(counter).toHaveText(`2 / ${N}`, { timeout: 15_000 });
  expect(await scrollY(page), 'Next button').toBe(120);
  await page.keyboard.press('ArrowRight');
  await expect(counter).toHaveText(`3 / ${N}`, { timeout: 15_000 });
  expect(await scrollY(page), 'arrow key').toBe(120);
  // Clicking the button moved the mouse pointer off the preview; put it back over the iframe.
  const box = await page.locator('iframe#preview').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, 120);
  await expect(counter).toHaveText(`4 / ${N}`, { timeout: 15_000 });
  expect(await scrollY(page), 'wheel').toBe(120);
  await page.locator('#prev').click();
  await expect(counter).toHaveText(`3 / ${N}`, { timeout: 15_000 });
  expect(await scrollY(page), 'Prev button').toBe(120);
});

// Overlay decks (guizang) step through in-slide pipelines before a slide advances, so one gesture is
// not always one slide. Strict part: the first gesture moves one slide and never scrolls the page.
// Loose part: further gestures keep paging forward (within a few tries) and back, and never scroll the page.
for (const slug of ALL_SLUGS.filter((s) => isOverlay(s))) {
  test(`[en] ${slug}: wheel pages (first gesture exactly one slide) and leaves the page alone`, async ({ page }) => {
    const { counter, N } = await setup(page, slug);
    await page.mouse.wheel(0, 120);
    await expect(counter, 'wheel down').toHaveText(`2 / ${N}`, { timeout: 15_000 });
    expect(await scrollY(page), 'outer page scrolled by the wheel').toBe(120);
    const now = () => counter.textContent().then((t) => Number(t.split('/')[0]));
    let moved = false;
    for (let k = 0; k < 4 && !moved; k++) {
      await page.waitForTimeout(LOCK + 400);
      await page.mouse.wheel(0, 120);
      await page.waitForTimeout(1200);
      moved = (await now()) >= 3;
    }
    expect(moved, 'a later wheel gesture eventually pages the deck forward').toBe(true);
    expect(await scrollY(page)).toBe(120);
    const before = await now();
    let back = false;
    for (let k = 0; k < 3 && !back; k++) {
      await page.waitForTimeout(LOCK + 400);
      await page.mouse.wheel(0, -120);
      await page.waitForTimeout(1200);
      back = (await now()) < before;
    }
    expect(back, 'wheel up pages back').toBe(true);
    expect(await scrollY(page)).toBe(120);
  });
}
