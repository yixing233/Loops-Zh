const assert = require("node:assert/strict");
const test = require("node:test");
const vm = require("node:vm");
const fs = require("node:fs");
const source = fs.readFileSync(require.resolve("../extension/chinese.js"), "utf8");
const { hint, metric, technicalCopy, polish } = vm.runInNewContext(source + "\nloopChinese");

test("labels and user-defined names", () => {
  assert.equal(hint("Impact: High"), "影响程度：高");
  assert.equal(hint("Citation 12: 1 source"), "引用 12（1 个来源）");
  assert.equal(hint("Go to page 10"), "转到第 10 页");
  assert.equal(hint("Scope: Sample Project"), undefined);
  assert.equal(metric("Sample Project"), undefined);
});

test("distinct criteria and total occurrences have different units", () => {
  assert.equal(metric("Failing WCAG 2.2 A/AA Success Criteria (Demo Frontends)"),
    "未达标的 WCAG 2.2 A/AA 成功准则数（Demo 前端）");
  assert.equal(metric("Automated WCAG 2.2 A/AA Violations (Demo Web)"),
    "自动检测发现的 WCAG 2.2 A/AA 违规项数（Demo Web）");
  assert.equal(metric("Count of distinct WCAG 2.2 Level A and AA success criteria with confirmed defects across Demo Web (origin/web) and Demo Desktop (origin/desktop) frontends."),
    "统计 Demo Web（origin/web）和 Demo Desktop（origin/desktop）前端中确认未达标的 WCAG 2.2 A 级和 AA 级成功准则，同一条准则只计一次。");
  assert.equal(metric("Total axe-core WCAG 2.2 Level A and AA violation instances across the six primary Demo Web routes and console tabs."),
    "统计 axe-core 在 Demo Web 的 6 个主要路由和控制台标签页中检出的 WCAG 2.2 A 级和 AA 级违规总次数。");
});

test("time, size, percentiles and units", () => {
  assert.equal(metric("Demo SQLite query and batch delete latency"), "Demo SQLite 查询与批量删除耗时");
  assert.equal(metric("Demo 16-way concurrent thumbnail latency"), "Demo 16 个并发缩略图请求的耗时");
  assert.equal(metric("Demo web JS bundle size"), "Demo 网页端 JS 包体积");
  assert.equal(metric("P99.9 latency for Demo"), "Demo P99.9 延迟");
  assert.equal(metric("Median response time"), "响应时间中位数");
  assert.equal(metric("Total runtime of 27 findId lookups, 8 loadPage pages, and 12 sequential removeItem calls against a 2,500-row Demo SQLite database. Tracks SQLite indexing and batch write efficiency."),
    "在包含 2,500 行数据的 Demo SQLite 数据库中，统计执行 27 次 findId 查询、用 loadPage 读取 8 页数据、依次调用 removeItem 共 12 次的总耗时。用于衡量 SQLite 索引和批量写入的效率。");
  assert.equal(metric("Total uncompressed size of production JavaScript assets built by Vite for team/demo (branch feature/web). Tracks frontend payload size and code-splitting health."),
    "统计 Vite 为 team/demo（feature/web 分支）构建的生产环境 JavaScript 文件在压缩前的总体积。用于评估前端资源体积和代码拆分效果。");
  assert.equal(metric("Total security scan findings"), "安全扫描发现的问题总数");
  assert.equal(metric("High-severity (P0/P1) security scan findings"), "安全扫描发现的高危问题数（P0/P1）");
});

test("glossary stays in context", () => {
  assert.equal(polish("Automated audits", "自动审计报告 ZXQ1XZ 违规行为。"), "自动检测报告 ZXQ1XZ 违规项。");
  assert.equal(polish("Audit log", "自动审计报告。"), "自动审计报告。");
  assert.equal(polish("axe-core findings (5 on Home, 3 on Files)", "（5 个在家庭上，3 个文件）"), "（“主页”页 5 项，“文件”页 3 项）");
  assert.equal(polish("Home directories", "共享了 3 个文件。"), "共享了 3 个文件。");
  assert.equal(technicalCopy("src/A.ts:4-6 renders target device Select with a visual div instead of a programmatic label, src/B.ts:12-20 groups 3 pairing code inputs in a plain div without fieldset or role='group'"),
    "src/A.ts:4-6 中的目标设备 Select 只用 div 显示文字，缺少可供程序识别的标签。src/B.ts:12-20 把 3 个配对码输入框放在普通 div 中，未使用 fieldset 或 role='group' 标明分组");
});

test("method parameters, commands and captures stay intact", () => {
  const query = metric("Build team/demo (branch stable) with npm run build, seed a temporary SQLite database via initDb() and DemoService with 2 users, 8 devices, and 3,400 entries (maxCount=3333, every 2nd row an image), then time 80 search(id, ref) calls, 15 getAll(0, 50, id) calls, and 40 sequential remove(id) calls using performance.now() and report total elapsed milliseconds.");
  assert.equal(query, "用 npm run build 构建 team/demo 的 stable 分支。通过 initDb() 和 DemoService 向临时 SQLite 数据库写入 2 个用户、8 台设备和 3,400 条记录（maxCount=3333，每 2 条中有一条是图片）。用 performance.now() 计时，调用 search(id, ref) 共 80 次、getAll(0, 50, id) 共 15 次，再依次调用 remove(id) 共 40 次，记录总耗时（毫秒）。");
  const image = metric("Build team/demo (branch release), start an in-process HTTP server wrapping route() with a deterministic 1280x800 RGB PNG uploaded via Demo.send, warm up one batch of 2 concurrent GET /test/{key}?thumb=1 requests, then measure 8 batches of 12 concurrent requests with performance.now() and record the median batch duration in milliseconds.");
  assert.match(image, /team\/demo 的 release 分支.+2 个 GET \/test\/\{key\}\?thumb=1 请求.+8 批请求的耗时，每批并发 12 个/);
  assert.equal(technicalCopy("Cold startup hashes full AppBundle.zip synchronously"), "冷启动时会同步计算整个 AppBundle.zip 的哈希值");
  assert.equal(technicalCopy("axe-core reports 12 critical button-name and 8 critical label violations across DemoPage tabs"), "axe-core 在 DemoPage 的各个标签页中检出 12 项严重的 button-name 问题和 8 项严重的 label 问题");
});
