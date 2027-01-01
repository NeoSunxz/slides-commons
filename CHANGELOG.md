# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.7.1] - 2027-01-01

### Changed

- The gallery lists the newest templates first (same day: by name). Before, it went by source and then by slug, which put new templates at the end. Templates from the last 30 days carry a "New" badge.
- `added` (YYYY-MM-DD) in `template.json`, or as a default for a source in `sources.json`. Required in this repository's own collections; the scaffold fills in today's date.
- Home page: six of the sixteen picks are templates from v0.7.0.
- Gallery search box: a magnifier icon inside the field, a visible border and a larger size; the label that stood far to its left is now for screen readers only.
- Photo-like gallery thumbnails are stored with a 256-colour palette: all thumbnails together went from 11.2 to 8.0 MB.

### Fixed

- `nine-grid` and `snowline-handbook` had no gallery thumbnail (their screenshots are palette PNGs, which the downscaler did not read), so the gallery loaded the full-size pictures, about 1 MB each.

### Verification

- `npm run validate`: ok (62 templates, 4 sources).
- `npm test`: 1454 passed, 6 skipped, 9 failed, 14 did not run. Seven failures were tests that expected the old card layout; two were the convert kit's `check-template.mjs` rejecting the new `added` field. All were fixed, and the four affected spec files then passed in full (173). The whole suite was not run again locally; CI runs it on the release pull request.

## [0.7.0] - 2026-12-26

### Added

- Ten original templates in the Style Presets collection (now 26; 62 in the gallery). Each demo deck is in one language: English, or Chinese for `nine-grid`:
  - `crayon-club`: thick wax crayon on saturated paper, for campaign ideas, education and community events.
  - `chalk-talk`: a lecturer's blackboard with chalk diagrams, for teaching and explainers.
  - `snowline-handbook`: a photo-led brand handbook for a fictional snow-wear maker: full-bleed mountain pictures, condensed capitals and fabric close-ups.
  - `impact-report`: a calm, photo-led sustainability report with black and near-white pages and studio product shots.
  - `brick-by-brick`: cartoon toy bricks for children's programmes and light project stories. The models are lists of real modules, and a checker makes sure they could be built.
  - `toy-launch`: a toy company's new-product deck for retail buyers, with own 3D renders. The company is fictional.
  - `nine-grid`: a Sichuan hotpot brand book, demo deck in Chinese. The brand is fictional and its pictures are AI-generated.
  - `same-room`: options compared in one frame, shown as one flat in six interior styles. The studio is fictional and its pictures are AI-generated.
  - `yellow-line`: a factory introduction guided by the yellow line on the workshop floor. The company is fictional and its pictures are AI-generated.
  - `daylight-studio`: a clothing brand launch with bright studio portraits, very large light type and a lot of white. The brand is fictional and its pictures are AI-generated.
- Collection templates may ship photographs when each file is declared in `template.json` (`photos`) with title, author, source and an open license (CC0, public domain, or made for the template). Files stay separate from `template.html`, are limited in size, and the pack carries a generated `PHOTO-CREDITS.md`; the detail page lists the credits too. Packs of templates without photos are unchanged.
- AI-generated pictures are allowed in templates when declared (`ai: true` with the tool named). The template's page, its pack and the prompt say so; the pictures carry no visible label. The label is written into each file's metadata (`node scripts/ai-label.mjs <slug>`), and validation requires it.
- Fonts Architects Daughter, Cabin Sketch, Gochi Hand, IBM Plex Sans Condensed, Libre Caslon Display and Ma Shan Zheng (Fontsource, OFL).
- Agent skill `slides-commons-deck-to-pptx`: exports an HTML deck to a PowerPoint file and/or a vector PDF. Included in `slides-commons-skills.zip` (now six skills).
- `deck-export.mjs` (with `deck-export-page.mjs`, `deck-export-pptx.mjs`, `deck-export-pdf.mjs`): zero-dependency exporter. Three .pptx modes: editable (default; editable text, native tables and shapes, each photo a picture of its own), hybrid (one background picture per slide with editable text boxes and native tables on top), and image. Optional vector PDF.
  - Chromium is driven over CDP; Playwright is only used to locate a binary, otherwise a system Chrome or Edge.
  - Own deterministic OOXML/zip writer with a built-in package self-check.
  - Plain upright labels inside an inline SVG become editable text; rotated or covered ones stay in the picture and are reported.
  - Text is checked against the browser's innerText; lost text exits 1. The hybrid background is captured twice to detect ghost text.
  - Reduced-motion emulation with settling, reveal handling, native tables with merged cells, native bullets, notes slides, hyperlinks, a font naming rule and a separate East Asian font slot.
  - Exit codes 0-6, plus `--json`, `--keep-screens`, `--slides`, `--scale`, `--no-pptx` and `--force`.
  - Ships only in the new skill folder, not in `convert-kit.zip`.
- Tests: `deck-export.spec.mjs` (48) and `deck-export-fixtures.mjs`.

### Changed

- Very heavy gallery thumbnails (over 190 KB) are encoded with fewer tone levels, which saves 20-30%.
- CREDITS: only the twelve derived Style Presets templates are described as derivative works.
- Skills page lists six skills in a 3x2 grid (English and Chinese).
- README (English and Chinese): new "HTML deck to present or send" row and six skills.

### Fixed

- `wheel.spec.mjs`, flaky since v0.5.0 under load: the test waited for the renderer between the events of one gesture.

Found during review of the new exporter:

- Text silently lost on decks with JS entrance animations (guizang).
- An `a:buSzPct` schema violation.
- Lost gaps around separators.
- Forced reveal overriding an intentionally faded design.
- Scroll-snap decks capturing one slide twice.
- A leftover 12 s timer.
- Fonts named after the export machine's fallback.
- A Latin font placed in the East Asian slot.
- Letter-spacing placed on letters.
- Unclear exit codes for a sandbox failure or a missing library.
- `--json` not printing for option errors.
- A race that left ghost text in hybrid backgrounds (6 of 21 runs before the fix, 0 of 20 after; regression test added).
- Text under a `clip-path` that cuts nothing (a finished reveal) stayed in the picture; it is now editable text, or a native table. In the gallery this affected 6 templates: 2621 characters before, 3 after.
- Decoration lost or wrong in editable mode, found by drawing all 685 gallery slides back from the .pptx and comparing them with the browser: backgrounds painted outside the slide element, `::before`/`::after` outside their element's box, triangles drawn with borders, highlights that wrap, blur cut off at the edge, SVG drawings that paint outside their box, planes in perspective, column rules, and inset rings on table cells.
- Numbers that count up were exported before they reached their final value.
- Outlined text with a transparent fill was missing from the .pptx.
- Table cells whose label is a block came out in the wrong order; text in several columns and drop caps got a wrong line pitch; text after an inline mark at the start of a line lay under the mark.
- A test that compared the skills with the last commit and could only pass before v0.7.0 was committed (removed).

### Development

- `compose.dev.yml` and `docker/dev.mjs`: a container that rebuilds the site when a source file changes. A local `compose.yml` is now ignored by git.

### Verification

With the ten new templates:

- `npm run validate`: ok (62 templates).
- `npm test`: 1471 passed, 6 skipped, 1 failed: a Google Fonts request of `nine-grid` was aborted by the network. That test passed in 5 of 5 re-runs. Only documentation changed after that run.
- `deck-export.spec.mjs` also passes with the fonts of a stock Ubuntu CI machine (48 tests).
- All 62 templates exported in editable mode: 60 exit 0; the 2 others (guizang-editorial, stencil-tablet) report their own text that overflows the slide, as before.
- The maintainer opened exports made with an earlier build of the editable mode and accepted them; the fixes listed above came later and have not been opened in PowerPoint.

Before they were added:

- `npm run validate`: ok (52 templates).
- `npm test`: 1303 passed, 6 skipped (Docker, opt-in; the Poppler `--run` test, because Poppler is not installed here).
- 1 failure: `wheel.spec.mjs` terminal-green, a known flaky test unrelated to this change. It now fails on most full runs and is an open item.
- After the `clip-path` fix: full suite 1303 passed, 6 skipped, 1 failed (the removed self-expiring test; `wheel.spec.mjs` passed this time); then `deck-export`, `kits` and `skills-pages` specs 107 passed. All 52 templates re-exported: same exit codes, no lost text, all valid against the XSDs.
- All 52 gallery templates exported in hybrid mode with PDF: every slide exported. 50 exit 0; 2 exit 1 because their own text overflows the slide (guizang-editorial slide 3, stencil-tablet slide 6), which is a genuine report, not a tool bug. All 52 PDFs are vector.
- Validated against the ISO/IEC 29500 transitional XSDs (pml, dml-main) with lxml: all outputs valid; a negative control with an injected bogus element was caught.
- Read back with python-pptx: text, merged cells (4 in the acceptance table), native bullets, notes, alpha on faded elements (15%).
- Two fresh-agent acceptance runs given only the skills zip, a Chinese report deck and the raw-grid template. The second was clean: all 137 text-box areas in the backgrounds checked pixel by pixel, no residue. Exports took 6.7 s for 4 slides with PDF and 13 s for 10 slides.
- Not verified: Keynote and Google Slides, and nothing has run on Windows or macOS.

## [0.6.0] - 2026-12-15

### Added

- Agent skill `slides-commons-images-to-deck`: turns screenshots, exported images, phone photos of slides, or a PDF into a single-file HTML deck, with a transcript step and a visual check. Included in `slides-commons-skills.zip` (now five skills).
- `images-prep.mjs`: zero-dependency inventory of images and PDFs. Natural file-name sort with a warning for mixed naming styles; dimensions from headers including EXIF orientation; flags for photos, non-16:9 and low resolution; exact-duplicate detection; a `transcript.md` skeleton that never overwrites an existing one. For PDFs: page count, text-layer heuristic, Poppler lookup on PATH, and `--run` to call pdftoppm/pdftotext.
- `check-text.mjs`: checks every transcript string against the deck HTML, per slide, after normalising text (NFKC, CJK spacing, full-width punctuation, Latin-1 entities). A string on the wrong slide is a warning, or an error with `--strict-slides`; an empty transcript fails; `--json` output. Both tools also ship in `convert-kit.zip`.
- Tests: `images-to-deck.spec.mjs` (55).

### Changed

- Home page: a third entry, "Have a .pptx, screenshots or a PDF? Turn it into an editable HTML deck" (English and Chinese), linking to the Skills page.
- README (English and Chinese): lists all five skills and separates convert (design only, to a template) from pptx-to-deck and images-to-deck (content kept, to an editable deck).
- Skills page lists five skills in a 3-column grid; the Convert page points to images to deck (English and Chinese).
- Shared helpers `stageNavBullets` and `restyleModeBlock` factored out of the pptx-to-deck skill text; its output is byte-identical.

### Fixed

- 9 friction points found in the fresh-agent acceptance run: mixed-name order warning with `--keep-order` advice; camera-name photo heuristic; a photo of a 16:9 screen is rebuilt at 16:9; pixel-tool order with a browser-canvas fallback; overlay tip and Playwright harness for the visual check; CJK-font Latin glyph note; `[meta]`/`[skip]` roles; merge syntax; logo transcription rule; `<name>` definition.

### Verification

- `npm run validate`: ok (52 templates, 4 sources).
- `npm test`: 1257 passed, 6 skipped (Docker, opt-in; and the Poppler `--run` test, because Poppler is not installed here).
- 2 failures, both in `wheel.spec.mjs` (terminal-green and notebook-tabs mouse-wheel paging), a known flaky test unrelated to this change. Re-running the file: 56 passed, terminal-green failed again.
- Acceptance: a fresh agent, given only the skills zip and 4 images (3 PNG screenshots and a phone photo of slide 4: 4:3, perspective, glare, bezel, named IMG_4821.jpg) of a Chinese/English report, produced a 4-slide deck, using the printed page number to place the photo last. Checked independently against a ground-truth string list (not via check-text): all strings present; the table has 4 merged cells; the chart was rebuilt as SVG with exact labelled values; fonts load offline; screenshots match the sources.
- Not exercised: the Poppler `--run` path (Poppler not installed here).

## [0.5.0] - 2026-12-08

### Added

- Agent skill `slides-commons-pptx-to-deck`: turns the user's .pptx into a single-file HTML deck, keeping text, tables with merged cells, charts rebuilt from cached data, images, SmartArt text, speaker notes, footers and links. Included in `slides-commons-skills.zip` (now four skills).
- `pptx-extract.mjs --content`: writes `slides[].content` (blocks in reading order, with `z`), `slides[].footers`, chart extras (axis min/max/majorUnit, gapWidth, overlap, data label format/position), `linkColor`, `styleNote` and `content.md`. Output without the flag is unchanged.
- Tests: `pptx-content.spec.mjs` (41), `skills-pages.spec.mjs` (11), and a `buildContentPptx` fixture.
- CLAUDE.md: commands and architecture sections.

### Changed

- Skills page lists four skills in a 2x2 grid; the Convert page points to the new skill (English and Chinese).
- Shared embed-cjk timing wording in every prompt is now "a few seconds to a minute" (was "about a minute").
- CLAUDE.md upstream section corrected to three upstreams, including Guizang (AGPL-3.0).
- `docs/dev/progress.md`: deck to pptx decisions and research notes.

### Fixed

- 12 friction points found in the fresh-agent acceptance run of the new skill (instructions and extractor output).

### Verification

- `npm run validate`: ok (52 templates, 4 sources).
- `npm test`: 1203 passed, 5 skipped (Docker, opt-in); one flake (`wheel.spec.mjs` terminal-green) passed on two re-runs.
- Acceptance: a fresh agent, given only the skills zip and a 3-slide .pptx (Chinese text, merged table, chart, SmartArt, notes, footer, link) in an empty folder, produced a complete deck; text, table, chart values, SmartArt hierarchy, notes and footer were checked independently.

## [0.4.2] - 2026-11-23

### Added

- Convert kit: `spec/images.md` (how images are handled), logos kept by default, and a keep-photos option for converted templates.
- `@fontsource/inter-tight` and an Inter Tight entry in the convert kit's font map.
- Prompt: Latin display words in Chinese decks are marked so they keep their tracking.
- Tests for convert kit updates and Latin tracking in zh copies.

### Changed

- Removed `kits/convert/example/`.

### Fixed

- `check-template` fixes in the convert kit.
- Style presets (boardroom-quarterly, consulting-report, minimal-pitch, tech-blue-business): the CJK letter-spacing reset is now scoped so marked Latin runs keep their tracking.

### Verification

- Acceptance test: website screenshots converted to a template with photos kept.
- `npm test`: 1153 passed; the two failures (a font-map duplicate, a Fontshare network flake) were fixed or passed on re-run. 4 Docker tests are opt-in and skipped.

## [0.4.1] - 2026-11-20

### Added

- Credits page redesign: cards grouped by source, with its own `credits.css` / `credits.js`.
- Skills page: a single install card with an "Other agents" tab.
- With a site URL, the build hosts Latin font files under `fonts/latin/` (12 more Fontsource packages: Carlito, Arimo, Tinos, Cousine, Caladea, Gelasio, Open Sans, Nunito Sans, Libre Franklin, Anton, EB Garamond, Inconsolata; all OFL), and `embed-latin` fetches from the site first.
- Self-hosting guide rewritten (English and Chinese) and the private-source example README updated.
- `README.zh.md` (Chinese README) and `docs/dev/progress.md` (development log moved out of `CLAUDE.md`).

### Changed

- Source configuration moved to `sources/` (`sources/sources.json`, `sources/meta/guizang/`); the reference-only `upstream/html-ppt-skill` submodule is removed; `docker-compose.example.yml` is now `docker/compose.example.yml`; `.devcontainer` is removed.
- README rewritten to be short, in English and Chinese; `CLAUDE.md` slimmed down; `.claude/agents/` and `.claude/settings.json` are no longer tracked.
- Convert and Skills pages: steps row, thumbnail heights and hero rows aligned.
- Convert and Skills pages redesigned: visual hero, step flow, comparison cards, file tree with thumbnails, install tabs with copy buttons, collapsed details, and about a third of the old copy.
- The header follows the section colour on the kit pages (shared `header-theme.js`, also used by the home page); compact mobile header.
- Compact site footer: brand, disclaimer, authors with repo links and licence tags, and a Credits link; secondary links moved to the Credits page.
- Converted personal templates list the source's original font names first in the font stack, then the open replacement.

### Fixed

- Tests ignore the browser's aborted cross-document view transitions; the flaky file-mode test is stable.
- soft-editorial card showed a content slide; it now uses a rendered cover (cover overrides in `sources/meta/covers/`).

## [0.4.0] - 2026-11-19

### Added

- Private template sources (planned for v0.4.0): `--extra-sources` / `SC_EXTRA_SOURCES` / `sources.local.json`, `private: true` sources with an internal-use prompt line and `NOTICE.txt`, `--only-sources`, `--no-kits`, `nameZh` and per-source `i18n/zh.json`, `new-template --source-dir`, and the starter repo `examples/private-source/`.
- Self-hosting guide in English and Chinese (`docs/self-hosting.md`, `docs/self-hosting.zh.md`).
- Docker image (builds the gallery at start-up, serves it with nginx), `docker-compose.example.yml`, and a workflow that smoke-tests PR builds and publishes to GHCR on tags.
- Convert kit: `embed-latin.mjs`, richer extractor fields and font-map additions; design images (backgrounds, cover photos) are kept by default.
- Tests for private sources, embed-latin, kits guard, rich pptx and Docker (opt-in via `SC_DOCKER_TESTS=1`); `SC_NO_LOCAL_SOURCES` for the Playwright config.
- Convert kit and skills collection: pages `convert/` and `skills/` (EN and zh) with header links. `site/zip/convert-kit.zip` ships `pptx-extract.mjs`, `check-template.mjs`, spec, font map, deck prompts and `embed-cjk`; `site/zip/slides-commons-skills.zip` ships `slides-commons-deck`, `slides-commons-convert` and `slides-commons-cjk-fonts`. For personal reuse: turn your own PPT or images into a template locally, nothing is uploaded.
- Tests for the kits (`tests/kits.spec.mjs`, `tests/pptx-fixture.mjs`).
- Prompt: CJK span selector and flex-spacing pitfalls, CJK weights apply to CJK runs only, clearer section-number wording, note that Google Fonts failing offline is expected.
- `embed-cjk.mjs` reports shard counts per download source.

### Changed

- Pages workflow zip count includes kits and checks the new pages.

### Fixed

- Home: mobile chapters are at least one screen tall (`svh`).
- Style Presets / Consulting Report: no cross-template reference, own line-chart pattern, delta annotation gutter, CJK weights scoped to `.cjk`, Noto Serif SC 700 only, CJK labels at least 20px, cover omission rules, section ordinals, child span selectors, percentage-point style.

## [0.3.1] - 2026-11-19

### Fixed

- Arrows (↗ and ✓/✕) no longer render as emoji on iOS: card and button arrows are inline SVG (`arrowIcon()` in `src/pages.mjs`), the card-title arrow is a CSS mask, and ✓/✕ carry U+FE0E.

## [0.3.0] - 2026-11-19

### Added

- CJK font embedding: packs ship `fonts/embed-cjk.mjs` (zero-dependency Node script), `fonts/cjk-ranges.json` and `fonts/cjk-licenses/`. It embeds the Fontsource unicode-range shards a deck uses as base64 `@font-face` (site `fonts/cjk/` first, then jsDelivr), subsets with `pyftsubset` when available, verifies cmap coverage and keeps the Google link as fallback.
- When a site URL is set, the build hosts the CJK shards at `site/fonts/cjk/` (about 67MB); seven `@fontsource` CJK packages added as devDependencies.
- Tests for CJK embedding (`tests/cjk-embed.spec.mjs`).
- New home page and a separate gallery page (`gallery/`) with a license filter and 12 mood groups (`src/tags.json`; original tags remain searchable).
- GitHub icon in the header; footer lists every source with author and license plus a shortened disclaimer.
- Overlay sources (`scripts/overlay.mjs`, `sources-meta/`): Guizang PPT Skill by 歸藏 (AGPL-3.0, read-only submodule `upstream/guizang`) adds 2 templates, with AGPL notices on the card, detail page, prompt, pack README and credits.
- Reference-only submodule `upstream/html-ppt-skill` (lewislulu); no templates in the gallery.
- Tests for the home page, redesign, Guizang source and validation.

### Changed

- Prompt: new "Embed the CJK fonts" step, an explicit exception for `fonts/embed-cjk.mjs` to the "pack is data" rule, trimming the CJK link to the families and weights actually used, and a TC-face rule for Simplified Chinese decks (8 LXGW WenKai TC templates).
- Detail page rework: collapsible description, good-for/avoid-for cards, palette strip with hover values, typography specimen, screenshot click jumps to the preview, attribution card. Author label is now NeoSun.
- Prompt: balanced density option and a CJK line-wrap hint.
- Four business templates in Style Presets revised (design.md, template.html, screenshots).
- Chinese translations updated.

## [0.2.0] - 2026-11-17

### Added

- Style Presets collection (16 templates): 12 based on frontend-slides STYLE_PRESETS.md by Zara Zhang, and 4 original white-background business templates (consulting-report, boardroom-quarterly, minimal-pitch, tech-blue-business).
- Source filter in the gallery.
- `npm run screenshots` to generate template screenshots.
- `site/manifest.json` listing the built templates.
- Fontshare fonts are allowed for neon-cyber.
- Chinese translations for all new templates.
- Community collection for contributed templates, with per-template authors and license.
- `npm run new-template` scaffolds a new template.
- Strict checks for collection templates.
- CI guard job for pull requests.
- Issue and PR templates, and CONTRIBUTING.md (EN/中文).
- Latin web fonts are now self-hosted (Fontsource, SIL OFL 1.1): previews no longer need Google Fonts for Latin text.
- Each pack ships `fonts/` (woff2 files, `OFL.txt`, `fonts.css`).
- The prompt asks the agent to embed Latin fonts as base64 so decks work offline. CJK fonts still come from Google Fonts.

### Changed
- Gallery filter is now by author (Zara Zhang, slides-commons, contributors) instead of by source; the hash key is `author=`.
- On the published site the zip download is a small "Offline? Download the pack (.zip)" link under Copy prompt; prompts quote the label the page shows.
- Prompts give each template's concrete `--slide-bg` value from its design.md (41 of 50; the rest keep the generic rule).
- Swiss Modern cover: the lone red circle is replaced by a top-right quarter circle with a black square.

- Gallery cards have equal heights, two-line taglines and a one-line credit.
- Own templates are credited as "slides-commons".
- Detail pages wrap cleanly on narrow screens.
- Pages check counts templates from the manifest instead of a hard-coded number.
- The raw-grid prompt quotes its Noto Sans SC link for CJK text.
- The prompt quotes a CJK-only Google Fonts link.
- CJK family detection now covers ZCOOL, LXGW, Long Cang and similar families.
- The prompt asks the agent to list any legibility deviations from design.md.
- Prompt now drafts missing content itself instead of leaving placeholders, and lists every drafted item in the final reply.
- When design.md contradicts itself, the prompt tells the agent to follow the stricter rule.
- On the published site the usage steps are now "copy the prompt, paste it into your coding agent (it downloads the pack), answer its questions". Copy prompt is the primary button and the zip download is an offline fallback.
- The pack README lists font licenses per family (Yellowtail is Apache 2.0).
- Collection prompts include signature moves taken from design.md.
- The Chinese prompt names the Chinese download button.
- The CJK font-weight rule in the prompt now overrides design.md.
- QR codes and links are only used when the user supplied a real link.
- Section numbers must match page numbers.
- `--slide-bg` wording clarified: it is the canvas background, not the panel color.
- Unzip fallback order is now unzip, python, tar, Expand-Archive.

## [0.1.0] - 2026-11-12

First public release (milestones M1 to M3): a static gallery of 34 HTML slide templates, each with a live preview, a copy-ready prompt and a downloadable pack for your own coding agent.

### Added

- Gallery of all 34 templates from beautiful-html-templates, with search and filters, and attribution linking back to the upstream author and repository.
- English site at the root and Chinese site under `zh/`, with a language switch. Pages never mix languages. Template data has Chinese translations on the Chinese site.
- Detail page with a scaled preview next to a "Use this template" panel, Prev/Next and arrow-key paging, mouse-wheel capture, fullscreen, and open in new tab. Paging works for deck-stage, class-based and geometry-based decks through a postMessage bridge in a build-time preview copy; upstream files stay untouched. Previews also work when opened from `file://`.
- Copy-prompt buttons in English and Chinese, byte-identical to `PROMPT.md` / `PROMPT.zh.md` in the pack. Prompt rules were refined through simulated end-user runs (fresh agent, empty directory, only the zip and prompt), covering unzip fallbacks, headless environments, CJK fonts and line breaks, density, accent contrast and cross-platform open commands. Maintainer acceptance of M1 and M2 is complete.
- Per-template prompt exceptions for templates that need system fonts or a chart library CDN.
- Downloadable pack per template: `template.html`, `deck-stage.js` (when used), skill-edition `design.md`, `viewport-base.css`, `LICENSE-templates`, `LICENSE-skill`, `PROMPT.md`, `PROMPT.zh.md` and `README.md`. Zips are reproducible (fixed 1980-01-01 timestamps, or `SOURCE_DATE_EPOCH`).
- Optional `SC_SITE_URL` setting so prompts can auto-download the pack from the deployed site.
- `npm run validate`: metadata schema checks, slug de-duplication and attribution checks.
- Build options `--sources` / `--out` (and `SC_SOURCES` / `SC_OUT`), with a guard that refuses to clear an output directory lacking the `.slides-commons-build` marker.
- `scripts/serve.mjs` static server, bound to `127.0.0.1:4173` by default.
- GitHub Actions: CI on pull requests (`validate + test`) and a GitHub Pages deployment workflow, with all actions pinned to commit SHAs.
- Playwright test suite covering all 34 templates, gallery, packs, prompts, language trees, scaling, wheel, file:// mode, fixture builds and workflow checks.
- `LICENSE` (MIT), `CREDITS.md` and devcontainer for Codespaces.

### Changed

- Detail page keeps the original two-column layout (preview left, panel right).
- Chinese pages keep "coding agent" in English.

### Fixed

- `<deck-stage>` previews now inherit the template font.
- Preview no longer breaks when the site is opened by double-clicking (`file://`); directory links resolve to `index.html`.
- Test suite is deterministic: Google Fonts responses are cached and fixed waits were replaced by condition-based waits.

[Unreleased]: https://github.com/NeoSunxz/slides-commons/compare/v0.4.2...HEAD
[0.4.2]: https://github.com/NeoSunxz/slides-commons/compare/v0.4.1...v0.4.2
[0.4.1]: https://github.com/NeoSunxz/slides-commons/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/NeoSunxz/slides-commons/compare/v0.3.1...v0.4.0
[0.3.1]: https://github.com/NeoSunxz/slides-commons/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/NeoSunxz/slides-commons/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/NeoSunxz/slides-commons/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/NeoSunxz/slides-commons/releases/tag/v0.1.0
