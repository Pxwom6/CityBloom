import { atan2, cos, hypot, sin } from '../../maths';
import type { Role } from '../../roles';
import { BED, BED_FLAP, BED_PACE, BED_RING, BOX, CORD, LEG } from '../../park/bedSizes';
import { Chute, CUSHIONS, GATES, HEAP, SKELTER } from '../../park/chute';
import { turned } from '../../turns';
import { drawn, hoop, nearer, turnsFor, type Make } from '../drawing';
import { box, cap, lathe, loft, prismZ, rect, softRect, type P2, type Tris, type V3 } from '../geometry';
import {
  add,
  ball,
  BRIGHT,
  bulbs,
  folk,
  gem,
  out,
  outward,
  pennant,
  put,
  RIDERS,
  rod,
  solid,
  SECOND,
  SHIRTS,
  star,
  striped,
  TURN,
  TWO,
  type Folk,
} from '../parkToys';
import { count, pick, piece, size, yes, type Maker } from '../piece';

/** The rest of the fair: the slide, the dodgems, the sunflower wheel, the wonky house, the stalls and the gate. */

const HAIR: readonly Role[] = ['wood', 'metal', 'sign', 'awning'];

// ---------------------------------------------------------------- the helter-skelter

export const slide = piece({
  id: 'park_slide',
  name: 'Helter-skelter',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height of the deck', 9.5, 7, 13),
    skin: TWO('awning'),
    second: SECOND('trim'),
    chute: pick('Slide', BRIGHT, 'door'),
    riders: RIDERS,
  },
  build(o, m) {
    const { h } = o;
    const { foot, neck } = SKELTER;
    const chute = new Chute(h);
    const n = 12;
    m.part('ride_step', 'trim', (t) =>
      lathe(
        t,
        [
          [0, 0],
          [5, 0],
          [5, 0.25],
          [0, 0.25],
        ],
        16,
      ),
    );
    striped(
      m,
      'ride_core',
      [o.skin, o.second],
      [
        [foot, 0.2],
        [neck, h],
      ],
      n,
    );
    // The way in, with a lit arch over it; and the way out to the slide, in the little house on top.
    const arch = (y: number, high: number): P2[] => [
      [-0.6, y],
      [0.6, y],
      [0.6, y + high - 0.45],
      [0.32, y + high],
      [-0.32, y + high],
      [-0.6, y + high - 0.45],
    ];
    nearer(m, 'ride_door', 'metal', (t) => {
      put(t, [0, 0, 0], GATES.foot, (q) => prismZ(q, arch(0.25, 1.9), -foot - 0.1, -foot + 0.5, { open: 'end' })); // prettier-ignore
      put(t, [0, 0, 0], GATES.top, (q) => prismZ(q, arch(h + 0.14, 1.75), -neck - 0.08, -neck + 0.3, { open: 'end' })); // prettier-ignore
    });
    m.part('ride_deck', 'sign', (t) =>
      lathe(
        t,
        [
          [neck - 0.06, h - 0.5],
          [neck + 0.1, h - 0.3],
          [neck + 0.1, h],
          [neck - 0.06, h + 0.06],
        ],
        n,
      ),
    );
    m.part('ride_house', o.second, (t) =>
      lathe(
        t,
        [
          [neck, h],
          [neck, h + 2.3],
        ],
        n,
      ),
    );
    nearer(m, 'ride_lobby', 'shop_glass', (t) => {
      for (const a of [GATES.top + 1.35, GATES.top + 2.6, GATES.top + 3.7, GATES.top + 4.9])
        put(t, [0, 0, 0], a, (q) => box(q, -0.4, 0.4, h + 0.75, h + 1.7, -neck - 0.05, -neck + 0.2, ['z+']));
    });
    const eave = neck + 1.15;
    striped(
      m,
      'ride_hat',
      [o.skin, o.second],
      [
        [eave, h + 2.2],
        [eave * 0.42, h + 3.7],
        [0, h + 5.2],
      ],
      n,
    );
    m.part('ride_hat_under', o.second, (t) =>
      lathe(
        t,
        [
          [0, h + 2.2],
          [eave, h + 2.2],
        ],
        n,
      ),
    );
    nearer(m, 'ride_ball', 'sign', (t) => ball(t, [0, h + 5.35, 0], 0.32, 8));
    pennant(m, [0, h + 5.6, 0], 1.1, 1.3, o.chute, 'sign');
    bulbs(
      m,
      Array.from({ length: n }, (_, i) => out(((i + 0.5) * TURN) / n, eave + 0.12, h + 2.2)),
      0.15,
    );
    bulbs(
      m,
      [-0.75, -0.4, 0, 0.4, 0.75].map((q) => out(GATES.foot + q * 0.42, foot + 0.12, 2.75 - q * q * 0.6)),
      0.13,
    );

    // The slide: a broad gutter wound round the tower three times, that ends at a heap of cushions.
    const { wide, level, rounds, out: past } = SKELTER;
    const rim = 0.46;
    const line = (plain: boolean): readonly P2[] =>
      plain
        ? [
            [-0.08, -0.14],
            [wide, -0.14],
            [wide, rim],
            [wide - 0.2, 0],
            [-0.08, 0],
          ]
        : [
            [-0.08, -0.16],
            [wide - 0.1, -0.16],
            [wide, -0.04],
            [wide, rim],
            [wide - 0.14, rim],
            [wide - 0.24, 0.05],
            [wide - 0.42, 0],
            [0.12, 0],
            [0.02, 0.16],
            [-0.08, 0.16],
          ];
    const wind = (plain: boolean, parts: number) => (t: Tris) =>
      outward(t, (q) => {
        const l = line(plain);
        const all = level + rounds * TURN;
        const rings = Array.from({ length: parts + 1 }, (_, i) => {
          const phi = -level + (all * i) / parts;
          return l.map(([r, y]) => chute.rim(phi, r, y, 0));
        });
        rings.push(l.map(([r, y]) => chute.rim(rounds * TURN, r, y, past)));
        loft(q, rings);
        const along = (a: V3[], b: V3[]): V3 => [
          b[0]![0] - a[0]![0],
          b[0]![1] - a[0]![1],
          b[0]![2] - a[0]![2],
        ];
        cap(q, rings[0]!, along(rings[0]!, rings[1]!));
        cap(q, rings.at(-1)!, along(rings.at(-1)!, rings.at(-2)!));
      });
    drawn(m, 'slide', o.chute, wind(false, 52), wind(true, 32), null);
    // A back to lean on where they sit down for it, and a line to set off from.
    nearer(m, 'slide_back', 'sign', (t) => {
      const [a, b] = [-level, -level + 0.05].map((phi) => [chute.rim(phi, -0.08, 0, 0), chute.rim(phi, wide, 0, 0)]); // prettier-ignore
      const up = ([x, y, z]: V3): V3 => [x, y + 0.7, z];
      solid(t, [[a![0]!, a![1]!, up(a![1]!), up(a![0]!)], [b![0]!, b![1]!, up(b![1]!), up(b![0]!)]], [0, 0, 1], [0, 0, -1]); // prettier-ignore
    });
    bulbs(
      m,
      Array.from({ length: 19 }, (_, i) => chute.rim(0.1 + i * 1.03, wide - 0.07, rim + 0.08, 0)),
      0.13,
    );
    // The cushions.
    const heap = (t: Tris, k: number, l: number) => {
      const [x, y, z, w, turn, tip] = CUSHIONS[k]!;
      put(
        t,
        [HEAP.x + x, y, HEAP.z + z],
        turn,
        (q) =>
        lathe(q, l > 6 ? [[0, 0], [w * 0.8, 0.02], [w, 0.17], [w * 0.8, 0.32], [0, 0.36 + tip]] : [[0, 0], [w, 0.1], [0, 0.36]], l), // prettier-ignore
      );
    };
    const DYES = ['awning', 'accent', 'sign', 'door'] as const;
    for (const [i, dye] of DYES.entries())
      drawn(
        m,
        `cushions_${dye}`,
        dye,
        (t) => CUSHIONS.forEach((_, k) => k % 4 === i && heap(t, k, 8)),
        (t) => CUSHIONS.forEach((_, k) => k % 4 === i && heap(t, k, 4)),
        null,
      );
    if (o.riders) {
      // Two on their way down who are bumped about on their mats, and two who have just been and want to go again.
      m.bob(0.12, 26, 'power', () =>
        folk(m, [
          ...[
            { s: 0.93, line: 0.95, shirt: 'sign', hair: 'metal' } as const,
            { s: 0.7, line: 0.1, shirt: 'accent', hair: 'awning' } as const,
          ].map(({ s, line, shirt, hair }) => {
            const { at, way } = chute.at(s * chute.long, line);
            return { at: [at[0], at[1] + 0.06, at[2]] as V3, yaw: -way - TURN / 4, shirt, hair, arms: 'up' as const }; // prettier-ignore
          }),
          { at: [2.4, 0.42, 4.0], yaw: -2.9, shirt: 'door', hair: 'metal', stand: true, arms: 'up' },
          { at: [4.3, 0.42, 2.2], yaw: 2.4, shirt: 'frame', hair: 'sign', stand: true, arms: 'up' },
        ]),
      );
    }
  },
});

// ---------------------------------------------------------------- the dodgems

/** A bumper car, its nose to −z, and whoever drives it; the pole goes up to the wires. */
function bumper(m: Maker, skin: Role, up: number, driver: Folk | null): void {
  const ring = (w: number, l: number, y: number, z = 0): V3[] =>
    softRect(w, l, Math.min(w, l) * 0.42, 1).map(([x, q]) => [x, y, q + z]);
  const tub = (rings: V3[][]) => (t: Tris) => {
    solid(t, rings, [0, -1, 0], [0, 1, 0]);
  };
  m.part('car_rubber', 'metal', tub([ring(1.45, 2.05, 0.08), ring(1.6, 2.2, 0.24), ring(1.45, 2.05, 0.42)]));
  m.part('car', skin, tub([ring(1.3, 1.9, 0.4), ring(1.24, 1.8, 0.66), ring(0.9, 0.9, 0.86, -0.4)]));
  nearer(m, 'car_stripe', 'trim', (t) => {
    const line = (x: number): V3[] => [
      [x, 0.66, -0.94],
      [x, 0.9, -0.82],
      [x, 0.92, -0.02],
      [x, 0.6, -0.02],
    ];
    solid(t, [line(-0.13), line(0.13)], [-1, 0, 0], [1, 0, 0]);
  });
  nearer(m, 'car_seat', skin, (t) => box(t, -0.5, 0.5, 0.6, 1.25, 0.62, 0.84));
  bulbs(
    m,
    [
      [-0.4, 0.62, -0.96],
      [0.4, 0.62, -0.96],
    ],
    0.14,
  );
  nearer(m, 'car_pole', 'trim', (t) => rod(t, [0.38, 0.6, 0.86], [0.38, up, 0.86], 0.035, 3));
  if (driver) folk(m, [{ ...driver, at: [0, 0.6, 0.3], yaw: 0 }]);
}

export const dodgems = piece({
  id: 'park_dodgems',
  name: 'Dodgems',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 20, 16, 24),
    d: size('Depth', 12.5, 11, 16),
    skin: TWO('awning'),
    second: SECOND('trim'),
    floor: pick('Floor', BRIGHT, 'accent'),
    riders: RIDERS,
  },
  build(o, m) {
    const { w, d } = o;
    const [x1, z1] = [w / 2, d / 2];
    const up = 4.5;
    m.part('ride_step', 'trim', (t) => box(t, -x1 - 0.7, x1 + 0.7, 0, 0.3, -z1 - 0.7, z1 + 0.7, ['y-']));
    m.part('ride_deck', o.floor, (t) => box(t, -x1 + 0.3, x1 - 0.3, 0.3, 0.38, -z1 + 0.3, z1 - 0.3, ['y-']));
    // A kerb to bump against, with gaps to get in by.
    m.part('ride_kerb', o.skin, (t) => {
      for (const z of [-z1, z1]) {
        const gap = z < 0 ? 1.4 : 0;
        if (gap) {
          box(t, -x1, -gap, 0.3, 0.85, z - 0.2, z + 0.2, ['y-']);
          box(t, gap, x1, 0.3, 0.85, z - 0.2, z + 0.2, ['y-']);
        } else box(t, -x1, x1, 0.3, 0.85, z - 0.2, z + 0.2, ['y-']);
      }
      for (const x of [-x1, x1]) box(t, x - 0.2, x + 0.2, 0.3, 0.85, -z1, z1, ['y-']);
    });
    const posts: P2[] = [-1, 0, 1].flatMap((x) => [-1, 1].map((z): P2 => [x * (x1 - 0.1), z * (z1 - 0.1)]));
    m.part('ride_post', o.second, (t) => {
      for (const [x, z] of posts) box(t, x - 0.16, x + 0.16, 0.3, up, z - 0.16, z + 0.16, ['y-']);
    });
    // A striped rim on the posts and wires across it: no roof, because the cars are what there is to see.
    const rim = (from: number, to: number, along: 'x' | 'z', at: number, paint: number) => (t: Tris) => {
      const parts = Math.round((to - from) / 1.25);
      for (let i = paint; i < parts; i += 2) {
        const [a, b] = [from + ((to - from) * i) / parts, from + ((to - from) * (i + 1)) / parts];
        const mid = (a + b) / 2;
        // Each a tongue, pointed below.
        const face: P2[] = [
          [a, up - 0.1],
          [mid, up - 0.55],
          [b, up - 0.1],
          [b, up + 0.62],
          [a, up + 0.62],
        ];
        if (along === 'x') prismZ(t, face, at - 0.12, at + 0.12);
        else {
          const [f, g] = [at - 0.12, at + 0.12].map((x) => face.map(([z, y]): V3 => [x, y, z])) as [
            V3[],
            V3[],
          ];
          solid(t, [f, g], [-1, 0, 0], [1, 0, 0]);
        }
      }
    };
    for (const k of [0, 1])
      drawn(
        m,
        'ride_rim',
        k ? o.second : o.skin,
        (t) => {
          for (const z of [-z1, z1]) rim(-x1, x1, 'x', z, k)(t);
          for (const x of [-x1, x1]) rim(-z1, z1, 'z', x, k)(t);
        },
        (t) => {
          if (k) for (const z of [-z1, z1]) box(t, -x1, x1, up - 0.1, up + 0.25, z - 0.12, z + 0.12);
          else {
            for (const z of [-z1, z1]) box(t, -x1, x1, up + 0.25, up + 0.62, z - 0.12, z + 0.12);
            for (const x of [-x1, x1]) box(t, x - 0.12, x + 0.12, up - 0.1, up + 0.62, -z1, z1);
          }
        },
      );
    nearer(m, 'ride_wire', 'metal', (t) => {
      for (const x of [-0.5, -0.17, 0.17, 0.5]) rod(t, [x * w, up, -z1], [x * w, up, z1], 0.03, 3);
      for (const z of [-0.25, 0.08, 0.35]) rod(t, [-x1, up, z * d], [x1, up, z * d], 0.03, 3);
    });
    bulbs(
      m,
      [
        ...Array.from({ length: 12 }, (_, i): V3 => [-x1 + ((i + 0.5) * w) / 12, up + 0.72, -z1 - 0.1]),
        ...Array.from({ length: 6 }, (_, i): V3 => [-x1 + ((i + 0.5) * w) / 6, up + 0.72, z1 + 0.1]),
        ...[-x1, x1].flatMap((x) => [-0.33, 0, 0.33].map((z): V3 => [x, up + 0.72, z * d])),
      ],
      0.17,
    );
    // Two cars bumping noses over the way in, and the star of the knock between them.
    m.part('ride_sign', 'sign', (t) => star(t, [0, up + 1.9, -z1], 1.5, 0.2));
    nearer(m, 'ride_sign_shelf', 'trim', (t) => {
      box(t, -3.4, 3.4, up + 1, up + 1.2, -z1 - 0.1, -z1 + 0.3);
      for (const x of [-2.4, 2.4]) box(t, x - 0.12, x + 0.12, up + 0.4, up + 1, -z1, -z1 + 0.2);
    });
    for (const s of [-1, 1])
      m.at({ at: [s * 2.5, up + 1.2, -z1 + 0.1] }, () =>
        nearer(m, 'ride_sign_car', s < 0 ? 'door' : 'frame', (t) => {
          const side: P2[] = [
            [-s * 1.5, 0],
            [-s * 1.45, 0.5],
            [-s * 0.6, 0.75],
            [0, 0.72],
            [s * 0.3, 1.2],
            [s * 0.7, 1.2],
            [s * 0.7, 0],
          ];
          const [f, g] = [-0.16, 0.16].map((z) => side.map(([x, y]): V3 => [x, y, z])) as [V3[], V3[]];
          solid(t, [f, g], [0, 0, -1], [0, 0, 1]);
        }),
      );
    // Five rings of two, every other one the other way round; each car wags as it goes.
    const rings: P2[] = [
      [-0.32, -0.24],
      [0.32, -0.24],
      [0, 0.02],
      [-0.32, 0.26],
      [0.32, 0.26],
    ];
    let k = 0;
    for (const [i, [x, z]] of rings.entries()) {
      const at: V3 = [x * w, 0.38, z * d];
      const way = i % 2 ? -1 : 1;
      m.turn({ at, axis: [0, 1, 0], by: 'power', rate: way * turnsFor(1.85, 2.4, 14) }, () => {
        for (const j of [0, 1]) {
          const a = i * 1.1 + j * Math.PI;
          const [px, , pz] = out(a, 1.85, 0);
          const seat: V3 = [at[0] + px, at[1], at[2] + pz];
          const shirt = SHIRTS[(k + 2) % SHIRTS.length]!;
          const skin = SHIRTS[k % SHIRTS.length]!;
          const driver: Folk | null =
            o.riders && k % 5 !== 4
              ? {
                  at: [0, 0, 0],
                  shirt,
                  hair: HAIR[k % 4],
                  arms: k % 3 ? 'bar' : 'up',
                  skin: k % 3 === 1 ? 'metal' : 'wood',
                }
              : null;
          k++;
          m.turn({ at: seat, axis: [0, 1, 0], by: 'power', rate: 11 + (k % 3) * 2, swing: 0.42 }, () =>
            facing(m, seat, a + (way * Math.PI) / 2, (q) => bumper(q, skin, up - 0.38, driver)),
          );
        }
      });
    }
  },
});

/** A few parts made about the middle, looking to −z, turned any way there is and set down (`Maker.at` knows eighths). */
function facing(m: Maker, at: V3, a: number, make: (m: Maker) => void): void {
  const own: Maker = Object.create(m) as Maker;
  own.part = (name, role, tris) => m.part(name, role, (t) => put(t, at, a, tris));
  own.only = (levels, inside, sure) => m.only(levels, inside, sure);
  make(own);
}

// ---------------------------------------------------------------- the sunflower wheel

export const flower = piece({
  id: 'park_wheel',
  name: 'Sunflower wheel',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Radius', 6, 5, 7),
    n: count('Cabins', 8, 6, 10),
    skin: TWO('sign'),
    leg: pick('Stalk', BRIGHT, 'accent'),
    riders: RIDERS,
  },
  build(o, m) {
    const { r, n } = o;
    const hub = r + 2.5;
    const deep = 1.25;
    m.part('ride_step', 'trim', (t) => box(t, -r * 0.8, r * 0.8, 0, 0.4, -2.7, 2.7, ['y-']));
    // Two stalks each side, and a leaf on each.
    const legs = (t: Tris, k: number) => {
      for (const z of [-1, 1]) {
        for (const x of [-1, 1]) rod(t, [x * r * 0.62, 0.3, z * 2.3], [0, hub, z * 1.75], 0.26, k, 0.2);
      }
      rod(t, [0, hub, -2.05], [0, hub, 2.05], 0.34, 6);
    };
    drawn(
      m,
      'ride_leg',
      o.leg,
      (t) => legs(t, 6),
      (t) => legs(t, 4),
      (t) => legs(t, 3),
    );
    nearer(m, 'ride_leaf', o.leg, (t) => {
      for (const s of [-1, 1])
        outward(t, (q) => {
          const root: V3 = [s * r * 0.4, hub * 0.38, -2.2];
          const ring = (u: number, w: number, y: number): V3[] => [
            [root[0] + s * u, root[1] + y + 0.08, root[2] - w],
            [root[0] + s * u, root[1] + y - 0.04, root[2]],
            [root[0] + s * u, root[1] + y + 0.08, root[2] + w],
            [root[0] + s * u, root[1] + y + 0.14, root[2]],
          ];
          loft(q, [
            [root],
            ring(0.6, 0.42, 0.5),
            ring(1.4, 0.55, 0.85),
            [[root[0] + s * 2.4, root[1] + 0.6, root[2]]],
          ]);
        });
    });
    // The flower that goes round: petals before and behind, two rims, and the cabins between them.
    const goes = {
      at: [0, hub, 0] as V3,
      axis: [0, 0, 1] as V3,
      by: 'power' as const,
      rate: turnsFor(r, 1.1),
    };
    const petals = 12;
    const petal = (t: Tris, i: number, z: number, thick: number) => {
      const a = ((i + 0.5) * TURN) / petals;
      const [c, s] = [cos(a), sin(a)];
      const at = (q: number, w: number, d: number): V3 => [c * q - s * w, hub + s * q + c * w, z + d];
      const w = r * 0.24;
      outward(t, (q) =>
        loft(q, [
          [at(r * 0.3, 0, 0)],
          [at(r * 0.6, -w, 0), at(r * 0.62, 0, -thick), at(r * 0.6, w, 0), at(r * 0.62, 0, thick)],
          [at(r * 0.98, 0, 0)],
        ]),
      );
    };
    m.turn(goes, () => {
      drawn(
        m,
        'ride_petal',
        o.skin,
        (t) => {
          for (const z of [-deep - 0.12, deep + 0.12]) for (let i = 0; i < petals; i++) petal(t, i, z, 0.14);
        },
        undefined,
        (t) => rod(t, [0, hub, -deep], [0, hub, deep], r * 0.9, 8),
      );
      m.part('ride_rim', 'trim', (t) => {
        for (const z of [-deep, deep]) hoop(t, [0, hub], r + 0.14, r - 0.14, z - 0.09, z + 0.09, 16);
      });
      bulbs(
        m,
        Array.from({ length: 16 }, (_, i): V3 => {
          const a = (i * TURN) / 16;
          return [cos(a) * r, hub + sin(a) * r, -deep - 0.2];
        }),
        0.17,
      );
      for (let i = 0; i < n; i++) {
        const a = (i * TURN) / n;
        const [x, y] = [cos(a) * r, hub + sin(a) * r];
        const pot = (['awning', 'door', 'frame', 'accent'] as const)[i % 4]!;
        m.level([x, y, 0], () =>
          m.at({ at: [x, y, 0] }, () => {
            nearer(m, 'gondola_bar', 'trim', (t) => rod(t, [0, 0, -deep], [0, 0, deep], 0.08, 4));
            // A flower pot with a rim.
            m.part('gondola', pot, (t) =>
              lathe(
                t,
                [
                  [0, -2.05],
                  [0.5, -2.05],
                  [0.74, -1.22],
                  [0.9, -1.2],
                  [0.9, -0.95],
                  [0.7, -0.95],
                  [0, -1.25],
                ],
                8,
              ),
            );
            nearer(m, 'gondola_post', 'trim', (t) => {
              for (const z of [-0.76, 0.76]) rod(t, [0, -1, z], [0, 0.05, z], 0.05, 3);
            });
            nearer(m, 'gondola_roof', i % 2 ? 'trim' : o.skin, (t) =>
              lathe(
                t,
                [
                  [0, 0.02],
                  [0.98, 0.02],
                  [0, 0.55],
                ],
                8,
              ),
            );
            if (o.riders && i % 4 !== 3)
              folk(
                m,
                [-1, 1].map((s, j): Folk => ({
                  at: [s * 0.32, -1.3, 0],
                  yaw: i % 2 ? Math.PI : 0,
                  shirt: SHIRTS[(i + j * 2) % SHIRTS.length]!,
                  hair: HAIR[(i + j) % 4],
                  arms: (i + j) % 3 ? 'bar' : 'up',
                  k: 0.8,
                })),
              );
          }),
        );
      }
    });
    // Its face looks at you and smiles, whatever goes round it.
    for (const s of [-1, 1]) {
      const z = s * (deep + 0.42);
      m.part('ride_face', 'metal', (t) =>
        put(t, [0, hub, z], s < 0 ? 0 : Math.PI, (q) => {
          const disc = (R: number, d: number): V3[] =>
            Array.from({ length: 14 }, (_, i): V3 => {
              const a = ((i + 0.5) * TURN) / 14;
              return [cos(a) * R, sin(a) * R, d];
            });
          solid(q, [disc(r * 0.36, 0.34), disc(r * 0.38, 0), disc(r * 0.3, -0.26)], [0, 0, 1], [0, 0, -1]);
        }),
      );
      nearer(m, 'ride_smile', 'trim', (t) =>
        put(t, [0, hub, z], s < 0 ? 0 : Math.PI, (q) => {
          for (const e of [-1, 1]) ball(q, [e * r * 0.12, r * 0.1, -0.28], r * 0.05, 6, r * 0.075);
          const mouth = Array.from({ length: 6 }, (_, i): V3 => {
            const a = Math.PI * (1.12 + (0.76 * i) / 5);
            return [cos(a) * r * 0.2, sin(a) * r * 0.17 + r * 0.02, -0.3];
          });
          for (let i = 0; i < 5; i++) rod(q, mouth[i]!, mouth[i + 1]!, r * 0.022, 4);
        }),
      );
    }
  },
});

// ---------------------------------------------------------------- the wonky house

/** What is made on the flat, about an upright axle, leans with the axle it goes round. */
function onRing(m: Maker, make: () => void): void {
  const from = m.parts.length;
  make();
  for (const p of m.parts.slice(from)) {
    const { at, axis } = p.turn!.on ?? p.turn!;
    const flat = hypot(axis[0], axis[2]);
    const about: V3 = [axis[2] / flat, 0, -axis[0] / flat];
    for (let i = 0; i < p.tris.length; i += 3) {
      const to = turned([p.tris[i]!, p.tris[i + 1]!, p.tris[i + 2]!], at, about, atan2(flat, axis[1]));
      for (let c = 0; c < 3; c++) p.tris[i + c] = to[c]!;
    }
  }
}

/** Two of its legs, across from each other, and a rabbit on either foot. */
function slippers(m: Maker, s: number): void {
  const feet = [-1, 1].map((e): V3 => [e * s * LEG.z, 0, e * LEG.x]);
  nearer(m, 'bed_leg', 'wood', (t) => {
    for (const [x, , z] of feet) rod(t, [x, 0.12, z], [x, 0.5, z], 0.07, 4);
  });
  nearer(m, 'bed_slipper', 'frame', (t) => {
    const foot: P2[] = [
      [0, 0],
      [0.2, 0.02],
      [0.17, 0.2],
      [0, 0.24],
    ];
    for (const [x, , z] of feet) {
      put(t, [x, 0, z - 0.09], 0, (u) => lathe(u, foot, 6));
      for (const e of [-1, 1])
        rod(t, [x + e * 0.07, 0.18, z - 0.05], [x + e * 0.12, 0.44, z + 0.06], 0.045, 3, 0.02);
    }
  });
}

/** The bed in its slippers, as `src/models/park/bed.ts` has it for whoever sits in it, about its middle, looking to −z. */
function walkingBed(m: Maker, riders: boolean): void {
  const { long, wide, top, seat, aside, hips } = BED;
  m.part('bed', 'trim', (t) => box(t, -wide, wide, 0.4, top, -long, long));
  m.part('bed_board', 'wood', (t) => {
    for (const s of [-1, 1]) {
      const end: P2[] = [
        [-wide - 0.06, 0.3],
        [wide + 0.06, 0.3],
        [wide + 0.06, 1.05],
        [wide * 0.6, 1.24],
        [-wide * 0.6, 1.24],
        [-wide - 0.06, 1.05],
      ];
      prismZ(t, end, s * long - 0.07 + s * 0.05, s * long + 0.07 + s * 0.05);
    }
  });
  // The quilt over everybody's legs, a hump for either lot of knees; and its patches.
  const hump: P2[] = [
    [-0.84, top - 0.24],
    [0.84, top - 0.24],
    [0.84, top + 0.1],
    [0.4, top + 0.3],
    [0, top + 0.2],
    [-0.4, top + 0.3],
    [-0.84, top + 0.1],
  ];
  const wall = wide + 0.07;
  m.part('bed_quilt', 'sign', (t) => put(t, [0, 0, 0], Math.PI / 2, (u) => prismZ(u, hump, -wall, wall)));
  const patch =
    (i: number, side: number): Make =>
    (t) => {
      // (On one of the four slopes of it.)
      const [a, b] = [hump[2 + i]!, hump[3 + i]!];
      const at = (u: number, out: number, v: number): V3 => [
        side + v,
        a[1] + (b[1] - a[1]) * u + out,
        -(a[0] + (b[0] - a[0]) * u),
      ];
      const line = (out: number) => [
        at(0.1, out, -0.17),
        at(0.9, out, -0.17),
        at(0.9, out, 0.17),
        at(0.1, out, 0.17),
      ];
      solid(t, [line(0), line(0.03)], [0, -1, 0], [0, 1, 0]);
    };
  for (const [n, role] of (['awning', 'frame', 'trim'] as const).entries())
    nearer(m, 'bed_patch', role, (t) => {
      for (let i = 0; i < 4; i++)
        for (const [j, side] of [-0.6, -0.2, 0.2, 0.6].entries())
          if ((i * 2 + j) % 3 === n) patch(i, side)(t);
    });
  // The arm with the box of the ghost, a lamp under it, and the bobbles of the four cords.
  nearer(m, 'bed_arm', 'sign', (t) => {
    const way: V3[] = [
      [-wide - 0.08, 0.4, 0],
      [-wide - 0.08, 2.05, 0],
      [-wide + 0.3, 2.46, 0],
      [0.05, 2.46, 0],
    ];
    for (let i = 0; i < 3; i++) rod(t, way[i]!, way[i + 1]!, 0.05, 4);
  });
  m.part('bed_box', 'accent', (t) => box(t, -0.22, 0.22, BOX.y - 0.17, BOX.y + 0.36, -0.22, 0.22));
  nearer(m, 'bed_bobble', 'awning', (t) => {
    for (const x of [-1, 1]) for (const z of [-1, 1]) gem(t, [x * CORD.aside, CORD.y, z * CORD.out], 0.09);
  });
  m.part('bed_lamp', 'light', (t) => gem(t, [0, BOX.y - 0.27, 0], 0.12));
  if (!riders) return;
  folk(
    m,
    [-1, 1].flatMap((end) =>
      [-1, 1].map((side, i): Folk => ({
        at: [side * aside, hips - 0.06, end * seat],
        yaw: end < 0 ? Math.PI : 0,
        shirt: SHIRTS[(i + end + 4) % 5]!,
        hair: end * side < 0 ? 'frame' : 'metal',
        arms: end * side < 0 ? 'up' : 'bar',
        k: 0.92,
      })),
    ),
  );
}

export const haunted = piece({
  id: 'park_haunted',
  name: 'Wonky ghost house',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 9, 8, 10),
    walls: pick('Walls', BRIGHT, 'accent'),
    roof: pick('Roof', BRIGHT, 'door'),
    riders: RIDERS,
  },
  build(o, m) {
    const { w } = o;
    const d = 6.6;
    const ring = (x: number, y: number, a: number, b: number, z = 0, tip = 0): V3[] =>
      rect(a, b).map(([p, q]): V3 => [p + x, y + (tip * p) / a, q + z]);
    const stack = (t: Tris, rings: V3[][], open = false) => {
      solid(t, rings, open ? null : [0, -1, 0], [0, 1, 0]);
    };
    m.part('ride_step', 'trim', (t) =>
      box(t, -w / 2 - 0.5, w / 2 + 0.5, 0, 0.35, -d / 2 - 0.5, d / 2 + 0.5, ['y-']),
    );
    // Walls that lean and get wider as they go up, and a hat of a roof that nods to one side.
    m.part('house', o.walls, (t) =>
      stack(t, [
        ring(0, 0.3, w * 0.88, d * 0.92),
        ring(0.35, 3.6, w * 0.96, d),
        ring(-0.1, 6.6, w * 1.08, d * 1.06, 0, 0.5),
      ]),
    );
    m.part('house_roof', o.roof, (t) =>
      stack(t, [
        ring(-0.1, 6.15, w * 1.3, d * 1.34, 0, 0.5),
        ring(-0.1, 6.5, w * 1.32, d * 1.36, 0, 0.5),
        ring(0.35, 8.3, w * 0.66, d * 0.72, 0, 0.7),
        ring(1.15, 10.4, w * 0.27, d * 0.32, 0, 0.8),
        ring(2.5, 11.7, w * 0.05, d * 0.07, 0, 0.3),
      ]),
    );
    nearer(m, 'house_band', 'sign', (t) => {
      const a = [ring(-0.1, 6.08, w * 1.24, d * 1.27, 0, 0.5), ring(-0.1, 6.3, w * 1.36, d * 1.4, 0, 0.5)];
      solid(t, a, [0, -1, 0], [0, 1, 0]);
    });
    // Its face: two round windows that look left and right, sleepy lids, and a grin with two teeth for a door.
    const front = -d * 0.51 - 0.12;
    const eyes: { x: number; y: number; r: number }[] = [
      { x: -2.05, y: 4.65, r: 1.12 },
      { x: 2.15, y: 4.85, r: 0.96 },
    ];
    const disc = (
      t: Tris,
      x: number,
      y: number,
      r: number,
      z0: number,
      z1: number,
      k = 12,
      from = 0,
      to = 1,
    ) => {
      const round = Array.from({ length: k + (to - from < 1 ? 1 : 0) }, (_, i): P2 => {
        const a = (from + ((to - from) * i) / k) * TURN;
        return [x + cos(a) * r, y + sin(a) * r];
      });
      {
        const [f, g] = [z0, z1].map((z) => round.map(([a, b]): V3 => [a, b, z])) as [V3[], V3[]];
        solid(t, [f, g], [0, 0, -1], [0, 0, 1]);
      }
    };
    m.part('eye_rim', 'trim', (t) => {
      for (const e of eyes) disc(t, e.x, e.y, e.r + 0.24, front - 0.1, front + 0.5);
    });
    m.part('eye', 'light', (t) => {
      for (const e of eyes) disc(t, e.x, e.y, e.r, front - 0.2, front - 0.05);
    });
    for (const e of eyes)
      m.turn({ at: [e.x, e.y, front + 1.3], axis: [0, 1, 0], by: 'power', rate: 5, swing: 0.3 }, () =>
        m.part('eye_pupil', 'metal', (t) =>
          disc(t, e.x, e.y - 0.12, e.r * 0.42, front - 0.32, front - 0.16, 8),
        ),
      );
    m.part('eye_lid', o.walls, (t) => {
      for (const [i, e] of eyes.entries())
        disc(t, e.x, e.y + 0.08, e.r + 0.3, front - 0.42, front, 7, i ? 0.06 : 0.02, i ? 0.52 : 0.47);
    });
    nearer(m, 'eye_brow', o.roof, (t) => {
      rod(t, [-3.4, 5.95, front - 0.3], [-1.0, 6.3, front - 0.3], 0.16, 4, 0.1);
      rod(t, [3.4, 6.5, front - 0.3], [1.1, 6.1, front - 0.3], 0.16, 4, 0.1);
    });
    const grin = (x: number, y: number): P2[] => [
      [-x, 0.35],
      [x, 0.35],
      [x * 1.12, y * 0.62],
      [x * 0.86, y * 0.94],
      [0, y * 0.86],
      [-x * 0.86, y * 0.94],
      [-x * 1.12, y * 0.62],
    ];
    m.part('mouth_rim', 'trim', (t) => prismZ(t, grin(1.75, 3.15), front - 0.05, front + 0.7));
    m.part('mouth', 'metal', (t) => prismZ(t, grin(1.5, 2.86), front - 0.14, front));
    nearer(m, 'mouth_tooth', 'trim', (t) => {
      for (const [x, k, lean] of [
        [-0.62, 0.85, 0.06],
        [0.48, 0.62, -0.09],
      ] as const)
        prismZ(
          t,
          [
            [x - 0.3, 2.62],
            [x - 0.26 + lean, 2.62 - k],
            [x + 0.26 + lean, 2.62 - k],
            [x + 0.3, 2.62],
          ],
          front - 0.24,
          front - 0.1,
        );
    });
    // Its tongue is the carpet.
    m.part('mouth_tongue', 'awning', (t) => {
      const line = (z: number, y: number, h: number): V3[] => [
        [h, y - 0.08, z],
        [h, y + 0.02, z],
        [-h, y + 0.02, z],
        [-h, y - 0.08, z],
      ];
      {
        const way = [
          line(front, 0.5, 0.85),
          line(front - 0.8, 0.48, 0.92),
          line(front - 2, 0.12, 1),
          line(front - 3, 0.12, 0.62),
        ];
        solid(t, way, [0, 0, 1], [0, 0, -1]);
      }
    });
    // Side windows, crooked, somebody's candle in each.
    nearer(m, 'house_lobby', 'shop_glass', (t) => {
      for (const s of [-1, 1])
        for (const [z, y] of [
          [-1.5, 3.2],
          [1.5, 3.9],
        ] as const) {
          const x = 0.25 + s * w * 0.48;
          box(t, x - 0.35, x + 0.35, y, y + 1.3, z - 0.45, z + 0.45);
        }
    });

    // The chimney, and who lives in it: a ghost in a bobble hat, who only wants to say hello.
    const pot: V3 = [-2.9, 7.0, 0.7];
    m.part('house_pot', o.walls, (t) =>
      stack(t, [ring(pot[0] + 0.2, 6.6, 1.7, 1.7, pot[2]), ring(pot[0], 9.4, 2.0, 2.0, pot[2])]),
    );
    nearer(m, 'house_pot_rim', 'trim', (t) =>
      box(t, pot[0] - 1.16, pot[0] + 1.16, 9.2, 9.6, pot[2] - 1.16, pot[2] + 1.16),
    );
    m.bob(1.0, 5, 'power', () => {
      const [x, y, z] = [pot[0], 9.9, pot[2]];
      m.part('ghost', 'trim', (t) => {
        lathe(
          t,
          [
            [0, y - 1.5],
            [0.78, y - 1.5],
            [0.74, y + 0.5],
            [0.5, y + 1.0],
            [0, y + 1.18],
          ],
          8,
          x,
          z,
        );
        for (const s of [-1, 1])
          rod(t, [x + s * 0.6, y + 0.25, z - 0.1], [x + s * 1.25, y + 0.85, z - 0.35], 0.2, 5, 0.13);
      });
      nearer(m, 'ghost_eye', 'metal', (t) => {
        for (const s of [-1, 1]) ball(t, [x + s * 0.24, y + 0.56, z - 0.62], 0.12, 5, 0.18);
        ball(t, [x, y + 0.2, z - 0.7], 0.13, 5, 0.17);
      });
      m.part('ghost_hat', 'awning', (t) =>
        lathe(
          t,
          [
            [0, y + 0.86],
            [0.62, y + 0.86],
            [0.62, y + 1.06],
            [0.46, y + 1.42],
            [0, y + 1.6],
          ],
          8,
          x,
          z,
        ),
      );
      nearer(m, 'ghost_hat_ball', 'trim', (t) => ball(t, [x, y + 1.72, z], 0.24, 6));
    });
    // Two bats round the tip of the roof.
    m.turn({ at: [1.4, 0, 0], axis: [0, 1, 0], by: 'power', rate: 7 }, () => {
      for (const s of [-1, 1])
        m.bob(s * 0.35, 13, 'power', () =>
          nearer(m, 'bat', 'metal', (t) => {
            const [x, y] = [1.4 + s * 3.1, 10.9];
            ball(t, [x, y, 0], 0.24, 5);
            for (const k of [-1, 1])
              outward(t, (q) =>
                loft(q, [
                  [
                    [x, y - 0.04, k * 0.12 - 0.22],
                    [x, y + 0.08, k * 0.12],
                    [x, y - 0.04, k * 0.12 + 0.22],
                  ],
                  [
                    [x + 0.2, y + 0.24, k * 0.55],
                    [x + 0.0, y + 0.36, k * 0.55],
                    [x - 0.34, y + 0.24, k * 0.55],
                  ],
                  [[x - 0.1, y + 0.1, k * 1.05]],
                ]),
              );
          }),
        );
    });
    // The bed that walks people through it: in at the mouth, out at the cat flap, whether anybody rides or not.
    const flap = BED_FLAP;
    nearer(m, 'flap_frame', 'trim', (t) => {
      const [x, half, top] = [flap.x, flap.wide / 2, flap.y + flap.high];
      for (const s of [-1, 1])
        box(t, x - 0.08, x + 0.6, flap.y, top, s * (half + 0.06) - 0.08, s * (half + 0.06) + 0.08);
      box(t, x - 0.08, x + 0.6, top, top + 0.18, -half - 0.14, half + 0.14);
    });
    nearer(m, 'flap_ear', 'sign', (t) => {
      const y = flap.y + flap.high + 0.18;
      for (const s of [-1, 1]) {
        const ear = (x: number): V3[] => [
          [x, y, s],
          [x, y, s * 0.4],
          [x, y + 0.55, s * 0.86],
        ];
        solid(t, [ear(flap.x), ear(flap.x + 0.1)], [-1, 0, 0], [1, 0, 0]);
      }
    });
    m.part('flap_hole', 'metal', (t) =>
      box(t, flap.x - 0.02, flap.x + 0.6, flap.y, flap.y + flap.high, -flap.wide / 2, flap.wide / 2, ['y-']),
    );
    // (The flap itself hangs in the draught.)
    const hinge: V3 = [flap.x - 0.05, flap.y + flap.high, 0];
    m.turn({ at: hinge, axis: [0, 0, 1], by: 'power', rate: 13, swing: 0.1 }, () => {
      const [out, half] = [hinge[0] - 0.05, flap.wide / 2 - 0.06];
      nearer(m, 'flap', 'sign', (t) => box(t, out, out + 0.08, flap.y + 0.06, hinge[1], -half, half));
      // A cat's face on it, its eyes shut.
      nearer(m, 'flap_face', 'metal', (t) => {
        const at = (y: number, z: number): V3 => [out, flap.y + flap.high / 2 + y, z];
        for (const s of [-1, 1]) {
          rod(t, at(0.26, s * 0.55), at(0.4, s * 0.38), 0.05, 3);
          rod(t, at(0.4, s * 0.38), at(0.26, s * 0.21), 0.05, 3);
        }
        gem(t, at(0.02, 0), 0.1);
      });
    });
    const { x, z, r: q, up, lean } = BED_RING;
    m.turn({ at: [x, up, z], axis: [-lean, 1, -lean], by: 'power', rate: -BED_PACE }, () =>
      onRing(m, () => {
        const here = (make: (k: Maker) => void) => facing(m, [x, up, z - q], -Math.PI / 2, make);
        here((k) => walkingBed(k, o.riders));
        // (Two and two they go up and down, across from each other: `facing` knows no turns.)
        for (const s of [-1, 1]) m.bob(s * 0.08, 30, 'power', () => here((k) => slippers(k, s)));
      }),
    );
    bulbs(
      m,
      Array.from({ length: 9 }, (_, i): V3 => [
        -w * 0.62 + (i * w * 1.24) / 8,
        6.0 + (0.5 * (i - 4)) / 8,
        -d * 0.7 - 0.1,
      ]),
      0.16,
    );
  },
});

// ---------------------------------------------------------------- stalls

export const stall = piece({
  id: 'park_stall',
  name: 'Stall',
  shelf: 'garden',
  sits: 'ground',
  params: {
    sells: pick('What it sells', ['popcorn', 'ice cream', 'balloons'] as const, 'popcorn'),
    skin: TWO('awning'),
    second: SECOND('trim'),
    seller: yes('Someone behind the counter', true),
  },
  build(o, m) {
    const [w, d, up] = [2.9, 2.4, 2.5];
    // Counter all round, a post at each corner, and a tent for a roof.
    m.part('stall', o.skin, (t) => box(t, -w / 2, w / 2, 0, 1.05, -d / 2, d / 2, ['y-']));
    m.part('stall_top', 'wood', (t) =>
      box(t, -w / 2 - 0.15, w / 2 + 0.15, 1.05, 1.2, -d / 2 - 0.15, d / 2 + 0.15),
    );
    nearer(m, 'stall_board', o.second, (t) => {
      for (const x of [-1, 0, 1])
        box(t, x * 0.98 - 0.22, x * 0.98 + 0.22, 0.1, 0.95, -d / 2 - 0.05, -d / 2 + 0.05);
    });
    m.part('stall_post', o.second, (t) => {
      for (const x of [-1, 1])
        for (const z of [-1, 1]) {
          const [a, b] = [x * (w / 2 - 0.1), z * (d / 2 - 0.1)];
          box(t, a - 0.07, a + 0.07, 1.15, up, b - 0.07, b + 0.07, ['y-']);
        }
    });
    striped(
      m,
      'stall_roof',
      [o.skin, o.second],
      [
        [w * 0.62, up - 0.1],
        [w * 0.6, up + 0.12],
        [w * 0.22, up + 0.95],
        [0, up + 1.0],
      ],
      12,
    );
    m.part('stall_roof_under', o.second, (t) =>
      lathe(
        t,
        [
          [0, up - 0.1],
          [w * 0.62, up - 0.1],
        ],
        12,
      ),
    );
    bulbs(
      m,
      Array.from({ length: 12 }, (_, i) => out(((i + 0.5) * TURN) / 12, w * 0.655, up - 0.02)),
      0.11,
    );
    if (o.seller)
      folk(m, [
        {
          at: [0.35, 0.5, 0.2],
          shirt: o.skin === 'door' ? 'sign' : 'door',
          hair: 'metal',
          stand: true,
          arms: 'bar',
        },
      ]);
    const y = up + 0.9;
    if (o.sells === 'popcorn') {
      // A tub as tall as the stall, too full.
      const tub: P2[] = [
        [0.72, y],
        [1.12, y + 1.9],
      ];
      striped(m, 'topper', ['awning', 'trim'], tub, 10);
      m.part('topper_in', 'trim', (t) =>
        lathe(
          t,
          [
            [1.12, y + 1.9],
            [0, y + 1.9],
          ],
          10,
        ),
      );
      const heap: V3[] = [
        [0, y + 2.35, 0],
        ...Array.from({ length: 6 }, (_, i) => out((i * TURN) / 6, 0.74, y + 1.98)),
        ...Array.from({ length: 3 }, (_, i) => out((i * TURN) / 3 + 0.5, 0.42, y + 2.62)),
      ];
      drawn(
        m,
        'topper_corn',
        'trim',
        (t) => heap.forEach((p, i) => i % 3 !== 2 && ball(t, p, 0.44, 6)),
        (t) => ball(t, [0, y + 2.1, 0], 1.12, 6, 0.8),
      );
      drawn(
        m,
        'topper_butter',
        'sign',
        (t) => heap.forEach((p, i) => i % 3 === 2 && ball(t, p, 0.44, 6)),
        undefined,
        null,
      );
      // One that got away.
      m.bob(0.5, 9, 'power', () =>
        nearer(m, 'topper_hop', 'sign', (t) => ball(t, [0.9, y + 3.2, -0.5], 0.3, 6)),
      );
    } else if (o.sells === 'ice cream') {
      m.part('topper_cone', 'wood', (t) =>
        lathe(
          t,
          [
            [0, y - 0.1],
            [0.16, y - 0.1],
            [0.98, y + 2.1],
            [0, y + 2.1],
          ],
          10,
        ),
      );
      nearer(m, 'topper_waffle', 'metal', (t) => {
        for (let i = 0; i < 8; i++) {
          const a = (i * TURN) / 8;
          rod(t, out(a, 0.24, y + 0.1), out(a + 0.7, 0.93, y + 1.9), 0.035, 3);
          rod(t, out(a, 0.24, y + 0.1), out(a - 0.7, 0.93, y + 1.9), 0.035, 3);
        }
      });
      const scoop = (t: Tris, x: number, h: number, r: number) =>
        lathe(
          t,
          [
            [0, h - r * 0.4],
            [r * 1.12, h - r * 0.4],
            [r * 1.12, h - r * 0.1],
            [r * 0.98, h + r * 0.25],
            [r * 0.62, h + r * 0.78],
            [0, h + r],
          ],
          10,
          x,
        );
      m.part('topper_scoop', 'frame', (t) => scoop(t, 0, y + 2.4, 1.02));
      m.part('topper_scoop_two', 'trim', (t) => scoop(t, 0.12, y + 3.45, 0.82));
      nearer(m, 'topper_cherry', 'awning', (t) => ball(t, [0.12, y + 4.42, 0], 0.27, 7));
      nearer(m, 'topper_flake', 'metal', (t) =>
        rod(t, [-0.35, y + 3.7, -0.2], [-1.05, y + 5.0, -0.4], 0.16, 5),
      );
    } else {
      // Balloons, straining at their strings.
      const bunch: { at: V3; paint: Role; r: number }[] = [
        { at: [0, y + 3.6, 0], paint: 'awning', r: 0.62 },
        { at: [1.0, y + 2.9, -0.3], paint: 'sign', r: 0.58 },
        { at: [-1.0, y + 2.8, -0.35], paint: 'door', r: 0.6 },
        { at: [0.35, y + 2.6, -0.95], paint: 'frame', r: 0.56 },
        { at: [-0.35, y + 2.5, 0.95], paint: 'accent', r: 0.56 },
        { at: [0.7, y + 3.75, 0.75], paint: 'door', r: 0.5 },
        { at: [-0.75, y + 3.85, -0.6], paint: 'sign', r: 0.5 },
      ];
      for (const s of [1, -1])
        m.bob(s * 0.12, 7, 'wind', () => {
          bunch.forEach((b, i) => {
            if (i % 2 === (s > 0 ? 0 : 1))
              m.part('topper_balloon', b.paint, (t) =>
                lathe(
                  t,
                  [
                    [0, b.at[1] - b.r * 1.25],
                    [b.r * 0.62, b.at[1] - b.r * 0.72],
                    [b.r, b.at[1] + b.r * 0.1],
                    [b.r * 0.7, b.at[1] + b.r * 0.8],
                    [0, b.at[1] + b.r * 1.08],
                  ],
                  8,
                  b.at[0],
                  b.at[2],
                ),
              );
          });
          nearer(m, 'topper_string', 'metal', (t) => {
            bunch.forEach((b, i) => {
              if (i % 2 === (s > 0 ? 0 : 1)) rod(t, [0, y, 0], add(b.at, [0, -b.r * 1.2, 0]), 0.025, 3);
            });
          });
        });
    }
  },
});

// ---------------------------------------------------------------- the way in, and where people wait

export const gate = piece({
  id: 'park_gate',
  name: 'Park gate',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 15, 12, 18),
    skin: TWO('awning'),
    second: SECOND('trim'),
    hat: pick('Hats', BRIGHT, 'door'),
    riders: RIDERS,
  },
  build(o, m) {
    const x = o.w / 2 - 1.7;
    const h = 5.6;
    for (const s of [-1, 1])
      m.at({ at: [s * x, 0, 0] }, () => {
        striped(
          m,
          'gate',
          [o.skin, o.second],
          [
            [1.35, 0],
            [1.2, h],
          ],
          10,
        );
        m.part('gate_band', 'sign', (t) =>
          lathe(
            t,
            [
              [0, h - 0.1],
              [1.55, h - 0.1],
              [1.55, h + 0.3],
              [0, h + 0.3],
            ],
            10,
          ),
        );
        m.part('gate_hat', o.hat, (t) =>
          lathe(
            t,
            [
              [0, h + 0.28],
              [1.75, h + 0.28],
              [0.75, h + 1.7],
              [0, h + 3.4],
            ],
            10,
          ),
        );
        pennant(m, [0, h + 3.2, 0], 1.2, 1.5, s < 0 ? 'sign' : 'frame', 'trim');
        // A window to buy a ticket at, and somebody in it.
        nearer(m, 'gate_shop_window', 'shop_glass', (t) =>
          box(t, -0.62, 0.62, 1.25, 2.5, -1.42, -1.0, ['z+']),
        );
        nearer(m, 'gate_sill', 'sign', (t) => {
          box(t, -0.8, 0.8, 1.05, 1.25, -1.62, -1.0);
          box(t, -0.8, 0.8, 2.5, 2.68, -1.56, -1.0);
        });
      });
    // The arch: a smile the wrong way up, with a star at the top of it.
    const arc = (r: number, u: number): P2 => {
      const a = Math.PI * u;
      return [cos(a) * (x - 0.6 + r), 4.3 + sin(a) * (1.9 + r)];
    };
    const band = (parts: number) => (t: Tris) => {
      const rings = Array.from({ length: parts + 1 }, (_, i): V3[] => {
        const [a, b] = [arc(0, i / parts), arc(1.05, i / parts)];
        return [
          [a[0], a[1], -0.25],
          [b[0], b[1], -0.25],
          [b[0], b[1], 0.25],
          [a[0], a[1], 0.25],
        ];
      });
      solid(t, rings, [0, -1, 0], [0, -1, 0]);
    };
    drawn(m, 'gate_arch', o.hat, band(16), band(8), band(4));
    nearer(m, 'gate_arch_edge', 'sign', (t) => {
      for (const r of [0, 1.05])
        for (let i = 0; i < 16; i++) {
          const [a, b] = [arc(r, i / 16), arc(r, (i + 1) / 16)];
          rod(t, [a[0], a[1], -0.28], [b[0], b[1], -0.28], 0.08, 4);
        }
    });
    bulbs(
      m,
      Array.from({ length: 13 }, (_, i): V3 => {
        const [a, b] = arc(0.52, (i + 0.5) / 13);
        return [a, b, -0.34];
      }).filter((_, i) => i !== 6),
      0.17,
    );
    m.part('gate_star', 'sign', (t) => star(t, [0, 7.1, -0.3], 1.35, 0.24));
    // Turnstiles between the towers, that turn as people come in.
    const lanes = [-0.6, -0.2, 0.2, 0.6].map((k) => k * (x - 1.4));
    m.part('gate_post', o.second, (t) => {
      for (const k of lanes) box(t, k - 0.16, k + 0.16, 0, 1.05, -0.45, 0.45, ['y-']);
    });
    for (const k of lanes)
      m.turn({ at: [k + 0.3, 0, 0], axis: [0, 1, 0], by: 'power', rate: 6 }, () =>
        nearer(m, 'gate_arm', 'sign', (t) => {
          rod(t, [k + 0.3, 0.5, 0], [k + 0.3, 1.1, 0], 0.07, 4);
          for (let i = 0; i < 3; i++) {
            const [a, , b] = out((i * TURN) / 3, 0.62, 0);
            rod(t, [k + 0.3, 0.95, 0], [k + 0.3 + a, 0.95, b], 0.045, 3);
          }
        }),
      );
    // Low fences out to the edge, with a point on every pale.
    nearer(m, 'gate_fence', o.second, (t) => {
      for (const s of [-1, 1])
        box(
          t,
          Math.min(s * (x + 1.3), (s * o.w) / 2),
          Math.max(s * (x + 1.3), (s * o.w) / 2),
          0,
          1,
          -0.1,
          0.1,
          ['y-'],
        );
    });
    if (o.riders)
      folk(m, [
        {
          at: [lanes[0]! + 0.75, 0, -1.5],
          yaw: Math.PI,
          shirt: 'sign',
          hair: 'metal',
          stand: true,
          arms: 'down',
        },
        {
          at: [lanes[2]! + 0.7, 0, -1.9],
          yaw: Math.PI,
          shirt: 'frame',
          hair: 'awning',
          stand: true,
          arms: 'up',
        },
        {
          at: [lanes[2]! + 0.9, 0, 1.4],
          yaw: Math.PI,
          shirt: 'accent',
          hair: 'sign',
          stand: true,
          arms: 'up',
          k: 0.75,
        },
      ]);
  },
});

export const bench = piece({
  id: 'park_bench',
  name: 'Park bench',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 2.2, 1.5, 3),
    skin: TWO('door'),
    riders: RIDERS,
  },
  build(o, m) {
    const x = o.w / 2;
    // (There from afar too, or people would sit on air.)
    const seat = (t: Tris) => {
      box(t, -x, x, 0.42, 0.56, -0.32, 0.24);
      box(t, -x, x, 0.72, 1.14, 0.24, 0.36);
    };
    drawn(m, 'bench', o.skin, seat, seat, null);
    nearer(m, 'bench_leg', 'sign', (t) => {
      for (const s of [-1, 1]) {
        plank(t, s * (x - 0.22), 0.09, [
          [-0.34, 0],
          [-0.24, 0.7],
          [-0.32, 0.72],
          [-0.42, 0],
        ]);
        box(t, s * (x - 0.22) - 0.05, s * (x - 0.22) + 0.05, 0, 1.0, 0.2, 0.34, ['y-']);
        ball(t, [s * (x - 0.22), 1.24, 0.3], 0.12, 5);
      }
    });
    if (o.riders)
      folk(m, [
        { at: [-x * 0.45, 0.56, 0], shirt: 'awning', hair: 'metal', arms: 'down' },
        { at: [x * 0.4, 0.56, 0], shirt: 'sign', hair: 'awning', arms: 'bar', k: 0.8 },
      ]);
  },
});

/** An outline [z, y] about a place along x, `half` thick to each side. */
function plank(t: Tris, x: number, half: number, line: readonly P2[]): void {
  {
    const [a, b] = [x - half, x + half].map((k) => line.map(([z, y]): V3 => [k, y, z])) as [V3[], V3[]];
    solid(t, [a, b], [-1, 0, 0], [1, 0, 0]);
  }
}

export const queue = piece({
  id: 'park_queue',
  name: 'Queue rails',
  shelf: 'garden',
  sits: 'ground',
  params: {
    l: size('Length', 8, 4, 16, 1),
    lanes: count('Lanes', 2, 1, 4),
    skin: TWO('sign'),
    people: count('People waiting', 8, 0, 24),
  },
  build(o, m) {
    const { l, lanes } = o;
    const wide = 1.3;
    const z = (i: number) => (i - lanes / 2) * wide;
    const each = Math.max(1, Math.round(l / 2));
    // A rope from post to post, open at one end or the other, so that it winds.
    drawn(
      m,
      'queue',
      o.skin,
      (t) => {
        for (let i = 0; i <= lanes; i++) {
          const [a, b] = [
            i && i < lanes && i % 2 ? -l / 2 + 1.3 : -l / 2,
            i && i < lanes && !(i % 2) ? l / 2 - 1.3 : l / 2,
          ];
          for (let k = 0; k <= each; k++) {
            const x = a + ((b - a) * k) / each;
            box(t, x - 0.055, x + 0.055, 0, 0.98, z(i) - 0.055, z(i) + 0.055, ['y-']);
            if (k < each) box(t, x, x + (b - a) / each, 0.82, 0.93, z(i) - 0.035, z(i) + 0.035, ['x-', 'x+']);
          }
        }
      },
      (t) => {
        for (let i = 0; i <= lanes; i++) box(t, -l / 2, l / 2, 0.55, 0.95, z(i) - 0.04, z(i) + 0.04);
      },
      null,
    );
    nearer(m, 'queue_knob', 'awning', (t) => {
      for (let i = 0; i <= lanes; i++) for (const s of [-1, 1]) ball(t, [(s * l) / 2, 1.08, z(i)], 0.13, 5);
    });
    // Whoever is first is nearly there; they fill up from the end the ride is at.
    const room = lanes * l;
    folk(
      m,
      Array.from({ length: Math.min(o.people, Math.floor(room / 0.95)) }, (_, i): Folk => {
        const at = 0.5 + i * 0.95 + (i % 3) * 0.12;
        const lane = Math.min(lanes - 1, Math.floor(at / l));
        const on = at - lane * l;
        const back = lane % 2 === 1;
        return {
          at: [back ? -l / 2 + on : l / 2 - on, 0, z(lane) + wide / 2 + (((i * 7) % 5) - 2) * 0.07],
          yaw: back ? Math.PI / 2 : -Math.PI / 2,
          shirt: SHIRTS[(i * 2) % SHIRTS.length]!,
          hair: HAIR[(i * 3) % 4],
          stand: true,
          arms: i === 0 || i % 7 === 5 ? 'up' : 'down',
          k: i % 4 === 2 ? 0.72 : 0.95,
        };
      }),
    );
  },
});

export const lamp = piece({
  id: 'park_lamp',
  name: 'Park lamp',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 3.6, 2.5, 5),
    skin: TWO('door'),
  },
  build(o, m) {
    const { h } = o;
    m.part('lamp_post', o.skin, (t) => {
      lathe(
        t,
        [
          [0, 0],
          [0.32, 0],
          [0.16, 0.5],
          [0.09, h],
          [0, h],
        ],
        6,
      );
    });
    nearer(m, 'lamp_arm', o.skin, (t) => rod(t, [-0.62, h - 0.1, 0], [0.62, h - 0.1, 0], 0.07, 4));
    const lamps = (n: number, less: number) => (t: Tris) => {
      ball(t, [0, h + 0.36, 0], 0.34, n);
      for (const s of [-1, 1]) ball(t, [s * 0.62, h + 0.2, 0], 0.24, less);
    };
    drawn(m, 'lamp', 'light', lamps(8, 6), lamps(5, 4), null);
    // Bunting off the arms, so that a row of them joins hands.
    nearer(m, 'lamp_flag', 'awning', (t) => {
      for (const s of [-1, 1])
        flag(t, [
          [s * 0.62, h - 0.2, 0],
          [s * 0.28, h - 0.2, 0],
          [s * 0.45, h - 0.75, 0],
        ]);
    });
  },
});

/** A little three-cornered flag, thin, hanging in the plane that faces the road. */
function flag(t: Tris, line: readonly V3[]): void {
  {
    const [a, b] = [-0.03, 0.03].map((z) => line.map(([x, y]): V3 => [x, y, z])) as [V3[], V3[]];
    solid(t, [a, b], [0, 0, -1], [0, 0, 1]);
  }
}
