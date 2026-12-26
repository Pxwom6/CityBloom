import { describe, expect, it } from 'vitest';
import { TILE, TILES } from '../../src/builder/catalogue';
import { onNewPlot } from '../../src/builder/change';
import { fromCode, toCode } from '../../src/builder/code';
import { meterOf } from '../../src/builder/doc';
import { autoPlace, type Eye } from '../../src/builder/place';
import { BuilderSession } from '../../src/builder/session';
import { boxOf, pieceOf, settingsOf, type Ray } from '../../src/builder/shapes';
import { onPlot } from '../../src/builder/site';
import { STARTS } from '../../src/builder/starts';
import { recipeText } from '../../src/builder/text';
import { buildRecipe, readRecipe, type Recipe, type Setting, type Use } from '../../src/models/kit/recipe';
import { tooMuch } from '../../src/models/kit/theirs';

/**
 * What a player builds, a friend's page must take: it makes nothing that reaches past its plot, and says so to
 * nobody, so the builder keeps every piece on it whatever is done to one.
 */

const FRONT: Eye = [0, -1];
const plot = (w: number, d = w, ...pieces: Use[]): Recipe => ({
  v: 1,
  id: 'mine',
  name: 'Mine',
  w,
  d,
  pieces: [{ p: 'ground', at: [0, 0, 0], o: { w, d, of: 'grass' } }, ...pieces],
});
const friendsTake = (r: Recipe) => tooMuch(r, buildRecipe(r));

describe('the edge of the plot', () => {
  it('a row of windows is cut to a smaller plot, not left hanging over the neighbours’', () => {
    const wall: Use = { p: 'block', at: [0, 0, 0], o: { w: 14, d: 6, h: 6 } };
    const row: Use = { p: 'window', at: [0, 1, -3], row: [4, 3.25] };
    const small = onNewPlot(plot(16, 16, wall, row), 8, 8);
    for (const u of small.pieces) expect(onPlot(u, small), u.p).toBe(true);
    expect(small.pieces.at(-1)!.row![0]).toBeLessThan(4);
    expect(friendsTake(small)).toBe(null);
  });

  it('a slab of paving is cut to it too, and the plot’s own ground is left as it was', () => {
    const slab: Use = { p: 'ground', at: [2, 0, 3], o: { w: 20, d: 10, of: 'paving', layer: 1 } };
    const small = onNewPlot(plot(24, 24, slab), 8, 8);
    for (const u of small.pieces) expect([settingsOf(u).w, settingsOf(u).d]).toEqual([8, 8]);
    expect(friendsTake(small)).toBe(null);
  });

  it('a piece wider than the whole plot isn’t brought to it, where it would be lost the next time', async () => {
    // (The solar array is 128 m across, and its tower's mirrors 38: "Make it mine" opens it on a landmark's 32.)
    const { default: array } = await import('../../src/models/recipes/helioarray');
    const mine = onNewPlot(array, 32, 32);
    for (const u of mine.pieces) expect(onPlot(u, mine), u.p).toBe(true);
    const again = readRecipe(JSON.parse(recipeText(mine)));
    expect([again.notes, again.recipe!.pieces.length]).toEqual([[], mine.pieces.length]);
    expect(friendsTake(mine)).toBe(null);
  });

  it('nor is what hangs on a wall and is longer than the plot: the dairy’s spots', async () => {
    const { default: dairy } = await import('../../src/models/recipes/I011');
    const mine = onNewPlot(dairy, 8, 8);
    for (const u of mine.pieces) expect(onPlot(u, mine), u.p).toBe(true);
    // (They are some ten metres long, and come in one size.)
    expect(mine.pieces.some((u) => u.p === 'again_cowhide')).toBe(false);
    expect(mine.pieces.some((u) => u.p === 'house_roof')).toBe(true);
    expect(friendsTake(mine)).toBe(null);
  });

  it('a ring of flowers goes as far out as the plot, and no further', async () => {
    const { default: park } = await import('../../src/models/recipes/park_small');
    const s = new BuilderSession(onNewPlot(park, 16, 16));
    s.select(s.kept.pieces.findIndex((u) => u.p === 'again_petal_beds'));
    const out = () => settingsOf(s.kept.pieces[s.i]!).to as number;
    const was = out();
    for (let k = 0; k < 40; k++) s.set('to', out() + 0.25);
    expect(out()).toBeGreaterThan(was);
    expect(s.said?.text).toBe('That is as big as this plot takes');
    s.set('to', 40);
    expect(onPlot(s.kept.pieces[s.i]!, s.kept)).toBe(true);
    expect(friendsTake(s.kept)).toBe(null);
  });

  it('a tree turned an eighth is where it is: it can’t be dragged off the plot, and lost', () => {
    const s = new BuilderSession(plot(16, 16, { p: 'tree_spot', at: [5, 0, 5], turn: 1 }));
    const b = boxOf(s.recipe.pieces[1]!);
    expect([(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2]).toEqual([5, 5]);
    s.lift(1);
    s.carry({ from: [40, 30, 40], dir: [0, -1, 0] }, FRONT, 0.3);
    s.drop();
    const [x, , z] = s.kept.pieces[1]!.at;
    expect(Math.max(x, z)).toBeLessThanOrEqual(8);
    expect(readRecipe(s.kept).notes).toEqual([]);
    // And all of a row of them is there to be seen, not only the one in the middle.
    const row = boxOf({ p: 'tree_spot', at: [0, 0, 0], row: [3, 4] });
    expect([row.x0, row.x1]).toEqual([-5.5, 5.5]);
  });

  it('a wall block goes beside a post too slim to build on', () => {
    const r = plot(16, 16, { p: 'block', at: [0, 0, 0], o: { w: 1, d: 1, h: 3 } });
    for (const t of ['block', 'turret'])
      expect(autoPlace(r, TILE.get(t)!, FRONT).pieces, t).toHaveLength(r.pieces.length + 1);
  });

  it('whatever is pressed, one thing after another, it is a building a friend can have', () => {
    let seed = 5;
    const dice = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const pick = <T>(of: readonly T[]): T => of[Math.floor(dice() * of.length)]!;
    for (let run = 0; run < 60; run++) {
      const s = new BuilderSession(pick(STARTS).recipe);
      const done: string[] = [];
      for (let k = 0; k < 40; k++) {
        const a = dice() * Math.PI * 2;
        const eye: Eye = [-Math.sin(a), -Math.cos(a)];
        const ray = (): Ray => {
          const from: [number, number, number] = [eye[0] * 50, 30, eye[1] * 50];
          const to = [(dice() - 0.5) * 30, dice() * 12, (dice() - 0.5) * 30];
          return { from, dir: [to[0]! - from[0], to[1]! - from[1], to[2]! - from[2]] };
        };
        const step = () => {
          const u = s.recipe.pieces[s.i];
          const params = u ? Object.entries(pieceOf(u).params) : [];
          if (!u || !params.length) return;
          const [key, p] = pick(params);
          const v = settingsOf(u)[key] as number;
          const by = (dice() < 0.7 ? 1 : -1) * (p.kind === 'count' ? 1 : 0.25);
          const to = (n: number): Setting =>
            p.kind === 'yes'
              ? n % 2 > 0
              : p.kind === 'pick'
                ? pick(p.of)
                : Math.min(p.max, Math.max(p.min, v + by * n));
          for (let n = 1; n < 6; n++) s.set(key, to(n));
        };
        const does: Record<string, () => unknown> = {
          tap: () => s.tap(pick(TILES).id, eye),
          select: () => s.select(Math.floor(dice() * s.recipe.pieces.length)),
          drag: () => {
            if (s.i < 0) return;
            s.lift(s.i);
            s.carry(ray(), eye, dice() * 0.7);
            s.drop();
          },
          fetch: () => {
            s.liftNew(pick(TILES).id, eye);
            s.carry(ray(), eye, dice() * 0.7);
            s.drop();
          },
          size: step,
          turn: s.turn,
          copy: s.copy,
          mirror: s.mirror,
          fill: s.fill,
          flip: s.flip,
          apart: s.apart,
          row: () => s.repeat('row', 1),
          up: () => s.repeat('up', 1),
          bigger: () => s.scale(1.12),
          smaller: () => s.scale(1 / 1.12),
          nudge: () => s.nudge(pick([-1, 0, 1]), pick([-1, 0, 1]), eye),
          middle: s.middle,
          remove: s.remove,
          floor: () => s.floor(1),
          less: () => s.floor(-1),
          plot: () => s.plot(pick([8, 16, 24, 32]), pick([8, 16, 24, 32])),
          undo: s.undo,
          redo: s.redo,
        };
        const what = pick(Object.keys(does));
        done.push(`${what}${s.i >= 0 ? ` ${s.recipe.pieces[s.i]?.p}` : ''}`);
        does[what]!();
        const said = `run ${run}: ${done.slice(-5).join(', ')}`;
        expect(readRecipe(s.kept).notes, said).toEqual([]);
        for (const u of s.kept.pieces) expect(onPlot(u, s.kept), `${said}: ${JSON.stringify(u)}`).toBe(true);
      }
      if (s.empty || meterOf(s.kept).full > 1) continue;
      expect(friendsTake(s.kept), done.join(', ')).toBe(null);
      const got = fromCode(toCode(s.kept));
      expect('recipe' in got && recipeText(got.recipe), done.join(', ')).toBe(recipeText(s.kept));
    }
  }, 120_000);
});
