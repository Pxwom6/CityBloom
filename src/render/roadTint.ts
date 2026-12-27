import { Color, Group, Mesh, MeshBasicMaterial } from 'three';
import { markOver, rampColor } from '../client/ramps';
import type { Curve } from '../sim/geom';
import { Drape, type Ground, type Slack } from './drape';
import { GeoBuffer, mergeChunks } from './geoBuffer';
import { Ribbon } from './roadMesh';

/** Above the pavement, which is the highest there is of a road (m), and how closely it follows the ground. */
const LIFT = 0.45;
/** Values nearer than this look alike. */
const SHADE = 0.035;
export const TINT_SLACK: Slack = { up: 0.08, down: 0.04, edge: 0.03 };

export interface RoadTintPiece {
  curve: Curve;
  /** Values 0..1 at evenly spaced points from the curve's start to its end. */
  v: number[];
  half: number;
  /** A bridge's or a flyover's deck, its height at arc length s (`ClientWorld.deckOf`); on the ground if absent. */
  deck?: (s: number) => number;
  /** One-way roads and ramps (M19): chevrons pointing the way traffic runs (1 is start → end). */
  dir?: 1 | -1;
  /** A colour of its own, whatever the values say. */
  col?: Color;
}

/** A junction's load on the traffic map (M19): a disc shaded like the roads. */
export interface JunctionTint {
  x: number;
  z: number;
  r: number;
  v: number;
}

/**
 * Translucent ribbons laid over roads, shaded by a value that varies along each road: the
 * coverage preview when placing a service building, and the service coverage data maps.
 */
export class RoadTint {
  readonly group = new Group();
  private mesh: Mesh | null = null;
  private mat: MeshBasicMaterial;
  private get defaultRamp(): 'sequential' | 'diverging' | 'traffic' {
    return this.ramp;
  }
  /** Roads currently tinted (for tests and stats). */
  pieces = 0;

  constructor(
    /** The ground as it is drawn: the colour lies along it as the road does, on a hillside too. */
    private ground: Ground,
    private ramp: 'sequential' | 'diverging' | 'traffic',
    opacity: number,
    private skipBelow = -1,
  ) {
    this.mat = new MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -8,
    });
  }

  show(list: RoadTintPiece[] | null, ramp = this.defaultRamp, junctions: JunctionTint[] = []): void {
    if (this.mesh) {
      this.group.remove(this.mesh);
      this.mesh.geometry.dispose();
      this.mesh = null;
    }
    this.pieces = list?.length ?? 0;
    if (!list?.length) return;
    const buf = new GeoBuffer(4096);
    const col = new Color();
    for (const { curve, v, half, deck, dir, col: own } of list) {
      const r = new Ribbon(new Drape(buf, this.ground, deck), curve, 0, curve.length, half);
      const n = v.every((x) => x === v[0]) ? 1 : Math.max(1, Math.ceil(curve.length / 4));
      const at = (i: number) => {
        const f = ((i + 0.5) / n) * (v.length - 1);
        const k = Math.min(v.length - 2, Math.floor(f));
        return v[k]! + (v[k + 1]! - v[k]!) * (f - k);
      };
      // (As far as the shade stays the same to the eye it is laid in one go: the ground says where it bends.)
      for (let i = 0, j = 0; i < n; i = j) {
        const from = at(i);
        const shown = from > this.skipBelow;
        while (++j < n && Math.abs(at(j) - from) < SHADE && at(j) > this.skipBelow === shown);
        if (!shown) continue;
        const s0 = (curve.length * i) / n;
        const s1 = (curve.length * j) / n;
        const val = (from + at(j - 1)) / 2;
        if (own) col.copy(own);
        else if (ramp === 'sequential') rampColor('sequential', 0.25 + val * 0.75, col);
        else rampColor(ramp, val, col);
        r.band(s0, s1, -half, half, LIFT, col, TINT_SLACK);
      }
      if (dir) {
        // Chevrons every 24 m pointing along the traffic.
        const w = Math.min(half * 0.8, 5);
        const mark = new Color();
        for (let s = 12; s < curve.length - 6; s += 24) {
          const p = curve.pointAt(s);
          const t0 = curve.tangentAt(s);
          rampColor(ramp, v[Math.round((s / curve.length) * (v.length - 1))]!, col);
          mark.set(markOver(col));
          const t = { x: t0.x * dir, z: t0.z * dir };
          const spot = (u: number, o: number) =>
            r.drape.pt(p.x + t.x * u - t.z * o, p.z + t.z * u + t.x * o, s + dir * u);
          for (const side of [-1, 1])
            r.drape.face(
              [spot(-2, side * w), spot(-0.8, side * w), spot(3.2, 0), spot(2, 0)],
              LIFT + 0.12,
              mark,
              TINT_SLACK,
            );
        }
      }
    }
    const flat = new Drape(buf, this.ground);
    for (const j of junctions) {
      rampColor(ramp === 'sequential' ? 'sequential' : ramp, j.v, col);
      const m = 20;
      const ring = Array.from({ length: m }, (_, k) => {
        const a = (Math.PI * 2 * k) / m;
        return flat.pt(j.x + Math.cos(a) * j.r, j.z + Math.sin(a) * j.r);
      });
      flat.face(ring, LIFT + 0.1, col, TINT_SLACK);
    }
    if (!buf.n) return;
    this.mesh = new Mesh(mergeChunks([buf.trimmed()]), this.mat);
    this.mesh.renderOrder = 11;
    this.group.add(this.mesh);
  }
}
