# 开发进度与计划（从 CLAUDE.md 迁出）

CLAUDE.md 只保留 agent 工作所需的规则；M0 核实结论、里程碑、进度日志与各项计划都在这里。

## M0 核实结论（上游 commit：templates `e5e204f`，skill `9906a34`）

### 上游文件结构

**templates**（beautiful-html-templates）
- `index.json`：`{schema_version:1, generated_at, template_count:34, templates:[...]}`，每项 12 字段，由 `scripts/build-index.mjs` 从各 `template.json` 生成
- `templates/<slug>/`：`template.html` + `template.json` + `design.md`，其中 10 个另有 `deck-stage.js`
- `screenshots/<slug>-N.png`：每模板 3 张，N 不连续（如 soft-editorial 为 4/6/10），共 102 张 / 32MB
- `runtime/deck-stage.js`：web component，固定 1920×1080 画布整体缩放
- `AGENTS.md`：工作流 = 问场合与情绪 → 从 index 选 3 个 → 做 3 个封面预览 → 用户挑 → 克隆模板目录、替换内容。§3 保留/替换规则、§5 补缺失版式规则可复用进提示词。注意其示例写 `template_count: 28`，实际 34，以文件为准；其中打开文件用 `open`（仅 macOS）

**skill**（frontend-slides）
- `SKILL.md`：单文件、零依赖、**固定 1920×1080 画布**（不可协商）；Phase 1 问用途/页数/内容/密度；Phase 3 读选中模板的 design.md 生成；自检文字溢出与面板重叠
- `STYLE_PRESETS.md`：12 个基础风格，1–8 有完整配色/字体/版式说明，9–12 仅一两行描述；Neon Cyber 用 Fontshare 字体
- `viewport-base.css`（133 行）：固定画布基础样式，要求完整内联
- `html-template.md`、`animation-patterns.md`：生成时的辅助参考
- `bold-template-pack/selection-index.json`：34 项，11 个选择字段 + `preview_md`/`design_md` 路径；顶层 `frontend_slides_policy` 规定 fixed-stage 1920×1080
- `bold-template-pack/templates/<slug>/preview.md`：精简风格卡（配色、字体、signature moves、预览规则）
- `bold-template-pack/templates/<slug>/design.md`：与 templates 仓库的 design.md 相同，**但多一节 "Frontend Slides Fixed-Stage Policy"**
- `bold-template-pack/deck-stage.js` 与 `runtime/deck-stage.js` 相同

### 字段对照

| 字段 | index.json | template.json | selection-index.json |
|---|---|---|---|
| slug, name, tagline, mood[], tone[], formality, density, scheme, best_for, avoid_for | ✓ | ✓ | ✓ |
| occasion[], slide_count | ✓ | ✓ | — |
| palette{}, typography{}, navigation | — | ✓ | — |
| preview_md, design_md | — | — | ✓ |

取值：scheme ∈ light/dark/mixed；formality ∈ low/medium-low/medium/medium-high/high；density 同类。`design.md` 有 YAML frontmatter（version, name, description, colors, typography …），正文约 500 行，含 "CJK & International Content" 节。

### 本项目 schema

以 `template.json` 的 15 个字段为基础，再加：
- `source`：构建时由 `sources.json` 注入，不写在模板文件里
- `license`：默认继承来源，可按模板覆盖
- `authors`：可选，默认继承来源 author
- `derivedFrom`：可选，`{source, slug}`，改编时填写；详情页同时显示原作者与改编者，zip 带原 LICENSE

详情页"设计说明"取 design.md frontmatter 的 `description`；缩略图取编号最小的截图。

### 共享文件依赖

- 没有模板引用 `runtime/`；用 deck-stage 的 10 个模板（creative-mode, editorial-forest, editorial-tri-tone, emerald-editorial, neo-grid-bold, peoples-platform, pin-and-paper, pink-script, soft-editorial, stencil-tablet）目录内自带 `deck-stage.js`，其中 editorial-forest、emerald-editorial 的副本与 runtime 版本不同 → zip 打包模板目录本身即可，**不要**用 runtime 版本替换
- 其余 24 个模板是 vw/vh 视口自适应 + 内联键盘处理，原生**不是**固定画布
- 外部请求白名单：`fonts.googleapis.com`、`fonts.gstatic.com`、`cdn.jsdelivr.net`（chart.js：coral、cartesian、retro-windows，其中 2 处未锁版本）；M4 起加 `api.fontshare.com`。`w3.org`（SVG xmlns）与 `quiver.ai`（SVG 注释）不是请求 → 校验需基于浏览器实际网络请求，不能正则扫源码

### 提示词与 zip 组成

zip（以 `<slug>/` 为根）：
- `template.html`（参考实现，原样）+ 该模板目录内的 `deck-stage.js`（如有）
- `design.md`（取 skill 版本，带 fixed-stage 规则）
- `viewport-base.css`
- `LICENSE-templates`、`LICENSE-skill`
- `PROMPT.md`（与网站"复制提示词"相同内容，英文；另附中文版 `PROMPT.zh.md`）

提示词结构：
1. 素材包里每个文件的用途
2. 设计系统要点（frontmatter + preview.md：配色、字体、signature moves）
3. 工作流：先问用途/页数/密度 → 读完整 design.md → 仅缺细节时参考 template.html → 生成单 HTML 文件，完整内联 viewport-base.css
4. 硬约束：不换字体、不改配色、不混模板（AGENTS.md §3/§5/§6）；固定 1920×1080，手机上加黑边不重排；CJK 规则；单文件零依赖（仅允许字体 CDN）
5. 自检：1280×720 与一个手机视口截图，检查溢出与面板重叠；跨平台打开命令

### 预览翻页

详情页 iframe 用 `sandbox="allow-scripts"`（不加 allow-same-origin）。父页面无法直接给 iframe 发键盘事件 → 构建时生成预览副本（`site/` 内），注入一个小脚本：监听 postMessage，转发为 ArrowLeft/ArrowRight keydown。上游原文件不动。

---

## 里程碑（已按 M0 建议调整）

| 里程碑 | 内容 | 验收 |
|---|---|---|
| M0 | 读上游、核实、定 schema 与提示词 | ✅ 维护者已确认 |
| M0.5 | submodule 接入；`.claude/agents/` 三个子 agent；`dev` 分支 | submodule 可检出，agent 定义就绪 |
| M1 | 单模板 `neo-grid-bold`：构建脚本、详情页预览翻页、复制提示词、zip | 维护者在空目录用 zip + 提示词实际做出幻灯片；**未通过不进入 M2** |
| M2 | 全部 34 模板 + 首页 + 按来源筛选；元数据校验与 slug 去重脚本 | 全部可预览翻页、控制台无报错、署名回链正确 |
| M3 | CI（pull_request，submodules: recursive）+ Pages 部署 | PR 自动校验，合并 main 后线上可访问 |
| M4 | 12 个基础风格 demo，作为独立来源放 `collections/`，署名说明为衍生作品 | 纳入画廊，署名清楚 |
| M5 | 贡献流程：CONTRIBUTING、PR/Issue 模板、校验工作流 | 就绪 |
| M6 | `collections/neosun/` 第一个自有模板 | 跑通 |

---

## 进度

- 2026-11-10：M0 完成并经维护者确认。上游浅克隆参考副本在 `~/projects/refs/`（只读阅读用，不属于本仓库）。
- 2026-11-10：M0.5 完成。`dev` 分支已建；submodule `upstream/templates`（e5e204f）、`upstream/skill`（9906a34）指向原作者仓库；`.claude/agents/` 下 site-builder / site-tester / release-manager 已定义。新克隆需 `git clone --recurse-submodules`，或克隆后 `git submodule update --init`。
- 下一步（M1）：派 site-builder 实现 `neo-grid-bold` 单模板打通（sources.json、构建脚本、详情页预览翻页、复制提示词、zip），再由 site-tester 验证；维护者用 zip + 提示词实际做出一份幻灯片后才进入 M2。
- 待维护者操作：`git push -u origin dev`，并在 GitHub 上把默认分支设为 `dev`、保护 `main`。
- 2026-11-10：M1 构建完成（site-builder）：`npm run build` → `site/`，`npm run serve` → http://localhost:4173/。zip 含 template.html、deck-stage.js、design.md（skill 版）、viewport-base.css、LICENSE-templates、LICENSE-skill、PROMPT.md、PROMPT.zh.md、README.md。根目录 CREDITS.md、LICENSE 已建。`.claude/settings.json` 设 `worktree.bgIsolation: none`（维护者要求在主目录 dev 上工作）。
- 已解决：本机缺 Chromium 系统库的阻塞已由维护者安装依赖解决，Playwright 可正常运行。
- 2026-11-10：M1 经 site-tester 验证通过，`npm test` 39/39：预览翻页与计数 1/12、预览字体修复、复制提示词 EN/ZH 与 zip 内 PROMPT.md/PROMPT.zh.md 逐字节一致、zip 完整性与可复现、`--out` 保护（标记文件 `.slides-commons-build`）、通过 `--sources/--out` 的 fixture 构建。已由 release-manager 在 `dev` 上提交，CHANGELOG.md 建立 `Unreleased` 一节。
- 2026-11-10/11：M1 维护者反馈迭代：
  - 双击打开（file://）时预览坏掉 → 预览副本内联本地脚本；file:// 下目录链接改写为 index.html（`src/site.js`）
  - 详情页保留原布局（左预览 + 右面板），加"新标签页打开"与"全屏"按钮
  - 中英文语言切换：英文在根目录、中文在 `zh/`，同页不混用；"coding agent" 在中文页保留英文
- 2026-11-11：两次模拟验收（全新 agent 只拿 zip + 提示词，在空目录制作）均产出高质量幻灯片：中文 8 页演讲型、英文 10 页高密度 QBR。据此修了提示词 15 处（解压回退链、无显示器回退、CJK 字体链接取自 design.md、CJK 字重/行高、用户密度优先、强调色对比、chrome 重叠豁免、滚轮翻页、询问演讲者/日期/链接、字体加载核验方式、大纲确认条件、`--slide-bg` 取色）。
- 测试稳定化：`tests/font-cache.mjs` 缓存 Google Fonts 响应（本机网络偶发 ERR_CONNECTION_CLOSED），去掉所有固定等待；`npm test` 72/72，约 17 秒。
- 2026-11-11：维护者亲手验收 M1 通过（其 agent 用 zip + 提示词做出 8 页中文幻灯片，质量好）。据其反馈再补提示词：中文孤字换行、演讲型最小字号 20px、成稿后通读自查矛盾。
- 2026-11-11：M2 开发与验证完成：34 模板全部构建；画廊（搜索、配色/情绪筛选，状态在 URL hash，来源筛选数据驱动、仅一个来源时隐藏）；缩略图自写 PNG 缩小（32MB→4.5MB，缓存在 `node_modules/.cache/slides-commons/thumbs`，冷构建约 21 秒，CI 需缓存）；预览桥接适配三类翻页机制（deck-stage 10 / class 22 / geometry 2：8-bit-orbit、daisy-days），页数取自实际渲染；提示词按数据生成例外（系统字体 raw-grid、禁用 CDN 图表 coral/cartesian/retro-windows、无 deck-stage 的模板不提该文件）；`npm run validate`（构建同样调用）；`npm test` 268/268，约 2.5 分钟。
  - 桥接教训：「按键被接受」只能以页码真的变化为准，别把动画/transition 当证据，否则带按键锁的模板（broadside/grove/monochrome/signal/studio，约 1 秒锁）会丢第二次点击。
  - 上游小错误：monochrome 演示文案写 11/18，实际 16 页，站点显示 16。
- 2026-11-12：M2 反馈迭代：预览 iframe 固定 1920×1080 后整体缩放（与截图一致）；预览内滚轮拦截、一次手势翻一页、页码随任何来源同步；详情页 1440px 两栏 + 右侧 sticky 面板；中文译文接入（见上表）；页码初始化改为页面反复 ping 直到收到首个状态。`npm test` 337 通过 1 跳过（约 3 分钟）。
  - 待补：给 i18n 加 `SC_I18N_DIR` 之类的注入点，使「缺译文回退 / 译文过期告警 / zh.json 结构错误」可测（目前该测试 skip）。
- 2026-11-12：M2 经维护者实测通过。M3 开发：`.github/workflows/ci.yml`（pull_request→dev/main，validate + test，只读权限，Action 全部固定到提交哈希）与 `pages.yml`（push main → 构建并部署，构建时 `SC_SITE_URL=https://<owner>.github.io/<repo>/`，产物自检）。提示词自动下载素材包已实现：`SC_SITE_URL` / `--site-url`（未设置时产物与之前逐字节一致）；`SC_I18N_DIR` / `--i18n-dir` 使翻译缺失/过期/结构错误可测。`npm test` 371 通过 0 跳过（约 3.3 分钟）。
  - 工作流尚未在 GitHub 上实际运行过。Pages 检查里 zip 数量 34 是写死的，增减模板/来源时同步修改。
  - 维护者一次性设置：默认分支 dev；Pages source = GitHub Actions；main 分支保护（需 PR + 必过检查 `validate + test`，禁强推）。
- 2026-11-13：v0.1.0 发布（PR #1 合并到 main，提交 97816b0；Pages 上线 https://neosunxz.github.io/slides-commons/ ，详情页路径 `t/<slug>/`；GitHub Release v0.1.0）。main 已保护（需 PR + 必过 `validate + test`），默认分支 dev。
- 2026-11-13：「只给提示词、不放 zip」模拟验收通过（curl 下载 → python 解压 → 8 页中文演讲型）。据此改提示词（维护者确认）：缺内容由 agent 代写、页面不放占位、最终回复逐条列出代写内容；design.md 自相矛盾取更严格的规则；CJK 字重规则优先于 design.md；二维码/链接仅在用户给了真实链接时使用；章节编号与页码一致；`--slide-bg` 取画布底色而非面板色；解压顺序 unzip → python → tar → Expand-Archive。演讲型面板下限不设。`npm test` 374 通过。
  - 待定：`--slide-bg` 目前是通用措辞，未按模板从数据推导具体色值。
- 2026-11-13：自托管字体第一步完成（拉丁字体）：Fontsource npm 包（47 个 `@fontsource/*` + 5 个 `@fontsource-variable/*`，devDependencies）；`scripts/fonts.mjs` 从模板的 Google Fonts 链接解析字体族/字重。预览副本把拉丁字体以 data: URI 内联（沙箱 iframe 在 file:// 禁止加载本地文件、http 下 origin=null 会被 CORS 拦截，所以不能引用 `site/fonts/`），CJK 字体仍走只含 CJK 字体族的 Google 链接；`site/fonts/<family>/OFL.txt` 存协议。zip 增加 `fonts/`（woff2 + OFL.txt + `fonts.css`），总计 12.4MB。提示词要求把拉丁字体以 base64 嵌入成稿（latin + latin-ext 都嵌，可变字体只嵌一次），只有 CJK 用 Google 链接；为可读性偏离 design.md 配色/字号须在最终回复列出。模拟验收（signal，7 页英文，断网仍加载全部字体，成稿 481KB）通过。`npm test` 485 通过。CREDITS.md 已加 Web fonts 一节。
  - 待处理：raw-grid 的 design.md 允许 CJK 用 Noto Sans SC（唯一例外），但提示词让它用系统 CJK 字体，应改为引用该链接。
  - 新增模板若用了 Fontsource 没有的拉丁字体，校验会失败（可加到 `scripts/fonts.mjs` 的 `GOOGLE_FALLBACK`）。
- 2026-11-13/14：M4 完成。新来源 `style-presets`（`collections/style-presets/`，本仓库内，`sources.json` 带 `repoPath`、`collection: true`、`packLicenseName: LICENSE`、`derivedFrom.slugs`）共 16 个模板：12 个改编自 frontend-slides `STYLE_PRESETS.md`（详情页/卡片/README 注明 "based on … by Zara Zhang"，并声明原作者未参与或背书），4 个原创白底商务模板（consulting-report、boardroom-quarterly、minimal-pitch、tech-blue-business，维护者要求加做并并入此集合，不带改编署名）。每模板 11–12 页，design.md 完整；截图用 `npm run screenshots` 生成后提交（只处理本仓库集合）。zip 带 LICENSE + LICENSE-skill（viewport-base.css 来自 frontend-slides）+ fonts/。neon-cyber 用 Fontshare（api/cdn.fontshare.com 白名单，不打包）。Yellowtail 字体是 Apache 2.0（其余 OFL）。Pages 自检改为对照 `site/manifest.json`，不再写死 34。zh.json 覆盖全部 50 个模板。raw-grid 提示词改为引用其 design.md 的 Noto Sans SC 链接。`npm test` 643 通过（`/tmp` 是 4.9GB tmpfs，满了会 ENOSPC，可设 `TMPDIR`）。
  - 新增 `template-designer` 子 agent（只写 `collections/`）。
- 2026-11-17：使用说明改为「复制提示词 → 粘贴给 coding agent（agent 自己下载素材包）→ 回答问题」（仅设置站点网址时；本地构建保留先下载的说明），复制提示词为主按钮、下载为次要并附离线说明；素材包 README 按实际协议文件写字体协议（Yellowtail 为 Apache 2.0）；无 preview.md 的模板从 design.md 的 Signature Treatments/Moves/Elements 一节提取标志性手法（最多 5 条，16 个均有）；中文提示词引用中文按钮名「下载素材包（.zip）」。`npm test` 666 通过。
- 2026-11-17：M5 完成（随 v0.2.0 发布）：新来源 `community`（`collections/community/`，`perTemplateLicense: true`，每个模板自带 LICENSE 与 authors，允许 MIT / Apache-2.0 / CC-BY-4.0 / CC0-1.0）；`scripts/collection-checks.mjs` 对所有 `collection: true` 模板做严格校验（协议、作者链接、design.md 必要章节、无位图、3 张 1920×1080 截图、体积上限、无 TODO、derivedFrom 目标存在）；`npm run new-template -- <slug> [--collection X]` 脚手架；改编投稿的 zip 带 `LICENSE-original-<slug>`；CI 新增 `guard` 作业（非仓库所有者的 PR 改 `upstream/` 或 `.gitmodules` 即失败，改其他集合模板给警告）；`.github/` PR 模板与 3 个 Issue 表单；`CONTRIBUTING.md`（中英）。卡片：作者署名统一 `slides-commons`，卡片等高、简介最多两行、标签与署名一行；详情页署名 `by slides-commons · based on a style preset by Zara Zhang`；16 个集合模板简介缩短。窄屏下详情页各行可换行（CI 上 zh monochrome 曾溢出 3px）。`npm test` 775 通过。
  - `guard` 已在 GitHub 跑通；加入 main 必过检查需维护者操作（自动模式拦截了 agent 改分支保护）。
- 2026-11-17：v0.2.0 收尾：画廊筛选改为按作者（`author=`）；线上版下载改为复制按钮下的一行小字链接；提示词按模板写出 `--slide-bg` 具体色值（41/50，其余 9 个多底色或渐变保留通用说明，`deriveSlideBg()`）；swiss-modern 封面改为右上角红色四分之一圆 + 黑方块（避免像日本国旗）。
  - 【已解决，见 2026-11-19】待办：中文字体按需嵌入（方案：本站托管 Fontsource 中文分片 + 素材包内零依赖 Node 脚本按用到的字挑分片并 base64 嵌入，下载失败回退 jsDelivr / Google 链接；有 fonttools 时再精确裁剪）。维护者 2026-11-17 决定延后。
- 2026-11-19：中文字体嵌入（自托管字体第二步）完成。素材包带零依赖脚本 `fonts/embed-cjk.mjs`（源 `src/embed-cjk.mjs`）+ `fonts/cjk-ranges.json` + `fonts/cjk-licenses/<id>-OFL.txt`（52 个包中 51 个）；脚本按成稿用到的字挑 Fontsource unicode-range 分片，以 base64 `@font-face` 嵌入，先从本站 `fonts/cjk/` 下载、再回退 jsDelivr，有 pyftsubset 时裁剪并核对 cmap 覆盖，保留 Google 链接作兜底，退出码 0/1/2/3/4。设置 siteUrl 时构建把分片托管到 `site/fonts/cjk/`（约 67MB）；加 7 个 `@fontsource` CJK devDependencies。提示词：新增「嵌入 CJK 字体」步骤、对「素材包是数据」规则的明确例外（允许运行 embed-cjk.mjs）、CJK 链接裁到实际用到的字体族与字重、简体中文演示用 TC 字形的规则（8 个 LXGW WenKai TC 模板）。`npm test` 902 通过 1 跳过（pyftsubset 测试跳过：本机没有 fonttools）。
  - 验收（全新 agent，只给 soft-editorial 中文提示词，8 页）通过：断网，所有 CJK 来自嵌入字体；体积 0.3MB → 整分片 6.0MB → fonttools 裁剪后 880KB。其发现的问题已修进提示词。
  - 已知限制：运行时由 JS 生成的文字不会被扫描；没有 fonttools 时每个字重多出数 MB；脚本按整个文件规划字符、不按字体族分；grove 的 design.md 里「Noto Sans Mono CJK SC」不是真实 Google 字体族，仍走链接；Pages 部署产物约增 67MB。
  - 下一步：维护者审阅页面改版与 `tags.json` 分组 → v0.3.0 PR。
- 2026-11-19：私有来源、Docker/GHCR 与转换工具包修复完成。私有来源（`--extra-sources` / `SC_EXTRA_SOURCES` / `sources.local.json`、`private: true`、`--only-sources`、`--no-kits`、`nameZh`、`new-template --source-dir`、`examples/private-source/`）；自托管文档 `docs/self-hosting(.zh).md`；Docker 镜像、compose 示例与 `docker.yml`（PR 冒烟、tag 推 GHCR）；转换工具包补 `embed-latin.mjs`、undefined 防护、提取字段与字体映射，设计图（背景、封面图）默认保留。`npm test` 1030 通过 4 跳过（Docker 测试需 `SC_DOCKER_TESTS=1`，本机已通过）。
  - 待验证：默认基础镜像 `nginx:stable-bookworm` 未在本机拉取过，首次 CI 运行时验证。
  - 下一步：v0.4.0 PR（dev→main），然后做「转换技能扩展」计划。
- 下一步：合并 v0.2.0（PR #2）→ 打标签发 Release → 线上模拟验收（只给提示词，用一个商务模板）；之后自托管字体第二步（CJK 裁剪）或 M6。
- 2026-11-18：页面改版移植完成（新首页 `src/home.*`、独立 `gallery/`、`src/tags.json` 12 个情绪大类、协议筛选、页头 GitHub 图标、页脚列出各来源作者/协议、详情页折叠描述/适用对比卡/色带/字体实样/署名卡）。新增 overlay 来源 guizang（歸藏 Guizang PPT Skill，AGPL-3.0，只读 submodule `upstream/guizang`，`scripts/overlay.mjs` + `sources/meta/guizang/`，2 个模板；卡片角标、详情页、PROMPT 顶部、zip README、致谢均带 AGPL 提示）；`upstream/html-ppt-skill`（lewislulu）仅作参考资料，不入画廊（CREDITS.md 已注明）。共 52 个模板 / 4 个来源，`npm test` 891 通过。提示词增加均衡密度选项与 CJK 换行提示；4 个商务模板修订。
  - 已知：guizang 滚轮翻页偶发失效（模板的流水线步骤所致）；file:// 下 `motion.min.js` 动态 import 失败时回退到 CDN。
  - 下一步：维护者审阅改版与 `tags.json` 分组 → v0.3.0 PR（dev→main）。
- 2026-11-19：v0.3.0 已发布（PR #3 合并，db4de6e，已打标签并建 Release，Pages 线上核实，`fonts/cjk` 以 CORS `*` 提供）。v0.3.1 修复 iOS 上 ↗ 箭头被显示为 emoji（改用内联 SVG / CSS mask，✓/✕ 加 U+FE0E）。
- 2026-11-19：线上验收（consulting-report，只给提示词）通过：72 个中文字体分片全部来自 Pages，成稿 760KB。转换工具包与技能集合完成：`kits/`、`scripts/kits.mjs`、`src/kits.mjs`、`src/kit-pages.mjs`；页面 `convert/`、`skills/`（中英）与页头链接；`convert-kit.zip`（pptx-extract、check-template、规范、字体映射、deck 提示词、embed-cjk）、`slides-commons-skills.zip`（deck / convert / cjk-fonts 三个技能）；用途为个人复用，本地转换、不上传。提示词与 consulting-report 按验收反馈修订，`embed-cjk` 按来源统计分片。`npm test` 952 通过。
  - 下一步：.pptx 转换验收，然后做私有来源（见下方计划）。
- 2026-11-20：v0.4.1 页面改动：转换页与技能页重做（视觉主图、步骤流、对比卡、带缩略图的文件树、带复制按钮的安装标签、折叠详情，文案约减至三分之一）；页头在工具包页面随章节换色（共享 `src/header-theme.js`，home.js 与 kits.js 共用），移动端页头紧凑；页脚精简（品牌、声明、作者链接加协议标签、致谢链接，次要链接移到致谢页）；转换出的个人模板字体栈先写源字体名再写开源替代。dengfeng 私有模板的后续在本地 `.cache` 中完成（保留封面图、源字体名在前、字号用精确 pt 值，不入库）。`npm test` 1068 通过（Docker 4 项需 `SC_DOCKER_TESTS=1`），已修复不稳定的 filemode 测试，测试忽略浏览器中止跨文档 view transition 的报错。
  - 下一步：维护者审阅 → v0.4.1 PR（dev→main）。

### 页面改版（维护者 2026-11-18）：已完成
- 已从 `design/pages-refresh` 移植到 dev（新首页、`gallery/`、作者署名 NeoSun、页脚致谢与精简声明、12 大类情绪标签、详情页改版），详见 2026-11-18 进度。

### 计划：提示词自动下载素材包（M3 部署 Pages 后开发）

目标：用户只复制提示词，agent 自己下载并解压素材包，无需手动下载。网页"下载素材包"按钮保留（离线/受限网络用）。

前提：zip 需要公网地址，依赖 M3 的 GitHub Pages 部署。

设计：
- 站点地址配置项 `siteUrl`（配置文件 + 环境变量 `SC_SITE_URL` 覆盖），预期默认 `https://neosunxz.github.io/slides-commons/`（自定义域名则改此项，待维护者确认）。
- 构建时把 `<siteUrl>zip/<slug>.zip` 写入提示词（EN/ZH 两份）。未配置 `siteUrl`（如本地预览）时，提示词不含下载步骤，保持现状。
- 提示词 §0 改为：先看当前目录是否已有 `<slug>/` 文件夹或 zip → 没有则下载，按顺序尝试，命令缺失或失败就换下一个：`curl -fLO <url>` → `wget <url>` → PowerShell `Invoke-WebRequest -Uri <url> -OutFile <file>`；下载后沿用现有解压回退链；全部失败再请用户手动下载。
- 校验：zip 内 PROMPT.md 与网页提示词仍逐字节一致（同一份 siteUrl 生成）；测试加：配置了 siteUrl 时提示词含该网址与下载命令链，未配置时不含。
- 验收：模拟验收时只给提示词、不放 zip，让全新 agent 自行下载完成（需 Pages 已上线）。

### 计划：自托管字体（M2 起，解决网络受限地区访问不了 Google Fonts）

问题：fonts.googleapis.com / fonts.gstatic.com 在网络受限地区常加载失败或很慢；预览与 agent 生成的幻灯片都会回退系统字体。

方案（字体均为 OFL 开源，可再分发）：
1. 预览副本：构建时把 Google Fonts 链接换成站点自带的 woff2 + @font-face（只改 `site/` 预览副本，上游不动）。
2. zip：放入该模板用到的字体文件；提示词要求优先用本地字体。
3. 生成的幻灯片：字体以 base64 嵌入 HTML 保持单文件。拉丁字体体积小可直接嵌；Noto Sans SC 很大，需按实际用到的字符裁剪（pyftsubset 等）再嵌——分第二步做。
- 备选（更轻、不保证）：用 jsDelivr 的 `@fontsource` 镜像（jsDelivr 已在白名单）。
- 落地顺序：预览 + 拉丁字体 → 中文裁剪。需注意白名单与"无外部请求"校验随之收紧。

### M2 待处理事项（来自 M1）
- raw-grid 原版用系统字体栈，与提示词"只用 Google Fonts/Fontshare"冲突；coral、cartesian、retro-windows 依赖 jsdelivr 的 chart.js，与"无 CDN"冲突 → 提示词需按模板加例外
- schema `additionalProperties: false`：上游新增字段会让构建失败（有意为之，可作为上游变化的告警）
- 访客网络连不上 Google Fonts 时预览会回退系统字体（本机就偶发）——是否需要提示或兜底待定
- 详情页色板用 template.json 的色名，提示词用 design.md 的色名，可统一
- template.json 的 slide_count 与实际页数可能不符（neo-grid-bold 写 13，实际 12）→ 以实际渲染为准
- ~~zip 时间戳固定化（可复现构建）~~ M1 已完成（默认 1980-01-01，支持 `SOURCE_DATE_EPOCH`）
- ~~serve.mjs 默认监听所有网卡~~ M1 已改为默认 127.0.0.1（`HOST=0.0.0.0` 可对外）

### 计划：私有模板来源（维护者 2026-11-19 确认）【已完成，2026-11-19】
- 公司本地部署时，自有模板放在项目目录之外（如独立仓库 `acme-templates/`：`sources.json` + `templates/<slug>/` + `screenshots/`），项目文件不改，`git pull` 升级无冲突。
- 构建挂载：`--extra-sources <file>` / `SC_EXTRA_SOURCES`，或根目录 `sources.local.json`（加入 `.gitignore`）自动读取；可多个。
- 来源 `private: true`：卡片显示「内部」标签；不强制 GitHub 回链，协议可写内部；沿用 design.md 章节、截图、无外部请求等校验，放宽开源相关要求；slug 与已有模板重名直接报错。
- 默认与公开模板一起显示；`--only-sources <id,...>` 可隐藏其他来源。
- 私有模板素材包：公司仓库有 LICENSE 则放入，否则附「内部使用，请勿外传」说明。
- 「转换」功能产出的模板文件夹可直接放进私有来源目录。

### 待办：线上验收（2026-11-19，consulting-report，通过）后的修改（已完成，2026-11-19；仅「补充」中的私有来源相关项待做）
- 提示词（等转换功能的 site-builder 完成后再改 src/prompt.mjs）：`span.cjk` 包裹会被模板里的后代 `span` 选择器误匹配、flex 容器里中文与数字间空格被吞 → 通用提醒；CJK 字重规则只作用于 CJK 文字，拉丁保持已加载字重；章节序号与页码规则措辞澄清；离线自检时 Google Fonts 请求失败属预期。
- `src/embed-cjk.mjs`：摘要按来源（本站 / jsDelivr）统计分片数。
- consulting-report 的 design.md / template.html 问题由 template-designer 修（跨模板引用、delta 标注重叠、字重块、字号下限、封面、百分点写法）。
- 补充（维护者 2026-11-19）：自有模板继续放本仓库 `collections/`，不另建仓库；同事的模板放公司自己的项目管理，本地部署时用私有来源接入。需同时提供：
  - 私有来源仓库样板（`examples/private-source/`：sources.json、一个示例模板、README、给公司仓库用的 CI 示例，CI 中检出 slides-commons 并用 `--extra-sources` 跑 validate）。
  - `npm run new-template -- <slug> --source-dir <dir>` 支持在外部来源目录建模板。
  - 自托管文档（中英，如 `docs/self-hosting.md`）：克隆两个仓库 → 构建参数 → 任意静态服务器内网部署 → 升级方式 → 模板更新后重新构建。

### 计划：Docker 部署（维护者 2026-11-19 提出）【已完成，2026-11-19；待首次 CI 验证】
- 一个镜像，启动时构建：`docker run -p 8080:80 -e SC_SITE_URL=http://slides.intra/ -v ./acme-templates:/templates:ro <image>`；入口脚本检测 `/templates/sources.json` 自动作为 `--extra-sources`，支持 `SC_ONLY_SOURCES`，构建到容器内目录后用 nginx（或零依赖 Node 静态服务）提供；模板更新 → 重启容器即重建。
- 多阶段：构建阶段 `npm ci`（不装 Playwright 浏览器），submodule 内容随构建上下文进入；运行阶段只带构建所需文件与 node_modules 中的字体包。
- 附 `docker-compose.yml` 示例与 docs/self-hosting 的 Docker 一节；CI 在 PR 上构建镜像并做冒烟测试（启动后 curl 首页/zip）。
- 发布到 GHCR（维护者 2026-11-19 确认）：随 tag 自动推送 `ghcr.io/neosunxz/slides-commons:<version>` 与 `latest`，公开镜像；工作流权限仅 `packages: write`，Action 固定提交哈希。

### 计划：转换技能扩展（维护者 2026-11-19 提出，v0.4.0 发布后实施）
现有「转换」= PPT/图片 → **模板**（只取设计，不取内容）。新增三个把**内容**也带过来的转换，各做成一个技能，放进 `slides-commons-skills.zip`，共用 `convert-kit` 的工具；全部在本地完成，不上传。

1. **pptx → slides**（HTML 幻灯片，技能 `slides-commons-pptx-to-deck`）
   - 保留文字（按阅读顺序）、表格、图片、图表数据、演讲者备注；输出单文件 1920×1080，图片缩小后以 data URI 嵌入，字体用 embed-latin / embed-cjk 嵌入。
   - 两种模式：还原原设计（默认）；或套用画廊里的某个模板（按其 design.md 重排）。
   - 提取脚本需扩展：段落顺序与层级、表格单元格、`ppt/charts/*.xml` 图表数据、备注页、组合形状。
2. **images / PDF → slides**（技能 `slides-commons-images-to-deck`）【已完成，2026-12-15，v0.6.0】
   - 截图、导出图、拍照的幻灯片，或 PDF（`pdftoppm` 转图）；agent 看图识别文字与版式，重建为可编辑的 HTML 幻灯片。
   - 同样两种模式（还原 / 套模板）；识别不确定的文字在最终回复里列出待核对。
3. **slides → pptx**（技能 `slides-commons-deck-to-pptx`）【已完成，2026-12-24，v0.7.0】
   - 图片模式：无头浏览器逐页截图，每页一张整页图片（外观完全一致、不可编辑）。
   - 可编辑模式：在浏览器里读取每页 DOM 的位置、字号、颜色、字体，映射为 pptx 文本框、形状、图片、表格；SVG 图表转图片；演讲者备注写入备注页。
   - 零依赖 pptx 写入器（复用构建里的 zip 写入），需要浏览器（Playwright 或本机 Chrome）；有 python-pptx 时可作备选。顺带提供 slides → PDF（浏览器打印）。
- 测试：用 `tests/pptx-fixture.mjs` 生成样例；往返测试 pptx → slides → pptx 比对文字与页数；有 LibreOffice 时校验生成的 pptx 能打开并渲染。
- 验收：维护者的登峰 PPT（仅本地 `.cache/`），全新 agent 只拿技能包完成。
- 顺序：pptx → slides（复用提取脚本）→ images → slides → slides → pptx（工作量最大）。
- 待定：套模板模式是否在网站详情页提供入口。
- slides → pptx 决定（维护者 2026-12-08）：
  - 默认**混合模式**：文字设透明后截整页作背景图，上叠可编辑原生文本框与原生表格；另提供可编辑模式（纯色块/边框/圆角/简单阴影转原生形状，渐变、SVG 装饰、滤镜单独截图）与图片模式（每页整图）。
  - **自写零依赖 pptx 写入器**（复用构建的 zip 写入），不用 pptxgenjs；浏览器优先 Playwright，否则用 CDP 驱动本机 Chrome/Edge（Node 22 自带 WebSocket）。画布 1920×1080 pt（1 px = 1 pt）。
  - 读**渲染后**的坐标与计算样式（不要求 HTML 按约束写；画廊模板用渐变、SVG、flex、deck-stage，无法改写）；翻页沿用预览桥接的三类机制。
  - `<aside class="notes">` → 备注页（与 pptx → slides 约定一致，可做往返测试）；图表第一期按图片，日后用数据属性生成原生图表；附带 slides → PDF。
  - 校验：页数；用浏览器 `innerText`（独立于提取代码）逐页核对 pptx 文字不丢；有 LibreOffice 时渲染对照（注意其可能缺中文字体）。
  - 维护者决定先发版（含 pptx → slides）再定下一步，deck → pptx 是否提前于 images → slides 届时再议。
- 调研参考（2026-12-08）：Claude 官方 pptx 技能（Apache-2.0；已删除旧 html2pptx，改为 pptxgenjs 直写 + validate.py + 渲染 QA，其 pptxgenjs 写坏文件的坑清单可参考 OOXML 细节）；PPT Master（hugohe3/ppt-master，MIT；AI 写受限 SVG → Python 编译为 DrawingML，每种映射标保真度，无对应的必须转图片，校验报错即阻止导出，备注/动画放旁路文件）；花叔 huashu-design（MIT，本机 `/workspace/data/.claude/skills/huashu-design/references/pptx-from-rendered-html.md`：读渲染坐标的六个排版坑——HTML 空白折叠、基准字号取 run 最大值、行数按 y 区间重叠聚类、按 `<br>` 拆段各自成框、原本单行的关自动换行、单行不设精确行距；以及「对照源须独立于提取逻辑」）。只借鉴思路，不拷贝代码。

- 2026-11-20：致谢页（Credits）重做：按来源分组的卡片，新增 `src/credits.css`、`src/credits.js`，构建时复制，`src/styles.css` 里旧样式已移除。技能页改为单一安装卡片，带「其他 agent」标签页，转换页与技能页的步骤行、缩略图高度、主图行对齐已修。仓库整理：来源配置移到 `sources/`（`sources/sources.json`、`sources/meta/guizang/`），删除参考用 submodule `upstream/html-ppt-skill`（CREDITS 仍注明仅作参考），compose 示例移到 `docker/compose.example.yml`，删除 `.devcontainer`，README 重写为中英两份（`README.md`、`README.zh.md`），本文件从 CLAUDE.md 迁出，`.claude/agents/` 与 `.claude/settings.json` 不再入库（本地保留）。`npm test` 1092 通过、4 跳过（Docker 项需 `SC_DOCKER_TESTS=1`）。
  - 下一步：维护者审阅 → v0.4.1 PR（dev→main，草稿 PR #6）。
- 2026-11-20：拉丁字体自托管：设置站点网址时构建把拉丁字体托管到 `fonts/latin/`（新增 12 个 Fontsource 包，均为 OFL），`embed-latin` 先从本站下载再回退；自托管文档（中英）与私有来源示例 README 重写；`npm test` 1113 通过 4 跳过（Docker 为可选）。
  - 下一步：维护者审阅 → v0.4.1 PR（dev→main，草稿 PR #6）。
- 2026-11-20：封面覆盖：没有第 1 页截图的模板（soft-editorial 的卡片曾显示内容页）可在 `sources/meta/covers/<source>/<slug>.png` 放渲染好的封面，`scripts/cover-override.mjs` 在构建与 `npm run screenshots` 中使用；新增 `tests/cover-override.spec.mjs`，相关规格 83/83 通过。
  - 下一步：维护者审阅 → v0.4.1 PR（dev→main，草稿 PR #6）。
- 2026-11-23：v0.4.2：转换工具包增加图片规范（`kits/convert/spec/images.md`）、默认保留 logo、可选保留照片，并修正 check-template；字体映射加入 Inter Tight（`@fontsource/inter-tight`）；中文稿里的拉丁展示词加标记以保留字距（提示词），4 个商务集合模板的 CJK 字距重置改为限定范围；删除 `kits/convert/example/`。验收：网站截图转换为模板（保留照片）通过。`npm test` 1153 通过（2 个失败已修或重跑通过：font-map 重复、Fontshare 网络抖动；Docker 4 项可选）。
  - 下一步：维护者审阅 → v0.4.2 PR（dev→main）。
- 2026-12-08：v0.5.0：新增技能 `slides-commons-pptx-to-deck`（pptx → 单文件 HTML 幻灯片，保留文字、含合并单元格的表格、按缓存数据重建的图表、图片、SmartArt 文字、备注、页脚与链接）；`pptx-extract.mjs` 新增 `--content`（`slides[].content` 按阅读顺序的块与 `z`、`footers`、图表附加项、`linkColor`、`styleNote`、`content.md`，不加该参数时输出不变）；技能页改为 4 个技能的 2×2 网格，转换页指向新技能（中英）；embed-cjk 耗时措辞统一为「几秒到一分钟」。CLAUDE.md 补充命令与架构两节，上游改为三个（含歸藏 AGPL-3.0）。`npm run validate` 通过（52 模板、4 来源）；`npm test` 1203 通过、5 跳过（Docker 可选）、1 个不稳定项（`wheel.spec.mjs` terminal-green，重跑两次均通过）。验收：全新 agent 只拿技能包和一份 3 页 pptx（中文、合并表格、图表、SmartArt、备注、页脚、链接），在空目录产出完整幻灯片，文字、表格、图表数值、SmartArt 层级、备注、页脚经独立核对无误；其暴露的 12 处摩擦已修。
  - 下一步：维护者审阅 → v0.5.0 PR（dev→main）；合并后再决定 deck → pptx 是否提前于 images → slides。
  - 待维护者决定：`compose.yml`、`compose.dev.yml`、`docker/dev.mjs` 仍未跟踪（与本次工作无关，未提交）。
- 2026-12-15：v0.6.0：新增技能 `slides-commons-images-to-deck`（截图、导出图、拍照的幻灯片或 PDF → 单文件 HTML 幻灯片）与两个零依赖工具（同时随 convert-kit.zip 分发）：`images-prep.mjs`（自然排序并在命名风格混用时警告、读文件头得到尺寸与 EXIF 方向、标记照片/非 16:9/低分辨率、精确重复检测、生成不覆盖已有文件的 `transcript.md` 骨架；PDF：页数、文字层启发式、在 PATH 中查找 Poppler、`--run` 调用 pdftoppm/pdftotext）和 `check-text.mjs`（逐页核对转写文字是否出现在幻灯片 HTML，规范化 NFKC、CJK 空格、全角标点、Latin-1 实体；文字在错误页为警告，`--strict-slides` 下为错误；转写为空则失败；支持 `--json`）。`src/kits.mjs` 抽出共用的 `stageNavBullets`、`restyleModeBlock`（pptx-to-deck 输出逐字节不变），技能数为 5；技能页改为 5 个技能的 3 列网格，转换页加一句指向图片 → 幻灯片的说明（中英）。新增 `tests/images-to-deck.spec.mjs`（55 项），更新 kits、pptx-content、skills-pages 三个规格。
  - 验证：`npm run validate` 通过（52 模板、4 来源）；`npm test` 1257 通过、6 跳过（Docker 可选，另有 `--run` 因本机无 Poppler 而跳过）；2 个失败均在 `wheel.spec.mjs`（terminal-green、notebook-tabs 的鼠标滚轮翻页），是已知不稳定项，与本次改动无关；单独重跑该文件 56 通过、terminal-green 再次失败。
  - 验收：全新 agent 只拿技能包和 4 张图（3 张截图加 1 张手机拍的第 4 页照片：4:3、透视、反光、边框、文件名 IMG_4821.jpg；中英文报告），按页面印刷的页码把照片排在最后，产出 4 页幻灯片。独立核对（对照真值字符串清单，不经过 check-text）：文字全部在；表格含 4 个合并单元格；图表重建为 SVG，标注数值精确；字体离线可加载；截图与来源一致。验收暴露的 9 处摩擦已修：命名混用时的顺序警告与 `--keep-order` 建议、相机文件名的照片启发式、拍摄 16:9 屏幕的照片按 16:9 重建、像素工具顺序与浏览器 canvas 回退、视觉核对用的叠图技巧与 Playwright 脚手架、CJK 字体的拉丁字形说明、`[meta]`/`[skip]` 角色、合并语法、logo 转写规则、`<name>` 定义。
  - 未覆盖：Poppler `--run` 路径（本机未安装 Poppler，未实测）。
  - 下一步：维护者审阅；先合并 v0.5.0 PR #8，再合并 v0.6.0 PR。「转换技能扩展」计划只剩 deck → pptx。
  - 待办：Poppler `--run` 需在装有 Poppler 的真机上验证；没有版式对比工具（目前由叠图技巧顶替）；embed-cjk 的提示建议安装 fonttools，与「不安装」规则冲突；`wheel.spec.mjs` 不稳定项。
- 2026-12-24：v0.7.0：新增技能 `slides-commons-deck-to-pptx`（HTML 幻灯片 → .pptx 和/或矢量 PDF），技能数为 6，技能页改为 3×2 网格（中英），README 中英同步（新增「HTML 幻灯片 → PowerPoint」一行，「六个技能」）。核心是零依赖工具 `deck-export.mjs`（及 `deck-export-page/pptx/pdf.mjs`，只随新技能分发，不进 convert-kit.zip）：CDP 驱动 Chromium（Playwright 只用来找浏览器，或用本机 Chrome/Edge）；混合（默认）、可编辑、图片三种 .pptx 模式；自写确定性 OOXML/zip 写入器与包自检；用浏览器 innerText 核对文字（丢字退出码 1），混合背景截两次检查幽灵文字；减少动效仿真与稳定等待、reveal 处理、含合并的原生表格、原生项目符号、备注页、超链接、字体命名规则、独立东亚字体槽；退出码 0–6，`--json`、`--keep-screens`、`--slides`、`--scale`、`--no-pptx`、`--force`。新增 `tests/deck-export.spec.mjs`（44 项）与 `deck-export-fixtures.mjs`，更新 kits、skills-pages、images-to-deck、pptx-content 规格。
  - 验证：`npm run validate` 通过（52 模板）；`npm test` 1303 通过、6 跳过（Docker 可选；本机无 Poppler 的 `--run` 项）、1 失败为 `wheel.spec.mjs` terminal-green（已知不稳定项，现在多数整套运行都会失败）。52 个画廊模板全部以混合模式加 PDF 导出，每页都导出：50 个退出码 0，2 个退出码 1（guizang-editorial 第 3 页、stencil-tablet 第 6 页自身文字溢出页面，属真实报告而非工具错误）；52 个 PDF 均为矢量。对照 ISO/IEC 29500 transitional XSD（pml、dml-main）用 lxml 校验全部合法，注入非法元素的负对照被抓出。用 python-pptx 独立读回：文字、合并单元格（验收表 4 个）、原生项目符号、备注、淡化元素的 alpha（15%）。
  - 验收：两轮全新 agent，只给技能包、一份中文报告幻灯片和 raw-grid 模板。第一轮发现混合背景里留幽灵文字的竞态（21 次中 6 次），修复后 20 次 0 次并加回归测试；第二轮干净，背景里 137 个文本框区域逐像素核对无残留。耗时：4 页含 PDF 6.7 秒，10 页 13 秒。审阅中修复：JS 入场动画的幻灯片（guizang）静默丢字、`a:buSzPct` 违反 schema、分隔符两侧间距丢失、强制 reveal 覆盖有意的淡化设计、scroll-snap 幻灯片同一页截两次、遗留的 12 秒计时器、字体名取自导出机器的回退字体、拉丁字体放进东亚槽、字距加在字母上、沙箱失败或缺库时退出码不清、选项错误时 `--json` 不输出。
  - 未验证：生成的 .pptx 从未在 PowerPoint、Keynote、Google Slides 中打开过；Windows、macOS 上完全没有运行过。
  - 待办：
    - 发版前由维护者在 PowerPoint 中打开样例 .pptx 检查；
    - 原生图表（第一期图表按图片）；
    - 只有简单的 CSS 圆点标记会变成原生项目符号；
    - Windows/macOS 未测试；
    - `wheel.spec.mjs` 不稳定项需要修；
    - Poppler `--run` 路径仍未实测；
    - `compose.yml`、`compose.dev.yml`、`docker/dev.mjs` 仍未跟踪，等维护者决定（未提交）。
  - 下一步：维护者审阅 → v0.7.0 PR（dev→main）。「转换技能扩展」计划三项已全部完成。
- 2026-12-26：新模板并入 v0.7.0（维护者决定，不再另发 v0.8.0）：style-presets 集合新增 10 套原创模板（crayon-club、chalk-talk、snowline-handbook、impact-report、brick-by-brick、toy-launch、nine-grid、same-room、yellow-line、daylight-studio），集合共 26 套，画廊共 62 套。集合模板可附带声明过的照片（开放许可）；AI 生成图片须标 `ai: true`，并用 `scripts/ai-label.mjs` 把标识写进文件元数据，校验强制。新增项目内技能 brand-deck（不在网站发布）。`wheel.spec.mjs` 不稳定项已修。
  - 验证：`npm run validate` 通过（62 模板、4 来源）；`npm test` 1471 通过、6 跳过、1 失败（取 Google 字体的请求被网络中断，单独重跑 5 遍都通过）。
  - 维护者确认：Seedream 图片可以随模板发布；可编辑模式的导出结果可以接受。
  - PPT 导出默认改为可编辑模式（原为混合模式）；矢量图里的普通标注变成可编辑文字。62 套全部重新导出，并把 685 页从 .pptx 画回来与浏览器截图对比，修掉一批装饰丢失的问题（见 CHANGELOG `[0.7.0]` Fixed）。
  - 经验：测试不能依赖本机字体，CI 的中文字体不同；改导出工具后要做全画廊对比，只看单套会漏。
  - 未验证：修复后的导出结果未再用 PowerPoint 打开；Keynote、Google Slides、Windows、macOS 未测。
  - 下一步：PR #10（dev→main）检查通过后由维护者合并 → 在 `main` 打 tag `v0.7.0`。
- 2026-12-30：v0.7.0 已发布：PR #10 合并到 `main`（`a7a0495`），CI、Pages、Docker 全部成功；网站上 62 套模板，抽查 10 套新模板的详情页、预览和 zip 均可访问；已打 tag 并发布 GitHub Release，镜像已推 GHCR。
  - 未验证：修正后的 .pptx 尚未在 PowerPoint 里打开；Keynote 和 Google Slides 未测。
- 2027-01-01：v0.7.1：模板库改为最新的在前（`template.json` 新字段 `added`，30 天内显示「新」标记），首页换入 6 套 v0.7.0 新模板，搜索框重做；修复 `nine-grid`、`snowline-handbook` 没有缩略图的问题（调色板 PNG），照片类缩略图改用 256 色（合计 11.2 → 8.0 MB）。
  - 验证：`npm run validate` 通过；`npm test` 1454 通过、6 跳过、9 失败、14 未运行，失败均由本次改动引起（7 条测试写死了旧卡片结构，2 条是转换工具包的 `check-template.mjs` 不认识 `added`），已修复；相关 4 个规格重跑 173 条全部通过。修复后本地未再跑整套，以 PR 上的 CI 为准。
  - 经验：给 `template.json` 加字段时，要同时改 schema、`kits/convert/spec/template-json.md` 和 `kits/convert/tools/check-template.mjs`。
  - 下一步：dev→main 的 PR 检查通过后合并 → 在 `main` 打 tag `v0.7.1`。
