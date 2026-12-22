/**
 * A battle's effects on screen (M35): tracers from guns, shells arcing over, flak bursting, smoke
 * puffs where shots land and where units are knocked out, and smoke over wrecks. Toy-like: bright
 * streaks and soft grey puffs, no blood. Built from each battle frame's shots (src/sim/battle) and
 * animated on the page's clock between frames. Nothing is made until a battle is on.
 */
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  NormalBlending,
  Points,
  ShaderMaterial,
} from 'three';
import type { ClientWorld } from '../client/world';
import type { BattleShot } from '../sim/battle/types';

const MAX_LINES = 160;
const MAX_PUFFS = 400;
/** Seconds on screen: a tracer, a shell's flight, a puff. */
const TRACER = 0.22;
const SHELL = 0.7;
const PUFF = 1.8;

const PUFF_VERT = /* glsl */ `
attribute float aSize;
attribute float aAge;
attribute float aDark;
uniform float uPixel;
varying float vAge;
varying float vDark;
void main() {
  vAge = aAge;
  vDark = aDark;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * (0.5 + aAge * 1.6) * uPixel / -mv.z;
  gl_Position = projectionMatrix * mv;
}
`;
const PUFF_FRAG = /* glsl */ `
uniform float uLight;
varying float vAge;
varying float vDark;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float r = dot(p, p);
  if (r > 1.0) discard;
  float a = (1.0 - r) * (1.0 - vAge) * 0.75;
  // Smoke takes the light of the hour, as every other smoke does (M26); its flash is its own light.
  vec3 c = mix(vec3(0.86, 0.85, 0.82), vec3(0.32, 0.31, 0.3), vDark) * uLight;
  // A warm core at first: the flash of the hit.
  c = mix(c, vec3(1.0, 0.78, 0.35), max(0.0, 1.0 - vAge * 5.0) * (1.0 - r));
  gl_FragColor = vec4(c, a);
}
`;

interface Tracer extends BattleShot {
  born: number;
}

interface Puff {
  x: number;
  y: number;
  z: number;
  born: number;
  size: number;
  dark: number;
  rise: number;
}

export class BattleEffects {
  readonly group = new Group();
  private lines: LineSegments;
  private puffs: Points;
  private tracers: Tracer[] = [];
  private puffList: Puff[] = [];
  private version = -1;
  private wrecks = new Set<string>();
  private lastWreckSmoke = 0;
  /** Shots and puffs on screen last update (tests and stats). */
  counts = { tracers: 0, puffs: 0 };
  /** M37: share of dust and spray drawn (the robot's stomps, drones launching): the quality's. */
  dust = 1;
  private dustAt = 0;

  /**
   * Where the units are drawn beside where the battle has them, and the wrecks on the ground, which
   * smoulder on for a while after it (the unit renderer's: `drawnOffset`, `wrecks`).
   */
  units: {
    drawnOffset(x: number, z: number): { x: number; z: number };
    readonly wrecks: readonly { x: number; y: number; z: number }[];
  } | null = null;

  constructor(private world: ClientWorld) {
    const lg = new BufferGeometry();
    lg.setAttribute('position', new BufferAttribute(new Float32Array(MAX_LINES * 6), 3));
    lg.setAttribute('color', new BufferAttribute(new Float32Array(MAX_LINES * 6), 3));
    lg.setDrawRange(0, 0);
    this.lines = new LineSegments(
      lg,
      new LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.lines.frustumCulled = false;
    this.lines.renderOrder = 9;
    const pg = new BufferGeometry();
    pg.setAttribute('position', new BufferAttribute(new Float32Array(MAX_PUFFS * 3), 3));
    pg.setAttribute('aSize', new BufferAttribute(new Float32Array(MAX_PUFFS), 1));
    pg.setAttribute('aAge', new BufferAttribute(new Float32Array(MAX_PUFFS), 1));
    pg.setAttribute('aDark', new BufferAttribute(new Float32Array(MAX_PUFFS), 1));
    pg.setDrawRange(0, 0);
    this.puffs = new Points(
      pg,
      new ShaderMaterial({
        vertexShader: PUFF_VERT,
        fragmentShader: PUFF_FRAG,
        uniforms: { uPixel: { value: 600 }, uLight: { value: 1 } },
        transparent: true,
        depthWrite: false,
        blending: NormalBlending,
      }),
    );
    this.puffs.frustumCulled = false;
    this.puffs.renderOrder = 8;
    this.group.add(this.puffs, this.lines);
    this.group.name = 'battle';
  }

  private ground(x: number, z: number): number {
    return this.world.heightAt(x, z);
  }

  private puff(x: number, y: number, z: number, now: number, size: number, dark: number, rise = 4): void {
    if (this.puffList.length >= MAX_PUFFS) this.puffList.shift();
    this.puffList.push({ x, y, z, born: now, size, dark, rise });
  }

  /** Take in a new frame's shots and knock-outs. */
  private ingest(now: number): void {
    const w = this.world;
    const f = w.battle;
    if (!f) return;
    const prev = new Map((w.battlePrev?.units ?? []).map((u) => [`${u.side}:${u.id}`, u.state]));
    for (const s of f.shots) {
      const y0 = this.ground(s.x0, s.z0) + s.y0;
      const y1 = this.ground(s.x1, s.z1) + s.y1;
      // From the gun as it is drawn, to the unit as it is drawn (each in its lane).
      const from = this.units?.drawnOffset(s.x0, s.z0);
      const to = s.hit ? this.units?.drawnOffset(s.x1, s.z1) : undefined;
      const shot = {
        ...s,
        x0: s.x0 + (from?.x ?? 0),
        z0: s.z0 + (from?.z ?? 0),
        x1: s.x1 + (to?.x ?? 0),
        z1: s.z1 + (to?.z ?? 0),
        y0,
        y1,
        born: now,
      };
      this.tracers.push(shot);
      if (s.kind === 3) {
        // Stopped by an interceptor (M37): the shell bursts in a white puff at the top of its arc.
        const h = Math.hypot(s.x1 - s.x0, s.z1 - s.z0) * 0.25;
        this.puff((s.x0 + s.x1) / 2, (y0 + y1) / 2 + h, (s.z0 + s.z1) / 2, now + SHELL * 0.5, 8, 0.02, 2);
        continue;
      }
      // Hits land in a puff (after the shell's flight); misses kick up a smaller one nearby.
      const delay = s.kind === 1 ? SHELL : TRACER * 0.5;
      const size = s.kind === 1 ? 9 : s.kind === 2 ? 5 : 2.6; // metres
      if (s.hit) this.puff(shot.x1, y1 + 1, shot.z1, now + delay, size, s.kind === 2 ? 0.1 : 0.45);
      else if (s.kind === 1) this.puff(s.x1 + 6, y1, s.z1 - 4, now + delay, size * 0.6, 0.25);
    }
    if (this.tracers.length > MAX_LINES) this.tracers.splice(0, this.tracers.length - MAX_LINES);
    for (const u of f.units) {
      const key = `${u.side}:${u.id}`;
      // A drone launched from a sky fortress (M37): a little puff where it drops out.
      if (!prev.has(key) && w.battlePrev && u.kind === 'drone' && this.dust > 0)
        this.puff(u.x, this.ground(u.x, u.z) + u.y, u.z, now, 4, 0.15, 1);
      if (u.state === 2 && prev.get(key) !== 2 && !this.wrecks.has(key)) {
        // Knocked out: a puff of smoke, and a wreck that smoulders.
        const y = this.ground(u.x, u.z) + u.y;
        const o = this.units?.drawnOffset(u.x, u.z) ?? { x: 0, z: 0 };
        this.puff(u.x + o.x, y + 2, u.z + o.z, now, 14, 0.7, 6);
        this.puff(u.x + o.x + 1.5, y + 3, u.z + o.z - 1, now + 0.15, 11, 0.55, 8);
      }
      if (u.state === 2) this.wrecks.add(key);
    }
  }

  /** `light`: how bright smoke is at this hour (1 by day). */
  update(now: number, pixel: number, light = 1): void {
    const w = this.world;
    const wrecks = this.units?.wrecks ?? [];
    if (!w.battle && !this.tracers.length && !this.puffList.length && !wrecks.length) {
      this.lines.geometry.setDrawRange(0, 0);
      this.puffs.geometry.setDrawRange(0, 0);
      this.counts = { tracers: 0, puffs: 0 };
      if (!w.battle) this.wrecks.clear();
      return;
    }
    if (w.battleVersion !== this.version) {
      this.version = w.battleVersion;
      this.ingest(now);
    }
    // Wrecks smoulder, for a while after the battle too: a dark puff over each now and then.
    if (wrecks.length && now - this.lastWreckSmoke > 0.5) {
      this.lastWreckSmoke = now;
      for (const u of wrecks) this.puff(u.x, u.y + 2, u.z, now, 7, 0.8, 10);
    }
    // The robot's stomps (M37): dust at its feet as it walks, by the quality's share.
    if (w.battle && this.dust > 0 && now - this.dustAt > 0.35 / this.dust) {
      this.dustAt = now;
      for (const u of w.battle.units)
        if (u.kind === 'windupbot' && u.state !== 2) {
          const s = Math.sin(u.yaw);
          const c = Math.cos(u.yaw);
          for (const side of [-1, 1])
            this.puff(
              u.x + c * side * 3 - s * 2,
              this.ground(u.x, u.z) + 0.5,
              u.z - s * side * 3 - c * 2,
              now,
              6,
              0.35,
              2,
            );
        }
    }
    // Tracers and shells (an intercepted one flies half its arc).
    this.tracers = this.tracers.filter(
      (t) => now - t.born < (t.kind === 1 ? SHELL : t.kind === 3 ? SHELL * 0.5 : TRACER),
    );
    const pos = this.lines.geometry.getAttribute('position') as BufferAttribute;
    const col = this.lines.geometry.getAttribute('color') as BufferAttribute;
    let n = 0;
    for (const t of this.tracers) {
      if (n >= MAX_LINES) break;
      const life = t.kind === 1 || t.kind === 3 ? SHELL : TRACER;
      const a = Math.min(t.kind === 3 ? 0.5 : 1, (now - t.born) / life);
      let x0: number, y0: number, z0: number, x1: number, y1: number, z1: number;
      if (t.kind === 1 || t.kind === 3) {
        // A shell: a short bright dash along an arc.
        const at = (k: number) => {
          const h = Math.hypot(t.x1 - t.x0, t.z1 - t.z0) * 0.25;
          return [
            t.x0 + (t.x1 - t.x0) * k,
            t.y0 + (t.y1 - t.y0) * k + 4 * h * k * (1 - k),
            t.z0 + (t.z1 - t.z0) * k,
          ] as const;
        };
        [x0, y0, z0] = at(Math.max(0, a - 0.08));
        [x1, y1, z1] = at(a);
      } else {
        // A tracer: a streak flying from the muzzle to the target.
        const k0 = Math.max(0, a - 0.35);
        x0 = t.x0 + (t.x1 - t.x0) * k0;
        y0 = t.y0 + (t.y1 - t.y0) * k0;
        z0 = t.z0 + (t.z1 - t.z0) * k0;
        x1 = t.x0 + (t.x1 - t.x0) * a;
        y1 = t.y0 + (t.y1 - t.y0) * a;
        z1 = t.z0 + (t.z1 - t.z0) * a;
      }
      pos.setXYZ(n * 2, x0, y0, z0);
      pos.setXYZ(n * 2 + 1, x1, y1, z1);
      const [r, g, b] =
        t.kind === 2 ? [0.7, 0.9, 1] : t.kind === 1 || t.kind === 3 ? [1, 0.75, 0.35] : [1, 0.9, 0.55];
      const fade = 1 - a * 0.5;
      col.setXYZ(n * 2, r * fade * 0.4, g * fade * 0.4, b * fade * 0.4);
      col.setXYZ(n * 2 + 1, r * fade, g * fade, b * fade);
      n++;
    }
    pos.needsUpdate = col.needsUpdate = true;
    this.lines.geometry.setDrawRange(0, n * 2);
    // Puffs.
    this.puffList = this.puffList.filter((p) => now - p.born < PUFF);
    const pp = this.puffs.geometry.getAttribute('position') as BufferAttribute;
    const ps = this.puffs.geometry.getAttribute('aSize') as BufferAttribute;
    const pa = this.puffs.geometry.getAttribute('aAge') as BufferAttribute;
    const pd = this.puffs.geometry.getAttribute('aDark') as BufferAttribute;
    let m = 0;
    for (const p of this.puffList) {
      const age = (now - p.born) / PUFF;
      if (age < 0) continue;
      pp.setXYZ(m, p.x, p.y + p.rise * age, p.z);
      ps.setX(m, p.size);
      pa.setX(m, age);
      pd.setX(m, p.dark);
      m++;
    }
    pp.needsUpdate = ps.needsUpdate = pa.needsUpdate = pd.needsUpdate = true;
    this.puffs.geometry.setDrawRange(0, m);
    const u = (this.puffs.material as ShaderMaterial).uniforms;
    u.uPixel!.value = pixel;
    u.uLight!.value = light;
    this.counts = { tracers: n, puffs: m };
  }
}
