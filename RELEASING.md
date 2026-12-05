# Releasing

Releasing is still "zip the `canvas-expansion-pack-extension/` folder and upload it". The steps below just make sure the zip is right. One zip works for both stores.

## 1. Check

From the repository root (Node 18 or newer; run `npm install` once):

```bash
npm run check
```

This confirms the borrowed code in `canvas-expansion-pack-extension/vendor/` matches `vendor/` plus our patches, and runs Mozilla's add-on checks (the same ones the Firefox store runs). It should end with `errors 0`. The warnings are expected: most are about borrowed code inserting HTML, which is reviewed in `patches/README.md`.

## 2. Set the version

In `canvas-expansion-pack-extension/manifest.json`, set both versions to the release date:

- `"version"`: numbers only, no leading zeros, for example `2026.12.4`
- `"version_name"`: how it's shown, for example `2026.12.04`

Add a matching entry at the bottom of `CHANGELOG.md`.

## 3. Build the zip

```bash
npm run build
```

The zip is written to `web-ext-artifacts/` (not committed). Upload it to the [Chrome Web Store](https://chrome.google.com/webstore/devconsole) and to [Firefox Add-ons](https://addons.mozilla.org/developers/).

## 4. Before uploading, try it

- **Chrome:** `chrome://extensions` > Developer mode > Load unpacked > choose `canvas-expansion-pack-extension/`. Chrome shows one warning, `'background.scripts' requires manifest version of 2 or lower`. That's expected: Firefox needs that line and Chrome ignores it. Store users don't see it.
- **Firefox:** `npm run dev:firefox`, or `about:debugging` > This Firefox > Load Temporary Add-on > choose `manifest.json`.
- **Upgrade:** in a fresh browser profile, install the current store version and turn it on for a Canvas site, then load the new build over it. It should ask for no new permissions, the site should stay on, and Settings should show the defaults.

## Taking in updates from the borrowed projects

See [tools/README.md](tools/README.md). After an update, run `npm run check`, test the affected tools, and note the update in `CHANGELOG.md`.
