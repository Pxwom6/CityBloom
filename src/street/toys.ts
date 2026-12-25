import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  Color,
  CylinderGeometry,
  MeshLambertMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { isGarageKind, partsFor, type GarageKind } from './garage';
import { seeThrough } from './seeThrough';

/**
 * The toys seen from close by, down in the street: people and cars with rounded edges, of a few hundred triangles
 * each. Local x is forward and y up, as every vehicle and walker in the city has it.
 */

type P3 = readonly [number, number, number];

/** Pieces put together into one shape with a colour to each. */
export class Toy {
  private readonly pos: number[] = [];
  private readonly nrm: number[] = [];
  private readonly col: number[] = [];

  add(g: BufferGeometry, color: Color | string, at: P3 = [0, 0, 0], shape?: (v: Vector3) => void): this {
    const flat = g.index ? g.toNonIndexed() : g;
    const p = flat.attributes.position!;
    const n = flat.attributes.normal!;
    const c = new Color(color);
    const v = new Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      shape?.(v);
      this.pos.push(v.x + at[0], v.y + at[1], v.z + at[2]);
      this.nrm.push(n.getX(i), n.getY(i), n.getZ(i));
      this.col.push(c.r, c.g, c.b);
    }
    g.dispose();
    if (flat !== g) flat.dispose();
    return this;
  }

  /** Another's pieces as well, in their own colours. */
  with(o: Toy): this {
    for (const [mine, theirs] of [
      [this.pos, o.pos],
      [this.nrm, o.nrm],
      [this.col, o.col],
    ] as const)
      for (const v of theirs) mine.push(v);
    return this;
  }

  /** A box with rounded edges: from one corner to the other, `taper` its top drawn in by those shares (x, z). */
  block(
    a: P3,
    b: P3,
    color: Color | string,
    round = 0.08,
    taper?: readonly [number, number],
    segments = 1,
  ): this {
    const size = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
    const r = Math.min(round, ...size.map((s) => s * 0.49));
    const g = new RoundedBoxGeometry(size[0], size[1], size[2], segments, r);
    const at = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] as const;
    return this.add(
      g,
      color,
      at,
      taper &&
        ((v) => {
          const up = v.y / size[1] + 0.5;
          v.x *= 1 - taper[0] * up;
          v.z *= 1 - taper[1] * up;
        }),
    );
  }

  /** A box as it is, from one corner to the other: for what is too small for anyone to see its edges. */
  slab(a: P3, b: P3, color: Color | string): this {
    const at = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] as const;
    return this.add(new BoxGeometry(b[0] - a[0], b[1] - a[1], b[2] - a[2]), color, at);
  }

  /** A disc standing on its edge: a wheel, its axle along z. */
  wheel(r: number, wide: number, color: Color | string, at: P3 = [0, 0, 0], sides = 12): this {
    return this.add(new CylinderGeometry(r, r, wide, sides).rotateX(Math.PI / 2), color, at);
  }

  ball(r: number, color: Color | string, at: P3 = [0, 0, 0], shape?: (v: Vector3) => void): this {
    return this.add(new SphereGeometry(r, 12, 8), color, at, shape);
  }

  /** An upright rod with round ends. */
  rod(r: number, long: number, color: Color | string, at: P3): this {
    return this.add(new CapsuleGeometry(r, Math.max(0.01, long - 2 * r), 3, 8), color, at);
  }

  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(Float32Array.from(this.pos), 3));
    g.setAttribute('normal', new BufferAttribute(Float32Array.from(this.nrm), 3));
    g.setAttribute('color', new BufferAttribute(Float32Array.from(this.col), 3));
    g.computeBoundingSphere();
    return g;
  }
}

/** The same shape with its white (what takes a colour) painted. */
export function painted(g: BufferGeometry, colour: Color): BufferGeometry {
  const out = new BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes)) out.setAttribute(name, a);
  out.setIndex(g.index);
  const was = g.attributes.color!.array as Float32Array;
  const col = new Float32Array(was);
  for (let i = 0; i < col.length; i += 3)
    if (was[i]! + was[i + 1]! + was[i + 2]! > 2.99) col.set([colour.r, colour.g, colour.b], i);
  out.setAttribute('color', new BufferAttribute(col, 3));
  out.boundingSphere = g.boundingSphere;
  return out;
}

/** For many of one shape, each in its own colour: that too goes on the white alone, not on tyres, glass and lamps. */
export function manyPainted(size?: { half: number; wide: number }): MeshLambertMaterial {
  const m = new MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <color_vertex>',
      `vColor.xyz = color.xyz;
      #ifdef USE_INSTANCING_COLOR
        if (color.x + color.y + color.z > 2.99) vColor.xyz = instanceColor.xyz;
      #endif`,
    );
  };
  return seeThrough(m, null, '-painted', size);
}

// People --------------------------------------------------------------------------------------------

/** Where a person's limbs hang from, and how tall they are (m). */
export const BODY = { hip: 0.74, shoulder: 1.2, apart: 0.115, arms: 0.285, tall: 1.75 };

const SKIN = '#e2b08a';
const WHITE = '#ffffff';

/** A person in parts: what takes the shirt's colour is white, and the limbs hang from their own zero. */
export interface PersonParts {
  /** Hips, neck, head and face. */
  rest: BufferGeometry;
  shirt: BufferGeometry;
  hair: BufferGeometry;
  arm: BufferGeometry;
  leg: BufferGeometry;
}

export function personParts(trousers: string, skin = SKIN, shoes = '#f4f4f0'): PersonParts {
  const rest = new Toy()
    .block([-0.13, BODY.hip - 0.1, -0.2], [0.13, BODY.hip + 0.09, 0.2], trousers, 0.07)
    .rod(0.07, 0.16, skin, [0, 1.3, 0])
    // A big round head, as toys have.
    .ball(0.225, skin, [0.01, 1.51, 0], (v) => (v.y *= 0.98))
    .ball(0.026, '#26282d', [0.215, 1.535, 0.082])
    .ball(0.026, '#26282d', [0.215, 1.535, -0.082]);
  const shirt = new Toy()
    .block([-0.15, BODY.hip + 0.04, -0.235], [0.15, 1.29, 0.235], WHITE, 0.09, [0.12, 0.14])
    .rod(0.082, 0.24, WHITE, [0, BODY.shoulder - 0.06, BODY.arms - 0.03])
    .rod(0.082, 0.24, WHITE, [0, BODY.shoulder - 0.06, -BODY.arms + 0.03]);
  // Hair: a cap of it over the back and the top of the head.
  const hair = new Toy().ball(0.245, WHITE, [-0.025, 1.535, 0], (v) => {
    if (v.y < -0.05 || v.x > 0.12) {
      const k = 0.8;
      v.multiplyScalar(k);
    }
  });
  const arm = new Toy().rod(0.062, 0.46, skin, [0, -0.25, 0]).ball(0.075, skin, [0, -0.47, 0]);
  const leg = new Toy()
    .rod(0.092, 0.7, trousers, [0, -0.33, 0])
    .block([-0.1, -BODY.hip, -0.085], [0.19, -BODY.hip + 0.12, 0.085], shoes, 0.05);
  return {
    rest: rest.build(),
    shirt: shirt.build(),
    hair: hair.build(),
    arm: arm.build(),
    leg: leg.build(),
  };
}

/** What the player has on over everybody else's: a cap with a peak, and a rucksack (white: they take a colour). */
export function capShape(): BufferGeometry {
  return new Toy()
    .ball(0.25, WHITE, [-0.01, 1.555, 0], (v) => {
      if (v.y < 0.02) v.y = 0.02 - (0.02 - v.y) * 0.1;
    })
    .block([0.12, 1.565, -0.16], [0.4, 1.605, 0.16], WHITE, 0.02)
    .ball(0.03, WHITE, [-0.01, 1.8, 0])
    .build();
}
export function packShape(): BufferGeometry {
  return new Toy()
    .block([-0.34, 0.84, -0.17], [-0.12, 1.26, 0.17], WHITE, 0.09, [0.1, 0.08])
    .block([-0.39, 0.88, -0.12], [-0.3, 1.04, 0.12], WHITE, 0.04)
    .build();
}

// Cars ----------------------------------------------------------------------------------------------

type Everyday = 'sedan' | 'hatch' | 'van' | 'truck';
/** The four of the city's traffic, made here, and the garage's (`garage.ts`). */
export type CarModel = Everyday | GarageKind;

const GLASS = '#3c4a58';
const TYRE = '#1c1d20';
const HUB = '#d6d9dc';
const TRIM = '#3a3d42';
const LAMP = '#fff3cf';
const TAIL = '#c8322b';
const LADDER = '#d9a441';

/** A car's shape: its body (white where its paint goes), its windows, and where its wheels are. */
export interface CarParts {
  body: BufferGeometry;
  glass: BufferGeometry;
  wheel: BufferGeometry;
  /** Wheels: how far forward and to the side (m), and how big. */
  axles: readonly number[];
  track: number;
  radius: number;
  half: number;
  wide: number;
  /** Where somebody at the wheel sits: their feet's zero. */
  seat: P3;
  /** Which way they look there, and how far forward their legs go (radians), if not ahead and straight out. */
  facing?: number;
  legs?: number;
}

const LOOKS: Record<Everyday, Pick<CarParts, 'axles' | 'track' | 'radius' | 'half' | 'wide' | 'seat'>> = {
  sedan: { axles: [1.38, -1.42], track: 0.86, radius: 0.4, half: 2.2, wide: 0.9, seat: [-0.2, -0.32, -0.36] },
  hatch: {
    axles: [1.12, -1.18],
    track: 0.84,
    radius: 0.4,
    half: 1.8,
    wide: 0.88,
    seat: [-0.25, -0.28, -0.36],
  },
  van: { axles: [1.5, -1.62], track: 0.93, radius: 0.44, half: 2.4, wide: 0.97, seat: [0.95, 0.05, -0.42] },
  truck: {
    axles: [3.05, -1.9, -3.05],
    track: 1.1,
    radius: 0.52,
    half: 4,
    wide: 1.2,
    seat: [2.9, 0.52, -0.5],
  },
};

function lamps(t: Toy, x: number, y: number, z: number, back: number): void {
  for (const s of [1, -1]) {
    t.block([x - 0.06, y - 0.1, s * z - 0.13], [x + 0.03, y + 0.1, s * z + 0.13], LAMP, 0.04);
    t.block([back - 0.03, y - 0.09, s * z - 0.13], [back + 0.06, y + 0.09, s * z + 0.13], TAIL, 0.04);
  }
}

/** Half an orange, as big as a door, and its leaf: for the side of a lorry (`s`: which). */
function orange(t: Toy, at: P3, s: number): void {
  const disc = (r: number, c: string, out: number) =>
    t.add(new CylinderGeometry(r, r, 0.03, 18).rotateX(Math.PI / 2), c, [at[0], at[1], at[2] + s * out]);
  disc(0.74, '#ef8322', 0.01);
  disc(0.64, '#fff0d2', 0.025);
  disc(0.59, '#ffb04a', 0.04);
  for (let k = 0; k < 4; k++)
    t.add(new BoxGeometry(1.16, 0.045, 0.02).rotateZ((k * Math.PI) / 4), '#fff0d2', [
      at[0],
      at[1],
      at[2] + s * 0.06,
    ]);
  t.add(new SphereGeometry(0.3, 8, 5), '#5aa045', [at[0] + 0.3, at[1] + 0.78, at[2] + s * 0.02], (v) => {
    v.y = v.y * 0.4 + v.x * 0.3;
    v.z *= 0.14;
  });
}

/** What holds a roof up: a post of its paint at each side, from down here (x, y, z) up to there. */
function posts(t: Toy, from: P3, to: P3, thick = 0.09): void {
  const [dx, dy, dz] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  for (const s of [1, -1])
    t.add(
      new BoxGeometry(thick, dy, 0.06),
      WHITE,
      [from[0] + dx / 2, from[1] + dy / 2, s * (from[2] + dz / 2)],
      (v) => {
        v.z += s * (v.y / dy) * dz;
        v.x += (v.y / dy) * dx;
      },
    );
}

function bodyOf(model: Everyday): { body: Toy; glass: Toy } {
  const body = new Toy();
  const glass = new Toy();
  const { half: h, wide: w } = LOOKS[model];
  if (model === 'sedan' || model === 'hatch') {
    const [back, front, top] = model === 'sedan' ? [-1.4, 0.95, 1.64] : [-1.68, 0.8, 1.69];
    body.block([-h + 0.03, 0.26, -w], [h - 0.03, 0.98, w], WHITE, 0.17, [0.02, 0.05], 2);
    glass.block([back, 0.9, -w + 0.06], [front, top - 0.08, w - 0.06], GLASS, 0.12, [0.26, 0.16]);
    const mid = (back + front) / 2;
    const long = ((front - back) / 2) * 0.76;
    body.block([mid - long, top - 0.14, -0.72], [mid + long, top, 0.72], WHITE, 0.065);
    const lean = ((front - back) / 2) * 0.25;
    posts(body, [front - 0.04, 0.94, w - 0.09], [front - 0.04 - lean, top - 0.06, w - 0.22]);
    posts(body, [back + 0.05, 0.94, w - 0.09], [back + 0.06 + lean, top - 0.06, w - 0.22], 0.12);
    posts(body, [mid - 0.12, 0.94, w - 0.09], [mid - 0.12, top - 0.06, w - 0.22], 0.07);
    // (Dark inside: through the windows its own paint showed.)
    body.block([back + 0.16, 0.95, -w + 0.16], [front - 0.3, 1.02, w - 0.16], '#2e3138', 0.02);
    body.block([-h, 0.2, -w + 0.06], [-h + 0.2, 0.46, w - 0.06], TRIM, 0.06);
    body.block([h - 0.2, 0.2, -w + 0.06], [h, 0.46, w - 0.06], TRIM, 0.06);
    body.block([h - 0.06, 0.6, -0.34], [h - 0.01, 0.76, 0.34], TRIM, 0.02);
    lamps(body, h - 0.02, 0.72, w - 0.26, -h + 0.02);
    for (const s of [1, -1]) body.block([0.62, 0.95, s * w - 0.07], [0.78, 1.09, s * w + 0.09], WHITE, 0.04);
  } else if (model === 'van') {
    body.block([-h + 0.02, 0.3, -w], [0.5, 2.2, w], WHITE, 0.16, [0, 0.05], 2);
    body.block([0.2, 0.3, -w], [h - 0.02, 1.2, w], WHITE, 0.16, [0.04, 0.03], 2);
    body.block([0.3, 2.04, -w + 0.06], [h - 0.42, 2.19, w - 0.06], WHITE, 0.065);
    posts(body, [h - 0.16, 1.14, w - 0.08], [h - 0.48, 2.1, w - 0.16]);
    glass.block([0.3, 1.12, -w + 0.05], [h - 0.12, 2.06, w - 0.05], GLASS, 0.12, [0.36, 0.1]);
    body.block([-h, 0.24, -w + 0.05], [-h + 0.16, 0.5, w - 0.05], TRIM, 0.05);
    body.block([h - 0.2, 0.24, -w + 0.05], [h, 0.5, w - 0.05], TRIM, 0.05);
    lamps(body, h - 0.02, 0.86, w - 0.24, -h + 0.02);
    // Two doors at the back, one at each side, and a window cleaner's ladder.
    for (const s of [1, -1]) {
      body.slab([-h + 0.01, 1.4, s * 0.42 - 0.3], [-h + 0.05, 1.98, s * 0.42 + 0.3], GLASS);
      body.slab([-0.5, 0.62, s * w - 0.01], [-0.48, 1.98, s * w + 0.012], TRIM);
      body.slab([-0.36, 1.16, s * w - 0.01], [-0.16, 1.22, s * w + 0.035], TRIM);
      body.slab([-h + 0.2, 1.02, s * w - 0.01], [h - 1.3, 1.1, s * w + 0.02], '#f1efe8');
      body.slab([-h + 0.1, 2.3, s * 0.26 - 0.035], [h - 1.1, 2.37, s * 0.26 + 0.035], LADDER);
    }
    body.slab([-h, 0.66, -0.012], [-h + 0.04, 2.0, 0.012], TRIM);
    for (let k = 0; k < 6; k++)
      body.slab([-h + 0.3 + k * 0.5, 2.31, -0.26], [-h + 0.36 + k * 0.5, 2.36, 0.26], LADDER);
    for (const x of [-1.7, 0.6]) body.slab([x, 2.16, -0.5], [x + 0.08, 2.3, 0.5], TRIM);
  } else {
    body.block([-h, 0.5, -0.95], [h - 0.1, 0.84, 0.95], TRIM, 0.05);
    body.block([-h, 0.86, -w], [2.05, 3.4, w], '#f1efe8', 0.12, undefined, 2);
    body.block([2.15, 0.42, -1.12], [h, 1.62, 1.12], WHITE, 0.18, [0.02, 0.02], 2);
    body.block([2.15, 2.36, -1.06], [h - 0.35, 2.62, 1.06], WHITE, 0.1);
    glass.block([2.2, 1.5, -1.08], [h - 0.03, 2.5, 1.08], GLASS, 0.12, [0.18, 0.04]);
    posts(body, [h - 0.08, 1.54, 1.02], [h - 0.26, 2.44, 0.98]);
    body.slab([2.16, 1.5, -1.02], [2.24, 2.44, 1.02], WHITE);
    body.block([h - 0.14, 0.38, -1.1], [h + 0.04, 0.72, 1.1], TRIM, 0.06);
    lamps(body, h + 0.0, 1.02, 0.82, -h + 0.02);
    // Its own colour over the cab and along its box, bars between its wheels, a door that rolls up; and what it brings.
    body.block([2.2, 2.6, -0.94], [3.4, 3.3, 0.94], WHITE, 0.1, [0.62, 0.06]);
    body.slab([h - 0.04, 0.86, -0.6], [h + 0.02, 1.2, 0.6], TRIM);
    for (const s of [1, -1]) {
      for (const [y0, y1] of [
        [0.98, 1.24],
        [3.08, 3.2],
      ] as const)
        body.slab([-h + 0.16, y0, s * w - 0.02], [1.9, y1, s * w + 0.02], WHITE);
      for (const y of [0.42, 0.66])
        body.slab([-1.2, y, s * 1.04 - 0.03], [2.3, y + 0.1, s * 1.04 + 0.03], '#aeb4ba');
      orange(body, [-1.1, 2.14, s * (w + 0.01)], s);
    }
    body.slab([-h - 0.03, 1.02, -1], [-h + 0.02, 3.16, 1], '#cfd3d6');
    for (let k = 0; k < 6; k++)
      body.slab([-h - 0.05, 1.3 + k * 0.32, -0.98], [-h - 0.02, 1.34 + k * 0.32, 0.98], '#9aa0a6');
  }
  return { body, glass };
}

/** How wide a wheel is (m): fat, and standing a little out of the body, as a toy's do. */
const TREAD = 0.28;

const wheelShape = (r: number, wide: number, t = new Toy(), at: P3 = [0, 0, 0], side = 1): Toy =>
  t
    .wheel(r, wide, TYRE, at)
    .wheel(r * 0.55, 0.03, HUB, [at[0], at[1], at[2] + (side * wide) / 2])
    .slab(
      [at[0] - r * 0.42, at[1] - 0.03, at[2] + side * (wide / 2 + (side > 0 ? 0 : 0.035))],
      [at[0] + r * 0.42, at[1] + 0.03, at[2] + side * (wide / 2 + (side > 0 ? 0.035 : 0))],
      '#9aa0a6',
    );

export function carParts(model: CarModel): CarParts {
  if (isGarageKind(model)) return partsFor(model);
  const look = LOOKS[model];
  const { body, glass } = bodyOf(model);
  return { ...look, body: body.build(), glass: glass.build(), wheel: wheelShape(look.radius, TREAD).build() };
}

/** The same car in one piece, for the traffic's many: wheels, windows and all. */
export function wholeCar(model: Everyday): BufferGeometry {
  const look = LOOKS[model];
  const { body, glass } = bodyOf(model);
  const whole = body.with(glass);
  for (const x of look.axles)
    for (const s of [1, -1]) wheelShape(look.radius, TREAD, whole, [x, look.radius, s * look.track], s);
  return whole.build();
}
