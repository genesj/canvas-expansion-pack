// Our choices about Canvas-LMS-Mods features: where they go in Settings and
// any fixes to what can be read from the upstream project. Everything else
// (files, pages, setting names, defaults, labels, descriptions) is read from
// vendor/Canvas-LMS-Mods by tools/mods.mjs, so upstream changes flow in.

// Mods' options page section -> our Settings audience and area.
export const SECTIONS = {
  'Global Customizations': { audience: 'everyone', area: 'Global' },
  'Global Navigation Customizations': { audience: 'everyone', area: 'Global navigation' },
  'Account (User) > Profile': { audience: 'everyone', area: 'Profile' },
  'Dashboard': { audience: 'everyone', area: 'Dashboard' },
  'All Courses List(s)': { audience: 'everyone', area: 'All Courses list' },
  'Course > Global': { audience: 'everyone', area: 'Course: Navigation' },
  'Course > Modules': { audience: 'teachers', area: 'Course: Modules' },
  'Course > People/Users': { audience: 'teachers', area: 'Course: People' },
  'Course > Groups': { audience: 'teachers', area: 'Course: Groups' },
  'Course > User Access Report': { audience: 'teachers', area: 'Course: People' },
  'Course > SpeedGrader': { audience: 'teachers', area: 'Course: SpeedGrader' },
  'Course > Statistics': { audience: 'teachers', area: 'Course: Reports' },
  'Course > Assignments': { audience: 'teachers', area: 'Course: Assignments' },
  'Course > Discussions': { audience: 'teachers', area: 'Course: Discussions' },
  'Course > Sections': { audience: 'teachers', area: 'Course: Reports' },
  'Admin > Admin - Global Nav Menu': { audience: 'admins', area: 'Admin: Global navigation' },
  'Admin > Admin - Courses': { audience: 'admins', area: 'Admin: Courses' },
  'Admin > Admin - User Account Details': { audience: 'admins', area: 'Admin: People' },
  'Admin > Admin - User Grades': { audience: 'admins', area: 'Admin: People' },
  'Admin > Admin - Profile Pictures': { audience: 'admins', area: 'Admin: People' },
  'Admin > Admin - QuestionBanks': { audience: 'admins', area: 'Admin: Question Banks' },
  'Admin > Admin - Sub-Accounts': { audience: 'admins', area: 'Admin: Sub-accounts' },
  'Admin > Admin - Terms': { audience: 'admins', area: 'Admin: Terms' },
  'Admin > Admin - SIS Imports': { audience: 'admins', area: 'Admin: SIS Imports' },
  'Shared Customizations > Rubrics': { audience: 'teachers', area: 'Rubrics' },
};

// Upstream's options page saves "rubricsSearch" but reads it back as
// "adminRubricsSearch"; the feature itself reads "rubricsSearch".
export const KEY_FIXES = { adminRubricsSearch: 'rubricsSearch' };

// Files every Mods page needs whenever any Mods feature is on, even if they
// also read a setting (mod-logging.js defines SKI_DEBUG_MODE for the others).
export const ALWAYS_LOAD = ['canvas-mods/shared-locations/global/feature-logging/mod-logging.js'];

// Per setting: changes to what's read from upstream.
//   title, description   replace the generated text
//   default              our default (otherwise: on, unless experimental)
//   experimental         off by default and labelled Experimental
//   deprecated           why it no longer works with current Canvas: off by
//                        default, labelled Deprecated, reason shown in Settings
//   optionLabel          label for a number setting attached to a feature
//   attachTo             for a number setting: the setting it belongs with
//                        (default: the checkbox just before it)
export const FEATURES = {
  enableDetailedLogging: {
    title: 'Detailed logging (troubleshooting)',
    description: 'Writes extra details about the Canvas LMS Mods features to the browser console. Only useful when reporting a problem.',
    default: false,
  },
  rubricsSearch: {
    deprecated: "Canvas's new Rubrics page has its own search and no longer has the list this feature adds a search box to.",
  },
  adminUsersEnrollmentsSimpleSearch: {
    deprecated: "The Courses list on a user's page no longer has the heading this feature adds its Simple Search button to.",
  },
  coursePeopleSectionFilter: {
    deprecated: "Canvas's new People page replaced the role dropdown this feature adds its section filter next to. Sorting by the Section column still works.",
  },
  accountProfileGradesButton: {
    deprecated: "Canvas's new Profile page no longer has the right-hand column this feature adds its button to. A user's account page still has a \"View Current Grades\" link (see \"Add link to user's grades in active courses\").",
  },
  courseGlobalSimpleSearchPosition: { optionLabel: 'Position in the course menu' },
  adminUsersEnrollmentsDefaultHeight: { optionLabel: 'Default height (px)' },
  adminUsersAccountsDefaultHeight: { optionLabel: 'Default height (px)' },
  adminUsersGroupsDefaultHeight: { optionLabel: 'Default height (px)' },
  adminProfilePicturesDefaultHeight: { optionLabel: 'Default height (px)', attachTo: 'adminProfilePicturesResizable' },
};
