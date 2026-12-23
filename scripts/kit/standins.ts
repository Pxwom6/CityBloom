// Stand-ins for the buildings that have no recipe yet, to measure with (`MODELS_NEXT=standins`): every model in
// assets/models gets a recipe of its own on its own lot, put together from pieces of the real ones, about 1.8
// times its triangles as the first four came to, with every number moved a little, so nothing packs or caches
// better than a building someone designed. They are a heap of parts to look at, and never go to a player.
import type { BakedModel } from '../../src/models/baked';
import { PIECES } from '../../src/models/kit/pieces';
import { buildRecipe, SNAP, triangles, type Recipe, type Use } from '../../src/models/kit/recipe';

/** Triangles of the first four recipes against the models they take the place of. */
const RICHER = 1.8;

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A piece of another recipe, moved to (x, z) and changed a little. */
function changed(u: Use, x: number, z: number, scale: number, r: () => number): Use {
  const to = (v: number) => Math.round(Math.round(v / SNAP) * SNAP * 1e4) / 1e4;
  const piece = PIECES.get(u.p)!;
  const o: NonNullable<Use['o']> = { ...u.o };
  for (const [k, p] of Object.entries(piece.params)) {
    const v = o[k] ?? p.def;
    if (v === p.def) continue;
    if (p.kind === 'size')
      o[k] =
        Math.round(
          Math.min(p.max, Math.max(p.min, Math.round((v as number) / p.step + (r() - 0.5) * 8) * p.step)) *
            1e4,
        ) / 1e4;
    else if (p.kind === 'pick' && r() < 0.2) o[k] = p.of[Math.floor(r() * p.of.length)]!;
  }
  return {
    ...u,
    o,
    at: [
      to((u.at[0] + (r() - 0.5) * 2) * scale + x),
      to(u.at[1] + (r() - 0.5) * 0.5),
      to((u.at[2] + (r() - 0.5) * 2) * scale + z),
    ],
  };
}

export function standIns(recipes: readonly Recipe[], models: readonly BakedModel[]): Recipe[] {
  // The real one nearest in kind; a civic building takes them in turn.
  const like = (m: BakedModel, i: number) =>
    recipes.find((r) => m.kind === 'zoned' && r.id[0] === m.def[0] && r.id[1] === m.def[1]) ??
    recipes[i % recipes.length]!;
  return models.map((m, i) => {
    const real = recipes.find((r) => r.id === m.id);
    if (real) return real;
    const from = like(m, i);
    const r = rng(i * 7919 + 13);
    const scale = Math.min(1, Math.min(m.w / from.w, m.d / from.d));
    const cost = from.pieces.map((u) => triangles(buildRecipe({ ...from, pieces: [u] })));
    const want = m.counts.file * RICHER;
    const pieces: Use[] = [];
    for (let had = 0, round = 0; had < want && pieces.length < 600; round++) {
      // Round after round of the real one's pieces, each round somewhere else on the lot.
      const [x, z] = round
        ? [(r() - 0.5) * Math.max(0, m.w - from.w * scale), (r() - 0.5) * Math.max(0, m.d - from.d * scale)]
        : [0, 0];
      for (let k = 0; k < from.pieces.length && had < want; k++) {
        const u = from.pieces[k]!;
        if (u.p === 'ground' && round) continue;
        const next = changed(u, x, z, scale, r);
        if (u.p === 'ground' && !k) Object.assign(next, { at: [0, 0, 0], o: { ...u.o, w: m.w, d: m.d } });
        pieces.push(next);
        had += cost[k]!;
      }
    }
    return { ...from, id: m.id, name: m.id, w: m.w, d: m.d, pieces };
  });
}
