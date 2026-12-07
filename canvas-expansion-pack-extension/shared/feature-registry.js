/*
 * Canvas Expansion Pack: feature registry
 *
 * The one list of every feature the extension can run. It drives:
 *   - background.js: which script files get registered for the enabled sites
 *     (a feature that is turned off is never injected at all)
 *   - settings/settings.js: the on/off screen, its groups, credits and links
 *
 * Loaded as a plain script (no modules) by the Chrome service worker
 * (importScripts), the Firefox background page (manifest "scripts") and the
 * settings page (<script src>), always after shared/mods-registry.js (the
 * generated list of Canvas LMS Mods features). It only defines
 * globalThis.CEP_REGISTRY.
 *
 * Adding a feature: add an entry to FEATURES. Fields:
 *   id           stable key; also the key under "features" in storage.local
 *   title        short name shown in Settings
 *   description  one or two plain sentences: what it does and where it appears
 *   audience     'everyone' | 'teachers' | 'admins'  (top-level group in Settings)
 *   area         second-level group, e.g. 'Course: Modules'
 *   source       key into SOURCES (who wrote it; shown in the credit bubble)
 *   seeAt        example Canvas path where the result appears, shown in
 *                Settings as an example address. :course and :account are
 *                shown as placeholders for the user to fill in
 *   experimental true = off by default and labelled Experimental
 *   deprecated   why it no longer works with current Canvas (off by default)
 *   default      on/off before the user chooses (default: on, unless
 *                experimental or deprecated)
 *   group        key into SCRIPT_GROUPS (how its files are injected)
 *   paths        where on the site its files are injected (default: the
 *                group's paths), e.g. ['courses/*']
 *   files        the feature's own files
 *   needs        shared files it depends on (injected if any feature needs them)
 *   tool         for admin tools opened from a menu: { name, file }. The
 *                file is injected on demand by background.js, never up front
 */
(() => {
  'use strict';

  const SOURCES = {
    gene: {
      author: 'Gene Smith-James',
      project: 'Canvas Expansion Pack',
      tag: 'Expansion Pack',
      url: 'https://github.com/genesj/canvas-expansion-pack',
      license: 'MIT',
    },
    techconsigliere: {
      author: 'Chris Powell',
      project: 'CanvAdminTools',
      tag: 'CanvAdminTools',
      url: 'https://techconsigliere.github.io/CanvAdminTools/',
      license: 'MIT',
    },
    canvcleanup: {
      author: 'Chris Powell',
      project: 'CanvCleanup',
      tag: 'CanvCleanup',
      url: 'https://techconsigliere.github.io/CanvCleanup/',
      license: 'MIT',
    },
    ski: {
      author: 'James Sekcienski',
      project: 'Canvas LMS Mods',
      tag: 'Canvas LMS Mods',
      url: 'https://code-with-ski.github.io/Canvas-LMS_Mods-Website/',
      license: 'MIT',
    },
  };

  const AUDIENCES = [
    { id: 'everyone', title: 'Everyone', description: 'Tools for anyone who uses Canvas.' },
    { id: 'teachers', title: 'Teachers and designers', description: 'Tools for building and running courses.' },
    { id: 'admins', title: 'Admins', description: 'Tools for account and sub-account administrators.' },
  ];

  // How each group of files is injected. `order` is the exact load order;
  // only files some enabled feature needs are kept, in this order.
  const SCRIPT_GROUPS = {
    // Gene's original scripts: the page's own context, before Canvas's
    // scripts (Item Bank Sharing wraps window.fetch). See content/core.js.
    page: {
      id: 'canvas-bulk-tools', // kept from the old name; see background.js
      world: 'MAIN',
      runAt: 'document_start',
      paths: ['courses/*'],
      base: ['content/core.js', 'content/ui.js', 'content/main.js'],
      order: [
        'content/core.js',
        'content/ui.js',
        'content/batch-edit.js',
        'content/new-quizzes.js',
        'content/features/item-bank-sharing.js',
        'content/features/modules-batch-edit.js',
        'content/features/assignments-batch-edit.js',
        'content/features/fudge-points.js',
        'content/features/module-breadcrumbs.js',
        'content/features/advanced-reports.js',
        'content/features/file-cleanup.js',
        'content/admin-tools-menu.js',
        'content/features/admin-crosslist.js',
        'content/features/admin-enroll.js',
        'content/main.js', // always last: starts the features
      ],
    },
    // The extension-side helper (content/bridge.js): runs on account pages
    // and course Files pages of an enabled site, whatever is turned on, so
    // the tools launched there can be opened. See that file.
    bridge: {
      id: 'cep-bridge',
      world: 'ISOLATED',
      runAt: 'document_idle',
      paths: ['accounts/*', 'courses/*/files*'],
      always: true,
      base: ['content/bridge.js'],
      order: ['content/bridge.js'],
    },
  };

  const FEATURES = [
    {
      id: 'modules-batch-edit',
      title: 'Batch Edit on Modules',
      description: 'A green "Batch Edit" menu on the Modules page: move, publish, unpublish, indent and remove many items at once, and rename modules or items in bulk.',
      audience: 'teachers',
      area: 'Course: Modules',
      source: 'gene',
      seeAt: '/courses/:course/modules',
      group: 'page',
      files: ['content/features/modules-batch-edit.js'],
      needs: ['content/batch-edit.js'],
    },
    {
      id: 'assignments-batch-edit',
      title: 'Batch Edit on Assignments',
      description: 'A green "Batch Edit" menu on the Assignments page: move assignments between groups, publish, unpublish, rename or delete many at once. Deleting here deletes from the course.',
      audience: 'teachers',
      area: 'Course: Assignments',
      source: 'gene',
      seeAt: '/courses/:course/assignments',
      group: 'page',
      files: ['content/features/assignments-batch-edit.js'],
      needs: ['content/batch-edit.js'],
    },
    {
      id: 'item-bank-sharing',
      title: 'Item Bank sharing',
      description: 'A green "Batch Edit" menu on the Item Banks page: share banks with a person or the course, review and remove access, and make a bank from a quiz. Uses parts of the New Quizzes API that Instructure does not document.',
      audience: 'teachers',
      area: 'Course: Item Banks',
      source: 'gene',
      seeAt: '/courses/:course/banks',
      group: 'page',
      files: ['content/features/item-bank-sharing.js'],
      needs: ['content/new-quizzes.js'],
    },
    {
      id: 'fudge-points',
      title: 'Bulk Fudge Points',
      description: 'Adds "Add Fudge Points" to the menu on New Quiz columns in the Gradebook, to add or remove fudge points for many students at once. Changes student grades: back up the gradebook first.',
      audience: 'teachers',
      area: 'Course: Grades',
      source: 'gene',
      seeAt: '/courses/:course/gradebook',
      experimental: true,
      group: 'page',
      files: ['content/features/fudge-points.js'],
      needs: ['content/new-quizzes.js'],
    },
    {
      id: 'module-breadcrumbs',
      title: 'Module breadcrumbs',
      description: 'On assignment, quiz, discussion, file and page views, the breadcrumb shows the module the item is in (Course > Week 2 > Item) and links back to it.',
      audience: 'everyone',
      area: 'Course: Navigation',
      source: 'gene',
      seeAt: '/courses/:course/modules',
      group: 'page',
      files: ['content/features/module-breadcrumbs.js'],
      needs: [],
    },
    {
      id: 'advanced-reports',
      title: 'Advanced Reports',
      description: 'A green "Advanced Reports" menu on the Modules page with Class Progress (completion for the whole class on one grid) and Submission Log (every submission, grade and visit for one student). For class-wide tables to download, see Course reports on the Course Statistics page.',
      audience: 'teachers',
      area: 'Course: Reports',
      source: 'gene',
      seeAt: '/courses/:course/modules',
      group: 'page',
      files: ['content/features/advanced-reports.js'],
      needs: ['content/new-quizzes.js'],
    },
    {
      id: 'admin-crosslist',
      title: 'Cross-list sections',
      description: 'Adds "Cross-list sections" to a green "Admin Tools" menu on the account Courses page. Moves sections from up to nine courses into one primary course, with a plain-language preview, an audit record you can copy, and Undo.',
      audience: 'admins',
      area: 'Admin: Courses',
      source: 'techconsigliere',
      seeAt: '/accounts/:account',
      group: 'page',
      paths: ['accounts/*'],
      files: ['content/features/admin-crosslist.js'],
      needs: ['content/admin-tools-menu.js'],
      tool: { name: 'crosslist', file: 'vendor/canvadmintools/src/crosslist.js' },
    },
    {
      id: 'admin-enroll',
      title: 'Add or remove one enrollment',
      description: 'Adds "Add or remove an enrollment" to the Admin Tools menu. Puts one person on one section in one role (or takes them off), including concluded courses, using a two-line SIS import. Needs the Import SIS Data permission, and the enrollment becomes SIS-managed.',
      audience: 'admins',
      area: 'Admin: Courses',
      source: 'techconsigliere',
      seeAt: '/accounts/:account',
      group: 'page',
      paths: ['accounts/*'],
      files: ['content/features/admin-enroll.js'],
      needs: ['content/admin-tools-menu.js'],
      tool: { name: 'enroll', file: 'vendor/canvadmintools/src/enroll.js' },
    },
    {
      id: 'course-file-cleanup',
      title: 'Clean up course files',
      description: 'A green "Clean up files" button on the course Files page. Lists every file by folder, flags likely duplicates and files still linked from your content, and lets you delete the ones you select. Deleted files can be restored from the course\'s Restore Deleted Items page (/undelete). It doesn\'t check New Quizzes, question banks, rubrics, calendar events or external tools, so review a file before deleting it if you\'re unsure.',
      audience: 'teachers',
      area: 'Course: Files',
      source: 'canvcleanup',
      seeAt: '/courses/:course/files',
      group: 'page',
      files: ['content/features/file-cleanup.js'],
      needs: [],
      tool: { name: 'file-cleanup', file: 'vendor/canvcleanup/teacher/filecleanup_src.js' },
    },
  ];

  // Canvas LMS Mods (shared/mods-registry.js, generated from the upstream
  // project): one feature per setting, and one script group per upstream
  // manifest entry, in the same order. They run in the extension's isolated
  // context, as they do in Canvas LMS Mods itself.
  const MODS = globalThis.CEP_MODS || { ENTRIES: [], FEATURES: [] };
  for (const f of MODS.FEATURES) FEATURES.push({ ...f, source: 'ski', group: 'mods' });
  for (const e of MODS.ENTRIES) {
    SCRIPT_GROUPS[e.id] = {
      id: `cep-${e.id}`,
      kind: 'mods',
      world: 'ISOLATED',
      runAt: 'document_idle',
      host: e.host,          // '*' or e.g. '*.beta.instructure.com'
      paths: e.paths,
      common: e.common,      // shared helpers every Mods page needs
      js: e.js,
      css: e.css,
      utilities: e.utilities,
    };
  }

  const defaultOf = feature =>
    typeof feature.default === 'boolean' ? feature.default : !(feature.experimental || feature.deprecated);
  const isEnabled = (feature, stored = {}) =>
    typeof stored[feature.id] === 'boolean' ? stored[feature.id] : defaultOf(feature);

  // The files to inject for one script group, given the saved on/off choices.
  // Returns [] when no feature in the group is on.
  const enabledIn = (groupKey, stored) =>
    FEATURES.filter(f => f.group === groupKey && isEnabled(f, stored));

  function filesFor(groupKey, stored) {
    const group = SCRIPT_GROUPS[groupKey];
    const on = enabledIn(groupKey, stored);
    if (!on.length && !group.always) return [];
    const wanted = new Set([...group.base, ...on.flatMap(f => [...f.needs, ...f.files])]);
    return group.order.filter(file => wanted.has(file));
  }

  // Where on a site one script group is injected: the paths of its enabled
  // features (e.g. ['courses/*', 'accounts/*']).
  function pathsFor(groupKey, stored) {
    const group = SCRIPT_GROUPS[groupKey];
    if (group.always) return group.paths;
    return [...new Set(enabledIn(groupKey, stored).flatMap(f => f.paths || group.paths))];
  }

  // The admin tool with this name, if its feature is turned on.
  const enabledTool = (name, stored) =>
    FEATURES.find(f => f.tool?.name === name && isEnabled(f, stored))?.tool || null;

  // What to register for one script group: { js, css, paths, host }, or
  // null when nothing in it is turned on.
  function scriptFor(groupKey, stored) {
    const group = SCRIPT_GROUPS[groupKey];
    if (group.kind !== 'mods') {
      const js = filesFor(groupKey, stored);
      return js.length ? { js, css: [], paths: pathsFor(groupKey, stored), host: '*' } : null;
    }
    const on = FEATURES.filter(f => f.group === 'mods' && isEnabled(f, stored));
    const files = new Set(on.flatMap(f => f.files));
    const owned = [...group.js, ...group.css].filter(f => files.has(f));
    // A group's helpers load only alongside a feature file that needs them;
    // the common group's helpers load whenever any Mods feature is on.
    const active = owned.length > 0 || (group.common && on.some(f => f.files.length));
    if (!active) return null;
    const keep = f => files.has(f) || group.utilities.includes(f);
    return { js: group.js.filter(keep), css: group.css.filter(keep), paths: group.paths, host: group.host };
  }

  // The settings Canvas LMS Mods' own scripts read (storage.local), from the
  // on/off choices: { coursePeopleSortEnabled: true, ... }. Several settings
  // can share one script file, so a setting that is off must say so.
  const modsSettings = stored => Object.fromEntries(
    FEATURES.filter(f => f.group === 'mods').map(f => [f.key, isEnabled(f, stored)]));

  globalThis.CEP_REGISTRY = Object.freeze({
    SOURCES, AUDIENCES, SCRIPT_GROUPS, FEATURES,
    defaultOf, isEnabled, filesFor, pathsFor, scriptFor, enabledTool, modsSettings,
  });
})();
