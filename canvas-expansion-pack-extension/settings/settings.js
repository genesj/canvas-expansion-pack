// Canvas Expansion Pack: Settings page.
//
// Built entirely from shared/feature-registry.js: Audience > Area > feature.
// Each switch saves at once to storage.local under "features"
// ({ [featureId]: true|false }); background.js listens and re-registers the
// content scripts. Only choices that differ from a feature's default are
// kept, so changing a default in the registry reaches everyone who hasn't
// chosen otherwise.
//
// Feature choices apply to every enabled Canvas site. The site picker only
// chooses whose admin status applies (shared/site-status.js). The Admins
// group is shown to everyone but locked unless that site says the user is
// an admin; locked switches keep their state.
//
// No HTML strings: every element is built with DOM calls and text goes in
// through textContent.

(() => {
  'use strict';

  const { AUDIENCES, FEATURES, SOURCES, isEnabled } = globalThis.CEP_REGISTRY;
  const SITES = globalThis.CEP_SITES;
  const $ = id => document.getElementById(id);

  function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    for (const child of children) if (child != null && child !== false) node.append(child);
    return node;
  }

  let stored = {};     // saved on/off choices
  let hosts = [];      // enabled sites, e.g. ['canvas.example.edu']
  let host = null;     // the one picked
  let site = {};       // what we know about it
  let checking = false;
  let checkNote = '';
  const switches = new Map(); // feature id -> checkbox
  const groupSwitches = [];   // { box, ids }

  // ---------- saving ----------------------------------------------------

  async function save() {
    const next = {};
    for (const f of FEATURES) {
      const on = switches.get(f.id).checked;
      if (on !== !f.experimental) next[f.id] = on; // keep only non-defaults
    }
    stored = next;
    await chrome.storage.local.set({ features: next });
    $('reload').hidden = false;
  }

  function refreshGroupSwitches() {
    for (const { box, ids } of groupSwitches) {
      const on = ids.filter(id => switches.get(id).checked).length;
      box.checked = on === ids.length;
      box.indeterminate = on > 0 && on < ids.length;
    }
  }

  // ---------- pieces ----------------------------------------------------

  // "/courses/:course/modules" -> an example address, not a link: the parts
  // the user fills in (their Canvas site, a course or account ID) are shown as
  // placeholders. Settings apply to every enabled site, so no one site is used.
  function exampleUrl(path) {
    const ph = text => el('span', { className: 'placeholder', textContent: text });
    const parts = [ph('your-canvas-site')];
    for (const piece of path.split(/(:course|:account)/)) {
      if (piece === ':course') parts.push(ph('course-id'));
      else if (piece === ':account') parts.push(ph('account-id'));
      else if (piece) parts.push(piece);
    }
    return el('code', { className: 'example' }, 'https://', ...parts);
  }

  // The (i) next to each title: a tooltip naming who made the feature. It
  // shows on hover or keyboard focus; a click (or tap) keeps it open until
  // Esc or a click elsewhere, so the project link inside can be used.
  let bubbleCount = 0;
  function creditBubble(f) {
    const source = SOURCES[f.source];
    if (!source) return null;
    const id = `credit-${++bubbleCount}`;
    const button = el('button', { type: 'button', className: 'info', textContent: 'i' });
    button.setAttribute('aria-label', `Who made ${f.title}`);
    button.setAttribute('aria-describedby', id);
    button.setAttribute('aria-expanded', 'false');
    const tip = el('span', { id, className: 'bubble', role: 'tooltip' },
      'From ',
      el('a', { href: source.url, target: '_blank', rel: 'noopener', textContent: source.project }),
      ` by ${source.author}. ${source.license} license.`);
    const wrap = el('span', { className: 'credit' }, button, tip);
    const pin = on => {
      wrap.classList.toggle('pinned', on);
      button.setAttribute('aria-expanded', String(on));
    };
    button.addEventListener('click', () => pin(!wrap.classList.contains('pinned')));
    wrap.addEventListener('keydown', e => { if (e.key === 'Escape') { pin(false); button.blur(); } });
    wrap.__unpin = () => pin(false);
    return wrap;
  }

  function featureRow(f, locked) {
    const id = `feature-${f.id}`;
    const box = el('input', { type: 'checkbox', id, checked: isEnabled(f, stored), disabled: locked });
    box.addEventListener('change', () => { refreshGroupSwitches(); save(); });
    switches.set(f.id, box);
    const descId = `${id}-desc`;
    box.setAttribute('aria-describedby', descId);

    return el('li', { className: 'feature' },
      box,
      el('div', { className: 'feature-text' },
        el('div', { className: 'feature-head' },
          el('label', { htmlFor: id, className: 'feature-title', textContent: f.title }),
          f.experimental ? el('span', { className: 'badge', textContent: 'Experimental' }) : null,
          creditBubble(f)),
        el('p', { id: descId, className: 'feature-desc', textContent: f.description }),
        f.seeAt ? el('p', { className: 'feature-meta' }, 'Example: ', exampleUrl(f.seeAt)) : null));
  }

  function groupSwitch(label, ids, locked) {
    const box = el('input', { type: 'checkbox', className: 'group-switch', disabled: locked });
    box.setAttribute('aria-label', `Turn all ${label} on or off`);
    box.addEventListener('change', () => {
      for (const fid of ids) switches.get(fid).checked = box.checked;
      refreshGroupSwitches();
      save();
    });
    groupSwitches.push({ box, ids });
    return el('label', { className: 'group-switch-label' }, box, 'All');
  }

  // The line under the Admins heading.
  function adminStatus() {
    const recheck = el('button', { type: 'button', className: 'link', textContent: checking ? 'Checking…' : 'Re-check my permissions', disabled: checking });
    recheck.addEventListener('click', recheckAdmin);

    let text;
    if (!host) text = 'Turn the extension on for your Canvas site (toolbar icon) to unlock these tools if you are an admin there.';
    else if (site.admin === true) text = `You have admin rights on ${host}.`;
    else if (site.admin === false) text = `You don't currently have admin rights on ${host}, so these tools can't be used or changed.`;
    else if (site.admin === null) text = `Admin rights on ${host} couldn't be checked, so these tools are locked.`;
    else text = `Admin rights on ${host} haven't been checked yet, so these tools are locked.`;

    return el('p', { className: `admin-status ${site.admin === true ? 'ok' : 'locked'}`, role: 'status' },
      text, ' ', host ? recheck : null, checkNote ? el('span', { className: 'check-note', textContent: ` ${checkNote}` }) : null);
  }

  async function recheckAdmin() {
    checking = true; checkNote = ''; render();
    try {
      const tabs = await chrome.tabs.query({ url: `https://${host}/*` });
      if (!tabs.length) {
        checkNote = `Open ${host} in a tab and sign in, then try again.`;
      } else {
        const result = await SITES.checkAdmin(tabs[0].id, host);
        if (result.error) checkNote = `Canvas didn't answer (${result.error}). Make sure you're signed in, then try again.`;
      }
    } catch (e) {
      checkNote = `Couldn't check: ${e.message}`;
    }
    checking = false;
    site = await SITES.get(host);
    render();
  }

  // ---------- page ------------------------------------------------------

  function renderSitePicker() {
    const box = $('site');
    if (!hosts.length) {
      box.replaceChildren(el('p', { className: 'muted', textContent: 'The extension isn’t turned on for any Canvas site yet. Open your Canvas site, click the toolbar icon and choose "Turn on and reload".' }));
      return;
    }
    if (hosts.length === 1) {
      box.replaceChildren(el('p', {}, 'Your Canvas site: ', el('strong', { textContent: host })));
      return;
    }
    const select = el('select', { id: 'site-select' }, ...hosts.map(h => el('option', { value: h, textContent: h, selected: h === host })));
    select.addEventListener('change', async () => { host = select.value; site = await SITES.get(host); checkNote = ''; render(); });
    box.replaceChildren(el('label', { htmlFor: 'site-select' }, 'Show admin status for: '), select);
  }

  function render() {
    renderSitePicker();
    const root = $('groups');
    root.replaceChildren();
    switches.clear();
    groupSwitches.length = 0;

    for (const audience of AUDIENCES) {
      const inAudience = FEATURES.filter(f => f.audience === audience.id);
      if (!inAudience.length) continue;
      const locked = audience.id === 'admins' && site.admin !== true;

      const areas = [...new Set(inAudience.map(f => f.area))].sort();
      const section = el('section', { className: `audience${locked ? ' is-locked' : ''}` },
        el('div', { className: 'audience-head' },
          el('h2', { textContent: audience.title }),
          groupSwitch(audience.title, inAudience.map(f => f.id), locked)),
        el('p', { className: 'audience-desc', textContent: audience.description }),
        audience.id === 'admins' ? adminStatus() : null);

      for (const area of areas) {
        const inArea = inAudience.filter(f => f.area === area);
        section.append(
          el('details', { className: 'area', open: true },
            el('summary', {},
              el('span', { className: 'area-title', textContent: area }),
              el('span', { className: 'area-count', textContent: `${inArea.length} tool${inArea.length === 1 ? '' : 's'}` })),
            el('div', { className: 'area-switch' }, groupSwitch(area, inArea.map(f => f.id), locked)),
            el('ul', { className: 'features' }, ...inArea.map(f => featureRow(f, locked)))));
      }
      root.append(section);
    }
    refreshGroupSwitches();
  }

  $('reset').addEventListener('click', async () => {
    stored = {};
    await chrome.storage.local.set({ features: {} });
    render();
    $('reload').hidden = false;
  });

  // A click anywhere else closes an open credit tooltip.
  document.addEventListener('pointerdown', e => {
    for (const w of document.querySelectorAll('.credit.pinned')) if (!w.contains(e.target)) w.__unpin();
  });

  // Keep up if the popup finishes an admin check while this page is open.
  chrome.storage.onChanged.addListener(async (changes, area) => {
    if (area !== 'local' || !changes.sites || checking || !host) return;
    site = await SITES.get(host);
    render();
  });

  (async () => {
    const [{ features = {} }, { origins = [] }] = await Promise.all([
      chrome.storage.local.get('features'),
      chrome.permissions.getAll(),
    ]);
    stored = features;
    hosts = origins.filter(o => o.startsWith('https://') && o.endsWith('/*')).map(o => new URL(o.slice(0, -1)).host);
    host = hosts[0] || null;
    if (host) site = await SITES.get(host);
    render();
  })();
})();
