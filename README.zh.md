[English](README.md) | 中文

# slides-commons

**挑一个设计，复制提示词，让 coding agent 替你做幻灯片。**

50 多个开放的 HTML 幻灯片模板，可用于 Claude Code、Codex、Cursor 等 coding agent。最后得到一个 HTML 文件：能继续修改，用浏览器就能放映，断网也能打开。

**[打开画廊 →](https://neosunxz.github.io/slides-commons/zh/)**

<table>
  <tr>
    <td width="33%"><a href="https://neosunxz.github.io/slides-commons/zh/t/peoples-platform/"><img src="https://neosunxz.github.io/slides-commons/assets/screenshots/thumbs/peoples-platform-1.png" alt="People's Platform (Block & Bold)"></a></td>
    <td width="33%"><a href="https://neosunxz.github.io/slides-commons/zh/t/neo-grid-bold/"><img src="https://neosunxz.github.io/slides-commons/assets/screenshots/thumbs/neo-grid-bold-1.png" alt="Neo-Grid Bold"></a></td>
    <td width="33%"><a href="https://neosunxz.github.io/slides-commons/zh/t/biennale-yellow/"><img src="https://neosunxz.github.io/slides-commons/assets/screenshots/thumbs/biennale-yellow-1.png" alt="Biennale Yellow"></a></td>
  </tr>
  <tr>
    <td width="33%"><a href="https://neosunxz.github.io/slides-commons/zh/t/consulting-report/"><img src="https://neosunxz.github.io/slides-commons/assets/screenshots/thumbs/consulting-report-1.png" alt="Consulting Report"></a></td>
    <td width="33%"><a href="https://neosunxz.github.io/slides-commons/zh/t/guizang-swiss/"><img src="https://neosunxz.github.io/slides-commons/assets/screenshots/thumbs/guizang-swiss-1.png" alt="Swiss International Style"></a></td>
    <td width="33%"><a href="https://neosunxz.github.io/slides-commons/zh/t/swiss-modern/"><img src="https://neosunxz.github.io/slides-commons/assets/screenshots/thumbs/swiss-modern-1.png" alt="Swiss Modern"></a></td>
  </tr>
  <tr>
    <td width="33%"><a href="https://neosunxz.github.io/slides-commons/zh/t/editorial-tri-tone/"><img src="https://neosunxz.github.io/slides-commons/assets/screenshots/thumbs/editorial-tri-tone-1.png" alt="Editorial Tri-Tone"></a></td>
    <td width="33%"><a href="https://neosunxz.github.io/slides-commons/zh/t/sakura-chroma/"><img src="https://neosunxz.github.io/slides-commons/assets/screenshots/thumbs/sakura-chroma-1.png" alt="Sakura Chroma"></a></td>
    <td width="33%"><a href="https://neosunxz.github.io/slides-commons/zh/t/terminal-green/"><img src="https://neosunxz.github.io/slides-commons/assets/screenshots/thumbs/terminal-green-1.png" alt="Terminal Green"></a></td>
  </tr>
</table>

<sub>点击封面可以逐页预览。设计来自 Zara Zhang、歸藏和 NeoSun，见[致谢](#致谢)。</sub>

## 做第一份幻灯片

1. **挑模板：** 在[画廊](https://neosunxz.github.io/slides-commons/zh/gallery/)里选一个喜欢的。
2. **复制提示词：** 粘贴给你的 coding agent，最好在一个空文件夹里进行。agent 会自己下载模板。
3. **回答几个问题：** 说说你要讲什么，agent 写好幻灯片后会在浏览器里打开。

不用安装，也不用注册。

## 已经有幻灯片了？

装上技能，告诉 agent 你手上有什么：

| 你有 | 你会得到 | 技能 |
|---|---|---|
| 一个主题或一些笔记 | 按模板设计的新幻灯片 | `deck` |
| 一份 `.pptx` | 同样的内容，变成可编辑的 HTML：文字、表格、图表、演讲者备注都在 | `pptx-to-deck` |
| 截图、翻拍的照片或 PDF | 同样的幻灯片，重建成可编辑的 HTML | `images-to-deck` |
| 一份很喜欢的幻灯片设计 | 可以反复使用的模板 | `convert` |
| 一份 HTML 幻灯片，要用 PowerPoint 放或发给别人 | 同事能直接改字的 PowerPoint 文件，以及一份 PDF | `deck-to-pptx` |
| 一份中文或日文幻灯片 | 嵌入字体，断网时也能正常显示 | `cjk-fonts` |

把这段话粘贴给 agent，六个技能一次装好：

```text
帮我安装 slides-commons 技能：下载 https://neosunxz.github.io/slides-commons/zip/slides-commons-skills.zip，
解压后把里面的 slides-commons-* 文件夹复制到我的技能文件夹（Claude Code 是 ~/.claude/skills/）。
只复制文件，不要运行任何内容；覆盖同名文件夹前先问我。
```

然后直接说：「把 report.pptx 转成 HTML 幻灯片」。转换在你自己的电脑上进行，技能会要求 agent 不把你的文件上传到任何转换服务或网站。其他安装方式见[技能页](https://neosunxz.github.io/slides-commons/zh/skills/)。

## 为什么用 HTML 做幻灯片？

- **agent 擅长写。** HTML 就是文本，agent 能写、能检查，你想改哪一句，它就改哪一句。
- **只有一个文件。** 可以直接发给别人、拷进 U 盘，或放到任何网站上。字体可以嵌入，断网也能用。
- **在哪里看都一样。** 每页都是固定的 1920×1080 画布，按屏幕等比缩放。
- **不只是换个配色。** 每个模板都有一份 `design.md`，写明字体、颜色、版式和规则，新增的页面也能保持同一风格。

## 自己部署

可以在内网运行整个画廊，也可以加入公司自己的私有模板：

```sh
docker run -d -p 8080:80 -e SC_SITE_URL=http://localhost:8080/ ghcr.io/neosunxz/slides-commons:latest
```

私有模板和其他部署方式见 [docs/self-hosting.zh.md](docs/self-hosting.zh.md)。

## 参与贡献

做了新模板，或者发现哪个提示词不好用？见 [CONTRIBUTING.md](CONTRIBUTING.md#贡献指南)。

<details>
<summary>在本地运行网站（需要 Node.js 22 或更高版本）</summary>

```sh
git clone --recurse-submodules https://github.com/NeoSunxz/slides-commons.git
cd slides-commons
npm ci
npm run build      # 构建站点到 site/
npm run serve      # http://localhost:4173/
npm test           # 先运行 `npx playwright install chromium`
```

</details>

## 致谢

模板来自以下作者：

- **Zara Zhang**：[beautiful-html-templates](https://github.com/zarazhangrui/beautiful-html-templates) 和 [frontend-slides](https://github.com/zarazhangrui/frontend-slides)（MIT）
- **歸藏 Guizang**：[guizang-ppt-skill](https://github.com/op7418/guizang-ppt-skill)（AGPL-3.0）
- **NeoSun**：风格预设（MIT）

slides-commons 是独立项目，不是上述任何作者的官方项目。完整名单见 [CREDITS.md](CREDITS.md)。

## 许可

站点代码：[MIT](LICENSE)。模板和字体沿用各自的许可。
