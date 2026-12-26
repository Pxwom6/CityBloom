import {
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  type Camera,
} from 'three';
import type { ClientWorld } from '../client/world';
import { toWorld, type ParkFrame } from '../sim/park/plan';
import type { P2 } from '../sim/park/ring';
import { spotAt, type Track } from '../sim/park/track';
import { Drape } from './drape';
import { GeoBuffer, mergeChunks } from './geoBuffer';

const CHALK = new Color('#ffffff');
const HOME = new Color('#5fdc93');
const START = new Color('#ffd23f');
/** The chalk line's width, and the ring's round where it began (m). */
const WIDE = 2.4;
export const START_R = 9;
/** A bead, as large as this many pixels on the screen, whatever the camera's distance. */
const BEAD_PX = 30;

/** What is drawn while a coaster is drawn: the finger's line, the track it becomes, and the beads that bend it. */
export class ParkChalk {
  readonly group = new Group();
  private readonly flat = new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.92, depthTest: false }); // prettier-ignore
  private readonly rail = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  private readonly disc = new MeshBasicMaterial({ color: '#ffffff', depthTest: false, transparent: true });
  private readonly dot = new MeshBasicMaterial({ color: '#ff5a8a', depthTest: false, transparent: true });
  private readonly held = new MeshBasicMaterial({ color: '#ffd23f', depthTest: false, transparent: true });
  private readonly round = new CircleGeometry(0.5, 20).rotateX(-Math.PI / 2);
  private line: Mesh | null = null;
  private track: Mesh | null = null;
  private beads: Group[] = [];

  constructor(private readonly world: ClientWorld) {
    this.group.name = 'park-chalk';
  }

  /** The line as far as it goes, and round its start a ring that turns green once the finger may let go. */
  draw(f: ParkFrame | null, line: readonly P2[] | null, home = false): void {
    this.line = this.swap(this.line, null, this.flat);
    if (!f || !line?.length) return;
    const buf = new GeoBuffer(2048);
    const lay = new Drape(buf, this.world.ground);
    const at = (u: number, v: number) => {
      const p = toWorld(f, u, v);
      return lay.pt(p.x, p.z);
    };
    const round = (u: number, v: number, r: number, c: Color, inner = 0) => {
      const n = 16;
      for (let i = 0; i < n; i++) {
        const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
        const p = (k: number, q: number) => at(u + Math.cos(k) * q, v + Math.sin(k) * q);
        lay.face(inner ? [p(a, r), p(b, r), p(b, inner), p(a, inner)] : [p(a, r), p(b, r), at(u, v)], 0.3, c);
      }
    };
    const [u0, v0] = line[0]!;
    round(u0, v0, START_R, home ? HOME : START, START_R - 2);
    for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1]!, line[i]!];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const [x, z] = [(-(q[1] - p[1]) / l) * (WIDE / 2), ((q[0] - p[0]) / l) * (WIDE / 2)];
      lay.face(
        [at(p[0] + x, p[1] + z), at(q[0] + x, q[1] + z), at(q[0] - x, q[1] - z), at(p[0] - x, p[1] - z)],
        0.3,
        CHALK,
      );
      round(q[0], q[1], WIDE / 2, CHALK);
    }
    this.line = this.swap(null, mergeChunks([buf.trimmed()]), this.flat);
    this.line!.renderOrder = 12;
  }

  /**
   * The track itself, bare, at the height it goes: there at once, while its model is being made. Or only the stretch
   * that is picked (`lit`), as a stripe over the model.
   */
  lay(track: Track | null, colour: string, lit?: (i: number) => boolean, bare = true): Mesh | null {
    this.track = this.swap(this.track, null, this.rail);
    if (!track || track.n < 4) return null;
    const pos: number[] = [];
    const col: number[] = [];
    const [c, on, post] = [new Color(colour), new Color('#ffd23f'), new Color('#fffaf0')];
    const quad = (a: number[], b: number[], d: number[], e: number[], k: Color) => {
      for (const p of [a, b, d, a, d, e]) {
        pos.push(p[0]!, p[1]!, p[2]!);
        col.push(k.r, k.g, k.b);
      }
    };
    const edge = (i: number, s: number) => {
      const p = spotAt(track, track.s[i]!);
      const right = [
        p.way[1] * p.up[2] - p.way[2] * p.up[1],
        p.way[2] * p.up[0] - p.way[0] * p.up[2],
        p.way[0] * p.up[1] - p.way[1] * p.up[0],
      ] as const;
      const u = bare ? 0 : 0.5;
      return [0, 1, 2].map((k) => p.at[k]! + right[k]! * s + p.up[k]! * u);
    };
    let far = 0;
    for (let i = 2; i < track.n; i += 2) {
      const k = lit?.(i) ? on : c;
      if (!bare && k !== on) continue;
      quad(edge(i - 2, -0.95), edge(i, -0.95), edge(i, 0.95), edge(i - 2, 0.95), k);
      far += track.s[i]! - track.s[i - 2]!;
      const [x, y, z] = [track.at[i * 3]!, track.at[i * 3 + 1]!, track.at[i * 3 + 2]!];
      if (!bare || far < 9 || y < 1.5) continue;
      far = 0;
      quad([x - 0.25, 0, z], [x + 0.25, 0, z], [x + 0.25, y - 0.3, z], [x - 0.25, y - 0.3, z], post);
      quad([x, 0, z - 0.25], [x, 0, z + 0.25], [x, y - 0.3, z + 0.25], [x, y - 0.3, z - 0.25], post);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    this.track = this.swap(null, g, this.rail);
    return this.track;
  }

  /** Where the corners are (the world's metres), and the one a finger has hold of. */
  pin(at: readonly { x: number; z: number }[], held = -1): void {
    while (this.beads.length > at.length) this.beads.pop()!.removeFromParent();
    while (this.beads.length < at.length) {
      const b = new Group();
      const [back, dot] = [new Mesh(this.round, this.disc), new Mesh(this.round, this.dot)];
      dot.scale.setScalar(0.62);
      dot.position.y = 0.01;
      [back.renderOrder, dot.renderOrder] = [13, 14];
      b.add(back, dot);
      this.beads.push(b);
      this.group.add(b);
    }
    at.forEach((p, i) => {
      const b = this.beads[i]!;
      b.position.set(p.x, Math.max(0, this.world.ground.h(p.x, p.z)) + 0.4, p.z);
      (b.children[1] as Mesh).material = i === held ? this.held : this.dot;
      b.userData.held = i === held;
    });
  }

  /** Beads stay as large as a thumb likes them, however far the camera is. */
  update(camera: Camera, pxPerMetre: number): void {
    for (const b of this.beads) {
      const far = camera.position.distanceTo(b.position);
      b.scale.setScalar(((b.userData.held ? BEAD_PX * 1.5 : BEAD_PX) * far) / pxPerMetre);
    }
  }

  clear(): void {
    this.draw(null, null);
    this.lay(null, '');
    this.pin([]);
  }

  private swap(old: Mesh | null, now: BufferGeometry | null, mat: MeshBasicMaterial): Mesh | null {
    if (old) {
      old.removeFromParent();
      old.geometry.dispose();
    }
    if (!now) return null;
    const m = new Mesh(now, mat);
    m.frustumCulled = false;
    this.group.add(m);
    return m;
  }
}
