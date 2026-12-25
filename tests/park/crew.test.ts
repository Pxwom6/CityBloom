import { Vector3, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { READY_COASTERS } from '../../src/data/park';
import { PLAIN } from '../../src/look/look';
import { Crew, type Sitter } from '../../src/seat/crew';
import { ASIDE, seated, sitIn } from '../../src/seat/sit';
import { LEAD } from '../../src/seat/moments';
import { along, placeAt, spotAt, TRAIN } from '../../src/sim/park/track';
import { coasterOf } from '../../src/sim/park/plan';

/** Where friends sit in a train (src/seat/crew.ts): each in a seat of their own, the whole way round every coaster. */
const at = (o: Object3D) => new Vector3().setFromMatrixPosition(o.matrix);
const sitter = (id: number, seat: number, hands = false): Sitter => ({
  ...{ id, seat, hands, look: PLAIN, shirt: '#d8433b' },
});

describe.each(READY_COASTERS.map((r) => [r.name, r.ring] as const))('friends on %s', (_, ring) => {
  const { track, ride } = coasterOf(ring);

  it('sit side by side and row by row, in the photo as in the train', () => {
    const crew = new Crew();
    const me = seated(PLAIN, '#d8433b');
    // Seat 0 is the player's own; beside them, and behind, two and one.
    const all = [sitter(2, 1), sitter(3, 2), sitter(4, 3), sitter(5, 4)];
    for (let t = 0; t < ride.seconds; t += ride.seconds / 23) {
      const s = placeAt(track, ride, t);
      sitIn(me, track, s, { row: 0, across: -ASIDE, up: 0, time: 1 });
      crew.show(all, track, s, 0, 1, 0);
      const [beside, left, right, last] = crew.group.children.map(at);
      expect(at(me.group).distanceTo(beside!)).toBeCloseTo(ASIDE * 2, 4);
      expect(left!.distanceTo(right!)).toBeCloseTo(ASIDE * 2, 4);
      // (A car behind is a car behind, but for what the rails bend between them.)
      expect(Math.abs(beside!.distanceTo(right!) - TRAIN.gap), `${t}`).toBeLessThan(0.75);
      // The only one in their row sits in the middle of it: over the rails.
      const p = spotAt(track, along(track, s + LEAD - 2 * TRAIN.gap));
      const off = last!.clone().sub(new Vector3(...p.at));
      const side = new Vector3(...p.way).cross(new Vector3(...p.up)).normalize();
      expect(Math.abs(off.dot(side))).toBeLessThan(0.05);
      // Seen from the player's own eyes the one beside them leans in (or back, in a bend: beside.test.ts), and nobody else does.
      crew.show(all, track, s, 0, 1, 0, true);
      const near = crew.group.children.map(at);
      const leans = near[0]!.distanceTo(beside!);
      if (!t) expect(leans).toBeGreaterThan(0.3);
      expect(leans).toBeLessThan(1);
      expect(near[1]!.distanceTo(left!)).toBeLessThan(1e-6);
    }
    // One gets off: their seat is empty, and whoever sat beside them has the row to themselves.
    crew.show([all[0]!, all[2]!], track, 0, 0, 1, 0);
    expect(crew.group.children).toHaveLength(2);
    expect(Crew.rows([all[0]!, all[2]!])).toBe(2);
    crew.dispose();
    expect(crew.group.children).toHaveLength(0);
  });
});
