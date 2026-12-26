---
version: alpha
name: Impact Report
description: A quiet, photo-led report system. Pages are pure black or near-white, mostly empty, and carried by real photographs and studio product shots. Neutral rounded cards hold one short sentence and one picture or one large light number. A single grotesque (Inter) does everything; a small monospace is kept for the navigation line. One small green accent marks the active section and at most one chart bar. Goals that are behind are stated in plain words. Original design by slides-commons.
source-note: "Original design by slides-commons (MIT). Not derived from another template and not affiliated with any company."

colors:
  black: "#000000"
  paper: "#FFFFFF"
  snow: "#F5F5F3"
  stone: "#DCDAD5"
  graphite: "#66676A"
  ink: "#1D1D1F"
  mute-light: "#6E6E73"
  mute-dark: "#A1A1A6"
  pine: "#1F4332"
  amber: "#E9B32C"
  green: "#3CCB6C"
  clay: "#C4553B"
  rule: "#E3E3E1"
  bar: "#D2D2D0"

typography:
  cover: { fontFamily: Inter, fontSize: 148px, fontWeight: 400, lineHeight: 0.98, letterSpacing: -0.036em }
  statement: { fontFamily: Inter, fontSize: 104px, fontWeight: 300, lineHeight: 1.06, letterSpacing: -0.035em }
  section: { fontFamily: Inter, fontSize: 88px, fontWeight: 400, lineHeight: 1.04, letterSpacing: -0.032em }
  title: { fontFamily: Inter, fontSize: 64px, fontWeight: 400, lineHeight: 1.08, letterSpacing: -0.028em }
  number: { fontFamily: Inter, fontSize: "104px or 140px", fontWeight: 300, lineHeight: 0.9, letterSpacing: -0.045em }
  intro: { fontFamily: Inter, fontSize: 34px, fontWeight: 400, lineHeight: 1.35, letterSpacing: -0.014em }
  card: { fontFamily: Inter, fontSize: 27px, fontWeight: 500, lineHeight: 1.3, letterSpacing: -0.014em }
  body: { fontFamily: Inter, fontSize: 27px, fontWeight: 400, lineHeight: 1.45, letterSpacing: -0.008em }
  note: { fontFamily: Inter, fontSize: 19px, fontWeight: 400, lineHeight: 1.45 }
  nav: { fontFamily: DM Mono, fontSize: 17px, fontWeight: 400, letterSpacing: 0.02em, textTransform: uppercase }

spacing:
  margin-x: 72px
  nav-top: 34px
  title-top: 110px
  content-top: 300px
  content-bottom: 1010px
  gap: 32px
  card-padding: 32px
  card-radius: 20px

canvas:
  width: 1920px
  height: 1080px
---

# Impact Report

> **Original design by slides-commons** (MIT). Not derived from another template and not affiliated with, or endorsed by, any company. The demo deck describes "Fennholt", an invented maker of one ash stool; its people, figures and products are fictional. Photo credits are in `template.json` (and `PHOTO-CREDITS.md` in the download).

## Frontend Slides Fixed-Stage Policy

Generate every deck as a **fixed 1920×1080 stage** that scales uniformly to the browser viewport. It stays 16:9 on every screen, letterboxed where needed, and never reflows.

- Include the full contents of `viewport-base.css` in the `<style>` block. Visibility is controlled by `.active` / `.visible`, never by `display: none`. The first slide carries both classes in the HTML.
- Scale with one transform on `.deck-stage`: `f = min(innerWidth/1920, innerHeight/1080)`, then `translate(x, y) scale(f)`.
- All measurements here are px at 1920×1080. No `vw`, `vh`, `clamp()` or media queries inside slides.
- `viewport-base.css` caps `img` at `max-width/max-height: 100%`. Reset both to `none` for positioned pictures, as `.pic img` and `.card > img` do.
- Navigation links must call `preventDefault()` and return before the click-to-advance handler runs.

`template.html` is the working reference: scaler, keys, wheel lock, click, swipe and section links.

## Overview

The deck behaves like a well-edited photo book with a few facts in it. Each page makes one point. The picture carries the mood, the sentence carries the claim, the number proves it. Everything else has been taken out.

**Density: medium-low.** A page holds at most one title, one paragraph and three cards; the two bento pages hold five or six cards with one sentence each.

When a page looks unfinished, the fix is a better picture, a shorter sentence or a larger size. It is never an extra element.

## Signature Moves

- **Black or near-white pages, nothing between.** The page colour is flat, with no texture and no gradient behind text.
- **Studio pictures without edges.** A product shot sits on a page or card of exactly its own background colour, so the object seems to stand on the slide.
- **Sentence on top, number at the bottom.** Cards read as one phrase: "Reduction in carbon per stool since 2019 / 41%". The space between them stays empty.
- **One thin line of navigation** in small monospace capitals, with a 2px green underline under the active section.
- **Large light type.** Numbers and statements are Inter 300; titles are 400. Bold is never used for size.
- **Full-bleed photographs open and close chapters**, with the title placed in the quiet part of the picture.
- **Plain words for bad news.** A goal that is behind says "Behind" and gives the reason in a few words: "Few carriers offer electric lorries".

## Restraint Rules

- Card sentence: 12 words at most, two or three lines, one idea. Intro paragraph: 35 words at most. Statement: 15 words at most.
- One accent per slide besides the navigation underline: one green bar, or the clay of the late goals. Never both.
- Amber: one card in the whole deck, for the figure you most want remembered. Pine: one or two cards, never two on one slide.
- A number appears once on a slide. If the sentence already contains it, do not repeat it large.
- No icons, badges, pills, gauges, rings, shadows, card borders, decorative lines or gradients used as colour.
- Two neighbouring slides never share a composition.

**Black or white?** Use black for objects, materials, atmosphere and statements. Use white for overviews, tables and charts. Use snow when a light studio picture fills the page. Switch at least every third slide, and let a full-bleed photograph stand between two long runs.

## Colors

| Token | Hex | Use |
|---|---|---|
| `black` | #000000 | Dark pages. Studio scenes fade into it at the top |
| `paper` | #FFFFFF | White pages |
| `snow` | #F5F5F3 | Cards on white, chart cards on black, pages with light studio shots |
| `stone` | #DCDAD5 | Default text or number card, contents cards |
| `graphite` | #66676A | Card behind close-ups shot on mid grey; white text |
| `ink` | #1D1D1F | Text on light surfaces, progress bars |
| `mute-light` / `mute-dark` | #6E6E73 / #A1A1A6 | Notes on white or snow / on black. Use ink for notes on stone |
| `pine` | #1F4332 | One or two cards, white text |
| `amber` | #E9B32C | One card, ink text |
| `green` | #3CCB6C | Active navigation underline, one highlighted bar, link hover underline. Never for text |
| `clay` | #C4553B | Number and bar of a goal that is behind. The word itself stays ink |
| `rule` / `bar` | #E3E3E1 / #D2D2D0 | Table hairlines and empty track / quiet chart bars |

To match a brand, change `green`, `pine` and `amber` only. Keep the neutrals.

## Typography

```html
<link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400&family=Inter:wght@300;400;500;600&display=swap" rel="stylesheet">
```

| Role | Size / line | Weight | Tracking | Where |
|---|---|---|---|---|
| Cover | 148 / 0.98 | 400 | −0.036em | Cover only, two short lines |
| Statement | 104 / 1.06 | 300 | −0.035em | One sentence on a black page |
| Section | 88 / 1.04 | 400 | −0.032em | Title on a full-bleed photograph |
| Title | 64 / 1.08 | 400 | −0.028em | Every other page |
| Number | 104 or 140 / 0.9 | 300 | −0.045em | Cards, chart lead; 72 is the lower limit |
| Intro | 34 / 1.35 | 400 | −0.014em | One paragraph beside cards |
| Card sentence | 27 / 1.3 | 500 | −0.014em | Top left of a card |
| Body | 27 / 1.45 | 400 | −0.008em | Text column beside a product picture |
| Note | 19 / 1.45 | 400 | 0 | Captions, footnotes, how it was counted |
| Navigation, label | 17 mono caps | 400 | 0.02em | Navigation, table head, "Demo content" |

- Nothing below 17px.
- Break titles and card sentences by sense with `<br>`. `text-wrap: balance` handles the rest.
- Large type needs optical alignment: shift it 3–8px left so its stems line up with the 72px margin.
- Sentence case everywhere outside the mono navigation. Card phrases that run into a number have no full stop; full sentences do.
- Use a true minus sign (−41%), and `tabular-nums` in tables.

## Layout

- Side margins 72px, so content runs from x=72 to x=1848 (1776px wide).
- Navigation text baseline at about 52px; title cap height starts at about y=122.
- Cards fill y=300 to y=1010 with 32px gaps. Two equal rows are 339px high (300–639 and 671–1010).
- **Text + cards**: intro at x=72, 500px wide; cards from x=664 to x=1848. Two columns of 576px, or one 1184px card over 748 + 404.
- **Bento**: rows with different splits. The seams of the upper and lower row should not line up.
- Notes hang at the bottom of the text column, last line on y≈1005, level with the card edge.

## Components

**Navigation** (`.nav`): absolute, left and right 72px, top 34px, gap 40px. Links carry `data-go="<slide number>"`. The active one gets `.on`: 2px `green` border-bottom, 4px under the text. Report name and page number sit right. On a photograph, set each half in white or ink to suit what is behind it. The cover has no navigation, only the wordmark at 38px, weight 500.

**Card** (`.card`): radius 20px, padding 32px, `overflow: hidden`, no border or shadow. Flex column; the sentence is first, `.num` has `margin-top: auto`. Surfaces: `.c-snow`, `.c-stone`, `.c-graphite`, `.c-pine`, `.c-amber`, `.c-photo`.

**Photo card**: `.c-photo` with `<img class="fill">`, then `.shade`, then the sentence in white. The shade is one gradient that fades to nothing at 60–85% and starts at 0.5–0.8 opacity in a dark tone taken from the picture, on the side where the text is.

**Contents card**: 269×710px, stone, picture 284px high (40%) on top, title 30px, links 20px with mono page numbers. Up to six across.

**Full-bleed page**: `<img class="full">` plus one `.shade`. Section openers darken from the left (0.86 to 0 at 66%); the cover darkens from the lower left corner.

**Bar chart** (`.bars`, `.ticks`): flex row of plain `<div>`s with pixel or percent heights, `bar` grey, square corners, one `.on` bar in green. Label only the first and the highlighted value. A target is a 1px ink line with its label left of the plot. No axis line, no gridlines, no legend. Bars are elements, not SVG or canvas, so an export to PowerPoint keeps them as native shapes (rounded tops would turn them into pictures). Always start at zero.

**Goals table** (`.goals`): a real `<table>`, mono header, 113px rows with 1px `rule` hairlines. Columns: goal (500), baseline year (muted), current year (40px, weight 300), target, a 260×6px progress track, status. Progress = (now − baseline) / (target − baseline). Late rows get `.late`: the current value and bar turn clay, the reason follows at 19px.

**Studio scene**: product pages on black use one full-slide picture (1920×1080, `<img class="scene">`), never a cut-out. The object stands on a dark floor with a contact shadow, a faint reflection and a rim light from behind, and the floor fades to black towards the top. Text sits on the dark, empty side. For several objects, photograph or render them together in one scene and one light, with captions at 19px centred under each object.

## Picture Strategy

**1. The user's own pictures come first.** Ask for them or look in the folder you were given: products, places, materials, people at work. One strong picture used large is better than six weak ones.

**2. Choose by calm.** Good pictures have one subject, soft light and an empty area for text. Reject busy scenes, visible slogans, heavy filters, staged handshakes and anything with a watermark.

**3. Crop.** Use `object-fit: cover` and set `object-position` so the subject stays clear of the text and is not cut at a joint or a face. In a wide card, show a detail rather than a shrunken whole. Do not enlarge a photograph beyond about 1.2× its pixels.

**4. Grade.** Pictures on one slide should agree in temperature and brightness. A light CSS correction is enough: `filter: saturate(.85) contrast(1.03)`. Text on a photograph needs 4.5:1 below 24px and 3:1 above; measure under the text, then adjust the gradient. Never put a box behind text.

**5. Match studio backgrounds.** Read the pixel colour at the picture's edge and give the card or page that exact value.

- On black: do not paste a cut-out object on flat `#000`. Without a floor, a shadow and light on its edges it looks as if it floats. Use a picture that has its own dark floor, let it fill the whole slide, and put the text on its empty side. If only a cut-out exists, use a light page, where a soft ground shadow is enough.
- On light grey or white: place the shot on a surface of the same grey (the `stool-*` shots on light use exactly `#F5F5F3`). If the shot is slightly brighter than the surface, add `mix-blend-mode: darken` to the picture: everything brighter than the surface becomes the surface and the shadow stays.
- If the background is uneven and cannot be matched, use the shot as an ordinary photo card that fills the card edge to edge.

**6. Pictures in the pack.** Reuse them only when they fit the topic.

| Generic enough to reuse | Subject |
|---|---|
| `valley-fog`, `ridge` | Quiet full-bleed openers and closers for nature, climate or place |
| `canopy`, `slope`, `moss` | Forest, water, land use |
| `solar` | Renewable electricity |
| `logs`, `bark`, `shavings`, `plane`, `forest-edge` | Timber, craft and material topics only |

The `stool-*` pictures show the demo product. Never use them for another company's deck. Do not caption a picture as something it is not: `slope` is a forest, not the user's forest.

### Decks without pictures

The system still works if the space is given to type. Replace the picture layouts one by one:

| Picture layout | Without a picture |
|---|---|
| Cover | Black page, 148px title bottom left, wordmark top left. Nothing else |
| Section opener | Black page, 88px title at the top, "In this section" list bottom left |
| Product page | **Statement page**: one 104px sentence on black, left aligned, right third empty |
| Photo card | **Stone card** with one sentence, or a pine card with one number |
| Highlights bento | Number cards at 104 and 140px in stone, snow, one pine, one amber |
| Text + picture | **Large number** at 140px, a 34px sentence, and one bar chart |
| Contents | Stone cards without the image strip, 480px high |

Never fill the gap with drawn illustrations, CSS "photos", icons, gradients, grey placeholder boxes or generated scenes that pretend to be real places. An empty black area is a valid design element here.

## Slide Archetypes

| # | Slide | Page | Composition |
|---|---|---|---|
| 1 | Cover | photo | Title bottom left, wordmark top left, period covered bottom right |
| 2 | Contents | white | Six tall stone cards with picture tops |
| 3 | Highlights | white | Bento of six: one tall product card left, four small, one wide |
| 4 | Statement | black | Main result in four lines of 104px type, one object right |
| 5 | Section opener | photo | Title top left, short list bottom left |
| 6 | Topic with cards | black | Intro left; tall graphite close-up, photo card, number card |
| 7 | Process scene | black | Full-slide studio scene with three objects, title top left, text top right, captions under the objects |
| 8 | Product row | snow | Title left, text right, objects across the full width |
| 9 | Topic with chart | black | Intro left; wide photo card over a chart card and a stone card |
| 10 | Chart | white | 140px number and sentence left, seven bars right |
| 11 | Product and two facts | snow | Large picture left; title, text and two numbers right |
| 12 | Goals | white | Table with six rows |
| 13 | Plans | black | Bento of four in opposing widths, one open object right |
| 14 | Closing | photo | "About this report" in the sky, contact and method in the dark foreground |

A six-slide deck: 1, 3, 4, 6, 10, 14. Use 12 whenever the deck makes promises with dates.

## Copy

Write as a sustainability manager would, for readers who will check the figures.

- Make one main claim, once, on the cover or the statement slide. The other pages prove it with facts.
- Use the headings a sustainability manager would use. A headline is a plain noun phrase or a claim with a fact in it. It has no full stop unless it is a full sentence.
- Do not write clipped pairs ("X. Y."), lists of three for rhythm, "not X but Y", life advice, or lines that treat the product as a person.
- Write body text in ordinary sentences of different lengths. Give the reason, the unit or the condition.
- Allow yourself one light line per deck at most, and none if in doubt.
- Titles describe the content of the page: "Wood sourcing", "Carbon footprint per stool". A reader must find a topic from the contents page alone, so the contents repeat the titles word for word.

| Before | After |
|---|---|
| We make one stool. It should outlive the tree it came from. | Our ash stool now has a 41 percent smaller carbon footprint than in 2019. |
| Nothing swept away | Material use and wood waste |
| Half the box | Packaging |
| Sit on it. Mend it. Pass it on. | About this report |

The main claim of the demo is the sentence on slide 4. This deck has no light line, because a report does not need one.

## Content Rules

- Say what changed and by how much, in the card or the paragraph under a descriptive title. "Packaging" is the title; "The shipping box is half the size it was in 2019." is the message.
- Every percentage needs a baseline or a whole. Put it in the sentence or in a note.
- Check that a figure reads the same on every slide where it appears, including charts and the table.
- Show late goals next to the reached ones, in the same table.
- Avoid claims without proof: "green", "eco-friendly", "sustainable" on their own say nothing.
- State the period, the boundary and who checked the data in one short paragraph at the end.
- Replace the wordmark, the navigation labels, the contact line and every demo figure. Remove "Demo content".

## Motion

One 0.5 s fade on photographs and cards when a slide becomes `.visible`, as a CSS animation with `backwards` fill. The resting CSS is the final state, so printing, exporting and reduced motion need no script. Text, numbers and charts do not move. Nothing loops.

## Do's and Don'ts

### Do

- Leave a third or more of most pages empty.
- Let one card in a bento be clearly larger than the others.
- Check studio pictures for visible edges on a bright screen.
- Keep notes short, and set them in the muted colour.

### Don't

- Don't place cut-out objects on flat black; use a full-slide studio scene with a floor and a shadow.
- Don't put a card inside a card, or text over the subject of a picture.
- Don't raise the density by shrinking type. Split the slide.
- Don't use the green for text, buttons or large areas.
- Don't copy the look of a real company's report: no borrowed logos, product names or slogans.

## CJK & International Content

The demo is entirely in English. A deck is written in one language: use this section only when the user's deck is in Chinese, Japanese or Korean, and then set every slide and the navigation in it. Do not mix languages within a deck. Add this font link and these Latin-first stacks, so digits stay in Inter:

```html
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500&display=swap" rel="stylesheet">
```

```css
--sans: 'Inter', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', 'Helvetica Neue', Arial, sans-serif;
--mono: 'DM Mono', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', Menlo, Consolas, monospace;
```

| Role | Chinese setting |
|---|---|
| Cover, statement, section | Noto Sans SC 400, 0.85× the Latin size, line height 1.2, tracking 0 |
| Title | 60px, 400, line height 1.2, tracking 0 |
| Intro | 32px, 400, line height 1.6 |
| Card sentence | 28px, 500, line height 1.5, tracking 0; at most two lines of 14 characters in a narrow card |
| Notes | 20px, 400, line height 1.6 |
| Navigation | 17px, Chinese labels of two characters: 目录、概览、目标 |

- Set `<html lang="zh-CN">`. Only names stay in Latin. Add Noto Sans SC 300 if the statement and cover should be lighter.
- Never apply the negative Latin tracking to Chinese. Numbers keep theirs.
- Full-width punctuation. A space between Chinese and digits or Latin: `2025 年`, `86% 做成了凳子`.
- Break lines by phrase with `<br>` and leave no single character alone on a line.
- Write it in Chinese from the start, plain and concrete, with the rules in "Copy": 「每砍一棵树，我们补种四棵。」 not a translated slogan.
- Japanese uses Noto Sans JP, Traditional Chinese Noto Sans TC, Korean Noto Sans KR in the same places. Inter covers Latin, Greek and Cyrillic; long German or Finnish titles may need 56px.

## Iteration Guide

1. Write the main claim, then one descriptive title and one factual sentence per slide. Cut slides whose sentence is not worth a page.
2. List the pictures you really have and assign each to one slide. Mark the slides without one and take their layout from the picture-free table.
3. Set the page colours in sequence and check the rhythm of black, white and photographs.
4. Build the slides from the archetypes, vary neighbours, then place the amber card.
5. Render every slide at 1920×1080. Look for picture edges, text over subjects, weak contrast on photographs and titles that break badly.
6. Remove one thing from every slide that still feels busy.

## Known Gaps

- `mix-blend-mode: darken` (not used in the template itself) is flattened to a picture when a slide is exported to PowerPoint. It looks the same; the picture cannot be separated from its surface.
- There is no layout for more than one chart per slide or for tables above eight rows. Put those in an appendix document.
- Navigation holds about seven short labels. For more sections, group them.
