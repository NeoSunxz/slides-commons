---
version: alpha
name: Crayon Club
description: A loud, childlike and completely confident system drawn with thick wax crayon on coloured paper. Every slide is one saturated page colour (cobalt, sunshine, tomato, bubblegum, sky, tangerine, grass or plum) and one enormous, badly drawn thing with a face, cut off by the slide edge. Shapes are filled with visible back-and-forth scribble and fat wobbly outlines; page-coloured specks (paper tooth) show through all of it, including the big headlines. Headlines are Gochi Hand fattened into crayon lettering, body copy is plain Nunito 700. One idea per slide, in plain friendly words. Original design by slides-commons.
source-note: "Original design by slides-commons (MIT). Not derived from another template, preset, artist or brand."

colors:
  sunshine: "#FFC81E"
  bubblegum: "#FF93C4"
  tomato: "#D42E17"
  grass: "#12803F"
  cobalt: "#2138C9"
  sky: "#5DBBF2"
  tangerine: "#FF8524"
  plum: "#4A1766"
  chalk: "#FFFDF7"
  wax-black: "#1B1620"
  stage-bg: "#1B1620"

colors-second-pass:
  sunshine: "#F59B00"
  bubblegum: "#F0609F"
  tomato: "#A01C0A"
  grass: "#0A5A2A"
  cobalt: "#131F92"
  sky: "#2B8FD8"
  tangerine: "#E55C00"
  plum: "#2D0943"
  chalk: "#CFD6EA"

text-on-page:
  chalk-text: [cobalt, tomato, grass, plum]
  wax-black-text: [sunshine, bubblegum, sky, tangerine]

typography:
  numeral-xl:
    fontFamily: "Gochi Hand, Comic Sans MS, cursive"
    fontSize: 560px
    lineHeight: 1.0
    fat: 0.032em
  hero:
    fontFamily: "Gochi Hand, Comic Sans MS, cursive"
    fontSize: 306px
    lineHeight: 0.9
    fat: 0.032em
  headline:
    fontFamily: "Gochi Hand, Comic Sans MS, cursive"
    fontSize: 148-268px
    lineHeight: 0.92-1.0
    fat: 0.032em
  subhead:
    fontFamily: "Gochi Hand, Comic Sans MS, cursive"
    fontSize: 48-92px
    lineHeight: 1.1
    fat: 0.022em
  body:
    fontFamily: "Nunito, sans-serif"
    fontSize: 29-42px
    fontWeight: 700
    lineHeight: 1.42
  tag:
    fontFamily: "Nunito, sans-serif"
    fontSize: 24px
    fontWeight: 700

spacing:
  text-left: 104px
  headline-left: 92px
  text-right-limit: 1860px
  text-bottom-limit: 1020px
  tag-top: 44px

canvas:
  width: 1920px
  height: 1080px

crayon:
  fill-stroke-width: "30-48px for hero shapes, 20-28px for small parts"
  fill-gap: "1.06 x stroke width"
  second-pass: "0.36 x stroke width, deeper twin colour, 60% opacity, 2.1 x gap, angle off by up to 12 degrees"
  outline-width: "26-36px for hero shapes, 16-22px for small shapes, always two disagreeing passes"
  tooth: "512px noise tile used as a CSS mask, filled with the page colour"

components:
  page:
    description: "One flat saturated colour, set inline as --page. Never cream, never white, never a gradient."
  creature:
    description: "The one big drawing. 45-100% of the slide height, cropped by at least one slide edge, always has a face."
  tooth:
    description: "Full-slide div above the drawing, below the words: background var(--page) masked by the grain tile."
  patch:
    description: "Smooth, flat-coloured wobbly shape in a second SVG above the tooth. The only place where text may sit on a drawing."
  tag:
    position: "absolute; left 104px; top 44px"
    description: "Slide number and deck name, 24px. Not on the cover or the closing slide."
---

# Crayon Club

> **Original design by slides-commons** (MIT). Not derived from another template or preset, and not modelled on any particular artist or brand. The demo describes "The Big Wobble", a fictional street-art festival; every name, date and number is invented.

## Frontend Slides Fixed-Stage Policy

Generate every deck as a **fixed 1920×1080 stage** that scales uniformly to the browser viewport. The deck must stay 16:9 on every screen, including phones; it may letterbox or pillarbox, but it must never reflow slide content for a smaller device.

- Include the full contents of `viewport-base.css` in the deck's `<style>` block. It defines `.deck-viewport`, `.deck-stage`, `.slide`, `.slide.active` / `.slide.visible`, print rules and reduced-motion rules.
- Slide visibility is controlled by the `.active` / `.visible` classes (visibility + opacity + pointer-events), never by `display: none`.
- Scale with one transform on `.deck-stage`: `factor = min(innerWidth/1920, innerHeight/1080)`, then `translate(x, y) scale(factor)` with x/y centring the stage.
- Every measurement in this document is in px at 1920×1080. Do not convert them to `vw`, `vh` or `clamp()`; no media queries inside slide styles.
- Verify in rendered screenshots (1920×1080, 1280×720 and one phone viewport) that no text overflows, no drawing runs behind body text and no headline touches a drawing. A `scrollHeight` check alone is not enough: most collisions here are between text and SVG.

`template.html` in this folder is a working reference implementation of this policy (inline stage scaler, keyboard / wheel / click / swipe paging, auto-filled slide numbers).

## Overview

Crayon Club looks like **a five-year-old was given the art budget and spent it well**. It is the opposite of a polished deck: colouring goes over the lines, eyes do not match, the ruler is crying. What keeps it usable as a presentation is that everything *around* the drawing is strict: one colour per page, one drawing, one idea, plain readable body copy.

**Key characteristics**

- **The page is a colour.** Eight saturated page colours; consecutive slides never share one.
- **One enormous thing per slide**, cropped by the edge, with a face. Not a border of small doodles.
- **Scribble you can see.** Fills are back-and-forth strokes with gaps, spilling past a fat outline that does not quite close.
- **Paper tooth everywhere.** Specks of the page colour break up drawings and big headlines alike, so type and drawing look made with the same crayon.
- **Calm body copy.** Nunito 700 at 29px or more, on flat colour, never on texture.
- **Plain, friendly copy.** The drawings are the funny part, so the words can be simple and useful.

**Density philosophy: low.** One idea per slide: a headline, one drawing and at most four short texts. If a slide needs a table or a fifth bullet, this is the wrong style for that slide; split it.

## Colors

### Palette

Ten waxes. Eight can be pages; chalk and wax-black are for text, outlines, eyes and patches.

| Token | Hex | Text on it | Contrast |
|---|---|---|---|
| `{colors.cobalt}` | #2138C9 | chalk | 8.4:1 |
| `{colors.plum}` | #4A1766 | chalk | 12.9:1 |
| `{colors.grass}` | #12803F | chalk | 4.9:1 |
| `{colors.tomato}` | #D42E17 | chalk | 4.9:1 |
| `{colors.sunshine}` | #FFC81E | wax-black | 11.5:1 |
| `{colors.bubblegum}` | #FF93C4 | wax-black | 8.7:1 |
| `{colors.sky}` | #5DBBF2 | wax-black | 8.3:1 |
| `{colors.tangerine}` | #FF8524 | wax-black | 7.3:1 |

Wax-black on chalk patches is about 17:1. **Never swap a text colour**: chalk on sunshine, bubblegum, sky or tangerine is below 2.5:1, wax-black on tomato, grass, cobalt or plum is below 4:1.

### Rules

- Set the page inline: `<section class="slide w" style="--page:#2138C9">`. Class `w` gives chalk text, class `k` wax-black text. The paper tooth and the headline specks read `--page`, so they follow automatically.
- **Change page colour on every slide.** The demo order is cobalt, sunshine, tomato, bubblegum, sky, tangerine, plum + sunshine, grass, bubblegum, sunshine, cobalt, plum. Alternate chalk-text and wax-black-text pages where possible.
- Draw with **two or three waxes plus wax-black and chalk**, and pick the hero wax from the other side of the wheel: pink hand on cobalt, yellow house on tomato, green caterpillar on tangerine, blue ruler on sunshine.
- Do not draw in a wax close to the page (tomato on tangerine, sky on cobalt as the main shape).
- Every wax has one **deeper twin** (`colors-second-pass`) used only for the second scribble pass. It is never a page or text colour.
- No gradients, no tints, no transparency effects, no shadows.
- On plum and cobalt a wax-black outline nearly disappears. That is fine around a bright fill; thin parts (legs, strings, rays) must switch to chalk or a bright wax without outline.

## Typography

### Font Family

- **Gochi Hand** (Google Fonts, 400): headlines, numerals, subheads. A round, slightly clumsy print hand.
- **Nunito** (Google Fonts, 700): body, tag, chart axis. Rounded, sturdy, neutral.

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Gochi+Hand&family=Nunito:wght@700&display=swap" rel="stylesheet">
```

The deck needs no other fonts. A deck written in Chinese adds the link in the CJK section.

### Type Scale

| Role | Class | Size / line-height | Use |
|---|---|---|---|
| Numeral | `.h` | 560 / 1.0 | One giant number per deck |
| Hero | `.h` | 306 / 0.9 | Cover title, two short lines |
| Headline | `.h` | 148–216 / 0.92–1.0 | One per slide, 1–3 lines; up to 268 for a one-word line |
| Subhead | `.hh` | 48–92 / 1.1 | Point titles, step titles, "Part one" |
| Body | `.b` | 29–42 / 1.42 | One or two short sentences |
| Tag, axis | `.tag`, `.x` | 24–32 | Slide number, chart years |

Size floor: body never below 28px, nothing below 24px.

### Crayon lettering

The headline is **real, plain, unrotated HTML text** made to look like crayon with two layers:

1. **Fat strokes**: a hard, zero-blur `text-shadow` in `currentColor`, 16 offsets on a circle of radius `--fat`. Do not use `-webkit-text-stroke`, SVG text, `mask`, `filter`, `background-clip: text` or `transform: rotate()` on text: each one stops the PowerPoint export from keeping it editable.
2. **Specks**: `.h::after` covers the headline with `var(--page)` through the sparser grain tile `--tooth-light`. In an exported .pptx the specks go away and the text stays.

`.h::after` paints `--page` around the letters too, so tell it what is really behind the headline:

| Situation | Set on the `.h` element |
|---|---|
| Headline on the page | nothing |
| Headline on a patch | `--page:<patch colour>; --bleed:0;` and a box that fits inside the patch |
| Patch with round corners | add `--round:50%` or `--round:0 0 260px 260px` |
| Headline on the other half of a split slide | `--page:<that half's colour>` |

`.b`, `.hh`, `.tag` and `.row` have `z-index: 1` so specks never land on small text. Specks are only for `.h` at 140px and up.

### Type rules

- Sentence case. Never all caps, never letter-spaced capitals.
- Break headlines by hand with `<span class="l">` lines and nudge alternate lines 14–40px right (`margin-left`). That is the wobble; the text itself is never rotated.
- Gochi Hand's **5 looks like an S**. In any display-size number wrap it: `<span class="five">5</span>` (or `<tspan class="five">`), which borrows Nunito's 5.
- One headline voice, one body voice. Nunito never becomes a headline; Gochi Hand never becomes a paragraph.

## Signature Elements

- **The cropped creature.** One drawing, 45–100% of the slide height, running off at least one edge. It has a face even if it is a ruler, a bar in a bar chart or a caterpillar segment.
- **Colour outside the lines.** The scribble overshoots the outline by up to half a stroke; the outline is drawn twice and the two passes disagree.
- **Paper tooth.** Page-coloured specks through every drawing and headline.
- **The drawing does the layout's job.** The agenda *is* five crayons, the process *is* a caterpillar, the quote *is* in a mouth, the comparison *is* the same pigeon twice. Decide this first; it is the idea of the slide.
- **Smooth patches.** Crayon wrappers, belly patches and the mouth are flat and grain-free, because that is where text sits.
- **Stop-motion entrance.** Drawings pop in over four held frames.

## Layout

There is no visible grid and no card. Positions are absolute, in px, on the 1920×1080 stage.

- **Text margin**: body copy at `left: 104px`; `.h` headlines at 92px, because the fat strokes and slanted capitals need optical correction.
- **Safe area for text**: x 92–1860, y 44–1020. Drawings ignore it and should cross the slide edge.
- **Split of space**: text takes one side, the creature the other. Common splits: text x 92–1100 / creature 1060–1920; creature x 0–920 / text 1000–1860; creature band across the middle with text above and below; creature fills everything and text sits in its mouth.
- **Clearance**: at least 40px between any stroke (including spill) and body text, at least 25px between a stroke and a headline. Drawings never run behind text, except as a patch.
- **Empty colour is good.** Leave at least a quarter of the page as flat colour.
- The **tag** (`.tag`) keeps the top-left 230×40px corner; bend the drawing around it.

### Slide layers

```html
<section class="slide w" id="cover" style="--page:#2138C9">
  <svg class="art" viewBox="0 0 1920 1080" aria-hidden="true">…crayon…</svg>
  <div class="tooth"></div>                                          <!-- grain over the crayon -->
  <svg class="art" viewBox="0 0 1920 1080" aria-hidden="true">…smooth patches…</svg>  <!-- optional -->
  <svg class="art chart" viewBox="0 0 1920 1080" role="img" aria-label="…">…labels…</svg> <!-- charts only -->
  <div class="words">…HTML text…</div>
</section>
```

A split slide paints the left half in the first SVG, gives the tooth a hard-stop gradient of the same two colours, and hides the seam under a 40px wax-black crayon line.

## Drawing Kit

All drawings are generated once by the deterministic script below and pasted into the HTML as static paths. The deck itself contains no drawing code. Save the block as `crayon.mjs`, `seed()` before every slide so results are repeatable, and draw **new** objects for the user's subject rather than reusing the demo's.

```js
// crayon.mjs: deterministic wobble, scribble fill and fat outline. Node 18+, no dependencies.
export const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
let R = rng(7);
export const seed = (n) => { R = rng(n); };
export const rnd = (a, b) => a + (b - a) * R();
const I = Math.round;
// spline through control points -> dense polyline
export function spline(P, closed = true, step = 14) {
  const n = P.length, out = [];
  const at = (i) => closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const k = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((q) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)));
    }
  }
  if (!closed) out.push(P[n - 1]);
  return out;
}
// straight-sided shape -> dense polyline (corners stay)
export function poly(P, closed = true, step = 30) {
  const out = [], n = P.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = P[i], b = P[(i + 1) % n], k = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let j = 0; j < k; j++) out.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]);
  }
  if (!closed) out.push(P[n - 1]);
  return out;
}
export const oval = (cx, cy, rx, ry = rx, n = 12) => spline(Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI, k = rnd(.955, 1.045); return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; }));
// push every point sideways along slow random waves
export function wobble(L, amp = 6, waves = 5) {
  const n = L.length, w = [1, 2, 3].map((k) => [Math.round(waves * k * rnd(.7, 1.2)) || 1, rnd(0, 6.28), 1 / k]);
  return L.map(([x, y], i) => {
    const t = i / n * 2 * Math.PI, f = (o) => w.reduce((s, [h, p, a]) => s + a * Math.sin(h * t + p + o), 0) * amp / 1.8;
    return [x + f(0), y + f(2.1)];
  });
}
const thin = (L, gap) => { const o = [L[0]]; for (const p of L) { const q = o[o.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= gap) o.push(p); } return o; };
// polyline -> compact smooth path
export function smooth(L, closed = false, gap = 34) {
  const X = L.map((p) => p[0]), Y = L.map((p) => p[1]);
  gap = Math.min(gap, Math.max(Math.max(...X) - Math.min(...X), Math.max(...Y) - Math.min(...Y)) / 4); // small shapes keep their shape
  const P = thin(L, gap), n = P.length;
  if (closed && Math.hypot(P[0][0] - P[n - 1][0], P[0][1] - P[n - 1][1]) < gap * .6) P.pop();
  const m = P.length, at = (i) => closed ? P[(i + m) % m] : P[Math.max(0, Math.min(m - 1, i))];
  let [x, y] = P[0].map(I), d = `M${x} ${y}c`, first = true;
  for (let i = 0; i < (closed ? m : m - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const v = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]].map(I);
    const r = v.map((k, j) => k - (j % 2 ? y : x));
    d += (first ? '' : ' ') + r.join(' ').replace(/ -/g, '-'); first = false;
    x = v[4]; y = v[5];
  }
  return d.replace(/ -/g, '-') + (closed ? 'z' : '');
}
// back-and-forth crayon fill of a closed polyline. Returns path data (several sub-paths).
export function scribble(L, { angle = -35, gap = 24, inset = 10, jitter = 12, lift = .05 } = {}) {
  const a = -angle * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const Q = L.map(([x, y]) => [x * c - y * s, x * s + y * c]);
  const back = (x, y) => [I(x * c + y * s), I(-x * s + y * c)];
  let y0 = Infinity, y1 = -Infinity; for (const p of Q) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  let chains = [], open = [];
  for (let y = y0 + gap * .45; y < y1 - gap * .2; y += gap * rnd(.82, 1.18)) {
    const xs = [];
    for (let i = 0; i < Q.length; i++) { const p = Q[i], q = Q[(i + 1) % Q.length]; if ((p[1] <= y) !== (q[1] <= y)) xs.push(p[0] + (y - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); }
    xs.sort((m, n) => m - n);
    const next = [];
    for (let k = 0; k + 1 < xs.length; k += 2) {
      let [l, r] = [xs[k], xs[k + 1]]; if (r - l < inset * 1.5) continue;
      const hit = open.findIndex((o) => o.l < r && o.r > l);
      let ch = hit >= 0 && R() > lift ? open.splice(hit, 1)[0] : null;
      if (!ch) { ch = { pts: [], dir: R() < .5 }; chains.push(ch); }
      const i = Math.min(inset, (r - l) / 3);
      l += i + rnd(-jitter, jitter * .6); r -= i + rnd(-jitter, jitter * .6);
      const sl = rnd(-.18, .18) * gap;
      const pr = [[l, y - sl], [r, y + sl]]; if (ch.dir) pr.reverse(); ch.dir = !ch.dir;
      ch.pts.push(...pr); ch.l = l; ch.r = r; next.push(ch);
    }
    open = next;
  }
  let d = '';
  for (const { pts } of chains) {
    let [x, y] = back(...pts[0]); d += `M${x} ${y}`;
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i], [ex, ey] = back(...q);
      if (i % 2) { const [mx, my] = back((p[0] + q[0]) / 2 + rnd(-20, 20), (p[1] + q[1]) / 2 + rnd(-.3, .3) * gap); d += `q${mx - x} ${my - y} ${ex - x} ${ey - y}`; }
      else d += `l${ex - x} ${ey - y}`;
      [x, y] = [ex, ey];
    }
  }
  return d.replace(/ -/g, '-');
}
// each wax has a deeper twin for the second, harder-pressed pass
export const DEEP = { '#FFC81E': '#F59B00', '#FF93C4': '#F0609F', '#D42E17': '#A01C0A', '#12803F': '#0A5A2A', '#2138C9': '#131F92', '#5DBBF2': '#2B8FD8', '#FF8524': '#E55C00', '#4A1766': '#2D0943', '#FFFDF7': '#CFD6EA', '#1B1620': '#000000' };
// scribble fill: thin wax wash + back-and-forth strokes (gaps let the page through) + harder second pass
export function fill(L, col, o = {}) {
  const { w = 34, gap = w * 1.06, angle = -35, under = 0, press = 1 } = o;
  let h = '';
  if (under) h += `<path fill="${col}" opacity="${under}" d="${smooth(L, true, 46)}"/>`;
  h += `<path class="s" stroke="${col}" stroke-width="${w}" d="${scribble(L, { gap, inset: w * .3, jitter: w * .55, angle })}"/>`;
  if (press) h += `<path class="s" stroke="${DEEP[col]}" opacity=".6" stroke-width="${I(w * .36)}" d="${scribble(L, { gap: gap * 2.1, inset: w * 1.1, jitter: w * 1.7, angle: angle + rnd(-12, 12), lift: .25 })}"/>`;
  return h;
}
// fat outline: two passes that do not agree with each other
export function line(L, col, w = 20, o = {}) {
  const { closed = true, amp = w * .22, waves = 4, passes = 2 } = o;
  let h = '';
  for (let i = 0; i < passes; i++) {
    let P = wobble(L, amp, waves);
    if (closed) { const k = I(rnd(0, P.length)); P = [...P.slice(k), ...P.slice(0, k)]; P = [...P, ...P.slice(0, Math.max(2, I(P.length * .04))).map(([x, y]) => [x + rnd(2, 8), y - rnd(2, 8)])]; }
    h += `<path class="s" stroke="${col}" stroke-width="${I(i ? w * .72 : w)}" d="${smooth(P, false, closed ? 40 : 30)}"/>`;
  }
  return h;
}
export const shape = (L, col, ink, o = {}) => fill(wobble(L, o.amp ?? 5), col, o) + (ink ? line(L, ink, o.ow ?? 22, o) : '');
export const flat = (L, col, amp = 5) => `<path fill="${col}" d="${smooth(wobble(L, amp), true, 38)}"/>`;
export const open = (P, col, w, o = {}) => line(spline(P, false), col, w, { closed: false, ...o });
export const dot = (x, y, r, col) => { const w = Math.max(8, Math.min(34, r * .5)); return `<path class="s" stroke="${col}" stroke-width="${I(w)}" d="${scribble(oval(x, y, r, r, 9), { gap: w * .8, inset: w * .5, jitter: w * .16, angle: rnd(-50, 10), lift: 0 })}"/>`; };
```

### Using it

```js
import * as K from './crayon.mjs';
const { shape, fill, open, dot, oval, spline, poly, flat, seed } = K;
seed(11);
const palm = spline([[300,900],[260,600],[420,420],[640,430],[760,620],[720,900]]);   // round things
const roof = poly([[40,500],[360,110],[470,96],[905,430]]);                          // straight-sided things
const svg = `<g class="d" style="--i:0">${shape(palm, '#FF93C4', '#1B1620', { w: 42, ow: 32, angle: -52 })}</g>`;
```

| Function | Draws | Key options |
|---|---|---|
| `spline(points)` | smooth closed outline from 6–40 control points | `closed=false` for a line |
| `poly(points)` | straight-sided outline (corners soften by themselves) | |
| `oval(cx, cy, rx, ry)` | lopsided circle | |
| `shape(L, wax, outline, o)` | scribble fill + fat outline; `outline: null` for none | `w` stroke, `ow` outline, `angle`, `amp` wobble, `under` 0–1 solid wash beneath |
| `fill(L, wax, o)` | scribble only (petals, ground, road) | same |
| `open(points, wax, width)` | a single fat line: legs, smiles, strings, rays | `passes: 1` for small marks |
| `dot(x, y, r, wax)` | cheeks, noses, simple eyes | |
| `flat(L, colour)` | smooth patch, goes in the SVG above the tooth | |

### How to draw any new object

1. **Name it in one noun** and list the two or three features a child would include. A bicycle is two circles and a handlebar. Leave the rest out.
2. **Plot 6–20 control points** by eye, directly in slide coordinates, larger than feels polite, with part of it beyond 0–1920 or 0–1080.
3. **Break the symmetry.** Move a third of the points by 3–8%; make one side wider; lean the whole thing 3–6°.
4. **Stack back to front**: limbs, body, second body part, face. One `<g class="d" style="--i:n">` per part (at most six per slide).
5. **Turn the scribble** by at least 40° between neighbouring shapes, so they separate without shading.
6. **Add a face, off centre** (recipes below).
7. **Match stroke to size**: `w` ≈ 5–6% of the shape's width, `ow` ≈ 70% of `w`. Large shapes with thin strokes look like a pen drawing, which is a different template.
8. Look at it. If it looks well drawn, make it worse; if it cannot be recognised in one second, remove detail.

### Object recipes

- **Hand**: one `spline`; up each finger with two points at the tip and one tight valley between; vary finger lengths wildly; wrist runs off the bottom edge.
- **House**: `poly` body wider at the bottom, `poly` roof with a blunt top overlapping it, windows are eyes, the door is a mouth.
- **Sun**: `oval` r 440 sunk below the bottom edge; 12 rays, each one `open()` zigzag (base, tip, base, tip) 40px thick, alternating long and short, two waxes, no outline.
- **Flower**: 7 `fill` ovals around a centre, two alternating waxes, then an outlined face on top, then one thick stem line drawn first.
- **Cloud**: `spline` with three bumps on top and a flat bottom; `under: 0.6` so chalk stays bright; rain is four short `open` strokes.
- **Star**: 10 points alternating r and r × 0.5, each radius jittered ±8%, rotated about 6°.
- **Animal**: one bean-shaped `spline` for body and head together, a `poly` beak or ears behind it, two line legs with a bent foot, one line for a wing or tail.
- **Crayon, ruler, bar, any long thing**: `poly` band that leaves the slide, a tip or tick marks, then a face.
- **Road or ribbon**: offset a centre `spline` by ± half its width, `fill` with no outline, short `open` dashes on top.
- **Face**: two eyes of different size (for example r 74 and r 100), pupils both looking *at the text*; a smile of five points; optional `dot` cheeks. Or just two dots and a smile. Alternate the types: googly eyes on every slide become a tic. Sad, bored and asleep are funnier than happy.

### Paper tooth tile

One SVG noise tile in a CSS variable, used as a mask. It is a static 512px tile, so there is no full-slide filter and nothing is recomputed while drawings move under it. `-6.5` controls coverage; the headline version uses `-7` (fewer specks).

```svg
<svg xmlns='http://www.w3.org/2000/svg' width='512' height='512'>
  <filter id='g' x='0' y='0' width='1' height='1'>
    <feTurbulence type='fractalNoise' baseFrequency='.13 .16' numOctaves='4' seed='4' stitchTiles='stitch'/>
    <feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 11 0 0 0 -6.5'/>
  </filter>
  <rect width='512' height='512' filter='url(#g)'/>
</svg>
```

Copy `--tooth` and `--tooth-light` from `template.html` rather than re-encoding them.

## Components

- **Creature** (`.art` first SVG): see Drawing Kit.
- **Patch**: `flat()` in the SVG above the tooth. Chalk with wax-black text, or the shape's own wax with its legal text colour (crayon wrappers). Any text on a drawing needs one.
- **Crayon row** (`.row`): number, title, time on a wrapper patch; 150px tall, rows 194px apart, tips at uneven x positions, five at most.
- **Point** (`.hh` + `.b`): 76px subhead and one or two lines of body under its hanging object. No box, no bullet.
- **Step**: numeral 176px on a chalk belly patch, 48px subhead and body directly below that segment.
- **Scribble bars**: `poly` bars on a true linear scale from a chalk baseline; all bars one wax, the bar that matters another wax with a face; value above each bar (84px), category below (32px). Bars 128–158px wide.
- **Tag**: `<p class="tag"><span data-pagenum>4</span> · <span>Deck name</span></p>`; the script fills the number.

## Slide Archetypes

The demo deck implements each of these.

1. **Cover** (cobalt): two-line hero left; a pink hand with a face rising from the bottom right; a strip of yellow scribble as ground; two lines of body and a date.
2. **Agenda** (sunshine): headline left; five crayons sliding in from the right edge, one per item, text on the wrappers.
3. **Section opener** (tomato): a house bigger than the slide on the left, door as mouth; "Part one", headline and two lines on the right.
4. **Statement** (bubblegum): the slide *is* a face; two cropped eyes above, a wax-black mouth holding a three-line sentence, one tooth.
5. **Three points** (sky): three objects hanging on strings from the top edge, a point under each, the headline along the bottom.
6. **Process** (tangerine): a caterpillar across the full width; four numbered segments, a step under each, the head leaving the slide.
7. **Comparison** (plum / sunshine): split page with a crayon seam; the same character twice, small and bored against huge and crowned; three parallel lines of text each.
8. **Chart** (grass): headline and takeaway left; six scribble bars right, the last one pink and pleased with itself.
9. **Big numbers** (bubblegum): one 560px numeral with a caption; a second number on the belly patch of a creature.
10. **Two-word statement** (sunshine): "Crooked? Correct.", one word per line at 268px; a crying ruler bending down the right side.
11. **Map / timeline** (cobalt): a scribbled road rising across the slide; three landmarks for three days, a stop title and text below each.
12. **Closing** (plum): three-line call to action; a sleepy sun setting off the bottom right corner; contact details.

Other needs: **team** = each person a differently shaped blob on one page, name on a patch; **quote** = archetype 4 with a different mouth; **budget** = one shape cut into labelled pieces; **thank you** = one animal, seen from behind, leaving.

## Copy Voice

Write what the reader needs to know or do, in plain sentences: where, when, how much, what to bring. Headings name their content. Do not build headlines from two clipped halves with a twist, and avoid lists of three, aphorisms and objects with opinions; repeated on every slide they read as machine-written. The drawings carry the humour, so one funny line in the whole deck is enough; the demo spends it on "Nobody asks a five-year-old for a portfolio." Before: "Two cones and a polite sign. Mostly the cones." After: "Cones and signs go out on Friday at 16:00." Before: "Crooked? Correct." After: "Crooked is fine", followed by the reason. Figures must agree across slides: 94 buckets for 1,480 people is about one bucket for every 16.

## Motion

- Drawings (`.d`): `pop`, 0.36s, `steps(4)`, from 60px lower, rotated −5° and 86% size; stagger `--i` × 70ms, `--i` ≤ 5.
- Text (`.in`, `.row`): `land`, 0.24s, `steps(3)`, from 28px lower; delay 80ms + `--i` × 80ms.
- Everything has landed 0.72s after paging. Keep the total under 1.0s.
- Stepped timing is the style: held frames look hand-animated and repaint only a few times. No easing curves, no looping, no path-drawing (`stroke-dashoffset`) on scribbles, no animated filters.
- Keyframes contain only the *from* state, so the resting slide is plain CSS and is correct even if animations never run. Print and `prefers-reduced-motion` switch them off.

## Do's and Don'ts

### Do

- Find the one drawing that carries the slide's idea before writing the headline.
- Crop it, make it huge, give it a face.
- Change page colour on every slide and keep to the legal text colour.
- Put text on flat colour or on a smooth patch.
- Keep text as unrotated HTML; let line offsets supply the wobble.
- Draw new objects for the user's subject with the kit.
- Keep chart bars honest: linear scale, zero baseline, value on every bar.

### Don't

- Don't use cream, white or pastel pages, dotted paper or thin pen lines.
- Don't scatter small doodles around the edges as decoration.
- Don't use emoji, stock icons, photos or raster images.
- Don't put body copy on scribble, or run a line behind text.
- Don't clean the drawings up: no perfect circles, matching eyes, or symmetrical houses.
- Don't add drop shadows, gradients, rounded cards or glows.
- Don't apply an SVG `filter` to a drawing or to a whole slide; the tile does the texture.
- Don't imitate a living artist's or a brand's characters. Invent your own.
- Don't use this for bad news, legal text or dense data.
- Don't negate CSS functions directly: `-clamp(...)` / `-min(...)` are silently ignored; use `calc(-1 * ...)`.

## CJK & International Content

The demo is entirely in English. A deck is written in one language: use this section only when the user's deck is in Chinese, Japanese or Korean, and then set every slide and the page chrome in it. Do not mix languages within a deck; only names, units and code stay in Latin. Add this font link to the `<head>`:

```html
<link href="https://fonts.googleapis.com/css2?family=ZCOOL+KuaiLe&family=Noto+Sans+SC:wght@500&display=swap" rel="stylesheet">
```

### Exact families

| Role | Replaces | Chinese | Weight | `--fat` (Chinese) |
|---|---|---|---|---|
| Headlines, numerals (`.h`) | Gochi Hand | **ZCOOL KuaiLe** (站酷快乐体) | 400 | 0.006em |
| Subheads (`.hh`), anything below 80px | Gochi Hand | **ZCOOL KuaiLe** | 400 | none (`text-shadow: none`) |
| Body, tag (`.b`, `.tag`) | Nunito 700 | **Noto Sans SC** (思源黑体) | 500 | none |

ZCOOL KuaiLe has crooked, blunt strokes like a child's marker, so it needs almost no fattening. **Threshold: 80px.** At 80px and above use 0.006em; below 80px use no shadow at all, because even a tiny one turns dense characters such as 都, 街 and 算 into blots. Never use Gochi's 0.032em on Chinese.

### Setup

- Set `<html lang="zh-CN">` and add the block below to the end of the type styles; `template.html` does not contain it. It switches the family order, `--fat`, body weight and line-height for the whole deck.
- Extend the body stack so Chinese body copy finds its font: `--font-body: 'Nunito', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif;`
- Digits in Chinese headlines use KuaiLe's own figures, which have a clear 5, so `.five` is not needed there.

```css
:lang(zh) .slide { font-weight: 500; }
:lang(zh) .h, :lang(zh) .hh { --fat: 0.006em; font-family: 'ZCOOL KuaiLe', 'Gochi Hand', cursive; letter-spacing: 0; }
:lang(zh) .hh { text-shadow: none; }          /* Chinese below 80px: no fattening, dense characters clog */
/* Full-width punctuation in display type: pull the empty part of the square in */
.pz { margin-left: -0.08em; margin-right: -0.52em; }         /* ，、。：； inside a line */
.pz.end { margin-right: -0.92em; }                           /* last mark of a line: hangs, takes no width */
.pz.mid { margin-left: -0.3em; margin-right: -0.3em; }       /* the middle dot in 周五·开街 */
:lang(zh) .b { font-weight: 500; line-height: 1.7; }
```

### Chinese typesetting

- Headlines 160–320px, line-height 1.12–1.15; four to six characters per line. Prefer simple characters in the largest line: 画歪了，才对。
- Subheads 60px or more; body 30px or more at line-height 1.7, at most 20 characters per line.
- Letter-spacing 0. No italics, no uppercase, no fake bold.
- Full-width punctuation （，。：！？「」）. ZCOOL KuaiLe gives every mark a full square, which leaves a hole in a big headline. In all display type (`.h`, `.hh`) wrap the mark, keeping it as real text:
  - inside a line: `三天<span class="pz">，</span>一条街` closes the gap to about a stroke width;
  - at the end of a line: `画歪了<span class="pz end">，</span>` hangs, so it adds no width and does not push centred or right-aligned lines off balance. Give the headline `--bleed:-0.12em -1em -0.12em -0.12em` so the specks still reach the hanging mark. After an open character such as 了 or 下, pull it further with `margin-left:-0.24em`;
  - middle dot: `周五<span class="pz mid">·</span>开街`, with no spaces around it.
  - body copy (`.b`) keeps normal full-width punctuation; do not wrap it.
- Prefer breaking a headline after its comma, so that the mark hangs at the line end.
- A space between Chinese and Latin or digits: `16:00 封路`. Break body copy by phrase with `<br>` so that no line starts with a single leftover character.
- Keep the deadpan voice in natural Chinese: 像不像没人管，开不开心，鸽子会看。Do not translate English jokes word for word.
- ZCOOL KuaiLe covers Simplified Chinese (GB2312). For rare characters and Traditional Chinese use Noto Sans SC / TC 900 for the headline instead of mixing fallback glyphs into one line. Japanese and Korean need their own headline face; Noto Sans JP / KR 900 with the specks is a safe default.

## Iteration Guide

1. Write one sentence per slide. If it has an "and", make two slides.
2. For each sentence choose the noun that will be drawn and what the drawing *does* in the layout.
3. Assign page colours so that neighbours differ, and note the text colour each one requires.
4. Place the text first, then plot the creature in the space left, crossing an edge.
5. Generate with the Drawing Kit, look, change the seed or the points, look again.
6. Set `--page`, `--bleed` and `--round` for every headline that sits on a patch or a second colour; check for stray specks around it.
7. Check numbers for the 5 and headlines for closed-up letters; in a Chinese deck, check for filled-in characters.
8. Verify all slides at 1920×1080, 1280×720 and on a phone.

## Known Gaps

- The headline fattening is a text-shadow. After export to PowerPoint the text is editable but shows Gochi Hand at normal weight, without specks, and the fonts must be installed.
- Chart value and year labels are SVG text; they become part of a picture on export.
- Gochi Hand has one weight and Latin characters only; accented letters outside Western European fall back to the next family.
- The grain tile repeats every 512px. It is not noticeable on drawings but would be on a full-page scribble; don't make one.
- The drawings are generated, not data-bound. Changing a chart value means regenerating its bars.
