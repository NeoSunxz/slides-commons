// Small HTML decks for tests/deck-export.spec.mjs. No web fonts, no network, no external files.
// Every deck is a fixed 1920x1080 canvas (the exporter's canvas).

export const A_STRINGS = {
  title: 'Quarterly Review',
  titleCjk: '季度回顾与展望',
  bold: 'BoldRunText',
  italic: 'ItalicRunText',
  colour: 'RedRunText',
  sep: 'Alpha',
  sepB: 'Beta',
  bullets: ['BulletOne', 'BulletTwo', 'BulletThree'],
  numbered: ['NumberThree', 'NumberFour', 'NumberFive'],
  link: 'GoodLinkText',
  linkHref: 'https://example.test/good',
  badLink: 'EvilLinkText',
  badHref: 'javascript:alert(1)',
  tableHead: 'MergedHeadSpan',
  tableLeft: 'RowSpanCell',
  tableCells: ['CellOne', 'CellTwo', 'CellThree', 'CellFour'],
  chartTitle: 'ChartCaptionText',
  chartLabels: ['JanLabel', 'FebLabel', 'MarLabel'],
  svgLines: ['NoteLineOne', 'NoteLineTwo'], // two tspans on two lines
  svgKept: ['AxisTurned', 'CoveredWord'], // rotated / under a later shape: stay in the picture
  ghost: 'GhostWord',
  notes1: 'NotesForSlideOne speak slowly',
  notes3: 'NotesForSlideFour check the chart',
};

const BASE_CSS = `
html,body{margin:0;height:100%;background:#fff;overflow:hidden}
body{font-family:Arial,Helvetica,sans-serif;color:#222}
.slide{position:absolute;left:0;top:0;width:1920px;height:1080px;box-sizing:border-box;padding:90px 120px;display:none;background:#f4f1ea;overflow:hidden}
.slide.active{display:block}
h1{font-size:96px;margin:0 0 40px;line-height:1.1}
h2{font-size:64px;margin:0 0 32px}
p,li,td,th{font-size:36px;line-height:1.35}
aside.notes{display:none}
`;
const PAGER = `
<script>
(() => {
  const s = [...document.querySelectorAll('.slide')]; let i = 0;
  const show = (n) => { i = Math.max(0, Math.min(s.length - 1, n)); s.forEach((e, k) => e.classList.toggle('active', k === i)); document.dispatchEvent(new CustomEvent('slidechange', { detail: i })); };
  document.addEventListener('keydown', (e) => {
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(e.key)) show(i + 1);
    else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) show(i - 1);
    else if (e.key === 'Home') show(0);
  });
  show(0);
})();
</script>`;

/** (a) class-based deck with every feature the exporter maps. */
export function deckA() {
  const S = A_STRINGS;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Deck A</title><style>${BASE_CSS}
.sep{display:inline-block;margin:0 28px;color:#999}
.ghost{position:absolute;right:80px;bottom:20px;font-size:260px;font-weight:700;opacity:0.15;color:#000;margin:0}
table{border-collapse:collapse;width:1500px}
td,th{border:2px solid #333;padding:12px 18px}
th{background:#ddd}
</style></head><body>
<section class="slide">
  <h1>${S.title} <span lang="zh-CN">${S.titleCjk}</span></h1>
  <p><b>${S.bold}</b> and <i>${S.italic}</i> and <span style="color:#c00000">${S.colour}</span> plain tail.</p>
  <p>${S.sep}<span class="sep">·</span>${S.sepB}</p>
  <aside class="notes">${S.notes1}</aside>
</section>
<section class="slide">
  <h2>Lists and links</h2>
  <ul><li>${S.bullets[0]}</li><li>${S.bullets[1]}</li><li>${S.bullets[2]}</li></ul>
  <ol start="3"><li>${S.numbered[0]}</li><li>${S.numbered[1]}</li><li>${S.numbered[2]}</li></ol>
  <p><a href="${S.linkHref}">${S.link}</a> <a href="${S.badHref}">${S.badLink}</a></p>
</section>
<section class="slide">
  <h2>Table</h2>
  <table>
    <tr><th colspan="2">${S.tableHead}</th><th>HeadThree</th></tr>
    <tr><td rowspan="2">${S.tableLeft}</td><td>${S.tableCells[0]}</td><td>${S.tableCells[1]}</td></tr>
    <tr><td>${S.tableCells[2]}</td><td>${S.tableCells[3]}</td></tr>
  </table>
</section>
<section class="slide">
  <h2>Chart</h2>
  <svg width="900" height="520" viewBox="0 0 900 520" xmlns="http://www.w3.org/2000/svg">
    <rect x="80" y="260" width="140" height="200" fill="#3a6ea5"/><rect x="330" y="160" width="140" height="300" fill="#3a6ea5"/><rect x="580" y="60" width="140" height="400" fill="#3a6ea5"/>
    <text x="150" y="495" font-size="30" text-anchor="middle" font-family="Arial">${S.chartLabels[0]}</text>
    <text x="400" y="495" font-size="30" text-anchor="middle" font-family="Arial">${S.chartLabels[1]}</text>
    <text x="650" y="495" font-size="30" text-anchor="middle" font-family="Arial">${S.chartLabels[2]}</text>
    <g transform="translate(340 30) scale(0.5)" fill="#a04020"><text font-size="60" font-family="Arial"><tspan x="0" y="60">${S.svgLines[0]}</tspan><tspan x="0" y="140" font-weight="700">${S.svgLines[1]}</tspan></text></g>
    <text transform="translate(40 400) rotate(-90)" font-size="30" font-family="Arial">${S.svgKept[0]}</text>
    <text x="100" y="40" font-size="30" font-family="Arial">${S.svgKept[1]}</text><rect x="90" y="10" width="220" height="40" fill="#ffffff" fill-opacity="0.6"/>
  </svg>
  <p>${S.chartTitle}</p>
  <p class="ghost">${S.ghost}</p>
  <aside class="notes">${S.notes3}</aside>
</section>
${PAGER}</body></html>`;
}

/**
 * (b) every [data-anim] starts at opacity 0 and is revealed by staggered setTimeout after each slide change.
 * `honourReduced` true: prefers-reduced-motion shows everything at once (CSS and JS). false: only the timers reveal.
 */
export function deckB({ honourReduced = true } = {}) {
  const items = (n) => [1, 2, 3, 4].map((k) => `<li data-anim>Anim${n}Item${k}</li>`).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Deck B</title><style>${BASE_CSS}
[data-anim]{opacity:0;transform:translateY(20px);transition:opacity .3s,transform .3s}
[data-anim].in{opacity:1;transform:none}
${honourReduced ? '@media (prefers-reduced-motion: reduce){[data-anim]{opacity:1!important;transform:none!important;transition:none!important}}' : ''}
</style></head><body>
<section class="slide"><h1 data-anim>AnimTitleOne</h1><ul>${items(1)}</ul></section>
<section class="slide"><h1 data-anim>AnimTitleTwo</h1><ul>${items(2)}</ul></section>
${PAGER}
<script>
(() => {
  const reduced = ${honourReduced ? "matchMedia('(prefers-reduced-motion: reduce)').matches" : 'false'};
  const reveal = (n) => {
    const els = [...document.querySelectorAll('.slide')[n].querySelectorAll('[data-anim]')];
    els.forEach((e, k) => { if (reduced) e.classList.add('in'); else setTimeout(() => e.classList.add('in'), 120 * (k + 1)); });
  };
  document.addEventListener('slidechange', (e) => reveal(e.detail));
  reveal(0);
})();
</script></body></html>`;
}

/** (c) scroll-snap deck: three full-viewport sections in a scrolling body. */
export function deckC() {
  const sec = (n) => `<section class="snap"><h1>SnapSlide${n}</h1><p>SnapBody${n} text line</p></section>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Deck C</title><style>
html{scroll-snap-type:y mandatory;overflow-y:scroll}
body{margin:0;font-family:Arial,Helvetica,sans-serif}
.snap{height:100vh;width:100vw;scroll-snap-align:start;box-sizing:border-box;padding:90px 120px;background:#e8eef7;border-bottom:1px solid #fff}
.snap:nth-child(2){background:#f7eee8}
h1{font-size:96px;margin:0 0 40px}p{font-size:40px}
</style></head><body>${sec(1)}${sec(2)}${sec(3)}</body></html>`;
}

/** (d) text that runs past the bottom of a clipped slide: some words can reach neither the picture nor a text box.
 *  Its GapLeft/GapRight line has an 80px inline margin: a gap that needs letter-spacing whatever fonts the machine has. */
export const D_LOST = 'OverflowLostWord';
export function deckD() {
  const lines = Array.from({ length: 6 }, (_, k) => `<p style="margin:0">VisibleLine${k + 1}</p>`).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Deck D</title><style>${BASE_CSS}</style></head><body>
<section class="slide">
  <h1>OverflowTitle</h1>${lines}
  <p style="margin:0">GapLeft<span style="margin-left:80px">GapRight</span></p>
  <p style="position:absolute;left:120px;top:1300px;margin:0">${D_LOST} AnotherLostWord below the slide edge</p>
</section>
${PAGER}</body></html>`;
}

/** (e) asks for web fonts that cannot be loaded (closed local ports: refused at once, nothing leaves the machine). */
export function deckE() {
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>Deck E</title>
<link rel="stylesheet" href="http://127.0.0.1:9/fonts.css">
<style>@font-face{font-family:"Ghost Font";src:url("http://127.0.0.1:9/ghost.woff2") format("woff2");font-display:block}
${BASE_CSS}
h1,p{font-family:"Ghost Font","Noto Sans SC",sans-serif}</style></head><body>
<section class="slide"><h1>FontFallbackTitle 字体回退</h1><p>FontFallbackBody 正文</p></section>
${PAGER}</body></html>`;
}

/**
 * (f) scroll-snap deck that drifts: when a slide becomes current, a timer fires 450 ms later. Slide 2 snaps forward to
 * slide 3 (once), every other slide is nudged 40 px. Every slide has text that occurs nowhere else.
 */
export const F_TOKENS = ['DriftAlphaUnique', 'DriftBravoUnique', 'DriftCharlieUnique', 'DriftDeltaUnique'];
export function deckF() {
  const sec = F_TOKENS.map((t, i) => `<section class="snap"><h1>${t}</h1><p>Body of drift slide ${i + 1} ${t.toLowerCase()}</p></section>`).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Deck F</title><style>
html{scroll-snap-type:y mandatory;overflow-y:scroll}
body{margin:0;font-family:Arial,Helvetica,sans-serif}
.snap{height:100vh;width:100vw;scroll-snap-align:start;box-sizing:border-box;padding:90px 120px;background:#eef}
.snap:nth-child(even){background:#fee}
h1{font-size:96px;margin:0 0 40px}p{font-size:40px}
</style></head><body>${sec}
<script>
(() => {
  const seen = new Set(); let last = -1;
  const idx = () => Math.round(scrollY / innerHeight);
  addEventListener('scroll', () => {
    const i = idx();
    if (i === last) return; last = i;
    if (seen.has(i)) return; seen.add(i);
    setTimeout(() => {
      if (i === 1) scrollTo({ top: innerHeight * 2, behavior: 'instant' });
      else scrollBy({ top: 40, behavior: 'instant' });
    }, 450);
  }, { passive: true });
})();
</script></body></html>`;
}

/**
 * (g) the ghost-text deck: slides fade with opacity, and a prefers-reduced-motion rule lengthens every transition of the page
 * (`*{transition-duration:.2s!important}`). Large dark text on a light, flat background; the text boxes sit at the same
 * place on every slide, so a ghost of the previous slide would land inside the next slide's text boxes.
 */
export const G_BG = '#f4f1ea';
export function deckG() {
  const sl = (n, a, b, c) => `<section class="slide"><h1>${a}</h1><h1>${b}</h1><h1>${c}</h1></section>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Deck G</title><style>
html,body{margin:0;height:100%;background:${G_BG};overflow:hidden}
body{font-family:Arial,Helvetica,sans-serif;color:#111}
.slide{position:absolute;left:0;top:0;width:1920px;height:1080px;box-sizing:border-box;padding:100px 140px;background:${G_BG};opacity:0;transition:opacity .6s ease}
.slide.active{opacity:1}
h1{font-size:200px;line-height:1.1;margin:0;font-weight:700;color:#111}
@media (prefers-reduced-motion: reduce){*{transition-duration:.2s!important}}
</style></head><body>
${sl(1, 'GhostOne', 'AlphaAlpha', 'BlackInk')}${sl(2, 'GhostTwo', 'BravoBravo', 'DarkText')}${sl(3, 'GhostThree', 'CharlieChar', 'HeavyType')}
${PAGER}</body></html>`;
}

/** (h) the background never stops changing (a timer repaints it), so no two captures are alike. */
export function deckH({ via = 'interval' } = {}) {
  const anim = via === 'css' ? '.slide{animation:pulse .35s linear infinite alternate}@keyframes pulse{from{background-color:#e8f0ff}to{background-color:#ffe8e8}}' : '';
  const timer = via === 'interval' ? '<script>let n=0;setInterval(()=>{n++;document.querySelector(".slide").style.background="hsl("+(n*37%360)+",60%,85%)"},25)</script>' : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Deck H</title><style>${BASE_CSS}${anim}</style></head><body>
<section class="slide"><h1>UnsteadyBackground</h1><p>The picture behind this text keeps changing.</p></section>
${PAGER}${timer}</body></html>`;
}

/** (j) one slide per font stack, to pin the rule for the family written to the .pptx. */
export const J_STACKS = [
  ['JStackSystem', 'system-ui, sans-serif', 'Segoe UI'],
  ['JStackSans', 'sans-serif', 'Arial'],
  ['JStackSerif', 'serif', 'Times New Roman'],
  ['JStackMono', 'monospace', 'Courier New'],
  ['JStackFirst', '"Missing Face", Georgia, serif', 'Missing Face'],
];
export function deckJ() {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Deck J</title><style>${BASE_CSS}</style></head><body>
${J_STACKS.map(([t, stack]) => `<section class="slide"><p style="font-family:${stack.replace(/"/g, "'")}">${t}</p></section>`).join('\n')}
${PAGER}</body></html>`;
}

/** (k) clip-path: shapes that cut nothing (a finished reveal) keep the text editable; shapes that cut it keep it in the picture. */
export const K_CLIPS = {
  native: [
    ['KInsetZero', 'inset(0 0 0 0)'], ['KInsetPercent', 'inset(0 0% 0 0)'], ['KInsetRound', 'inset(4px round 12px)'],
    ['KPolygon', 'polygon(0 0, 100% 0, 100% 100%, 0 100%)'], ['KCircle', 'circle(75% at 50% 50%)'],
  ],
  picture: [['KCutInset', 'inset(0 0 70% 0)'], ['KCutPolygon', 'polygon(0 0, 8% 0, 0 100%)'], ['KPath', "path('M0 0H1600V160H0Z')"]],
};
export function deckK() {
  const box = ([t, clip]) => `<div style="width:1600px;height:160px;box-sizing:border-box;padding:40px;clip-path:${clip}">${t}</div>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Deck K</title><style>${BASE_CSS}</style></head><body>
<section class="slide">${K_CLIPS.native.map(box).join('')}</section>
<section class="slide">${K_CLIPS.picture.map(box).join('')}</section>
<section class="slide"><div style="clip-path:inset(0)"><table><tr><td>KCellOne</td><td>KCellTwo</td></tr><tr><td>KCellThree</td><td>KCellFour</td></tr></table></div></section>
${PAGER}</body></html>`;
}

/** (l) decoration that is easy to lose when each element becomes an object of its own (editable mode). Two slides. */
export function deckL() {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Deck L</title><style>${BASE_CSS}
body{background:#102030}
.behind{position:fixed;inset:0;background:linear-gradient(90deg,#ff0000,#0000ff)}
.slide{background:transparent;color:#fff}
.arrow{position:absolute;left:200px;top:300px;width:0;height:0;border-top:20px solid transparent;border-bottom:20px solid transparent;border-left:30px solid #00ff00}
.stem{position:absolute;left:600px;top:300px;width:0;height:200px}
.stem::before{content:"";position:absolute;left:-2px;top:0;width:4px;height:200px;background:#ffff00}
.stem::after{content:"";position:absolute;left:-15px;top:-15px;width:30px;height:30px;border-radius:50%;background:#ffff00}
.wrap{position:absolute;left:900px;top:300px;width:420px;margin:0}
.wrap mark{background:#000;color:#fff}
.outline{position:absolute;left:1400px;top:300px;margin:0;font-size:120px;color:transparent;-webkit-text-stroke:3px #fff}
.lead{position:absolute;left:200px;top:600px;width:520px;margin:0}
.lead i{display:inline-block;width:40px;height:20px;background:#0f0;margin-right:10px}
.cols{position:absolute;left:900px;top:600px;width:900px;height:200px;column-count:2;column-gap:60px;margin:0;column-fill:auto}
.cols::first-letter{font-size:150px;float:left;line-height:.8}
.two{background:#fff;color:#222}
td{padding:10px 20px;border:0}
td small{display:block;font-size:20px}
.ring{box-shadow:inset 0 0 0 4px #cc0000}
</style></head><body><div class="behind"></div>
<section class="slide"><h1>PaintTitle</h1>
  <div class="arrow"></div><div class="stem"></div>
  <p class="wrap">Before <mark>this highlight runs over more than one line</mark> after</p>
  <p class="outline">OUT</p>
  <p class="lead"><i></i>LeadText stands behind an inline mark and wraps to a second line here</p>
  <p class="cols">Dropped capital text fills the first column and then goes on at the top of the second column, where the reader finds the rest of it and also the end.</p>
</section>
<section class="slide two"><h2>Count <span id="n">0</span></h2>
  <p style="position:absolute;left:300px;top:700px;margin:0;font-size:120px">8<span style="font-size:30px">unit</span></p>
  <table><tr><td><small>SmallAbove</small>BigBelow</td><td class="ring">RingCell</td></tr></table>
</section>
${PAGER}<script>
document.addEventListener('slidechange', (e) => { const n = document.getElementById('n'); if (e.detail !== 1) { n.textContent = '0'; return; }
  const t0 = performance.now(); const tick = (t) => { const k = Math.min(1, (t - t0) / 1500); n.textContent = String(Math.max(0, Math.floor(k * 847))); if (k < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
</script></body></html>`;
}
