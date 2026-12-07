## 2026-10-05 -- Bulk Editor
Version 1 made publicly available

## 2026-10-14 -- Breadcrumbs
### General Improvements
- added check to make compatible with more canvas instances
- itembank logic updated to match fidelity of other features + overfetch error fixed
- batch editing tools now available on Assignments page
### Fudge Points Menu 
- no longer silently expires after keeping it open for a long time
- quiz with multiple attempts now warns the user
- server check is more strict
### New Feature: Moodle-Style Breadcrumbs
- clicking on an item in a module now allows you to navigate back to the module via breadcrumbs

## 2026-11-03 -- Advanced Reporting
- new feature: Advanced Reports
  - submenu contains two different reports that aren't ordinarily available in Canvas. access via the modules page

## 2026-12-04 -- Admin Tools, Settings and Canvas LMS Mods
_Contributed by Josh Manders; AI-drafted, human-reviewed (see AI_DISCLOSURE.md)._
- new: Settings page (toolbar icon > Manage tools and settings) to turn each tool on or off, grouped by audience and Canvas page, with search and filters
  - Admins group unlocks only for people with admin rights on the site; checked once, never polled
  - choices saved on this computer only
- new: Admin Tools menu on account Courses pages, with Cross-list sections and Add or remove one enrollment (CanvAdminTools by Chris Powell)
- new: Clean up files button on the course Files page (CanvCleanup by Chris Powell)
- new: about 60 Canvas LMS Mods tools (James Sekcienski), each listed in Settings
  - security fixes so names and comments from Canvas are shown as text, not HTML
  - four tools Canvas has broken are marked Deprecated and start off
- the extension now loads only the tools that are turned on

