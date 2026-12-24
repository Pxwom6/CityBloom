// Triangles of every vehicle in the garage (src/street/garage.ts), from close by and from afar, and of the traffic's own.
// Usage: npx tsx scripts/dev/garagecount.ts
import { countOf, GARAGE_KINDS, partsFor, wholeOf } from '../../src/street/garage';
import { wholeCar } from '../../src/street/toys';

const kb = (g: { attributes: Record<string, { array: ArrayLike<number> }> }) =>
  Object.values(g.attributes).reduce((n, a) => n + a.array.length * 4, 0) / 1024;
console.log('kind          near   far  near KB   body glass wheel');
for (const kind of GARAGE_KINDS) {
  const p = partsFor(kind);
  const n = (g: { index: { count: number } | null }) => g.index!.count / 3;
  console.log(
    kind.padEnd(12),
    String(countOf(kind, 'near')).padStart(5),
    String(countOf(kind, 'far')).padStart(5),
    kb(wholeOf(kind, 'near').solid).toFixed(0).padStart(6),
    String(n(p.body)).padStart(8),
    String(n(p.glass)).padStart(5),
    String(n(p.wheel)).padStart(5),
  );
}
for (const m of ['sedan', 'hatch', 'van', 'truck'] as const)
  console.log(m.padEnd(12), String(wholeCar(m).attributes.position!.count / 3).padStart(5));
