/*
 * Canvas Expansion Pack: what we know about each enabled Canvas site.
 *
 * Saved in storage.local under "sites":
 *   { [host]: { admin: true|false|null, accountId, lastCourse, checkedAt } }
 *
 *   admin       true if the user administers at least one account or
 *               sub-account there; null if it couldn't be checked
 *   accountId   an account they administer (the top-most one), for links
 *   lastCourse  the last course opened there, for "where to see it" links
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

  // Asks Canvas, from inside the given tab (so the user's own session is
  // used), which accounts the user can administer. One request.
  async function checkAdmin(tabId, host) {
    let result;
    try {
      [{ result }] = await chrome.scripting.executeScript({
        target: { tabId },
        world: 'MAIN',
        func: async () => {
          try {
            const r = await fetch('/api/v1/accounts?per_page=100', {
              credentials: 'same-origin',
              headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
            });
            // Non-admins get an empty list (200). Anything else: couldn't tell.
            if (!r.ok) return { ok: false, status: r.status };
            const list = JSON.parse((await r.text()).replace(/^while\(1\);/, ''));
            const top = list.find(a => !a.parent_account_id) || list[0];
            return { ok: true, admin: list.length > 0, accountId: top ? String(top.id) : null };
          } catch (e) { return { ok: false, error: String(e && e.message || e) }; }
        },
      });
    } catch (e) {
      result = { ok: false, error: String(e && e.message || e) };
    }
    if (!result || !result.ok) {
      await update(host, { admin: null, checkedAt: Date.now() });
      return { admin: null, error: result && (result.error || `HTTP ${result.status}`) };
    }
    const changes = { admin: result.admin, checkedAt: Date.now() };
    if (result.accountId) changes.accountId = result.accountId;
    return update(host, changes);
  }

  globalThis.CEP_SITES = Object.freeze({ get, update, checkAdmin });
})();
