// Canvas Expansion Pack: CEP Configuration (see the notes at the top of core.js).
//
// Turns each tool on or off for this browser. Opened from a "CEP Configuration"
// link added to the bottom of the course navigation.
//
// Where the switches are kept
//   localStorage on the Canvas site, under STORE_KEY, as the list of tools
//   that are turned OFF (so a new tool starts on). The content script runs in
//   the page's world, where chrome.storage isn't available; localStorage
//   needs no extra permission. The flip side: switches are per browser and
//   per Canvas site, and clearing the site's data turns everything back on.
//
// When a switch takes effect
//   main.js only starts tools that are on. A turned-off tool's early() and
//   init() never run, so it adds no buttons and wraps nothing. Changes apply
//   on the next page load; the dialog offers a reload.

(() => {
    'use strict';
  
    const { el, btn, debug } = window.__canvasExpansionPack;
    const { addStyles, modal } = window.__canvasExpansionPack;
  
    const STORE_KEY = 'cep-settings';
  
    // ==================================================================
    // Store
    // ==================================================================
    const read = () => {
      try {
        const saved = JSON.parse(localStorage.getItem(STORE_KEY));
        return { off: Array.isArray(saved?.off) ? saved.off.filter(id => typeof id === 'string') : [] };
      } catch { return { off: [] }; }
    };
    const loaded = read(); // what this page load started with
  
    const settings = {
      isOn: id => !loaded.off.includes(id),
      // Saves a switch. Returns false if the browser wouldn't save it.
      set(id, on) {
        const off = new Set(read().off);
        if (on) off.delete(id); else off.add(id);
        try { localStorage.setItem(STORE_KEY, JSON.stringify({ off: [...off] })); return true; } catch { return false; }
      },
      savedOn: id => !read().off.includes(id),
    };
  
    // ==================================================================
    // Nav link and dialog
    // ==================================================================
    addStyles(String.raw`
      .cbt-settings-dialog { width: min(720px, calc(100vw - 32px)); }
      .cbt-settings-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 4px 24px;
        margin: 16px 0 0;
        padding: 0;
        list-style: none;
      }
      @media (max-width: 600px) { .cbt-settings-grid { grid-template-columns: minmax(0, 1fr); } }
      .cbt-settings-row {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        padding: 10px 0;
        border-bottom: 1px solid var(--cbt-border-light);
        cursor: pointer;
      }
      .cbt-settings-name { font-weight: 600; }
  
      /* On/off switch: a checkbox with role="switch" */
      .cbt input.cbt-switch {
        appearance: none;
        -webkit-appearance: none;
        flex: none;
        position: relative;
        width: 40px;
        height: 22px;
        margin: 1px 0 0;
        background: var(--cbt-border);
        border-radius: 11px;
        cursor: pointer;
        transition: background .15s;
      }
      .cbt input.cbt-switch::after {
        content: "";
        position: absolute;
        top: 3px;
        left: 3px;
        width: 16px;
        height: 16px;
        background: #fff;
        border-radius: 50%;
        transition: transform .15s;
      }
      .cbt input.cbt-switch:checked { background: var(--cbt-primary); }
      .cbt input.cbt-switch:checked::after { transform: translateX(18px); }
    `);
  
    // Tools in the order they're listed (row by row, left column first).
    // A tool missing from this list goes at the end.
    const ORDER = [
      'modules-batch-edit', 'assignments-batch-edit',
      'item-bank-editor', 'bulk-fudge-points',
      'advanced-reports', 'module-breadcrumbs',
    ];
  
    // Adds the link to the bottom of the course navigation. `features` is every
    // tool, on or off.
    function start(features) {
      const nav = document.querySelector('#section-tabs');
      if (!nav || document.getElementById('cbt-settings-link')) return;
  
      const tools = features
        .filter(f => f.id)
        .sort((a, b) => (ORDER.indexOf(a.id) + 1 || 99) - (ORDER.indexOf(b.id) + 1 || 99));
  
      const link = el('a', { id: 'cbt-settings-link', href: '#', textContent: 'CEP Configuration' });
      link.setAttribute('role', 'button');
      link.setAttribute('aria-haspopup', 'dialog');
      nav.append(el('li', { className: 'section' }, link));
  
      let dialog = null;
      link.addEventListener('click', e => {
        e.preventDefault();
        dialog ||= modal('cbt-settings-dialog');
        dialog.node.classList.add('cbt-settings-dialog');
        dialog.node.setAttribute('aria-labelledby', 'cbt-settings-title');
        show(dialog, tools);
      });
      debug('CEP Configuration link added');
    }
  
    function show(dialog, tools) {
      const reload = btn('Reload page', () => location.reload(), 'cbt-primary');
      const note = el('p', { className: 'cbt-hint', textContent: 'Changes apply when the page reloads.' });
      const refresh = () => {
        const changed = tools.some(f => settings.savedOn(f.id) !== settings.isOn(f.id));
        reload.hidden = !changed;
      };
  
      const rows = tools.map(f => {
        const id = `cbt-settings-${f.id}`;
        const input = el('input', { type: 'checkbox', id, className: 'cbt-switch', checked: settings.savedOn(f.id) });
        input.setAttribute('role', 'switch');
        input.setAttribute('aria-describedby', `${id}-desc`);
        input.addEventListener('change', () => {
          if (!settings.set(f.id, input.checked)) {
            input.checked = !input.checked;
            note.textContent = 'Your browser didn’t let this setting be saved.';
          }
          refresh();
        });
        // Clicking anywhere on the row flips the switch (the label does this).
        return el('li', {},
          el('label', { className: 'cbt-settings-row', htmlFor: id },
            el('span', {},
              el('span', { className: 'cbt-settings-name', textContent: f.label || f.name }),
              el('span', { id: `${id}-desc`, className: 'cbt-sub', textContent: f.description || '' })),
            input));
      });
  
      dialog.show(
        el('h2', { id: 'cbt-settings-title', textContent: 'CEP Configuration' }),
        note,
        el('ul', { className: 'cbt-settings-grid' }, ...rows),
        el('div', { className: 'cbt-actions' }, btn('Close', () => dialog.close()), reload));
      refresh();
    }
  
    Object.assign(window.__canvasExpansionPack, { settings, settingsLink: { start } });
  })();
  