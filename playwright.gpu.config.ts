import base from './playwright.config';

/**
 * The same specs, build, ports and relay, drawn on this machine's GPU (Chromium's new headless mode with
 * ANGLE on Metal). The main suite draws in software, where two or three 3D pages share one renderer: on
 * the Mac a second page can go unanswered for 30 s while the first draws, and the specs with a friend
 * joining peer-to-peer time out with nothing wrong in the game. Run those here:
 * `npm run build:e2e && npx playwright test -c playwright.gpu.config.ts f2-trystero m30-rooms`.
 * The main config stays the one the suite is judged by; it runs the same with no GPU (a cloud VM).
 */
export default {
  ...base,
  outputDir: 'test-results-gpu',
  use: { ...base.use, channel: 'chromium', launchOptions: { args: ['--use-angle=metal'] } },
};
