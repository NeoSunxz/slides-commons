---
version: alpha
name: Snowline Handbook
description: A photo-led handbook for a technical outdoor brand. Full-bleed mountain photographs and material close-ups are cut as strict rectangles against near-black or bone pages. Headlines are huge condensed capitals stacked in two or three lines; facts sit in thin ruled lists with tiny tracked labels. Colour comes from the photographs, plus one small signal red. Original design by slides-commons.
source-note: "Original design by slides-commons (MIT). Not derived from another template and not affiliated with any company."

colors:
  ink: "#0B0E11"
  bone: "#EFEDE7"
  white: "#FFFFFF"
  cold: "#8E989F"
  cold-deep: "#59636A"
  red: "#D5392B"
  hair-on-dark: "rgba(255,255,255,0.2)"
  hair-on-light: "rgba(11,14,17,0.2)"

typography:
  cover: { fontFamily: Barlow Condensed, fontSize: 280px, fontWeight: 600, lineHeight: 0.86, letterSpacing: -0.012em, textTransform: uppercase }
  headline-xl: { fontFamily: Barlow Condensed, fontSize: 144px, fontWeight: 600, lineHeight: 0.92, letterSpacing: -0.012em, textTransform: uppercase }
  headline-lg: { fontFamily: Barlow Condensed, fontSize: 104px, fontWeight: 600, lineHeight: 0.94, letterSpacing: -0.008em, textTransform: uppercase }
  item: { fontFamily: Barlow Condensed, fontSize: "42px (52 in the contents, 60 in the black tile)", fontWeight: 600, lineHeight: 1, textTransform: uppercase }
  number: { fontFamily: Barlow Condensed, fontSize: "48, 76 or 104px", fontWeight: 500, lineHeight: 0.88, letterSpacing: -0.012em }
  number-hero: { fontFamily: Barlow Condensed, fontSize: 330px, fontWeight: 500, lineHeight: 0.8 }
  body: { fontFamily: Barlow, fontSize: 26-27px, fontWeight: 400, lineHeight: 1.45 }
  caption: { fontFamily: Barlow, fontSize: 21-24px, fontWeight: 400, lineHeight: 1.4 }
  note: { fontFamily: Barlow, fontSize: 19px, fontWeight: 400, lineHeight: 1.45 }
  label: { fontFamily: Barlow, fontSize: 18px, fontWeight: 500, letterSpacing: 0.14em, textTransform: uppercase }

spacing:
  margin-x: 72px
  running-top: 48px
  headline-top: 156px
  content-bottom: 1032px
  photo-gap: "8px (16px between captioned pictures)"
  corner-radius: 0

canvas:
  width: 1920px
  height: 1080px
---

# Snowline Handbook

> **Original design by slides-commons** (MIT). Not derived from another template and not affiliated with, or endorsed by, any company. The demo deck describes "Rimefold", an invented maker of ski clothing; its people, products and figures are fictional. The people and places in the photographs have no connection with it. Photo credits are in `template.json` (and `PHOTO-CREDITS.md` in the download).

## Frontend Slides Fixed-Stage Policy

Generate every deck as a **fixed 1920×1080 stage** that scales uniformly to the browser viewport. It stays 16:9 on every screen, letterboxed where needed, and never reflows.

- Include the full contents of `viewport-base.css` in the `<style>` block. Visibility is controlled by `.active` / `.visible`, never by `display: none`. The first slide carries both classes in the HTML.
- Scale with one transform on `.deck-stage`: `f = min(innerWidth/1920, innerHeight/1080)`, then `translate(x, y) scale(f)`.
- All measurements here are px at 1920×1080. No `vw`, `vh`, `clamp()` or media queries inside slides.
- `viewport-base.css` caps `img` at `max-width/max-height: 100%`. Reset both to `none` for positioned pictures, as `.pic img` and `.full` do.
- Links such as the contents list must call `preventDefault()` and return before the click-to-advance handler runs.

`template.html` is the working reference: scaler, keys, wheel lock, click, swipe and contents links.

## Overview

A photograph sets the conditions, a plain headline in capitals names the topic or states a fact, and a few ruled facts back it up. The text reads like a good product catalogue, and it reports faults as openly as results.

**Density: medium-low.** A page holds one headline, one picture or picture group, and one list, table or paragraph.

When a page looks weak, make the picture larger, the headline shorter or the empty area bigger. Do not add an element.

## Signature Moves

- **Photographs cut by the slide edge.** Every large picture is a hard rectangle that bleeds off at least one side. No rounded corners, frames or shadows.
- **Stacked condensed capitals.** Two or three short lines of Barlow Condensed 600 at 104 or 144px, with almost no space between the lines.
- **Photo beside paper.** One vertical cut divides the slide: picture on one side, flat ink or bone on the other. The cut moves from page to page.
- **Thin ruled facts.** Lists and tables are separated by 1px lines only. No boxes, no fills, no zebra rows.
- **Black pages carry monochrome pictures.** Their black skies merge with the page.
- **One enormous number** on a full-bleed close-up of the material it describes.
- **Rules that become leader lines.** On the fabric page, the line above each list item runs on into the photograph and ends at the layer it names.
- **One small red**, the colour of the zip puller: a timeline bar, or the one figure that went wrong.

## Restraint Rules

- Headline: 1 to 7 words, three lines at most. Paragraph: 45 words at most, one per slide. List item: a name and one sentence.
- Red appears at most once per slide and stays small. Red inside a photograph counts, so add none next to it. The colour page is the only exception, because red is one of its swatches.
- A full-bleed photograph carries the headline and at most one more sentence.
- No icons, badges, pills, buttons, corner marks, gauges, rings, textures, shadows, or shapes used as decoration.
- Two neighbouring slides never share a composition. If two splits follow each other, swap the side and the page colour.
- Not every page needs every running element. Drop the section label or the page number when it would sit on a busy part of a picture.

**Ink or bone?** Ink for the main claim, materials, field work and monochrome pictures. Bone for overviews, tables, products and care. Put a full-bleed photograph between longer runs, and never use more than two bone pages in a row.

## Colors

| Token | Hex | Use |
|---|---|---|
| `ink` | #0B0E11 | Dark pages, text on bone, black text tile |
| `bone` | #EFEDE7 | Light pages |
| `white` | #FFFFFF | Text on ink and photographs, timeline bars |
| `cold` | #8E989F | Secondary text and labels on ink only |
| `cold-deep` | #59636A | Secondary text and labels on bone only |
| `red` | #D5392B | One timeline bar or one large figure. Never for text below 40px |
| hairlines | white or ink at 20% | Rules in lists, tables and the month grid; 40 to 45% white over photographs |

Demo fabric colours, colour page only: signal red #D5392B, navy #2F3142, bone #CAC4B7, slate #536280, coal #29282C.

To match a brand, change `red` and nothing else. Take it from something real in the pictures, such as a zip, a rope or a logo.

## Typography

```html
<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600&family=Barlow:wght@400;500&display=swap" rel="stylesheet">
```

| Role | Size / line | Font and weight | Tracking | Where |
|---|---|---|---|---|
| Cover | 280 / 0.86 | Condensed 600 caps | −0.012em | One word on the cover |
| Headline XL | 144 / 0.92 | Condensed 600 caps | −0.012em | Statements, openers, contents |
| Headline L | 104 / 0.94 | Condensed 600 caps | −0.008em | Pages with a list or table |
| Item | 42 / 1 | Condensed 600 caps | 0.002em | List and table names; 52 in the contents |
| Number | 48, 76, 104 / 0.88 | Condensed 500 | −0.012em | Tables 48 or 76, facts 76, results 104 |
| Hero number | 330 / 0.8 | Condensed 500 | −0.012em | Once per deck; unit at 0.4× |
| Body | 26–27 / 1.45 | Barlow 400 | 0 | Paragraphs, list text |
| Caption | 21–24 / 1.4 | Barlow 400 | 0 | Field notes, fact lines, timeline |
| Note | 19 / 1.45 | Barlow 400 | 0 | Method, conditions, exceptions |
| Label | 18 / 24px | Barlow 500 caps | 0.14em | Section, page number, fact labels; 0.12em in table heads |
| Wordmark | 26 / 24px | Condensed 600 caps | 0.14em | Top left |

- Nothing below 18px.
- Break headlines by hand with `<br>`, by sense. Keep `white-space: nowrap` so they never break elsewhere.
- Shift large type 4 to 10px left so its stems line up with the 72px margin.
- Units stay lower case even beside capitals: `28,000 mm`, `465 g`, `−10 °C`. Use a true minus sign and a non-breaking space before units.
- Body text is sentence case. Only headlines, item names and labels are capitals.

## Layout

- Side margins 72px: content runs from x=72 to x=1848 (1776px wide).
- Wordmark and section label start at y=48. The page number ends at y=1032. Headlines start at y=156 on nearly every page, which holds the varied layouts together.
- Vertical cuts sit between x=560 and x=1400, never at the exact middle. Text starts 72px after a cut (40px in narrow columns).
- Pictures in a group are 8px apart; captioned pictures 16px.
- Horizontal bands run the full 1920px, 350 to 400px high, at the very top or bottom.
- Last text lines share y=1032, whatever the column.

## Components

**Running elements** (`.mark`, `.sec`, `.no`): wordmark top left, section top right, page number "04 / 16" bottom right. White on photographs and ink; `.on-light` for ink on snow or bone.

**Cover strip** (`.strip`): 1px white line at 40%, 72px side margins, labels 28px below it with 72px gaps, page number at the right end.

**Contents list** (`.toc`): 900px wide, five 118px rows: number (88px), chapter name at 52px, page at the right. Each row is a link with `data-go="<slide number>"`; hover underlines the name.

**Mosaic**: one picture 416×1080, one 416×616, and an ink tile 416×456 with a 60px sentence. It touches the top, right and bottom edges.

**Facts column** (`.facts`): 436px wide. Label, number at 76px, one line at 24px, padding 24/26px, hairline above each row and below the last.

**Tables**: real `<table>`, tracked 18px header in the muted colour, 1px hairlines, no vertical lines, numbers right-aligned at 48px (rows 106px). The test table uses rows of 142px with 76px numbers aligned left under their headers.

**Numbered list** (`.steps`): 72px number column, name at 42px, one sentence 10px below, padding 26/28px. Number only what has an order or is referred to by number.

**Fabric layers** (`.layer`, slide 8): every item is placed by CSS variables on `#s8`: `--face-y/-x/-c`, `--membrane-y/-x/-c`, `--backer-y/-x/-c`. `y` is the height of the rule, `x` the point where it ends on the picture, `c` its colour there (white on dark or coloured areas, ink on white ones). `--photo-x` is the left edge of the picture. All are slide pixels. Leave at least 170px between two `y` values. A 9px square marks the end.

**Hero number**: 330px, bottom left at y≈904, unit at 132px, two lines of method below.

**Swatches** (`.colour`): solid blocks 520×160px, stacked without gaps in the same order as in the photograph, bleeding right and down. Name left, hex right. White text needs 4.5:1; use ink on light colours.

**Field note**: picture, then a label with temperature and wind, then what failed and what was changed, in one or two sentences.

**Season timeline** (`.months`, `.job`): eight 222px columns with 1px vertical hairlines and month labels. A job is a 4px bar with its name below it, on an `ink` span so the grid does not cross the text. Left = 72 + 222 × month index; width = 222 × months. One bar may be red.

**Maker's names**: photographs of people in the field often show readable equipment brands. Reframe so the name is outside the picture, or retouch it in the image file. Do not leave another company's name in a brand's deck.

## Picture Strategy

**1. The user's own pictures come first.** Ask for them or look in the folder you were given: product details, people using the product, the workshop, the landscape. Three strong pictures used large beat ten small ones. Never present a stock photograph as the user's team, place or product.

**2. Choose by weather and direction.** Good pictures have one clear subject, visible conditions (wind, snow, low light) and a calm area for the headline. Small figures in a large landscape work better than portraits. Reject posed groups, watermarks, heavy filters and competitors' logos.

**3. Crop hard.** Use `object-fit: cover` and set `object-position` for every picture. Keep heads, hands and ski tips whole. Leave space in the direction of movement. A band 350px high needs a picture with a strong horizontal, such as a ridge. Do not enlarge a photograph beyond about 1.4× its pixels, and sharp close-ups not beyond 1.2×.

**4. Grade.** Pictures should share a cool, slightly muted look. For a stray picture, `filter: saturate(.75) contrast(1.05) brightness(.95)` is enough. On ink pages with several pictures use `filter: grayscale(1)` for all of them.

**5. Text on photographs.** Darken with one or two soft gradients in a blue-black taken from the picture (0.5 to 0.9 opacity, fading to 0 before the subject). Text below 24px needs 4.5:1, larger text 3:1. On fog or snow, use ink text and no gradient. Never put a box behind text.

**6. Close-ups.** Material shots have uneven backgrounds, so do not try to match the page to them. Let them bleed to the slide edges and end in a hard cut.

**7. Pictures in the pack.** Reuse them only when they fit the topic.

| Generic enough to reuse | Suits |
|---|---|
| `range`, `summit`, `ridgeline`, `whiteout` | Covers, openers and closers about mountains, travel, effort |
| `storm`, `hoar`, `blue-ice` | Weather, cold, climate, texture bands |
| `treeline`, `from-above` | Forest, land, seasons |
| `track`, `cornice` | Teams, guiding, long projects |
| `powder`, `spray` | Snow sports only |

The `fabric-*` renders show the demo cloth. `fabric-drops` and `fabric-zip` can stand for a rain or outerwear topic if nothing claims they are the user's product; leave the other two out.

### Decks without pictures

The type and the ruled lists are strong enough alone. Replace the picture layouts one by one:

| Picture layout | Without a picture |
|---|---|
| Cover | Ink page, 280px title bottom left, strip at the bottom. The rest stays empty |
| Full-bleed statement | Ink page, 144px headline at the top, one body line bottom left |
| Photo and facts | Bone page, headline left, facts column at the same place on the right |
| Contents mosaic | One ink block, 840×1080px, with a 104px sentence |
| Hero number | Ink page, 330px number, two lines of method |
| Close-up with list | Two columns: 104px headline left, numbered list from x=840 |
| Field notes | Ruled table: date, conditions, what failed, what changed |
| Timeline with band | Start the headline at y=156 and make each timeline row 130px |

Never fill the gap with drawn mountains, vector garments, icons, CSS "photos", grey placeholder boxes, or generated scenes that pretend to be real people or places.

## Slide Archetypes

| # | Slide | Page | Composition |
|---|---|---|---|
| 1 | Cover | photo | One-word title bottom left, fact strip |
| 2 | Contents | bone | Ruled list left, picture mosaic bleeding right |
| 3 | Photo and facts | photo + bone | 70% picture with headline, four facts right |
| 4 | Main claim | ink | Three-line headline and paragraph left, square monochrome picture right |
| 5 | Chapter opener | photo | Two-line title, one sentence below it |
| 6 | Product line | bone | Headline left, table right, photo band at the bottom |
| 7 | Construction | photo + bone | Close-up left, three numbered details right |
| 8 | Layers | ink + photo | List left whose rules run into the picture |
| 9 | One number | photo | 330px number bottom left, method below |
| 10 | Test data | bone | Full-width table, finding and method below |
| 11 | Colours | photo + swatches | Fabric samples left, five colour blocks sampled from the photo right |
| 12 | Field notes | ink | Tall monochrome picture left, headline and three captioned pictures right |
| 13 | Care and repair | bone + photo | Steps and three figures left, picture right |
| 14 | Season | ink | Photo band on top, timeline below |
| 15 | Dealer orders | bone | Full-width ruled table, terms in two columns below |
| 16 | Closing | photo | Ink headline in the fog, contact on the snow |

A seven-slide deck: 1, 3, 5, 6, 7, 10, 16.

## Copy

Write what a product manager would put in a dealer handbook.

- Make one main claim, once, on the cover or the statement slide. The other pages prove it with facts.
- Use the headings a product manager would use. A headline is a plain noun phrase or a claim with a fact in it. It has no full stop unless it is a full sentence.
- Do not write clipped pairs ("X. Y."), lists of three for rhythm, "not X but Y", life advice, or lines that treat the product as a person.
- Write body text in ordinary sentences of different lengths. Give the reason, the unit or the condition.
- Allow yourself one light line per deck at most, and none if in doubt.
- Avoid inflated words such as "redefining" or "engineered for greatness".

| Before | After |
|---|---|
| Send it back. We sew. | Free repairs for ten years |
| One cloth, three jobs | Fabric layers |
| 41 days out, three faults | Three faults in 41 test days |
| Coated tape that closes flush. No flap to fold, freeze or flutter. | The coated tape closes flush, so the front needs no storm flap. |

The main claim of the demo is on slide 4: "Ski clothing designed for the descent". Its one light line closes the deck: "Tell us how your kit holds up".

## Content Rules

- Give number, unit and condition: "465 g in size M".
- Show what gets worse or did not work. One honest weakness makes the other figures believable.
- Name the method of every test in one line: standard, sample size, who measured it.
- Check that figures agree across slides. In the demo, the four weights add up to 1,600 g, and 28,000 mm appears both as the hero number and in the test table.
- If the photographs do not show the event described, say so in a note.
- Replace the wordmark, chapter names, contact line and every demo figure. Remove "Demo content".

## Motion

One 0.6 s fade on photographs when a slide becomes `.visible`, as a CSS animation with `backwards` fill. The resting CSS is the final state, so printing, exporting and reduced motion need no script. Text does not move. Nothing loops.

## Do's and Don'ts

### Do

- Keep the headline start at y=156.
- Let every large picture touch a slide edge.
- Keep text off people, faces and gear.

### Don't

- Don't set headlines in lower case, in Barlow regular width, or with loose line spacing.
- Don't use `cold` on bone or `cold-deep` on ink; both fail on contrast.
- Don't copy the look of a real outdoor company: no borrowed logos, product names or slogans.

## CJK & International Content

The demo is entirely in English. A deck is written in one language: use this section only when the user's deck is in Chinese, Japanese or Korean, and then set every slide, label and table in it. Do not mix languages within a deck, and do not add a translated line under each headline. Add this font link and these Latin-first stacks, so digits stay in Barlow:

```html
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;700&display=swap" rel="stylesheet">
```

```css
--cond: 'Barlow Condensed', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', 'Arial Narrow', sans-serif;
--text: 'Barlow', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', 'Helvetica Neue', Arial, sans-serif;
```

| Role | Chinese setting |
|---|---|
| Cover | 700, 220px, line height 1.05, tracking 0.02em; two to four characters |
| Headline XL | 700, 112px, line height 1.15, tracking 0; two lines of up to seven characters |
| Headline L | 700, 84px, line height 1.18, tracking 0 |
| Item | 500, 36px, line height 1.25 |
| Body | 400, 26px, line height 1.65 |
| Caption, note | 400, 21px / 19px, line height 1.6 |
| Label | 500, 18px, tracking 0.08em, two to four characters: 目录、面料、实地测试 |

- Set `<html lang="zh-CN">`. Chinese has no condensed cut in this pack, so headlines are wider: shorten the text instead of squeezing the glyphs with a transform.
- Never apply the negative Latin tracking to Chinese. Numbers keep Barlow Condensed at the sizes above.
- Full-width punctuation; a space between Chinese and digits or Latin: `洗 100 次之后`, `465 克`.
- Break lines by phrase with `<br>` and leave no single character alone on a line.
- Write it in Chinese from the start, plain and concrete: 「十年内免费维修」, 「水洗 100 次后的性能」. The rules in "Copy" apply in every language.
- Japanese uses Noto Sans JP, Traditional Chinese Noto Sans TC, Korean Noto Sans KR in the same places. Barlow covers Latin, including Vietnamese, but neither Cyrillic nor Greek: use Roboto Condensed 600 and Roboto 400/500 there. Long German headlines may need 88px instead of 104px.

## Iteration Guide

1. Write the main claim first, then one plain headline per slide, seven words at most. If it needs a comma and a clause, it is two slides.
2. List the pictures you really have and give the best three full-bleed or 70% pages.
3. Set the sequence of ink, bone and photograph, and check that neighbours differ in cut and side.
4. Build the slides from the archetypes. Add numbers last, and check them against each other.
5. Render every slide at 1920×1080. Check contrast on photographs, cropped heads, readable logos on gear, and headline breaks.

## Known Gaps

- There is no chart layout. For a trend, use plain square bars in `cold` with one red bar, on a bone page.
