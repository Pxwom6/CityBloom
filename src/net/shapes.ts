/**
 * The outline of what a command would do on the map (M31): shown to the other players as this
 * player's tool ghost, and to this player while their own command waits for the room.
 */
import type { Command } from '../sim/commands';
import type { Vec2 } from '../sim/geom';
import { CIVIC } from '../data/civic';
import { nameInSentence } from '../ui/warWords';
import type { Shape } from '../../relay/protocol';

const r1 = (v: number) => Math.round(v * 10) / 10;

/** A road's anchor and control points as a polyline (quadratic pieces sampled). */
function roadLine(points: Vec2[]): number[] {
  const out: number[] = [];
  const push = (p: Vec2) => out.push(r1(p.x), r1(p.z));
  if (points.length < 2) return out;
  push(points[0]!);
  if (points.length === 2) {
    push(points[1]!);
    return out;
  }
  for (let i = 1; i + 1 < points.length; i += 2) {
    const a = points[i - 1]!;
    const c = points[i]!;
    const b = points[i + 1]!;
    for (let k = 1; k <= 8; k++) {
      const t = k / 8;
      const u = 1 - t;
      push({
        x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
        z: u * u * a.z + 2 * u * t * c.z + t * t * b.z,
      });
    }
  }
  return out.slice(0, 128);
}

/** Of a long list, `n` spread evenly from its first to its last. */
function spread<T>(list: readonly T[], n: number): T[] {
  if (list.length <= n) return [...list];
  return Array.from({ length: n }, (_, k) => list[Math.round((k * (list.length - 1)) / (n - 1))]!);
}

/** A stroke of a brush: its line, and the brush here and there along it (a room takes eight circles). */
export function brush(points: Vec2[], radius: number): Shape {
  return {
    circles: spread(points, 8).map((p) => [r1(p.x), r1(p.z), r1(radius)]),
    ...(points.length > 1 ? { lines: [spread(points, 64).flatMap((p) => [r1(p.x), r1(p.z)])] } : {}),
  };
}

/** What a tool is called on its player's name tag, for those with a ghost to show (`Presence.tool`). */
const TOOLS: Readonly<Record<string, string>> = {
  road: 'road',
  zone: 'zones',
  district: 'district',
  terrain: 'terrain',
  stop: 'stop',
  beach: 'beach',
  park: 'theme park',
  disaster: 'disaster',
  bread: 'bread',
};

/**
 * What a friend is about to do, in a word or two: "ferry pier", "beach". Worked out here from the tool's
 * name and the building's id, so nothing but what this page knows is ever shown.
 */
export function doing(tool: string): string | null {
  const [name, id] = tool.split(':');
  if (name === 'place') {
    const def = CIVIC.get(id ?? '');
    return def ? nameInSentence(def.name) : null;
  }
  return Object.hasOwn(TOOLS, name!) ? TOOLS[name!]! : null;
}

/** A shape's bounding box [minX, minZ, maxX, maxZ], or null for an empty one. */
export function shapeBox(s: Shape): [number, number, number, number] | null {
  let x0 = Infinity;
  let z0 = Infinity;
  let x1 = -Infinity;
  let z1 = -Infinity;
  const add = (x: number, z: number, r: number) => {
    x0 = Math.min(x0, x - r);
    z0 = Math.min(z0, z - r);
    x1 = Math.max(x1, x + r);
    z1 = Math.max(z1, z + r);
  };
  for (const l of s.lines ?? []) for (let i = 0; i + 1 < l.length; i += 2) add(l[i]!, l[i + 1]!, 8);
  for (const [x, z, r] of s.circles ?? []) add(x!, z!, r!);
  for (const [x, z, hw, hd] of s.rects ?? []) add(x!, z!, Math.hypot(hw!, hd!));
  return x0 <= x1 ? [x0, z0, x1, z1] : null;
}

/** Do two shapes' boxes overlap? */
export function shapesMeet(a: Shape, b: Shape): boolean {
  const p = shapeBox(a);
  const q = shapeBox(b);
  return !!p && !!q && p[0] <= q[2] && q[0] <= p[2] && p[1] <= q[3] && q[1] <= p[3];
}

export function commandShape(cmd: Command): Shape | null {
  switch (cmd.type) {
    case 'buildRoad':
      return { lines: [roadLine(cmd.points)] };
    case 'zone':
      return cmd.area.kind === 'brush' ? brush(cmd.area.points, cmd.area.radius) : null;
    case 'paintDistrict':
    case 'paintBeach':
    case 'terraform':
      return brush(
        cmd.type === 'terraform' ? cmd.points : cmd.area.points,
        cmd.type === 'terraform' ? cmd.radius : cmd.area.radius,
      );
    case 'placeBuilding':
    case 'moveBuilding': {
      const def = cmd.type === 'placeBuilding' ? CIVIC.get(cmd.def) : null;
      const w = def?.w ?? 24;
      const d = def?.d ?? 24;
      return { rects: [[r1(cmd.x), r1(cmd.z), w / 2, d / 2, Math.round(cmd.angle * 1000) / 1000]] };
    }
    case 'placeStop':
      return { circles: [[r1(cmd.x), r1(cmd.z), 4]] };
    case 'roundabout':
      return cmd.at ? { circles: [[r1(cmd.at.x), r1(cmd.at.z), cmd.radius ?? 20]] } : null;
    case 'disaster':
      return { circles: [[r1(cmd.at.x), r1(cmd.at.z), 30]] };
    case 'layBread':
      return { circles: [[r1(cmd.at.x), r1(cmd.at.z), 9]] };
    default:
      return null;
  }
}
