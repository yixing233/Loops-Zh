async function updateAction() {
  const { enabled } = await chrome.storage.local.get({ enabled: true });
  const icons = chrome.runtime.getManifest().action.default_icon;
  const path = enabled ? icons : Object.fromEntries(
    Object.keys(icons).map(size => [size, "icons/en-" + size + ".png"])
  );
  await chrome.action.setIcon({ path });
  await chrome.action.setTitle({
    title: enabled ? "Stitch Loop · 切换到英文" : "Stitch Loop · 切换到简体中文",
  });
}

chrome.runtime.onInstalled.addListener(updateAction);
chrome.runtime.onStartup.addListener(updateAction);

// Route only within this tab. The app runs in a cross-origin frame where
// the browser's Translator API is unavailable. Never post text to the page.
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message?.type !== "translate" || sender.id !== chrome.runtime.id ||
      !sender.tab || !sender.frameId || sender.origin !== "https://jules-web.uc.r.appspot.com" ||
      typeof message.text !== "string" || message.text.length > 4096) return;
  chrome.tabs.sendMessage(sender.tab.id, message, { frameId: 0 })
    .then(reply, () => reply(null));
  return true;
});
chrome.action.onClicked.addListener(async () => {
  const { enabled } = await chrome.storage.local.get({ enabled: true });
  await chrome.storage.local.set({ enabled: !enabled });
  await updateAction();
});
