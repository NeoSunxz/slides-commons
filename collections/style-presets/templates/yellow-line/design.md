---
version: alpha
name: Yellow Line
description: A factory and company introduction led by one device, the yellow safety line on a workshop floor. A 16px line runs across the bottom of every slide and on to the next one. When there is something to show it leaves its track, dips with the car body into the primer tank, becomes the visitor route on a plan, and finally joins the painted line in a photograph. Concrete-grey pages, near-black ink, condensed headlines and large plain figures. Original design by slides-commons.
source-note: "Original design by slides-commons (MIT). Not affiliated with any car maker."

colors:
  concrete: "#E9EAE8"
  ink: "#16191B"
  yellow: "#FFC400"
  steel: "#A5ABAB"
  steel-light: "#C9CCCA"
  slate: "#7D8587"

typography:
  cover: { fontFamily: IBM Plex Sans Condensed, fontSize: 184px, fontWeight: 600, lineHeight: 0.98, letterSpacing: "-0.025em" }
  title: { fontFamily: IBM Plex Sans Condensed, fontSize: 88px, fontWeight: 600, lineHeight: 1.08, letterSpacing: "-0.015em" }
  figure-giant: { fontFamily: IBM Plex Sans Condensed, fontSize: 210px, fontWeight: 600, lineHeight: 0.95, letterSpacing: "-0.03em" }
  figure: { fontFamily: IBM Plex Sans Condensed, fontSize: "64px to 128px", fontWeight: 600, lineHeight: 1.05, letterSpacing: "-0.02em" }
  subhead: { fontFamily: IBM Plex Sans Condensed, fontSize: 42px, fontWeight: 600, lineHeight: 1.2 }
  lead: { fontFamily: IBM Plex Sans, fontSize: 37px, fontWeight: 400, lineHeight: 1.43 }
  text: { fontFamily: IBM Plex Sans, fontSize: 32px, fontWeight: 400, lineHeight: 1.48 }
  small-text: { fontFamily: IBM Plex Sans, fontSize: 28px, fontWeight: 400, lineHeight: 1.42 }
  note: { fontFamily: IBM Plex Sans, fontSize: 24px, fontWeight: 400, lineHeight: 1.4 }

spacing:
  margin-x: 108px
  title-top: 96px
  picture-bottom: 900px
  line-y: 980px
  line-width: 16px
  footer-top: 1012px
  corner-radius: 0px

canvas:
  width: 1920px
  height: 1080px
---

# Yellow Line

> **Original design by slides-commons** (MIT). Not affiliated with, or endorsed by, any car maker. The demo deck describes Tarnwick Motors, an invented company; its plants, figures and address are fictional. **The demo pictures are AI-generated**, see Picture Strategy.

## Frontend Slides Fixed-Stage Policy

Generate every deck as a **fixed 1920×1080 stage** that scales uniformly to the browser viewport. It stays 16:9 on every screen, letterboxed where needed, and never reflows.

- Include the full contents of `viewport-base.css` in the `<style>` block. Visibility is controlled by `.active` / `.visible`, never by `display: none`. The first slide carries both classes in the HTML.
- Scale with one transform on `.deck-stage`: `f = min(innerWidth/1920, innerHeight/1080)`, then `translate(x, y) scale(f)`.
- All measurements here are px at 1920×1080. No `vw`, `vh`, `clamp()` or media queries inside slides.
- `viewport-base.css` caps `img` and `svg` at `max-width/max-height: 100%`. Reset both to `none` for positioned pictures and drawings.

`template.html` is the working reference: scaler, keys, wheel lock, click and swipe.

## Overview

Every factory has yellow lines on the floor. They tell visitors where to walk. Here one of them guides the audience through the deck, from the cover to the last page.

The rest is plain, like a good sign in a workshop: a large picture of a real place, one heading, a few figures that mean something. The tone is that of a plant manager who shows people around and knows the answers.

**Density: low to medium.** One picture and one fact per page is the normal case. Four figures or four steps is the maximum.

## Signature Moves

- **The line that never stops.** 16px thick, centred on y=980, from edge to edge, so it continues from one slide to the next. It starts at a round stop on the cover and ends at one on the last slide.
- **The line does something.** On three or four slides it leaves its track to explain: it dips into the primer tank, marks four stops, or draws the visitor route on a plan. It always enters and leaves at y=980.
- **The line meets the real one.** On the closing slide it runs into the photograph and joins the yellow line on the factory floor.
- **Yellow means "look here".** The line, one segment in a chart, one tag with figures. Everything else is concrete grey and ink.
- **Pictures hang from the top edge.** They end at y=900 and leave a strip for the line. Square corners, no captions unless needed.
- **Figures you can count.** Quality is shown as squares, one per fault. Time is shown as segments as long as the hours.

## Colors

| Token | Hex | Use |
|---|---|---|
| `concrete` | #E9EAE8 | Page background |
| `ink` | #16191B | Text, three dark pages |
| `yellow` | #FFC400 | The line, the highlighted part of a chart, one tag, card or half page |
| `steel`, `steel-light` | #A5ABAB, #C9CCCA | Other chart segments on concrete |
| `slate` | #7D8587 | Other bars on ink |

- Ink on concrete is 14.6:1, ink on yellow 11.1:1, white on ink 17.7:1, yellow on ink 11.1:1.
- **Never set yellow text on concrete.** It reaches only 1.3:1. On light pages yellow is a surface or a line, with ink on top.
- Large yellow areas on at most two or three slides: one tag, one card, one half page.
- To match a company, replace `yellow` with its colour only if that colour is strong enough to work as a thick line on both concrete and ink. Otherwise keep the yellow and put the company colour in the logo.

## Typography

```html
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;600&family=IBM+Plex+Sans+Condensed:wght@600&display=swap" rel="stylesheet">
```

| Role | Font | Size / line | Where |
|---|---|---|---|
| Cover | IBM Plex Sans Condensed 600 | 184 / 0.98 | Three short lines; 150 on the closing slide |
| Giant figure | IBM Plex Sans Condensed 600 | 210 / 0.95 | One per deck, on the yellow card |
| Figure | IBM Plex Sans Condensed 600 | 64–128 / 1.05 | Units at 0.42× the size, right behind the figure |
| Title | IBM Plex Sans Condensed 600 | 88 / 1.08 | One or two lines |
| Subhead | IBM Plex Sans Condensed 600 | 42 / 1.2 | Steps, shops, goals |
| Lead | IBM Plex Sans 400 | 37 / 1.43 | First paragraph |
| Text | IBM Plex Sans 400 | 32 / 1.48 | Paragraphs |
| Small text | IBM Plex Sans 400 | 28–30 / 1.42 | Below pictures and figures |
| Note | IBM Plex Sans 400 | 24 / 1.4 | Company name, page number, notes |

- Sentence case. No capitals-only headings.
- Titles start at x=104 so that their stems line up with text at x=108.

## Layout

- Side margins 108px. Titles start at top 96px. Company name and page number below the line, at top 1012px.
- Content ends at y=900. Between 900 and 960 only a short caption may stand.
- **Picture page**: the picture covers 860 to 1240px from one side edge, from top 0 to 900. Title and text on the other side.
- **Figure page**: a picture strip of 470px across the top, four figures below.
- **Full picture**: one slide only. The yellow card hangs from the top edge and covers the quiet part of the picture.
- Alternate the side of the picture. Put a dark page after two or three light ones.

## Components

**Line** (`.line`): one SVG over the whole slide with one `<path>`. Default: `M0 980H1920`. For a detour, keep the first and last points at y=980 and use right angles with straight segments; round the corners only where the thing itself is round, like a tank. Stops are circles, r 17, ink with a 10px yellow ring.

**Hours** (`.hours`): segments with `flex` equal to the value, the largest one yellow, labels below. The values must add up to the total in the title.

**Large figures** (`.figures`): value first, small unit behind it, what it counts below in one or two lines.

**Tag** (`.tag`): a yellow strip, 210px high, that sits on the lower left corner of a picture with three figures.

**Ruled rows** (`.rows`): on ink. A yellow figure or word left, a short explanation right.

**Card** (`.card`): 620×880px, from the top edge, giant figure, one heading, two short paragraphs.

**Make and buy** (`.make`, `.list`): two equal columns with the same number of rows, the left one on yellow.

**Fault squares** (`.squares`): one square of 40px per unit, five in a row, piled up from the bottom. Latest year yellow. Use it for counts below about 50.

**Plan** (`.plan`): white boxes with 3px outlines, name top left. A room that is closed to visitors is grey. The line is the route.

**Goals** (`.goals`): two bars per goal, today in slate and the target in yellow. When less is better, the target bar is shorter.

## Picture Strategy

**The pictures in this pack are AI-generated demo material.** They show plants, workers and machines that do not exist. A real company must replace them with photographs of its own sites. Generated workshops shown as if they were yours mislead customers and applicants.

**1. Use the user's own pictures first.** Ask for them or look in the folder you were given.

**2. Take ordinary photographs.** Workshop light, normal exposure, floors with tyre marks. Wet reflective ground, coloured light and one perfect object in the middle look like an advertisement.

**3. People at work.** One or two people doing one thing, not looking at the camera, with the correct protective equipment. Ask them for permission.

**4. One subject per picture.** A coil, a die, a hand with a part. Start small: the second slide shows a part that fits between two fingers.

**5. Look for the line.** A picture with a real floor marking makes the best closing slide. Move the end of the path until it meets the marking.

**6. Check for secrets and names.** Screens, badges, number plates, prototypes and other companies' logos must not be readable.

**7. Text and picture must agree.** The caption names what can be seen.

### Decks without pictures

| Picture layout | Without a picture |
|---|---|
| Cover | Title at 240px on concrete, the line below it |
| Picture page | Title and text left, one figure at 300px right |
| Picture strip with figures | Four figures at 150px in the middle of the page |
| Full picture with card | Yellow page with the giant figure at 420px |
| Four shops | Four columns with the step number at 160px in place of the picture |

The line, the charts and the plan need no pictures. Do not fill gaps with cog icons, drawn robots or stock photographs.

## Slide Archetypes

| # | Slide | Page | Composition |
|---|---|---|---|
| 1 | Cover | concrete | Title left, picture right, the line starts at a stop |
| 2 | Who we are | concrete | Small part in a hand left, two paragraphs right |
| 3 | Time | concrete | Segments as long as the hours |
| 4 | Key figures | concrete | Wide picture on top, four figures |
| 5 | Site one | concrete | Text left, picture right with a yellow tag |
| 6 | Site two | ink | Picture left, text and ruled rows right |
| 7 | The process | concrete | Four pictures, four stops on the line |
| 8 | One step in detail | concrete | Picture right, four sub-steps, the line dips |
| 9 | Pictures | concrete | One large and three small pictures |
| 10 | One figure | full photo | Yellow card on the left |
| 11 | Make and buy | yellow, concrete | Two lists of equal length |
| 12 | A second department | ink | Text and rows left, picture right |
| 13 | Quality | concrete | Fault squares left, picture right |
| 14 | The tour | concrete | Plan with the line as the route |
| 15 | Goals | ink | Three pairs of bars |
| 16 | Closing | concrete | Invitation left, the line meets the floor line right |

An eight-slide deck: 1, 2, 4, 7, 10, 13, 15, 16.

It also suits a bakery, a print shop, a warehouse, a port or a hospital tour. Ask what the line is there: a conveyor, a pipe, a railway track, a thread.

## Content Rules

- **Follow the order of the real process.** The deck walks through the plant; do not jump back.
- Headlines are plain headings or one complete sentence: "Plant One", "The four shops", "From steel coil to finished car in 20 hours".
- Every figure gets a unit and a meaning: "75 seconds between two finished cars at Plant One", not "75 s takt time". Explain or drop internal terms.
- Say something a visitor would repeat at home: a part between two fingers, a tank the whole body goes into, a reflection that bends at a dent.
- **Figures must follow from each other.** In the demo 240,000 and 160,000 cars make 400,000; the battery hall builds 400,000 packs, one for each car; the hours add up to 20. If one figure changes, redo the rest.
- Name the year and the scope of environmental figures, and only publish goals the company has really set.
- Say what is bought as well as what is made. It makes the rest believable.
- No "world-class", "cutting-edge", "state of the art", "passion for". No pairs of clever fragments.
- Replace the company name, sites, address and every figure, and remove the "Sample content" line on the last slide.
- One language per deck.

## Motion

The line draws itself from left to right in 0.7 s when a slide becomes `.visible`. Nothing else moves. The resting CSS is the final state, so print, export and reduced motion show the full line.

## Do's and Don'ts

### Do

- Check that the line leaves one slide and enters the next at y=980.
- Give each detour a reason that someone could explain in one sentence.
- Keep text at least 30px away from the line.

### Don't

- Don't put arrows, dashes or hazard stripes on the line.
- Don't use a second accent colour.
- Don't lay text on photographs. Use the card, the tag or the free side of the page.
- Don't make every slide a detour. Three or four are enough in sixteen.

## CJK & International Content

A deck uses one language throughout, chosen by the audience.

```html
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;700&display=swap" rel="stylesheet">
```

| Role | Chinese setting |
|---|---|
| Cover | Noto Sans SC 700, 150px, line height 1.15 |
| Title | Noto Sans SC 700, 76px, line height 1.25 |
| Figure | IBM Plex Sans Condensed 600 for digits, the Chinese unit in Noto Sans SC 700 at 0.36× the size |
| Subhead | Noto Sans SC 700, 38px |
| Text | Noto Sans SC 400, 30px, line height 1.7 |
| Note | Noto Sans SC 400, 24px |

- Set `<html lang="zh-CN">`. There is no condensed Chinese face in this set, so use fewer characters instead of squeezing: up to 8 per cover line, up to 12 per title line.
- Letter-spacing 0 for Chinese. No italic, no stretched or compressed glyphs.
- Write large numbers the Chinese way: 「40 万辆」 instead of 「400,000 辆」, with a space between digits and characters.
- Break headlines by phrase with `<br>`, and never leave one character alone on a line.
- Traditional Chinese uses Noto Sans TC, Japanese Noto Sans JP, Korean Noto Sans KR.

## Iteration Guide

1. Walk through the real process and list its stations in order. That is the outline.
2. Decide where the line leaves its track, and why.
3. Collect the pictures. Give the best one a full page and take the other layouts from the picture-free table.
4. Write the figures into a table first and check that they add up.
5. Render every slide at 1920×1080. Look at the joins of the line, text near it, and the page number on photographs.

## Known Gaps

- The detours are hand-written SVG paths. In a PowerPoint export they become shapes or a picture; the text stays editable.
- The fault squares are not suited to large numbers. Use the bars from the goals page.
- There is no layout for long tables. Put them in an appendix.
