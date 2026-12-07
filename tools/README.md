# Maintainer tools

None of this is needed to **release** the extension. The `canvas-expansion-pack-extension/` folder always holds finished files, so releasing is still "zip that folder, upload it".

These tools are for **developing** and for **taking in updates** from the three upstream projects we borrow from. What each of our patches changes, and why, is in [patches/README.md](../patches/README.md).

## Where the borrowed code lives

| Folder | What it is |
|---|---|
| `vendor/CanvAdminTools/` | Full copy of [techconsigliere/CanvAdminTools](https://github.com/techconsigliere/CanvAdminTools) (Chris Powell, MIT). Never edit by hand. |
| `vendor/CanvCleanup/` | Full copy of [techconsigliere/CanvCleanup](https://github.com/techconsigliere/CanvCleanup) (Chris Powell, MIT). Never edit by hand. |
| `vendor/Canvas-LMS-Mods/` | Full copy of [Code-with-Ski/Canvas-LMS-Mods](https://github.com/Code-with-Ski/Canvas-LMS-Mods) (James Sekcienski, MIT). Never edit by hand. |
| `patches/<project>/` | Our small changes to their files, as `.patch` files applied in name order. |
| `tools/vendor.config.mjs` | Which of their files we ship, and how they're changed on the way in. |
| `canvas-expansion-pack-extension/vendor/` | The shipped copies. **Generated**: don't edit; run the sync script. |

Only the files listed in `vendor.config.mjs` ship. The rest of each upstream project stays in `vendor/` so updates merge cleanly, but it never goes into the extension.

## Regenerate the shipped copies

```bash
node tools/sync-vendor.mjs
```

`node tools/sync-vendor.mjs --check` fails if the shipped copies don't match what the script would produce. Run it before committing.

## Take in an upstream update

```bash
git subtree pull --prefix=vendor/CanvAdminTools https://github.com/techconsigliere/CanvAdminTools.git main --squash
git subtree pull --prefix=vendor/CanvCleanup https://github.com/techconsigliere/CanvCleanup.git main --squash
git subtree pull --prefix=vendor/Canvas-LMS-Mods https://github.com/Code-with-Ski/Canvas-LMS-Mods.git main --squash
node tools/sync-vendor.mjs
```

Then test, and commit the result. If an author changed the exact lines one of our patches touches, the script stops and names that patch. Update the patch, then run the script again.

## Make or change a patch

Patch paths are relative to the upstream project's root (for example `src/crosslist.js`), in unified diff format with `a/` and `b/` prefixes:

```bash
cp vendor/CanvAdminTools/src/crosslist.js /tmp/crosslist.js   # then edit /tmp/crosslist.js
diff -u --label a/src/crosslist.js --label b/src/crosslist.js \
  vendor/CanvAdminTools/src/crosslist.js /tmp/crosslist.js > patches/canvadmintools/0001-name.patch
node tools/sync-vendor.mjs
```

If an earlier patch already changes the same file, start from the earlier patched version instead. Keep each patch small and about one thing.

## Try the extension while developing

Run these from the repository root. They need Node 18 or newer; `npm install` fetches the `web-ext` tool once.

```bash
npm install
npm run dev:firefox
```

This opens Firefox with the extension loaded and reloads the extension each time a file changes. It uses its own Firefox profile in `.dev-profiles/firefox`, so your Canvas sign-in and the "turned on for this site" permission are kept between runs. Your normal Firefox profile is not touched.

To open your Canvas site (for example your beta site) on start, set `CANVAS_DEV_URL`, or put the address on the first line of `.dev-profiles/start-url.txt` (not committed):

```bash
echo "https://school.beta.instructure.com/" > .dev-profiles/start-url.txt
```

`npm run dev:chrome` does the same in Chrome. `npm run lint` runs Mozilla's add-on checks, the same ones the Firefox store runs.
