# HONEST 网站与管理后台设计说明

## 目标与布局

面向采购人员，首屏提供产品和询价入口，用零件特写、工艺说明和生产流程帮助判断制造能力。后台优先展示未读询盘、产品状态和常用操作。页面支持系统浅色与深色，访客界面提供简体中文、英语和日语。

```text
桌面网站
[品牌]    [图标和栏目名称]      [搜索] [语言] [获取报价]
[标题和说明   ]  [整幅加工特写]
[主要操作     ]  [缩略图和前后切换按钮]
[精选产品][精选产品][精选产品][精选产品]

手机网站                         手机后台
[品牌] [搜索] [语言] [菜单]      [菜单] [当前栏目] [账号]
[标题、说明和主要操作]            [筛选、查询与操作]
[零件图片和切换控件]              [列表或明细]
[两列精选产品]                   [概览] [询盘] [产品] [新闻]

桌面后台
[分组侧栏] [当前页面标题             操作]
[导航图标] [筛选、表格、分页或表单       ]
```

- 网站主体最大宽度 80rem，移动端精选产品采用两列，含询价控件的目录采用单列。后台在 64rem 以下通过菜单和常用标签导航。编辑员只看到产品相关入口。
- 导航栏保留品牌、站内搜索和语言切换。首页、产品展示、关于我们、公司动态、联系我们分别对应 House、Box、Building2、Newspaper、Mail。动态菜单支持自选图标与旧版图标名映射。当前栏目使用加粗文字、指示线及 `aria-current`。手机菜单保留图标和文字。
- 后台用 shadcn/ui 和 Radix 的对话框、选择器、按钮等控件，配合 Lucide。危险操作需确认。导航可用鼠标拖动或上下按钮调整顺序。
- 首页使用 GSAP 做轻微的镜头推进，Motion 处理缩略图选中框、工艺折叠区和列表位置。轮播由访客操作，支持触摸、方向键和按钮，无自动播放。没有需要三维模型的交互，未加载 Three.js。
- 首页、产品目录、关于页和联系页使用整幅深色摄影背景，顶部导航在滚动后切换为带模糊效果的实色层。文字位于图片暗部，窄屏会调整图片位置。新闻页以浅色编辑区和首篇文章的深色面板区分层级，正文使用限制行宽的阅读区。
- 桌面后台采用深色固定侧栏和高对比度的选中项。手机后台保留底部常用入口。询盘列表和仪表盘可直接打开邮件设置，收件地址、暂停状态、缺失配置及测试结果均以文字传达。

## 视觉变量与辅助功能

公共变量位于 [globals.css](src/app/globals.css)。使用系统字体，中文优先苹方或微软雅黑，日语优先 Hiragino Sans 或 Yu Gothic。正文以 rem 为单位，主要标题用 clamp 调整。按钮与输入框基础圆角 0.875rem。高频触控目标在紧凑或触摸布局中至少 44 CSS 像素。页面适配安全区、键盘焦点、跳过导航、降低动态效果、降低透明度和增强对比度偏好。

| CSS 变量 | 浅色 | 深色 | 用途 |
| --- | --- | --- | --- |
| `--bg` | `#ffffff` | `#101216` | 页面 |
| `--bg-grouped` | `#f5f6f8` | `#191c22` | 分组 |
| `--bg-cell` | `#ffffff` | `#20242b` | 内容面板 |
| `--label` | `#15181f` | `#f4f6fa` | 正文 |
| `--label-2` | `#505967` | `#b3bdcb` | 次要文字 |
| `--placeholder` | `#5c6574` | `#afb9c8` | 输入提示 |
| `--accent-text` | `#175cd3` | `#86b8ff` | 链接与主按钮 |
| `--accent-fill` | `#175cd3` | `#185dca` | 选中状态 |
| `--red-fill` | `#bf2933` | `#bf2933` | 危险操作 |

### 对比度核查

以下为 apple-design 的 contrast.mjs 对 CSS 语义颜色组合的计算结果。数值为对比度比值，不能代替对上传图片、透明叠层和每个页面的人工审查。

| 文字与背景 | 浅色 | 深色 |
| --- | ---: | ---: |
| 正文与分组背景 | 16.43 | 15.77 |
| 次要文字与面板 | 7.08 | 8.20 |
| 次要文字与分组背景 | 6.55 | 8.99 |
| 占位符与输入区 | 5.20 | 6.67 |
| 白色文字与蓝色填充 | 5.99 | 6.07 |
| 强调文字与浅着色背景 | 5.29 | 6.49 |
| 强调文字与面板 | 5.99 | 7.65 |
| 白色文字与危险按钮 | 5.87 | 5.87 |

### 固定深色区域

| 元素 | 前景色 | 背景色 | 对比度 |
| --- | --- | --- | ---: |
| 首页主要操作 | #ffffff | #155ed4 | 5.86 |
| 后台选中项 | #ffffff | #175dd2 | 5.94 |
| 侧栏菜单 | #dbe4f1 | #0e1b2d | 13.50 |
| 侧栏分组名 | #9cacc1 | #0e1b2d | 7.49 |
| 动态摘要 | #ccd8ec | #0a1525 | 12.73 |
| 头图说明底色 | #dde6f2 | #070e17 | 15.38 |

运行 `node <apple-design>/scripts/contrast.mjs src/app/globals.css --tokens DESIGN_SPECS.md` 可核对上表中的 CSS 变量。照片区域需结合实际图片和遮罩复核。

## 设计依据

使用 apple-design 随附的 Apple Human Interface Guidelines 参考资料。以下列出参考章节与网页中的具体选择。尺寸、断点、品牌色和行业图形为本项目设定。网站使用 Lucide 及浏览器原生语义，保留企业采购流程所需的顶部导航、筛选列表和表格。

- `layout.md` 的 Adaptability 和 `lists-and-tables.md` 的 Content 指导窄屏重排与分组。
- `typography.md` 的 Using system fonts 和 `buttons.md` 的 Best practices 用于字体与触控尺寸。Web 端以 44 CSS 像素作为主要触控目标。
- `materials.md` 的 Liquid Glass 指导导航与内容分层。仅导航使用半透明背景，表单与列表保持实色。
- `accessibility.md` 的 Vision 和 `dark-mode.md` 的 Best practices 用于语义色、状态文字及焦点。选中和未读状态有额外的字重、图标或文字提示。
- `motion.md` 的 Best practices 用于可选动效。偏好减少动态效果时停用 GSAP 入场并缩短过渡。

## 示例图来源

下列配图为生成的视觉示例，已经转换为 WebP。后台设置的自定义图片优先显示。正式发布前请核实设备、产品、资质和公司资料。未填写的统计数字与发展历程不展示示例业绩。

| 场景 | 本地配图 |
| --- | --- |
| 首页轮播和登录页 | [叶轮铣削](public/images/honest-milling.webp)、[车削法兰](public/images/honest-turning.webp)、[滚齿](public/images/honest-hobbing.webp) |
| 产品目录 | [金属零件组合](public/images/honest-portfolio.webp) |
| 关于我们 | [三坐标探针与零件](public/images/honest-inspection.webp) |
| 联系页和询价引导 | [加工图纸与量具](public/images/honest-drawing.webp) |

<details>
<summary>图片路径和生成提示词</summary>

### [public/images/impeller.webp](public/images/impeller.webp)

Use case: product-mockup. Create an ultra premium studio product photograph, widescreen 3:2 landscape composition, of ONE dramatic perfectly milled silver titanium centrifugal compressor wheel impeller, a beautiful mechanical sculpture. A shiny 5-axis CNC machined compressor impeller with 12 elegantly sweeping twisted highly curved long razor thin machined vanes and smaller splitter blades, rising around a tall smooth central boss with a precisely bored hole. A sleek stepped circular machined cylindrical base. Suspended in mid-air 15cm above a faint shadow at a dynamic tilted three-quarter perspective, the shaft points towards upper LEFT and slightly towards viewer, so we see down into the entire spiral, and side of the chunky base at bottom right. Visible fine CNC parallel toolpath striations in bright metal, mirror-polished bevels, with luminous white highlights and deep graphite blue-black reflections between blades creating an exquisitely crisp, high contrast, realistic sense of volume. Cool, neutral silver, very subtle icy blue reflected light. Pristine premium Apple hardware keynote style. Isolated on a seamless pale almost-white silver #f8fafc studio cyclorama background with a soft realistic diffused cast shadow underneath and to right, no horizon line. Complete object in frame centered horizontally and vertically occupying ONLY the middle 60% of image height, zoomed out, keep at least 20% empty margin on top AND 20% empty margin on the bottom for copy. Razor-sharp focus across entire object. No extra parts, no text, no graphics, no watermark, no logos, no labels, no decorative elements, no frame.

### [public/images/workshop.webp](public/images/workshop.webp)

Use case: photorealistic-natural. A luxurious industrial editorial photograph, landscape 3:2, close up inside a pristine industrial five-axis CNC machining center, huge silver vertical spindle descends from the top of frame to a precision end mill cutting the rim of a freshly machined shiny aluminum part clamped on a bed of curled silver chips, slivers of metal in foreground. In background soft focus a second spindle, distant linear light strips and factory machinery, hints of cobalt blue, industrial steel and white ceiling. Natural high contrast directional cool lighting from left, very sharp details of the metal machining, slight mist catches light, crisp whites, graphite shadows, premium blue grey tones. Focus at center on end mill and aluminum part. No people no sparks no logos no text no borders.

### [法兰](public/images/flange.webp)、[齿轮](public/images/gear.webp)、[镜头转接环](public/images/lens.webp)、[歧管](public/images/manifold.webp)

Use case: product-mockup. A pristine 2 by 2 contact sheet of FOUR SEPARATE luxury industrial catalog studio product photographs occupying four precisely EQUAL rectangular quadrants, each quadrant has exactly one different complete machined metal object. Landscape 3:2 canvas, edge to edge composition, with no frames, no gutters, no borders, no lines, no labels or text. Each object fills 70% of the HEIGHT of its quadrant, perfectly centered, three-quarter perspective, entire object fully visible with pure empty space on every side. Each of four seamless studio tabletop backgrounds is the same very pale cool gray #f4f5f7 with a soft cast shadow. Top left: intricate shiny satin silver milled aluminum hollow cylinder with flanged base and array of precision countersunk drilled holes in concentric circles, very detailed. Top right: a single bronze gold tone metallic finely machined helical gear with a shiny central bore and evenly spaced angled gear teeth. Bottom left: black anodized aluminum camera lens mounting ring with fine knurling, ridges and stepped inner barrel structure, angled. Bottom right: intricate rectangular silver billet aluminum CNC machined manifold block with a beautiful complex layout of deep milled rectangular pockets and threaded holes. Photorealistic Apple hardware keynote aesthetic, bold tonal contrast, bright metallic glints and deep charcoal reflections, extremely detailed, ray traced, crisp, beautiful soft natural studio light coming from upper left, no distracting colors. Nothing else, no written words, no grids.

</details>
