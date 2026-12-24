import { READY_COASTERS } from '../../src/data/park';
import { readyRing, ringFromLine, type P2 } from '../../src/sim/park/ring';
import { placeAt, type Track, type Ride } from '../../src/sim/park/track';
import { DMath } from '../../src/sim/dmath';

/**
 * The theme park's coasters across browsers: the `park` section of the determinism run. The three ready-made ones laid
 * and ridden, and three drawn with a finger, each as a hash of every number's bits: a city shared by a phone and a
 * laptop must make the same coaster of the same few corners, and pay the same for it.
 */

/** FNV-1a over the bits of any numbers. */
function bits(lists: readonly ArrayLike<number>[]): string {
  let h = 0x811c9dc5;
  for (const l of lists) {
    const bytes = new Uint8Array(Float64Array.from(l).buffer);
    for (const b of bytes) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
const hashOf = (t: Track, r: Ride): string =>
  bits([t.at, t.way, t.up, t.s, r.speed, r.time, r.down, r.aside, [r.seconds, r.top, r.home]]);

/** A line as a finger draws it: round, a figure of eight, a bean; a point every couple of metres. */
export function drawn(shape: 'oval' | 'eight' | 'bean', k = 1): P2[] {
  return Array.from({ length: 90 }, (_, i): P2 => {
    const a = (i / 90) * Math.PI * 2;
    const [c, s] = [DMath.cos(a), DMath.sin(a)];
    if (shape === 'oval') return [c * 66 * k, s * 38 * k];
    if (shape === 'eight') return [s * 62 * k, DMath.sin(2 * a) * 32 * k];
    return [c * 56 * k, (s * 30 + 16 * DMath.cos(2 * a)) * k];
  });
}

export function runParkSection(): string[] {
  const out: string[] = [];
  for (const r of READY_COASTERS) {
    const c = readyRing(r.ring);
    out.push(
      `${r.id} ${hashOf(c.track, c.ride)} ${c.thrill.score} ${c.thrill.wobble} ${placeAt(c.track, c.ride, 20)}`,
    );
  }
  for (const [shape, mood] of [
    ['oval', 'gentle'],
    ['eight', 'wild'],
    ['bean', 'classic'],
  ] as const) {
    const c = ringFromLine(drawn(shape), mood);
    out.push(
      c.ring ? `${shape} ${hashOf(c.coaster.track, c.coaster.ride)} ${JSON.stringify(c.ring)}` : c.say,
    );
  }
  return out;
}
