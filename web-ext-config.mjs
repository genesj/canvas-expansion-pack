// Settings for Mozilla's web-ext tool (npm run dev:firefox / dev:chrome / lint).
// See tools/README.md.
import fs from 'node:fs';

// The Canvas site to open, kept out of the repository: CANVAS_DEV_URL, or the
// first line of .dev-profiles/start-url.txt (ignored by git).
const startUrl = process.env.CANVAS_DEV_URL ||
  (() => { try { return fs.readFileSync('.dev-profiles/start-url.txt', 'utf8').split('\n')[0].trim(); } catch { return ''; } })();

export default {
  sourceDir: 'canvas-expansion-pack-extension',
  artifactsDir: 'web-ext-artifacts',
  run: {
    ...(startUrl ? { startUrl: [startUrl] } : {}),
    // A separate profile kept between runs, so the Canvas sign-in and the
    // per-site permission survive restarts. Your everyday profile isn't used.
    firefoxProfile: '.dev-profiles/firefox',
    profileCreateIfMissing: true,
    keepProfileChanges: true,
  },
};
