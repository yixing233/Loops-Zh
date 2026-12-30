(() => {
  const host = "https://stitch.google.com";
  const app = "https://jules-web.uc.r.appspot.com";
  const isLoop = () => /^\/(?:u\/\d+\/)?loop(?:\/|$)/.test(location.pathname);

  // The application runs in a cross-origin frame. Confirm the hosting route
  // before translating, including when the browser strips the referrer path.
  function connectFrame() {
    if (window === top && location.origin === host && isLoop()) {
      window.addEventListener("message", (event) => {
        if (event.origin === app && event.data === "loops-zh:ready" && isLoop()) {
          event.source?.postMessage("loops-zh:start", app);
        }
      });
      start();
    } else if (location.origin === app && window !== top && parent === top) {
      function connect(event) {
        if (event.origin !== host || event.source !== parent || event.data !== "loops-zh:start") return;
        window.removeEventListener("message", connect);
        start();
      }
      window.addEventListener("message", connect);
      parent.postMessage("loops-zh:ready", host);
    }
  }

  function controlLabel(value) {
    // Keep the exact conversation title, including punctuation and whitespace.
    const chat = /^(.+), chat history(, new activity)?$/s.exec(value);
    if (chat) return "对话历史" + (chat[2] ? "（有新动态）" : "") + " · " + chat[1];
    const sort = /^(Reverse sort order|Color): (.+)$/.exec(value);
    if (sort) return dictionary.get(sort[1]) + " · " + (dictionary.get(sort[2]) ?? sort[2]);
    const label = /^(Info for|Edit|Customize|Add|View|Group options for|Add loop to) (.+)$/.exec(value);
    if (!label) return;
    const [, verb, subject] = label;
    const name = starterGoals.has(subject) ? dictionary.get(subject) : subject;
    if (verb === "Info for") return "查看指标详情 · " + subject;
    if (verb === "Group options for") return "分组选项 · " + subject;
    if (verb === "Add loop to") return "添加目标到分组 · " + subject;
    return dictionary.get(verb) + " · " + name;
  }

  function translate(value, element, attr) {
    if (!value) return;
    if (attr === "aria-label" && /, chat history(, new activity)?$/.test(value)) return controlLabel(value);
    if (value.length > 512) return;
    const source = value.trim();
    if (!source || !/[a-z]/i.test(source)) return;
    const key = normalize(source);
    if (key === "Close" && element.closest("button")?.querySelector("img[src$='/api/close']")) return;
    // The large page title shares a single row with search and filters.
    if (key === "Loops" && element.closest("[data-slot=loops-header] h1")) {
      return value.replace(source, "目标");
    }
    let result = dictionary.get(key) ?? loopChinese.hint(key);
    if (!starterGoals.has(key) && element.closest(goalTitle)) return;
    if (!result && (attr === "aria-label" || attr === "title")) result = controlLabel(source);
    if (!result && key.startsWith("Stitch Loop integrates with ")) {
      // Some builds interpolate the number, others render three text nodes.
      const count = /^Stitch Loop integrates with ([\d,]+)(\+ tools .+)$/.exec(key);
      if (count && dictionary.has(count[2])) {
        result = dictionary.get("Stitch Loop integrates with") + " " + count[1] + dictionary.get(count[2]);
      }
    }
    if (!result && element.localName === "title" && key.endsWith(" - Stitch Loop")) {
      const pageName = dictionary.get(key.slice(0, -" - Stitch Loop".length));
      if (pageName) result = pageName + " - Stitch Loop";
    }
    if (!result) {
      const count = /^(\d+) (Running|Ready|Suggestions?|Tasks?|Loops?|Comments?)$/.exec(key);
      if (count) {
        const [, amount, unit] = count;
        const suffix = { Running: " 个运行中", Ready: " 个已就绪", Suggestion: " 条建议",
          Task: " 个任务", Loop: " 个目标", Comment: " 条评论" };
        result = amount + suffix[unit.replace(/s$/, "")];
      } else if (/^Issued (?:[A-Z][a-z]{2} \d{1,2}, \d{4}|\d{4}年\d{1,2}月\d{1,2}日|\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2} \d{1,2}月 \d{4})/.test(key)) {
        result = key.replace("Issued ", "发布于 ");
      } else if (/^Show all \d+ integrations$/.test(key)) {
        result = "显示全部 " + key.split(" ")[2] + " 个集成";
      } else if (/^(Synced from GitHub|Added in Loop) · \d+$/.test(key)) {
        const [label, amount] = key.split(" · ");
        result = dictionary.get(label) + " · " + amount;
      } else if (key.endsWith(" created this loop")) {
        result = source.slice(0, -" created this loop".length) + " 创建了此目标";
      } else if (/^Comments \(\d+\)$/.test(key)) {
        result = key.replace("Comments", "评论");
      } else if (/^\d+ of \d+ steps completed$/.test(key)) {
        const [done, total] = key.match(/\d+/g);
        result = `已完成 ${done}/${total} 步`;
      }
    }
    if (result) return value.replace(source, () => result);
  }

  function normalize(value) {
    return value.replace(/\s+/g, " ").replaceAll("’", "'").replaceAll("...", "…");
  }

  // Keep original strings keyed by node via weak references. When
  // React reuses a node, its latest source replaces the previous translation.
  const originals = new WeakMap();
  const dictionary = new Map(Object.entries({ ...loopTranslations, ...integrationDescriptions }).map(([key, value]) =>
    [normalize(key), value]));
  const attributes = ["placeholder", "aria-placeholder", "aria-label", "aria-description",
    "aria-valuetext", "aria-roledescription", "title", "data-tooltip", "alt"];
  const goalTitle = "[data-testid=loop-title], [data-testid=loop-title-link], [data-testid=loop-grid-tile-title]";
  const starterGoals = new Set([
    "Ensure Web Accessibility", "Optimize System Performance", "Harden Application Security",
    "Improve Code Health", "Strengthen CI/CD Best Practices", "Maintain Product Excellence",
    "Achieve Competitor Parity",
  ]);
  const skip = [
    "script", "style", "noscript", "template", "svg", "canvas", "code", "pre", "kbd",
    "samp", "var", "textarea", "option:not([value])", "[contenteditable]:not([contenteditable=false])",
    "[translate=no]", ".notranslate", ".prose", ".markdown", ".markdown-body", ".monaco-editor",
    ".cm-editor", "[data-message-author-role]", "[data-message-id]", "[data-lexical-editor]",
    "[data-testid=chat-history-row]", "[data-testid=chat-header-context-line]",
    "[data-testid=loop-detail-objective]", "[data-testid=loop-objective-summary]",
    "[data-testid=insight-evidence-artifact-content]", "[data-testid=workspace-switcher-list]",
    "[data-testid=chat-panel] .whitespace-pre-wrap", "[data-testid=insight-comments-section] .whitespace-pre-wrap",
    "[data-repo-name]", "[data-workspace-name]", "[data-project-name]",
  ].join(",");

  let enabled = false;
  let dynamic;
  function remember(node, source, translated, attr = "") {
    let data = originals.get(node);
    if (!data) originals.set(node, data = new Map());
    data.set(attr, { source, translated });
  }
  function localize(node, attr = "") {
    const value = attr ? node.getAttribute(attr) : node.data;
    const data = originals.get(node);
    const previous = data?.get(attr);
    if (previous && value === previous.translated) {
      if (enabled) return;
      if (attr) node.setAttribute(attr, previous.source);
      else node.data = previous.source;
      data.delete(attr);
      return;
    }
    data?.delete(attr);
    if (!enabled || (!attr && dynamic?.owns(node))) return;
    if (attr && value && dynamic?.attribute(node, attr, value)) return;
    const translated = translate(value, attr ? node : node.parentElement, attr);
    if (!translated || translated === value) return;
    remember(node, value, translated, attr);
    if (attr) node.setAttribute(attr, translated);
    else node.data = translated;
  }

  function visit(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      localize(node);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    // Translate editor hints without touching the editable text or its value.
    const editor = node.matches("input, textarea, [contenteditable], [data-lexical-editor]");
    if (enabled && !editor && node.matches(skip)) return;
    for (const attr of attributes) {
      if (node.hasAttribute(attr)) localize(node, attr);
    }
    if (editor) return;
    for (const child of node.childNodes) visit(child);
  }

  function start() {
    const isEnabled = () => enabled;
    if (window === top) serveLocalTranslations(isEnabled);
    dynamic = window === top ? null : createDynamicTranslator({
      isEnabled,
      original: node => originals.get(node)?.get("")?.translated === node.data,
      lookup: key => dictionary.get(normalize(key)),
      remember,
    });
    const observer = new MutationObserver((changes) => {
      const roots = new Set();
      for (const { type, target, addedNodes, attributeName } of changes) {
        if (!target.isConnected) continue;
        if (type === "attributes") {
          if (!target.parentElement?.closest(skip) &&
              (!target.matches(skip) || target.matches("textarea, [contenteditable], [data-lexical-editor]"))) {
            localize(target, attributeName);
          }
        } else if (type === "characterData") roots.add(target);
        else for (const child of addedNodes) roots.add(child);
      }
      for (const root of roots) {
        if (!root.isConnected) continue;
        let parent = root.parentElement;
        while (parent && !roots.has(parent)) parent = parent.parentElement;
        if (parent) continue;
        if (!root.parentElement?.closest(skip)) visit(root);
        dynamic?.schedule(root);
      }
      // Discard mutations made by the translation pass itself.
      observer.takeRecords();
    });
    function apply(next) {
      if (enabled === next) return;
      enabled = next;
      observer.disconnect();
      if (!enabled) dynamic?.stop();
      if (document.documentElement) visit(document.documentElement);
      if (enabled) dynamic?.schedule(document.documentElement);
      if (enabled) observer.observe(document, {
        subtree: true, childList: true, characterData: true, attributeFilter: attributes,
      });
    }
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes.enabled) apply(changes.enabled.newValue ?? true);
    });
    chrome.storage.local.get({ enabled: true }).then(({ enabled }) => apply(enabled));
  }
  connectFrame();
})();
