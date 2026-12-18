#!/usr/bin/env node
// images-prep.mjs: inventory of slide images (or a PDF) before they are turned into an HTML deck.
//
//   node tools/images-prep.mjs <files | folder | file.pdf> [more files...] --out <work> [--run] [--keep-order] [--json]
//
// Images (PNG, JPEG, WebP, GIF): sorts them in natural order (slide2 before slide10), reads width and height
// from the file headers (no decoding), flags non-16:9 images and likely photos (camera EXIF, odd aspect ratio),
// detects byte-identical duplicates by SHA-256, and writes
//   <work>/inventory.json     the machine-readable list
//   <work>/transcript.md      a skeleton: one section per slide, to be filled in before the deck is built
//                             (an existing transcript.md is never overwritten: the skeleton goes to transcript.new.md)
// HEIC / HEIF / AVIF / TIFF / BMP are listed as unreadable: ask the user to export them as JPEG or PNG.
//
// A PDF: reports the page count, whether Poppler's pdftoppm / pdftotext / pdfinfo are on PATH, whether a text
// layer is likely, and prints the exact commands. With --run (and Poppler present) it renders the pages
// (pdftoppm -png -r 100 -> <work>/pages/) and extracts each page's text (pdftotext -layout -f N -l N ->
// <work>/text/page-N.txt), then builds the inventory from the rendered pages. Poppler missing: nothing is
// installed (that is the user's decision); the tool says how to proceed and exits with code 3.
//
// How the PDF checks work (heuristic, documented on purpose): the page count is the larger of the number of
// /Type /Page objects and the biggest /Count of a /Type /Pages node, looked up in the raw bytes and in every
// Flate-compressed stream (object streams hide page and font dictionaries in PDF 1.5+). A text layer is
// "likely" when fonts are declared (/Type /Font, /FontFile*, /ToUnicode) or text operators (BT ... Tj/TJ) occur
// in the page content streams; "unlikely" when pages hold images only; "unknown" when it cannot tell
// (encrypted, or streams that cannot be inflated). It says nothing per page: check each page with pdftotext.
//
// Zero dependencies; Node 18 or newer; Linux, macOS and Windows. No shell is used (child processes are started
// directly). Exit codes: 0 ok | 1 usage error | 2 nothing readable found | 3 PDF given but Poppler missing.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';

const VERSION = 1;
const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif']);
const UNREADABLE_EXT = new Map([
  ['.heic', 'HEIC'], ['.heif', 'HEIF'], ['.avif', 'AVIF'], ['.tif', 'TIFF'], ['.tiff', 'TIFF'], ['.bmp', 'BMP'],
]);

const args = process.argv.slice(2);
const opt = { out: null, run: false, keepOrder: false, json: false };
const inputs = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--out') opt.out = args[++i];
  else if (a === '--run') opt.run = true;
  else if (a === '--keep-order') opt.keepOrder = true;
  else if (a === '--json') opt.json = true;
  else if (a === '-h' || a === '--help') usage(0);
  else if (a.startsWith('--')) { console.error(`unknown option ${a}`); usage(1); }
  else inputs.push(a);
}
function usage(code) {
  const m = 'usage: node tools/images-prep.mjs <files | folder | file.pdf> [more files...] --out <work> [--run] [--keep-order] [--json]';
  (code ? console.error : console.log)(m);
  process.exit(code);
}
if (!inputs.length || !opt.out) usage(1);

const work = path.resolve(opt.out);
const warnings = [];
const warn = (m) => warnings.push(m);

// ---- natural sort -----------------------------------------------------------------------------
const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
const natural = (a, b) => collator.compare(a, b) || (a < b ? -1 : a > b ? 1 : 0);

// ---- input expansion ----------------------------------------------------------------------------
// PowerShell does not expand wildcards: support a * or ? in the file name part.
function expandGlob(p) {
  if (fs.existsSync(p) || !/[*?]/.test(path.basename(p))) return [p];
  const dir = path.dirname(p);
  const re = new RegExp('^' + path.basename(p).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i');
  try { return fs.readdirSync(dir).filter((n) => re.test(n)).map((n) => path.join(dir, n)); } catch { return []; }
}

const files = [];
const skipped = [];
let pdfInput = null;
for (const raw of inputs.flatMap(expandGlob)) {
  let st;
  try { st = fs.statSync(raw); } catch { skipped.push({ file: raw, reason: 'not found' }); continue; }
  if (st.isDirectory()) {
    for (const n of fs.readdirSync(raw)) {
      if (n.startsWith('.')) continue;
      const full = path.join(raw, n);
      if (fs.statSync(full).isFile()) files.push(full);
    }
  } else files.push(raw);
}
const imageFiles = [];
for (const f of files) {
  const ext = path.extname(f).toLowerCase();
  if (ext === '.pdf') { if (pdfInput) skipped.push({ file: f, reason: 'only one PDF at a time' }); else pdfInput = f; }
  else if (IMAGE_EXT.has(ext)) imageFiles.push(f);
  else if (UNREADABLE_EXT.has(ext)) skipped.push({ file: f, reason: `${UNREADABLE_EXT.get(ext)} cannot be read: ask the user to export it as JPEG or PNG` });
  else skipped.push({ file: f, reason: 'not an image or PDF (ignored)' });
}
if (pdfInput && imageFiles.length) {
  console.error('Give either one PDF or a set of images, not both (render the PDF with --run, then its pages are the images).');
  process.exit(1);
}

// ---- image header readers --------------------------------------------------------------------------
const u16be = (b, o) => (b[o] << 8) | b[o + 1];
const u32be = (b, o) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;

function readTiff(b, base) {
  const le = b[base] === 0x49;
  const r16 = (o) => (le ? b[o] | (b[o + 1] << 8) : (b[o] << 8) | b[o + 1]);
  const r32 = (o) => (le ? (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0 : u32be(b, o));
  const ifd = (off) => {
    const out = new Map();
    let p = base + off;
    if (p + 2 > b.length) return out;
    const n = Math.min(r16(p), 200);
    for (let k = 0; k < n; k++) {
      const e = p + 2 + k * 12;
      if (e + 12 > b.length) break;
      const tag = r16(e), type = r16(e + 2), count = r32(e + 4);
      let val = null;
      if (type === 3 && count === 1) val = r16(e + 8);
      else if (type === 4 && count === 1) val = r32(e + 8);
      else if (type === 2) {
        const o = count > 4 ? base + r32(e + 8) : e + 8;
        if (o + count <= b.length) val = b.toString('latin1', o, o + Math.max(0, count - 1)).replace(/\0.*$/, '').trim();
      } else val = true;
      out.set(tag, val);
    }
    return out;
  };
  const i0 = ifd(r32(base + 4));
  const exif = i0.has(0x8769) && typeof i0.get(0x8769) === 'number' ? ifd(i0.get(0x8769)) : new Map();
  return { make: i0.get(0x010f) || null, model: i0.get(0x0110) || null, software: i0.get(0x0131) || null, orientation: i0.get(0x0112) ?? null,
    exposure: exif.has(0x829a) || exif.has(0x829d) || exif.has(0x8827) };
}

function readJpeg(b) {
  const res = { width: null, height: null, exif: null };
  let p = 2;
  while (p + 4 <= b.length) {
    if (b[p] !== 0xff) { p++; continue; }
    const m = b[p + 1];
    if (m === 0xff) { p++; continue; }
    if (m === 0xd8 || (m >= 0xd0 && m <= 0xd7) || m === 0x01) { p += 2; continue; }
    const len = u16be(b, p + 2);
    if (m === 0xe1 && b.toString('latin1', p + 4, p + 10) === 'Exif\0\0' && !res.exif) {
      try { res.exif = readTiff(b, p + 10); } catch { res.exif = null; }
    }
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
      res.height = u16be(b, p + 5); res.width = u16be(b, p + 7); break;
    }
    if (m === 0xda) break;
    p += 2 + len;
  }
  return res;
}

function readImage(b) {
  if (b.length > 24 && b.toString('latin1', 1, 4) === 'PNG') return { format: 'PNG', width: u32be(b, 16), height: u32be(b, 20) };
  if (b[0] === 0xff && b[1] === 0xd8) return { format: 'JPEG', ...readJpeg(b) };
  if (b.length > 10 && b.toString('latin1', 0, 3) === 'GIF') return { format: 'GIF', width: b[6] | (b[7] << 8), height: b[8] | (b[9] << 8) };
  if (b.length > 30 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') {
    const kind = b.toString('latin1', 12, 16);
    if (kind === 'VP8 ') return { format: 'WebP', width: (b[26] | (b[27] << 8)) & 0x3fff, height: (b[28] | (b[29] << 8)) & 0x3fff };
    if (kind === 'VP8L') return { format: 'WebP', width: 1 + (b[21] | ((b[22] & 0x3f) << 8)), height: 1 + ((b[22] >> 6) | (b[23] << 2) | ((b[24] & 0x0f) << 10)) };
    if (kind === 'VP8X') return { format: 'WebP', width: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)), height: 1 + (b[27] | (b[28] << 8) | (b[29] << 16)), animated: !!(b[20] & 0x02) };
  }
  return null;
}

// ---- aspect ratio and photo heuristics ------------------------------------------------------------
const RATIOS = [['16:9', 16 / 9], ['16:10', 16 / 10], ['4:3', 4 / 3]];
function aspectOf(w, h) {
  const r = w / h;
  for (const [name, v] of RATIOS) if (Math.abs(r - v) / v < 0.02) return name;
  return 'other';
}

// File-name styles: a camera / messenger name is a photo or a download, "slide-3" is an export.
const CAMERA_NAME = /^(?:IMG|DSC|DSCN|PXL|MVIMG|P\d{3})[_-]?\d|^WhatsApp Image|^微信图片|^mmexport|^IMG_E?\d/i;
const SHOT_NAME = /^(?:Screenshot|Screen Shot|截屏|屏幕截图|截图|Bildschirmfoto|Capture d)/i;
const styleOf = (n) => (CAMERA_NAME.test(n) ? 'camera / messenger photo names (IMG_…, PXL_…, WhatsApp Image…)' : SHOT_NAME.test(n) ? 'screenshot names (Screenshot …)' : 'other names (slide-1, page3, …)');

function describe(file) {
  const buf = fs.readFileSync(file);
  const info = readImage(buf);
  const base = { file, name: path.basename(file), bytes: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex') };
  if (!info || !info.width || !info.height) return { ...base, error: 'unreadable or damaged image header' };
  let { width, height } = info;
  const exif = info.exif || null;
  if (exif && exif.orientation >= 5 && exif.orientation <= 8) [width, height] = [height, width]; // displayed orientation
  const aspect = aspectOf(width, height);
  const flags = [];
  const photoReasons = [];
  if (aspect !== '16:9') flags.push(`not 16:9 (${aspect === 'other' ? (width / height).toFixed(2) + ':1' : aspect})`);
  if (exif && (exif.make || exif.model || exif.exposure)) photoReasons.push(`camera EXIF${exif.model ? ` (${[exif.make, exif.model].filter(Boolean).join(' ')})` : ''}`);
  if (exif && exif.orientation && exif.orientation !== 1) photoReasons.push(`EXIF orientation ${exif.orientation} (camera or phone rotation)`);
  if (aspect === 'other') photoReasons.push(height > width ? 'portrait orientation' : 'odd aspect ratio (cropped or off-axis capture)');
  if (info.format === 'JPEG' && Math.max(width, height) >= 3000 && aspect !== '16:9') photoReasons.push('camera-sized JPEG (3000 px or more)');
  if (aspect !== '16:9' && CAMERA_NAME.test(path.basename(file))) photoReasons.push(`camera-style file name (${path.basename(file)}) with a ${aspect === 'other' ? 'non-slide' : aspect} frame`);
  if (info.animated || info.format === 'GIF') flags.push('may be animated: only the first frame is a slide');
  if (Math.min(width, height) < 720) flags.push(`low resolution (${width}x${height}): small text will be hard to read`);
  return {
    ...base, format: info.format, width, height, ratio: Number((width / height).toFixed(3)), aspect,
    exif: exif ? { make: exif.make, model: exif.model, software: exif.software, orientation: exif.orientation } : null,
    photoLikely: photoReasons.length > 0, photoReasons, flags,
  };
}

// ---- PATH lookup (cross-platform) ------------------------------------------------------------------
function findTool(name) {
  const exts = process.platform === 'win32' ? ['.exe', '.cmd', '.bat', ''] : [''];
  for (const dir of (process.env.PATH || process.env.Path || '').split(path.delimiter).filter(Boolean)) {
    for (const e of exts) {
      const p = path.join(dir.replace(/^"|"$/g, ''), name + e);
      try { if (fs.statSync(p).isFile()) return p; } catch { /* next */ }
    }
  }
  return null;
}

// ---- PDF heuristics ----------------------------------------------------------------------------------
function inspectPdf(file) {
  const buf = fs.readFileSync(file);
  const info = { file, bytes: buf.length, pages: null, pagesHow: null, textLayer: 'unknown', fonts: 0, textOperators: 0, images: 0, encrypted: false, streamsInflated: 0 };
  if (buf.toString('latin1', 0, 5) !== '%PDF-') { info.error = 'not a PDF (missing %PDF- header)'; return info; }
  const chunks = [buf.toString('latin1')];
  let tries = 0, ok = 0;
  const raw = chunks[0];
  const re = /stream\r?\n/g;
  let m;
  while ((m = re.exec(raw)) && tries < 4000) {
    const start = m.index + m[0].length;
    const end = raw.indexOf('endstream', start);
    if (end < 0) break;
    const head = raw.slice(Math.max(0, m.index - 400), m.index);
    if (/\/Subtype\s*\/Image/.test(head)) info.images++;
    if (end - start < 20000000 && /\/FlateDecode/.test(head)) {
      tries++;
      try { chunks.push(zlib.inflateSync(buf.subarray(start, end)).toString('latin1')); ok++; } catch { /* not plain Flate */ }
    }
    re.lastIndex = end;
  }
  info.streamsInflated = ok;
  const all = chunks.join('\n');
  info.encrypted = /\/Encrypt\b/.test(raw);
  const pageObjs = (all.match(/\/Type\s*\/Page(?![A-Za-z])/g) || []).length;
  const counts = [...all.matchAll(/\/Type\s*\/Pages[^>]*?\/Count\s+(\d+)|\/Count\s+(\d+)[^>]*?\/Type\s*\/Pages/g)].map((x) => Number(x[1] || x[2]));
  const biggest = counts.length ? Math.max(...counts) : 0;
  info.pages = Math.max(pageObjs, biggest) || null;
  info.pagesHow = info.pages ? (biggest >= pageObjs ? 'page tree /Count' : 'page objects') : null;
  info.fonts = (all.match(/\/Type\s*\/Font(?![A-Za-z])|\/FontFile[23]?\b|\/ToUnicode\b/g) || []).length;
  info.textOperators = (all.match(/\bBT\b[\s\S]{0,4000}?\b(?:Tj|TJ|'|")\s*\bET\b/g) || []).length;
  if (info.encrypted && !ok) info.textLayer = 'unknown';
  else if (info.fonts > 0 || info.textOperators > 0) info.textLayer = 'likely';
  else if (info.images > 0 || ok > 0) info.textLayer = 'unlikely';
  return info;
}

// ---- main ------------------------------------------------------------------------------------------
const q = (p) => (/[\s"'$&()]/.test(p) ? `"${p}"` : p);
let pdf = null;
let pageDir = null;
let textDir = null;
let exitCode = 0;
const notes = [];

if (pdfInput) {
  pdf = inspectPdf(pdfInput);
  const tools = { pdftoppm: findTool('pdftoppm'), pdftotext: findTool('pdftotext'), pdfinfo: findTool('pdfinfo') };
  pdf.poppler = tools;
  if (tools.pdfinfo) {
    try {
      const out = execFileSync(tools.pdfinfo, [pdfInput], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
      const n = /^Pages:\s+(\d+)/m.exec(out);
      if (n) { pdf.pages = Number(n[1]); pdf.pagesHow = 'pdfinfo'; }
    } catch { /* keep the heuristic */ }
  }
  pageDir = path.join(work, 'pages');
  textDir = path.join(work, 'text');
  const prefix = path.join(pageDir, 'p');
  const nPages = pdf.pages ?? 'N';
  pdf.commands = [
    `pdftoppm -png -r 100 ${q(pdfInput)} ${q(prefix)}`,
    ...(pdf.textLayer !== 'unlikely' ? [`pdftotext -layout -f <n> -l <n> ${q(pdfInput)} ${q(path.join(textDir, 'page-<n>.txt'))}   (for n = 1..${nPages})`] : []),
  ];
  if (!tools.pdftoppm) {
    exitCode = 3;
    notes.push('Poppler (pdftoppm) was not found on PATH, so the pages cannot be rendered here. Nothing was installed.',
      'Ask the user to do ONE of these, then continue:',
      '  - export the PDF pages as PNG or JPEG images (any PDF viewer: Export / Save as images; Preview on macOS: File > Export; or print each page to an image) and give you the folder, or',
      '  - install Poppler themselves (macOS: brew install poppler; Debian/Ubuntu: sudo apt install poppler-utils; Windows: scoop install poppler or choco install poppler, or unpack the release zip and add its bin folder to PATH) and tell you when it is done.',
      'Never install software without asking.');
  } else if (opt.run) {
    fs.mkdirSync(pageDir, { recursive: true });
    try { execFileSync(tools.pdftoppm, ['-png', '-r', '100', pdfInput, prefix], { stdio: ['ignore', 'ignore', 'inherit'] }); }
    catch (e) { console.error(`pdftoppm failed: ${e.message}`); process.exit(2); }
    imageFiles.push(...fs.readdirSync(pageDir).filter((n) => /\.png$/i.test(n)).map((n) => path.join(pageDir, n)));
    if (tools.pdftotext && pdf.textLayer !== 'unlikely') {
      fs.mkdirSync(textDir, { recursive: true });
      const total = pdf.pages ?? imageFiles.length;
      for (let n = 1; n <= total; n++) {
        try { execFileSync(tools.pdftotext, ['-layout', '-f', String(n), '-l', String(n), pdfInput, path.join(textDir, `page-${n}.txt`)], { stdio: ['ignore', 'ignore', 'ignore'] }); } catch { /* page without text */ }
      }
    } else if (!tools.pdftotext) notes.push('pdftotext was not found: read the strings from the page images.');
  } else {
    notes.push('Poppler is available. Re-run this command with --run to render the pages and extract their text, or run the commands above yourself, then run images-prep.mjs on the pages folder.');
  }
  if (pdf.encrypted) warn('The PDF is encrypted: text extraction and rendering may fail; ask the user for an unprotected copy if they do.');
}

if (!opt.keepOrder) imageFiles.sort((a, b) => natural(a, b));
const images = imageFiles.map((f) => describe(f));
const bad = images.filter((x) => x.error);
for (const x of bad) skipped.push({ file: x.file, reason: x.error });
const good = images.filter((x) => !x.error);
good.forEach((x, i) => { x.order = i + 1; });
if (!opt.keepOrder && good.length > 1) {
  const styles = [...new Set(good.map((x) => styleOf(x.name)))];
  if (styles.length > 1) warn(`the file names mix naming styles (${styles.join(' + ')}), so the natural order may NOT be the slide order. Check it against the slides themselves (printed numbers, the cover). If it is wrong, delete the skeleton (or use a fresh --out folder) and re-run with the files listed in the right order plus --keep-order.`);
} // contiguous: numbered after the unreadable ones are dropped

// duplicates: byte-identical files (near-duplicates need eyes: the agent compares neighbours)
const firstByHash = new Map();
let slideNo = 0;
for (const im of good) {
  const first = firstByHash.get(im.sha256);
  if (first) { im.duplicateOf = first.slide; im.slide = null; im.flags.push(`exact duplicate of slide ${first.slide} (${first.name}): leave out, report it`); }
  else { im.slide = ++slideNo; im.duplicateOf = null; firstByHash.set(im.sha256, im); }
}
const photos = good.filter((x) => x.photoLikely && !x.duplicateOf);
const nonWide = good.filter((x) => x.aspect !== '16:9');

// text layer per page (PDF --run)
if (pdf && textDir) {
  for (const im of good) {
    const m = /(\d+)\.png$/i.exec(im.name);
    if (!m) continue;
    const tf = path.join(textDir, `page-${Number(m[1])}.txt`);
    if (fs.existsSync(tf)) im.textFile = tf, im.textChars = fs.readFileSync(tf, 'utf8').replace(/\s+/g, '').length;
  }
}

// ---- outputs -----------------------------------------------------------------------------------------
fs.mkdirSync(work, { recursive: true });
const inventory = {
  tool: 'images-prep', version: VERSION,
  kind: pdfInput ? 'pdf' : 'images',
  work,
  slides: slideNo,
  nonWidescreen: nonWide.map((x) => x.name),
  photoLikely: photos.map((x) => x.name),
  duplicates: good.filter((x) => x.duplicateOf).map((x) => ({ name: x.name, duplicateOf: x.duplicateOf })),
  images: good,
  skipped,
  pdf,
  warnings,
  note: 'Exact duplicates only. Near-duplicates (the same slide photographed twice) must be found by looking at neighbouring images. photoLikely is a hint from file metadata; confirm by eye.',
};
fs.writeFileSync(path.join(work, 'inventory.json'), JSON.stringify(inventory, null, 2) + '\n');

const skeleton = [
  '# Transcript',
  '',
  '<!-- Fill this in BEFORE building the deck. One section per slide, in order. Format of a line:',
  '     - [role] the text exactly as it appears      roles: title, subtitle, body, bullet, cell, label, chart, footer, note, caption',
  '     Strings that the deck will not show as written (a printed page number the page counter replaces, a date you drop):',
  '     - [meta] 4   or   - [skip] 4   (listed, not checked). [est] / [estimated] / [ignore] work the same way.',
  '     A logo rebuilt as live text/SVG: transcribe its words with role label. A logo kept as an image crop: no string, a "- (picture: ...)" line.',
  '     Table cells: "- [cell r2c3] text" (row, column), merges as a parenthesised line "- (merge r1c2-r1c3: Revenue target)" (a note, not checked; the text itself is the first cell line).',
  '     Mark a doubtful reading with [?] right after the text; an unreadable stretch with [illegible].',
  '     Estimated chart values (not printed on the slide): put them under "### Estimated" (not checked as text).',
  '     Uncertain readings go under "### Uncertain" (not checked as text); say what you read and what else it could be.',
  '     No markdown formatting inside a string (no ** or backticks); keep line breaks as separate lines. -->',
  '',
  `Source: ${pdfInput ? path.basename(pdfInput) : `${good.length} image${good.length === 1 ? '' : 's'}`}`,
  '',
];
for (const im of good.filter((x) => !x.duplicateOf)) {
  skeleton.push(`## Slide ${im.slide} - ${im.name}`, '');
  skeleton.push(`- (source: ${im.name}, ${im.width}x${im.height}, ${im.aspect}${im.photoLikely ? `, PHOTO? ${im.photoReasons.join('; ')}` : ''})`);
  if (im.textFile) skeleton.push(`- (text layer: ${path.relative(work, im.textFile).split(path.sep).join('/')}, ${im.textChars} characters${im.textChars < 20 ? ': nothing usable, read the image' : ''})`);
  skeleton.push('', '### Strings', '', '### Estimated', '', '### Uncertain', '');
}
const skeletonText = skeleton.join('\n');
let transcriptPath = path.join(work, 'transcript.md');
if (fs.existsSync(transcriptPath)) {
  transcriptPath = path.join(work, 'transcript.new.md');
  notes.push('transcript.md already exists and was left alone; the new skeleton is transcript.new.md.');
}
if (good.length) fs.writeFileSync(transcriptPath, skeletonText + '\n');

if (!good.length && !pdfInput) exitCode = exitCode || 2;
if (!good.length && pdfInput && !exitCode) exitCode = opt.run ? 2 : 0;

if (opt.json) {
  console.log(JSON.stringify({ ...inventory, transcript: good.length ? transcriptPath : null, notes, exitCode }, null, 2));
  process.exit(exitCode);
}

const out = [];
if (pdf) {
  out.push(`PDF: ${pdfInput}`);
  out.push(`  pages: ${pdf.pages ?? 'unknown'}${pdf.pagesHow ? ` (from ${pdf.pagesHow})` : ''}; text layer: ${pdf.textLayer} (fonts ${pdf.fonts}, text operators ${pdf.textOperators}, images ${pdf.images}); encrypted: ${pdf.encrypted ? 'yes' : 'no'}`);
  out.push(`  poppler: pdftoppm ${pdf.poppler.pdftoppm ?? 'MISSING'}; pdftotext ${pdf.poppler.pdftotext ?? 'MISSING'}; pdfinfo ${pdf.poppler.pdfinfo ?? 'missing (page count is a heuristic)'}`);
  if (pdf.textLayer === 'likely') out.push('  text layer likely: pdftotext output is ground truth for the strings; use the images for layout only. Check each page: an empty page text means read the image.');
  if (pdf.textLayer === 'unlikely') out.push('  text layer unlikely (image-only pages): read every string from the images.');
  out.push('  commands:', ...pdf.commands.map((c) => `    ${c}`), '');
}
if (good.length) {
  out.push(`${good.length} image${good.length === 1 ? '' : 's'} -> ${slideNo} slide${slideNo === 1 ? '' : 's'} (natural order${opt.keepOrder ? ' NOT applied: argument order kept' : ''}):`);
  for (const im of good) {
    const tag = im.duplicateOf ? `dup of ${im.duplicateOf}` : `slide ${im.slide}`;
    out.push(`  ${String(im.order).padStart(3)}  ${tag.padEnd(10)} ${im.name}  ${im.format} ${im.width}x${im.height} ${im.aspect}${im.photoLikely ? '  PHOTO?' : ''}${im.flags.length ? '  [' + im.flags.join('; ') + ']' : ''}`);
  }
  if (photos.length) out.push('', `Likely photos (${photos.length}): ${photos.map((x) => x.name).join(', ')}: read through perspective and glare, lower the confidence, say so in the reply.`);
  if (nonWide.length) out.push(`Not 16:9 (${nonWide.length}): ${nonWide.map((x) => x.name).join(', ')}`);
  out.push('', `inventory:  ${path.join(work, 'inventory.json')}`, `transcript: ${transcriptPath}  (skeleton: fill it in before building)`);
}
for (const s of skipped) out.push(`skipped: ${s.file}: ${s.reason}`);
for (const w of warnings) out.push(`warning: ${w}`);
for (const n of notes) out.push(n);
if (!good.length && !pdfInput) out.push('No readable images found.');
console.log(out.join('\n'));
process.exit(exitCode);
