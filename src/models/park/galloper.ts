import { cos, sin } from '../maths';
import type { Colour } from '../kit/colours';
import { nearer } from '../kit/drawing';
import { box, quad, type Tris, type V3 } from '../kit/geometry';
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

/** Its barrel, legs, tail and saddle. */
export function bodyShape(saddle: Role, mane: Role): Coloured {
  const m = new Maker(true);
  m.part('horse', 'trim', (t) => {
    tube(t, [[-0.76, 0.13, 0.12, 0.1], [-0.68, 0.11, 0.25, 0.2], [-0.44, 0.05, 0.34, 0.28], [-0.1, -0.02, 0.32, 0.27], [0.2, -0.01, 0.34, 0.28], [0.42, 0.06, 0.31, 0.24], [0.54, 0.1, 0.2, 0.16]], 10); // prettier-ignore
    for (const [z, knee, hoof] of LEGS) {
      const from: V3 = [knee[0] > 0 ? 0.36 : -0.5, -0.12, z];
      rod(t, from, [knee[0], knee[1], z], 0.115, 6, 0.08);
      rod(t, [knee[0], knee[1], z], [hoof[0], hoof[1], z], 0.075, 6, 0.062);
      ball(t, [knee[0], knee[1], z], 0.082, 6);
    }
  });
  nearer(m, 'horse_hoof', 'metal', (t) => {
    for (const [z, knee, hoof] of LEGS) {
      const [dx, dy] = [hoof[0] - knee[0], hoof[1] - knee[1]];
      const l = Math.sqrt(dx * dx + dy * dy);
      rod(t, [hoof[0], hoof[1], z], [hoof[0] + (dx / l) * 0.13, hoof[1] + (dy / l) * 0.13, z], 0.07, 7, 0.1);
    }
  });
  nearer(m, 'horse_tail', MANE, (t) => {
    const at: V3[] = [[-0.72, 0.24, 0], [-0.92, 0.36, 0], [-1.08, 0.2, 0], [-1.1, -0.08, 0], [-1.2, -0.34, 0]]; // prettier-ignore
    const thick = [0.06, 0.1, 0.12, 0.1, 0.03];
    for (let i = 0; i + 1 < at.length; i++) rod(t, at[i]!, at[i + 1]!, thick[i]!, 6, thick[i + 1]!);
  });
  m.part('horse_cloth', SADDLE, (t) => {
    tube(t, [[-0.27, 0.02, 0.33, 0.285], [-0.24, 0.015, 0.36, 0.305], [0.24, 0.005, 0.365, 0.305], [0.27, 0, 0.34, 0.285]], 10); // prettier-ignore
    // (And the strap across its chest.)
    tube(
      t,
      [
        [0.4, 0.05, 0.325, 0.255],
        [0.45, 0.06, 0.315, 0.245],
      ],
      10,
    );
  });
  nearer(m, 'horse_seat', 'sign', (t) => {
    solid(t, [[-0.24, 0.36, 0.14, 0.13], [-0.2, 0.46, 0.13, 0.16], [-0.14, 0.38, 0.06, 0.17], [0.1, 0.36, 0.05, 0.16], [0.22, 0.39, 0.06, 0.11], [0.27, 0.44, 0.05, 0.05]].map(([x, y, a, b]) => Array.from({ length: 8 }, (_, i): V3 => [x!, y! + cos(((i + 0.5) * TURN) / 8) * a!, sin(((i + 0.5) * TURN) / 8) * b!])), [-1, 0, 0], [1, 0, 0]); // prettier-ignore
    // A row of studs along the hem of its cloth.
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) gem(t, [-0.2 + i * 0.1, -0.02, s * 0.305], 0.026);
  });
  return coloured(aloft(m), wears(saddle, mane));
}
/** z; where the knee is and where the hoof begins [x, y]: flat out, as gallopers are. */
const LEGS: readonly (readonly [number, V2, V2])[] = [
  [0.15, [0.68, -0.32], [0.56, -0.62]],
  [-0.15, [0.56, -0.44], [0.74, -0.68]],
  [0.15, [-0.62, -0.42], [-0.86, -0.62]],
  [-0.15, [-0.44, -0.46], [-0.58, -0.72]],
];
type V2 = readonly [number, number];

/** Its neck, one metre long from its root on along +x: as long as it is made, it is stretched to. */
export function neckShape(saddle: Role, mane: Role): Coloured {
  const m = new Maker(true);
  m.part(
    'horse_neck',
    'trim',
    (t) =>
    tube(t, [[-0.1, -0.02, 0.2, 0.15], [0.3, 0, 0.175, 0.13], [0.7, 0, 0.145, 0.115], [1.04, 0, 0.13, 0.105]], 10), // prettier-ignore
  );
  nearer(m, 'horse_mane', MANE, (t) => {
    for (let i = 0; i < 6; i++) {
      const [x, y] = [0.08 + i * 0.18, 0.15 - i * 0.008];
      solid(t, [[[x - 0.1, y - 0.06, -0.045], [x + 0.1, y - 0.06, -0.045], [x + 0.1, y - 0.06, 0.045], [x - 0.1, y - 0.06, 0.045]], [[x - 0.1, y + 0.07, -0.03], [x + 0.02, y + 0.09, -0.03], [x + 0.02, y + 0.09, 0.03], [x - 0.1, y + 0.07, 0.03]]], [0, -1, 0], [0, 1, 0]); // prettier-ignore
    }
  });
  return coloured(aloft(m), wears(saddle, mane));
}

/** Its head, about where its neck ends: big eyes, pink cheeks, and rather a lot of teeth. */
export function headShape(saddle: Role, mane: Role): Coloured {
  const m = new Maker(true);
  m.part(
    'horse_head',
    'trim',
    (t) =>
    tube(t, [[-0.18, 0.02, 0.1, 0.09], [-0.1, 0.03, 0.17, 0.14], [0.06, 0.03, 0.18, 0.15], [0.24, -0.01, 0.13, 0.115], [0.4, -0.04, 0.095, 0.105]], 10), // prettier-ignore
  );
  nearer(
    m,
    'horse_muzzle',
    'frame',
    (t) =>
    tube(t, [[0.39, -0.035, 0.1, 0.11], [0.5, -0.045, 0.1, 0.118], [0.59, -0.055, 0.075, 0.09], [NOSE, -0.06, 0.03, 0.04]], 10), // prettier-ignore
  );
  nearer(m, 'horse_dark', 'metal', (t) => {
    for (const s of [-1, 1]) {
      ball(t, [0.1, 0.08, s * 0.125], 0.062, 9, 0.078);
      ball(t, [0.575, -0.02, s * 0.05], 0.02, 6, 0.024);
    }
    // (And the inside of its mouth.)
    box(t, 0.14, 0.52, -0.135, -0.1, -0.08, 0.08);
  });
  nearer(m, 'horse_white', 'trim', (t) => {
    for (const s of [-1, 1]) ball(t, [0.135, 0.12, s * 0.172], 0.021, 6);
    // Its teeth, two of them larger than the rest.
    box(t, 0.5, 0.535, -0.185, -0.11, -0.055, -0.004);
    box(t, 0.5, 0.535, -0.185, -0.11, 0.004, 0.055);
  });
  nearer(m, 'horse_cheek', 'awning', (t) => {
    for (const s of [-1, 1]) ball(t, [0.2, -0.045, s * 0.1], 0.035, 8, 0.035);
  });
  nearer(m, 'horse_bridle', SADDLE, (t) => {
    tube(
      t,
      [
        [0.34, -0.035, 0.112, 0.118],
        [0.38, -0.04, 0.108, 0.118],
      ],
      10,
    );
    tube(
      t,
      [
        [-0.07, 0.03, 0.187, 0.158],
        [-0.03, 0.03, 0.19, 0.16],
      ],
      10,
    );
  });
  nearer(m, 'horse_fringe', MANE, (t) => {
    rod(t, [-0.12, 0.17, 0], [0.12, 0.27, 0], 0.06, 6, 0.05);
    rod(t, [0.12, 0.27, 0], [0.25, 0.17, 0.02], 0.055, 6, 0.012);
    rod(t, [0.05, 0.25, -0.04], [0.2, 0.17, -0.07], 0.04, 5, 0.01);
  });
  nearer(m, 'horse_jewel', 'sign', (t) => gem(t, [0.17, 0.175, 0], 0.036));
  return coloured(aloft(m), wears(saddle, mane));
}

/** Its jaw, from its hinge: the lower lip, the tongue and the teeth down there. */
export function jawShape(): Coloured {
  const m = new Maker(true);
  m.part(
    'horse_jaw',
    'trim',
    (t) =>
    tube(t, [[-0.03, -0.02, 0.045, 0.07], [0.12, -0.04, 0.042, 0.08], [0.3, -0.045, 0.035, 0.08]], 8), // prettier-ignore
  );
  nearer(
    m,
    'horse_lip',
    'frame',
    (t) =>
    tube(t, [[0.29, -0.043, 0.04, 0.084], [0.4, -0.045, 0.04, 0.084], [0.45, -0.045, 0.02, 0.05]], 8), // prettier-ignore
  );
  nearer(
    m,
    'horse_tongue',
    'awning',
    (t) =>
    tube(t, [[0.05, 0, 0.016, 0.045], [0.38, 0.004, 0.018, 0.05], [0.5, -0.012, 0.012, 0.035]], 8), // prettier-ignore
  );
  return coloured(aloft(m), wears('trim', 'trim'));
}

/** Its ears, about their own roots: forward as long as all is well, and flat back when it is up to something. */
export function earsShape(): Coloured {
  const m = new Maker(true);
  for (const s of [-1, 1]) {
    const tip: V3 = [0.02, 0.23, s * 0.125];
    m.part('horse_ear', 'trim', (t) => rod(t, [0, -0.03, s * 0.075], tip, 0.06, 7, 0.014));
    nearer(m, 'horse_ear_in', 'frame', (t) => rod(t, [0.035, 0.0, s * 0.082], [0.035, 0.18, s * 0.118], 0.036, 5, 0.01)); // prettier-ignore
  }
  return coloured(aloft(m), wears('trim', 'trim'));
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

/** Hearts, for two horses that like each other: about where their noses meet. */
export function heartsShape(): Coloured {
  const m = new Maker(true);
  for (const [
    i,
    [x, y, z, k],
  ] of ([[0, 0.3, 0, 1], [0.2, 0.12, 0.14, 0.62], [-0.22, 0.06, -0.12, 0.7], [0.1, 0.55, -0.16, 0.5], [-0.12, 0.62, 0.12, 0.6]] as const) // prettier-ignore
    .entries())
    m.part('heart', i % 2 ? 'frame' : 'awning', (t) => {
      const r = 0.15 * k;
      const line = Array.from({ length: 16 }, (_, j) => {
        const q = (j * TURN) / 16;
        const [s, c] = [sin(q), cos(q)];
        const up = (13 * c - 5 * cos(2 * q) - 2 * cos(3 * q) - cos(4 * q)) / 16;
        return [s * s * s * r, up * r] as const;
      });
      const face = (d: number, by: number): V3[] => line.map(([a, b]) => [x + a * by, y + b * by, z + d]);
      solid(t, [face(-0.045 * k, 0.72), face(-0.02 * k, 1), face(0.02 * k, 1), face(0.045 * k, 0.72)], [0, 0, -1], [0, 0, 1]); // prettier-ignore
    });
  return coloured(aloft(m), FAIR);
}

/** The lamps under the tent (`under`: how high that is, m), and round the middle: by night it is a room full of light. */
export function crownShape(under: number): Coloured {
  const m = new Maker(true);
  const rays = 16;
  const at = (a: number, r: number, y: number): V3 => [cos(a) * r, y, sin(a) * r];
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
