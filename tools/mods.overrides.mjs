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
//   title, description   replace the generated text (we write our own where
//                        several settings share one upstream README, or to
//                        fix a slip; listed for James in the cleanup note)
//   audience, area       move it from where its options-page section puts it
//   seeAt                Usage Location path (null for none)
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
  // ---- Our own descriptions: one per setting (see the note above) --------
  allCoursesFilters: { description: 'Adds Term, "Enrolled as" and Published filters above each list on the All Courses page.' },
  allCoursesSearchFields: { description: 'Adds search boxes for course name and nickname above each list on the All Courses page.' },
  courseGlobalSimpleSearch: { description: "Adds a Simple Search link to the course menu. It searches the course's pages, assignments, discussions and other content for the words you enter." },
  courseStatisticsButtonOnHome: {
    audience: 'teachers',
    area: 'Course: Reports',
    description: 'Adds a button on the course home page that opens Course Statistics, where the Course reports are. Only people who can see course statistics get the button.',
  },
  courseGroupsExportEnabled: { description: "Adds an export button to each group set, so you can download the set's groups and members as a CSV file and review memberships in bulk." },
  courseStatisticsCourseReport: {
    description: 'Adds a set of reports to the Course Statistics page (assignments, submissions, grade history, modules progress, user access and more). View each one as a table or download it as a CSV file. For a whole-class Yes/No progress grid, or one student\'s full timeline, see Advanced Reports on the Modules page.',
  },
  courseAssignmentsLoadDetails: { description: 'Adds a button on the Assignments page that loads, for every assignment, its submission types (and external tool), whether it counts toward the final grade, and its rubric and whether that rubric is used for grading. Handy for a quick audit.' },
  courseAssignmentsLoadDetailsTurnitin: { description: 'When assignment details are loaded, also checks whether each assignment uses Turnitin. Needs "Load assignment details" on.' },
  adminCoursesAdditionalSearchInputs: { description: 'Adds a published/unpublished filter and a sort by Canvas course ID (newest or oldest first) to the account course search. Sorting by ID is a quick way to find recently created courses.' },
  adminCoursesCourseCode: { description: "Shows each course's course code under its name in the account course search results." },
  adminCoursesConcludedIcon: { description: 'Adds a lock icon beside concluded courses in the account course search results.' },
  adminCoursesPeopleLink: { description: "Turns the student count in the account course search results into a link to that course's People page." },
  adminCoursesGradesButton: { description: "Adds a button to each course in the account course search results that opens the course's Gradebook." },
  adminUsersEnrollmentsResizable: { description: "Lets you drag to resize the Courses box under Enrollments on a user's account page, and sets its starting height." },
  adminUsersEnrollmentsSort: { description: "Sorts the Courses box on a user's account page: active enrollments first, then by term and role." },
  adminUsersEnrollmentsFilter: { description: "Adds status, term and role filters to the Courses box on a user's account page." },
  adminUsersEnrollmentsCourseCode: { description: "Shows the course code for each course in the Courses box on a user's account page." },
  adminUsersEnrollmentsSisCourseId: { description: "Shows the SIS course ID for each course in the Courses box on a user's account page." },
  adminUsersEnrollmentsCanvasId: { description: "Shows the Canvas course ID for each course in the Courses box on a user's account page." },
  adminUsersAccountsResizable: { description: "Lets you drag to resize the Accounts box on a user's account page, and sets its starting height." },
  adminUsersAccountsRoles: { description: "Shows the admin role(s) the user has in each account listed in the Accounts box on their account page." },
  adminUsersGroupsResizable: { description: "Lets you drag to resize the Groups box under Enrollments on a user's account page, and sets its starting height." },
  adminProfilePicturesResizable: { description: 'Shows profile pictures larger on the profile picture review page and lets you drag a corner to resize them.' },
  adminProfilePicturesSquare: { description: 'Shows profile pictures as rounded squares instead of circles on the review page, so nothing at the edges is cut off.' },
  adminSubAccountsCanvasId: { description: 'Shows the Canvas account ID beside each sub-account, handy for SIS imports and API calls.' },
  adminSubAccountsSisId: { description: 'Shows the SIS account ID beside each sub-account, handy for SIS imports.' },
  adminSubAccountsExpand: { description: 'Adds an "Expand all" checkbox to the Sub-accounts page, so nested sub-accounts open in one click (and Sub-account search can find them).' },
  adminSubAccountsAutoExpand: { description: 'Opens every nested sub-account automatically when the Sub-accounts page loads.' },

  // ---- Rubrics: these are teacher tools, so point at a course's rubrics ---
  rubricsDragDropCriteria: { seeAt: '/courses/:course/rubrics' },
  rubricsImport: { seeAt: '/courses/:course/rubrics' },
  rubricsLoadDetails: { seeAt: '/courses/:course/rubrics' },
  rubricDetailsReport: { seeAt: '/courses/:course/rubrics/:rubric' },

  courseGlobalSimpleSearchPosition: { optionLabel: 'Position in the course menu' },
  adminUsersEnrollmentsDefaultHeight: { optionLabel: 'Default height (px)' },
  adminUsersAccountsDefaultHeight: { optionLabel: 'Default height (px)' },
  adminUsersGroupsDefaultHeight: { optionLabel: 'Default height (px)' },
  adminProfilePicturesDefaultHeight: { optionLabel: 'Default height (px)', attachTo: 'adminProfilePicturesResizable' },
};
