// Settings for Mozilla's web-ext tool (npm run dev:firefox / dev:chrome / lint).
// See tools/README.md.
export default {
  sourceDir: 'canvas-expansion-pack-extension',
  artifactsDir: 'web-ext-artifacts',
  run: {
    startUrl: ['https://lanecc.beta.instructure.com/'],
    // A separate profile kept between runs, so the Canvas sign-in and the
    // per-site permission survive restarts. Your everyday profile isn't used.
    firefoxProfile: '.dev-profiles/firefox',
    profileCreateIfMissing: true,
    keepProfileChanges: true,
  },
};
