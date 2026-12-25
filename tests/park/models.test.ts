import { Vector3, type SkinnedMesh } from 'three';
import { describe, expect, it } from 'vitest';
import { PARK_BUDGETS, PARK_GATE, PARK_THING, READY_COASTERS } from '../../src/data/park';
import type { BakedModel } from '../../src/models/baked';
import { TRI_FAR, TRI_NEAR } from '../../src/models/baked';
import { makeDesign } from '../../src/models/kit/design';
import { levelParts } from '../../src/models/kit/distance';
import { normalOf, openEdges, volume6, type Tris, type V3 } from '../../src/models/kit/geometry';
import { PARK_PIECES } from '../../src/models/kit/parkPieces';
import { Maker, type Param, type Piece } from '../../src/models/kit/piece';
import { PIECES } from '../../src/models/kit/pieces';
import { readRecipe, readSettings, type Recipe, type Setting } from '../../src/models/kit/recipe';
import { bestSpot, coasterModel, coasterParts } from '../../src/models/park/coaster';
import { COASTER_LOOKS } from '../../src/models/park/looks';
import { ARMS, trainShapes } from '../../src/models/park/train';
import { readTurn } from '../../src/models/turns';
import { ParkTrain, roundAt, WAIT } from '../../src/render/parkTrain';
import { readyRing, ringFromLine } from '../../src/sim/park/ring';
import { layTrack, spotAt, TRACK, TRAIN, type Track } from '../../src/sim/park/track';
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

/**
 * Two faces that run their edge the same way, one of them inside out; and edges of one face alone that neither stand on the ground nor run along or into another
 * face.
 */
function gaps(all: Tris): string[] {
  const out: string[] = [];
  for (const e of openEdges(all)) {
    const free =
      e.why === 'faces disagree' ||
      [0.1, 0.5, 0.9].some((f) => {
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

  /** The three, one from each line somebody drew, and a bit that goes nowhere yet, as while somebody is at it. */
  const tracks = [
    ...READY_COASTERS.map((r) => readyRing(r.ring).track),
    ...(['oval', 'eight', 'bean'] as const).flatMap((s) => {
      const l = ringFromLine(drawn(s), 'wild');
      return l.ring ? [l.coaster.track] : [];
    }),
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

  it('is whole: every part closed and the right way out, whatever the track does', () => {
    expect(tracks).toHaveLength(7);
    // What stands on the platform, or holds the roof up from it, has no lid there.
    const stands = new Set(['station_post', 'rider_legs']);
    for (const [i, track] of tracks.entries())
      for (const style of ['steel', 'wood'] as const)
        for (const p of coasterParts(track, { style }).parts) {
          const said = `${i} ${style} ${p.name}`;
          expect(p.tris.every(Number.isFinite), said).toBe(true);
          const open = openEdges(p.tris);
          const bad = open.filter(
            (e) => e.why === 'faces disagree' || (Math.max(e.a[1], e.b[1]) > 0.02 && !stands.has(p.name)),
          );
          expect(bad.slice(0, 2), said).toEqual([]);
          if (!open.length) expect(volume6(p.tris), said).toBeGreaterThan(0);
        }
  });

  it('has no leg, brace or gate where a train goes by', () => {
    // Close up and from a little way off: on the skyline a leg is a sliver.
    for (const [i, track] of tracks.entries())
      for (const style of ['steel', 'wood'] as const) {
        const near = new Map<string, number[]>();
        const key = (x: number, z: number) => `${Math.floor(x / 4)},${Math.floor(z / 4)}`;
        // Where the riders are, all along.
        for (let k = 0; k < track.n; k++) {
          const at = [0, 1, 2].map((c) => track.at[k * 3 + c]! + track.up[k * 3 + c]! * TRACK.body.up);
          const q = key(at[0]!, at[2]!);
          near.set(q, [...(near.get(q) ?? []), ...at]);
        }
        const legs = coasterParts(track, { style }).parts.filter(
          (p) => p.name === 'leg' && (p.on ?? TRI_NEAR) & (TRI_NEAR | TRI_FAR),
        );
        expect(legs.length).toBeGreaterThan(0);
        let closest = Infinity;
        let where = '';
        for (const { tris } of legs)
          for (let v = 0; v < tris.length; v += 9)
            for (let e = 0; e < 3; e++) {
              const [a, b] = [v + e * 3, v + ((e + 1) % 3) * 3];
              const d = [0, 1, 2].map((c) => tris[b + c]! - tris[a + c]!);
              const parts = Math.ceil(Math.hypot(...d) / 0.4);
              for (let q = 0; q <= parts; q++) {
                const [x, y, z] = d.map((l, c) => tris[a + c]! + (l * q) / (parts || 1)) as [
                  number,
                  number,
                  number,
                ];
                for (const dx of [-2, 2])
                  for (const dz of [-2, 2]) {
                    const by = near.get(key(x + dx, z + dz)) ?? [];
                    for (let k = 0; k < by.length; k += 3) {
                      const away = Math.hypot(by[k]! - x, by[k + 1]! - y, by[k + 2]! - z);
                      if (away < closest) [closest, where] = [away, `${i} ${style} at ${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)}`]; // prettier-ignore
                    }
                  }
              }
            }
        // A car is three quarters of a metre to each side, and people wave.
        expect(closest, where).toBeGreaterThan(1.2);
      }
  }, 60_000);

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
      // Whole from below too: a train is seen upside down. (Lifted, so that nothing counts as lying on the ground.)
      const up = (c: Float32Array) =>
        Array.from(c, (v, i) => Math.round((i % 3 === 1 ? v + 10 : v) * 1000) / 1000);
      expect(gaps(up(t.arms.at)), look).toEqual([]);
      for (const kind of ['front', 'middle', 'back'] as const)
        expect(gaps(up(t.cars[kind].near.at)), `${look} ${kind}`).toEqual([]);
      // Made about the shoulder, forward and down on the bar.
      const hand = Math.min(...Array.from({ length: t.arms.at.length / 3 }, (_, i) => t.arms.at[i * 3 + 2]!));
      expect(hand).toBeLessThan(-0.4);
    }
  });
});

describe('a train seen from its own front seat', () => {
  /** The highest flat faces over a spot, by colour. */
  const tops = (c: { at: Float32Array; colour: Float32Array }, x: number, z: number) => {
    const out = new Map<string, number>();
    for (let i = 0; i < c.at.length; i += 9) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = c.at.subarray(i, i + 9) as unknown as number[];
      if (Math.max(ay!, by!, cy!) - Math.min(ay!, by!, cy!) > 0.004) continue;
      const side = (px: number, pz: number, qx: number, qz: number) =>
        (qx - px) * (z - pz) - (qz - pz) * (x - px);
      const s = [side(ax!, az!, bx!, bz!), side(bx!, bz!, cx!, cz!), side(cx!, cz!, ax!, az!)];
      if (!s.every((k) => k > 1e-6) && !s.every((k) => k < -1e-6)) continue;
      const of = [...c.colour.subarray(i, i + 3)].map((k) => k.toFixed(3)).join();
      out.set(of, Math.max(out.get(of) ?? -Infinity, ay!));
    }
    return [...out.values()].sort((a, b) => b - a);
  };

  it.each(['caterpillar', 'dipper', 'noodle'] as const)(
    '%s: no two colours lie in one plane, and flicker',
    (look) => {
      for (const [kind, { near }] of Object.entries(trainShapes(look).cars))
        for (let x = -0.93; x < 1; x += 0.1)
          for (let z = -2.03; z < 2; z += 0.1) {
            const [a, b] = tops(near, x, z);
            if (a !== undefined && b !== undefined)
              expect(a - b, `${kind} at ${x.toFixed(2)}, ${z.toFixed(2)}`).toBeGreaterThan(0.012);
          }
    },
  );
});

describe('a train by the city’s clock', () => {
  const { track, ride } = readyRing(READY_COASTERS[1]!.ring);
  const all = ride.seconds + WAIT;

  it('waits in its station, goes round, and is there again when the next round begins', () => {
    expect(roundAt(ride, 0, true, false)).toEqual({ on: null, kept: false });
    expect(roundAt(ride, WAIT + 5, true, false).on).toBeCloseTo(5, 9);
    expect(roundAt(ride, all * 7 + WAIT + 5, true, false).on).toBeCloseTo(5, 6);
    expect(roundAt(ride, all * 3 + 1, true, false).on).toBeNull();
  });

  it('comes home when the power goes, stays there, and falls in with the clock again', () => {
    const goes = (from: number, open: (t: number) => boolean, to: number) => {
      const seen: (number | null)[] = [];
      let kept = false;
      for (let t = from; t < to; t += 0.5) {
        const r = roundAt(ride, t, open(t), kept);
        kept = r.kept;
        seen.push(r.on);
      }
      return seen;
    };
    // Off ten seconds into its round, on again ten seconds into the next but one.
    const seen = goes(0, (t) => t < WAIT + 10 || t > all * 2 + WAIT + 10, all * 4);
    const at = (t: number) => seen[Math.round(t / 0.5)];
    expect(at(WAIT + 20)).not.toBeNull();
    for (let t = all + 1; t < all * 3; t += 5) expect(at(t), `${t}`).toBeNull();
    expect(at(Math.ceil(all * 3 + WAIT + 5))).toBeGreaterThan(3);
  });

  it('has hands on the bar on the flat, and in the air over the riders’ heads going down', () => {
    const best = bestSpot(track, ride);
    const train = new ParkTrain(track, ride, 'dipper');
    const mesh = train.group.children[0] as SkinnedMesh;
    const index = mesh.geometry.getAttribute('skinIndex');
    /** How high over its own car's rails everything of a bone goes, and how far forward. */
    const reach = (s: number, bone: number) => {
      train.update(s);
      mesh.skeleton.update();
      const car = train.bones[bone % TRAIN.cars]!.matrixWorld.clone().invert();
      const p = new Vector3();
      let [high, ahead] = [0, 0];
      for (let i = 0; i < index.count; i++) {
        if (index.getX(i) !== bone) continue;
        mesh.getVertexPosition(i, p).applyMatrix4(car);
        high = Math.max(high, p.y);
        ahead = Math.max(ahead, -p.z);
      }
      return { high, ahead };
    };
    const station = track.plan.pieces.findIndex((q) => q.p === 'station');
    const flat = track.s[track.piece.indexOf(station)]! + 8;
    const row = TRAIN.cars + 2;
    // A rider's hair ends 1.8 m over the rails.
    expect(reach(flat, row).high).toBeLessThan(1.4);
    expect(reach(flat, row).ahead).toBeGreaterThan(0.25);
    expect(reach(best, row).high).toBeGreaterThan(2.1);
    // Nobody waves into the eyes of whoever looks out of the front seat.
    train.seated = true;
    expect(reach(best, TRAIN.cars).high).toBeLessThan(ARMS.y + 0.1);
    expect(reach(best, row).high).toBeGreaterThan(2.1);
  });

  it('has every car on the rails, the front one ahead, and each rider’s arms at their shoulders', () => {
    const train = new ParkTrain(track, ride, 'dipper');
    train.run(WAIT + 20, true, 0);
    const at = train.at(20);
    // One drawing for all of it, and one for its lamps.
    expect(train.group.children.length).toBeLessThanOrEqual(2);
    expect(train.bones).toHaveLength(TRAIN.cars * 2);
    const off = train.bones.map((bone) => {
      const p = new Vector3().setFromMatrixPosition(bone.matrixWorld);
      expect(p.distanceTo(new Vector3(...spotAt(track, at).at))).toBeLessThan(TRAIN.cars * TRAIN.gap);
      return Math.min(
        ...Array.from({ length: track.n }, (_, k) =>
          Math.hypot(p.x - track.at[k * 3]!, p.y - track.at[k * 3 + 1]!, p.z - track.at[k * 3 + 2]!),
        ),
      );
    });
    for (const [i, d] of off.entries()) {
      expect(d).toBeLessThan(i < TRAIN.cars ? 0.4 : 1.4);
      if (i >= TRAIN.cars) expect(d).toBeGreaterThan(0.8);
    }
    const [eye, look, up] = [new Vector3(), new Vector3(), new Vector3()];
    train.front(at, eye, look, up);
    // Whoever sits in front looks along the track, over it and not under it.
    const nose = spotAt(track, at + ((TRAIN.cars - 1) / 2) * TRAIN.gap);
    expect(
      look
        .clone()
        .sub(eye)
        .normalize()
        .dot(new Vector3(...nose.way)),
    ).toBeGreaterThan(0.7);
    expect(
      eye
        .clone()
        .sub(new Vector3(...nose.at))
        .dot(up),
    ).toBeGreaterThan(1.2);
    train.dispose();
  });
});

describe('what the sim knows of the toys', () => {
  it('their sites are theirs, and none is higher than a coaster over it has been told', () => {
    const wrong: string[] = [];
    for (const r of recipes) {
      const id = r.id.replace('park-', '');
      const info = id === 'gate' ? PARK_GATE : PARK_THING.get(id)!;
      let top = 0;
      for (const p of levelParts(r))
        for (let i = 1; i < p.tris.length; i += 3) top = Math.max(top, p.tris[i]!);
      if (top > info.top || top < info.top - 2.5)
        wrong.push(`${id} is ${top.toFixed(1)} m high, not ${info.top}`);
      expect([r.w, r.d], id).toEqual([info.w, info.d]);
    }
    expect(wrong).toEqual([]);
  });
});
