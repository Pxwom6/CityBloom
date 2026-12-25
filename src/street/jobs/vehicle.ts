import { Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, type BufferGeometry } from 'three';
import { OwnCar } from '../cars';
import { isGarageKind, recipeOf, ROOF as GARAGE_ROOF, VEHICLES, type GarageKind } from '../garage';
import { Toy, type CarModel } from '../toys';
import type { JobKind } from './types';
import type { Goods } from './words';

/** What each job is driven in: the garage's own (`src/street/garage.ts`). */
const RIDES: Record<JobKind, GarageKind> = {
  taxi: 'taxi',
  delivery: 'delivery',
  fire: 'fire',
  chase: 'police',
};

/** Is this one the job's own already? */
export const isFor = (kind: JobKind, car: OwnCar): boolean => car.model === RIDES[kind];

/** Does it need something on its roof to show what it is doing? A fire engine is one without; pizzas are seen. */
export const wearsHat = (kind: JobKind, car: OwnCar): boolean => kind === 'delivery' || !isFor(kind, car);

/** Do its own blue lights go round while this job is on? */
export const callsOut = (kind: JobKind, car: OwnCar): boolean =>
  (kind === 'fire' || kind === 'chase') && isFor(kind, car);

export const jobCar = (kind: JobKind): OwnCar => new OwnCar(RIDES[kind], VEHICLES[RIDES[kind]].colour);

/** Where a car's roof is: along it, and how high (m). */
const ROOF: Partial<Record<CarModel, readonly [number, number]>> = {
  sedan: [-0.22, 1.55],
  hatch: [-0.44, 1.61],
  van: [-0.4, 2.19],
  truck: [2.7, 2.61],
};
/** (A bus, a boat: whatever they came in and can't leave where it is. On the top of it, whatever that is.) */
export const roofOf = (m: CarModel): readonly [number, number] =>
  isGarageKind(m) ? (GARAGE_ROOF[m] ?? [-0.3, recipeOf(m).size.tall]) : (ROOF[m] ?? [-0.3, 1.9]);

const INK = '#24303c';

/** One of what a shop sends out, about half a metre, standing on its own zero. */
export function goodsShape(what: Goods): BufferGeometry {
  const t = new Toy();
  if (what === 'pizza')
    t.block([-0.42, 0, -0.42], [0.42, 0.15, 0.42], '#f4ead2', 0.03)
      .block([-0.44, 0.1, -0.44], [0.44, 0.17, 0.44], '#e2574c', 0.03)
      .wheel(0.24, 0.02, '#ffd76a', [0, 0, 0], 16);
  else if (what === 'ice')
    t.ball(0.3, '#d99a52', [0, 0.3, 0], (v) => {
      const k = v.y < 0 ? 1 + v.y / 0.32 : 1;
      v.x *= Math.max(0.1, k);
      v.z *= Math.max(0.1, k);
      if (v.y > 0) v.y *= 0.2;
    })
      .ball(0.25, '#ff9fc0', [0, 0.5, 0.05])
      .ball(0.21, '#fff1cf', [0.03, 0.78, -0.03])
      .ball(0.07, '#d8433b', [0.03, 1, -0.03]);
  else if (what === 'cake')
    t.add(
      new Toy()
        .wheel(0.36, 0.34, '#f7d9a8', [0, 0, 0], 16)
        .build()
        .rotateX(Math.PI / 2),
      '#f7d9a8',
      [0, 0.2, 0],
    )
      .add(
        new Toy()
          .wheel(0.38, 0.12, '#ff9fc0', [0, 0, 0], 16)
          .build()
          .rotateX(Math.PI / 2),
        '#ff9fc0',
        [0, 0.41, 0],
      )
      .ball(0.08, '#d8433b', [0, 0.52, 0]);
  else
    t.block([-0.34, 0, -0.34], [0.34, 0.56, 0.34], '#6fb1e4', 0.05)
      .block([-0.35, 0, -0.07], [0.35, 0.575, 0.07], '#e2574c', 0.02)
      .block([-0.07, 0, -0.35], [0.07, 0.575, 0.35], '#e2574c', 0.02);
  return t.build();
}

/** What a car wears on its roof for a job: whichever car it is, everybody can see what it is doing. */
export class Hat {
  readonly group = new Group();
  private readonly made: BufferGeometry[] = [];
  private readonly glow = new MeshBasicMaterial({ vertexColors: true });
  private readonly lamps: [Mesh, Mesh] | null = null;
  private readonly load: Mesh[] = [];

  constructor(
    readonly kind: JobKind,
    model: CarModel,
    private readonly material: MeshLambertMaterial,
    goods: { what: Goods; n: number } | null = null,
  ) {
    const [x, y] = roofOf(model);
    this.group.position.set(x, y, 0);
    if (kind === 'taxi') {
      const sign = new Toy().block([-0.17, 0.05, -0.46], [0.17, 0.4, 0.46], '#ffd23c', 0.05);
      for (let k = 0; k < 6; k++)
        for (const s of [1, -1])
          sign.block(
            [s * 0.175 - 0.006, 0.2 + (k % 2) * 0.08, -0.42 + k * 0.14],
            [s * 0.175 + 0.006, 0.28 + (k % 2) * 0.08, -0.28 + k * 0.14],
            INK,
            0.002,
          );
      this.add(sign, this.glow);
      this.add(new Toy().block([-0.14, 0, -0.3], [0.14, 0.07, 0.3], INK, 0.02));
    } else if (kind === 'delivery') {
      this.add(new Toy().block([-0.55, 0, -0.5], [0.55, 0.06, 0.5], INK, 0.02));
      const shape = goodsShape(goods?.what ?? 'parcel');
      this.made.push(shape);
      const flat = goods?.what === 'pizza';
      for (let k = 0; k < (goods?.n ?? 0); k++) {
        const m = new Mesh(shape, material);
        m.castShadow = true;
        // (Pizzas in a pile, the rest side by side.)
        if (flat) m.position.set(0, 0.06 + k * 0.18, 0);
        else m.position.set(k === 2 ? 0.32 : -0.24, 0.06, k === 2 ? 0 : k ? 0.3 : -0.3);
        m.rotation.y = k * 0.35;
        if (!flat) m.scale.setScalar(0.85);
        this.load.push(m);
        this.group.add(m);
      }
    } else {
      this.add(new Toy().block([-0.16, 0, -0.55], [0.16, 0.08, 0.55], INK, 0.03));
      const lamp = (z: number) =>
        this.add(
          new Toy().block([-0.13, 0.07, z - 0.2], [0.13, 0.27, z + 0.2], '#4aa8ff', 0.07),
          this.glow.clone(),
        );
      this.lamps = [lamp(-0.29), lamp(0.29)];
      if (kind === 'fire') {
        const ladder = new Toy();
        for (const z of [0.62, 0.86])
          ladder.block([-1.7, 0.02, z - 0.03], [0.9, 0.1, z + 0.03], '#e9ecef', 0.02);
        for (let k = 0; k < 7; k++)
          ladder.block([-1.5 + k * 0.36, 0.03, 0.62], [-1.44 + k * 0.36, 0.09, 0.86], '#e9ecef', 0.02);
        this.add(ladder);
      }
    }
  }

  private add(t: Toy, material: MeshBasicMaterial | MeshLambertMaterial = this.material): Mesh {
    const g = t.build();
    this.made.push(g);
    const m = new Mesh(g, material);
    this.group.add(m);
    return m;
  }

  /** One less on the roof; where it was, in the group's metres. */
  take(): void {
    const m = this.load.pop();
    if (m) m.visible = false;
  }

  /** The lamps by turns, about once a second; side by side and steady where flashes are kept soft. */
  frame(time: number, soft: boolean): void {
    if (!this.lamps) return;
    const on = soft ? 0.75 : Math.sin(time * 6.5) > 0 ? 1 : 0.25;
    (this.lamps[0].material as MeshBasicMaterial).color.setScalar(on);
    (this.lamps[1].material as MeshBasicMaterial).color.setScalar(soft ? 0.75 : 1.25 - on);
  }

  dispose(): void {
    this.group.removeFromParent();
    for (const g of this.made) g.dispose();
    this.glow.dispose();
    for (const l of this.lamps ?? []) (l.material as MeshBasicMaterial).dispose();
  }
}
