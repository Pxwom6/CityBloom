import { atan2, cos, sin } from '../maths';
import type { Colour } from '../kit/colours';
import { nearer } from '../kit/drawing';
import { box, quad, tri, type Tris, type V3 } from '../kit/geometry';
import { ball, gem, rod, solid, TURN } from '../kit/parkToys';
import { Maker } from '../kit/piece';
import type { Role } from '../roles';
import { FAIR } from './colours';
import { aloft, coloured, type Coloured } from './train';

/**
 * The carousel's gallopers as somebody sits on one (docs/plans/theme-park.md, "The carousel"). The city's own
 * (`park_carousel`) are a horse's outline; these have faces, and are made in pieces, for their necks to grow and their
 * mouths to open. In metres from the middle of its barrel, its nose at +x.
 */

/** Where its neck begins, its jaw hangs (from its head's own middle), and its ears stand. */
export const ROOT = { x: 0.4, y: 0.14 } as const;
export const JAW = { x: 0.12, y: -0.1 } as const;
export const EARS = { x: -0.05, y: 0.16 } as const;
/** How far its nose is before the middle of its head. */
export const NOSE = 0.63;
/** From the tip of the stick to the middle of the carrot (m down). */
export const HANGS = 0.5;

const wears = (saddle: Role, mane: Role): Partial<Record<Role, Colour>> => ({
  ...FAIR,
  // (A colour of its own each: roles are all there is to a part.)
  wall: FAIR[saddle]!,
  wall_alt: FAIR[mane]!,
  metal: 'soot',
});
const SADDLE: Role = 'wall';
const MANE: Role = 'wall_alt';

/** A thick line along +x: so far on, how high its middle, how thick upright and across. */
type Slice = readonly [x: number, y: number, tall: number, wide: number];
function tube(t: Tris, slices: readonly Slice[], n: number): void {
  const rings = slices.map(([x, y, a, b]) =>
    Array.from({ length: n }, (_, i): V3 => {
      const q = ((i + 0.5) * TURN) / n;
      return [x, y + cos(q) * a, sin(q) * b];
    }),
  );
  solid(t, rings, [-1, 0, 0], [1, 0, 0]);
}

// Its outline, piece by piece.
// prettier-ignore
const LINES = {
  barrel: [[-0.76, 0.13, 0.12, 0.1], [-0.68, 0.11, 0.25, 0.2], [-0.44, 0.05, 0.34, 0.28], [-0.1, -0.02, 0.32, 0.27], [0.2, -0.01, 0.34, 0.28], [0.42, 0.06, 0.31, 0.24], [0.54, 0.1, 0.2, 0.16]],
  cloth: [[-0.27, 0.02, 0.33, 0.285], [-0.24, 0.015, 0.36, 0.305], [0.24, 0.005, 0.365, 0.305], [0.27, 0, 0.34, 0.285]],
  strap: [[0.4, 0.05, 0.325, 0.255], [0.45, 0.06, 0.315, 0.245]],
  seat: [[-0.24, 0.36, 0.14, 0.13], [-0.2, 0.46, 0.13, 0.16], [-0.14, 0.38, 0.06, 0.17], [0.1, 0.36, 0.05, 0.16], [0.22, 0.39, 0.06, 0.11], [0.27, 0.44, 0.05, 0.05]],
  neck: [[-0.1, -0.02, 0.2, 0.15], [0.3, 0, 0.175, 0.13], [0.7, 0, 0.145, 0.115], [1.04, 0, 0.13, 0.105]],
  head: [[-0.18, 0.02, 0.1, 0.09], [-0.1, 0.03, 0.17, 0.14], [0.06, 0.03, 0.18, 0.15], [0.24, -0.01, 0.13, 0.115], [0.4, -0.04, 0.095, 0.105]],
  muzzle: [[0.39, -0.035, 0.1, 0.11], [0.5, -0.045, 0.1, 0.118], [0.59, -0.055, 0.075, 0.09], [NOSE, -0.06, 0.03, 0.04]],
  noseband: [[0.34, -0.035, 0.112, 0.118], [0.38, -0.04, 0.108, 0.118]],
  browband: [[-0.07, 0.03, 0.187, 0.158], [-0.03, 0.03, 0.19, 0.16]],
  jaw: [[-0.03, -0.02, 0.045, 0.07], [0.12, -0.04, 0.042, 0.08], [0.3, -0.045, 0.035, 0.08]],
  lip: [[0.29, -0.043, 0.04, 0.084], [0.4, -0.045, 0.04, 0.084], [0.45, -0.045, 0.02, 0.05]],
  tongue: [[0.05, 0, 0.016, 0.045], [0.38, 0.004, 0.018, 0.05], [0.5, -0.012, 0.012, 0.035]],
} satisfies Record<string, readonly Slice[]>;
/** Of its legs: z; where the knee is and where the hoof begins [x, y]. Flat out, as gallopers are. */
const LEGS: readonly (readonly [number, readonly [number, number], readonly [number, number]])[] = [
  [0.15, [0.68, -0.32], [0.56, -0.62]],
  [-0.15, [0.56, -0.44], [0.74, -0.68]],
  [0.15, [-0.62, -0.42], [-0.86, -0.62]],
  [-0.15, [-0.44, -0.46], [-0.58, -0.72]],
];
/** Its tail: so far back, so high, so thick. */
const TAIL = [
  [-0.72, 0.24, 0.06],
  [-0.92, 0.36, 0.1],
  [-1.08, 0.2, 0.12],
  [-1.1, -0.08, 0.1],
  [-1.2, -0.34, 0.03],
] as const;

/** So many sides, by whether somebody sees it from its own back or the next one (`fine`), or from across the floor. */
const sidesOf = (fine: boolean) => (fine ? 10 : 7);

/** Its barrel, legs, tail and saddle. */
export function bodyShape(saddle: Role, mane: Role, fine = true): Coloured {
  const m = new Maker(true);
  const n = sidesOf(fine);
  m.part('horse', 'trim', (t) => {
    tube(t, LINES.barrel, n);
    for (const [z, [kx, ky], [hx, hy]] of LEGS) {
      rod(t, [kx > 0 ? 0.36 : -0.5, -0.12, z], [kx, ky, z], 0.115, n - 4, 0.08);
      rod(t, [kx, ky, z], [hx, hy, z], 0.075, n - 4, 0.062);
      if (fine) ball(t, [kx, ky, z], 0.082, 6);
    }
  });
  nearer(m, 'horse_hoof', 'metal', (t) => {
    for (const [z, [kx, ky], [hx, hy]] of LEGS) {
      const l = Math.sqrt((hx - kx) ** 2 + (hy - ky) ** 2) / 0.13;
      rod(t, [hx, hy, z], [hx + (hx - kx) / l, hy + (hy - ky) / l, z], 0.07, n - 3, 0.1);
    }
  });
  nearer(m, 'horse_tail', MANE, (t) => {
    TAIL.slice(1).forEach(([x, y, r], i) => {
      const [x0, y0, r0] = TAIL[i]!;
      rod(t, [x0, y0, 0], [x, y, 0], r0, fine ? 7 : 4, r);
    });
  });
  m.part('horse_cloth', SADDLE, (t) => {
    tube(t, LINES.cloth, n);
    // (And the strap across its chest.)
    tube(t, LINES.strap, n);
  });
  nearer(m, 'horse_seat', 'sign', (t) => {
    tube(t, LINES.seat, n - 2);
    // A row of studs along the hem of its cloth.
    for (const s of fine ? [-1, 1] : [])
      for (let i = 0; i < 5; i++) gem(t, [-0.2 + i * 0.1, -0.02, s * 0.305], 0.026);
  });
  return coloured(aloft(m), wears(saddle, mane));
}

/** Its neck, one metre long from its root on along +x: as long as it is made, it is stretched to. */
export function neckShape(saddle: Role, mane: Role, fine = true): Coloured {
  const m = new Maker(true);
  m.part('horse_neck', 'trim', (t) => tube(t, LINES.neck, sidesOf(fine)));
  nearer(m, 'horse_mane', MANE, (t) => {
    for (let i = 0; i < 6; i++) {
      const [x, y] = [0.08 + i * 0.18, 0.15 - i * 0.008];
      const row = (back: number, on: number, up: number, half: number): V3[] => [
        [x - back, y + up, -half],
        [x + on, y + up + 0.02, -half],
        [x + on, y + up + 0.02, half],
        [x - back, y + up, half],
      ];
      solid(t, [row(0.1, 0.1, -0.07, 0.045), row(0.1, 0.02, 0.07, 0.03)], [0, -1, 0], [0, 1, 0]);
    }
  });
  return coloured(aloft(m), wears(saddle, mane));
}

/** Its head, about where its neck ends: big eyes, pink cheeks, and rather a lot of teeth. */
export function headShape(saddle: Role, mane: Role, fine = true): Coloured {
  const m = new Maker(true);
  const n = sidesOf(fine);
  m.part('horse_head', 'trim', (t) => tube(t, LINES.head, n));
  nearer(m, 'horse_muzzle', 'frame', (t) => tube(t, LINES.muzzle, n));
  nearer(m, 'horse_dark', 'metal', (t) => {
    for (const s of [-1, 1]) {
      ball(t, [0.1, 0.08, s * 0.125], 0.062, n, 0.078);
      if (fine) ball(t, [0.575, -0.02, s * 0.05], 0.02, 6, 0.024);
    }
    // (And the inside of its mouth.)
    box(t, 0.14, 0.52, -0.135, -0.1, -0.08, 0.08);
  });
  nearer(m, 'horse_white', 'trim', (t) => {
    if (fine) for (const s of [-1, 1]) ball(t, [0.135, 0.12, s * 0.172], 0.021, 6);
    // Its teeth, two of them larger than the rest.
    box(t, 0.5, 0.535, -0.185, -0.11, -0.055, -0.004);
    box(t, 0.5, 0.535, -0.185, -0.11, 0.004, 0.055);
  });
  nearer(m, 'horse_cheek', 'awning', (t) => {
    for (const s of [-1, 1]) ball(t, [0.2, -0.045, s * 0.1], 0.035, n - 2);
  });
  nearer(m, 'horse_bridle', SADDLE, (t) => {
    tube(t, LINES.noseband, n);
    tube(t, LINES.browband, n);
  });
  nearer(m, 'horse_fringe', MANE, (t) => {
    // (A quiff.)
    rod(t, [-0.14, 0.15, 0], [0.02, 0.225, 0], 0.045, n - 2, 0.05);
    rod(t, [0.02, 0.225, 0], [0.15, 0.24, 0.012], 0.05, n - 2, 0.036);
    rod(t, [0.15, 0.24, 0.012], [0.235, 0.185, 0.03], 0.036, n - 2, 0.008);
  });
  if (fine) nearer(m, 'horse_jewel', 'sign', (t) => gem(t, [0.17, 0.175, 0], 0.036));
  return coloured(aloft(m), wears(saddle, mane));
}

/** Its jaw, from its hinge: the lower lip, and the tongue. */
export function jawShape(fine = true): Coloured {
  const m = new Maker(true);
  const n = sidesOf(fine) - 2;
  m.part('horse_jaw', 'trim', (t) => tube(t, LINES.jaw, n));
  nearer(m, 'horse_lip', 'frame', (t) => tube(t, LINES.lip, n));
  if (fine) nearer(m, 'horse_tongue', 'awning', (t) => tube(t, LINES.tongue, n));
  return coloured(aloft(m), wears('trim', 'trim'));
}

/** Its ears, about their own roots: forward as long as all is well, and flat back when it is up to something. */
export function earsShape(fine = true): Coloured {
  const m = new Maker(true);
  const n = sidesOf(fine) - 2;
  for (const s of [-1, 1]) {
    m.part('horse_ear', 'trim', (t) =>
      rod(t, [0, -0.03, s * 0.075], [0.02, 0.175, s * 0.118], 0.052, n, 0.012),
    );
    nearer(m, 'horse_ear_in', 'frame', (t) =>
      rod(t, [0.035, 0, s * 0.082], [0.034, 0.135, s * 0.112], 0.031, n - 2, 0.008),
    );
  }
  return coloured(aloft(m), wears('trim', 'trim'));
}

/** The middle of its head as it stands there, and how far that hangs (radians). */
export const REST = { x: 0.76, y: 0.66, hangs: 0.3 } as const;

/** Stretched along +x, turned (radians, about +z), and set down. */
function put(c: Coloured, turn: number, x: number, y: number, long = 1): Coloured {
  const [s, k] = [sin(turn), cos(turn)];
  const at = Float32Array.from(c.at);
  for (let i = 0; i < at.length; i += 3) {
    const [px, py] = [at[i]! * long, at[i + 1]!];
    at[i] = px * k - py * s + x;
    at[i + 1] = px * s + py * k + y;
  }
  return { ...c, at };
}
/** All of it in one, for those that nobody holds a carrot to: at rest, its mouth shut. */
export function wholeShape(saddle: Role, mane: Role, fine = false): Coloured {
  const { x, y, hangs } = REST;
  const [dx, dy] = [x - ROOT.x, y - ROOT.y];
  const on = (c: Coloured, to: { x: number; y: number }) => put(put(c, 0, to.x, to.y), -hangs, x, y);
  const all = [
    bodyShape(saddle, mane, fine),
    put(neckShape(saddle, mane, fine), atan2(dy, dx), ROOT.x, ROOT.y, Math.sqrt(dx * dx + dy * dy)),
    put(headShape(saddle, mane, fine), -hangs, x, y),
    on(jawShape(fine), JAW),
    on(earsShape(fine), EARS),
  ];
  const join = (key: 'at' | 'colour') => {
    const out = new Float32Array(all.reduce((n, c) => n + c[key].length, 0));
    let n = 0;
    for (const c of all) {
      out.set(c[key], n);
      n += c[key].length;
    }
    return out;
  };
  const at = join('at');
  return { at, colour: join('colour'), lamps: at.length / 3 };
}

/** What each rider has a carrot on: one metre along +x, stretched to as long as it is. */
export function stickShape(): Coloured {
  const m = new Maker(true);
  m.part('stick', 'wood', (t) => rod(t, [-0.12, 0, 0], [1, 0, 0], 0.017, 7, 0.009));
  return coloured(aloft(m), FAIR);
}
/** From its tip down to the carrot's leaves. */
export function stringShape(): Coloured {
  const m = new Maker(true);
  m.part('string', 'trim', (t) => rod(t, [0, 0.01, 0], [0, -0.3, 0], 0.006, 4));
  return coloured(aloft(m), FAIR);
}
/** The carrot, as it hangs from the tip of the stick. */
export function carrotShape(): Coloured {
  const m = new Maker(true);
  m.part('carrot', 'awning', (t) => {
    const at = [[-0.3, 0.02], [-0.33, 0.068], [-0.42, 0.078], [-0.55, 0.05], [-0.7, 0.008]] as const; // prettier-ignore
    solid(t, at.map(([y, r]) => Array.from({ length: 9 }, (_, i): V3 => [cos((i * TURN) / 9) * r, y, sin((i * TURN) / 9) * r])), [0, 1, 0], [0, -1, 0]); // prettier-ignore
  });
  nearer(m, 'carrot_ring', 'wood', (t) => {
    for (const [y, r] of [
      [-0.41, 0.0795],
      [-0.5, 0.0625],
    ] as const)
      // prettier-ignore
      for (let i = 0; i < 9; i++) {
        const p = (k: number, h: number): V3 => [cos((k * TURN) / 9) * r, h, sin((k * TURN) / 9) * r];
        quad(t, p(i + 1, y - 0.008), p(i, y - 0.008), p(i, y + 0.008), p(i + 1, y + 0.008));
      }
  });
  nearer(m, 'carrot_leaf', 'accent', (t) => {
    for (const [x, z, y] of [
      [0, 0, -0.14],
      [0.07, 0.02, -0.18],
      [-0.05, 0.06, -0.17],
      [-0.03, -0.07, -0.18],
    ] as const)
      // prettier-ignore
      rod(t, [x * 0.2, -0.32, z * 0.2], [x, y, z], 0.014, 5, 0.026);
  });
  return coloured(aloft(m), { ...FAIR, awning: 'marigold', wood: 'tangerine', accent: 'leaf' });
}

/** Each heart: where it is, and how large. */
const HEARTS = [
  [0.36, 0.42, 0.24, 1],
  [-0.14, 0.12, 0.44, 0.75],
  [-0.4, -0.06, 0, 0.6],
  [-0.14, 0.34, -0.46, 0.9],
  [0.34, 0.02, -0.28, 0.65],
] as const;
/** Hearts, for two horses that like each other: about where their noses meet. */
export function heartsShape(): Coloured {
  const m = new Maker(true);
  // (In a ring: neither rider has one before the other's face for long.)
  for (const [i, [x, y, z, k]] of HEARTS.entries())
    m.part('heart', i % 2 ? 'frame' : 'awning', (t) => {
      const r = 0.15 * k;
      const line = Array.from({ length: 16 }, (_, j) => {
        const q = (j * TURN) / 16;
        const [s, c] = [sin(q), cos(q)];
        const up = (13 * c - 5 * cos(2 * q) - 2 * cos(3 * q) - cos(4 * q)) / 16;
        return [s * s * s * r, up * r] as const;
      });
      const face = (d: number, by: number): V3[] => line.map(([a, b]) => [x + a * by, y + b * by, z + d]);
      const rings = [face(-0.045 * k, 0.72), face(-0.02 * k, 1), face(0.02 * k, 1), face(0.045 * k, 0.72)];
      solid(t, rings, [0, 0, -1], [0, 0, 1]);
    });
  return coloured(aloft(m), FAIR);
}

/** The organ in the middle: pipes on every other side of it, a round window with lamps about it on the rest. */
function organ(m: Maker): void {
  const side = (i: number, x: number, y: number, out: number): V3 => {
    const a = (i * TURN) / 8;
    return [cos(a) * out - sin(a) * x, y, sin(a) * out + cos(a) * x];
  };
  // Panels over the city's own middle and its mirrors, which are brown in its own shade: whoever rides on the inside has it beside them.
  const up = [[1.632, 0.64], [1.632, 1.2], [1.385, 1.46], [1.385, 3.88], [1.98, 4.88]] as const; // prettier-ignore
  const edge = (i: number, k: number, s: number): V3 => side(i, up[k]![0] * 0.4142 * s, up[k]![1], up[k]![0]);
  for (const [j, role] of (['trim', 'frame'] as const).entries())
    m.part('organ_panel', role, (t) => {
      for (let i = j; i < 8; i += 2)
        for (let k = 0; k + 1 < up.length; k++)
          quad(t, edge(i, k, 1), edge(i, k, -1), edge(i, k + 1, -1), edge(i, k + 1, 1));
    });
  nearer(m, 'organ_edge', 'sign', (t) => {
    for (let i = 0; i < 8; i++)
      for (let k = 0; k + 1 < up.length; k++) rod(t, edge(i, k, 1), edge(i, k + 1, 1), 0.045, 4);
  });
  const pipes: readonly Role[] = ['awning', 'accent', 'sign', 'accent', 'awning'];
  pipes.forEach((role, k) => {
    if (pipes.indexOf(role) !== k) return;
    nearer(m, 'organ_pipe', role, (t) => {
      for (let i = 0; i < 8; i += 2)
        pipes.forEach((r, j) => {
          if (r !== role) return;
          const x = (j - 2) * 0.19;
          rod(t, side(i, x, 1.66, 1.42), side(i, x, 3.35 - Math.abs(j - 2) * 0.42, 1.42), 0.078, 7);
        });
    });
  });
  nearer(m, 'organ_window', 'door', (t) => {
    for (let i = 1; i < 8; i += 2) {
      const ring = Array.from({ length: 14 }, (_, k): V3 => side(i, sin((k * TURN) / 14) * 0.4, 2.62 + cos((k * TURN) / 14) * 0.62, 1.41)); // prettier-ignore
      const mid = side(i, 0, 2.62, 1.41);
      ring.forEach((p, k) => tri(t, mid, p, ring[(k + 1) % 14]!));
    }
  });
  nearer(m, 'organ_rim', 'trim', (t) => {
    const at = (i: number, k: number, r: number) =>
      side(i, sin((k * TURN) / 14) * 0.4 * r, 2.62 + cos((k * TURN) / 14) * 0.62 * r, 1.415);
    for (let i = 1; i < 8; i += 2)
      for (let k = 0; k < 14; k++)
        for (const [a, b] of [
          [0.93, 1.14],
          [0.42, 0.5],
        ] as const)
          // prettier-ignore
          quad(t, at(i, k, a), at(i, k, b), at(i, k + 1, b), at(i, k + 1, a));
  });
  nearer(m, 'organ_star', 'sign', (t) => {
    for (let i = 1; i < 8; i += 2) gem(t, side(i, 0, 2.62, 1.42), 0.17);
  });
  nearer(m, 'organ_lamp', 'light', (t) => {
    for (let i = 1; i < 8; i += 2)
      for (let k = 0; k < 10; k++)
        gem(t, side(i, sin((k * TURN) / 10) * 0.44, 2.62 + cos((k * TURN) / 10) * 0.68, 1.42), 0.045);
  });
  for (const [k, role] of (['awning', 'accent'] as const).entries())
    nearer(m, 'organ_foot', role, (t) => {
      for (let i = k; i < 8; i += 2)
        quad(t, side(i, 0.5, 0.78, 1.64), side(i, -0.5, 0.78, 1.64), side(i, -0.5, 1.12, 1.64), side(i, 0.5, 1.12, 1.64)); // prettier-ignore
    });
}

/** The lamps under the tent (`under`: how high that is, m), and round the middle: by night it is a room full of light. */
export function crownShape(under: number, floor: number): Coloured {
  const m = new Maker(true);
  const rays = 16;
  const at = (a: number, r: number, y: number): V3 => [cos(a) * r, y, sin(a) * r];
  // The tent's stripes, seen from below.
  m.part('crown_stripe', 'awning', (t) => {
    for (let i = 0; i < rays; i += 2) {
      const [a, b] = [(i * TURN) / rays, ((i + 1) * TURN) / rays];
      quad(t, at(b, 1.9, under - 0.015), at(a, 1.9, under - 0.015), at(a, 6.75, under - 0.015), at(b, 6.75, under - 0.015)); // prettier-ignore
    }
  });
  // The floor: a star round the middle, and a ring on either side of the outer horses.
  const y = floor + 0.012;
  for (const [i, role] of (['sign', 'accent'] as const).entries())
    nearer(m, 'crown_star', role, (t) => {
      for (let k = i; k < rays; k += 2) {
        const a = (k * TURN) / rays;
        const w = TURN / rays / 2;
        const tip = i ? 3.3 : 3.95;
        quad(t, at(a - w, 1.75, y), at(a, 1.75, y), at(a, tip, y), at(a, tip, y));
        quad(t, at(a, 1.75, y), at(a + w, 1.75, y), at(a, tip, y), at(a, tip, y));
      }
    });
  nearer(m, 'crown_ring', 'trim', (t) => {
    for (const [r, wide] of [
      [4.16, 0.1],
      [6.12, 0.1],
    ] as const)
      // prettier-ignore
      for (let k = 0; k < 48; k++) {
        const [a, b] = [(k * TURN) / 48, ((k + 1) * TURN) / 48];
        quad(t, at(a, r, y), at(b, r, y), at(b, r + wide, y), at(a, r + wide, y));
      }
  });
  organ(m);
  m.part('crown_ray', 'sign', (t) => {
    for (let i = 0; i < rays; i++) {
      const a = (i * TURN) / rays;
      rod(t, at(a, 1.9, under - 0.03), at(a, 6.6, under - 0.03), 0.035, 4);
    }
  });
  m.part('crown_lamp', 'light', (t) => {
    for (let i = 0; i < rays; i++)
      for (const r of [2.3, 3.5, 4.7, 5.9]) gem(t, at((i * TURN) / rays, r, under - 0.1), 0.075);
    for (let i = 0; i < 24; i++) gem(t, at(((i + 0.5) * TURN) / 24, 1.72, under - 0.42), 0.07);
  });
  return coloured(aloft(m), FAIR);
}
