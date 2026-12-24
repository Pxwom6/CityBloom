/**
 * The giant duck, the flying saucer and what comes with them (docs/plans/silly-disasters.md), made in code. The
 * two of them are the roundest things in the game, so they are put together from bent balls (`Clay`) and not from
 * boxes. Local space: x is forward, y up, z to its right; metres.
 */
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Mesh,
  Object3D,
  SRGBColorSpace,
  Vector3,
  type Material,
} from 'three';
import { ModelBuilder } from './assets/builder';

const C = (hex: string) => new Color(hex);
type V3 = [number, number, number];
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Smooth shapes in one geometry: balls bent by a function of where on the ball a point is, and turned profiles. */
export class Clay {
  private readonly pos: number[] = [];
  private readonly col: number[] = [];
  private readonly idx: number[] = [];

  /** A ball (points on it have length 1) bent by `shape` and painted by `paint`. */
  ball(
    across: number,
    down: number,
    shape: (x: number, y: number, z: number) => V3,
    paint: Color | ((x: number, y: number, z: number) => Color),
  ): this {
    const base = this.pos.length / 3;
    const put = (x: number, y: number, z: number) => {
      this.pos.push(...shape(x, y, z));
      const c = paint instanceof Color ? paint : paint(x, y, z);
      this.col.push(c.r, c.g, c.b);
    };
    put(0, 1, 0);
    for (let j = 1; j < down; j++) {
      const a = (j / down) * Math.PI;
      for (let i = 0; i < across; i++) {
        const b = (i / across) * Math.PI * 2;
        put(Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b));
      }
    }
    put(0, -1, 0);
    const at = (j: number, i: number) =>
      j === 0
        ? base
        : j === down
          ? base + 1 + (down - 1) * across
          : base + 1 + (j - 1) * across + (i % across);
    for (let j = 0; j < down; j++)
      for (let i = 0; i < across; i++) {
        if (j > 0) this.idx.push(at(j, i), at(j, i + 1), at(j + 1, i));
        if (j < down - 1) this.idx.push(at(j, i + 1), at(j + 1, i + 1), at(j + 1, i));
      }
    return this;
  }

  /** An egg-shaped ball: where its middle is, and its three half-widths. */
  egg(at: V3, r: V3, paint: Color, across = 14, down = 10): this {
    return this.ball(
      across,
      down,
      (x, y, z) => [at[0] + x * r[0], at[1] + y * r[1], at[2] + z * r[2]],
      paint,
    );
  }

  /** A profile (radius, height, colour) turned round the y axis, from underneath to the top. */
  turned(profile: readonly [number, number, Color][], across: number): this {
    // A colour changes along a crisp edge: each band has its own ring of points.
    for (let j = 0; j + 1 < profile.length; j++) {
      const base = this.pos.length / 3;
      const [a, b] = [profile[j]!, profile[j + 1]!];
      for (const [r, y] of [a, b])
        for (let i = 0; i < across; i++) {
          const t = (i / across) * Math.PI * 2;
          this.pos.push(Math.cos(t) * r, y, Math.sin(t) * r);
          this.col.push(b[2].r, b[2].g, b[2].b);
        }
      for (let i = 0; i < across; i++) {
        const n = (i + 1) % across;
        this.idx.push(base + i, base + across + i, base + n, base + n, base + across + i, base + across + n);
      }
    }
    return this;
  }

  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.col), 3));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    return g;
  }
}

function part(g: BufferGeometry, mat: Material, at: V3 = [0, 0, 0]): Mesh {
  const m = new Mesh(g, mat);
  m.position.set(...at);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// ---------------------------------------------------------------- the duck

const YELLOW = C('#ffd21c');
const YELLOW_DEEP = C('#f7b90c');
const ORANGE = C('#ff8420');
const ORANGE_DEEP = C('#e5660f');
const BLACK = C('#17181c');
const WHITE = C('#ffffff');

/** Metres: its soles to the middle of its body, and how deep it sits when it swims. */
export const DUCK = { legs: 6.4, middle: 15, floats: 9.6, tall: 41, long: 45, foot: 6 };

export interface DuckRig {
  root: Object3D;
  /** Everything above the legs: turned to lean, nod and dabble. */
  body: Object3D;
  head: Object3D;
  jaw: Object3D;
  wings: [Object3D, Object3D];
  legs: [Object3D, Object3D];
  feet: [Object3D, Object3D];
}

/** The toy itself: a big round body with its tail turned up, a round head, stubby wings and flat orange feet. */
export function duckRig(mat: Material): DuckRig {
  const root = new Object3D();
  const body = new Object3D();
  body.position.y = DUCK.middle;
  const trunk = new Clay().ball(
    40,
    26,
    (x, y, z) => {
      let [X, Y, Z] = [17 * x, 10.6 * y, 13 * z];
      if (y < 0) Y *= 0.82;
      // A puffed-out breast, and the back dipping towards a tail turned up to a point.
      if (x > 0) {
        Y += 1.9 * x * x;
        Z *= 1 + 0.07 * x;
      }
      const t = clamp01((-x - 0.3) / 0.7);
      Y += 11.5 * t * t * (0.8 + 0.3 * y);
      Z *= 1 - 0.74 * t * t;
      X -= 3.6 * t * t;
      return [X, Y, Z];
    },
    (_x, y) => YELLOW.clone().lerp(YELLOW_DEEP, clamp01((-y - 0.25) * 0.9)),
  );
  body.add(part(trunk.build(), mat));

  const head = new Object3D();
  head.position.set(7.4, 8.2, 0);
  const skull = new Clay()
    .ball(
      32,
      22,
      (x, y, z) => {
        // Cheeks out, crown a little higher than round, a neck running down into the body.
        const cheek = 1 + 0.07 * clamp01(1 - Math.abs(y + 0.2) * 1.6);
        const neck = clamp01((-y - 0.45) / 0.55);
        return [1.4 + 9 * x * cheek - neck * 1.2, 8.4 + 9.1 * y - neck * 2.6, 9 * z * cheek];
      },
      YELLOW,
    )
    // A tuft.
    .egg([-1.6, 18.1, 0], [2.5, 0.95, 0.8], YELLOW, 10, 7)
    .egg([-0.7, 18.6, 0.6], [1.9, 0.7, 0.6], YELLOW, 10, 7)
    .egg([-0.7, 18.6, -0.6], [1.9, 0.7, 0.6], YELLOW, 10, 7);
  for (const s of [-1, 1])
    skull
      .egg([7.7, 11.1, 4.9 * s], [1.15, 1.95, 1.45], BLACK, 14, 10)
      .egg([8.55, 12.1, 5.0 * s], [0.42, 0.62, 0.5], WHITE, 8, 6);
  // The upper half of the beak, turned up at the tip.
  skull.ball(
    22,
    12,
    (x, y, z) => [
      11.6 + 5.4 * x,
      7.7 + 1.45 * y + 1.5 * x * Math.abs(x) * (x > 0 ? 1 : 0),
      4.7 * z * (1 - 0.12 * x),
    ],
    ORANGE,
  );
  head.add(part(skull.build(), mat));
  const jaw = part(
    new Clay().ball(18, 10, (x, y, z) => [3.4 + 4.1 * x, 1.05 * y + 0.5 * x, 3.7 * z], ORANGE_DEEP).build(),
    mat,
    [7.6, 6.2, 0],
  );
  head.add(jaw);
  body.add(head);

  const wings = [-1, 1].map((s) => {
    const g = new Clay().ball(
      24,
      14,
      (x, y, z) => {
        const back = clamp01(-x);
        // Hinged at its shoulder, the feathers at the back turned up a little.
        return [-7 + 9.6 * x, 6 * y * (1 - 0.35 * back) + 4 * back * back, s * 1.1 + 1.9 * z];
      },
      (x) => YELLOW_DEEP.clone().lerp(YELLOW, clamp01(0.45 + 0.5 * x)),
    );
    const w = part(g.build(), mat, [5.2, 1.6, 11.6 * s]);
    body.add(w);
    return w;
  }) as [Mesh, Mesh];

  const feet = [-1, 1].map(() => {
    const g = new Clay()
      .ball(
        30,
        8,
        (x, y, z) => {
          // Three toes with a web between them.
          const a = Math.atan2(z, x);
          const toes = Math.abs(a) < 1.25 ? 0.86 + 0.2 * Math.abs(Math.cos(a * 2.55)) : 0.86;
          const wide = 0.62 + 0.38 * clamp01((x + 1) / 1.5);
          return [2.2 + 7.2 * x * toes, 0.7 + 0.75 * y, 5.6 * z * wide * toes];
        },
        ORANGE,
      )
      .egg([-1.4, 1.1, 0], [1.9, 1.3, 1.9], ORANGE_DEEP, 10, 6);
    const f = part(g.build(), mat);
    root.add(f);
    return f;
  }) as [Mesh, Mesh];
  // A metre long, from the ankle up: `standDuck` stretches and leans each to where it goes in under the body.
  const legs = feet.map(() => {
    const m = part(new Clay().egg([0, 0.5, 0], [1.75, 0.62, 1.75], ORANGE_DEEP, 12, 8).build(), mat);
    root.add(m);
    return m;
  }) as [Mesh, Mesh];
  root.add(body);
  return { root, body, head, jaw, wings, feet, legs };
}

const UP = new Vector3(0, 1, 0);
const ankle = new Vector3();
const hip = new Vector3();

/** Its legs, from its feet to under its body, however far apart a stride has put them. */
export function standDuck({ body, feet, legs }: Pick<DuckRig, 'body' | 'feet' | 'legs'>): void {
  legs.forEach((leg, i) => {
    const foot = feet[i]!;
    ankle.set(-1.4, 0.6, 0).applyEuler(foot.rotation).add(foot.position);
    const reach = Math.max(-9, Math.min(9, ankle.x - body.position.x)) * 0.5;
    hip
      .set(reach, -5.2, i ? 4.4 : -4.4)
      .applyEuler(body.rotation)
      .add(body.position);
    leg.position.copy(ankle);
    hip.sub(ankle);
    leg.scale.y = Math.max(1, hip.length());
    leg.quaternion.setFromUnitVectors(UP, hip.normalize());
  });
}

/** A striped parachute over it, with its strings: the harness is at the origin. */
export function parachute(mat: Material): Mesh {
  const cols = [C('#ef4b4b'), WHITE];
  const clay = new Clay();
  // Eight gores, each belling out between the strings.
  clay.ball(
    64,
    20,
    (x, y, z) => {
      const a = Math.atan2(z, x);
      const bell = 1 + 0.045 * Math.abs(Math.sin(a * 4));
      const under = y < 0;
      return [
        27 * x * bell * (under ? 0.98 : 1),
        40 + (under ? 3.4 : 16) * Math.max(-0.2, y),
        27 * z * bell * (under ? 0.98 : 1),
      ];
    },
    (x, _y, z) => cols[Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 8 + 1e-6) % 2]!,
  );
  const m = part(clay.build(), mat);
  const strings = new ModelBuilder();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p = [Math.cos(a) * 26.6, 39.6, Math.sin(a) * 26.6];
    const q = [Math.cos(a) * 3, 2, Math.sin(a) * 3];
    const [nx, nz] = [-Math.sin(a) * 0.16, Math.cos(a) * 0.16];
    for (const s of [1, -1])
      strings.quad(
        [q[0]! - nx * s, q[1]!, q[2]! - nz * s],
        [p[0]! - nx * s, p[1]!, p[2]! - nz * s],
        [p[0]! + nx * s, p[1]!, p[2]! + nz * s],
        [q[0]! + nx * s, q[1]!, q[2]! + nz * s],
        C('#f4efe2'),
      );
  }
  m.add(part(plain(strings), mat));
  return m;
}

// ---------------------------------------------------------------- the saucer

const MINT = C('#bfeee0');
const MINT_DEEP = C('#7fcfc0');
const CORAL = C('#ff6f61');
const UNDER = C('#4c6a7c');
const GREEN = C('#8be04e');

/** Metres: its rim, and how many lamps are round it. */
export const SAUCER = { rim: 22, lamps: 14 };

export interface SaucerRig {
  root: Object3D;
  /** The plates, which go round; the cabin on top doesn't. */
  disc: Object3D;
  pilots: Object3D[];
}

export function saucerRig(mat: Material, glass: Material): SaucerRig {
  const root = new Object3D();
  const hull = new Clay().turned(
    [
      [0.01, -3.4, UNDER],
      [5.4, -3.6, C('#ffe9a8')],
      [6.6, -2.9, UNDER],
      [18.6, -0.9, UNDER],
      [21.4, -0.5, CORAL],
      [22, 0.4, CORAL],
      [21.2, 1.25, CORAL],
      [17.4, 2.2, MINT],
      [16.2, 2.5, MINT_DEEP],
      [11, 4.2, MINT],
      [10, 5.2, CORAL],
      [8.9, 5.4, MINT_DEEP],
      [0.01, 5.2, MINT_DEEP],
    ],
    48,
  );
  const disc = part(hull.build(), mat);
  // Raised ribs on the top, so that its turning shows.
  const ribs = new Clay();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    ribs.ball(
      10,
      8,
      (x, y, z) => {
        const r = 14.2 + 3.2 * x;
        return [c * r - s * 0.9 * z, 3.15 - 0.3 * (r - 14.2) + 0.75 * y, s * r + c * 0.9 * z];
      },
      CORAL,
    );
  }
  disc.add(part(ribs.build(), mat));
  root.add(disc);
  const dome = part(
    new Clay()
      .ball(28, 16, (x, y, z) => [8.8 * x, 5.2 + 8.6 * Math.max(0, y), 8.8 * z], C('#d6fbff'))
      .build(),
    glass,
  );
  dome.castShadow = false;
  dome.renderOrder = 6;
  root.add(dome);
  // A window's shine on it, as a toy's has.
  const shine = part(
    new Clay()
      .ball(
        14,
        8,
        (x, y, z) => {
          const [a, b] = [0.95 + 0.42 * x, 0.72 + 0.2 * y];
          const r = 8.95 + 0.12 * z;
          return [
            Math.cos(a) * Math.cos(b) * r,
            5.2 + Math.sin(b) * r * 0.975,
            Math.sin(a) * Math.cos(b) * r,
          ];
        },
        WHITE,
      )
      .build(),
    mat,
  );
  shine.castShadow = false;
  root.add(shine);
  // Two pilots: all head, with big dark eyes, and a hand each to wave.
  const pilots = [-1, 1].map((s) => {
    const g = new Clay()
      .egg([0, 1.2, 0], [1.3, 1.7, 1.4], GREEN)
      .egg([0.1, 4.2, 0], [2, 1.8, 2.2], GREEN)
      .egg([1.65, 4.4, 0.95], [0.6, 0.95, 0.7], BLACK, 10, 8)
      .egg([1.65, 4.4, -0.95], [0.6, 0.95, 0.7], BLACK, 10, 8)
      .egg([2.15, 4.85, 0.8], [0.18, 0.25, 0.2], WHITE, 6, 5)
      .egg([2.15, 4.85, -1.1], [0.18, 0.25, 0.2], WHITE, 6, 5)
      .egg([0, 6.6, 0.8], [0.16, 1, 0.16], GREEN, 6, 5)
      .egg([0, 6.6, -0.8], [0.16, 1, 0.16], GREEN, 6, 5)
      .egg([0, 7.7, 0.8], [0.42, 0.42, 0.42], CORAL, 8, 6)
      .egg([0, 7.7, -0.8], [0.42, 0.42, 0.42], CORAL, 8, 6);
    const p = part(g.build(), mat, [1.2 * s, 5.1, 3 * s]);
    const arm = part(new Clay().egg([0, 1.5, 0], [0.35, 1.7, 0.35], GREEN, 8, 6).build(), mat, [
      0.4,
      1.7,
      1.5 * s,
    ]);
    p.add(arm);
    p.rotation.y = s > 0 ? -0.9 : 0.9 + Math.PI;
    root.add(p);
    return p;
  });
  return { root, disc, pilots };
}

/** The cone of light: 1 m tall and 1 m wide at the bottom, `v` from 0 at the top to 1 on the ground. */
export function beamGeometry(across = 40): BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= 6; j++)
    for (let i = 0; i <= across; i++) {
      const a = (i / across) * Math.PI * 2;
      const v = j / 6;
      const r = 0.36 + 0.64 * v;
      pos.push(Math.cos(a) * r, 1 - v, Math.sin(a) * r);
      uv.push(i / across, v);
      if (i < across && j < 6) {
        const k = j * (across + 1) + i;
        idx.push(k, k + 1, k + across + 1, k + 1, k + across + 2, k + across + 1);
      }
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  return g;
}

// ---------------------------------------------------------------- what goes up, and what is left

/** A built model as a geometry: positions, normals and colours. */
export function plain(
  m: ModelBuilder | { pos: Float32Array; nrm: Float32Array; col: Float32Array },
): BufferGeometry {
  const d = m instanceof ModelBuilder ? m.build() : m;
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(d.pos, 3));
  g.setAttribute('normal', new BufferAttribute(d.nrm, 3));
  g.setAttribute('color', new BufferAttribute(d.col, 3));
  return g;
}

/** A clump of trees with a lump of earth on their roots. */
export function clump(): BufferGeometry {
  const c = new Clay();
  const spots: [number, number, number][] = [
    [0, 0, 1.25],
    [3.6, 1.4, 0.95],
    [-3.2, 2.2, 1.05],
    [1.2, -3.7, 0.9],
    [-2.7, -2.6, 0.8],
  ];
  for (const [i, [x, z, k]] of spots.entries()) {
    c.egg([x, 0.2, z], [1.9 * k, 1.1 * k, 1.9 * k], C('#7a5a3a'), 9, 6);
    c.egg([x, 2.2 * k, z], [0.4 * k, 2.2 * k, 0.4 * k], C('#8a6040'), 7, 5);
    const leaf = C(i % 2 ? '#5aa54c' : '#4a9345');
    c.egg([x, 5.6 * k, z], [2.4 * k, 2.6 * k, 2.4 * k], leaf, 11, 8);
    c.egg(
      [x + 0.8 * k, 7.3 * k, z - 0.4 * k],
      [1.6 * k, 1.7 * k, 1.6 * k],
      leaf.clone().offsetHSL(0, 0, 0.05),
      10,
      7,
    );
  }
  return c.build();
}

/** A little round car, 5 m long. */
export function toyCar(): BufferGeometry {
  const m = new ModelBuilder();
  const red = C('#e2483d');
  m.box(-2.5, 2.5, 0.55, 1.45, -1.1, 1.1, red);
  m.box(-1.5, 1.2, 1.45, 2.3, -0.95, 0.95, C('#cfe6f2'), red);
  m.box(-0.25, 0, 1.45, 2.32, -0.98, 0.98, red);
  for (const x of [-1.6, 1.6])
    for (const z of [-1.05, 0.75]) m.box(x - 0.5, x + 0.5, 0, 1, z, z + 0.3, C('#26282d'));
  m.box(2.5, 2.56, 0.85, 1.15, -0.95, -0.5, C('#fff3c4'));
  m.box(2.5, 2.56, 0.85, 1.15, 0.5, 0.95, C('#fff3c4'));
  return plain(m);
}

/** A garden shed with its door open and a flower pot by it. */
export function shed(): BufferGeometry {
  const m = new ModelBuilder();
  const planks = [C('#9fc4b0'), C('#90b8a3')];
  for (let i = 0; i < 8; i++) {
    const x = -2.2 + i * 0.55;
    m.box(x, x + 0.55, 0, 2.6, -1.7, 1.7, planks[i % 2]!);
  }
  m.gable(-2.2, 2.2, -1.7, 1.7, 2.6, 1.3, C('#c0574a'), planks[0]!, true, 0.35);
  m.box(-0.6, 0.6, 0, 2.1, -1.76, -1.7, C('#3c3a3d'));
  m.box(0.6, 0.7, 0, 2.1, -2.8, -1.7, C('#f4efe2'));
  m.box(-1.8, -1, 1.2, 2, -1.78, -1.7, C('#cfe6f2'));
  m.frustum(-1.6, -2.3, 0.3, 0.42, 0, 0.6, C('#c26a45'), 8);
  m.frustum(-1.6, -2.3, 0.1, 0.55, 0.6, 1.3, C('#ee6f9a'), 7);
  return plain(m);
}

/** A dish off somebody's roof. */
export function dish(): BufferGeometry {
  const c = new Clay();
  c.ball(
    22,
    8,
    (x, y, z) => [x * 3.4, 2.4 + 1.2 * Math.min(0, y) + (y > 0 ? -0.5 : 0), z * 3.4],
    C('#eef3f5'),
  );
  c.egg([0, 0.6, 0], [0.4, 1.4, 0.4], C('#8b949c'), 8, 6);
  c.egg([0, 3.4, 0], [0.45, 0.45, 0.45], C('#e2483d'), 8, 6);
  return c.build();
}

/** What a duck leaves where there is no water: an egg the size of a shed, in a nest of park benches' slats. */
export function giantEgg(): BufferGeometry {
  const c = new Clay();
  c.ball(
    30,
    22,
    (x, y, z) => {
      const k = y > 0 ? 1 - 0.16 * y : 1;
      return [3.9 * x * k, 5.6 + 5.3 * y, 3.9 * z * k];
    },
    (x, y, z) =>
      Math.sin(x * 9 + 1) * Math.sin(y * 11) * Math.sin(z * 9 + 2) > 0.42 ? C('#8fc9d8') : C('#dff3f2'),
  );
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    const lean = 0.5 + 0.4 * Math.sin(i * 2.4);
    c.ball(
      6,
      5,
      (x, y, z) => {
        const [u, w] = [3.1 * x, 0.32 * z];
        return [
          ca * 4.6 - sa * u * 1 + ca * w,
          0.9 + lean * x + 0.32 * y + (i % 3) * 0.5,
          sa * 4.6 + ca * u + sa * w,
        ];
      },
      C(i % 2 ? '#b98b52' : '#9d7340'),
    );
  }
  return c.build();
}

/** A heap of loaves on a round table, for the middle of the bread stalls. */
export function loaves(): BufferGeometry {
  const c = new Clay();
  c.egg([0, 0.55, 0], [3.4, 0.5, 3.4], C('#f3ead8'), 18, 6);
  c.egg([0, 0.25, 0], [3, 0.5, 3], C('#d94f45'), 18, 6);
  const crust = [C('#d9964a'), C('#c97f36'), C('#e7b066')];
  let n = 0;
  for (const [y, r, many] of [
    [1.2, 2.2, 8],
    [2.1, 1.4, 6],
    [3, 0.6, 3],
  ] as const)
    for (let i = 0; i < many; i++) {
      const a = (i / many) * Math.PI * 2 + y;
      const [ca, sa] = [Math.cos(a), Math.sin(a)];
      const col = crust[n++ % 3]!;
      c.ball(
        9,
        7,
        (x, yy, z) => [
          ca * r - sa * 1.35 * x + ca * 0.55 * z,
          y + 0.55 * yy,
          sa * r + ca * 1.35 * x + sa * 0.55 * z,
        ],
        (x, yy) => (yy > 0.4 && Math.abs(Math.sin(x * 7)) > 0.82 ? C('#f6dcab') : col),
      );
    }
  return c.build();
}

// ---------------------------------------------------------------- painted on the ground

function canvas(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void): CanvasTexture {
  const el = document.createElement('canvas');
  el.width = el.height = size;
  const g = el.getContext('2d')!;
  draw(g, size);
  const t = new CanvasTexture(el);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** The outline of its foot, toes to the right (+u), as `feet` in `duckRig` is. */
export function footPicture(): CanvasTexture {
  return canvas(128, (g, s) => {
    g.translate(s / 2, s / 2);
    const k = s / 20;
    const outline = (grow: number) => {
      g.beginPath();
      for (let i = 0; i <= 60; i++) {
        const b = (i / 60) * Math.PI * 2;
        const [x, z] = [Math.cos(b), Math.sin(b)];
        const a = Math.atan2(z, x);
        const toes = (Math.abs(a) < 1.25 ? 0.86 + 0.2 * Math.abs(Math.cos(a * 2.55)) : 0.86) * grow;
        const wide = 0.62 + 0.38 * clamp01((x + 1) / 1.5);
        g.lineTo(7.2 * x * toes * k, 5.6 * z * wide * toes * k);
      }
      g.closePath();
    };
    // Trodden earth, darker where the toes dug in, with a rim pushed up round it.
    outline(1.16);
    g.fillStyle = 'rgba(180,150,104,0.5)';
    g.fill();
    outline(1);
    g.fillStyle = 'rgba(124,94,62,0.85)';
    g.fill();
    g.strokeStyle = 'rgba(92,67,43,0.85)';
    g.lineCap = 'round';
    g.lineWidth = 1.3 * k;
    for (const a of [-0.62, 0, 0.62]) {
      g.beginPath();
      g.moveTo(-3.4 * k, 0);
      g.lineTo(Math.cos(a) * 6 * k, Math.sin(a) * 5 * k);
      g.stroke();
    }
  });
}

export function puddlePicture(): CanvasTexture {
  return canvas(64, (g, s) => {
    const f = g.createRadialGradient(s / 2, s / 2, s * 0.2, s / 2, s / 2, s * 0.5);
    f.addColorStop(0, 'rgba(150,205,232,0.85)');
    f.addColorStop(0.72, 'rgba(120,180,214,0.8)');
    f.addColorStop(0.9, 'rgba(225,244,252,0.75)');
    f.addColorStop(1, 'rgba(225,244,252,0)');
    g.fillStyle = f;
    g.fillRect(0, 0, s, s);
  });
}

/** A field of ripe corn with a pattern pressed in it: one of three, by `which`. */
export function circlePicture(which: number): CanvasTexture {
  return canvas(512, (g, s) => {
    const r = s / 2;
    g.translate(r, r);
    // The corn: gold, in rows, its edge ragged.
    g.beginPath();
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const k = r * (0.955 + 0.03 * Math.sin(i * 2.7) + 0.012 * Math.sin(i * 7.1));
      g.lineTo(Math.cos(a) * k, Math.sin(a) * k);
    }
    g.closePath();
    g.save();
    g.clip();
    g.fillStyle = '#e0b84c';
    g.fillRect(-r, -r, s, s);
    for (let i = -64; i < 64; i++) {
      g.fillStyle = i % 2 ? 'rgba(196,148,46,0.55)' : 'rgba(247,216,120,0.5)';
      g.fillRect(-r, i * 4, s, 2);
    }
    const flat = 'rgb(150,112,48)';
    const swirl = 'rgba(206,166,84,0.5)';
    const ring = (x: number, y: number, a: number, w: number) => {
      g.beginPath();
      g.arc(x * r, y * r, a * r, 0, Math.PI * 2);
      g.lineWidth = w * r;
      g.strokeStyle = flat;
      g.stroke();
      g.lineWidth = w * r * 0.22;
      g.strokeStyle = swirl;
      g.stroke();
    };
    const spot = (x: number, y: number, a: number) => {
      g.beginPath();
      g.arc(x * r, y * r, a * r, 0, Math.PI * 2);
      g.fillStyle = flat;
      g.fill();
      g.beginPath();
      g.arc(x * r, y * r, a * r * 0.55, 0, Math.PI * 2);
      g.lineWidth = a * r * 0.16;
      g.strokeStyle = swirl;
      g.stroke();
    };
    const arms = [6, 5, 8][which % 3]!;
    ring(0, 0, 0.8, 0.07);
    if (which % 3 === 0) {
      ring(0, 0, 0.44, 0.09);
      spot(0, 0, 0.17);
    } else if (which % 3 === 1) {
      // A duckling's face, for whoever knows: two eyes and a beak.
      ring(0, 0, 0.5, 0.06);
      spot(-0.2, -0.12, 0.1);
      spot(0.2, -0.12, 0.1);
      spot(0, 0.17, 0.12);
    } else {
      ring(0, 0, 0.3, 0.1);
      ring(0, 0, 0.55, 0.05);
    }
    for (let i = 0; i < arms; i++) {
      const a = (i / arms) * Math.PI * 2;
      const [c, z] = [Math.cos(a), Math.sin(a)];
      spot(c * 0.8, z * 0.8, 0.105);
      g.beginPath();
      g.moveTo(c * 0.5 * r, z * 0.5 * r);
      g.lineTo(c * 0.72 * r, z * 0.72 * r);
      g.lineWidth = 0.05 * r;
      g.strokeStyle = flat;
      g.stroke();
    }
    g.restore();
  });
}
