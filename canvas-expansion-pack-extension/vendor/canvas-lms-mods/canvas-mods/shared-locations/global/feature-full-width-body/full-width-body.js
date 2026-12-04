// Generated from vendor/Canvas-LMS-Mods/canvas-mods/shared-locations/global/feature-full-width-body/full-width-body.js by tools/sync-vendor.mjs. Do not edit;
// change patches/canvas-lms-mods/ or tools/vendor.config.mjs instead.
(() => {
  chrome.storage.local.get(
    {
      globalBodyFullWidth: true,
    },
    function (items) {
      if (items.globalBodyFullWidth) {
        setBodyToFullWidth();
      }
    }
  );

  /*
    Adds the full-width class to the document body
  */
  function setBodyToFullWidth() {
    const body = document.body;
    if (body) {
      if (!body.classList.contains("full-width")) {
        body.classList.add("full-width");
      }
    }
  }
})();
