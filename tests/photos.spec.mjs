// Declared photographs in collection templates: checkPhotos failure rules (fixtures), the
// impact-report pack (zip, README, PROMPT, PHOTO-CREDITS.md), the sandboxed preview and detail pages.
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { ROOT, SITE, readZip, monitor, normalizeEol } from './helpers.mjs';
import { SCRIPTS, run, makeRoot, collectionSource, writeSources, scaffoldGood } from './fixture-factory.mjs';
import { addAiLabel, hasAiLabel } from '../scripts/ai-label.mjs';

const tmpDirs = [];
const tmp = (p) => { const d = makeRoot(p); tmpDirs.push(d); return d; };
test.afterAll(() => { for (const d of tmpDirs) fs.rmSync(d, { recursive: true, force: true }); });

const SLUG = 'fx-ph';
const photo = (n, over = {}) => ({ file: `photos/${n}.jpg`, title: `Photo ${n}`, author: 'A. Photographer', license: 'CC0-1.0', source: `https://example.org/${n}`, note: 'CC0: checked at the source.', ...over });
const bytes = (n) => Buffer.alloc(n, 7);

// ---------------------------------------------------------------------------
// 1. checkPhotos failure rules
// ---------------------------------------------------------------------------
test.describe('photo checks (fixtures)', () => {
  let golden;
  test.beforeAll(() => {
    golden = tmp('sc-ph-golden-');
    const sf = writeSources(golden, [collectionSource(golden)]);
    const tdir = scaffoldGood(golden, sf, { slug: SLUG, meta: { photos: [photo('a'), photo('b')] } });
    fs.mkdirSync(path.join(tdir, 'photos'));
    fs.writeFileSync(path.join(tdir, 'photos', 'a.jpg'), bytes(2000));
    fs.writeFileSync(path.join(tdir, 'photos', 'b.jpg'), bytes(2000));
    const hp = path.join(tdir, 'template.html');
    fs.writeFileSync(hp, fs.readFileSync(hp, 'utf8').replace('<body>', '<body>\n<img src="photos/a.jpg" alt="A"><div style="background:url(photos/b.jpg)"></div>'));
  });

  function validateCase(mutate) {
    const root = tmp('sc-ph-case-');
    fs.cpSync(golden, root, { recursive: true });
    fs.rmSync(path.join(root, 'sources.json'));
    const sf = writeSources(root, [collectionSource(root)]);
    const tdir = path.join(root, 'col', 'templates', SLUG);
    const meta = path.join(tdir, 'template.json');
    mutate({ tdir, meta });
    return run(SCRIPTS.validate, ['--sources', sf]);
  }
  const editMeta = (fn) => ({ meta }) => { const m = JSON.parse(fs.readFileSync(meta, 'utf8')); fn(m); fs.writeFileSync(meta, JSON.stringify(m, null, 2)); };
  const editHtml = (fn) => ({ tdir }) => { const p = path.join(tdir, 'template.html'); fs.writeFileSync(p, fn(fs.readFileSync(p, 'utf8'))); };
  const both = (...fns) => (ctx) => fns.forEach((f) => f(ctx));

  test('baseline: declared, present, used photos pass', () => {
    const r = validateCase(() => {});
    expect(r.status, r.out).toBe(0);
  });

  const CASES = [
    ['undeclared file in the folder (asset)', ({ tdir }) => fs.writeFileSync(path.join(tdir, 'photos', 'extra.jpg'), bytes(100)), [/asset photos\/extra\.jpg is a raster image that is not declared in "photos"/]],
    ['undeclared reference in html', editHtml((t) => t.replace('<body>', '<body><img src="photos/ghost.jpg" alt="">')), [/references raster image photos\/ghost\.jpg, which is not declared in "photos"/]],
    ['declared but file missing', ({ tdir }) => fs.rmSync(path.join(tdir, 'photos', 'b.jpg')), [/photos\[1\] \(photos\/b\.jpg\) does not exist/]],
    ['declared but unused', editHtml((t) => t.replace('<div style="background:url(photos/b.jpg)"></div>', '')), [/photo photos\/b\.jpg is declared in .*template\.json but template\.html does not use it/]],
    ['license not allowed', editMeta((m) => { m.photos[0].license = 'CC-BY-4.0'; }), [/license "CC-BY-4\.0" is not allowed for photos/, /CC0-1\.0, Public Domain, MIT/]],
    ['unnamed photographer', editMeta((m) => { m.photos[0].author = 'Unknown (via a stock site)'; }), [/does not name a photographer/]],
    ['no license note', editMeta((m) => { delete m.photos[0].note; }), [/"note" must say how the license was verified/]],
    ['missing source (non-MIT)', editMeta((m) => { delete m.photos[0].source; }), [/"source" \(URL of the page the photo came from\) is required unless license is "MIT"/]],
    ['img without alt', editHtml((t) => t.replace('alt="A"', '')), [/has an <img> without an alt attribute/]],
    ['per-file limit', ({ tdir }) => fs.writeFileSync(path.join(tdir, 'photos', 'a.jpg'), bytes(451 * 1024)), [/photos\/a\.jpg is 451 KB; the limit is 450 KB per photo/]],
    ['total limit', both(
      editMeta((m) => { m.photos = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((n) => photo(n)); }),
      ({ tdir }) => {
        for (const n of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) fs.writeFileSync(path.join(tdir, 'photos', `${n}.jpg`), bytes(440 * 1024));
        const p = path.join(tdir, 'template.html');
        fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace('<body>', '<body>' + ['c', 'd', 'e', 'f', 'g'].map((n) => `<img src="photos/${n}.jpg" alt="">`).join('')));
      }), [/the photos total \d+ KB; the limit is 3072 KB together/]],
    ['"ai": true without a note', editMeta((m) => { m.photos[0].ai = true; delete m.photos[0].note; }), [/"ai": true requires "note" naming the AI model or tool/]],
    ['note says AI-generated but "ai" is not set', editMeta((m) => { m.photos[0].note = 'AI-generated with some tool; terms allow redistribution.'; }), [/"note" says the picture is AI-generated but "ai" is not true/]],
    ['note says "AI generated" (no hyphen), "ai": false', editMeta((m) => { m.photos[0].ai = false; m.photos[0].note = 'This is AI generated.'; }), [/"note" says the picture is AI-generated but "ai" is not true/]],
    ['"ai": true but no AI label in the file', editMeta((m) => { m.photos[0].ai = true; m.photos[0].note = 'AI-generated with ToolX; its terms allow redistribution.'; }), [/photos\/a\.jpg\) is AI-generated but the file's metadata does not say so/, /node scripts\/ai-label\.mjs/]],
    ['remote raster image', editHtml((t) => t.replace('<body>', '<body><img src="https://example.org/x.jpg" alt="">')), [/references a remote raster image \(https:\/\/example\.org\/x\.jpg\)/, /never hotlink/]],
  ];
  for (const [title, mutate, patterns] of CASES) {
    test(`fails: ${title}`, () => {
      const r = validateCase(mutate);
      expect(r.status, `expected failure:\n${r.out}`).not.toBe(0);
      expect(r.out).toContain(`${SLUG}:`);
      for (const re of patterns) expect(r.out).toMatch(re);
    });
  }

  test('"ai": true with a note naming the tool and the label in the file passes', () => {
    const r = validateCase(both(
      editMeta((m) => { m.photos[0].ai = true; m.photos[0].note = 'AI-generated with ToolX; its terms allow redistribution.'; }),
      ({ tdir }) => { const p = path.join(tdir, 'photos', 'a.jpg'); fs.writeFileSync(p, addAiLabel(Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xda]), bytes(100)]), 'ToolX')); }));
    expect(r.status, r.out).toBe(0);
  });

  test('addAiLabel: one XMP segment after JFIF, pixels untouched, second run changes nothing', () => {
    const jfif = Buffer.from([0xff, 0xe0, 0, 4, 1, 2]);
    const rest = Buffer.from([0xff, 0xda, 9, 9, 9, 0xff, 0xd9]);
    const src = Buffer.concat([Buffer.from([0xff, 0xd8]), jfif, rest]);
    expect(hasAiLabel(src)).toBe(false);
    const out = addAiLabel(src, 'Tool <X>');
    expect(hasAiLabel(out)).toBe(true);
    expect(out.subarray(0, 8)).toEqual(src.subarray(0, 8));
    expect(out.readUInt16BE(8)).toBe(0xffe1);
    expect(out.subarray(8 + 2 + out.readUInt16BE(10))).toEqual(rest);
    expect(out.toString('utf8')).toContain('Tool &lt;X&gt;');
    expect(addAiLabel(out, 'Tool <X>')).toBe(out);
    expect(() => addAiLabel(Buffer.from('not a jpeg'), 'x')).toThrow(/not a JPEG or WebP/);
  });

  test('addAiLabel: WebP with transparency gets an XMP chunk, plain WebP is refused', () => {
    const chunk = (id, body) => { const h = Buffer.alloc(8); h.write(id, 0, 'latin1'); h.writeUInt32LE(body.length, 4); return Buffer.concat([h, body]); };
    const riff = (...chunks) => { const b = Buffer.concat([Buffer.from('WEBP'), ...chunks]); return chunkRiff(b); };
    const chunkRiff = (b) => { const h = Buffer.alloc(8); h.write('RIFF', 0, 'latin1'); h.writeUInt32LE(b.length, 4); return Buffer.concat([h, b]); };
    const src = riff(chunk('VP8X', Buffer.from([0x10, 0, 0, 0, 1, 0, 0, 1, 0, 0])), chunk('ALPH', bytes(10)), chunk('VP8 ', bytes(20)));
    const out = addAiLabel(src, 'ToolX');
    expect(hasAiLabel(out)).toBe(true);
    expect(out[20]).toBe(0x14);
    expect(out.readUInt32LE(4)).toBe(out.length - 8);
    expect(out.length % 2).toBe(0);
    expect(out.subarray(21, src.length)).toEqual(src.subarray(21));
    expect(out.subarray(src.length, src.length + 4).toString()).toBe('XMP ');
    expect(addAiLabel(out, 'ToolX')).toBe(out);
    expect(() => addAiLabel(riff(chunk('VP8 ', bytes(20))), 'ToolX')).toThrow(/save it as JPEG/);
  });

  test('a template without "photos" still gets the old messages', () => {
    const r = validateCase(both(
      editMeta((m) => { delete m.photos; }),
      editHtml((t) => t)));
    expect(r.status).not.toBe(0);
    expect(r.out).toMatch(/uses <img>\. Fix: collection templates use abstract shapes only/);
    expect(r.out).toMatch(/references a raster image file/);
    expect(r.out).toMatch(/asset photos\/a\.jpg is a raster image/);
    expect(r.out).not.toMatch(/not declared in "photos"/);
  });
});

// ---------------------------------------------------------------------------
// 2. impact-report pack
// ---------------------------------------------------------------------------
const IR = 'impact-report';
const META = JSON.parse(fs.readFileSync(path.join(ROOT, 'collections', 'style-presets', 'templates', IR, 'template.json'), 'utf8'));
const FILES = META.photos.map((p) => p.file);

test.describe('impact-report pack', () => {
  let z;
  test.beforeAll(() => {
    const r = readZip(fs.readFileSync(path.join(SITE, 'zip', `${IR}.zip`)));
    expect(r.problems).toEqual([]);
    const root = r.entries[0].name.split('/')[0] + '/';
    z = { names: r.entries.map((e) => e.name.slice(root.length)), text: (n) => r.entries.find((e) => e.name === root + n).data.toString('utf8'), has: (n) => r.entries.some((e) => e.name === root + n) };
  });

  test('declares 18 photos and ships every one', () => {
    expect(FILES.length).toBe(18);
    for (const f of FILES) expect(z.has(f), f).toBe(true);
    expect(z.names.filter((n) => n.startsWith('photos/') && !n.endsWith('/')).sort()).toEqual([...FILES].sort());
  });

  test('exactly one PHOTO-CREDITS.md, naming every photo with author, license and source', () => {
    expect(z.names.filter((n) => /PHOTO-CREDITS\.md$/.test(n))).toEqual(['PHOTO-CREDITS.md']);
    const md = z.text('PHOTO-CREDITS.md');
    for (const p of META.photos) {
      const row = md.split('\n').find((l) => l.includes(`\`${p.file}\``));
      expect(row, p.file).toBeTruthy();
      expect(row).toContain(p.author);
      expect(row).toContain(p.license);
      if (p.source) expect(row).toContain(p.source);
    }
  });

  for (const f of ['README.md', 'PROMPT.md', 'PROMPT.zh.md']) {
    test(`${f} mentions photos/ once, not per file`, () => {
      const t = z.text(f);
      expect(t).toContain('photos/');
      if (f === 'README.md') expect((t.match(/photos\//g) ?? []).length, 'README photos/ mentions').toBeLessThanOrEqual(2); // folder in template line + photo line
      else expect((t.match(/`photos\/`/g) ?? []).length, `${f} table rows`).toBe(1);
      for (const file of FILES) expect(t, `${f} lists ${file}`).not.toContain(file);
      expect(t).toContain('PHOTO-CREDITS.md');
    });
  }

  for (const [lang, prefix, file, id] of [['en', '', 'PROMPT.md', 'prompt-en'], ['zh', 'zh/', 'PROMPT.zh.md', 'prompt-zh']]) {
    test(`[${lang}] copy button puts PROMPT zip text on the clipboard`, async ({ page, context, baseURL }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(baseURL).origin });
      await page.goto(`${prefix}t/${IR}/`);
      const btn = page.locator('[data-copy]');
      await expect(btn).toHaveCount(1);
      await page.evaluate(() => navigator.clipboard.writeText('__sentinel__'));
      await btn.click();
      await expect(page.locator('.copy-status')).not.toBeEmpty();
      const clip = await page.evaluate(() => navigator.clipboard.readText());
      expect(normalizeEol(clip)).toBe(normalizeEol(z.text(file)));
    });

    test(`[${lang}] detail page shows the photo credits for all 18 photos`, async ({ page }) => {
      await page.goto(`${prefix}t/${IR}/`);
      const d = page.locator('details.photo-credits');
      await expect(d).toHaveCount(1);
      await expect(d.locator('summary')).toContainText('18');
      await expect(d.locator('li')).toHaveCount(18);
      const text = await d.textContent();
      for (const p of META.photos) expect(text).toContain(p.title);
      await expect(d.locator('a').first()).toHaveAttribute('href', /^https:\/\//);
      // the page is not mixed-language: zh shows the Chinese summary, en the English one
      await expect(d.locator('summary')).toContainText(lang === 'en' ? 'Photo credits' : '照片署名');
    });
  }
});

// ---------------------------------------------------------------------------
// 3. Preview over http in the sandbox; first-load weight
// ---------------------------------------------------------------------------
test('preview: sandboxed iframe loads every <img>, paging works, nothing fails', async ({ page }) => {
  const log = monitor(page);
  await page.goto(`t/${IR}/`);
  const handle = await page.locator('iframe#preview').elementHandle();
  expect(await handle.getAttribute('sandbox')).toBe('allow-scripts');
  const frame = await handle.contentFrame();
  await frame.waitForLoadState('load');
  const counter = page.locator('#counter');
  await expect(counter).toHaveText(/^1 \/ \d+$/);
  const N = Number((await counter.textContent()).split('/')[1]);
  expect(N).toBeGreaterThan(1);
  await expect.poll(() => frame.evaluate(() => [...document.images].filter((i) => !i.complete).length), { timeout: 15000 }).toBe(0);
  const imgs = await frame.evaluate(() => [...document.images].map((i) => ({ src: i.getAttribute('src'), w: i.naturalWidth })));
  expect(imgs.length).toBeGreaterThan(0);
  expect(imgs.filter((i) => i.w === 0), 'broken <img>').toEqual([]);
  await page.locator('#next').click();
  await expect(counter).toHaveText(`2 / ${N}`);
  await page.locator('#prev').click();
  await expect(counter).toHaveText(`1 / ${N}`);
  await expect.poll(() => log.inflight.size).toBe(0);
  expect(log.failed).toEqual([]);
  expect(log.badStatus).toEqual([]);
  expect(log.consoleErrors).toEqual([]);
  expect(log.pageErrors).toEqual([]);
});

const photoReqs = (log, { skipPreview = false } = {}) => log.requests
  .filter((r) => /\/photos\/[^/]+\.(?:jpe?g|png|webp)(?:[?#]|$)/i.test(r.url) && !(skipPreview && /\/preview\//.test(r.url)))
  .map((r) => r.url);

test('gallery first load requests no photos/ file', async ({ page }) => {
  for (const url of ['gallery/', 'zh/gallery/', 'index.html']) {
    const log = monitor(page);
    await page.goto(url);
    await page.waitForLoadState('load');
    await page.waitForTimeout(500);
    expect(photoReqs(log), url).toEqual([]);
  }
});

test('detail page first load (excluding the preview iframe) requests no photos/ file', async ({ page }) => {
  for (const url of [`t/${IR}/`, `zh/t/${IR}/`]) {
    const log = monitor(page);
    await page.goto(url);
    await page.waitForLoadState('load');
    await page.waitForTimeout(800);
    const mine = log.requests.filter((r) => r.isMain);
    expect(photoReqs({ requests: mine }), url).toEqual([]);
    // the preview itself must be the only place photos come from
    expect(photoReqs(log).every((u) => /\/preview\//.test(u)), url).toBe(true);
  }
});

// ---------------------------------------------------------------------------
// 4. AI-generated pictures: nine-grid (all 14 are AI) versus impact-report / toy-launch (none)
// ---------------------------------------------------------------------------
const colMeta = (slug) => JSON.parse(fs.readFileSync(path.join(ROOT, 'collections', 'style-presets', 'templates', slug, 'template.json'), 'utf8'));
const openPack = (slug) => {
  const r = readZip(fs.readFileSync(path.join(SITE, 'zip', `${slug}.zip`)));
  expect(r.problems).toEqual([]);
  const root = r.entries[0].name.split('/')[0] + '/';
  return { text: (n) => r.entries.find((e) => e.name === root + n).data.toString('utf8'), has: (n) => r.entries.some((e) => e.name === root + n) };
};
const count = (t, s) => t.split(s).length - 1;

test.describe('AI-generated pictures: nine-grid', () => {
  const NG = colMeta('nine-grid');
  const EN = 'All of these pictures are AI-generated';
  const ZH = '这些图片全部由 AI 生成';
  let z;
  test.beforeAll(() => { z = openPack('nine-grid'); });

  test('every one of the 14 declared photos is flagged ai with a note, and nothing else is', () => {
    expect(NG.photos.length).toBe(14);
    for (const p of NG.photos) { expect(p.ai, p.file).toBe(true); expect(p.note, p.file).toMatch(/AI-generated/); }
  });

  for (const [lang, prefix, all, tag, summary] of [['en', '', 'All pictures in this template are AI-generated.', 'AI-generated', 'Photo credits'], ['zh', 'zh/', '本模板的图片全部由 AI 生成', 'AI 生成', '照片署名']]) {
    test(`[${lang}] detail page states it visibly outside the collapsed <details>, entries are tagged`, async ({ page }) => {
      await page.goto(`${prefix}t/nine-grid/`);
      const note = page.locator('.photo-ai-note');
      await expect(note).toHaveCount(1);
      await expect(note).toBeVisible();
      await expect(note).toContainText(all);
      expect(await note.evaluate((n) => !!n.closest('details'))).toBe(false);
      const d = page.locator('details.photo-credits');
      await expect(d).not.toHaveAttribute('open', /.*/);
      await expect(d.locator('summary')).toContainText(summary);
      await expect(d.locator('li')).toHaveCount(14);
      for (let i = 0; i < 14; i++) await expect(d.locator('li').nth(i)).toContainText(tag);
      // the other language does not leak into the note
      if (lang === 'zh') expect(await note.textContent()).not.toMatch(/AI-generated/);
      else expect(await note.textContent()).not.toMatch(/[\u4e00-\u9fff]/);
    });
  }

  test('PHOTO-CREDITS.md states it once, tags every row, and keeps each note', () => {
    const md = z.text('PHOTO-CREDITS.md');
    expect(count(md, `**${EN}.**`)).toBe(1);
    expect(count(md, `**${ZH}**`)).toBe(1);
    for (const p of NG.photos) {
      const row = md.split('\n').find((l) => l.includes(`\`${p.file}\``));
      expect(row, p.file).toContain('AI-generated');
      expect(row).toContain(p.note);
    }
  });

  test('README.md says it once, in both languages', () => {
    const t = z.text('README.md');
    expect(count(t, EN)).toBe(1);
    expect(count(t, ZH)).toBe(1);
  });

  for (const [f, stmt, other] of [['PROMPT.md', EN, ZH], ['PROMPT.zh.md', ZH, EN]]) {
    test(`${f} states it once, in its own language, with the do-not-pass-off rule`, () => {
      const t = z.text(f);
      expect(count(t, stmt)).toBe(1);
      expect(t).not.toContain(other);
      expect(t).toContain('PHOTO-CREDITS.md');
      expect(t).toMatch(f === 'PROMPT.md' ? /Do not present AI-generated pictures as real products, places or people/ : /不要把 AI 生成的图片当作真实的产品、地点或人物/);
    });
  }

  test('the pack can embed Ma Shan Zheng (cjk-ranges lists it, script and license ship)', () => {
    expect(z.has('fonts/embed-cjk.mjs')).toBe(true);
    const j = JSON.parse(z.text('fonts/cjk-ranges.json'));
    const e = j.families['Ma Shan Zheng'];
    expect(e, Object.keys(j.families).join(', ')).toBeTruthy();
    expect(Object.keys(e.shardsByWeight).length).toBeGreaterThan(0);
  });
});

for (const slug of ['impact-report', 'toy-launch']) {
  test.describe(`no AI statement: ${slug}`, () => {
    const M = colMeta(slug);
    test('no declared photo is flagged ai or mentions AI generation', () => {
      expect(M.photos.length).toBeGreaterThan(0);
      for (const p of M.photos) { expect(p.ai, p.file).not.toBe(true); expect(p.note ?? '', p.file).not.toMatch(/\bAI[- ]generated\b/i); }
    });
    for (const [lang, prefix] of [['en', ''], ['zh', 'zh/']]) {
      test(`[${lang}] detail page has no AI note and no AI tag`, async ({ page }) => {
        await page.goto(`${prefix}t/${slug}/`);
        await expect(page.locator('.photo-ai-note')).toHaveCount(0);
        const d = page.locator('details.photo-credits');
        await expect(d).toHaveCount(1);
        expect(await d.textContent()).not.toMatch(/AI[- ]generated|AI 生成/i);
      });
    }
    test('pack docs say nothing about AI-generated pictures', () => {
      const z = openPack(slug);
      for (const f of ['PHOTO-CREDITS.md', 'README.md', 'PROMPT.md', 'PROMPT.zh.md']) {
        expect(z.text(f), f).not.toMatch(/AI[- ]generated|AI 生成|由 AI/);
      }
    });
  });
}
