// Canvas Expansion Pack: Settings page.
//
// Built entirely from shared/feature-registry.js: Audience > Area > feature.
// Each switch saves at once to storage.local under "features"
// ({ [featureId]: true|false }); background.js listens and re-registers the
// content scripts. Only choices that differ from a feature's default are
// kept, so changing a default in the registry reaches everyone who hasn't
// chosen otherwise.
//
// No HTML strings: every element is built with DOM calls and text goes in
// through textContent.

(() => {
  'use strict';

  const { AUDIENCES, FEATURES, SOURCES, isEnabled } = globalThis.CEP_REGISTRY;
  const $ = id => document.getElementById(id);

  function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    for (const child of children) if (child != null) node.append(child);
    return node;
  }

  let stored = {};
  const switches = new Map(); // feature id -> checkbox
  const groupSwitches = [];   // { box, ids }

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

  function featureRow(f) {
    const id = `feature-${f.id}`;
    const box = el('input', { type: 'checkbox', id, checked: isEnabled(f, stored) });
    box.addEventListener('change', () => { refreshGroupSwitches(); save(); });
    switches.set(f.id, box);

    const source = SOURCES[f.source];
    const descId = `${id}-desc`;
    box.setAttribute('aria-describedby', descId);

    return el('li', { className: 'feature' },
      box,
      el('div', { className: 'feature-text' },
        el('label', { htmlFor: id, className: 'feature-title' },
          f.title,
          f.experimental ? el('span', { className: 'badge', textContent: 'Experimental' }) : null),
        el('p', { id: descId, className: 'feature-desc', textContent: f.description }),
        el('p', { className: 'feature-meta' },
          f.seeAt ? el('span', {}, 'Where: ', el('code', { textContent: f.seeAt })) : null,
          source ? el('span', { className: 'credit' }, 'From ',
            el('a', { href: source.url, target: '_blank', rel: 'noopener', textContent: source.project }),
            ` by ${source.author}`) : null)));
  }

  function groupSwitch(label, ids) {
    const box = el('input', { type: 'checkbox', className: 'group-switch' });
    box.setAttribute('aria-label', `Turn all ${label} on or off`);
    box.addEventListener('change', () => {
      for (const fid of ids) switches.get(fid).checked = box.checked;
      refreshGroupSwitches();
      save();
    });
    groupSwitches.push({ box, ids });
    return el('label', { className: 'group-switch-label' }, box, 'All');
  }

  function render() {
    const root = $('groups');
    root.replaceChildren();
    switches.clear();
    groupSwitches.length = 0;

    for (const audience of AUDIENCES) {
      const inAudience = FEATURES.filter(f => f.audience === audience.id);
      if (!inAudience.length) continue;

      const areas = [...new Set(inAudience.map(f => f.area))].sort();
      const section = el('section', { className: 'audience' },
        el('div', { className: 'audience-head' },
          el('h2', { textContent: audience.title }),
          groupSwitch(audience.title, inAudience.map(f => f.id))),
        el('p', { className: 'audience-desc', textContent: audience.description }));

      for (const area of areas) {
        const inArea = inAudience.filter(f => f.area === area);
        section.append(
          el('details', { className: 'area', open: true },
            el('summary', {},
              el('span', { className: 'area-title', textContent: area }),
              el('span', { className: 'area-count', textContent: `${inArea.length} tool${inArea.length === 1 ? '' : 's'}` })),
            el('div', { className: 'area-switch' }, groupSwitch(area, inArea.map(f => f.id))),
            el('ul', { className: 'features' }, ...inArea.map(featureRow))));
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

  chrome.storage.local.get('features').then(({ features = {} }) => {
    stored = features;
    render();
  });
})();
