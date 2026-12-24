/** Bundled into a blank page by `e2e-xb/rooms.spec.ts`: what rooms come out as, for one engine to hold against another. */
import { gather } from '../../src/inside/gather';
import { reach } from '../../src/inside/ground';
import { pretend } from '../../src/inside/pretend';
import { openSite } from '../../src/inside/site';
import { TRADES } from '../../src/inside/trades';
import type { Season, Weather } from '../../src/inside/sky';

const files = import.meta.glob<Record<string, unknown>>('../../src/models/recipes/inside/*/*.ts', {
  eager: true,
});

/** One line a room: what stands where, who is at which place, how much of the floor can be walked on. */
export function roomsAsTold(): string[] {
  const rooms = gather(files);
  const designs = [...new Set([...rooms.keys(), ...Object.keys(TRADES), 'R002', 'R104', 'R205-3'])].sort();
  const out: string[] = [];
  designs.forEach((design, i) => {
    const homes = /^R/.test(design) ? [1, 2, 3, 4] : [1 + (i % 3)];
    for (const seed of homes) {
      const site = pretend({
        design,
        seed,
        when: {
          hour: [7.5, 11, 18.5, 23][(i + seed) % 4]!,
          season: (['spring', 'summer', 'autumn', 'winter'] as Season[])[i % 4]!,
          weather: (['clear', 'rain', 'snow'] as Weather[])[i % 3]!,
        },
      });
      const { built: b, cast, ground, recipe } = openSite(site, rooms.get(design) ?? null);
      // (To the millimetre: a last binary place differs from engine to engine, and nobody sees it.)
      const mm = (v: number) => Math.round(v * 1000) || 0;
      let sum = 0;
      for (const p of b.parts) for (const v of p.t) sum = (Math.imul(sum, 31) + mm(v)) | 0;
      out.push(
        [
          design,
          seed,
          recipe.pieces.length,
          b.tris,
          sum,
          Object.values(b.paint).join(''),
          cast.map((c) => `${c.key}@${c.at.map(mm).join()}/${mm(c.face)}/${c.pose}`).join(' '),
          b.toys.map((t) => t.name).join(),
          reach(ground).spots.length,
        ].join('|'),
      );
    }
  });
  return out;
}
(globalThis as unknown as Record<string, unknown>).roomsAsTold = roomsAsTold;
