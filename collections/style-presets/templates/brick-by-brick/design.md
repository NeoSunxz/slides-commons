---
version: alpha
name: Brick by Brick
description: "A childlike, moulded toy-brick system. Every page is one flat candy colour with one big simple composition. Two kinds of drawing: front-view bricks (words in letter bricks, characters that are a brick with a face, bar charts made of stacked bricks) and isometric models that are really built, brick by brick, on a stud grid: a dinosaur, a house, a truck, a rocket. All drawings are inline SVG made by one compact script, so changing a word, a number or a colour redraws them. Fredoka One for titles, Quicksand 700 for text, dark violet ink instead of black. Built for children's and education programmes, libraries, workshops and light-hearted project stories. Original design and drawings by slides-commons contributors."
source-note: "Original design and drawings by slides-commons contributors (MIT). Not derived from another template, not affiliated with any toy company."

colors:
  ink: "#35305A"
  sky: "#A6DCFF"
  peach: "#FFDDBB"
  cream: "#FFF0DB"
  mint: "#B5EED9"
  lilac: "#C6B4FF"
  ice: "#CFE8FF"
  sunny: "#FFE07D"
  pink: "#FFCDE0"
  tangerine: "#FFC08F"
  aqua: "#BDEEF0"
  dusk: "#5A49AE"
  card: "#FFFFFF"
  stage-bg: "#2B2551"

typography:
  title: { fontFamily: "Fredoka One", fontSize: 104px, fontWeight: 400, lineHeight: 1.0 }
  big: { fontFamily: "Fredoka One", fontSize: 124px, fontWeight: 400, lineHeight: 1.06 }
  sub: { fontFamily: "Fredoka One", fontSize: 46px, fontWeight: 400, lineHeight: 1.15 }
  lead: { fontFamily: "Quicksand", fontSize: 38px, fontWeight: 700 }
  body: { fontFamily: "Quicksand", fontSize: 34px, fontWeight: 700, lineHeight: 1.35 }
  label: { fontFamily: "Quicksand", fontSize: 32px, fontWeight: 700 }

spacing:
  page-x: 96px
  title-top: 88px
  lead-top: 212px
  safe-margin: 64px

canvas:
  width: 1920px
  height: 1080px

components:
  letter-brick: "2x2 stud brick with one white letter and two studs."
  character: "One brick with a printed face, two bendy arms and two boots."
  model: "Real parts on a stud grid, joined only by studs, on one base plate. 40 to 120 parts for a hero model, 15 to 35 for a small one."
  brick-chart: "Bars of stacked bricks, one brick = a round number; the tallest bar wobbles."
  card: "White, 48px radius, 12px hard shadow in a darker page colour. Instruction steps and parts lists only."
---

# Brick by Brick

> **Original design and drawings by slides-commons contributors** (MIT). Not derived from another template and not affiliated with, or endorsed by, any toy company. Call the pieces "toy bricks". Mapleby Library, its crew and Gregory the dinosaur are fictional.

## Frontend Slides Fixed-Stage Policy

Generate every deck as a **fixed 1920×1080 stage** that scales uniformly to the browser viewport. It stays 16:9 on every screen, letterboxed where needed, and never reflows.

- Include the full contents of `viewport-base.css` in the `<style>` block. Visibility is controlled by `.active` / `.visible`, never by `display: none`. The first slide carries both classes in the HTML.
- Scale with one transform on `.deck-stage`: `f = min(innerWidth/1920, innerHeight/1080)`, then `translate(x, y) scale(f)`.
- All measurements are px at 1920×1080. Every `.art` layer has the viewBox `0 0 1920 1080`, so SVG coordinates and CSS `left` / `top` are the same numbers. No `vw`, `vh`, `clamp()` or media queries inside slides.
- Paging: arrow keys, space, PgUp/PgDn, Home/End, click (left third goes back), swipe, and one slide per wheel gesture. Links with `data-go="7"` jump to a slide and do not also advance.
- The script draws everything at once while the page loads, without timers. Previews and the PowerPoint export rely on that.

`template.html` is the working reference.

## Overview

One idea, one big drawing, one short line with a wink.

**Density: low.** At most about 25 words besides labels. If a slide needs a paragraph, it needs another slide.

**The voice** is friendly and clear, like a good library notice. Write what the reader needs to know or do, in plain sentences: where, when, how much, what to bring. Headings name their content. Do not build headlines from two clipped halves with a twist, and avoid lists of three, aphorisms and objects with opinions; repeated on every slide they read as machine-written. One joke is enough for a deck; the demo keeps "Gregory was supposed to be a house." Before: "Saturday is wobbly." After: "Saturday is our busiest day". Before: "Never, ever wake Mo." After: "Keep your voice down." Facts stay correct and the numbers agree from slide to slide. Never write baby talk.

## Signature Moves

- **Real construction.** Every model could be built on a table: standard parts, joined by studs, with staggered seams. Nothing is a cartoon with brick lines drawn over it.
- **Letter bricks** for the cover word and for one big number. Two or three uses per deck.
- **A cast of bricks with faces.** Same four characters, same colours, on every slide where they appear.
- **One flat candy colour per page**, never the same twice in a row.
- **A few wrong bricks.** Two or three bricks in a contrasting colour in every model, as if the right ones had run out.
- **Something is slightly off**: a tilted letter, a wobbling bar, a house with a tail. One per slide.

## Colors

### Pages

Sky, peach, cream, mint, lilac, ice, sunny, pink, tangerine, aqua: one per slide, set with `style="--page:#A6DCFF"`. Dusk (#5A49AE) with white text is for one slide only, normally the last. All other text is ink #35305A, which has at least 6:1 contrast on every pale page. Never use pure black.

### Bricks: five tones per colour

`COLOURS` in the script. Light falls from the upper left.

| Name | light (edge shine) | top | front | side | edge (outline) |
|---|---|---|---|---|---|
| `red` | #FFCFC9 | #FF9A92 | #F95F63 | #E0444F | #BC2F3F |
| `orange` | #FFE0C4 | #FFBE85 | #FF9447 | #EE7626 | #CF5F14 |
| `yellow` | #FFF4C9 | #FFE48A | #FFCB45 | #F0AC25 | #CF8D12 |
| `lime` | #E7FAC0 | #CDF08A | #A6DC55 | #87C23C | #6CA62B |
| `green` | #C4F5CB | #8BE39B | #4FC871 | #35AD5B | #23924A |
| `mint` | #E3FCF5 | #BDF5E5 | #84E3CA | #5FCBB0 | #45AD93 |
| `blue` | #C9E7FF | #8CCBFF | #469FF9 | #2B7FDD | #1B62B8 |
| `purple` | #E4DAFF | #C7B1FF | #9776F6 | #7857D9 | #5D3FB8 |
| `pink` | #FFE8F1 | #FFCBE0 | #FF99C2 | #EE77A8 | #CC5788 |
| `cream` | #FFFFFF | #FFF6DC | #FFE7B0 | #F6D48C | #DDB664 |

Also: `white`, `grey`, `dark` (wheels, road), `brown`, `glass`, and `ghost` for bricks that are not built yet. For a brand colour write `COLOURS.brand = tones('#1E9E8A');` directly below the table and use `'brand'` like any other name.

## Typography

```html
<link href="https://fonts.googleapis.com/css2?family=Fredoka+One&family=Quicksand:wght@700&display=swap" rel="stylesheet">
```

| Class | Size | Where |
|---|---|---|
| `.big` | 124px Fredoka One | One sentence on a statement slide, three short lines |
| `.title` | 104px Fredoka One | One line, up to 24 characters |
| `.count` / `.value` | 64 / 58px Fredoka One | Counts, chart values |
| `.name` / `.sub` | 56 / 46px Fredoka One | Names, stops, rules, comparison labels |
| `.lead` | 38px Quicksand 700 | One line below the title |
| body | 34px Quicksand 700 | Captions |
| `.job` | 32px Quicksand 700 | Small line under a name |

Nothing below 30px. Sentence case. No italics, no outlines and no shadows on text. Fredoka One has a single weight; never ask for bold.

## Layout

- Title at left 96, top 88. The lead follows at top 212. Drawings start at about y=270, or stand on a ground plate at y=890 to 950.
- Keep 64px free on all sides unless something clearly runs off the page (road, stairs, a dinosaur that is too big).
- Text and drawings never overlap, except labels on the plain front face of a brick or ground plate.
- Titles, labels, numbers and captions are real HTML text. Only letter bricks are drawn, and they carry an `aria-label`.

## The Parts Library

One inline script in seven numbered sections. For a new deck, edit the slide HTML, `DATA` and `SCENES` (section 5); leave sections 1, 2, 4, 6 and 7 alone unless you extend the library.

### Slides and scenes

```html
<section class="slide" style="--page:#B5EED9">
    <svg class="art" data-scene="duck"></svg>
    <h2 class="title">Meet the duck</h2>
</section>
```

```js
/* in SCENES */
duck: () => ISO.place(duck(), { box: [900, 220, 820, 720], shadow: true, over: duckFace })
```

A scene returns an SVG string. Join parts with `+`; later parts lie on top. `drop(i, svg)` lets a part fall in as number `i`. `<span data-fill="visitors">` receives a value from `FILL`; use it for every number that appears twice.

### Letter bricks

```html
<h1 class="bricks"><span data-letters="HELLO" data-u="86" data-tilt="-3 2 0 -2 4" data-colours="red yellow green pink blue" style="left:96px;top:340px"></span></h1>
```

`left` / `top` is the corner of the first front face. A brick is `2u` square plus a 6px gap: `u=86` gives 178px per letter, so five letters are 890px wide. Leave `0.55u` above for the studs. `data-tilt` is degrees per letter; keep it within ±5. `data-from` delays the drop. In a scene, call `letters('320', x, y, { u, colours, tilt })`. Up to 6 letters per row, 12 in total.

### Front-view parts

| Call | Draws |
|---|---|
| `piece(x, y, w, h, colour, { u, r, top, studs, shine })` | One moulded brick. x, y = corner of the front face; `u` = px per stud; `r` = four corner radii in studs |
| `buddy(x, base, { n, h, u, c, mood, look, arms, boots, eyes })` | A character. `n` studs wide, `base` = floor. Moods: `smile`, `grin`, `wow`, `sleep`, `squeeze`. Arms: `down`, `up`, `wave`, `out` |
| `crew('bo', centreX, base, size, overrides)` | One of the four regulars: `rosa`, `bo`, `tilly`, `mo`. Rename or recolour them in `CREW` |
| `face(x, y, s, mood, look)` | A face for any flat surface |
| `ground(y, colour)`, `cloud(x, y, scale)`, `shadow(cx, y, w)` | Scenery |

### Brick chart

```js
DATA.visitors = [['Mon', 20], ['Tue', 30], ['Sat', 90]];   DATA.perBrick = 10;
brickChart(DATA.visitors, { x: 100, w: 1720, base: 950, h: 580, per: DATA.perBrick })   // → { svg, marks }
```

Three to eight bars, two to ten bricks each. Choose `per` so that every value is a whole number of bricks, and state it on the slide. The largest value wobbles, the smallest sleeps. `marks` gives the positions for the HTML labels; section 6 places them.

### Isometric models

A model is an array of bricks on a grid: **x runs to the lower right, y to the lower left, z up**. `x y w d` count studs; `z` and `h` count plates (**3 plates = 1 brick**). The viewer sees the top, the left face (`y + d`) and the right face (`x + w`), so front, face and door belong on the right face and long sides on the left one.

```js
const m = ISO.model();
m.add(x, y, z, w, d, h, 'green');                 // brick (h = 3) or plate (h = 1) with studs
m.add(x, y, z, w, d, h, 'red', 'slope', 0.5);     // shape, share of the top that stays flat
m.row('x', x, y, z, [3, 2, 3], 'cream');          // one course, one stud deep; colours may be a list
m.join(other, dx, dy, dz);                        // add another model, moved
```

| Shape | Heights (plates) | Studs on top | Use |
|---|---|---|---|
| none | 1, 3 | all | Plates and bricks |
| `'tile'` | 1, 3, 5, 6, 9 | none | Doors (9), windows (6), paths, road |
| `'slope'` / `'side'` | 2, 3 (`slope` also 6) | flat part only | Falls to the right / left: snouts, toes, roofs, windscreen |
| `'back'` / `'far'` | 2, 3 | flat part only | Falls to the two hidden sides, rounds off a silhouette |
| `'corner'` | 3 | inner cell | Falls both ways: rocket nose |
| `'spike'` | 3 | none | Crests |
| `'round'` | 1, 3, 5, 6 | yes, unless `f` < 0.6 | Cylinder; `f` below 1 makes a cone |
| `'wheel'` | `w` = diameter, `h = 2.5 × w` | none | Exempt from the stud rule; place it where an axle fits under the chassis |

- `ISO.place(model, { box: [x, y, w, h] })` scales the model into a box, centred and standing on the lower edge. Or give the exact spot with `{ x, y, u }` (`u` = px per stud). Options: `shadow`, `drop` (bricks fall in, course by course), `flip` (mirrors), `over` (function that prints details on top).
- Printed details take the face (`'x'` right, `'y'` left), a stud position `a`, a height `z`, and the plane `at`: `ISO.eye('x', a, z, radius, at, u, look)`, `ISO.disc(face, a, z, radius, at, u, fill)`, `ISO.patch(face, a0, z0, a1, z1, at, u, fill)`. A detail that must be covered by later bricks goes into the brick's `decal` (tenth argument of `add`).
- **`ISO.check(model)` lists everything that could not be built** (rules below). It must return `[]` for the model together with its base plate. `ISO.count(model)` returns the parts list.

Ready models, each checked: `rex(stage)` with `rexFace` (68 parts; stages 1 to 4, stage 1 is two loose feet) on `meadow()`; `house()` and `wonkyHouse()` on `garden()`; `truck()`; `rocket()` with `rocketFace` on `rocketPad()`; `road()`, `crate()`, `bakery()`, `sofa()`, `library()`. `base(x, y, w, d, colour)` makes a base plate, `flower(model, x, y, colour)` adds a flower. Delete what a deck does not use.

### Worked example: a duck in 15 parts

```js
function duck() {
    const m = ISO.model(), Y = 'yellow', O = 'orange';
    m.add(2, 0, 0, 3, 1, 1, O).add(2, 3, 0, 3, 1, 1, O); // feet
    m.add(1, 0, 1, 4, 2, 3, Y).add(1, 2, 1, 4, 2, 3, Y); // belly
    m.add(0, 1, 4, 2, 2, 3, Y).add(2, 1, 4, 3, 2, 3, Y); // back, ties the belly together
    m.add(1, 3, 4, 3, 2, 3, O, 'side', 0.5).add(1, -1, 4, 3, 2, 3, O, 'far', 0.5); // wings, inner row on the belly
    m.add(-1, 1, 7, 2, 2, 3, Y, 'back', 0.5); // tail, half of it on the back
    m.add(3, 0, 7, 2, 4, 3, Y); // head, lower course
    m.add(3, 0, 10, 2, 1, 1, Y).add(3, 1, 10, 4, 2, 1, O).add(3, 3, 10, 2, 1, 1, Y); // beak: a plate that starts inside the head
    m.add(3, 0, 11, 2, 4, 3, Y); // head, clamps the beak
    return m.add(3, 1, 14, 2, 2, 1, O); // tuft
}
const duckFace = (u) => ISO.eye('x', 3.4, 12.5, 0.5, 5, u) + ISO.eye('x', 0.6, 12.5, 0.5, 5, u);
```

`ISO.check(duck())` returns `[]`. Shift the tail one stud back and it has nothing to stand on.

### Rules for believable models

**First law: studs join, sides don't.** Two parts hold together only when the top of one meets the underside of the next on at least one stud. Parts that merely touch side by side fall apart. `ISO.check()` tests:

1. Whole studs in x and y, whole plates in z. No half-stud offsets.
2. Real part heights (table above).
3. No two parts share space.
4. All parts form one piece, joined by studs, including the base plate. Tiles, spikes and the slanted part of slopes have no studs, so nothing can stand on them.

The check does not know footprints: use lengths 1, 2, 3, 4, 6, 8 and widths 1, 2, 4, 6. A base plate is one large plate, not a row of strips.

**How to solve the usual problems**

- **Tail, beak, jaw, balcony (cantilever):** start a long plate inside the body, clamp it between two courses, let it stick out, and build on its studs. The dinosaur's tail stands on a 2×8 plate that begins between his hips.
- **Climbing tail or branch:** let each brick overlap the one below by at least one stud.
- **Arms:** put a plate right through the body so that it sticks out on both sides; hang the arm under its ends and lock it with a brick on top.
- **Two legs:** tie them together with one wide hip plate before the body starts.
- **Walls:** stagger the seams, let the corners overlap alternately. A door or window (`tile`) stands on the course below and is bridged by the course above.
- **Roof:** each row of slopes stands on the flat studs of the row below, one stud further in. A ridge plate ties both sides.
- **Nose cone:** four 2×2 slopes in a ring; the cone on their inner studs holds them together.
- **Crooked on purpose:** shift by whole studs and put a plate between the storeys. Never tilt and never shift by half a stud.

**How to make it charming**

- Start from the silhouette: the three things that make the subject recognisable get most of the parts. Large head, large eyes, short legs.
- Slopes on every outer edge that should look round. Leave studs visible on top.
- Two main colours, one accent, two or three odd bricks. Belly, toes and teeth in cream or white.
- Eyes are printed on a flat face, about one stud in radius. One pink cheek is enough.

What failed while this style was made: photorealistic plastic, flat rectangles without top faces, a smooth cartoon figure with painted joint lines, and parts glued on sideways.

## Slide Archetypes

| # | Slide | Page | Composition |
|---|---|---|---|
| 1 | Cover | sky | Three rows of letter bricks, a character holding up the top row, hero model right |
| 2 | Contents | peach | Five coloured stairs, a small model on each, the steps are links |
| 3 | Crew | cream | Four characters on a ground plate, names on its front |
| 4 | Statement | mint | One sentence and one oversized model that leaves the page |
| 5 | Build steps | lilac | Three cards; bricks still missing are pale ghosts (`ghostRex(stage)`) |
| 6 | Parts list | ice | One card, 4 × 2 cells, all at the same scale, counted from the model |
| 7 | Chart | sunny | Brick chart on a ground plate |
| 8 | Comparison | pink | Two models at the same scale on equal plates, one label each |
| 9 | Big number | tangerine | Number in letter bricks, 404px each, the sentence continues to the right |
| 10 | Route | aqua | Zigzag road, a small building at every stop, one truck |
| 11 | Three rules | panels | Three full-height colour panels, one scene each |
| 12 | Finale | dusk | Hero model and rocket on one plate, the crew, thanks and contact |

A six-slide deck: 1, 3, 5, 7, 9, 12.

## Motion

Bricks and letters fall about 90px and land with one soft bounce (0.55 s, 55 ms apart). Eyes blink every few seconds and one arm waves. Everything runs only on `.slide.active`, as CSS with `backwards` fill, so the resting state is the finished drawing. `prefers-reduced-motion` and print switch it all off. 

## Do's and Don'ts

### Do

- Let one drawing fill half the slide.
- Reuse the same characters and let them react to the content: look at the number, hold the plan, sleep through it.
- Compute counts from the model and totals from the data.

### Don't

- Don't write a toy brand's name, copy its logo, or put lettering on the studs.
- Don't draw people as toy figures (cylinder heads, claw hands, tapered bodies). Characters here are bricks with faces.
- Don't add plastic reflections, gradients in the page colour, textures or blurred shadows.
- Don't mix in icons, emoji or stock drawings.
- Don't use white for labels. White belongs to letter bricks, step numbers and the dusk page.

## CJK & International Content

The demo is entirely in English. A deck is written in one language: use this section only when the user's deck is in Chinese, Japanese or Korean, and then set every slide in it. Add this link and put the families after the Latin ones:

```html
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@700&family=ZCOOL+KuaiLe&display=swap" rel="stylesheet">
```

```css
--f-big: 'Fredoka One', 'ZCOOL KuaiLe', 'Noto Sans SC', sans-serif;
--f-text: 'Quicksand', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif;
```

| Role | Chinese setting |
|---|---|
| Title | ZCOOL KuaiLe 400, 104px, line height 1.15, 6 to 12 characters |
| Statement | ZCOOL KuaiLe, 116px, line height 1.2, break by phrase |
| Lead, body, labels | Noto Sans SC 700, 34px, line height 1.55 |
| Letter bricks | **One character per brick**; the script sets Chinese characters a little smaller (1.45u) so that dense ones keep a margin |

- Letter bricks suit words of two to six characters, for example `data-letters="积木"`. Keep `u` at 80 or more, avoid characters with very many strokes, and do not put punctuation on a brick.
- Set `<html lang="zh-CN">`. Use full-width punctuation, and a space between Chinese and digits: `68 块积木`.
- ZCOOL KuaiLe is a simplified-Chinese face. For Traditional Chinese use Noto Sans TC 900 in titles, for Japanese Mochiy Pop One, for Korean Jua; check coverage first.
- Fredoka One covers basic Latin and Western European accents only. For Cyrillic or Vietnamese use Nunito (900 for titles, 700 for text).

## Iteration Guide

1. Write one sentence per slide and the numbers behind it. Put the numbers into `DATA`.
2. Pick one hero subject for the whole deck and build it as a model first. Run `ISO.check()` until it returns `[]`, look at it large, correct it, check again.
3. Give the cast names and one habit each.
4. Assign page colours and archetypes; vary neighbours.
5. Add small models last, checked the same way.
6. Render every slide at 1920×1080. Look for text on drawings, parts at the edge, a model that needs explaining.

## Known Gaps

- **PowerPoint export:** titles, labels and numbers stay editable text; all drawings, including letter bricks, become pictures.
- Models show two sides and the top only. There is no rotation; `flip` mirrors a model, and its light with it.
- `ISO.check()` proves that parts are joined, not that the model balances or that a joint is strong. Use more than one stud wherever something sticks out.
- Drawing order is computed from boxes. Interlocking rings of bricks can confuse it.
- There is one corner slope, for the corner facing the viewer; there are no arches and no hinges.
- Labels on the route and rules slides are placed by hand.
- The chart handles whole bricks only: no negative values, no fractions, one series.
