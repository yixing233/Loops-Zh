// Shared by visible copy, hover cards and accessible labels.
const loopChinese = (() => {
  const dimensions = {
    Impact: "影响程度", Scope: "改动范围", Risk: "风险等级", Priority: "优先级",
    Confidence: "置信度", Complexity: "复杂度", Effort: "工作量", Severity: "严重程度",
  };
  const levels = {
    Critical: "严重", High: "高", Medium: "中等", Moderate: "中等", Low: "低",
    Large: "大", Small: "小", Minimal: "极小", Unknown: "未知", None: "无",
  };
  function hint(value) {
    let m = /^(\w+):\s*(\w+)$/.exec(value);
    if (m && Object.hasOwn(dimensions, m[1]) && Object.hasOwn(levels, m[2])) {
      return dimensions[m[1]] + "：" + levels[m[2]];
    }
    m = /^Citation (\d+)(?:: (\d+) sources?)?$/.exec(value);
    if (m) return "引用 " + m[1] + (m[2] ? "（" + m[2] + " 个来源）" : "");
    m = /^(\d+) (sources?|unread comments?|files? changed)$/.exec(value);
    if (m) return m[1] + (m[2].startsWith("source") ? " 个来源" :
      m[2].startsWith("unread") ? " 条未读评论" : " 个文件有改动");
    m = /^(Show|View) all (\d+) (tasks?|suggestions?|comments?|solutions?)$/i.exec(value);
    if (m) {
      const unit = { task: " 个任务", suggestion: " 条建议", comment: " 条评论", solution: " 个方案" };
      return "查看全部 " + m[2] + unit[m[3].toLowerCase().replace(/s$/, "")];
    }
    m = /^Go to page (\d+)$/.exec(value);
    if (m) return "转到第 " + m[1] + " 页";
    m = /^Issued (\d{1,2}) (\d{1,2})月 (\d{4})(.*)$/.exec(value);
    if (m) return "发布于 " + m[3] + "年" + m[2] + "月" + m[1] + "日" + m[4];
  }

  // Only parse complete, known measurement phrases. Keep captured identifiers,
  // numeric strings, units and repository names verbatim.
  const metrics = [
    [/^Build (\S+) \(branch (\S+)\) with (.+?), seed a temporary (\w+) database via (\S+) and (\S+) with ([\d,]+) users, ([\d,]+) devices, and ([\d,]+) entries \((\w+=\d+), every (\d+)(?:st|nd|rd|th) row an image\), then time ([\d,]+) ([\w.]+\([^)]*\)) calls, ([\d,]+) ([\w.]+\([^)]*\)) calls, and ([\d,]+) sequential ([\w.]+\([^)]*\)) calls using (\S+) and report total elapsed milliseconds\.$/,
      "用 $3 构建 $1 的 $2 分支。通过 $5 和 $6 向临时 $4 数据库写入 $7 个用户、$8 台设备和 $9 条记录（$10，每 $11 条中有一条是图片）。用 $18 计时，调用 $13 共 $12 次、$15 共 $14 次，再依次调用 $17 共 $16 次，记录总耗时（毫秒）。"],
    [/^Build (\S+) \(branch (\S+)\), start an in-process HTTP server wrapping (\S+) with a deterministic (\d+)x(\d+) (\w+ \w+) uploaded via (\S+), warm up one batch of (\d+) concurrent ([A-Z]+ \/\S+) requests, then measure (\d+) batches of (\d+) concurrent requests with (\S+) and record the median batch duration in milliseconds\.$/,
      "构建 $1 的 $2 分支，在进程内启动由 $3 处理请求的 HTTP 服务。通过 $7 上传一张内容固定的 $4×$5 $6 图片。先并发发起 $8 个 $9 请求进行预热，再用 $12 测量 $10 批请求的耗时，每批并发 $11 个。记录各批次耗时的中位数（毫秒）。"],
    [/^Failing (WCAG [\d.]+ A\/AA) Success Criteria$/i, "未达标的 $1 成功准则数"],
    [/^Automated (WCAG [\d.]+ A\/AA) Violations$/i, "自动检测发现的 $1 违规项数"],
    [/^(.+ )?SQLite query and batch delete latency$/i, "$1SQLite 查询与批量删除耗时"],
    [/^(.+ )?(\d+)-way concurrent thumbnail latency$/i, "$1$2 个并发缩略图请求的耗时"],
    [/^(.+ )?web (JS|JavaScript|CSS) bundle size$/i, "$1网页端 $2 包体积"],
    [/^(.+ )?(JS|JavaScript|CSS) bundle size$/i, "$1$2 包体积"],
    [/^High-severity \((P\d+\/P\d+)\) security scan findings$/i, "安全扫描发现的高危问题数（$1）"],
    [/^Total security scan findings$/i, "安全扫描发现的问题总数"],
    [/^Count of distinct WCAG ([\d.]+) Level A and AA success criteria with confirmed defects across (.+) frontends\.$/i,
      "统计 $2 前端中确认未达标的 WCAG $1 A 级和 AA 级成功准则，同一条准则只计一次。"],
    [/^Total ([\w.-]+) WCAG ([\d.]+) Level A and AA violation instances across the (\w+) primary (.+) routes and console tabs\.$/i,
      "统计 $1 在 $4 的 $3 个主要路由和控制台标签页中检出的 WCAG $2 A 级和 AA 级违规总次数。"],
    [/^Total runtime of ([\d,]+) ([\w.]+) lookups, ([\d,]+) ([\w.]+) pages, and ([\d,]+) sequential ([\w.]+) calls against a ([\d,]+)-row (.+) database\.$/i,
      "在包含 $7 行数据的 $8 数据库中，统计执行 $1 次 $2 查询、用 $4 读取 $3 页数据、依次调用 $6 共 $5 次的总耗时。"],
    [/^Median wall-clock time for ([\d,]+) concurrent ([A-Z]+ \/\S+) requests on a (\d+)[x×](\d+) (\w+) in (\S+)\.$/,
      "在 $6 中，针对一张 $3×$4 的 $5 图片并发发起 $1 个 $2 请求，统计实际耗时的中位数。"],
    [/^Total uncompressed size of production (JavaScript|CSS) assets built by (\S+) for (\S+) \(branch ([^)]+)\)\.$/i,
      "统计 $2 为 $3（$4 分支）构建的生产环境 $1 文件在压缩前的总体积。"],
    [/^Tracks SQLite indexing and batch write efficiency\.$/i, "用于衡量 SQLite 索引和批量写入的效率。"],
    [/^Tracks image I\/O and thumbnail caching efficiency\.$/i, "用于衡量图片读写和缩略图缓存的效率。"],
    [/^Tracks frontend payload size and code-splitting health\.$/i, "用于评估前端资源体积和代码拆分效果。"],
    [/^Number of (P\d+) and (P\d+) security findings identified by the codebase-wide entry-point security scan across all connected workspace repositories \(excluding vulnerable dependency versions\)\.$/i,
      "扫描工作区已连接的所有仓库中的代码入口，统计发现的 $1 和 $2 级安全问题，不含依赖版本漏洞。"],
    [/^Total number of reachable application security findings \((P\d+) through (P\d+)\) identified by the codebase-wide entry-point security scan across all connected workspace repositories\.$/i,
      "扫描工作区已连接的所有仓库中的代码入口，统计可触发的应用安全问题总数（$1 至 $2）。"],
  ];
  function metric(value) {
    const parts = value.split(/(?<=\.)\s+(?=Tracks )/);
    if (parts.length > 1) {
      const sentences = parts.map(metric);
      if (sentences.every(Boolean)) return sentences.join("");
      return;
    }
    const scope = /^((?:Failing|Automated) WCAG [^(]+) \((.+)\)$/i.exec(value);
    if (scope) {
      const name = metric(scope[1]);
      if (name) return name + "（" + scope[2].replace(/ Frontends$/i, " 前端") + "）";
    }
    const timing = /^(Average|Median|P\d{2}(?:\.\d+)?) (load time|response time|latency|request duration)(?: for (.+))?$/i.exec(value);
    if (timing) {
      const stat = timing[1].toLowerCase();
      const name = { "load time": "加载耗时", "response time": "响应时间", latency: "延迟", "request duration": "请求耗时" };
      return (timing[3] ? timing[3] + " " : "") + (stat === "average" ? "平均" :
        stat === "median" ? "" : timing[1] + " ") + name[timing[2].toLowerCase()] + (stat === "median" ? "中位数" : "");
    }
    for (const [pattern, format] of metrics) {
      if (!pattern.test(value)) continue;
      let result = value.replace(pattern, format);
      if (value.startsWith("Count of distinct WCAG")) {
        result = result.replace(/ \((origin\/[^)]+)\)/g, "（$1）").replace(/） and /g, "）和 ")
          .replace("） 前端中", "）前端中");
      }
      const numbers = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
      return result.replace(/(\w+) 个主要路由/, (all, word) =>
        numbers.includes(word) ? (numbers.indexOf(word) + 1) + " 个主要路由" : all);
    }
  }

  // Short technical phrases where English words like "block" and "hash"
  // function as verbs. Preserve subjects, tool names and rule IDs as written.
  const phrases = [
    [/^Cold start(?:up)? hashes (?:the )?full (.+) synchronously$/i, "冷启动时会同步计算整个 $1 的哈希值"],
    [/^(\S+) draws? block on synchronous telephony IPC$/, "同步调用电话服务的 IPC 接口会阻塞 $1 绘制"],
    [/^Setting lookups clone config map every frame$/, "每帧读取设置时都会复制整张配置表"],
    [/^Top bar rescans view hierarchy every frame$/i, "顶栏每帧都会重新遍历视图层级"],
    [/^Web dashboard over-fetches images and full sync state$/i, "网页控制台请求了过多图片和全量同步状态"],
    [/^Server (\w+) scans and unbatched deletes slow sync$/i, "服务端的 $1 扫描和逐条删除操作拖慢了同步速度"],
    [/^Sync disk I\/O and uncached thumbnails stall server$/i, "同步磁盘 I/O 和未缓存的缩略图会阻塞服务器"],
    [/^Always-on watchdogs trigger repeated status bar relayouts$/i, "持续运行的监控程序会导致状态栏反复重新布局"],
    [/^Streaming deltas trigger quadratic string and UI work$/i, "流式增量更新使字符串处理和 UI 刷新的开销呈平方级增长"],
    [/^Terminal recomputes unused transcript snapshot on UI thread$/i, "终端在 UI 线程上重复生成用不到的会话快照"],
    [/^Startup connect stalls on sequential RPCs and delays$/i, "串行 RPC 调用和等待拖慢了启动时的连接过程"],
    [/^(\S+) reports (\d+) critical ([\w-]+) and (\d+) critical ([\w-]+) violations across (\S+) tabs$/,
      "$1 在 $6 的各个标签页中检出 $2 项严重的 $3 问题和 $4 项严重的 $5 问题"],
    [/^(\S+) renders icon-only buttons and (\S+) controls without (aria-label) or (<label>)$/,
      "$1 中的纯图标按钮和 $2 控件缺少 $3 或 $4"],
    [/^(\S+) renders target device Select with a visual div instead of a programmatic label$/,
      "$1 中的目标设备 Select 只用 div 显示文字，缺少可供程序识别的标签"],
    [/^(\S+) groups (\d+) pairing code inputs in a plain div without fieldset or (role=['"]group['"])$/,
      "$1 把 $2 个配对码输入框放在普通 div 中，未使用 fieldset 或 $3 标明分组"],
  ];
  function technicalCopy(value) {
    const citations = value.split(/, (?=\S+:\d+(?:-\d+)? )/);
    if (citations.length > 1) {
      const items = citations.map(technicalCopy);
      if (items.every(Boolean)) return items.join("。");
      return;
    }
    for (const [pattern, format] of phrases) {
      if (pattern.test(value)) return value.replace(pattern, format);
    }
  }

  // Run before restoring masked code, so substitutions cannot modify it.
  function polish(source, text) {
    if (/accessib|screen reader|WCAG|aria-|unlabeled|automated audit|fieldset|programmatic label|semantic OTP|axe-core|pairing code/i.test(source)) {
      text = text.replace(/(?:可访问|可访问的|辅助功能的|可访问性)名称/g, "无障碍名称")
        .replace(/可访问性|无障碍性/g, "无障碍")
        .replace(/(?:未来的?)?无障碍回归/g, "无障碍问题复发")
        .replace(/(?:屏幕阅读器|读屏软件)用户在\s*(.+?)\s*上听到未标记的按钮和输入[，,]\s*阻止/g,
          "使用屏幕阅读器时，用户无法辨认 $1 上没有标签的按钮和输入框，因而无法完成")
        .replace(/屏幕阅读器和键盘用户/g, "使用屏幕阅读器或键盘的用户")
        .replace(/配对输入(?!框)/g, "配对码输入框")
        .replace(/配对代码输入/g, "配对码输入框")
        .replace(/唯一的失败成功标准/g, "未达标的成功准则数（去重）")
        .replace(/每个不同的 A 级或 (AA|ZXQ\d+XZ) 标准/g, "每条 A 级或 $1 级成功准则")
        .replace(/轻量模式/g, source.includes("light mode") ? "浅色模式" : "轻量模式")
        .replace(/在 (ZXQ\d+XZ) 以浅色模式打开无头/g, "以 $1 分辨率和浅色模式启动无头")
        .replace(/\(登陆\)/g, /\blanding\b/i.test(source) ? "（落地页）" : "（登录）")
        .replace(/模拟的经过身份验证的/g, "模拟登录后的")
        .replace(/失败的 (ZXQ\d+XZ) 节点实例总数相加/g, "未通过检测的 $1 节点数相加")
        .replace(/表单输入(?:字段)?(?!框)/g, "输入框")
        .replace(/自动(?:化)?审计/g, "自动检测").replace(/违规行为/g, "违规项")
        .replace(/自动检测在(.+?)中报告\s*(?=\d)/g, "自动检测发现，$1中有 ")
        .replace(/(\d+) 个严重的 /g, "$1 项严重的 ")
        .replace(/可视化工具提示/g, "视觉提示").replace(/编程标签/g, "可供程序识别的标签")
        .replace(/省略了可供程序识别的标签/g, "缺少可供程序识别的标签")
        .replace(/缺乏组语义/g, "未按语义分组")
        .replace(/强制执行所需的无障碍名称/g, "确保每个控件都有无障碍名称")
        .replace(/将([^，。]+?)包装在语义字段集和图例中/g, "用 fieldset 和 legend 为$1分组并添加说明")
        .replace(/字段集和图例分组/g, "由 fieldset 和 legend 定义的表单分组")
        .replace(/添加具有语义 (ZXQ\d+XZ) 分组的共享 (.+?) 包装器/g, "封装可复用的 $2 组件，并对 $1 输入框进行语义分组")
        .replace(/在受影响的页面之间添加直接的/g, "在相关页面直接添加");
      if (/axe-core|WCAG/i.test(source) && /\bHome\b/i.test(source)) {
        // Restrict tab names to counts inside audit summaries.
        text = text.replace(/(\d+)\s*个(?:在)?(家庭|主页|记录|文件|设置)(?:上)?(?=[，,、)）])/g,
          (_, count, page) => "“" + (page === "家庭" ? "主页" : page) + "”页 " + count + " 项")
          .replace(/对所有 (\d+) 个控制台选项卡的自动 (ZXQ\d+XZ) 审核记录了/g,
            "$2 自动检查了全部 $1 个控制台标签页，发现 ")
          .replace(/个严重标签违规/g, "项严重的标签问题")
          .replace(/所有 (ZXQ\d+XZ (?:[\d.]+|ZXQ\d+XZ) A 级 ZXQ\d+XZ (?:[\d.]+|ZXQ\d+XZ)) 都失败/g,
            "这些问题均违反 $1");
      }
    }
    if (/contrast|focus|keyboard|text alternative|QR code|landmark/i.test(source)) {
      text = text.replace(/对比度失败/g, "对比度不达标").replace(/严重对比度故障/g, "严重的对比度问题")
        .replace(/捕获焦点并阻挡键盘控件/g, "中焦点无法移出，部分控件无法用键盘操作")
        .replace(/阻止核心控件上的键盘导航/g, "的核心控件无法用键盘导航")
        .replace(/对比度、焦点和目标尺寸都失败了/g, "对比度、焦点指示和点击目标尺寸均不达标")
        .replace(/缺少地标、标题和焦点环/g, "缺少地标区域、标题和焦点指示框")
        .replace(/缺乏文本替代品/g, "缺少替代文本").replace(/键盘陷阱/g, "键盘焦点陷阱")
        .replace(/(ZXQ\d+XZ) 代码缺少替代文本/g, "$1 码缺少替代文本");
    }
    if (/latency|performance|over-fetching|bottleneck/i.test(source)) {
      text = text.replace(/损害延迟/g, "增加延迟").replace(/数据库和网络瀑布/g, "数据库和网络请求的串行等待")
        .replace(/冗余重新计算/g, "重复计算")
        .replace(/算法循环/g, "中的循环").replace(/停滞/g, "阻塞");
    }
    if (/npm|bundle size/i.test(source)) {
      text = text.replace(/字节大小相加/g, "字节数相加").replace(/四舍五入到小数点后 (\d+) 位/g, "四舍五入保留 $1 位小数");
    }
    if (/latency|runtime|bundle size|wall.clock|response time|requests?|throughput|percentile/i.test(source)) {
      text = text.replace(/第\s*(\d+(?:\.\d+)?)\s*百分位(?:数值|数|值)?/g, "第 $1 百分位数")
        .replace(/请求潜伏期|请求等待时间/g, "请求延迟")
        .replace(/响应时间的中值/g, "响应时间中位数")
        .replace(/平均值响应时间/g, "平均响应时间")
        .replace(/未压缩的总大小/g, "压缩前的总体积");
    }
    if (/\bTracks /i.test(source)) text = text.replace(/(^|。)跟踪(?=[\u3400-\u9fff ])/g, "$1用于跟踪");
    if (/wall.clock|latency|bundle|code.splitting|payload|throughput|batch delet|cold start/i.test(source)) {
      text = text.replace(/墙上时钟时间|挂钟时间|墙钟时间/g, "实际耗时")
        .replace(/(?:捆绑包|包裹)大小/g, "包体积").replace(/代码分割健康(?:状况|度)?/g, "代码拆分效果")
        .replace(/有效载荷大小/g, "传输数据量").replace(/成批删除/g, "批量删除");
    }
    return text.replace(/约束和护栏/g, "约束与限制").replace(/(?<=[\u3400-\u9fff])\.$/, "。");
  }
  return { hint, metric, technicalCopy, polish };
})();
