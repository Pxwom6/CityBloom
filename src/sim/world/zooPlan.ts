import { CIVIC } from '../../data/civic';
import { ZOO } from '../../data/zoo';
import { DMath } from '../dmath';

/**
 * How a zoo is laid out (docs/plans/zoo.md): which pieces are joined, and where another could go. Plain sums over
 * where things stand, so the city and the page that is placing one say the same.
 */

/** A piece of a zoo where it stands. */
export interface ZooAt {
  id: number;
  def: string;
  x: number;
  z: number;
  angle: number;
  side: 1 | -1;
}
export type ZooPose = Pick<ZooAt, 'x' | 'z' | 'angle' | 'side'>;

export const zooPart = (def: string) => CIVIC.get(def)?.zoo?.part ?? null;
export const isZoo = (def: string): boolean => !!CIVIC.get(def)?.zoo;
const halves = (def: string): [number, number] => {
  const d = CIVIC.get(def)!;
  return [d.w / 2, d.d / 2];
};

/** A path has to be this wide for two pieces to be joined by it (m). */
const WAY = 6;

/** Do two pieces stand side by side, square to one another, with a way through? */
export function touches(a: Omit<ZooAt, 'id'>, b: Omit<ZooAt, 'id'>): boolean {
  const r = b.angle - a.angle;
  if (Math.abs(DMath.sin(2 * r)) > 0.03) return false;
  const [c, s] = [DMath.cos(a.angle), DMath.sin(a.angle)];
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const [aw, ad] = halves(a.def);
  const [w, d] = halves(b.def);
  const [bw, bd] = Math.abs(DMath.cos(r)) > 0.5 ? [w, d] : [d, w];
  // Between their sides, along the first one's own axes: less than 0 where they overlap.
  const u = Math.abs(dx * c + dz * s) - aw - bw;
  const v = Math.abs(dz * c - dx * s) - ad - bd;
  return (u <= ZOO.joins && v <= -WAY) || (v <= ZOO.joins && u <= -WAY);
}

/** Every piece that can be walked to from the gate, the gate with them: by id, in the order they are come to. */
export function joinedPieces<T extends ZooAt>(pieces: readonly T[]): Map<number, T> {
  const out = new Map<number, T>();
  const gate = pieces.find((p) => zooPart(p.def) === 'gate');
  if (!gate) return out;
  out.set(gate.id, gate);
  const rest = pieces.filter((p) => p !== gate).sort((a, b) => a.id - b.id);
  for (const at of out.values()) for (const p of rest) if (!out.has(p.id) && touches(at, p)) out.set(p.id, p);
  return out;
}

/**
 * Where a piece of this kind would fit on to a zoo: beside every piece of it, in steps of half an enclosure, square
 * to the gate and behind its front. Whether anything is in the way is for whoever asks; those nearest the gate are
 * first.
 */
export function zooSpots(pieces: readonly ZooAt[], def: string): ZooPose[] {
  const joined = [...joinedPieces(pieces).values()];
  const gate = joined[0];
  if (!gate || !zooPart(def) || zooPart(def) === 'gate') return [];
  const [c, s] = [DMath.cos(gate.angle), DMath.sin(gate.angle)];
  // The gate's own axes: along its road, and away from it.
  const [ax, az] = [s * gate.side, -c * gate.side];
  const gd = halves(gate.def)[1];
  const [w, d] = halves(def);
  const boxes = joined.map((p) => {
    const [dx, dz] = [p.x - gate.x, p.z - gate.z];
    const [pw, pd] = halves(p.def);
    const turned = Math.abs(DMath.cos(p.angle - gate.angle)) < 0.5;
    return {
      u: dx * c + dz * s,
      v: dx * ax + dz * az,
      w: turned ? pd : pw,
      d: turned ? pw : pd,
    };
  });
  const clear = (u: number, v: number) =>
    boxes.every((b) => Math.abs(u - b.u) >= w + b.w - 0.5 || Math.abs(v - b.v) >= d + b.d - 0.5);
  const seen = new Set<string>();
  const out: (ZooPose & { far: number })[] = [];
  const offer = (u: number, v: number) => {
    // (Nothing in front of the gate: that is the road.)
    if (v - d < -gd - 0.5 || !clear(u, v)) return;
    const key = `${Math.round(u)},${Math.round(v)}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({
      x: gate.x + u * c + v * ax,
      z: gate.z + u * s + v * az,
      angle: gate.angle,
      side: gate.side,
      // Straight ahead first, then to the sides: a zoo fills up round its gate.
      far: Math.abs(u) * 1.01 + Math.abs(v - gd) + (u < 0 ? 0.1 : 0),
    });
  };
  for (const b of boxes) {
    for (let u = b.u - b.w - w + ZOO.step; u <= b.u + b.w + w - ZOO.step + 0.1; u += ZOO.step) {
      offer(u, b.v + b.d + d);
      offer(u, b.v - b.d - d);
    }
    for (let v = b.v - b.d - d + ZOO.step; v <= b.v + b.d + d - ZOO.step + 0.1; v += ZOO.step) {
      offer(b.u + b.w + w, v);
      offer(b.u - b.w - w, v);
    }
  }
  return out
    .sort((a, b) => a.far - b.far || a.x - b.x || a.z - b.z)
    .map(({ x, z, angle, side }) => ({ x, z, angle, side }));
}
