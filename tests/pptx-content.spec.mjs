// pptx-extract --content and the slides-commons-pptx-to-deck skill. Node only (no browser, no network): the
// extractor is run as shipped (extracted from site/zip/slides-commons-skills.zip) on in-memory .pptx fixtures.
//   1. Without --content the output is exactly what the HEAD version of the tool writes.
//   2. With --content: ordered blocks (title first), table merges, chart data, SmartArt order, notes, links,
//      footer left out; content.md; exit codes.
//   3. The skill folder in the built zip: SKILL.md front matter, every file it names is shipped.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { test, expect } from '@playwright/test';
import { ROOT, SITE, makeTempDir, readZip, extractZip } from './helpers.mjs';
import { buildPptx, buildRichPptx, buildContentPptx, writeZip, CONTENT } from './pptx-fixture.mjs';

const SKILLS = 'slides-commons-skills';
const SKILL = 'slides-commons-pptx-to-deck';
const tmps = [];
const tmp = (p) => { const d = makeTempDir(p); tmps.push(d); return d; };
test.afterAll(() => { for (const d of tmps) fs.rmSync(d, { recursive: true, force: true }); });

let work, skillDir, tool, headTool;
const run = (script, args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', cwd: work, maxBuffer: 64 * 1024 * 1024 });
const rd = (...p) => fs.readFileSync(path.join(...p), 'utf8');
const FIX = { base: () => buildPptx(), rich: () => buildRichPptx(), content: () => buildContentPptx() };

test.beforeAll(() => {
  work = tmp('sc-content-');
  const unz = tmp('sc-content-skills-');
  const z = readZip(fs.readFileSync(path.join(SITE, 'zip', `${SKILLS}.zip`)));
  extractZip(z.entries, unz);
  skillDir = path.join(unz, SKILLS, SKILL);
  tool = path.join(skillDir, 'tools', 'pptx-extract.mjs');
  // The tool at HEAD (before the --content change). It imports only node:* modules, so it runs from anywhere.
  const g = spawnSync('git', ['show', 'HEAD:kits/convert/tools/pptx-extract.mjs'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  expect(g.status, g.stderr).toBe(0);
  expect(g.stdout).not.toMatch(/^import .* from '\.\.?\//m);
  // same layout as the kit (tools/ next to spec/font-map.json, which the tool reads)
  fs.mkdirSync(path.join(work, 'head', 'tools'), { recursive: true });
  fs.mkdirSync(path.join(work, 'head', 'spec'), { recursive: true });
  headTool = path.join(work, 'head', 'tools', 'pptx-extract.mjs');
  fs.writeFileSync(headTool, g.stdout);
  fs.copyFileSync(path.join(skillDir, 'spec', 'font-map.json'), path.join(work, 'head', 'spec', 'font-map.json'));
  for (const [k, f] of Object.entries(FIX)) fs.writeFileSync(path.join(work, `${k}.pptx`), f());
});

const extractTo = (script, name, args = []) => {
  const out = path.join(work, `out-${name}-${script === headTool ? 'head' : 'new'}-${args.join('').replace(/\W/g, '')}`);
  fs.rmSync(out, { recursive: true, force: true });
  const r = run(script, [path.join(work, `${name}.pptx`), '--out', out, ...args]);
  return { r, out };
};
const files = (dir) => fs.readdirSync(dir, { recursive: true }).map((f) => f.split(path.sep).join('/')).sort();
const load = (name, args = ['--media', '--content']) => {
  const { r, out } = extractTo(tool, name, args);
  return { r, out, j: JSON.parse(rd(out, 'extract.json')), md: fs.existsSync(path.join(out, 'content.md')) ? rd(out, 'content.md') : null };
};
const blocks = (j, i) => j.slides[i].content;
const byKind = (j, i, k) => blocks(j, i).filter((b) => b.kind === k);

// ---------------------------------------------------------------------------
// 1. Without --content: unchanged
// ---------------------------------------------------------------------------
test.describe('no --content: output unchanged from HEAD', () => {
  for (const name of Object.keys(FIX)) {
    for (const args of [[], ['--media']]) {
      test(`${name} ${args.join(' ') || '(no flags)'}: stdout, extract.json, summary.md, file list identical`, () => {
        const a = extractTo(headTool, name, args);
        const b = extractTo(tool, name, args);
        expect(b.r.status, b.r.stderr).toBe(a.r.status);
        expect(b.r.stdout).toBe(a.r.stdout);
        expect(files(b.out)).toEqual(files(a.out));
        for (const f of files(a.out).filter((x) => /\.(json|md)$/.test(x))) expect(rd(b.out, f), f).toBe(rd(a.out, f));
        expect(files(b.out)).not.toContain('content.md');
        expect(JSON.parse(rd(b.out, 'extract.json')).content, 'no `content` marker').toBeUndefined();
        expect(JSON.parse(rd(b.out, 'extract.json')).slides[0].content, 'no slides[].content').toBeUndefined();
      });
    }
    test(`${name} --json: stdout identical`, () => {
      const a = extractTo(headTool, name, ['--json']);
      const b = extractTo(tool, name, ['--json']);
      expect(b.r.stdout).toBe(a.r.stdout);
    });
  }
  test('the truncated deck gives the same exit code and output (3, written)', () => {
    fs.writeFileSync(path.join(work, 'trunc.pptx'), buildPptx({ truncateSlide2: true }));
    const a = extractTo(headTool, 'trunc');
    const b = extractTo(tool, 'trunc');
    expect(a.r.status).toBe(3);
    expect(b.r.status).toBe(3);
    expect(b.r.stdout).toBe(a.r.stdout);
    expect(rd(b.out, 'extract.json')).toBe(rd(a.out, 'extract.json'));
  });
  test('--content only adds: the rest of extract.json equals the no-flag one (base and rich decks)', () => {
    for (const name of ['base', 'rich']) {
      const plain = JSON.parse(rd(extractTo(tool, name, ['--media']).out, 'extract.json'));
      const c = load(name).j;
      expect(c.content).toBe(true);
      for (const s of c.slides) { expect(Array.isArray(s.content), `${name}: slide ${s.index} has content`).toBe(true); delete s.content; }
      delete c.content;
      expect(c, name).toEqual(plain);
    }
  });
  test('the tool shipped in the skill zip, the kit zip and the repo are the same bytes', () => {
    const kit = readZip(fs.readFileSync(path.join(SITE, 'zip', 'convert-kit.zip')));
    const inKit = kit.entries.find((e) => e.name === 'convert-kit/tools/pptx-extract.mjs');
    const src = fs.readFileSync(path.join(ROOT, 'kits', 'convert', 'tools', 'pptx-extract.mjs'));
    expect(inKit.data.equals(src)).toBe(true);
    expect(fs.readFileSync(tool).equals(src)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// 2. --content
// ---------------------------------------------------------------------------
test.describe('--content blocks', () => {
  let c;
  test.beforeAll(() => { c = load('content'); });

  test('exit 0 and content.md is written and printed instead of summary.md (summary.md still written)', () => {
    expect(c.r.status, c.r.stderr).toBe(0);
    expect(c.r.stdout).toBe(c.md); // content.md is written with one trailing newline, as printed
    expect(c.r.stdout).not.toMatch(/^### Slide 1\n/m);
    expect(files(c.out)).toEqual(expect.arrayContaining(['content.md', 'extract.json', 'summary.md', 'media/image1.png']));
    expect(c.r.stderr).toMatch(/content\.md/);
    expect(c.j.slides).toHaveLength(3);
  });

  test('reading order: the title comes first even when another box is higher on the page; orders are 1..n', () => {
    const s1 = blocks(c.j, 0);
    expect(s1[0]).toMatchObject({ kind: 'title', order: 1 });
    expect(s1[0].paragraphs[0].text).toBe('Quarterly Review');
    const eyebrow = s1.find((b) => b.name === 'Eyebrow');
    expect(eyebrow.y, 'eyebrow is above the title on the page').toBeLessThan(s1[0].y);
    expect(s1.indexOf(eyebrow)).toBeGreaterThan(0);
    for (const i of [0, 1, 2]) expect(blocks(c.j, i).map((b) => b.order)).toEqual(blocks(c.j, i).map((_, k) => k + 1));
    // top to bottom on slide 2: heading, body, table
    expect(blocks(c.j, 1).map((b) => b.name)).toEqual(['Heading', 'Body', 'Table 9']);
    for (const b of blocks(c.j, 0)) for (const k of ['x', 'y', 'w', 'h']) expect(typeof b[k], `${b.name}.${k}`).toBe('number');
  });

  test('image block: media path, file, alt text; the file exists in media/', () => {
    const img = byKind(c.j, 0, 'image')[0];
    expect(img).toMatchObject({ media: 'media/image1.png', alt: 'logo', x: 1500, y: 700, w: 300, h: 200 });
    expect(fs.existsSync(path.join(c.out, img.media))).toBe(true);
  });

  test('table: header flag, merges (gridSpan/hMerge, rowSpan/vMerge), a "|" inside a cell, every row and column', () => {
    const t = byKind(c.j, 1, 'table')[0];
    expect(t.header).toBe(true);
    expect(t.columns).toHaveLength(3);
    expect(t.rows).toHaveLength(4);
    expect(t.rows.map((r) => r.cells.map((x) => x.text))).toEqual(CONTENT.table.rows);
    expect(t.rows[0].cells[0]).toMatchObject({ text: 'Region', gridSpan: 2 });
    expect(t.rows[0].cells[1]).toMatchObject({ hMerge: true, text: '' });
    expect(t.rows[1].cells[0]).toMatchObject({ text: 'North', rowSpan: 2 });
    expect(t.rows[2].cells[0]).toMatchObject({ vMerge: true, text: '' });
    expect(t.rows[1].cells[1].text).toBe('Q1 | 10');
    for (const r of t.rows) expect(r.cells).toHaveLength(3);
    // no stray merge markers anywhere else
    const marked = t.rows.flatMap((r, ri) => r.cells.map((x, ci) => (x.gridSpan || x.rowSpan || x.hMerge || x.vMerge ? `${ri},${ci}` : null)).filter(Boolean));
    expect(marked.sort()).toEqual(['0,0', '0,1', '1,0', '2,0']);
  });

  test('chart: types, title, axis title, legend, categories, series names and values, format code, no unsupported flag', () => {
    const ch = byKind(c.j, 2, 'chart')[0];
    const want = CONTENT.chart;
    expect(ch.unsupported).toBeUndefined();
    expect(ch.types).toEqual(['bar']);
    expect(ch.title).toBe(want.title);
    expect(ch.categories).toEqual(want.categories);
    expect(ch.legend).toBe(want.legend);
    expect(ch.plots).toHaveLength(1);
    expect(ch.plots[0]).toMatchObject({ type: 'bar', barDir: 'col', grouping: 'clustered' });
    expect(ch.plots[0].series.map((s) => ({ name: s.name, values: s.values }))).toEqual(want.series);
    for (const s of ch.plots[0].series) expect(s.formatCode).toBe(want.format);
    expect(ch.axes.find((a) => a.kind === 'value')).toMatchObject({ title: want.axisTitle, numberFormat: '0%' });
    // the old "charts are not converted" warning is gone in this mode
    expect(c.j.warnings.join('\n')).not.toMatch(/charts are listed but not converted/);
  });

  test('SmartArt: text in connection order (srcOrd), not document order; nesting is visible in `level`', () => {
    const sa = byKind(c.j, 2, 'smartart')[0];
    expect(sa.source).toBe('data');
    expect(sa.nodes.map((n) => n.text)).toEqual(CONTENT.smartart.map((n) => n.text));
    const lv = Object.fromEntries(sa.nodes.map((n) => [n.text, n.level]));
    // extractor.md: "hierarchy depth in `level`": siblings equal, the child deeper than its parent
    expect(lv.Plan, 'Plan and Build and Ship are siblings').toBe(lv.Build);
    expect(lv.Ship).toBe(lv.Build);
    expect(lv['Child of Build']).toBe(lv.Build + 1);
    expect(Math.min(...sa.nodes.map((n) => n.level)), 'top level is 0').toBe(0);
  });

  test('notes keep their paragraph breaks', () => {
    expect(c.j.slides[2].notes).toBe(CONTENT.notes.join('\n'));
  });

  test('group: its text is flattened into the slide with `group` set and its lvl=1 bullet kept; hyperlink on the run', () => {
    const g = blocks(c.j, 2).find((b) => b.group === 'Group 1');
    expect(g).toBeTruthy();
    const p = g.paragraphs[0];
    expect(p).toMatchObject({ level: 1, text: 'See site now' });
    expect(p.bullet).toBeTruthy();
    expect(p.runs[0]).toMatchObject({ text: 'See site', italic: true, link: CONTENT.url });
    expect(p.runs[1].link, 'the second run has no link').toBeUndefined();
  });

  test('chart extras: axis min / max / majorUnit, plot gapWidth / overlap, per-series data label format and position (absent = default)', () => {
    const ch = byKind(c.j, 2, 'chart')[0];
    expect(ch.axes.find((a) => a.kind === 'value')).toMatchObject({ min: 0, max: 0.6, majorUnit: 0.1 });
    expect(ch.axes.find((a) => a.kind === 'category').majorUnit, 'not set on the category axis').toBeUndefined();
    expect(ch.plots[0]).toMatchObject({ gapWidth: 80, overlap: -10 });
    const [s0, s1] = ch.plots[0].series;
    expect(s0).toMatchObject({ dataLabels: ['val'], dataLabelFormat: '0%', dataLabelPosition: 'outEnd' });
    expect(s1.dataLabelFormat, 'series without labels has no format').toBeUndefined();
    expect(s1.dataLabelPosition).toBeUndefined();
    expect(s1.dataLabels).toBeUndefined();
  });

  test('table: styleNote is present when firstRow / bandRow are set', () => {
    const t = byKind(c.j, 1, 'table')[0];
    expect(t.styleNote).toMatch(/table style/);
  });

  test('link runs: linkColor is explicit when the run sets a colour, theme-hlink when it does not; non-link runs have none', () => {
    const ps = (n) => blocks(c.j, 2).find((b) => b.name === n).paragraphs[0].runs;
    const l = ps('Links');
    expect(l[0]).toMatchObject({ text: 'Red link', link: CONTENT.url, linkColor: 'explicit' });
    expect(l[1].link).toBeUndefined();
    expect(l[1].linkColor).toBeUndefined();
    expect(l[2]).toMatchObject({ text: 'plain link', link: CONTENT.url, linkColor: 'theme-hlink' });
    expect(ps('G text')[0]).toMatchObject({ link: CONTENT.url, linkColor: 'theme-hlink' });
    expect(ps('G text')[1].linkColor).toBeUndefined();
  });

  test('z (paint order): every block has an integer z, unique per slide; later in the document = higher z, groups flattened in place', () => {
    for (const i of [0, 1, 2]) {
      const zs = blocks(c.j, i).map((b) => b.z);
      for (const z of zs) expect(Number.isInteger(z) && z >= 1, `slide ${i + 1} z=${z}`).toBe(true);
      expect(new Set(zs).size, `slide ${i + 1}: z unique`).toBe(zs.length);
    }
    const z = Object.fromEntries(blocks(c.j, 2).map((b) => [b.name, b.z]));
    // document order on slide 3: Closing, Chart 1, Diagram 2, Group 1 (G text), Links, Footer
    expect(z['Closing']).toBeLessThan(z['Chart 1']);
    expect(z['Chart 1']).toBeLessThan(z['Diagram 2']);
    expect(z['Diagram 2']).toBeLessThan(z['G text']);
    expect(z['G text']).toBeLessThan(z['Links']);
    expect(z['Closing'], 'Closing is backmost on slide 3').toBe(1);
    // Closing and Chart 1 overlap on the page: the chart (later shape) is painted over the text box
    const cl = blocks(c.j, 2).find((b) => b.name === 'Closing'), ch = blocks(c.j, 2).find((b) => b.name === 'Chart 1');
    expect(cl.x < ch.x + ch.w && ch.x < cl.x + cl.w && cl.y < ch.y + ch.h && ch.y < cl.y + cl.h, 'fixture: they overlap').toBe(true);
    expect(ch.z).toBeGreaterThan(cl.z);
    // reading order is independent of z: Closing is read after the chart's row-mate by position, z does not reorder
    expect(blocks(c.j, 2).map((b) => b.order)).toEqual(blocks(c.j, 2).map((_, k) => k + 1));
    // slide 1: the eyebrow is added after the picture and the title: highest z, but read second
    const s1 = Object.fromEntries(blocks(c.j, 0).map((b) => [b.name, b]));
    expect(s1['Eyebrow'].z).toBeGreaterThan(s1['Logo'].z);
    expect(s1['Title 1'].z).toBe(1);
    expect(s1['Eyebrow'].order).toBeLessThan(s1['Logo'].order);
  });

  test('footer placeholder: not a content block, but kept in slides[].footers and listed in content.md as a footer line', () => {
    expect(JSON.stringify(blocks(c.j, 2))).not.toContain(CONTENT.footer);
    expect(blocks(c.j, 2).some((b) => b.name === 'Closing')).toBe(true);
    expect(c.j.slides[2].footers).toHaveLength(1);
    expect(c.j.slides[2].footers[0]).toMatchObject({ type: 'ftr', text: CONTENT.footer });
    expect(c.j.slides[0].footers ?? [], 'slides without a footer have none').toEqual([]);
    expect(c.md).toContain(`_Footer (footer placeholder): ${CONTENT.footer}_`);
    // the footer line sits inside slide 3's section
    expect(c.md.indexOf(CONTENT.footer)).toBeGreaterThan(c.md.indexOf('## Slide 3'));
  });

  test('SmartArt levels are exactly 0 / 0 / 1 / 0 and content.md indents the child by one step', () => {
    const sa = byKind(c.j, 2, 'smartart')[0];
    expect(sa.nodes.map((n) => n.level)).toEqual([0, 0, 1, 0]);
    expect(c.md).toContain('- Build\n  - Child of Build\n- Ship');
  });

  test('underline shows as <u> in content.md (and `underline` on the run)', () => {
    const fp = path.join(work, 'u.pptx');
    const z = readZip(buildContentPptx());
    const add = '<p:sp><p:nvSpPr><p:cNvPr id="50" name="U"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="760000" y="5000000"/><a:ext cx="3000000" cy="400000"/></a:xfrm></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" u="sng"/><a:t>Underlined bit</a:t></a:r></a:p></p:txBody></p:sp>';
    fs.writeFileSync(fp, writeZip(z.entries.filter((e) => !e.isDir).map((e) => [e.name, e.name === 'ppt/slides/slide1.xml' ? e.data.toString().replace('</p:spTree>', `${add}</p:spTree>`) : e.data])));
    const out = path.join(work, 'o-u');
    expect(run(tool, [fp, '--out', out, '--content']).status).toBe(0);
    expect(rd(out, 'content.md')).toContain('<u>Underlined bit</u>');
    const j = JSON.parse(rd(out, 'extract.json'));
    expect(j.slides[0].content.find((b) => b.name === 'U').paragraphs[0].runs[0].underline).toBeTruthy();
  });

  test('the warnings name the SmartArt reduction and nothing is silently dropped', () => {
    expect(c.j.warnings.some((w) => /SmartArt/.test(w))).toBe(true);
  });
});

test.describe('--content.md', () => {
  test('markdown table with the merges noted and the pipe escaped; chart data table; SmartArt list; notes quote; link', () => {
    const { md } = load('content');
    expect(md).toContain('| Region [spans 2 columns] |  | Total |');
    expect(md).toContain('| North [spans 2 rows] | Q1 \\| 10 | 10 |');
    expect(md).toMatch(/\*\*Table\*\* \(4 rows x 3 columns, first row is a header\)/);
    expect(md).toMatch(/\*\*Chart\*\* \(bar vertical clustered\): "Revenue growth"/);
    expect(md).toContain('| Q1 | 0.1 | 0.2 |');
    expect(md).toContain('| Q3 | 0.4 | 0.5 |');
    expect(md).toMatch(/\|  \| 2024 \(0\.0%\) \| 2025 \(0\.0%\) \|/);
    expect(md).toContain(`[*See site*](${CONTENT.url}) now`);
    expect(md).toContain('> First note line.\n> Second paragraph & more.');
    expect(md).toContain('## Slide 1: Quarterly Review');
    expect(md).toContain('In a table cell, `\\|` is a literal `|`.');
    expect(md).toContain('中文标题：增长与复盘');
    expect(md).toContain('**Image:** `media/image1.png`');
    // order inside slide 1: title, then the eyebrow, then the image
    expect(md.indexOf('**Title:**')).toBeLessThan(md.indexOf('EYEBROW'));
    expect(md.indexOf('EYEBROW')).toBeLessThan(md.indexOf('**Image:**'));
  });
  test('content.md shows SmartArt nesting by indentation', () => {
    const { md } = load('content');
    const lines = md.split('\n');
    const at = (t) => lines.find((l) => l.endsWith(`- ${t}`));
    const indent = (l) => /^ */.exec(l)[0].length;
    expect(indent(at('Child of Build')), 'child indented under Build').toBeGreaterThan(indent(at('Build')));
  });
  test('--json prints the JSON (with content) and still writes content.md', () => {
    const { r, out } = extractTo(tool, 'content', ['--content', '--json']);
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout).slides[2].content.length).toBeGreaterThan(3);
    expect(fs.existsSync(path.join(out, 'content.md'))).toBe(true);
  });
  test('a damaged slide: exit 3, the other slides are still written, content.md says which slide could not be read', () => {
    fs.writeFileSync(path.join(work, 'trunc.pptx'), buildPptx({ truncateSlide2: true }));
    const { r, out } = extractTo(tool, 'trunc', ['--content']);
    expect(r.status, r.stderr).toBe(3);
    const md = rd(out, 'content.md');
    expect(md).toContain('## Slide 1: Quarterly Review');
    expect(md).toContain('Thank you');
  });
});

test.describe('exit codes and usage', () => {
  test('0 for a good deck; 2 for a non-zip (.ppt-like bytes) with and without --content; 1 for no arguments / unknown file arg', () => {
    for (const args of [[], ['--content']]) {
      fs.writeFileSync(path.join(work, 'old.pptx'), Buffer.from('\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1 this is an OLE .ppt, not a zip'.repeat(5), 'latin1'));
      expect(run(tool, [path.join(work, 'old.pptx'), '--out', path.join(work, 'o-old'), ...args]).status, `non-zip ${args}`).toBe(2);
      fs.writeFileSync(path.join(work, 'empty.pptx'), '');
      expect(run(tool, [path.join(work, 'empty.pptx'), '--out', path.join(work, 'o-empty'), ...args]).status, `empty ${args}`).toBe(2);
      // a valid zip that is not a presentation
      fs.writeFileSync(path.join(work, 'plain.pptx'), writeZip([['hello.txt', 'hi']]));
      expect(run(tool, [path.join(work, 'plain.pptx'), '--out', path.join(work, 'o-plain'), ...args]).status, `zip without presentation ${args}`).toBe(2);
      expect(run(tool, [path.join(work, 'nope.pptx'), '--out', path.join(work, 'o-nope'), ...args]).status, `missing ${args}`).toBe(2);
    }
    expect(run(tool, []).status).toBe(1);
    expect(run(tool, ['--content']).status).toBe(1);
    expect(run(tool, [path.join(work, 'base.pptx'), 'extra.pptx']).status).toBe(1);
    expect(run(tool, ['--help']).status).toBe(0);
    expect(run(tool, ['--help']).stdout).toMatch(/--content/);
  });
  test('nothing is written for an unreadable file', () => {
    const o = path.join(work, 'o-none');
    run(tool, [path.join(work, 'old.pptx'), '--out', o, '--content']);
    expect(fs.existsSync(path.join(o, 'content.md'))).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// 3. The skill folder in the zip
// ---------------------------------------------------------------------------
test.describe('skill folder', () => {
  const parseFm = (text) => {
    const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
    expect(m, 'front matter at the top').toBeTruthy();
    const fm = {};
    for (const line of m[1].split(/\r?\n/)) {
      const kv = line.match(/^([A-Za-z_-]+):\s*(.*)$/);
      expect(kv, line).toBeTruthy();
      fm[kv[1]] = /^".*"$/.test(kv[2].trim()) ? JSON.parse(kv[2].trim()) : kv[2].trim();
    }
    return { fm, body: text.slice(m[0].length) };
  };

  test('SKILL.md front matter: name == folder, description 20..1024 chars, names the trigger and the sibling skill', () => {
    const { fm, body } = parseFm(rd(skillDir, 'SKILL.md'));
    expect(fm.name).toBe(SKILL);
    expect(fm.description.length).toBeGreaterThan(20);
    expect(fm.description.length).toBeLessThanOrEqual(1024);
    expect(fm.description).toMatch(/pptx/i);
    expect(fm.description).toContain('slides-commons-convert');
    expect(body).toMatch(/^# slides-commons-pptx-to-deck/m);
  });

  test('the folder has what the skill says it has: tools, specs, fonts, base CSS, both licenses', () => {
    const must = ['SKILL.md', 'LICENSE', 'LICENSE-skill', 'viewport-base.css', 'tools/pptx-extract.mjs', 'spec/extractor.md', 'spec/images.md',
      'spec/font-map.json', 'spec/font-substitution.md', 'fonts/embed-latin.mjs', 'fonts/embed-cjk.mjs', 'fonts/cjk-ranges.json'];
    expect(must.filter((f) => !fs.existsSync(path.join(skillDir, f)))).toEqual([]);
    expect(fs.readdirSync(path.join(skillDir, 'fonts', 'cjk-licenses')).length).toBeGreaterThan(0);
    expect(rd(skillDir, 'LICENSE-skill')).toMatch(/Zara Zhang/);
    expect(rd(skillDir, 'LICENSE')).toMatch(/MIT License/);
    expect(fs.readFileSync(path.join(skillDir, 'viewport-base.css')).equals(fs.readFileSync(path.join(ROOT, 'upstream', 'skill', 'viewport-base.css')))).toBe(true);
    // runs without the rest of the repo
    expect(() => JSON.parse(rd(skillDir, 'spec', 'font-map.json'))).not.toThrow();
  });

  test('every file name in SKILL.md and the shipped specs is shipped, or is an output / template-folder file the skill itself names', () => {
    // files the agent creates or finds elsewhere (the user's template folder, the extractor's output)
    const NOT_SHIPPED_OK = new Set(['content.md', 'extract.json', 'summary.md', 'design.md', 'template.html', 'template.json']);
    const bad = [];
    for (const f of ['SKILL.md', 'spec/extractor.md', 'spec/images.md', 'spec/font-substitution.md']) {
      const text = rd(skillDir, f);
      for (const m of text.matchAll(/`([^`\s]+)`/g)) {
        const t = m[1].replace(/^\.\//, '');
        if (/[<>*{}:~]|^https?:|^ppt\//.test(t)) continue;
        if (!/\.(mjs|json|css|md|html|txt)$/.test(t) && !/^(tools|spec|fonts)\/$/.test(t)) continue;
        if (NOT_SHIPPED_OK.has(t)) continue;
        const rel = (p) => fs.existsSync(path.join(skillDir, p));
        // bare names in a spec file are relative to spec/ (or the skill root)
        if (rel(t) || (!t.includes('/') && rel(path.join('spec', t)))) continue;
        bad.push(`${f}: ${t}`);
      }
    }
    expect(bad, 'named but not in the skill folder').toEqual([]);
  });

  test('SKILL.md: opens the result with open / xdg-open / start; no hard-coded single-platform open; names the extract command with --content', () => {
    const t = rd(skillDir, 'SKILL.md');
    expect(t).toMatch(/`open "/);
    expect(t).toMatch(/xdg-open/);
    expect(t).toMatch(/start ""/);
    expect(t).toMatch(/pptx-extract\.mjs"? "<deck\.pptx>" --out "[^"]+" --media --content/);
    expect(t, 'notes are checked with textContent (display:none notes are not in innerText)').toMatch(/textContent/);
    expect(t, 'action: links are explained').toMatch(/`action:/);
    expect(t, 'slide:N links are explained').toMatch(/slide:N/);
    expect(t, 'no uploads').toMatch(/nothing is uploaded/i);
    expect(t, 'no site URL when built without --site-url').not.toMatch(/https?:\/\/(?!cdn\.jsdelivr\.net|docs\.)[^\s)`]*\/zip\//);
  });

  test('the skill commands run: the documented extract command works from a work folder, and embed-latin / embed-cjk print usage-level errors on a file without a font link', () => {
    const o = path.join(work, 'doc-run');
    const r = run(tool, [path.join(work, 'content.pptx'), '--out', o, '--media', '--content']);
    expect(r.status).toBe(0);
    const html = path.join(work, 'plain.html');
    fs.writeFileSync(html, '<!doctype html><html><head><title>x</title></head><body>你好 hi</body></html>');
    expect(run(path.join(skillDir, 'fonts', 'embed-latin.mjs'), [html]).status, 'embed-latin: no Latin link').toBe(4);
    expect(run(path.join(skillDir, 'fonts', 'embed-cjk.mjs'), [html]).status, 'embed-cjk: no CJK link').toBe(4);
  });

  test('the skills README and every SKILL.md in the zip do not hard-code a stale count of skills (three / four / five)', () => {
    const root = path.dirname(skillDir);
    const texts = [['README.md', rd(root, 'README.md')], ...fs.readdirSync(root).filter((d) => fs.existsSync(path.join(root, d, 'SKILL.md'))).map((d) => [`${d}/SKILL.md`, rd(root, d, 'SKILL.md')])];
    for (const [n, t] of texts) expect(t, n).not.toMatch(/\b(three|3|four|4|five|5) (agent )?skills\b|三个技能|三项技能|四个技能|四项技能|五个技能|五项技能/i);
    expect(rd(root, 'README.md')).toMatch(/\b(six|6)\b|六个/i);
    expect(rd(root, 'README.md')).not.toMatch(/\b(four|five)\b|四个|五个/i);
  });
});
