import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  type MeshLambertMaterial,
} from 'three';
import type { ClientWorld } from '../client/world';
import {
  FINE_M,
  FINE_SIZE,
  LAND_M,
  fenceOf,
  fineAt,
  fineKey,
  landAt,
  toWorld,
  type ParkFrame,
  type ParkLayout,
} from '../sim/park/plan';
import { Drape, PAINT, type Pt } from './drape';
import { GeoBuffer, mergeChunks } from './geoBuffer';
import { dress, gem, layBed, mowLawn, outdoors, pools } from './parkTrim';
import type { WeatherUniforms } from './weather';

/** Two tiles, turn about, and the light edge round them. */
const TILES = [new Color('#efc894'), new Color('#e9bb82')] as const;
const EDGE = new Color('#fff4de');
/** The path lies this far above the grass and a coaster's gravel, and its edge above that (m). */
export const LIFT = 0.15;
const EDGE_WIDE = 0.4;
/** An outer corner is cut this far back from the point (m). */
const ROUND = 1.3;

const POST = new Color('#fffaf0');
const RAIL = new Color('#ffffff');
/** The fence's lamps, turn about: a string of coloured lights round the park after dark. */
const LAMPS = ['#ff5a6e', '#ffd23f', '#3fc6a8', '#5aa9ff', '#c58bff'].map((h) => new Color(h));
/** From one post to the next (m), and how high they are. */
const STEP = 4;
const HIGH = 1.25;

type Part = 'lawn' | 'beds' | 'paths' | 'fence' | 'lamps' | 'strings' | 'trim' | 'cloth';
const PARTS: readonly Part[] = ['lawn', 'beds', 'paths', 'fence', 'lamps', 'strings', 'trim', 'cloth'];
/** What shines: seen from as far as the fence is, and in no shadow. */
const LIT: ReadonlySet<Part> = new Set(['lamps', 'strings']);
const FINE: ReadonlySet<Part> = new Set(['fence', 'lamps', 'strings', 'cloth']);
/** Farther off than this the fence, its lamps and the flags are finer than a pixel (m). */
const SEEN = 1100;

/** What lies and stands on the park's field: lawn, gravel, paths, and all that goes round it. */
export class ParkGround {
  readonly group = new Group();
  private readonly mat: MeshLambertMaterial;
  private readonly cloth: MeshLambertMaterial;
  private lampMat = new MeshBasicMaterial({ vertexColors: true });
  private readonly meshes = new Map<Part, Mesh>();
  private readonly dark = { value: 0 };
  /** Light on the ground round the rides and along the paths, after dark. */
  private readonly glow = new Mesh(
    new BufferGeometry(),
    new MeshBasicMaterial({
      vertexColors: true,
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );
  private near = true;
  /** Triangles, for the tests' numbers. */
  triangles = 0;

  constructor(
    private world: ClientWorld,
    private weather: WeatherUniforms,
  ) {
    this.group.name = 'park-ground';
    this.mat = outdoors(weather, this.dark);
    this.cloth = outdoors(weather, this.dark, true);
    this.glow.name = 'park-glow';
    this.glow.renderOrder = 2;
    this.group.add(this.glow);
  }

  /** The fence, and the hedges, poles and tubs along it, in the city's own metres: for whoever walks into them. */
  readonly standing = new Map<Part, Float32Array>();
  /** The same of what is laid on the grass, paths and gravel: for their feet. */
  readonly laid = new Map<Part, Float32Array>();

  private put(which: Part, buf: GeoBuffer): void {
    if (which === 'fence' || which === 'trim') this.standing.set(which, buf.pos.slice(0, buf.n * 3));
    if (which === 'paths' || which === 'beds') this.laid.set(which, buf.pos.slice(0, buf.n * 3));
    const old = this.meshes.get(which);
    if (old) {
      this.group.remove(old);
      this.triangles -= old.geometry.getAttribute('position').count / 3;
      old.geometry.dispose();
      this.meshes.delete(which);
    }
    if (!buf.n) return;
    const mat = LIT.has(which) ? this.lampMat : which === 'cloth' ? this.cloth : this.mat;
    const mesh = new Mesh(mergeChunks([buf.trimmed()]), mat);
    mesh.receiveShadow = !LIT.has(which);
    mesh.castShadow = which === 'fence' || which === 'trim' || which === 'cloth';
    mesh.name = `park-${which}`;
    this.triangles += buf.n / 3;
    this.meshes.set(which, mesh);
    this.group.add(mesh);
  }

  /** What is worth drawing from so far away; and a data map colours the ground itself. */
  show(away: number, mapOn: boolean): void {
    this.near = away < SEEN && !mapOn;
    for (const [which, mesh] of this.meshes)
      mesh.visible = which === 'lawn' ? !mapOn : FINE.has(which) ? away < SEEN : true;
  }

  /** By day the lamps are painted balls, after dark they shine. */
  light(night: number): void {
    this.lampMat.color.setScalar(0.8 + night * 1.6);
    this.dark.value = night;
    // (Snow throws the light back: half as much of it is as bright.)
    this.glow.material.color.setScalar(night * (0.22 - 0.11 * this.weather.uSnow.value));
    this.glow.visible = night > 0.03 && this.near;
  }

  clear(): void {
    for (const w of PARTS) this.put(w, new GeoBuffer(1));
    this.glow.geometry.dispose();
    this.glow.geometry = new BufferGeometry();
  }

  /** The lawn, over the whole field. */
  drawLawn(park: ParkLayout, f: ParkFrame): void {
    const buf = new GeoBuffer(8192);
    mowLawn(new Drape(buf, this.world.ground), park, f);
    this.put('lawn', buf);
  }

  /** Whatever fits in between what is built: gravel under the coasters, hedges, flags, flowers and trees. */
  drawTrim(park: ParkLayout, f: ParkFrame): void {
    const beds = new GeoBuffer(4096);
    const lay = new Drape(beds, this.world.ground);
    for (const t of park.things.values()) if (t.kind === 'coaster') layBed(lay, f, t);
    this.put('beds', beds);
    const [solid, cloth, lamps] = [new GeoBuffer(8192), new GeoBuffer(2048), new GeoBuffer(2048)];
    const height = (x: number, z: number) => this.world.ground.h(x, z);
    dress({ solid, cloth, lamps }, park, f, height);
    this.put('trim', solid);
    this.put('cloth', cloth);
    this.put('strings', lamps);
    this.glow.geometry.dispose();
    this.glow.geometry = pools(park, f, height) ?? new BufferGeometry();
  }

  drawPaths(park: ParkLayout, f: ParkFrame): void {
    const buf = new GeoBuffer(4096);
    const lay = new Drape(buf, this.world.ground);
    const at = (u: number, v: number): Pt => {
      const p = toWorld(f, u, v);
      return lay.pt(p.x, p.z);
    };
    const on = (a: number, b: number) => {
      const k = fineKey(a, b);
      // (The gate stands on its own floor, and the path goes on under it.)
      return (k >= 0 && park.paths[k] === 1) || (b === 0 && a >= -2 && a < 2);
    };
    for (let k = 0; k < FINE_SIZE; k++) {
      if (!park.paths[k]) continue;
      const [a, b] = fineAt(k);
      const [u0, v0, u1, v1] = [a * FINE_M, b * FINE_M, (a + 1) * FINE_M, (b + 1) * FINE_M];
      const [n, e, s, w] = [on(a, b - 1), on(a + 1, b), on(a, b + 1), on(a - 1, b)];
      // Round the square, with a corner cut where two of its sides are on the grass.
      const ring: [number, number][] = [];
      const corner = (
        cut: boolean,
        u: number,
        v: number,
        before: [number, number],
        after: [number, number],
      ) =>
        cut
          ? ring.push([u + before[0] * ROUND, v + before[1] * ROUND], [u + after[0] * ROUND, v + after[1] * ROUND]) // prettier-ignore
          : ring.push([u, v]);
      corner(!n && !w, u0, v0, [0, 1], [1, 0]);
      corner(!n && !e, u1, v0, [-1, 0], [0, 1]);
      corner(!s && !e, u1, v1, [0, -1], [-1, 0]);
      corner(!s && !w, u0, v1, [1, 0], [0, -1]);
      lay.face(
        ring.map(([u, v]) => at(u, v)),
        LIFT,
        TILES[(((a + b) % 2) + 2) % 2]!,
      );
      // The light edge along whatever side of the ring has grass beside it.
      const [cu, cv] = [(u0 + u1) / 2, (v0 + v1) / 2];
      ring.forEach(([pu, pv], i) => {
        const [qu, qv] = ring[(i + 1) % ring.length]!;
        const [mu, mv] = [(pu + qu) / 2 - cu, (pv + qv) / 2 - cv];
        const side = Math.abs(mu) > Math.abs(mv) + 0.01 ? (mu > 0 ? e : w) : Math.abs(mv) > Math.abs(mu) + 0.01 ? (mv > 0 ? s : n) : false; // prettier-ignore
        if (side) return;
        const by = EDGE_WIDE / Math.max(0.1, Math.hypot(mu, mv));
        const inn = (u: number, v: number): [number, number] => [u + (cu - u) * by, v + (cv - v) * by];
        lay.face([at(pu, pv), at(qu, qv), at(...inn(qu, qv)), at(...inn(pu, pv))], LIFT + 0.05, EDGE, PAINT);
      });
    }
    this.put('paths', buf);
  }

  drawFence(park: ParkLayout, f: ParkFrame): void {
    const buf = new GeoBuffer(8192);
    const lamps = new GeoBuffer(4096);
    const g = this.world.ground;
    const spot = (u: number, v: number) => {
      const p = toWorld(f, u, v);
      return { x: p.x, z: p.z, y: Math.max(0, g.h(p.x, p.z)) };
    };
    const seen = new Set<string>();
    let n = 0;
    for (const [u0, v0, u1, v1] of fenceOf(park.land)) {
      const long = Math.hypot(u1 - u0, v1 - v0);
      const parts = Math.round(long / STEP);
      let was: ReturnType<typeof spot> | null = null;
      for (let i = 0; i <= parts; i++) {
        const [u, v] = [u0 + ((u1 - u0) * i) / parts, v0 + ((v1 - v0) * i) / parts];
        const p = spot(u, v);
        const key = `${Math.round(u)},${Math.round(v)}`;
        if (!seen.has(key)) {
          seen.add(key);
          box(buf, p.x, p.y - 0.3, p.z, 0.13, HIGH + 0.3, f.angle, POST);
          gem(lamps, { x: p.x, y: p.y + HIGH + 0.16, z: p.z }, 0.21, LAMPS[n++ % LAMPS.length]!);
        }
        if (was) for (const h of [0.45, 0.95]) rail(buf, was, p, h);
        was = p;
      }
    }
    this.put('fence', buf);
    this.put('lamps', lamps);
  }
}

/** An upright box. */
function box(out: GeoBuffer, x: number, y: number, z: number, r: number, h: number, angle: number, c: Color) {
  const [cos, sin] = [Math.cos(angle) * r, Math.sin(angle) * r];
  const at = [
    [x - cos + sin, z - sin - cos],
    [x + cos + sin, z + sin - cos],
    [x + cos - sin, z + sin + cos],
    [x - cos - sin, z - sin + cos],
  ] as const;
  for (let i = 0; i < 4; i++) {
    const [p, q] = [at[i]!, at[(i + 1) % 4]!];
    out.quad([q[0], y, q[1]], [p[0], y, p[1]], [p[0], y + h, p[1]], [q[0], y + h, q[1]], c, false);
  }
  out.quad(...(at.map(([a, b]) => [a, y + h, b]) as [number[], number[], number[], number[]]), c);
}

/** A rail from post to post, seen from both sides and above. */
function rail(
  out: GeoBuffer,
  p: { x: number; y: number; z: number },
  q: { x: number; y: number; z: number },
  h: number,
) {
  const [dx, dz] = [q.x - p.x, q.z - p.z];
  const l = Math.hypot(dx, dz) || 1;
  const [nx, nz] = [(-dz / l) * 0.05, (dx / l) * 0.05];
  const at = (o: { x: number; y: number; z: number }, s: number, up: number) => [
    o.x + nx * s,
    o.y + h + up,
    o.z + nz * s,
  ];
  out.quad(at(q, 1, 0), at(p, 1, 0), at(p, 1, 0.2), at(q, 1, 0.2), RAIL, false);
  out.quad(at(p, -1, 0), at(q, -1, 0), at(q, -1, 0.2), at(p, -1, 0.2), RAIL, false);
  out.quad(at(p, 1, 0.2), at(q, 1, 0.2), at(q, -1, 0.2), at(p, -1, 0.2), RAIL);
}

/** Squares lit up on the ground under a tool: where a path would go, or the field grow. */
export class ParkMarks {
  readonly group = new Group();
  private mat = new MeshBasicMaterial({ transparent: true, opacity: 0.6, depthWrite: false, vertexColors: true }); // prettier-ignore
  private mesh: Mesh | null = null;

  constructor(private world: ClientWorld) {
    this.group.name = 'park-marks';
  }

  /** `squares`: which, on the field's grid of 16 m or the paths' of 4 m, and in what colour. */
  show(f: ParkFrame | null, squares: { keys: Iterable<number>; land?: boolean; colour: string }[]): void {
    if (this.mesh) {
      this.group.remove(this.mesh);
      this.mesh.geometry.dispose();
      this.mesh = null;
    }
    if (!f) return;
    const buf = new GeoBuffer(1024);
    const lay = new Drape(buf, this.world.ground);
    for (const { keys, land, colour } of squares) {
      const c = new Color(colour);
      const m = land ? LAND_M : FINE_M;
      const gap = land ? 0.5 : 0.18;
      for (const k of keys) {
        const [a, b] = land ? landAt(k) : fineAt(k);
        const [u0, v0, u1, v1] = [a * m + gap, b * m + gap, (a + 1) * m - gap, (b + 1) * m - gap];
        lay.face(
          [
            [u0, v0],
            [u1, v0],
            [u1, v1],
            [u0, v1],
          ].map(([u, v]) => {
            const p = toWorld(f, u!, v!);
            return lay.pt(p.x, p.z);
          }),
          0.26,
          c,
        );
      }
    }
    if (!buf.n) return;
    this.mesh = new Mesh(mergeChunks([buf.trimmed()]), this.mat);
    this.mesh.renderOrder = 11;
    this.group.add(this.mesh);
  }
}
