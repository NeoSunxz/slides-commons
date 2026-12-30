English | [中文](README.zh.md)

# slides-commons

**Pick a slide design. Copy its prompt. Your coding agent builds the deck.**

50+ open HTML slide templates for Claude Code, Codex, Cursor and other coding agents. You get one HTML file that you can edit, present in any browser and open offline.

**[Browse the gallery →](https://neosunxz.github.io/slides-commons/)**

<table>
  <tr>
    <td width="33%"><a href="https://neosunxz.github.io/slides-commons/t/peoples-platform/"><img src="https://neosunxz.github.io/slides-commons/assets/screenshots/thumbs/peoples-platform-1.png" alt="People's Platform (Block & Bold)"></a></td>
    <td width="33%"><a href="https://neosunxz.github.io/slides-commons/t/neo-grid-bold/"><img src="https://neosunxz.github.io/slides-commons/assets/screenshots/thumbs/neo-grid-bold-1.png" alt="Neo-Grid Bold"></a></td>
    <td width="33%"><a href="https://neosunxz.github.io/slides-commons/t/biennale-yellow/"><img src="https://neosunxz.github.io/slides-commons/assets/screenshots/thumbs/biennale-yellow-1.png" alt="Biennale Yellow"></a></td>
  </tr>
  <tr>
    <td width="33%"><a href="https://neosunxz.github.io/slides-commons/t/consulting-report/"><img src="https://neosunxz.github.io/slides-commons/assets/screenshots/thumbs/consulting-report-1.png" alt="Consulting Report"></a></td>
    <td width="33%"><a href="https://neosunxz.github.io/slides-commons/t/guizang-swiss/"><img src="https://neosunxz.github.io/slides-commons/assets/screenshots/thumbs/guizang-swiss-1.png" alt="Swiss International Style"></a></td>
    <td width="33%"><a href="https://neosunxz.github.io/slides-commons/t/swiss-modern/"><img src="https://neosunxz.github.io/slides-commons/assets/screenshots/thumbs/swiss-modern-1.png" alt="Swiss Modern"></a></td>
  </tr>
  <tr>
    <td width="33%"><a href="https://neosunxz.github.io/slides-commons/t/editorial-tri-tone/"><img src="https://neosunxz.github.io/slides-commons/assets/screenshots/thumbs/editorial-tri-tone-1.png" alt="Editorial Tri-Tone"></a></td>
    <td width="33%"><a href="https://neosunxz.github.io/slides-commons/t/sakura-chroma/"><img src="https://neosunxz.github.io/slides-commons/assets/screenshots/thumbs/sakura-chroma-1.png" alt="Sakura Chroma"></a></td>
    <td width="33%"><a href="https://neosunxz.github.io/slides-commons/t/terminal-green/"><img src="https://neosunxz.github.io/slides-commons/assets/screenshots/thumbs/terminal-green-1.png" alt="Terminal Green"></a></td>
  </tr>
</table>

<sub>Click a cover to flip through the slides. Designs by Zara Zhang, Guizang and NeoSun, see [Credits](#credits).</sub>

## Make your first deck

1. **Pick** a template in the [gallery](https://neosunxz.github.io/slides-commons/gallery/).
2. **Copy** its prompt and paste it into your coding agent, ideally in an empty folder. The agent downloads the template by itself.
3. **Answer** a few questions about your talk. The agent writes the slides and opens them in your browser.

Nothing to install, no account.

## Already have slides?

Install the skills and tell your agent what you have:

| You have | You get | Skill |
|---|---|---|
| A topic or notes | A new deck in a template's design | `deck` |
| A `.pptx` | The same slides as editable HTML: text, tables, charts and speaker notes | `pptx-to-deck` |
| Screenshots, photos of slides or a PDF | The same slides, rebuilt as editable HTML | `images-to-deck` |
| A deck whose look you love | A template you can reuse for other talks | `convert` |
| An HTML deck to present or send | A PowerPoint file your colleagues can edit, and a PDF | `deck-to-pptx` |
| A Chinese or Japanese deck | Its fonts embedded, so it looks right offline | `cjk-fonts` |

To install all six, paste this into your agent:

```text
Install the slides-commons skills for me: download https://neosunxz.github.io/slides-commons/zip/slides-commons-skills.zip,
unzip it, and copy the slides-commons-* folders into my skills folder (~/.claude/skills/ for Claude Code).
Only copy the files, don't run anything, and ask me before overwriting a folder.
```

Then just ask: *"Turn report.pptx into an HTML deck."* Conversion runs on your machine, and the skills tell your agent not to upload your files to any converter or website. Other ways to install are on the [Skills page](https://neosunxz.github.io/slides-commons/skills/).

## Why HTML slides?

- **Agents are good at it.** HTML is text, so your agent can write it, check it and change one line when you ask.
- **One file.** Send it, put it on a USB stick or host it anywhere. Fonts can be embedded for offline use.
- **Looks the same everywhere.** Every slide is a fixed 1920×1080 canvas, scaled to fit the screen.
- **A design, not just a theme.** Every template has a `design.md` with its fonts, colors, layouts and rules, so new slides still match.

## Host it yourself

Run the whole gallery on your own network, and add your company's private templates if you like:

```sh
docker run -d -p 8080:80 -e SC_SITE_URL=http://localhost:8080/ ghcr.io/neosunxz/slides-commons:latest
```

Private templates and other setups: [docs/self-hosting.md](docs/self-hosting.md).

## Contribute

Made a template, or found a prompt that went wrong? See [CONTRIBUTING.md](CONTRIBUTING.md).

<details>
<summary>Run the site locally (Node.js 22+)</summary>

```sh
git clone --recurse-submodules https://github.com/NeoSunxz/slides-commons.git
cd slides-commons
npm ci
npm run build      # build the site into site/
npm run serve      # http://localhost:4173/
npm test           # run `npx playwright install chromium` first
```

</details>

## Credits

The templates are the work of:

- **Zara Zhang**: [beautiful-html-templates](https://github.com/zarazhangrui/beautiful-html-templates) and [frontend-slides](https://github.com/zarazhangrui/frontend-slides) (MIT)
- **Guizang 歸藏**: [guizang-ppt-skill](https://github.com/op7418/guizang-ppt-skill) (AGPL-3.0)
- **NeoSun**: style presets (MIT)

slides-commons is an independent project, not an official project of any of them. Full list: [CREDITS.md](CREDITS.md).

## License

Site code: [MIT](LICENSE). Templates and fonts keep their own licenses.
