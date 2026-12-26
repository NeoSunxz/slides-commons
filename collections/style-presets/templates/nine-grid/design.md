---
version: alpha
name: Nine Grid
description: A brand handbook and franchise deck built on one idea. The three-by-three grid is the divider in a Sichuan hotpot and also the practice grid for calligraphy, so it carries the contents page, the key numbers and the giant single characters. Everything else stays quiet, with one subject per page, heavy serif headlines, plenty of empty space, and flat pages in chilli red, oil black or rice paper. The copy is plain and specific, like a real restaurant ad. Original design by slides-commons.
source-note: "Original design by slides-commons (MIT). Not derived from another template and not affiliated with any restaurant."

colors:
  chilli: "#B5170F"
  oil: "#1A110E"
  paper: "#F4EADB"
  amber: "#E2952B"
  bran: "#6B5547"
  line-on-oil: "rgba(244,234,219,0.34)"
  line-on-red: "rgba(244,234,219,0.40)"

typography:
  brush-giant: { fontFamily: Ma Shan Zheng, fontSize: "820px to 860px", fontWeight: 400, lineHeight: 1 }
  brush-cell: { fontFamily: Ma Shan Zheng, fontSize: 176px, fontWeight: 400, lineHeight: 1 }
  statement: { fontFamily: Noto Serif SC, fontSize: 150px, fontWeight: 900, lineHeight: 1.26 }
  title: { fontFamily: Noto Serif SC, fontSize: 112px, fontWeight: 900, lineHeight: 1.26 }
  title-narrow: { fontFamily: Noto Serif SC, fontSize: "76px or 100px", fontWeight: 900, lineHeight: 1.3 }
  number: { fontFamily: Noto Serif SC, fontSize: "84px to 108px", fontWeight: 900, lineHeight: 1 }
  item: { fontFamily: Noto Serif SC, fontSize: "40px or 42px", fontWeight: 900, lineHeight: 1.4 }
  text: { fontFamily: Noto Sans SC, fontSize: 32px, fontWeight: 500, lineHeight: 1.75 }
  small-text: { fontFamily: Noto Sans SC, fontSize: 28px, fontWeight: 500, lineHeight: 1.5 }
  folio: { fontFamily: Noto Sans SC, fontSize: 24px, fontWeight: 500, lineHeight: 1.5 }

spacing:
  margin-x: 112px
  title-top: 76px
  text-bottom: 82px
  grid-top: 90px
  grid-size: 900px
  grid-line: 3px
  corner-radius: 0px

canvas:
  width: 1920px
  height: 1080px
---

# Nine Grid

> **Original design by slides-commons** (MIT). Not derived from another template and not affiliated with, or endorsed by, any restaurant. The demo deck describes 「九滚」, an invented Sichuan beef-tallow hotpot brand; its story, prices and figures are fictional. **The demo pictures are AI-generated**, see Picture Strategy.

## Frontend Slides Fixed-Stage Policy

Generate every deck as a **fixed 1920×1080 stage** that scales uniformly to the browser viewport. It stays 16:9 on every screen, letterboxed where needed, and never reflows.

- Include the full contents of `viewport-base.css` in the `<style>` block. Visibility is controlled by `.active` / `.visible`, never by `display: none`. The first slide carries both classes in the HTML.
- Scale with one transform on `.deck-stage`: `f = min(innerWidth/1920, innerHeight/1080)`, then `translate(x, y) scale(f)`.
- All measurements here are px at 1920×1080. No `vw`, `vh`, `clamp()` or media queries inside slides.
- `viewport-base.css` caps `img` at `max-width/max-height: 100%`. Reset both to `none` for positioned pictures.
- Links to slides carry `data-go="<slide number>"`, call `preventDefault()` and return before the click-to-advance handler runs.

`template.html` is the working reference: scaler, keys, wheel lock, click, swipe and links.

## Overview

A hotpot divider has nine cells, and so does the paper for practising characters. That coincidence is the only decoration. On the other pages there is a single picture or a single thought.

The voice matters as much as the look. It sounds like a restaurant that knows what it sells: what the dish is, where it comes from, when it arrived, how to eat it. One claim runs through the deck and every page gives it a reason.

**Density: low.** Most pages hold one headline of two short lines, one subject and two or three lines of text. Only the contents, the menu and the numbers page hold more.

## Signature Moves

- **The three-by-three grid as structure.** Square, 3px lines, equal cells, no gaps, no rounded corners. It holds nine entries, nine numbers or one giant character.
- **One giant brush character in the grid.** About 860px on a 900px grid, one per page, on red or oil black. It is the only place where a brush face appears at that size.
- **The centre cell is the hot one.** In a real pot the middle boils hardest, so on the contents and numbers pages the centre cell alone is filled with a contrasting colour.
- **One subject per page.** One pot, one chilli, one block of tallow, one plate per cell. The other half of the slide stays empty for the text.
- **Headlines that sell something.** One plain sentence or an ordinary heading in a very heavy serif, set in one or two lines, without a full stop.
- **Three flat page colours, one spark.** Chilli red, oil black and rice paper take turns. Amber appears on two or three small things in the whole deck.

## When to Use the Grid

Use it on about five slides in a deck of sixteen. If every page has cells, the device stops meaning anything.

| Use the grid for | Do not use it for |
|---|---|
| Contents with exactly nine entries (or six, as 3×2) | A list of four or seven: write a list |
| Nine comparable numbers | Two or three numbers: set them large on an empty page |
| One giant character that opens or closes the deck | Paragraphs, quotes, steps |
| Six dishes or products photographed the same way | Mixed pictures of people, food and rooms |

- Never leave cells empty, and never invent an entry to fill the ninth. Go to 3×2 or drop the grid.
- Do not subdivide cells, merge cells, tilt the grid or lay it over a photograph. The pot picture already contains one.

## Colors

| Token | Hex | Use |
|---|---|---|
| `chilli` | #B5170F | Full pages, the centre cell on oil, numbers on paper, one giant character on paper |
| `oil` | #1A110E | Dark pages, text on paper. A warm black, never `#000` |
| `paper` | #F4EADB | Light pages, all text on red and oil, the centre cell on red |
| `amber` | #E2952B | The colour of hot oil. The strongest step of a scale, step numerals. Two or three uses per deck, never a page colour |
| `bran` | #6B5547 | Secondary text on paper only |
| lines | paper at 34% on oil, 40% on red; oil on paper | Grid lines |

- Paper on chilli is 5.7:1 and paper on oil 15.6:1, so both carry small text. Do not set red text on oil: it is too dark to read.
- Page order: no two neighbouring full pages in the same flat colour, and never two red pages in a row. The demo runs dark, red, dark, paper, dark, paper, dark, red, paper, dark, red, dark, red, paper, dark.
- To match another brand, replace `chilli` with its main colour and keep oil and paper. Check that paper text on the new colour still reaches 4.5:1.

## Typography

```html
<link href="https://fonts.googleapis.com/css2?family=Ma+Shan+Zheng&family=Noto+Sans+SC:wght@500&family=Noto+Serif+SC:wght@900&display=swap" rel="stylesheet">
```

| Role | Font | Size / line | Where |
|---|---|---|---|
| Giant character | Ma Shan Zheng 400 | 820–860 / 1 | Alone, in the grid or on an empty page |
| Cell character | Ma Shan Zheng 400 | 176 / 1 | Contents cells |
| Statement | Noto Serif SC 900 | 150 / 1.26 | One page, five characters or fewer |
| Title | Noto Serif SC 900 | 112 / 1.26 | Most pages, two lines of up to seven characters |
| Narrow title | Noto Serif SC 900 | 76 or 100 / 1.3 | Beside a grid or a picture that leaves less room |
| Number | Noto Serif SC 900 | 84–108 / 1 | Units at about 0.37× the size, 6–10px after the figure |
| Item name | Noto Serif SC 900 | 40–42 / 1.4 | Dishes, steps of a scale, recipe rows |
| Text | Noto Sans SC 500 | 30–32 / 1.75 | Two to four short lines |
| Small text | Noto Sans SC 500 | 28 / 1.5 | Cell labels, remarks |
| Folio | Noto Sans SC 500 | 24 / 1.5 | Chapter label and page number |

- Body text is 28px or larger. Nothing is below 22px.
- **The brush face is for single characters only.** Never set a word, a headline or a sentence in it, and never add texture, splashes, shadows or outlines to it.
- Optical alignment: a headline in 112px starts at x=106 so that its strokes line up with text at x=112. Characters with a wide left side bearing (目, 口, 日) start at about x=96.
- A comma inside a one-line headline leaves a hole. Wrap it in `<span class="tight">`, which pulls the next character 0.42em closer.

## Layout

- Side margins 112px. Titles start at top 76px. Supporting text usually hangs at the bottom left, last line about 82px above the edge, so the middle of the page stays free.
- **Grid page**: 900×900 at top 90. Centred for the name, right-aligned to x=1808 beside a title, or left-aligned to x=112 beside text. The numbers page stretches it to 1100×900.
- **Picture page**: the picture is the whole slide. The subject sits in the right half, the title top left.
- **Menu page**: a 420px red column with the title, then six cells of 500×540 that run to the slide edges.
- No cards, rounded corners, shadows, icons, badges or ornamental rules.

## Components

**Grid** (`.grid`): `display: grid` with three equal rows and columns, a 3px outer border, and right and bottom borders on the children. Empty `<i>` elements make the cells behind a giant character.

**Giant character** (`.brush.giant`): a separate element over the grid with the same box, `line-height` equal to the box height and `text-align: center`. Check the optical centre; brush glyphs often need 5–15px of correction.

**Contents cell** (`.toc a`): the whole cell is a link. Character on top, label 28px bottom left, page number bottom right. `.hot` marks the centre cell.

**Folio** (`.folio`): chapter label and page number, top right, 24px. It links back to the contents. Leave it out on the cover, the name page, the contents, and on pages where a grid or picture runs into that corner.

**Recipe rows** (`.recipe`): a red percentage, the name in serif, one plain remark. Three rows, no lines between them. They must add up to 100.

**Heat scale** (`.heat`): the same character five times on one baseline, growing from 110px to 450px, with a name and a remark under each. Size is the scale, so there is no axis and no legend. Only the last step is amber. This is the one exception to one brush character per page.

**Dish cell** (`.menu > div`): picture 500×390, below it the name in 42px serif, a four- or five-character remark and the time as a large red number.

**Nine numbers** (`.nine`): label on top, number below. Each cell has one figure and one unit.

**Steps** (`.steps`): amber serif numerals, one line per step, four at most.

## Picture Strategy

**The pictures in this pack are AI-generated demo material.** They show food that nobody cooked and a room that does not exist. A real restaurant must replace them with photographs of its own food, its own rooms and its own products. Generated dishes shown as if they were yours mislead guests and partners.

**1. Use the user's own pictures first.** Ask for them or look in the folder you were given.

**2. One subject.** One plate, one ingredient, one pair of chopsticks. Clear the table before shooting: no phones, tissues, bottles, second plates or hands that do nothing. Crop a snapshot of a full table to one dish, or leave it out.

**3. Light from one side.** For dark pages use a dark table, one lamp or window from the side or slightly behind, and no flash. Oil and steam need light from behind to shine. For paper pages use warm white paper as a ground, soft light from the left and one natural shadow.

**4. Leave room.** Frame the subject in the right two thirds and keep the left third empty and out of focus. Text never lies on food. If there is no quiet area, let the picture fade into the page colour at the bottom and put the title there, as slide 7 does.

**5. Make a series look like a series.** The six dishes are the test. Same table, same plate, same angle (about 45 degrees), same light. In the cells:

- Scale each picture so that every plate has the same width (420px in a 500px cell; the bowl 370px), then centre the plate, not the picture.
- Apply one filter to all of them, here `sepia(.14) brightness(.98)`, to bring the backgrounds together.

**6. Hide the edges.** A picture narrower than the slide needs a page colour sampled from its edge, plus a gradient or mask of 200–300px. Slide 6 uses one flat sampled colour. Slide 11 uses a vertical gradient with seven sampled stops and a dark shade from the left.

**7. Shade lightly.** Use one gradient from the text side, 0.6–0.75 to 0, in a warm black. Text on a photograph needs 4.5:1; measure under the text. Never put a box behind it.

**8. Your name on the product.** On slide 15 the character on the pouch is real HTML text, rotated by −1.5° to follow the bag. With a photograph of your own packaging, delete that element.

### Decks without pictures

| Picture layout | Without a picture |
|---|---|
| Cover | Red page, one giant character in the grid, wordmark top left, title bottom left at 76px |
| Ingredient page | Oil page, 150px statement top left, two lines of text bottom left, nothing else |
| Full-bleed page | Red page with one sentence at 150px |
| Menu | Six cells with names at 76px and the times in red, on paper |
| Tripe page | The number alone: 「15 秒」 at 400px, one line below |
| Room | Seats, tables and floor area as three large numbers on an empty page |

Do not fill the gap with drawn food, icons, emoji, stock photographs or new generated pictures passed off as real ones.

### Clichés to leave out

Lanterns, opera masks, clouds, dragons, pandas, seals, gold gradients, torn paper, ink splashes, flames behind the text, chilli icons.

## Slide Archetypes

| # | Slide | Page | Composition |
|---|---|---|---|
| 1 | Cover | photo | Pot right, title bottom left, wordmark top left |
| 2 | The name | red | One giant character in the grid, two lines bottom right |
| 3 | Contents | oil | Nine linked cells right, title left |
| 4 | Where we come from | paper | Giant red character left without a grid, short story right |
| 5 | One ingredient | photo | 150px statement top left, chilli right |
| 6 | Recipe | paper | Title and three percentages left, tallow block right |
| 7 | Atmosphere | photo | Boiling broth fades into the page, one sentence below |
| 8 | Scale | red | Five growing characters on one baseline |
| 9 | Menu | red column, paper cells | Six dishes with cooking times |
| 10 | Hero dish | photo | Tripe on chopsticks, title and three lines left |
| 11 | How to eat it | red photo | Bowl right, title top left, text bottom left |
| 12 | The room | photo | Title over dark brick, seats bottom left |
| 13 | Where the shops are | paper | Title and one sentence left, ruled list of cities with large red counts right |
| 14 | Nine numbers | red | Grid right, title and disclaimer left |
| 15 | Supply and retail | photo, light | Pouch in the middle, title and text right |
| 16 | How to join | oil | Giant character in the grid left, four steps right |

A six-slide deck: 1, 2, 5, 9, 14, 16.

The style also suits a noodle shop, a tea house or a bakery. Keep the grid only if it has a reason there: a tray, a box, a shelf.

## Content Rules

### Copy

Write it the way restaurants really advertise. Before writing, collect ten real lines from the same trade (slogans, menus, wall signs, franchise brochures) and look at what they say, not only at how they sound.

- **One claim for the whole deck**, on the cover: category plus instruction or reason. The demo says 「吃牛油火锅，就来九滚」. The other pages prove it: the share of tallow, the chilli, fresh pots for every table, tripe that came in this morning.
- **A headline is one complete sentence or a plain heading.** 「鲜毛肚只卖当天的」, 「第一次来，建议点微辣」, 「标准门店」. Mix the two kinds.
- **Do not build headlines from two matching halves with a twist.** One such line can work; a deck of them reads as machine-written. The same goes for lists of three, "not X but Y", and personified food.
- **Put a checkable fact in it**: origin, time, share, number of tables. If a line would fit any other restaurant, cut it.
- **Tell guests what to do**: what to order first, how long to cook it, what to dip it in.
- **Answer the worry**: 「锅底一桌一换，不回收」 says more than any adjective.
- Vary sentence length. Read the headlines aloud in a row; if they share a rhythm, rewrite half of them.

| Before (reads as AI) | After |
|---|---|
| 「锅开了，就不讲客气。」 | 「吃牛油火锅，就来九滚」 |
| 「一块底料，没有秘密。」 | 「一块底料里六成是牛油」 |
| 「滚成这样，再动筷子。」 | 「锅底一桌一换，不回收」 |
| 「板凳硬，翻台快。」 | 「标准门店」, with area, tables and seats below |

- No marketing words: 赋能, 打造, 极致, 匠心, 臻选, 传承. In English: no "elevate", "curated", "authentic experience".
- Claims must be true for the real brand and allowed where it advertises: no "best" or "number one", and origin, freshness and "fresh every day" only if the kitchen can show it.
- **Check the food facts with the kitchen.** The demo follows common practice for Sichuan and Chongqing hotpot: tallow broth, erjingtiao chilli, Sichuan pepper from Hanyuan, a dip of sesame oil and garlic, tripe and duck intestine for about 15 seconds, thin beef for about 20 until it has fully changed colour, aorta for about 40, lotus root for about 3 minutes. Your own cuts and thicknesses may need other times, and raw meat needs to be cooked through.
- **Numbers for partners are claims.** Give the shop, the period and the basis. The demo carries 「示例数据，不构成收益承诺。」 next to them. Keep such a line for real figures too, in the wording your lawyer gives you, and follow the local rules for franchise offers.
- **Numbers must follow from each other.** Before you set a numbers page, recompute it: seats × area per seat, tables × turns × guests × spend × days, then margin, wages and rent, then payback. The demo model: 22 tables and 88 seats in a 180 m² dining room (about 2 m² per seat, because hotpot tables are large and staff carry boiling pots), 3 turns, 2.8 guests per table, 76 yuan each, so about 420,000 yuan a month; at 61% gross margin and roughly 16% net, 1.28 million yuan comes back in about 20 months. If one number changes, redo the rest. Mark invented figures as examples and never present payback as a promise.
- A number is the same everywhere. In the demo 22 tables and 75 days each appear on two pages.
- Replace the brand name, the story, the contact line and every demo figure, and remove 「示例内容」.

## Motion

One 0.6 s fade on the full-slide picture or the giant character when a slide becomes `.visible`. The resting CSS is the final state, so print, export and reduced motion need no script. No steam, no bubbles, nothing loops.

## Do's and Don'ts

### Do

- Leave a third or more of most pages empty, and let one thing be very large.
- Read every headline aloud. If nobody would say it, rewrite it.

### Don't

- Don't put two photographs on one page, except in the equal cells of the menu.
- Don't put text over food, or a grid over a photograph.
- Don't add cards, shadows, pills or icons to make a page look finished.

## CJK & International Content

**The demo is entirely in Chinese. A deck uses one language throughout**, chosen by the audience. If the user writes in English, write every slide in English, including the characters in the grid, the contents labels and the folio. Never keep Chinese characters as decoration in an English deck, and never add English subtitles to a Chinese one. Units, e-mail addresses and proper names are the only exceptions.

### Chinese decks

- Set `<html lang="zh-CN">`. Use the font link above. The stacks fall back to Songti, PingFang, Microsoft YaHei and Kaiti.
- Tracking 0 everywhere, except 0.12em on the two-character wordmark. Never italic, never a synthetic bold.
- Full-width punctuation: ，。：、「」. A space between Chinese and digits: 「22 张方桌」「500 克」. In large numbers the unit is a separate small element.
- Break lines by phrase with `<br>`. Never leave one character, or one character and a full stop, alone on a line.
- For the grid choose characters with a clear shape and an open middle: 滚、来、辣、约、鲜、火. Check that Ma Shan Zheng contains the character; it covers common simplified characters only.
- Write in Chinese from the start. 「烫到打卷就捞」 works because a waiter would say it. A translated slogan does not.
- Traditional Chinese uses Noto Serif TC and Noto Sans TC. Ma Shan Zheng has no full traditional set, so use Noto Serif TC 900 for the giant character. Japanese uses Noto Serif JP and Noto Sans JP, Korean Noto Serif KR and Noto Sans KR, with the giant character in the same serif.

### English and other Latin decks

The grid works the same way with **one large Latin letter, one figure or one very short word**.

```html
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,900&family=Inter:wght@500&display=swap" rel="stylesheet">
```

| Chinese role | Latin setting |
|---|---|
| Giant character | One capital or lowercase letter in Fraunces 900, about 900px, or a word of three to four letters at 380px across the middle row |
| Cell character | A single letter or the page number, 150px |
| Title | Fraunces 900, 108px, line height 1.05, tracking −0.02em, sentence case |
| Statement | 140px, line height 1.0, tracking −0.025em |
| Number | Fraunces 900, lining figures |
| Text | Inter 500, 30px, line height 1.45 |

- **No fake-Chinese fonts**: nothing with brush-stroke or "chop suey" lettering, no Latin letters built from strokes.
- Nine contents entries need nine short labels of one or two words: Origin, Pot, Heat, Menu, Dip, Room, Numbers, Supply, Join.
- The heat scale can repeat one word, "hot", from 50px to 200px on the same baseline.
- Write new lines instead of translating, by the same copy rules: "Tripe delivered this morning", "New here? Order it mild".

## Iteration Guide

1. Decide the one claim, then write the headlines, one per slide, and read them in a row. They should tell the story without the text and should not share one rhythm.
2. List the pictures you really have. Give each a page of its own and take the other layouts from the picture-free table.
3. Decide which pages show the grid. Stop at about five.
4. Set the page colours in sequence and check that red never touches red.
5. Render every slide at 1920×1080. Look for text over food, visible picture edges, plates of different sizes and single characters at the start of a line.

## Known Gaps

- CSS filters and the edge mask on the dip picture may be flattened into the picture when a slide is exported to PowerPoint. The text stays editable.
- Chinese web fonts are large. For a talk without a network, embed them first or install the three families; otherwise the giant characters fall back to a system Kaiti.
- There is no chart layout. Put financial tables in an appendix.
