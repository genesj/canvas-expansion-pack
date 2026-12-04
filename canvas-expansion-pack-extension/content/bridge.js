/*
 * Canvas Expansion Pack: bridge (extension side of the page).
 *
 * Gene's feature scripts run in the page's own context (world MAIN), where
 * extension APIs aren't available. This small script runs alongside them in
 * the extension's isolated context on every page of an enabled site, and:
 *
 *   1. Remembers, on this computer only, the last course opened and whether
 *      an account page opened (proof of admin rights), so Settings can show
 *      real links and unlock the Admin group. No network requests; storage
 *      is written only when something actually changed.
 *   2. Passes "open this admin tool" requests from the page to background.js,
 *      which injects the tool. The page asks with
 *        document.dispatchEvent(new CustomEvent('cep:run-admin-tool', { detail: 'crosslist' }))
 *      background.js only accepts tool names from the feature registry, and
 *      only if that feature is turned on.
 */
(() => {
  'use strict';

  if (window.__cepBridge) return; // registered once, but be safe
  window.__cepBridge = true;

  const host = location.host;

  async function remember(changes) {
    const { sites = {} } = await chrome.storage.local.get('sites');
    const current = sites[host] || {};
    if (Object.entries(changes).every(([k, v]) => current[k] === v)) return;
    sites[host] = { ...current, ...changes };
    await chrome.storage.local.set({ sites });
  }

  const course = location.pathname.match(/^\/courses\/(\d+)/)?.[1];
  const account = location.pathname.match(/^\/accounts\/(\d+)/)?.[1];
  // Canvas serves its "Unauthorized" page at the same address, so only count
  // an account page that isn't one.
  const unauthorized = () => /unauthori[sz]ed/i.test(document.title) || document.querySelector('#unauthorized_message');

  if (course) remember({ lastCourse: course }).catch(() => {});
  if (account && !unauthorized()) {
    chrome.storage.local.get('sites').then(({ sites = {} }) =>
      remember(sites[host]?.accountId ? { admin: true } : { admin: true, accountId: account })).catch(() => {});
  }

  document.addEventListener('cep:run-admin-tool', e => {
    const tool = typeof e.detail === 'string' ? e.detail : '';
    if (!/^[a-z-]{1,40}$/.test(tool)) return;
    chrome.runtime.sendMessage({ type: 'run-admin-tool', tool }).catch(() => {});
  });
})();
