// The top frame owns the on-device model. Translation results live only in
// this page's memory, never in extension storage or the page's JS world.
function serveLocalTranslations(isEnabled) {
  const options = { sourceLanguage: "en", targetLanguage: "zh" };
  const cache = new Map();
  let model;
  let loading;
  let retryAfter = 0;

  async function load() {
    if (typeof Translator === "undefined") return null;
    const state = await Translator.availability(options);
    if (state === "unavailable") return null;
    if (state === "downloadable" && !navigator.userActivation.isActive) return null;
    return Translator.create(options);
  }

  async function translate(text) {
    if (cache.has(text)) return cache.get(text);
    if (!model) {
      if (Date.now() < retryAfter && !navigator.userActivation.isActive) return null;
      loading ??= load().finally(() => { loading = null; });
      model = await loading;
      if (!model) {
        retryAfter = Date.now() + 3000;
        return null;
      }
    }
    const result = await model.translate(text);
    if (cache.size >= 350) cache.delete(cache.keys().next().value);
    cache.set(text, result);
    return result;
  }

  chrome.runtime.onMessage.addListener((msg, sender, respond) => {
    if (msg?.type !== "translate" || sender.id !== chrome.runtime.id || sender.tab ||
        typeof msg.text !== "string" || !isEnabled()) return;
    translate(msg.text).then(respond, () => {
      model = null;
      retryAfter = Date.now() + 3000;
      respond(null);
    });
    return true;
  });
}

function createDynamicTranslator({ remember, original, isEnabled, lookup }) {
  const slots = [
    "beta-insight-title", "beta-loop-task-title", "insight-action-row-title",
    "solution-preview-title", "solution-preview-description",
    "loop-progress-metric-title", "loop-progress-metric-description",
    "loop-progress-metric-method", "loop-detail-objective",
  ];
  const targets = [
    ...slots.flatMap(name => ["[data-slot=" + name + "]", "[data-testid=" + name + "]"]),
    "[data-slot=tooltip-content]", "[role=tooltip]", "[data-testid^='loop-statistics-tooltip-']",
    "[data-slot=popover-content] [data-evidence-id]",
    "#insight-description-body", "[data-testid=loop-detail-objective]",
    "[data-slot=insight-detail-background] header h1",
    "[data-slot=insight-detail-background] [data-slot=detail-collapsible-content]",
    "[data-slot=insight-tabs-content-section] [data-slot=clickable-card] p",
    "[data-slot=insight-investigation-section] .prose", "[data-slot=prd-panel] .prose",
    "[data-slot=prd-panel] [role=heading]", "[data-slot=prd-panel] h1",
    "[data-slot=prd-panel] h3[id]",
    "[data-slot=loop-avatar-container] > .sr-only",
    "[data-slot=loop-statistics] .sr-only", "[data-testid^='loop-statistics-'] > .sr-only",
    "main a[href*='/insights/']", "[data-slot=breadcrumbs] li:last-child",
  ].join(",");
  const metricArea = "[data-slot^=loop-progress-metric-],[data-testid^=loop-progress-metric-],[data-slot=loop-statistics],[data-testid^=loop-statistics-]";
  const uiArea = "[data-slot=tooltip-content],[role=tooltip],[data-slot=popover-content] [data-evidence-id]";
  const exclude = [
    "script", "style", "svg", "pre", "code", "kbd", "samp", "var", "textarea", "input",
    "[translate=no]", ".notranslate", "[contenteditable]:not([contenteditable=false])",
    "[data-lexical-editor]", ".monaco-editor", ".cm-editor", "[role=textbox]",
    "[data-repo-name]", "[data-workspace-name]", "[data-project-name]", "[data-message-id]",
    "[data-testid=chat-panel]", "[data-slot=chat-panel]", "[data-slot=insight-comments-section]",
    "[data-slot=insight-evidence-artifact-content]",
    "a[href^='https://github.com/']", "a[href^='https://gitlab.com/']",
  ].join(",");
  const knownNames = new Set();
  const projectLinks = "[data-repo-name],[data-workspace-name],[data-project-name],a[href*='github.com/'],a[href*='gitlab.com/']";
  // Match whole paths, calls and identifiers before masking individual names.
  const technical = [
    /\x60[^\x60\n]+\x60|https?:\/\/[^\s<>()]+|[\w.+-]+@[\w.-]+\.\w+/,
    /\(branch [^\s)]+\)|\b(?:npm|pnpm|yarn) (?:run [\w:-]+|ci|install|build|test)(?: --[\w-]+)*(?:\s*&&\s*(?:npm|pnpm|yarn) (?:run )?[\w:-]+(?: --[\w-]+)*)*/,
    /\[(?:\s*['"][\w./-]+['"],?)+\s*\]|['"]\/[^\s'"]*['"]|\b[\w$]+=\d+\b|\b\d+x\d+\b/,
    /(?:GET|POST|PUT|PATCH|HEAD|DELETE) \/[^\s,;)]+|[\w-]+=(?:'[^'\n]+'|"[^"\n]+")/,
    /(?:[A-Za-z]:)?(?:\.{0,2}[\\/])?(?:[\w@.-]+[\\/])+[\w@.-]+(?::\d+(?:-\d+)?)?/,
    /(?:--[\w-]+)|<[\w/][^<>\n]*>|\b[\w$.]+\([^()\n]*\)/,
    /\b(?:[\w$]+(?:\.|::|->)[\w$.-]+|[A-Za-z]\w*(?:[a-z][A-Z]|_)\w*|[A-Z]{2,}[\w]*|[A-Za-z]\w*\d+\w*|[a-z]+(?:-[a-z]+)+)\b/,
  ];
  const terms = new Map([
    ["icon-only", "纯图标"], ["compile-time", "编译时"], ["code-splitting", "代码拆分"],
    ["screen-reader", "屏幕阅读器"], ["keyboard-only", "仅使用键盘"],
    ["wall-clock", "实际"], ["render-blocking", "阻塞渲染的"], ["cold-start", "冷启动"],
    ["high-severity", "高危"], ["low-severity", "低危"], ["codebase-wide", "覆盖整个代码库的"],
    ["hot-path", "关键路径"], ["in-process", "进程内"], ["hard-coded", "硬编码的"],
    ["multi-select", "可多选的"], ["single-select", "单选"], ["read-only", "只读"],
    ["over-fetching", "过量获取数据"], ["over-fetches", "过量请求"], ["best-practice-only", "仅涉及最佳实践的"],
    ["auto-probes", "自动探测"], ["entry-point", "入口点"], ["always-on", "持续运行的"],
  ]);
  const marker = /ZXQ(\d+)XZ/gi;
  const queue = new Set();
  let generation = 0;
  let timer;
  let busy = false;
  let waiting = false;

  function learnNames(root) {
    const add = name => {
      if (name && name.length <= 100 && /[a-z]/i.test(name)) knownNames.add(name);
    };
    add(location.pathname.split("/")[2]);
    const links = root.querySelectorAll(projectLinks);
    for (const el of root.matches(projectLinks) ? [root, ...links] : links) {
      if (el.matches("a[href]")) add(el.pathname.split("/")[2]);
      else add(el.textContent.trim());
    }
  }

  function protect(source) {
    const tokens = [];
    const save = word => {
      const branch = /^\(branch ([^\s)]+)\)$/.exec(word);
      if (branch) return "ZXQ" + tokens.push("（" + branch[1] + " 分支）") + "XZ";
      const term = terms.get(word);
      const name = term && [...knownNames].some(n => n.toLowerCase() === word.toLowerCase());
      return "ZXQ" + tokens.push(name ? word : term ?? word) + "XZ";
    };
    const names = [...knownNames].filter(name => source.toLowerCase().includes(name.toLowerCase()))
      .sort((a, b) => b.length - a.length)
      .map(name => name.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g, "\\$&"));
    const pattern = technical.map(re => re.source);
    if (names.length) pattern.unshift("(?<![\\w./-])(?i:" + names.join("|") + ")(?![\\w./-])");
    const text = source.replace(new RegExp(pattern.join("|"), "g"), save);
    return { text, tokens };
  }

  function restore(result, tokens) {
    if (!result || !/[\u3400-\u9fff]/.test(result)) return;
    const used = new Set();
    // Clean spacing around translated terms while all original code is masked.
    const output = result.replace(marker, (raw, id) => {
      const token = tokens[Number(id) - 1];
      if (!token || !/^[（\u3400-\u9fff]/.test(token) || used.has(id)) return raw;
      used.add(id);
      return token;
    }).replace(/(?<=[\u3400-\u9fff）。，]) +(?=[\u3400-\u9fff])/g, "")
      .replace(/ +（/g, "（").replace(/(?<=[\u3400-\u9fff）)]|XZ),\s*/g, "，")
      .replace(/(?<=[a-zA-Z0-9]),\s*(?=[\u3400-\u9fff]|ZXQ)/g, "，")
      .replace(/(?<=[\u3400-\u9fff])\(([^()\n]*[\u3400-\u9fff][^()\n]*)\)/g, "（$1）")
      .replace(/有效负载过量获取数据/g, "不必要的数据请求")
      .replace(/(?<=[\u3400-\u9fff）]|XZ):\s*/g, "：").replace(marker, (_, id) => {
      const token = tokens[Number(id) - 1];
      if (!token || used.has(id)) return "ZXQ";
      used.add(id);
      return token;
    });
    if (used.size === tokens.length && !/ZXQ/i.test(output)) return output;
  }

  function eligible(node) {
    const el = node.parentElement;
    if (!node.isConnected || !el || el.closest(exclude + ",[data-slot=collapsed-evidence-citation]")) return false;
    const area = el.closest(targets);
    if (!area) return false;
    if (area.matches("[data-slot=breadcrumbs] li:last-child") && !location.pathname.includes("/insights/")) return false;
    return true;
  }

  function enqueue(node) {
    if (node.nodeType !== Node.TEXT_NODE || !/[a-z]{2}/i.test(node.data) ||
        node.data.length > 4096 || original(node) || !eligible(node)) return;
    const value = node.data.trim();
    const fixed = fixedCopy(value, node.parentElement);
    if (fixed) {
      const result = node.data.replace(value, () => fixed);
      remember(node, node.data, result);
      node.data = result;
    } else queue.add(node);
  }

  function fixedCopy(value, el) {
    return loopChinese.hint(value) ?? (el.closest(metricArea) ? loopChinese.metric(value) : undefined)
      ?? loopChinese.technicalCopy(value)
      ?? (el.closest(uiArea) ? lookup(value) : undefined);
  }

  // Keep the host's original attribute even while a partially translated
  // prefix is visible. React can reuse a button before the answer arrives.
  function attribute(el, attr, source) {
    if (!["title", "aria-label", "aria-description", "data-tooltip"].includes(attr) ||
        !/[a-z]{2}/i.test(source) || source.length > 4096 || el.closest(exclude)) return false;
    const value = source.trim();
    if (lookup(value) || loopChinese.hint(value)) return false;
    const metric = el.closest(metricArea);
    const citation = /^(Citation \d+: \d+ sources?), (.+)$/s.exec(value);
    const action = /^(View solution|Open task|View suggestion): (.+)$/s.exec(value);
    const edit = metric && /^(Info for|Edit) (.+)$/s.exec(value);
    let prefix = "";
    let body = value;
    if (citation) {
      prefix = loopChinese.hint(citation[1]) + "：";
      body = citation[2];
    } else if (action) {
      prefix = { "View solution": "查看方案", "Open task": "打开任务", "View suggestion": "查看建议" }[action[1]] + "：";
      body = action[2];
    } else if (edit) {
      prefix = edit[1] === "Edit" ? "编辑指标：" : "指标说明：";
      body = edit[2];
    } else if (!metric && !el.closest("[data-slot=beta-insight-title],[data-slot=insight-action-row-title]") &&
        !(el.closest("[data-slot=breadcrumbs] li:last-child") && location.pathname.includes("/insights/")) &&
        !(["aria-description", "data-tooltip"].includes(attr) && value.includes(" "))) return false;
    const fixed = fixedCopy(body, el);
    const expected = source.replace(value, () => prefix + (fixed ?? body));
    if (source !== expected) {
      remember(el, source, expected, attr);
      el.setAttribute(attr, expected);
    }
    if (!fixed) {
      queue.add({ el, attr, source, expected, prefix, body });
      schedule();
    }
    return true;
  }

  function collect(root) {
    if (!root || !root.isConnected) return;
    if (root.nodeType === Node.TEXT_NODE) {
      enqueue(root);
      return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE || root.closest(exclude)) return;
    learnNames(root);
    const areas = root.closest(targets) ? [root] : root.querySelectorAll(targets);
    for (const area of areas) {
      const walker = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) enqueue(walker.currentNode);
    }
  }

  // Represent inline code as fixed boundaries. Never replace or reorder an
  // element, even if the model wants to change the order of code examples.
  function inlineRun(node) {
    if (node.previousSibling?.localName === "code") return [node];
    const run = [node];
    let cursor = node;
    while (cursor.nextSibling?.localName === "code") {
      const next = cursor.nextSibling.nextSibling;
      if (next?.nodeType !== Node.TEXT_NODE || original(next)) break;
      run.push(next);
      cursor = next;
    }
    return run;
  }

  async function translateFragment(source, job, version) {
    if (source.length > 4096 || /[\u3400-\u9fff]|ZXQ\d+XZ|^\s*(?:import |export |const |let |function |npm |git |SELECT )|=>/.test(source)) return;
    const { text, tokens } = protect(source.trim());
    if (text.length > 4096 || /[{}]/.test(text) || !/[a-z]{2}/i.test(text.replace(marker, ""))) return;
    const answer = await chrome.runtime.sendMessage({ type: "translate", text });
    if (version !== generation || !isEnabled()) return;
    if (!answer) {
      waiting = true;
      queue.add(job);
      return;
    }
    return restore(loopChinese.polish(source, answer), tokens);
  }

  async function convertAttribute(job, version) {
    const { el, attr, source, expected, prefix, body } = job;
    const current = () => el.isConnected && el.getAttribute(attr) === expected && !el.closest(exclude);
    if (!current()) return;
    const localized = await translateFragment(body, job, version);
    if (!localized || version !== generation || !isEnabled() || !current()) return;
    const translated = source.replace(source.trim(), () => prefix + localized);
    remember(el, source, translated, attr);
    el.setAttribute(attr, translated);
  }

  async function convert(node, version, single = false) {
    if (original(node) || !eligible(node)) return;
    const nodes = single ? [node] : inlineRun(node);
    const parts = nodes.map(n => n.data);
    const source = parts.map((part, i) => (i ? "\x60INLINE" + i + "\x60" : "") + part).join("");
    const fallback = () => nodes.length > 1 ? convert(node, version, true) : undefined;
    const localized = await translateFragment(source, node, version);
    if (version !== generation || !isEnabled() || waiting || nodes.some((n, i) =>
      n.data !== parts[i] || !eligible(n) || (i && n.previousSibling?.previousSibling !== nodes[i - 1]))) return;
    if (!localized) return fallback();
    const output = source.replace(source.trim(), () => localized).split(/\x60INLINE(\d+)\x60/);
    if (output.length !== nodes.length * 2 - 1 ||
        nodes.some((_, i) => i && output[2 * i - 1] !== String(i))) return fallback();
    nodes.forEach((n, i) => {
      queue.delete(n);
      const translated = output[2 * i];
      if (translated !== parts[i]) {
        remember(n, parts[i], translated);
        n.data = translated;
      }
    });
  }

  async function flush() {
    if (busy || waiting || !isEnabled()) return;
    busy = true;
    try {
      while (queue.size && isEnabled() && !waiting) {
        const node = queue.values().next().value;
        queue.delete(node);
        if (node.el) await convertAttribute(node, generation);
        else await convert(node, generation);
      }
    } catch {
      // An extension reload may invalidate the old isolated world.
      waiting = true;
    } finally {
      busy = false;
    }
  }

  function schedule(root) {
    collect(root);
    if (timer || !queue.size || waiting || busy) return;
    timer = setTimeout(() => {
      timer = null;
      flush();
    }, 75);
  }

  // The initial language pack may require transient user activation. A click
  // in this frame also activates its parent, which owns the Translator API.
  function retry() {
    if (!waiting || !isEnabled()) return;
    waiting = false;
    flush();
  }
  window.addEventListener("pointerdown", retry, true);
  window.addEventListener("keydown", retry, true);
  return {
    owns: eligible,
    attribute,
    schedule,
    stop() {
      generation++;
      queue.clear();
      knownNames.clear();
      waiting = false;
      clearTimeout(timer);
      timer = null;
    },
  };
}
