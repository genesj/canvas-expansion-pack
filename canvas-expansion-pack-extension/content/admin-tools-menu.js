// Canvas Expansion Pack: Admin Tools menu (see the notes at the top of core.js).
//
// A green "Admin Tools ▾" menu on an account or sub-account's Courses page
// (/accounts/:id), between "Search courses" and "+ Create". Each item is a
// separate feature file (content/features/admin-*.js) that adds itself to
// the list below, so turning one off in Settings removes just that item.
//
// Choosing an item asks content/bridge.js to have background.js inject the
// tool (e.g. CanvAdminTools' cross-list helper) into this page. The tools
// open their own panels and run with the signed-in user's permissions.

(() => {
  'use strict';

  const shared = window.__canvasExpansionPack;
  const { debug, launch, launchMenu, register, waitFor, addStyles } = shared;

  // Item files push { order, label, hint, tool } here as they load.
  const tools = [];
  shared.adminTools = tools;

  addStyles(`
    .cbt-admin-tools-slot { display: inline-flex; align-items: center; margin: 0 6px; }
    /* When Canvas stacks the toolbar (narrow windows), "+ Course" ends up on
       the line below: line up with the left edge and leave a gap. The class is
       set by measuring, not by a screen-width guess, so the full-width row
       layout is never touched. */
    .cbt-admin-tools-slot.cbt-stacked { margin: 0 0 8px; }
    .cbt-admin-tools-slot .cbt-launch { margin-right: 0; }
  `);

  function createAdminToolsFeature() {
    const PAGE_RE = /^\/accounts\/\d+(\/courses)?\/?$/;

    // Canvas's own controls. Instructure UI gives inputs generated ids
    // (e.g. TextInput___rg) that change between releases, so find them by
    // what they say instead.
    const findSearch = () =>
      document.querySelector('input[placeholder*="Search courses" i], input[aria-label*="Search courses" i]') ||
      [...document.querySelectorAll('input')].find(i => /search courses/i.test(i.labels?.[0]?.textContent || ''));
    const findCreate = () =>
      [...document.querySelectorAll('button, a')].find(b =>
        !b.closest('.cbt, .cbt-admin-tools-slot') &&
        (/^\+?\s*(create|course)$/i.test(b.textContent.trim()) ||
         /create (a )?new course/i.test(b.getAttribute('aria-label') || '') ||
         /create (a )?new course/i.test(b.getAttribute('title') || '')));

    // The outermost wrapper of `node` that doesn't also hold `other`: that's
    // the slot in the shared toolbar row.
    function slotOf(node, other) {
      if (!other) return node;
      let n = node;
      while (n.parentElement && !n.parentElement.contains(other)) n = n.parentElement;
      return n;
    }

    let slot = null;

    // Is "+ Course" on a line below the button (Canvas stacked the toolbar)?
    function updateStacked() {
      const create = findCreate();
      if (!slot.isConnected || !create) return;
      slot.classList.remove('cbt-stacked');
      const stacked = create.getBoundingClientRect().top >= slot.getBoundingClientRect().bottom - 1;
      slot.classList.toggle('cbt-stacked', stacked);
    }

    function place() {
      const search = findSearch();
      const create = findCreate();
      if (create) {
        const anchor = slotOf(create, search);
        if (slot.nextElementSibling !== anchor) anchor.before(slot);
        slot.firstElementChild.classList.remove('cbt-floating');
        updateStacked();
        return true;
      }
      if (search) {
        const anchor = slotOf(search, null);
        if (slot.previousElementSibling !== anchor) anchor.after(slot);
        slot.firstElementChild.classList.remove('cbt-floating');
        return true;
      }
      return false;
    }

    async function init() {
      if (!tools.length) return;
      tools.sort((a, b) => a.order - b.order);
      const menu = launchMenu('cbt-admin-tools-toggle', 'Admin Tools', tools.map(t => ({
        label: t.label,
        hint: t.hint,
        onSelect: () => document.dispatchEvent(new CustomEvent('cep:run-admin-tool', { detail: t.tool })),
      })));
      slot = document.createElement('span');
      slot.className = 'cbt-admin-tools-slot';
      slot.append(menu.button);

      await waitFor(() => findSearch() || findCreate());
      if (!place()) {
        debug('Admin Tools: could not find "Search courses" or "+ Create"; showing the button in the corner.');
        launch.float(menu.button);
      }

      addEventListener('resize', updateStacked);

      // Canvas redraws this page (React) as you search or page through
      // results; put the button back if a redraw drops it. Cheap: it only
      // looks when the page changes, and does nothing while the button is in place.
      let pending = false;
      new MutationObserver(() => {
        if (pending || slot.isConnected || menu.button.classList.contains('cbt-floating')) return;
        pending = true;
        requestAnimationFrame(() => { pending = false; if (!slot.isConnected) place(); });
      }).observe(document.body, { childList: true, subtree: true });
    }

    return {
      name: 'Admin Tools menu',
      matches: path => PAGE_RE.test(path),
      init,
    };
  }

  register(createAdminToolsFeature);
})();
