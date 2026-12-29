import { TRI_FAR, TRI_NEAR, TRI_SKY } from '../../baked';
import { cos, hypot, sin } from '../../maths';
import { drum, fine, pipe } from '../drawing';
import { box, cap, lathe, loft, ngon, type P2, type Tris, type V3 } from '../geometry';
import { pick, piece, size, yes, type Maker } from '../piece';

// (And each other find's, in a file of its own.)
export * from './digBones';
export * from './digTram';

/**
 * What came out from under the hill (docs/plans/the-dig.md): a hat big enough to be a roof, a face for the front of a
 * house, whose way in is through its beard, and a garden gnome, for whoever has a garden. Each is a closed solid.
 */

const COLOUR = ['awning', 'accent', 'sign', 'metal', 'door', 'roof', 'wood', 'trim'] as const;
const SKIN = ['wall_alt', 'wall', 'trim', 'awning'] as const;

const near = (m: Maker, make: () => void): void => (m.levels ? m.only(TRI_NEAR | TRI_FAR, make) : make());
const afar = (m: Maker, make: () => void): void => m.only(TRI_SKY, make, true);

/** A ball, squashed or not, in `n` flats. */
const ball = (t: Tris, [x, y, z]: V3, r: number, h = r, n = 8, rings = 4): void =>
  lathe(
    t,
    Array.from({ length: rings + 1 }, (_, k): P2 => {
      const a = (k * Math.PI) / rings;
      return [k % rings ? sin(a) * r : 0, y - cos(a) * h];
    }),
    n,
    x,
    z,
  );

/**
 * A pointed hat whose tip leans over to one side (+x): at a share `u` of its way up, how wide it is and where its middle
 * is. Two folds go round it, as in any hat that has been sat on.
 */
function hat(t: Tris, r: number, h: number, leans: number, n: number, us: readonly number[], y0 = 0): V3 {
  const middle = (u: number): P2 => {
    const s = Math.max(0, (u - 0.3) / 0.7);
    return [leans * s * s, y0 + h * u - Math.min(h * 0.16, Math.abs(leans) * 0.3) * s * s * s];
  };
  const rings = us.map((u): V3[] => {
    const [x, y] = middle(u);
    if (u >= 1) return [[x, y, 0]];
    const [a, b] = [middle(Math.max(0, u - 0.04)), middle(Math.min(1, u + 0.04))];
    const l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
    // Level at its foot, square to the way it goes further up.
    const [ux, uy] = u === 0 ? [1, 0] : [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
    const fold = u === 0.3 || u === 0.56 ? 0.9 : 1;
    const q = r * (1 - u * 0.94) * (1 - 0.18 * sin(u * Math.PI)) * fold;
    return ngon(n, q).map(([v, z]): V3 => [x + ux * v, y + uy * v, z]);
  });
  loft(t, rings);
  cap(t, rings[0]!, [0, -1, 0]);
  const [x, y] = middle(1);
  return [x, y, 0];
}

/** A hat as big as a roof. */
export const digHat = piece({
  id: 'dig_hat',
  name: 'Gnome’s hat',
  shelf: 'roofs',
  sits: 'top',
  params: {
    r: size('Radius', 4, 0.5, 16),
    h: size('Height', 7, 1, 32),
    leans: size('Its tip leans', 2, 0, 12),
    brim: yes('Rolled brim', true),
    bell: yes('Bell on its tip', true),
    skin: pick('Colour', COLOUR, 'awning'),
  },
  build(o, m) {
    const big = o.r > 6;
    const roll = o.brim ? Math.min(0.9, o.r * 0.13) : 0;
    let tip: V3 = [0, o.h, 0];
    near(m, () => {
      m.part('roof', o.skin, (t) => {
        tip = hat(
          t,
          o.r,
          o.h,
          o.leans,
          big ? 16 : 10,
          [0, 0.14, 0.3, 0.34, 0.56, 0.6, 0.78, 0.9, 1],
          roll * 0.5,
        );
        if (roll)
          drum(t, [[o.r, 0], [o.r + roll * 0.6, roll * 0.3], [o.r + roll * 0.6, roll * 0.9], [o.r, roll * 1.2]], big ? 16 : 10); // prettier-ignore
      });
      if (o.bell) m.part('bell', 'sign', (t) => ball(t, tip, Math.max(0.12, o.r * 0.085), undefined, 8, 5));
    });
    afar(m, () =>
      m.part('roof', o.skin, (t) => hat(t, o.r + roll * 0.5, o.h, o.leans, 8, [0, 0.34, 0.6, 0.8, 1])),
    );
  },
});

/** A lock of a beard: it hangs from a height, thickest at its middle, and curls a little at its end. */
function lock(t: Tris, x: number, top: number, end: number, r: number, sway: number): void {
  const l = top - end;
  const rings = (
    [
      [0, 0.34, 1],
      [0.22, 0.86, 0.45],
      [0.6, 1, 0],
      [1, 0.72, 0],
    ] as const
  ).map(([u, w, s]) =>
    ngon(6, r * w, 0).map(([a, b]): V3 => [x + a + sway * s, end + l * u, b * 0.85 - r * 0.45]),
  );
  loft(t, rings);
  cap(t, rings[0]!, [0, -1, 0]);
  cap(t, rings[rings.length - 1]!, [0, 1, 0]);
}

/** A nose, a moustache and a beard down to the ground, with a gap in it for a door. */
export const digBeard = piece({
  id: 'dig_beard',
  name: 'Beard round a door',
  shelf: 'doors',
  sits: 'wall',
  params: {
    w: size('Width', 7, 2, 16),
    h: size('Height of the moustache', 3.5, 1.5, 12),
    gap: size('Gap for the door', 2.5, 0, 8),
    high: size('Height of the gap', 3, 0, 10),
    nose: yes('Nose', true),
    skin: pick('Beard', ['trim', 'wall', 'wood', 'sign', 'accent'], 'trim'),
    of: pick('Nose colour', SKIN, 'wall_alt'),
  },
  build(o, m) {
    const half = o.w / 2;
    const high = Math.min(o.high, o.h - 0.5);
    const gap = Math.min(o.gap, o.w - 1) / 2;
    const n = Math.max(4, Math.min(14, Math.round(o.w / 0.9)));
    const r = (o.w / n) * 0.72;
    m.part('beard', o.skin, (t) => {
      for (let i = 0; i < n; i++) {
        const x = -half + ((i + 0.5) * o.w) / n;
        // (Shorter toward his cheeks; over the door only a fringe.)
        const u = Math.abs(x) / half;
        const cheek = o.h * 0.62 * u * u * u;
        const over = high > 0 && Math.abs(x) < gap + r * 0.55;
        const end = over ? high : Math.max(0.05, cheek);
        lock(t, x, o.h + 0.1, Math.min(end, o.h - 0.35), r, (i % 2 ? 0.14 : -0.14) * r);
      }
    });
    const k = o.w / 7;
    m.part('moustache', o.skin, (t) => {
      for (const s of [-1, 1])
        pipe(
          t,
          [
            [0, o.h + 0.12 * k],
            [s * 0.95 * k, o.h + 0.02 * k],
            [s * 2.1 * k, o.h - 0.12 * k],
            [s * 3.1 * k, o.h + 0.25 * k],
            [s * 3.55 * k, o.h + 0.95 * k],
          ],
          [0.34 * k, 0.56 * k, 0.44 * k, 0.24 * k, 0],
          8,
          -0.62 * k,
        );
    });
    if (o.nose)
      m.part('nose', o.of, (t) => ball(t, [0, o.h + 0.75 * k, -0.75 * k], 0.78 * k, 0.7 * k, 10, 6));
  },
});

/** One for the garden: he looks at whoever comes up the path. */
export const digGnome = piece({
  id: 'dig_gnome',
  name: 'Garden gnome',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 1.5, 0.5, 12),
    holds: pick('Holds', ['nothing', 'lantern', 'fishing rod', 'spade'], 'nothing'),
    hat: pick('Hat', COLOUR, 'awning'),
    coat: pick('Coat', COLOUR, 'accent'),
    beard: pick('Beard', ['trim', 'wood', 'sign', 'wall'], 'trim'),
    face: pick('Face', SKIN, 'wall_alt'),
  },
  build(o, m) {
    // He is 2.2 of these from his boots to the tip of his hat.
    const k = o.h / 2.2;
    const q = (v: number) => v * k;
    const line = (l: readonly (readonly [number, number])[]): P2[] => l.map(([r, y]) => [q(r), q(y)]);
    m.part('gnome_boot', 'door', (t) => {
      for (const s of [-1, 1])
        box(t, q(s * 0.2 - 0.16), q(s * 0.2 + 0.16), 0, q(0.2), q(-0.42), q(0.12), ['y-']);
    });
    m.part('gnome_coat', o.coat, (t) => {
      drum(t, line([[0.36, 0.14], [0.52, 0.4], [0.52, 0.64], [0.38, 1.04], [0.24, 1.16]]), 8); // prettier-ignore
      // His arms, hands on his belt; the one that holds something is held out.
      for (const s of [-1, 1])
        pipe(
          t,
          s < 0 && o.holds !== 'nothing'
            ? [[q(-0.36), q(1)], [q(-0.62), q(0.8)], [q(-0.72), q(0.78)]] // prettier-ignore
            : [[q(s * 0.36), q(1)], [q(s * 0.64), q(0.76)], [q(s * 0.44), q(0.56)]], // prettier-ignore
          [q(0.13), q(0.13), q(0.11)],
          5,
          q(-0.14),
        );
    });
    fine(m, 'metal', (t) => {
      drum(t, line([[0.55, 0.46], [0.55, 0.58]]), 8); // prettier-ignore
    });
    m.part('gnome_face', o.face, (t) => {
      drum(t, line([[0.24, 1.1], [0.32, 1.24], [0.3, 1.36]]), 8); // prettier-ignore
      ball(t, [0, q(1.21), q(-0.4)], q(0.12), q(0.11), 6, 4);
      ball(t, [q(0.42), q(0.54), q(-0.16)], q(0.12), undefined, 5, 4);
      ball(t, [q(-0.42), q(0.54), q(-0.16)], o.holds === 'nothing' ? q(0.12) : q(0.02), undefined, 5, 4);
    });
    m.part('gnome_beard', o.beard, (t) => {
      const rings = (
        [
          [0.36, 0.05, -0.5],
          [0.58, 0.2, -0.5],
          [0.9, 0.31, -0.33],
          [1.16, 0.26, -0.2],
        ] as const
      ).map(([y, r, z]) => ngon(6, q(r), 0).map(([a, b]): V3 => [a, q(y), b * 0.7 + q(z)]));
      loft(t, rings);
      cap(t, rings[0]!, [0, -1, 0]);
      cap(t, rings[3]!, [0, 1, 0]);
    });
    m.part('gnome_hat', o.hat, (t) => hat(t, q(0.4), q(0.98), q(0.2), 8, [0, 0.3, 0.6, 1], q(1.24)));
    if (o.holds === 'nothing') return;
    const [x, z] = [q(-0.76), q(-0.14)];
    if (o.holds === 'lantern') {
      m.part('gnome_lamp', 'sign', (t) => ball(t, [x, q(0.56), z], q(0.13), q(0.16), 6, 4));
      m.part('gnome_lamp_hat', 'metal', (t) => lathe(t, line([[0, 0.68], [0.16, 0.68], [0, 0.84]]), 6, x, z)); // prettier-ignore
      return;
    }
    const rod = o.holds === 'fishing rod';
    m.part('gnome_stick', 'wood', (t) =>
      pipe(
        t,
        rod
          ? [[x, q(0.4)], [q(-0.95), q(1.4)], [q(-1.45), q(2.05)]] // prettier-ignore
          : [[x, q(0.2)], [x, q(1.5)]], // prettier-ignore
        rod ? [q(0.04), q(0.03), q(0.015)] : [q(0.045), q(0.045)],
        5,
        z,
      ),
    );
    if (!rod)
      m.part('gnome_blade', 'metal', (t) =>
        box(t, x - q(0.15), x + q(0.15), 0, q(0.34), z - q(0.03), z + q(0.03), ['y-']),
      );
  },
});
