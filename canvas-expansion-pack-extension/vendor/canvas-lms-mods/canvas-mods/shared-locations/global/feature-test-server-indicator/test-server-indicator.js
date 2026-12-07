// Generated from vendor/Canvas-LMS-Mods/canvas-mods/shared-locations/global/feature-test-server-indicator/test-server-indicator.js by tools/sync-vendor.mjs. Do not edit;
// change patches/canvas-lms-mods/ or tools/vendor.config.mjs instead.
(() => {
  chrome.storage.local.get(
    {
      globalNavTestIndicator: true,
    },
    function (items) {
      if (items.globalNavTestIndicator) {
        setGlobalNavTestIndicator();
      }
    }
  );

  function setGlobalNavTestIndicator() {
    const body = document.body;
    if (body) {
      if (!body.classList.contains("ski-global-nav-test-indicator")) {
        body.classList.add("ski-global-nav-test-indicator");
      }
    }
  }
})();
