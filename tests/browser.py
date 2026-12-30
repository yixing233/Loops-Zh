"""Run against an isolated Chromium profile with fully mocked page responses."""
import json
import struct
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

EXTENSION = Path(__file__).resolve().parents[1] / "extension"
HOST = "https://stitch.google.com"
APP = "https://jules-web.uc.r.appspot.com"
SHELL = f'<button>Sign in</button><iframe src="{APP}/"></iframe>'
UI = """
<title>Integrations - Stitch Loop</title>
<nav aria-label="Workspace sidebar">Loops</nav><button title="New chat" aria-label="Open chat">  Add loop </button>
<div id="history" aria-label="Save, chat history">My conversation</div>
<div id="sort" aria-label="Reverse sort order: Newest first">Color</div>
<div id="metric" aria-label="Info for Sample KPI"></div>
<div id="issued">Issued 2026年12月31日 2:33</div>
<div id="activity">tester created this loop</div>
<div id="members">Synced from GitHub · 1</div>
<div id="more">Show all 23 integrations</div>
<div id="goal" data-testid="loop-title-link">Ensure Web Accessibility</div>
<div id="custom" data-testid="loop-title-link">3 Suggestions</div>
<div id="catalog"></div>
<div id="connect">Stitch Loop integrates with 194+ tools — connect your stack and let Stitch Loop work with real context.</div>
<div id="split">Stitch Loop integrates with <b>215</b>+ tools — connect your stack and let Stitch Loop work with real context.</div>
<div id="files">Point Stitch Loop to documents to help it understand your product</div>
<div id="integrations">Point Stitch Loop to data streams about your product like error monitoring, product analytics, and more</div>
<header data-slot="loops-header"><h1>Loops</h1></header>
<div id="hero">Watch
metric</div>
<section>3 Suggestions</section><aside>2 of 4 steps completed</aside>
<input placeholder="Find a loop or a suggestion..." value="Save">
<textarea placeholder="Type a message…">Save</textarea>
<div contenteditable="true" aria-placeholder="Type a message…">Save</div>
<code>Save</code><pre>Save</pre><div class="prose">Save</div>
<span data-testid="loop-title">Save</span><span data-repo-name>Save</span>
<div data-testid="chat-panel"><p class="whitespace-pre-wrap">Save</p></div>
<span translate="no">Save</span><article>Unknown sentence about a task</article>
<select><option>Save</option></select>
"""


def check_icons():
    manifest = json.loads((EXTENSION / "manifest.json").read_text(encoding="utf-8"))
    for size, name in manifest["icons"].items():
        paths = [name]
        if size in manifest["action"]["default_icon"]:
            assert manifest["action"]["default_icon"][size] == name
            paths.append(f"icons/en-{size}.png")
        for path in paths:
            png = (EXTENSION / path).read_bytes()
            assert png.startswith(b"\x89PNG\r\n\x1a\n")
            assert struct.unpack(">II", png[16:24]) == (int(size), int(size))
            assert png[25] == 6  # RGBA


def main():
    check_icons()
    with sync_playwright() as playwright:
        context = playwright.chromium.launch_persistent_context(
            "", channel="chromium", headless=True,
            args=[f"--disable-extensions-except={EXTENSION}", f"--load-extension={EXTENSION}"],
        )
        try:
            context.route("**/*", lambda route: route.fulfill(
                content_type="text/html; charset=utf-8",
                body=UI if route.request.url.startswith(APP) else SHELL,
            ))
            page = context.pages[0]
            page.goto(HOST + "/loop/example/project/loops?chat=test")
            frame = page.frames[1]
            get = frame.locator
            expect(page.locator("button")).to_have_text("登录")
            expect(get("nav")).to_have_text("优化目标")
            assert frame.title() == "集成 - Stitch Loop"
            expect(get("nav")).to_have_attribute("aria-label", "工作区侧栏")
            expect(get("#history")).to_have_attribute("aria-label", "对话历史 · Save")
            expect(get("#sort")).to_have_attribute("aria-label", "反转排序 · 最新优先")
            expect(get("#metric")).to_have_attribute("aria-label", "查看指标详情 · Sample KPI")
            expect(get("#issued")).to_have_text("发布于 2026年12月31日 2:33")
            expect(get("#activity")).to_have_text("tester 创建了此目标")
            expect(get("#members")).to_have_text("从 GitHub 同步 · 1")
            expect(get("#more")).to_have_text("显示全部 23 个集成")
            expect(get("#goal")).to_have_text("提升网页无障碍体验")
            expect(get("#custom")).to_have_text("3 Suggestions")
            expect(get("#connect")).to_contain_text("支持接入 194 多种工具")
            expect(get("#split")).to_contain_text("支持接入 215 多种工具")
            expect(get("#files")).to_have_text("提供相关文档，帮助 Stitch Loop 了解你的产品。")
            expect(get("#integrations")).to_contain_text("错误监控、产品分析")
            expect(get("h1")).to_have_text("目标")
            expect(get("#hero")).to_have_text("监测 指标")
            assert get("button").text_content() == "  添加优化目标 "
            expect(get("button")).to_have_attribute("title", "新建对话")
            expect(get("button")).to_have_attribute("aria-label", "打开对话")
            expect(get("section")).to_have_text("3 条建议")
            expect(get("aside")).to_have_text("已完成 2/4 步")
            expect(get("input")).to_have_attribute("placeholder", "查找目标或建议…")
            expect(get("input")).to_have_value("Save")
            expect(get("textarea")).to_have_attribute("placeholder", "输入消息…")
            expect(get("textarea")).to_have_value("Save")
            expect(get("[contenteditable]")).to_have_attribute("aria-placeholder", "输入消息…")
            expect(get("code, pre, .prose, span, p, [contenteditable], option")).to_have_text(["Save"] * 9)
            expect(get("article")).to_have_text("Unknown sentence about a task")
            frame.evaluate("""() => {
              document.querySelector("button").firstChild.data = "Pause Loop";
              document.querySelector("input").placeholder = "Search...";
              document.querySelector("nav").insertAdjacentHTML("afterend", "<footer>Settings</footer>");
              document.querySelector("code").textContent = "New chat";
              document.querySelector("#history").setAttribute("aria-label", "项目, A, chat history, new activity");
            }""")
            expect(get("button")).to_have_text("暂停运行")
            expect(get("input")).to_have_attribute("placeholder", "搜索…")
            expect(get("footer")).to_have_text("设置")
            expect(get("code")).to_have_text("New chat")
            expect(get("#history")).to_have_attribute("aria-label", "对话历史（有新动态） · 项目, A")
            catalog = (EXTENSION / "integrations.js").read_text(encoding="utf-8")
            descriptions = json.loads(catalog.split("Object.freeze(", 1)[1].rsplit(");", 1)[0])
            assert len(descriptions) >= 194
            frame.evaluate("""entries => {
              const catalog = document.querySelector("#catalog");
              catalog.innerHTML = '<button><img src="/api/close"><b>Close</b></button><button>Close</button>';
              for (const text of entries) {
                const label = document.createElement("div");
                label.textContent = text;
                catalog.appendChild(label);
              }
            }""", list(descriptions))
            expect(get("#catalog button")).to_have_text(["Close", "关闭"])
            expect(get("#catalog div")).to_have_text(list(descriptions.values()))
            worker = context.service_workers[0]
            worker.evaluate("chrome.storage.local.set({enabled: false})")
            worker.evaluate("updateAction()")
            assert worker.evaluate("chrome.action.getTitle({})").endswith("切换到简体中文")
            assert worker.evaluate("chrome.action.getBadgeText({})") == ""
            expect(get("#catalog div")).to_have_text(list(descriptions))
            expect(get("#goal")).to_have_text("Ensure Web Accessibility")
            expect(get("button[title]")).to_have_text("Pause Loop")
            expect(get("#history")).to_have_attribute("aria-label", "项目, A, chat history, new activity")
            expect(get("#split")).to_contain_text("215+ tools")
            expect(get("input")).to_have_attribute("placeholder", "Search...")
            expect(get("button[title]")).to_have_attribute("title", "New chat")
            expect(page.locator("button")).to_have_text("Sign in")
            page.reload()
            expect(page.frames[1].locator("nav")).to_have_text("Loops")
            worker.evaluate("chrome.storage.local.set({enabled: true})")
            worker.evaluate("updateAction()")
            assert worker.evaluate("chrome.action.getTitle({})").endswith("切换到英文")
            assert worker.evaluate("chrome.action.getBadgeText({})") == ""
            expect(page.frames[1].locator("nav")).to_have_text("优化目标")
            page.goto(HOST + "/u/1/loop/example/project/loops")
            expect(page.frames[1].locator("nav")).to_have_text("优化目标")
            page.goto(HOST + "/design")
            page.wait_for_timeout(150)
            expect(page.frames[1].locator("nav")).to_have_text("Loops")
            page.goto(APP + "/")
            page.wait_for_timeout(150)
            expect(page.locator("nav")).to_have_text("Loops")
            print("PASS: toolbar icons, frame scope, UI text, protected content, mutations, restore, persistence")
        finally:
            context.close()


if __name__ == "__main__":
    main()
