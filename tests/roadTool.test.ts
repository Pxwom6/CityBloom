import { describe, expect, it } from 'vitest';
import { ClientWorld } from '../src/client/world';
import type { Game } from '../src/game';
import type { Command, CommandResult } from '../src/sim/commands';
import type { Vec2 } from '../src/sim/geom';
import type { Sim } from '../src/sim/sim';
import { RoadTool, type RoadMode } from '../src/tools/roadTool';
import { joinEnds } from '../src/tools/snap';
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
  // (As `Game` does with each frame.)
  const mirror = () => {
    const diff = structuredClone(sim.collectFrame());
    world.applyFrame(diff);
    if (diff.net?.removedSegments.length) tool.gone();
  };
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
    /** What else the room ordered before the page heard of a command. */
    meanwhile: null as (() => void) | null,
    renderer: {
      controller: {
        current: { distance: o.distance ?? 400 },
        // (Two pixels a metre, as the pointers below.)
        groundToScreen: (x: number, z: number) => ({ x: (x - c.x) * 2, y: (z - c.z) * 2 }),
      },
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
    client: {
      preview: (cmd: Command) => Promise.resolve(sim.preview(structuredClone(cmd))),
      justLooked: () => null,
    },
    tools,
    audio: null,
    pointerType: o.touch ? 'touch' : 'mouse',
    question: null as ToolQuestion | null,
    /** The question has only just come (`Game.unread`). */
    unread: false,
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
      g.meanwhile?.();
      seen.answers.push(res);
      mirror();
      return res;
    },
  };
  const tool = new RoadTool(g as unknown as Game);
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
      if (g.pointerType === 'mouse') await hand.move(p, over);
      tool.pointerDown(at(p, over));
      tool.pointerUp(at(p, over));
      await settle();
    },
    async press(p: Spot) {
      if (g.pointerType === 'mouse') tool.pointerMove(at(p));
      tool.pointerDown(at(p));
      await settle();
    },
    async release(p: Spot, over?: Partial<ToolPointer>) {
      tool.pointerMove(at(p, over));
      tool.pointerUp(at(p, over));
      await settle();
    },
    async drag(...path: Spot[]) {
      await hand.press(path[0]!);
      for (const p of path.slice(1)) await hand.move(p);
      await hand.release(path.at(-1)!);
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

describe('drawing on in a shared city before the room has answered', () => {
  const A: Spot = [100, 100];
  const B: Spot = [200, 100];
  const C: Spot = [200, 200];
  /** Where the commands sent went from and to. */
  const sent = (r: ReturnType<typeof rig>) =>
    r.seen.sent.map((x) => {
      const pts = x.type === 'buildRoad' ? x.points : [];
      return [pts[0]!, pts.at(-1)!].map((p) => `${p.x - r.c.x},${p.z - r.c.z}`).join(' ');
    });

  it('a chain goes on from where the last road ends', async () => {
    const r = rig();
    r.g.net = {};
    await r.hand.click(A);
    await r.hand.click(B);
    await r.hand.click(C);
    expect(sent(r)).toEqual(['100,100 200,100', '200,100 200,200']);
    await r.answer();
    // The answer to the first leaves the pen at the end of the second.
    await r.hand.move([300, 200]);
    expect(r.seen.ghost?.pieces[0]?.a).toMatchObject(r.spot(C));
    await r.answer();
    expect(r.streets()).toEqual(['100,100 200,100', '200,100 200,200']);
    // An Undo takes the pen back along it, as ever.
    await r.change((sim) => sim.dispatch({ type: 'undo' }));
    await r.hand.move([300, 100]);
    expect(r.seen.ghost?.pieces[0]?.a).toMatchObject(r.spot(B));
  });

  it('each drag and each stroke builds its own road, whenever the answers come', async () => {
    for (const mode of ['straight', 'free'] as const) {
      const r = rig({ mode });
      r.g.net = {};
      for (const z of [100, 160, 220]) {
        await r.hand.press([100, z]);
        await r.hand.move([130, z]);
        // The road before last is answered with this one half drawn.
        if (z === 220) await r.answer();
        await r.hand.move([170, z]);
        await r.hand.release([200, z]);
      }
      await r.answer();
      await r.answer();
      expect(sent(r), mode).toEqual(['100,100 200,100', '100,160 200,160', '100,220 200,220']);
      expect(r.seen.answers.map((a) => a.ok)).toEqual([true, true, true]);
      expect(r.seen.toasts).toEqual([]);
      expect(r.tool.drawing).toBe(false);
      expect(r.seen.ghost).toBeNull();
    }
  });

  it('a curve’s next click is the next curve’s bend', async () => {
    const r = rig({ mode: 'curve' });
    r.g.net = {};
    for (const p of [A, B, C, [200, 300], [300, 300]] as const) await r.hand.click(p);
    expect(r.seen.sent.map((x) => x.type === 'buildRoad' && x.points.length)).toEqual([3, 3]);
    expect(sent(r)).toEqual(['100,100 200,200', '200,200 300,300']);
  });

  it('refused after all, a toast says so, and the pen goes back unless it has gone on', async () => {
    const r = rig();
    r.g.net = {};
    await r.hand.click(A);
    await r.hand.click(B);
    // Somebody else spends the money first.
    r.sim.state.treasury = 0;
    await r.answer();
    expect(r.seen.answers[0]?.ok).toBe(false);
    // (It stood there already, on show.)
    expect(r.seen.toasts).toHaveLength(1);
    await r.hand.move(C);
    expect(r.seen.ghost?.pieces[0]?.a).toMatchObject(r.spot(A));

    r.sim.state.treasury = 1_000_000;
    await r.hand.move([160, 220]);
    await r.hand.click(C);
    await r.hand.click([300, 200]);
    r.sim.state.treasury = 0;
    await r.answer();
    expect(r.seen.toasts).toHaveLength(2);
    expect(r.seen.toasts[1]).toMatch(/^Can't build that road: not enough money/i);
    await r.hand.move([400, 300]);
    expect(r.seen.ghost?.pieces[0]?.a).toMatchObject(r.spot([300, 200]));
  });

  it('a road that can’t be built leaves the pen where it was', async () => {
    const r = rig();
    r.g.net = {};
    await r.hand.click(A);
    await r.hand.click([103, 100]);
    await r.hand.move(C);
    expect(r.seen.ghost?.pieces[0]?.a).toMatchObject(r.spot(A));
  });

  it('by touch it is put down as it is sent, so that a finger moves the map', async () => {
    const r = rig({ touch: true });
    r.g.net = {};
    await r.hand.drag(A, B);
    r.g.answer(true);
    await r.settle();
    expect(r.g.tools.activeId).toBe('select');
    await r.answer();
    expect(r.streets()).toEqual(['100,100 200,100']);
    // Alone, the ghost stands until the road does, a moment later.
    r.g.net = null;
    r.g.tools.use('road');
    await r.hand.drag([100, 160], [200, 160]);
    r.g.answer(true);
    await r.settle();
    expect(r.g.tools.activeId).toBe('select');
    expect(r.streets()).toHaveLength(2);
  });
});

describe('a free-form road drawn up to a street', () => {
  const street = (sim: Sim, c: Vec2) =>
    road(sim, [
      { x: c.x, z: c.z },
      { x: c.x + 300, z: c.z },
    ]);

  it('joins it wherever the ring says so, let go short of its middle or past it', async () => {
    for (const distance of [500, 1200])
      for (const past of [0, 6, 10, 14, 24]) {
        const what = `${past} m past, from ${distance} m up`;
        const r = rig({ mode: 'free', distance });
        await r.change((sim) => street(sim, r.c));
        await r.hand.drag(...stroke(150, 160, -past));
        expect(r.seen.answers[0], what).toMatchObject({ ok: true });
        if (r.seen.snap)
          expect(r.sim.net.segmentsAt(r.sim.net.nearestNode(r.seen.snap, 1)!.id), what).toHaveLength(3);
      }
  });

  it('starts from it, though the button went down on its far side', async () => {
    for (const past of [6, 14, 24]) {
      const r = rig({ mode: 'free', distance: 1200 });
      await r.change((sim) => street(sim, r.c));
      await r.hand.drag(...stroke(150, -past, 160));
      expect(r.seen.answers[0], `${past} m past`).toMatchObject({ ok: true, info: { link: 'highway' } });
    }
  });

  it('keeps the shape it was drawn in, but for the last of it', async () => {
    // A quarter circle into the street: the same with an end that never goes past it.
    const path = (n: number): Vec2[] =>
      Array.from({ length: n }, (_, k) => ({ x: 100 * Math.sin(k / 12), z: 100 * Math.cos(k / 12) }));
    const end = path(20)[19]!;
    expect(joinEnds(path(19), end)).toEqual(path(20));
    const past = joinEnds(path(21), end);
    expect(past.at(-1)).toEqual(end);
    expect(past.slice(0, -1)).toEqual(path(past.length - 1));
    expect(past.length).toBeGreaterThanOrEqual(18);
  });
});

describe('a free-form road drawn round to where it began', () => {
  /** A loop out from `x` on the highway's line and back, let go `dx`, `dz` from its start. */
  const loop = (x: number, z: number, dx: number, dz: number): Spot[] => {
    const path = Array.from({ length: 49 }, (_, k): Spot => {
      const a = ((40 + (100 * k) / 48) * Math.PI) / 180;
      const far = 120 * Math.sin((Math.PI * k) / 48);
      return [x + far * Math.cos(a), z + far * Math.sin(a)];
    });
    return [...path.slice(0, -1), [x + dx, z + dz]];
  };

  it('closes there, however near its start the hand lets go', async () => {
    for (const from of ['the middle of a street', 'open ground'])
      for (const [dx, dz] of [
        [0, 0],
        [-7, 5],
        [2, 0],
        [6, -6],
        [-1, -9],
      ] as const) {
        const what = `${dx}, ${dz} from its start, on ${from}`;
        const r = rig({ mode: 'free' });
        const z = from === 'open ground' ? 60 : 0;
        if (!z)
          await r.change((sim) =>
            road(sim, [
              { x: r.c.x, z: r.c.z },
              { x: r.c.x + 300, z: r.c.z },
            ]),
          );
        await r.hand.drag(...loop(150, z, dx, dz));
        expect(r.seen.answers[0], what).toMatchObject({ ok: true });
        const start = r.sim.net.nearestNode({ x: r.c.x + 150, z: r.c.z + z }, 1)!;
        expect(r.sim.net.segmentsAt(start.id), what).toHaveLength(z ? 2 : 4);
        for (const id of r.sim.state.net.segments.keys())
          expect(r.sim.net.curve(id).length, what).toBeGreaterThan(20);
      }
  });

  it('but not one that only bends back, nor with Alt held', async () => {
    const r = rig({ mode: 'free' });
    await r.hand.drag(...loop(150, 60, -30, 20));
    expect(r.seen.sent[0]).toMatchObject({ type: 'buildRoad' });
    const points = (cmd?: Command) => (cmd?.type === 'buildRoad' ? cmd.points : []);
    expect(points(r.seen.sent[0]).at(-1)).toMatchObject(r.spot([120, 80]));
    const path = loop(150, 60, 4, 0);
    await r.hand.press(path[0]!);
    for (const p of path.slice(1)) await r.hand.move(p, { alt: true });
    await r.hand.release(path.at(-1)!, { alt: true });
    expect(points(r.seen.sent[1]).at(-1)).toMatchObject(r.spot([154, 60]));
  });
});

describe('the road the pen stands on goes', () => {
  const [A, B, C]: Spot[] = [
    [100, 100],
    [200, 100],
    [200, 200],
  ];
  const clear = (sim: Sim) => {
    const id = [...sim.state.net.segments.values()].filter((s) => s.type === 'street').at(-1)!.id;
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id } }).ok).toBe(true);
  };

  it('with a redo, or cleared by a friend: the pen is lifted, and the next click starts afresh', async () => {
    for (const who of ['redo', 'friend'] as const) {
      const r = rig();
      await r.change((sim) => road(sim, [r.spot(A), r.spot(B)]));
      if (who === 'redo') {
        await r.change(clear);
        await r.change((sim) => sim.dispatch({ type: 'undo' }));
      }
      await r.hand.click(B);
      expect(r.tool.drawing).toBe(true);
      await r.change(who === 'friend' ? clear : (sim) => sim.dispatch({ type: 'redo' }));
      expect(r.streets(), who).toEqual([]);
      expect(r.tool.drawing, who).toBe(false);
      await r.hand.click(C);
      expect(r.streets(), who).toEqual([]);
    }
  });

  it('the same when the road and its Undo come together, as a shared city may send them', async () => {
    const r = rig();
    r.g.net = {};
    await r.hand.click(A);
    await r.hand.click(B);
    r.g.meanwhile = () => r.sim.dispatch({ type: 'undo' });
    await r.answer();
    expect(r.streets()).toEqual([]);
    await r.hand.move(C);
    expect(r.seen.ghost?.pieces[0]?.a).toMatchObject(r.spot(A));
  });

  it('a chain goes back to its last road that stands; roads that only change leave it alone', async () => {
    const r = rig();
    for (const p of [A, B, C]) await r.hand.click(p);
    await r.change(clear);
    await r.hand.move([300, 100]);
    expect(r.seen.ghost?.pieces[0]?.a).toMatchObject(r.spot(B));
    // A street joined on to the middle of the last one makes two pieces of it.
    await r.change((sim) => road(sim, [r.spot([150, 100]), r.spot([150, 220])]));
    expect(r.streets()).toHaveLength(3);
    await r.hand.move([300, 110]);
    expect(r.seen.ghost?.pieces[0]?.a).toMatchObject(r.spot(B));
  });
});

describe('a street that ends beyond a railway, zoomed far out', () => {
  it('is not pulled onto the track, where no road can end, nor a railway onto a street', async () => {
    for (const [there, drawn] of [
      ['rail', 'street'],
      ['street', 'rail'],
    ] as const) {
      const r = rig({ distance: 1600 });
      await r.change((sim) => road(sim, [r.spot([60, 100]), r.spot([460, 100])], there));
      r.tool.setType(drawn);
      for (const x of [160, 260]) {
        await r.hand.click([x, 260]);
        await r.hand.click([x, 75]);
        r.tool.cancel();
      }
      expect(r.seen.answers, drawn).toMatchObject([{ ok: true }, { ok: true }]);
    }
  });

  it('still finds the end of a track or a street of its own kind from as far', async () => {
    for (const type of ['rail', 'street'] as const) {
      const r = rig({ distance: 1600 });
      await r.change((sim) => road(sim, [r.spot([60, 100]), r.spot([460, 100])], type));
      r.tool.setType(type);
      await r.hand.move([460, 124]);
      expect(r.seen.snap, type).toMatchObject(r.spot([460, 100]));
    }
  });
});

describe('the curve tool', () => {
  it('puts the bend where its line showed it: straight on from the street it carries on', async () => {
    const r = rig({ mode: 'curve' });
    await r.change((sim) => road(sim, [r.spot([0, 100]), r.spot([100, 100])]));
    await r.hand.click([100, 100]);
    await r.hand.move([200, 107]);
    const shown = r.seen.ghost!.pieces[0]!.b;
    expect(shown.z).toBeCloseTo(r.spot([0, 100]).z, 5);
    await r.hand.click([200, 107]);
    await r.hand.click([260, 220]);
    const cmd = r.seen.sent[0]!;
    expect(cmd.type === 'buildRoad' && cmd.points[1]).toEqual({ x: shown.x, z: shown.z });
    // With Alt held it goes exactly where it is put.
    await r.hand.click([200, 300], { alt: true });
    await r.hand.click([300, 305], { alt: true });
    await r.hand.click([400, 400], { alt: true });
    const loose = r.seen.sent[1]!;
    expect(loose.type === 'buildRoad' && loose.points[1]).toEqual(r.spot([200, 300]));
  });
});

describe('a double click while a curve is drawn', () => {
  it('counts once, on the start, the bend and the end', async () => {
    const r = rig({ mode: 'curve' });
    for (const p of [
      [100, 100],
      [200, 100],
      [220, 200],
    ] as const) {
      await r.hand.click(p);
      await r.hand.click(p, { again: true });
    }
    expect(r.seen.sent).toHaveLength(1);
    const cmd = r.seen.sent[0]!;
    expect(cmd.type === 'buildRoad' && cmd.points.map(({ x, z }) => ({ x, z }))).toEqual(
      (
        [
          [100, 100],
          [200, 100],
          [220, 200],
        ] as const
      ).map(r.spot),
    );
    // The next curve's bend is still to come.
    await r.hand.move([300, 200]);
    expect(r.seen.ghost?.pieces[0]?.a).toMatchObject(r.spot([220, 200]));
  });
});

describe('the end of the highway, where every town’s first road begins', () => {
  // (Ten metres off it was refused, or joined nothing: seven pixels, on the screen a phone's tutorial shows.)
  const near: Spot[] = [
    [-13, 0],
    [-9, 9],
    [0, 13],
    [6, -12],
  ];

  it('is taken by a finger that comes down as near it as fingers do', async () => {
    for (const from of near) {
      const r = rig({ touch: true });
      await r.hand.drag(from, [120, 0]);
      expect(r.seen.toasts, `${from}`).toEqual([]);
      expect(r.g.question?.text, `${from}`).toMatch(/^This road costs \$[\d,]+\.$/);
      r.g.answer(true);
      await r.settle();
      expect(r.streets(), `${from}`).toEqual(['0,0 120,0']);
    }
    // And so is a road drawn towards it.
    const r = rig({ touch: true });
    await r.hand.drag([120, 40], [-5, 12]);
    expect(r.g.question?.text).toMatch(/^This road costs/);
    r.g.answer(true);
    await r.settle();
    expect(r.streets()).toEqual(['120,40 0,0']);
  });

  it('is no more than another junction once a road leaves from it, nor to a mouse, which sees where it is', async () => {
    const r = rig({ touch: true });
    await r.change((sim) => road(sim, [r.spot([0, 0]), r.spot([200, 0])], 'avenue'));
    await r.hand.press([9, -10]);
    await r.hand.move([60, -100]);
    expect(r.seen.ghost?.pieces[0]?.a).not.toMatchObject(r.spot([0, 0]));
    const m = rig();
    await m.hand.drag([-13, 0], [120, 0]);
    expect(m.seen.toasts).toHaveLength(1);
    expect(m.streets()).toEqual([]);
  });
});

describe('what a finger is asked before a road is built', () => {
  it('says that a road joins nothing, or nothing that reaches the highway, as its label did', async () => {
    const r = rig({ touch: true });
    await r.hand.drag([200, 200], [320, 200]);
    expect(r.g.question?.text).toMatch(/^This road doesn’t join any other yet\. It costs \$[\d,]+\.$/);
    r.g.answer(true);
    await r.settle();
    r.g.tools.use('road');
    await r.hand.drag([320, 200], [320, 320]);
    expect(r.g.question?.text).toMatch(/^This road doesn’t reach the highway yet\. It costs \$[\d,]+\.$/);
    r.g.answer(false);
    await r.settle();
    await r.hand.drag([0, 0], [120, 0]);
    expect(r.g.question?.text).toMatch(/^This road costs \$[\d,]+\.$/);
  });
});

describe('a road by finger always comes to its question', () => {
  const price = /^This road costs \$[\d,]+\.$/;

  it('when its start was tapped and the finger then slid to its end', async () => {
    const r = rig({ touch: true });
    await r.hand.click([0, 0]);
    expect(r.g.question).toBeNull();
    // (Along the ghost from the start, or up to the end from beside it: the price is shown all the way.)
    await r.hand.drag([0, 0], [60, 0], [120, 0]);
    expect(r.g.question?.text).toMatch(price);
    r.g.answer(true);
    await r.settle();
    expect(r.streets()).toEqual(['0,0 120,0']);
  });

  it('a curve’s bend and end the same', async () => {
    const r = rig({ touch: true, mode: 'curve' });
    await r.hand.click([0, 0]);
    await r.hand.drag([60, 40], [100, 0]);
    expect(r.g.question).toBeNull();
    await r.hand.drag([150, 40], [200, 100]);
    expect(r.g.question?.text).toMatch(price);
    r.g.answer(true);
    await r.settle();
    expect(r.streets()).toEqual(['0,0 200,100']);
  });

  it('but a mouse’s drag there still moves the map', async () => {
    const r = rig();
    await r.hand.click([0, 0]);
    await r.hand.drag([0, 0], [120, 0]);
    expect(r.seen.sent).toEqual([]);
  });

  it('though the city is slow, and the player draws it again or taps elsewhere meanwhile', async () => {
    for (const again of ['drag', 'tap'] as const) {
      const r = rig({ touch: true });
      const preview = r.g.client.preview;
      const late: (() => void)[] = [];
      r.g.client.preview = async (cmd) => {
        await new Promise<void>((on) => late.push(on));
        return preview(cmd);
      };
      await r.hand.drag([0, 0], [120, 0]);
      if (again === 'drag') await r.hand.drag([0, 0], [120, 0]);
      else await r.hand.click([300, 80]);
      r.g.client.preview = preview;
      for (const on of late) on();
      await r.settle();
      await r.settle();
      expect(r.g.question?.text, again).toMatch(price);
      r.g.answer(true);
      await r.settle();
      expect(r.streets(), again).toEqual(['0,0 120,0']);
    }
  });

  it('and one just come isn’t answered by a finger already on its way to try again', async () => {
    const r = rig({ touch: true });
    await r.hand.drag([0, 0], [120, 0]);
    r.g.unread = true;
    await r.hand.drag([0, 0], [120, 0]);
    expect(r.g.question?.text).toMatch(price);
    // Read, and the map pressed elsewhere: no.
    r.g.unread = false;
    await r.hand.click([300, 80]);
    expect(r.g.question).toBeNull();
    expect(r.streets()).toEqual([]);
  });
});

describe('what the hint says', () => {
  it('promises no one-way railway: trains run both ways, whatever the switch says', async () => {
    for (const type of ['street', 'rail'] as const) {
      const r = rig();
      r.tool.setType(type);
      r.tool.oneWay = true;
      await r.hand.move([100, 160]);
      const said = [r.seen.hint?.text];
      await r.hand.click([100, 160]);
      await r.hand.move([400, 160]);
      said.push(r.seen.hint?.text);
      await r.hand.click([400, 160]);
      const res = r.seen.answers[0]!;
      const built = r.sim.net.segment((res.ok && res.created?.[0]) as number);
      expect(built.type).toBe(type);
      for (const s of said) expect(!!s?.includes('one-way'), `${type}: ${s}`).toBe(!!built.oneway);
    }
  });

  it('gives a curve’s metres along the curve, the ones its price is for', async () => {
    const r = rig({ mode: 'curve' });
    await r.hand.click([100, 60]);
    await r.hand.click([300, 60]);
    await r.hand.move([160, 260]);
    const said = r.seen.hint?.text;
    await r.hand.click([160, 260]);
    const length = Math.round(r.seen.answers[0]?.info?.length as number);
    expect(length).toBeGreaterThan(280);
    expect(said).toContain(` · ${length} m`);
  });
});
