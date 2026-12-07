// Generated from vendor/Canvas-LMS-Mods/canvas-mods/shared-locations/global/feature-beta-server-indicator/beta-server-indicator.js by tools/sync-vendor.mjs. Do not edit;
// change patches/canvas-lms-mods/ or tools/vendor.config.mjs instead.
(() => {
  chrome.storage.local.get(
    {
      globalNavBetaIndicator: true,
    },
    function (items) {
      if (items.globalNavBetaIndicator) {
        setGlobalNavBetaIndicator();
      }
    }
  );

  function setGlobalNavBetaIndicator() {
    const body = document.body;
    if (body) {
      if (!body.classList.contains("ski-global-nav-beta-indicator")) {
        body.classList.add("ski-global-nav-beta-indicator");
      }
    }
  }
})();
