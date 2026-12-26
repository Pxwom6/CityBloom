import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ROOM_LIMITS } from '../relay/room';
import { Presses } from '../src/client/presses';
import type { Game } from '../src/game';
import { checkCommand } from '../src/sim/commandCheck';
import type { Command } from '../src/sim/commands';
import { Sim } from '../src/sim/sim';
import { mapFromGenerator } from '../src/sim/terrain/customMap';
import { BRUSH_HOLD_MS, ToolManager, type ToolId } from '../src/tools/manager';
import { STROKE_MOST } from '../src/tools/strokes';
import type { ToolHint, ToolQuestion } from '../src/tools/tool';
import { connectPoint, newSim, road } from './helpers';
import { sandyRun } from './lockstep/waterSection';

/**
 * The brushes (zones, districts, the ground, the beach, the map editor's) through the real tools and their manager, by
 * mouse and by fingers, in a stand-in for the page and the game with the real sim behind them.
 */

type Listener = (e: unknown) => void;
const onWindow = new Map<string, Listener[]>();
const saved = (globalThis as { window?: unknown }).window;
beforeAll(() => {
  (globalThis as { window?: unknown }).window = {
    addEventListener: (type: string, on: Listener) => onWindow.set(type, [...(onWindow.get(type) ?? []), on]),
  };
});
afterAll(() => {
  (globalThis as { window?: unknown }).window = saved;
});
beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

/** A page with a city in it: a screen pixel is a metre of ground. */
function page(sim: Sim, shared = false) {
  onWindow.clear();
  const onCanvas = new Map<string, Listener[]>();
  const canvas = {
    addEventListener: (type: string, on: Listener) => onCanvas.set(type, [...(onCanvas.get(type) ?? []), on]),
  };
  const quiet: object = new Proxy({}, { get: () => () => undefined });
  const seen = { sent: [] as Command[], toasts: [] as string[], hint: null as ToolHint | null };
  let districtsVersion = 0;
  const g = {
    presses: new Presses(() => performance.now()),
    net: shared ? {} : null,
    screen: null,
    photo: null,
    panel: null as string | null,
    pointerType: 'mouse',
    question: null as ToolQuestion | null,
    challengeDef: null as object | null,
    districts: { selected: 0, painting: 0 },
    names: { generatedNeighbourhood: () => 'Brookside' },
    editor: { changed() {} },
    renderer: {
      canvas,
      ghost: quiet,
      zones: { setGridVisible() {}, group: { visible: true } },
      life: { water: { showBrush() {} } },
      terrain: { uniforms: { uGridOn: { value: 0 } }, limitStrong: false },
      controller: {
        screenToGround: (x: number, y: number) => ({ x, z: y }),
        groundToScreen: (x: number, z: number) => ({ x, y: z }),
        current: { x: 0, z: 0, distance: 500, yaw: 0, tilt: 0 },
        leftDragPans: true,
        isDragging: false,
        endDrag() {},
      },
    },
    world: {
      net: sim.net,
      netState: sim.state.net,
      highway: sim.state.highway,
      terrainVersion: 0,
      buildings: sim.state.buildings,
      civics: sim.state.civics,
      // (No sand is laid under what stands there.)
      ...{ bldHash: sim.bldHash, civHash: sim.civHash },
      heightAt: (x: number, z: number) => sim.terrain.heightAt(x, z),
      get districts() {
        return sim.state.districts;
      },
      get districtsVersion() {
        return districtsVersion;
      },
      get beach() {
        return sim.state.beach;
      },
    },
    overlay: { active: null },
    client: { preview: (cmd: Command) => Promise.resolve(sim.preview(cmd)) },
    /** (Alone, as in the game, what is done is on show at once.) */
    act: (cmd: Command) => g.dispatch(cmd),
    dispatch: (cmd: Command) => {
      seen.sent.push(cmd);
      districtsVersion++;
      return Promise.resolve(sim.dispatch(cmd));
    },
    audio: null,
    notify() {},
    drawNow() {},
    setHint: (h: ToolHint | null) => void (seen.hint = h),
    pointerAt() {},
    toast: (t: string) => void seen.toasts.push(t),
    select() {},
    openPanel() {},
    closePanel() {},
    oneSheet: () => false,
    openPopup() {},
    tutorial: { check() {} },
    ask: (q: ToolQuestion) => void (g.question = q),
    answer(yes: boolean) {
      const q = g.question;
      g.question = null;
      if (q) (yes ? q.onYes : q.onNo)();
    },
    tools: null as unknown as ToolManager,
  };
  const tools = new ToolManager(g as unknown as Game);
  g.tools = tools;
  /** `ui`: on the interface, not on the map. */
  const fire = (
    type: string,
    x: number,
    y: number,
    {
      id = 1,
      pointer = 'touch',
      button = 0,
      ui = false,
    }: { id?: number; pointer?: string; button?: number; ui?: boolean } = {},
  ) => {
    const e = {
      type,
      target: ui ? { closest: () => ({}) } : canvas,
      clientX: x,
      clientY: y,
      button: type === 'pointermove' ? -1 : button,
      buttons: type === 'pointerup' ? 0 : 1,
      isPrimary: id === 1,
      pointerId: id,
      pointerType: pointer,
      timeStamp: performance.now(),
    };
    for (const on of onWindow.get(type) ?? []) on(e);
    if (!ui) for (const on of onCanvas.get(type) ?? []) on(e);
  };
  const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);
  /** One pointer along a line, an event every `every` ms at `speed` metres a second. */
  const drag = async (from: [number, number], to: [number, number], pointer = 'mouse', speed = 100) => {
    const every = 16;
    fire('pointerdown', ...from, { pointer });
    await wait(every);
    const n = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / ((speed * every) / 1000));
    for (let i = 1; i <= n; i++) {
      fire('pointermove', from[0] + ((to[0] - from[0]) * i) / n, from[1] + ((to[1] - from[1]) * i) / n, {
        pointer,
      });
      await wait(every);
    }
    fire('pointerup', ...to, { pointer });
    await wait(every);
  };
  /** Two fingers put down one after the other and drawn apart, by which the map is zoomed. */
  const pinch = async (x: number, y: number, second = 40) => {
    fire('pointerdown', x, y);
    await wait(second);
    fire('pointerdown', x + 120, y, { id: 2 });
    for (let i = 1; i <= 20; i++) {
      await wait(30);
      fire('pointermove', x - i * 4, y);
      fire('pointermove', x + 120 + i * 4, y, { id: 2 });
    }
    fire('pointerup', x + 200, y, { id: 2 });
    fire('pointerup', x - 80, y);
    await wait(30);
  };
  const use = (id: ToolId) => tools.use(id);
  return { g, tools, use, seen, fire, wait, drag, pinch };
}

/** The map editor, on a map of the player's own. */
const editor = () => Sim.create({ editor: true }, mapFromGenerator('brush', 'river', 'Brush'));

const zoned = (sim: Sim) => {
  let n = 0;
  for (const b of sim.state.net.blocks.values()) for (const z of b.zone) if (z) n++;
  return n;
};
const painted = (sim: Sim) => sim.state.districtCells.filter((d) => d).length;

/** A street running east from the highway, for the zone brush. */
function street() {
  const sim = newSim();
  const c = connectPoint(sim);
  road(sim, [c, { x: c.x + 40, z: c.z }]);
  for (const k of [0, 1, 2, 3]) {
    if (k)
      road(sim, [
        { x: c.x + 40, z: c.z + (k - 1) * 80 },
        { x: c.x + 40, z: c.z + k * 80 },
      ]);
    road(sim, [
      { x: c.x + 40, z: c.z + k * 80 },
      { x: c.x + 420, z: c.z + k * 80 },
    ]);
  }
  return { sim, x: c.x + 60, z: c.z };
}

describe('two fingers with a brush in hand', () => {
  it('move the map and paint nothing: no zone, no district', async () => {
    const { sim, x, z } = street();
    const p = page(sim);
    p.use('zone');
    await p.pinch(x + 100, z + 14);
    // However long the first finger rested before the second came down.
    await p.pinch(x + 100, z + 14, 900);
    expect(p.seen.sent).toEqual([]);
    p.use('district');
    await p.pinch(x + 100, z + 14);
    expect(p.seen.sent).toEqual([]);
    expect(sim.state.districts.size).toBe(0);
  });

  it('while one finger paints as it is drawn, and a tap is a dab', async () => {
    const { sim, x, z } = street();
    const p = page(sim);
    p.use('zone');
    p.fire('pointerdown', x + 100, z + 14);
    await p.wait(30);
    p.fire('pointerup', x + 101, z + 14);
    await p.wait(30);
    const dab = zoned(sim);
    expect(dab).toBeGreaterThan(5);
    await p.drag([x + 100, z + 14], [x + 200, z + 14], 'touch');
    expect(zoned(sim)).toBeGreaterThan(dab * 2);
    p.use('district');
    p.fire('pointerdown', x + 100, z + 14);
    await p.wait(30);
    p.fire('pointerup', x + 101, z + 14);
    await p.wait(30);
    expect([...sim.state.districts.values()].map((d) => d.name)).toEqual(['Brookside']);
    expect(painted(sim)).toBeGreaterThan(10);
  });

  it('and with the finger off the screen, nothing is left beside where it was', async () => {
    const { sim, x, z } = street();
    const p = page(sim);
    for (const brush of ['zone', 'district'] as const) {
      p.use(brush);
      p.fire('pointerdown', x + 100, z + 14);
      p.fire('pointermove', x + 140, z + 14);
      expect(p.seen.hint?.text, brush).toMatch(/brush/);
      p.fire('pointerup', x + 140, z + 14);
      expect(p.seen.hint, brush).toBeNull();
      await p.wait(30);
    }
    // (A mouse is still there, and so is its brush.)
    await p.drag([x + 100, z + 14], [x + 200, z + 14], 'mouse');
    expect(p.seen.hint?.text).toMatch(/brush/);
  });

  it('in the map editor raise no hill, and leave the highway’s way in where it is', async () => {
    const sim = editor();
    const p = page(sim);
    p.use('map');
    const h = sim.terrain.heightAt(1000, 1000);
    await p.pinch(1000, 1000);
    expect(p.seen.sent).toEqual([]);
    // One finger held still keeps working the ground, and stops when it lifts.
    p.fire('pointerdown', 1000, 1000);
    await p.wait(BRUSH_HOLD_MS + 600);
    p.fire('pointerup', 1000, 1000);
    expect(sim.terrain.heightAt(1000, 1000)).toBeGreaterThan(h);
    const n = p.seen.sent.length;
    expect(n).toBeGreaterThan(2);
    await p.wait(1000);
    expect(p.seen.sent).toHaveLength(n);
    p.tools.map.setMode('highway');
    await p.pinch(300, 700);
    await p.pinch(300, 700, 900);
    expect(p.seen.sent).toHaveLength(n);
    // A tap, or a click, puts it down where it comes up.
    p.fire('pointerdown', 300, 700);
    await p.wait(30);
    p.fire('pointerup', 300, 700);
    expect(p.seen.sent.slice(n)).toEqual([{ type: 'setMapEntry', entry: 'highway', z: 700 }]);
  });
});

describe('two fingers with the road tool in hand', () => {
  it('lay no tram track on the street the first came down on; one finger lays it', async () => {
    const { sim, x, z } = street();
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    const p = page(sim);
    p.use('road');
    p.tools.road.setMode('tram');
    await p.pinch(x + 100, z);
    await p.pinch(x + 100, z, 900);
    expect(p.seen.sent).toEqual([]);
    p.fire('pointerdown', x + 100, z);
    await p.wait(30);
    p.fire('pointerup', x + 101, z);
    await p.wait(30);
    expect(p.seen.sent).toMatchObject([{ type: 'setTram', on: true }]);
    // Along the street and round the corner.
    await p.drag([x + 100, z + 80], [x - 20, z + 80], 'touch');
    expect(p.seen.sent.length).toBeGreaterThan(1);
  });

  it('leave its question up, to look closer before the answer; a tap elsewhere is a no', async () => {
    const { sim, x, z } = street();
    const p = page(sim);
    p.use('road');
    await p.drag([x + 200, z + 240], [x + 200, z + 320], 'touch');
    expect(p.g.question?.text).toMatch(/^This road costs \$/);
    const q = p.g.question!;
    await p.pinch(x + 100, z + 300);
    await p.pinch(x + 100, z + 300, 900);
    expect(p.g.question).toBe(q);
    p.g.answer(true);
    await p.wait(30);
    expect(p.seen.sent).toMatchObject([{ type: 'buildRoad' }]);
    p.use('road');
    await p.drag([x + 300, z + 240], [x + 300, z + 320], 'touch');
    expect(p.g.question).not.toBeNull();
    p.fire('pointerdown', x + 100, z + 300);
    await p.wait(30);
    p.fire('pointerup', x + 100, z + 300);
    expect(p.g.question).toBeNull();
    expect(p.seen.sent).toHaveLength(1);
  });

  it('nor lose the price of a stroke of the terrain tool', async () => {
    const { sim, x, z } = street();
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 50_000_000 });
    const p = page(sim);
    p.use('terrain');
    await p.drag([x + 300, z + 500], [x + 400, z + 500], 'touch');
    const q = p.g.question;
    expect(q?.text).toMatch(/^Raise: this stroke costs \$/);
    await p.pinch(x + 300, z + 600);
    expect(p.g.question).toBe(q);
  });
});

describe('a thumb resting on the tools', () => {
  const thumb = { id: 1, ui: true };
  const other = { id: 2 };

  it('leaves the map to the other hand: it paints, and goes on when the thumb lifts', async () => {
    const { sim, x, z } = street();
    const p = page(sim);
    p.use('zone');
    p.fire('pointerdown', 20, 20, thumb);
    p.fire('pointerdown', x + 100, z + 14, other);
    for (let i = 1; i <= 10; i++) {
      await p.wait(16);
      p.fire('pointermove', x + 100 + i * 10, z + 14, other);
      if (i === 5) p.fire('pointerup', 20, 20, thumb);
    }
    const half = zoned(sim);
    expect(half).toBeGreaterThan(20);
    for (let i = 11; i <= 20; i++) {
      await p.wait(16);
      p.fire('pointermove', x + 100 + i * 10, z + 14, other);
    }
    p.fire('pointerup', x + 300, z + 14, other);
    await p.wait(30);
    expect(zoned(sim)).toBeGreaterThan(half * 1.5);
    // It has lifted: nothing more is painted.
    const n = p.seen.sent.length;
    p.fire('pointermove', x + 380, z + 14, other);
    await p.wait(300);
    expect(p.seen.sent).toHaveLength(n);
  });

  it('two fingers of the other hand are a pinch all the same', async () => {
    const { sim, x, z } = street();
    const p = page(sim);
    p.use('zone');
    p.fire('pointerdown', 20, 20, thumb);
    p.fire('pointerdown', x + 100, z + 14, other);
    await p.wait(40);
    p.fire('pointerdown', x + 200, z + 14, { id: 3 });
    for (let i = 1; i <= 5; i++) {
      await p.wait(30);
      p.fire('pointermove', x + 100 - i * 8, z + 14, other);
      p.fire('pointermove', x + 200 + i * 8, z + 14, { id: 3 });
    }
    p.fire('pointerup', x + 60, z + 14, other);
    p.fire('pointerup', 20, 20, thumb);
    p.fire('pointerup', x + 240, z + 14, { id: 3 });
    await p.wait(300);
    expect(p.seen.sent).toEqual([]);
    // And the next finger alone paints.
    await p.drag([x + 100, z + 14], [x + 200, z + 14], 'touch');
    expect(zoned(sim)).toBeGreaterThan(20);
  });

  it('a tap of the other hand is a tap: a road is begun, and ended', async () => {
    const { sim, x, z } = street();
    const p = page(sim);
    p.use('road');
    for (const [at, to] of [
      [x + 200, z + 240],
      [x + 200, z + 320],
    ] as const) {
      p.fire('pointerdown', 20, 20, thumb);
      p.fire('pointerdown', at, to, other);
      await p.wait(30);
      p.fire('pointerup', at, to, other);
      p.fire('pointerup', 20, 20, thumb);
      await p.wait(600);
    }
    expect(p.g.question?.text).toMatch(/^This road costs \$/);
  });
});

describe('a press the system takes over', () => {
  it('ends the work: the ground doesn’t go on rising, or being paid for', async () => {
    const sim = editor();
    const p = page(sim);
    p.use('map');
    p.fire('pointerdown', 1000, 1000);
    await p.wait(700);
    expect(p.seen.sent.length).toBeGreaterThan(1);
    p.fire('pointercancel', 1000, 1000);
    const n = p.seen.sent.length;
    await p.wait(3000);
    expect(p.seen.sent).toHaveLength(n);
    // A pen with the terrain tool, in a city.
    const { sim: city, x, z } = street();
    const q = page(city);
    q.use('terrain');
    q.fire('pointerdown', x + 500, z + 500, { pointer: 'pen' });
    await q.wait(700);
    expect(q.seen.sent.length).toBeGreaterThan(1);
    q.fire('pointercancel', x + 500, z + 500, { pointer: 'pen' });
    const spent = q.seen.sent.length;
    await q.wait(3000);
    expect(q.seen.sent).toHaveLength(spent);
  });
});

describe('a finger’s stroke with the terrain tool', () => {
  it('is short enough for the city to take, however long it was drawn', async () => {
    const { sim, x, z } = street();
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 50_000_000 });
    const p = page(sim);
    p.use('terrain');
    p.tools.terrain.radius = 32;
    p.fire('pointerdown', x + 300, z + 500);
    for (let i = 1; i <= 150; i++) {
      p.fire('pointermove', x + 300 + (i % 2 ? 60 : 0), z + 500 + i * 2);
      await p.wait(16);
    }
    p.fire('pointerup', x + 300, z + 800);
    await p.wait(30);
    // (It said "Invalid brush" and dug nothing.)
    expect(p.seen.toasts).toEqual([]);
    expect(p.g.question?.text).toMatch(/^Raise: this stroke costs \$/);
    p.g.question!.onYes();
    const cmd = p.seen.sent[0] as Extract<Command, { type: 'terraform' }>;
    expect(cmd.points.length).toBeLessThanOrEqual(STROKE_MOST);
    expect(checkCommand(cmd)).not.toHaveProperty('problem');
  });
});

describe('a district that has gone', () => {
  it('undone, the brush starts a new one with the next stroke, as its hint says', async () => {
    const { sim, x, z } = street();
    const p = page(sim);
    p.use('district');
    await p.drag([x, z + 40], [x + 100, z + 40]);
    expect(sim.state.districts.size).toBe(1);
    const cells = painted(sim);
    p.g.dispatch({ type: 'undo' });
    p.g.dispatch({ type: 'undo' });
    expect(sim.state.districts.size).toBe(0);
    await p.drag([x, z + 40], [x + 100, z + 40]);
    expect(sim.state.districts.size).toBe(1);
    // All of it: what was drawn while the city was making it as well.
    expect(painted(sim)).toBe(cells);
    // The same district, a stroke later.
    await p.drag([x, z + 200], [x + 100, z + 200]);
    expect(sim.state.districts.size).toBe(1);
    expect(painted(sim)).toBeGreaterThan(cells);
  });

  it('a stroke the city won’t have says why, once', async () => {
    const { sim, x, z } = street();
    const p = page(sim);
    p.use('district');
    await p.drag([x, z + 40], [x + 100, z + 40]);
    p.seen.toasts.length = 0;
    const real = p.g.dispatch;
    p.g.dispatch = (cmd: Command) =>
      cmd.type === 'paintDistrict'
        ? Promise.resolve({ ok: false, reason: 'Ada doesn’t let you do that' })
        : real(cmd);
    await p.drag([x, z + 200], [x + 200, z + 200]);
    expect(p.seen.toasts).toEqual(['Ada doesn’t let you do that']);
  });

  it('in a weekly challenge, which numbers its districts, no name is promised', async () => {
    const { sim, x, z } = street();
    const p = page(sim);
    p.g.challengeDef = {};
    p.use('district');
    p.fire('pointermove', x, z + 40, { pointer: 'mouse' });
    expect(p.seen.hint?.text).toMatch(/^New district · /);
    await p.drag([x, z + 40], [x + 100, z + 40]);
    expect(p.seen.toasts).toEqual(['New district made']);
  });
});

describe('while a district’s colours are chosen', () => {
  it('a drag moves the map: it paints nothing', async () => {
    const { sim, x, z } = street();
    const p = page(sim);
    p.use('district');
    await p.drag([x, z + 40], [x + 100, z + 40]);
    const cells = painted(sim);
    const camera = p.g.renderer.controller;
    expect(camera.leftDragPans).toBe(false);
    p.g.districts.painting = 1;
    p.tools.dragging();
    expect(camera.leftDragPans).toBe(true);
    await p.drag([x, z + 200], [x + 100, z + 200]);
    await p.drag([x, z + 200], [x + 100, z + 200], 'touch');
    expect(painted(sim)).toBe(cells);
    p.g.districts.painting = 0;
    p.tools.dragging();
    expect(camera.leftDragPans).toBe(false);
  });
});

describe('the beach brush with a mouse', () => {
  const shore = () => {
    const sim = newSim({ seed: 'port', preset: 'coast' });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 200_000 });
    const run = sandyRun(sim);
    return { sim, run };
  };
  const sand = (sim: Sim) => [...(sim.state.beach ?? [])].filter(Boolean).length;

  it('lays sand along a drag that begins on sand already laid', async () => {
    const { sim, run } = shore();
    const p = page(sim);
    p.use('beach');
    const [a, b] = [run[0]!, run[run.length - 1]!];
    await p.drag([a.x, a.z], [a.x, a.z]);
    const was = sand(sim);
    expect(was).toBeGreaterThan(0);
    p.seen.toasts.length = 0;
    await p.drag([a.x, a.z], [b.x, b.z]);
    expect(sand(sim)).toBeGreaterThan(was);
    expect(p.seen.toasts).toHaveLength(1);
    expect(p.seen.toasts[0]).toMatch(/^Beach laid: /);
  });

  it('says why when the whole drag laid nothing', async () => {
    const { sim, run } = shore();
    const p = page(sim);
    p.use('beach');
    const a = run[0]!;
    await p.drag([a.x, a.z], [a.x, a.z]);
    p.seen.toasts.length = 0;
    await p.drag([a.x, a.z], [a.x, a.z]);
    expect(p.seen.toasts).toEqual(['Already a beach']);
  });
});

describe('a brush in a shared city', () => {
  /** Up one street and down the next, close by the kerb, without letting go: the smallest brush at a brisk hand's pace. */
  const paint = async (shared: boolean) => {
    const { sim, x, z } = street();
    const p = page(sim, shared);
    p.use('zone');
    p.tools.zone.radius = 8;
    // The room's own count of what this player sends (`Room.message`, `Room.handle`).
    let [left, least, at] = [ROOM_LIMITS.cmdBurst, ROOM_LIMITS.cmdBurst, performance.now()];
    const real = p.g.dispatch;
    p.g.dispatch = (cmd: Command) => {
      expect(checkCommand(cmd)).not.toHaveProperty('problem');
      const now = performance.now();
      left = Math.min(ROOM_LIMITS.cmdBurst, left + ((now - at) / 1000) * ROOM_LIMITS.cmdRate) - 1;
      at = now;
      least = Math.min(least, left);
      return real(cmd);
    };
    p.fire('pointerdown', x, z + 14, { pointer: 'mouse' });
    for (let d = 0; d <= 1400; d += 1.7) {
      const k = Math.min(3, Math.floor(d / 350));
      const along = d - k * 350;
      p.fire('pointermove', x + (k % 2 ? 350 - along : along), z + k * 80 + 14, { pointer: 'mouse' });
      await p.wait(17);
    }
    p.fire('pointerup', x, z + 3 * 80 + 14, { pointer: 'mouse' });
    await p.wait(1000);
    return { plots: zoned(sim), least, sent: p.seen.sent.length };
  };

  it('paints all it paints alone, in few enough commands for the room', async () => {
    const alone = await paint(false);
    const shared = await paint(true);
    expect(alone.plots).toBeGreaterThan(300);
    expect(shared.plots).toBe(alone.plots);
    // (Refused past nothing, and out of the room at a full burst past it.)
    expect(alone.least, 'too many, were the room to hear it').toBeLessThan(0);
    expect(shared.least).toBeGreaterThan(ROOM_LIMITS.cmdBurst / 2);
    expect(shared.sent).toBeLessThan(alone.sent / 3);
  });

  it('sends what is drawn a moment later though the hand has stopped, and the rest as it lifts', async () => {
    const { sim, x, z } = street();
    const p = page(sim, true);
    p.use('zone');
    p.fire('pointerdown', x, z + 14, { pointer: 'mouse' });
    // A short drag shows as it is drawn; a longer one, all in one moment here, waits its turn.
    const dab = zoned(sim);
    p.fire('pointermove', x + 20, z + 14, { pointer: 'mouse' });
    expect(zoned(sim)).toBeGreaterThan(dab);
    for (let d = 40; d <= 200; d += 20) p.fire('pointermove', x + d, z + 14, { pointer: 'mouse' });
    const first = zoned(sim);
    await p.wait(1000);
    const drawn = zoned(sim);
    expect(drawn).toBeGreaterThan(first);
    for (let d = 220; d <= 340; d += 20) p.fire('pointermove', x + d, z + 14, { pointer: 'mouse' });
    p.fire('pointerup', x + 340, z + 14, { pointer: 'mouse' });
    await p.wait(0);
    expect(zoned(sim)).toBeGreaterThan(drawn);
    const n = p.seen.sent.length;
    await p.wait(1000);
    expect(p.seen.sent).toHaveLength(n);
    // One stroke, one step to undo.
    sim.dispatch({ type: 'undo' });
    expect(zoned(sim)).toBe(0);
  });

  it('works the ground no faster than the room takes it', async () => {
    const { sim, x, z } = street();
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 50_000_000 });
    const p = page(sim, true);
    p.use('terrain');
    p.tools.terrain.radius = 16;
    await p.drag([x + 300, z + 500], [x + 1000, z + 500], 'mouse', 100);
    const s = 7;
    expect(p.seen.sent.length).toBeGreaterThan(s * 2);
    expect(p.seen.sent.length).toBeLessThan(s * 6);
  });
});
