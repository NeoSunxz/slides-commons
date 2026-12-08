# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# slides-commons

open HTML slide templates with prompts, for coding agents ／ 开放的 HTML 幻灯片模板库。

公开、开源的静态网站：HTML 幻灯片模板画廊。访客可在线预览、复制提示词、下载素材包（zip），回到本地交给自己的 coding agent 完成幻灯片。
**提示词好不好用、zip 能否直接跑通，优先级高于画廊视觉效果。**

命名：仓库名、网站标题、package 名统一写作 `slides-commons`。不得用 `frontend-slides`、`beautiful-html-templates` 或其变体指代本项目。

---

## 维护者决定（M0 已确认）

| 项 | 决定 |
|---|---|
| 网站语言 | 英文默认 + 中文，用语言切换（英文在根目录，中文在 `zh/`），**同一页面不混用中英文**。上游模板数据的中文译文是固定、可审阅的数据文件 `src/i18n/zh.json`（非运行时机翻），中文页显示译文并注明「以下介绍由本站翻译，以英文原文为准」；缺译文回退英文并警告；`src/i18n/zh.sources.json` 记录英文原文哈希，上游改动后提示译文过期（`npm run i18n:sync` 在确认译文已对应后更新基线）；`design.md` 保持英文。提示词按页面语言复制，zip 内同时带 PROMPT.md 与 PROMPT.zh.md |
| 详情页布局 | 预览保持原尺寸（左预览 + 右侧"Use this template"面板），不要占满全宽；保留"新标签页打开"和"全屏"按钮 |
| 开发平台 | 在 Linux 上开发；所有脚本、命令、产物必须跨平台可用（Linux / macOS / Windows PowerShell）。构建脚本用 Node（`.mjs`），不写 bash-only 或 PowerShell-only 脚本，路径一律用 `path` 模块拼接 |
| 访客环境 | zip 和提示词必须在三大平台都能用：提示词里"打开浏览器"不写死 `open`（macOS），按平台给出 `open` / `xdg-open` / `start` |
| 提示词方案 | "按 design.md 重新生成单文件固定画布"方案（见下文） |
| M1 模板 | `neo-grid-bold` |
| 上游 submodule 指向 | 直接指向原作者仓库（HTTPS，shallow）。以后要换 fork：`git submodule set-url upstream/<name> <fork-url>` |

---

## 上游来源与署名（不得违反）

上游（`upstream/` 下的只读 git submodule，浅克隆）：
- `upstream/templates` ← zarazhangrui/beautiful-html-templates（MIT，版权 2026 Zara Zhang）
- `upstream/skill` ← zarazhangrui/frontend-slides（agent skill，MIT，版权 2025 Zara Zhang；`viewport-base.css` 被所有素材包复用）
- `upstream/guizang` ← op7418/guizang-ppt-skill（歸藏，**AGPL-3.0**；卡片、详情页、PROMPT 顶部、zip README、致谢页都要带 AGPL 提示）

规则：
- `upstream/` 只读，禁止修改其中任何文件
- 每个下载的 zip 必须包含该模板来源的 LICENSE；用到 frontend-slides 文件（如 `viewport-base.css`）的包另带 `LICENSE-skill`；`derivedFrom` 改编的模板另带 `LICENSE-original-<slug>`
- 网站页脚和每个模板详情页必须注明作者，并链接回原仓库的对应目录
- 根目录维护 `CREDITS.md`，列出所有上游仓库、作者、协议
- 网站文案不得暗示本项目是原作者的官方项目

## 技术约束

- 纯静态站点，无框架，无后端
- 构建脚本用 Node，尽量单文件，读取数据后生成 `site/`
- `site/` 是构建产物，已加入 `.gitignore`，不提交
- 截图等二进制文件直接引用 submodule 里的，不复制进本仓库 git 历史
- 部署到 GitHub Pages，由 GitHub Actions 发布
- 跨平台：见"维护者决定"

## 常用命令

需要 Node ≥ 22；克隆时带 `--recurse-submodules`（已克隆则 `git submodule update --init`）。

```sh
npm ci
npx playwright install chromium        # 测试前装一次（全新 Linux 加 --with-deps）
npm run build                          # → site/（每次整体重建）
npm run serve                          # http://localhost:4173/ （PORT / HOST 可改）
npm run validate                       # 与构建前相同的全部校验，问题一次列全
npm test                               # Playwright 全套（1000+ 用例，数分钟）
npx playwright test -c tests tests/zip.spec.mjs          # 单个文件
npx playwright test -c tests tests/zip.spec.mjs -g "名称" # 单个用例
npm run screenshots -- --only <slug>   # 重新生成仓库内集合模板的 3 张截图（改 template.html 后必做）
npm run new-template -- <slug> [--collection X]          # 脚手架，TODO 未清完 validate 会失败
npm run i18n:sync                      # 确认 zh.json 译文后更新英文原文哈希基线
```

- `npm test` 的 `build` 项目会先从干净状态重建 `site/`，再由 webServer 在 4199 端口（`TEST_PORT`）提供；测试强制 `SC_NO_LOCAL_SOURCES=1`，本地 `sources.local.json` 不影响测试。
- `/tmp` 是小 tmpfs 时测试会 ENOSPC：`TMPDIR=$HOME/.cache/sc-tmp npm test`。
- Docker 相关测试默认跳过，需 `SC_DOCKER_TESTS=1`。
- 构建选项（CLI 优先于环境变量，完整说明在 `scripts/build.mjs` 文件头）：`--sources`/`SC_SOURCES`、`--out`/`SC_OUT`、`--site-url`/`SC_SITE_URL`（设置后提示词让 agent 自己下载 `<url>zip/<slug>.zip`，并托管 CJK 字体分片；不设则产物不变）、`--extra-sources`/`SC_EXTRA_SOURCES`（私有来源）、`--only-sources`、`--no-kits`、`--i18n-dir`。
- 构建必须无告警：测试断言 build 的 stderr 不含 warning/error。

## 架构

数据驱动的单向管线：`sources/sources.json` → `scripts/build.mjs` → `site/`。代码里不得写死来源、作者或 slug；新增来源应只改数据。

- **来源（sources.json）**：四个来源，三种形态
  - `zarazhangrui`：标准布局 `templates/<slug>/{template.json,template.html,design.md}` + `screenshots/`；`companion` 指向 `upstream/skill`，取其带 fixed-stage 规则的 `design.md` 覆盖版、`preview.md` 风格卡和 `viewport-base.css`
  - `guizang`：**overlay 来源**——上游结构不同，元数据、截图、演示页放在本仓库 `sources/meta/guizang/`，由 `scripts/overlay.mjs` 映射到上游文件，只改预览副本
  - `style-presets`、`community`：仓库内集合（`collections/*`，`collection: true`），走 `scripts/collection-checks.mjs` 严格校验（协议、作者链接、design.md 必要章节、无位图、3 张 1920×1080 截图、体积上限）；`community` 每模板自带协议（`perTemplateLicense`）
  - 构建时向每个模板注入 `source`/`license`/`authors`，按 `src/schema/template.schema.json` 校验，并跨所有来源检查 slug 唯一
- **构建产物**：英文页在根、中文页在 `zh/`，共享资源只放一份；所有链接相对路径（要能在 Pages 子路径和 `file://` 下工作）。`t/<slug>/` 详情页、`gallery/`、`preview/<slug>/` 预览副本、`zip/<slug>.zip` 素材包、`convert/`、`skills/`、`manifest.json`（Pages 部署自检对照它）。zip 可复现（`SOURCE_DATE_EPOCH`）；`--out` 只删除带 `.slides-commons-build` 标记的目录。
- **分工**：`scripts/` 是 Node 侧逻辑（`build.mjs` 主体与 `loadAndCheck()`，`validate.mjs` 只是调用它；`fonts.mjs` 字体解析与 Fontsource 自托管；`i18n.mjs`；`kits.mjs`；`png-thumb.mjs` 缩略图，缓存在 `node_modules/.cache/slides-commons`）。`src/` 是纯函数生成文本与浏览器端资源：`pages.mjs`（页面 HTML，UI 字符串在 `STRINGS[lang]`）、`prompt.mjs`（提示词与 zip README，网站"复制提示词"与 zip 内 `PROMPT.md`/`PROMPT.zh.md` 必须逐字节一致）、`kits.mjs`/`kit-pages.mjs`（转换工具包与技能集合的文本和页面）、`embed-cjk.mjs`（随素材包分发的零依赖 CJK 字体嵌入脚本）。
- **预览**：详情页 iframe 为 `sandbox="allow-scripts"`（不透明 origin），翻页靠 postMessage 给构建时注入预览副本的 `src/preview-bridge.js`，它要适配三类翻页机制（deck-stage / class / geometry）。判断"按键生效"只能看页码是否真的变化。拉丁字体在预览副本里以 data: URI 内联（沙箱内不能加载 `site/fonts/`）。
- **工具包**：`kits/`（静态文件 + `kits/kits.json` 列出的共享文件）由 `scripts/kits.mjs` 打成 `convert-kit.zip` 与 `slides-commons-skills.zip`。
- **外部请求白名单**：`fonts.googleapis.com`、`fonts.gstatic.com`、`cdn.jsdelivr.net`、`api.fontshare.com`、`cdn.fontshare.com`；新模板若用了 Fontsource 没有的拉丁字体会校验失败（可加到 `scripts/fonts.mjs` 的 `GOOGLE_FALLBACK`）。
- **部署**：`.github/workflows/ci.yml`（PR → validate + test，外加 `guard`：非所有者改 `upstream/`/`.gitmodules` 即失败）、`pages.yml`（push main → 带 `SC_SITE_URL` 构建部署）、`docker.yml`（镜像冒烟、tag 推 GHCR）。Action 一律固定到提交哈希。自托管与私有来源见 `docs/self-hosting.md`、`examples/private-source/`。

## 协作方式

主会话（Opus）只做编排：拆任务、派给子 agent、审结果，不直接写业务代码。

子 agent（`.claude/agents/`，本地文件，不入库）：
- `site-builder`：实现构建脚本和页面，只改 `scripts/`、`src/` 和 `.github/workflows/`（M3 起；维护者 2026-11-12 同意）
- `site-tester`：构建并用 Playwright 验证，只写 `tests/`，只报告问题不修复
- `release-manager`：提交、更新 CHANGELOG、准备发版，禁止 push 和改写历史
- `template-designer`：设计和编写自有模板，只允许写 `collections/`（M4 起；维护者 2026-11-13 同意，原计划 M6 新增）

每个里程碑顺序：site-builder → site-tester →（有问题回到 builder）→ release-manager。
每个里程碑发版前停下等维护者确认；结束时把进度和下一步写进 `docs/dev/progress.md`。

## 分支与发版

- `main`：已发布版本，受保护，只能通过 PR 合并，网站从这里部署
- `dev`：默认分支，所有开发和外部贡献都先进这里
- 禁止切换到 `main` 上提交
- 发版 = 从 `dev` 向 `main` 提 PR；tag 只打在合并后的 `main` 上
- 提交信息用 Conventional Commits，版本号用语义化版本
- 推送由维护者手动执行，agent 不执行 `git push`
- 远程使用 SSH：`git@github.com:NeoSunxz/slides-commons.git`

---

## 进度与背景

M0 核实结论、里程碑、进度日志和各项计划见 [docs/dev/progress.md](docs/dev/progress.md)。

### 编排经验
- 子 agent 定义文件在会话启动后新增时不会被识别，需用 general-purpose 并让其先读 `.claude/agents/<name>.md`
- 提示词改动后用"全新 agent + 空目录 + 只给 zip 和提示词"做模拟验收，最能暴露问题
