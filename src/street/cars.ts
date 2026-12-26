import {
  AdditiveBlending,
  Color,
  Group,
  Mesh,
  MeshLambertMaterial,
  PlaneGeometry,
  ShaderMaterial,
  type BufferGeometry,
  type Object3D,
} from 'three';
import type { VehicleLights } from '../render/vehicleLights';
import type { Look } from '../look/look';
import type { Stranger } from '../render/roadFlow';
import { ToyBoat } from './boat';
import type { ToyCar } from './car';
import { emptyGarage, isGarageKind, VEHICLES } from './garage';
import { bodyFor, Fittings } from './garageRide';
import type { Stance } from './limbs';
import { mirrorsOf } from './mirrors';
import type { Place } from './place';
import { Figure } from './people';
import { outOf, placesIn } from './seats';
import { seeThrough } from './seeThrough';
import { carParts, painted, type CarModel, type CarParts, type P3 } from './toys';

/** The big ones of the everyday four are followed from further off: from behind a lorry's box there was only its box. */
export const VIEWS: Partial<Record<CarModel, { back: number; up: number }>> = {
  van: { back: 7.8, up: 2.4 },
  truck: { back: 11, up: 3.4 },
};

/** How long they take to put their heads out, and in again (s). */
const LEAN_S = 0.6;
/** Sitting, how far forward one's legs go (radians). */
const SITS = 1.5;

const parts = new Map<CarModel, CarParts>();
const partsOf = (m: CarModel): CarParts => {
  if (isGarageKind(m)) return carParts(m);
  let p = parts.get(m);
  if (!p) parts.set(m, (p = carParts(m)));
  return p;
};
/** The roof over whoever drives: from inside, and its top (m over their feet). None over an open one. */
export type Roof = readonly [under: number, over: number];
const OPEN: Roof = [Infinity, Infinity];
const roofs = new Map<string, Roof>();
/**
 * Measured on the shape itself, straight up from the driver's seat, or from the `n`th of the others' (`OwnCar.places`);
 * under a bubble's glass there is only that.
 */
export function roofOver(model: CarModel, n = -1): Roof {
  const key = `${model}/${n}`;
  let r = roofs.get(key);
  if (!r) {
    const { body, glass, seat: driver } = partsOf(model);
    const seat = placesIn(model, driver)[n] ?? driver;
    const [first, ...more] = above(body, seat).length ? above(body, seat) : above(glass, seat);
    // (What stands on a roof, a ladder or a sign, is no part of it.)
    r = first === undefined ? OPEN : [first, more.filter((y) => y < first + 0.4).at(-1) ?? first];
    roofs.set(key, r);
  }
  return r;
}
/** How high over a seat something is, from a head's height up, the lowest first. */
function above(shape: BufferGeometry, [x, y, z]: readonly [number, number, number]): number[] {
  const p = shape.attributes.position!;
  const ix = shape.index;
  const out: number[] = [];
  for (let i = 0; i < (ix ? ix.count : p.count); i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => (ix ? ix.getX(i + k) : i + k)) as [number, number, number];
    const [ax, az, bx, bz, cx, cz] = [p.getX(a), p.getZ(a), p.getX(b), p.getZ(b), p.getX(c), p.getZ(c)];
    const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(d) < 1e-9) continue;
    const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d;
    const v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const up = u * p.getY(a) + v * p.getY(b) + (1 - u - v) * p.getY(c) - y;
    if (up > 1.6) out.push(up);
  }
  return out.sort((a, b) => a - b);
}
/**
 * How much higher than usual somebody sits whose hat ends at `crown`: under the roof if it fits, a little slumped if
 * it nearly does; and a hat that never would sticks out through the roof, plainly, for everybody to see.
 */
export function sits(crown: number, [under, over]: Roof): number {
  const more = crown - under;
  return more <= 0 ? 0 : more <= 0.08 ? -more - 0.005 : Math.max(0, over + 0.1 - crown);
}
/** Let go of every shape made for them. */
export function forgetCars(): void {
  for (const p of parts.values()) for (const g of [p.body, p.glass, p.wheel]) g.dispose();
  parts.clear();
  roofs.clear();
  emptyGarage();
}

/**
 * A car the player drives, or has left standing: its sums (`ToyCar`), its picture with wheels that roll and steer, and
 * what the traffic sees of it (`Stranger`).
 */
export class OwnCar {
  /** Left in the road with nobody near, for so long (s). */
  alone = 0;
  /** Which side they get out on if there is room: the kerb's (-1), or the other. */
  door: 1 | -1 = -1;
  readonly body: ToyCar;
  readonly group = new Group();
  readonly stranger: Stranger;
  private readonly tilt = new Group();
  private readonly wheels: { hub: Group; tyre: Object3D; front: boolean }[] = [];
  private readonly shell: BufferGeometry;
  private readonly beam: Mesh;
  private readonly plain = seeThrough(
    new MeshLambertMaterial({ vertexColors: true }),
    this.group.matrixWorld,
  );
  private readonly glass = seeThrough(
    new MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false }),
    this.group.matrixWorld,
  );
  /** The mirrors, with whoever drives in them (`mirrors.ts`). */
  private glasses: Mesh | null = null;
  /** Its windows. */
  private readonly panes: Mesh;
  /** Metres its wheels have rolled. */
  private rolled = 0;
  /** Seconds since it dropped out of the sky (`call`): it bounces on its springs. */
  drop = Infinity;
  /** What one of the garage's has over the everyday cars (`garageRide.ts`). */
  readonly fit: Fittings | null;
  /** Whoever is at the wheel. */
  private who: Figure | null = null;
  /** How high over its seat's zero they, or their hat, reach (m). */
  private top = 0;
  /** Whoever rides along, by their places. */
  private readonly along: (Figure | null)[] = [];
  /** What the one beside the driver had on as their mirror was made. */
  private seen: Look | null = null;
  /** How far out of it the two in front put their heads (0 to 1), where nobody would see them otherwise (`outOf`). */
  private out = 0;
  /** Seconds it has been driven about in. */
  private time = 0;
  /** Where they can step ashore, looked for by `lands`. */
  private shore: { x: number; y: number; z: number } | null = null;

  constructor(
    readonly model: CarModel,
    readonly colour: string,
  ) {
    const p = partsOf(model);
    this.body = bodyFor(model, p);
    this.stranger = { x: 0, z: 0, heading: 0, half: p.half, wide: p.wide };
    this.shell = painted(p.body, new Color(colour));
    const mesh = (g: BufferGeometry, m: MeshLambertMaterial, to: Object3D) => {
      const o = new Mesh(g, m);
      o.castShadow = m !== this.glass;
      to.add(o);
      return o;
    };
    mesh(this.shell, this.plain, this.tilt);
    this.panes = mesh(p.glass, this.glass, this.tilt);
    this.panes.renderOrder = 4;
    p.axles.forEach((x, k) => {
      for (const s of [1, -1]) {
        const hub = new Group();
        hub.position.set(x, p.radius, s * p.track);
        const tyre = mesh(p.wheel, this.plain, hub);
        // (The hub's cap is on one side of the wheel: outside.)
        if (s < 0) tyre.scale.z = -1;
        this.wheels.push({ hub, tyre, front: k === 0 });
        this.group.add(hub);
      }
    });
    this.beam = beam();
    this.beam.position.set(p.half + 7.5, 0.06, 0);
    this.group.add(this.tilt, this.beam);
    this.group.name = 'street-car';
    this.fit = isGarageKind(model)
      ? new Fittings(model, this.group, this.tilt, this.plain, this.glass)
      : null;
  }

  /** The horn: with blue lights on the roof, those too. */
  honk(): void {
    this.fit?.honk();
  }

  /** On its way to a fire, or after somebody: its blue lights go round, horn or no horn, until told otherwise. */
  beacons(on: boolean): void {
    if (this.fit) this.fit.calling = on;
  }

  /** May they get out here? Out on the water there is nowhere to. */
  lands(place: Place): boolean {
    if (!(this.body instanceof ToyBoat)) return true;
    this.shore = this.body.ashore(place);
    return !!this.shore;
  }

  /** Whoever is at the wheel is seen through the windows. */
  seat(who: Figure | null): void {
    this.who?.glow(0);
    this.who = who;
    this.top = 0;
    if (!who) return;
    this.tilt.add(who.group);
    this.top = who.crown + sits(who.crown, roofOver(this.model));
    this.put(who, partsOf(this.model).seat, this.top, -1, 0);
    if (this.fit) this.fit.who = who;
    // (Whoever is followed from inside looks out through the open: lit up, the windows were a fog over it all.)
    this.panes.visible = !this.view || this.view.back > this.body.size.half;
    this.hang();
  }

  /** On a seat, their hat ending so high over its zero; or, as far as `out` says, half out of the window or the roof. */
  private put(who: Figure, seat: P3, top: number, wave: number, time: number, out = this.out): void {
    const { model } = this;
    const { facing = 0, legs = SITS } = partsOf(model);
    const [x, y, z] = [seat[0], seat[1] + top - who.crown, seat[2]];
    const s: Stance = { gone: 0, speed: 0, sit: true, legs, wave, time };
    const to = out > 0 ? outOf(model, seat) : null;
    if (!to) return who.set(x, y, z, facing, s);
    const k = out * out * (3 - 2 * out);
    const mix = (a: number, b: number) => a + (b - a) * k;
    if (to.aside) s.aside = to.aside * k;
    else s.legs = mix(legs, 0.1);
    who.set(mix(x, to.at[0]), mix(y, to.at[1]), mix(z, to.at[2]), facing, s);
  }

  /** Its mirrors, for whoever looks into them now. */
  private hang(): void {
    this.unhang();
    const [who, by] = [this.who, this.along[0]];
    this.seen = by?.look ?? null;
    const shape = who && mirrorsOf(this.model, who.face, by?.face);
    if (!shape) return;
    this.glasses = new Mesh(painted(shape, new Color(this.colour)), this.plain);
    this.tilt.add(this.glasses);
  }

  /** Something on its roof, or somebody beside the driver: it leans as the car does. */
  wear(o: Object3D): void {
    this.tilt.add(o);
  }

  /** Where others may sit in it, the best first (`seats.ts`): their feet's zero. */
  get places(): readonly P3[] {
    return placesIn(this.model, partsOf(this.model).seat);
  }

  /**
   * Where a job's own passenger sits: in the first place no friend has, or, where they have them all, squeezed in
   * behind the driver.
   */
  get passenger(): P3 {
    const { places } = this;
    const free = places.find((_, n) => !this.along[n]);
    const [x, y, z] = partsOf(this.model).seat;
    return free ?? (places.length ? [x - 0.75, y, 0] : [x, y, -z]);
  }

  /**
   * Somebody in the `n`th place, for as long as they are held there: part of the car, which goes nowhere without them.
   * `wave`: seconds into one, or less than nothing; `time`: seconds of the page's clock. False: it has no such place.
   */
  hold(n: number, who: Figure, wave = -1, time = 0): boolean {
    const at = this.places[n];
    if (!at) return false;
    if (who.group.parent !== this.tilt) {
      this.tilt.add(who.group);
      who.group.visible = true;
    }
    this.along[n] = who;
    if (n === 0 && this.who && this.seen !== who.look) this.hang();
    // (Whoever sits between the two in front has their head out all the time.)
    const top = who.crown + sits(who.crown, roofOver(this.model, n));
    this.put(who, at, top, wave, time, n ? 1 : this.out);
    return true;
  }
  /** They have got out of it, wherever they are put next. */
  letGo(who: Figure): void {
    const n = this.along.indexOf(who);
    if (n < 0) return;
    this.along[n] = null;
    who.glow(0);
    if (who.group.parent === this.tilt) who.group.removeFromParent();
    if (n === 0 && this.who) this.hang();
  }
  /** Who sits in the `n`th place now. */
  held(n: number): Figure | null {
    return this.along[n] ?? null;
  }

  /** Off its springs again: what is drawn follows the sums. */
  show(dt: number, still: boolean): void {
    const b = this.body;
    let up = 0;
    if (this.drop < 0.9) {
      this.drop += dt;
      const t = this.drop / 0.9;
      // Down it comes, and bounces twice.
      up = still
        ? 0
        : t < 0.45
          ? 5 * (1 - (t / 0.45) ** 2)
          : Math.abs(Math.sin((t - 0.45) * 11.4)) * 0.5 * (1 - t);
    }
    this.group.position.set(b.x, b.y + up, b.z);
    this.group.rotation.set(0, -b.heading, 0);
    this.group.rotateZ(b.pitch);
    this.group.rotateX(b.roll);
    this.tilt.rotation.set(still ? 0 : -b.lean, 0, still ? 0 : -b.dip);
    this.rolled += b.v * dt;
    const r = partsOf(this.model).radius;
    // (Two in front and two behind; a lorry's third pair hangs as its second does, a scooter's one wheel is both.)
    const hang = (k: number) => b.hang[k < 2 ? k : 2 + (k % 2)]!;
    const { track } = partsOf(this.model);
    this.wheels.forEach((w, k) => {
      w.hub.position.y = r + (track > 0.1 ? hang(k) : (hang(k) + hang(k ^ 1)) / 2);
    });
    for (const w of this.wheels) {
      if (w.front) w.hub.rotation.y = -b.wheel * 0.5;
      w.tyre.rotation.z = -this.rolled / r;
    }
    this.leans(dt, still);
    this.fit?.show(b, dt, still);
    b.blue = !!this.fit?.lit;
    Object.assign(this.stranger, { x: b.x, y: b.y, z: b.z, heading: b.heading, blue: b.blue });
  }

  /** Out with their heads while there are two in front, and in again. */
  private leans(dt: number, still: boolean): void {
    const { who, out } = this;
    this.time += dt;
    const { seat } = partsOf(this.model);
    const to = who && this.along[0] && outOf(this.model, seat) ? 1 : 0;
    if (!to && !out) return;
    this.out = still ? to : to ? Math.min(1, out + dt / LEAN_S) : Math.max(0, out - dt / LEAN_S);
    // (Whoever sits beside is put there anew each frame by whoever holds them, `hold`.)
    if (who) this.put(who, seat, this.top, -1, still ? 0 : this.time);
  }

  /** Its lamps after dark, and what they light of the road in front. */
  light(lights: VehicleLights, braking: boolean, soft = false): void {
    const b = this.body;
    const at = { x: b.x, y: b.y, z: b.z, heading: b.heading, pitch: b.pitch };
    const n = b.size.half;
    if (this.fit) this.fit.light(b, lights, braking, soft);
    else {
      lights.add(at, n, n, b.size.wide * 0.68, 0.72);
      if (braking) lights.add(at, 0, n, b.size.wide * 0.68, 0.72);
    }
    const night = Math.max(0, (lights.night - 0.25) / 0.75);
    this.beam.visible = night > 0;
    this.who?.glow(night);
    for (const o of this.along) o?.glow(night);
    this.glass.opacity = 0.55 - 0.22 * night;
    (this.beam.material as ShaderMaterial).uniforms.uNight!.value = night;
  }

  /** Somewhere to stand beside it: the driver's side, or the other. */
  beside(side: 1 | -1): { x: number; z: number; y?: number } {
    if (this.shore) return this.shore;
    const b = this.body;
    const out = b.size.wide + 0.55;
    return {
      x: b.x + Math.sin(b.heading) * out * side,
      z: b.z - Math.cos(b.heading) * out * side,
    };
  }

  /** Its mirrors are for whoever looks into them. */
  private unhang(): void {
    this.glasses?.removeFromParent();
    this.glasses?.geometry.dispose();
    this.glasses = null;
  }

  /** Whoever drove it has got out: its lamps go out. */
  leave(): void {
    this.seat(null);
    this.fit?.off();
    this.panes.visible = true;
    this.unhang();
    this.beam.visible = false;
  }

  /** How high it is, or whoever sits on it (m). */
  get tall(): number {
    if (!this.shell.boundingBox) this.shell.computeBoundingBox();
    const { seat } = partsOf(this.model);
    // (And whoever has their head out of the roof.)
    const heads = this.along.map((o, n) => {
      const out = o && (n || this.out) ? outOf(this.model, this.places[n]!) : null;
      return out && !out.aside ? out.at[1] + o!.crown : 0;
    });
    return Math.max(this.shell.boundingBox!.max.y, seat[1] + Math.max(1.95, this.top), ...heads);
  }

  /** How far behind it the view stands, and how high; none: as behind any car. */
  get view(): { back: number; up: number; side?: number } | null {
    return isGarageKind(this.model) ? VEHICLES[this.model].view : (VIEWS[this.model] ?? null);
  }

  /** How far (x, z) is from its sides (m). */
  away(x: number, z: number): number {
    const b = this.body;
    const dx = x - b.x;
    const dz = z - b.z;
    const c = Math.cos(b.heading);
    const s = Math.sin(b.heading);
    const u = Math.max(0, Math.abs(dx * c + dz * s) - b.size.half);
    const v = Math.max(0, Math.abs(dz * c - dx * s) - b.size.wide);
    return Math.sqrt(u * u + v * v);
  }

  settle(place: Place): void {
    this.body.step(place, { go: 0, brake: 0, steer: 0 }, 1 / 60, () => true);
  }

  dispose(): void {
    this.who = null;
    this.group.removeFromParent();
    this.shell.dispose();
    this.unhang();
    this.beam.geometry.dispose();
    (this.beam.material as ShaderMaterial).dispose();
    for (const m of [this.plain, this.glass]) m.dispose();
  }
}

/** Two headlamps' light on the road, longer than it is wide. */
function beam(): Mesh {
  const m = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -8,
    polygonOffsetUnits: -8,
    uniforms: { uNight: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() {
        vAt = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uNight;
      varying vec2 vAt;
      void main() {
        float wide = mix(0.22, 1.0, vAt.x);
        float side = abs(vAt.y * 2.0 - 1.0) / wide;
        float a = (1.0 - smoothstep(0.35, 1.0, side)) * smoothstep(0.0, 0.12, vAt.x) * pow(1.0 - vAt.x, 1.3);
        gl_FragColor = vec4(vec3(1.0, 0.9, 0.66) * a * 0.55 * uNight, a);
      }`,
  });
  const g = new PlaneGeometry(15, 9).rotateX(-Math.PI / 2);
  const mesh = new Mesh(g, m);
  mesh.renderOrder = 5;
  mesh.visible = false;
  return mesh;
}
