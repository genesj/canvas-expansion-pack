/*
 * Canvas Expansion Pack: background service worker
 *
 * Keeps the dynamically registered content scripts in step with the sites the
 * user has turned the tools on for, and with the features turned on in
 * Settings. The list of granted host permissions is the only record of
 * "enabled sites": sites are never written to storage, and removing a site
 * in the browser's own extension settings turns the tools off too.
 *
 * Which features run is saved in storage.local under "features"
 * ({ [featureId]: true|false }; a missing id means the registry default) and
 * set on the Settings page. Changing it re-registers the scripts; open tabs
 * pick the change up when reloaded.
 */

// Which files to inject, and how, comes from the feature registry: a
// feature turned off in Settings is never injected. The Chrome service worker
// loads the registry here; Firefox's background page lists it in the manifest.
if (typeof CEP_REGISTRY === 'undefined') importScripts('shared/feature-registry.js');

// One sync at a time, so two events can't both try to register the script.
let queue = Promise.resolve();
const sync = () => (queue = queue.then(doSync, doSync));
const syncQuietly = () => sync().catch(e => console.error('[Canvas Expansion Pack] sync failed:', e));

async function doSync() {
  const { origins = [] } = await chrome.permissions.getAll();
  const hosts = origins.filter(o => o.startsWith('https://') && o.endsWith('/*')); // "https://canvas.example.edu/*"
  const { features: stored = {} } = await chrome.storage.local.get('features');

  const registered = new Set((await chrome.scripting.getRegisteredContentScripts()).map(s => s.id));
  for (const [key, group] of Object.entries(CEP_REGISTRY.SCRIPT_GROUPS)) {
    const files = CEP_REGISTRY.filesFor(key, stored);
    // "https://canvas.example.edu/*"  ->  "https://canvas.example.edu/courses/*"
    const paths = CEP_REGISTRY.pathsFor(key, stored);
    const matches = hosts.flatMap(o => paths.map(p => o.slice(0, -1) + p));

    if (!files.length || !matches.length) {
      if (registered.has(group.id)) await chrome.scripting.unregisterContentScripts({ ids: [group.id] });
      continue;
    }

    const script = {
      id: group.id,
      js: files,
      matches,
      runAt: group.runAt,
      world: group.world,
      persistAcrossSessions: true,
    };
    if (registered.has(group.id)) await chrome.scripting.updateContentScripts([script]);
    else await chrome.scripting.registerContentScripts([script]);
  }
}

chrome.runtime.onInstalled.addListener(syncQuietly);
chrome.runtime.onStartup.addListener(syncQuietly);
chrome.permissions.onAdded.addListener(syncQuietly);
chrome.permissions.onRemoved.addListener(syncQuietly);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.features) syncQuietly();
});

// Opens an admin tool (e.g. Cross-list) in the tab that asked, via
// content/bridge.js. Only tools from the registry whose feature is on, and
// only in tabs on a site the user turned the extension on for.
async function runAdminTool(name, tab) {
  const { features: stored = {} } = await chrome.storage.local.get('features');
  const tool = CEP_REGISTRY.enabledTool(name, stored);
  if (!tool || !tab?.id || !tab.url) return;
  const origin = new URL(tab.url).origin;
  if (!(await chrome.permissions.contains({ origins: [`${origin}/*`] }))) return;
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    world: 'MAIN', // where the tools run as bookmarklets, so they behave the same
    files: [tool.file],
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // The popup asks for a sync and waits for it, so it only reloads the tab
  // once the scripts are registered (or unregistered).
  if (message?.type === 'sync') {
    sync().then(
      () => sendResponse({ ok: true }),
      e => sendResponse({ ok: false, error: String(e?.message || e) }));
    return true; // answer asynchronously
  }
  if (message?.type === 'run-admin-tool' && sender.tab) {
    runAdminTool(String(message.tool), sender.tab)
      .catch(e => console.error('[Canvas Expansion Pack] could not open admin tool:', e));
  }
  return undefined;
});
