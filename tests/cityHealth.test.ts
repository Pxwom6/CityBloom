import { describe, expect, it } from 'vitest';
import { BLIND_MS, CityHealth, LOOK_MS, SILENT_MS } from '../src/client/cityHealth';

/** A page and its city's worker, as far as hearing from it goes. */
class Page {
  heard = 0;
  shown = true;
  dark = false;
  given: string[] = [];
  changes = 0;
  now = 0;
  health = new CityHealth({
    messages: () => this.heard,
    blind: () => this.dark,
    visible: () => this.shown,
    giveUp: (e) => void this.given.push(e.message),
    changed: () => void this.changes++,
  });
  /** Time goes by, the worker speaking or not. */
  pass(ms: number, speaks: boolean, step = LOOK_MS) {
    for (let t = 0; t < ms; t += step) {
      this.now += step;
      if (speaks) this.heard++;
      this.health.look(this.now);
    }
  }
}

describe('a city that stops', () => {
  it('is known to be silent after a while, given up, and forgiven when it speaks again', () => {
    const p = new Page();
    p.pass(60_000, true);
    expect(p.health.trouble).toBeNull();
    p.pass(SILENT_MS - LOOK_MS, false);
    expect(p.health.trouble, 'a big save on a slow phone is no silence').toBeNull();
    p.pass(LOOK_MS * 2, false);
    expect(p.health.trouble).toBe('silent');
    p.pass(60_000, false);
    expect(p.given).toHaveLength(1);
    expect(p.changes).toBe(1);
    p.pass(LOOK_MS, true);
    expect(p.health.trouble).toBeNull();
  });

  it('takes neither a hidden page nor a computer asleep for silence', () => {
    const p = new Page();
    p.shown = false;
    p.pass(3_600_000, false);
    p.shown = true;
    expect(p.health.trouble).toBeNull();
    p.pass(LOOK_MS * 2, false);
    // The lid closed for an hour: one look, whatever the clock says.
    p.pass(3_600_000, false, 3_600_000);
    expect(p.health.trouble).toBeNull();
  });

  it('is blind when the browser keeps the graphics it took, not while they are on their way back', () => {
    const p = new Page();
    p.pass(4_000, true);
    p.dark = true;
    p.pass(BLIND_MS - LOOK_MS, true);
    p.dark = false;
    p.pass(4_000, true);
    expect(p.changes).toBe(0);
    p.dark = true;
    // (Out of sight, a phone gives them back when the page is.)
    p.shown = false;
    p.pass(3_600_000, false);
    p.shown = true;
    expect(p.health.trouble).toBeNull();
    p.pass(BLIND_MS, true);
    expect(p.health.trouble).toBe('blind');
    p.dark = false;
    p.pass(LOOK_MS, true);
    expect(p.health.trouble).toBeNull();
  });

  it('has stopped when its worker says so, until that says otherwise or the player tries again', () => {
    const p = new Page();
    p.health.stuck('No such street');
    p.health.stuck('No such street');
    expect(p.health.trouble).toBe('stopped');
    expect(p.changes).toBe(1);
    // (It goes on speaking: that isn't what ends it.)
    p.pass(10_000, true);
    expect(p.health.trouble).toBe('stopped');
    p.health.stuck(null);
    expect(p.health.trouble).toBeNull();
    p.health.stuck('No such street');
    p.health.again();
    expect(p.health.trouble).toBeNull();
  });
});
