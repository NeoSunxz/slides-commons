---
version: alpha
name: Snowline Handbook
description: A bilingual brand-handbook system for technical ski apparel, organised by altitude. A two-tone altimeter rail runs down the right edge of every slide; one coral tag marks the elevation of the current page. Above the 2,100 m snow line the page is bone-white, below it the page is blue-black rock, so the dark/light rhythm of the deck is the profile of a day on the mountain. Tall uppercase Big Shoulders Display headlines carry Chinese subtitles, body copy is Chinese in Noto Sans SC, labels and digits are Barlow. Tone-separated vector mountain scenes, garment flats, fabric macros and a contour map fill the image slots and can be replaced with photographs. Original design by slides-commons.
source-note: "Original design by slides-commons (MIT). Not derived from another template and not affiliated with any brand."

colors:
  rock: "#0c1218"
  snow: "#eceae4"
  glow: "#ff5c5c"
  glow-ink: "#b3202f"
  slate: "#33475a"
  glacier: "#93a8b6"
  text-2-rock: "#b4c1ca"
  text-2-snow: "#44525e"
  hair-rock: "#3a4a58"
  hair-snow: "#b7bcbd"
  drift: "#c3ccd1"
  stage-bg: "#05080b"

scene-colors:
  cold-ramp: "#0a1017 #131e29 #2a3d4f #4d6479 #8296a9 #c4ced6"
  alpenglow-ramp: "#5d4656 #9c555c #e07f70 #fbb59c #ffe3d2"
  whiteout-ramp: "#4f6070 #8092a0 #a5b4bd #cbd4d8 #e4e7e7 #efefec"
  lamp: "#ffdca8"
  garment-shell: "#ff5c5c / shade #d9444c / deep #a52c3a / highlight #ff8579 / line #5e1622"

color-aliases:
  slide-bg: "rock when --alt < 2100, snow when --alt >= 2100"
  text: "snow on rock, rock on snow"
  accent: glow

typography:
  hero:
    fontFamily: "Big Shoulders Display, Noto Sans SC, Arial Narrow, sans-serif"
    fontSize: 224px
    fontWeight: 800
    lineHeight: 0.86
    letterSpacing: -0.005em
    textTransform: uppercase
  title-xl:
    fontFamily: "Big Shoulders Display, Noto Sans SC, Arial Narrow, sans-serif"
    fontSize: 156px
    fontWeight: 800
    lineHeight: 0.88
    textTransform: uppercase
  title:
    fontFamily: "Big Shoulders Display, Noto Sans SC, Arial Narrow, sans-serif"
    fontSize: 112px
    fontWeight: 800
    lineHeight: 0.92
    textTransform: uppercase
  number:
    fontFamily: "Big Shoulders Display, Noto Sans SC, Arial Narrow, sans-serif"
    fontSize: 76px
    fontWeight: 800
    lineHeight: 1
    fontVariantNumeric: tabular-nums
  table-key:
    fontFamily: "Big Shoulders Display, Noto Sans SC, Arial Narrow, sans-serif"
    fontSize: 44px
    fontWeight: 800
    lineHeight: 1
  item-en:
    fontFamily: "Big Shoulders Display, Noto Sans SC, Arial Narrow, sans-serif"
    fontSize: 38px
    fontWeight: 800
    lineHeight: 1.05
    textTransform: uppercase
  subtitle-zh:
    fontFamily: "Barlow, Noto Sans SC, sans-serif"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 1.35
    letterSpacing: 0.04em
  item-zh:
    fontFamily: "Barlow, Noto Sans SC, sans-serif"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 1.35
  body:
    fontFamily: "Barlow, Noto Sans SC, sans-serif"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 1.75
  small:
    fontFamily: "Barlow, Noto Sans SC, sans-serif"
    fontSize: 26px
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Barlow, Noto Sans SC, sans-serif"
    fontSize: 20px
    fontWeight: 600
    letterSpacing: 0.1em
    textTransform: uppercase
  axis:
    fontFamily: "Barlow, Noto Sans SC, sans-serif"
    fontSize: 22px
    fontWeight: 500

spacing:
  page-left: 96px
  content-right: 1704px
  rail-left: 1800px
  chrome-top: 48px
  title-top: 130px
  content-bottom: 985px
  footer-bottom: 34px

canvas:
  width: 1920px
  height: 1080px

altimeter:
  scale: "0.42 px per metre"
  formula: "y = 120 + (3200 - altitude) * 0.42"
  range: "3,200 m at y 120; 1,200 m at y 960"
  snow-line: "2,100 m at y 582"

components:
  rail:
    position: "absolute; right: 0; width: 120px; height: 1080px"
    description: "Bone above y 582, rock below, identical on every slide. Ticks every 100 m, long ticks and labels every 500 m. Labels closer than 60 m to the current altitude are left out so the tag never half-covers a number."
  altitude-tag:
    background: "{colors.glow}"
    height: 48px
    description: "Arrow-shaped tag that reaches 54px into the page. Positioned only by --alt on the section. Barlow 600 27px in rock."
  chrome-top:
    position: "absolute; top: 48px; left: 96px; right: 216px"
    description: "Left: mark + wordmark, Big Shoulders 800 32px, +0.09em. Right: section label, English then Chinese, 20px."
  footer:
    position: "absolute; bottom: 34px; left: 96px; right: 216px"
    description: "Left: document name and data note. Right: time of day, then 03 / 15. 20px."
  shot:
    description: "Image slot. <figure class=\"shot\"> with absolute left/top/width/height, holding one inline SVG scene (preserveAspectRatio xMidYMid slice) or one photograph."
  pin:
    size: 44px
    description: "Numbered bone disc with a 4px rock ring, 24px Barlow 600. Marks a point on a drawing; the text is in a list beside it."
  range-bar:
    height: 28px
    description: "Altitude span of a product, drawn in an SVG aligned over fixed-height table rows, with a dashed snow line through all rows."
  strata:
    description: "Stacked fabric bands with a temperature curve, read like a snow-pit profile."
  loupe:
    size: 316px
    description: "Circular close-up with a 4px rock ring and a 10px bone halo, straddling the lower edge of a macro band."
  lift-loop:
    description: "Two parallel ropes around two bullwheels, tilted uphill, carrying one garment per stage."
---

# Snowline Handbook

> **Original design by slides-commons** (MIT). Not derived from another template or preset. The demo deck describes "Rimefold 霜褶", an invented ski-apparel brand. Its people, products, figures, tests and mark are fictional, and the template is not affiliated with, or endorsed by, any real brand.

## Frontend Slides Fixed-Stage Policy

Generate every deck as a **fixed 1920×1080 stage** that scales uniformly to the browser viewport. The deck stays 16:9 on every screen, including phones. It may letterbox or pillarbox; it never reflows.

- Include the full contents of `viewport-base.css` in the deck's `<style>` block. It defines `.deck-viewport`, `.deck-stage`, `.slide`, `.slide.active` / `.slide.visible`, print rules and reduced-motion rules.
- Slide visibility is controlled by the `.active` / `.visible` classes, never by `display: none`. The first slide carries both classes in the HTML, so the deck shows something before the script runs.
- Scale with one transform on `.deck-stage`: `factor = min(innerWidth/1920, innerHeight/1080)`, then `translate(x, y) scale(factor)`.
- All measurements in this document are px at 1920×1080. No `vw`, `vh`, `clamp()` or media queries inside slides.
- `viewport-base.css` sets `max-width/max-height: 100%` on `svg` and `img`. `.shot > svg` resets it; nested `<svg>` elements need `style="max-width:none;max-height:none"`.
- Verify in rendered screenshots at 1920×1080, 1280×720 and one phone viewport. A `scrollHeight` check alone is not enough.

`template.html` is a working reference implementation: inline scaler, keyboard / wheel / click / swipe paging, static page numbers and altitudes (no script fills in text).

## Overview

The deck is **one day of skiing**. Each slide sits at an elevation and a time of day. The altimeter rail on the right shows where; the snow line at 2,100 m decides the page colour. Dark and light pages therefore never alternate for decoration: when the page turns white, the reader has climbed above the snow line.

**Key characteristics**

- A two-tone rail, the same on every slide, with one coral tag that moves.
- Very tall condensed uppercase English headlines, each with a short Chinese subtitle. Body copy is Chinese.
- Scenes, garments and fabrics are drawn as **tone separations**: flat shapes in 6–11 steps of one cold ramp, like a screen print. No outlines around mountains, no clip-art.
- One hot accent. It belongs to the altitude tag, the hero garment and one data point per chart.
- Technical drawing as argument: a cutaway, a strata profile, loupes, a contour map.

**Density: medium.** One drawing or image idea per slide, one table or chart at most, at most two sentences of body copy beside the headline. Full-bleed scenes on three slides out of fifteen; band scenes on three more.

## Altitude System

This is the part to get right. Everything else can be adapted.

1. **Give every slide an altitude** between 1,240 and 3,180 m and write it once: `<section class="slide snow" style="--alt:2640">`. The tag position follows from `--alt` in CSS. Write the same number, with a comma, in the `.tag` span.
2. **Page class follows altitude.** `--alt >= 2100` → `.snow`; below → `.rock`. Never choose the class first.
3. **Shape the day.** Chapters start in a valley and end on a height, so each chapter opens dark and turns light. The demo profile is 1,240 · 2,120 · 1,860 · 2,640 · 2,900 · 1,980 · 2,300 · 1,640 · 2,520 · 1,780 · 2,210 · 3,180 · 1,520 · 2,260 · 1,240. No more than three pages of one colour in a row. The most important evidence sits highest.
4. **Keep the arithmetic honest.** If a slide quotes the day's total, compute it from the profile (the demo's descents add up to 5,260 m).
5. **Rail labels:** 3,000 / 2,500 / 2,000 / 1,500. Leave out any label within 60 m of the slide's own altitude.
6. **Times** in the footer rise through the deck (06:40 → 19:10). If the deck is not about a day, drop the time and keep only the page number.
7. **Other subjects.** Replace metres with any ordered scale the story climbs: depth, distance, temperature, project stage. Keep one threshold where the page colour flips, and explain it once on the contents slide. If the story has no such scale, use another template.

Where a drawing shows altitude, use the rail's own scale so the two line up. The cover's dashed snow line is at y 582; the contents chart crosses it at y 582; the four terrain images on slide 6 have their top edges at the elevation they stand for.

## Colors

- **Rock** `{colors.rock}`: page below the snow line, text above it, chart lines on snow.
- **Snow** `{colors.snow}`: page above the snow line, text below it.
- **Glow** `{colors.glow}`: the accent as a **fill** anywhere, and as **text only on rock** (6.2:1). On snow it fails as text.
- **Glow ink** `{colors.glow-ink}`: the accent as text on snow (5.5:1), used for numbered items only.
- **Slate** `{colors.slate}`: second garment, chart fill, towers. **Glacier** `{colors.glacier}`: neutral chart fill and drawing lines on rock. **Drift** `{colors.drift}`: area fills on snow.
- **Secondary text**: `{colors.text-2-rock}` on rock (10.2:1), `{colors.text-2-snow}` on snow (6.7:1).
- **Hairlines**: 1px `{colors.hair-rock}` / `{colors.hair-snow}`.

Primary text is 15.6:1 on both pages. Lowest measured contrast in the demo deck: 5.5:1 (glow-ink numerals), 5.6:1 (snow-line label over the cover sky).

### Accent rules

- Fixed uses: the altitude tag; numbered pins and list numerals.
- Free uses: **one** object, or one kind of thing, per slide: a jacket, a bar, a run, a peak, the thread and zip on the craft slide. If the hero garment is coral, avoid other coral there beyond a small echo.
- Scenes may contain coral only as clothing or alpenglow.
- To re-theme, change `--glow` and `--glow-ink` together, then the garment ramp and the alpenglow ramp. Good alternatives: signal yellow `#ffd23f` (ink variant `#7a5a00`), safety orange `#ff7a1a` (`#a84300`). Keep the accent warm; a cold accent disappears in the scenes.

## Typography

### Font Family

**Big Shoulders Display** 800 for headlines, product names and large figures. **Barlow** 500/600 for labels, digits and Latin words in running text. **Noto Sans SC** 400/500/700 for all Chinese. No other family, no italics.

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Barlow:wght@500;600&family=Big+Shoulders+Display:wght@800&display=swap" rel="stylesheet">
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;700&display=swap" rel="stylesheet">
```

### Type Scale

| Token | Size / line-height | Weight | Use |
|---|---|---|---|
| `{typography.hero}` | 224 / 0.86 | 800 | Cover and closing, two lines of ≤ 9 letters |
| `{typography.title-xl}` | 156 / 0.88 | 800 | Statement slide, two lines |
| `{typography.title}` | 112 / 0.92 | 800 | Every other slide, one or two lines |
| `{typography.number}` | 76 / 1 | 800 | Key figures, unit at 0.45em in Barlow |
| `{typography.table-key}` | 44 / 1 | 800 | Product names, table figures |
| `{typography.item-en}` | 38 / 1.05 | 800 | English item name before a Chinese one |
| `{typography.subtitle-zh}` | 36 / 1.35 | 700 | Chinese subtitle, 18px under the headline |
| `{typography.item-zh}` | 30 / 1.35 | 700 | Chinese item title |
| `{typography.body}` | 28 / 1.75 | 400 | Body copy |
| `{typography.small}` | 26 / 1.55 | 400 | Supporting lines under an item |
| `{typography.axis}` | 22 / 1.3 | 500 | Axis values, table heads, units |
| `{typography.label}` | 20 / 1.3, +0.1em | 600 | Section label; footer at 500 without tracking |

**Size floor.** Anything meant to be read is ≥ 26px. 22px is for axes, table heads and units; 20px only for the section label, the rail and the footer. Nothing is smaller. Tiny grey captions are the usual weakness of this genre; cut the caption before shrinking it.

### Headline rules

- Two to six words, imperative or plain statement, uppercase by CSS (write the source in sentence case). No full stop.
- The Chinese subtitle **says the same thing in its own words**; it is not a gloss. "Keep it on the lift" → 「让它一直在山上转」.
- Break two-line headlines by hand with `<br>`; the longer line goes second.
- Headlines sit on a clear page or a calm sky. They never cross a rule, a ridge or an image edge.

## Layout

| Zone | Position |
|---|---|
| Top chrome | y 48–80, x 96–1704 |
| Headline block | top 130 (140 on cover and closing), left 96 |
| Companion text | top 136–150, right column ending at x 1704, width 414–804 |
| Content | y 350–985 |
| Footer | bottom 34, x 96–1704 |
| Altimeter rail | x 1800–1920, full height |

- The headline is always top-left; companion text, if any, is top-right on the same band. This leaves the lower 60% to one drawing.
- Everything is placed with `.at` (absolute, explicit left/top/width). There is no generic card grid.
- Scenes run from x 0 to x 1800 and stop at the rail. They are either full height or a band; a band never touches the headline block.
- Keep x 1704–1800 free of text: the altitude tag reaches in there.
- Leave 24px between any text box and an image edge, hairline or drawing.

## Depth and Elevation

Flat. No shadows, glass, rounded cards or borders around images. Depth comes from haze inside the scenes and from the rail lying over them. The only soft light is groomer lamps and village lights in night scenes.

## Image Slots

Every picture is a `<figure class="shot">`. The template ships with drawn scenes so that it works without any photography; each slot accepts a photograph.

### Swapping in a photograph

```html
<!-- band or panel, no text on top -->
<figure class="shot photo" style="left:0;top:440px;width:1800px;height:560px;--focus:62% 40%">
  <img src="night-groomer.jpg" alt="Two groomers working a slope at night">
</figure>

<!-- full-bleed under the headline and footer -->
<figure class="shot photo under" style="left:0;top:0;width:1800px;height:1080px;--focus:70% 60%;--expose:.85">
  <img src="ridge.jpg" alt="A skier on a ridge">
</figure>
```

- Replace the whole `<svg>` inside the figure with one `<img>`; add `photo`, and `under` if text lies on it. Keep the figure's position.
- `object-fit: cover` is built in. `--focus` is the focal point (`object-position`); put it on the skier's chest or the summit, not on the horizon.
- **Treatment is automatic and not optional:** monochrome (`grayscale(1)`), then a cold slate tint at 22%. Mixed white balances are what makes a lookbook look assembled. `--expose` (0.7–1.2) evens out brightness between pictures.
- `under` adds a scrim in the page colour over the top 48% and the bottom 8%. It holds 4.5:1 for secondary text even over the wrong picture (a black photo on a snow page, a white one on a rock page), but choose a picture that already matches: pale and empty at the top for `.snow`, dark sky for `.rock`.
- **Colour photographs:** allowed on at most one slide, for the hero garment, with `style="filter:none"` on the `<img>` and the accent used nowhere else.
- Do not place text on a photograph outside the scrimmed zones.
- Files: 1800px wide for bands and full-bleed, 900px for terrain panels, JPEG or WebP. For a single-file deck, embed them as `data:` URIs.

### How many people

- One person per picture, small: 8–15% of the picture height in landscapes. The mountain is the subject.
- At most one slide with a group, at most three people. No portraits in a row, no posed smiles, no faces filling the frame. Goggles down is fine.
- Pictures of people need consent and a credit; put the credit in the alt text or the footer note, never invent one.

### If there are no photographs

Keep the drawn scenes. They are the finished design, not placeholders. Rearrange before you redraw: the range on the cover (`#range-cold`, `#range-warm`) can be re-tinted for another time of day, as the closing slide does with one dark overlay and no warm layer. Draw a new scene only when the story needs a place that is not in the deck. Do not generate or download stock imagery unasked.

## Drawing a New Scene

The scenes are tone separations of a small rendered terrain: a height field, a sun, then the brightness cut into flat steps. The script below needs only Node, has no dependencies, and prints an SVG that matches the template (about 80–130 KB; raise the 1.6 px thinning distance to shrink it).

```js
// node ridge.mjs > ridge.svg   Tone-separated snow range. Change SEED, SUN, PEAKS, RAMP.
const SEED = 8, W = 640, H = 360, SCALE = 3, SUN = [0.80, -0.42, 0.42];
const PEAKS = [[0.72, 0.52, 0.30], [0.47, 0.60, 0.17], [0.20, 0.66, 0.10]];            // x, depth, height
const RAMP = ['#101923', '#1d2b39', '#314457', '#41566a', '#566c81', '#758a9d', '#9fb0bd'];
const LEVELS = [0.10, 0.18, 0.26, 0.35, 0.45, 0.56];                                    // RAMP[0] is the base fill
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7 + SEED * 7.3) * 43758.5; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, f = (t) => t * t * (3 - 2 * t), m = (a, b, t) => a + (b - a) * t;
  return m(m(hash(i, j), hash(i + 1, j), f(u)), m(hash(i, j + 1), hash(i + 1, j + 1), f(u)), f(v)) * 2 - 1; };
const ridged = (x, y) => { let s = 0, a = 0.5, w = 1; for (let o = 0; o < 6; o++) { let n = 1 - Math.abs(noise(x, y)); n *= n * w; w = Math.min(1, n * 1.7); s += a * n; a *= 0.48; x = x * 2.07 + 13.7; y = y * 2.07 + 5.3; } return s; };
const height = (x, y) => { let h = 0.02; for (const [px, py, ph] of PEAKS) h += ph * Math.exp(-Math.pow(Math.hypot((x - px) / 0.16, (y - py) / 0.13), 1.2)) * (0.42 + 0.75 * ridged(x * 7, y * 7)); return h; };
const lum = new Float32Array(W * H).fill(-1), sky = [];
for (let i = 0; i < W; i++) {                                                           // one ray per column, near to far
  const a = (i - W / 2) / W; let y0 = H;
  for (let t = 0.12; t < 1 && y0 > 0; t += 0.0012) {
    const x = 0.5 + a * t * 1.05, y = t, h = height(x, y), sy = Math.max(0, H * 0.86 - ((h - 0.05) / t) * W * 0.95);
    if (sy >= y0) continue;
    const e = 0.0016, gx = (height(x + e, y) - h) / e, gy = (height(x, y + e) - h) / e, n = 1 / Math.hypot(gx, gy, 1);
    const sun = Math.max(0, (-gx * SUN[0] - gy * SUN[1] + SUN[2]) * n), snow = n + 0.12 * noise(x * 90, y * 90) > 0.44 ? 1 : 0.2;
    const haze = Math.min(0.7, (t - 0.12) * 0.8) * Math.exp(-h * 14), v = snow * (0.07 + 0.66 * sun) * Math.min(1, 0.4 + h * 6) * (1 - haze) + 0.32 * haze;
    for (let j = Math.floor(sy); j < y0; j++) lum[j * W + i] = v;
    y0 = Math.floor(sy);
  }
  sky.push(y0);
}
let g = lum; for (let k = 0; k < 2; k++) g = g.map((v, p) => (v < 0 ? v : [0, 1, -1, W, -W].reduce((s, d) => s + Math.max(0, g[p + d] ?? v), 0) / 5)); // soften
// marching squares: closed outlines of { g >= L }, interpolated, thinned to one point per ~1.6px
const EDGES = [[], [[3, 0]], [[0, 1]], [[3, 1]], [[1, 2]], [[3, 0], [1, 2]], [[0, 2]], [[3, 2]], [[2, 3]], [[2, 0]], [[0, 1], [2, 3]], [[2, 1]], [[1, 3]], [[1, 0]], [[0, 3]], []];
const outline = (L) => {
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -9 : g[y * W + x]), next = new Map(), pos = new Map();
  for (let y = -1; y < H; y++) for (let x = -1; x < W; x++) {
    const c = [at(x, y), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1)], q = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
    const id = [`${x},${y}h`, `${x + 1},${y}v`, `${x},${y + 1}h`, `${x},${y}v`];
    for (const [from, to] of EDGES[c.reduce((s, v, k) => s | (v >= L) << k, 0)]) {
      for (const k of [from, to]) { const m = (k + 1) % 4, t = (L - c[k]) / (c[m] - c[k]); pos.set(id[k], [q[k][0] + (q[m][0] - q[k][0]) * t, q[k][1] + (q[m][1] - q[k][1]) * t]); }
      next.set(id[from], [...(next.get(id[from]) ?? []), id[to]]);
    }
  }
  let d = '';
  while (next.size) {
    let k = next.keys().next().value, last = null; const pts = [];
    while (next.has(k)) { const to = next.get(k), p = pos.get(k); if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) > 1.6) pts.push(last = p); const n = to.pop(); if (!to.length) next.delete(k); k = n; }
    if (pts.length > 5) d += 'M' + pts.map((p) => p.map((v) => Math.round(v * SCALE)).join(' ')).join('L') + 'z';
  }
  return d;
};
const line = 'M' + sky.map((y, x) => `${x * SCALE} ${y * SCALE}`).join('L') + `L${W * SCALE} ${H * SCALE}L0 ${H * SCALE}z`;
console.log(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W * SCALE - 6} ${H * SCALE - 6}"><path fill="${RAMP[0]}" d="${line}"/>${LEVELS.map((L, k) => `<path fill="${RAMP[k + 1]}" d="${outline(L)}"/>`).join('')}</svg>`);
```

1. Try 8–10 seeds and pick one with a clear summit on the right third and an empty upper left.
2. Put a vertical sky gradient behind it, darkest at the top. Dawn: `#0d1722 → #24374a → #626d82 → #c79a96`. Storm: `#768999 → #c6cfd4`. Whiteout: `#d9dfe1 → #ebedeb`. Night: `#0a1016 → #1d3145`.
3. For alpenglow, run `outline()` a second time on a sun-only brightness (no sky light, faded out below 60% of the summit height) and fill it with the alpenglow ramp. Warm light only on the sunward faces, only near the top.
4. Close the picture with one foreground shape: a ridge in `{colors.rock}` with a 3px cold rim, or a smooth snow shoulder. It gives the text a quiet base and the skier somewhere to stand.
5. Add one human trace. A track, a skier, a lamp. One is enough.

**Budget:** ≤ 120 KB per full-bleed scene, ≤ 30 KB per panel, `template.html` under 700 KB. Never use `<filter>`, `feTurbulence` or blend modes: they make paging stutter.

### Skiers

- Draw the figure 80–150px tall in landscapes, up to 180px in panels. Larger, flat figures look like clip-art.
- Build limbs as tapered capsules: hip 7.6 → knee 6 → ankle 5, shoulder 6 → elbow 4.8 → wrist 4 (units: standing height 100). Skis are 85–105 units long, 2.6 thick, with the tip curled for the last 6.
- Convincing poses come from the joints. Knees always bent and ahead of the boots; hands in front of the hips; chest over the front boot. Carving: hips drop to the inside, shoulders stay level, both skis parallel. Skinning: one ski forward, opposite pole planted. In the air: knees up, one hand to the ski.
- Two tones per garment, light side and shade side. Jacket coral, trousers near-black, helmet bone, one dark goggle band. No face.
- Every skier leaves something: twin track lines, spray, a dashed flight path.
- In powder, spray covers skis and shins and is brighter than the slope behind it, so keep that slope in shade.

## Drawing Garment Flats

The jacket and bib on slide 8 are front-view technical flats in a coordinate system centred on the zip (x 0), about 740 units tall.

- **Symmetry first.** Draw the right half of sleeve, body, hood and cuff as closed paths; mirror with `transform="scale(-1 1)"`. Then add the asymmetric parts: chest pocket, pass pocket, mark, zip pulls.
- **Order:** sleeves → cuffs → body → side panels in the shade tone → pockets → hood → collar → centre zip.
- **Proportions:** shoulder width ≈ 0.5 of body length, sleeve ends just below the hem of the hand pocket, hood helmet-sized (0.57 of the body width), hem slightly longer at the back.
- **Lines:** outlines and seams 2.4 in the garment's own dark (`#5e1622` on coral, `#9fb2c0` on slate); topstitching 1.5 dashed `5 4`; zips 5–7 in rock with a fine dashed centre. Never black outlines on rock.
- **Shading:** one shade tone on side panels and sleeve undersides, two or three highlight creases. No gradients.
- **Cutaway:** cut one half open along a single curve, edge it with a 3px bone line and show the layers in wearing order from the edge inwards: membrane with taped seam, insulation baffles, inner pocket, powder skirt.
- Label with numbered `.pin` elements and an HTML list beside the drawing. At most nine pins. No leader lines across the garment.
- To show another garment, keep the ramp and line weights, redraw the silhouette. Do not trace a real product.

### Fabrics and details

- Shell: broad folds as 11 tone steps plus a rotated grid pattern at 25–35% for the ripstop. Insulation: wavy quilt channels in four tones. Grid fleece: rounded squares in a pattern. Merino: small V stitches over soft folds.
- Meltwater beads: a dark ellipse under, a gradient disc, a white dot top-left. Mixed sizes, mostly tiny.
- Loupes show construction flat and straight on, two or three times larger than the band behind them.

## Signature Moves

- **The rail and the snow line.** Page colour is a reading, not a choice.
- **Images as altitude.** Pictures stepped so their top edges stand at real elevations.
- **Strata.** Layers drawn like a snow pit with a temperature curve through them.
- **The cutaway.** One large garment opened along a single curve.
- **The same range twice.** Alpenglow on the cover, unlit with village lights on the closing slide.
- **Tall English, plain Chinese.** A shouted headline, then a calm sentence.

Use at least the first and one other in any deck.

## Components

- **Mark and wordmark:** two peaks, one split by a fold, in `currentColor` (`<g id="mark">` in the sprite at the top of the stage), then the name in Big Shoulders 800 at +0.09em. It belongs to the fictional brand: replace it with the user's own logo (single colour, ≤ 32px high), or with the name alone if there is none. Do not redraw a real logo from memory.
- **Section label:** English in tracked capitals, Chinese beside it untracked.
- **Item head:** `.t-item` English + `.zh-item` Chinese on one baseline, `.small` line under it.
- **Trail markers:** circle, square, diamond, double diamond as list bullets, matching symbols on the map. Each symbol means one item; do not imply a real grading scale.
- **Table:** a real `<table>` with fixed row heights, 1px hairline above each row, no zebra, no vertical rules, plain text in cells. Charts that belong to a table are drawn in an SVG laid over the free part of the rows, never inside cells.
- **Charts:** one line at 5px, one area fill, no legend box, direct labels. Gridlines stay inside the filled area or stop before labels. One coral point for the value the slide is about.
- **Key figures:** `.num` with a small unit, a `.small` caption, three across at most.

All text is HTML text placed over the drawings, never SVG `<text>`, so it stays editable when the deck is exported to PowerPoint.

## Slide Archetypes

| # | Altitude | Slide | Build |
|---|---|---|---|
| 1 | 1,240 | **Cover** | Full-bleed dawn range, `hero` in the empty sky, dashed snow line with label, skier on a dark ridge, Chinese title line at the bottom |
| 2 | 2,120 | **Contents** | The day's profile as an area chart, black below the snow line and grey above it; a pin at the valley where each chapter starts; five columns of chapter names and page numbers |
| 3 | 1,860 | **Story** | Title left, one paragraph of ≤ 90 characters right, night band underneath |
| 4 | 2,640 | **Philosophy** | Full-bleed whiteout, `title-xl`, three-line answer top-right, one skier and one track |
| 5 | 2,900 | **Principles** | Four items with trail markers left; contour map right with four runs from one summit, one coral |
| 6 | 1,980 | **Terrains** | Four images of equal width and rising height, tops aligned to the rail, captions on a common line below |
| 7 | 2,300 | **Product system** | Table: name, type, use, weight, altitude range; range bars with a dashed snow line |
| 8 | 1,640 | **Cutaway** | Large jacket flat with the right half opened, bib beside it, nine pins, list at left |
| 9 | 2,520 | **Layering** | Strata with temperature curve, layer names and readings aligned to the bands |
| 10 | 1,780 | **Fabric data** | Four swatches as column heads over a real table; thin bars under one row |
| 11 | 2,210 | **Craft** | Macro band with three loupes on its lower edge, one caption under each |
| 12 | 3,180 | **Field test** | Storm band behind a short title, wind log below, one sentence of method and result |
| 13 | 1,520 | **Care loop** | Tilted lift rope with five jackets; three stages above the rope, two beside the return line |
| 14 | 2,260 | **Season** | Snow depth over eight months with four events on the curve; three figures top-right |
| 15 | 1,240 | **Closing** | The cover range at night, coral track to the village, sign-off and contact |

Shorter decks: 1, 2, 4, 6, 8, 9, 12, 15 make a complete eight-slide talk. Recompute the profile when slides are removed so the day still starts and ends in the valley.

## Content Rules

- Facts, dates, weights, test results and standards come from the user. If a figure is missing, ask, leave the item out, or mark it as an example; never invent performance claims. State the test method next to the number.
- Third-party material and technology names are trademarks. Use them only if the user supplies them, spelled as supplied.
- Safety: do not present layering, temperature or snowpack drawings as safety advice. Say when a drawing is schematic, as slide 9 does.
- Demo footers read 「示例品牌，数据均为虚构」. Replace that with the user's document name, and drop the note when the data is real.

## Motion

- Text blocks with `.rv` fade in and rise 14px over 0.5 s, staggered by `--i` × 60 ms with `--i` ≤ 6; the tag slides in from the right. Everything is in place 0.9 s after paging.
- It is a CSS animation with `backwards` fill on `.slide.visible`. The resting CSS is the final state, so print, export and reduced motion need no script.
- Scenes, drawings and charts do not animate. Nothing loops.

## Do's and Don'ts

### Do

- Set `--alt` first, then let it choose the page colour.
- Keep the upper left of every scene empty enough for the headline.
- Align drawings to the rail scale whenever they show altitude.
- Use one drawing per slide and make it large.
- Write Chinese copy as short, concrete sentences about use.
- Check contrast on the rendered slide, not in the token table.

### Don't

- Don't use pure black or pure white, or a second accent hue.
- Don't set glow coral as text on a snow page.
- Don't put text across a ridge line, seam, gridline or image edge.
- Don't frame images, round their corners or add drop shadows.
- Don't add icons, emoji, flags or badge rows.
- Don't put a full-bleed scene on every slide; the diagrams need quiet pages around them.
- Don't use raster textures or SVG filters for grain.
- Don't imitate the layout, slogans, product names or logo of an existing outdoor brand.

## CJK & International Content

The template is bilingual by design: English display type, Chinese subtitles and Chinese body. `<html lang="zh-CN">`; English runs carry `lang="en"`.

### Families

| Role | Latin | Chinese | CJK weight |
|---|---|---|---|
| Headlines, product names, figures | Big Shoulders Display 800 | Noto Sans SC | 700 |
| Subtitles, item titles | Barlow 600 | Noto Sans SC | 700 |
| Body, small, table cells | Barlow 500 | Noto Sans SC | 400 |
| Labels, footer, axes | Barlow 500/600 | Noto Sans SC | 500 (falls to 700 at 600) |

Stacks are Latin first, so digits and Latin words in Chinese sentences stay in Barlow:

```css
--font-display: 'Big Shoulders Display', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', 'Arial Narrow', sans-serif;
--font-body: 'Barlow', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', 'Helvetica Neue', Arial, sans-serif;
```

### Chinese-only decks

- Headlines: Noto Sans SC 700 at 0.72× the Latin size (`title` 80px, `title-xl` 112px, `hero` 160px), line-height 1.15, tracking 0. Two lines of ≤ 8 characters. There is no condensed Chinese face in this system; do not squeeze Chinese with `transform: scaleX`.
- Drop the subtitle or use it for a real second thought, and keep a short English line only if the user's brand uses one.
- Section label: Chinese only, 20px, weight 600, no tracking.

### English-only decks

- Set `<html lang="en">`. Subtitles become one Barlow 600 line at 34px, sentence case. Body is Barlow 500, 28px, line-height 1.5. The Noto Sans SC link can go.

### Rules for Chinese text

- Line-height 1.75 for body, 1.55 for supporting lines, 1.35 for titles. Tracking 0, except 0.04em on the 36px subtitle.
- Body ≥ 28px, supporting lines ≥ 26px, labels and footer ≥ 20px.
- Full-width punctuation （，。：；、）. Subtitles and item titles end without a full stop.
- A space between Chinese and digits or Latin: `机洗 20 次`, `2,100 米`. Thousands with a comma, matching the rail.
- Units in Chinese in sentences (`毫米`, `克`, `米`); symbols in tables and readings (`540 g`, `18 °C`). A true minus sign for temperatures: `−14 °C`.
- No line may end with a single character on its own. Shorten the sentence rather than the type size.
- Write it in Chinese from the start. Name the action and the thing: 「坏了能修」, not a translated abstraction.

Other scripts: Japanese uses Noto Sans JP, Traditional Chinese Noto Sans TC, Korean Noto Sans KR in the same places. Big Shoulders Display covers Latin with Western and Central European accents; for Cyrillic or Greek headlines substitute a condensed face that has them.

## Iteration Guide

1. List the slides and give each an altitude and a time. Draw the profile. Chapters should start in valleys.
2. Set `--alt`, the `.rock` / `.snow` class and the tag text on each section; leave out rail labels within 60 m.
3. Write the English headline and the Chinese subtitle separately, then the body in at most two sentences.
4. Choose the one drawing or picture for the slide and give it 60% of the height.
5. Place the coral once.
6. Replace the wordmark, footer note and every demo figure.
7. Render all slides. Look for text on edges, single-character last lines, labels on gridlines, and coral text on snow.

## Known Gaps

- The photo treatment uses a CSS filter on the image only; it never applies to text.
- Scenes are large inline paths. Editors that reformat HTML may be slow; edit text by searching for it.
- The range sprite at the top of the stage is shared by slides 1 and 15. If you delete one, keep the sprite; if you replace both with photographs, delete it and save about 150 KB.
- The temperature curve, range bars and season chart are hand-placed SVG; there is no data binding. Formulas: rail `y = 120 + (3200 − m) × 0.42`; range bars `x = 1304 + (m − 1200) × 0.2`.
- No video or team slide archetype. For people, use one small figure in a landscape and a text list of names and roles.
