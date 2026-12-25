import {
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  type MeshLambertMaterial,
} from 'three';
import { pose } from '../render/vehiclePose';
import { partsFor, VEHICLES, wholeOf, type GarageKind, type Level } from './garage';
import { fleetMaterial, glowAt, noGlow, windowMaterial } from './garageLook';

/** What one looks like this frame, besides where it is. */
export interface Going {
  /** Metres it has rolled, and how its front wheels stand (radians). */
  rolled?: number;
  steer?: number;
  /** Nobody aboard. */
  empty?: boolean;
  /** Its blue lights go round. */
  call?: boolean;
  braking?: boolean;
  /** Its paint (white where nobody chose: the kind's own). */
  colour?: Color;
  /** End for end: the last car of a tram. */
  flip?: boolean;
  level?: Level;
}

interface Line {
  /** The garage's shape it draws. */
  of: BufferGeometry;
  solid: InstancedMesh;
  glass: InstancedMesh | null;
  run: InstancedBufferAttribute;
  n: number;
}

/**
 * Many of the garage's vehicles at once, each in one piece: two draw calls for a kind near by and one for a kind far
 * off, however many there are. Each frame `begin`, then `add` whatever is about; they are drawn as they were added.
 */
export class Fleet {
  readonly group = new Group();
  private readonly glow = noGlow();
  /** One program for all of them; each kind's own only for how big it is. */
  private readonly looks = new Map<GarageKind, { paint: MeshLambertMaterial; pane: MeshLambertMaterial }>();
  private readonly lines = new Map<string, Line>();
  private readonly m = new Matrix4();
  private readonly own = new Map<GarageKind, Color>();
  /** Drawn since `begin`. */
  count = 0;

  constructor() {
    this.group.name = 'street-fleet';
  }

  /** A new frame: how dark it is, and the clock their blue lights go by (s). */
  begin(night: number, time: number, soft: boolean): void {
    glowAt(this.glow.value, night, false, time, soft);
    this.count = 0;
    for (const [key, l] of this.lines) {
      // (A bus wears what the sticker book says, and may be given another look while they are down here.)
      if (key.startsWith('bus/') && wholeOf('bus', key.slice(4) as Level).solid !== l.of) {
        this.drop(l);
        this.lines.delete(key);
        continue;
      }
      l.n = 0;
      l.solid.count = 0;
      if (l.glass) l.glass.count = 0;
    }
  }

  add(
    kind: GarageKind,
    at: { x: number; y: number; z: number; heading: number; pitch: number; size?: number },
    lift = 0,
    how: Going = {},
  ): void {
    const level = how.level ?? 'near';
    const key = `${kind}/${level}`;
    let l = this.lines.get(key);
    if (!l || l.n >= l.solid.instanceMatrix.count) this.lines.set(key, (l = this.line(kind, level, l)));
    const i = l.n++;
    this.count++;
    pose(this.m, at, lift, how.flip);
    let colour = how.colour;
    if (!colour) {
      colour = this.own.get(kind);
      if (!colour) this.own.set(kind, (colour = new Color(VEHICLES[kind].colour)));
    }
    l.solid.setMatrixAt(i, this.m);
    l.solid.setColorAt(i, colour);
    l.run.setXYZW(
      i,
      how.rolled ?? 0,
      how.empty ? 99 : (how.steer ?? 0),
      how.call ? 1 : 0,
      how.braking ? 1 : 0,
    );
    l.solid.count = l.n;
    for (const a of [l.solid.instanceMatrix, l.solid.instanceColor!, l.run]) a.needsUpdate = true;
    if (!l.glass) return;
    l.glass.setMatrixAt(i, this.m);
    l.glass.count = l.n;
    l.glass.instanceMatrix.needsUpdate = true;
  }

  /** Room for eight of a kind, and then for twice as many as there was. */
  private line(kind: GarageKind, level: Level, was?: Line): Line {
    const room = was ? was.solid.instanceMatrix.count * 2 : 8;
    const whole = wholeOf(kind, level);
    // (The shape is the garage's, shared; what is each one's own is not.)
    const g = new BufferGeometry();
    for (const [name, a] of Object.entries(whole.solid.attributes)) g.setAttribute(name, a);
    g.setIndex(whole.solid.index);
    g.boundingSphere = whole.solid.boundingSphere;
    const run = new InstancedBufferAttribute(new Float32Array(room * 4), 4).setUsage(DynamicDrawUsage);
    g.setAttribute('aRun', run);
    const mesh = (shape: BufferGeometry, m: MeshLambertMaterial, name: string) => {
      const o = new InstancedMesh(shape, m, room);
      o.instanceMatrix.setUsage(DynamicDrawUsage);
      o.frustumCulled = false;
      o.count = 0;
      o.name = `fleet-${name}`;
      this.group.add(o);
      return o;
    };
    let look = this.looks.get(kind);
    if (!look) {
      const size = partsFor(kind);
      look = { paint: fleetMaterial(this.glow, size), pane: windowMaterial(this.glow, size) };
      this.looks.set(kind, look);
    }
    const solid = mesh(g, look.paint, `${kind}-${level}`);
    solid.castShadow = level === 'near';
    const glass = whole.glass ? mesh(whole.glass, look.pane, `${kind}-glass`) : null;
    if (glass) glass.renderOrder = 4;
    const l: Line = { of: whole.solid, solid, glass, run, n: 0 };
    if (was) {
      l.n = was.n;
      for (let i = 0; i < was.n; i++) {
        was.solid.getMatrixAt(i, this.m);
        solid.setMatrixAt(i, this.m);
        glass?.setMatrixAt(i, this.m);
        was.solid.getColorAt(i, TINT);
        solid.setColorAt(i, TINT);
      }
      (run.array as Float32Array).set(was.run.array as Float32Array);
      this.drop(was);
    }
    return l;
  }

  private drop(l: Line): void {
    for (const m of [l.solid, l.glass]) {
      m?.removeFromParent();
      m?.dispose();
    }
    l.solid.geometry.dispose();
  }

  dispose(): void {
    for (const l of this.lines.values()) this.drop(l);
    this.lines.clear();
    for (const l of this.looks.values()) for (const m of [l.paint, l.pane]) m.dispose();
    this.looks.clear();
    this.group.removeFromParent();
  }
}

const TINT = new Color();
