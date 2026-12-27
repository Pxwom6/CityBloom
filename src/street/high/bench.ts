import { DOWN_WORDS } from '../../data/highWords';
import type { Offer, StreetHost } from '../parts';
import { BODY } from '../toys';
import { away, by, front, type Here, type Play } from './play';

/** On one of the benches, to watch whoever goes by (docs/plans/high-street.md): there is room for a friend. */
const NEAR = 1.5;
const PLACES = [-0.45, 0.45] as const;
const SEAT = 0.5;

export class Benches implements Play {
  readonly always = true;
  constructor(private readonly street: StreetHost) {}

  frame(): void {}

  offer(h: Here): Offer | null {
    if (this.street.stay) return null;
    let best: { bench: number; u: number; away: number } | null = null;
    for (const [bench, b] of h.plan.benches.entries()) {
      if (away(b, h.me) > NEAR + 1) continue;
      for (const u of PLACES) {
        const p = by(b, u, 0);
        const off = away(p, h.me);
        if (off > NEAR || (best && off >= best.away)) continue;
        if (!h.friends.some((m) => m.sits && away(m, p) < 0.5)) best = { bench, u, away: off };
      }
    }
    if (!best) return null;
    const { bench, u, away: off } = best;
    return { ...DOWN_WORDS.bench, away: off, go: () => this.sit(h, bench, u) };
  }

  private sit(h: Here, bench: number, u: number): void {
    const b = h.plan.benches[bench];
    if (!b) return;
    const y = b.y + SEAT - BODY.hip;
    this.street.settle({ ...by(b, u, 0.04), y, heading: front(b.yaw), sits: true, out: by(b, u, -0.8) });
  }

  anew(): void {
    // (The bench is gone, or stands elsewhere: whoever sat on it, too.)
    if (this.street.stay?.sits) this.street.settle(null);
  }

  dispose(): void {}
}
