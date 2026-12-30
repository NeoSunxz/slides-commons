// The six-skill Skills page (EN + ZH) and the pointer to slides-commons-pptx-to-deck on the Convert page:
// six cards in a 3-column grid at 1280 (3+3; one column on a phone), no overflow, no console errors, no English
// left over in the Chinese copy of the new strings.
import { test, expect } from './font-cache.mjs';
import { monitor, settled } from './helpers.mjs';

const SKILL_NAMES = ['slides-commons-deck', 'slides-commons-convert', 'slides-commons-pptx-to-deck', 'slides-commons-images-to-deck', 'slides-commons-deck-to-pptx', 'slides-commons-cjk-fonts'];
const NEW = 'slides-commons-pptx-to-deck';
const IMG = 'slides-commons-images-to-deck';
const EXP = 'slides-commons-deck-to-pptx';
const PAGES = { en: { skills: 'skills/', convert: 'convert/', prefix: '' }, zh: { skills: 'zh/skills/', convert: 'zh/convert/', prefix: 'zh/' } };

for (const [lang, P] of Object.entries(PAGES)) {
  test.describe(`skills page [${lang}]`, () => {
    test('loads clean; exactly six skill cards in the documented order, plus six hero chips; no leftover "three"/"four"', async ({ page }) => {
      const log = monitor(page);
      await page.goto(P.skills);
      await settled(log, expect);
      expect(log.consoleErrors).toEqual([]);
      expect(log.pageErrors).toEqual([]);
      expect(log.failed).toEqual([]);
      const cards = page.locator('section[aria-labelledby="kit-list"] .kit-skill');
      await expect(cards).toHaveCount(6);
      expect(await cards.locator('h3 code').allTextContents()).toEqual(SKILL_NAMES);
      expect(await page.locator('.kit-skill-chips code').allTextContents()).toEqual(SKILL_NAMES);
      for (let i = 0; i < SKILL_NAMES.length; i++) {
        const c = cards.nth(i);
        expect((await c.locator('> p').first().textContent()).trim().length, `card ${i} description`).toBeGreaterThan(5);
        expect((await c.locator('.kit-bubble').textContent()).trim().length, `card ${i} example`).toBeGreaterThan(5);
      }
      const text = await page.locator('main').innerText();
      expect(text).not.toMatch(lang === 'en' ? /\b(three|3|four|4|five|5) (small )?(agent )?skills\b/i : /三个技能|三项技能|三个 ?Agent|四个技能|四项技能|五个技能|五项技能/);
      expect((await page.locator('meta[name="description"]').getAttribute('content'))).not.toMatch(lang === 'en' ? /\b(Three|Four|Five)\b/ : /三个|三项|四个|四项|五个|五项/);
      // the install prompt names all six skills
      const prompt = await page.locator('pre#prompt-skills').evaluate((e) => e.textContent);
      for (const n of SKILL_NAMES) expect(prompt, `install prompt names ${n}`).toContain(n);
      expect(prompt).not.toMatch(lang === 'en' ? /\b(three|four|five)\b/i : /三个|三项|四个|四项|五个|五项/);
    });

    for (const skill of [NEW, IMG, EXP]) {
      test(`the ${skill} card is described in this language only (no English prose left over)`, async ({ page }) => {
        await page.goto(P.skills);
        const card = page.locator('section[aria-labelledby="kit-list"] .kit-skill', { hasText: skill });
        await expect(card).toHaveCount(1);
        const desc = (await card.locator('> p').first().textContent()).trim();
        const bubble = (await card.locator('.kit-bubble').textContent()).trim();
        const label = (await card.locator('.kit-chat-label').textContent()).trim();
        if (lang === 'zh') {
          // only file types and product words may stay Latin
          const strip = (s) => s.replace(/\.pptx|HTML|PDF|deck\.pptx|slides\.html|PowerPoint|Keynote|Google Slides|slides-commons-[a-z-]+/g, '');
          for (const s of [desc, bubble, label]) {
            expect(strip(s), `English left in "${s}"`).not.toMatch(/[A-Za-z]{2,}/);
            expect(s).toMatch(/[一-鿿]/);
          }
        } else {
          for (const s of [desc, bubble, label]) expect(s, 'no Chinese on the EN page').not.toMatch(/[一-鿿]/);
        }
      });
    }

    for (const [w, h] of [[1280, 800], [390, 844]]) {
      test(`${w}px: ${w >= 1000 ? '3-column grid (3+3)' : 'single column'}, cards inside the viewport, nothing overflows`, async ({ page }) => {
        await page.setViewportSize({ width: w, height: h });
        await page.goto(P.skills);
        const cards = page.locator('section[aria-labelledby="kit-list"] .kit-skill');
        await expect(cards).toHaveCount(6);
        const boxes = await cards.evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height), right: r.right, sw: e.scrollWidth, cw: e.clientWidth }; }));
        const xs = [...new Set(boxes.map((b) => b.x))];
        const ys = [...new Set(boxes.map((b) => b.y))];
        if (w >= 1000) {
          expect(xs, 'three columns').toHaveLength(3);
          expect(ys, 'two rows').toHaveLength(2);
          expect(boxes[0].y).toBe(boxes[1].y);
          expect(boxes[1].y).toBe(boxes[2].y);
          expect(boxes[3].y).toBe(boxes[4].y);
          expect(boxes[4].y).toBe(boxes[5].y);
          expect(boxes[3].y, 'second row below the first').toBeGreaterThan(boxes[0].y);
          expect(boxes[3].x, 'row 2 starts in column 1').toBe(boxes[0].x);
          expect(boxes[4].x, 'row 2 second card in column 2').toBe(boxes[1].x);
          expect(boxes[0].h, 'equal height in a row').toBe(boxes[1].h);
          expect(boxes[1].h, 'equal height in a row').toBe(boxes[2].h);
          expect(boxes[3].h, 'equal height in a row').toBe(boxes[4].h);
          expect(boxes[4].h, 'equal height in a row').toBe(boxes[5].h);
          expect(boxes[5].x, 'row 2 third card in column 3').toBe(boxes[2].x);
          expect(Math.abs(boxes[0].w - boxes[1].w)).toBeLessThanOrEqual(1);
          expect(Math.abs(boxes[1].w - boxes[2].w)).toBeLessThanOrEqual(1);
        } else {
          expect(xs, 'one column').toHaveLength(1);
          expect(ys).toHaveLength(6);
        }
        for (const [i, b] of boxes.entries()) {
          expect(b.right, `card ${i} right edge`).toBeLessThanOrEqual(w + 1);
          expect(b.sw, `card ${i} scrollWidth`).toBeLessThanOrEqual(b.cw + 1);
        }
        // no horizontal scroll, no element sticking out of the viewport (code names, bubbles)
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
        const over = await page.evaluate(() => {
          const vw = document.documentElement.clientWidth;
          return [...document.querySelectorAll('body *')].filter((el) => {
            if (el.closest('pre, .kit-prompt')) return false;
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.right > vw + 1 && getComputedStyle(el).position !== 'fixed';
          }).slice(0, 5).map((el) => `${el.tagName.toLowerCase()}.${el.className} right=${Math.round(el.getBoundingClientRect().right)}`);
        });
        expect(over).toEqual([]);
        // the long skill names stay inside their cards
        for (const n of [NEW, IMG, EXP]) {
          const code = page.locator(`h3 code:text-is("${n}")`);
          const cr = await code.evaluate((e) => { const r = e.getBoundingClientRect(); const p = e.closest('.kit-skill').getBoundingClientRect(); return { l: r.left - p.left, r: p.right - r.right }; });
          expect(cr.l).toBeGreaterThanOrEqual(0);
          expect(cr.r, `${n} name inside the card`).toBeGreaterThanOrEqual(0);
        }
      });
    }
  });

  test.describe(`convert page [${lang}]`, () => {
    test('points at slides-commons-pptx-to-deck and the skills page; the link works', async ({ page, baseURL }) => {
      await page.goto(P.convert);
      const next = page.locator('p.kit-next');
      await expect(next).toHaveCount(1);
      const t = (await next.innerText()).replace(/\s+/g, ' ');
      expect(t).toContain(NEW);
      expect(t, 'still names the convert skill').toContain('slides-commons-convert');
      expect(t, 'points at the images-to-deck skill').toContain(IMG);
      if (lang === 'en') {
        expect(t).toContain('To keep the content too, use slides-commons-pptx-to-deck.');
        expect(t).toContain('For screenshots, photos of slides or a PDF, use slides-commons-images-to-deck.');
      } else {
        expect(t).toContain('想连内容一起转成 HTML 幻灯片，用 slides-commons-pptx-to-deck。');
        expect(t).toContain('截图、拍摄的幻灯片或 PDF，用 slides-commons-images-to-deck。');
        expect(t.replace(/slides-commons-[a-z-]+|HTML|PDF/g, ''), 'no English words in the zh pointer (PDF allowed)').not.toMatch(/[A-Za-z]{2,}/);
      }
      const href = await next.locator('a').getAttribute('href');
      const target = new URL(href, new URL(page.url()));
      expect(target.pathname).toBe(`${baseURL ? new URL(baseURL).pathname : '/'}${P.prefix}skills/`.replace('//', '/'));
      const res = await page.request.get(target.href);
      expect(res.status()).toBe(200);
      expect(await res.text()).toContain(NEW);
    });
  });
}
