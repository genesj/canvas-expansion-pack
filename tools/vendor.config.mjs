// Which upstream files the extension ships, and how they are changed on the way in.
// Used by tools/sync-vendor.mjs. See tools/README.md.
//
// source     folder under vendor/ (a git subtree; never edited by hand)
// dest       folder inside the extension where the shipped copies go
// files      paths relative to `source`. Only these are copied, so nothing
//            unused ships. Folder structure is kept.
// patches    folder of .patch files applied in name order (paths relative to `source`)
// transforms functions (text, path) => text run on every copied .js file after patching
// generate   optional: { [repo-relative path]: () => file text } for files made
//            from the upstream project (checked by --check like the copies)

// Canvas-LMS-Mods reads its settings from chrome.storage.sync. We keep settings
// on one machine, so every read and write goes to chrome.storage.local instead.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readMods, modsRegistrySource } from './mods.mjs';

const MODS = 'vendor/Canvas-LMS-Mods';
const MODS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', MODS);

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
    name: 'CanvCleanup',
    source: 'vendor/CanvCleanup',
    dest: 'canvas-expansion-pack-extension/vendor/canvcleanup',
    files: [
      'LICENSE',
      'teacher/filecleanup_src.js',
    ],
    patches: 'patches/canvcleanup',
    transforms: [],
  },
  {
    name: 'Canvas-LMS-Mods',
    source: MODS,
    dest: 'canvas-expansion-pack-extension/vendor/canvas-lms-mods',
    // Everything its manifest loads except files used only by [DEPRECATED]
    // settings; worked out by tools/mods.mjs.
    files: ['LICENSE', ...readMods(MODS_DIR).shipped],
    patches: 'patches/canvas-lms-mods',
    transforms: [storageSyncToLocal],
    generate: {
      'canvas-expansion-pack-extension/shared/mods-registry.js': () => modsRegistrySource(MODS_DIR),
    },
  },
];
