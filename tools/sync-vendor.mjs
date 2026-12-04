#!/usr/bin/env node
// Copies the upstream files the extension uses from vendor/ into the
// extension folder, applying our patches and transforms on the way.
//
//   node tools/sync-vendor.mjs          regenerate the shipped copies
//   node tools/sync-vendor.mjs --check  fail if the shipped copies are out of date
//
// Run from anywhere; paths are relative to the repository root.
// No dependencies beyond Node 18+ and git.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import packages from './vendor.config.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check');

const header = (pkg, file) =>
  `// Generated from ${pkg.source}/${file} by tools/sync-vendor.mjs. Do not edit;\n` +
  `// change ${pkg.patches}/ or tools/vendor.config.mjs instead.\n`;

function fail(message) {
  console.error(`sync-vendor: ${message}`);
  process.exit(1);
}

// Build one package into a fresh temporary folder and return that folder.
function build(pkg) {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'cep-vendor-'));
  for (const file of pkg.files) {
    const from = path.join(ROOT, pkg.source, file);
    if (!fs.existsSync(from)) fail(`${pkg.name}: ${file} is listed but not in ${pkg.source}`);
    fs.mkdirSync(path.dirname(path.join(work, file)), { recursive: true });
    fs.copyFileSync(from, path.join(work, file));
  }

  const patchDir = path.join(ROOT, pkg.patches);
  const patches = fs.existsSync(patchDir)
    ? fs.readdirSync(patchDir).filter(f => f.endsWith('.patch')).sort()
    : [];
  for (const patch of patches) {
    try {
      // `work` is outside any repository, so git apply acts like plain patch.
      execFileSync('git', ['apply', '--whitespace=nowarn', path.join(patchDir, patch)],
        { cwd: work, stdio: 'pipe' });
    } catch (e) {
      fail(`${pkg.name}: ${pkg.patches}/${patch} no longer applies. ` +
           `Upstream probably changed the lines it touches; update the patch.\n` +
           String(e.stderr || e.message));
    }
  }

  for (const file of pkg.files.filter(f => f.endsWith('.js'))) {
    const target = path.join(work, file);
    let text = fs.readFileSync(target, 'utf8');
    for (const transform of pkg.transforms) text = transform(text, file);
    fs.writeFileSync(target, header(pkg, file) + text);
  }
  return work;
}

function listFiles(dir, base = dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? listFiles(full, base) : [path.relative(base, full)];
  }).sort();
}

let stale = [];
for (const pkg of packages) {
  const built = build(pkg);
  const dest = path.join(ROOT, pkg.dest);

  if (CHECK) {
    const want = listFiles(built);
    const have = listFiles(dest);
    for (const f of new Set([...want, ...have])) {
      const a = want.includes(f) ? fs.readFileSync(path.join(built, f)) : null;
      const b = have.includes(f) ? fs.readFileSync(path.join(dest, f)) : null;
      if (!a || !b || !a.equals(b)) stale.push(path.join(pkg.dest, f));
    }
  } else {
    fs.rmSync(dest, { recursive: true, force: true });
    fs.cpSync(built, dest, { recursive: true });
    console.log(`${pkg.name}: ${pkg.files.length} file(s) -> ${pkg.dest}`);
  }
  fs.rmSync(built, { recursive: true, force: true });

  for (const [file, make] of Object.entries(pkg.generate || {})) {
    const text = make();
    const target = path.join(ROOT, file);
    if (CHECK) {
      if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== text) stale.push(file);
    } else {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, text);
      console.log(`${pkg.name}: generated ${file}`);
    }
  }
}

if (CHECK) {
  if (stale.length) fail(`out of date (run node tools/sync-vendor.mjs):\n  ${stale.join('\n  ')}`);
  console.log('sync-vendor: shipped copies are up to date.');
}
