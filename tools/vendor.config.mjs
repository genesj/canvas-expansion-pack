// Which upstream files the extension ships, and how they are changed on the way in.
// Used by tools/sync-vendor.mjs. See tools/README.md.
//
// source     folder under vendor/ (a git subtree; never edited by hand)
// dest       folder inside the extension where the shipped copies go
// files      paths relative to `source`. Only these are copied, so nothing
//            unused ships. Folder structure is kept.
// patches    folder of .patch files applied in name order (paths relative to `source`)
// transforms functions (text, path) => text run on every copied .js file after patching

// Canvas-LMS-Mods reads its settings from chrome.storage.sync. We keep settings
// on one machine, so every read and write goes to chrome.storage.local instead.
const storageSyncToLocal = text => text.replace(/\bchrome\.storage\.sync\b/g, 'chrome.storage.local');

export default [
  {
    name: 'CanvAdminTools',
    source: 'vendor/CanvAdminTools',
    dest: 'canvas-expansion-pack-extension/vendor/canvadmintools',
    files: [
      'LICENSE',
      'src/crosslist.js',
      'src/enroll.js',
    ],
    patches: 'patches/canvadmintools',
    transforms: [],
  },
  {
    name: 'Canvas-LMS-Mods',
    source: 'vendor/Canvas-LMS-Mods',
    dest: 'canvas-expansion-pack-extension/vendor/canvas-lms-mods',
    // Feature files are added here in milestone 4, from the feature registry.
    files: [
      'LICENSE',
    ],
    patches: 'patches/canvas-lms-mods',
    transforms: [storageSyncToLocal],
  },
];
