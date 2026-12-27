import { expect, type Page } from '@playwright/test';

/** On their own feet, by the keys, to a spot on the floor. */
export async function walkTo(page: Page, to: { x: number; z: number }, near = 0.18): Promise<void> {
  const held = new Set<string>();
  const keys = async (want: string[]) => {
    for (const k of [...held].filter((k) => !want.includes(k))) {
      await page.keyboard.up(k);
      held.delete(k);
    }
    for (const k of want.filter((k) => !held.has(k))) {
      await page.keyboard.down(k);
      held.add(k);
    }
  };
  try {
    await expect(async () => {
      const { you } = await page.evaluate(() => window.__game!.getInside()!);
      const [dx, dz] = [to.x - you.x, to.z - you.z];
      // (Up the picture is into the room; its left is +x.)
      await keys([
        ...(Math.abs(dz) > 0.12 ? [dz > 0 ? 'KeyW' : 'KeyS'] : []),
        ...(Math.abs(dx) > 0.12 ? [dx > 0 ? 'KeyA' : 'KeyD'] : []),
      ]);
      expect(Math.hypot(dx, dz)).toBeLessThan(near);
    }).toPass({ timeout: 40_000, intervals: [60] });
  } finally {
    await keys([]);
  }
}
