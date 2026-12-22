import {
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  OctahedronGeometry,
} from 'three';
import { mergeGeometries, painted } from './geom';

/**
 * The warm lands' trees (City Life, feature 6): palms and jungle for the islands, palms and cacti for the
 * desert. Drawn as the game's conifers and broadleaves are, toys of a few dozen triangles instanced by the
 * thousand, each with a far model of a dozen or so.
 */
const T = {
  bark: new Color('#a5835a'),
  barkDark: new Color('#8a6b47'),
  frond: new Color('#72bd55'),
  frondLight: new Color('#9ad665'),
  nut: new Color('#8a5a32'),
  jungle: new Color('#5cab54'),
  jungleLight: new Color('#86c95c'),
  trunk: new Color('#7a5a3c'),
  cactus: new Color('#7fbb77'),
  cactusLight: new Color('#a0d38a'),
  bloom: new Color('#f07fa0'),
  straw: new Color('#cdb36c'),
};

/** Triangles from corners listed three at a time, flat shaded, in one colour. */
function facets(points: number[], color: Color): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  g.computeVertexNormals();
  g.setAttribute('uv', new BufferAttribute(new Float32Array((points.length / 3) * 2), 2));
  return painted(g, color);
}

/**
 * A palm's crown: fronds that rise a little from the top and bend down, each a folded blade seen from above
 * and below. `n` of them round the head at (x, y, z).
 */
function fronds(n: number, x: number, y: number, z: number, long: number, turn: number, color: Color) {
  const p: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const reach = long * (i % 2 ? 0.88 : 1);
    const at = (r: number, up: number, side: number): [number, number, number] => [
      x + c * r - s * side,
      y + up,
      z + s * r + c * side,
    ];
    const root = at(0.1, 0, 0);
    const mid = at(reach * 0.52, 0.42, 0);
    const tip = at(reach, -0.85, 0);
    const left = at(reach * 0.55, 0.05, 0.52);
    const right = at(reach * 0.55, 0.05, -0.52);
    // Above, wound to face the sky; then the same again turned over.
    for (const [q, r, u] of [
      [root, left, mid],
      [mid, left, tip],
      [root, mid, right],
      [mid, tip, right],
    ] as const) {
      p.push(...q, ...r, ...u);
    }
    p.push(...root, ...tip, ...left, ...root, ...right, ...tip);
  }
  return facets(p, color);
}

export function palmGeometry(): BufferGeometry {
  // A trunk that leans, in two pieces.
  const low = painted(new CylinderGeometry(0.19, 0.3, 2.7, 5, 1, true), T.barkDark);
  low.rotateZ(-0.09).translate(0.12, 1.3, 0);
  const high = painted(new CylinderGeometry(0.15, 0.2, 2.9, 5, 1, true), T.bark);
  high.rotateZ(-0.2).translate(0.52, 4.0, 0);
  const nuts = painted(new OctahedronGeometry(0.3, 0), T.nut);
  nuts.translate(0.84, 5.2, 0);
  return mergeGeometries([
    low,
    high,
    nuts,
    fronds(6, 0.82, 5.42, 0, 2.5, 0.2, T.frond),
    fronds(4, 0.82, 5.62, 0, 1.7, 0.75, T.frondLight),
  ]);
}

export function palmLow(): BufferGeometry {
  const trunk = painted(new CylinderGeometry(0.2, 0.3, 5.4, 3, 1, true).rotateZ(-0.12), T.bark);
  trunk.translate(0.4, 2.7, 0);
  return mergeGeometries([
    trunk,
    painted(new ConeGeometry(2.3, 1.5, 6, 1, true).translate(0.8, 5.1, 0), T.frond),
  ]);
}

export function jungleGeometry(): BufferGeometry {
  const trunk = painted(new CylinderGeometry(0.2, 0.34, 2.6, 5, 1, true).translate(0, 1.3, 0), T.trunk);
  const crown = painted(new IcosahedronGeometry(2.25, 0).scale(1.05, 0.68, 1.05), T.jungle);
  const tuft = painted(new IcosahedronGeometry(1.35, 0).scale(1, 0.75, 1), T.jungleLight);
  crown.translate(0, 3.5, 0);
  tuft.translate(0.75, 4.55, 0.35);
  return mergeGeometries([trunk, crown, tuft]);
}

export function jungleLow(): BufferGeometry {
  return mergeGeometries([
    painted(new OctahedronGeometry(2.4, 0).scale(1, 0.85, 1).translate(0, 3.6, 0), T.jungle),
  ]);
}

/** A six-sided stem with a rounded top, from `y0` to `y1`. */
function stem(x: number, z: number, y0: number, y1: number, r: number): BufferGeometry[] {
  return [
    painted(new CylinderGeometry(r, r * 0.94, y1 - y0, 6, 1, true).translate(x, (y0 + y1) / 2, z), T.cactus),
    painted(new ConeGeometry(r, r * 1.1, 6, 1, true).translate(x, y1 + r * 0.55, z), T.cactusLight),
  ];
}

export function cactusGeometry(): BufferGeometry {
  const elbow = (x: number, y: number) =>
    painted(
      new CylinderGeometry(0.27, 0.27, 0.95, 5, 1, true).rotateZ(Math.PI / 2).translate(x, y, 0),
      T.cactus,
    );
  const tuft = (x: number, z: number, s: number) =>
    painted(
      new ConeGeometry(0.55 * s, 0.95 * s, 4, 1, true).rotateX(Math.PI).translate(x, 0.45 * s, z),
      T.straw,
    );
  return mergeGeometries([
    ...stem(0, 0, 0, 4.7, 0.46),
    elbow(0.75, 2.0),
    ...stem(1.15, 0, 1.8, 3.6, 0.3),
    elbow(-0.7, 2.6),
    ...stem(-1.1, 0, 2.4, 3.7, 0.28),
    painted(new OctahedronGeometry(0.24, 0).translate(0, 5.3, 0), T.bloom),
    tuft(1.5, 1.3, 1),
    tuft(-1.2, -1.5, 0.8),
  ]).scale(1.2, 1.2, 1.2);
}

export function cactusLow(): BufferGeometry {
  return mergeGeometries([
    painted(new CylinderGeometry(0.4, 0.46, 5, 4, 1, true).translate(0, 2.5, 0), T.cactus),
    painted(
      new CylinderGeometry(0.5, 0.5, 2.5, 3, 1, true).rotateZ(Math.PI / 2).translate(0, 2.4, 0),
      T.cactus,
    ),
  ]);
}
