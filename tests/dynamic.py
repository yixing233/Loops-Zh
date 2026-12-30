"""Test the real MV3 message path, substituting only the on-device model."""
import json
import shutil
import tempfile
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

EXTENSION = Path(__file__).resolve().parents[1] / "extension"
APP = "https://jules-web.uc.r.appspot.com"
SHELL = f'<iframe src="{APP}/user/sample/loops/task/insights/1"></iframe>'
UI = """
<main>
<span data-project-name>Polar Star</span>
<a data-slot="beta-loop-task-title">Check labels in Polar Star and SampleKit Web</a>
<div data-slot="loop-progress-metric-title">Average load time for DemoBoard</div>
<div data-slot="loop-progress-metric-description">Measure latency for src/login.ts and fetchData()</div>
<button id="toggle" data-slot="loop-progress-metric-description-toggle" aria-label="Info for Average load time for DemoBoard"
  title="Median wall-clock time for 8 concurrent GET /img/{key}?size=1 requests on a 640x480 PNG in sample-app. Tracks image I/O and thumbnail caching efficiency."></button>
<button id="solution" data-slot="insight-action-row-title" aria-label="View solution: Check labels in Polar Star">Check labels in Polar Star</button>
<button id="citation" data-slot="collapsed-evidence-citation" aria-label="Citation 2: 3 sources, Inspect src/login.ts and fetchData()">2</button>
<div id="reuse" aria-description="Slow original tooltip"></div>
<button id="risk" aria-label="Risk: Low" title="Impact: High" data-tooltip="Scope: Medium"></button>
<div id="date">Issued 31 12月 2026</div>
<div id="insight-description-body">
  <p>Check all controls in SampleKit Web</p>
  <div id="inline">Rename <code>getTitle()</code> before deployment</div>
  <div id="order">Compare <code>one()</code> with <code>two()</code> carefully</div>
  <pre>Never translate this code</pre>
  <div contenteditable="true">Never translate this input</div>
  <div data-repo-name>Save</div>
  <div id="unsafe">Broken response for SampleKit</div>
  <div id="chinese">保留已有的中文说明</div>
  <div id="terms">Icon buttons and form inputs lack accessible names</div>
  <div id="request">Time GET /img/{key}?size=1 requests</div>
  <div id="command">Build team/demo (branch server) with npm ci --ignore-scripts &amp;&amp; npm run build</div>
</div>
<section data-slot="prd-panel"><div class="prose"><p>Verify each icon</p></div></section>
<article data-testid="chat-panel"><div id="message">A private message</div></article>
<div id="slow" data-slot="beta-insight-title">Slow original result</div>
</main>
"""
FAKE = """
Object.defineProperty(globalThis, "Translator", {value: {
  async availability() { return "available"; },
  async create() {
    return {async translate(text) {
      if (["DemoBoard", "SampleKit", "Polar Star", "fetchData()", "src/login.ts", "getTitle()"].some(x => text.includes(x))) return "保护失败";
      if (text === "Rename ZXQ1XZ before deployment") return "部署之前请重命名 ZXQ1XZ";
      if (text.startsWith("Icon buttons")) return "图标按钮和表单输入缺少可访问的名称";
      if (text.startsWith("Time ZXQ1XZ requests")) return "统计 ZXQ1XZ 的请求耗时";
      if (text === "Build ZXQ1XZ ZXQ2XZ with ZXQ3XZ") return "通过 ZXQ3XZ 构建 ZXQ1XZ ZXQ2XZ";
      if (text === "Compare ZXQ1XZ with ZXQ2XZ carefully") return "顺序错误 ZXQ2XZ 和 ZXQ1XZ";
      if (text.startsWith('Broken')) return '占位符丢失';
      if (text.startsWith('Slow')) await new Promise(resolve => setTimeout(resolve, 350));
      return '译文 ' + text;
    }};
  }
}});
"""


def main():
    with tempfile.TemporaryDirectory() as temp, sync_playwright() as pl:
        extension = Path(temp) / "extension"
        shutil.copytree(EXTENSION, extension)
        manifest = extension / "manifest.json"
        config = json.loads(manifest.read_text(encoding="utf-8"))
        config["content_scripts"][0]["js"].insert(0, "fake.js")
        manifest.write_text(json.dumps(config), encoding="utf-8")
        (extension / "fake.js").write_text(FAKE, encoding="utf-8")
        context = pl.chromium.launch_persistent_context(
            "", channel="chromium", headless=True,
            args=[f"--disable-extensions-except={extension}", f"--load-extension={extension}"],
        )
        try:
            context.route("**/*", lambda route: route.fulfill(
                content_type="text/html; charset=utf-8", body=UI if route.request.url.startswith(APP) else SHELL,
            ))
            page = context.pages[0]
            page.goto("https://stitch.google.com/loop/user/sample/loops/task/insights/1")
            frame = page.frames[1]
            get = frame.locator
            expect(get("a")).to_have_text("译文 Check labels in Polar Star and SampleKit Web")
            expect(get("[data-slot=loop-progress-metric-title]")).to_have_text("DemoBoard 平均加载耗时")
            expect(get("#toggle")).to_have_attribute("aria-label", "指标说明：DemoBoard 平均加载耗时")
            expect(get("#toggle")).to_have_attribute("title",
                "在 sample-app 中，针对一张 640×480 的 PNG 图片并发发起 8 个 GET /img/{key}?size=1 请求，统计实际耗时的中位数。用于衡量图片读写和缩略图缓存的效率。")
            expect(get("#solution")).to_have_attribute("aria-label", "查看方案：译文 Check labels in Polar Star")
            expect(get("#citation")).to_have_attribute("aria-label", "引用 2（3 个来源）：译文 Inspect src/login.ts and fetchData()")
            get("#reuse").evaluate("el => el.setAttribute('aria-description', 'Updated tooltip')")
            expect(get("#reuse")).to_have_attribute("aria-description", "译文 Updated tooltip")
            expect(get("#risk")).to_have_attribute("aria-label", "风险等级：低")
            expect(get("#risk")).to_have_attribute("title", "影响程度：高")
            expect(get("#risk")).to_have_attribute("data-tooltip", "改动范围：中等")
            expect(get("#date")).to_have_text("发布于 2026年12月31日")
            expect(get("#terms")).to_have_text("图标按钮和输入框缺少无障碍名称")
            expect(get("#request")).to_have_text("统计 GET /img/{key}?size=1 的请求耗时")
            expect(get("#command")).to_have_text("通过 npm ci --ignore-scripts && npm run build 构建 team/demo（server 分支）")
            frame.evaluate("""document.body.insertAdjacentHTML("beforeend",
                '<div data-slot="tooltip-content"><b>Impact: High</b><span>Check labels in SampleKit</span></div>')""")
            expect(get("[data-slot=tooltip-content] b")).to_have_text("影响程度：高")
            expect(get("[data-slot=tooltip-content] span")).to_have_text("译文 Check labels in SampleKit")
            expect(get("[data-slot=loop-progress-metric-description]")).to_have_text(
                "译文 Measure latency for src/login.ts and fetchData()")
            expect(get("#insight-description-body p")).to_have_text("译文 Check all controls in SampleKit Web")
            expect(get(".prose p")).to_have_text("译文 Verify each icon")
            expect(get("#inline")).to_have_text("部署之前请重命名 getTitle()")
            expect(get("#inline code")).to_have_text("getTitle()")
            expect(get("#order code")).to_have_text(["one()", "two()"])
            expect(get("#order")).not_to_contain_text("顺序错误")
            expect(get("pre")).to_have_text("Never translate this code")
            expect(get("[contenteditable]")).to_have_text("Never translate this input")
            expect(get("[data-repo-name]")).to_have_text("Save")
            expect(get("#unsafe")).to_have_text("Broken response for SampleKit")
            expect(get("#chinese")).to_have_text("保留已有的中文说明")
            expect(get("#message")).to_have_text("A private message")
            frame.evaluate("document.querySelector('#slow').firstChild.data = 'Updated suggestion'")
            expect(get("#slow")).to_have_text("译文 Updated suggestion")
            frame.evaluate("document.querySelector('#slow').firstChild.data = 'Slow second result'")
            page.wait_for_timeout(140)
            worker = context.service_workers[0]
            worker.evaluate("chrome.storage.local.set({enabled:false})")
            expect(get(".prose p")).to_have_text("Verify each icon")
            expect(get("#inline")).to_have_text("Rename getTitle() before deployment")
            expect(get("#risk")).to_have_attribute("title", "Impact: High")
            expect(get("#solution")).to_have_attribute("aria-label", "View solution: Check labels in Polar Star")
            expect(get("#reuse")).to_have_attribute("aria-description", "Updated tooltip")
            expect(get("#toggle")).to_have_attribute("aria-label", "Info for Average load time for DemoBoard")
            expect(get("#citation")).to_have_attribute("aria-label", "Citation 2: 3 sources, Inspect src/login.ts and fetchData()")
            expect(get("[data-slot=tooltip-content] b")).to_have_text("Impact: High")
            expect(get("a")).to_have_text("Check labels in Polar Star and SampleKit Web")
            page.wait_for_timeout(400)
            expect(get("#slow")).to_have_text("Slow second result")
            worker.evaluate("chrome.storage.local.set({enabled:true})")
            expect(get("#slow")).to_have_text("译文 Slow second result")
            print("PASS: MV3 frame relay, masking, async updates, stale results, restore and re-enable")
        finally:
            context.close()


if __name__ == "__main__":
    main()
