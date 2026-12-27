import { TRI_FAR, TRI_NEAR, TRI_SKY } from '../../baked';
import { cos, sin } from '../../maths';
import { fine, nearer, pipe } from '../drawing';
import { cap, lathe, loft, ngon, type P2, type Tris, type V3 } from '../geometry';
import { count, pick, piece, size, yes, type Maker } from '../piece';

/**
 * What stands over the last thing from under the hill (docs/plans/the-dig.md): a knitted cosy as big as a house; a spout, a
 * handle and a lid, with which anything at all is a teapot; a spoon for giants, what is still on the needles, a jug
 * that is a cow, and steam. Each is a closed solid.
 */

const COLOUR = ['awning', 'accent', 'sign', 'metal', 'door', 'roof', 'wood', 'trim', 'wall', 'wall_alt'] as const; // prettier-ignore

const near = (m: Maker, make: () => void): void => (m.levels ? m.only(TRI_NEAR | TRI_FAR, make) : make());
const afar = (m: Maker, make: () => void): void => m.only(TRI_SKY, make, true);

/** A ball, squashed or not, in `n` flats. */
const ball = (t: Tris, [x, y, z]: V3, r: number, h = r, n = 8, rings = 4): void =>
  lathe(t, Array.from({ length: rings + 1 }, (_, k): P2 => [k % rings ? sin((k * Math.PI) / rings) * r : 0, y - cos((k * Math.PI) / rings) * h]), n, x, z); // prettier-ignore

/** A bent pipe out of a wall: its middle line [out, up], its radius at each point. */
const spouting = (t: Tris, way: readonly P2[], r: readonly number[], n: number): void => {
  const flat: Tris = [];
  pipe(flat, way, r, n);
  for (let i = 0; i < flat.length; i += 3) t.push(flat[i + 2]!, flat[i + 1]!, -flat[i]!);
};

/** Somebody has knitted this. Every stripe is its own colour, and its edges go up and down. */
export const digteapotCosy = piece({
  id: 'digteapot_cosy',
  name: 'Tea cosy',
  shelf: 'walls',
  sits: 'ground',
  params: {
    r: size('Radius', 8, 1, 16),
    h: size('Height', 11, 1.5, 24),
    stripes: count('Stripes', 7, 3, 11),
    a: pick('Colour', COLOUR, 'awning'),
    b: pick('And', COLOUR, 'sign'),
    c: pick('And', COLOUR, 'accent'),
    hem: pick('Hem', COLOUR, 'trim'),
    ball: yes('Pom-pom', true),
  },
  build(o, m) {
    /** How wide it is at a share of its way up. */
    const wide = (u: number): number => o.r * (0.965 + 0.1 * u * (1 - u)) * Math.sqrt(Math.max(0, 1 - u * u * u)); // prettier-ignore
    const top = 0.965;
    const hem = Math.min(0.9, o.h * 0.075);
    const stripes = (n: number, bulge: number) => {
      const rise = (o.h - hem) * top;
      const each = rise / o.stripes;
      const teeth = Math.min(each * 0.2, (o.r * Math.PI * 0.5) / n);
      /** A row of stitches, its points up and down by turns (`by`). */
      const row = (y: number, out: number, by: number): V3[] => {
        const r = wide((y - hem) / (o.h - hem)) + out;
        return ngon(n, r).map(([x, z], k): V3 => [x, y + (k % 2 ? by : -by), z]);
      };
      for (let i = 0; i < o.stripes; i++) {
        const [y0, y1] = [hem + i * each, hem + (i + 1) * each];
        const last = i === o.stripes - 1;
        m.part('cosy', [o.a, o.b, o.c][i % 3]!, (t) => {
          loft(t, [
            [[0, y0 - (i ? 0 : 0.2), 0]],
            row(y0, 0, i ? teeth : 0),
            ...(bulge ? [row((y0 + y1) / 2, bulge, i ? teeth : teeth / 2)] : []),
            row(y1, 0, last ? 0 : teeth),
            [[0, last ? o.h : y1, 0]],
          ]);
        });
      }
    };
    near(m, () => {
      stripes(24, o.r * 0.028);
      m.part('cosy_hem', o.hem, (t) => lathe(t, [[0, 0], [o.r * 1.02, 0], [o.r * 1.055, hem * 0.55], [o.r * 1.0, hem * 1.12], [0, hem * 1.12]], 24)); // prettier-ignore
    });
    afar(m, () => stripes(10, 0));
    if (!o.ball) return;
    const r = o.r * 0.17;
    const y = o.h + r * 0.72;
    near(m, () => {
      m.part('cosy_ball', o.hem, (t) => ball(t, [0, y, 0], r, r * 0.95, 10, 5));
      // Its ends stick out, as they do.
      nearer(m, 'cosy_ends', o.a, (t) => {
        for (let k = 0; k < 9; k++) {
          const a = k * 2.4;
          const u = -0.35 + (k / 8) * 1.2;
          const q = Math.sqrt(Math.max(0, 1 - u * u));
          ball(t, [cos(a) * q * r * 0.86, y + u * r * 0.84, sin(a) * q * r * 0.86], r * 0.3, r * 0.3, 5, 3);
        }
      });
    });
    afar(m, () => m.part('cosy_ball', o.hem, (t) => ball(t, [0, y, 0], r, r, 5, 3)));
  },
});

/** On any wall at all, and it's a teapot. */
export const digteapotSpout = piece({
  id: 'digteapot_spout',
  name: 'Spout',
  shelf: 'windows',
  sits: 'wall',
  params: {
    h: size('Height', 5, 0.5, 20),
    skin: pick('Colour', COLOUR, 'trim'),
    rim: pick('Rim', COLOUR, 'sign'),
    drip: yes('Pouring', false),
    tea: pick('Colour of the tea', COLOUR, 'door'),
  },
  build(o, m) {
    const k = o.h / 5;
    const q = (v: number) => v * k;
    const line = ([[-0.2, 0.85], [0.9, 0.9], [1.7, 1.5], [2.05, 2.5], [2.2, 3.5], [2.6, 4.3], [3.25, 4.85]] as const).map(([x, y]): P2 => [q(x), q(y)]); // prettier-ignore
    const thick = [0.95, 0.82, 0.66, 0.5, 0.42, 0.37, 0.42].map(q);
    near(m, () => {
      m.part('spout', o.skin, (t) => spouting(t, line, thick, 9));
      const [x, y] = line[6]!;
      m.part('spout_rim', o.rim, (t) => spouting(t, [[x - q(0.14), y - q(0.12)], [x + q(0.1), y + q(0.085)]], [q(0.5), q(0.52)], 9)); // prettier-ignore
      m.part('spout_foot', o.rim, (t) => spouting(t, [[-0.05, q(0.85)], [q(0.12), q(0.85)]], [q(1.12), q(1.06)], 12)); // prettier-ignore
    });
    afar(m, () => m.part('spout', o.skin, (t) => spouting(t, line.filter((_, i) => i % 2 === 0), thick.filter((_, i) => i % 2 === 0), 5))); // prettier-ignore
    if (!o.drip) return;
    m.part('spout_tea', o.tea, (t) => lathe(t, [[0, 0], [q(0.16), 0], [q(0.24), q(4.8)], [0, q(4.95)]], 6, 0, -q(3.42))); // prettier-ignore
  },
});

export const digteapotHandle = piece({
  id: 'digteapot_handle',
  name: 'Handle',
  shelf: 'windows',
  sits: 'wall',
  params: {
    h: size('Height', 5, 0.5, 20),
    skin: pick('Colour', COLOUR, 'trim'),
    band: pick('Stripes', COLOUR, 'accent'),
  },
  build(o, m) {
    const k = o.h / 5;
    const q = (v: number) => v * k;
    const line = ([[-0.2, 3.35], [0.6, 3.95], [1.35, 4.7], [2.2, 4.72], [2.85, 4.1], [3, 3.1], [2.65, 2.1], [1.9, 1.3], [0.9, 0.75], [-0.2, 0.55]] as const).map(([x, y]): P2 => [q(x), q(y)]); // prettier-ignore
    const r = q(0.31);
    near(m, () => {
      m.part('handle', o.skin, (t) => spouting(t, line, line.map(() => r), 8)); // prettier-ignore
      // Wound round with something, where one's fingers would go.
      nearer(m, 'handle_band', o.band, (t) => {
        for (const i of [3, 4, 5]) {
          const [a, b] = [line[i]!, line[i + 1]!];
          const at = (u: number): P2 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
          spouting(t, [at(0.3), at(0.7)], [r * 1.14, r * 1.14], 8);
        }
      });
    });
    afar(m, () => m.part('handle', o.skin, (t) => spouting(t, [0, 2, 4, 6, 9].map((i) => line[i]!), [r, r, r, r, r].map((v) => v * 1.1), 4))); // prettier-ignore
  },
});

/** From below, very like something that has landed. */
export const digteapotLid = piece({
  id: 'digteapot_lid',
  name: 'Teapot lid',
  shelf: 'roofs',
  sits: 'top',
  params: {
    r: size('Radius', 3, 0.5, 14),
    skin: pick('Colour', COLOUR, 'trim'),
    rim: pick('Rim and knob', COLOUR, 'sign'),
    dots: pick('Dots', COLOUR, 'accent'),
    n: count('Dots, how many', 10, 0, 16),
  },
  build(o, m) {
    const q = (v: number) => (v * o.r) / 2.34;
    near(m, () => {
      m.part('lid', o.skin, (t) => lathe(t, [[0, q(0.12)], [q(2.16), q(0.12)], [q(2.16), q(0.36)], [q(1.6), q(0.78)], [q(0.84), q(1.04)], [q(0.36), q(1.12)], [q(0.36), q(1.3)], [0, q(1.3)]], 20)); // prettier-ignore
      m.part('lid_rim', o.rim, (t) => lathe(t, [[0, 0], [q(2.2), 0], [q(2.34), q(0.12)], [q(2.2), q(0.24)], [0, q(0.24)]], 20)); // prettier-ignore
      m.part('lid_knob', o.rim, (t) => ball(t, [0, q(1.68), 0], q(0.54), q(0.5), 10, 5));
      nearer(m, 'lid_dot', o.dots, (t) => {
        for (let k = 0; k < o.n; k++) {
          const a = (k / o.n) * Math.PI * 2 + 0.2;
          ball(t, [cos(a) * q(1.86), q(0.6), sin(a) * q(1.86)], q(0.2), q(0.16), 6, 3);
        }
      });
    });
    afar(m, () => {
      m.part('lid', o.skin, (t) =>
        lathe(
          t,
          [
            [0, 0],
            [q(2.3), q(0.1)],
            [q(0.5), q(1.15)],
            [0, q(1.15)],
          ],
          8,
        ),
      );
      m.part('lid_knob', o.rim, (t) => ball(t, [0, q(1.62), 0], q(0.54), q(0.54), 5, 3));
    });
  },
});

/** A teaspoon, for whoever that cup belongs to: it stands on its bowl. */
export const digteapotSpoon = piece({
  id: 'digteapot_spoon',
  name: 'Giant’s teaspoon',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 8, 1, 24),
    skin: pick('Colour', COLOUR, 'metal'),
    flower: pick('Flower', COLOUR, 'trim'),
    dot: pick('Its middle', COLOUR, 'sign'),
  },
  build(o, m) {
    const q = (v: number) => (v * o.h) / 5.2;
    /** Round its long side up, flat from front to back. */
    const bowl = (t: Tris, r: number, h: number, thick: number, y: number, z: number, n: number) => {
      const rings = [0, 0.18, 0.4, 0.62, 0.82, 1].map((u): V3[] => {
        const w = u === 0 || u === 1 ? 0 : sin(u * (1.2 - u * 0.2) * Math.PI);
        if (!w) return [[0, y + h * u, z]];
        return ngon(n, 1).map(([a, b]): V3 => [a * r * w, y + h * u, z + b * thick * w]);
      });
      loft(t, rings);
    };
    m.part('spoon', o.skin, (t) => {
      bowl(t, q(0.6), q(1.6), q(0.17), 0, 0, 10);
      const rings = [[1.4, 0.13, 0.07], [2, 0.09, 0.07], [3.6, 0.1, 0.07], [4.7, 0.16, 0.07]].map(([y, a, b]) => ngon(6, 1).map(([u, v]): V3 => [u * q(a!), q(y!), v * q(b!)])); // prettier-ignore
      loft(t, rings);
      cap(t, rings[0]!, [0, -1, 0]);
      cap(t, rings[3]!, [0, 1, 0]);
    });
    nearer(m, 'spoon_flower', o.flower, (t) => {
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + Math.PI / 2;
        ball(t, [cos(a) * q(0.26), q(4.86) + sin(a) * q(0.26), 0], q(0.18), q(0.18), 6, 3);
      }
    });
    nearer(m, 'spoon_dot', o.dot, (t) => ball(t, [0, q(4.86), 0], q(0.2), q(0.2), 6, 4));
  },
});

/** One more stripe and it's done. It has been one more stripe for a while. */
export const digteapotNeedles = piece({
  id: 'digteapot_needles',
  name: 'Knitting on its needles',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 6, 1.5, 16),
    stripes: count('Stripes', 5, 1, 9),
    a: pick('Colour', COLOUR, 'awning'),
    b: pick('And', COLOUR, 'sign'),
    needle: pick('Needles', COLOUR, 'wood'),
    knob: pick('Their ends', COLOUR, 'accent'),
  },
  build(o, m) {
    const q = (v: number) => (v * o.h) / 6;
    // Two needles, crossed, stuck in the ground.
    const lines: readonly (readonly [P2, P2, number])[] = [[[q(-1.9), 0], [q(1.55), q(5.7)], q(0.14)], [[q(1.9), 0], [q(-1.55), q(5.7)], q(-0.14)]]; // prettier-ignore
    m.part('needle', o.needle, (t) => {
      for (const [a, b, z] of lines) pipe(t, [a, b], [q(0.09), q(0.13)], 6, z);
    });
    m.part('needle_end', o.knob, (t) => {
      for (const [, b, z] of lines) ball(t, [b[0], b[1], z], q(0.29), q(0.29), 7, 4);
    });
    // The piece between them: it hangs from where they cross, and it is a bit wider further down.
    const [y0, y1] = [q(0.25), q(3.35)];
    const rows = Array.from({ length: o.stripes + 1 }, (_, i) => y1 + ((y0 - y1) * i) / o.stripes);
    const half = (y: number) => q(0.75) + (y1 - y) * 0.16;
    for (const second of [false, true])
      m.part('knitting', second ? o.b : o.a, (t) => {
        for (let i = second ? 1 : 0; i < o.stripes; i += 2) {
          const [a, b] = [rows[i]!, rows[i + 1]!];
          const bag = (y: number) => -q(0.3) - q(0.22) * sin(((y1 - y) / (y1 - y0)) * Math.PI);
          const ring = (y: number): V3[] => [[-half(y), y, bag(y)], [-half(y), y, bag(y) + q(0.16)], [half(y), y, bag(y) + q(0.16)], [half(y), y, bag(y)]]; // prettier-ignore
          const rings = [ring(b), ring((a + b) / 2), ring(a)];
          rings[1] = rings[1]!.map(([x, y, z], k): V3 => [x * 1.05, y, k % 3 ? z : z - q(0.05)]);
          loft(t, rings);
          cap(t, rings[0]!, [0, -1, 0]);
          cap(t, rings[2]!, [0, 1, 0]);
        }
      });
  },
});

/** Milk. One pours by her tail. */
export const digteapotJug = piece({
  id: 'digteapot_jug',
  name: 'Milk jug that is a cow',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 3, 0.5, 14),
    skin: pick('Colour', COLOUR, 'trim'),
    patch: pick('Patches', COLOUR, 'door'),
    nose: pick('Nose', COLOUR, 'awning'),
    horn: pick('Rim and horns', COLOUR, 'sign'),
    eye: pick('Eyes', COLOUR, 'door'),
  },
  build(o, m) {
    const q = (v: number) => (v * o.h) / 2.3;
    const n = 12;
    m.part('jug', o.skin, (t) => lathe(t, [[0, 0], [q(0.62), 0], [q(0.88), q(0.24)], [q(0.95), q(0.8)], [q(0.8), q(1.4)], [q(0.72), q(1.72)], [q(0.8), q(1.95)], [0, q(1.95)]], n)); // prettier-ignore
    near(m, () => {
      m.part('jug_nose', o.nose, (t) => ball(t, [0, q(1), -q(0.88)], q(0.36), q(0.27), 8, 4));
      m.part('jug_patch', o.patch, (t) => {
        ball(t, [q(0.6), q(0.8), q(0.42)], q(0.42), q(0.42), 7, 4);
        ball(t, [-q(0.72), q(0.45), q(0.05)], q(0.34), q(0.3), 7, 4);
        // Her ears, one of them like the patches.
        ball(t, [-q(0.92), q(1.62), -q(0.1)], q(0.25), q(0.14), 6, 3);
      });
      nearer(m, 'jug_rim', o.horn, (t) => lathe(t, [[0, q(1.9)], [q(0.84), q(1.9)], [q(0.86), q(2.02)], [q(0.7), q(2.02)], [q(0.62), q(1.96)], [0, q(1.96)]], n)); // prettier-ignore
      m.part('jug_horn', o.horn, (t) => {
        for (const s of [1, -1]) {
          const rings = [[0.5, 1.9, 0.12], [0.66, 2.3, 0]].map(([x, y, r]): V3[] => (r ? ngon(5, q(r)).map(([a, b]): V3 => [q(s * x!) + a, q(y!), -q(0.2) + b]) : [[q(s * x!), q(y!), -q(0.24)]])); // prettier-ignore
          loft(t, rings);
          cap(t, rings[0]!, [0, -1, 0]);
        }
      });
      nearer(m, 'jug_ear', o.skin, (t) => ball(t, [q(0.92), q(1.62), -q(0.1)], q(0.25), q(0.14), 6, 3));
      m.part('jug_tail', o.skin, (t) => {
        const flat: Tris = [];
        pipe(flat, [[0.6, 1.6], [1.15, 1.72], [1.45, 1.25], [1.2, 0.72], [0.75, 0.55]].map(([x, y]): P2 => [q(x!), q(y!)]), [0.12, 0.1, 0.1, 0.1, 0.12].map(q), 6); // prettier-ignore
        for (let i = 0; i < flat.length; i += 3) t.push(-flat[i + 2]!, flat[i + 1]!, flat[i]!);
      });
      fine(m, o.eye, (t) => {
        for (const s of [1, -1]) {
          ball(t, [q(s * 0.32), q(1.46), -q(0.72)], q(0.1), q(0.14), 6, 3);
          ball(t, [q(s * 0.14), q(1.04), -q(1.18)], q(0.055), q(0.08), 5, 3);
        }
      });
    });
  },
});

/** It is still warm in there. */
export const digteapotSteam = piece({
  id: 'digteapot_steam',
  name: 'Puffs of steam',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Radius', 1, 0.25, 6),
    n: count('Puffs', 3, 1, 5),
    skin: pick('Colour', COLOUR, 'trim'),
  },
  build(o, m) {
    let y = o.r * 0.5;
    for (let k = 0; k < o.n; k++) {
      const r = o.r * (0.55 + (0.45 * (k + 1)) / o.n);
      const x = (k % 2 ? 0.8 : -0.3) * r * Math.min(1, k);
      const at = y + r * 0.8;
      const make = () =>
        m.part('steam', o.skin, (t) => {
          ball(t, [x, at, 0], r, r * 0.86, 8, 4);
          if (k) ball(t, [x - r * 0.95, at - r * 0.3, r * 0.25], r * 0.66, r * 0.58, 7, 4);
        });
      m.bob(r * 0.22, 14 - k * 2, 'wind', make);
      y = at + r * 0.62;
    }
  },
});
