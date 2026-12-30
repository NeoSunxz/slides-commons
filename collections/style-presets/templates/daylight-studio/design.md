---
version: alpha
name: Daylight Studio
description: A brand launch deck that looks like one day in a photo studio. All pictures share the same pale wall and the same daylight; most pages are near-white with one large picture. Type is either very large and tightly set, or small. One plain sans, no accent colour, no boxes, no decoration. The colour comes from the clothes. Original design by slides-commons.
source-note: "Original design by slides-commons (MIT). Not affiliated with any clothing brand."

colors:
  paper: "#FAFAFA"
  ink: "#23211E"
  plan: "#E9E6E0"
  water: "#C3CDD4"
  rule: "rgba(35,33,30,0.35)"

typography:
  giant: { fontFamily: Inter Tight, fontSize: 420px, fontWeight: 300, lineHeight: 0.86, letterSpacing: "-0.065em" }
  name: { fontFamily: Inter Tight, fontSize: 290px, fontWeight: 400, lineHeight: 1 }
  statement: { fontFamily: Inter Tight, fontSize: 196px, fontWeight: 300, lineHeight: 0.92, letterSpacing: "-0.045em" }
  title: { fontFamily: Inter Tight, fontSize: 116px, fontWeight: 400, lineHeight: 0.98, letterSpacing: "-0.045em" }
  list-term: { fontFamily: Inter Tight, fontSize: 64px, fontWeight: 400, lineHeight: 1, letterSpacing: "-0.035em" }
  lead: { fontFamily: Inter Tight, fontSize: 54px, fontWeight: 400, lineHeight: 1.1, letterSpacing: "-0.03em" }
  text: { fontFamily: Inter Tight, fontSize: 28px, fontWeight: 400, lineHeight: 1.36 }
  note: { fontFamily: Inter Tight, fontSize: 24px, fontWeight: 400, lineHeight: 1.4 }

spacing:
  margin-x: 88px
  title-top: 78px
  text-bottom-block: 850px
  footer-top: 1008px

canvas:
  width: 1920px
  height: 1080px
---

# Daylight Studio

> **Original design by slides-commons** (MIT). Not affiliated with, or endorsed by, any clothing brand. The demo deck launches Ostley, an invented brand; its prices, shops and dates are fictional. **The demo pictures are AI-generated**, see Picture Strategy.

## Frontend Slides Fixed-Stage Policy

Generate every deck as a **fixed 1920×1080 stage** that scales uniformly to the browser viewport. It stays 16:9 on every screen, letterboxed where needed, and never reflows.

- Include the full contents of `viewport-base.css` in the `<style>` block. Visibility is controlled by `.active` / `.visible`, never by `display: none`. The first slide carries both classes in the HTML.
- Scale with one transform on `.deck-stage`: `f = min(innerWidth/1920, innerHeight/1080)`, then `translate(x, y) scale(f)`.
- All measurements here are px at 1920×1080. No `vw`, `vh`, `clamp()` or media queries inside slides.
- `viewport-base.css` caps `img` and `svg` at `max-width/max-height: 100%`. Reset both to `none` for positioned pictures and drawings.

`template.html` is the working reference: scaler, keys, wheel lock, click and swipe.

## Overview

The deck introduces a brand, not a catalogue. It goes from an observation to what the brand does about it, then to proof, prices, service, shops and the opening date. Products appear on the people who wear them.

It works through light and scale. The pictures are bright and belong together, the headings are large, and the rest is small and out of the way.

**Density: low.** One heading, one large picture, one or two short sentences.

## Signature Moves

- **One light.** Every picture has the same pale wall at about the same brightness. This holds the deck together, so no other device is needed.
- **Large or small type, nothing between.** A 116 to 420px heading stands next to 28px text. Medium sizes appear only in lists.
- **Tight setting.** Headings are set at -0.045em, giants at -0.065em. The two largest sizes use weight 300, so that their strokes do not look heavy next to the titles.
- **Heading at the top, text at the bottom.** The space between them stays empty.
- **The name behind the model.** On the cover a person stands between the third and the fourth letter.
- **The date as the largest thing on the last page.**
- **No accent colour.** Blue comes from a dress, olive from a shirt.

## Colors

| Token | Hex | Use |
|---|---|---|
| `paper` | #FAFAFA | Pages without a full picture |
| `ink` | #23211E | All text |
| `plan` | #E9E6E0 | Ground of the map |
| `water` | #C3CDD4 | Water on the map |
| `rule` | ink at 35% | 1px lines in lists |

- Ink on paper is 15.4:1, ink on plan 12.9:1. On a studio wall of about #C4C0B4 it is 8.8:1.
- **To adapt it**, change nothing but `plan`, which should match the wall in your pictures. Resist adding a brand colour to the pages; let it appear in the products.

## Typography

```html
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@300;400;500&display=swap" rel="stylesheet">
```

| Role | Weight | Size / line | Where |
|---|---|---|---|
| Giant | 300 | 420 / 0.86 | A number or a date, at most twice in a deck |
| Name | 400 | 290 / 1 | Cover, one box per letter |
| Statement | 300 | 196 / 0.92 | One page, up to three short lines |
| Title | 400 | 116 / 0.98 | One to three lines |
| List term | 400 | 64 / 1 | Prices, cities |
| Lead | 400 | 54 / 1.1 | Cover line |
| Text | 400 | 28 / 1.36 | Everything else; 500 for the first line of a step |
| Note | 400 | 24 / 1.4 | Brand name, page number, notes |

- Sentence case. Only the brand name on the cover is in capitals.
- Never use a weight above 500.
- Titles start at x=82 so that their stems line up with text at x=88.

## Layout

- Side margins 88px. Titles start at top 78px, the text block at top 850px, brand name and page number at top 1008px.
- A picture either touches at least one edge of the slide or keeps the 88px margin. It has no border, radius or shadow.
- Vary the place of the picture: right, middle, left, half page, band at the bottom, full page. Two neighbouring pages never have the same arrangement.
- Leave out the brand name or the page number where a picture lies underneath.
- Pictures do not overlap.

## Components

**Name with a model** (`.name`): six letter boxes of 262px, with 90px extra before the fourth. The full picture lies below, the name above it, and `back-front.webp` (head and shoulders of the same picture, cut out) on top at exactly the same place. For a name of another length, place the gap where the head is. Without a cut-out, set the name above the head.

**List** (`.list`): a `dl` with one row per entry, 1px line below, term left, value right. `.counts` has small rows of 62px, `.prices` and `.cities` have large terms in rows of 116 to 120px. Up to seven small or five large rows.

**Step**: a `p` with a `strong` first line. Three steps are spread over the height of the page, at top 96, 473 and 850px.

**Map** (`.map`): inline SVG with streets, water, one station and the route on foot. No picture on this page.

## Picture Strategy

**The pictures in this pack are AI-generated demo material.** The people and garments do not exist. A real brand must replace them with photographs of the clothes it sells. A generated garment in a launch or a shop is a false description of the product.

**1. Use the user's own pictures first.** Ask for them or look in the folder you were given.

**2. Match the light before you lay out.** Compare the wall in all pictures side by side. Bring it to about #CFCAC0 with a curve, keep black clothes black and white shirts white. Dark, brown or grey pictures among bright ones make the whole deck look dull. This matters more than any layout decision.

**3. Keep pictures as they were taken.** Do not stretch the wall of a portrait over a whole page: gradients and bands give it away. Put the portrait on white instead. A full page needs a picture with enough plain wall of its own.

**4. People look away.** Turned to the side or seen from behind, hands relaxed.

**5. Check every person at full size.** Head and body must point the same way, hands must be on the right arms, fingers must be complete.

**6. Use a picture twice at most.** Crop it differently the second time and leave a few pages in between.

**7. Every small picture needs a reason.** On a page about hemming, a loose shoe is filler. If the space is empty, leave it empty.

**8. Do not enlarge small pictures.** Show a picture at no more than about 1.5 times its size, except for soft close-ups.

**9. Keep the AI label.** If you use generated pictures, keep the note on the last slide and the label in the files' metadata.

### Decks without pictures

| Picture layout | Without a picture |
|---|---|
| Cover | Name at 290px, lead bottom left, date bottom right |
| Portrait and title | Statement at 196px over the full width, text at 850px |
| Picture in the middle | Title left, three steps right |
| Band | Title and three facts at the top, `plan` as ground for the page |
| Press page | List of what can be borrowed |

Do not add drawn clothes, icons or colour blocks. A page with a heading and two lines is enough.

## Slide Archetypes

| # | Slide | Composition |
|---|---|---|
| 1 | Cover | Full picture, name behind the model |
| 2 | Observation | Statement left, portrait at the right edge |
| 3 | The brand in one number | Giant figure, portrait, list and a second picture |
| 4 | How the range works | Full picture, heading and text on the wall |
| 5 | One detail | Heading and text left, close-up on the right half |
| 6 | The fabric | Heading and three facts, picture as a band below |
| 7 | Prices | List left, portrait at the right edge |
| 8 | Service | Heading, picture in the middle, three steps |
| 9 | Shops | Portrait at the left edge, heading and list |
| 10 | The first shop | Map over the full page |
| 11 | For the press | Picture left, heading, two small pictures |
| 12 | Closing | Portrait at the left edge, giant date |

An eight-slide deck: 1, 2, 3, 4, 7, 9, 10, 12.

It also suits furniture, ceramics, cosmetics or bags: anything that can be photographed in front of one wall.

## Content Rules

- Settle the occasion first. At a launch people want to know who you are, what you do differently, where to go and when. Products take up about a third.
- Headings are short plain statements: "Hemming is free", "Four shops in 2027".
- No "elevate", "timeless", "curated", "effortless". No pairs of clever fragments.
- Write as the shop assistant would speak. Give figures instead of adjectives.
- **Numbers must agree.** In the demo the list adds up to 120, and Hangzhou opens on the same date on pages 9 and 12.
- Text and picture must agree. A shop page shows a map or the shop.
- Prices, "no sales" and free hemming are commitments. Only publish what the company will keep, and check local rules on price information.
- Replace the brand name, prices, map and address, and remove the "Sample content" line on the last slide.
- One language per deck.

## Motion

None.

## Do's and Don'ts

### Do

- Compare all pictures side by side before you start.
- Leave large areas empty.
- Cut a sentence before you make it smaller.

### Don't

- Don't use Inter Tight at 600 or more. Heavy type does not suit clothes.
- Don't let pictures overlap or scatter small text over the page.
- Don't put text on a person.
- Don't add grain, gradients, shadows, tags or stickers.

## CJK & International Content

A deck uses one language throughout, chosen by the audience.

```html
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@300;400;500&display=swap" rel="stylesheet">
```

| Role | Chinese setting |
|---|---|
| Giant | Inter Tight 300 for figures; 「3 月 20 日」 at 260px, line height 1 |
| Statement | Noto Sans SC 300, 150px, line height 1.15 |
| Title | Noto Sans SC 400, 92px, line height 1.15 |
| List term | Noto Sans SC 400, 52px |
| Text | Noto Sans SC 400, 28px, line height 1.65 |
| Note | Noto Sans SC 400, 24px |

- Set `<html lang="zh-CN">`. Letter-spacing 0 for Chinese, no italic.
- Full-width punctuation, and a space between Chinese and digits.
- Break headings by phrase with `<br>`, and never leave one character alone on a line.
- A Chinese brand name of two characters on the cover: one on each side of the model.
- Traditional Chinese uses Noto Sans TC, Japanese Noto Sans JP, Korean Noto Sans KR.

## Iteration Guide

1. Write the twelve headings in a row. They should tell the story without the pictures.
2. Collect the pictures, match their light, drop the ones that do not fit.
3. Give each page one picture and one arrangement.
4. Set heading and text, then look at all pages together: same light, no repeated arrangement, enough empty space.
5. Render every slide at 1920×1080 and check the people at full size.

## Known Gaps

- The cover needs a cut-out made in an image editor for every new picture.
- The map is a hand-written SVG and has to be redrawn for a real address.
- Portraits are 830 to 860px wide at most. Fuller pages need larger files.
