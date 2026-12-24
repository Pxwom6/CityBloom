import { describe, expect, it } from 'vitest';
import { PARK_BUDGETS, READY_COASTERS } from '../../src/data/park';
import type { BakedModel } from '../../src/models/baked';
import { TRI_FAR, TRI_NEAR } from '../../src/models/baked';
import { makeDesign } from '../../src/models/kit/design';
import { normalOf, openEdges, volume6, type Tris, type V3 } from '../../src/models/kit/geometry';
import { PARK_PIECES } from '../../src/models/kit/parkPieces';
import { Maker, type Param, type Piece } from '../../src/models/kit/piece';
import { PIECES } from '../../src/models/kit/pieces';
import { readRecipe, readSettings, type Recipe, type Setting } from '../../src/models/kit/recipe';
import { coasterModel, coasterParts } from '../../src/models/park/coaster';
import { COASTER_LOOKS } from '../../src/models/park/looks';
import { ARMS, trainShapes } from '../../src/models/park/train';
import { readTurn } from '../../src/models/turns';
import { readyRing, ringFromLine } from '../../src/sim/park/ring';
import { layTrack, TRACK, type Track } from '../../src/sim/park/track';
import { drawn } from './parkSection';

/** The theme park's toys (src/models/kit/shelves/park*.ts, src/models/park): closed, on their sites, within budget. */

const files = import.meta.glob('../../src/models/recipes/park/*.ts', { eager: true, import: 'default' });
const recipes = Object.values(files) as Recipe[];
const SMALL = new Set([
  'park-popcorn',
  'park-icecream',
  'park-balloons',
  'park-gate',
  'park-bench',
  'park-queue',
]);

/** Every setting on its own at each of its ends. */
function settings(p: Piece): Record<string, Setting>[] {
  const ends = (q: Param): Setting[] =>
    q.kind === 'yes'
      ? [true, false]
      : q.kind === 'pick'
        ? [q.of[0]!, q.of[q.of.length - 1]!]
        : [q.min, q.max];
  const out: Record<string, Setting>[] = [{}];
  for (const [k, q] of Object.entries(p.params)) for (const v of ends(q)) out.push({ [k]: v });
  return out.map((o) => readSettings(p, o));
}

/** Does a point lie on one of these faces, or close behind it (m)? */
function against(q: V3, t: Tris, but: number): boolean {
  for (let i = 0; i < t.length; i += 9) {
    if (i / 9 === but) continue;
    const n = normalOf(t, i);
    const d = n[0] * (q[0] - t[i]!) + n[1] * (q[1] - t[i + 1]!) + n[2] * (q[2] - t[i + 2]!);
    if (d > 0.03 || d < -0.6) continue;
    let inside = true;
    for (let k = 0; k < 3 && inside; k++) {
      const [a, b] = [i + k * 3, i + ((k + 1) % 3) * 3];
      const [ux, uy, uz] = [t[b]! - t[a]!, t[b + 1]! - t[a + 1]!, t[b + 2]! - t[a + 2]!];
      const l = Math.hypot(ux, uy, uz) || 1;
      const s = [n[1] * uz - n[2] * uy, n[2] * ux - n[0] * uz, n[0] * uy - n[1] * ux];
      const side = (s[0]! * (q[0] - t[a]!) + s[1]! * (q[1] - t[a + 1]!) + s[2]! * (q[2] - t[a + 2]!)) / l;
      inside = side > -0.02;
    }
    if (inside) return true;
  }
  return false;
}

/** Edges of one face alone that neither stand on the ground nor run along or into another face. */
function gaps(all: Tris): string[] {
  const out: string[] = [];
  for (const e of openEdges(all)) {
    const free = [0.1, 0.5, 0.9].some((f) => {
      const q = [0, 1, 2].map((c) => e.a[c]! + (e.b[c]! - e.a[c]!) * f) as V3;
      return q[1] > 0.02 && !against(q, all, e.face);
    });
    if (free)
      out.push(
        `${e.why} at ${e.a.map((v) => v.toFixed(2)).join(',')} to ${e.b.map((v) => v.toFixed(2)).join(',')}`,
      );
  }
  return out;
}

describe('the park’s pieces', () => {
  it('are a shelf of their own: nobody meets them who doesn’t bring the park along', () => {
    expect(PARK_PIECES.size).toBeGreaterThanOrEqual(13);
    for (const [id, p] of PARK_PIECES) {
      expect(id).toMatch(/^park_[a-z]+$/);
      expect(p.name).toMatch(/^[A-Z]/);
      expect(PIECES.get(id)).toBe(p);
    }
    const used = new Set(recipes.flatMap((r) => r.pieces.map((u) => u.p)));
    expect([...PARK_PIECES.keys()].filter((id) => !used.has(id))).toEqual([]);
  });

  for (const p of PARK_PIECES.values())
    it(`${p.name}: closed and the right way out at every size`, () => {
      for (const o of settings(p)) {
        const m = new Maker();
        p.build(o, m);
        const said = JSON.stringify(o);
        const all = m.parts.flatMap((q) => q.tris);
        expect(all.length, said).toBeGreaterThan(0);
        expect(all.every(Number.isFinite), said).toBe(true);
        for (const q of m.parts) {
          expect(q.tris.length % 9).toBe(0);
          // A part closed by itself holds something, wherever it is.
          if (!openEdges(q.tris).length) expect(volume6(q.tris), `${q.name} ${said}`).toBeGreaterThan(0);
        }
        expect(gaps(all).slice(0, 3).join('; '), said).toBe('');
      }
    });
});

describe('the rides and stalls', () => {
  const made = new Map<string, BakedModel>();
  const bake = (r: Recipe): BakedModel => {
    const had = made.get(r.id);
    if (had) return had;
    const { recipe, notes } = readRecipe(JSON.parse(JSON.stringify(r)));
    expect(notes).toEqual([]);
    const m = makeDesign(recipe!, { kind: 'civic', def: r.id, design: 1 });
    made.set(r.id, m);
    return m;
  };

  it.each(recipes.map((r) => [r.name, r] as const))('%s keeps to its site and its budget', (_, r) => {
    const m = bake(r);
    const budget = SMALL.has(r.id) ? PARK_BUDGETS.small : PARK_BUDGETS.ride;
    expect(m.counts.near).toBeLessThanOrEqual(budget.near);
    expect(m.counts.far).toBeLessThanOrEqual(budget.far);
    expect(m.counts.sky).toBeLessThanOrEqual(budget.sky);
    expect([m.w % 4, m.d % 4]).toEqual([0, 0]);
    // Whatever swings may lean out over the path; nothing else does.
    expect(Math.max(m.over.front, m.over.back, m.over.side)).toBeLessThan(0.4);
    for (const t of m.turns ?? []) expect(Math.abs(t.rate * (t.swing ?? 1))).toBeLessThanOrEqual(30);
  });

  it('turn, swing and bob where they should, and stand empty when they are shut', () => {
    const turns = (id: string) => bake(recipes.find((r) => r.id === id)!).turns ?? [];
    for (const id of [
      'carousel',
      'teacups',
      'ship',
      'tower',
      'dodgems',
      'wheel',
      'haunted',
      'slide',
      'gate',
      'balloons',
    ])
      expect(turns(`park-${id}`).length, id).toBeGreaterThan(0);
    // The wheel's pots hang level, whatever carries them.
    expect(turns('park-wheel').filter((t) => t.level)).toHaveLength(8);
    for (const r of recipes) {
      const shut: Recipe = {
        ...r,
        pieces: r.pieces.map((u) => ({ ...u, o: { ...u.o, riders: false, people: 0, seller: false } })),
      };
      const { recipe } = readRecipe(shut);
      const m = new Maker(true);
      for (const u of recipe!.pieces) PIECES.get(u.p)!.build(readSettings(PIECES.get(u.p)!, u.o), m);
      expect(
        m.parts.filter((p) => p.name.startsWith('rider')).map((p) => p.name),
        r.id,
      ).toEqual([]);
    }
  });

  it('have turns the game can read back', () => {
    for (const p of PARK_PIECES.values()) {
      const m = new Maker(true);
      p.build(readSettings(p, {}), m);
      for (const part of m.parts)
        if (part.turn) expect(readTurn(part.turn), `${p.id} ${part.name}`).toEqual(part.turn);
    }
  });
});

describe('a coaster drawn along its track', () => {
  const height = (t: Track, i: number) => t.at[i * 3 + 1]!;

  it.each(READY_COASTERS.map((r) => [r.name, r] as const))(
    '%s keeps to its budget, near, far and on the skyline',
    (_, r) => {
      const { track } = readyRing(r.ring);
      const m = coasterModel(`coaster-${r.id}`, track, COASTER_LOOKS[r.id]!, r);
      const { base, track: per } = PARK_BUDGETS;
      for (const k of ['near', 'far', 'sky'] as const)
        expect(m.counts[k], k).toBeLessThanOrEqual(base[k] + per[k] * track.length);
      expect(m.h).toBeGreaterThan(
        Math.max(...Array.from({ length: track.n }, (_, i) => height(track, i))) - 0.5,
      );
      expect(m.over.front + m.over.back + m.over.side).toBe(0);
    },
  );

  it('is whole: every part closed and the right way out, whatever the track does', () => {
    const lines = (['oval', 'eight', 'bean'] as const).map((s) => ringFromLine(drawn(s), 'wild'));
    const tracks = [
      ...READY_COASTERS.map((r) => readyRing(r.ring).track),
      ...lines.flatMap((l) => (l.ring ? [l.coaster.track] : [])),
      // A bit of track that goes nowhere yet, as it is while somebody is at it.
      layTrack({
        x: 0,
        y: 1.2,
        z: 0,
        turn: 0,
        pieces: [
          { p: 'station', l: 16 },
          { p: 'lift', l: 20, up: 12 },
        ],
      }),
    ];
    expect(tracks).toHaveLength(7);
    for (const [i, track] of tracks.entries())
      for (const style of ['steel', 'wood'] as const) {
        const m = coasterParts(track, { style });
        for (const p of m.parts) {
          expect(p.tris.every(Number.isFinite)).toBe(true);
          expect(
            openEdges(p.tris).filter((e) => Math.max(e.a[1], e.b[1]) > 0.02 && e.why !== 'many faces'),
            `${i} ${style} ${p.name}`,
          ).toEqual([]);
          if (!openEdges(p.tris).length) expect(volume6(p.tris), p.name).toBeGreaterThan(0);
        }
      }
  });

  it('has no leg where a train goes by', () => {
    for (const r of READY_COASTERS) {
      const { track } = readyRing(r.ring);
      const m = coasterParts(track, COASTER_LOOKS[r.id]!);
      const legs = m.parts
        .filter((p) => p.name === 'leg' && (p.on ?? TRI_NEAR | TRI_FAR) & TRI_NEAR)
        .flatMap((p) => p.tris);
      // Every foot on the ground, against every bit of track that is low enough to run into what stands on it.
      let feet = 0;
      for (let v = 0; v < legs.length; v += 3) {
        if (legs[v + 1]! > 0.01) continue;
        feet++;
        for (let i = 0; i < track.n; i += 2) {
          if (height(track, i) > 4) continue;
          const d = Math.hypot(track.at[i * 3]! - legs[v]!, track.at[i * 3 + 2]! - legs[v + 2]!);
          // (Its own track, straight above a short leg, is what it holds up.)
          if (d < 1.2)
            expect(
              underOwn(track, legs[v]!, legs[v + 2]!),
              `${r.id} at ${legs[v]!.toFixed(1)},${legs[v + 2]!.toFixed(1)}`,
            ).toBe(true);
        }
      }
      expect(feet).toBeGreaterThan(40);
    }
  });

  /** Does all the track over this spot belong to one stretch (nothing passes below another)? */
  function underOwn(track: Track, x: number, z: number): boolean {
    const over: number[] = [];
    for (let i = 0; i < track.n; i++)
      if (Math.hypot(track.at[i * 3]! - x, track.at[i * 3 + 2]! - z) < 1.2) over.push(track.s[i]!);
    const apart = (a: number, b: number) => Math.min(Math.abs(a - b), track.length - Math.abs(a - b));
    return over.every((s) => apart(s, over[0]!) < TRACK.apart);
  }

  it('has a train of three kinds of car within its budget, and arms that reach the bar', () => {
    for (const look of ['caterpillar', 'dipper', 'noodle'] as const) {
      const t = trainShapes(look);
      for (const kind of ['front', 'middle', 'back'] as const) {
        const { near, far } = t.cars[kind];
        expect(near.at.length / 9).toBeLessThanOrEqual(PARK_BUDGETS.car.near);
        expect(far.at.length / 9).toBeLessThanOrEqual(PARK_BUDGETS.car.far);
        expect(near.lamps).toBeLessThanOrEqual(near.at.length / 3);
        expect(near.colour.length).toBe(near.at.length);
        // No longer than the room each car has, but for the front's face and the back's tail.
        const z = Array.from({ length: near.at.length / 3 }, (_, i) => near.at[i * 3 + 2]!);
        if (kind !== 'front') expect(Math.min(...z)).toBeGreaterThan(-1.36);
        if (kind !== 'back') expect(Math.max(...z)).toBeLessThan(1.36);
      }
      // Made about the shoulder, forward and down: turned by `ARMS.up` they are over the riders' heads.
      const hand = Math.min(...Array.from({ length: t.arms.at.length / 3 }, (_, i) => t.arms.at[i * 3 + 2]!));
      expect(hand).toBeLessThan(-0.4);
      expect(ARMS.y + Math.sin(ARMS.up) * -hand).toBeGreaterThan(1.5);
    }
  });
});
