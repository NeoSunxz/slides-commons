// slides-commons-deck-to-pptx: the real CLI (kits/convert/tools/deck-export.mjs) run as a child process on small fixture
// decks written at test time (tests/deck-export-fixtures.mjs). The written .pptx / .pdf files are read back with a small zip +
// XML reader. No network, no web fonts. Works on Linux, macOS and Windows (node:path, no shell commands).
//
// The child gets a private TMPDIR/TEMP/TMP so a leaked browser profile ("deck-export-*") is detected, and on Linux
// DECK_EXPORT_NO_SANDBOX=1 (the documented switch) so it also starts in containers where the Chromium sandbox is unavailable.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import os from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { test, expect } from '@playwright/test';
import { ROOT, SITE, makeTempDir, readZip, extractZip } from './helpers.mjs';
import { writeZip } from './pptx-fixture.mjs';
import { A_STRINGS as S, D_LOST, deckA, deckB, deckC, deckD, deckE, deckF, F_TOKENS, deckG, G_BG, deckH, deckJ, J_STACKS, deckK, K_CLIPS, deckL } from './deck-export-fixtures.mjs';

const TOOLS_DIR = path.join(ROOT, 'kits', 'convert', 'tools');
const TOOL_FILES = ['deck-export.mjs', 'deck-export-page.mjs', 'deck-export-pptx.mjs', 'deck-export-pdf.mjs'];
const CLI = path.join(TOOLS_DIR, 'deck-export.mjs');
const SKILL = 'slides-commons-deck-to-pptx';
const SKILLS = 'slides-commons-skills';
const EMU_W = 24384000, EMU_H = 13716000;

const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const nospace = (s) => String(s).normalize('NFKC').replace(/\s+/g, '');
const unxml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, '&');

// ---------------------------------------------------------------------------------------------- running the CLI
let work, tmpRoot, results;
function childEnv() {
  const env = { ...process.env, TMPDIR: tmpRoot, TEMP: tmpRoot, TMP: tmpRoot };
  if (process.platform === 'linux') env.DECK_EXPORT_NO_SANDBOX = '1';
  delete env.DECK_EXPORT_BROWSER; delete env.CHROME_PATH; delete env.CHROME_BIN;
  return env;
}
/** Async run (so several browsers can run side by side). cwd is the repo root so Playwright's Chromium resolves. */
function runCli(args, { cwd = ROOT } = {}) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const p = spawn(process.execPath, [CLI, ...args], { cwd, env: childEnv(), windowsHide: true });
    let stdout = '', stderr = '';
    p.stdout.on('data', (d) => { stdout += d; });
    p.stderr.on('data', (d) => { stderr += d; });
    p.on('close', (status) => {
      let json = null;
      try { json = JSON.parse(stdout); } catch { /* not --json */ }
      resolve({ status, stdout, stderr, json, ms: Date.now() - t0 });
    });
  });
}
const runCliSync = (args, { cwd = ROOT } = {}) => spawnSync(process.execPath, [CLI, ...args], { cwd, env: childEnv(), encoding: 'utf8', timeout: 120_000 });
const why = (r) => `exit ${r.status}\nstdout: ${r.stdout.slice(0, 1500)}\nstderr: ${r.stderr.slice(-1500)}`;

// ---------------------------------------------------------------------------------------------- package reader
function wellFormed(xml, name) {
  const errs = [];
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(xml)) errs.push(`${name}: control character`);
  const s = xml.replace(/^\uFEFF/, '');
  const stack = [];
  let seenRoot = false;
  const re = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>|<(\/?)([A-Za-z_][\w.:-]*)((?:\s+[A-Za-z_][\w.:-]*\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>|<|&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/g;
  let last = 0, m;
  const text = (a, b) => { const t = s.slice(a, b); if (stack.length === 0 && t.trim()) errs.push(`${name}: text outside the root element`); };
  while ((m = re.exec(s))) {
    text(last, m.index);
    last = re.lastIndex;
    if (m[0] === '<') { errs.push(`${name}: malformed tag near "${s.slice(m.index, m.index + 40)}"`); break; }
    if (m[0][0] === '&') { errs.push(`${name}: bad entity near "${s.slice(m.index, m.index + 20)}"`); continue; }
    if (!m[2]) continue;
    if (m[3]) {
      const seen = new Set();
      for (const a of m[3].matchAll(/([A-Za-z_][\w.:-]*)\s*=/g)) { if (seen.has(a[1])) errs.push(`${name}: duplicate attribute ${a[1]} on <${m[2]}>`); seen.add(a[1]); }
    }
    if (m[1]) { if (stack.pop() !== m[2]) { errs.push(`${name}: </${m[2]}> does not match the open tag`); break; } }
    else {
      if (stack.length === 0) { if (seenRoot) errs.push(`${name}: more than one root element`); seenRoot = true; }
      if (!m[4]) stack.push(m[2]);
    }
  }
  text(last, s.length);
  if (stack.length) errs.push(`${name}: unclosed <${stack[stack.length - 1]}>`);
  if (!seenRoot) errs.push(`${name}: no root element`);
  return errs;
}

function readPptx(file) {
  const buf = fs.readFileSync(file);
  const z = readZip(buf);
  const files = new Map(z.entries.filter((e) => !e.isDir).map((e) => [e.name, e.data]));
  const xml = (n) => files.get(n)?.toString('utf8');
  const slideNames = [...files.keys()].filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]));
  const slides = slideNames.map((n) => {
    const x = xml(n);
    const rels = xml(n.replace('slides/', 'slides/_rels/') + '.rels') ?? '';
    return {
      name: n, xml: x, rels,
      texts: [...x.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => unxml(m[1])),
      descrs: [...x.matchAll(/<p:cNvPr [^>]*descr="([^"]*)"/g)].map((m) => unxml(m[1])),
    };
  });
  return { buf, z, files, xml, slides, problems: z.problems };
}
const text = (sl) => nospace(sl.texts.join(''));
const relTargets = (relsXml) => [...relsXml.matchAll(/<Relationship\b([^>]*)\/?>/g)].map((m) => ({
  id: /Id="([^"]*)"/.exec(m[1])?.[1], target: unxml(/Target="([^"]*)"/.exec(m[1])?.[1] ?? ''), external: /TargetMode="External"/.test(m[1]), type: /Type="([^"]*)"/.exec(m[1])?.[1],
}));
const runOf = (xml, str) => (xml.match(/<a:r>[\s\S]*?<\/a:r>/g) ?? []).find((r) => r.includes(`<a:t>${str}`) || nospace(unxml((/<a:t>([^<]*)/.exec(r) ?? [])[1] ?? '')).startsWith(nospace(str)));
const boxOf = (xml, str) => (xml.match(/<p:sp>[\s\S]*?<\/p:sp>/g) ?? []).find((sp) => (sp.match(/<a:t>[^<]*<\/a:t>/g) ?? []).map((t) => unxml(t.slice(5, -6))).join('').trim() === str);
const geom = (sp) => ({ x: Number(/<a:off x="(-?\d+)"/.exec(sp)[1]), y: Number(/<a:off x="-?\d+" y="(-?\d+)"/.exec(sp)[1]), w: Number(/<a:ext cx="(\d+)"/.exec(sp)[1]), h: Number(/<a:ext cx="\d+" cy="(\d+)"/.exec(sp)[1]) });

/** Everything that makes the package self-consistent. Returns a list of problems (empty = fine). */
function packageProblems(pkg, { slides }) {
  const out = [...pkg.problems];
  const { files } = pkg;
  const ct = pkg.xml('[Content_Types].xml');
  if (!ct) return [...out, 'no [Content_Types].xml'];
  const defaults = new Set([...ct.matchAll(/<Default\b[^>]*Extension="([^"]+)"/g)].map((m) => m[1].toLowerCase()));
  const overrides = new Set([...ct.matchAll(/<Override\b[^>]*PartName="([^"]+)"/g)].map((m) => m[1]));
  for (const o of overrides) if (!files.has(o.slice(1))) out.push(`content type override for a missing part ${o}`);
  for (const n of files.keys()) {
    if (n === '[Content_Types].xml') continue;
    const ext = n.endsWith('.rels') ? 'rels' : path.posix.extname(n).slice(1).toLowerCase();
    if (!overrides.has('/' + n) && (!defaults.has(ext) || ext === 'xml')) out.push(`no content type for ${n}`); // a bare application/xml default is not a valid type for a slide, theme, ...
    if (/\.(xml|rels)$/.test(n)) out.push(...wellFormed(files.get(n).toString('utf8'), n));
  }
  for (const n of files.keys()) {
    if (!n.endsWith('.rels')) continue;
    const srcDir = path.posix.dirname(path.posix.dirname(n));
    for (const r of relTargets(files.get(n).toString('utf8'))) {
      if (r.external) continue;
      const t = r.target.startsWith('/') ? r.target.slice(1) : path.posix.normalize(path.posix.join(srcDir === '.' ? '' : srcDir, r.target));
      if (!files.has(t)) out.push(`${n}: ${r.id} -> ${r.target} does not exist`);
    }
  }
  const pres = pkg.xml('ppt/presentation.xml') ?? '';
  const sz = /<p:sldSz cx="(\d+)" cy="(\d+)"/.exec(pres);
  if (!sz || Number(sz[1]) !== EMU_W || Number(sz[2]) !== EMU_H) out.push(`slide size ${sz?.[1]}x${sz?.[2]} is not ${EMU_W}x${EMU_H}`);
  const ids = (pres.match(/<p:sldId\b/g) ?? []).length;
  if (ids !== slides || pkg.slides.length !== slides) out.push(`slides: ${ids} sldId, ${pkg.slides.length} parts, ${slides} expected`);
  for (const n of files.keys()) {
    if (!/^ppt\/(slides|notesSlides)\/[^/]+\.xml$/.test(n)) continue;
    const idList = [...files.get(n).toString('utf8').matchAll(/<p:cNvPr id="(\d+)"/g)].map((m) => m[1]);
    const dup = idList.filter((v, i) => idList.indexOf(v) !== i);
    if (dup.length) out.push(`${n}: duplicate shape ids ${[...new Set(dup)].join(',')}`);
  }
  return out;
}

function imageInfo(buf) {
  if (buf.length > 33 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    if (buf.readUInt32BE(8) !== 13 || buf.toString('latin1', 12, 16) !== 'IHDR') return { error: 'PNG without IHDR first' };
    if ((zlib.crc32(buf.subarray(12, 29)) >>> 0) !== buf.readUInt32BE(29)) return { error: 'PNG IHDR CRC' };
    if (buf.toString('latin1', buf.length - 8, buf.length - 4) !== 'IEND') return { error: 'PNG not ending in IEND' };
    return { type: 'png', w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  }
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    if (buf[buf.length - 2] !== 0xff || buf[buf.length - 1] !== 0xd9) return { error: 'JPEG not ending in EOI' };
    for (let i = 2; i < buf.length - 9;) {
      if (buf[i] !== 0xff) return { error: 'JPEG marker expected' };
      const mk = buf[i + 1];
      if (mk >= 0xc0 && mk <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(mk)) return { type: 'jpeg', h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
      i += 2 + buf.readUInt16BE(i + 2);
    }
    return { error: 'JPEG without SOF' };
  }
  return { error: 'neither PNG nor JPEG' };
}
/** Decode an 8-bit, non-interlaced PNG (RGB or RGBA) to raw pixels. */
function decodePng(buf) {
  if (imageInfo(buf).type !== 'png') throw new Error('not a PNG (a JPEG background cannot be checked pixel by pixel)');
  let off = 8, w = 0, h = 0, depth = 0, ctype = 0, inter = 0;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off), type = buf.toString('latin1', off + 4, off + 8), body = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') { w = body.readUInt32BE(0); h = body.readUInt32BE(4); depth = body[8]; ctype = body[9]; inter = body[12]; }
    else if (type === 'IDAT') idat.push(body);
    off += 12 + len;
  }
  if (depth !== 8 || inter !== 0 || ![2, 6].includes(ctype)) throw new Error(`unsupported PNG (depth ${depth}, colour type ${ctype}, interlace ${inter})`);
  const bpp = ctype === 2 ? 3 : 4;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * bpp;
  const data = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    const src = y * (stride + 1) + 1, dst = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? data[dst + x - bpp] : 0;
      const b = y > 0 ? data[dst - stride + x] : 0;
      const c = x >= bpp && y > 0 ? data[dst - stride + x - bpp] : 0;
      let v = raw[src + x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      data[dst + x] = v & 255;
    }
  }
  return { w, h, bpp, data };
}
/** Pixel rectangles of the text boxes of a slide (EMU -> px at 1 px = 12700 EMU, times the picture scale). */
function textRects(slideXml, scale) {
  return (slideXml.match(/<p:sp>[\s\S]*?<\/p:sp>/g) ?? []).filter((sp) => /txBox="1"/.test(sp) && /<a:t>/.test(sp)).map((sp) => {
    const g = geom(sp);
    return { x0: Math.max(0, Math.round(g.x / 12700 * scale)), y0: Math.max(0, Math.round(g.y / 12700 * scale)), x1: Math.round((g.x + g.w) / 12700 * scale), y1: Math.round((g.y + g.h) / 12700 * scale) };
  });
}
/** Pictures that are the first <p:pic> of a slide (the background / the slide picture), resolved to media bytes. */
function firstPicture(pkg, sl) {
  const emb = /<p:pic>[\s\S]*?r:embed="([^"]+)"/.exec(sl.xml)?.[1];
  const rel = relTargets(sl.rels).find((r) => r.id === emb);
  return rel ? pkg.files.get(path.posix.normalize(path.posix.join('ppt/slides', rel.target))) : null;
}

// ---------------------------------------------------------------------------------------------- PDF reader
function pdfInfo(file) {
  const buf = fs.readFileSync(file);
  const s = buf.toString('latin1');
  const out = { header: s.slice(0, 5), pages: [], uni: new Set(), error: null };
  const objs = new Map([...s.matchAll(/(\d+) 0 obj([\s\S]*?)endobj/g)].map((m) => [m[1], m[2]]));
  const stream = (body) => {
    const m = /stream\r?\n([\s\S]*)\r?\nendstream/.exec(body);
    if (!m) return '';
    try { return zlib.inflateSync(Buffer.from(m[1], 'latin1')).toString('latin1'); } catch { return /FlateDecode/.test(body) ? '' : m[1]; }
  };
  for (const body of objs.values()) {
    if (/\/Type\s*\/Page\b(?!s)/.test(body)) {
      const mb = /\/MediaBox\s*\[\s*([\d.\s-]+)\]/.exec(body)?.[1].trim().split(/\s+/).map(Number);
      const c = /\/Contents\s+(\d+) 0 R/.exec(body)?.[1];
      const content = c ? stream(objs.get(c) ?? '') : '';
      out.pages.push({ w: mb ? mb[2] - mb[0] : 0, h: mb ? mb[3] - mb[1] : 0, hasText: /\bBT\b/.test(content) && /\b(Tj|TJ)\b/.test(content) });
    } else if (/stream/.test(body)) {
      const t = stream(body);
      if (t.includes('begincmap')) {
        for (const m of t.matchAll(/<[0-9A-Fa-f]+>\s*<([0-9A-Fa-f]{4})>/g)) out.uni.add(String.fromCodePoint(parseInt(m[1], 16)));
        for (const m of t.matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]{4})>/g)) {
          const a = parseInt(m[1], 16), b = parseInt(m[2], 16), u = parseInt(m[3], 16);
          for (let k = 0; k <= Math.min(b - a, 400); k++) out.uni.add(String.fromCodePoint(u + k));
        }
      }
    }
  }
  if (!out.pages.length) out.error = 'no /Type /Page objects found';
  return out;
}

// ---------------------------------------------------------------------------------------------- optional XSD checker
function findXsdSetup() {
  const home = os.homedir();
  const py = path.join(home, '.cache', 'sc-py', 'py');
  const checker = path.join(home, '.cache', 'sc-py', 'xsd.py');
  if (!fs.existsSync(py) || !fs.existsSync(checker)) return { skip: `$HOME/.cache/sc-py/{py,xsd.py} not found` };
  const find = (dir, depth) => {
    if (depth > 6) return null;
    let ents; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return null; }
    for (const e of ents) {
      if (!e.isDirectory() || e.name === 'node_modules') continue;
      const p = path.join(dir, e.name);
      if (e.name === 'office' && p.split(path.sep).slice(-3).join('/') === 'pptx/scripts/office') return p;
      const r = find(p, depth + 1);
      if (r) return r;
    }
    return null;
  };
  const schemas = find(path.join(home, '.claude', 'skills'), 0);
  if (!schemas) return { skip: 'no pptx/scripts/office schema folder under ~/.claude/skills' };
  const probe = spawnSync(process.platform === 'win32' ? 'python' : 'python3', ['-c', 'import lxml'], { env: { ...process.env, PYTHONPATH: py } });
  if (probe.status !== 0) return { skip: 'python3 with lxml not available' };
  return { py, checker, schemas };
}

// ---------------------------------------------------------------------------------------------- the runs
test.describe('deck-export CLI', () => {
  test.describe.configure({ mode: 'serial' });
  const decks = {};
  const hashes = {};
  const out = (n) => path.join(work, n);

  test.beforeAll(async () => {
    test.setTimeout(300_000);
    work = makeTempDir('sc-deckexp-');
    tmpRoot = path.join(work, 'tmp');
    fs.mkdirSync(tmpRoot);
    const write = (n, html) => { const p = path.join(work, n); fs.writeFileSync(p, html); decks[n] = p; hashes[n] = sha(p); return p; };
    write('a.html', deckA()); write('b.html', deckB()); write('b2.html', deckB({ honourReduced: false }));
    write('c.html', deckC()); write('d.html', deckD());
    fs.mkdirSync(path.join(work, 'my decks'));
    const eDeck = path.join(work, 'my decks', 'deck \u00e9 \u6d4b\u8bd5.html');
    fs.writeFileSync(eDeck, deckE()); decks.e = eDeck; hashes.e = sha(eDeck);
    write('f.html', deckF()); write('g.html', deckG()); write('h.html', deckH()); write('j.html', deckJ()); write('k.html', deckK()); write('l.html', deckL());
    write('empty.html', '<!doctype html><html><body><h1>Not a deck</h1><p>one page</p></body></html>');
    const jobs = {
      aHybrid: ['a.html', '--mode', 'hybrid', '--out', out('a-hybrid.pptx'), '--pdf', out('a.pdf'), '--json'],
      aHybrid2: ['a.html', '--mode', 'hybrid', '--out', out('a-hybrid-2.pptx'), '--json'],
      aDefault: ['a.html', '--out', out('a-default.pptx'), '--json'],
      aEditable: ['a.html', '--mode', 'editable', '--out', out('a-editable.pptx'), '--json'],
      aImage: ['a.html', '--mode', 'image', '--scale', '1', '--out', out('a-image.pptx'), '--json'],
      b: ['b.html', '--out', out('b.pptx'), '--json'],
      b2: ['b2.html', '--out', out('b2.pptx'), '--json'],
      cSome: ['c.html', '--slides', '1,3', '--out', out('c-some.pptx'), '--pdf', out('c-some.pdf'), '--json'],
      cPdfOnly: ['c.html', '--no-pptx', '--pdf', out('c-only.pdf'), '--json'],
      cRange: ['c.html', '--slides', '9', '--out', out('c-range.pptx'), '--json'],
      d: ['d.html', '--out', out('d.pptx'), '--json'],
      e: ['@e', '--out', path.join(work, 'out dir', 'sub', 'e out.pptx'), '--json'],
      g1: ['g.html', '--mode', 'hybrid', '--scale', '1', '--out', out('g1.pptx'), '--json'],
      g2: ['g.html', '--mode', 'hybrid', '--scale', '1', '--out', out('g2.pptx'), '--json'],
      g3: ['g.html', '--mode', 'hybrid', '--scale', '1', '--out', out('g3.pptx'), '--json'],
      g4: ['g.html', '--mode', 'hybrid', '--scale', '1', '--out', out('g4.pptx'), '--json'],
      g5: ['g.html', '--mode', 'hybrid', '--scale', '1', '--out', out('g5.pptx'), '--json'],
      gImage: ['g.html', '--mode', 'image', '--scale', '1', '--out', out('g-image.pptx'), '--json'],
      h: ['h.html', '--mode', 'hybrid', '--out', out('h.pptx'), '--json'],
      j: ['j.html', '--out', out('j.pptx'), '--json'],
      k: ['k.html', '--out', out('k.pptx'), '--json'],
      l: ['l.html', '--out', out('l.pptx'), '--json'],
      f: ['f.html', '--out', out('f.pptx'), '--json'],
      empty: ['empty.html', '--out', out('empty.pptx'), '--json'],
    };
    for (const k of Object.keys(jobs)) jobs[k] = jobs[k].map((a, i) => (i === 0 ? decks[a === '@e' ? 'e' : a] : a));
    results = {};
    const names = Object.keys(jobs);
    const next = () => names.shift();
    await Promise.all(Array.from({ length: 4 }, async () => { for (let k = next(); k; k = next()) results[k] = await runCli(jobs[k]); }));
  });
  test.afterAll(() => { if (work) fs.rmSync(work, { recursive: true, force: true }); });

  test('deck A (class-based) exits 0 with --json on stdout, 4 slides, no console errors, no check failures', () => {
    for (const k of ['aHybrid', 'aHybrid2', 'aDefault', 'aEditable', 'aImage']) {
      const r = results[k];
      expect(r.status, `${k}: ${why(r)}`).toBe(0);
      expect(r.json, `${k}: stdout must be the JSON summary only`).toBeTruthy();
      expect(r.json.slides).toBe(4);
      expect(r.json.paging).toBe('class');
      expect(r.json.size).toMatchObject({ w: 1920, h: 1080 });
      expect(r.json.consoleErrors).toEqual([]);
      expect(r.json.pptx.errors).toEqual([]);
      expect(r.json.textCheck.lost).toBe(0);
    }
    console.log(`deck-export runtimes (ms): ${Object.entries(results).map(([k, v]) => `${k}=${v.ms}`).join(' ')}`);
  });

  test('hybrid: package is self-consistent, 4 slides of 24384000x13716000 EMU, every rel target exists, XML well-formed, ids unique', () => {
    const pkg = readPptx(out('a-hybrid.pptx'));
    expect(packageProblems(pkg, { slides: 4 })).toEqual([]);
    expect(pkg.slides).toHaveLength(4);
    expect(pkg.xml('docProps/app.xml')).toBeTruthy();
  });

  test('the package checker itself bites: a missing image, a duplicate shape id, broken XML, a missing content type and a bad PNG are all reported', () => {
    const good = readPptx(out('a-hybrid.pptx'));
    const variant = (fn) => {
      const files = new Map(good.files);
      fn(files);
      const f = path.join(work, 'mutant.pptx');
      fs.writeFileSync(f, writeZip([...files]));
      return packageProblems(readPptx(f), { slides: 4 }).join('\n');
    };
    expect(variant(() => {})).toBe('');
    expect(variant((f) => f.delete('ppt/media/image1.png'))).toMatch(/does not exist/);
    expect(variant((f) => f.set('ppt/slides/slide1.xml', Buffer.from(f.get('ppt/slides/slide1.xml').toString('utf8').replace('<p:cNvPr id="3"', '<p:cNvPr id="2"'))))).toMatch(/duplicate shape ids/);
    expect(variant((f) => f.set('ppt/slides/slide2.xml', Buffer.from(f.get('ppt/slides/slide2.xml').toString('utf8').replace('</p:spTree>', ''))))).toMatch(/does not match|unclosed/);
    expect(variant((f) => f.set('ppt/slides/slide2.xml', Buffer.from(f.get('ppt/slides/slide2.xml').toString('utf8').replace('<a:t>BulletOne', '<a:t>Bullet & One'))))).toMatch(/bad entity/);
    expect(variant((f) => f.set('[Content_Types].xml', Buffer.from(f.get('[Content_Types].xml').toString('utf8').replace(/<Override PartName="\/ppt\/slides\/slide3.xml"[^>]*>/, ''))))).toMatch(/no content type for ppt\/slides\/slide3.xml/);
    const png = good.files.get('ppt/media/image1.png');
    expect(imageInfo(png).error).toBeUndefined();
    const bad = Buffer.from(png); bad[20] ^= 0xff;
    expect(imageInfo(bad).error).toMatch(/CRC/);
    expect(imageInfo(png.subarray(0, png.length - 20)).error).toMatch(/IEND/);
  });

  test('hybrid: every visible string is native text; chart labels are reported as picture text; formatting runs survive', () => {
    const pkg = readPptx(out('a-hybrid.pptx'));
    const [s1, s2, s3, s4] = pkg.slides;
    for (const str of [S.title, S.titleCjk, S.bold, S.italic, S.colour, S.sep, S.sepB, '·', 'plain tail.']) expect(text(s1), `slide 1 has "${str}"`).toContain(nospace(str));
    for (const str of [...S.bullets, ...S.numbered, S.link, S.badLink, 'Lists']) expect(text(s2), `slide 2 has "${str}"`).toContain(nospace(str));
    for (const str of [S.tableHead, S.tableLeft, ...S.tableCells, 'HeadThree']) expect(text(s3), `slide 3 has "${str}"`).toContain(nospace(str));
    for (const str of [S.chartTitle, S.ghost, 'Chart']) expect(text(s4), `slide 4 has "${str}"`).toContain(nospace(str));
    // SVG text is a picture by design: it is not lost, it is reported
    for (const l of [...S.chartLabels, ...S.svgLines]) expect(text(s4), 'a plain svg label is text').toContain(l);
    for (const l of S.svgKept) expect(text(s4), 'a rotated or covered svg label stays in the picture').not.toContain(l);
    expect(results.aHybrid.json.textLeftInPicture.byReason).toEqual({ svg: S.svgKept.join('').length });
    // runs
    expect(runOf(s1.xml, S.bold), 'bold run').toMatch(/<a:rPr[^>]* b="1"/);
    expect(runOf(s1.xml, S.italic), 'italic run').toMatch(/<a:rPr[^>]* i="1"/);
    expect(runOf(s1.xml, S.colour), 'colour run').toContain('<a:srgbClr val="C00000"/>');
    expect(runOf(s1.xml, 'plain tail.'), 'plain run is not bold or italic').not.toMatch(/<a:rPr[^>]* (b|i)="1"/);
    expect(runOf(s1.xml, S.titleCjk), 'CJK run language').toMatch(/<a:rPr lang="zh-CN"/);
    expect(runOf(s1.xml, 'Quarterly'), 'Latin run language').toMatch(/<a:rPr lang="en-US"/);
    expect(runOf(s1.xml, S.titleCjk), 'CJK run has an east-asian font').toMatch(/<a:ea typeface="[^"]+"/);
  });

  test('hybrid: bullets, numbered list starting at 3, no buSzPct of 100000, the middle dot keeps its margins', () => {
    const pkg = readPptx(out('a-hybrid.pptx'));
    const [s1, s2] = pkg.slides;
    for (const b of S.bullets) expect(boxOf(s2.xml, b), `bullet box ${b}`).toMatch(/<a:buChar char="[^"]+"\/>/);
    const starts = S.numbered.map((n) => /<a:buAutoNum type="[^"]+" startAt="(\d+)"\/>/.exec(boxOf(s2.xml, n) ?? '')?.[1]);
    expect(starts, 'numbered list: 3, 4, 5').toEqual(['3', '4', '5']);
    for (const sl of pkg.slides) expect(sl.xml, `${sl.name}: a bullet size of 100% is redundant`).not.toMatch(/<a:buSzPct val="100000"\/>/);
    const a = geom(boxOf(s1.xml, S.sep)), dot = geom(boxOf(s1.xml, '·')), b = geom(boxOf(s1.xml, S.sepB));
    const MARGIN = 20 * 12700; // CSS has 28px each side
    expect(dot.x - (a.x + a.w), 'gap Alpha -> dot').toBeGreaterThanOrEqual(MARGIN);
    expect(b.x - (dot.x + dot.w), 'gap dot -> Beta').toBeGreaterThanOrEqual(MARGIN);
    expect(Math.abs(a.y - b.y)).toBeLessThan(12700 * 4);
  });

  test('hybrid: http link is a real hyperlink, the javascript: link is text only, and no part mentions javascript:', () => {
    const pkg = readPptx(out('a-hybrid.pptx'));
    const s2 = pkg.slides[1];
    const rels = relTargets(s2.rels).filter((r) => r.type?.endsWith('/hyperlink'));
    expect(rels.map((r) => r.target)).toEqual([S.linkHref]);
    expect(rels[0].external).toBe(true);
    const good = runOf(s2.xml, S.link);
    expect(good, 'good link run').toContain(`<a:hlinkClick r:id="${rels[0].id}"`);
    expect(runOf(s2.xml, S.badLink), 'bad link run').not.toContain('hlinkClick');
    for (const [n, d] of pkg.files) if (/\.(xml|rels)$/.test(n)) expect(d.toString('utf8').toLowerCase(), n).not.toContain('javascript:');
    expect(results.aHybrid.json.counts.links).toBe(1);
  });

  test('clip-path: a shape that cuts nothing leaves text and tables native; a shape that cuts the text, or path(), keeps it in the picture', () => {
    const r = results.k;
    expect(r.status, why(r)).toBe(0);
    const [native, cut, table] = readPptx(out('k.pptx')).slides;
    for (const [t, clip] of K_CLIPS.native) expect(text(native), `${clip} cuts nothing`).toContain(t);
    for (const [t, clip] of K_CLIPS.picture) expect(text(cut), `${clip} stays in the picture`).not.toContain(t);
    expect(Object.keys(r.json.textLeftInPicture.byReason)).toEqual(['clip-path']);
    expect(table.xml).toContain('<a:tbl>');
    expect(text(table)).toBe('KCellOneKCellTwoKCellThreeKCellFour');
  });

  test('hybrid: merged table keeps gridSpan / hMerge / rowSpan / vMerge in the right cells', () => {
    const s3 = readPptx(out('a-hybrid.pptx')).slides[2];
    const tbl = /<a:tbl>[\s\S]*<\/a:tbl>/.exec(s3.xml)[0];
    const rows = tbl.match(/<a:tr\b[\s\S]*?<\/a:tr>/g).map((r) => r.match(/<a:tc\b[^>]*>/g));
    expect(rows).toHaveLength(3);
    expect(rows.map((r) => r.length), 'a cell element for every grid column in every row').toEqual([3, 3, 3]);
    expect(rows[0][0]).toContain('gridSpan="2"');
    expect(rows[0][1]).toContain('hMerge="1"');
    expect(rows[1][0]).toContain('rowSpan="2"');
    expect(rows[2][0]).toContain('vMerge="1"');
    const gridCols = (tbl.match(/<a:gridCol\b/g) ?? []).length;
    expect(gridCols).toBe(3);
  });

  test('notes: slide 1 and slide 4 carry their <aside class="notes">, the others have no notes slide', () => {
    const pkg = readPptx(out('a-hybrid.pptx'));
    const notesOf = (sl) => {
      const rel = relTargets(sl.rels).find((r) => r.type?.endsWith('/notesSlide'));
      return rel ? unxml([...pkg.files.get(path.posix.normalize(path.posix.join('ppt/slides', rel.target))).toString('utf8').matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]).join(' ')) : null;
    };
    expect(notesOf(pkg.slides[0])).toContain(S.notes1);
    expect(notesOf(pkg.slides[3])).toContain(S.notes3);
    expect(notesOf(pkg.slides[1])).toBeNull();
    expect(notesOf(pkg.slides[2])).toBeNull();
    expect(results.aHybrid.json.counts.notesSlides).toBe(2);
    for (const sl of pkg.slides) for (const str of [S.notes1, S.notes3]) expect(text(sl), 'notes text must not leak onto a slide').not.toContain(nospace(str));
  });

  test('faded decoration: the ghost text keeps its 15% opacity (a:alpha around 15000) in hybrid and editable, never forced to 100%', () => {
    for (const f of ['a-hybrid.pptx', 'a-editable.pptx']) {
      const s4 = readPptx(out(f)).slides[3];
      const run = runOf(s4.xml, S.ghost);
      expect(run, `${f}: ghost run`).toBeTruthy();
      const alphas = [...run.matchAll(/<a:alpha val="(\d+)"\/>/g)].map((m) => Number(m[1]));
      expect(alphas.length, `${f}: a:alpha on the ghost run`).toBeGreaterThan(0);
      for (const a of alphas) { expect(a).toBeGreaterThan(13000); expect(a).toBeLessThan(17000); }
      // the neighbouring caption is opaque
      expect(runOf(s4.xml, S.chartTitle)).not.toContain('<a:alpha');
    }
    expect(results.aHybrid.json.textCheck.perSlide[3].revealed, 'faded design is not "revealed"').toEqual([]);
  });

  test('hybrid: slide pictures are valid PNG/JPEG with a 16:9 size and sit under the text (first element)', () => {
    const pkg = readPptx(out('a-hybrid.pptx'));
    for (const sl of pkg.slides) {
      const info = imageInfo(firstPicture(pkg, sl));
      expect(info.error, `${sl.name}: ${info.error}`).toBeUndefined();
      expect(info.w / info.h).toBeCloseTo(16 / 9, 2);
      expect(info.w, 'default --scale 2').toBe(3840);
      const spTree = sl.xml.slice(sl.xml.indexOf('</p:grpSpPr>') + 12);
      expect(spTree.startsWith('<p:pic>'), `${sl.name}: the picture comes first (bottom of the z-order)`).toBe(true);
      expect(sl.xml).toContain(`<a:ext cx="${EMU_W}" cy="${EMU_H}"/>`);
    }
    for (const [n, d] of pkg.files) if (n.startsWith('ppt/media/')) expect(imageInfo(d).error, n).toBeUndefined();
  });

  test('image mode: one full-slide picture per slide, no text boxes, every string (also SVG labels and CJK) in the alt text; --scale 1 gives 1920x1080', () => {
    const pkg = readPptx(out('a-image.pptx'));
    expect(packageProblems(pkg, { slides: 4 })).toEqual([]);
    const strings = [
      [S.title, S.titleCjk, S.bold, S.italic, S.colour, S.sep, S.sepB, '·'],
      [...S.bullets, ...S.numbered, S.link, S.badLink],
      [S.tableHead, S.tableLeft, ...S.tableCells],
      [S.chartTitle, S.ghost, ...S.chartLabels, ...S.svgLines, ...S.svgKept],
    ];
    pkg.slides.forEach((sl, i) => {
      expect(sl.texts, `${sl.name}: image mode has no text boxes`).toEqual([]);
      expect((sl.xml.match(/<p:pic>/g) ?? []).length).toBe(1);
      const alt = nospace(sl.descrs.join(''));
      for (const str of strings[i]) expect(alt, `slide ${i + 1} alt text has "${str}"`).toContain(nospace(str));
      const info = imageInfo(firstPicture(pkg, sl));
      expect(info.error).toBeUndefined();
      expect([info.w, info.h]).toEqual([1920, 1080]);
    });
    expect(pkg.slides[0].xml).not.toContain('<p:sp>');
    // notes still travel with the slide
    expect([...pkg.files.keys()].filter((n) => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(n))).toHaveLength(2);
    expect(results.aImage.json.counts).toMatchObject({ textBoxes: 0, pictures: 4, notesSlides: 2 });
  });

  test('editable mode: native text and table, simple boxes as shapes, the SVG chart as a picture; package consistent', () => {
    const pkg = readPptx(out('a-editable.pptx'));
    expect(packageProblems(pkg, { slides: 4 })).toEqual([]);
    const [s1, s2, s3, s4] = pkg.slides;
    for (const str of [S.title, S.titleCjk, S.bold, S.sep, S.sepB]) expect(text(s1)).toContain(nospace(str));
    for (const str of [...S.bullets, ...S.numbered]) expect(text(s2)).toContain(nospace(str));
    for (const str of [S.tableHead, ...S.tableCells]) expect(text(s3)).toContain(nospace(str));
    expect(text(s4)).toContain(S.chartTitle);
    expect(s3.xml).toContain('<a:tbl>');
    expect(s4.xml, 'chart is a picture').toContain('<p:pic>');
    for (const l of [...S.chartLabels, ...S.svgLines]) expect(text(s4)).toContain(l);
    for (const l of S.svgKept) expect(text(s4)).not.toContain(l);
    const c = results.aEditable.json.counts;
    expect(c.shapes, 'solid slide backgrounds / table cells as shapes').toBeGreaterThan(0);
    expect(c.tables).toBe(1);
    expect(results.aEditable.json.warnings.join('\n')).toMatch(/captured as a picture: svg/);
    for (const sl of pkg.slides) expect(sl.xml).not.toMatch(/<a:buSzPct val="100000"\/>/);
    const info = imageInfo(firstPicture(pkg, s4));
    expect(info.error).toBeUndefined();
  });

  test('editable is the default mode: the same bytes as --mode editable', () => {
    expect(results.aDefault.json.mode).toBe('editable');
    expect(fs.readFileSync(out('a-default.pptx')).equals(fs.readFileSync(out('a-editable.pptx')))).toBe(true);
  });

  test('svg labels: placed where the browser draws them, with size, colour and weight, one box per line', () => {
    const s4 = readPptx(out('a-editable.pptx')).slides[3];
    const boxPx = (l) => Object.fromEntries(Object.entries(geom(boxOf(s4.xml, l))).map(([k, v]) => [k, v / 12700]));
    const [jan, feb, mar] = S.chartLabels.map((l) => boxPx(l));
    const mid = (g) => g.x + g.w / 2;
    expect(Math.abs(mid(feb) - mid(jan) - 250), 'centred on x=150 and x=400').toBeLessThan(1.5);
    expect(Math.abs(mid(mar) - mid(feb) - 250)).toBeLessThan(1.5);
    expect(Math.abs(jan.y - feb.y)).toBeLessThan(0.5);
    const [one, two] = S.svgLines.map((l) => boxPx(l));
    expect(Math.abs(two.y - one.y - 40), '80 units apart, scaled by 0.5').toBeLessThan(1.5);
    const run = runOf(s4.xml, S.svgLines[0]);
    expect(run, '60 units scaled by 0.5').toMatch(/<a:rPr[^>]* sz="3000"/);
    expect(run).toContain('<a:srgbClr val="A04020"/>');
    expect(run).not.toMatch(/ b="1"/);
    expect(runOf(s4.xml, S.svgLines[1])).toMatch(/<a:rPr[^>]* b="1"/);
  });

  test('editable mode keeps decoration that is not inside the box of its element: page background, border arrows, wrapped highlights, pseudo-elements, outlined text', () => {
    const r = results.l;
    expect(r.status, why(r)).toBe(0);
    const pkg = readPptx(out('l.pptx'));
    expect(packageProblems(pkg, { slides: 2 })).toEqual([]);
    const s1 = pkg.slides[0];
    const pics = (s1.xml.match(/<p:pic>[\s\S]*?<\/p:pic>/g) ?? []).map((p) => Object.fromEntries(Object.entries(geom(p)).map(([k, v]) => [k, v / 12700])));
    const covers = (l, t, w, h) => pics.slice(1).some((p) => p.x <= l + 1 && p.y <= t + 1 && p.x + p.w >= l + w - 1 && p.y + p.h >= t + h - 1 && p.w < 1000);
    expect(pics[0], 'the gradient behind the slide is the first picture').toMatchObject({ x: 0, y: 0, w: 1920, h: 1080 });
    expect(covers(200, 300, 30, 40), 'arrow drawn with borders').toBe(true);
    expect(covers(585, 285, 30, 215), 'stem and dot of a zero-width element').toBe(true);
    const warn = r.json.warnings.join('\n');
    expect(warn).toMatch(/page background behind the slide/);
    expect(warn).toMatch(/shape drawn with borders/);
    expect(warn).toMatch(/highlight over several lines/);
    expect(r.json.textLeftInPicture.byReason, 'outlined text with a transparent fill is kept, as a picture').toEqual({ 'text stroke': 3 });
    // room for the inline mark at the start of the line
    expect(boxOf(s1.xml, 'LeadText stands behind an inline mark and wraps to a second line here')).toMatch(/<a:pPr[^>]* indent="6\d{5}"/);
    // the drop cap stays part of its word, and the second column is a text box of its own, beside the first
    const cols = (s1.xml.match(/<p:sp>[\s\S]*?<\/p:sp>/g) ?? []).filter((sp) => /Dropped|the end\./.test(sp));
    expect(cols).toHaveLength(2);
    expect(cols[0]).toContain('Dropped capital');
    expect(geom(cols[1]).x - geom(cols[0]).x).toBeGreaterThan(400 * 12700);
  });

  test('a number that counts up is exported with its final value; table cells keep the visual order and an inset ring', () => {
    const s2 = readPptx(out('l.pptx')).slides[1];
    expect(text(s2)).toContain('847');
    const fig = geom(boxOf(s2.xml, '8unit'));
    expect(Math.abs(fig.x / 12700 - 300), 'a big figure with a small unit is not a drop cap: the box starts at the figure').toBeLessThan(1.5);
    expect(s2.xml.indexOf('SmallAbove')).toBeGreaterThan(0);
    expect(s2.xml.indexOf('SmallAbove')).toBeLessThan(s2.xml.indexOf('BigBelow'));
    const ring = (s2.xml.match(/<a:tc>[\s\S]*?<\/a:tc>/g) ?? []).find((c) => c.includes('RingCell'));
    expect((ring.match(/<a:ln[LRTB] w="50800">\s*<a:solidFill><a:srgbClr val="CC0000"/g) ?? []).length).toBe(4);
  });

  test('deck B (opacity-0 [data-anim] revealed by staggered timers): complete both with and without prefers-reduced-motion support', () => {
    for (const k of ['b', 'b2']) {
      const r = results[k];
      expect(r.status, `${k}: ${why(r)}`).toBe(0);
      expect(r.json.slides).toBe(2);
      expect(r.json.textCheck.lost).toBe(0);
      const pkg = readPptx(out(`${k}.pptx`));
      expect(packageProblems(pkg, { slides: 2 })).toEqual([]);
      for (const n of [1, 2]) {
        const want = [`AnimTitle${n === 1 ? 'One' : 'Two'}`, ...[1, 2, 3, 4].map((i) => `Anim${n}Item${i}`)];
        for (const str of want) expect(text(pkg.slides[n - 1]), `${k}: slide ${n} has ${str}`).toContain(str);
        // revealed text is exported opaque
        expect(pkg.slides[n - 1].xml, `${k}: no leftover transparency on revealed text`).not.toMatch(/<a:alpha val="0"\/>/);
      }
      for (const [i, p] of r.json.textCheck.perSlide.entries()) expect(p.inTextBoxes, `${k}: slide ${i + 1} text boxes`).toBe(p.expected);
    }
  });

  test('deck C (scroll-snap / geometry): paging detected, --slides 1,3 exports exactly those, the PDF has the same two pages', () => {
    const r = results.cSome;
    expect(r.status, why(r)).toBe(0);
    expect(r.json.paging).toBe('geometry');
    expect(r.json.slides).toBe(2);
    expect(r.json.totalSlides).toBe(3);
    const pkg = readPptx(out('c-some.pptx'));
    expect(packageProblems(pkg, { slides: 2 })).toEqual([]);
    expect(text(pkg.slides[0])).toContain('SnapSlide1');
    expect(text(pkg.slides[0])).toContain('SnapBody1');
    expect(text(pkg.slides[1])).toContain('SnapSlide3');
    for (const sl of pkg.slides) expect(text(sl)).not.toContain('SnapSlide2');
    const pdf = pdfInfo(out('c-some.pdf'));
    expect(pdf.error).toBeNull();
    expect(pdf.pages, 'PDF pages for --slides 1,3').toHaveLength(2);
  });

  test('--pdf: one page per slide, 16:9, vector text that can be extracted; --no-pptx writes only the PDF', () => {
    const pdf = pdfInfo(out('a.pdf'));
    expect(pdf.error).toBeNull();
    expect(pdf.header).toBe('%PDF-');
    expect(pdf.pages).toHaveLength(4);
    for (const [i, p] of pdf.pages.entries()) {
      expect(p.w / p.h, `page ${i + 1} ratio`).toBeCloseTo(16 / 9, 2);
      expect(p.hasText, `page ${i + 1} has text operators`).toBe(true);
    }
    const uniText = (s) => Array.from(nospace(s)).filter((ch) => !pdf.uni.has(ch));
    expect(uniText(S.bold + S.italic + S.titleCjk + S.link + S.tableHead + S.chartLabels.join('')), 'characters not in any ToUnicode map (text would not be extractable)').toEqual([]);
    expect(results.aHybrid.json.pdf).toMatchObject({ pages: 4, vectorPages: 4, picturePages: 0, textPages: 4 });
    const only = results.cPdfOnly;
    expect(only.status, why(only)).toBe(0);
    expect(only.json.pptx).toBeNull();
    expect(only.json.pdf.pages).toBe(3);
    expect(pdfInfo(out('c-only.pdf')).pages).toHaveLength(3);
    expect(fs.readdirSync(work).filter((n) => /\.pptx$/.test(n) && n.startsWith('c-only'))).toEqual([]);
  });

  test('deck D (text runs off the slide): exit 1, the lost text is named in --json, the deck is not called complete', () => {
    const r = results.d;
    expect(r.status, why(r)).toBe(1);
    expect(r.json, 'the JSON summary is still printed').toBeTruthy();
    expect(r.json.exit).toBe(1);
    const p = r.json.textCheck.perSlide[0];
    expect(p.hiddenSignificant).toBe(true);
    expect(JSON.stringify(p.hiddenDetail)).toContain(D_LOST);
    expect(r.json.textCheck.lost, 'counted as lost').toBeGreaterThan(0);
    // the file is still written and still a valid package (exit 1 is about content, not structure)
    const pkg = readPptx(out('d.pptx'));
    expect(packageProblems(pkg, { slides: 1 })).toEqual([]);
    expect(text(pkg.slides[0])).toContain('VisibleLine6');
    expect(text(pkg.slides[0])).not.toContain(D_LOST);
  });

  test('deck E: a web font that did not load is written under the declared family (webFont false), the warning names the slide; names with spaces and CJK and a new output folder work', () => {
    const r = results.e;
    expect(r.status, why(r)).toBe(0);
    const pkg = readPptx(path.join(work, 'out dir', 'sub', 'e out.pptx'));
    expect(packageProblems(pkg, { slides: 1 })).toEqual([]);
    expect(text(pkg.slides[0])).toContain(nospace('FontFallbackTitle 字体回退'));
    expect(text(pkg.slides[0])).toContain(nospace('FontFallbackBody 正文'));
    const ghost = r.json.fonts.find((f) => f.family === 'Ghost Font');
    expect(ghost, `fonts: ${JSON.stringify(r.json.fonts)}`).toBeTruthy();
    expect(ghost.webFont, 'a face that did not load is not a web font').toBe(false);
    expect(r.json.fonts.every((f) => !f.webFont)).toBe(true);
    expect(JSON.stringify(r.json.fonts), 'the local fallback face is not what the .pptx names').not.toMatch(/"family":\s*"(DejaVu|Noto Sans CJK)/);
    const body = runOf(pkg.slides[0].xml, 'FontFallbackBody');
    expect(body, 'Latin run').toContain('<a:latin typeface="Ghost Font"/>');
    // Whether the CJK words get a run of their own depends on the machine's fallback fonts (a run is split where a gap needs
    // letter-spacing), so look at every run that contains CJK text instead of one that starts with it.
    const cjkRuns = (pkg.slides[0].xml.match(/<a:r>[\s\S]*?<\/a:r>/g) ?? []).filter((r) => /<a:t>[^<]*[\u4e00-\u9fff]/.test(r));
    expect(cjkRuns.length, 'runs with CJK text').toBeGreaterThan(0);
    for (const run of cjkRuns) expect(run, 'CJK text takes the first CJK family of the stack').toContain('<a:ea typeface="Noto Sans SC"/>');
    const warn = r.json.warnings.find((w) => /web font "Ghost Font" did not load here/.test(w));
    expect(warn, `warnings: ${r.json.warnings.join(' / ')}`).toBeTruthy();
    expect(warn).toMatch(/^slide 1:/);
    expect(r.json.consoleErrors).toEqual([]);
  });

  test('font rule: first concrete family of the declared stack; system-ui -> Segoe UI, sans-serif -> Arial, serif -> Times New Roman, monospace -> Courier New', () => {
    const r = results.j;
    expect(r.status, why(r)).toBe(0);
    const pkg = readPptx(out('j.pptx'));
    expect(pkg.slides).toHaveLength(J_STACKS.length);
    J_STACKS.forEach(([tok, stack, want], i) => {
      const run = runOf(pkg.slides[i].xml, tok);
      expect(run, `${stack}: run`).toContain(`<a:latin typeface="${want}"/>`);
    });
    expect(r.json.fonts.every((f) => !f.webFont)).toBe(true);
  });

  test('deck F (scroll-snap deck that drifts to the next slide while settling): every slide exactly once and in order, no two neighbours alike', () => {
    const r = results.f;
    expect(r.status, why(r)).toBe(0);
    expect(r.json.paging).toBe('geometry');
    expect(r.json.slides).toBe(F_TOKENS.length);
    const pkg = readPptx(out('f.pptx'));
    expect(packageProblems(pkg, { slides: F_TOKENS.length })).toEqual([]);
    const all = pkg.slides.map(text);
    F_TOKENS.forEach((t, i) => {
      expect(all.map((x, k) => (x.includes(t) ? k : -1)).filter((k) => k >= 0), `"${t}" appears on exactly slide ${i + 1}`).toEqual([i]);
      expect((all.join('|').match(new RegExp(t, 'g')) ?? []).length, `"${t}" occurs once in the whole deck`).toBe(1);
    });
    for (let i = 1; i < all.length; i++) expect(all[i], `slides ${i} and ${i + 1} must not be identical`).not.toBe(all[i - 1]);
  });

  test('exit 6: a browser that cannot start for a missing system library; --json gives reason missing-system-library and the library name (stub browser, POSIX)', () => {
    test.skip(process.platform === 'win32', 'needs a POSIX stub executable');
    const stub = path.join(work, 'fake-nolib');
    fs.writeFileSync(stub, `#!${process.execPath}\nconsole.error('${stub}: error while loading shared libraries: libnspr4.so: cannot open shared object file: No such file or directory');\nprocess.exit(127);\n`, { mode: 0o755 });
    const args = [decks['a.html'], '--out', out('nolib.pptx'), '--browser', stub];
    const r = runCliSync(args);
    expect(r.status, `${r.stdout}${r.stderr}`).toBe(6);
    expect(r.stderr).toContain('libnspr4.so');
    expect(r.stderr).toMatch(/system library is missing/);
    expect(r.stderr).toMatch(/Nothing was installed/);
    const j = runCliSync([...args, '--json']);
    expect(j.status).toBe(6);
    const o = JSON.parse(j.stdout);
    expect(o).toMatchObject({ reason: 'missing-system-library', exit: 6, library: 'libnspr4.so' });
    expect(typeof o.error).toBe('string');
    expect(fs.existsSync(out('nolib.pptx'))).toBe(false);
    expect(fs.readdirSync(tmpRoot).filter((n) => n.startsWith('deck-export-'))).toEqual([]);
  });

  test('--json failures carry reason and exit: usage, no-browser, output-exists, browser-or-deck', () => {
    const cases = [
      [[path.join(work, 'missing-deck.html'), '--json'], 2, 'usage'],
      [[decks['a.html'], '--out', out('jf.pptx'), '--browser', path.join(work, 'none'), '--json'], 3, 'no-browser'],
    ];
    for (const [args, code, reason] of cases) {
      const r = runCliSync(args);
      expect(r.status, `${r.stdout}${r.stderr}`).toBe(code);
      expect(JSON.parse(r.stdout)).toMatchObject({ reason, exit: code });
    }
    fs.writeFileSync(out('jf.pptx'), 'x');
    const r5 = runCliSync([decks['a.html'], '--out', out('jf.pptx'), '--json']);
    expect(r5.status).toBe(5);
    expect(JSON.parse(r5.stdout)).toMatchObject({ reason: 'output-exists', exit: 5 });
    const e4 = results.empty;
    expect(e4.status).toBe(4);
    expect(e4.json).toMatchObject({ reason: 'browser-or-deck', exit: 4 });
  });

  test('a usage error found while parsing the options (bad --mode, unknown option) also prints the JSON failure object with --json', () => {
    for (const bad of [['--mode', 'bogus'], ['--no-such-option']]) {
      const r = runCliSync([decks['a.html'], ...bad, '--json']);
      expect(r.status).toBe(2);
      expect(JSON.parse(r.stdout)).toMatchObject({ reason: 'usage', exit: 2 });
    }
  });

  test('--help prints the usage with every exit code 0 to 6 and exits 0', () => {
    for (const flag of ['--help', '-h']) {
      const r = runCliSync([flag]);
      expect(r.status, r.stderr).toBe(0);
      expect(r.stdout).toMatch(/usage: node deck-export\.mjs/);
      const codes = r.stdout.slice(r.stdout.indexOf('Exit codes'));
      for (const c of ['0', '1', '2', '3', '4', '5', '6']) expect(codes, `exit code ${c} listed`).toMatch(new RegExp(`(^|[\\s|])${c}\\s`));
      expect(codes).toMatch(/system library/);
      for (const opt of ['--out', '--mode', '--pdf', '--no-pptx', '--slides', '--scale', '--json', '--force', '--browser']) expect(r.stdout).toContain(opt);
    }
  });

  test('exit 4 with a sandbox failure names DECK_EXPORT_NO_SANDBOX (stub browser that dies with the Chromium sandbox message; POSIX, non-root)', () => {
    test.skip(process.platform === 'win32' || (typeof process.getuid === 'function' && process.getuid() === 0), 'needs a POSIX stub executable and a non-root user');
    const stub = path.join(work, 'fake-chrome');
    fs.writeFileSync(stub, `#!${process.execPath}\nconsole.error('[1:1:FATAL:zygote_host_impl_linux.cc:144] No usable sandbox! If you want to live dangerously use --no-sandbox');\nprocess.exit(1);\n`, { mode: 0o755 });
    const env = { ...childEnv() }; delete env.DECK_EXPORT_NO_SANDBOX;
    const r = spawnSync(process.execPath, [CLI, decks['a.html'], '--out', out('sbx.pptx'), '--browser', stub], { cwd: ROOT, env, encoding: 'utf8', timeout: 60_000 });
    expect(r.status, `${r.stdout}${r.stderr}`).toBe(4);
    expect(r.stderr).toContain('DECK_EXPORT_NO_SANDBOX');
    expect(r.stderr).toMatch(/trust|isolation/i);
    // with the variable set, the same failure is not blamed on the sandbox hint
    const r2 = spawnSync(process.execPath, [CLI, decks['a.html'], '--out', out('sbx.pptx'), '--browser', stub], { cwd: ROOT, env: { ...env, DECK_EXPORT_NO_SANDBOX: '1' }, encoding: 'utf8', timeout: 60_000 });
    expect(r2.status).toBe(4);
    expect(r2.stderr).not.toContain('Setting DECK_EXPORT_NO_SANDBOX=1');
    expect(fs.existsSync(out('sbx.pptx'))).toBe(false);
  });

  test('ghost text: with a reduced-motion rule that lengthens every transition, no hybrid background shows any trace of the text (5 runs x 3 slides; the text boxes are flat background)', () => {
    const bg = [parseInt(G_BG.slice(1, 3), 16), parseInt(G_BG.slice(3, 5), 16), parseInt(G_BG.slice(5, 7), 16)];
    const TOL = 6;
    const check = (file, slideNo) => {
      const pkg = readPptx(file);
      const sl = pkg.slides[slideNo];
      const img = decodePng(firstPicture(pkg, sl));
      const rects = textRects(sl.xml, img.w / 1920);
      let bad = 0, first = null;
      for (const rc of rects) {
        for (let y = rc.y0; y < rc.y1; y++) for (let x = rc.x0; x < rc.x1; x++) {
          const o = (y * img.w + x) * img.bpp;
          if (Math.abs(img.data[o] - bg[0]) > TOL || Math.abs(img.data[o + 1] - bg[1]) > TOL || Math.abs(img.data[o + 2] - bg[2]) > TOL) { bad++; first ??= `${x},${y}`; }
        }
      }
      return { rects: rects.length, bad, first, w: img.w };
    };
    for (const k of ['g1', 'g2', 'g3', 'g4', 'g5']) {
      expect(results[k].status, `${k}: ${why(results[k])}`).toBe(0);
      expect(results[k].json.warnings.filter((w) => /kept changing/.test(w))).toEqual([]);
      for (let i = 0; i < 3; i++) {
        const c = check(out(`${k}.pptx`), i);
        expect(c.rects, `${k} slide ${i + 1}: text boxes`).toBeGreaterThanOrEqual(3);
        expect(c.w).toBe(1920);
        expect(c.bad, `${k} slide ${i + 1}: ${c.bad} pixels inside the text boxes differ from the background (first at ${c.first})`).toBe(0);
      }
    }
    // control: in image mode the text is in the picture, and the very same check must see it
    const rects = textRects(readPptx(out('g1.pptx')).slides[1].xml, 1);
    const pkg = readPptx(out('g-image.pptx'));
    const img = decodePng(firstPicture(pkg, pkg.slides[1]));
    let dark = 0;
    for (const rc of rects) for (let y = rc.y0; y < rc.y1; y++) for (let x = rc.x0; x < rc.x1; x++) { const o = (y * img.w + x) * img.bpp; if (img.data[o] < 80) dark++; }
    expect(dark, 'the control picture has the text in it, so the check can fail').toBeGreaterThan(5000);
  });

  test('steady background: a background that keeps repainting is reported ("kept changing") and fails the run with exit 1; the file is still written', () => {
    const r = results.h;
    expect(r.status, why(r)).toBe(1);
    expect(r.json, 'JSON summary is still printed').toBeTruthy();
    expect(r.json.exit).toBe(1);
    expect(r.json.warnings.join('\n')).toMatch(/slide 1: the background picture kept changing/);
    expect(r.json.textCheck.lost, 'the text itself is not lost').toBe(0);
    const pkg = readPptx(out('h.pptx'));
    expect(packageProblems(pkg, { slides: 1 })).toEqual([]);
    // and a steady deck does not get this warning
    for (const k of ['aHybrid', 'b', 'cSome', 'g1']) expect(results[k].json.warnings.join('\n'), k).not.toMatch(/kept changing/);
  });

  test('East Asian slot: Latin-only runs have no a:ea or a CJK one, CJK runs have a CJK typeface in a:ea', () => {
    const CJK_TYPEFACE = /CJK|YaHei|JhengHei|Yu Gothic|Yu Mincho|Malgun|SimSun|SimHei|PingFang|Hiragino|Heiti|Songti|Source Han|WenQuanYi|Noto (Sans|Serif) (SC|TC|JP|KR|HK)|Meiryo/;
    const HAN = /[\u3400-\u9fff\uff00-\uffef\u3040-\u30ff\uac00-\ud7af]/;
    let cjkRuns = 0, latinRuns = 0, withEa = 0;
    for (const f of ['a-hybrid.pptx', 'a-editable.pptx', 'j.pptx', 'e out.pptx'].map((n) => (n === 'e out.pptx' ? path.join(work, 'out dir', 'sub', n) : out(n)))) {
      for (const sl of readPptx(f).slides) {
        for (const run of sl.xml.match(/<a:r>[\s\S]*?<\/a:r>/g) ?? []) {
          const t = unxml(/<a:t>([^<]*)<\/a:t>/.exec(run)?.[1] ?? '');
          const ea = /<a:ea typeface="([^"]*)"/.exec(run)?.[1];
          if (HAN.test(t)) { cjkRuns++; expect(ea, `${path.basename(f)}: CJK run "${t}" needs a CJK a:ea`).toMatch(CJK_TYPEFACE); }
          else { latinRuns++; if (ea) { withEa++; expect(ea, `${path.basename(f)}: Latin run "${t}" has a Latin-only a:ea "${ea}"`).toMatch(CJK_TYPEFACE); } }
        }
      }
    }
    expect(cjkRuns, 'fixtures contain CJK runs').toBeGreaterThan(2);
    expect(latinRuns).toBeGreaterThan(20);
    void withEa;
    // table cells carry runs too: no Latin family in a:ea there either
    const s3 = readPptx(out('a-hybrid.pptx')).slides[2].xml;
    for (const m of s3.matchAll(/<a:ea typeface="([^"]*)"/g)) expect(m[1]).toMatch(CJK_TYPEFACE);
  });

  test('gap spacing: spc only ever sits on a run made of spaces / separator characters, never on a letter or digit', () => {
    let spaced = 0;
    for (const f of ['a-hybrid.pptx', 'a-editable.pptx', 'b.pptx', 'd.pptx', 'f.pptx', 'j.pptx'].map(out)) {
      for (const sl of readPptx(f).slides) {
        for (const run of sl.xml.match(/<a:r>[\s\S]*?<\/a:r>/g) ?? []) {
          if (!/<a:rPr[^>]* spc="-?\d+"/.test(run)) continue;
          spaced++;
          const t = unxml(/<a:t>([^<]*)<\/a:t>/.exec(run)?.[1] ?? '');
          expect(t, `${path.basename(f)}: spc on "${t}"`).toMatch(/^[^\p{L}\p{N}]+$/u);
        }
      }
    }
    expect(spaced, 'the fixtures do produce gap-spacing runs (deck D has an 80px inline margin)').toBeGreaterThan(0);
  });

  test('exit 4 and cleanup: a page without slides fails with a clear message and writes nothing', () => {
    const r = results.empty;
    expect(r.status, why(r)).toBe(4);
    expect(r.stderr).toMatch(/no slides found/i);
    expect(fs.existsSync(out('empty.pptx'))).toBe(false);
  });

  test('exit 2: --slides outside the deck, and the other usage errors', async () => {
    expect(results.cRange.status, why(results.cRange)).toBe(2);
    expect(results.cRange.stderr).toMatch(/--slides: 9 is outside 1-3/);
    expect(fs.existsSync(out('c-range.pptx'))).toBe(false);
    const a = decks['a.html'];
    const cases = [
      [[], /no deck file/],
      [[a, '--bogus'], /unknown option --bogus/],
      [[a, '--mode', 'fancy'], /--mode must be/],
      [[a, '--scale', '0'], /--scale must be/],
      [[a, '--scale', '4'], /--scale must be/],
      [[a, '--no-pptx'], /--no-pptx needs --pdf/],
      [[a, '--out'], /needs a value/],
      [[a, 'second.html'], /unexpected argument/],
      [[a, '--slides', 'x'], /--slides: cannot read/],
      [[path.join(work, 'missing.html')], /cannot read/],
      [[work], /not a file/],
    ];
    for (const [args, re] of cases) {
      const r = runCliSync(args);
      expect(r.status, `${args.join(' ')}\n${r.stdout}${r.stderr}`).toBe(2);
      expect(r.stderr, args.join(' ')).toMatch(re);
    }
    expect(fs.readdirSync(tmpRoot).filter((n) => n.startsWith('deck-export-')), 'usage errors never start a browser').toEqual([]);
  });

  test('exit 3: --browser pointing at a missing file (nothing is installed, the message says how to continue)', () => {
    const r = runCliSync([decks['a.html'], '--out', out('nobrowser.pptx'), '--browser', path.join(work, 'no', 'such', 'chrome')]);
    expect(r.status, `${r.stdout}${r.stderr}`).toBe(3);
    expect(r.stderr).toMatch(/does not exist/);
    expect(fs.existsSync(out('nobrowser.pptx'))).toBe(false);
    // a directory is not a browser either
    expect(runCliSync([decks['a.html'], '--out', out('nobrowser.pptx'), '--browser', work]).status).toBe(3);
  });

  test('exit 5: existing outputs are never overwritten without --force (default names go to the current folder); --force never lets the output replace the deck', () => {
    const cwd = path.join(work, 'cwd');
    fs.mkdirSync(cwd);
    const deck = path.join(cwd, 'talk.html'); // a non-generic name: the default output is named after the deck itself
    fs.copyFileSync(decks['a.html'], deck);
    const keep = Buffer.from('keep me');
    fs.writeFileSync(path.join(cwd, 'talk.pptx'), keep);
    let r = runCliSync(['talk.html'], { cwd });
    expect(r.status, `${r.stdout}${r.stderr}`).toBe(5);
    expect(r.stderr).toMatch(/already exists \(use --force/);
    expect(fs.readFileSync(path.join(cwd, 'talk.pptx')).equals(keep)).toBe(true);
    fs.writeFileSync(path.join(cwd, 'talk.pdf'), keep);
    r = runCliSync(['talk.html', '--no-pptx', '--pdf'], { cwd });
    expect(r.status, `${r.stdout}${r.stderr}`).toBe(5);
    expect(fs.readFileSync(path.join(cwd, 'talk.pdf')).equals(keep)).toBe(true);
    // a second, explicit output name that exists is also protected
    r = runCliSync(['talk.html', '--out', 'talk.pptx', '--pdf', 'fresh.pdf'], { cwd });
    expect(r.status).toBe(5);
    expect(fs.existsSync(path.join(cwd, 'fresh.pdf'))).toBe(false);
    // --out pointing at the deck itself is refused even with --force; the deck is untouched
    const before = sha(deck);
    r = runCliSync(['talk.html', '--out', 'talk.html', '--force'], { cwd });
    expect(r.status, `${r.stdout}${r.stderr}`).toBe(2);
    expect(sha(deck)).toBe(before);
  });

  test('default output name: a generic deck file name (index, template, slides, deck, presentation) is replaced by the parent folder name; other names are kept', () => {
    const cwd = path.join(work, 'names');
    fs.mkdirSync(cwd);
    const keep = Buffer.from('keep me');
    for (const g of ['index', 'template', 'slides', 'deck', 'presentation']) {
      const dir = path.join(cwd, `raw-${g}`);
      fs.mkdirSync(dir);
      fs.copyFileSync(decks['a.html'], path.join(dir, `${g}.html`));
      fs.writeFileSync(path.join(cwd, `raw-${g}.pptx`), keep);
      const r = runCliSync([path.join(`raw-${g}`, `${g}.html`)], { cwd });
      expect(r.status, `${g}.html: ${r.stdout}${r.stderr}`).toBe(5);
      expect(r.stderr, `${g}.html`).toContain(`raw-${g}.pptx`);
      expect(fs.existsSync(path.join(cwd, `${g}.pptx`)), `${g}.pptx must not be the default`).toBe(false);
      // the PDF follows the same rule
      fs.writeFileSync(path.join(cwd, `raw-${g}.pdf`), keep);
      const p = runCliSync([path.join(`raw-${g}`, `${g}.html`), '--no-pptx', '--pdf'], { cwd });
      expect(p.status, `${g}: ${p.stdout}${p.stderr}`).toBe(5);
      expect(p.stderr).toContain(`raw-${g}.pdf`);
    }
    // a specific name keeps its own name (the folder is not used)
    const dir = path.join(cwd, 'some-folder');
    fs.mkdirSync(dir);
    fs.copyFileSync(decks['a.html'], path.join(dir, 'quarterly.html'));
    fs.writeFileSync(path.join(cwd, 'quarterly.pptx'), keep);
    const r = runCliSync([path.join('some-folder', 'quarterly.html')], { cwd });
    expect(r.status).toBe(5);
    expect(r.stderr).toContain('quarterly.pptx');
    expect(r.stderr).not.toContain('some-folder.pptx');
  });

  test('--force replaces an existing output (and only then)', async () => {
    const target = out('force.pptx');
    fs.writeFileSync(target, 'old');
    const r = await runCli([decks['c.html'], '--slides', '1', '--out', target, '--scale', '1', '--force', '--json']);
    expect(r.status, why(r)).toBe(0);
    const pkg = readPptx(target);
    expect(packageProblems(pkg, { slides: 1 })).toEqual([]);
  });

  test('output is byte-identical across two runs (hybrid, deck A)', () => {
    const a = fs.readFileSync(out('a-hybrid.pptx')), b = fs.readFileSync(out('a-hybrid-2.pptx'));
    expect(a.length).toBe(b.length);
    expect(a.equals(b), 'two runs produce different bytes').toBe(true);
  });

  test('the source decks are unchanged and no browser profile is left in TMPDIR', () => {
    for (const [n, h] of Object.entries(hashes)) expect(sha(decks[n]), `${n} was modified`).toBe(h);
    const left = fs.readdirSync(tmpRoot).filter((n) => n.startsWith('deck-export-'));
    expect(left, `leftover browser profiles in ${tmpRoot}: ${fs.readdirSync(tmpRoot).join(', ')}`).toEqual([]);
  });

  test('outputs pass the OOXML schema (optional: needs $HOME/.cache/sc-py and the pptx schemas; skipped otherwise)', () => {
    const setup = findXsdSetup();
    test.skip(!!setup.skip, setup.skip);
    const files = ['a-hybrid.pptx', 'a-editable.pptx', 'a-image.pptx', 'b.pptx', 'b2.pptx', 'c-some.pptx', 'd.pptx', 'f.pptx'].map(out);
    const r = spawnSync(process.platform === 'win32' ? 'python' : 'python3', [setup.checker, setup.schemas, ...files], { encoding: 'utf8', env: { ...process.env, PYTHONPATH: setup.py }, timeout: 180_000 });
    expect(r.stdout + r.stderr).not.toMatch(/INVALID/);
    expect(r.stdout).toMatch(/invalid files 0/);
  });
});

// ---------------------------------------------------------------------------------------------- the skill in the zips
test.describe('slides-commons-deck-to-pptx skill folder', () => {
  const load = (name) => {
    const z = readZip(fs.readFileSync(path.join(SITE, 'zip', `${name}.zip`)));
    const files = new Map(z.entries.filter((e) => !e.isDir).map((e) => [e.name, e.data]));
    return { ...z, files, text: (n) => files.get(n)?.toString('utf8') };
  };
  const skills = () => load(SKILLS);
  const base = `${SKILLS}/${SKILL}`;

  test('folder holds SKILL.md, LICENSE and the four tools, nothing else; the zip is intact', () => {
    const z = skills();
    expect(z.problems).toEqual([]);
    const mine = [...z.files.keys()].filter((n) => n.startsWith(`${base}/`)).map((n) => n.slice(base.length + 1)).sort();
    expect(mine).toEqual(['LICENSE', 'SKILL.md', ...TOOL_FILES.map((f) => `tools/${f}`)].sort());
    expect(z.text(`${base}/LICENSE`)).toBe(fs.readFileSync(path.join(ROOT, 'LICENSE'), 'utf8'));
    expect(z.text(`${base}/LICENSE`)).toMatch(/MIT License/);
  });

  test('SKILL.md: frontmatter name equals the folder, description 20..1024 chars, and every file it mentions exists in the folder', () => {
    const z = skills();
    const md = z.text(`${base}/SKILL.md`);
    const m = md.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
    expect(m, 'frontmatter').toBeTruthy();
    expect(/^name:\s*(.+)$/m.exec(m[1])[1].trim()).toBe(SKILL);
    const desc = JSON.parse(/^description:\s*(".*")$/m.exec(m[1])[1]);
    expect(desc.length).toBeGreaterThan(20);
    expect(desc.length).toBeLessThanOrEqual(1024);
    expect(md).toMatch(new RegExp(`^# ${SKILL}$`, 'm'));
    const bad = [];
    const mentioned = new Set();
    for (const t of md.matchAll(/`([^`\n]+)`/g)) {
      for (const tok of t[1].split(/\s+/)) {
        const mm = /^(?:<skill folder>\/|\.\/)?((?:tools|spec|fonts|deck)\/[A-Za-z0-9_.\/-]+|deck-export[A-Za-z0-9-]*\.mjs|LICENSE(?:-[a-z-]+)?|viewport-base\.css)$/.exec(tok.replace(/^"|"$/g, ''));
        if (mm) mentioned.add(mm[1]);
      }
    }
    for (const mm of md.matchAll(/<skill folder>\/(tools\/[A-Za-z0-9_.-]+)/g)) mentioned.add(mm[1]);
    expect(mentioned.has('tools/deck-export.mjs'), 'SKILL.md names the CLI').toBe(true);
    for (const raw of mentioned) {
      const rel = /^deck-export/.test(raw) ? `tools/${raw}` : raw.replace(/\/$/, '');
      if (!z.files.has(`${base}/${rel}`) && ![...z.files.keys()].some((n) => n.startsWith(`${base}/${rel}/`))) bad.push(rel);
    }
    expect(bad, 'paths in SKILL.md missing from the skill folder').toEqual([]);
    // the documented exit codes match the tool
    for (const code of ['0', '1', '2', '3', '4', '5']) expect(md).toContain(`\`${code}\``);
    expect(md).not.toMatch(/https?:\/\/[^\s)]*\/zip\//);
  });

  test('the exporter is only in the deck-to-pptx skill (byte-equal to the repo); the other tools stay where they were', () => {
    const z = skills();
    const kit = load('convert-kit');
    for (const f of TOOL_FILES) {
      const src = fs.readFileSync(path.join(TOOLS_DIR, f));
      expect(z.files.get(`${base}/tools/${f}`)?.equals(src), `${f}: skill zip vs repo`).toBe(true);
      expect(kit.files.has(`convert-kit/tools/${f}`), `${f} must not be in convert-kit.zip`).toBe(false);
      expect(z.files.has(`${SKILLS}/slides-commons-convert/tools/${f}`), `${f} must not be in the convert skill`).toBe(false);
    }
    for (const zz of [z, kit]) expect([...zz.files.keys()].filter((n) => /\/deck-export[^/]*$/.test(n) && !n.startsWith(`${base}/`)), 'no exporter file outside its own skill').toEqual([]);
    // everything else that lives in kits/convert/tools is still shipped as before
    const others = fs.readdirSync(TOOLS_DIR).filter((f) => !TOOL_FILES.includes(f));
    for (const need of ['images-prep.mjs', 'check-text.mjs', 'pptx-extract.mjs', 'check-template.mjs']) expect(others, `${need} exists in the repo`).toContain(need);
    for (const f of others) {
      const src = fs.readFileSync(path.join(TOOLS_DIR, f));
      expect(kit.files.get(`convert-kit/tools/${f}`)?.equals(src), `${f}: convert-kit.zip`).toBe(true);
      expect(z.files.get(`${SKILLS}/slides-commons-convert/tools/${f}`)?.equals(src), `${f}: convert skill`).toBe(true);
    }
    // the skills that used images-prep / check-text keep them
    for (const [skill, files] of Object.entries({ 'slides-commons-images-to-deck': ['images-prep.mjs', 'check-text.mjs'], 'slides-commons-pptx-to-deck': ['pptx-extract.mjs'] })) {
      for (const f of files) expect(z.files.has(`${SKILLS}/${skill}/tools/${f}`), `${skill}/tools/${f}`).toBe(true);
    }
  });

  test('the four tools import only node: modules and each other; the only dynamic require is the optional Playwright lookup', () => {
    for (const f of TOOL_FILES) {
      const src = fs.readFileSync(path.join(TOOLS_DIR, f), 'utf8');
      const specs = [...src.matchAll(/^\s*import\s+(?:[^'"]*?\sfrom\s+)?['"]([^'"]+)['"]/gm)].map((m) => m[1]);
      specs.push(...[...src.matchAll(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g)].map((m) => m[1]));
      specs.push(...[...src.matchAll(/\brequire\(\s*['"]([^'"]+)['"]\s*\)/g)].map((m) => m[1]));
      for (const sp of specs) {
        const ok = sp.startsWith('node:') || (/^\.\/deck-export[a-z-]*\.mjs$/.test(sp) && TOOL_FILES.includes(sp.slice(2)));
        expect(ok, `${f} imports "${sp}"`).toBe(true);
      }
      // everything the tool needs from the package must be in the same folder
      expect(specs.filter((s) => s.startsWith('./')).every((s) => TOOL_FILES.includes(s.slice(2)))).toBe(true);
    }
  });

  test('the zip extracts and the tool runs from the extracted skill folder (--help, usage error), with no other file needed', () => {
    const z = skills();
    const dest = makeTempDir('sc-deckexp-skill-');
    try {
      extractZip(z.entries.filter((e) => e.name.startsWith(`${base}/`)), dest);
      const cli = path.join(dest, ...base.split('/'), 'tools', 'deck-export.mjs');
      const help = spawnSync(process.execPath, [cli, '--help'], { encoding: 'utf8' });
      expect(help.status, help.stderr).toBe(0);
      expect(help.stdout).toMatch(/usage: node deck-export\.mjs/);
      const bad = spawnSync(process.execPath, [cli], { encoding: 'utf8' });
      expect(bad.status).toBe(2);
      const nob = spawnSync(process.execPath, [cli, cli, '--browser', path.join(dest, 'nope')], { encoding: 'utf8' });
      expect(nob.status, nob.stderr).toBe(3);
    } finally { fs.rmSync(dest, { recursive: true, force: true }); }
  });
});
