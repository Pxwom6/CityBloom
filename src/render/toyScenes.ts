/**
 * Little toy towns for the menus' picture cards (the menu refresh): the game's own buildings on a wooden
 * tray, with a few oversized things that say what the card is for (the players' pins, a chequered flag,
 * stacks of coins, a cup). Drawn once each with a small WebGL view of their own, which is thrown away
 * after; the cards keep the pictures. The light and the tray are the map model's (`mapDiorama.ts`).
 */
import {
  Box3,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshPhongMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShadowMaterial,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
} from 'three';
import type { DressId } from '../data/dress';
import type { PaintId } from '../data/paints';
import { OWN_GLOW, type ModelData } from './assets/builder';
import { assets } from './assets/registry';
import { DRESSING, shinesAtNight } from './dress';
import { glowOf } from './paints';

export type ToySceneId =
  'together' | 'region' | 'join' | 'race' | 'rich' | 'happy' | 'mixed' | 'street' | 'corner';

/** The players' colours the pictures use (the first four of `PLAYER_COLORS`). */
const PLAYERS = [0xe4572e, 0x2e86de, 0x2bb673, 0xf2a541] as const;
const GOLD = 0xf5b82e;

const std = (color: number, more: { emissive?: number } = {}) => new MeshLambertMaterial({ color, ...more });
const shiny = (color: number) => new MeshPhongMaterial({ color, shininess: 70, specular: 0x665533 });

/** A rounded slab, its top at y. */
function slab(w: number, d: number, r: number, height: number, top: number, color: number): Mesh {
  const [x, z] = [w / 2, d / 2];
  const s = new Shape();
  s.moveTo(-x + r, -z);
  s.lineTo(x - r, -z);
  s.quadraticCurveTo(x, -z, x, -z + r);
  s.lineTo(x, z - r);
  s.quadraticCurveTo(x, z, x - r, z);
  s.lineTo(-x + r, z);
  s.quadraticCurveTo(-x, z, -x, z - r);
  s.lineTo(-x, -z + r);
  s.quadraticCurveTo(-x, -z, -x + r, -z);
  const g = new ExtrudeGeometry(s, { depth: height, bevelEnabled: false, curveSegments: 6 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, top - height, 0);
  return new Mesh(g, std(color));
}

function shape(pos: Float32Array, nrm: Float32Array, col: Float32Array): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('normal', new BufferAttribute(nrm, 3));
  g.setAttribute('color', new BufferAttribute(col, 3));
  return g;
}

/** A steady number from 0 to 1. */
function hash(n: number): number {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** What a scene is put together from; everything stands on y = 0, metres. */
class Builder {
  readonly group = new Group();
  /** Kit buildings it stands without: they have been asked for (src/client/designs.ts). */
  waiting = false;
  private building = new MeshLambertMaterial({ vertexColors: true });
  private shining = new MeshBasicMaterial({ vertexColors: true });

  /** What the picture is of, where that isn't all there is in the scene. */
  focus: Box3 | null = null;

  /** The paint its homes, shops and works wear, and whether its lamps are lit (`glowOf`). */
  constructor(
    private paint: PaintId | null = null,
    private night = false,
    /** What they are dressed up with. */
    readonly dress: DressId | null = null,
  ) {}

  add(m: Mesh | Group, x = 0, y = 0, z = 0): Mesh | Group {
    m.position.add(new Vector3(x, y, z));
    this.group.add(m);
    return m;
  }

  /** A piece of land on its tray. */
  land(x: number, z: number, w: number, d: number): void {
    this.add(slab(w, d, 5, 1.6, 0, 0x8cc05a), x, 0, z);
    this.add(slab(w - 0.2, d - 0.2, 5, 5.4, -1.6, 0x8a6238), x, 0, z);
    this.add(slab(w + 5, d + 5, 7, 3, -7, 0xc58f5c), x, 0, z);
  }

  /** A building, and how tall it is. */
  private model(m: ModelData, x: number, z: number, turn: number): number {
    if (m.waiting) this.waiting = true;
    this.place(this.night ? this.lit(m) : new Mesh(shape(m.pos, m.nrm, m.col), this.building), x, z, turn);
    return m.height;
  }

  private place(mesh: Mesh | Group, x: number, z: number, turn: number): void {
    // (Models face −z; the camera stands on the other side.)
    mesh.rotation.y = Math.PI + (turn * Math.PI) / 2;
    mesh.position.set(x, 0.05, z);
    this.group.add(mesh);
  }

  /** After dark: what shines (its neon in its own colour, half of its windows) apart from what doesn't. */
  private lit(m: ModelData): Group {
    const { pos, nrm, col, emi, win } = m;
    const parts = [false, true].map((shines) => {
      const at: number[] = [];
      for (let i = 0; i < emi.length; i += 3) {
        const pane = !!win?.[i] && hash(win[i]!) < 0.6;
        if ((emi[i]! > OWN_GLOW || pane) === shines) at.push(i, i + 1, i + 2);
      }
      const of = (a: Float32Array) =>
        Float32Array.from(at.flatMap((i) => [a[i * 3]!, a[i * 3 + 1]!, a[i * 3 + 2]!]));
      const paint = of(col);
      if (shines) at.forEach((i, k) => win?.[i] && paint.set([1, 0.66, 0.33], k * 3));
      return new Mesh(shape(of(pos), of(nrm), paint), shines ? this.shining : this.building);
    });
    return new Group().add(...parts);
  }

  /** A home, shop or works (`R013`), its lot in cells. */
  zoned(def: string, w: number, d: number, look: number, x: number, z: number, turn = 0): number {
    const tall = this.model(assets.zoned(def, w, d, look, this.paint), x, z, turn);
    if (this.dress) {
      const m = assets.dress(def, w, d, look, this.dress);
      if (!m) this.waiting = true;
      else {
        const up = this.night ? this.lit(m) : new Mesh(shape(m.pos, m.nrm, m.col), this.building);
        // (Every set's picture is framed as the bare street is, so that they can stand in for one another.)
        up.traverse((o) => (o.userData.unframed = true));
        this.place(up, x, z, turn);
      }
    }
    return tall;
  }

  civic(def: string, x: number, z: number, turn = 0): number {
    return this.model(assets.civic(def, 0), x, z, turn);
  }

  /** A street from one point to another along x or z, with its pavements and the line down the middle. */
  road(x0: number, z0: number, x1: number, z1: number): void {
    const along = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    const len = Math.hypot(x1 - x0, z1 - z0);
    const strip = (l: number, w: number, y: number, color: number, off = 0) => {
      const m = new Mesh(new PlaneGeometry(along ? l : w, along ? w : l), std(color));
      m.rotation.x = -Math.PI / 2;
      this.add(m, (x0 + x1) / 2 + (along ? off : 0), y, (z0 + z1) / 2 + (along ? 0 : off));
    };
    strip(len, 11, 0.05, 0xd8d2c4);
    strip(len, 8, 0.1, 0x5f6770);
    for (let t = 3; t < len - 2; t += 6) strip(2.6, 0.5, 0.16, 0xf6f1de, t - len / 2);
  }

  car(x: number, z: number, along: boolean, color: number): void {
    const g = new Group();
    const body = new Mesh(new BoxGeometry(4.6, 1.3, 2.1), std(color));
    body.position.y = 1.1;
    const cabin = new Mesh(new BoxGeometry(2.5, 1.1, 1.8), std(0x33475a));
    cabin.position.set(-0.2, 2.2, 0);
    g.add(body, cabin);
    if (!along) g.rotation.y = Math.PI / 2;
    this.add(g, x, 0.1, z);
  }

  /** Trees at these points; every third a conifer. */
  trees(points: readonly (readonly [number, number])[]): void {
    points.forEach(([x, z], i) => {
      const k = 0.85 + hash(i + points.length) * 0.4;
      const conifer = i % 3 === 0;
      const crown = conifer
        ? new Mesh(new ConeGeometry(2.4, 7, 8), std(0x3f7d4a))
        : new Mesh(new IcosahedronGeometry(2.8, 1), std(i % 2 ? 0x5d9c43 : 0x6bab4c));
      crown.position.y = conifer ? 5 : 5.2;
      const trunk = new Mesh(new CylinderGeometry(0.45, 0.55, 3, 6), std(0x7a5a3c));
      trunk.position.y = 1.5;
      const g = new Group();
      g.add(trunk, crown);
      g.scale.setScalar(k);
      this.add(g, x, 0, z);
    });
  }

  /** A player's pin, its point at y, as tall as it is (`size`). */
  pin(x: number, y: number, z: number, player: number, size = 17): void {
    const r = size * 0.3;
    const profile: Vector2[] = [new Vector2(0.01, 0)];
    // From the point up its straight side, round over the top.
    const from = -0.62;
    for (let i = 0; i <= 18; i++) {
      const a = from + ((Math.PI / 2 - from) * i) / 18;
      profile.push(new Vector2(Math.max(0.01, Math.cos(a) * r), size - r + Math.sin(a) * r));
    }
    const g = new Group();
    const color = PLAYERS[player % PLAYERS.length]!;
    g.add(
      new Mesh(
        new LatheGeometry(profile, 32),
        new MeshPhongMaterial({ color, shininess: 60, specular: 0x444444 }),
      ),
    );
    const eye = new Mesh(new SphereGeometry(r * 0.5, 20, 14), std(0xffffff, { emissive: 0x555555 }));
    // On the side towards the camera.
    eye.position.set(-r * 0.42, size - r + r * 0.28, r * 0.62);
    g.add(eye);
    this.add(g, x, y, z);
  }

  /** A flag in a player's colour. */
  flag(x: number, y: number, z: number, color: number, size = 20): void {
    const g = new Group();
    const pole = new Mesh(new CylinderGeometry(size * 0.025, size * 0.03, size, 10), std(0xfffaf0));
    pole.position.y = size / 2;
    const cloth = new Mesh(new BoxGeometry(size * 0.55, size * 0.34, size * 0.03), std(color));
    cloth.position.set(size * 0.29, size * 0.8, 0);
    const knob = new Mesh(new SphereGeometry(size * 0.055, 14, 10), shiny(GOLD));
    knob.position.y = size;
    g.add(pole, cloth, knob);
    g.rotation.y = -0.5;
    this.add(g, x, y, z);
  }

  /** The finishing flag: black and white squares. */
  finish(x: number, y: number, z: number, size = 26): void {
    const g = new Group();
    const pole = new Mesh(new CylinderGeometry(size * 0.022, size * 0.028, size, 10), std(0xfffaf0));
    pole.position.y = size / 2;
    g.add(pole);
    const [cols, rows] = [6, 4];
    const c = (size * 0.66) / cols;
    const [dark, light] = [std(0x23262b), std(0xffffff)];
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const m = new Mesh(new BoxGeometry(c, c, size * 0.03), (i + j) % 2 ? light : dark);
        m.position.set(c * (i + 0.5), size - c * (j + 0.5) - 0.5, Math.sin(i * 1.1) * size * 0.022);
        g.add(m);
      }
    const knob = new Mesh(new SphereGeometry(size * 0.05, 14, 10), shiny(GOLD));
    knob.position.y = size;
    g.add(knob);
    g.rotation.y = -0.55;
    this.add(g, x, y, z);
  }

  /** A stack of so many coins, each a little out of line. */
  coins(x: number, z: number, count: number, r = 7): void {
    const h = r * 0.34;
    for (let i = 0; i < count; i++) {
      const coin = new Mesh(new CylinderGeometry(r, r, h * 0.86, 36), shiny(i % 2 ? GOLD : 0xffcf52));
      const dx = (hash(i * 7 + count) - 0.5) * r * 0.22;
      const dz = (hash(i * 13 + count) - 0.5) * r * 0.22;
      this.add(coin, x + dx, h * (i + 0.5), z + dz);
      if (i === count - 1) {
        const face = new Mesh(new CylinderGeometry(r * 0.72, r * 0.72, 0.3, 36), shiny(0xffdf7e));
        this.add(face, x + dx, h * (i + 1) - 0.05, z + dz);
      }
    }
  }

  balloon(x: number, y: number, z: number, color: number, r = 4.4): void {
    const b = new Mesh(
      new SphereGeometry(r, 24, 18),
      new MeshPhongMaterial({ color, shininess: 80, specular: 0x666666 }),
    );
    b.scale.y = 1.16;
    this.add(b, x, y, z);
    this.add(new Mesh(new ConeGeometry(r * 0.2, r * 0.3, 10), std(color)), x, y - r * 1.25, z);
    this.add(new Mesh(new CylinderGeometry(0.12, 0.12, y - r, 4), std(0xf2efe6)), x, (y - r) / 2, z);
  }

  /** The winner's cup. */
  cup(x: number, z: number, size = 34): void {
    const s = size / 34;
    const p = (r: number, y: number) => new Vector2(r * s, y * s);
    const g = new Group();
    const bowl = new LatheGeometry(
      [
        p(0.1, 9),
        p(2, 9.4),
        p(2.2, 12),
        p(5.4, 15),
        p(8.6, 20),
        p(9.6, 27),
        p(10, 34),
        p(8.8, 34),
        p(8.2, 27),
        p(0.1, 24),
      ],
      40,
    );
    g.add(new Mesh(bowl, shiny(GOLD)));
    const foot = new Mesh(new CylinderGeometry(5.6 * s, 7 * s, 3 * s, 32), shiny(GOLD));
    foot.position.y = 7.6 * s;
    const plinth = new Mesh(new BoxGeometry(16 * s, 6.2 * s, 16 * s), std(0x6b4a34));
    plinth.position.y = 3.1 * s;
    g.add(foot, plinth);
    for (const side of [-1, 1]) {
      // A handle: short lengths of tube round half a ring.
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI / 2 + (Math.PI * (i + 0.5)) / 9;
        const part = new Mesh(new CylinderGeometry(0.95 * s, 0.95 * s, 2.7 * s, 10), shiny(GOLD));
        part.position.set(side * (9 + Math.cos(a) * 5.2) * s, (25.5 + Math.sin(a) * 6.4) * s, 0);
        part.rotation.z = side * a;
        g.add(part);
      }
    }
    g.rotation.y = -0.62;
    this.add(g, x, 0, z);
  }
}

/** The ground of each set's time of year. */
const GROUND: Record<DressId, number> = {
  winter: 0xeaf1fa,
  spooky: 0xa8a14e,
  blossom: 0x86ca52,
  fete: 0x8cc05a,
  lanterns: 0xb5a552,
};

const SCENES: Record<ToySceneId, (b: Builder) => void> = {
  /** One town, everyone's pins in it. */
  together: (b) => {
    b.land(0, 0, 112, 74);
    b.road(-56, 8, 56, 8);
    b.road(17, -37, 17, 2.5);
    const shops = b.zoned('C113', 3, 3, 0, -40, -14);
    const flats = b.zoned('R103', 3, 3, 0, -10, -14);
    b.civic('clocktower', 40, -14);
    b.zoned('R013', 2, 2, 1, -46, 24, 2);
    b.zoned('R012', 2, 2, 3, -27, 24, 2);
    b.civic('park_small', -7, 24, 2);
    b.zoned('R011', 2, 2, 0, 13, 24, 2);
    b.zoned('R013', 2, 2, 2, 33, 24, 2);
    b.trees([
      [-53, -32],
      [-25, -32],
      [-25, -6],
      [6, -32],
      [26, -32],
      [53, -32],
      [54, -4],
      [47, 20],
      [49, 31],
      [-36, 34],
      [23, 33],
    ]);
    b.car(-28, 10, true, 0xf2f2ee);
    b.car(44, 6, true, 0xe75a9b);
    b.pin(-40, shops + 1, -14, 0, 26);
    b.pin(-10, flats + 1, -14, 1, 26);
    b.pin(33, 10, 24, 2, 26);
    b.pin(-46, 10, 24, 3, 26);
  },
  /** Neighbours: each their own piece of land, a road between. */
  region: (b) => {
    b.land(-40, 0, 64, 62);
    b.land(40, 0, 64, 62);
    b.road(-72, 10, 72, 10);
    const tower = b.zoned('C123', 3, 3, 1, -54, -11);
    b.zoned('R103', 3, 3, 1, -26, -11);
    b.zoned('R013', 2, 2, 1, -58, 23, 2);
    b.zoned('R012', 2, 2, 2, -38, 23, 2);
    b.zoned('R022', 2, 2, 0, 20, -11);
    const clock = b.civic('clocktower', 42, -12);
    b.zoned('R011', 2, 2, 1, 63, -10);
    b.zoned('R023', 2, 2, 1, 26, 23, 2);
    b.zoned('C013', 2, 2, 1, 48, 23, 2);
    b.trees([
      [-68, -26],
      [-40, -27],
      [-13, -27],
      [-20, 25],
      [-13, 18],
      [14, -26],
      [30, -27],
      [55, -27],
      [66, 25],
      [67, 2],
      [13, 27],
    ]);
    b.car(-8, 12, true, 0xf2f2ee);
    b.car(10, 8, true, 0xf2a541);
    b.pin(-54, tower + 1, -11, 0, 26);
    b.pin(42, clock + 1, -12, 1, 26);
  },
  /** The way in, and the friend waiting. */
  join: (b) => {
    b.land(0, 0, 112, 70);
    b.road(-56, 8, 56, 8);
    b.civic('grandarch', -14, 8, 1);
    const flats = b.zoned('R113', 3, 3, 1, 20, -14);
    b.zoned('C013', 2, 3, 1, 44, -14);
    b.zoned('R012', 2, 2, 1, 18, 23, 2);
    b.zoned('R011', 2, 2, 2, 38, 23, 2);
    b.trees([
      [-51, -29],
      [-38, -26],
      [-34, -30],
      [4, -30],
      [54, -30],
      [-50, 28],
      [-36, 30],
      [2, 30],
      [51, 28],
      [53, 20],
    ]);
    b.car(-45, 10, true, 0x2e86de);
    b.pin(-45, 5, 10, 1, 27);
    b.pin(20, flats + 1, -14, 0, 27);
  },
  /** Taller and taller to the flag. */
  race: (b) => {
    b.land(0, 0, 112, 46);
    b.road(-56, 15, 56, 15);
    b.zoned('R011', 2, 2, 1, -44, -5);
    b.zoned('R103', 3, 3, 1, -20, -7);
    b.zoned('C123', 3, 3, 1, 9, -7);
    const top = b.zoned('C221', 3, 3, 1, 39, -7);
    b.trees([
      [-52, -18],
      [-35, -19],
      [-5, -20],
      [24, -20],
      [53, -19],
      [-52, 6],
      [-34, 5],
    ]);
    b.car(-30, 13, true, 0xe4572e);
    b.car(-6, 17, true, 0x2e86de);
    b.car(22, 13, true, 0x2bb673);
    b.finish(38, top - 1, -7, 32);
  },
  /** Coins. */
  rich: (b) => {
    b.land(0, 0, 104, 66);
    b.zoned('C113', 3, 3, 0, -34, -16);
    b.zoned('C123', 3, 3, 1, -4, -16);
    b.zoned('R022', 2, 2, 0, 38, -20);
    b.coins(-32, 16, 4, 12);
    b.coins(-3, 18, 8, 12);
    b.coins(27, 12, 13, 12);
    b.trees([
      [-48, -28],
      [-19, -29],
      [17, -29],
      [24, -26],
      [48, -6],
      [-48, 27],
      [46, 27],
      [-47, 4],
    ]);
  },
  /** A day out. */
  happy: (b) => {
    b.land(0, 0, 104, 66);
    b.civic('wheel', -20, -11);
    b.zoned('R013', 2, 2, 1, 40, -20);
    b.zoned('R012', 2, 2, 2, 42, 2);
    b.civic('plaza', 12, 18, 2);
    b.civic('park_small', -32, 20, 2);
    b.trees([
      [-48, -28],
      [24, -29],
      [-48, 4],
      [-47, 28],
      [-14, 28],
      [-10, 16],
      [32, 27],
      [47, 26],
      [27, -10],
    ]);
    b.balloon(12, 34, -8, 0xe4572e, 6.4);
    b.balloon(25, 46, -10, 0xf2a541, 6.4);
    b.balloon(37, 35, -8, 0x2e86de, 6.4);
  },
  /** An everyday street: homes, flats and a shop (a paint's card, `picture`'s `paint`). */
  street: (b) => {
    b.add(slab(36, 36, 4, 1.2, 0, 0x8cc05a));
    b.zoned('R113', 2, 2, 1, -8.6, -8.6);
    b.zoned('R113', 2, 2, 2, 8.6, -8.6);
    b.zoned('R013', 2, 2, 1, -8.6, 8.6);
    b.zoned('C013', 2, 2, 0, 8.6, 8.6);
  },
  /** One home and its front garden, near enough to see what is up on it (`picture`'s `dress`). */
  corner: (b) => {
    b.add(slab(15.6, 15.6, 2.5, 0.5, 0, b.dress ? GROUND[b.dress] : 0x8cc05a), 0, 0, 0.6);
    // (Of the house and its door: the lot's edges and what it stands on may run out of the picture.)
    b.focus = new Box3(new Vector3(-7.6, 0, 0), new Vector3(7.6, 9.6, 5));
    b.zoned('R013', 2, 2, 2, 0, 0);
  },
  /** A bit of each, and the cup. */
  mixed: (b) => {
    b.land(0, 0, 108, 62);
    b.zoned('R103', 3, 3, 0, -38, -14);
    b.zoned('C123', 3, 3, 1, 38, -14);
    b.cup(0, 0, 50);
    b.coins(36, 17, 5, 9);
    b.balloon(-40, 26, 18, 0xe75a9b, 6);
    b.balloon(-27, 19, 20, 0x2bb673, 6);
    b.trees([
      [-51, -26],
      [-22, -26],
      [22, -27],
      [51, -26],
      [-51, 25],
      [51, 25],
      [-14, 25],
      [18, 25],
    ]);
  },
};

export class ToyBox {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(24, 1, 10, 2000);
  private sun = new DirectionalLight(0xfff1d6, 2.7);
  private sky = new HemisphereLight(0xe4f1ff, 0xa39c7a, 1.5);

  constructor() {
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    this.renderer.setPixelRatio(1);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFSoftShadowMap;
    const { sun, sky } = this;
    sun.position.set(-110, 190, 120);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.4;
    sun.shadow.intensity = 0.55;
    const s = sun.shadow.camera;
    [s.left, s.right, s.top, s.bottom, s.near, s.far] = [-130, 130, 130, -130, 10, 520];
    const floor = new Mesh(new PlaneGeometry(900, 900), new ShadowMaterial({ opacity: 0.16 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -10.2;
    floor.receiveShadow = true;
    this.scene.add(sun, sky, floor);
  }

  /**
   * A scene as a picture, filling it but for a margin, its homes and shops in a paint if one is given (after dark, in
   * one that shines then) or dressed up. Null while a building in it is still being made.
   */
  picture(
    id: ToySceneId,
    width: number,
    height: number,
    paint: PaintId | null = null,
    dress: DressId | null = null,
  ): string | null {
    if (dress && !DRESSING.here) {
      void DRESSING.load();
      return null;
    }
    const night = (!!paint && !!glowOf(paint)) || (!!dress && shinesAtNight(dress));
    const b = new Builder(paint, night, dress);
    this.sun.intensity = night ? 0.5 : 2.7;
    this.sun.color.set(night ? 0x9db4ff : 0xfff1d6);
    // (What is up on a house has more in it to see than colours have.)
    this.sky.intensity = night ? (dress ? 1.5 : 0.9) : 1.5;
    this.sky.color.set(night ? 0x8fa0ff : 0xe4f1ff);
    SCENES[id](b);
    if (b.waiting) return null;
    b.group.traverse((o) => {
      o.castShadow = o.receiveShadow = true;
    });
    this.scene.add(b.group);
    this.renderer.setSize(width, height, false);
    this.frame(b.group, width / height, b.focus);
    this.renderer.render(this.scene, this.camera);
    const url = this.renderer.domElement.toDataURL('image/webp', 0.9);
    this.scene.remove(b.group);
    const done = new Set<Material>();
    b.group.traverse((o) => {
      const m = o as Mesh;
      m.geometry?.dispose();
      if (m.material) done.add(m.material as Material);
    });
    for (const m of done) m.dispose();
    return url;
  }

  /** The camera on the whole of a group: from over the front corner, everything in the picture. */
  private frame(group: Group, aspect: number, focus: Box3 | null): void {
    const [yaw, tilt, reach] = [-0.5, 0.5, 420];
    const c = this.camera;
    c.aspect = aspect;
    c.position.set(
      Math.sin(yaw) * Math.cos(tilt) * reach,
      Math.sin(tilt) * reach,
      Math.cos(yaw) * Math.cos(tilt) * reach,
    );
    c.lookAt(0, 0, 0);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    group.updateMatrixWorld(true);
    let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
    const p = new Vector3();
    const boxes: Box3[] = focus ? [focus] : [];
    if (!focus)
      group.traverse((o) => {
        if ((o as Mesh).isMesh && !o.userData.unframed) boxes.push(new Box3().setFromObject(o));
      });
    for (const box of boxes)
      for (let i = 0; i < 8; i++) {
        p.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
        p.project(c);
        [x0, x1, y0, y1] = [Math.min(x0, p.x), Math.max(x1, p.x), Math.min(y0, p.y), Math.max(y1, p.y)];
      }
    // Then the picture is moved and scaled to what was found.
    // (The boxes' lower corners stand out past the trays' round ones, so those may run off it a little.)
    const k = Math.min(2 / (x1 - x0), 1.9 / (y1 - y0));
    const [dx, dy] = [(-k * (x0 + x1)) / 2, (-k * (y0 + y1)) / 2 - 0.03];
    const fit = new Matrix4().set(k, 0, 0, dx, 0, k, 0, dy, 0, 0, 1, 0, 0, 0, 0, 1);
    c.projectionMatrix.premultiply(fit);
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  }

  dispose(): void {
    this.scene.traverse((o) => {
      const m = o as Mesh;
      m.geometry?.dispose();
      (m.material as Material | undefined)?.dispose();
    });
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
