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
    const matches = hosts.flatMap(o => group.paths.map(p => o.slice(0, -1) + p));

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

// The popup asks for a sync and waits for it, so it only reloads the tab
// once the script is registered (or unregistered).
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== 'sync') return undefined;
  sync().then(
    () => sendResponse({ ok: true }),
    e => sendResponse({ ok: false, error: String(e?.message || e) }));
  return true; // answer asynchronously
});
