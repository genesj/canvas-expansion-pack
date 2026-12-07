# Our changes to borrowed code

The extension includes code from three other projects. We keep their code as it is and make each change as a small `.patch` file here, so it's easy to see what we changed and to take in their updates. `node tools/sync-vendor.mjs` applies them (see [tools/README.md](../tools/README.md)).

## CanvAdminTools (Chris Powell)

| Patch | What it changes | Why |
|---|---|---|
| `canvadmintools/0001-canvas-native-font.patch` | Cross-list and Enroll use Canvas's own font instead of downloading Fira Sans from the project's website. | Looks native, and nothing is downloaded from outside the Canvas site. |
| `canvadmintools/0002-new-crosslist-button.patch` | Adds a "New cross-list" button beside Open course / Copy audit / Undo, which (after a "Yes, start new" confirmation) clears the panel for the next one. | Doing several cross-lists in a row no longer means closing and reopening the tool. |

## CanvCleanup (Chris Powell)

| Patch | What it changes | Why |
|---|---|---|
| `canvcleanup/0001-canvas-native-font-and-name.patch` | Uses Canvas's own font instead of downloading Fira Sans, and the title line reads "Canvas Expansion Pack · CanvCleanup by Chris Powell" instead of naming Western Washington University. The colours are unchanged. | Looks native, nothing is downloaded from outside Canvas, and the title fits any school. |

## Canvas LMS Mods (James Sekcienski)

Besides the patches below, every Canvas LMS Mods file has `chrome.storage.sync` changed to `chrome.storage.local` as it's copied (see `tools/vendor.config.mjs`), so settings stay on one computer like the rest of the extension. The extension's own Settings page replaces the Canvas LMS Mods options page.

| Patch | What it changes | Why |
|---|---|---|
| `canvas-lms-mods/0001-course-id-sort-dropdown.patch` | On the account course search, the "Sort by Course ID - Descending" checkbox becomes a "Sort by when created (Canvas course ID)" dropdown: Default sort order, Newest courses first, or Oldest courses first. | Matches Canvas's own controls, adds ascending order, and makes clear it sorts by Canvas course ID, not SIS ID. |
| `canvas-lms-mods/0002-speedgrader-comment-links-as-text.patch` | In SpeedGrader, links in comments are built from the comment's text instead of inserted as HTML. | Security: a comment written by a student could otherwise put its own HTML on the grader's page. |
| `canvas-lms-mods/0003-show-canvas-names-as-text.patch` | In 16 files, names that come from Canvas (courses, users, modules, assignments, rubrics and so on) are escaped or set as text before they're shown. | Security: names some users can edit could otherwise put HTML or script on another user's page. |
| `canvas-lms-mods/0004-gradebook-button-with-course-buttons.patch` | On the account course search, the gradebook button moves from under the student count to beside Canvas's own Add Users, Statistics and Settings buttons, matching them, with a "Gradebook for …" tip like Canvas's. | It left a large gap in the Students column. |

### Tools turned off because Canvas changed

These Canvas LMS Mods tools no longer work with current Canvas pages. They're marked Deprecated in Settings and off by default (set in `tools/mods.overrides.mjs`); no code is changed.

| Tool | What broke |
|---|---|
| Search feature for rubrics | Canvas's new Rubrics page has its own search and no longer has the list this adds a search box to. |
| Add simple search to list of enrollments | The Courses list on a user's page no longer has the heading the button is added to. |
| Ability to filter by section | Canvas's new People page no longer has the role dropdown the filter goes beside. Sorting by the Section column still works. |
| Add "View Grades" button to the account user profile page | Canvas's new Profile page no longer has the right-hand column the button goes in. A user's account page has a "View Current Grades" link instead. |

### Descriptions

Where several Canvas LMS Mods settings shared one description, or a description named the wrong page, the Settings page uses our own wording, also in `tools/mods.overrides.mjs`.
