import { Color, Group, Mesh, MeshLambertMaterial, type BufferGeometry, type Object3D } from 'three';
import type { Stranger } from '../render/roadFlow';
import { ToyCar } from './car';
import type { Place } from './place';
import { Figure } from './people';
import { carParts, painted, type CarModel, type CarParts } from './toys';

const parts = new Map<CarModel, CarParts>();
const partsOf = (m: CarModel): CarParts => {
  let p = parts.get(m);
  if (!p) parts.set(m, (p = carParts(m)));
  return p;
};
/** Let go of every shape made for them. */
export function forgetCars(): void {
  for (const p of parts.values()) for (const g of [p.body, p.glass, p.wheel]) g.dispose();
  parts.clear();
}

/**
 * A car the player drives, or has left standing: its sums (`ToyCar`), its picture with wheels that roll and steer, and
 * what the traffic sees of it (`Stranger`).
 */
export class OwnCar {
  readonly body: ToyCar;
  readonly group = new Group();
  readonly stranger: Stranger;
  private readonly tilt = new Group();
  private readonly wheels: { hub: Group; tyre: Object3D; front: boolean }[] = [];
  private readonly shell: BufferGeometry;
  private readonly plain = new MeshLambertMaterial({ vertexColors: true });
  private readonly glass = new MeshLambertMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  /** Metres its wheels have rolled. */
  private rolled = 0;
  /** Seconds since it dropped out of the sky (`call`): it bounces on its springs. */
  drop = Infinity;

  constructor(
    readonly model: CarModel,
    readonly colour: string,
  ) {
    const p = partsOf(model);
    this.body = new ToyCar({ half: p.half, wide: p.wide, axle: Math.abs(p.axles[0]!) });
    this.stranger = { x: 0, z: 0, heading: 0, half: p.half, wide: p.wide };
    this.shell = painted(p.body, new Color(colour));
    const mesh = (g: BufferGeometry, m: MeshLambertMaterial, to: Object3D) => {
      const o = new Mesh(g, m);
      o.castShadow = m !== this.glass;
      to.add(o);
      return o;
    };
    mesh(this.shell, this.plain, this.tilt);
    mesh(p.glass, this.glass, this.tilt).renderOrder = 4;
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
    this.group.add(this.tilt);
    this.group.name = 'street-car';
  }

  /** Whoever is at the wheel is seen through the windows. */
  seat(who: Figure | null): void {
    if (!who) return;
    const [x, y, z] = partsOf(this.model).seat;
    this.tilt.add(who.group);
    who.set(x, y, z, 0, { gone: 0, speed: 0, sit: true, wave: -1, time: 0 });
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
    this.tilt.rotation.set(still ? 0 : b.lean, 0, still ? 0 : -b.dip);
    this.rolled += b.v * dt;
    const r = partsOf(this.model).radius;
    for (const w of this.wheels) {
      if (w.front) w.hub.rotation.y = -b.wheel * 0.5;
      w.tyre.rotation.z = -this.rolled / r;
    }
    Object.assign(this.stranger, { x: b.x, z: b.z, heading: b.heading });
  }

  /** Somewhere to stand beside it: the driver's side, or the other. */
  beside(side: 1 | -1): { x: number; z: number } {
    const b = this.body;
    const out = b.size.wide + 0.55;
    return {
      x: b.x + Math.sin(b.heading) * out * side,
      z: b.z - Math.cos(b.heading) * out * side,
    };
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
    this.group.removeFromParent();
    this.shell.dispose();
    for (const m of [this.plain, this.glass]) m.dispose();
  }
}
