/** Somebody or their car: where, which way it points, half as long and half as wide as it is (m). */
export interface Shape {
  id: number;
  x: number;
  z: number;
  heading: number;
  half: number;
  wide: number;
  drives: boolean;
}

/** As fast as anybody is moved over (m/s): a car from a car, and a person on foot. Slow enough that nobody is held up. */
export const APART = { car: 2.4, foot: 1.1, gap: 0.12 };

/**
 * Friends go through each other, so that nobody can stand in another's way; but two in one place make room. Each page
 * moves only its own player: a car to its side, never along its way, and somebody on foot straight off. How far in `dt`
 * seconds, or null. A car doesn't give way to people.
 */
export function makeRoom(me: Shape, others: Iterable<Shape>, dt: number): { x: number; z: number } | null {
  let [x, z] = [0, 0];
  for (const o of others) {
    if (me.drives && !o.drives) continue;
    const [dx, dz] = [me.x - o.x, me.z - o.z];
    // (Both sides must settle on opposite ways when they are exactly in one place.)
    const first = me.id < o.id ? 1 : -1;
    if (me.drives) {
      const [c, s] = [Math.cos(me.heading), Math.sin(me.heading)];
      const along = dx * c + dz * s;
      const side = dz * c - dx * s;
      const deep = me.wide + o.wide + APART.gap - Math.abs(side);
      if (Math.abs(along) > me.half + o.half || deep <= 0) continue;
      // To the right of oneself: the same way for two that go the same way, so one of them takes the other side.
      const same = Math.cos(me.heading - o.heading) >= 0;
      const way = Math.abs(side) > 0.05 ? Math.sign(side) : same ? first : 1;
      const v = APART.car * Math.min(1, deep / 0.5) * way;
      x -= s * v;
      z += c * v;
    } else {
      const far = Math.hypot(dx, dz);
      const deep = me.wide + o.wide - far;
      if (deep <= 0) continue;
      const v = APART.foot * Math.min(1, deep / 0.25);
      // (Each sees the other where they were a moment ago. Two who came in at a door side by side each had the other just
      // behind them, both made room forwards, and so they went on, through the whole room and over the see-saw: the
      // nearer they are, the more it is one to this side and one to that.)
      const side = first * (deep / (me.wide + o.wide));
      x += ((far > 0.02 ? dx / far : 0) + side) * v;
      z += (far > 0.02 ? dz / far : 0) * v;
    }
  }
  if (!x && !z) return null;
  const most = me.drives ? APART.car : APART.foot;
  const k = Math.min(1, most / Math.hypot(x, z)) * dt;
  return { x: x * k, z: z * k };
}
