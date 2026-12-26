import { Group, Matrix4, Mesh, type BufferGeometry, type MeshLambertMaterial } from 'three';
import { DRIVEN_LAMPS, ROW_LAMPS } from '../render/navLights';
import type { VehicleLights } from '../render/vehicleLights';
import { MOTOR, OARS, sweep, ToyBoat } from './boat';
import { DRIVE, ToyCar } from './car';
import { TURN, type Turn } from './chunky';
import { isGarageKind, partsFor, VEHICLES, type GarageKind } from './garage';
import { glowAt, lampLit, noGlow } from './garageLook';
import { LongCar } from './long';
import type { Figure } from './people';
import type { CarModel, CarParts } from './toys';
import { ToyTram } from './tram';

/** From this half length on a car goes round corners as a bus does (m). */
const LONG = 2.8;
/** A long one that can't get out of somewhere is not left to try for as long as a small car is (`DRIVE.lost`). */
const PATIENT = { near: 6, after: 4.5 };
/** Seconds the blue lights go round after the horn. */
const CALLED = 6;

/** The sums of whatever this is: a car, a long one, a boat, a tram. */
export function bodyFor(model: CarModel, p: CarParts): ToyCar {
  const size = { half: p.half, wide: p.wide, axle: Math.abs(p.axles[0] ?? p.half * 0.62) };
  if (!isGarageKind(model)) return new ToyCar(size);
  const v = VEHICLES[model];
  if (v.on === 'rails') return new ToyTram(size);
  if (v.on === 'water') return new ToyBoat(size, model === 'rowboat' ? OARS : MOTOR);
  // (They are bigger than the everyday cars, and need more room to try again in.)
  const feel = { ...DRIVE, roll: { ...DRIVE.roll, for: 1.5 }, ...v.feel };
  // (A long one turns about its back wheels, wherever they are.)
  return p.half < LONG
    ? new ToyCar(size, feel)
    : new LongCar({ ...size, axle: (p.axles[0]! - p.axles.at(-1)!) / 2 }, { ...feel, lost: PATIENT });
}

/** What one of the garage's has over the everyday cars: lamps that shine, a key, oars, two cars behind it. */
export class Fittings {
  private readonly glow = noGlow();
  private readonly moving: { turn: Turn; hub: Group; mesh: Mesh }[] = [];
  /** The rest of a tram, its middle and its other end. */
  private readonly behind: Group[] = [];
  private readonly m = new Matrix4();
  /** Seconds since the horn, while its blue lights still go round. */
  private call: number | null = null;
  /** They go round until somebody says otherwise: it is on its way to something (`OwnCar.beacons`). */
  calling = false;
  private time = 0;
  private spun = 0;
  who: Figure | null = null;

  constructor(
    private readonly kind: GarageKind,
    private readonly group: Group,
    private readonly tilt: Group,
    plain: MeshLambertMaterial,
    glass: MeshLambertMaterial,
  ) {
    const p = partsFor(kind);
    for (const m of [plain, glass]) lampLit(m, this.glow, group.matrixWorld, p);
    const mesh = (g: BufferGeometry, m: MeshLambertMaterial, to: Group) => {
      const o = new Mesh(g, m);
      o.castShadow = m !== glass;
      if (m === glass) o.renderOrder = 4;
      to.add(o);
      return o;
    };
    for (const m of p.moving) {
      const hub = new Group();
      hub.position.set(...m.at);
      this.moving.push({ turn: m.turn, hub, mesh: mesh(m.shape, plain, hub) });
      tilt.add(hub);
    }
    if (kind === 'tram')
      for (const [k, flip] of [
        ['tramMiddle', false],
        ['tram', true],
      ] as const) {
        const car = new Group();
        car.matrixAutoUpdate = false;
        const p = partsFor(k);
        for (const [g, m] of [
          [p.body, plain],
          [p.glass, glass],
        ] as const)
          if (flip) mesh(g, m, car).rotation.y = Math.PI;
          else mesh(g, m, car);
        this.behind.push(car);
        group.add(car);
      }
  }

  honk(): void {
    if (partsFor(this.kind).beacons) this.call = 0;
  }

  /** Are its blue lights going round? */
  get lit(): boolean {
    return this.call !== null;
  }

  /** Nobody at the wheel: dark. */
  off(): void {
    this.glow.value.fill(0);
    this.call = null;
    this.calling = false;
    this.who = null;
  }

  show(b: ToyCar, dt: number, still: boolean): void {
    const { tilt, group } = this;
    this.time += dt;
    if (this.calling && this.call === null) this.honk();
    if (this.call !== null && (this.call += dt) > CALLED && !this.calling) this.call = null;
    const { sway, on } = VEHICLES[this.kind];
    const lean = still ? 0 : -b.lean * sway;
    if (sway < 0) {
      // Over into the bend, wheels and all.
      tilt.rotation.x = 0;
      group.rotateX(lean);
    } else tilt.rotation.x = lean;
    tilt.rotation.z = still ? 0 : -b.dip * Math.min(1.8, Math.abs(sway));
    // Ticking over.
    const idle = on === 'road' && !still && Math.abs(b.v) < 1;
    tilt.position.y = idle ? Math.sin(this.time * 46) * 0.004 : 0;
    this.spun += (b.v * 0.9 + (Math.abs(b.v) < 0.3 ? 0.5 : 0)) * dt;
    for (const m of this.moving) {
      if (m.turn === TURN.key) m.hub.rotation.x = -this.spun;
      else if (b instanceof ToyBoat) {
        const s = m.turn === TURN.left ? -1 : 1;
        const work = m.turn === TURN.left ? b.oars.left : b.oars.right;
        const { reach, lift } = sweep(b.at);
        // At rest they trail, just out of the water.
        m.hub.rotation.set(-s * (lift * work + 0.13 * (1 - work)), -s * reach * work, 0, 'YXZ');
      }
    }
    if (b instanceof ToyBoat && this.who && this.kind === 'rowboat') {
      const work = Math.max(b.oars.left, b.oars.right);
      this.who.group.rotation.z = -sweep(b.at).reach * 0.35 * work * -1;
    }
    if (b instanceof ToyTram && this.behind.length) {
      group.updateMatrix();
      this.m.copy(group.matrix).invert();
      this.behind.forEach((car, k) => {
        const c = b.cars[k + 1]!;
        car.matrix
          .makeRotationY(-c.heading)
          .multiply(PITCH.makeRotationZ(c.pitch))
          .multiply(LEAN.makeRotationX(still ? 0 : -b.lean))
          .setPosition(c.x, c.y, c.z)
          .premultiply(this.m);
      });
    }
  }

  /** What shines, and the points of light the city's other vehicles have too. */
  light(b: ToyCar, lights: VehicleLights, braking: boolean, soft: boolean): void {
    glowAt(this.glow.value, lights.night, braking, this.call, soft);
    const at = { x: b.x, y: b.y, z: b.z, heading: b.heading, pitch: b.pitch };
    const n = b.size.half;
    if (b instanceof ToyBoat) {
      // Afloat: red and green at the bow and a white one astern, or a lantern in a rowing boat.
      this.tilt.updateWorldMatrix(true, false);
      const lamps = this.kind === 'rowboat' ? ROW_LAMPS : DRIVEN_LAMPS;
      return lights.shine(lamps, this.tilt.matrixWorld.elements, 0, { nav: 1, deck: 1 });
    }
    const [side, up] = LAMPS[this.kind] ?? [b.size.wide * 0.72, 0.8];
    if (b instanceof ToyTram) {
      lights.add(at, n, 0, side, up);
      lights.add({ ...b.cars[2]! }, 0, n, side, up);
      return;
    }
    lights.add(at, n, n, side, up);
    if (braking) lights.add(at, 0, n, side, up);
  }
}

const PITCH = new Matrix4();
const LEAN = new Matrix4();
/** Where its lamps are: out from the middle, and up. */
const LAMPS: Partial<Record<GarageKind, readonly [number, number]>> = {
  bubble: [0.46, 0.84],
  scooter: [0, 1.06],
  police: [0.68, 0.69],
  taxi: [0.68, 0.72],
  estate: [0.68, 0.74],
  cabrio: [0.64, 0.67],
  pickup: [0.72, 0.86],
  fire: [0.86, 1.1],
  ambulance: [0.8, 0.96],
  garbage: [0.86, 1],
  plough: [0.84, 1.06],
  delivery: [0.76, 0.83],
  icecream: [0.76, 0.84],
  bus: [0.84, 0.9],
  tram: [0.8, 0.78],
};
