import { TRI_NEAR, type BakedModel, type Turn } from '../../src/models/baked';
import { turned } from '../../src/models/turns';

/**
 * How much of its turning a wheel shows: the share of it that looks different (another colour there, or nothing, or
 * something where nothing was) once it has gone part of the way round. A plain round thing looks the same whichever
 * way round it is, and a wheel with twenty spokes alike looks the same again after a twentieth of a turn: turning,
 * neither seems to go anywhere.
 */
export interface Shown {
  /** Which turn it is (index in `BakedModel.turns`), and what drives it. */
  index: number;
  turn: Turn;
  /** From its axle to its furthest point (m), and how fast that point goes (m/s; what swings: at its quickest). */
  radius: number;
  speed: number;
  /** Half its surface: what can be seen of it at once, or a little more (m²). */
  area: number;
  /** The most of it that ever looks different (0 to 1), and the least once it is 30° or more from where it was. */
  most: number;
  least: number;
  /** How far its middle is from its axle, of its radius (0: it goes round true). */
  off: number;
  /** After what part of a turn it looks the same again: 1 when only a whole turn does it. */
  again: number;
}

type P3 = [number, number, number];
const TAU = Math.PI * 2;
/** Angles looked at: every 5°, so a wheel in 5, 6, 8, 9, 12, 18, 24 or 36 alike parts is found out. */
const STEPS = 72;

/** The triangles that go round with a turn: its own, and those of whatever it carries. */
function carriedBy(m: BakedModel, index: number): number[] {
  const turns = m.turns!;
  const goes = turns.map((_, i) => {
    for (let k = i + 1; k > 0; k = turns[k - 1]!.on ?? 0) if (k === index + 1) return true;
    return false;
  });
  const out: number[] = [];
  m.triTurn!.forEach((t, k) => t > 0 && goes[t - 1] && out.push(k));
  return out;
}

/** Each of a model's turns that `is` asks for, with what it shows of it. (Cabins hung level count as their carrier's.) */
export function shownTurns(m: BakedModel, is: (t: Turn) => boolean = () => true): Shown[] {
  const out: Shown[] = [];
  const corner = (k: number, c: number): P3 => {
    const i = m.index[k * 3 + c]! * 3;
    return [m.positions[i]!, m.positions[i + 1]!, m.positions[i + 2]!];
  };
  (m.turns ?? []).forEach((turn, index) => {
    if (turn.level || !is(turn)) return;
    const { at, axis } = turn;
    const from = (p: P3): number => {
      const d = p.map((v, i) => v - at[i]!) as P3;
      const along = d[0] * axis[0] + d[1] * axis[1] + d[2] * axis[2];
      return Math.hypot(d[0] - axis[0] * along, d[1] - axis[1] * along, d[2] - axis[2] * along);
    };
    const tris = carriedBy(m, index).filter((k) => m.triFlags[k]! & TRI_NEAR);
    if (!tris.length) return;
    let radius = 0;
    for (const k of tris) for (let c = 0; c < 3; c++) radius = Math.max(radius, from(corner(k, c)));
    // Points all over it, as thick as they need to be for its size.
    const gap = Math.max(0.04, radius / 22);
    const pts: { p: P3; role: number; w: number }[] = [];
    let area = 0;
    const middle: P3 = [0, 0, 0];
    for (const k of tris) {
      const [a, b, c] = [corner(k, 0), corner(k, 1), corner(k, 2)];
      const u = b.map((v, i) => v - a[i]!) as P3;
      const v = c.map((w, i) => w - a[i]!) as P3;
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const size = Math.hypot(...n) / 2;
      area += size;
      for (let x = 0; x < 3; x++) middle[x]! += (size * (a[x]! + b[x]! + c[x]!)) / 3;
      const rows = Math.max(1, Math.min(60, Math.ceil(Math.max(Math.hypot(...u), Math.hypot(...v)) / gap)));
      const each = size / ((rows * (rows + 1)) / 2);
      for (let i = 0; i < rows; i++)
        for (let j = 0; j < rows - i; j++) {
          const [s, t] = [(i + 1 / 3) / rows, (j + 1 / 3) / rows];
          pts.push({
            p: [0, 1, 2].map((x) => a[x]! + u[x]! * s + v[x]! * t) as P3,
            role: m.triRole[k]!,
            w: each,
          });
        }
    }
    // What stands where, in little boxes.
    const box = gap * 1.6;
    const key = (p: P3, dx = 0, dy = 0, dz = 0) =>
      `${Math.floor(p[0] / box) + dx},${Math.floor(p[1] / box) + dy},${Math.floor(p[2] / box) + dz}`;
    const there = new Map<string, { p: P3; role: number }[]>();
    for (const q of pts) {
      const k = key(q.p);
      const l = there.get(k);
      if (l) l.push(q);
      else there.set(k, [q]);
    }
    const alike = (p: P3, role: number): boolean => {
      for (let dx = -1; dx <= 1; dx++)
        for (let dy = -1; dy <= 1; dy++)
          for (let dz = -1; dz <= 1; dz++)
            for (const q of there.get(key(p, dx, dy, dz)) ?? [])
              if (
                q.role === role &&
                (q.p[0] - p[0]) ** 2 + (q.p[1] - p[1]) ** 2 + (q.p[2] - p[2]) ** 2 < box * box
              )
                return true;
      return false;
    };
    const some = pts.length > 1500 ? pts.filter((_, i) => i % Math.ceil(pts.length / 1500) === 0) : pts;
    const whole = some.reduce((s, q) => s + q.w, 0) || 1;
    const differs: number[] = [];
    for (let s = 1; s < STEPS; s++) {
      let off = 0;
      for (const q of some) if (!alike(turned(q.p, at, axis, (s / STEPS) * TAU), q.role)) off += q.w;
      differs.push(off / whole);
    }
    // (The first few degrees hardly differ from where it was: once it has clearly gone, when is it back?)
    const most = Math.max(...differs);
    const gone = differs.findIndex((d) => d > most / 2);
    const same = differs.findIndex((d, i) => i > gone && d < most / 4);
    const swing = turn.swing ?? 0;
    out.push({
      index,
      turn,
      radius,
      speed:
        ((Math.abs(turn.rate) * TAU) / 60) *
        radius *
        (swing ? Math.abs(swing) : 1) *
        (turn.by === 'hour' ? 1 / 60 : 1),
      area: area / 2,
      most,
      least: Math.min(...differs.slice(5, STEPS - 6)),
      off: from(middle.map((v) => v / area) as P3) / radius,
      again: same < 0 ? 1 : (same + 1) / STEPS,
    });
  });
  return out;
}
