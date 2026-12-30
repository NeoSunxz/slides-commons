---
version: alpha
name: Toy Launch
description: A new-product deck that looks like a row of product posters. Each product stands on one flat studio colour that fills the whole slide, with one huge, tightly set headline and two or three box-front facts (age, pieces, price) in very large figures. Red and yellow are the brand colours; pink, orange, purple and mint each belong to one product. One typeface, Outfit, does everything. A plain white table with a yellow margin column closes the sale. Original design by slides-commons.
source-note: "Original design by slides-commons (MIT). Not derived from another template and not affiliated with any toy company."

colors:
  yellow: "#FFC52D"
  red: "#D2232C"
  cream: "#FAF3E8"
  white: "#FFFFFF"
  ink: "#1C1B2E"
  mute: "#5F5D6E"
  rule: "#E4DFD6"
  pink: "#FFA0C2"
  plum: "#4A0F2C"
  orange: "#FF963D"
  brown: "#431F00"
  purple: "#7455D2"
  mint: "#83DFC1"
  forest: "#083B2E"

typography:
  headline: { fontFamily: Outfit, fontSize: "166px to 236px", fontWeight: 800, lineHeight: 0.9, letterSpacing: -0.045em }
  headline-small: { fontFamily: Outfit, fontSize: "92px to 150px", fontWeight: 800, lineHeight: 0.9, letterSpacing: -0.045em }
  giant-figure: { fontFamily: Outfit, fontSize: 420px, fontWeight: 800, lineHeight: 0.8, letterSpacing: -0.045em }
  figure: { fontFamily: Outfit, fontSize: 112px, fontWeight: 800, lineHeight: 0.92, letterSpacing: -0.045em }
  name: { fontFamily: Outfit, fontSize: "72px or 92px", fontWeight: 800, lineHeight: 1, letterSpacing: -0.04em }
  lead: { fontFamily: Outfit, fontSize: "38px or 42px", fontWeight: 700, lineHeight: 1.2, letterSpacing: -0.02em }
  table: { fontFamily: Outfit, fontSize: 44px, fontWeight: 700, letterSpacing: -0.025em }
  body: { fontFamily: Outfit, fontSize: "32px or 34px", fontWeight: 700, lineHeight: 1.2, letterSpacing: -0.01em }
  label: { fontFamily: Outfit, fontSize: 28px, fontWeight: 700, lineHeight: 1.2 }
  note: { fontFamily: Outfit, fontSize: 24px, fontWeight: 500, lineHeight: 1.4 }

spacing:
  margin-x: 96px
  headline-top: 92px
  facts-top: 838px
  facts-gap: 60px
  note-top: 984px
  poster-column: 480px

canvas:
  width: 1920px
  height: 1080px
---

# Toy Launch

> **Original design by slides-commons** (MIT). Not derived from another template and not affiliated with, or endorsed by, any toy company. The demo deck presents "Plonkit", an invented maker of building bricks; its sets, prices, dates and test figures are fictional. The brick models are original designs, rendered in 3D for this template.

## Frontend Slides Fixed-Stage Policy

Generate every deck as a **fixed 1920×1080 stage** that scales uniformly to the browser viewport. It stays 16:9 on every screen, letterboxed where needed, and never reflows.

- Include the full contents of `viewport-base.css` in the `<style>` block. Visibility is controlled by `.active` / `.visible`, never by `display: none`. The first slide carries both classes in the HTML.
- Scale with one transform on `.deck-stage`: `f = min(innerWidth/1920, innerHeight/1080)`, then `translate(x, y) scale(f)`.
- All measurements here are px at 1920×1080. No `vw`, `vh`, `clamp()` or media queries inside slides.
- `viewport-base.css` caps `img` at `max-width/max-height: 100%`. Reset both to `none` for pictures that are larger than their frame, as `.bg` and `.crop img` do.
- Links carry `data-go="<slide number>"`. The script calls `preventDefault()` and returns before the click-to-advance handler runs.

`template.html` is the working reference: scaler, keys, wheel lock, click, swipe and links.

## Overview

A buyer sees dozens of ranges in a day. This deck makes each product readable in two seconds, the way a poster in a shop window does: what it is, who it is for, what it costs. Then it gives the buyer one page of numbers to take away.

**Density: low.** A poster page has one headline, one picture and three facts, usually under 15 words in total. Only the price table, the quality list and the launch dates hold more.

## Signature Moves

- **One flat colour per product.** The colour of the studio background is the colour of the whole slide, of the column in the line-up, of the contents block and of the box.
- **Huge, tight headlines.** Outfit 800 at 166 to 236px, line height 0.9, tracking −0.045em, word spacing +0.05em. Two to four words with a selling argument: size, place in the range, or date in stores.
- **Box-front facts.** Age, pieces and price in 112px figures with one small word below, as on the front of a carton.
- **Product as large as the page allows**, on its own floor with its own shadow, sometimes cut by the edge.
- **Red and yellow are the brand.** Cover, shelf, launch, quality and closing use them; no product does.
- **A wall of blocks** as the contents page: flat rectangles without gaps, with the seams of each row offset.
- **A quiet price table.** After all that colour, a white page, thin lines, one yellow column for the margin.

## Restraint Rules

- One headline per slide, eight words at most, four on product pages.
- Three facts per poster page. If a fourth matters, put it in the price table.
- One product colour per slide. Several appear together only on the contents, line-up and table pages.
- No cards, rounded boxes, badges, bursts, stickers, icons, outlines or text shadows. The product supplies the detail.
- Headlines have no full stop.
- Neighbouring product pages must differ in at least two of these: crop, headline position, arrangement of the facts.

## Colors

| Token | Hex | Use |
|---|---|---|
| `yellow` | #FFC52D | Brand: cover, shelf, closing, one contents block, margin column. Ink text |
| `red` | #D2232C | Brand: quality and launch pages, one contents block. White text |
| `cream` | #FAF3E8 | Neutral pages: contents headline, box and parts pages |
| `white` | #FFFFFF | Price table, quality list, one contents block |
| `ink` | #1C1B2E | Text on yellow, cream and white; letterbox colour; one contents block |
| `mute` | #5F5D6E | Table heads and notes on white only |
| `rule` | #E4DFD6 | Lines of the price table |
| `pink` / `plum` | #FFA0C2 / #4A0F2C | T-Rex: background / text |
| `orange` / `brown` | #FF963D / #431F00 | Truck: background / text |
| `purple` / white | #7455D2 / #FFFFFF | Rocket: background / text |
| `mint` / `forest` | #83DFC1 / #083B2E | House: background / text |

**A new product colour** needs three things: it differs clearly from its neighbours in the line-up, it contrasts with the product itself, and its text colour reaches 4.5:1. Take the text colour from the same hue, very dark (lightness 15 to 20%), or use white on deep colours. Put them in one class (`.rex`, `.truck`) that sets `color` and `--slide-bg`.

To fit an existing brand, replace `yellow` and `red` with its two strongest colours, then check that no product colour is close to them.

## Typography

```html
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;700;800&display=swap" rel="stylesheet">
```

| Role | Size / line | Weight | Tracking | Where |
|---|---|---|---|---|
| Headline | 166–236 / 0.9 | 800 | −0.045em | Cover, product and brand pages |
| Small headline | 92–150 / 0.9 | 800 | −0.045em | Pages where the picture or a table needs the space |
| Giant figure | 420 / 0.8 | 800 | −0.045em | Once per deck |
| Figure | 112 / 0.92 | 800 | −0.045em | Facts; 76 in lists and line-up prices |
| Name | 92 or 72 / 1 | 800 | −0.04em | Line-up columns, contents blocks |
| Lead | 38–42 / 1.2 | 700 | −0.02em | Cover line, order terms |
| Table cell | 44 | 700 | −0.025em | Price table, `tabular-nums` |
| Body | 32–34 / 1.2 | 700 | −0.01em | Quality list, launch dates |
| Label | 28 / 1.2 | 700 | 0 | Word under a figure, set number in the contents |
| Note | 24 / 1.4 | 500 | 0 | How the margin is counted, "Demo content" |

- Nothing below 24px. Words that carry information are 26px or larger.
- Shift large type 8 to 12px left of the 96px margin so its stems line up with the small text.
- Break headlines by sense with `<br>`. Check descenders: with line height 0.9, a "y" above an "l" can touch.
- Sentence case everywhere.

## Layout

- Side margins 96px. Headlines start at y≈92, facts at y=838, notes at y=984.
- Pictures are 1920×1080 and fill the slide (`.bg`). To enlarge a product, set a larger width and height in the same ratio and negative `left` / `top`; all four edges must stay covered.
- **Line-up**: four columns of 480px without gaps. For three products use 640px, for five 384px. For six to eight, use two rows.
- **Contents**: three rows of 420, 330 and 330px. The seams of one row do not line up with the next.
- **Half and half**: a 960px picture next to a 960px white panel, for lists that need calm.

## Components

**Poster page** (`.slide` + product class): `<img class="bg">`, one `<h2>`, one `.facts`. Three arrangements are built, use them in turn:

| Arrangement | Picture | Headline | Facts |
|---|---|---|---|
| Banner (slide 6) | Product right and low, 116% | One line across the top, 220px | Row, bottom left |
| Three lines (slide 7) | Product right of centre, full height | Three lines, 236px, left | Stack on the right |
| Big number (slide 8) | Close crop at 125%, cut by the edge | Two lines, 150px, top left | One 420px figure, bottom left |

**Facts** (`.facts`): a `<dl>` in a flex row with 60px gaps; `.stack` turns it into a column. Each group holds `<dt>` (28px word) and `<dd>` (112px figure); `column-reverse` puts the figure on top while the reading order stays word, then figure. Use the same order on every page: age, pieces, price.

**Line-up column** (`.poster`): a link with a portrait picture (480×1080 of a 720×1620 file), name at top 60px, price 76px at the bottom, one line of 28px under it. Every product has the same scale and horizon, so the columns read as one set.

**Contents wall** (`.wall`, `.course`): rows of links, text at the bottom left of each block, label above name. No page numbers; colour and set number do the work.

**Quality list** (`.proof`): a real `<table>`, 150px rows, 3px ink lines on top, figure in a 330px first column (`<th scope="row">`), plain words in the second.

**Dates** (`.dates`): the same idea on red with white lines, 70px rows, 34px text. Four rows at most.

**Price table** (`.prices`): a real `<table>` with an empty first column; the 126px square pictures (`.thumb`) are positioned over it, so the table stays editable after an export. Then name with set number and age, pieces, date, wholesale, retail, margin. Numbers are right-aligned with `tabular-nums`. The margin column has a yellow background and 64px figures. Up to five rows at this size; for six to eight use 100px rows, 84px pictures and 36px text.

**Shade**: only where small white text on a studio picture falls below 4.5:1 (headlines: 3:1). One soft radial gradient in a darker shade of the page colour, under the text and beside the product (slide 7, right side). Never black.

## Picture Strategy

**1. The user's own product shots come first.** Ask for them or look in the folder you were given: packshots, the product without its box, a detail, the box on a shelf. The deck needs one good picture per product; everything else is optional.

**2. One colour per product.** Decide the colours before choosing or making pictures. The best source is a product photographed or rendered on a seamless background in that colour.

**3. How to shoot or render.**

- Seamless paper or a curved floor in the product's colour, so there is no horizon line. One large soft light from the upper left and a soft contact shadow.
- Camera slightly above the product, long lens (70 to 100mm), the same angle and light for the whole line.
- Landscape 1920×1080 with the product in the right half and the left half empty, plus a portrait version with the product in the middle for the line-up.

**4. Make the picture's background the page colour.** Let the picture fill the slide; then no edge can show. If it must be smaller, sample its background near the edge, use that value as `--slide-bg` and in the product class, and check all four sides at full size. A studio background usually gets darker towards the top, so one flat colour rarely matches every edge. In that case keep the picture full-bleed or put it in a clear rectangular block, as on slide 10.

**5. Cut-outs and white packshots.** A cut-out with a transparent background works on a flat product colour if you give it a soft contact shadow in the darker text colour of that product. A packshot on pure white belongs on a white or cream page, or on a product colour with `mix-blend-mode: multiply` when the product has no white parts. Never leave a white rectangle on a coloured page.

**6. Crop with intent.** Cut a product clearly or not at all. Faces, logos and the part that explains the product stay inside the frame. Do not enlarge beyond about 1.25× the file's pixels.

**7. Pictures in the pack.** All `photos/` files show the invented Plonkit sets. Do not present them as another company's products. `shower` and `macro` can stay as mood pictures in a deck about building bricks; for other goods, replace them.

### Decks without pictures

The colours and the type carry the deck alone. Replace layouts one by one:

| Picture layout | Without a picture |
|---|---|
| Cover | Yellow page, season at 300px, one line below |
| Line-up | Four flat columns with name, price and the piece count at 200px |
| Poster page | Flat product colour, headline at 270px, facts in a row; or one 420px figure |
| Exploded view, parts page | Large list of what is in the box, two columns, 48px |
| Quality | Red page left with the headline, white panel right with the list |
| Shelf | A simple plan: flat rectangles in the product colours on two ink lines, true to scale, with measurements |
| Closing | Yellow page, headline, order address |

Never draw the product with CSS or SVG, use emoji, generic toy icons or stock pictures of children, or invent a picture that shows a different product from the one on sale.

## Slide Archetypes

| # | Slide | Page | Composition |
|---|---|---|---|
| 1 | Cover | yellow | Season at 210px, one line, the whole family below |
| 2 | Contents | blocks | Wall of eight linked blocks and the word "Contents" |
| 3 | The range | four colours | Four portrait posters with name, price, pieces and age |
| 4 | Hero product and box | cream | Box and product, short headline top right, facts bottom left |
| 5 | Exploded view | pink | Headline on two lines, three facts from the parts list |
| 6 | Product: banner | orange | One-line headline, facts in a row |
| 7 | Product: three lines | purple | Three-line headline, stacked facts |
| 8 | Product: big number | mint | Close crop, one 420px figure |
| 9 | What is in the box | cream | Every part laid out, headline in the free corner |
| 10 | Quality, age, safety | red / white | Macro picture and headline, list of five facts |
| 11 | On the shelf | yellow | Shelf picture, headline and measurements in the strip below |
| 12 | Launch and support | red | Headline, four dates, falling bricks |
| 13 | Prices | white | Table with a yellow margin column |
| 14 | Closing | yellow | Back view, order terms, address |

A six-slide deck: 1, 3, 4, 11, 13, 14. For a longer line, repeat 6 to 8 in turn.

## Copy

Write as a key account manager would for a retail buyer, who wants price, margin, shelf space, age, contents and delivery dates.

- Make one main claim, once, on the cover or the statement slide. The other pages prove it with facts.
- Use the headings a key account manager would use. A headline is a plain noun phrase or a claim with a fact in it. It has no full stop unless it is a full sentence.
- Do not write clipped pairs ("X. Y."), lists of three for rhythm, "not X but Y", life advice, or lines that treat the product as a person.
- Write body text in ordinary sentences of different lengths. Give the reason, the unit or the condition.
- Allow yourself one light line per deck at most, and none if in doubt.
- Taglines printed on the box belong to the product name ("Truck, always late"). Do not repeat them or play on them in the slides.

| Before | After |
|---|---|
| Four new sets for shops that like noise | Four new building sets from €17.99 and retail margins of 45 to 46% |
| Always late | Truck starter set |
| Holds on. Lets go. | Quality and safety |
| Off to the shops | Order by 15 January |

The main claim of the demo is the line on the cover. The bright pictures and the box taglines bring the fun, so the slides have no jokes of their own.

## Content Rules

- Every product page answers the same questions: from what age, how much is in it, what does it cost.
- Prices, piece counts, set numbers and dates must match on every slide and on the box in the pictures. Check them against the price table last.
- Margin = (retail − wholesale) ÷ retail, both without VAT. State that in the note. If the user has only prices with VAT, remove the VAT first.
- Be careful with safety. Name a standard, mark or test only if the user supplies proof. "Tested to the toy safety rules of each market" in the demo is a placeholder; confirm or remove it. The same goes for the tolerance and click figures.
- Call the product by its own name and a plain noun ("building bricks"). Do not name, compare with or imitate another toy brand, its logo, its box design or its slogans.
- Write dates with the month as a word ("1 Feb"), since buyers read 1/2 in two ways.
- Replace the wordmark, all figures, the order address and the notes. Remove "Demo content".

## Motion

When a slide becomes `.visible`, the headline drops 36px into place in 0.42 s with one small settle, and the facts follow 0.08 s apart. Pictures, tables and lists do not move. The animations use `backwards` fill and the resting CSS is the final state, so export, print and reduced motion need no script. Nothing loops.

## Numbers Must Agree

Buyers check. Before you hand over the deck, recompute every figure from the others: margin from wholesale and retail, box size from the model, boxes per shelf from box width, piece counts from the parts list. In the demo the bricks are 16 mm wide, so the T-Rex is about 27 cm long, fits a 28 cm box, four boxes fit a 1.2 m shelf, and the price per piece is that of large bricks. If you change one, check the rest.

## Do's and Don'ts

### Do

- Keep the same light, angle and scale across the line.
- Alternate loud and calm: after two or three saturated pages, show a cream or white one.

### Don't

- Don't set text on the product, its shadow or a busy part of the picture.
- Don't give two products the same colour, or a product the brand red or yellow.
- Don't tint pictures or lay a dark film over them to rescue text; move the text.
- Don't use rainbow lettering, tilted text, speech bubbles or comic fonts. The toys are playful; the typography is plain.

## CJK & International Content

The demo is entirely in English. A deck is written in one language: use this section only when the user's deck is in Chinese, Japanese or Korean, and then set every slide in it. Do not mix languages within a deck. Add this font link and this Latin-first stack, so figures and prices stay in Outfit:

```html
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@500;700;900&display=swap" rel="stylesheet">
```

```css
--sans: 'Outfit', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', 'Avenir Next', Arial, sans-serif;
```

| Role | Chinese setting |
|---|---|
| Headline | Noto Sans SC 900, 0.8× the Latin size, line height 1.1, tracking −0.02em at most |
| Small headline, name | 900, 0.85×, line height 1.15, tracking 0 |
| Figure | Outfit 800 unchanged; the unit below in Noto Sans SC 700, 28px |
| Lead, body | 700, 34 to 38px, line height 1.45, tracking 0 |
| Table | Names 700 at 40px, figures in Outfit |
| Note | 500, 24px, line height 1.6 |

- Set `<html lang="zh-CN">`. Only brand and product names stay in Latin.
- Headlines of four to six characters suit the poster pages: 「卡车入门套装」 at 180px on one line, 「火箭，三月一日上市」 on two.
- Reset the negative tracking: apply −0.045em to Latin and digits only.
- Full-width punctuation; no 「。」 after a headline. Write prices as `¥199` and ages as `6 岁以上`.
- Write the text in Chinese from the start, with the rules in "Copy".
- Japanese uses Noto Sans JP, Traditional Chinese Noto Sans TC, Korean Noto Sans KR in the same places. Outfit covers Latin only; for Greek or Cyrillic replace it with a similar face such as Manrope 800. German and Finnish headlines may need 80% of the size or one more line.

## Iteration Guide

1. List the products with number, age, content, prices and date. This table is slide 13; everything else quotes it.
2. Assign one colour to each product and look at the pictures side by side.
3. Write the main claim for the cover, then one selling argument per product, four words at most, then the brand pages.
4. Build the line-up and the price table first, then the poster pages with alternating arrangements.
5. Render every slide at 1920×1080. Look for text on products, weak contrast in the darker upper corners, uncovered picture edges and figures that do not match.

## Known Gaps

- There are no page numbers. If the meeting is by phone, add a 26px number at the bottom right in the text colour of the page.
- Charts are not part of the system. For sales figures use the giant figure or a plain table.
- Text that is part of a rendered box cannot be edited. New products need new box pictures.
