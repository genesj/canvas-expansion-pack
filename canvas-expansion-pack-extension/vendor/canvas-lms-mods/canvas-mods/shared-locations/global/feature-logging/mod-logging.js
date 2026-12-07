// Generated from vendor/Canvas-LMS-Mods/canvas-mods/shared-locations/global/feature-logging/mod-logging.js by tools/sync-vendor.mjs. Do not edit;
// change patches/canvas-lms-mods/ or tools/vendor.config.mjs instead.
"use strict";

let SKI_DEBUG_MODE = false;
chrome.storage.local.get(
  {
    enableDetailedLogging: false,
  },
  function (items) {
    SKI_DEBUG_MODE = items.enableDetailedLogging;
  }
);
