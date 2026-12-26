---
version: alpha
name: Same Room
description: A deck for comparing options, built on one idea. The same room is photographed from the same spot in every version, and each picture sits in exactly the same place on its slide, so paging forward changes the room and nothing else. Each option takes one colour from the wall in its picture and keeps it in every chart and table. Pages are warm paper with a light display serif, a plain sans and thin rules. Original design by slides-commons.
source-note: "Original design by slides-commons (MIT). Not affiliated with any design studio or furniture brand."

colors:
  paper: "#F4F2EE"
  ink: "#262A2C"
  linen: "#E2DDD3"
  option-scandi: "#DCDEDB"
  option-wabi: "#A98A74"
  option-mid: "#324A3D"
  option-french: "#9DB0B8"
  option-chinese: "#3A3938"
  option-loft: "#74493D"
  rule: "rgba(38,42,44,0.25)"

typography:
  cover-serif: { fontFamily: Libre Caslon Display, fontSize: 136px, fontWeight: 400, lineHeight: 1.1, letterSpacing: "-0.03em" }
  cover-sans: { fontFamily: Hanken Grotesk, fontSize: 126px, fontWeight: 400, lineHeight: 1.2, letterSpacing: "-0.03em" }
  title: { fontFamily: Libre Caslon Display, fontSize: 96px, fontWeight: 400, lineHeight: 1.1, letterSpacing: "-0.015em" }
  title-long: { fontFamily: Libre Caslon Display, fontSize: 80px, fontWeight: 400, lineHeight: 1.32 }
  figure: { fontFamily: Libre Caslon Display, fontSize: 56px, fontWeight: 400, lineHeight: 1.2 }
  lead: { fontFamily: Hanken Grotesk, fontSize: 38px, fontWeight: 400, lineHeight: 1.45 }
  text: { fontFamily: Hanken Grotesk, fontSize: 32px, fontWeight: 400, lineHeight: 1.5 }
  label: { fontFamily: Hanken Grotesk, fontSize: "26px to 34px", fontWeight: 500, lineHeight: 1.4 }
  small: { fontFamily: Hanken Grotesk, fontSize: 24px, fontWeight: 400, lineHeight: 1.45 }

spacing:
  margin-x: 96px
  title-top: 96px
  option-panel: 576px
  option-picture: "1344px x 756px at left 576, top 0"
  row-height: 104px
  rule: 2px
  corner-radius: 0px

canvas:
  width: 1920px
  height: 1080px
---

# Same Room

> **Original design by slides-commons** (MIT). Not affiliated with, or endorsed by, any design studio or furniture brand. The demo deck describes Pellworth, an invented interior design studio; its prices, figures and address are fictional. **The demo pictures are AI-generated**, see Picture Strategy.

## Frontend Slides Fixed-Stage Policy

Generate every deck as a **fixed 1920×1080 stage** that scales uniformly to the browser viewport. It stays 16:9 on every screen, letterboxed where needed, and never reflows.

- Include the full contents of `viewport-base.css` in the `<style>` block. Visibility is controlled by `.active` / `.visible`, never by `display: none`. The first slide carries both classes in the HTML.
- Scale with one transform on `.deck-stage`: `f = min(innerWidth/1920, innerHeight/1080)`, then `translate(x, y) scale(f)`.
- All measurements here are px at 1920×1080. No `vw`, `vh`, `clamp()` or media queries inside slides.
- `viewport-base.css` caps `img` and `svg` at `max-width/max-height: 100%`. Reset both to `none` for positioned pictures and drawings.
- Links to slides carry `data-go="<slide number>"`, call `preventDefault()` and return before the click-to-advance handler runs.

`template.html` is the working reference: scaler, keys, wheel lock, click, swipe and links.

## Overview

People choose between options by looking at them under the same conditions. This deck keeps everything still except the option: same room, same camera, same frame, same four facts, same order. The audience sees the difference without being told where to look.

The demo compares six decorating styles for one flat. The same structure works for paint colours, kitchen fronts, hotel room types, shop fittings, packaging variants, garden plans or before-and-after pictures.

**Density: low to medium.** Option pages hold a paragraph and four facts. Only the table and the fees page hold more.

## Signature Moves

- **Same frame, new option.** Every option page puts its picture at left 576, top 0, 1344×756. Ceiling line, floor line and window stay at the same height, so paging looks like the room changing.
- **The split cover.** Before on the left half, after on the right half, one room across the seam. The title crosses it too: serif on the left, sans on the right.
- **One room from many strips.** One slide cuts an equal vertical strip out of each picture and sets them side by side, so together they show one complete room.
- **Every option owns one colour.** It is taken from the wall in the picture. It fills the panel on the option page and marks that option in the bar chart and the table.
- **Light serif, plain sans.** Headlines in a fine display serif at 96px, everything else in one sans at two weights.
- **Paper, thin rules, no boxes.** Lists and tables are separated by 2px rules. No cards, shadows or icons.

## Colors

| Token | Hex | Use |
|---|---|---|
| `paper` | #F4F2EE | Page background |
| `ink` | #262A2C | Text, one dark page for the schedule |
| `linen` | #E2DDD3 | Second page tone: the worked example, the marked room on the plan |
| `option-*` | six colours | The panel, bar and swatch of one option each. Never for decoration |
| `rule` | ink at 25% | 2px lines in lists and tables |

- Text on option colours: ink on chalk 10.7:1 and on grey blue 6.4:1, near-black #1D2021 on clay 5.1:1, white on pine 9.6:1, on ink grey 11.5:1 and on brick 7.6:1. Check every new colour; body text needs 4.5:1.
- **To choose an option colour**, sample the main surface in the picture and adjust the lightness until text is readable on it. Keep the hue. Do not invent colours that are not in the picture.
- Two neighbouring options should differ clearly in lightness as well as hue, so that the bar chart also works for colour-blind viewers. The names stay next to the bars in any case.
- With three options use three colours. Do not keep unused ones.

## Typography

```html
<link href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500&family=Libre+Caslon+Display&display=swap" rel="stylesheet">
```

| Role | Font | Size / line | Where |
|---|---|---|---|
| Cover | Libre Caslon Display 400 and Hanken Grotesk 400 | 136 and 126 / 150px | Two or three words on each side of the seam |
| Title | Libre Caslon Display 400 | 96 / 1.1 | One line; two on the schedule |
| Long option name | Libre Caslon Display 400 | 80 / 1.32 | Names of 11 characters or more in the 576px panel |
| Figure | Libre Caslon Display 400 | 56 / 1.2 | Fees |
| Lead | Hanken Grotesk 400 | 38 / 1.45 | First paragraph of a page |
| Text | Hanken Grotesk 400 | 32 / 1.5 | Paragraphs, table cells |
| Label | Hanken Grotesk 500 | 26–34 / 1.4 | Row names, table heads |
| Small | Hanken Grotesk 400 | 24 / 1.45 | Studio name, page number, notes |

- Libre Caslon Display has one weight and very thin strokes. Use it at 38px or larger, never for paragraphs, never with a synthetic bold or italic.
- Sentence case everywhere. No capitals-only labels, no wide tracking.

## Layout

- Side margins 96px. Titles start at top 96px. Studio name bottom left, page number bottom right, both at top 1016px.
- **Option page**: panel 0–576 over the full height, picture 576–1920 × 0–756, four facts in two columns below it, a square close-up of 324px in the bottom right corner.
- **Half-picture page**: the picture fills 800 to 960px from one edge over the full height. Text keeps to the other side.
- **Text page**: title, then a list, table or chart that starts between top 268 and 330.
- Pictures always touch at least one slide edge. They have square corners and no border.

## Components

**Cropped picture** (`.crop`): a box with `overflow: hidden` and an `img` with explicit `width`, `left` and `top`. Use it to line pictures up:

1. In each picture, measure the height of the ceiling line and the floor line at the back wall.
2. Scale each picture so that the distance between the two lines is the same in all of them. Only scale up, so that no edge shows.
3. Move each picture up until its ceiling line sits at the same height. Check that the picture still covers the bottom edge.

**Option page** (`.style` plus the option's class): the class sets `--wall` and `--on-wall`. To add an option, add its colour to `:root`, add one class line and copy the section.

**Facts** (`.materials`): the same four terms on every option page. Change the terms for your subject, but keep them identical from page to page.

**Strips** (slide 4): equal widths that add up to 1920px. Strip *i* shows the part of picture *i* that belongs at that position in the room. Each strip links to its option page.

**Bars** (`.bars`): width in proportion to the value, starting from zero, value right behind the bar, sorted from low to high. No axis or grid lines.

**Choosing table** (`.choose`): one row per option with "Good for" and "Think about". Every option gets an honest drawback.

**Schedule** (`.weeks`, `.steps`): segments with `flex` equal to the number of weeks, the longest one lightest.

**Floor plan** (`.plan`): inline SVG at 100px per metre, so room sizes can be checked against the drawing. The dot and the light wedge show where the camera stands.

## Picture Strategy

**The pictures in this pack are AI-generated demo material.** They show rooms that nobody built. A real studio must replace them with photographs of its own work or with its own renderings, labelled as renderings.

**1. Use the user's own pictures first.** Ask for them or look in the folder you were given.

**2. Keep the camera still.** Tripod, same lens, same height (about 1.4 m), same time of day. Shoot straight at the back wall so that its edges are vertical and horizontal. Take the "before" picture from the same spot.

**3. If the pictures come from different angles**, do not force them into the strip slide or the split cover. Use the option pages only, and show one full picture as the cover.

**4. Renderings or generated pictures.** Repeat the description of the room word for word in every prompt: camera height, where the back wall begins and ends in the frame, the windows and their frames, the width of the right wall. Change only materials and furniture. Then line the pictures up as described above.

**5. Plain light.** Daylight from the window, ordinary exposure, signs of use. Dramatic light and empty perfection make a room look like an advertisement for a rendering.

**6. Close-ups.** One material or joint per picture, with the wall of that option in the background.

**7. Text and picture must agree.** Describe the floor, wall and fabric that can be seen. If the picture shows oak, do not write walnut.

### Decks without pictures

| Picture layout | Without a picture |
|---|---|
| Split cover | Left half linen, right half in the colour of one option, title across the seam |
| Strips | Six equal bands in the option colours with the names below |
| Option page | The panel colour fills the slide; name at 160px, paragraph and four facts on it |
| Half-picture page | Text only on paper, with the lower third left empty |

Do not fill the gap with icons, drawn furniture or stock photographs passed off as the studio's work.

## Slide Archetypes

| # | Slide | Page | Composition |
|---|---|---|---|
| 1 | Cover | photo | Before and after halves, title across the seam |
| 2 | Who we are | paper | Picture left, title and two paragraphs right |
| 3 | The starting point | paper | Text left, floor plan right |
| 4 | All options | photo strips | Six strips that form one room, names below |
| 5–10 | One option each | option colour | Panel left, picture right, four facts and a close-up below |
| 11 | What stays the same | paper | Ruled list left, picture right |
| 12 | Costs | paper | Six bars in the option colours |
| 13 | Which one suits you | paper | Table with swatches |
| 14 | Schedule | ink | Title in two lines, bar of weeks, five steps |
| 15 | Fees | paper, linen | Three fees left, worked example right |
| 16 | Closing | paper | Request and address left, the bare room right |

For three options: 1, 2, 4, three option pages, 12, 13, 14, 16. That is ten slides.

## Content Rules

- **The cover says what is compared**: "One flat, six ways". Not a slogan.
- Headlines are plain headings or short sentences: "The flat", "What each one costs", "Which one suits you". No pairs of clever fragments.
- The paragraph on an option page says what it is made of and why someone would want it. Two or three sentences with facts that can be checked: "20 mm thick", "joined without screws".
- Give every option the same amount of text. A longer paragraph reads as a recommendation.
- **Numbers must follow from each other.** In the demo the room areas add up to 74 m², every price is the price per m² times 74, and the worked example uses the price from the chart: 133,200 + 22,200 + 13,320 = 168,720. If one number changes, redo the rest.
- Say what a price does not include, right next to it.
- Promises about warranty, tests and dates are claims. Use the studio's real terms and follow local rules.
- Replace the studio name, address, prices and every figure, and remove the "Sample content" line on the last slide.
- One language per deck.

## Motion

None. The effect depends on the picture changing in place, so slides switch without a fade.

## Do's and Don'ts

### Do

- Keep the option order the same on the strips, the pages and the table. Only the cost chart is sorted by value.
- Page through the option slides quickly before you deliver. If the room jumps, line the pictures up again.
- Leave the lower part of the panel empty.

### Don't

- Don't vary the layout of the option pages to make them more interesting. The repetition is the point.
- Don't use an option colour for anything other than its option.
- Don't put text on the option pictures.
- Don't add a filter to bring the pictures together. Colour is what is being compared.

## CJK & International Content

A deck uses one language throughout, chosen by the audience.

```html
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500&family=Noto+Serif+SC:wght@400&display=swap" rel="stylesheet">
```

| Role | Chinese setting |
|---|---|
| Cover | Left half Noto Serif SC 400, right half Noto Sans SC 400, both 112px, tracking 0 |
| Title | Noto Serif SC 400, 80px, line height 1.3 |
| Option name | Noto Serif SC 400, 88px, two to four characters |
| Lead | Noto Sans SC 400, 36px, line height 1.7 |
| Text | Noto Sans SC 400, 30px, line height 1.7 |
| Label | Noto Sans SC 500 |

- Set `<html lang="zh-CN">`. Put the Latin fonts first in the stack only if Latin names and figures should keep them.
- Set letter-spacing to 0 for Chinese. No italic.
- Full-width punctuation, and a space between Chinese and digits: 「74 平方米」, 「20 周」.
- In the 410px panel column a line holds about 13 characters at 30px. Keep the paragraph under 60 characters.
- Break headlines by phrase with `<br>`, and never leave one character alone on a line.
- Traditional Chinese uses Noto Serif TC and Noto Sans TC, Japanese Noto Serif JP and Noto Sans JP, Korean Noto Serif KR and Noto Sans KR.

## Iteration Guide

1. List the options and the four facts that describe each of them. If a fact is missing for one option, choose another fact.
2. Collect the pictures and line them up before writing any text.
3. Sample the colours, check the contrast and set the tokens.
4. Build one option page, copy it, then make the strip slide and the cover from the same pictures.
5. Render every slide at 1920×1080 and check names in the panel, crop edges and the seam on the cover.

## Known Gaps

- Pictures cropped with `overflow: hidden` may be exported to PowerPoint as whole pictures with a crop. The text stays editable.
- The layout holds four to six options well. With more than eight, the strips become too narrow; group the options first.
- The floor plan is a hand-written SVG. For a real flat, trace the architect's plan.
