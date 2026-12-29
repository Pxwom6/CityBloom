/**
 * A find in its pit without a browser: `npx tsx scripts/dev/digs/findpic.ts out.png ship [views] [--quality phone] [--w 760]`.
 * A view is `state:free:where[@seconds]`, with commas between: `4:all:map@9`, `3:0:foot`, or from a place of your own,
 * `4:0:x/y/z/x/y/z` (the eye, then what it looks at). Flat light and one shadow: for shapes and colours.
 * `hall:digship` in place of a find is its hall, or any building of the kit, by its recipe: the state is 6 for as it is
 * close up, 7 for from afar and 8 for on the skyline.
 */
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { Color, InstancedMesh, Matrix4, Mesh, PerspectiveCamera, Vector3 } from 'three';
import type { Quality } from '../../../src/client/settings';
import { FINDS, type FindId } from '../../../src/data/dig';
import { KINDS } from '../../../src/render/dig/finds';
import { DEEPEST, floorAt, pitModel } from '../../../src/render/dig/pit';
import { TRI_FAR, TRI_NEAR, TRI_SKY } from '../../../src/models/baked';
import { colourOf, linear } from '../../../src/models/kit/colours';
import { Maker } from '../../../src/models/kit/piece';
import { PIECES } from '../../../src/models/kit/pieces';
import { makeUse, readSettings, type Recipe } from '../../../src/models/kit/recipe';

const [out, find, asked = '4:all:map@9'] = process.argv.slice(2).filter((a) => !a.startsWith('--')) as [string, FindId, string]; // prettier-ignore
const opt = (name: string, or: string): string => {
  const k = process.argv.indexOf(`--${name}`);
  return k < 0 ? or : process.argv[k + 1]!;
};
const quality = opt('quality', 'high') as Quality;
const W = Number(opt('w', '760'));
const H = Math.round((W * 390) / 844);
const across = Number(opt('across', '2'));

/** Places to look from: the eye, and what it looks at. */
const FROM: Record<string, readonly number[]> = {
  map: [-13, 21, -25, 1.5, 0, 7],
  high: [-60, 90, -110, 1, -2, 6],
  side: [-3, 7, -20, 1, 2.5, 10],
  back: [18, 15, 34, 2, 0, 9],
  foot: [-13.5, DEEPEST + 2.6, -7, 0, DEEPEST + 2, 8],
  near: [-3, DEEPEST + 2.4, -4, 1.5, DEEPEST + 2.6, 9],
  bow: [-17, DEEPEST + 2.2, 5, -4, DEEPEST + 2.4, 9.5],
  stern: [18.5, DEEPEST + 2.4, 2, 9, DEEPEST + 2.2, 9.5],
};

type Tri = { p: Float32Array; c: Float32Array; n: number };
const hall = find.startsWith('hall:')
  ? ((await import(`../../../src/models/recipes/${find.slice(5)}`)) as { default: Recipe }).default
  : null;
/** A building of the kit on its lawn, near, far or on the skyline. */
function building(r: Recipe, level: number): Tri {
  const m = new Maker(true);
  const counts: Record<string, number> = {};
  for (const u of r.pieces) {
    const piece = PIECES.get(u.p)!;
    const was = m.parts.length;
    const o = readSettings(piece, u.o);
    makeUse(m, u, () => piece.build(o, m));
    for (const p of m.parts.slice(was))
      if ((p.on ?? 7) & level) counts[u.p] = (counts[u.p] ?? 0) + p.tris.length / 9;
  }
  const pos: number[] = [];
  const col: number[] = [];
  for (const p of m.parts) {
    if (!((p.on ?? 7) & level)) continue;
    const c = linear(p.own ?? colourOf(r, p.role));
    for (let i = 0; i < p.tris.length; i += 3) {
      pos.push(p.tris[i]!, p.tris[i + 1]!, p.tris[i + 2]!);
      col.push(...c);
    }
  }
  const n = pos.length / 9;
  for (const [x, z] of [
    [-90, -90],
    [-90, 90],
    [90, 90],
    [-90, -90],
    [90, 90],
    [90, -90],
  ] as const) {
    // prettier-ignore
    pos.push(x, -0.05, z);
    col.push(0.2, 0.42, 0.12);
  }
  console.log(`${r.id}: ${n} triangles; ${Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`); // prettier-ignore
  return { p: Float32Array.from(pos), c: Float32Array.from(col), n: pos.length / 9 };
}
function gather(state: number, free: number, secs: number, from: readonly number[]): Tri {
  const pos: number[] = [];
  const col: number[] = [];
  const kind = KINDS[find];
  const pit = pitModel(state, kind.bones);
  for (const v of pit.pos) pos.push(v);
  for (const v of pit.col) col.push(v);
  // The lawn round it, but for the hole.
  const lawn = (x0: number, z0: number, x1: number, z1: number) => {
    for (const [x, z] of [
      [x0, z0],
      [x0, z1],
      [x1, z1],
      [x0, z0],
      [x1, z1],
      [x1, z0],
    ] as const) {
      // prettier-ignore
      pos.push(x, 0, z);
      col.push(0.2, 0.42, 0.12);
    }
  };
  for (let x = -24; x < 24; x += 0.5)
    for (let z = -20; z < 20; z += 0.5)
      if (floorAt(state, x + 0.25, z + 0.25) === null) lawn(x, z, x + 0.5, z + 0.5);
  for (const [x0, z0, x1, z1] of [[-90, -20, -24, 20], [24, -20, 90, 20], [-90, 20, 90, 90], [-90, -90, 90, -20]] as const) lawn(x0, z0, x1, z1); // prettier-ignore
  const show = kind.show(state, secs > 0 ? free & ~1 : free, quality);
  const camera = new PerspectiveCamera(50, W / H, 0.1, 800);
  camera.position.set(from[0]!, from[1]!, from[2]!);
  const foot = from[1]! < 0;
  show.lookFrom(foot ? { x: from[0]!, z: from[2]! } : null);
  // (What somebody down there does to it, if it has such a thing: `--played '{"bow":1}'`.)
  if ('played' in show) Object.assign(show.played as object, JSON.parse(opt('played', '{}')) as object);
  show.update(0.01, camera);
  if (secs > 0) {
    show.set(free);
    for (let t = 0; t < secs; t += 1 / 30) show.update(1 / 30, camera);
  }
  show.group.updateMatrixWorld(true);
  show.group.traverse((o) => {
    if (o instanceof InstancedMesh && o.visible) {
      // What flies: earth and steam.
      const p = o.geometry.getAttribute('position');
      const m = new Matrix4();
      const c = new Color();
      for (let k = 0; k < o.count; k++) {
        o.getMatrixAt(k, m);
        if (o.instanceColor) o.getColorAt(k, c);
        else c.set(0.95, 0.97, 1);
        for (let i = 0; i < p.count; i++) {
          const v = new Vector3(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(m).applyMatrix4(o.matrixWorld);
          pos.push(v.x, v.y, v.z);
          col.push(c.r, c.g, c.b);
        }
      }
    }
    if (!(o instanceof Mesh) || o instanceof InstancedMesh || !o.visible) return;
    const p = o.geometry.getAttribute('position');
    const c = o.geometry.getAttribute('color');
    const index = o.geometry.getIndex();
    const { count } = index ? o.geometry.drawRange : p;
    for (let k = 0; k < Math.min(count, index?.count ?? p.count); k++) {
      const i = index ? index.getX(k) : k;
      const v = new Vector3(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(o.matrixWorld);
      pos.push(v.x, v.y, v.z);
      col.push(c.getX(i), c.getY(i), c.getZ(i));
    }
  });
  console.log(`${find} state ${state}, free ${free}: ${show.triangles} triangles (${quality}${foot ? ', on foot' : ''})`); // prettier-ignore
  return { p: Float32Array.from(pos), c: Float32Array.from(col), n: pos.length / 9 };
}

type V = readonly [number, number, number];
type Put = (px: number, depth: number, tri: number) => void;
function raster(
  n: number,
  at: (i: number, k: number) => readonly number[],
  w: number,
  h: number,
  put: Put,
): void {
  for (let i = 0; i < n; i++) {
    const [a, b, c] = [at(i, 0), at(i, 1), at(i, 2)];
    if (a[2]! <= 0 || b[2]! <= 0 || c[2]! <= 0) continue;
    const area = (b[0]! - a[0]!) * (c[1]! - a[1]!) - (c[0]! - a[0]!) * (b[1]! - a[1]!);
    if (Math.abs(area) < 1e-7) continue;
    const [x0, x1] = [Math.max(0, Math.ceil(Math.min(a[0]!, b[0]!, c[0]!) - 0.5)), Math.min(w - 1, Math.floor(Math.max(a[0]!, b[0]!, c[0]!) - 0.5))]; // prettier-ignore
    const [y0, y1] = [Math.max(0, Math.ceil(Math.min(a[1]!, b[1]!, c[1]!) - 0.5)), Math.min(h - 1, Math.floor(Math.max(a[1]!, b[1]!, c[1]!) - 0.5))]; // prettier-ignore
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const [px, py] = [x + 0.5, y + 0.5];
        const v = ((px - a[0]!) * (c[1]! - a[1]!) - (c[0]! - a[0]!) * (py - a[1]!)) / area;
        const u = ((b[0]! - a[0]!) * (py - a[1]!) - (px - a[0]!) * (b[1]! - a[1]!)) / area;
        if (v < 0 || u < 0 || u + v > 1) continue;
        put(y * w + x, a[2]! * (1 - u - v) + b[2]! * v + c[2]! * u, i);
      }
  }
}

const SUN = new Vector3(-0.45, 1, -0.75).normalize();
const [SU, SV] = [new Vector3(SUN.z, 0, -SUN.x).normalize(), new Vector3()];
SV.crossVectors(SUN, SU);

function shoot(view: string): Uint8Array {
  const [, s, f, where, secs] = /^(\d):(\w+):([^@]+)(?:@([\d.]+))?$/.exec(view)!;
  const state = Number(s);
  const n = state > 4 || hall ? 0 : FINDS[find].pieces[state - 1]!;
  const free = f === 'all' ? 2 ** n - 1 : Number(f);
  const from = FROM[where!] ?? where!.split('/').map(Number);
  const t = hall
    ? building(hall, state === 7 ? TRI_FAR : state === 8 ? TRI_SKY : TRI_NEAR)
    : gather(state, free, Number(secs ?? 0), from);
  const at = (i: number, k: number) => [t.p[i * 9 + k * 3]!, t.p[i * 9 + k * 3 + 1]!, t.p[i * 9 + k * 3 + 2]!] as const; // prettier-ignore
  const S = 1100;
  const shade = new Float32Array(S * S).fill(-1e9);
  const cast = ([x, y, z]: readonly [number, number, number]) => [(x * SU.x + y * SU.y + z * SU.z) * (S / 70) + S / 2, (x * SV.x + y * SV.y + z * SV.z) * (S / 70) + S / 2, x * SUN.x + y * SUN.y + z * SUN.z + 200]; // prettier-ignore
  raster(
    t.n,
    (i, k) => cast(at(i, k)),
    S,
    S,
    (p, d) => (shade[p] = Math.max(shade[p]!, d)),
  );
  const eye = new Vector3(from[0], from[1], from[2]);
  const look = new Vector3(from[3], from[4], from[5]).sub(eye).normalize();
  const right = new Vector3().crossVectors(look, new Vector3(0, 1, 0)).normalize();
  const up = new Vector3().crossVectors(right, look);
  const focal = H / 2 / Math.tan((50 * Math.PI) / 360);
  // (Whatever reaches behind the eye is cut off before it.)
  const near = 0.15;
  const cut: { p: V[]; i: number }[] = [];
  for (let i = 0; i < t.n; i++) {
    const p = [0, 1, 2].map((k) => at(i, k));
    const d = p.map(([x, y, z]) => (x - eye.x) * look.x + (y - eye.y) * look.y + (z - eye.z) * look.z - near);
    if (d.every((v) => v <= 0)) continue;
    if (d.every((v) => v > 0)) {
      cut.push({ p, i });
      continue;
    }
    const q: V[] = [];
    p.forEach((v, k) => {
      const m = (k + 1) % 3;
      if (d[k]! > 0) q.push(v);
      if (d[k]! > 0 === d[m]! > 0) return;
      const f = d[k]! / (d[k]! - d[m]!);
      const w = p[m]!;
      q.push([v[0] + (w[0] - v[0]) * f, v[1] + (w[1] - v[1]) * f, v[2] + (w[2] - v[2]) * f]);
    });
    for (let k = 1; k + 1 < q.length; k++) cut.push({ p: [q[0]!, q[k]!, q[k + 1]!], i });
  }
  const seen = ([x, y, z]: V) => {
    const [a, b, c] = [x - eye.x, y - eye.y, z - eye.z];
    const d = a * look.x + b * look.y + c * look.z;
    if (d < near * 0.9) return [0, 0, -1];
    return [W / 2 + ((a * right.x + b * right.y + c * right.z) / d) * focal, H / 2 - ((a * up.x + b * up.y + c * up.z) / d) * focal, 1 / d]; // prettier-ignore
  };
  const depth = new Float32Array(W * H);
  const which = new Int32Array(W * H).fill(-1);
  raster(
    cut.length,
    (i, k) => seen(cut[i]!.p[k]!),
    W,
    H,
    (p, d, one) => {
      if (d <= depth[p]!) return;
      const { i } = cut[one]!;
      // (Seen from behind: it isn't drawn, as in the game.)
      const [a, b, c] = [at(i, 0), at(i, 1), at(i, 2)];
      const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
      const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
      const nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if ((eye.x - a[0]) * nx + (eye.y - a[1]) * ny + (eye.z - a[2]) * nz <= 0) return;
      depth[p] = d;
      which[p] = i;
    },
  );
  const pic = new Uint8Array(W * H * 3);
  for (let p = 0; p < W * H; p++) {
    const i = which[p]!;
    let rgb = [0.36, 0.62, 0.86];
    if (i >= 0) {
      const [a, b, c] = [at(i, 0), at(i, 1), at(i, 2)];
      const nrm = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2])).normalize(); // prettier-ignore
      const z = 1 / depth[p]!;
      const [sx, sy] = [((p % W) + 0.5 - W / 2) / focal, (H / 2 - Math.floor(p / W) - 0.5) / focal];
      const w = eye
        .clone()
        .addScaledVector(look, z)
        .addScaledVector(right, sx * z)
        .addScaledVector(up, sy * z);
      const q = cast([w.x + nrm.x * 0.06, w.y + nrm.y * 0.06, w.z + nrm.z * 0.06]);
      const [qx, qy] = [Math.floor(q[0]!), Math.floor(q[1]!)];
      const inside = qx >= 0 && qy >= 0 && qx < S && qy < S;
      const lit = !inside || q[2]! > shade[qy * S + qx]! - 0.12 ? 1 : 0;
      const sun = Math.max(0, nrm.dot(SUN)) * lit * 1.15;
      const sky = 0.42 + 0.2 * nrm.y;
      rgb = [0, 1, 2].map((k) => t.c[i * 9 + k]! * (sun * [1, 0.95, 0.85][k]! + sky * [0.95, 1, 1.12][k]!));
    }
    for (let k = 0; k < 3; k++) {
      const v = Math.max(0, Math.min(1, rgb[k]!));
      pic[p * 3 + k] = Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
    }
  }
  return pic;
}

const pics = asked.split(',').map(shoot);
const cols = Math.min(across, pics.length);
const rows = Math.ceil(pics.length / cols);
const [TW, TH] = [cols * (W + 6) - 6, rows * (H + 6) - 6];
const raw = Buffer.alloc((TW * 3 + 1) * TH, 255);
for (let y = 0; y < TH; y++) raw[y * (TW * 3 + 1)] = 0;
pics.forEach((pic, k) => {
  const [ox, oy] = [(k % cols) * (W + 6), Math.floor(k / cols) * (H + 6)];
  for (let y = 0; y < H; y++)
    raw.set(pic.subarray(y * W * 3, (y + 1) * W * 3), (oy + y) * (TW * 3 + 1) + 1 + ox * 3);
});
const table = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (b: Buffer) =>
  (b.reduce((c, x) => table[(c ^ x) & 255]! ^ (c >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0;
const chunk = (name: string, d: Buffer) => {
  const b = Buffer.alloc(12 + d.length);
  b.writeUInt32BE(d.length, 0);
  b.write(name, 4, 'latin1');
  d.copy(b, 8);
  b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length);
  return b;
};
const head = Buffer.alloc(13);
head.writeUInt32BE(TW, 0);
head.writeUInt32BE(TH, 4);
head[8] = 8;
head[9] = 2;
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])); // prettier-ignore
