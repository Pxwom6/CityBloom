import type { InstancedMesh } from 'three';
import type { ClientWorld } from '../client/world';
import { MAP_SIZE } from '../data/world';
import type { ModelData } from '../render/assets/builder';
import { buildingYaw } from '../render/buildings';
import type { ParkPicture } from '../render/parkPicture';
import type { Mover } from '../render/roadFlow';
import type { BuildingData, CivicData } from '../sim/protocol';
import type { Door } from '../models/kit/doors';
import { doorsAt, type Stood, type StreetDoor } from './doors';
import { rideSolid } from './parkSolid';
import { Standing, type Place } from './place';
import { ShutIn, type Holder, type Spot3 } from './shutIn';
import { Solid, type Post, type Wall } from './solid';

/** What the street view asks of whatever draws the city (`GameRenderer`; a test's stand-in has no screen). */
export interface CityShapes {
  readonly world: ClientWorld;
  building(b: BuildingData): ModelData;
  civic(c: CivicData): ModelData;
  /** How a building's design stands on its lot, for its doors (`doors.ts`); null for a generated one. */
  stood(kind: 'building' | 'civic', id: number): Stood | null;
  /** Every design's doors, by its name. */
  readonly doors: Readonly<Record<string, readonly Door[]>>;
  /** A road's (`s12`) or a junction's (`n12`) own triangles, and what stands along a road's pavements. */
  road(key: string): Float32Array | undefined;
  props(seg: number): Float32Array | undefined;
  /** Lamp posts, a matrix each. */
  lamps(): { at: Float32Array; count: number };
  /** The woods and gardens, a mesh for each region (`TreeRenderer`). */
  trees(): readonly InstancedMesh[];
  /** The theme park's rides, stalls, fence and hedges, if there is one. */
  park?(): ReturnType<ParkPicture['stood']> | null;
  /** Everything on the roads. */
  readonly movers: readonly Mover[];
}

/** How deep one may wade (m under the water's face at 0), and how near the edge of the map one may come. */
const WADE = -0.45;
const EDGE = 6;
/** What stands within this of the player is known; looked for again once they have gone `STIR` metres. */
const NEAR = 34;
const STIR = 7;
/** Looked for again after this many frames all the same: buildings go up and come down. */
const AGAIN = 90;
const TRUNK = 0.28;
const LAMP = 0.12;
/** A car's height. */
const CAR = 1.55;
/** Half how wide each kind of vehicle is, and how tall. */
const BULK: Record<Mover['kind'], { wide: number; tall: number }> = {
  car: { wide: 0.92, tall: 1.55 },
  service: { wide: 1.15, tall: 2.6 },
  bus: { wide: 1.2, tall: 3 },
  tram: { wide: 1.25, tall: 3.2 },
};

/** Slower than this it is standing, or creeping on in a queue (m a tick). */
const CREEP = 0.4;

/** The park's hedges go all round it: whoever stands in one is out of it this far on (m). */
const HEDGE = 3;
const same = (a: Standing, b: Standing) => a.solid === b.solid && a.at.x === b.at.x && a.at.z === b.at.z;

/** Shapes by what they were worked out from: once per design, and once per road until it is drawn anew. */
const shapes = new WeakMap<object, Solid>();
export function solidOf(of: ModelData | Float32Array): Solid {
  let s = shapes.get(of);
  if (!s) {
    // (Roads and what stands along them are laid at the land's own heights: there is no top to them.)
    s = of instanceof Float32Array ? new Solid(of, { top: Infinity }) : new Solid(of.pos);
    shapes.set(of, s);
  }
  return s;
}

/** A building near the player, and where it stands. */
export interface NearBuilding {
  id: number;
  kind: 'building' | 'civic';
  model: ModelData;
  standing: Standing;
  /** How far its lot reaches from its middle (m). */
  reach: number;
  /** Its doors, once somebody has asked. */
  ways?: StreetDoor[];
}

/**
 * The city's streets to walk about in: the ground as it is drawn, the roads, bridges, buildings, parks, piers, trees
 * and lamp posts by their own triangles, and the vehicles where they are now.
 */
export class CityPlace implements Place {
  /** What stands about, as of the last look round. */
  private parts: Standing[] = [];
  buildings: NearBuilding[] = [];
  private round: Post[] = [];
  private at = { x: Infinity, z: Infinity };
  private seen = '';
  private age = 0;
  /** Shapes still to be worked out (the far ones, one a frame). */
  private waiting: (() => void)[] = [];
  /** The vehicle that isn't in its own way. */
  without: Mover | null = null;
  /** More that stands in the way: the player's own car as they walk, a friend's. */
  readonly parked: { x: number; y: number; z: number; heading: number; half: number; wide: number }[] = [];

  /** Round things in the way that a part of the street knows of: a list each, which they keep. */
  readonly besides: Post[][] = [];
  /** And floors and walls that one knows of: a list each, which they keep. */
  readonly built: Standing[][] = [];

  constructor(readonly city: CityShapes) {}

  /** Once a frame, before anybody moves: what is near (x, z). */
  look(x: number, z: number): void {
    this.frames++;
    const w = this.city.world;
    const seen = `${w.roadsVersion}/${w.terrainVersion}/${w.transitVersion}/${w.parkVersion}`;
    const far = Math.max(Math.abs(x - this.at.x), Math.abs(z - this.at.z));
    if (far < STIR && seen === this.seen && ++this.age < AGAIN) {
      this.waiting.pop()?.();
      return;
    }
    this.at = { x, z };
    this.seen = seen;
    this.age = 0;
    this.waiting = [];
    this.parts = [];
    this.buildings = [];
    this.holders = [];
    this.looked = false;
    this.gatherBuildings(x, z);
    this.gatherRoads(x, z);
    this.gatherPark(x, z);
    this.gatherPosts(x, z);
  }

  /** A near building's doors as it stands, its front ones first. */
  doors(b: NearBuilding): StreetDoor[] {
    return (b.ways ??= doorsAt(this.city.doors, this.city.stood(b.kind, b.id), b.standing));
  }

  /** Forget it all (the player has gone back up). */
  clear(): void {
    this.parts = [];
    this.buildings = [];
    this.round = [];
    this.waiting = [];
    this.seen = '';
    this.holders = [];
    this.known = [];
    this.search = null;
    this.looked = true;
    this.at = { x: Infinity, z: Infinity };
  }

  private stand(
    kind: NearBuilding['kind'],
    o: { id: number; x: number; y: number; z: number; angle: number; side: number },
    model: ModelData,
    near: boolean,
    reach: number,
  ): void {
    const put = () => {
      const standing = new Standing(solidOf(model), { x: o.x, y: o.y, z: o.z, yaw: buildingYaw(o) });
      this.parts.push(standing);
      this.buildings.push({ id: o.id, kind, model, standing, reach });
      this.holders.push({ standing });
    };
    if (near || shapes.has(model)) put();
    else this.waiting.push(put);
  }

  private gatherBuildings(x: number, z: number): void {
    const w = this.city.world;
    const box = { minX: x - NEAR, minZ: z - NEAR, maxX: x + NEAR, maxZ: z + NEAR };
    for (const id of w.bldHash.query(box)) {
      const b = w.buildings.get(id);
      // (One going up is a bare lot with its scaffold: nothing to walk into but the ground.)
      if (!b || b.state === 0) continue;
      const reach = Math.hypot(b.w, b.d) * 4;
      this.stand(
        'building',
        b,
        this.city.building(b),
        Math.hypot(b.x - x, b.z - z) < reach + STIR + 3,
        reach,
      );
    }
    for (const id of w.civHash.query(box)) {
      const c = w.civics.get(id);
      if (!c) continue;
      const model = this.city.civic(c);
      this.stand('civic', c, model, true, 0);
    }
  }

  private gatherRoads(x: number, z: number): void {
    const w = this.city.world;
    const keys = new Set<string>();
    for (const id of w.net.segHash.queryPoint(x, z, NEAR)) {
      const seg = w.netState.segments.get(id);
      if (!seg) continue;
      keys.add(`s${id}`);
      keys.add(`n${seg.a}`);
      keys.add(`n${seg.b}`);
      const props = this.city.props(id);
      if (props) this.lay(props);
    }
    for (const key of keys) {
      const pos = this.city.road(key);
      if (pos) this.lay(pos);
    }
  }

  /** What somebody may stand in: buildings, rides, pens, hedges. */
  private holders: Holder[] = [];
  private looked = true;
  /** What was there already as they came by on foot: nobody walks into a place there is no way out of. */
  private known: Standing[] = [];
  private search: ShutIn | null = null;
  private frames = 0;
  private walked = 0;

  /**
   * Whoever is on foot, once a frame: where to set them down if something went up round them and there is no way out of
   * it (`ShutIn`). Null, as good as always: there is.
   */
  outOf(at: Spot3): Spot3 | null {
    // (They were in a car since, or behind a door: all of it is asked anew.)
    if (this.frames - this.walked > 1) {
      this.known = [];
      this.search = null;
    }
    this.walked = this.frames;
    if (!this.search) {
      if (this.looked || this.waiting.length) return null;
      this.looked = true;
      const all = this.holders.map((h) => h.standing);
      const fresh = all.some((s) => s.reaches(at.x, at.z, 0) && !this.known.some((k) => same(k, s)));
      this.known = all;
      if (!fresh) return null;
      this.search = new ShutIn(this.still, this.holders, at);
    }
    const free = this.search.look();
    if (free === null) return null;
    const out = free ? null : this.search.beside();
    this.search = null;
    return out;
  }

  private gatherPark(x: number, z: number): void {
    const park = this.city.park?.();
    if (!park) return;
    for (const t of park.things) {
      const far = Math.hypot(t.x - x, t.z - z) - t.reach;
      if (far > NEAR) continue;
      const put = () => {
        const s = new Standing(rideSolid(t.model, t.gate), t);
        this.parts.push(s);
        this.holders.push({ standing: s });
      };
      if (far < STIR + 3) put();
      else this.waiting.push(put);
    }
    for (const pos of park.laid) this.lay(pos);
    // (In a hedge, too.)
    for (const pos of park.edge) this.holders.push({ standing: this.lay(pos), far: HEDGE });
    // (Built just now, and not drawn yet: soon again.)
    if (park.things.length < this.city.world.park!.things.size) this.age = AGAIN - 5;
  }

  private lay(pos: Float32Array): Standing {
    const s = new Standing(solidOf(pos), { x: 0, y: 0, z: 0, yaw: 0 });
    this.parts.push(s);
    return s;
  }

  private gatherPosts(x: number, z: number): void {
    this.round = [];
    const put = (m: ArrayLike<number>, i: number, r: number, tall: number) => {
      const px = m[i + 12]!;
      const pz = m[i + 14]!;
      if (Math.abs(px - x) > NEAR || Math.abs(pz - z) > NEAR) return;
      const y = m[i + 13]!;
      this.round.push({ x: px, z: pz, r, y0: y - 0.5, y1: y + tall });
    };
    const { at, count } = this.city.lamps();
    for (let k = 0; k < count; k++) put(at, k * 16, LAMP, 6);
    for (const mesh of this.city.trees()) {
      const u = mesh.userData as { cx: number; cz: number; radius: number };
      if (Math.abs(u.cx - x) > u.radius + NEAR || Math.abs(u.cz - z) > u.radius + NEAR) continue;
      const m = mesh.instanceMatrix.array;
      for (let k = 0; k < mesh.count; k++) put(m, k * 16, TRUNK, 2.4);
    }
  }

  floor(x: number, z: number, up: number): number | null {
    if (x < EDGE || z < EDGE || x > MAP_SIZE - EDGE || z > MAP_SIZE - EDGE) return null;
    const ground = this.city.world.ground.h(x, z);
    let best = ground <= up ? ground : -Infinity;
    for (const p of this.parts) {
      const y = p.floor(x, z, up);
      if (y > best) best = y;
    }
    for (const list of this.built) for (const p of list) best = Math.max(best, p.floor(x, z, up));
    // Under the land is nowhere; and past wading depth, with nothing over the water to stand on, neither.
    if (best < ground - 0.02 && ground > up) return null;
    return best < WADE ? null : best;
  }

  /** (A bridge high over it is no matter, a pier is.) */
  deep(x: number, z: number): boolean {
    return this.city.world.ground.h(x, z) < WADE && this.floor(x, z, 1.7) === null;
  }

  /** The same place without what moves: the camera isn't pushed about by a car that draws up behind. */
  readonly still: Place = {
    floor: (x, z, up) => this.floor(x, z, up),
    posts: (x, z, r, lo, hi, each) => this.posts(x, z, r, lo, hi, each),
    walls: (x, z, r, lo, hi, each) => {
      this.fixed(x, z, r, lo, hi, each);
    },
  };

  /** The roof of a car left standing over (x, z), or of one in a queue; -Infinity where there is none. */
  readonly roof = (x: number, z: number): number => {
    let top = -Infinity;
    const under = (
      c: { x: number; z: number; heading: number },
      half: number,
      wide: number,
      roof: number,
    ) => {
      const [dx, dz] = [x - c.x, z - c.z];
      const [u, v] = [
        dx * Math.cos(c.heading) + dz * Math.sin(c.heading),
        dz * Math.cos(c.heading) - dx * Math.sin(c.heading),
      ];
      if (Math.abs(u) < half + 0.25 && Math.abs(v) < wide + 0.25) top = Math.max(top, roof);
    };
    for (const c of this.parked) under(c, c.half, c.wide, c.y + CAR);
    for (const m of this.city.movers)
      if (m !== this.without && !m.gone && m.v < CREEP && Math.abs(m.x - x) < 9 && Math.abs(m.z - z) < 9)
        under(m, m.half, BULK[m.kind].wide, m.y + 0.2 + BULK[m.kind].tall);
    return top;
  };

  /** The walls of what doesn't move. */
  private fixed(x: number, z: number, r: number, lo: number, hi: number, each: (w: Wall) => void): void {
    for (const p of this.parts) p.walls(x, z, r, lo, hi, each);
    for (const list of this.built) for (const p of list) p.walls(x, z, r, lo, hi, each);
  }

  walls(x: number, z: number, r: number, lo: number, hi: number, each: (w: Wall) => void): void {
    this.fixed(x, z, r, lo, hi, each);
    for (const m of this.city.movers) {
      if (m === this.without || m.gone || m.size < 0.6) continue;
      if (Math.abs(m.x - x) > r + 9 || Math.abs(m.z - z) > r + 9) continue;
      const b = BULK[m.kind];
      box(m.x, m.y + 0.2, m.z, m.heading, m.half, b.wide, b.tall, lo, hi, each);
    }
    for (const c of this.parked)
      if (Math.abs(c.x - x) < r + 6 && Math.abs(c.z - z) < r + 6)
        box(c.x, c.y, c.z, c.heading, c.half, c.wide, CAR, lo, hi, each);
  }

  posts(x: number, z: number, r: number, lo: number, hi: number, each: (p: Post) => void): void {
    for (const p of this.round) {
      if (p.y1 <= lo || p.y0 >= hi) continue;
      if ((p.x - x) ** 2 + (p.z - z) ** 2 < (p.r + r) ** 2) each(p);
    }
    for (const list of this.besides)
      for (const p of list)
        if (p.y1 > lo && p.y0 < hi && (p.x - x) ** 2 + (p.z - z) ** 2 < (p.r + r) ** 2) each(p);
  }
}

/** The four sides of a vehicle. */
function box(
  x: number,
  y: number,
  z: number,
  heading: number,
  half: number,
  wide: number,
  tall: number,
  lo: number,
  hi: number,
  each: (w: Wall) => void,
): void {
  if (y + tall <= lo || y >= hi) return;
  const c = Math.cos(heading);
  const s = Math.sin(heading);
  const at = (u: number, v: number) => [x + c * u - s * v, z + s * u + c * v] as const;
  const corners = [at(half, wide), at(-half, wide), at(-half, -wide), at(half, -wide)];
  for (let k = 0; k < 4; k++) {
    const a = corners[k]!;
    const b = corners[(k + 1) % 4]!;
    each({ ax: a[0], az: a[1], bx: b[0], bz: b[1], y0: y, y1: y + tall });
  }
}
