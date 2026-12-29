import type { Page } from '@playwright/test';
import { encodeSave } from '../src/client/saves';
import type { Command } from '../src/sim/commands';
import { Sim } from '../src/sim/sim';
import { clickMain } from './helpers';
import { settings } from './ui';

/**
 * A town with nothing but an avenue, as big as it ever was (`peak`) and with this much money: what a first theme park is
 * bought by. `fair`: whether the travelling fair's present is still to come (docs/plans/first-ride.md).
 */
export function smallTown(peak: number, treasury: number, fair: 'to come' | 'gone' = 'to come'): Buffer {
  const sim = Sim.create({ seed: 'zoo', cityName: 'Littleton' });
  const { x, z } = sim.state.net.nodes.get(sim.state.highway.connect)!;
  const road: Command = {
    type: 'buildRoad',
    road: 'avenue',
    points: [
      { x, z },
      { x: x + 420, z },
    ],
  };
  if (!sim.dispatch(road).ok) throw new Error('no road');
  sim.state.progress.peak = peak;
  sim.state.treasury = treasury;
  if (fair === 'gone') sim.state.fair = 'gone';
  return Buffer.from(encodeSave(sim.save()));
}

/** Opened from the main menu: by a finger, on a phone, with its tools out; or (`touch` false) by a mouse. `extra`: settings. */
export async function openTown(
  page: Page,
  buffer: Buffer,
  touch = true,
  extra: Record<string, unknown> = {},
): Promise<void> {
  await settings(page, { reportsNotice: true, installOffered: true, streetCard: true, ...extra });
  await page.goto('./');
  await clickMain(page, 'main-load', { timeout: 120_000, tap: touch });
  await Promise.all([
    page.waitForURL(/\?load=/),
    page
      .getByTestId('import-file')
      .setInputFiles({ name: 'town.citybloom', mimeType: 'application/octet-stream', buffer }),
  ]);
  await page.waitForFunction(
    () => window.__game?.ready === true && window.__game.getShell().mode === 'play',
    null,
    { timeout: 180_000 },
  );
  if (touch) await page.getByTestId('tool-build').tap();
}

export const parkThings = (page: Page): Promise<number> =>
  page.evaluate(async () => (await window.__game!.getPark()).things.length);
