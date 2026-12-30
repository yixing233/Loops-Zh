# Loops 中文助手

为 [Google Stitch Loop](https://stitch.google.com/loop/) 提供简体中文界面的非官方 Manifest V3 扩展。Edge 和 Chrome 可直接加载 `extension` 文件夹，无需构建。

## 安装与切换

1. 在 [GitHub Releases](https://github.com/yixing233/Loops-Zh/releases/latest) 下载以 `Loops-Zh-v` 开头的 ZIP 安装包，例如 `Loops-Zh-v0.3.3.zip`，解压到一个长期保留的文件夹中。
2. 在 Edge 地址栏输入 `edge://extensions`，Chrome 用户打开 `chrome://extensions`。
3. 开启「开发人员模式」，点击「加载解压缩的扩展」或「加载已解压的扩展程序」。
4. 选择解压后直接包含 `manifest.json` 的文件夹。如果下载的是源码，请选择其中的 **`extension`** 文件夹。
5. 刷新已打开的 Stitch Loop 页面。默认启用中文，点击扩展图标可在中文和英文间切换。设置对当前浏览器配置文件的全部 Loop 标签页生效。

更新文件后，在扩展管理页点击本扩展的重新加载按钮，再刷新 Loop 页面。

工具栏上的绿色“中”表示已启用中文，蓝灰色“EN”表示显示英文。将鼠标移到图标上可以查看点击后会切换到哪种语言。

![深浅色工具栏上的中文与英文图标](artwork/preview.png)

## 翻译范围

覆盖优化目标、建议、任务、对话控件、上下文、技能、集成和工作区设置等界面。产品名保留 Stitch Loop，Loop 译为“优化目标”，Task 译为“任务”。

内置目标模板和技能名称会显示中文，集成目录保留产品名并翻译说明。固定文案使用本地词典。建议正文、方案摘要、目标说明、指标和测量方法优先匹配本地规则，其余英文片段交给浏览器内置的 Translator API。中文开关同时控制两种翻译。

悬浮提示、引用来源、按钮的辅助标签和展开后的指标说明共用翻译规则。例如，“未达标的成功准则数”按准则去重，“违规总次数”按每次出现计数。性能指标会区分总耗时、耗时中位数和压缩前的包体积。

## 动态翻译

- 首次使用时，浏览器可能需要下载英译中语言包。打开一条建议并在页面内点击一次，等待浏览器完成下载。长文会逐段更新。浏览器不支持该 API 或模型不可用时，固定界面和匹配本地规则的内容仍可汉化，其余内容保留原文。
- 代码块、行内代码、编辑器、对话正文和自定义目标标题保留原文。扩展会保护识别出的项目名、分支名、文件路径、请求地址、常见构建命令和代码标识符。含行内代码的句子会优先整句翻译，若模型改变代码顺序，则按文本片段翻译，保留原有代码节点。
- 名称识别依赖页面标记和常见命名格式。缺少标记且与普通单词同名的项目可能误译。混合中英文、疑似代码、过长或无法可靠还原占位符的片段可能保留原文。请点击工具栏图标切回英文核对重要内容。

## 权限与数据

- 扩展在 `stitch.google.com/loop` 和 `stitch.google.com/u/<数字>/loop` 路径及其子页面运行。
- Stitch Loop 的界面嵌在 `jules-web.uc.r.appspot.com` 中。扩展需要匹配该来源，并在确认外层是 Stitch Loop 后才启用翻译。单独访问该域名时不会翻译。
- 仅用 `chrome.storage.local` 保存语言开关。内嵌页通过扩展内部消息将待译片段交给同一标签页的顶层脚本，在本机使用浏览器模型翻译。译文仅缓存在当前页面内存里，扩展不把正文上传到外部翻译服务。

## 开发与验证

图标的 SVG 源文件位于 `artwork/`。扩展已包含各尺寸 PNG。修改图标时，在可用 `@resvg/resvg-js@2.6.2` 的开发环境中运行 `node artwork/render.cjs` 重新导出。

界面词典在 `extension/zh-CN.js`，集成工具的说明在 `extension/integrations.js`。运行时会合并多余空白，并统一英文撇号和省略号后再匹配。含计数、日期和动态辅助标签的规则在 `extension/content.js`。

指标、提示和技术术语规则在 `extension/chinese.js`。动态翻译和标识符保护在 `extension/dynamic.js`，同一标签页内的消息转发在 `extension/background.js`。中文规则测试使用 Node.js。浏览器测试用 Python Playwright 和 Chromium 在临时配置中加载扩展，无需 Google 账号。动态测试用模拟模型验证消息传递、名称保护、代码顺序和异步还原，实际翻译质量需在支持 Translator API 的浏览器中核对。

```sh
node --test tests/chinese.test.js
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
python tests/dynamic.py
```

## 开源协议

本项目采用 [MIT License](LICENSE)。

## 友情链接

- [LINUX DO](https://linux.do/) · 真诚、友善、团结、专业
