import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadRecipes } from '../scripts/kit/recipes';
import { loadWar, makeWarDesign, readWarSkylines } from '../scripts/kit/war';
import { shownTurns } from '../scripts/lib/turnShow';
import { bakeModel, TRI_NEAR, type BakedModel } from '../src/models/bake';
import type { Turn } from '../src/models/baked';
import { inspectModel } from '../src/models/check';
import { decodeModels, encodeModels } from '../src/models/codec';
import { makeDesign } from '../src/models/kit/design';
import { Maker } from '../src/models/kit/piece';
import { PIECES } from '../src/models/kit/pieces';
import { readSettings } from '../src/models/kit/recipe';
import { ROLES } from '../src/models/roles';
import { targetOf } from '../src/models/spec';
import { DEEPEST, FASTEST, putTurn, readTurn, turned, type PartTurn } from '../src/models/turns';
import { readBudgets } from '../scripts/lib/modelPipeline';
import { buildHandModel } from '../src/render/assets/handmade';
import { PALETTES } from '../src/render/assets/models';
import { Arrays, appendModel } from '../src/render/modelMerge';
import { TurnTable, WINDS, angleOf, breeze, type Standing } from '../src/render/turning';
import { SPEED_TICKS_PER_SECOND } from '../src/sim/time';

/**
 * What turns on the buildings: said on the kit's pieces, carried through files, the bake and a building's copies, and
 * turned by a clock. (`TurnTable.carry` is the shader's own sum: e2e/turning.spec.ts holds the shader to it.)
 */

const TAU = Math.PI * 2;
type P3 = [number, number, number];
const cross = (a: P3, b: P3): P3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sum = (l: number[]) => l.reduce((s, v) => s + v, 0);
const ALL = { power: true, wind: true };
const here = (o: Partial<Standing> = {}): Standing => ({ x: 0, y: 0, z: 0, yaw: 0, seed: 1, ...o });

/** Every piece's parts that turn, at its usual settings. */
const moving = [...PIECES.values()].flatMap((p) => {
  const m = new Maker();
  p.build(readSettings(p, {}), m);
  return m.parts.filter((q) => q.turn).map((q) => ({ piece: p.id, part: q }));
});

const design = async (id: string): Promise<BakedModel> => {
  const [r] = await loadRecipes([id]);
  const t = targetOf(id)!;
  return makeDesign(r!, { kind: t.kind, def: t.def, design: t.design });
};

describe('the pieces that turn', () => {
  it('are the wheels, sails, hands and flags of the kit', () => {
    const ids = new Set(moving.map((m) => m.piece));
    for (const id of [
      'util_pinwheel',
      'sails',
      'util_bucket_wheel',
      'civ_wheel',
      'again_carousel',
      'clock',
      'civ_clock',
      'tech_wind_tunnel',
      'tech_gyroscope',
      'move_pump_donkey',
      'move_headframe',
      'war_ear',
      'war_key',
      'war_top',
      'again_lava_lamp',
      'civ_flag',
      'move_windsock',
    ])
      // prettier-ignore
      expect(ids, id).toContain(id);
  });

  it('say so in numbers a file can carry: a true axle through or by the part, no faster than a wheel looks right', () => {
    for (const { piece, part } of moving) {
      const t = part.turn!;
      expect(readTurn(JSON.parse(JSON.stringify(t))), piece).toEqual(t);
      expect(Math.abs(t.rate)).toBeLessThanOrEqual(FASTEST);
      let deep = 0;
      for (let k: PartTurn | undefined = t; k; k = k.on) deep++;
      expect(deep).toBeLessThanOrEqual(DEEPEST);
      if (t.level) expect(t.on, piece).toBeTruthy();
      // (What bobs swings from a point far off.)
      if (t.swing && Math.hypot(...t.at) > 200) continue;
      let near = Infinity;
      for (let i = 0; i < part.tris.length; i += 3)
        near = Math.min(near, Math.hypot(...[0, 1, 2].map((k) => part.tris[i + k]! - t.at[k]!)));
      expect(near, `${piece} ${part.name}`).toBeLessThan(16);
    }
  });

  it('hands go clockwise for whoever stands before them, and tell the time', () => {
    const table = new TurnTable();
    for (const { piece, part } of moving.filter((m) => m.part.turn!.by === 'hour')) {
      const t = part.turn!;
      for (const flip of [false, true]) {
        const placed = { x: 3, y: 1, z: -2, yaw: 0.9, flip };
        const { on: _on, ...alone } = t;
        const row = table.take([alone], here(placed), ALL);
        const way = table.row(row).axis;
        // The tip: the point of the hand furthest from its axle.
        const at = putTurn(t, { at: [3, 1, -2], angle: 0.9, c: Math.cos(0.9), s: Math.sin(0.9), flip }).at;
        let tip: P3 = [0, 0, 0];
        let far = 0;
        for (let i = 0; i < part.tris.length; i += 3) {
          const [x, y, z] = [part.tris[i]! * (flip ? -1 : 1), part.tris[i + 1]!, part.tris[i + 2]!];
          const p: P3 = [x * Math.cos(0.9) + z * Math.sin(0.9) + 3, y + 1, z * Math.cos(0.9) - x * Math.sin(0.9) - 2]; // prettier-ignore
          const d = Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]);
          if (d > far) [tip, far] = [p, d];
        }
        /** Where it points: turns clockwise from twelve, for one the face looks at. */
        const says = (hour: number): number => {
          table.time.now.hour = hour;
          const p = table.carry(row, tip, [0, 1, 0]).p.map((v, k) => v - at[k]!);
          // (Right, for one standing before it: up × the way it looks.)
          const right = [way[2], 0, -way[0]];
          const l = Math.hypot(right[0]!, right[2]!) || 1;
          const u = (p[0]! * right[0]! + p[2]! * right[2]!) / l;
          return (((Math.atan2(u, p[1]!) / TAU) % 1) + 1) % 1;
        };
        // A face that lies flat has no twelve to a passer-by.
        if (Math.abs(way[1]) > 0.7) continue;
        const each = Math.abs(t.rate) > 0.5 ? 1 : 12;
        for (const hour of [3, 6.25, 10.5]) {
          const off = Math.abs(says(hour) - ((hour / each) % 1));
          expect(Math.min(off, 1 - off), `${piece} ${part.name} at ${hour}`).toBeLessThan(0.035);
        }
      }
    }
  });
});

/** Every design's recipe made, city and war: only those with something that turns. */
const everything = async (): Promise<BakedModel[]> => {
  const [sky, war] = [readWarSkylines(), await loadWar()];
  const city = await loadRecipes();
  return [
    ...city.map((r) => {
      const t = targetOf(r.id)!;
      return makeDesign(r, { kind: t.kind, def: t.def, design: t.design });
    }),
    ...war.map((r) => makeWarDesign(r, sky)),
  ].filter((m) => m.turns?.length);
};

describe('on every building', () => {
  it('what goes round shows that it does, turns about its own middle, and no faster than its size allows', async () => {
    const all = await everything();
    expect(all.length).toBeGreaterThanOrEqual(82);
    let wheels = 0;
    for (const m of all)
      // (Hands and flags show where they point, and a head that looks into the wind has no pace; what only nods is seen to.)
      for (const s of shownTurns(
        m,
        (t) => (t.by === 'power' || t.by === 'wind') && Math.abs(t.swing ?? 9) > 3,
      )) {
        const { by, rate } = s.turn;
        const what = `${m.id} ${s.index} ${by}`;
        expect(s.speed, what).toBeLessThan(5);
        wheels++;
        expect(s.speed, what).toBeGreaterThan(0.4);
        expect(Math.abs(rate), what).toBeGreaterThan(0);
        // A tenth of it, and a square metre, looks different part of the way round; and not the same again too soon.
        expect(s.most, what).toBeGreaterThan(0.1);
        expect(s.most * s.area, what).toBeGreaterThan(1);
        expect(s.again, what).toBeGreaterThan(0.12);
        // (Cabins and buckets hang a little under their pins.)
        expect(s.off, what).toBeLessThan(m.turns!.some((t) => t.level) ? 0.06 : 0.01);
      }
    expect(wheels).toBeGreaterThan(18);
  }, 120_000);

  it('goes the way it would: pushed by the wind, or drawing it in, teeth first, cloth last', async () => {
    /** Over a turn's own faces (area, the way each looks, and its middle from the axle). */
    const faces = (m: BakedModel, by: string) => {
      const i = m.turns!.findIndex((t) => t.by === by);
      const turn = m.turns![i]!;
      const out: { area: number; n: P3; p: P3; role: number }[] = [];
      m.triTurn!.forEach((k, f) => {
        if (k !== i + 1 || !(m.triFlags[f]! & TRI_NEAR)) return;
        const [a, b, c] = [0, 1, 2].map((v) =>
          [0, 1, 2].map((x) => m.positions[m.index[f * 3 + v]! * 3 + x]! - turn.at[x]!),
        ) as [P3, P3, P3];
        const [u, w] = [b.map((v, x) => v - a[x]!), c.map((v, x) => v - a[x]!)] as [P3, P3];
        const n = cross(u, w);
        const area = Math.hypot(...n) / 2;
        out.push({ area, n: n.map((v) => v / (2 * area)) as P3, p: a.map((v, x) => (v + b[x]! + c[x]!) / 3) as P3, role: m.triRole[f]! }); // prettier-ignore
      });
      return { turn, faces: out };
    };
    /** How a point of it moves (turned by a radian). */
    const goes = (t: Turn, p: P3): P3 => cross(t.axis.map((v) => v * Math.sign(t.rate)) as P3, p);

    // The pinwheel: the wind blows from before it (to +z) on what looks at it, and that pushes it on.
    const wind = faces(await design('wind'), 'wind');
    let push = 0;
    for (const f of wind.faces) if (f.n[2] < 0) push -= f.area * -f.n[2] * dot(f.n, goes(wind.turn, f.p));
    expect(push).toBeGreaterThan(10);
    // The wind tunnel's fan: the leading side of each blade pushes the air behind it.
    const fan = faces(await design('I221-2'), 'power');
    let drawn = 0;
    for (const f of fan.faces) drawn += f.area * Math.max(0, dot(f.n, goes(fan.turn, f.p))) * f.n[2];
    expect(drawn).toBeGreaterThan(10);
    // The saw: the steep side of a tooth looks the way it goes, a long slope behind it. So of its edge, the
    // little that leads leads squarely.
    const saw = faces(await design('I103-5'), 'power');
    const edge = saw.faces
      .filter((f) => Math.abs(f.n[2]) < 0.1)
      .map((f) => {
        const v = goes(saw.turn, f.p);
        return { area: f.area, on: dot(f.n, v) / Math.hypot(...v) };
      });
    const mean = (l: typeof edge) =>
      l.reduce((s, f) => s + f.on * f.area, 0) / l.reduce((s, f) => s + f.area, 0);
    expect(mean(edge.filter((f) => f.on > 0))).toBeGreaterThan(-mean(edge.filter((f) => f.on < 0)) + 0.2);
    // The mill's sails: the pole goes first, the cloth follows.
    const mill = faces(await design('R003'), 'wind');
    const cloth = mill.faces.filter((f) => ROLES[f.role] === 'trim');
    const pole = mill.faces.filter((f) => ROLES[f.role] === 'wood');
    const middle = (l: typeof cloth) => {
      // (How far each lies ahead of the nearest pole's line: the poles stand at the quarters, turned a little.)
      const at = l.map((f) => Math.atan2(f.p[1], f.p[0]) * 4);
      return Math.atan2(sum(at.map((a, i) => Math.sin(a) * l[i]!.area)), sum(at.map((a, i) => Math.cos(a) * l[i]!.area))) / 4; // prettier-ignore
    };
    const ahead = middle(cloth) - middle(pole);
    const off = ahead - (Math.PI / 2) * Math.round(ahead / (Math.PI / 2));
    expect(Math.sign(off)).toBe(-Math.sign(mill.turn.rate * mill.turn.axis[2]));
    // For whoever stands before it (looking to +z), against the clock.
    expect(Math.sign(mill.turn.rate * mill.turn.axis[2])).toBe(-1);
  });
});

describe('into the wind', () => {
  it('a row of turbines and mills looks one way, however each stands, and flags fly from it', async () => {
    const table = new TurnTable();
    const [wind, mill] = [await design('wind'), await design('R003')];
    for (const way of [0, 1.3, -2.2]) {
      table.time.now.way = way;
      for (const [k, m] of [wind, mill, wind, mill, wind].entries())
        for (const flip of [false, true]) {
          const yaw = k * 1.3;
          const base = table.take(m.turns!, here({ x: k * 20, yaw, flip, seed: k + 1 }), ALL);
          const head = m.turns!.findIndex((t) => t.by === 'vane' && t.rate === 0);
          const sails = m.turns!.findIndex((t) => t.by === 'wind');
          expect(m.turns![sails]!.on).toBe(head + 1);
          // Its front is made looking to −z, and stands turned as its building is.
          const f = flip ? -1 : 1;
          const made: P3 = [0 * f * Math.cos(yaw) - Math.sin(yaw), 0, -Math.cos(yaw)];
          const { n } = table.carry(base + head, [0, 0, 0], made);
          expect(n[0]! * Math.cos(way) + n[2]! * Math.sin(way), `${m.id} ${k} ${flip}`).toBeCloseTo(-1, 4);
          // The sails go with it: carried, they still turn about the line the wind blows along.
          const axle = table.carry(base + head, [0, 0, 0], table.row(base + sails).axis).n;
          expect(Math.abs(axle[0]! * Math.cos(way) + axle[2]! * Math.sin(way))).toBeCloseTo(1, 4);
        }
    }
  });

  it('comes round slowly when the wind changes, by the shorter way, and holds while the game is paused', () => {
    const t = new TurnTable();
    let tick = 0;
    const run = (s: number, way: number, o: { still?: boolean; paused?: boolean; wind?: number } = {}) => {
      const seen: number[] = [];
      for (let i = 0; i < s * 30; i++) {
        t.time.frame(
          (tick += o.paused ? 0 : SPEED_TICKS_PER_SECOND[1] / 30),
          1 / 30,
          o.wind ?? 1,
          way,
          o.still,
        );
        seen.push(t.time.now.way);
      }
      return seen;
    };
    // As the page opens it is there already.
    expect(run(0.1, 3)[0]).toBe(3);
    const round = run(40, -3);
    round.forEach((v, i) => {
      const step = v - (round[i - 1] ?? 3);
      expect(step).toBeGreaterThanOrEqual(-1e-9);
      expect(step).toBeLessThan(0.0045);
    });
    // Over π, not back through nought: a sixth of a turn, not five.
    expect(round.at(-1)).toBeCloseTo(TAU - 3, 2);
    expect(run(5, 0, { paused: true }).at(-1)).toBe(round.at(-1));
    expect(run(5, 0, { still: true }).at(-1)).toBe(round.at(-1));

    // A gust is felt over a few seconds, not in one picture; and with no wind the sails come to a stand.
    const pace = (s: number, wind: number) => {
      const was = t.time.now.wind;
      run(s, 0, { wind });
      return ((t.time.now.wind - was) * 60) / s;
    };
    expect(pace(1, 1)).toBeCloseTo(1, 1);
    expect(pace(0.1, 1.7)).toBeLessThan(1.05);
    run(15, 0, { wind: 1.7 });
    expect(pace(1, 1.7)).toBeCloseTo(1.7, 1);
    run(30, 0, { wind: 0 });
    expect(pace(1, 0)).toBeLessThan(0.001);
  });
});

describe('turns from a file', () => {
  const ok = { at: [1, 2, 3], axis: [0, 1, 0], by: 'power', rate: 3 };
  it('are read, or not at all', () => {
    expect(readTurn(ok)).toEqual(ok);
    for (const bad of [
      null,
      7,
      'x',
      { ...ok, at: [1, 2] },
      { ...ok, at: [NaN, 0, 0] },
      { ...ok, at: [1e9, 0, 0] },
      { ...ok, axis: [0, 0, 0] },
      { ...ok, axis: [0, 3, 0] },
      { ...ok, by: 'steam' },
      { ...ok, rate: FASTEST * 2 },
      { ...ok, rate: Infinity },
      { ...ok, swing: 1e6 },
      { ...ok, swing: 10, rate: 20 },
      { ...ok, rest: 'late' },
      { ...ok, on: { ...ok, rate: null } },
      { ...ok, on: { ...ok, on: { ...ok, on: ok } } },
    ])
      expect(readTurn(bad), JSON.stringify(bad)).toBeUndefined();
    // Nothing else comes along.
    expect(readTurn({ ...ok, extra: 'x', level: 'yes' })).toEqual(ok);
  });
});

describe('a building that turns', () => {
  it('is the same from its recipe, from its file and out of the packed one', async () => {
    for (const id of ['wind', 'wheel', 'I223-3', 'clocktower', 'R003']) {
      const m = await design(id);
      expect(m.turns?.length, id).toBeGreaterThan(0);
      expect([...m.triTurn!].some((t) => t > 0)).toBe(true);
      expect(Math.max(...m.triTurn!)).toBeLessThanOrEqual(m.turns!.length);
      m.turns!.forEach((t, i) => t.on && expect(t.on).toBeLessThanOrEqual(i));
      const path = `assets/models/next/${id}.glb`;
      const { report, file } = inspectModel(readFileSync(path), `${id}.glb`, readBudgets());
      const [packed] = decodeModels(encodeModels([bakeModel(file!, report)]));
      // (Near by: the file has no versions for afar, the recipe makes them.)
      const near = (b: BakedModel) =>
        [...b.triTurn!].flatMap((t, k) => (b.triFlags[k]! & TRI_NEAR ? [b.turns![t - 1] ?? null] : []));
      expect(near(packed!)).toEqual(near(m));
      const [again] = decodeModels(encodeModels([m]));
      expect(again!.turns).toEqual(m.turns);
      expect([...again!.triTurn!]).toEqual([...m.triTurn!]);
    }
  });

  it('goes on turning on the skyline if it is big or tells the time, and not for a flag', async () => {
    const o = { seed: 0, lit: 0.5, mirror: true, base: PALETTES.grass };
    const sky = async (id: string): Promise<Set<string>> => {
      const m = await design(id);
      const look = buildHandModel(m, { ...o, W: m.w, D: m.d }).sky!;
      return new Set([...(look.turning ?? [])].flatMap((t) => (t ? [m.turns![t - 1]!.by] : [])));
    };
    expect(await sky('wheel')).toEqual(new Set(['power']));
    expect(await sky('wind')).toEqual(new Set(['wind']));
    expect(await sky('clocktower')).toEqual(new Set(['hour']));
    expect(await sky('works')).toEqual(new Set());
    expect(await sky('I103-5')).toEqual(new Set());
    // (What only sways counts by how far it sways: a blob in a lava lamp, a pump's beam.)
    expect(await sky('C203-4')).toEqual(new Set());
    expect(await sky('oilwell')).toEqual(new Set());
  });

  it('gives each of its copies rows of its own, near and far', async () => {
    const m = await design('R003');
    const look = buildHandModel(m, { W: m.w, D: m.d, seed: 0, lit: 0.5, mirror: true, base: PALETTES.grass });
    expect(look.turns!.length).toBe(m.turns!.length);
    for (const part of [look, look.far!]) {
      const t = part.turning!;
      expect(t.length).toBe(part.pos.length / 9);
      expect([...t].some((v) => v > 0)).toBe(true);
    }
    // Into a block: the row where a window's frame would be, and nowhere without rows.
    const rows = (row0: number) => {
      const out = new Arrays(false);
      appendModel(out, look, 0, 0, 0, 0, false, undefined, 1, -9, row0);
      const seen = new Set<number>();
      const pane = out.geometry().getAttribute('pane').array;
      for (let i = 0; i < out.n; i++) if (!pane[i * 2] && !pane[i * 2 + 1]) seen.add(out.row(i));
      return { seen, turns: out.turns };
    };
    expect(rows(0)).toEqual({ seen: new Set([0]), turns: false });
    const there = rows(40);
    expect(there.turns).toBe(true);
    expect(Math.min(...[...there.seen].filter((v) => v > 0))).toBe(40);
    expect(Math.max(...there.seen)).toBe(39 + look.turns!.length);
  });
});

describe('the clocks', () => {
  const second = SPEED_TICKS_PER_SECOND[1]!;
  /** Runs a table for some seconds at a speed (ticks a second). */
  const run = (
    t: TurnTable,
    s: number,
    ticks: number,
    o: { from?: number; still?: boolean; wind?: number } = {},
  ) => {
    let tick = o.from ?? 0;
    t.time.frame(tick, 0, o.wind ?? 1, 0, o.still);
    for (let i = 0; i < s * 60; i++) t.time.frame((tick += ticks / 60), 1 / 60, o.wind ?? 1, 0, o.still);
    return { ...t.time.now };
  };

  it('stand still while the game is paused, and go little faster in one hurried along', () => {
    expect(run(new TurnTable(), 10, 0)).toMatchObject({ power: 0, wind: 0 });
    const usual = run(new TurnTable(), 10, second).power;
    expect(usual * 60).toBeCloseTo(10, 3);
    const quick = run(new TurnTable(), 10, SPEED_TICKS_PER_SECOND[3]!).power;
    expect(quick / usual).toBeGreaterThan(1);
    expect(quick / usual).toBeLessThan(1.5);
    // A city that jumps on (a skipped night, a friend's catching up) doesn't spin its wheels.
    const t = new TurnTable();
    t.time.frame(0, 0, 1, 0);
    t.time.frame(100_000, 1 / 60, 1, 0);
    expect(t.time.now.power * 60).toBeLessThan(0.05);
  });

  it('stand still for a player who wants less movement, but the time is still told, by the hour', () => {
    const now = run(new TurnTable(), 20, second, { still: true, from: 500 });
    expect(now).toMatchObject({ power: 0, wind: 0 });
    expect(now.hour % 1).toBe(0);
    expect(now.hour).toBeGreaterThan(0);
  });

  it('go by the wind: hardest in a storm, not at all in thick fog', () => {
    for (let tick = 0; tick < 5000; tick += 37) {
      expect(breeze('storm', 1, tick)).toBeGreaterThan(breeze('clear', 0, tick));
      expect(breeze('fog', 1, tick)).toBe(0);
      expect(breeze('storm', 1, tick)).toBeLessThan(2.4);
    }
    expect(run(new TurnTable(), 10, second, { wind: 0 }).wind).toBe(0);
  });
});

describe('the table of what turns', () => {
  const wheel = { at: [0, 10, 0] as P3, axis: [0, 0, 1] as P3, by: 'power' as const, rate: 2 };
  const sails = { ...wheel, by: 'wind' as const, rate: 6 };
  const tip: P3 = [4, 10, 0];
  const at = (t: TurnTable, row: number, o: Partial<{ power: number; wind: number; way: number }>) => {
    Object.assign(t.time.now, o);
    return t.carry(row, tip, [0, 1, 0]).p;
  };

  it('turns as `turned` does, whichever way round its building stands', () => {
    const t = new TurnTable();
    for (const yaw of [0, Math.PI / 2, 2.1])
      for (const flip of [false, true]) {
        const s = here({ x: 40, y: 3, z: -9, yaw, flip });
        const row = t.take([wheel], s, ALL);
        const place = ([x, y, z]: P3): P3 => {
          const f = flip ? -x : x;
          return [
            f * Math.cos(yaw) + z * Math.sin(yaw) + 40,
            y + 3,
            -f * Math.sin(yaw) + z * Math.cos(yaw) - 9,
          ];
        };
        for (const power of [0, 0.2, 7.77]) {
          t.time.now.power = power;
          // As it goes round before it is put anywhere, mirrored and all: what a mirror would show.
          const r = t.row(row);
          const angle = angleOf(r, t.time.now) * (flip ? -1 : 1);
          const want = place(turned(tip, wheel.at, wheel.axis, angle));
          t.carry(row, place(tip), [0, 1, 0]).p.forEach((v, k) => expect(v).toBeCloseTo(want[k]!, 3));
        }
      }
  });

  it('no two copies go in step, but the parts of one machine do', () => {
    const t = new TurnTable();
    const rows = [1, 2, 3, 4].map((seed) =>
      t.take([wheel, { ...wheel, at: [0, 5, 0] }], here({ seed }), ALL),
    );
    const angles = rows.map((r) => angleOf(t.row(r), { ...t.time.now, power: 1.3 }) % TAU);
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < i; j++) expect(Math.abs(angles[i]! - angles[j]!)).toBeGreaterThan(0.02);
      expect(t.row(rows[i]! + 1).beat).toBe(t.row(rows[i]!).beat);
      expect(t.row(rows[i]! + 1).rate).toBe(t.row(rows[i]!).rate);
    }
  });

  it('a cabin on a wheel is carried round and stays level', () => {
    const t = new TurnTable();
    const cabin = { ...wheel, at: [4, 10, 0] as P3, on: 1, level: true as const };
    for (const swing of [undefined, 0.6]) {
      const carrier = { ...wheel, ...(swing ? { swing } : {}) };
      const row = t.take([carrier, { ...cabin, ...(swing ? { swing } : {}) }], here(), ALL);
      const seen = new Set<string>();
      for (const power of [0, 0.1, 0.33, 5.5]) {
        t.time.now.power = power;
        const top = t.carry(row + 1, [4, 11, 0], [0, 1, 0]);
        const floor = t.carry(row + 1, [4, 9, 0], [0, 1, 0]);
        expect(top.n[1]).toBeCloseTo(1, 4);
        expect(top.p[0]! - floor.p[0]!).toBeCloseTo(0, 4);
        expect(top.p[1]! - floor.p[1]!).toBeCloseTo(2, 4);
        expect(Math.hypot(top.p[0]!, top.p[1]! - 11)).toBeCloseTo(4, 3);
        seen.add(top.p.map((v) => v.toFixed(2)).join());
      }
      expect(seen.size).toBeGreaterThan(2);
    }
  });

  /** Lets a table's clocks run for `s` seconds at `fps`, and says how far round a row is after each picture. */
  const film = (
    t: TurnTable,
    row: number,
    s: number,
    o: { fps?: number; wind?: number; hours?: number } = {},
  ) => {
    const fps = o.fps ?? 60;
    const seen: number[] = [];
    for (let i = 0; i < s * fps; i++) {
      clock.at += SPEED_TICKS_PER_SECOND[1] / fps;
      t.time.frame(clock.at, 1 / fps, o.wind ?? 1, 0, false, clock.hour + ((clock.at / 60) % 24));
      t.tell();
      seen.push(angleOf(t.row(row), t.time.now));
    }
    return seen;
  };
  const clock = { at: 0, hour: 0 };
  /** What it turned from one picture to the next (radians, the shorter way). */
  const steps = (a: number[]) => a.slice(1).map((v, i) => v - a[i]! - TAU * Math.round((v - a[i]!) / TAU));

  it('winds down to a stand and up again, never with a jerk, and stands exactly where it stopped', () => {
    for (const from of [0, 59.95]) {
      const t = new TurnTable();
      const row = t.take([wheel, sails], here(), ALL);
      t.time.now.power = t.time.now.wind = from;
      const whole = steps(film(t, row, 1));
      const pace = whole[0]!;
      expect(pace).toBeGreaterThan(0.002);
      t.run(row, { power: false, wind: true });
      const down = steps(film(t, row, WINDS * 60 + 0.2));
      // Slower at every picture, by no more than a little, and none of it backwards.
      down.forEach((v, i) => {
        expect(v).toBeLessThanOrEqual((down[i - 1] ?? pace) + 1e-5);
        expect(v).toBeGreaterThanOrEqual(-1e-6);
        expect((down[i - 1] ?? pace) - v).toBeLessThan(pace / 100);
      });
      const [at] = film(t, row, 1 / 60);
      expect(t.row(row).rate).toBe(0);
      // Long after, the sails beside it going on, it stands where it stood.
      film(t, row, 60, { fps: 5 }).forEach((v) => expect(Math.cos(v - at!)).toBeCloseTo(1, 9));
      expect(steps(film(t, row + 1, 0.2))[0]).toBeGreaterThan(0.005);
      t.run(row, ALL);
      const up = steps([at!, ...film(t, row, WINDS * 60 + 0.5)]);
      up.forEach((v, i) => {
        expect(v - (up[i - 1] ?? 0)).toBeLessThan(pace / 100);
        expect(v).toBeGreaterThanOrEqual((up[i - 1] ?? 0) - 1e-5);
      });
      expect(up.at(-1)).toBeCloseTo(pace, 4);
      expect(t.row(row).since).toBe(0);
    }
  });

  it('keeps its place when its clock starts again', () => {
    const t = new TurnTable();
    const row = t.take([wheel], here(), ALL);
    at(t, row, { power: 0 }).forEach((v, k) => expect(v).toBeCloseTo(at(t, row, { power: 60 })[k]!, 2));
  });

  it('turned back half way, goes on from the pace it has', () => {
    const t = new TurnTable();
    const row = t.take([wheel], here(), ALL);
    const [pace] = steps(film(t, row, 0.1));
    let last = film(t, row, 0.1).at(-1)!;
    let was = pace!;
    // On and off as a flickering supply would have it: on, off, on, off…
    for (let k = 0; k < 9; k++) {
      t.run(row, k % 2 ? ALL : { power: false, wind: true });
      for (const v of steps([last, ...film(t, row, 0.7 + 0.9 * (k % 4))])) {
        expect(Math.abs(v - was)).toBeLessThan(pace! / 60);
        expect(v).toBeGreaterThan(-1e-6);
        was = v;
      }
      last = angleOf(t.row(row), t.time.now);
    }
  });

  it('writes its rows as it stops and once it has, and not in between', () => {
    const t = new TurnTable();
    const rows = [1, 2, 3].map((seed) => t.take([wheel], here({ seed }), ALL));
    const version = () => t.uniforms.uTurns.value.version;
    film(t, rows[0]!, 5);
    let was = version();
    film(t, rows[0]!, 5);
    expect(version()).toBe(was);
    for (const r of rows) t.run(r, { power: false, wind: false });
    // (Three rows, but the GPU is sent the table once a picture at most.)
    was = version();
    film(t, rows[0]!, WINDS * 60 - 1);
    expect(version()).toBe(was);
    film(t, rows[0]!, 2);
    expect(version()).toBeGreaterThan(was);
    was = version();
    film(t, rows[0]!, 20);
    // Told again what it knows: nothing.
    for (const r of rows) t.run(r, { power: false, wind: false });
    expect(version()).toBe(was);
  });

  it('a wheel’s cabins stay level and on it while it stops; a pendulum comes to rest hanging down', () => {
    const t = new TurnTable();
    const cabin = { ...wheel, at: [4, 10, 0] as P3, on: 1, level: true as const };
    const row = t.take([wheel, cabin], here(), ALL);
    film(t, row, 3);
    for (const on of [{ power: false, wind: false }, ALL]) {
      t.run(row, on);
      for (let i = 0; i < 20; i++) {
        film(t, row, 0.4);
        const top = t.carry(row + 1, [4, 11, 0], [0, 1, 0]);
        const [hub] = [t.carry(row, [4, 10, 0], [0, 1, 0]).p];
        expect(top.n[1]).toBeCloseTo(1, 4);
        expect(top.p[1]! - hub[1]!).toBeCloseTo(1, 3);
        expect(top.p[0]! - hub[0]!).toBeCloseTo(0, 3);
      }
    }
    const pendulum = { ...wheel, rate: 8, swing: 0.1 };
    for (const seed of [1, 2, 3, 4, 5]) {
      const p = t.take([pendulum], here({ seed }), ALL);
      film(t, p, 1.37 * seed);
      t.run(p, { power: false, wind: false });
      film(t, p, WINDS * 60 + 5);
      expect(t.row(p).rate).toBe(0);
      expect(angleOf(t.row(p), t.time.now)).toBeCloseTo(0, 3);
    }
  });

  it('a clock stops where it is; its hands go round to the time once it goes again', () => {
    const t = new TurnTable();
    const minute = { ...wheel, by: 'hour' as const, rate: 1, rest: 0 };
    const row = t.take([minute], here(), ALL);
    film(t, row, 1);
    t.run(row, { power: false, wind: true });
    const [at] = film(t, row, 1 / 60);
    // Two hours and a quarter without power (at eight minutes a second).
    film(t, row, 17, { fps: 10 }).forEach((v) => expect(Math.cos(v - at!)).toBeCloseTo(1, 6));
    t.run(row, ALL);
    const back = steps([at!, ...film(t, row, 6)]);
    back.forEach((v) => expect(Math.abs(v)).toBeLessThan(0.06));
    expect(t.row(row)).toMatchObject({ since: 0, beat: 0 });
    const right = -TAU * (t.time.now.hour % 1);
    expect(Math.cos(angleOf(t.row(row), t.time.now) - right)).toBeCloseTo(1, 6);
  });

  it('drawn again while it stops (greyed, charred), a wheel goes on from where it was', () => {
    const t = new TurnTable();
    const turns = [wheel, sails];
    const row = t.take(turns, here(), ALL);
    film(t, row, 4);
    t.run(row, { power: false, wind: false });
    film(t, row, 2);
    const again = t.take(turns, here(), { power: false, wind: false }, row);
    expect(again).not.toBe(row);
    for (let i = 0; i < 8; i++) {
      for (const k of [0, 1])
        expect(angleOf(t.row(again + k), t.time.now)).toBeCloseTo(angleOf(t.row(row + k), t.time.now), 9);
      film(t, row, 1);
    }
    expect(t.row(again).rate).toBe(0);
    // One that was running until its house was left winds down in the new rows, not at once.
    const b = t.take(turns, here({ seed: 5 }), ALL);
    film(t, b, 1);
    const left = t.take(turns, here({ seed: 5 }), { power: false, wind: false }, b);
    expect(Math.abs(steps(film(t, left, 0.2))[0]!)).toBeGreaterThan(0.001);
    // … and a building the page has only just heard of stands from the first.
    const still = t.take(turns, here({ seed: 6 }), { power: false, wind: false });
    expect(t.row(still)).toMatchObject({ rate: 0, since: 0 });
  });

  it('leaves nothing to be seen of a wheel somebody else draws, and takes it back where they left it', () => {
    const t = new TurnTable();
    const cabin = { ...wheel, at: [4, 10, 0] as P3, on: 1, level: true as const };
    const row = t.take([wheel, cabin], here({ x: 7, yaw: 0.4 }), ALL);
    film(t, row, 3);
    const stood = t.angles(row);
    expect(stood[0]! % TAU).toBeCloseTo(angleOf(t.row(row), t.time.now) % TAU, 9);
    t.away(row);
    // Every corner of it is in one place: a face of no size at all.
    const [hub] = t.row(row).at;
    for (const p of [
      [4, 10, 0],
      [0, 3, 1],
      [9, 2, -4],
    ] as P3[])
      // prettier-ignore
      for (const k of [0, 1]) {
        const q = t.carry(row + k, p, [0, 1, 0]).p;
        t.row(row + k).at.forEach((v, i) => expect(q[i]).toBeCloseTo(v, 5));
      }
    expect(hub).toBeCloseTo(7, 5);
    // Stopped and started meanwhile, or drawn again, it is as it was.
    film(t, row, 2);
    t.run(row, { power: false, wind: true });
    t.run(row, ALL);
    expect(t.stats().winding).toBe(0);
    const again = t.take([wheel, cabin], here({ x: 7, yaw: 0.4 }), ALL, row);
    expect(t.row(again).rate).not.toBe(0);
    // Back again: from a third of the way round, with its cabin level, slowly at first and then at its pace.
    t.back(row, [TAU / 3, 0]);
    expect(angleOf(t.row(row), t.time.now)).toBeCloseTo(TAU / 3, 5);
    expect(Math.cos(angleOf(t.row(row + 1), t.time.now) + TAU / 3)).toBeCloseTo(1, 9);
    const way = steps(film(t, row, 10));
    expect(way[0]).toBeGreaterThan(0);
    expect(way[0]!).toBeLessThan(way.at(-1)! / 20);
    expect(way.at(-1)!).toBeCloseTo((TAU * t.row(row).rate) / 60 / 60, 5);
    // Twice is once: one that isn't away stays as it is.
    const goes = t.row(row);
    t.back(row, [1, 0]);
    expect(t.row(row)).toEqual(goes);
  });

  it('a flag flies down the wind, whatever way its house stands', () => {
    const t = new TurnTable();
    // A flag that points to +x when it is made, on a pole at the middle.
    const flag = {
      at: [0, 0, 0] as P3,
      axis: [0, 1, 0] as P3,
      by: 'vane' as const,
      rate: 9,
      swing: 0,
      rest: 0,
    };
    for (const yaw of [0, 1, 4])
      for (const flip of [false, true])
        for (const way of [0, 1.2, -2]) {
          const row = t.take([flag], here({ yaw, flip }), { power: false, wind: false });
          t.time.now.way = way;
          const x = flip ? -1 : 1;
          // (`swing: 0` would be a spin: it stands, so its angle is the wind's alone at the start of the clock.)
          t.time.now.wind = 0;
          const r = t.row(row);
          const { p } = t.carry(row, [x * Math.cos(yaw), 0, -x * Math.sin(yaw)], [0, 1, 0]);
          const off = Math.atan2(p[2]!, p[0]!) + TAU * r.beat - way;
          expect(Math.cos(off)).toBeCloseTo(1, 4);
        }
  });

  it('keeps a building’s rows until nothing is drawn with them, then gives them to another', () => {
    const t = new TurnTable();
    const a = t.take([wheel, sails], here(), ALL);
    t.hold(a);
    t.drop(a);
    expect(t.take([wheel, sails], here(), ALL)).not.toBe(a);
    t.drop(a);
    expect(t.take([wheel, sails], here(), ALL)).toBe(a);
    // A great many: the table grows, and what was in it stays.
    const was = t.row(a);
    for (let i = 0; i < 3000; i++) t.take([wheel], here({ x: i }), ALL);
    expect(t.row(a)).toEqual(was);
    expect(t.stats().rows).toBe(3004);
    expect(t.stats().bytes).toBeLessThan(400_000);
    // Past what sixteen bits can say, the rest stand still.
    for (let i = 0; i < 70_000; i++) t.take([wheel], here(), ALL);
    expect(t.take([wheel], here(), ALL)).toBe(0);
    expect(t.stats().rows).toBeLessThanOrEqual(65535);
  });
});
