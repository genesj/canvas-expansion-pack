# canvas-expansion-pack
Canvas Expansion Pack adds batch editing, reporting, and improved navigation to expedite work inside of the LMS.

# Installation
Install via the [Chrome](https://chromewebstore.google.com/detail/canvas-expansion-pack/fkmfjgaabjocfcodecdcikdbkekoaeho) or [Firefox](https://addons.mozilla.org/en-US/firefox/addon/canvas-expansion-pack/) Web Stores to automatically receive updates. Manual installation is not recommended or supported.

# Turning it on
After installing the extension, navigate to your Canvas instance and click the extension icon. Click the "Turn on and reload" button if it isn't already active. This should only have to be done once.

# Choosing which tools run
Click the extension icon, then **Manage tools and settings**. The Settings page lists every tool, grouped by who it's for (Everyone, Teachers and designers, Admins) and then by the Canvas page it changes. Each tool can be turned on or off, and there's a search box and filters. Changes are saved on this computer and take effect when you reload your Canvas tabs.

Most tools are on by default. Tools marked **Experimental** start off. Tools marked **Deprecated** start off because a Canvas update broke them; each one says why. The Admins group is greyed out unless you have admin rights on your Canvas site (checked once when you turn the site on, and again whenever you click **Re-check my permissions**).

# Features
## Batch Editing
### Assignments and Modules
On the Modules page, a green "Batch Edit ▾" button has been added to the top. It has several features:
- Edit Items
    - Allows you to move, publish/unpublish, increase/decrease indent, and remove multiple items inside of a module. Removing items from a module does not delete them from your course.
- Rename Modules
    - Allows you to give all modules unique names at once as opposed to changing each module's name individually.
- Rename Items
    - Similarly to Rename Modules, allows you to batch rename any items inside of your modules. Warns when changing the name of a page that the URL will change as well.
A similar toolset is available on the Assignments page, except for a few key differences:
- Deletion of assignments from the assignments page _will delete them from your course_
- Assignments can be moved from assignment group to assignment group instead of module to module
- No indentation
### Item Banks
On the Item Banks page, a green "Batch Edit ▾" button has been added. It has four features:
- Share with a person
    - Allows you to share any or all item banks with a user in the course. The user must either have the Teacher, TA, or Designer roles.
- Share with this course
    - Allows you to share any or all item banks with the course you are currently inside of.
- Review or remove access
    - Allows you to check who has access to what item banks, and to revoke access to item banks in bulk.
- Make a bank from a quiz
    - Adds all questions within a selected quiz into a new item bank.
- Make a bank from a quiz
    - Creates a bank named after a selected quiz, moves the questions into it, and links the quiz to that bank.
### Fudge Points
On the Grades page, an Add Fudge Points button has been added to the three-dot menu ⋮ that appears when you hover on the header cell of a New Quiz column. It allows you to add or remove fudge points to any or all students in the course. 
As this one edits student grade data, it should be considered _extremely experimental_, and backups of your gradebook are heavily encouraged.
## Course Navigation
### Moodle-Style Breadcrumb Navigation
Replaces the default breadcrumb navigation behavior with one based on modules. When browsing the course through the Modules screen, clicking on an item will allow you to navigate back to the module it was in via the breadcrumbs. 
## Advanced Reporting
There are new reports added to Canvas by this extension. They mostly collate data available elsewhere inside the LMS into a more readable format. They can be accessed via the "Advanced Reports ▾" button on any page that includes the View Progress button. These reports are:
- Class Progress
  - Collates completion condition status for entire class on one list.
- Submission Log
  - Similar in functionality to Moodle's logs. Course activity and submissions are shown here. Some of this info is mirrored elsewhere in Canvas; this is an alternate way of accessing it.
  
## Course Files
### Clean up course files
On the course Files page, a green "Clean up files" button opens a list of every file in the course, grouped by folder. It flags likely duplicates and files that are still linked from your syllabus, pages, assignments, discussions, announcements, Classic Quizzes and modules, and lets you delete the files you select. Deleted files can be restored from the course's Restore Deleted Items page (add `/undelete` to the course address). New Quizzes, question banks, rubrics, calendar events and external tools aren't checked, so review anything you're unsure about before deleting it. From [CanvCleanup](https://techconsigliere.github.io/CanvCleanup/) by Chris Powell.
## Admin Tools
On an account or sub-account's Courses page, a green "Admin Tools ▾" button has two tools from [CanvAdminTools](https://techconsigliere.github.io/CanvAdminTools/) by Chris Powell:
- Cross-list sections
    - Moves sections from up to nine courses into one primary course, with a plain-language preview, an audit record you can copy, and Undo.
- Add or remove one enrollment
    - Puts one person on one section in one role, or takes them off, including in concluded courses, using a two-line SIS import. Needs the Import SIS Data permission, and the enrollment becomes SIS-managed.
## Canvas LMS Mods
About 60 smaller improvements from [Canvas LMS Mods](https://code-with-ski.github.io/Canvas-LMS_Mods-Website/) by James Sekcienski, across the dashboard, All Courses list, course pages (People, Groups, Assignments, Rubrics, SpeedGrader, Statistics reports) and admin pages (course search, user pages, sub-accounts, terms, SIS imports). Each one is listed, with a description and where it appears, on the Settings page. The Canvas LMS Mods website has screenshots of most of them.

# Notes on Fragility
Item Bank Sharing, Submission Log, and Bulk Fudge Points all rely on undocumented parts of the Canvas API and are subject to break upon any update that modifies the API. Generating question banks from quizzes signs into the quiz editor through a hidden browser frame. 

Canvas LMS Mods tools work by adding to Canvas's own pages, so a Canvas redesign of a page can stop one from appearing. When that happens the tool is marked Deprecated in Settings and turned off by default.

# Privacy Policy
There is no way for this tool to store or send user data anywhere other than your Canvas instance. Your on/off choices and whether you have admin rights on a site are saved only in your browser on this computer.

# Credits
Canvas Expansion Pack is by Gene Smith-James. It includes, with thanks, tools from:
- [CanvAdminTools](https://github.com/techconsigliere/CanvAdminTools) and [CanvCleanup](https://github.com/techconsigliere/CanvCleanup) by Chris Powell (MIT license)
- [Canvas LMS Mods](https://github.com/Code-with-Ski/Canvas-LMS-Mods) by James Sekcienski (MIT license)

Their code is included with small changes, listed in [patches/README.md](patches/README.md). Licenses are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). The admin tools, Settings page and Canvas LMS Mods integration were added by Josh Manders ([mandersj](https://github.com/mandersj)).
