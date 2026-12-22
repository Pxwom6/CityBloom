import base from './playwright.config';

/**
 * The same specs, build, ports and relay, in the same browser, drawn on this Mac's GPU (ANGLE on Metal).
 * The main suite draws in software, where two or three 3D pages share one renderer: on the Mac a second
 * page can go unanswered for 30 s while the first draws, and the specs with a friend joining peer-to-peer
 * time out with nothing wrong in the game. Run those here:
 * `npm run build:e2e && npx playwright test -c playwright.gpu.config.ts f2-trystero m30-rooms`.
 * (Not Chromium's new headless mode, `channel: 'chromium'`: it sees the Mac's own mouse, and the phone
 * specs then get the mouse's layout.) The suite is still judged by the main config, which needs no GPU.
 * m15-publish isn't among them: it checks what a first launch picks on a software renderer (Low).
 */
export default {
  ...base,
  outputDir: 'test-results-gpu',
  testIgnore: ['**/m15-publish.spec.ts'],
  use: { ...base.use, launchOptions: { args: ['--use-angle=metal'] } },
};
