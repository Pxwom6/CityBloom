/**
 * How large every piece of furniture is, for the mayor's house (docs/plans/mayors-house.md): its footprint in eighths of
 * a metre as it reaches from its zero, how high it is, its triangles, and what of it answers a tap.
 *   npx tsx scripts/dev/thingsize.ts [part of an id …]
 */
import { FURNITURE } from '../../src/inside/pieces';
import { RoomMaker } from '../../src/inside/maker';
import { readSettings, type Setting } from '../../src/models/kit/settings';

const want = process.argv.slice(2);
for (const [id, p] of [...FURNITURE].sort(([a], [b]) => (a < b ? -1 : 1))) {
  if (want.length && !want.some((w) => id.includes(w))) continue;
  const m = new RoomMaker();
  p.build(readSettings(p as never, {}) as Record<string, Setting>, m);
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (const q of m.parts)
    for (let i = 0; i < q.t.length; i++) {
      lo[i % 3] = Math.min(lo[i % 3]!, q.t[i]!);
      hi[i % 3] = Math.max(hi[i % 3]!, q.t[i]!);
    }
  const f = (n: number) => n.toFixed(2);
  const tris = m.parts.reduce((s, q) => s + q.t.length / 9, 0);
  const params = Object.entries(
    p.params as Record<
      string,
      { kind: string; of?: readonly string[]; def: unknown; min?: number; max?: number }
    >,
  )
    .map(
      ([k, v]) =>
        `${k}=${String(v.def)}${v.of && v.of.length < 9 ? `(${v.of.join('|')})` : v.min !== undefined ? `(${v.min}-${v.max})` : ''}`,
    )
    .join(' ');
  console.log(
    `${id.slice(3).padEnd(15)} ${p.zero.padEnd(7)} x ${f(lo[0]!)}..${f(hi[0]!)} z ${f(lo[2]!)}..${f(hi[2]!)} h ${f(hi[1]!)} ${String(tris).padStart(5)} tris | ${m.toys.map((t) => t.name).join(', ') || '-'} | ${m.places.map((q) => q.pose).join(',') || '-'} | ${params}`,
  );
}
