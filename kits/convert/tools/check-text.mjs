#!/usr/bin/env node
// check-text.mjs: static check that every string of a transcript appears in a finished HTML deck.
//
//   node tools/check-text.mjs <deck.html> <transcript.md> [--json] [--strict-slides]
//
// The transcript (written by the agent before building, see images-prep.mjs) has one "## Slide N" section per
// slide. In a section, every list line "- [role] text" is a string that must be in the deck, and every cell of a
// markdown table row ("| a | b |") too. Not checked: "### Estimated" and "### Uncertain" subsections, lines
// whose role is est / estimated / meta / skip, lines in parentheses "- (...)", HTML comments, fenced code.
//
// Matching: the deck's scripts, styles and comments are removed, tags are removed (inline tags join, block tags
// and <br> separate), entities are decoded; both sides are Unicode-normalised (NFKC, so full-width letters,
// digits and most punctuation become half-width), curly quotes, dashes, the ellipsis and CJK full stops are
// unified, case is ignored, and whitespace is ignored altogether (so line breaks, CJK/Latin spacing and
// "ab  c" vs "abc" do not matter). A "[?]" marker in the transcript is ignored; "[illegible]" matches any
// stretch (the pieces around it must appear in order). A leading bullet or "1." marker may be missing in the deck
// (lists draw their own).
//
// Per slide: the string must be inside the deck slide with the same number (elements with class "slide", in
// order). A string found only on another slide is reported as "misplaced" (a warning; with --strict-slides an
// error). Without any ".slide" element the whole deck counts as one slide.
//
// A transcript with sections but no strings (an unfilled skeleton) fails: "transcript has no strings: fill it first".
//
// Zero dependencies; Node 18 or newer. Exit codes: 0 every string found | 1 something missing or no strings | 2 usage or file error.

import fs from 'node:fs';

const argv = process.argv.slice(2);
const json = argv.includes('--json');
const strictSlides = argv.includes('--strict-slides');
const pos = argv.filter((a) => !a.startsWith('--'));
if (pos.length !== 2 || argv.includes('--help')) {
  console.error('usage: node tools/check-text.mjs <deck.html> <transcript.md> [--json] [--strict-slides]');
  process.exit(argv.includes('--help') ? 0 : 2);
}
let deckHtml, transcript;
try { deckHtml = fs.readFileSync(pos[0], 'utf8'); transcript = fs.readFileSync(pos[1], 'utf8'); }
catch (e) { console.error(`cannot read: ${e.message}`); process.exit(2); }

// ---- HTML -> text ---------------------------------------------------------------------------------
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ensp: ' ', emsp: ' ', thinsp: ' ', hellip: '…', mdash: '—', ndash: '–',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', laquo: '«', raquo: '»', middot: '·', bull: '•', copy: '©', reg: '®', trade: '™', times: '×', divide: '÷',
  deg: '°', plusmn: '±', euro: '€', pound: '£', yen: '¥', cent: '¢', sect: '§', para: '¶', larr: '←', rarr: '→', uarr: '↑', darr: '↓', shy: '' };
const LATIN1 = 'nbsp iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy reg macr deg plusmn sup2 sup3 acute micro para middot cedil sup1 ordm raquo frac14 frac12 frac34 iquest Agrave Aacute Acirc Atilde Auml Aring AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute Icirc Iuml ETH Ntilde Ograve Oacute Ocirc Otilde Ouml times Oslash Ugrave Uacute Ucirc Uuml Yacute THORN szlig agrave aacute acirc atilde auml aring aelig ccedil egrave eacute ecirc euml igrave iacute icirc iuml eth ntilde ograve oacute ocirc otilde ouml divide oslash ugrave uacute ucirc uuml yacute thorn yuml'.split(' ');
LATIN1.forEach((n, i) => { NAMED[n] = String.fromCodePoint(160 + i); });
Object.assign(NAMED, { nbsp: ' ', shy: '', OElig: 'Œ', oelig: 'œ', Scaron: 'Š', scaron: 'š', Yuml: 'Ÿ', euro: '€', trade: '™', hellip: '…', bull: '•' });
const decode = (s) => s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z][a-z0-9]*));/gi, (m, d, h, n) => {
  try {
    if (d) return String.fromCodePoint(Number(d));
    if (h) return String.fromCodePoint(parseInt(h, 16));
  } catch { return m; }
  return Object.hasOwn(NAMED, n) ? NAMED[n] : Object.hasOwn(NAMED, n.toLowerCase()) ? NAMED[n.toLowerCase()] : m;
});
const INLINE = /^(?:a|abbr|b|bdi|bdo|cite|code|data|del|dfn|em|i|ins|kbd|mark|q|s|samp|small|span|strong|sub|sup|time|u|var|wbr|font|tspan)$/i;
function htmlToText(html) {
  let s = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<\/?([a-zA-Z][\w:-]*)\b(?:"[^"]*"|'[^']*'|[^'">])*>/g, (m, tag) => (INLINE.test(tag) ? '' : ' '));
  return decode(s);
}

// ---- normalisation ---------------------------------------------------------------------------------
const MAP = new Map(Object.entries({ '“': '"', '”': '"', '„': '"', '‘': "'", '’': "'", '‚': "'", '–': '-', '—': '-', '―': '-', '−': '-', '‐': '-', '‑': '-',
  '…': '...', '。': '.', '、': ',', '·': '.', '•': '', '­': '', '​': '', '‌': '', '‍': '', '﻿': '' }));
function norm(s) {
  let t = s.normalize('NFKC');
  t = [...t].map((ch) => (MAP.has(ch) ? MAP.get(ch) : ch)).join('');
  return t.toLowerCase().replace(/\s+/g, '');
}

// ---- deck -> slides ----------------------------------------------------------------------------------
function splitSlides(html) {
  const re = /<([a-zA-Z][\w-]*)\b(?:"[^"]*"|'[^']*'|[^'">])*?\sclass\s*=\s*(?:"([^"]*)"|'([^']*)')(?:"[^"]*"|'[^']*'|[^'">])*>/g;
  const starts = [];
  let m;
  while ((m = re.exec(html))) {
    const cls = (m[2] ?? m[3] ?? '').split(/\s+/);
    if (cls.includes('slide')) starts.push(m.index);
  }
  if (!starts.length) return { parts: [html], found: false };
  return { parts: starts.map((st, i) => html.slice(st, i + 1 < starts.length ? starts[i + 1] : html.length)), found: true };
}
const split = splitSlides(deckHtml);
const slideTexts = split.parts.map((h) => norm(htmlToText(h)));
const whole = norm(htmlToText(deckHtml));
const hasSlideElements = split.found; // class tokens, exactly "slide" (not slide-nav, slide-number)

// ---- transcript -> strings -----------------------------------------------------------------------------
const SKIP_ROLES = /^(?:est|estimated|meta|skip|ignore)$/i;
function parseTranscript(md) {
  const slides = [];
  let cur = null;
  let skipSection = false;
  let fence = false;
  const text = md.replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, ''));
  for (const [idx, line] of text.split(/\r?\n/).entries()) {
    if (/^\s*(```|~~~)/.test(line)) { fence = !fence; continue; }
    if (fence) continue;
    const h2 = /^##\s+(?:slide|page|幻灯片|第)?\s*(\d+)/i.exec(line);
    if (h2 && !/^###/.test(line)) { cur = { slide: Number(h2[1]), strings: [] }; slides.push(cur); skipSection = false; continue; }
    if (/^#{1,6}\s/.test(line)) {
      if (/^###/.test(line)) skipSection = /estimated|uncertain|notes? to self|不确定|估计|估算/i.test(line);
      else if (/^##\s/.test(line)) { cur = null; }
      continue;
    }
    if (!cur || skipSection) continue;
    let m = /^\s*[-*+]\s+\[([A-Za-z][\w /.-]*)\]\s*(.*)$/.exec(line);
    if (m) {
      if (SKIP_ROLES.test(m[1].trim().split(/\s+/)[0])) continue;
      cur.strings.push({ role: m[1].trim(), text: m[2], line: idx + 1 });
      continue;
    }
    if (/^\s*\|/.test(line)) {
      const cells = line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      if (cells.every((c) => /^:?-{2,}:?$/.test(c) || c === '')) continue;
      cells.forEach((c, k) => { if (c) cur.strings.push({ role: `cell c${k + 1}`, text: c, line: idx + 1 }); });
    }
  }
  return slides;
}

// A string -> the pieces that must appear in order, with the bullet / number prefix variants.
function candidates(raw) {
  const clean = raw.replace(/\[\?\]/g, '').trim();
  const variants = [clean];
  const stripped = clean.replace(/^(?:[•·▪●◦‣\-–—*]|\d+[.)、]|[a-z][.)])\s+/i, '');
  if (stripped !== clean) variants.push(stripped);
  return variants.map((v) => v.split(/\[(?:illegible|\.\.\.|…)\]/i).map(norm).filter(Boolean));
}
function occursIn(pieces, hay) {
  let from = 0;
  for (const p of pieces) {
    const i = hay.indexOf(p, from);
    if (i < 0) return false;
    from = i + p.length;
  }
  return true;
}
const found = (variants, hay) => variants.some((pieces) => pieces.length && occursIn(pieces, hay));

// ---- check ----------------------------------------------------------------------------------------------
const tSlides = parseTranscript(transcript);
const report = { deck: pos[0], transcript: pos[1], deckSlides: hasSlideElements ? slideTexts.length : null, transcriptSlides: tSlides.length, checked: 0, missing: 0, misplaced: 0, slides: [], warnings: [] };
if (!tSlides.length) report.warnings.push('no "## Slide N" sections found in the transcript: nothing was checked');
if (hasSlideElements && tSlides.length && tSlides.length !== slideTexts.length) report.warnings.push(`the transcript has ${tSlides.length} slide sections but the deck has ${slideTexts.length} slides (duplicates left out or slides split or merged are fine; check that this is intended)`);

for (const ts of tSlides) {
  const hay = hasSlideElements ? slideTexts[ts.slide - 1] : whole;
  const entry = { slide: ts.slide, strings: ts.strings.length, missing: [], misplaced: [] };
  if (hay === undefined) entry.note = `the deck has no slide ${ts.slide}`;
  for (const s of ts.strings) {
    const variants = candidates(s.text);
    if (!variants[0].length) continue;
    report.checked++;
    if (hay !== undefined && found(variants, hay)) continue;
    const elsewhere = hasSlideElements ? slideTexts.findIndex((t, i) => i !== ts.slide - 1 && found(variants, t)) : -1;
    if (elsewhere >= 0) { entry.misplaced.push({ ...s, foundOnSlide: elsewhere + 1 }); report.misplaced++; if (strictSlides) report.missing++; }
    else if (hasSlideElements && found(variants, whole)) { entry.misplaced.push({ ...s, foundOnSlide: null }); report.misplaced++; if (strictSlides) report.missing++; }
    else { entry.missing.push(s); report.missing++; }
  }
  report.slides.push(entry);
}
if (tSlides.length && report.checked === 0) { report.reason = 'transcript has no strings: fill it first'; report.warnings.push(report.reason); }
const ok = report.missing === 0 && tSlides.length > 0 && report.checked > 0;

if (json) {
  console.log(JSON.stringify({ ...report, ok }, null, 2));
} else {
  const L = [];
  for (const e of report.slides) {
    if (!e.missing.length && !e.misplaced.length && !e.note) continue;
    L.push(`Slide ${e.slide}${e.note ? ` (${e.note})` : ''}:`);
    for (const s of e.missing) L.push(`  MISSING  [${s.role}] ${s.text}   (transcript line ${s.line})`);
    for (const s of e.misplaced) L.push(`  ${strictSlides ? 'MISPLACED' : 'misplaced'}  [${s.role}] ${s.text}   (found on ${s.foundOnSlide ? `slide ${s.foundOnSlide}` : 'the deck, not inside a slide'})`);
  }
  for (const w of report.warnings) L.push(`warning: ${w}`);
  if (report.reason) L.push(`${report.reason}.`.replace(/^transcript/, 'Transcript'));
  L.push(`${report.checked} strings checked on ${tSlides.length} transcript slides: ${report.missing} missing${report.misplaced ? `, ${report.misplaced} misplaced${strictSlides ? '' : ' (warnings)'}` : ''}. ${ok ? 'OK' : 'FAIL'}`);
  console.log(L.join('\n'));
}
process.exit(ok ? 0 : tSlides.length ? 1 : 2);
