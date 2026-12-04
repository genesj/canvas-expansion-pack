// Canvas Expansion Pack: Settings page.
//
// Built entirely from shared/feature-registry.js: Audience > Area > feature.
// Each switch saves at once to storage.local under "features"
// ({ [featureId]: true|false }); background.js listens and re-registers the
// content scripts. Only choices that differ from a feature's default are
// kept, so changing a default in the registry reaches everyone who hasn't
// chosen otherwise.
//
// The site picker chooses which enabled Canvas site the "Where" links point
// at and whose admin status applies (shared/site-status.js). The Admins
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

  // "/courses/:course/modules" -> a link on the picked site, or plain text
  // with a hint when we don't know the course/account yet.
  function whereLink(path) {
    const missing = [];
    const filled = path
      .replace(':course', () => site.lastCourse || (missing.push('course'), ':course'))
      .replace(':account', () => site.accountId || (missing.push('account'), ':account'));
    if (host && !missing.length) {
      const href = `https://${host}${filled}`;
      return el('a', { href, target: '_blank', rel: 'noopener', textContent: `${host}${filled}` });
    }
    const hint = !host ? '' : missing.includes('course')
      ? ' (open any course on your site and this becomes a link)'
      : ' (open your account in Canvas and this becomes a link)';
    return el('span', {}, el('code', { textContent: path }), hint);
  }

  let bubbleCount = 0;
  function creditBubble(f) {
    const source = SOURCES[f.source];
    if (!source) return null;
    const id = `credit-${++bubbleCount}`;
    const button = el('button', { type: 'button', className: 'info', textContent: 'i' });
    button.setAttribute('aria-label', `Who made ${f.title}`);
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', id);
    const note = el('span', { id, className: 'bubble', role: 'note', hidden: true },
      'From ',
      el('a', { href: source.url, target: '_blank', rel: 'noopener', textContent: source.project }),
      ` by ${source.author}. ${source.license} license.`);
    button.addEventListener('click', () => {
      note.hidden = !note.hidden;
      button.setAttribute('aria-expanded', String(!note.hidden));
    });
    return el('span', { className: 'credit' }, button, note);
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
        f.seeAt ? el('p', { className: 'feature-meta' }, 'Where: ', whereLink(f.seeAt)) : null));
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
    box.replaceChildren(el('label', { htmlFor: 'site-select' }, 'Show links and admin status for: '), select);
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
