#!/usr/bin/env node
// deck-export.mjs: export a single-file HTML slide deck to .pptx (PowerPoint, Keynote, Google Slides) and/or PDF.
//
//   node deck-export.mjs <deck.html> [--out file.pptx] [--mode editable|hybrid|image] [--pdf [file.pdf]]
//                        [--no-pptx] [--keep-screens <dir>] [--slides 1,3-5] [--scale 1|2] [--json] [--force] [--browser <path>]
//
// What it does: opens the deck in a real browser (headless Chrome, Edge or Chromium; Playwright's Chromium is used when
// Playwright can be resolved from the current or the deck's folder), steps through the slides with the same three
// paging mechanisms the slides-commons preview knows (<deck-stage>, class-based .slide/.active, geometry / scroll-snap),
// reads the RENDERED geometry and computed styles of each slide (never the source CSS) and writes:
//
//   editable  (default) native text boxes and tables; solid boxes, borders, rounded rectangles and simple shadows become
//             native shapes, and each <img> is a picture of its own. Gradients, SVG drawings, filters and other decoration
//             are captured as separate pictures. Text that cannot be mapped faithfully stays in a picture (reported).
//   hybrid    one picture per slide as the background, with the text made transparent, plus the same native text boxes and
//             tables on top: closest to the original, but the decoration is one picture.
//   image     one picture per slide (looks identical, nothing editable); the slide's text is in the picture's alt text.
//
// In every mode <aside class="notes"> becomes the slide's speaker notes and http/https/mailto links stay links.
// Canvas: 1 CSS px = 1 pt, 1920x1080 px = 24384000 x 13716000 EMU. SVG drawings are pictures; their plain upright labels become text
// boxes. Animations are not exported
// (the final state of each slide is). Fonts are not embedded: the summary lists the fonts the recipient needs installed.
//
// Zero npm dependencies, Node 22+. The browser is driven over the DevTools protocol (127.0.0.1 only, temporary profile,
// removed on exit); nothing is installed, no web-security flag is weakened, the deck file is never modified.
// Existing output files are kept unless --force is given. Default output: <deck name>.pptx / .pdf in the current folder;
// when the deck's file name is generic (index, template, slides, deck, presentation) the name of its parent folder is used,
// so raw-grid/template.html gives raw-grid.pptx.
//
// Browser lookup: --browser, then env DECK_EXPORT_BROWSER / CHROME_PATH / CHROME_BIN, then Playwright's Chromium (if the
// "playwright" or "playwright-core" package resolves from the cwd or the deck folder, or is in the Playwright cache), then
// the usual Chrome / Edge / Chromium / Brave paths on macOS, Windows and Linux and the names on PATH. As root (or with
// DECK_EXPORT_NO_SANDBOX=1) Chrome needs --no-sandbox, which is then added and reported.
//
// Exit codes:  0 done, every check passed
//              1 done, but a check failed: text of the deck is missing from the .pptx ("lost"), or the written package
//                failed its self-check (do not trust that file)
//              2 usage error or unreadable input
//              3 no suitable browser found (nothing was installed; use --browser <path>)
//              4 the browser could not start, the deck did not load, or its slides could not be found or stepped through
//              5 an output file already exists (use --force)
//              6 a browser was found but cannot start because a system library is missing (see the message; with --json
//                the "reason" is "missing-system-library" and "library" names it)
//
// --json prints one object on stdout (and nothing else; progress goes to stderr):
//   { deck, browser, mode, paging, slides, totalSlides, size: {w, h, unit}, pptx: {file, bytes, parts, errors, warnings},
//     pdf: {file, pages, vectorPages, picturePages, textPages, bytes}, counts: {textBoxes, tables, shapes, pictures, links,
//     notesSlides, images}, textLeftInPicture: {characters, byReason, generatedContent, bySlide: [{slide, characters, byReason, generated}]},
//     fonts: [{family, webFont, chars, declared, renderedAs}], warnings: [string],
//     textCheck: { lost, perSlide: [{slide, expected, inTextBoxes, inPictureOnly, hiddenInDeck, hiddenSignificant,
//       hiddenDetail, revealed, displayNone, lost, lostChars, lostNear, notesOk}] }, consoleErrors, exit }
//   On a failure with --json: { error, reason, exit } (reason: usage, no-browser, browser-or-deck, output-exists,
//   missing-system-library). "exit" is the process exit code.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { installScx } from './deck-export-page.mjs';
import { buildPptx, checkPptx, imageSize, pngSolidColor } from './deck-export-pptx.mjs';
import { mergePdfs, imagePdf, pdfStats } from './deck-export-pdf.mjs';

const EXIT = { OK: 0, LOST: 1, USAGE: 2, NO_BROWSER: 3, BROWSER: 4, EXISTS: 5, LIBS: 6 };
class Fail extends Error { constructor(code, msg, reason, extra) { super(msg); this.code = code; this.reason = reason; this.extra = extra; } }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => { if (!ARGS.json) console.error(...a); };

// ------------------------------------------------------------------------------------------------ arguments
const USAGE = `usage: node deck-export.mjs <deck.html> [options]

Options:
  --out <file.pptx>        where to write the .pptx (default: <deck name>.pptx in the current folder; a generic deck name such
                           as index / template / slides / deck / presentation uses the parent folder's name instead)
  --mode editable|hybrid|image
                           editable (default): editable text and tables, native shapes, separate pictures; hybrid: one
                           picture per slide behind editable text and tables; image: one picture per slide, text only in
                           the alt text
  --pdf [file.pdf]         also write a PDF (vector, selectable text; default name: <deck name>.pdf)
  --no-pptx                with --pdf: write only the PDF
  --keep-screens <dir>     also save reference pictures: slide-NN.png (the slide as the browser shows it, text visible) and, in
                           hybrid mode, slide-NN-background.png (the picture placed in the .pptx, text hidden), for a side-by-side
  --slides 1,3-5           export only these slides
  --scale 1|2|3            picture resolution factor (default 2)
  --json                   print the summary as one JSON object on stdout (fields: see the header of deck-export.mjs)
  --force                  replace existing output files (default: keep them and exit 5)
  --browser <path>         use this Chrome / Edge / Chromium (also env DECK_EXPORT_BROWSER, CHROME_PATH, CHROME_BIN)
  -h, --help               this text

Environment: DECK_EXPORT_NO_SANDBOX=1 starts the browser with --no-sandbox (only for a deck you trust, in a container that
blocks sandboxes; the deck's own scripts then run without the browser's sandbox).

Exit codes: 0 done, every check passed | 1 done but a check failed (text lost, picture not steady, package self-check) |
  2 usage error or unreadable input | 3 no browser found | 4 browser did not start, deck did not load, or slides could not be
  stepped through | 5 output file exists (use --force) | 6 a browser was found but a system library is missing`;
function parseArgs(argv) {
  const a = { deck: null, out: null, mode: 'editable', pdf: false, pdfOut: null, noPptx: false, keepScreens: null, slides: null, scale: 2, json: false, force: false, browser: null };
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    const val = () => { if (i + 1 >= argv.length) throw new Fail(EXIT.USAGE, `${t} needs a value`); return argv[++i]; };
    if (t === '--help' || t === '-h') { console.log(USAGE); process.exit(0); }
    else if (t === '--out') a.out = val();
    else if (t === '--mode') a.mode = val();
    else if (t === '--pdf') { a.pdf = true; if (argv[i + 1] && !argv[i + 1].startsWith('--') && /\.pdf$/i.test(argv[i + 1])) a.pdfOut = argv[++i]; }
    else if (t === '--no-pptx') a.noPptx = true;
    else if (t === '--keep-screens') a.keepScreens = val();
    else if (t === '--slides') a.slides = val();
    else if (t === '--scale') a.scale = Number(val());
    else if (t === '--json') a.json = true;
    else if (t === '--force') a.force = true;
    else if (t === '--browser') a.browser = val();
    else if (t.startsWith('--')) throw new Fail(EXIT.USAGE, `unknown option ${t}`);
    else if (!a.deck) a.deck = t;
    else throw new Fail(EXIT.USAGE, `unexpected argument ${t}`);
  }
  if (!a.deck) throw new Fail(EXIT.USAGE, 'no deck file given');
  if (!['hybrid', 'editable', 'image'].includes(a.mode)) throw new Fail(EXIT.USAGE, `--mode must be editable, hybrid or image (got ${a.mode})`);
  if (!(a.scale >= 1 && a.scale <= 3)) throw new Fail(EXIT.USAGE, '--scale must be between 1 and 3');
  if (a.noPptx && !a.pdf) throw new Fail(EXIT.USAGE, '--no-pptx needs --pdf (nothing to write otherwise)');
  return a;
}
function parseSlides(spec, total) {
  if (!spec) return null;
  const set = new Set();
  for (const part of spec.split(',')) {
    const m = /^\s*(\d+)(?:\s*-\s*(\d+))?\s*$/.exec(part);
    if (!m) throw new Fail(EXIT.USAGE, `--slides: cannot read "${part}" (use e.g. 1,3-5)`);
    const a = Number(m[1]), b = m[2] ? Number(m[2]) : a;
    if (a < 1 || b < a || b > total) throw new Fail(EXIT.USAGE, `--slides: ${part} is outside 1-${total}`);
    for (let k = a; k <= b; k++) set.add(k - 1);
  }
  return set;
}
let ARGS = { json: false };

// ------------------------------------------------------------------------------------------------ browser lookup
function findBrowsers(explicit, deckDir) {
  const list = [];
  const ok = (p) => { try { return !!p && fs.statSync(p).isFile(); } catch { return false; } };
  const add = (p, source) => { if (ok(p) && !list.some((x) => x.exe === p)) list.push({ exe: p, source }); };
  if (explicit) {
    add(explicit, '--browser');
    if (!list.length) throw new Fail(EXIT.NO_BROWSER, `--browser ${explicit} does not exist`);
    return list;
  }
  for (const v of ['DECK_EXPORT_BROWSER', 'CHROME_PATH', 'CHROME_BIN']) if (process.env[v]) add(process.env[v], `$${v}`);
  // Playwright's browser cache: the headless shell needs the fewest system libraries, so it comes first.
  const cacheBuilds = (root) => {
    const out = [];
    try {
      const dirs = fs.readdirSync(root).sort().reverse();
      const shells = dirs.filter((n) => /^chromium_headless_shell-\d+$/.test(n));
      const fulls = dirs.filter((n) => /^chromium-\d+$/.test(n));
      for (const d of shells) for (const sub of ['chrome-headless-shell-linux64/chrome-headless-shell', 'chrome-linux/headless_shell', 'chrome-headless-shell-mac-arm64/chrome-headless-shell', 'chrome-headless-shell-mac-x64/chrome-headless-shell', 'chrome-headless-shell-win64/chrome-headless-shell.exe']) out.push(path.join(root, d, ...sub.split('/')));
      for (const d of fulls) for (const sub of ['chrome-linux/chrome', 'chrome-linux64/chrome', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-win/chrome.exe', 'chrome-win64/chrome.exe']) out.push(path.join(root, d, ...sub.split('/')));
    } catch { /* no cache */ }
    return out;
  };
  // Playwright is only used to locate its Chromium (the DevTools protocol is spoken directly).
  for (const dir of [process.cwd(), deckDir]) {
    for (const pkg of ['playwright', 'playwright-core']) {
      try {
        const pw = createRequire(path.join(dir, 'noop.js'))(pkg);
        const p = pw.chromium?.executablePath?.();
        if (!p) continue;
        const root = path.dirname(path.dirname(path.dirname(p)));
        for (const c of cacheBuilds(root).filter((x) => /headless/.test(x))) add(c, `${pkg} (${dir})`);
        add(p, `${pkg} (${dir})`);
      } catch { /* not resolvable here */ }
    }
  }
  const home = os.homedir();
  const pwRoots = process.env.PLAYWRIGHT_BROWSERS_PATH && process.env.PLAYWRIGHT_BROWSERS_PATH !== '0' ? [process.env.PLAYWRIGHT_BROWSERS_PATH]
    : process.platform === 'darwin' ? [path.join(home, 'Library', 'Caches', 'ms-playwright')]
      : process.platform === 'win32' ? [path.join(process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local'), 'ms-playwright')]
        : [path.join(home, '.cache', 'ms-playwright')];
  const fixed = [];
  if (process.platform === 'darwin') {
    for (const app of ['Google Chrome', 'Chromium', 'Microsoft Edge', 'Brave Browser', 'Google Chrome Canary']) {
      fixed.push(`/Applications/${app}.app/Contents/MacOS/${app}`, path.join(home, 'Applications', `${app}.app`, 'Contents', 'MacOS', app));
    }
  } else if (process.platform === 'win32') {
    const roots = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA, 'C:\\Program Files', 'C:\\Program Files (x86)'].filter(Boolean);
    for (const r of roots) {
      fixed.push(path.join(r, 'Google', 'Chrome', 'Application', 'chrome.exe'), path.join(r, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
        path.join(r, 'Chromium', 'Application', 'chrome.exe'), path.join(r, 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe'));
    }
  } else {
    for (const d of ['/usr/bin', '/usr/local/bin', '/snap/bin', '/opt/google/chrome', '/opt/microsoft/msedge', '/opt/chromium']) {
      for (const n of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'microsoft-edge-stable', 'chrome', 'brave-browser']) fixed.push(path.join(d, n));
    }
  }
  for (const p of fixed) add(p, 'installed browser');
  const names = process.platform === 'win32' ? ['chrome.exe', 'msedge.exe', 'chromium.exe', 'brave.exe'] : ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'chrome'];
  const exts = process.platform === 'win32' ? (process.env.PATHEXT || '.EXE').split(';') : [''];
  for (const d of (process.env.PATH || '').split(path.delimiter).filter(Boolean)) {
    for (const n of names) for (const e of exts) add(path.join(d, n.endsWith(e) ? n : n + e), 'PATH');
  }
  for (const root of pwRoots) for (const c of cacheBuilds(root)) add(c, 'Playwright cache');
  if (!list.length) throw new Fail(EXIT.NO_BROWSER, 'no Chrome, Edge or Chromium found. Install one yourself, or pass --browser <path> (or set DECK_EXPORT_BROWSER). Nothing was installed.');
  return list;
}

// ------------------------------------------------------------------------------------------------ DevTools protocol
class Cdp {
  constructor(url) {
    this.ws = new WebSocket(url);
    this.id = 0; this.pending = new Map(); this.handlers = new Map();
    this.open = new Promise((res, rej) => { this.ws.addEventListener('open', res); this.ws.addEventListener('error', () => rej(new Error('cannot connect to the browser'))); });
    this.ws.addEventListener('message', (ev) => {
      const m = JSON.parse(typeof ev.data === 'string' ? ev.data : Buffer.from(ev.data).toString('utf8'));
      if (m.id) {
        const p = this.pending.get(m.id);
        if (!p) return;
        this.pending.delete(m.id);
        if (m.error) p.rej(new Error(`${p.method}: ${m.error.message}`)); else p.res(m.result);
      } else if (m.method) for (const h of this.handlers.get(m.method) ?? []) h(m.params, m.sessionId);
    });
    this.ws.addEventListener('close', () => { for (const p of this.pending.values()) p.rej(new Error('the browser closed the connection')); this.pending.clear(); });
  }
  send(method, params = {}, sessionId) {
    const id = ++this.id;
    return new Promise((res, rej) => { this.pending.set(id, { res, rej, method }); this.ws.send(JSON.stringify({ id, method, params, sessionId })); });
  }
  on(method, fn) { if (!this.handlers.has(method)) this.handlers.set(method, []); this.handlers.get(method).push(fn); }
  close() { try { this.ws.close(); } catch { /* ignore */ } }
}

async function launch(exe) {
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'deck-export-'));
  const root = typeof process.getuid === 'function' && process.getuid() === 0;
  const noSandbox = root || process.env.DECK_EXPORT_NO_SANDBOX === '1';
  const args = [
    '--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${userDir}`,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync', '--disable-background-networking',
    '--disable-dev-shm-usage', '--hide-scrollbars', '--mute-audio', '--force-color-profile=srgb', '--disable-gpu', '--window-size=1920,1080',
    ...(noSandbox ? ['--no-sandbox'] : []), 'about:blank',
  ];
  let proc;
  try { proc = spawn(exe, args, { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true }); } catch (e) { cleanDir(userDir); throw new Fail(EXIT.BROWSER, `cannot start ${exe}: ${e.message}`); }
  let stderr = '';
  proc.stderr.on('data', (d) => { stderr = (stderr + d).slice(-4000); });
  let exited = null;
  proc.on('exit', (code) => { exited = code ?? -1; });
  proc.on('error', (e) => { exited = -2; stderr += String(e); });
  const handle = { proc, userDir, noSandbox, exe, kill: () => { try { proc.kill('SIGKILL'); } catch { /* gone */ } } };
  const file = path.join(userDir, 'DevToolsActivePort');
  const t0 = Date.now();
  let wsUrl = null;
  while (Date.now() - t0 < 25000) {
    if (exited !== null) break;
    try {
      const [port, p] = fs.readFileSync(file, 'utf8').split('\n');
      if (port && p) { wsUrl = `ws://127.0.0.1:${port.trim()}${p.trim()}`; break; }
    } catch { /* not yet */ }
    await sleep(100);
  }
  if (!wsUrl) {
    await shutdown(handle);
    const lib = /error while loading shared libraries:\s*([^\s:]+)/.exec(stderr);
    if (lib) {
      throw new Fail(EXIT.LIBS, `a browser was found but cannot start: a system library is missing (${lib[1]}). Browser: ${exe}. Usual remedies: run \`npx playwright install-deps chromium\` (needs administrator rights, so ask the user first), or use the system Chrome / Edge with --browser <path>, or ask the user which they prefer. Nothing was installed.`, 'missing-system-library', { library: lib[1], browser: exe });
    }
    if (/sandbox/i.test(stderr) && !noSandbox) throw new Fail(EXIT.BROWSER, `the browser did not start (${exe}): ${stderr.trim().split('\n').slice(-3).join(' | ')}`, 'sandbox', { browser: exe });
    throw new Fail(EXIT.BROWSER, `the browser did not start (${exe}).${stderr ? ' ' + stderr.trim().split('\n').slice(-3).join(' | ') : ''}`);
  }
  handle.wsUrl = wsUrl;
  return handle;
}
function cleanDir(dir) {
  for (let i = 0; i < 8; i++) {
    try { fs.rmSync(dir, { recursive: true, force: true }); return; } catch { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 150); }
  }
}
async function shutdown(h) {
  if (!h) return;
  h.kill();
  await sleep(150);
  cleanDir(h.userDir);
}

// ------------------------------------------------------------------------------------------------ fonts
const CJK_CHAR = /[\u2E80-\u312F\u3190-\u9FFF\uAC00-\uD7AF\uF900-\uFAFF\uFF00-\uFFEF\u{20000}-\u{3FFFF}]/u;
const HANGUL = /[\uAC00-\uD7AF\u1100-\u11FF]/;
const KANA = /[\u3040-\u30FF]/;
const CJK_FAMILY = /CJK|Noto (Sans|Serif) (SC|TC|JP|KR|HK)|SimSun|SimHei|YaHei|PingFang|Heiti|Songti|Hiragino|WenQuanYi|WenKai|Source Han|Droid Sans Fallback|Malgun|Meiryo|Yu (Gothic|Mincho)|MS (P?Gothic|P?Mincho)|Kaiti|Fangsong|STSong|STHeiti|STKaiti|Mincho|Zhi Mang|Ma Shan|Long Cang|Liu Jian|Noto Sans (SC|TC|JP|KR)|\b(SC|TC|JP|KR|HK)\b/i;
const GENERIC = new Set(['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-sans-serif', 'ui-serif', 'ui-monospace', '-apple-system', 'blinkmacsystemfont', 'emoji', 'math', 'fangsong']);
const firstFamily = (stack) => (stack || '').split(',')[0].trim().replace(/^["']|["']$/g, '');

// Which font names go into the .pptx. A web font the deck really loaded is used as rendered. When only a local fallback was
// rendered here (DejaVu Sans, Noto Sans CJK, ...), that name would be wrong on the recipient's machine, so the deck's own
// declared stack decides: the first concrete family, skipping generics and system keywords; if nothing concrete is declared
// a generic keyword maps to a common Office font (system-ui and friends: Segoe UI; sans-serif: Arial; serif: Times New
// Roman; monospace: Courier New). The East Asian slot gets the web CJK font that rendered, else the first CJK family of the
// stack, else a standard CJK font for the language (Microsoft YaHei, Microsoft JhengHei, Yu Gothic, Malgun Gothic).
const SYSTEM_KEYWORD = { 'system-ui': 'Segoe UI', 'ui-sans-serif': 'Segoe UI', '-apple-system': 'Segoe UI', blinkmacsystemfont: 'Segoe UI', 'ui-rounded': 'Segoe UI', 'ui-serif': 'Georgia', 'ui-monospace': 'Consolas' };
const GENERIC_FONT = { 'sans-serif': 'Arial', serif: 'Times New Roman', monospace: 'Courier New', cursive: 'Comic Sans MS', fantasy: 'Impact' };
const CJK_DEFAULT = { 'zh-CN': 'Microsoft YaHei', 'zh-TW': 'Microsoft JhengHei', 'ja-JP': 'Yu Gothic', 'ko-KR': 'Malgun Gothic' };
function pickFonts(list, cssStack, lang) {
  const fonts = [...list].sort((a, b) => b.glyphCount - a.glyphCount);
  const stack = (cssStack || '').split(',').map((x) => x.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
  const concrete = stack.filter((x) => !GENERIC.has(x.toLowerCase()) && !SYSTEM_KEYWORD[x.toLowerCase()]);
  // Web fonts report the file's own name ("Noto Sans SC Thin"); use the CSS family it was loaded as.
  for (const f of fonts) {
    const hit = concrete.find((c) => f.familyName.toLowerCase().startsWith(c.toLowerCase()));
    if (hit) f.familyName = hit;
  }
  const web = fonts.filter((f) => f.isCustomFont);
  const webCjk = web.filter((f) => CJK_FAMILY.test(f.familyName));
  const webLat = web.filter((f) => !CJK_FAMILY.test(f.familyName));
  const first = stack[0] ? stack[0].toLowerCase() : '';
  const keyword = stack.map((x) => SYSTEM_KEYWORD[x.toLowerCase()] ?? GENERIC_FONT[x.toLowerCase()]).find(Boolean);
  const declaredLatin = concrete[0] ?? keyword ?? 'Arial';
  const declaredEa = concrete.find((x) => CJK_FAMILY.test(x)) ?? CJK_DEFAULT[lang] ?? CJK_DEFAULT['zh-CN'];
  const localLat = fonts.find((f) => !f.isCustomFont && !CJK_FAMILY.test(f.familyName)) ?? fonts.find((f) => !f.isCustomFont);
  const localCjk = fonts.find((f) => !f.isCustomFont && CJK_FAMILY.test(f.familyName));
  void first;
  return {
    latin: webLat[0]?.familyName ?? declaredLatin,
    ea: webCjk[0]?.familyName ?? declaredEa,
    latinWeb: !!webLat[0], eaWeb: !!webCjk[0], eaDeclared: !!webCjk[0] || concrete.some((x) => CJK_FAMILY.test(x)),
    latinLocal: localLat?.familyName ?? null, eaLocal: localCjk?.familyName ?? null,
    fonts,
  };
}
function langFor(run, htmlLang) {
  const t = run.t;
  if (HANGUL.test(t)) return 'ko-KR';
  if (KANA.test(t)) return 'ja-JP';
  const l = (run.lang || htmlLang || '').toLowerCase();
  if (CJK_CHAR.test(t)) {
    if (/^ja/.test(l)) return 'ja-JP';
    if (/^ko/.test(l)) return 'ko-KR';
    if (/^zh-(tw|hk|hant)/.test(l)) return 'zh-TW';
    return 'zh-CN';
  }
  if (!l) return 'en-US';
  if (!/^[a-z]{2,3}(-[a-z0-9]+)*$/.test(l)) return 'en-US';
  const base = l.split('-')[0];
  const map = { en: 'en-US', zh: 'zh-CN', ja: 'ja-JP', ko: 'ko-KR', de: 'de-DE', fr: 'fr-FR', es: 'es-ES', it: 'it-IT', pt: 'pt-BR', ru: 'ru-RU' };
  return l.includes('-') ? l.replace(/^(\w+)-(\w+)/, (m, a, b) => `${a}-${b.length === 2 ? b.toUpperCase() : b}`) : map[base] || l;
}

// ------------------------------------------------------------------------------------------------ text comparison
const norm = (s) => String(s ?? '').normalize('NFKC').toLowerCase().replace(/[\s\u200b-\u200d\u2060\ufeff\u00ad]+/g, '');
function counts(s) { const m = new Map(); for (const ch of Array.from(s)) m.set(ch, (m.get(ch) ?? 0) + 1); return m; }
function subtract(a, b) { const out = new Map(); for (const [k, v] of a) { const r = v - (b.get(k) ?? 0); if (r > 0) out.set(k, r); } return out; }
const total = (m) => { let n = 0; for (const v of m.values()) n += v; return n; };
function compareText({ inner, got, picture, hidden }) {
  const a = counts(norm(inner));
  const missing = subtract(a, counts(norm(got)));
  const afterPic = subtract(missing, counts(norm(picture)));
  const lost = subtract(afterPic, counts(norm(hidden)));
  const inPicture = total(missing) - total(afterPic);
  const hid = total(afterPic) - total(lost);
  return { inPicture, hidden: hid, lost: total(lost), lostChars: Array.from(lost.keys()).join(''), expected: total(a), found: total(a) - total(missing) };
}
function contextOf(inner, chars) {
  if (!chars) return [];
  const set = new Set(Array.from(chars));
  const out = [];
  for (const line of String(inner).split(/\n+/)) {
    const n = line.normalize('NFKC').toLowerCase();
    if (Array.from(n).some((c) => set.has(c))) out.push(line.trim().slice(0, 80));
    if (out.length >= 3) break;
  }
  return out;
}

// ------------------------------------------------------------------------------------------------ main
async function main() {
  // Known before parsing, so an option error is still reported as JSON when --json was given.
  ARGS = { json: process.argv.slice(2).includes('--json') };
  ARGS = parseArgs(process.argv.slice(2));
  const deckPath = path.resolve(ARGS.deck);
  let stat;
  try { stat = fs.statSync(deckPath); } catch { throw new Fail(EXIT.USAGE, `cannot read ${ARGS.deck}`); }
  if (!stat.isFile()) throw new Fail(EXIT.USAGE, `${ARGS.deck} is not a file`);
  const deckDir = path.dirname(deckPath);
  let base = path.basename(deckPath).replace(/\.[^.]+$/, '') || 'deck';
  if (/^(index|template|slides?|deck|presentation)$/i.test(base) && path.basename(deckDir)) base = path.basename(deckDir);
  const pptxOut = ARGS.noPptx ? null : path.resolve(ARGS.out ?? `${base}.pptx`);
  const pdfOut = ARGS.pdf ? path.resolve(ARGS.pdfOut ?? `${base}.pdf`) : null;
  for (const [p, label] of [[pptxOut, 'pptx'], [pdfOut, 'pdf']]) {
    if (p && fs.existsSync(p) && !ARGS.force) throw new Fail(EXIT.EXISTS, `${p} already exists (use --force to replace it, or --${label === 'pptx' ? 'out' : 'pdf'} <other name>)`);
  }
  if (pptxOut && path.resolve(pptxOut) === deckPath) throw new Fail(EXIT.USAGE, 'the output would overwrite the deck');

  const candidates = findBrowsers(ARGS.browser, deckDir);
  let found = null;
  let handle = null;
  const onSignal = () => { handle?.kill(); if (handle) cleanDir(handle.userDir); process.exit(130); };
  process.on('SIGINT', onSignal); process.on('SIGTERM', onSignal);
  process.on('exit', () => { if (handle) { handle.kill(); cleanDir(handle.userDir); } });
  let cdp = null;
  try {
    const errs = [], fails = [];
    let libFail = null;
    for (const c of candidates) {
      try { handle = await launch(c.exe); found = c; break; } catch (e) { if (!(e instanceof Fail)) throw e; errs.push(e.message); fails.push(e); if (e.reason === 'missing-system-library') libFail ??= e; }
    }
    if (!handle) {
      const sb = fails.find((f) => f.reason === 'sandbox');
      const others = fails.filter((f) => f !== sb).map((f) => f.message);
      if (sb) {
        // The sandbox is the actionable cause (it hits every candidate that gets far enough to start), so it comes first.
        throw new Fail(EXIT.BROWSER, `the browser cannot start because its sandbox is blocked (typical inside a container). Ask the user first, then set DECK_EXPORT_NO_SANDBOX=1: it starts the browser with --no-sandbox, which turns off its security isolation, so use it only for a deck the user trusts, never for one from an unknown source.${libFail ? ' A system library is also missing for another browser candidate, so you may need both remedies together: fix the library (see below) and set DECK_EXPORT_NO_SANDBOX=1.' : ''}\n  Details: ${sb.message}${others.length ? '\n  Other candidates failed too:\n  - ' + others.join('\n  - ') : ''}`, 'sandbox', { ...(sb.extra ?? {}), ...(libFail ? { alsoMissingLibrary: libFail.extra?.library } : {}) });
      }
      throw libFail && !fails.some((f) => !f.reason) ? libFail : new Fail(libFail ? EXIT.LIBS : EXIT.BROWSER, errs.join('\n  '), libFail?.reason, libFail?.extra);
    }
    log(`browser: ${found.exe} (${found.source})`);
    if (handle.noSandbox) log('note: the browser runs with --no-sandbox (root user or DECK_EXPORT_NO_SANDBOX=1)');
    cdp = new Cdp(handle.wsUrl);
    await cdp.open;
    return await run({ cdp, deckPath, deckDir, base, pptxOut, pdfOut, found, handle });
  } finally {
    cdp?.close();
    await shutdown(handle);
    handle = null;
  }
}

async function run({ cdp, deckPath, deckDir, base, pptxOut, pdfOut, found, handle }) {
  const mode = ARGS.mode;
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  const send = (m, p) => cdp.send(m, p, sessionId);
  const warnings = new Map();
  const warn = (w) => warnings.set(w, (warnings.get(w) ?? 0) + 1);
  const consoleErrors = [];
  cdp.on('Runtime.exceptionThrown', (p, sid) => { if (sid === sessionId) consoleErrors.push(p.exceptionDetails?.text); });
  cdp.on('Page.javascriptDialogOpening', (p, sid) => { if (sid === sessionId) send('Page.handleJavaScriptDialog', { accept: false }).catch(() => {}); });
  for (const d of ['Page', 'Runtime', 'DOM', 'CSS']) await send(`${d}.enable`);
  await send('Page.bringToFront').catch(() => {});
  await send('Emulation.setFocusEmulationEnabled', { enabled: true }).catch(() => {});
  // Decks that honour prefers-reduced-motion show their final state straight away; the rest are polled until stable below.
  const REDUCED = [{ name: 'prefers-reduced-motion', value: 'reduce' }];
  await send('Emulation.setEmulatedMedia', { features: REDUCED }).catch(() => {});
  const VW = 1920, VH = 1080;
  const setViewport = (w, h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false, screenWidth: w, screenHeight: h });
  await setViewport(VW, VH);
  const ev = async (expression, awaitPromise = false) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise });
    if (r.exceptionDetails) throw new Error(`page script: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    return r.result.value;
  };

  // ---- load
  const loaded = new Promise((res) => { cdp.on('Page.loadEventFired', (p, sid) => { if (sid === sessionId) res(); }); });
  const nav = await send('Page.navigate', { url: pathToFileURL(deckPath).href });
  if (nav.errorText) throw new Fail(EXIT.BROWSER, `the deck did not load: ${nav.errorText}`);
  let loadTimer;
  await Promise.race([loaded, new Promise((res) => { loadTimer = setTimeout(res, 12000); })]);
  clearTimeout(loadTimer);
  await ev('document.fonts.ready.then(() => true)', true).catch(() => {});
  await ev(`(${installScx.toString()})()`);
  await ev('__scx.prep()');
  await sleep(300);

  let st = null;
  for (let i = 0; i < 40 && !st; i++) { st = await ev('__scx.state()'); if (!st) await sleep(150); }
  if (!st) throw new Fail(EXIT.BROWSER, 'no slides found: the deck uses none of the three paging mechanisms (<deck-stage>, .slide with .active, scroll-snap sections)');
  const totalSlides = st.total;
  const via = st.via;
  const pick = parseSlides(ARGS.slides, totalSlides);
  const wanted = [...Array(totalSlides).keys()].filter((i) => !pick || pick.has(i));
  log(`deck: ${totalSlides} slide${totalSlides === 1 ? '' : 's'} (paging: ${via}); exporting ${wanted.length}, mode ${mode}`);

  const KEYS = {
    next: [{ key: 'ArrowRight', code: 'ArrowRight', vk: 39 }, { key: 'ArrowDown', code: 'ArrowDown', vk: 40 }, { key: 'PageDown', code: 'PageDown', vk: 34 }, { key: ' ', code: 'Space', vk: 32, text: ' ' }],
    prev: [{ key: 'ArrowLeft', code: 'ArrowLeft', vk: 37 }, { key: 'ArrowUp', code: 'ArrowUp', vk: 38 }, { key: 'PageUp', code: 'PageUp', vk: 33 }],
    home: [{ key: 'Home', code: 'Home', vk: 36 }],
  };
  const press = async (k) => {
    const o = { key: k.key, code: k.code, windowsVirtualKeyCode: k.vk, nativeVirtualKeyCode: k.vk };
    await send('Input.dispatchKeyEvent', { type: 'keyDown', ...o, ...(k.text ? { text: k.text } : {}) });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', ...o });
  };
  const indexNow = async () => (await ev('__scx.state()'))?.index ?? -1;
  async function waitIndex(target, ms) {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { if ((await indexNow()) === target) return true; await sleep(80); }
    return (await indexNow()) === target;
  }
  // Judge success by the slide really changing.
  // Step to a slide. Keys may reveal a build step instead of changing the slide: any progress (the slide's fingerprint
  // changes) keeps pressing; only a press that changes neither the slide nor the fingerprint counts as ignored.
  async function goto(target) {
    for (let guard = 0; guard < 400; guard++) {
      const cur = await indexNow();
      if (cur === target) return;
      const dir = target > cur ? 'next' : 'prev';
      const want = cur + (dir === 'next' ? 1 : -1);
      if (target === 0 && cur > 1) { await press(KEYS.home[0]); if (await waitIndex(0, 1500)) continue; }
      let moved = false, ignored = 0, presses = 0;
      let sig = await ev('__scx.signature()');
      while (!moved && presses < 120) {
        const alt = ignored >= 3 ? KEYS[dir][(ignored - 2) % KEYS[dir].length] : KEYS[dir][0];
        await press(alt);
        presses++;
        let progressed = false;
        const t0 = Date.now();
        while (Date.now() - t0 < 900) {
          if ((await indexNow()) === want) { moved = true; break; }
          const s2 = await ev('__scx.signature()');
          if (s2 !== sig) { sig = s2; progressed = true; await sleep(150); }
          else await sleep(80);
          if (progressed && Date.now() - t0 > 250) break;
        }
        if (moved) break;
        if (progressed) { ignored = 0; continue; }
        ignored++;
        if (ignored > 3 + KEYS[dir].length) break;
      }
      if (!moved && via === 'geometry') {
        await ev(`__scx.scrollTo(${want})`);
        if (await waitIndex(want, 1500)) moved = true;
      }
      if (!moved) throw new Fail(EXIT.BROWSER, `could not step from slide ${cur + 1} to slide ${want + 1}: the keyboard did not change the slide (deck mechanism: ${via})`);
    }
  }
  // Wait until the slide is quiet: animations finished, images decoded, and the slide's fingerprint unchanged for a while.
  async function settle() {
    for (let i = 0; i < 3; i++) { await ev('__scx.settle()'); await sleep(60); }
    await ev('Promise.all([document.fonts.ready, new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))]).then(() => true)', true);
    for (let i = 0; i < 60; i++) {
      const left = await ev(`(() => { const el = __scx.slideEl(__scx.state().index); return el ? __scx.pending(el) : 0; })()`);
      if (!left) break;
      await sleep(100);
    }
    let sig = await ev('__scx.signature()');
    let stableSince = Date.now();
    const t0 = Date.now();
    while (Date.now() - t0 < 6000) {
      await sleep(120);
      await ev('__scx.settle()');
      const s2 = await ev('__scx.signature()');
      if (s2 !== sig) { sig = s2; stableSince = Date.now(); }
      else {
        // Nothing running and all text fully opaque: no entrance effect is waiting, so a short quiet period is enough.
        const [, n, sum, anims] = sig.split(':').map(Number); // index : texts : opacity sum : animations : text hash
        const idle = anims === 0 && sum === n * 20;
        if (Date.now() - stableSince >= (idle ? 240 : 600)) break;
      }
    }
  }
  const png = async (clip, { scale = ARGS.scale, format = 'png', quality = 90 } = {}) => {
    const r = await send('Page.captureScreenshot', { format, ...(format === 'jpeg' ? { quality } : {}), clip: { x: clip.x, y: clip.y, width: clip.w, height: clip.h, scale }, captureBeyondViewport: false });
    return Buffer.from(r.data, 'base64');
  };

  // start at the first slide
  if (st.index !== 0) await goto(0);

  const images = new Map(); // key -> { data, ext, w, h }
  const imgKey = (buf, ext) => {
    const key = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 16) + '.' + ext;
    if (!images.has(key)) { const sz = imageSize(buf, ext); images.set(key, { data: buf, ext, w: sz?.w ?? 0, h: sz?.h ?? 0 }); }
    return key;
  };
  const slides = [];   // for the writer
  const records = [];  // reporting
  const fontFailed = new Set();
  const fontUse = new Map(); // family -> { custom, chars, renderedAs: Set }
  const pdfPages = []; // per-slide print results
  const pdfWhole = via === 'deck-stage';
  let deckW = 0, deckH = 0;
  let unsteady = 0;
  let title = '';

  for (const idx of wanted) {
    await goto(idx);
    await settle();
    // Some decks (scroll-snap, geometry) drift to a neighbour while the page settles; never capture the wrong slide.
    for (let tries = 0; (await indexNow()) !== idx; tries++) {
      if (tries >= 4) throw new Fail(EXIT.BROWSER, `could not hold slide ${idx + 1}: the deck keeps moving to another slide while it settles`);
      if (via === 'geometry') await ev(`__scx.scrollTo(${idx})`); else await goto(idx);
      await settle();
    }
    const m = await ev(`__scx.extract(${JSON.stringify({ mode, canvas: deckW ? { w: deckW, h: deckH } : null })})`);
    try {
      if (!deckW) { deckW = m.w; deckH = m.h; title = m.title; }
      else if (m.w !== deckW || m.h !== deckH) warn(`slide ${idx + 1} is ${m.w}x${m.h}, the first slide is ${deckW}x${deckH}: kept at the first size`);
      for (const w of m.warnings) warn(`slide ${idx + 1}: ${w}`);
      const clip = { x: m.rect.x + m.scroll.x, y: m.rect.y + m.scroll.y, w: m.rect.w, h: m.rect.h };

      // platform fonts per text-bearing element
      const fontOf = new Map();
      if (m.fontEls.length) {
        const doc = await send('DOM.getDocument', { depth: 0 });
        for (const id of m.fontEls) {
          const q = await send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: `[data-sc-i="${id}"]` });
          if (!q.nodeId) continue;
          const f = await send('CSS.getPlatformFontsForNode', { nodeId: q.nodeId }).catch(() => ({ fonts: [] }));
          fontOf.set(id, f.fonts ?? []);
        }
      }
      const askedHere = new Map(); // declared first family -> sample text, to tell a real web-font failure from a normal fallback
      const finishRun = (r) => {
        r.lang = langFor(r, m.htmlLang);
        const pf = pickFonts(fontOf.get(r.el) ?? [], r.family, r.lang);
        const hasCjk = CJK_CHAR.test(r.t);
        r.latin = pf.latin; r.cs = pf.latin;
        if (hasCjk || pf.eaDeclared) r.ea = pf.ea; // no East Asian slot for plain Latin text unless the deck's stack names a CJK font
        const hasOther = /[^\s\p{P}]/u.test(r.t.replace(new RegExp(CJK_CHAR.source, 'gu'), ''));
        const nCjk = r.t.replace(new RegExp(CJK_CHAR.source, 'gu'), '').length;
        for (const [name, n, on, web, local] of [[pf.latin, nCjk, hasOther || !hasCjk, pf.latinWeb, pf.latinLocal], [pf.ea, r.t.length - nCjk, hasCjk, pf.eaWeb, pf.eaLocal]]) {
          if (!on || !name) continue;
          const u = fontUse.get(name) ?? { custom: false, chars: 0, renderedAs: new Set(), failed: false };
          u.chars += n;
          if (web) u.custom = true; else if (local && local.toLowerCase() !== name.toLowerCase()) u.renderedAs.add(local);
          fontUse.set(name, u);
        }
        const asked = firstFamily(r.family);
        if ((hasOther || !hasCjk) && asked && !GENERIC.has(asked.toLowerCase()) && !pf.latinWeb && !askedHere.has(asked)) askedHere.set(asked, r.t.trim().slice(0, 40));
        delete r.el; delete r.family;
      };
      const finishParas = (paras) => { for (const p of paras) for (const r of p.runs) finishRun(r); };
      for (const it of m.items) {
        if (it.kind === 'text') finishParas(it.paras);
        if (it.kind === 'table') for (const row of it.rows) for (const c of row.cells) finishParas(c.paras ?? []);
      }
      // A declared web font that was not rendered is a real failure only if the deck really asked the network for it (an
      // @font-face that never loaded, or a font stylesheet link naming it). Plain fallback of CJK glyphs is not a failure.
      for (const [fam, sample] of askedHere) {
        const st = await ev(`__scx.webFontState(${JSON.stringify(fam)})`).catch(() => 'none');
        if (st !== 'none' && st !== 'loaded' && !fontFailed.has(fam)) { fontFailed.add(fam); warn(`slide ${idx + 1}: the web font "${fam}" did not load here (offline or blocked), so "${sample}" was drawn in a fallback face (first seen here; later slides may be affected too); the .pptx still names "${fam}"`); }
      }

      const slide = { index: idx, notes: m.notes.length ? m.notes : await ev(`__scx.speakerNotes(${idx})`), items: [], bg: null, bgPic: null };
      const rec = { index: idx, text: 0, tables: 0, shapes: 0, pictures: 0, links: 0, picText: m.picText, generated: m.generated, hidden: m.hiddenText, hiddenList: m.hidden, displayNone: m.displayNone, revealed: m.revealed, inner: m.inner, notes: slide.notes, textChars: 0 };

      if (mode === 'image') {
        const buf = await png(clip);
        let data = buf, ext = 'png';
        if (buf.length > 2.5e6) { data = await png(clip, { format: 'jpeg', quality: 92 }); ext = 'jpg'; }
        slide.bgPic = { x: 0, y: 0, w: m.w, h: m.h, img: imgKey(data, ext), descr: m.inner.replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n').trim() || `Slide ${idx + 1}` };
        rec.pictures = 1;
      } else {
        if (mode === 'hybrid') {
          // The text-hiding style is on now. Capture twice with a pause: two different pictures mean something was still
          // changing (a fade of the hidden text, an animation), so retry; if it never settles, say so and fail the run.
          let buf = null, steady = false;
          for (let tries = 0; tries < 4 && !steady; tries++) {
            await ev('__scx.quiet(1500)', true);
            const a = await png(clip);
            await sleep(120);
            const b = await png(clip);
            buf = b; steady = a.equals(b);
          }
          if (!steady) { warn(`slide ${idx + 1}: the background picture kept changing between two captures, so it may still show faint traces of the text (retried 4 times)`); unsteady++; }
          let data = buf, ext = 'png';
          if (buf.length > 2.5e6) { data = await png(clip, { format: 'jpeg', quality: 92 }); ext = 'jpg'; }
          slide.bgPic = { x: 0, y: 0, w: m.w, h: m.h, img: imgKey(data, ext), descr: `Slide ${idx + 1} background; its text is in the editable text boxes.` };
          rec.pictures = 1;
        } else {
          slide.bg = m.bg;
          // What the deck paints behind the slide element (a page-level canvas, gradient or picture) becomes a background picture.
          if (!m.covers) {
            await ev('__scx.backdrop(true)');
            try {
              if (!pngSolidColor(await png(clip, { scale: 1 }))) {
                let data = await png(clip), ext = 'png';
                if (data.length > 2.5e6) { data = await png(clip, { format: 'jpeg', quality: 92 }); ext = 'jpg'; }
                slide.bgPic = { x: 0, y: 0, w: m.w, h: m.h, img: imgKey(data, ext), descr: `Slide ${idx + 1} background` };
                rec.pictures++;
                warn('captured as a picture: page background behind the slide');
              }
            } finally { await ev('__scx.backdrop(false)'); }
          }
        }
        let n = 0;
        for (const it of m.items) {
          n++;
          if (it.kind === 'pic') {
            await ev(`__scx.isoOn(${it.iso}, ${it.deep ? 'true' : 'false'})`);
            await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
            let buf;
            try { buf = await png({ x: clip.x + it.x, y: clip.y + it.y, w: it.w, h: it.h }); } finally {
              await send('Emulation.setDefaultBackgroundColorOverride', {});
              await ev('__scx.isoOff()');
            }
            slide.items.push({ kind: 'pic', x: it.x, y: it.y, w: it.w, h: it.h, img: imgKey(buf, 'png'), name: `Picture ${n}`, descr: it.descr || '' });
            rec.pictures++;
            for (const reason of it.reasons ?? []) warn(`captured as a picture: ${reason}`);
          } else if (it.kind === 'text') {
            slide.items.push({ ...it, name: `Text ${n}` });
            rec.text++; rec.textChars += it.text.length;
            for (const p of it.paras) for (const r of p.runs) if (r.href) rec.links++;
          } else if (it.kind === 'table') {
            slide.items.push({ ...it, name: `Table ${n}` });
            rec.tables++;
            for (const row of it.rows) for (const c of row.cells) for (const p of c.paras ?? []) for (const r of p.runs) if (r.href) rec.links++;
          } else { slide.items.push(it); rec.shapes++; }
        }
      }
      if (ARGS.keepScreens) {
        const dir = path.resolve(ARGS.keepScreens);
        fs.mkdirSync(dir, { recursive: true });
        const nn = String(idx + 1).padStart(2, '0');
        if (mode === 'hybrid' && slide.bgPic) { const im = images.get(slide.bgPic.img); if (im) fs.writeFileSync(path.join(dir, `slide-${nn}-background.${im.ext === 'jpg' ? 'jpg' : 'png'}`), im.data); }
        // the slide as the browser shows it: switch the text-hiding style off for one capture, then back on
        await ev('(() => { if (__scx.hideStyle) __scx.hideStyle.disabled = true; })()');
        await ev('__scx.quiet(1500)', true);
        const ref = mode === 'image' && slide.bgPic ? images.get(slide.bgPic.img)?.data : await png(clip);
        if (ref) fs.writeFileSync(path.join(dir, `slide-${nn}.png`), ref);
        await ev('(() => { if (__scx.hideStyle) __scx.hideStyle.disabled = false; })()');
        await ev('__scx.quiet(1500)', true);
      }
      slide.text = [];
      slides.push(slide);
      records.push(rec);
      log(`  slide ${idx + 1}/${totalSlides}: ${rec.text} text boxes, ${rec.tables} tables, ${rec.shapes} shapes, ${rec.pictures} pictures`);
    } finally {
      await ev('__scx.cleanup()').catch(() => {});
    }

    if (pdfOut && !pdfWhole) {
      pdfPages.push(await printSlide(idx, m));
    }
  }

  // ---- print one slide to PDF (vector); falls back to a picture page
  async function printSlide(idx, m) {
    const wantText = norm(m.inner).length > 0;
    let result = null;
    try {
      await send('Emulation.setEmulatedMedia', { media: 'screen', features: REDUCED }).catch(() => {});
      await ev('__scx.reveal()');
      const r = await send('Page.printToPDF', { paperWidth: m.w / 96, paperHeight: m.h / 96, marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0, printBackground: true, preferCSSPageSize: false, pageRanges: '1', displayHeaderFooter: false });
      const buf = Buffer.from(r.data, 'base64');
      const s = pdfStats(buf);
      if (s && s.pages === 1 && (!wantText || s.withText === 1)) result = { buf, vector: true };
      else warn(`slide ${idx + 1}: the printed page did not pass the check (pages ${s?.pages}, text ${s?.withText}); a picture page is used in the PDF`);
    } catch (e) {
      warn(`slide ${idx + 1}: printing failed (${e.message}); a picture page is used in the PDF`);
    } finally {
      // printing leaves the page laid out for the paper: restore the screen layout (some decks resize themselves on it)
      await send('Emulation.setEmulatedMedia', { media: '', features: REDUCED }).catch(() => {});
      await send('Emulation.clearDeviceMetricsOverride').catch(() => {});
      await setViewport(VW + 1, VH + 1).catch(() => {});
      await setViewport(VW, VH).catch(() => {});
      await sleep(150);
    }
    if (!result) {
      await sleep(300);
      const jpeg = await png({ x: m.rect.x + m.scroll.x, y: m.rect.y + m.scroll.y, w: m.rect.w, h: m.rect.h }, { format: 'jpeg', quality: 92 });
      const sz = imageSize(jpeg, 'jpg');
      result = { buf: imagePdf([{ jpeg, w: sz.w, h: sz.h, wpt: Math.round(m.w * 0.75 * 100) / 100, hpt: Math.round(m.h * 0.75 * 100) / 100 }]), vector: false };
    }
    await ev('__scx.cleanup()').catch(() => {});
    return result;
  }

  // ---- PDF
  let pdfInfo = null;
  if (pdfOut) {
    let out = null, vector = 0, pictures = 0;
    if (pdfWhole) {
      await goto(0).catch(() => {});
      await settle();
      const ranges = pick ? wanted.map((i) => i + 1).join(',') : '';
      try {
        const r = await send('Page.printToPDF', { paperWidth: deckW / 96, paperHeight: deckH / 96, marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0, printBackground: true, preferCSSPageSize: false, displayHeaderFooter: false, ...(ranges ? { pageRanges: ranges } : {}) });
        const buf = Buffer.from(r.data, 'base64');
        const s = pdfStats(buf);
        if (s && s.pages === wanted.length) { out = buf; vector = s.pages; } else warn(`the printed PDF has ${s?.pages} pages for ${wanted.length} slides; picture pages are used instead`);
      } catch (e) { warn(`printing the deck failed (${e.message}); picture pages are used instead`); }
    } else {
      const bufs = pdfPages.map((p) => p.buf);
      vector = pdfPages.filter((p) => p.vector).length; pictures = pdfPages.length - vector;
      out = bufs.length === 1 ? bufs[0] : mergePdfs(bufs);
      if (!out) warn('the printed pages could not be merged; picture pages are used instead');
    }
    if (!out) {
      // picture pages from the slide images
      const pages = [];
      for (const idx of wanted) {
        await goto(idx); await settle();
        const m = await ev(`__scx.extract(${JSON.stringify({ mode: 'image' })})`);
        const jpeg = await png({ x: m.rect.x + m.scroll.x, y: m.rect.y + m.scroll.y, w: m.rect.w, h: m.rect.h }, { format: 'jpeg', quality: 92 });
        const sz = imageSize(jpeg, 'jpg');
        pages.push({ jpeg, w: sz.w, h: sz.h, wpt: Math.round(m.w * 0.75 * 100) / 100, hpt: Math.round(m.h * 0.75 * 100) / 100 });
        await ev('__scx.cleanup()');
      }
      out = imagePdf(pages); vector = 0; pictures = pages.length;
    }
    fs.mkdirSync(path.dirname(pdfOut), { recursive: true });
    fs.writeFileSync(pdfOut, out);
    const s = pdfStats(out);
    pdfInfo = { file: pdfOut, pages: s?.pages ?? wanted.length, vectorPages: vector, picturePages: pictures, textPages: s?.withText ?? 0, bytes: out.length };
  }

  // ---- pptx
  let pptxInfo = null;
  let check = null;
  const textReport = [];
  let lost = 0;
  if (pptxOut) {
    const deck = { title: title || base, w: deckW, h: deckH, slides, images, themeFont: [...fontUse.entries()].sort((a, b) => b[1].chars - a[1].chars)[0]?.[0] ?? 'Arial' };
    const { buffer } = buildPptx(deck);
    fs.mkdirSync(path.dirname(pptxOut), { recursive: true });
    fs.writeFileSync(pptxOut, buffer);
    // self-check on the bytes that were written
    const back = fs.readFileSync(pptxOut);
    check = checkPptx(back, { slides: slides.length, w: deckW, h: deckH });
    // independent text check: the browser's innerText against the text read back from the file
    slides.forEach((s, k) => {
      const rec = records[k];
      const got = mode === 'image' ? check.alt?.[k]?.join('\n') ?? '' : (check.slides[k] ?? []).join('\n');
      const pic = [...rec.picText.map((p) => p.text)].join('');
      const cmp = compareText({ inner: rec.inner, got, picture: pic, hidden: rec.hidden });
      const notesWant = norm((rec.notes ?? []).join(''));
      const notesGot = norm((check.notes[k] ?? []).join(''));
      const notesLost = notesWant !== notesGot;
      // Text that the deck hides (opacity 0, clipped, ...) is in neither the text boxes nor the picture. A little is normal
      // (a visually hidden label); more than 12 characters or 5% of the slide's text makes the run fail.
      const ambientChars = (rec.hiddenList ?? []).filter((h) => /^moved out of view by an ambient/.test(h.why)).reduce((n, h) => n + Array.from(h.text).length, 0);
      const hiddenSig = cmp.hidden - Math.min(ambientChars, cmp.hidden) > Math.max(12, Math.round(0.05 * cmp.expected));
      lost += cmp.lost + (notesLost ? 1 : 0) + (hiddenSig ? cmp.hidden - Math.min(ambientChars, cmp.hidden) : 0);
      textReport.push({ slide: rec.index + 1, expected: cmp.expected, inTextBoxes: cmp.found, inPictureOnly: cmp.inPicture, hiddenInDeck: cmp.hidden, hiddenSignificant: hiddenSig,
        hiddenDetail: (rec.hiddenList ?? []).map((h) => ({ why: h.why, chars: Array.from(h.text).length, sample: h.text.slice(0, 60) })),
        revealed: (rec.revealed ?? []).map((r) => ({ text: r.text, why: r.why })), displayNone: rec.displayNone ?? [], lost: cmp.lost, lostChars: cmp.lostChars, lostNear: contextOf(rec.inner, cmp.lostChars), notesOk: !notesLost });
    });
    pptxInfo = { file: pptxOut, bytes: buffer.length, parts: check.stats.parts, errors: check.errors, warnings: check.warnings };
  }

  // ---- summary
  const fonts = [...fontUse.entries()].sort((a, b) => b[1].chars - a[1].chars).map(([family, u]) => ({ family, webFont: u.custom, chars: u.chars, declared: !u.custom, renderedAs: [...u.renderedAs] }));
  const sum = (k) => records.reduce((a, r) => a + r[k], 0);
  const picByReason = {};
  for (const r of records) for (const p of r.picText) { picByReason[p.reason] = (picByReason[p.reason] ?? 0) + Array.from(p.text).length; }
  const genCount = records.reduce((a, r) => a + r.generated.length, 0);
  for (const r of records) if (r.revealed?.length) warn(`slide ${r.index + 1}: ${r.revealed.length} element(s) were still hidden at the start of an entrance effect (fully transparent or visibility:hidden, with layout space) and were shown for the export, e.g. "${r.revealed[0].text}"`);
  const noteCount = records.filter((r) => r.notes.length).length;
  const summary = {
    deck: deckPath, browser: found.exe, mode, paging: via, slides: slides.length, totalSlides, size: { w: deckW, h: deckH, unit: 'px (1 px = 1 pt in the pptx)' },
    pptx: pptxInfo, pdf: pdfInfo,
    counts: { textBoxes: sum('text'), tables: sum('tables'), shapes: sum('shapes'), pictures: sum('pictures'), links: sum('links'), notesSlides: noteCount, images: images.size },
    textLeftInPicture: { characters: Object.values(picByReason).reduce((a, b) => a + b, 0), byReason: picByReason, generatedContent: genCount,
      bySlide: records.map((r) => { const by = {}; for (const p of r.picText) by[p.reason] = (by[p.reason] ?? 0) + Array.from(p.text).length; return { slide: r.index + 1, characters: Object.values(by).reduce((a, b) => a + b, 0), byReason: by, generated: r.generated.length }; }).filter((x) => x.characters || x.generated) },
    fonts, warnings: [...warnings].map(([w, n]) => (n > 1 ? `${w} (x${n})` : w)),
    textCheck: pptxOut ? { lost, perSlide: textReport } : null,
    consoleErrors: consoleErrors.filter(Boolean).slice(0, 5),
  };
  summary.exit = (lost > 0 || unsteady > 0 || (pptxInfo && pptxInfo.errors.length)) ? EXIT.LOST : EXIT.OK;
  if (ARGS.json) console.log(JSON.stringify(summary, null, 2)); else printSummary(summary);
  return summary.exit;
}

function printSummary(s) {
  const L = [];
  L.push('');
  L.push(`deck-export: ${path.basename(s.deck)}  ->  mode ${s.mode}, ${s.slides} slide${s.slides === 1 ? '' : 's'}${s.slides !== s.totalSlides ? ` of ${s.totalSlides}` : ''}, ${s.size.w}x${s.size.h} px (1 px = 1 pt in the pptx) (paging: ${s.paging})`);
  if (s.pptx) L.push(`  pptx   ${s.pptx.file}  (${(s.pptx.bytes / 1024).toFixed(0)} KB, ${s.pptx.parts} parts)`);
  if (s.pdf) L.push(`  pdf    ${s.pdf.file}  (${(s.pdf.bytes / 1024).toFixed(0)} KB, ${s.pdf.pages} pages: ${s.pdf.vectorPages} vector${s.pdf.picturePages ? `, ${s.pdf.picturePages} picture-only` : ''}; ${s.pdf.textPages} with selectable text)`);
  const c = s.counts;
  L.push(`  text boxes ${c.textBoxes}, tables ${c.tables}, shapes ${c.shapes}, pictures ${c.pictures} (${c.images} distinct images), links ${c.links}, notes on ${c.notesSlides} slide${c.notesSlides === 1 ? '' : 's'}`);
  const t = s.textLeftInPicture;
  if (s.mode === 'image') L.push('  text: none is editable in this mode; each slide\'s text is in the picture\'s alt text');
  else if (t.characters || t.generatedContent) {
    L.push(`  text left in the picture (not editable): ${t.characters} characters${Object.keys(t.byReason).length ? ' (' + Object.entries(t.byReason).map(([k, v]) => `${k}: ${v}`).join(', ') + ')' : ''}${t.generatedContent ? `; ${t.generatedContent} generated-content string(s) (::before/::after)` : ''}`);
    for (const x of t.bySlide ?? []) L.push(`    slide ${x.slide}: ${x.characters} character(s) (${Object.entries(x.byReason).map(([k, v]) => `${k}${Object.keys(x.byReason).length > 1 ? ' ' + v : ''}`).join(', ') || 'generated content'})${x.generated ? `, ${x.generated} generated-content string(s) (::before/::after)` : ''}`);
  } else L.push('  text left in the picture: none');
  if (s.pptx && s.mode !== 'image') {
    L.push(`  fonts the recipient needs installed (the .pptx does not embed fonts):`);
    for (const f of s.fonts) L.push(`    - ${f.family}${f.webFont ? '  [web font from the deck: install it, otherwise PowerPoint substitutes]' : f.renderedAs.length ? `  [named from the deck's font stack; this machine drew it with ${f.renderedAs.join(', ')}, a local fallback, so the .pptx names the deck's font instead]` : ''}`);
    L.push('    (rule: a web font the deck loaded is used as rendered; otherwise the first concrete family of the deck\'s font stack; system-ui becomes Segoe UI; East Asian text gets the CJK family of the stack or a standard one for its language)');
    if (!s.fonts.length) L.push('    (none: no text boxes)');
  }
  if (s.pptx) {
    L.push(`  checks: package ${s.pptx.errors.length ? 'FAILED' : 'ok'}${s.pptx.errors.length ? '' : ' (zip, content types, relationships, XML, ids, element order, images)'}; text ${s.textCheck.lost ? `LOST ${s.textCheck.lost} character(s)` : 'complete'}`);
    for (const e of s.pptx.errors.slice(0, 10)) L.push(`    package error: ${e}`);
    for (const r of s.textCheck.perSlide.filter((r) => r.lost || !r.notesOk)) {
      if (r.lost) L.push(`    slide ${r.slide}: LOST ${r.lost} char(s) "${r.lostChars.slice(0, 40)}"${r.lostNear.length ? ' near: ' + r.lostNear.map((x) => `"${x}"`).join(', ') : ''}`);
      if (!r.notesOk) L.push(`    slide ${r.slide}: speaker notes differ from the deck`);
    }
    for (const r of s.textCheck.perSlide) {
      if (r.hiddenInDeck > 0) L.push(`    slide ${r.slide}: ${r.hiddenInDeck} character(s) are hidden in the deck and not exported${r.hiddenSignificant ? ' (SIGNIFICANT: counted as lost)' : ''}: ${r.hiddenDetail.map((h) => `${h.why} "${h.sample}"`).slice(0, 3).join('; ')}`);
      if (r.displayNone.length) L.push(`    slide ${r.slide}: display:none text, information only (${r.displayNone.length} block(s)): ${r.displayNone.slice(0, 2).map((d) => `"${d.sample}"`).join(', ')}`);
    }
    const inPic = s.textCheck.perSlide.reduce((a, r) => a + r.inPictureOnly, 0);
    if (inPic && s.mode !== 'image') L.push(`    ${inPic} character(s) are in the picture only (listed above), none lost`);
  }
  if (s.warnings.length) { L.push('  warnings:'); for (const w of s.warnings) L.push(`    - ${w}`); }
  if (s.mode !== 'image' && s.pptx) L.push('  note: SVG drawings are pictures (their plain labels are text boxes); animations and transitions are not exported; the .pptx has not been opened in PowerPoint by this tool.');
  console.log(L.join('\n'));
}

main().then((code) => { process.exitCode = code; }, (e) => {
  if (e instanceof Fail) { console.error(`deck-export: ${e.message}`); process.exitCode = e.code; if (ARGS?.json) console.log(JSON.stringify({ error: e.message, reason: e.reason ?? ({ 2: 'usage', 3: 'no-browser', 4: 'browser-or-deck', 5: 'output-exists' }[e.code] ?? 'error'), ...(e.extra ?? {}), exit: e.code }, null, 2)); if (e.code === EXIT.USAGE && !/readable|read |overwrite/.test(e.message)) console.error(USAGE); }
  else { console.error(`deck-export: unexpected error: ${e.stack || e.message}`); process.exitCode = EXIT.BROWSER; }
});
void fileURLToPath; void spawnSync;
