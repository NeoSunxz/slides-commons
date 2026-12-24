---
version: alpha
name: Impact Report
description: An evidence-first system for sustainability, impact and annual reports. Every measure is drawn the same way, as a crossing from a baseline to a target, with a ferry at today's value and a small buoy where an even pace says it should be, so a reader sees at a glance what is achieved, on track or behind. The section navigation uses the same drawing, a clickable route with the ferry at the current page. Albert Sans sets everything, light for large titles and figures; Noto Sans SC carries Chinese. The palette comes from a working ferry, with harbour petrol, cool fog, sea-glass, buoy yellow and a red-lead reserved for goals that are behind. Rounded cards of mixed sizes, dark and light pages, real tables, HTML charts, an energy flow and authored SVG scenes that can be replaced by photographs. Original design by slides-commons.
source-note: "Original design by slides-commons (MIT). Not derived from another template or preset. All companies, people, places and figures are fictional; the template is not affiliated with, endorsed by or modelled on the report of any company."

colors:
  night: "#0F2A35"
  deep: "#1B4453"
  ink: "#11303C"
  ink-2: "#456069"
  fog: "#E6EDEB"
  foam: "#FBFCFA"
  mist: "#B4CACD"
  glass: "#BFD9D8"
  sea: "#2F7382"
  done: "#23606E"
  supply: "#9CC3C4"
  lead: "#B23521"
  lead-soft: "#FF9F86"
  buoy: "#F3BA3A"
  rule-light: "rgba(17, 48, 60, .22)"
  rule-dark: "rgba(251, 252, 250, .24)"
  stage-bg: "#0A1D26"

color-aliases:
  slide-bg: fog
  slide-bg-dark: night
  text: ink
  text-on-dark: foam
  secondary: ink-2
  secondary-on-dark: mist
  status-achieved: "done (light), glass (dark), ink (on buoy)"
  status-on-track: "ink (light), foam (dark)"
  status-behind: "lead (light), lead-soft (dark), foam (on lead)"

typography:
  cover-title:
    fontFamily: "Albert Sans, Noto Sans SC, Helvetica Neue, Arial, sans-serif"
    fontSize: 176px
    fontWeight: 300
    lineHeight: 0.98
    letterSpacing: -0.045em
  section-title:
    fontFamily: "Albert Sans, Noto Sans SC, Helvetica Neue, Arial, sans-serif"
    fontSize: 200px
    fontWeight: 300
    lineHeight: 1
    letterSpacing: -0.05em
  hero-figure:
    fontFamily: "Albert Sans, Noto Sans SC, Helvetica Neue, Arial, sans-serif"
    fontSize: 236px
    fontWeight: 300
    lineHeight: 0.86
    letterSpacing: -0.055em
  figure:
    fontFamily: "Albert Sans, Noto Sans SC, Helvetica Neue, Arial, sans-serif"
    fontSize: "88px (80 in the bento, 96 in strips, 72-76 in side figures)"
    fontWeight: 300
    lineHeight: 0.95
    letterSpacing: -0.035em
    fontVariantNumeric: tabular-nums
  title:
    fontFamily: "Albert Sans, Noto Sans SC, Helvetica Neue, Arial, sans-serif"
    fontSize: 72px
    fontWeight: 300
    lineHeight: 1.08
    letterSpacing: -0.022em
  statement:
    fontFamily: "Albert Sans, Noto Sans SC, Helvetica Neue, Arial, sans-serif"
    fontSize: "44px (letter), 34px (side column), 38px (hero card)"
    fontWeight: 300
    lineHeight: 1.36
  card-title:
    fontFamily: "Albert Sans, Noto Sans SC, Helvetica Neue, Arial, sans-serif"
    fontSize: "40px (34 in small columns)"
    fontWeight: 300
    lineHeight: 1.15
  claim:
    fontFamily: "Albert Sans, Noto Sans SC, Helvetica Neue, Arial, sans-serif"
    fontSize: 28px
    fontWeight: 500
    lineHeight: 1.28
  body:
    fontFamily: "Albert Sans, Noto Sans SC, Helvetica Neue, Arial, sans-serif"
    fontSize: 26px
    fontWeight: 400
    lineHeight: 1.4
  table:
    fontFamily: "Albert Sans, Noto Sans SC, Helvetica Neue, Arial, sans-serif"
    fontSize: 26px
    fontWeight: 400
    lineHeight: 1.2
    fontVariantNumeric: tabular-nums
  status:
    fontFamily: "Albert Sans, Noto Sans SC, Helvetica Neue, Arial, sans-serif"
    fontSize: "24px (28 in tallies)"
    fontWeight: 600
  gauge-label:
    fontFamily: "Albert Sans, Noto Sans SC, Helvetica Neue, Arial, sans-serif"
    fontSize: "22px now, 20px ends; values 600"
    fontWeight: 400
  note:
    fontFamily: "Albert Sans, Noto Sans SC, Helvetica Neue, Arial, sans-serif"
    fontSize: 20px
    fontWeight: 400
    lineHeight: 1.35

spacing:
  page-x: 96px
  route-top: 34px
  title-top: 142px
  body-top: "246-262px"
  body-bottom: "88-96px"
  note-bottom: 38px
  gap: 24px
  radius: 28px
  card-pad: "28px 32px"
  hero-card-pad: "40px 44px 36px"

canvas:
  width: 1920px
  height: 1080px

grid:
  columns: 12
  gap: 24px
  frame: "left 96px, right 96px (1728 px wide)"
  column-width: 122px

components:
  route:
    position: "absolute; top: 34px; left: 96px; right: 96px; height: 76px"
    description: "Section navigation, built by the script from data-section and data-stop. 18px ring stops on one line; solid behind the ferry, dotted ahead. The ferry glyph moves a step per page, also within a section. Labels 20px, the current one 600. Page number at the right. Every stop is a real button."
  gauge:
    description: "The signature element. --p (0-100) is the share of the distance from baseline to target already covered; --due is the share of the years gone. Solid 6px line up to the ferry, dotted after it, end posts, buoy triangle under the line at --due. '2025 value' above the ferry, '2019 value' and 'value 2030' under the ends."
  status:
    description: "Shape + word, never colour alone. Achieved: disc with a tick. On track: forward triangle. Behind: square with an exclamation mark. SVG masks in currentColor."
  evidence-card:
    borderRadius: 28px
    padding: "28px 32px"
    description: "Figure and status on the first row, one claim sentence, gauge, then a 20px line with Measure and Source. All five parts are required."
  evidence-strip:
    description: "Horizontal version for topic pages: 226px figure + status, claim + measure + source, 372px gauge. Three strips, 1128px wide, beside a 536px statement."
  card-surfaces:
    description: "c-foam white, c-glass sea-glass, c-buoy yellow (one per slide), c-ink dark, c-deep dark on dark pages, c-lead red-lead (only for goals that are behind). Each class sets text, status and gauge colours."
  picture:
    description: "div.pic: 28px radius, overflow hidden, holds an svg.scene (viewBox + preserveAspectRatio slice) or an img."
  goals-table:
    description: "Real <table>, fixed layout: number, goal, unit, 2019, 2025 (600), 2030, gauge cell, covered %, status. 80px rows, 3px head rule, 1px row rules. The gauge is the background of td.bar."
  stacked-columns:
    description: "HTML divs, 1 kt = 11.4px, one 94px slot per year from baseline to target, so future years stay empty. Dotted timetable line, dashed target column."
  flow:
    description: "Sankey in one SVG (3.75px per GWh, 16px nodes) with HTML labels placed around it."
  timeline:
    description: "Four columns under one 4px line; 26px rings, a red-lead square for the step that was missed."
  note:
    position: "absolute; bottom: 38px; left: 96px; right: 96px"
    description: "20px. Left: measure, source, correction or how to read. Right: organisation and 'Demo data'."
---

# Impact Report

> **Original design by slides-commons** (MIT). Not derived from another template or preset, and not affiliated with, endorsed by or modelled on the report of any company. Demo content: "Ternsund Ferries", a ferry operator with seven vessels, six routes and eleven harbours. The company, its harbours, people and every figure are fictional.

## Frontend Slides Fixed-Stage Policy

Generate every deck as a **fixed 1920×1080 stage** that scales uniformly to the browser viewport. The deck stays 16:9 on every screen, including phones; it may letterbox or pillarbox, but it must never reflow slide content for a smaller device.

- Include the full contents of `viewport-base.css` in the deck's `<style>` block. It defines `.deck-viewport`, `.deck-stage`, `.slide`, `.slide.active` / `.slide.visible`, print rules and reduced-motion rules.
- Slide visibility is controlled by the `.active` / `.visible` classes (visibility + opacity + pointer-events), never by `display: none`.
- Scale with one transform on `.deck-stage`: `factor = min(innerWidth/1920, innerHeight/1080)`, then `translate(x, y) scale(factor)` with x/y centring the stage.
- Every measurement in this document is in px at 1920×1080. Do not convert them to `vw`, `vh` or `clamp()`; no media queries inside slide styles.
- Verify in rendered screenshots (1920×1080, 1280×720 and one phone viewport) that no text overflows its card, no gauge label touches another, and no picture covers text. A `scrollHeight` check alone is not enough.

`template.html` in this folder is a working reference of this policy: inline stage scaler, keyboard / wheel / click / swipe paging, clickable route, page numbers filled in by the script.

## Overview

A report asks to be believed. This system makes that easy to check: **no claim appears without its baseline, today's value, its target and its source**, and whether a goal is on time is calculated, not chosen.

**Key characteristics**

- One drawing for progress, used everywhere: a crossing from a baseline pier to a target pier. The **ferry** is where we are, the **buoy** is where an even pace says we should be.
- The section navigation is the same drawing, so the deck shows its own progress.
- Large, light Albert Sans titles that say what happened, not what the topic is.
- Rounded cards in mixed sizes on cool fog or dark petrol pages. Flat, no shadows.
- Red-lead means "behind" and is used at full strength: a missed goal is as visible as a met one.
- Pictures are authored scenes in the same palette, made to be replaced by photographs.

**Density: medium-high.** Reports are read after the meeting. A slide may carry five evidence cards or an eight-row table, but body text stays at 26px or more and nothing is smaller than 18px.

## Signature Moves

- **The crossing.** Solid line for what is done, dotted line for what is left, ferry at now, buoy at the timetable. Use it on cards, in tables and, at full size, on the cover.
- **Status by arithmetic.** Achieved, on track and behind follow from two numbers, and always appear as a shape plus a word.
- **The route as navigation.** Stops are sections; the ferry moves with every page; click a stop to go there.
- **Behind is loud.** A goal that is behind may take a full red-lead card. Nothing good ever uses that colour.
- **Cover as chart.** The cover picture is a true gauge: the distances between pier, buoy, ferry and pier match the figures printed below them.

## The status rule

Decide the status with this calculation, never by feel.

```
covered = (now - baseline) / (target - baseline)      works for falling and rising goals
due     = (report year - baseline year) / (target year - baseline year)

covered >= 100%      Achieved
covered >= due       On track
covered <  due       Behind
```

In the demo the baseline is 2019, the report year 2025 and the target 2030, so `due` = 6 / 11 = 54.5%, printed as 55%.

| Goal | 2019 | 2025 | 2030 | Covered | Status |
|---|---|---|---|---|---|
| Carbon emissions, kt | 48.0 | 31.2 | 24.0 | 16.8 / 24.0 = 70% | On track |
| Shore power overnight | 12% | 92% | 90% | 80 / 78 = 103% | Achieved |
| Renewable fuel | 0% | 9% | 40% | 9 / 40 = 23% | Behind |
| Waste burned or buried, t | 620 | 418 | 155 | 202 / 465 = 43% | Behind |

- If a goal has its own baseline or target year, give it its own `--due`.
- `--p` is capped at 100 in the drawing; print the real percentage (103%) in the table.
- If a goal moved the wrong way, `covered` is negative: set `--p: 0`, print the negative number, status Behind.
- No baseline or no target means no gauge. Say "baseline being set in 2026" in the claim instead of drawing one.
- An even pace is a simplification. If the organisation has published yearly milestones, use them for `--due` and say so in the note.

## Colors

### Palette

- **Night** `{colors.night}` #0F2A35: dark pages.
- **Deep** `{colors.deep}` #1B4453: cards on dark pages.
- **Ink** `{colors.ink}` #11303C: text on light, dark cards on light pages, the largest data series.
- **Ink 2** `{colors.ink-2}` #456069: notes, units, table heads on light.
- **Fog** `{colors.fog}` #E6EDEB: light pages. Cool, never cream.
- **Foam** `{colors.foam}` #FBFCFA: white cards; text on dark.
- **Mist** `{colors.mist}` #B4CACD: secondary text on dark.
- **Glass** `{colors.glass}` #BFD9D8: sea-glass card; "achieved" on dark.
- **Sea** `{colors.sea}` #2F7382 and **Supply** `{colors.supply}` #9CC3C4: middle data series.
- **Done** `{colors.done}` #23606E: "achieved" on light.
- **Lead** `{colors.lead}` #B23521: behind, missed, lost. On dark pages use **lead-soft** `{colors.lead-soft}` #FF9F86 for text.
- **Buoy** `{colors.buoy}` #F3BA3A: the timetable marker, one data series, at most one card per slide.

### Contrast (computed)

| Pair | Ratio |
|---|---|
| Ink on fog / foam / glass / buoy | 11.7 / 13.5 / 9.3 / 7.9 |
| Ink 2 on fog / foam | 5.6 / 6.5 |
| Foam on night / deep / ink / lead | 14.5 / 10.2 / 13.5 / 6.0 |
| Mist on night / deep / ink | 8.7 / 6.1 / 8.1 |
| Lead on fog | 5.2 |
| Lead-soft on night / deep | 7.5 / 5.3 |
| Done on fog / glass | 6.0 / 4.8 |

Never set text in yellow on a light page, in sea on glass, or in lead on a dark page.

### Rules

- Two page types: `light` (fog) and `dark` (night). Dark pages mark a section opener, one topic page, the flow and the closing; do not alternate mechanically.
- Red-lead is a statement, not an accent. If nothing is behind, the deck has no red card.
- To rebrand, change the colour tokens in `:root`, the four series classes (`.k-main`, `.k-gen`, `.k-el`, `.k-sup`) and the matching `--c` keys in the breakdown table, **and** the four glyph variables (`--hull-dk`, `--hull-lt`, `--tick-dk`, `--tick-lt`): data URIs cannot read CSS variables, so their hex values are written out. Then update the scenes or replace them.

## Typography

### Font family

**Albert Sans** (Google Fonts / Fontsource), 300 / 400 / 500 / 600, for everything. Drawn in the tradition of early Scandinavian grotesques: open, even and calm at 300 in large sizes, still clear at 20px. One family is enough; hierarchy comes from size and weight. **Noto Sans SC** 300 / 400 / 500 / 700 for Chinese.

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Albert+Sans:wght@300;400;500;600&family=Noto+Sans+SC:wght@300;400;500;700&display=swap" rel="stylesheet">
```

An English-only deck should drop the Noto Sans SC part of the link and the Chinese label in the route.

### Type scale

| Token | Size / line-height | Weight | Use |
|---|---|---|---|
| `{typography.hero-figure}` | 236 / 0.86, −0.055em | 300 | The one result of the highlights page |
| `{typography.section-title}` | 200 / 1.0, −0.05em | 300 | Section opener, one word |
| `{typography.cover-title}` | 176 / 0.98, −0.045em | 300 | Cover, two lines |
| `{typography.figure}` | 72 to 96 / 0.95, −0.035em | 300 | Figures on cards |
| `{typography.title}` | 72 / 1.08, −0.022em | 300 | Slide title, one line |
| `{typography.statement}` | 34 to 44 / 1.36 | 300 | Letter, statement column |
| `{typography.card-title}` | 34 to 40 / 1.15 | 300 | Contents cards, method columns |
| `{typography.claim}` | 28 / 1.28 | 500 | The claim on a card |
| `{typography.body}`, `{typography.table}` | 26 / 1.4, 1.2 | 400 | Text, tables |
| `{typography.status}` | 24 / 28px | 600 | Status words |
| `{typography.gauge-label}` | 20 to 22 | 400, values 600 | Gauge labels, axis years |
| `{typography.note}` | 20 / 1.35 | 400 | Notes, sources, navigation |

- Weight 300 only from 34px up. Below that use 400.
- Sentence case everywhere. No uppercase labels, no letter-spaced captions.

### Figures and units

- Tabular figures are on for the whole slide (`font-variant-numeric: tabular-nums`).
- One unit per measure in the whole deck. The demo uses kt (thousand tonnes of CO<sub>2</sub> equivalent), explained on the cover.
- `<sub>` is held at 18px or more by the stylesheet; write `CO<sub>2</sub>e`, not a Unicode subscript (Albert Sans has none).
- True minus `−35%` (U+2212). Changes carry a sign; levels do not.
- Same number of decimals within a column. Percentages of the distance covered are whole numbers.
- Albert Sans in the Latin subset has no arrow characters: write "to", or draw an icon.

## Layout

| Element | Position (1920×1080) |
|---|---|
| Route | `top 34, left 96, right 96`, 76px high |
| Title | `top 142, left 96`, one line |
| Body | from 232 to 262 at the top, 82 to 96 at the bottom |
| Note | `bottom 38, left 96, right 96` |

- The frame is 1728px wide: 12 columns of 122px, 24px gaps. Useful spans: 3 = 414, 4 = 560, 5 = 706, 8 = 1144.
- **Mix the sizes.** One card is clearly the largest and carries the main result. Offset the second row's column edges from the first where the content allows.
- Statement and evidence sit side by side, and the side changes: strips left and statement right on slide 6, statement above three cards on slide 12.
- Keep one long text per slide: 45 to 75 words in a side column, up to 85 in a letter.
- Leave the empty space at the end of a column empty. Do not fill it with an icon.

## Components

### Gauge

```html
<div class="gauge" style="--p:70;--due:54.5">
    <div class="now"><span>2025 <b>31.2 kt</b></span></div>
    <div class="track"></div>
    <div class="ends"><span>2019 <b>48.0</b></span><span><b>24.0</b> 2030</span></div>
</div>
```

`.track` is one element with four backgrounds: ferry, buoy, solid line, dotted line. The label above the ferry uses the same percentage for `left` and for `translateX(-…%)`, so it stays inside the card at 0 and at 100. Colours come from the card class; nothing else to set. Minimum width 300px.

To use another marker, replace the four glyph variables with your own 52×30 and 18×20 SVGs. For an organisation without boats, a plain disc for "now" and the same triangle for the timetable work well; keep the shapes different from each other.

### Status marker

```html
<span class="st ok">Achieved</span>
<span class="st on-t">On track</span>
<span class="st late">Behind</span>
```

Do not add a fourth status. If you must ("Paused", "New"), draw a new shape as a mask, keep the word, and explain it on the method page.

### Evidence card

```html
<article class="card ev c-glass">
    <div class="top"><p class="fig">94.3%</p><span class="st ok">Achieved</span></div>
    <p class="claim">of ferries arrive on time, up from 88.1%.</p>
    <!-- gauge -->
    <p class="src"><span><b>Measure:</b> arrivals within 5 minutes of plan.</span> <span><b>Source:</b> ship logs.</span></p>
</article>
```

The claim continues the figure as a sentence, at most two lines (about 60 characters on a 4-column card, 45 on a 3-column card). The measure says what was counted; the source says where the count comes from, not who wrote the slide.

### Route

Put `data-section="id"` on every slide after the cover, and `data-stop="Name"` on the first slide of each section. The script draws the navigation on every slide. Six to eight stops, names of one word. A contents card links with `data-goto="id"`, any other link with `data-goto-slide="7"`. A slide without `data-section` has no route.

Clicks on stops and links do not page the deck; clicks elsewhere do. Enter and Space work on a focused stop.

### Tables

Real `<table>` elements with plain text cells, `table-layout: fixed` and a `<colgroup>`. Gauges are the background of `td.bar`, status shapes are pseudo-elements, colour keys are the background of the row head, so exporters keep the text editable. Put no SVG, flex box or picture inside a cell. Numbers right-aligned, current year in 600 or on a light column.

### Icons

24×24 viewBox, `fill: none`, 1.5 stroke, round caps and joins, shown at 48px, from the sprite at the top of `<body>`: book, cloud, plug, flag, table, pen, drop, ramp, clock, bin, crew, speech, check, frame. Use them on contents cards and next to a "Next" line; not on evidence cards, where the figure leads.

## Charts

### Stacked columns with a timetable

One slot per year from the baseline **to the target year**, so the empty years show the time left. Each segment is a `div` with its value: `height: calc(var(--v) * 11.4px - 2px)`. Set the scale as (chart height − 12) / largest total.

- Order from the axis: largest and most important series first (ink), then buoy, sea, supply.
- Totals go under the year, where the timetable line cannot cross them. Label a segment inside only if it is at least 32px high; the full series is in the appendix.
- The dotted line runs from the top of the baseline column to the top of the target column. A column below the line is ahead of time.
- The breakdown table beside it is also the legend: a 22px colour square in each row head. It must add up: −1.0 + 0.1 − 4.2 − 11.7 = −16.8.
- State the reason for any year that misleads (the 2020 dip was cancelled sailings).

### Flow (Sankey)

Choose one scale for the whole drawing (3.75px per GWh in the demo) and use it for every node and ribbon. A ribbon from (x0, y0) to (x1, y1) with height h:

```
M x0 y0  C m y0, m y1, x1 y1  v h  C m y1+h, m y0+h, x0 y0+h  Z       with m = (x0 + x1) / 2
```

- Three columns: sources, what converts them, what comes out. At most 4 nodes per column.
- Order the right column so that thin ribbons cross as little as possible. Put the losses next to what causes them.
- Colour the left half by source and the right half by result. Losses are lead.
- Labels are HTML, outside the ribbons: left of sources, right of results, above or below the middle nodes in gaps of 56px.
- Check: sources = middle = results (118.0 in the demo), and each node's inflow = outflow.

### Other charts

- **Two or three values:** use a gauge or a table, not a chart.
- **Waterfall:** columns from the stacked chart with a transparent lower segment; falls in ink, rises in lead, totals in sea.
- **Area:** only for many time points; same series order and the same dotted timetable line.
- No pies, no 3D, no second axis.

## Pictures

### The scenes in this template

| Scene | Slide | Shape |
|---|---|---|
| Crossing, cut open at the waterline | 1 | full slide |
| Wake from above | 2 | 430 × 380 in a card |
| Lighthouse on a skerry | 4 | 540 × 834 |
| Night harbour, ferry on shore power | 5 | full slide |
| Quay with houses | 9 | 1728 × 400 |
| Hull plates at the waterline | 12 | 560 × 320 |
| Night crossing | 14 | 1728 × 412 |

### Using your own photographs

Replace the `<svg class="scene">` inside a `.pic` with an image. The rounded crop comes from the frame.

```html
<div class="pic abs" style="left:96px;top:150px;width:540px;bottom:96px;--focus:62% 40%">
    <img src="your-photo.jpg" alt="Two crew members connect the shore cable at Orrevik">
</div>
```

- `object-fit: cover` is set. `--focus` is the point that must stay visible when the crop changes; set it on the subject's face or hands, not on the centre of the photo.
- Export at the displayed size or up to twice that, JPEG or WebP. For a single-file deck embed it as a `data:` URI.
- **Text on a photograph** (section opener): add class `scrim` to the frame. The petrol gradient is dense behind the route, title and lede (88 to 74%), opens in the middle (20%) and closes again behind the questions and the note (86 to 92%), so text passes 4.5:1 even on a white photograph. Text placed in the open middle band does not; keep it out of there. If you change the scrim, check the brightest spot behind each line, and do not use a text shadow.
- For the full-slide opener use `<div class="pic abs scrim" style="inset:0;border-radius:0;--focus:50% 55%">` as the first element of the slide.
- Choose pictures that show the measured thing: the cable, the ramp, the sorted waste. One subject, daylight or work light, no staged handshakes.
- Photographs with strong green or orange fight the palette. Desaturate slightly in the image file, not with CSS filters.
- Give every photograph an `alt` text and, where required, a credit in the note.

### If you have no photographs

1. Keep a scene whose subject fits (water, harbour, houses, metal).
2. Otherwise draw a new one with the recipe below.
3. Otherwise drop the picture. The letter works with the statement at `left: 96px` and a line length of 1300px; the contents card for the largest section works as a plain `c-ink` card; the opener works as a `dark` slide with only the title, lede and questions. Do not leave an empty frame.

The cover and slide 14 are gauges as well as pictures. If you change the figures, move the ferry and the buoy: `x = left pier + share × (right pier − left pier)`; on the cover the piers stand at 128 and 1792.

### Recipe for a new scene

1. Set a `viewBox` equal to the displayed size and `preserveAspectRatio="xMidYMid slice"`. Keep the subject in the middle 70%.
2. Pick one light: dawn (sky `#C6DAD9` to `#F7E3AE`), dusk (`#5E98A2` to `#F7D588`) or night (`#0B1E27` to `#3D7480`). One vertical gradient for the sky, one for the ground or water.
3. Three layers of distance, each darker and more saturated towards the viewer. Outlines slightly irregular, from about 60 points.
4. One hero object with real construction: decks, windows, rails, seams, a shadow side. Drawn from flat shapes; two tones per surface.
5. Two or three small signs of life: lit windows, birds, a cable. Yellow for light, red-lead for one or two painted objects.
6. Texture from many small strokes in **one** path (water glints: 50 to 250 lens shapes, longer and thicker towards the viewer) rather than many elements.
7. No filters, no blend modes, no raster images, no lettering. Prefix gradient ids with two letters per scene so they do not collide.
8. Keep a scene under 40 KB; round coordinates to whole pixels.

## Slide Archetypes

1. **Cover.** Scene cut open at the waterline. Title and lede in the sky; four figures under water, below pier, buoy, ferry and pier.
2. **Contents.** Cards of four sizes, one per section, each with its page and its answer. Overview holds the status tally, the largest section holds a picture. All cards are links.
3. **Highlights.** One tall card with the main result, four smaller evidence cards including one that is behind. The key to the gauge stands beside the title.
4. **Letter.** Tall picture, statement of about 80 words, signature, and three figures the author would rather not print, with status.
5. **Section opener.** Full scene, one-word title, two-sentence lede, and the section's pages as questions with links.
6. **Topic page, dark.** Three evidence strips left, statement right, a "Next" line with a date.
7. **Emissions chart.** Stacked columns with the timetable, breakdown table, a reason for the misleading year.
8. **Flow.** Energy, water or material from source to use to loss, with one sentence that names the largest loss.
9. **Case story.** Wide picture over a four-step timeline with before and after values from the same measurement, including the step that failed.
10. **Goals tracker.** Tally and a table of up to eight goals.
11. **Data appendix.** Up to nine rows and seven years, current year on a light column, corrections marked and explained.
12. **Topic page, light (Chinese).** Statement and picture above three cards.
13. **Goals tracker (Chinese).** The same table; column widths unchanged.
14. **Method and closing.** The gauge explained as a picture, the status rule, what is counted, who checks, how to report a mistake.

Dark and light are classes: change `dark` to `light` on slide 6 and its strips from `c-deep` to `c-foam` for a light topic page in English.

**More pages from the same parts:** water or waste topic (slide 6), supplier map (slide 8 with countries as sources), people and pay (slide 3), risk register (table from slide 10 without the gauge), assurance letter (slide 4 without the picture), comparison with peers (table from slide 11).

## Voice

- Titles state the finding in at most 45 characters: "Slow until 2022, ahead of the timetable since", not "Emissions performance".
- Report what is behind in the same tone as what is achieved, with the reason and the next date.
- Claims are measured, not promised: "fell", "runs", "is". Leave "committed to" and "journey" out.
- Say what is not counted and not audited.
- Numbers agree across the deck: the total in the chart, the hero figure, the tracker and the appendix come from one table. Update that table first.

## Depth and Elevation

Flat. Cards differ by colour, not by shadow. The only depth is inside the pictures.

## Motion

- `.reveal`: fade and 14px rise, 0.4s, staggered by `--i` × 50ms.
- Gauges sail from the baseline to their value in 0.65s after 0.15s (a registered `--p`; browsers without `@property` draw the final state).
- Everything has arrived 0.85s after paging. The final state is plain CSS and needs no timer.
- Nothing loops. With `prefers-reduced-motion` the gauges are drawn in place. Print shows every slide in its final state.

## Do's and Don'ts

### Do

- Give every claim a baseline, a value, a target, a measure and a source.
- Calculate the status and let the ferry and the buoy show why.
- Show at least one goal that is behind, if there is one, on the highlights page and not only in the table.
- Keep the route, title and note in the same place on every slide.
- Mark demo or provisional data in the note.
- Re-add every total after editing a figure.

### Don't

- Don't use red-lead for decoration, or for anything that went well.
- Don't show status by colour alone or as a traffic light.
- Don't draw a gauge without a real baseline and target.
- Don't change the scale of a chart between slides to make a change look larger.
- Don't put more than one yellow card on a slide.
- Don't set text over the busy part of a scene or photograph.
- Don't add shadows, glass effects, gradients on cards, or leaf and globe icons.
- Don't use CSS filters or blend modes on text.
- Don't reuse the demo's company, people or figures in a real report.

## CJK & International Content

Slides 12 and 13 are working Chinese examples.

### Pairing

| Role | Latin and digits | Chinese | Weight (CJK) |
|---|---|---|---|
| Titles, card titles | Albert Sans 300 | Noto Sans SC | 300 (40px and larger) |
| Statement, body, table text | Albert Sans 300 to 400 | Noto Sans SC | 400 |
| Claims, row heads | Albert Sans 500 | Noto Sans SC | 500 |
| Status, bold values, table heads | Albert Sans 600 | Noto Sans SC | 700 (600 is not requested; the browser takes 700) |

```css
--font: 'Albert Sans', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', 'Helvetica Neue', Arial, sans-serif;
```

Latin first: digits, percentages and Latin names stay in Albert Sans, so figures look the same in both languages. Set `lang="zh-CN"` on `<html>` for a Chinese deck, or on the `<section>` for single slides; the rules at the end of the stylesheet follow it.

### Adjustments

- **Tracking** 0 on all Chinese text. Figures (`.fig`) keep their tight tracking because they are Latin.
- **Line height:** titles 1.25, claims 1.42, statements 1.68, table cells 1.2 on one line.
- **Weight:** statements go from 300 to 400. Light Chinese strokes disappear on a projector below 40px.
- **Size:** body 26px or more, notes 20px; do not go smaller to fit a translation, shorten it.
- **Length:** titles up to 20 characters on one line (14 beside a tally or key); claims up to 20 characters per line on the widest card and 15 on the others; statement 80 to 100 characters.
- **Punctuation** full width （，。：；！？“”）. No full stop after titles and table cells.
- **Spacing:** a space between Chinese and Latin or digits (`到 2030 年`, `仍有 91%`), none before full-width punctuation or `%`.
- **Dates and units:** `2025 年`, `千吨 CO₂e` written as `CO<sub>2</sub>e`; do not mix 千吨 and 万吨 in one report.

### Terms used in the demo

| English | Chinese |
|---|---|
| Achieved / On track / Behind | 已达成 / 进度正常 / 落后 |
| Baseline / Target / Covered | 基准 / 目标 / 已完成 |
| Measure / Source | 口径 / 来源 |
| Timetable (even pace) | 时刻表 |
| Shore power | 岸电 |
| Scopes 1 to 3 | 范围一至三 |

### Other languages

German and Finnish titles run 20 to 30% longer: shorten them, or set the title at 64px across the whole deck. Route labels must fit 190px at 20px with eight stops. For Traditional Chinese, Japanese or Korean replace Noto Sans SC with the matching Noto Sans family in the link and in `--font`. Right-to-left scripts need mirrored gauges and a mirrored route; this template does not include them.

### Known CJK gap

Noto Sans SC from Google Fonts may load slowly or fail on some networks in mainland China; the stack falls back to PingFang SC or Microsoft YaHei with the same layout. If fonts must work offline, embed a subset with only the characters used.

## Iteration Guide

1. Make one table of goals: baseline, now, target, years, unit, source. Calculate `covered` and `due`; assign the status.
2. Set the sections (`data-section`, `data-stop`) and write one finding per slide as the title.
3. Pick the main result for the tall card, then three or four supporting cards, at least one of them behind if any is.
4. Fill the chart and the appendix from the same table; check every total.
5. Write the letter last, starting with what did not work.
6. Replace the scenes with photographs, or keep those that fit; move the ferry and buoy on slides 1 and 14.
7. Check at 1920×1080, 1280×720 and on a phone: no overflow, no label on another, contrast over pictures, fonts loaded, every stop of the route goes to the right page.

## Known Gaps

- Charts are laid out by hand from numbers in the markup; there is no data binding.
- The gauge assumes one direction and an even pace. Goals that must stay within a band need another drawing.
- The scenes are about ferries and harbours. Other sectors need photographs or new scenes.
- The tables are at their limit with eight goals or nine data rows; split longer ones by topic.
- In exported PowerPoint files the text and tables stay editable, while gauges, status shapes, charts and scenes become part of the background picture.
