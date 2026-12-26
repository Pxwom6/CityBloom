/**
 * The zone brush's front rows (phase 6 end): lots grow only from the row of cells against the kerb, so a
 * stroke painted beside a street rather than on it (as a finger paints on a phone) zoned the rows behind
 * and left paint that never grew. The zone tool now paints the cells between such a stroke and the kerb
 * (`kerbLines`, `ZoneTool.paint`); the sim's own rules are unchanged.
 */
import { describe, expect, it } from 'vitest';
import type { Game } from '../src/game';
import type { Command } from '../src/sim/commands';
import type { Sim } from '../src/sim/sim';
import type { ToolPointer } from '../src/tools/tool';
import { ZoneTool, kerbLines } from '../src/tools/zoneTool';
import { ROWS, ZONE_C, ZONE_R } from '../src/data/zones';
import { roadHalfWidth } from '../src/data/roads';
import type { Vec2 } from '../src/sim/geom';
import { connectPoint, countBuildings, newSim, placeAlong, road } from './helpers';
import { TICKS_PER_MONTH } from '../src/sim/time';

const HW = roadHalfWidth('street');

/** The zone tool in a stand-in for the game, painting on a real sim. */
function brushOn(sim: Sim, zone: 'R' | 'C' | 'I' | 'none', radius = 24) {
  const sent: Command[] = [];
  const quiet = () => undefined;
  const game = {
    world: { net: sim.net, netState: sim.state.net },
    renderer: { ghost: { showBrush: quiet }, zones: { setGridVisible: quiet, group: {} } },
    overlay: {},
    audio: null,
    net: null,
    setHint: quiet,
    toast: quiet,
    notify: quiet,
    dispatch: (cmd: Command) => {
      sent.push(cmd);
      return Promise.resolve(sim.dispatch(cmd));
    },
  };
  const tool = new ZoneTool(game as unknown as Game);
  tool.zone = zone;
  tool.radius = radius;
  const at = (p: Vec2) => ({ button: 0, ground: p, clientX: 0, clientY: 0, type: 'mouse' }) as ToolPointer;
  /** Drag from one spot to another, a pointer event every 3 m. */
  const drag = (a: Vec2, b: Vec2) => {
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 3));
    tool.pointerDown(at(a));
    for (let i = 1; i <= n; i++)
      tool.pointerMove(at({ x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n }));
    tool.pointerUp(at(b));
  };
  return { drag, sent };
}

/** How many cells of each row have a zone, in the block on one side of a road (the one nearer to `towards`). */
function rows(sim: Sim, seg: number, towards: Vec2, zone: number): number[] {
  const s = sim.state.net.segments.get(seg)!;
  const near = [s.left, s.right]
    .filter((id): id is number => !!id)
    .map((id) => sim.state.net.blocks.get(id)!)
    .sort((a, b) => {
      const d = (id: number) => {
        const c = sim.net.cellCenter(id, 0);
        return Math.hypot(c.x - towards.x, c.z - towards.z);
      };
      return d(a.id) - d(b.id);
    })[0]!;
  const out = Array.from({ length: ROWS }, () => 0);
  near.zone.forEach((z, i) => z === zone && out[i % ROWS]!++);
  return out;
}

/** Two streets `gap` metres apart, side by side off one avenue. */
function twoStreets(gap: number) {
  const sim = newSim();
  const c = connectPoint(sim);
  road(sim, [c, { x: c.x + 480, z: c.z }], 'avenue');
  const x0 = c.x + 200;
  const segs = [x0, x0 + gap].map(
    (x) =>
      road(sim, [
        { x, z: c.z },
        { x, z: c.z - 200 },
      ]).created![0]!,
  ) as [number, number];
  return { sim, c, x0, segs };
}

describe('kerbLines', () => {
  const lines = (sim: Sim, p: Vec2[], radius: number, done = new Set<number>()) =>
    kerbLines(sim.net, p, radius, 'R', done);

  it('gives the cells between the kerb and the rows a stroke reaches, and gives them once a stroke', () => {
    const { sim, c, x0, segs } = twoStreets(300);
    // 35 m from the street with a 24 m brush: rows 1 to 3 of it, not the front one.
    const at = [
      { x: x0 + 35, z: c.z - 80 },
      { x: x0 + 35, z: c.z - 120 },
    ];
    const done = new Set<number>();
    const out = lines(sim, at, 24, done);
    expect(out).toHaveLength(1);
    // (The round ends of the stroke reach less far, and want the second row as well.)
    for (const p of out[0]!)
      if (p.z < c.z - 80 && p.z > c.z - 120) expect(p.x).toBeCloseTo(x0 + HW + 4);
      else expect(p.x).toBeLessThan(x0 + HW + 13);
    expect(done.size).toBeGreaterThan(4);
    expect(lines(sim, at, 24, done)).toEqual([]);
    expect(segs[0]).toBeGreaterThan(0);
  });

  it('gives nothing for a brush that reaches the front row itself, or doesn’t reach the road’s rows at all', () => {
    const { sim, c, x0 } = twoStreets(300);
    expect(lines(sim, [{ x: x0 + 12, z: c.z - 100 }], 24)).toEqual([]);
    expect(lines(sim, [{ x: x0 + HW + 28 + 24 + 1, z: c.z - 100 }], 24)).toEqual([]);
  });
});

describe('the zone brush', () => {
  it('down the middle of a block zones both its streets to the kerb, whichever is a little nearer', () => {
    for (const [gap, off] of [
      [70, 1],
      [76, 1],
      [76, -1],
      [96, 1],
    ] as const) {
      const { sim, c, x0, segs } = twoStreets(gap);
      const x = x0 + gap / 2 + off;
      brushOn(sim, 'R').drag({ x, z: c.z - 60 }, { x, z: c.z - 160 });
      for (const seg of segs) {
        const n = rows(sim, seg, { x, z: c.z }, ZONE_R);
        // Wherever its back rows are green, so are the two in front of them, which homes need.
        expect(
          Math.min(n[0]!, n[1]!),
          `${gap} m apart, ${off} off the middle: ${n.join(' ')}`,
        ).toBeGreaterThan(11);
        expect(n[0]).toBeGreaterThanOrEqual(Math.max(...n));
      }
    }
  });

  it('beside one street zones it to the kerb however far off its rows are reached from', () => {
    for (const d of [35, 40, 44, 48, 52, 56]) {
      const { sim, c, x0, segs } = twoStreets(300);
      brushOn(sim, 'R').drag({ x: x0 + d, z: c.z - 60 }, { x: x0 + d, z: c.z - 160 });
      const n = rows(sim, segs[0], { x: x0 + d, z: c.z }, ZONE_R);
      expect(Math.min(...n), `${d} m off: ${n.join(' ')}`).toBeGreaterThan(11);
    }
  });

  it('along one street zones nothing by the kerb of the next, which it only just reaches the back of', () => {
    const { sim, c, x0, segs } = twoStreets(76);
    brushOn(sim, 'R').drag({ x: x0 + 20, z: c.z - 60 }, { x: x0 + 20, z: c.z - 160 });
    const n = rows(sim, segs[1], { x: x0 + 20, z: c.z }, ZONE_R);
    expect(n.slice(0, 2)).toEqual([0, 0]);
    expect(n[3]).toBeGreaterThan(0);
  });

  it('leaves shops zoned along the kerb as they are, with homes painted behind them', () => {
    const { sim, c, x0, segs } = twoStreets(300);
    brushOn(sim, 'C', 8).drag({ x: x0 + HW + 4, z: c.z - 50 }, { x: x0 + HW + 4, z: c.z - 170 });
    const side = { x: x0 + 30, z: c.z };
    const shops = rows(sim, segs[0], side, ZONE_C);
    expect(shops[0]).toBeGreaterThan(12);
    brushOn(sim, 'R', 8).drag({ x: x0 + HW + 26, z: c.z - 60 }, { x: x0 + HW + 26, z: c.z - 160 });
    expect(rows(sim, segs[0], side, ZONE_C)[0]).toBe(shops[0]);
    expect(rows(sim, segs[0], side, ZONE_R)[2]).toBeGreaterThan(10);
  });

  it('and Dezone clears what its ring goes over: the lots in front may be kept, only shallower', () => {
    const { sim, c, x0, segs } = twoStreets(300);
    const side = { x: x0 + 30, z: c.z };
    brushOn(sim, 'R').drag({ x: x0 + 20, z: c.z - 60 }, { x: x0 + 20, z: c.z - 160 });
    const was = rows(sim, segs[0], side, ZONE_R);
    brushOn(sim, 'none', 8).drag({ x: x0 + HW + 26, z: c.z - 40 }, { x: x0 + HW + 26, z: c.z - 180 });
    const n = rows(sim, segs[0], side, ZONE_R);
    expect(n.slice(0, 2)).toEqual(was.slice(0, 2));
    expect(n.slice(2)).toEqual([0, 0]);
  });

  it('but a stroke of Dezone takes back what the same stroke zoned, and leaves shops by the kerb', () => {
    const { sim, c, x0, segs } = twoStreets(300);
    const x = x0 + 35;
    const count = (zone: number) => rows(sim, segs[0], { x, z: c.z }, zone);
    const over = (zone: 'R' | 'C' | 'none') =>
      brushOn(sim, zone).drag({ x, z: c.z - 60 }, { x, z: c.z - 160 });
    over('R');
    expect(Math.min(...count(ZONE_R))).toBeGreaterThan(11);
    // One row of homes was left by the kerb, on which the smallest home doesn't fit. (At the round ends of the stroke
    // two are, on which it does.)
    over('none');
    expect(count(ZONE_R)[0]).toBeLessThan(3);
    expect(count(ZONE_R)[1]).toBe(count(ZONE_R)[0]);
    // A corner shop fits on it.
    over('C');
    const shops = count(ZONE_C)[0]!;
    expect(shops).toBeGreaterThan(11);
    over('none');
    expect(count(ZONE_C)[0]).toBeGreaterThan(shops - 4);
  });
});

describe('a stroke painted beside a street (seed phone, the phase 6 playthrough’s town)', () => {
  function town() {
    const sim = newSim({ seed: 'phone' });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 200_000 });
    const c = connectPoint(sim);
    const r = road(sim, [c, { x: c.x + 116, z: c.z }, { x: c.x + 230, z: c.z }]);
    const seg = r.created![0]!;
    // Power and water at the street's far end, south (the homes go north).
    const south = road(sim, [
      { x: c.x + 230, z: c.z },
      { x: c.x + 230, z: c.z + 200 },
    ]).created![0]!;
    placeAlong(sim, 'coal', south);
    placeAlong(sim, 'pump', south);
    placeAlong(sim, 'septic', south);
    return { sim, c, seg };
  }
  const stroke = (c: Vec2): Vec2[] => [
    { x: c.x + 16, z: c.z - 35 },
    { x: c.x + 216, z: c.z - 35 },
  ];
  const frontRowZoned = (sim: ReturnType<typeof newSim>, seg: number) => {
    const s = sim.state.net.segments.get(seg)!;
    let n = 0;
    for (const id of [s.left, s.right]) {
      const b = id ? sim.state.net.blocks.get(id) : undefined;
      if (b) for (let col = 0; col < b.cols; col++) if (b.zone[col * ROWS]) n++;
    }
    return n;
  };

  it('grows nothing from the brush alone: the row against the kerb stays unzoned', () => {
    const { sim, c, seg } = town();
    sim.dispatch({ type: 'zone', zone: 'R', area: { kind: 'brush', points: stroke(c), radius: 24 } });
    expect(frontRowZoned(sim, seg)).toBe(0);
    sim.advance(TICKS_PER_MONTH * 3);
    expect(countBuildings(sim, (b) => b.zone === 1)).toBe(0);
  });

  it('grows homes with the zone tool, which paints the front row in front of the stroke', () => {
    const { sim, c, seg } = town();
    const [a, b] = stroke(c) as [Vec2, Vec2];
    brushOn(sim, 'R').drag(a, b);
    expect(frontRowZoned(sim, seg)).toBeGreaterThan(10);
    sim.advance(TICKS_PER_MONTH * 3);
    expect(countBuildings(sim, (b) => b.zone === 1)).toBeGreaterThan(5);
  });
});
