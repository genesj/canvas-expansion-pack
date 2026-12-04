// Canvas Expansion Pack: Cross-list sections item for the Admin Tools menu
// (content/admin-tools-menu.js). The tool itself is CanvAdminTools'
// cross-list helper by Chris Powell (MIT), vendor/canvadmintools/src/crosslist.js,
// injected only when chosen.

(() => {
  'use strict';

  window.__canvasExpansionPack.adminTools?.push({
    order: 10,
    label: 'Cross-list sections',
    hint: 'Move sections from other courses into one course',
    tool: 'crosslist',
  });
})();
