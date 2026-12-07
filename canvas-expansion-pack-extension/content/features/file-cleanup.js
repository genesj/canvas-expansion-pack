// Canvas Expansion Pack: Clean up files (see the notes at the top of core.js).
//
// A green "Clean up files" button on the course Files page. The tool itself
// is CanvCleanup's Course File Cleanup by Chris Powell (MIT),
// vendor/canvcleanup/teacher/filecleanup_src.js. background.js injects it only
// when the button is clicked (through content/bridge.js), as it does for the
// Admin Tools.
//
// The button sits just left of Canvas's own Folder and Upload buttons, which
// Canvas only shows to people who can manage the course's files, so others
// never see it. Canvas redraws that toolbar (for example when you open a
// folder), so the button is put back whenever it goes missing.

(() => {
  'use strict';

  const { launch, waitFor, register } = window.__canvasExpansionPack;

  const PAGE_RE = /^\/courses\/\d+\/files(\/|$)/;
  const ANCHOR = '[data-testid="create-folder-button"], [data-testid="upload-button"]';

  function createFileCleanupFeature() {
    let button;

    function place() {
      const anchor = document.querySelector(ANCHOR);
      if (anchor) launch.dock(button, anchor);
    }

    async function init() {
      if (!await waitFor(ANCHOR)) return;
      button = launch.create('cbt-file-cleanup', 'Clean up files', () =>
        document.dispatchEvent(new CustomEvent('cep:run-admin-tool', { detail: 'file-cleanup' })));
      button.title = 'Find duplicate and unused files and free up course storage';
      button.style.marginInlineEnd = '8px';
      place();
      let queued = false;
      new MutationObserver(() => {
        if (queued || (button.isConnected && button.nextElementSibling?.matches(ANCHOR))) return;
        queued = true;
        requestAnimationFrame(() => { queued = false; place(); });
      }).observe(document.getElementById('content') || document.body, { childList: true, subtree: true });
    }

    return {
      name: 'Clean up files',
      matches: path => PAGE_RE.test(path),
      init,
    };
  }

  register(createFileCleanupFeature);
})();
