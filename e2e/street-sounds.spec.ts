import { expect, test } from '@playwright/test';
import { buildTownViaApi, openGame, watchErrors } from './helpers';

/** Step Inside: what is heard down in the street (src/audio/street*.ts, src/street/sound.ts, ear.ts). */

test('every sound of the street is there, clean, and heard through a phone too', async ({ page }) => {
  test.setTimeout(300_000);
  const log = watchErrors(page);
  await openGame(page);
  const all = await page.evaluate(() => window.__game!.street.checkSounds());
  // (Every step, horn, door, job and animal; every loop; every kind of round about; and the busiest street of all.)
  expect(all.length).toBeGreaterThan(80);
  const wrong: string[] = [];
  for (const s of all) {
    const say = (what: string) => wrong.push(`${s.kind} ${s.name}: ${what}`);
    if (!s.finite) say('not a number');
    if (s.peak > 0.7) say(`peaks at ${s.peak.toFixed(2)}`);
    if (s.loud < -45) say(`all but silent (${s.loud.toFixed(1)} dB)`);
    if (s.loud > (s.kind === 'all' ? -14 : -20)) say(`too loud (${s.loud.toFixed(1)} dB)`);
    // A phone's speaker plays nothing under 350 Hz: what is low has something higher over it.
    if (s.phone < s.loud - 9) say(`${(s.loud - s.phone).toFixed(1)} dB of it lost on a phone`);
    if (s.click > 0.02) say(`clicks (${s.click.toFixed(3)})`);
    // (Crickets are high by nature, and as quiet as anything here.)
    if (s.sharp > 0.7 && s.name !== 'crickets') say(`${Math.round(s.sharp * 100)} % of it grates`);
  }
  expect(wrong).toEqual([]);
  log.check();
});

test('feet, a car, its horn and its doors are heard as the player goes, and nothing once they are back up', async ({
  page,
}) => {
  test.setTimeout(300_000);
  const log = watchErrors(page);
  await openGame(page);
  await buildTownViaApi(page);
  const sounds = () => page.evaluate(() => window.__game!.street.sounds());
  const played = async (name: string) => (await sounds())?.played[name] ?? 0;
  const heard = (name: string) => expect.poll(() => played(name), { message: name }).toBeGreaterThan(0);
  // (A press anywhere wakes the sound, as it does for everybody.)
  await page.mouse.click(640, 300);
  await page.evaluate(async () => {
    const g = window.__game!;
    const s = await g.getState();
    await g.street.goDown({ x: 260, z: s.highwayZ - 60 });
  });
  await expect
    .poll(() => page.evaluate(() => window.__game!.street.now()?.phase), { timeout: 60_000 })
    .toBe('on');

  // (The first time, a card says how; the street waits for it.)
  await page.getByRole('button', { name: 'Off we go' }).click();
  await page.keyboard.down('KeyW');
  await expect
    .poll(async () => (await played('stepStone')) + (await played('stepGrass')), { timeout: 60_000 })
    .toBeGreaterThan(3);
  await page.keyboard.up('KeyW');
  await page.keyboard.press('Space');
  await heard('jump');
  await heard('land');
  await page.keyboard.press('KeyV');
  await heard('wave');
  await page.keyboard.press('KeyF');
  // (No car about yet, so one comes; then into it.)
  await heard('carDrop');
  await expect.poll(() => page.evaluate(() => window.__game!.street.now()?.act)).toBe('in');
  await page.keyboard.press('KeyF');
  await heard('carShut');
  await page.keyboard.down('KeyW');
  await expect.poll(async () => (await sounds())?.names ?? []).toContain('engineCar');
  await page.keyboard.press('KeyH');
  await heard('hornCar');
  await page.keyboard.up('KeyW');
  const now = await sounds();
  expect(now!.voices).toBeLessThanOrEqual(16);
  expect(now!.beds).toBeLessThanOrEqual(4);

  // The city's own bed leaves the birds to the street, and has them back afterwards.
  const share = () => page.evaluate(() => window.__game!.getAudio().ambient?.mix.wind ?? -1);
  expect(await share()).toBe(0);
  await page.keyboard.press('Escape');
  await expect.poll(() => page.evaluate(() => window.__game!.street.now()), { timeout: 60_000 }).toBeNull();
  expect(await sounds()).toBeNull();
  await expect.poll(share).toBeGreaterThan(0);
  log.check();
});
