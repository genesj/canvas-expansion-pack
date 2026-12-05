/*
 * Canvas Expansion Pack: what we know about each enabled Canvas site.
 *
 * Saved in storage.local under "sites":
 *   { [host]: { admin: true|false|null, checkedAt } }
 *
 *   admin       true if the user administers at least one account or
 *               sub-account there; null if it couldn't be checked
 *   checkedAt   when admin was last asked of Canvas (ms since epoch)
 *
 * Admin rights are asked of Canvas only on a user action: turning a site on
 * (or opening the popup on a site never checked), or "Re-check" in Settings.
 * There are no timers and no background polling. Opening any account page
 * also records admin = true for free (content/bridge.js), since only admins
 * can open one.
 *
 * Loaded as a plain script by popup.html and settings.html.
 */
(() => {
  'use strict';

  async function get(host) {
    const { sites = {} } = await chrome.storage.local.get('sites');
    return host ? sites[host] || {} : sites;
  }

  async function update(host, changes) {
    const { sites = {} } = await chrome.storage.local.get('sites');
    sites[host] = { ...sites[host], ...changes };
    await chrome.storage.local.set({ sites });
    return sites[host];
  }

  // Gives up after this long. A tab Chrome has frozen in the background
  // (Memory Saver) can take the script but never finish its request.
  const CHECK_TIMEOUT_MS = 10_000;

  // The best tab on this host to ask from: the one in front, else the most
  // recently used one that Chrome hasn't put to sleep.
  async function tabFor(host) {
    const tabs = (await chrome.tabs.query({ url: `https://${host}/*` })).filter(t => !t.discarded && !t.frozen);
    return tabs.find(t => t.active) || tabs.sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0))[0] || null;
  }

  // Asks Canvas, from inside the given tab (so the user's own session is
  // used), which accounts the user can administer. One request.
  async function checkAdmin(tabId, host) {
    let result;
    let timer;
    try {
      const timeout = new Promise(resolve => {
        timer = setTimeout(() => resolve([{ result: { ok: false, timedOut: true, error: 'no answer within 10 seconds' } }]), CHECK_TIMEOUT_MS);
      });
      [{ result }] = await Promise.race([timeout, chrome.scripting.executeScript({
        target: { tabId },
        world: 'MAIN',
        func: async () => {
          try {
            const r = await fetch('/api/v1/accounts?per_page=1', {
              credentials: 'same-origin',
              headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
            });
            // Non-admins get an empty list (200). Anything else: couldn't tell.
            if (!r.ok) return { ok: false, status: r.status };
            const list = JSON.parse((await r.text()).replace(/^while\(1\);/, ''));
            return { ok: true, admin: list.length > 0 };
          } catch (e) { return { ok: false, error: String(e && e.message || e) }; }
        },
      })]);
    } catch (e) {
      result = { ok: false, error: String(e && e.message || e) };
    } finally {
      clearTimeout(timer);
    }
    // No answer says nothing new about the user's rights: keep what we knew.
    if (result && result.timedOut) return { admin: (await get(host)).admin, error: result.error };
    if (!result || !result.ok) {
      await update(host, { admin: null, checkedAt: Date.now() });
      return { admin: null, error: result && (result.error || `HTTP ${result.status}`) };
    }
    return update(host, { admin: result.admin, checkedAt: Date.now() });
  }

  globalThis.CEP_SITES = Object.freeze({ get, update, tabFor, checkAdmin });
})();
