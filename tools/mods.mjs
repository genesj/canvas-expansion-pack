// Reads the Canvas-LMS-Mods project in vendor/ and works out, without any
// hand-kept list:
//   - which of its files the extension ships (everything its manifest loads,
//     except files used only by [DEPRECATED] settings)
//   - one Settings entry per non-deprecated setting on its options page, with
//     the files that read that setting, the pages they run on, its default,
//     its label and the matching README's description
//   - its content-script groups (one per manifest entry), in manifest order
// Our own choices (audience, area, fixes) are in tools/mods.overrides.mjs.
//
// Used by tools/vendor.config.mjs, so `node tools/sync-vendor.mjs` regenerates
// canvas-expansion-pack-extension/shared/mods-registry.js along with the files.

import fs from 'node:fs';
import path from 'node:path';
import { SECTIONS, KEY_FIXES, ALWAYS_LOAD, FEATURES as OVERRIDES } from './mods.overrides.mjs';

const DEST = 'vendor/canvas-lms-mods/'; // where the files live inside the extension

function readUpstream(root) {
  const read = f => fs.readFileSync(path.join(root, f), 'utf8');
  const manifest = JSON.parse(read('manifest.json'));
  const options = read('options.js');
  const html = read('options.html');

  // Defaults (and [DEPRECATED] marks) from restoreOptions' storage.get({...}).
  const restore = options.slice(options.indexOf('function restoreOptions'));
  const defaultsBlock = restore.slice(restore.indexOf('{', restore.indexOf('.get(')), restore.indexOf('function (items)'));
  const defaults = {};
  for (const m of defaultsBlock.matchAll(/(\w+):\s*([^,\n]+?),?\s*(\/\/\s*\[DEPRECATED\])?\s*\n/g)) {
    defaults[m[1]] = { value: JSON.parse(m[2].trim().replace(/^'|'$/g, '"')), deprecated: !!m[3] };
  }
  // Input id -> setting name, from restoreOptions' "getElementById(id).checked = items.key".
  const idToKey = {};
  for (const m of restore.matchAll(/getElementById\(\s*"([\w-]+)"\s*\)\s*\.(?:checked|value)\s*=\s*items\.(\w+)/g)) {
    idToKey[m[1]] = KEY_FIXES[m[2]] || m[2];
  }

  // Options page inputs in order, with their <details>/<summary> section.
  const inputs = [];
  const stack = [];
  const re = /<details>|<\/details>|<summary>([\s\S]*?)<\/summary>|<input([^>]*)>([\s\S]*?)(?=<\/label>|<input|<details|<\/details)/g;
  let m;
  while ((m = re.exec(html))) {
    if (m[0] === '<details>') stack.push('');
    else if (m[0] === '</details>') stack.pop();
    else if (m[1] !== undefined) stack[stack.length - 1] = m[1].trim();
    else {
      const id = /id="([\w-]+)"/.exec(m[2])?.[1];
      const type = /type="(\w+)"/.exec(m[2])?.[1];
      const key = idToKey[id];
      if (!key) continue;
      inputs.push({ key, type, section: stack.join(' > '),
        label: m[3].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() });
    }
  }

  // Every JS file under canvas-mods/ and utils/, and which settings each reads.
  const sources = {};
  const walk = dir => {
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const rel = `${dir}/${e.name}`;
      if (e.isDirectory()) walk(rel);
      else if (e.name.endsWith('.js')) sources[rel] = read(rel);
    }
  };
  walk('canvas-mods');
  walk('utils');
  const keysIn = file => Object.keys(defaults).filter(k => new RegExp(`\\b${k}\\b`).test(sources[file] || ''));

  return { manifest, defaults, inputs, keysIn, read };
}

// "*://*/courses/*/users" -> { host: '*', path: 'courses/*/users' }
function splitPattern(pattern) {
  const m = /^\*:\/\/([^/]+)\/(.*)$/.exec(pattern);
  if (!m) throw new Error(`Unexpected match pattern in Canvas-LMS-Mods manifest: ${pattern}`);
  return { host: m[1], path: m[2] };
}

// "courses/*/users" -> "/courses/:course/users" (an example for Settings)
function examplePath(p) {
  if (p === '*' || p === '') return p === '' ? '/' : null;
  const names = { courses: ':course', accounts: ':account', users: ':user', rubrics: ':rubric', sections: ':section', assignments: ':assignment', discussion_topics: ':discussion' };
  const parts = p.replace(/\?\*$/, '').replace(/([^/])\*$/, '$1').split('/').filter(Boolean);
  return '/' + parts.map((part, i) => (part === '*' ? names[parts[i - 1]] || ':id' : part)).join('/');
}

const titleFrom = label => {
  const t = label.replace(/^\[DEPRECATED\]\s*/, '').replace(/^Enable\s+/i, '').replace(/\.$/, '');
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export function readMods(root) {
  const { manifest, defaults, inputs, keysIn, read } = readUpstream(root);
  // Deprecated: marked so in the defaults, or labelled so on the options page.
  const deprecatedKeys = new Set([
    ...Object.keys(defaults).filter(k => defaults[k].deprecated),
    ...inputs.filter(i => /^\[DEPRECATED\]/.test(i.label)).map(i => i.key),
  ]);
  const deprecated = k => deprecatedKeys.has(k);

  // Files used only by deprecated settings are left out.
  const ownedOnlyByDeprecated = f => {
    const keys = keysIn(f);
    return keys.length > 0 && keys.every(deprecated);
  };
  const cssOwners = {}; // css file -> js files in the same folder
  const entries = manifest.content_scripts.map((cs, i) => {
    const hosts = [...new Set(cs.matches.map(p => splitPattern(p).host))];
    if (hosts.length !== 1) throw new Error('Canvas-LMS-Mods entry with mixed hosts');
    const js = (cs.js || []).filter(f => !ownedOnlyByDeprecated(f));
    const css = (cs.css || []).filter(f => {
      const folderJs = (cs.js || []).filter(j => path.dirname(j) === path.dirname(f));
      cssOwners[f] = folderJs;
      return !folderJs.length || folderJs.some(j => js.includes(j));
    });
    return { index: i, host: hosts[0], paths: cs.matches.map(p => splitPattern(p).path), js, css };
  }).filter(e => e.js.length || e.css.length);

  const shipped = [...new Set(entries.flatMap(e => [...e.js, ...e.css]))];
  // Helpers: scripts that read no setting, and styles whose folder has no
  // script that reads one.
  const isUtility = f => ALWAYS_LOAD.includes(f) ||
    (f.endsWith('.js') ? !keysIn(f).length : !(cssOwners[f] || []).some(j => keysIn(j).length));

  // One feature per non-deprecated setting checkbox; number inputs attach to
  // the checkbox just before them in the same section.
  const features = [];
  for (const input of inputs) {
    if (deprecated(input.key)) continue;
    const o = OVERRIDES[input.key] || {};
    if (input.type === 'number') {
      const owner = o.attachTo
        ? features.find(f => f.key === o.attachTo)
        : [...features].reverse().find(f => f.section === input.section);
      // Stored as a whole number (upstream's options page saves parseInt of the field).
      const def = Number.parseInt(defaults[input.key]?.value, 10);
      if (owner) owner.options.push({ key: input.key, label: o.optionLabel || input.label || 'Value', default: Number.isNaN(def) ? null : def });
      continue;
    }
    const files = shipped.filter(f => f.endsWith('.js') && !ALWAYS_LOAD.includes(f) && keysIn(f).includes(input.key));
    const css = shipped.filter(f => f.endsWith('.css') && (cssOwners[f] || []).some(j => files.includes(j)));
    const firstEntry = entries.find(e => e.js.some(j => files.includes(j)));
    const seeAt = firstEntry ? examplePath(firstEntry.paths[0]) : null;
    let description = '';
    if (files[0]) {
      try {
        const readme = read(path.join(path.dirname(files[0]), 'README.md'));
        description = readme.replace(/^#.*\n+/, '').split(/\n\s*\n/)[0].replace(/\s+/g, ' ').trim();
      } catch { /* no README */ }
    }
    const place = SECTIONS[input.section];
    if (!place) throw new Error(`No audience/area for Canvas-LMS-Mods section "${input.section}" in tools/mods.overrides.mjs`);
    features.push({
      id: `ski-${input.key}`,
      key: input.key,
      section: input.section,
      title: o.title || titleFrom(input.label),
      description: o.description || description || input.label,
      audience: o.audience || place.audience,
      area: o.area || place.area,
      seeAt: o.seeAt !== undefined ? o.seeAt : seeAt,
      ...(o.default !== undefined ? { default: o.default } : {}),
      ...(o.experimental ? { experimental: true } : {}),
      ...(o.deprecated ? { deprecated: o.deprecated } : {}),
      files: [...files, ...css].map(f => DEST + f),
      options: [],
    });
  }

  return {
    version: manifest.version,
    shipped,
    entries: entries.map(e => ({
      id: `mods-${e.index}`,
      host: e.host,
      paths: e.paths,
      common: e.paths.includes('*') && e.host === '*',
      js: e.js.map(f => DEST + f),
      css: e.css.map(f => DEST + f),
      utilities: [...e.js, ...e.css].filter(isUtility).map(f => DEST + f),
    })),
    features: features.map(({ section, ...f }) => (f.options.length ? f : (({ options, ...rest }) => rest)(f))),
  };
}

// The generated shared/mods-registry.js.
export function modsRegistrySource(root) {
  const mods = readMods(root);
  return `/*
 * Canvas Expansion Pack: Canvas LMS Mods features (James Sekcienski, MIT).
 *
 * GENERATED by tools/sync-vendor.mjs from vendor/Canvas-LMS-Mods
 * (version ${mods.version}) and tools/mods.overrides.mjs.
 * Do not edit; change those instead.
 *
 * ENTRIES mirror the upstream manifest's content scripts, in order.
 * FEATURES are one per setting on the upstream options page (deprecated
 * ones left out); "key" is the storage.local setting the feature reads.
 */
(() => {
  'use strict';
  globalThis.CEP_MODS = Object.freeze(${JSON.stringify({ version: mods.version, ENTRIES: mods.entries, FEATURES: mods.features }, null, 2).replace(/\n/g, '\n  ')});
})();
`;
}
