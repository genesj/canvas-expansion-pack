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
 * settings page (<script src>). It only defines globalThis.CEP_REGISTRY.
 *
 * Adding a feature: add an entry to FEATURES. Fields:
 *   id           stable key; also the key under "features" in storage.local
 *   title        short name shown in Settings
 *   description  one or two plain sentences: what it does and where it appears
 *   audience     'everyone' | 'teachers' | 'admins'  (top-level group in Settings)
 *   area         second-level group, e.g. 'Course: Modules'
 *   source       key into SOURCES (who wrote it; shown in the credit bubble)
 *   seeAt        Canvas path where the result appears. :course and :account
 *                are filled in from the user's site when known
 *   experimental true = off by default and labelled Experimental
 *   group        key into SCRIPT_GROUPS (how and where its files are injected)
 *   files        the feature's own files
 *   needs        shared files it depends on (injected if any feature needs them)
 */
(() => {
  'use strict';

  const SOURCES = {
    gene: {
      author: 'Gene Smith-James',
      project: 'Canvas Expansion Pack',
      url: 'https://github.com/genesj/canvas-expansion-pack',
      license: 'MIT',
    },
    techconsigliere: {
      author: 'Chris Powell',
      project: 'CanvAdminTools',
      url: 'https://techconsigliere.github.io/CanvAdminTools/',
      license: 'MIT',
    },
    ski: {
      author: 'James Sekcienski',
      project: 'Canvas LMS Mods',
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
        'content/main.js', // always last: starts the features
      ],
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
      description: 'A green "Advanced Reports" menu on the Modules page with Class Progress (completion for the whole class on one grid) and Submission Log (every submission, grade and visit for one student).',
      audience: 'teachers',
      area: 'Course: Reports',
      source: 'gene',
      seeAt: '/courses/:course/modules',
      group: 'page',
      files: ['content/features/advanced-reports.js'],
      needs: ['content/new-quizzes.js'],
    },
  ];

  const isEnabled = (feature, stored = {}) =>
    typeof stored[feature.id] === 'boolean' ? stored[feature.id] : !feature.experimental;

  // The files to inject for one script group, given the saved on/off choices.
  // Returns [] when no feature in the group is on.
  function filesFor(groupKey, stored) {
    const group = SCRIPT_GROUPS[groupKey];
    const on = FEATURES.filter(f => f.group === groupKey && isEnabled(f, stored));
    if (!on.length) return [];
    const wanted = new Set([...group.base, ...on.flatMap(f => [...f.needs, ...f.files])]);
    return group.order.filter(file => wanted.has(file));
  }

  globalThis.CEP_REGISTRY = Object.freeze({ SOURCES, AUDIENCES, SCRIPT_GROUPS, FEATURES, isEnabled, filesFor });
})();
