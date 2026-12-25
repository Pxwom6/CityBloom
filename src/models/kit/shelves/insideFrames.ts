import { count, pick, piece, size, skin, yes } from '../../../inside/furniture';
import type { PartOptions, RoomMaker } from '../../../inside/maker';
import {
  cos,
  facing,
  lathe,
  p,
  pipe,
  rad,
  sin,
  soft,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../inside/shapes';

/** What makes a room something other than a box: seats that go round, steps to nowhere in particular, arches, awnings, columns. */

const shiny: PartOptions = { gloss: 1 };

// ---- a seat that goes round

/**
 * A slab bent round the middle of a ring: from `a0` to `a1` degrees (0 is the back), `r0` to `r1` out from it, `y0` to
 * `y1` high, its upper edges taken off by `k`. The ring's middle is at zero.
 */
export function bentSlab(
  t: Tris,
  a0: number,
  a1: number,
  r0: number,
  r1: number,
  y0: number,
  y1: number,
  k = 0.04,
  n = Math.max(2, Math.ceil((a1 - a0) / 12)),
): void {
  // (Its cut, going round: inside low, inside high, outside high, outside low.)
  const cut: P2[] = [p(r0, y0), p(r0, y1 - k), p(r0 + k, y1), p(r1 - k, y1), p(r1, y1 - k), p(r1, y0)];
  const at = ([r, y]: P2, a: number): V3 => v(sin(rad(a)) * r, y, cos(rad(a)) * r);
  for (let i = 0; i < n; i++) {
    const [b0, b1] = [a0 + ((a1 - a0) * i) / n, a0 + ((a1 - a0) * (i + 1)) / n];
    const mid = rad((b0 + b1) / 2);
    cut.forEach((c, j) => {
      const d = cut[(j + 1) % cut.length]!;
      // (Square to this side of the cut, outwards.)
      const [nr, ny] = [-(d[1] - c[1]), d[0] - c[0]];
      facing(t, [at(c, b0), at(c, b1), at(d, b1), at(d, b0)], [sin(mid) * nr, ny, cos(mid) * nr]);
    });
  }
  for (const [a, s] of [
    [a0, -1],
    [a1, 1],
  ] as const)
    facing(
      t,
      cut.map((c) => at(c, a)),
      [cos(rad(a)) * s, 0, -sin(rad(a)) * s],
    );
}

export const curvedSofa = piece({
  id: 'in_curved_sofa',
  name: 'Seat that goes round',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: {
    r: size('How wide a ring', 1.5, 0.9, 3.5, 0.1),
    deg: size('How far round', 110, 40, 300, 10),
    skin: skin('one'),
    pillow: skin('two', 'Cushions'),
    kind: pick('Kind', ['sofa', 'bench'], 'sofa'),
    use: pick('For', ['rest', 'eat', 'watch'], 'rest'),
  },
  build(o, m) {
    const { r } = o;
    const half = o.deg / 2;
    const seats = Math.max(2, Math.round((rad(o.deg) * (r + 0.3)) / 0.68));
    const each = o.deg / seats;
    const soft0 = o.kind === 'sofa';
    // (Its zero is the middle of its back seat's front edge: the ring's own middle is `r` nearer.)
    m.at({ at: [0, 0, -r] }, () => {
      m.part(
        o.skin,
        (t) => {
          if (soft0) {
            bentSlab(t, -half, half, r, r + 0.72, 0.1, 0.34, 0.03);
            bentSlab(t, -half, half, r + 0.5, r + 0.78, 0.3, 0.88, 0.09);
          } else {
            bentSlab(t, -half, half, r, r + 0.46, 0.38, 0.46, 0.02);
            for (let i = 0; i <= seats; i++) {
              const a = -half + 4 + ((o.deg - 8) * i) / seats;
              bentSlab(t, a - 2, a + 2, r + 0.08, r + 0.38, 0, 0.39, 0.005, 1);
            }
          }
        },
        { gloss: soft0 ? 0.12 : 0.4 },
      );
      if (soft0)
        for (const odd of [0, 1])
          m.part(odd ? `${o.pillow}` : `${o.skin}+`, (t) => {
            for (let i = odd; i < seats; i += 2) {
              const a = -half + each * i;
              bentSlab(t, a + 1, a + each - 1, r - 0.02, r + 0.54, 0.32, 0.48, 0.06, 3);
              bentSlab(t, a + 1.5, a + each - 1.5, r + 0.42, r + 0.58, 0.46, 0.82, 0.06, 3);
            }
          });
      for (let i = 0; i < seats; i++) {
        const a = -half + each * (i + 0.5);
        const deep = soft0 ? 0.76 : 0.46;
        m.at({ at: [sin(rad(a)) * (r + deep / 2), 0, cos(rad(a)) * (r + deep / 2)], deg: a }, () => {
          const w = rad(each) * (r + deep / 2);
          m.solid(-w / 2, w / 2, -deep / 2, deep / 2, soft0 ? 0.85 : 0.46);
          m.place([0, soft0 ? 0.48 : 0.47, soft0 ? -0.1 : 0], o.use, 'sit');
        });
      }
    });
  },
});

// ---- steps

export const steps = piece({
  id: 'in_steps',
  name: 'Steps',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Width', 1.4, 0.6, 5, 0.1),
    h: size('Height', 0.6, 0.2, 2.8, 0.05),
    d: size('Length', 0.9, 0.3, 4, 0.05),
    top: size('A place at the top', 0.8, 0, 4, 0.1),
    skin: skin('wood'),
    carpet: skin('two', 'Carpet'),
    laid: yes('A carpet on it', true),
    rails: yes('Rails', false),
  },
  build(o, m) {
    const { w, h, d, top } = o;
    const n = Math.max(1, Math.round(h / 0.2));
    const [z0, z1] = [-(d + top) / 2, (d + top) / 2];
    const tread = (i: number): [number, number, number] => [
      ((i + 1) * h) / n,
      z0 + (i * d) / n,
      i === n - 1 ? z1 : z0 + ((i + 1) * d) / n,
    ];
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < n; i++) {
          const [y, a, b] = tread(i);
          if (b - a > 0.01) soft(t, -w / 2, w / 2, 0, y, a, b + (i < n - 1 ? 0.02 : 0), 0.02, true);
        }
      },
      { gloss: 0.4 },
    );
    if (o.laid)
      m.part(
        o.carpet,
        (t) => {
          for (let i = 0; i < n; i++) {
            const [y, a, b] = tread(i);
            const k = w * 0.34;
            const low = y - h / n;
            facing(
              t,
              [
                v(-k, y + 0.008, a - 0.008),
                v(k, y + 0.008, a - 0.008),
                v(k, y + 0.008, b),
                v(-k, y + 0.008, b),
              ],
              [0, 1, 0],
            );
            facing(
              t,
              [
                v(-k, low, a - 0.008),
                v(k, low, a - 0.008),
                v(k, y + 0.008, a - 0.008),
                v(-k, y + 0.008, a - 0.008),
              ],
              [0, 0, -1],
            );
          }
        },
        { gloss: 0, casts: false, crease: 0 },
      );
    if (o.rails)
      m.part(
        'brass',
        (t) => {
          for (const s of [-1, 1]) {
            const x = s * (w / 2 - 0.05);
            pipe(
              t,
              [v(x, 0.05, z0 + 0.04), v(x, 0.8, z0 + 0.04), v(x, h + 0.75, z0 + d), v(x, h, z0 + d)],
              0.025,
              6,
            );
          }
        },
        shiny,
      );
    if (d > 0.05) m.step(-w / 2, w / 2, z0, z0 + d, 0, h);
    if (top > 0) m.step(-w / 2, w / 2, z0 + d - 0.02, z1, h);
    // (From behind and from the side it is a block.)
    for (const s of [-1, 1]) m.solid(s * (w / 2) - 0.03, s * (w / 2) + 0.03, z0 + d * 0.5, z1, h - 0.02);
    if (h > 0.3) m.solid(-w / 2, w / 2, z1 - 0.06, z1, h - 0.02);
  },
});

// ---- arches, awnings, columns

/** An arch standing by itself, `w` clear between its feet, facing −z: `line` its inner edge, going over from the right. */
function archPieces(w: number, h: number, thick: number, n: number): { q: P2[]; i: number }[] {
  const r = w / 2;
  const up = Math.max(0.1, h - thick - r);
  // (Its feet in three stones each, then round over the top.)
  const line: [P2, P2][] = [];
  for (let i = 0; i <= 3; i++) line.push([p(r, (up * i) / 3), p(r + thick, (up * i) / 3)]);
  for (let i = 1; i < n; i++) {
    const a = (i / n) * 3.14159265;
    line.push([p(cos(a) * r, up + sin(a) * r), p(cos(a) * (r + thick), up + sin(a) * (r + thick))]);
  }
  for (let i = 3; i >= 0; i--) line.push([p(-r, (up * i) / 3), p(-r - thick, (up * i) / 3)]);
  return line.slice(1).map((b, i) => ({ q: [line[i]![0], line[i]![1], b[1], b[0]], i }));
}

export const arch = piece({
  id: 'in_arch',
  name: 'Arch',
  shelf: 'walls',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Way through', 1.4, 0.7, 6, 0.1),
    h: size('Height', 2.4, 1.2, 5, 0.1),
    thick: size('How thick', 0.26, 0.1, 0.8, 0.02),
    deep: size('How deep', 0.34, 0.1, 1.4, 0.02),
    skin: skin('one'),
    and: skin('trim', 'And'),
    kind: pick('Of', ['stones', 'plain', 'balloons', 'lights'], 'stones'),
  },
  build(o, m) {
    const { w, h, thick, deep } = o;
    const all = archPieces(w, h, thick, o.kind === 'plain' ? 14 : 11);
    if (o.kind === 'balloons') {
      for (const odd of [0, 1, 2])
        m.part(
          [o.skin, o.and, `${o.skin}+`][odd]!,
          (t) => {
            for (const { q, i } of all) {
              if (i % 3 !== odd) continue;
              const [x, y] = [(q[0]![0] + q[2]![0]) / 2, (q[0]![1] + q[2]![1]) / 2];
              for (const [dx, dz] of [
                [-0.4, -0.5],
                [0.45, -0.2],
                [0, 0.5],
              ] as const)
                egg(t, x + dx * thick, y, dz * deep, thick * 0.62);
            }
          },
          shiny,
        );
    } else
      for (const odd of o.kind === 'stones' ? [0, 1] : [0])
        m.part(
          odd ? o.and : o.skin,
          (t) => {
            for (const { q, i } of all) if (o.kind !== 'stones' || i % 2 === odd) stone(t, q, deep);
          },
          { gloss: 0.25, crease: o.kind === 'stones' ? 20 : 40 },
        );
    if (o.kind === 'lights') {
      m.part(
        'butter',
        (t) => {
          for (const { q } of all) {
            const [x, y] = [(q[0]![0] + q[1]![0]) / 2, (q[0]![1] + q[1]![1]) / 2];
            egg(t, x, Math.max(0.08, y), -deep / 2 - 0.02, 0.05);
          }
        },
        { glow: 1 },
      );
      m.lamp([0, h - 0.3, -deep], 'butter', 0.7, 3.5);
    }
    for (const s of [-1, 1])
      m.solid(
        s * (w / 2 + thick / 2) - thick / 2,
        s * (w / 2 + thick / 2) + thick / 2,
        -deep / 2,
        deep / 2,
        h * 0.7,
      );
  },
});
/** A block with four corners in the picture's plane, `deep` through. */
function stone(t: Tris, q: readonly P2[], deep: number): void {
  const [cx, cy] = [q.reduce((s, c) => s + c[0], 0) / 4, q.reduce((s, c) => s + c[1], 0) / 4];
  for (const s of [-1, 1])
    facing(
      t,
      q.map(([x, y]) => v(x, y, (s * deep) / 2)),
      [0, 0, s],
    );
  q.forEach((a, i) => {
    const b = q[(i + 1) % 4]!;
    const n: V3 = [(a[0] + b[0]) / 2 - cx, (a[1] + b[1]) / 2 - cy, 0];
    facing(
      t,
      [v(a[0], a[1], -deep / 2), v(b[0], b[1], -deep / 2), v(b[0], b[1], deep / 2), v(a[0], a[1], deep / 2)],
      n,
    );
  });
}
function egg(t: Tris, x: number, y: number, z: number, r: number): void {
  const q: Tris = [];
  lathe(q, [p(0, -r), p(r * 0.6, -r * 0.8), p(r, 0), p(r * 0.72, r * 0.72), p(0, r)], 8);
  for (let i = 0; i < q.length; i += 3) t.push(x + q[i]!, y + q[i + 1]!, z + q[i + 2]!);
}

/** Striped cloth sloping out from its back edge at 0, a scallop to every stripe. */
export function awningOn(
  m: RoomMaker,
  w: number,
  out: number,
  a: string,
  b: string,
  n: number,
  drop = 0.35,
): void {
  const each = w / n;
  for (const odd of [0, 1])
    m.part(
      odd ? b : a,
      (t) => {
        for (let i = odd; i < n; i += 2) {
          const [x0, x1] = [-w / 2 + i * each, -w / 2 + (i + 1) * each];
          const c = (x0 + x1) / 2;
          const lip = [v(x0, -drop, -out)];
          for (const k of [0, 30, 60, 90, 120, 150, 180])
            lip.push(v(c - cos(rad(k)) * (each / 2), -drop - 0.06 - sin(rad(k)) * 0.1, -out));
          lip.push(v(x1, -drop, -out));
          const cloth = [v(x0, 0, 0), v(x1, 0, 0), v(x1, -drop, -out), v(x0, -drop, -out)];
          // (Seen from above, and from under it.)
          for (const s of [1, -1]) {
            facing(
              t,
              cloth.map(([x, y, z]) => v(x, y + (s - 1) * 0.008, z)),
              [0, s, -0.3 * s],
            );
            facing(
              t,
              lip.map(([x, y, z]) => v(x, y, z - (s - 1) * 0.006)),
              [0, 0, -s],
            );
          }
        }
      },
      { gloss: 0.12, crease: 20 },
    );
}
export const awning = piece({
  id: 'in_awning',
  name: 'Awning',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 2.4, 0.8, 12, 0.1),
    out: size('Comes out', 0.8, 0.3, 2, 0.05),
    a: skin('one'),
    b: skin('snow', 'And'),
  },
  build(o, m) {
    awningOn(m, o.w, o.out, o.a, o.b, Math.max(3, Math.round(o.w / 0.36) | 1));
  },
});

export const column = piece({
  id: 'in_column',
  name: 'Column',
  shelf: 'walls',
  zero: 'middle',
  solid: 'round',
  params: {
    h: size('Height', 3, 0.6, 5.5, 0.1),
    r: size('How thick', 0.17, 0.08, 0.5, 0.01),
    skin: skin('ivory'),
    n: count('Sides', 14, 6, 20),
  },
  build(o, m) {
    const { h, r } = o;
    m.part(
      o.skin,
      (t) =>
        lathe(
          t,
          [
            ...[p(0, 0), p(r * 1.45, 0), p(r * 1.45, r * 0.4), p(r * 1.12, r * 0.7), p(r, r * 1.2)],
            ...[p(r * 0.86, h - r * 1.3), p(r * 1.1, h - r * 0.8), p(r * 1.1, h - r * 0.6)],
            ...[p(r * 1.5, h - r * 0.25), p(r * 1.5, h), p(0, h)],
          ],
          o.n,
        ),
      { gloss: 0.4 },
    );
  },
});
