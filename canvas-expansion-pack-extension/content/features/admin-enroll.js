// Canvas Expansion Pack: Add or remove an enrollment item for the Admin Tools
// menu (content/admin-tools-menu.js). The tool itself is CanvAdminTools'
// enrollment helper by Chris Powell (MIT), vendor/canvadmintools/src/enroll.js,
// injected only when chosen. Needs the Import SIS Data permission.

(() => {
  'use strict';

  window.__canvasExpansionPack.adminTools?.push({
    order: 20,
    label: 'Add or remove an enrollment',
    hint: 'One person, one section, one role, even in concluded courses',
    tool: 'enroll',
  });
})();
