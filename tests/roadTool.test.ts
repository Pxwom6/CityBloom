import { describe, expect, it } from 'vitest';
import { ClientWorld } from '../src/client/world';
import type { Game } from '../src/game';
import type { Command, CommandResult } from '../src/sim/commands';
import type { Vec2 } from '../src/sim/geom';
import type { Sim } from '../src/sim/sim';
import { RoadTool, type RoadMode } from '../src/tools/roadTool';
import type { ToolHint, ToolPointer, ToolQuestion } from '../src/tools/tool';
import { connectPoint, newSim, road } from './helpers';

/**
 * The road tool as the page plays it: a real city, the page's own mirror of it, and stand-ins for the
 * screen that remember what they were told to show. Spots are metres from the highway's end, east and south.
 */

type Spot = readonly [number, number];
type Ghost = { pieces: { a: Vec2; c: Vec2; b: Vec2 }[]; state: string };

function rig(o: { distance?: number; touch?: boolean; mode?: RoadMode } = {}) {
  const sim: Sim = newSim();
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 5_000_000 });
  const c = connectPoint(sim);
  const world = new ClientWorld(sim.snapshot());
  const mirror = () => world.applyFrame(structuredClone(sim.collectFrame()));
  const seen = {
    hint: null as ToolHint | null,
    ghost: null as Ghost | null,
    snap: null as Vec2 | null,
    toasts: [] as string[],
    sent: [] as Command[],
    answers: [] as CommandResult[],
  };
  /** In a shared city: the commands the room hasn't answered yet. */
  const held: (() => void)[] = [];
  let tool!: RoadTool;
  const tools = {
    activeId: 'road',
    active: null as unknown,
    use(id: string) {
      if (id === tools.activeId) return;
      if (tools.activeId === 'road') tool.deactivate();
      tools.activeId = id;
      tools.active = id === 'road' ? tool : null;
      if (id === 'road') tool.activate();
    },
    putDown: () => tools.use('select'),
    dragging() {},
  };
  const g = {
    world,
    net: null as object | null,
    renderer: {
      controller: { current: { distance: o.distance ?? 400 } },
      ghost: {
        showRoad: (pieces: Ghost['pieces'] | null, _type: string, state: string) =>
          void (seen.ghost = pieces && { pieces, state }),
        showSnap: (p: Vec2 | null) => void (seen.snap = p),
        showMarker() {},
        showClear() {},
        highlightSegment() {},
        clear: () => void (seen.ghost = null),
      },
    },
    client: { preview: (cmd: Command) => Promise.resolve(sim.preview(structuredClone(cmd))) },
    tools,
    audio: null,
    pointerType: o.touch ? 'touch' : 'mouse',
    question: null as ToolQuestion | null,
    ask: (q: ToolQuestion) => void (g.question = q),
    answer(yes: boolean) {
      const q = g.question;
      g.question = null;
      if (q) (yes ? q.onYes : q.onNo)();
    },
    setHint: (h: ToolHint | null) => void (seen.hint = h),
    toast: (t: string) => void seen.toasts.push(t),
    notify() {},
    async dispatch(cmd: Command) {
      const sent = structuredClone(cmd);
      seen.sent.push(sent);
      if (g.net) await new Promise<void>((on) => held.push(on));
      const res = sim.dispatch(sent);
      seen.answers.push(res);
      mirror();
      return res;
    },
  };
  tool = new RoadTool(g as unknown as Game);
  tools.active = tool;
  if (o.mode) tool.setMode(o.mode);
  const at = ([x, z]: Spot, over: Partial<ToolPointer> = {}): ToolPointer => ({
    // (Two pixels a metre.)
    clientX: x * 2,
    clientY: z * 2,
    ground: { x: c.x + x, z: c.z + z },
    button: 0,
    shift: false,
    ctrl: false,
    alt: false,
    id: 1,
    type: g.pointerType,
    ...over,
  });
  /** Let the sim's answers arrive. */
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
  const hand = {
    async move(p: Spot, over?: Partial<ToolPointer>) {
      tool.pointerMove(at(p, over));
      await settle();
    },
    async click(p: Spot, over?: Partial<ToolPointer>) {
      if (g.pointerType === 'mouse') tool.pointerMove(at(p, over));
      tool.pointerDown(at(p, over));
      tool.pointerUp(at(p, over));
      await settle();
    },
    async drag(...path: Spot[]) {
      if (g.pointerType === 'mouse') tool.pointerMove(at(path[0]!));
      tool.pointerDown(at(path[0]!));
      for (const p of path.slice(1)) tool.pointerMove(at(p));
      await settle();
      tool.pointerUp(at(path.at(-1)!));
      await settle();
    },
  };
  return {
    sim,
    c,
    tool,
    g,
    seen,
    hand,
    settle,
    /** The room's answer to the oldest command it holds. */
    async answer() {
      held.shift()!();
      await settle();
    },
    /** Somebody else's change to the city, or one made before the tool came out. */
    async change(f: (sim: Sim) => unknown) {
      f(sim);
      mirror();
      await settle();
    },
    spot: ([x, z]: Spot): Vec2 => ({ x: c.x + x, z: c.z + z }),
    /** The streets built, as "x,z x,z" from the highway's end. */
    streets: () =>
      [...sim.state.net.segments.values()]
        .filter((s) => s.type !== 'highway' && s.type !== 'mainline')
        .map((s) =>
          [s.a, s.b]
            .map((id) => sim.net.node(id))
            .map((n) => `${Math.round(n.x - c.x)},${Math.round(n.z - c.z)}`)
            .join(' '),
        ),
  };
}

/** A gently wavy stroke from `z0` to `z1`, a point every 4 m, as a hand draws one. */
const stroke = (x: number, z0: number, z1: number): Spot[] => {
  const n = Math.ceil(Math.abs(z1 - z0) / 4);
  return Array.from({ length: n + 1 }, (_, k) => {
    const z = z0 + ((z1 - z0) * k) / n;
    return [x + 6 * Math.sin(z / 40), z] as const;
  });
};

describe('a free-form road refused or turned down', () => {
  it('goes with a no to its price, by touch', async () => {
    const r = rig({ touch: true, mode: 'free' });
    await r.hand.drag(...stroke(100, 200, 60));
    expect(r.g.question?.text).toMatch(/costs \$/);
    r.g.answer(false);
    await r.settle();
    expect(r.tool.drawing).toBe(false);
    expect(r.seen.ghost).toBeNull();
    expect(r.streets()).toEqual([]);
  });

  it('says why in a toast and clears itself, as a dragged road does', async () => {
    const r = rig({ mode: 'free' });
    await r.hand.click([200, 200]);
    await r.hand.move([400, 300]);
    expect(r.seen.toasts).toEqual(["Can't build that road: road is too short."]);
    expect(r.tool.drawing).toBe(false);
    expect(r.seen.ghost).toBeNull();
    expect(r.seen.hint?.text).toContain('Press and draw');
  });
});
