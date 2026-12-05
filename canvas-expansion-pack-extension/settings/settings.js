// Canvas Expansion Pack: Settings page.
//
// Built entirely from shared/feature-registry.js: Audience > Area > feature.
// Each switch saves at once to storage.local under "features"
// ({ [featureId]: true|false }); background.js listens, re-registers the
// content scripts and passes Canvas LMS Mods its on/off settings. Only choices
// that differ from a feature's default are kept, so changing a default in the
// registry reaches everyone who hasn't chosen otherwise.
//
// Number settings of Canvas LMS Mods features (e.g. a default height) are
// saved straight to storage.local under the key that feature reads.
//
// Feature choices apply to every enabled Canvas site. The site picker only
// chooses whose admin status applies (shared/site-status.js). The Admins
// group is shown to everyone but locked unless that site says the user is
// an admin; locked switches keep their state.
//
// Areas start collapsed. Searching or filtering opens the areas with matches
// and hides the rest; clearing them puts the areas back as they were.
//
// No HTML strings: every element is built with DOM calls and text goes in
// through textContent.

(() => {
  'use strict';

  const { AUDIENCES, FEATURES, SOURCES, defaultOf, isEnabled } = globalThis.CEP_REGISTRY;
  const SITES = globalThis.CEP_SITES;
  const $ = id => document.getElementById(id);

  function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    for (const child of children) if (child != null && child !== false) node.append(child);
    return node;
  }

  const OPTION_KEYS = FEATURES.flatMap(f => (f.options || []).map(o => o.key));

  let stored = {};     // saved on/off choices
  let values = {};     // saved number settings, by key
  let hosts = [];      // enabled sites, e.g. ['canvas.example.edu']
  let host = null;     // the one picked
  let site = {};       // what we know about it
  let checking = false;
  let checkNote = '';
  const openAreas = new Set(); // "audience/area" the user has opened
  const switches = new Map();  // feature id -> checkbox
  const rows = new Map();      // feature id -> { li, text, onChange }
  const groupSwitches = [];    // { box, ids }
  const areaCounts = [];       // { node, ids }

  // ---------- saving ----------------------------------------------------

  async function save() {
    const next = {};
    for (const f of FEATURES) {
      const on = switches.get(f.id).checked;
      if (on !== defaultOf(f)) next[f.id] = on; // keep only non-defaults
    }
    stored = next;
    await chrome.storage.local.set({ features: next });
    showSaved();
  }

  function showSaved() { $('reload').hidden = false; }

  function refreshCounts() {
    for (const { box, ids } of groupSwitches) {
      const on = ids.filter(id => switches.get(id).checked).length;
      box.checked = on === ids.length;
      box.indeterminate = on > 0 && on < ids.length;
    }
    for (const { node, ids } of areaCounts) {
      const on = ids.filter(id => switches.get(id).checked).length;
      node.textContent = `${on} of ${ids.length} on`;
    }
    for (const { onChange } of rows.values()) onChange();
  }

  // ---------- pieces ----------------------------------------------------

  // "/courses/:course/modules" -> an example address, not a link: the parts
  // the user fills in are shown as placeholders. Settings apply to every
  // enabled site, so no one site is used.
  const PLACEHOLDERS = { ':course': 'course-id', ':account': 'account-id', ':user': 'user-id', ':id': 'id' };
  function exampleUrl(path) {
    const ph = text => el('span', { className: 'placeholder', textContent: text });
    const parts = [ph('your-canvas-site')];
    for (const piece of path.split(/(:[a-z]+)/)) {
      if (piece.startsWith(':')) parts.push(ph(PLACEHOLDERS[piece] || piece.slice(1) + '-id'));
      else if (piece) parts.push(piece);
    }
    return el('code', { className: 'example' }, 'https://', ...parts);
  }

  // A button with a bubble: it shows on hover or keyboard focus, and a click
  // (or tap) keeps it open until Esc or a click elsewhere, so a link inside
  // can be used.
  let bubbleCount = 0;
  function withBubble(button, wrapClass, ...tipContent) {
    const id = `bubble-${++bubbleCount}`;
    button.setAttribute('aria-describedby', id);
    button.setAttribute('aria-expanded', 'false');
    const tip = el('span', { id, className: 'bubble', role: 'tooltip' }, ...tipContent);
    const wrap = el('span', { className: `pop ${wrapClass}` }, button, tip);
    const pin = on => {
      wrap.classList.toggle('pinned', on);
      button.setAttribute('aria-expanded', String(on));
    };
    button.addEventListener('click', () => pin(!wrap.classList.contains('pinned')));
    wrap.addEventListener('keydown', e => { if (e.key === 'Escape') { pin(false); button.blur(); } });
    wrap.__unpin = () => pin(false);
    return wrap;
  }

  // The project tag on each tool. It names who made it; the bubble has the
  // full credit and the project link.
  function creditTag(f) {
    const source = SOURCES[f.source];
    if (!source) return null;
    const button = el('button', { type: 'button', className: `tag tag-${f.source}`, textContent: source.tag });
    button.setAttribute('aria-label', `${source.tag}: who made ${f.title}`);
    return withBubble(button, 'credit',
      'From ',
      el('a', { href: source.url, target: '_blank', rel: 'noopener', textContent: source.project }),
      ` by ${source.author}. ${source.license} license.`);
  }

  // "Usage Location" link on each tool: the bubble shows an example address
  // of the Canvas page where the tool appears.
  function usageLocation(f) {
    const button = el('button', { type: 'button', className: 'link usage-link', textContent: 'Usage Location' });
    button.setAttribute('aria-label', `Usage Location of ${f.title}`);
    return withBubble(button, 'usage', exampleUrl(f.seeAt));
  }

  // Long descriptions show their first lines, with More / Less.
  function description(f, id) {
    const p = el('p', { id, className: 'feature-desc', textContent: f.description });
    if (f.description.length <= 150) return p;
    p.classList.add('clamped');
    const more = el('button', { type: 'button', className: 'link more', textContent: 'More' });
    more.setAttribute('aria-expanded', 'false');
    more.addEventListener('click', () => {
      const open = p.classList.toggle('clamped') === false;
      more.textContent = open ? 'Less' : 'More';
      more.setAttribute('aria-expanded', String(open));
    });
    return el('div', {}, p, more);
  }

  // A number setting of a Canvas LMS Mods feature, usable while it's on.
  function optionField(f, o, locked) {
    const id = `option-${o.key}`;
    const input = el('input', { type: 'number', id, min: '0', step: '1', inputMode: 'numeric',
      value: String(typeof values[o.key] === 'number' ? values[o.key] : o.default ?? '') });
    input.addEventListener('change', async () => {
      const n = Number.parseInt(input.value, 10);
      if (Number.isNaN(n) || n < 0) { input.value = String(values[o.key] ?? o.default ?? ''); return; }
      input.value = String(n);
      values[o.key] = n;
      await chrome.storage.local.set({ [o.key]: n });
      showSaved();
    });
    const sync = () => { input.disabled = locked || !switches.get(f.id).checked; };
    return { node: el('div', { className: 'option' }, el('label', { htmlFor: id, textContent: o.label }), input), sync };
  }

  function featureRow(f, locked) {
    const id = `feature-${f.id}`;
    const box = el('input', { type: 'checkbox', id, checked: isEnabled(f, stored), disabled: locked });
    box.addEventListener('change', () => { refreshCounts(); save(); });
    switches.set(f.id, box);
    const descId = `${id}-desc`;
    box.setAttribute('aria-describedby', descId);

    const options = (f.options || []).map(o => optionField(f, o, locked));
    const li = el('li', { className: 'feature' },
      box,
      el('div', { className: 'feature-text' },
        el('div', { className: 'feature-head' },
          el('label', { htmlFor: id, className: 'feature-title', textContent: f.title }),
          f.experimental ? el('span', { className: 'badge', textContent: 'Experimental' }) : null,
          creditTag(f)),
        f.deprecated ? el('p', { className: 'feature-note', textContent: `No longer works: ${f.deprecated}` }) : null,
        description(f, descId),
        f.seeAt ? el('p', { className: 'feature-meta' }, usageLocation(f)) : null,
        f.deprecated ? el('p', { className: 'feature-status' }, el('span', { className: 'badge badge-deprecated', textContent: 'Deprecated' })) : null,
        ...options.map(o => o.node)));

    const onChange = () => {
      li.classList.toggle('is-off', !box.checked);
      for (const o of options) o.sync();
    };
    const source = SOURCES[f.source];
    const text = [f.title, f.description, f.area, f.seeAt, source?.project, source?.author]
      .filter(Boolean).join(' ').toLowerCase();
    rows.set(f.id, { li, text, onChange });
    return li;
  }

  function groupSwitch(label, ids, locked) {
    const box = el('input', { type: 'checkbox', className: 'group-switch', disabled: locked });
    box.setAttribute('aria-label', `Turn all ${label} on or off`);
    box.addEventListener('change', () => {
      for (const fid of ids) switches.get(fid).checked = box.checked;
      refreshCounts();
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
      const tab = await SITES.tabFor(host);
      if (!tab) {
        checkNote = `Open ${host} in a tab and sign in, then try again.`;
      } else {
        const result = await SITES.checkAdmin(tab.id, host);
        if (result.error) checkNote = `Canvas didn't answer (${result.error}). Click into your ${host} tab, make sure you're signed in, then try again.`;
      }
    } catch (e) {
      checkNote = `Couldn't check: ${e.message}`;
    }
    checking = false;
    site = await SITES.get(host).catch(() => site);
    render();
  }

  // ---------- search and filters -----------------------------------------

  const filters = () => ({
    q: $('q').value.trim().toLowerCase().split(/\s+/).filter(Boolean),
    audience: $('f-audience').value,
    state: $('f-state').value,
    source: $('f-source').value,
  });
  const filtering = ({ q, audience, state, source }) => !!(q.length || audience || state || source);

  function applyFilters() {
    const f = filters();
    const active = filtering(f);
    let shown = 0;
    for (const section of document.querySelectorAll('.audience')) {
      let sectionShown = 0;
      for (const area of section.querySelectorAll('.area')) {
        let areaShown = 0;
        for (const li of area.querySelectorAll('.feature')) {
          const feature = FEATURES.find(x => x.id === li.dataset.id);
          const row = rows.get(feature.id);
          const on = switches.get(feature.id).checked;
          const match = (!f.audience || feature.audience === f.audience) &&
            (!f.source || SOURCES[feature.source]?.author === f.source) &&
            (!f.state || (f.state === 'on') === on) &&
            f.q.every(word => row.text.includes(word));
          li.hidden = !match;
          if (match) areaShown++;
        }
        area.hidden = areaShown === 0;
        area.open = active ? areaShown > 0 : openAreas.has(area.dataset.key);
        sectionShown += areaShown;
      }
      section.hidden = sectionShown === 0;
      shown += sectionShown;
    }
    $('count').textContent = active ? `Showing ${shown} of ${FEATURES.length} tools` : `${FEATURES.length} tools`;
    $('empty').hidden = shown > 0;
  }

  function setupToolbar() {
    for (const a of AUDIENCES) $('f-audience').append(el('option', { value: a.id, textContent: a.title }));
    $('f-audience').options[0].textContent = 'Everyone, teachers and admins';
    // "From" is per developer: one option per author, naming their projects
    // (e.g. Chris Powell: CanvAdminTools and CanvCleanup).
    const byAuthor = new Map();
    for (const s of Object.values(SOURCES)) byAuthor.set(s.author, [...(byAuthor.get(s.author) || []), s.project]);
    for (const [author, projects] of byAuthor) {
      $('f-source').append(el('option', { value: author, textContent: `${author} (${projects.join(', ')})` }));
    }
    $('q').addEventListener('input', applyFilters);
    for (const id of ['f-audience', 'f-state', 'f-source']) $(id).addEventListener('change', applyFilters);
    $('clear').addEventListener('click', () => {
      $('q').value = '';
      for (const id of ['f-audience', 'f-state', 'f-source']) $(id).value = '';
      applyFilters();
      $('q').focus();
    });
    const openAll = open => {
      for (const area of document.querySelectorAll('.area:not([hidden])')) {
        area.open = open;
        if (!filtering(filters())) open ? openAreas.add(area.dataset.key) : openAreas.delete(area.dataset.key);
      }
    };
    $('expand').addEventListener('click', () => openAll(true));
    $('collapse').addEventListener('click', () => openAll(false));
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
    rows.clear();
    groupSwitches.length = 0;
    areaCounts.length = 0;

    for (const audience of AUDIENCES) {
      const inAudience = FEATURES.filter(f => f.audience === audience.id);
      if (!inAudience.length) continue;
      const locked = audience.id === 'admins' && site.admin !== true;

      const areas = [...new Set(inAudience.map(f => f.area))].sort();
      const section = el('section', { className: `audience${locked ? ' is-locked' : ''}` },
        el('div', { className: 'audience-head' },
          el('h2', { textContent: audience.title }),
          el('span', { className: 'audience-desc', textContent: audience.description }),
          groupSwitch(audience.title, inAudience.map(f => f.id), locked)),
        audience.id === 'admins' ? adminStatus() : null);

      for (const area of areas) {
        const inArea = inAudience.filter(f => f.area === area);
        const key = `${audience.id}/${area}`;
        const count = el('span', { className: 'area-count' });
        areaCounts.push({ node: count, ids: inArea.map(f => f.id) });
        const details = el('details', { className: 'area' },
          el('summary', {},
            el('span', { className: 'area-title', textContent: area }),
            count),
          el('div', { className: 'area-body' },
            el('div', { className: 'area-switch' }, groupSwitch(area, inArea.map(f => f.id), locked)),
            el('ul', { className: 'features' }, ...inArea.map(f => {
              const li = featureRow(f, locked);
              li.dataset.id = f.id;
              return li;
            }))));
        details.dataset.key = key;
        // Remember what the user opens, but not what a search opened.
        details.addEventListener('toggle', () => {
          if (filtering(filters())) return;
          details.open ? openAreas.add(key) : openAreas.delete(key);
        });
        section.append(details);
      }
      root.append(section);
    }
    refreshCounts();
    applyFilters();
  }

  $('reset').addEventListener('click', async () => {
    stored = {};
    values = {};
    await chrome.storage.local.set({ features: {} });
    await chrome.storage.local.remove(OPTION_KEYS);
    render();
    showSaved();
  });

  // A click anywhere else closes an open bubble.
  document.addEventListener('pointerdown', e => {
    for (const w of document.querySelectorAll('.pop.pinned')) if (!w.contains(e.target)) w.__unpin();
  });

  // Keep up if the popup finishes an admin check while this page is open.
  chrome.storage.onChanged.addListener(async (changes, area) => {
    if (area !== 'local' || !changes.sites || checking || !host) return;
    site = await SITES.get(host);
    render();
  });

  setupToolbar();
  (async () => {
    const [{ features = {}, ...saved }, { origins = [] }] = await Promise.all([
      chrome.storage.local.get(['features', ...OPTION_KEYS]),
      chrome.permissions.getAll(),
    ]);
    stored = features;
    values = saved;
    hosts = origins.filter(o => o.startsWith('https://') && o.endsWith('/*')).map(o => new URL(o.slice(0, -1)).host);
    host = hosts[0] || null;
    if (host) site = await SITES.get(host);
    render();
  })();
})();
