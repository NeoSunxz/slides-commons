// slides-commons-images-to-deck: tools/images-prep.mjs and tools/check-text.mjs, plus the skill folder in the zips.
// Node only (Chromium is used only to print two small PDFs). No network. Every fixture is generated here.
// The tools are run as shipped: extracted from site/zip/slides-commons-skills.zip.
//   1. images-prep: natural order, header sizes, EXIF orientation, photo / non-16:9 / low-res flags, duplicates,
//      skipped formats, inventory.json, transcript skeleton, exit codes, PDF heuristics, --run (if Poppler is on PATH).
//   2. check-text: matching, missing, misplaced, entities, CJK, markers, skipped sections, tables, --json, exit codes.
//   3. The skill folder in the skills zip and the convert kit.
//   4. SKILL.md text: no leftovers, site URL only with --site-url.
//   5. Round trip: prep skeleton -> filled transcript -> deck -> check-text passes; one string dropped -> fails.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { test, expect, chromium } from '@playwright/test';
import { ROOT, SITE, makeTempDir, readZip, extractZip } from './helpers.mjs';

const SKILLS = 'slides-commons-skills';
const KIT = 'convert-kit';
const SKILL = 'slides-commons-images-to-deck';
const URL_BASE = 'https://example.test/sc/';

const tmps = [];
const tmp = (p) => { const d = makeTempDir(p); tmps.push(d); return d; };
test.afterAll(() => { for (const d of tmps) fs.rmSync(d, { recursive: true, force: true }); });

// ---------------------------------------------------------------------------
// Fixture builders (hand-written file headers)
// ---------------------------------------------------------------------------
const CRC_TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n >>> 0); return b; };
const chunk = (type, data) => { const t = Buffer.from(type, 'latin1'); return Buffer.concat([u32(data.length), t, data, u32(crc32(Buffer.concat([t, data])))]); };
const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** PNG with a real IHDR of any size, and a tiny IDAT (not decodable at big sizes: the tool reads headers only). */
function pngHeader(w, h, salt = 0) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([PNG_SIG, chunk('IHDR', ihdr), chunk('IDAT', Buffer.from([0x78, 0x9c, salt & 255, 0, 0, 0, 1])), chunk('IEND', Buffer.alloc(0))]);
}
/** A real, decodable solid-colour PNG (used inside the PDF). */
function pngReal(w, h, [r, g, b]) {
  const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: w }, () => [r, g, b]).flat())]);
  const raw = Buffer.concat(Array.from({ length: h }, () => row));
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([PNG_SIG, chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
/** JPEG header: SOI, optional APP1 Exif (little-endian TIFF: Make, Orientation), SOF0 with the stored size, SOS. */
function jpeg(w, h, { orientation = null, make = null, model = null, exposure = false } = {}) {
  const parts = [Buffer.from([0xff, 0xd8])];
  if (orientation || make || model || exposure) {
    const entries = [];
    const strings = [];
    const tiffHeader = Buffer.from('II*\0\x08\0\0\0', 'latin1');
    const nEntries = (make ? 1 : 0) + (model ? 1 : 0) + (orientation ? 1 : 0) + (exposure ? 1 : 0);
    let strOff = 8 + 2 + nEntries * 12 + 4;
    const entry = (tag, type, count, val) => { const e = Buffer.alloc(12); e.writeUInt16LE(tag, 0); e.writeUInt16LE(type, 2); e.writeUInt32LE(count, 4); if (type === 3) e.writeUInt16LE(val, 8); else e.writeUInt32LE(val, 8); return e; };
    const str = (tag, s) => { const d = Buffer.from(`${s}\0`, 'latin1'); entries.push(entry(tag, 2, d.length, strOff)); strings.push(d); strOff += d.length; };
    // IFD0 entries must be sorted by tag
    if (make) str(0x010f, make);
    if (model) str(0x0110, model);
    if (orientation) entries.push(entry(0x0112, 3, 1, orientation));
    if (exposure) entries.push(entry(0x8827, 3, 1, 100)); // ISOSpeedRatings in IFD0 is not what the tool reads; kept harmless
    const count = Buffer.alloc(2); count.writeUInt16LE(entries.length);
    const tiff = Buffer.concat([tiffHeader, count, ...entries, Buffer.alloc(4), ...strings]);
    const payload = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff]);
    const len = Buffer.alloc(2); len.writeUInt16BE(payload.length + 2);
    parts.push(Buffer.from([0xff, 0xe1]), len, payload);
  }
  const sof = Buffer.alloc(15); sof.writeUInt16BE(17, 0); sof[2] = 8; sof.writeUInt16BE(h, 3); sof.writeUInt16BE(w, 5); sof[7] = 3;
  parts.push(Buffer.from([0xff, 0xc0]), sof, Buffer.from([0xff, 0xda, 0, 2, 0xff, 0xd9]));
  return Buffer.concat([parts[0], ...parts.slice(1), Buffer.alloc(8)]);
}
/** WebP: VP8X (canvas size), lossy VP8 or lossless VP8L header. */
function webp(w, h, kind = 'VP8X', animated = false) {
  const body = Buffer.alloc(40);
  if (kind === 'VP8X') { body.write('VP8X', 0, 'latin1'); body.writeUInt32LE(10, 4); body[8] = animated ? 0x02 : 0; body.writeUIntLE(w - 1, 12, 3); body.writeUIntLE(h - 1, 15, 3); }
  else if (kind === 'VP8 ') { body.write('VP8 ', 0, 'latin1'); body.writeUInt32LE(20, 4); body.writeUInt16LE(w, 14); body.writeUInt16LE(h, 16); }
  else { body.write('VP8L', 0, 'latin1'); body.writeUInt32LE(20, 4); body[8] = 0x2f; const bits = (w - 1) | ((h - 1) << 14); body.writeUInt32LE(bits >>> 0, 9); }
  const riff = Buffer.alloc(12); riff.write('RIFF', 0, 'latin1'); riff.writeUInt32LE(body.length + 4, 4); riff.write('WEBP', 8, 'latin1');
  return Buffer.concat([riff, body]);
}
const gif = (w, h) => { const b = Buffer.alloc(20); b.write('GIF89a', 0, 'latin1'); b.writeUInt16LE(w, 6); b.writeUInt16LE(h, 8); return b; };

// ---------------------------------------------------------------------------
// Running the shipped tools
// ---------------------------------------------------------------------------
let skillDir, prep, checker, work, emptyPath;
const node = (script, args, opts = {}) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', cwd: work, maxBuffer: 64 * 1024 * 1024, ...opts });
const runPrep = (args, opts) => node(prep, args, opts);
const runCheck = (args, opts) => node(checker, args, opts);
const rd = (...p) => fs.readFileSync(path.join(...p), 'utf8');
const write = (rel, data) => { const f = path.join(work, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data); return f; };
const jsonOf = (r) => { expect(() => JSON.parse(r.stdout), `stdout is JSON: ${r.stdout}\n${r.stderr}`).not.toThrow(); return JSON.parse(r.stdout); };
/** PATH with nothing on it: Poppler is "missing" whatever the machine has. */
const noPoppler = () => ({ env: { ...process.env, PATH: emptyPath, Path: emptyPath } });
const onPath = (name) => {
  for (const dir of (process.env.PATH || '').split(path.delimiter).filter(Boolean)) {
    for (const e of process.platform === 'win32' ? ['.exe', '.cmd', ''] : ['']) {
      try { if (fs.statSync(path.join(dir, name + e)).isFile()) return true; } catch { /* next */ }
    }
  }
  return false;
};

test.beforeAll(() => {
  work = tmp('sc-i2d-');
  emptyPath = tmp('sc-i2d-nopath-');
  const unz = tmp('sc-i2d-skills-');
  const z = readZip(fs.readFileSync(path.join(SITE, 'zip', `${SKILLS}.zip`)));
  extractZip(z.entries, unz);
  skillDir = path.join(unz, SKILLS, SKILL);
  prep = path.join(skillDir, 'tools', 'images-prep.mjs');
  checker = path.join(skillDir, 'tools', 'check-text.mjs');
});

// ---------------------------------------------------------------------------
// 1. images-prep
// ---------------------------------------------------------------------------
test.describe('images-prep: images', () => {
  test.describe.configure({ mode: 'serial' });
  const dir = 'imgs';
  let inv, outDir, first;
  test.beforeAll(() => {
    const png = (n, w, h, salt) => write(`${dir}/${n}`, pngHeader(w, h, salt));
    png('slide10.png', 1920, 1080, 10);
    png('slide2.png', 1920, 1080, 2);
    png('slide1.png', 1920, 1080, 1);
    write(`${dir}/slide2x.png`, fs.readFileSync(path.join(work, dir, 'slide2.png'))); // exact duplicate of slide2.png
    write(`${dir}/four3.jpg`, jpeg(1024, 768));
    write(`${dir}/photo.jpg`, jpeg(1920, 1080, { orientation: 6, make: 'Canon', model: 'EOS 5D' }));
    write(`${dir}/lowres.webp`, webp(640, 360, 'VP8 '));
    write(`${dir}/anim.webp`, webp(1920, 1080, 'VP8X', true));
    write(`${dir}/lossless.webp`, webp(1600, 900, 'VP8L'));
    write(`${dir}/tiny.gif`, gif(800, 450));
    write(`${dir}/IMG_0001.heic`, Buffer.from('....ftypheic fake heic bytes'.repeat(4)));
    write(`${dir}/broken.png`, Buffer.from('not a png at all, just text'));
    write(`${dir}/notes.txt`, 'hello');
    write(`${dir}/.hidden.png`, pngHeader(1920, 1080, 99));
    outDir = path.join(work, 'prep-out');
    first = runPrep([path.join(work, dir), '--out', outDir, '--json']);
    inv = JSON.parse(first.stdout || '{}');
  });

  test('exit 0, --json prints the inventory plus transcript path, notes, exitCode', () => {
    expect(first.status, first.stderr).toBe(0);
    expect(inv.exitCode).toBe(0);
    expect(inv.transcript).toBe(path.join(outDir, 'transcript.md'));
    expect(Array.isArray(inv.notes)).toBe(true);
  });

  test('natural order: slide1, slide2, slide10 (not slide1, slide10, slide2); hidden files ignored', () => {
    const names = inv.images.map((i) => i.name);
    expect(names.indexOf('slide1.png')).toBeLessThan(names.indexOf('slide2.png'));
    expect(names.indexOf('slide2.png')).toBeLessThan(names.indexOf('slide10.png'));
    expect(names).not.toContain('.hidden.png');
    const orders = inv.images.map((i) => i.order);
    expect(orders, 'order strictly increasing').toEqual([...orders].sort((a, b) => a - b));
    expect(new Set(orders).size).toBe(orders.length);
  });

  test('widths and heights come from the headers for PNG / JPEG / WebP (VP8, VP8L, VP8X) / GIF', () => {
    const by = Object.fromEntries(inv.images.map((i) => [i.name, i]));
    expect([by['slide1.png'].format, by['slide1.png'].width, by['slide1.png'].height]).toEqual(['PNG', 1920, 1080]);
    expect([by['four3.jpg'].format, by['four3.jpg'].width, by['four3.jpg'].height]).toEqual(['JPEG', 1024, 768]);
    expect([by['lowres.webp'].format, by['lowres.webp'].width, by['lowres.webp'].height]).toEqual(['WebP', 640, 360]);
    expect([by['lossless.webp'].width, by['lossless.webp'].height], 'VP8L').toEqual([1600, 900]);
    expect([by['anim.webp'].width, by['anim.webp'].height], 'VP8X').toEqual([1920, 1080]);
    expect([by['tiny.gif'].format, by['tiny.gif'].width, by['tiny.gif'].height]).toEqual(['GIF', 800, 450]);
  });

  test('EXIF orientation 6 swaps width and height; camera Make/Model and rotation make it a likely photo', () => {
    const p = inv.images.find((i) => i.name === 'photo.jpg');
    expect([p.width, p.height], 'displayed orientation').toEqual([1080, 1920]);
    expect(p.exif).toMatchObject({ make: 'Canon', model: 'EOS 5D', orientation: 6 });
    expect(p.photoLikely).toBe(true);
    expect(p.photoReasons.join(' ')).toMatch(/camera EXIF/);
    expect(p.photoReasons.join(' ')).toMatch(/orientation 6/);
    expect(p.photoReasons.join(' ')).toMatch(/portrait/);
    expect(p.aspect).toBe('other');
    expect(inv.photoLikely).toEqual(['photo.jpg']);
  });

  test('flags: 16:9 clean; 4:3 not 16:9 but not a photo; low-res; GIF / animated WebP may be animated', () => {
    const by = Object.fromEntries(inv.images.map((i) => [i.name, i]));
    expect(by['slide1.png'].flags).toEqual([]);
    expect(by['slide1.png'].photoLikely).toBe(false);
    expect(by['slide1.png'].aspect).toBe('16:9');
    expect(by['four3.jpg'].aspect).toBe('4:3');
    expect(by['four3.jpg'].flags.join(' ')).toMatch(/not 16:9 \(4:3\)/);
    expect(by['four3.jpg'].photoLikely, 'a plain 4:3 file is not a photo').toBe(false);
    expect(by['lowres.webp'].flags.join(' ')).toMatch(/low resolution \(640x360\)/);
    expect(by['lowres.webp'].aspect).toBe('16:9');
    expect(by['tiny.gif'].flags.join(' ')).toMatch(/animated/);
    expect(by['anim.webp'].flags.join(' ')).toMatch(/animated/);
    expect(by['lossless.webp'].flags.join(' ')).not.toMatch(/animated/);
    expect(inv.nonWidescreen).toEqual(expect.arrayContaining(['four3.jpg', 'photo.jpg']));
    expect(inv.nonWidescreen).not.toContain('slide1.png');
  });

  test('exact duplicate: marked, no slide number, later slides are numbered without a gap', () => {
    const by = Object.fromEntries(inv.images.map((i) => [i.name, i]));
    // slide2x.png sorts right after slide2.png and before slide10.png ("slide2x" vs "slide10": numeric 2 < 10)
    expect(by['slide2x.png'].duplicateOf).toBe(by['slide2.png'].slide);
    expect(by['slide2x.png'].slide).toBeNull();
    expect(by['slide2x.png'].flags.join(' ')).toMatch(/exact duplicate of slide \d+/);
    expect(inv.duplicates).toEqual([{ name: 'slide2x.png', duplicateOf: by['slide2.png'].slide }]);
    const slides = inv.images.filter((i) => i.slide).map((i) => i.slide);
    expect(slides).toEqual(slides.map((_, k) => k + 1));
    expect(inv.slides).toBe(slides.length);
    expect(by['slide10.png'].slide).toBeGreaterThan(by['slide2.png'].slide);
    // sha256 is real
    expect(by['slide2.png'].sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(by['slide2.png'].sha256).toBe(by['slide2x.png'].sha256);
    expect(by['slide1.png'].sha256).not.toBe(by['slide2.png'].sha256);
  });

  test('HEIC is skipped with the export advice; broken image and non-image are skipped; none of them gets a slide', () => {
    const skip = Object.fromEntries(inv.skipped.map((s) => [path.basename(s.file), s.reason]));
    expect(skip['IMG_0001.heic']).toMatch(/HEIC cannot be read.*JPEG or PNG/);
    expect(skip['broken.png']).toMatch(/unreadable|damaged/);
    expect(skip['notes.txt']).toMatch(/not an image or PDF/);
    expect(inv.images.map((i) => i.name)).not.toContain('IMG_0001.heic');
    expect(inv.images.map((i) => i.name)).not.toContain('broken.png');
  });

  test('inventory.json on disk has the documented schema and equals the --json data', () => {
    const disk = JSON.parse(rd(outDir, 'inventory.json'));
    expect(disk.tool).toBe('images-prep');
    expect(disk.version).toBe(1);
    expect(disk.kind).toBe('images');
    expect(disk.work).toBe(outDir);
    for (const k of ['slides', 'nonWidescreen', 'photoLikely', 'duplicates', 'images', 'skipped', 'pdf', 'warnings', 'note']) expect(disk, k).toHaveProperty(k);
    expect(disk.pdf).toBeNull();
    expect(typeof disk.note).toBe('string');
    for (const im of disk.images) {
      for (const k of ['order', 'file', 'name', 'bytes', 'sha256', 'format', 'width', 'height', 'ratio', 'aspect', 'exif', 'photoLikely', 'photoReasons', 'flags', 'slide', 'duplicateOf']) expect(im, `${im.name}.${k}`).toHaveProperty(k);
      expect(im.bytes).toBe(fs.statSync(im.file).size);
      expect(path.isAbsolute(im.file)).toBe(true);
      expect(Math.abs(im.ratio - im.width / im.height)).toBeLessThan(0.001);
    }
    expect(disk.images).toEqual(inv.images);
    expect(disk.slides).toBe(inv.slides);
  });

  test('transcript.md skeleton: one section per slide (no duplicate), the format header, PHOTO? hint, source line', () => {
    const t = rd(outDir, 'transcript.md');
    const heads = [...t.matchAll(/^## Slide (\d+) - (.+)$/gm)].map((m) => [Number(m[1]), m[2]]);
    expect(heads.map((h) => h[0])).toEqual(heads.map((_, k) => k + 1));
    expect(heads.length).toBe(inv.slides);
    expect(heads.map((h) => h[1])).not.toContain('slide2x.png');
    expect(heads.map((h) => h[1])).toContain('photo.jpg');
    expect(t).toMatch(/^# Transcript/m);
    expect(t).toMatch(/Fill this in BEFORE building the deck/);
    expect(t).toMatch(/^Source: \d+ images?$/m);
    expect((t.match(/^### Strings$/gm) || []).length).toBe(inv.slides);
    expect((t.match(/^### Estimated$/gm) || []).length).toBe(inv.slides);
    expect((t.match(/^### Uncertain$/gm) || []).length).toBe(inv.slides);
    expect(t).toMatch(/photo\.jpg, 1080x1920, other, PHOTO\? camera EXIF/);
    expect(t).toMatch(/\(source: slide1\.png, 1920x1080, 16:9\)/);
  });

  test('an existing transcript.md is never overwritten: the skeleton goes to transcript.new.md', () => {
    const mine = '# my transcript\n\n## Slide 1\n\n- [title] kept\n';
    fs.writeFileSync(path.join(outDir, 'transcript.md'), mine);
    const r = runPrep([path.join(work, dir), '--out', outDir]);
    expect(r.status, r.stderr).toBe(0);
    expect(rd(outDir, 'transcript.md')).toBe(mine);
    expect(rd(outDir, 'transcript.new.md')).toMatch(/^# Transcript/);
    expect(r.stdout).toMatch(/transcript\.new\.md/);
    expect(r.stdout).toMatch(/already exists and was left alone/);
  });

  test('human output: lists every image in order with its slide number and the photo / non-16:9 summary', () => {
    const r = runPrep([path.join(work, dir), '--out', path.join(work, 'prep-text')]);
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/slide \d+\s+slide1\.png\s+PNG 1920x1080 16:9/);
    expect(r.stdout).toMatch(/dup of \d+\s+slide2x\.png/);
    expect(r.stdout).toMatch(/Likely photos \(1\): photo\.jpg/);
    expect(r.stdout).toMatch(/Not 16:9 \(\d+\):/);
    expect(r.stdout).toMatch(/skipped: .*IMG_0001\.heic: HEIC cannot be read/);
  });

  test('explicit file arguments and a * glob (PowerShell does not expand) work; --keep-order keeps argument order', () => {
    const a = path.join(work, dir, 'slide10.png');
    const b = path.join(work, dir, 'slide1.png');
    const o1 = path.join(work, 'o-args');
    expect(jsonOf(runPrep([a, b, '--out', o1, '--json'])).images.map((i) => i.name)).toEqual(['slide1.png', 'slide10.png']);
    const o2 = path.join(work, 'o-keep');
    expect(jsonOf(runPrep([a, b, '--out', o2, '--keep-order', '--json'])).images.map((i) => i.name)).toEqual(['slide10.png', 'slide1.png']);
    const o3 = path.join(work, 'o-glob');
    const g = jsonOf(runPrep([path.join(work, dir, 'slide?.png'), '--out', o3, '--json']));
    expect(g.images.map((i) => i.name)).toEqual(['slide1.png', 'slide2.png']);
    const o4 = path.join(work, 'o-glob2');
    expect(jsonOf(runPrep([path.join(work, dir, 'slide*.png'), '--out', o4, '--json'])).images.map((i) => i.name)).toEqual(['slide1.png', 'slide2.png', 'slide2x.png', 'slide10.png']);
  });

  test('the same input gives the same inventory twice (deterministic)', () => {
    const a = jsonOf(runPrep([path.join(work, dir), '--out', path.join(work, 'det-a'), '--json']));
    const b = jsonOf(runPrep([path.join(work, dir), '--out', path.join(work, 'det-b'), '--json']));
    const strip = (x) => JSON.stringify({ ...x, work: null, transcript: null });
    expect(strip(a).replaceAll('det-a', 'X')).toBe(strip(b).replaceAll('det-b', 'X'));
  });
});

test.describe('images-prep: exit codes and edge cases', () => {
  test('0 on success; 1 on usage errors (no input, no --out, unknown option, PDF mixed with images); --help is 0', () => {
    const d = 'ec-ok';
    write(`${d}/a.png`, pngHeader(1920, 1080, 1));
    expect(runPrep([path.join(work, d), '--out', path.join(work, 'ec-o1')]).status).toBe(0);
    expect(runPrep([]).status, 'no args').toBe(1);
    expect(runPrep([path.join(work, d)]).status, 'no --out').toBe(1);
    expect(runPrep(['--out', path.join(work, 'ec-o2')]).status, 'no input').toBe(1);
    const bad = runPrep([path.join(work, d), '--out', path.join(work, 'ec-o3'), '--bogus']);
    expect(bad.status).toBe(1);
    expect(bad.stderr).toMatch(/unknown option --bogus/);
    write(`${d}/x.pdf`, '%PDF-1.4\n');
    const mixed = runPrep([path.join(work, d, 'a.png'), path.join(work, d, 'x.pdf'), '--out', path.join(work, 'ec-o4')]);
    expect(mixed.status, 'PDF + images').toBe(1);
    expect(mixed.stderr).toMatch(/either one PDF or a set of images/i);
    const h = runPrep(['--help']);
    expect(h.status).toBe(0);
    expect(h.stdout).toMatch(/usage: node tools\/images-prep\.mjs/);
  });

  test('2 when nothing readable is found (only HEIC; empty folder; missing path); no transcript is written, inventory lists what was skipped', () => {
    write('ec-heic/a.heic', 'x'.repeat(50));
    write('ec-heic/b.HEIF', 'x'.repeat(50));
    const o = path.join(work, 'ec-heic-out');
    const r = runPrep([path.join(work, 'ec-heic'), '--out', o]);
    expect(r.status).toBe(2);
    expect(r.stdout).toMatch(/No readable images found/);
    expect(fs.existsSync(path.join(o, 'transcript.md'))).toBe(false);
    const inv = JSON.parse(rd(o, 'inventory.json'));
    expect(inv.slides).toBe(0);
    expect(inv.skipped.map((s) => path.basename(s.file)).sort()).toEqual(['a.heic', 'b.HEIF']);
    fs.mkdirSync(path.join(work, 'ec-empty'), { recursive: true });
    expect(runPrep([path.join(work, 'ec-empty'), '--out', path.join(work, 'ec-e-out')]).status).toBe(2);
    const missing = runPrep([path.join(work, 'does-not-exist.png'), '--out', path.join(work, 'ec-m-out')]);
    expect(missing.status).toBe(2);
    expect(missing.stdout).toMatch(/not found/);
    // --json says the same exit code
    expect(jsonOf(runPrep([path.join(work, 'ec-empty'), '--out', path.join(work, 'ec-e-out2'), '--json'])).exitCode).toBe(2);
  });

  test('a single image works (singular wording); every image a duplicate of the first still leaves one slide', () => {
    write('ec-one/a.png', pngHeader(1280, 720, 5));
    const r = runPrep([path.join(work, 'ec-one'), '--out', path.join(work, 'ec-one-o')]);
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/1 image -> 1 slide /);
    write('ec-dups/a.png', pngHeader(1280, 720, 5));
    write('ec-dups/b.png', pngHeader(1280, 720, 5));
    write('ec-dups/c.png', pngHeader(1280, 720, 5));
    const j = jsonOf(runPrep([path.join(work, 'ec-dups'), '--out', path.join(work, 'ec-dups-o'), '--json']));
    expect(j.slides).toBe(1);
    expect(j.duplicates.map((d) => d.name)).toEqual(['b.png', 'c.png']);
    expect(j.duplicates.every((d) => d.duplicateOf === 1)).toBe(true);
  });

  test('1280x720 is not low resolution; 4:3, 16:10 and 16:9 are recognised within 2 percent', () => {
    write('ec-ar/a.png', pngHeader(1280, 720, 1));
    write('ec-ar/b.png', pngHeader(1920, 1200, 2));
    write('ec-ar/c.png', pngHeader(1600, 1200, 3));
    write('ec-ar/d.png', pngHeader(1000, 1000, 4));
    const j = jsonOf(runPrep([path.join(work, 'ec-ar'), '--out', path.join(work, 'ec-ar-o'), '--json']));
    const by = Object.fromEntries(j.images.map((i) => [i.name, i]));
    expect(by['a.png'].flags).toEqual([]);
    expect(by['b.png'].aspect).toBe('16:10');
    expect(by['c.png'].aspect).toBe('4:3');
    expect(by['d.png'].aspect).toBe('other');
    expect(by['d.png'].photoLikely, 'square odd ratio is a photo hint').toBe(true);
  });
});

test.describe('images-prep: PDF', () => {
  test.describe.configure({ mode: 'serial' });
  let textPdf, imagePdf;
  test.beforeAll(async () => {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      const sheet = (n) => `<div style="page-break-after:always;font:48px sans-serif;padding:40px">Quarterly review page ${n}<p>Revenue grew 12 percent</p></div>`;
      await page.setContent(`<!doctype html><html><body style="margin:0">${[1, 2, 3].map(sheet).join('')}</body></html>`);
      textPdf = write('pdf/text.pdf', await page.pdf({ width: '1280px', height: '720px', printBackground: true }));
      const img = `data:image/png;base64,${pngReal(64, 36, [30, 120, 200]).toString('base64')}`;
      const pic = () => `<div style="page-break-after:always"><img src="${img}" style="width:1200px;height:675px;display:block"></div>`;
      await page.setContent(`<!doctype html><html><body style="margin:0">${pic()}${pic()}</body></html>`);
      imagePdf = write('pdf/scan.pdf', await page.pdf({ width: '1280px', height: '720px', printBackground: true }));
    } finally { await browser.close(); }
  });

  test('text PDF without Poppler: exit 3, page count 3, text layer likely, commands and the do-not-install advice printed, no files made but the inventory', () => {
    const o = path.join(work, 'pdf-text-out');
    const r = runPrep([textPdf, '--out', o], noPoppler());
    expect(r.status, `${r.stdout}\n${r.stderr}`).toBe(3);
    expect(r.stdout).toMatch(/pages: 3 \(from /);
    expect(r.stdout).toMatch(/text layer: likely/);
    expect(r.stdout).toMatch(/pdftoppm -png -r 100/);
    expect(r.stdout).toMatch(/pdftotext -layout -f <n> -l <n>/);
    expect(r.stdout).toMatch(/pdftoppm MISSING; pdftotext MISSING/);
    expect(r.stdout).toMatch(/Nothing was installed/);
    expect(r.stdout).toMatch(/Never install software without asking/);
    expect(fs.existsSync(path.join(o, 'pages'))).toBe(false);
    expect(fs.existsSync(path.join(o, 'transcript.md')), 'no pages, so no skeleton').toBe(false);
    const inv = JSON.parse(rd(o, 'inventory.json'));
    expect(inv.kind).toBe('pdf');
    expect(inv.pdf).toMatchObject({ pages: 3, textLayer: 'likely', encrypted: false });
    expect(inv.pdf.fonts + inv.pdf.textOperators).toBeGreaterThan(0);
    expect(inv.pdf.poppler).toEqual({ pdftoppm: null, pdftotext: null, pdfinfo: null });
  });

  test('image-only PDF without Poppler: exit 3, page count 2, text layer unlikely, no pdftotext command', () => {
    const o = path.join(work, 'pdf-scan-out');
    const r = runPrep([imagePdf, '--out', o, '--json'], noPoppler());
    expect(r.status, `${r.stdout}\n${r.stderr}`).toBe(3);
    const j = jsonOf(r);
    expect(j.exitCode).toBe(3);
    expect(j.pdf.pages).toBe(2);
    expect(j.pdf.textLayer).toBe('unlikely');
    expect(j.pdf.images).toBeGreaterThan(0);
    expect(j.pdf.commands.some((c) => c.startsWith('pdftoppm -png -r 100'))).toBe(true);
    expect(j.pdf.commands.some((c) => c.startsWith('pdftotext'))).toBe(false);
    expect(j.notes.join('\n')).toMatch(/Poppler \(pdftoppm\) was not found/);
  });

  test('not a PDF (wrong header) and an unreadable PDF are reported, never a crash', () => {
    const f = write('pdf/fake.pdf', 'this is not a pdf');
    const r = runPrep([f, '--out', path.join(work, 'pdf-fake-out'), '--json'], noPoppler());
    expect(r.status).toBe(3);
    expect(r.stderr).not.toMatch(/at .*\.mjs:\d+/);
    expect(jsonOf(r).pdf.error).toMatch(/not a PDF/);
    const t = write('pdf/trunc.pdf', '%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\n');
    const r2 = runPrep([t, '--out', path.join(work, 'pdf-trunc-out'), '--json'], noPoppler());
    expect(r2.status).toBe(3);
    expect(jsonOf(r2).pdf.textLayer).toBe('unknown');
  });

  test('a second PDF argument is skipped, not merged', () => {
    const r = runPrep([textPdf, imagePdf, '--out', path.join(work, 'pdf-two-out'), '--json'], noPoppler());
    expect(jsonOf(r).skipped.some((s) => /only one PDF at a time/.test(s.reason))).toBe(true);
  });

  const poppler = onPath('pdftoppm');
  test('--run with Poppler on PATH renders pages/ and extracts text/page-N.txt, builds the inventory and skeleton', async () => {
    test.skip(!poppler, 'Poppler (pdftoppm) is not on PATH on this machine; the --run path is not exercised');
    const o = path.join(work, 'pdf-run-out');
    const r = runPrep([textPdf, '--out', o, '--run', '--json']);
    expect(r.status, `${r.stdout}\n${r.stderr}`).toBe(0);
    const j = jsonOf(r);
    expect(j.slides).toBe(3);
    expect(fs.readdirSync(path.join(o, 'pages')).filter((n) => n.endsWith('.png')).length).toBe(3);
    if (onPath('pdftotext')) {
      expect(rd(o, 'text', 'page-1.txt')).toMatch(/Quarterly review page 1/);
      expect(rd(o, 'transcript.md')).toMatch(/text layer: text\/page-1\.txt/);
    }
    expect(rd(o, 'transcript.md')).toMatch(/^Source: text\.pdf$/m);
  });
});

// ---------------------------------------------------------------------------
// 2. check-text
// ---------------------------------------------------------------------------
test.describe('check-text', () => {
  let n = 0;
  const check = (deck, transcript, flags = []) => {
    n++;
    const d = write(`ct/${n}-deck.html`, deck);
    const t = write(`ct/${n}-transcript.md`, transcript);
    return runCheck([d, t, ...flags]);
  };
  const deck = (...slides) => `<!doctype html><html><head><title>T</title><style>.slide{}</style></head><body><main class="stage">${slides.map((s, i) => `<section class="slide${i ? '' : ' active'}">${s}</section>`).join('\n')}</main><script>var hidden = "Only in script";</script></body></html>`;
  const tr = (...slides) => `# Transcript\n\n${slides.map((s, i) => `## Slide ${i + 1} - s${i + 1}.png\n\n### Strings\n\n${s}\n`).join('\n')}`;

  test('passes on a matching deck: exit 0, OK, nothing listed', () => {
    const r = check(deck('<h1>Hello world</h1><p>Second line</p>', '<h2>Next</h2><ul><li>One</li><li>Two</li></ul>'),
      tr('- [title] Hello world\n- [body] Second line', '- [title] Next\n- [bullet] One\n- [bullet] Two'));
    expect(r.status, r.stdout + r.stderr).toBe(0);
    expect(r.stdout).toMatch(/5 strings checked on 2 transcript slides: 0 missing\. OK/);
    expect(r.stdout).not.toMatch(/MISSING/);
  });

  test('missing strings are listed per slide with role and transcript line; exit 1; FAIL', () => {
    const r = check(deck('<h1>Hello</h1>', '<h2>Next</h2>'), tr('- [title] Hello\n- [body] Gone on one', '- [title] Next\n- [footer] Gone on two'));
    expect(r.status).toBe(1);
    expect(r.stdout).toMatch(/Slide 1:\n {2}MISSING {2}\[body\] Gone on one {3}\(transcript line \d+\)/);
    expect(r.stdout).toMatch(/Slide 2:\n {2}MISSING {2}\[footer\] Gone on two/);
    expect(r.stdout).toMatch(/2 missing\. FAIL/);
    expect(r.stdout).not.toMatch(/\[title\] Hello/);
  });

  test('a string only inside <script>, <style>, an HTML comment or <head><title> does not count as on the slide', () => {
    const d = `<!doctype html><html><head><title>Only in title</title><style>/* Only in style */</style></head><body><section class="slide"><!-- Only in comment --><p>Real</p><script>var x = "Only in script";</script></section></body></html>`;
    const t = tr('- [body] Real\n- [body] Only in script\n- [body] Only in comment\n- [body] Only in style\n- [body] Only in title');
    const r = check(d, t, ['--json']);
    expect(r.status).toBe(1);
    const j = jsonOf(r);
    const gone = [...j.slides[0].missing, ...j.slides[0].misplaced].map((s) => s.text).sort();
    expect(gone).toEqual(['Only in comment', 'Only in script', 'Only in style', 'Only in title']);
    expect(j.missing, 'comment/script/style: missing').toBe(3);
    expect(j.misplaced, 'title: found in the deck but not inside a slide').toBe(1);
  });

  test('misplaced: found on another slide is a warning (exit 0); --strict-slides makes it an error (exit 1)', () => {
    const d = deck('<h1>Alpha</h1>', '<h1>Beta</h1><p>Moved text</p>');
    const t = tr('- [title] Alpha\n- [body] Moved text', '- [title] Beta');
    const r = check(d, t);
    expect(r.status, r.stdout).toBe(0);
    expect(r.stdout).toMatch(/misplaced {2}\[body\] Moved text {3}\(found on slide 2\)/);
    expect(r.stdout).toMatch(/0 missing, 1 misplaced \(warnings\)\. OK/);
    const s = check(d, t, ['--strict-slides']);
    expect(s.status).toBe(1);
    expect(s.stdout).toMatch(/MISPLACED {2}\[body\] Moved text/);
    expect(s.stdout).toMatch(/1 missing, 1 misplaced\. FAIL/);
    const j = jsonOf(check(d, t, ['--json', '--strict-slides']));
    expect([j.missing, j.misplaced, j.ok]).toEqual([1, 1, false]);
    expect(j.slides[0].misplaced[0]).toMatchObject({ role: 'body', text: 'Moved text', foundOnSlide: 2 });
    expect(j.slides[0].missing).toEqual([]);
  });

  test('HTML entities (named, decimal, hex) in the deck match the characters in the transcript', () => {
    const d = deck('<p>R&amp;D &lt;10% &mdash; it&#8217;s &#x4F60;&#22909; caf&eacute;?&nbsp;ok &hellip; &copy; 2026 &ldquo;quoted&rdquo;</p>');
    const t = tr('- [body] R&D <10% — it’s 你好 café? ok … © 2026 “quoted”');
    const r = check(d, t);
    // &eacute; is not in the tool's named-entity table: that is allowed to fail, so test it separately
    const body = r.stdout;
    if (r.status !== 0) expect(body, 'only the unlisted named entity may fail').toMatch(/caf/);
    const d2 = deck('<p>R&amp;D &lt;10% &mdash; it&#8217;s &#x4F60;&#22909; caf&#233;?&nbsp;ok &hellip; &copy; 2026 &ldquo;quoted&rdquo;</p>');
    const r2 = check(d2, t);
    expect(r2.status, r2.stdout).toBe(0);
  });

  test('typographic variants are unified: curly vs straight quotes, en/em dash vs hyphen, ellipsis, case, whitespace and line breaks', () => {
    const d = deck('<p>He said "go" - it\'s...<br>fine</p><h2>UPPER  Case</h2>');
    const r = check(d, tr('- [body] He said “go” — it’s … fine\n- [title] upper case'));
    expect(r.status, r.stdout).toBe(0);
  });

  test('CJK: spacing between CJK and Latin / digits does not matter; full-width punctuation equals half-width; 。 equals .', () => {
    const d = deck('<p>数据 2026 年增长 10%</p><p>(增长): 10%!</p><p>结束.</p>');
    const t = tr('- [body] 数据2026年增长10%\n- [body] （增长）：10％！\n- [body] 结束。');
    const r = check(d, t);
    expect(r.status, r.stdout).toBe(0);
    // real differences still fail
    const bad = check(d, tr('- [body] 数据2027年增长10%'));
    expect(bad.status).toBe(1);
  });

  test('[?] is ignored; [illegible] matches any stretch but the pieces around it must be in order', () => {
    const d = deck('<p>Revenue grew to 42 million units</p>');
    expect(check(d, tr('- [body] Revenue[?] grew to 42 million units')).status).toBe(0);
    expect(check(d, tr('- [body] Revenue grew to [illegible] units')).status).toBe(0);
    expect(check(d, tr('- [body] Revenue [illegible] million [illegible] units')).status).toBe(0);
    expect(check(d, tr('- [body] units [illegible] Revenue')).status, 'pieces out of order').toBe(1);
    expect(check(d, tr('- [body] Revenue grew to [illegible] tonnes')).status, 'the piece after the gap is missing').toBe(1);
  });

  test('### Estimated and ### Uncertain sections, est/meta roles, (parenthesised) lines, comments and fenced code are not checked', () => {
    const d = deck('<h1>Title</h1>');
    const t = tr(`<!-- - [body] in an html comment -->
- [title] Title
- (picture: a bar chart, top right)
- [est] 42% estimated from the axis
- [meta] internal note
\`\`\`
- [body] inside a fence
\`\`\`

### Estimated

- [chart] 1500 (estimated)

### Uncertain

- [body] could be 7 or 1

### Notes to self

- [body] scratch`);
    const r = check(d, t, ['--json']);
    expect(r.status, r.stdout).toBe(0);
    const j = jsonOf(r);
    expect(j.checked).toBe(1);
    expect(j.missing).toBe(0);
  });

  test('## headings of other kinds end the slide; Strings after ### Estimated need a new ### Strings heading', () => {
    const d = deck('<h1>One</h1>');
    const t = '# Transcript\n\n## Slide 1\n\n- [title] One\n\n### Estimated\n\n- [chart] nope\n\n### Strings\n\n- [body] One\n\n## Appendix\n\n- [body] not a slide\n';
    const r = check(d, t, ['--json']);
    expect(r.status).toBe(0);
    expect(jsonOf(r).checked).toBe(2);
    expect(jsonOf(r).transcriptSlides).toBe(1);
  });

  test('bullet and number prefixes drawn by the deck itself may be absent from the deck', () => {
    const d = deck('<ul><li>First point</li></ul><ol><li>Step one</li></ol>');
    const r = check(d, tr('- [bullet] • First point\n- [bullet] 1. Step one'));
    expect(r.status, r.stdout).toBe(0);
  });

  test('inline tags join text (b, em, span); a string split by <b> still matches', () => {
    const d = deck('<p>Hel<b>lo</b> <span class="x">wor</span>ld</p>');
    expect(check(d, tr('- [body] Hello world')).status).toBe(0);
  });

  test('tables: every row cell is checked, the separator row is ignored, a missing cell is reported with its column', () => {
    const d = deck('<table><tr><th>Quarter</th><th>Sales</th></tr><tr><td>Q1</td><td>10</td></tr><tr><td>Q2</td><td>12</td></tr></table>');
    const ok = check(d, tr('| Quarter | Sales |\n|---|:---:|\n| Q1 | 10 |\n| Q2 | 12 |'), ['--json']);
    expect(ok.status, ok.stdout).toBe(0);
    expect(jsonOf(ok).checked).toBe(6);
    const bad = check(d, tr('| Quarter | Sales |\n|---|---|\n| Q1 | 10 |\n| Q2 | 99 |'), ['--json']);
    expect(bad.status).toBe(1);
    const j = jsonOf(bad);
    expect(j.slides[0].missing).toHaveLength(1);
    expect(j.slides[0].missing[0]).toMatchObject({ role: 'cell c2', text: '99' });
    const txt = check(d, tr('| Q1 | 77 |'));
    expect(txt.stdout).toMatch(/MISSING {2}\[cell c2\] 77/);
  });

  test('"- [cell r2c3] text" list lines are checked as strings', () => {
    const d = deck('<table><tr><td>alpha</td></tr></table>');
    expect(check(d, tr('- [cell r1c1] alpha')).status).toBe(0);
    expect(check(d, tr('- [cell r1c1] beta')).status).toBe(1);
  });

  test('--json shape', () => {
    const d = deck('<h1>A</h1>', '<h1>B</h1>');
    const r = check(d, tr('- [title] A\n- [body] lost', '- [title] B'), ['--json']);
    expect(r.status).toBe(1);
    const j = jsonOf(r);
    expect(Object.keys(j).sort()).toEqual(['checked', 'deck', 'deckSlides', 'misplaced', 'missing', 'ok', 'slides', 'transcript', 'transcriptSlides', 'warnings'].sort());
    expect(path.basename(j.deck)).toMatch(/-deck\.html$/);
    expect(path.basename(j.transcript)).toMatch(/-transcript\.md$/);
    expect([j.deckSlides, j.transcriptSlides, j.checked, j.missing, j.misplaced, j.ok]).toEqual([2, 2, 3, 1, 0, false]);
    expect(j.slides).toHaveLength(2);
    expect(Object.keys(j.slides[0]).sort()).toEqual(['misplaced', 'missing', 'slide', 'strings']);
    expect(j.slides[0].missing[0]).toMatchObject({ role: 'body', text: 'lost' });
    expect(typeof j.slides[0].missing[0].line).toBe('number');
    expect(j.warnings).toEqual([]);
    const ok = jsonOf(check(d, tr('- [title] A', '- [title] B'), ['--json']));
    expect(ok.ok).toBe(true);
    expect(ok.slides.every((s) => s.missing.length === 0)).toBe(true);
  });

  test('warns when the slide counts differ; a missing deck slide is named', () => {
    const d = deck('<h1>A</h1>');
    const r = check(d, tr('- [title] A', '- [title] B'));
    expect(r.status).toBe(1);
    expect(r.stdout).toMatch(/warning: the transcript has 2 slide sections but the deck has 1 slides/);
    expect(r.stdout).toMatch(/Slide 2 \(the deck has no slide 2\):/);
  });

  test('a deck without .slide elements counts as one slide; class tokens like "slides" or "slide-nav" are not slides', () => {
    const d = '<!doctype html><body><div class="slides"><div class="slide-nav">Nav</div><h1>Only</h1></div></body>';
    const r = check(d, tr('- [title] Only\n- [body] Nav'), ['--json']);
    expect(r.status).toBe(0);
    expect(jsonOf(r).deckSlides).toBeNull();
  });

  test('exit 2: transcript without slide sections, unreadable files, wrong arguments', () => {
    const d = deck('<h1>A</h1>');
    const none = check(d, '# Transcript\n\nJust notes, no slides.\n');
    expect(none.status).toBe(2);
    expect(none.stdout).toMatch(/no "## Slide N" sections found/);
    const j = jsonOf(check(d, '# T\n', ['--json']));
    expect(j.ok).toBe(false);
    expect(j.transcriptSlides).toBe(0);
    const f = write('ct/ok.html', d);
    const miss = runCheck([f, path.join(work, 'ct', 'nope.md')]);
    expect(miss.status).toBe(2);
    expect(miss.stderr).toMatch(/cannot read/);
    expect(runCheck([path.join(work, 'ct', 'nope.html'), f]).status).toBe(2);
    expect(runCheck([f]).status, 'one argument').toBe(2);
    expect(runCheck([f, f, f]).status, 'three arguments').toBe(2);
    expect(runCheck(['--help']).status).toBe(0);
  });

  test('"## 幻灯片 3" / "## Page 2" headings are accepted; slides are matched by number, in any order', () => {
    const d = deck('<h1>one</h1>', '<h1>two</h1>', '<h1>three</h1>');
    const t = '# T\n\n## Page 2\n\n- [title] two\n\n## 幻灯片 3\n\n- [title] three\n\n## Slide 1\n\n- [title] one\n';
    const r = check(d, t, ['--json']);
    expect(r.status, r.stdout).toBe(0);
    expect(jsonOf(r).checked).toBe(3);
  });

  test('CRLF transcripts and decks work', () => {
    const d = deck('<h1>A</h1><p>B</p>').replace(/\n/g, '\r\n');
    const t = tr('- [title] A\n- [body] B').replace(/\n/g, '\r\n');
    expect(check(d, t).status).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// 3. The skill folder and the zips
// ---------------------------------------------------------------------------
test.describe('skill folder', () => {
  const kitFiles = () => {
    const z = readZip(fs.readFileSync(path.join(SITE, 'zip', `${KIT}.zip`)));
    return new Map(z.entries.filter((e) => !e.isDir).map((e) => [e.name, e.data]));
  };

  test('the skills zip has the folder with SKILL.md, both tools, specs, fonts, viewport-base.css and both licenses', () => {
    const must = ['SKILL.md', 'LICENSE', 'LICENSE-skill', 'viewport-base.css', 'tools/images-prep.mjs', 'tools/check-text.mjs', 'spec/images.md',
      'spec/font-map.json', 'spec/font-substitution.md', 'fonts/embed-latin.mjs', 'fonts/embed-cjk.mjs', 'fonts/cjk-ranges.json'];
    expect(must.filter((f) => !fs.existsSync(path.join(skillDir, f)))).toEqual([]);
    expect(fs.readdirSync(path.join(skillDir, 'fonts', 'cjk-licenses')).length).toBeGreaterThan(0);
    expect(rd(skillDir, 'LICENSE-skill')).toMatch(/Zara Zhang/);
    expect(rd(skillDir, 'LICENSE')).toMatch(/MIT License/);
    expect(fs.readFileSync(path.join(skillDir, 'viewport-base.css')).equals(fs.readFileSync(path.join(ROOT, 'upstream', 'skill', 'viewport-base.css')))).toBe(true);
    expect(() => JSON.parse(rd(skillDir, 'spec', 'font-map.json'))).not.toThrow();
    // it does not drag in the pptx extractor
    expect(fs.existsSync(path.join(skillDir, 'tools', 'pptx-extract.mjs'))).toBe(false);
    expect(fs.readdirSync(path.join(skillDir, 'tools')).sort()).toEqual(['check-text.mjs', 'images-prep.mjs']);
  });

  test('SKILL.md frontmatter: name == folder, description 20..1024 chars, names the sibling skills; it sits after pptx-to-deck in the README', () => {
    const text = rd(skillDir, 'SKILL.md');
    const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
    expect(m).toBeTruthy();
    const fm = {};
    for (const line of m[1].split(/\r?\n/)) {
      const kv = line.match(/^([A-Za-z_-]+):\s*(.*)$/);
      expect(kv, line).toBeTruthy();
      fm[kv[1]] = /^".*"$/.test(kv[2].trim()) ? JSON.parse(kv[2].trim()) : kv[2].trim();
    }
    expect(fm.name).toBe(SKILL);
    expect(fm.description.length).toBeGreaterThan(20);
    expect(fm.description.length).toBeLessThanOrEqual(1024);
    expect(fm.description).toMatch(/PDF/);
    expect(fm.description).toContain('slides-commons-pptx-to-deck');
    expect(fm.description).toContain('slides-commons-convert');
    expect(text.slice(m[0].length)).toMatch(/^# slides-commons-images-to-deck/m);
    const readme = rd(path.dirname(skillDir), 'README.md');
    expect(readme.indexOf('slides-commons-images-to-deck')).toBeGreaterThan(readme.indexOf('slides-commons-pptx-to-deck'));
    expect(readme.indexOf('slides-commons-images-to-deck')).toBeLessThan(readme.indexOf('slides-commons-cjk-fonts'));
    expect(readme).toMatch(/\bFive\b/);
    expect(readme).toMatch(/五个/);
  });

  test('every tools/ spec/ fonts/ path SKILL.md mentions exists in the skill folder (except files the skill itself creates)', () => {
    const text = rd(skillDir, 'SKILL.md');
    const OUTPUT = /^fonts\/(fonts\.css|[^/]+\.woff2)$/;
    const bad = [];
    const seen = new Set();
    for (const m of text.matchAll(/(?<![\w./<>-])(?:\.\/)?((?:tools|spec|fonts)\/[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*\/?)/g)) {
      const rel = m[1];
      if (OUTPUT.test(rel)) continue;
      seen.add(rel);
      if (!fs.existsSync(path.join(skillDir, ...rel.replace(/\/$/, '').split('/')))) bad.push(rel);
    }
    // also the "<skill folder>/..." form used inside the commands
    for (const m of text.matchAll(/<skill folder>\/((?:tools|spec|fonts)\/[A-Za-z0-9_./-]+)/g)) {
      const rel = m[1];
      seen.add(rel);
      if (!fs.existsSync(path.join(skillDir, ...rel.split('/')))) bad.push(rel);
    }
    expect(bad, 'named but not shipped').toEqual([]);
    for (const must of ['tools/images-prep.mjs', 'tools/check-text.mjs', 'spec/images.md', 'spec/font-substitution.md', 'spec/font-map.json']) expect(seen.has(must), `SKILL.md names ${must}`).toBe(true);
    // bare names of root files
    for (const f of ['viewport-base.css', 'LICENSE-skill']) { expect(text).toContain(f); expect(fs.existsSync(path.join(skillDir, f))).toBe(true); }
    // the documented commands name the tools with the transcript
    expect(text).toMatch(/node <skill folder>\/tools\/images-prep\.mjs <files \| folder \| file\.pdf> --out "<name>-work"/);
    expect(text).toMatch(/node <skill folder>\/tools\/check-text\.mjs "<name>\.html" "<name>-work\/transcript\.md"/);
  });

  test('the shipped tools are byte-equal to the repo sources and to the ones in convert-kit.zip', () => {
    for (const f of ['images-prep.mjs', 'check-text.mjs']) {
      const src = fs.readFileSync(path.join(ROOT, 'kits', 'convert', 'tools', f));
      expect(fs.readFileSync(path.join(skillDir, 'tools', f)).equals(src), `skill ${f}`).toBe(true);
      const inKit = kitFiles().get(`${KIT}/tools/${f}`);
      expect(inKit, `${KIT}.zip tools/${f}`).toBeTruthy();
      expect(inKit.equals(src), `kit ${f}`).toBe(true);
    }
  });

  test('the other skills\' folders are unaffected: no tools of the new skill leak into deck / cjk-fonts / pptx-to-deck', () => {
    const root = path.dirname(skillDir);
    for (const s of ['slides-commons-deck', 'slides-commons-cjk-fonts', 'slides-commons-pptx-to-deck']) {
      expect(fs.existsSync(path.join(root, s, 'tools', 'images-prep.mjs')), s).toBe(false);
      expect(fs.existsSync(path.join(root, s, 'tools', 'check-text.mjs')), s).toBe(false);
    }
  });

  test('the tools run with no dependencies from a folder outside the repo (Node built-ins only)', () => {
    for (const f of ['images-prep.mjs', 'check-text.mjs']) {
      const src = rd(skillDir, 'tools', f);
      const imports = [...src.matchAll(/^import .* from '([^']+)'/gm)].map((m) => m[1]);
      expect(imports.length).toBeGreaterThan(0);
      for (const i of imports) expect(i, `${f} imports ${i}`).toMatch(/^node:/);
      expect(src.split('\n')[0]).toBe('#!/usr/bin/env node');
      expect(src, 'no shell').not.toMatch(/\bexecSync\(|\bexec\(\s*['"`]|shell:\s*true|child_process.*\bexec\b/);
    }
  });
});

// ---------------------------------------------------------------------------
// 4. SKILL.md text: leftovers, site URL
// ---------------------------------------------------------------------------
test.describe('SKILL.md text', () => {
  test('default build: no TODO / template leftovers, no undefined, no site URL, platform-neutral open commands, english only', () => {
    const full = rd(skillDir, 'SKILL.md');
    const t = full;
    expect(t).not.toMatch(/\bTODO\b|\bFIXME\b|\bXXX\b|undefined|\[object Object\]|\bNaN\b|\$\{|\{\{|<<<|>>>/);
    expect(t, 'no site URL when built without --site-url').not.toMatch(/https?:\/\/(?!cdn\.jsdelivr\.net|docs\.|fonts\.)[^\s)`]*\/zip\//);
    expect(t).not.toMatch(/example\.test/);
    expect(t).toMatch(/xdg-open/);
    expect(t).toMatch(/start ""/);
    expect(t).toMatch(/`open "/);
    expect(t).toMatch(/nothing is uploaded/i);
    expect(full.replace(/^---[\s\S]*?\n---\n/, ''), 'English body, no CJK prose (the description carries a Chinese tail by design)').not.toMatch(/[一-鿿]/);
    expect(t).toContain('## Getting a gallery template\n');
    expect(t, 'names the exit codes').toMatch(/Exit code 2: nothing readable; 3: a PDF but Poppler is missing/);
    expect(t, 'never install software').toMatch(/Never install software/);
    expect(t).not.toContain('frontend-slides'.concat(' site'));
  });

  test('with --site-url the skill names the site; without it the zip has no URL (same structure either way)', () => {
    const out = path.join(tmp('sc-i2d-url-'), 'site');
    const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'build.mjs'), '--out', out, '--site-url', URL_BASE], {
      cwd: ROOT, encoding: 'utf8', env: { ...process.env, SC_SOURCES: '', SC_OUT: '', SC_I18N_DIR: '', SC_SITE_URL: '', SC_NO_LOCAL_SOURCES: '1' }, maxBuffer: 64 * 1024 * 1024,
    });
    expect(r.status, `${r.stdout}\n${r.stderr}`).toBe(0);
    expect(r.stderr, 'warning-free build').not.toMatch(/warn|error/i);
    const z = readZip(fs.readFileSync(path.join(out, 'zip', `${SKILLS}.zip`)));
    expect(z.problems).toEqual([]);
    const files = new Map(z.entries.filter((e) => !e.isDir).map((e) => [e.name, e.data]));
    const t = files.get(`${SKILLS}/${SKILL}/SKILL.md`).toString('utf8');
    expect(t).toContain(`Gallery templates live at ${URL_BASE}gallery/`);
    expect(t).toContain(`${URL_BASE}t/<slug>/`);
    expect(t).toContain(`curl -fL -o <slug>.zip ${URL_BASE}zip/<slug>.zip`);
    expect(t).toContain(`wget -O <slug>.zip ${URL_BASE}zip/<slug>.zip`);
    expect(t).toContain(`Invoke-WebRequest -Uri ${URL_BASE}zip/<slug>.zip -OutFile <slug>.zip`);
    expect(t).not.toContain('## Getting a gallery template\n');
    expect(t).not.toMatch(/\bTODO\b|undefined|\[object Object\]/);
    // the pptx-to-deck skill (the model for this one) behaves the same
    const p = files.get(`${SKILLS}/slides-commons-pptx-to-deck/SKILL.md`).toString('utf8');
    expect(p).toContain(`${URL_BASE}zip/<slug>.zip`);
    // structure unchanged
    expect(z.entries.map((e) => e.name)).toEqual(readZip(fs.readFileSync(path.join(SITE, 'zip', `${SKILLS}.zip`))).entries.map((e) => e.name));
    // tools are byte-identical in both builds
    for (const f of ['images-prep.mjs', 'check-text.mjs']) expect(files.get(`${SKILLS}/${SKILL}/tools/${f}`).equals(fs.readFileSync(path.join(skillDir, 'tools', f)))).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// 5. Round trip: prep skeleton -> transcript -> deck -> check-text
// ---------------------------------------------------------------------------
test.describe('round trip', () => {
  test.describe.configure({ mode: 'serial' });
  const STRINGS = [
    ['Quarterly Review', 'Revenue grew 12% — “record” year', 'Q&A <10 min>'],
    ['Plan', '下一步：2026 年扩张', 'Owner: Zhang Wei'],
    ['Thank you', 'contact@example.test'],
  ];
  let o, transcriptPath, deckPath;
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const buildDeck = (strings) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Deck</title><style>.slide{width:1920px;height:1080px}</style></head><body>${strings.map((s) => `<section class="slide">${s.map((x, k) => `<${k ? 'p' : 'h1'}>${esc(x)}</${k ? 'p' : 'h1'}>`).join('')}</section>`).join('')}<script>/* nav */</script></body></html>`;

  test.beforeAll(() => {
    write('rt/s1.png', pngHeader(1920, 1080, 1));
    write('rt/s2.png', pngHeader(1920, 1080, 2));
    write('rt/s3.png', pngHeader(1920, 1080, 3));
    write('rt/s3-copy.png', pngHeader(1920, 1080, 3));
    o = path.join(work, 'rt-work');
    const r = runPrep([path.join(work, 'rt'), '--out', o]);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    transcriptPath = path.join(o, 'transcript.md');
    // "transcribe": fill each slide's "### Strings" section
    let t = rd(transcriptPath);
    STRINGS.forEach((ss, i) => {
      const lines = ss.map((s, k) => `- [${k === 0 ? 'title' : 'body'}] ${s}`).join('\n');
      t = t.replace(new RegExp(`(## Slide ${i + 1} - [^\\n]+\\n[\\s\\S]*?### Strings\\n\\n)`), `$1${lines}\n`);
    });
    fs.writeFileSync(transcriptPath, t);
    deckPath = write('rt/deck.html', buildDeck(STRINGS));
  });

  test('the unfilled skeleton has the three slides (the duplicate is left out) and the filled transcript passes against the deck', () => {
    const t = rd(transcriptPath);
    expect((t.match(/^## Slide \d+/gm) || []).length).toBe(3);
    for (const s of STRINGS.flat()) expect(t).toContain(s);
    const r = runCheck([deckPath, transcriptPath]);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    expect(r.stdout).toMatch(/8 strings checked on 3 transcript slides: 0 missing\. OK/);
    const j = jsonOf(runCheck([deckPath, transcriptPath, '--json', '--strict-slides']));
    expect([j.ok, j.checked, j.missing, j.misplaced, j.deckSlides, j.transcriptSlides]).toEqual([true, 8, 0, 0, 3, 3]);
  });

  test('dropping any single string from the deck makes check-text fail and name exactly that string', () => {
    STRINGS.forEach((ss, i) => ss.forEach((gone, k) => {
      const copy = STRINGS.map((x) => [...x]);
      copy[i].splice(k, 1);
      if (!copy[i].length) copy[i].push('placeholder');
      const d = write(`rt/drop-${i}-${k}.html`, buildDeck(copy));
      const r = runCheck([d, transcriptPath, '--json']);
      expect(r.status, `dropping "${gone}"`).toBe(1);
      const j = jsonOf(r);
      const missing = j.slides.flatMap((s) => s.missing.map((m) => [s.slide, m.text]));
      expect(missing, `dropping "${gone}"`).toEqual([[i + 1, gone]]);
    }));
  });

  test('swapping the text of two slides: misplaced warnings only (exit 0), errors with --strict-slides', () => {
    const swapped = [STRINGS[1], STRINGS[0], STRINGS[2]];
    const d = write('rt/swap.html', buildDeck(swapped));
    const r = runCheck([d, transcriptPath, '--json']);
    expect(r.status).toBe(0);
    expect(jsonOf(r).misplaced, 'all 6 strings of the two swapped slides').toBe(6);
    expect(runCheck([d, transcriptPath, '--strict-slides']).status).toBe(1);
  });

  test('a changed number or word fails (the check does not do fuzzy matching)', () => {
    const copy = STRINGS.map((x) => [...x]);
    copy[0][1] = 'Revenue grew 21% — “record” year';
    const r = runCheck([write('rt/typo.html', buildDeck(copy)), transcriptPath]);
    expect(r.status).toBe(1);
    expect(r.stdout).toMatch(/MISSING {2}\[body\] Revenue grew 12%/);
  });
});
