import { describe, expect, it } from 'vitest';
import { ClientWorld } from '../src/client/world';
import { challengeFor, challengeOptions, LANDS_WEEK } from '../src/data/challenges';
import type { Game } from '../src/game';
import type { Command } from '../src/sim/commands';
import type { Vec2 } from '../src/sim/geom';
import { Sim } from '../src/sim/sim';
import { roadEndPose } from '../src/sim/world/civic';
import { civicOutput } from '../src/sim/systems/utilities';
import type { ToolHint, ToolPointer, ToolQuestion } from '../src/tools/tool';
import { PlaceTool, givesHere } from '../src/tools/placeTool';
import { buildTown, connectPoint, newSim, road, roadsidePose, serveTown } from './helpers';
import { CIVIC } from '../src/data/civic';
import { ROAD_TYPES } from '../src/data/roads';
import { TICKS_PER_MONTH } from '../src/sim/time';
import { lifeReady } from '../src/data/cityLife';
import { SHORE_HEIGHT } from '../src/data/world';

/**
 * The place tool in a stand-in for the game (the first hour, December 2026): a real sim answers its
 * previews and commands, and the test sees what the player would, the footprint, the hint and the map.
 */
function rig(
  sim: Sim = newSim(),
  lay: (sim: Sim, c: Vec2) => void = (sim, c) => void road(sim, [c, { x: c.x + 480, z: c.z }], 'avenue'),
) {
  const c = connectPoint(sim);
  lay(sim, c);
  const seen = {
    hint: null as ToolHint | null,
    foot: null as { state: string } | null,
    toasts: [] as string[],
    sounds: [] as string[],
    used: [] as string[],
    maps: [] as (string | null)[],
  };
  const overlay = {
    active: null as string | null,
    set(m: string | null) {
      overlay.active = m;
      seen.maps.push(m);
    },
  };
  const game = {
    world: new ClientWorld(sim.snapshot()),
    renderer: {
      ghost: {
        showFootprint: (r: unknown, state: string) => void (seen.foot = r ? { state } : null),
        showCoverage: () => undefined,
        showRoad: () => undefined,
        showClear: () => undefined,
      },
    },
    client: {
      preview: async (cmd: Command) => sim.preview(cmd),
      query: async () => [],
    },
    overlay,
    tools: { activeId: 'place', use: (id: string) => void seen.used.push(id) },
    buildings: { get: () => undefined },
    audio: { play: (name: string) => void seen.sounds.push(name) },
    question: null as ToolQuestion | null,
    ask: (q: ToolQuestion) => void (game.question = q),
    setHint: (h: ToolHint | null) => void (seen.hint = h),
    toast: (t: string) => void seen.toasts.push(t),
    notify: () => undefined,
    dispatch: async (cmd: Command) => sim.dispatch(cmd),
    act: async (cmd: Command) => sim.dispatch(cmd),
  };
  const tool = new PlaceTool(game as unknown as Game);
  /** A mouse at a spot on the ground, ten metres to a pixel's width of screen. */
  const mouse = (x: number, z: number): ToolPointer => ({
    clientX: x * 2,
    clientY: z * 2,
    ground: { x, z },
    button: 0,
    shift: false,
    ctrl: false,
    alt: false,
    id: 1,
    type: 'mouse',
  });
  /** Let the sim's answers arrive. */
  const settle = () => new Promise((r) => setTimeout(r, 0));
  return { sim, c, tool, game, overlay, seen, mouse, settle, world: game.world };
}

describe('moving a building', () => {
  it('ends when the building goes: burnt down in the meantime, or cleared by a friend', async () => {
    const { sim, c, tool, seen, mouse, settle, world } = rig();
    tool.setDef('wind');
    tool.pointerMove(mouse(c.x + 200, c.z - 30));
    await settle();
    tool.pointerDown(mouse(c.x + 200, c.z - 30));
    await settle();
    await settle();
    const id = [...sim.state.civics.keys()].at(-1)!;
    expect(sim.state.civics.get(id)?.def).toBe('wind');
    seen.toasts.length = 0;
    world.applyFrame(structuredClone(sim.collectFrame()));
    tool.startMove(id, 'wind');
    tool.pointerMove(mouse(c.x + 300, c.z - 30));
    await settle();
    // Something else goes: it is still in hand.
    tool.gone();
    expect(tool.moving).toBe(id);
    sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id } });
    world.applyFrame(structuredClone(sim.collectFrame()));
    tool.gone();
    expect(tool.moving).toBeNull();
    expect(seen.hint).toBeNull();
    expect(seen.foot).toBeNull();
    expect(seen.toasts).toHaveLength(1);
  });

  it('tells a finger what to do next, and a mouse by the words beside it', () => {
    for (const pointerType of ['touch', 'mouse']) {
      const { tool, game, seen } = rig();
      Object.assign(game, { pointerType });
      tool.startMove(1, 'wind');
      expect(seen.toasts).toEqual(pointerType === 'touch' ? ['Tap where the wind turbines should go'] : []);
    }
  });
});

describe('what is being moved', () => {
  it('is called what it is called everywhere else', async () => {
    const { c, tool, seen, mouse, settle } = rig();
    for (const [def, name] of [
      ['militaryhq', 'military HQ'],
      ['clinic', 'clinic'],
    ] as const) {
      tool.startMove(1, def);
      tool.pointerMove(mouse(c.x + 200, c.z - 30));
      expect(seen.hint!.text).toBe(`Move the ${name} · Esc to leave it`);
      await settle();
    }
  });
});

describe('a building of the player’s own in hand', () => {
  it('is put down when it is deleted, and never goes up in the game’s look', async () => {
    const { sim, c, tool, seen, mouse, settle } = rig();
    const press = async (dx: number) => {
      tool.pointerMove(mouse(c.x + dx, c.z - 30));
      await settle();
      tool.pointerDown(mouse(c.x + dx, c.z - 30));
      await settle();
      await settle();
      return [...sim.state.civics.values()].map((v) => v.look);
    };
    const mine = 'a'.repeat(16);
    tool.setOwn('landmark1', mine);
    expect(await press(200)).toEqual([mine]);
    // (Another of them: this one is still in hand.)
    tool.deleted('b'.repeat(16));
    expect(await press(240)).toEqual([mine, mine]);
    tool.deleted(mine);
    expect(seen.used).toEqual(['select']);
    expect(await press(280)).toHaveLength(2);
  });
});

describe('another building picked from the row while one is being moved', () => {
  it('is a new one, and the one that was in hand stays where it is', async () => {
    const { sim, c, tool, seen, mouse, settle } = rig();
    tool.setDef('pump');
    tool.pointerDown(mouse(c.x + 200, c.z - 30));
    await settle();
    await settle();
    const pump = [...sim.state.civics.values()].at(-1)!;
    const was = { x: pump.x, z: pump.z };
    seen.toasts.length = 0;
    tool.startMove(pump.id, 'pump');
    tool.pointerMove(mouse(c.x + 300, c.z - 30));
    await settle();
    expect(seen.hint!.text).toMatch(/^Move the /);
    // The pump was carried off, "Septic tanks moved", and none were built.
    tool.setDef('septic');
    expect(tool.moving).toBeNull();
    tool.pointerMove(mouse(c.x + 320, c.z - 30));
    await settle();
    expect(seen.hint!.text).toMatch(/^Septic tanks · \$/);
    tool.pointerDown(mouse(c.x + 320, c.z - 30));
    await settle();
    await settle();
    expect(seen.toasts).toEqual(['Septic tanks built']);
    expect([...sim.state.civics.values()].at(-1)!.def).toBe('septic');
    expect({ x: pump.x, z: pump.z }).toEqual(was);
  });

  it('stays in hand when the move, already on its way, is done', async () => {
    const { sim, c, tool, seen, mouse, settle } = rig();
    tool.setDef('pump');
    tool.pointerDown(mouse(c.x + 200, c.z - 30));
    await settle();
    await settle();
    const pump = [...sim.state.civics.values()].at(-1)!;
    const was = pump.x;
    tool.startMove(pump.id, 'pump');
    tool.pointerDown(mouse(c.x + 300, c.z - 30));
    tool.setDef('septic');
    await settle();
    await settle();
    expect(pump.x).not.toBe(was);
    expect(seen.used).toEqual([]);
    expect(tool.holds('septic')).toBe(true);
  });

  it('takes back what a finger was being asked about the other', async () => {
    const { c, tool, game, mouse, settle } = rig();
    tool.setDef('wind');
    tool.tap(mouse(c.x + 200, c.z - 30));
    await settle();
    await settle();
    expect(game.question?.text).toMatch(/^Wind turbines here cost/);
    tool.setDef('septic');
    expect(game.question).toBeNull();
  });
});

describe('placing a building with the mouse', () => {
  it('leaves nothing red on the building just built, until the mouse moves on', async () => {
    const { sim, c, tool, seen, mouse, settle } = rig();
    const at = { x: c.x + 200, z: c.z - 30 };
    tool.setDef('wind');
    tool.pointerMove(mouse(at.x, at.z));
    await settle();
    expect(seen.hint?.tone).toBe('ok');
    const n = sim.state.civics.size;
    tool.pointerDown(mouse(at.x, at.z));
    await settle();
    await settle();
    expect(sim.state.civics.size).toBe(n + 1);
    expect(seen.toasts).toEqual(['Wind turbines built']);
    // It read "Overlaps another building" over a red footprint, with the mouse still.
    expect(seen.hint).toBeNull();
    expect(seen.foot).toBeNull();
    // A hand on the mouse is never quite still.
    tool.pointerMove(mouse(at.x + 1, at.z - 1));
    await settle();
    expect(seen.hint).toBeNull();
    expect(seen.foot).toBeNull();
    // Off it, the tool is still in hand: the next one's footprint and price.
    tool.pointerMove(mouse(at.x + 60, at.z));
    await settle();
    expect(seen.hint).toMatchObject({ tone: 'ok' });
    expect(seen.hint!.text).toMatch(/^Wind turbines · \$3,500/);
    expect(seen.foot?.state).toBe('ok');
    // Back over it on purpose, it does say why not.
    tool.pointerMove(mouse(at.x, at.z));
    await settle();
    expect(seen.hint).toMatchObject({ tone: 'bad', text: 'Overlaps another building' });
  });

  it('builds once for a double click, and says nothing of the second', async () => {
    const { sim, c, tool, seen, mouse, settle } = rig();
    tool.setDef('wind');
    const at = mouse(c.x + 200, c.z - 30);
    const n = sim.state.civics.size;
    tool.pointerDown(at);
    await settle();
    tool.pointerDown({ ...at, again: true });
    await settle();
    await settle();
    expect(sim.state.civics.size).toBe(n + 1);
    // It beeped, and a red "Overlaps another building" stayed on the new one.
    expect(seen.sounds).toEqual(['place']);
    expect(seen.hint).toBeNull();
    expect(seen.foot).toBeNull();
  });

  it('a building that could not be built still says why', async () => {
    const { sim, c, tool, seen, mouse, settle } = rig();
    tool.setDef('wind');
    sim.state.treasury = 10;
    tool.pointerMove(mouse(c.x + 200, c.z - 30));
    await settle();
    tool.pointerDown(mouse(c.x + 200, c.z - 30));
    await settle();
    await settle();
    expect(seen.toasts).toEqual([]);
    expect(seen.hint).toMatchObject({ tone: 'bad', text: 'Not enough money: Wind turbines cost $3,500' });
  });
});

describe('what a building would clear', () => {
  /** A town of homes and shops that has grown for a few months, up on the hills. */
  const town = () => {
    const sim = newSim({ seed: 'hill', preset: 'highlands', sandbox: true });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    buildTown(sim);
    serveTown(sim);
    sim.advance(4 * TICKS_PER_MONTH);
    return sim;
  };
  const grown = town();

  /** Every so often along every street, both sides of it: what the preview says goes, and what does. */
  it('is counted as building it counts it', () => {
    const sim = grown;
    let [placed, cleared] = [0, 0];
    for (const def of ['clinic', 'primary', 'park_large', 'hospital']) {
      const d = CIVIC.get(def)!;
      for (const seg of [...sim.state.net.segments.values()]) {
        if (!ROAD_TYPES[seg.type].access) continue;
        const length = sim.net.curve(seg.id).length;
        for (let s = d.w / 2; s <= length - d.w / 2; s += 21)
          for (const side of [1, -1] as const) {
            const cmd = {
              type: 'placeBuilding' as const,
              def,
              ...roadsidePose(sim, seg.id, s, side, d.d),
            };
            const hash = placed < 5 ? sim.hash() : '';
            const pre = sim.preview(cmd);
            // (A look, however close, changes nothing.)
            if (hash) expect(sim.hash()).toBe(hash);
            if (!pre.ok) continue;
            const before = sim.state.buildings.size;
            expect(sim.dispatch(cmd).ok).toBe(true);
            const gone = before - sim.state.buildings.size;
            expect(pre.info!.demolish, `${def} on ${seg.id} at ${s}, side ${side}`).toBe(gone);
            expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
            placed++;
            if (gone) cleared++;
          }
      }
    }
    expect(placed).toBeGreaterThan(40);
    expect(cleared).toBeGreaterThan(20);
  });

  it('is said of one being moved, and of a big project, whose bill has the levelling in it', async () => {
    const { sim, tool, seen, game, mouse, settle } = rig(grown, () => undefined);
    /** Somewhere a building may go that clears a few homes (and, for a project, needs ground levelled). */
    const spot = (def: string, cmd: (pose: ReturnType<typeof roadsidePose>) => Command) => {
      const d = CIVIC.get(def)!;
      for (const seg of sim.state.net.segments.values()) {
        const length = sim.net.curve(seg.id).length;
        if (!ROAD_TYPES[seg.type].access) continue;
        for (let s = Math.min(d.w, length) / 2; s <= length - Math.min(d.w, length) / 2; s += 7)
          for (const side of [1, -1] as const) {
            const pose = roadsidePose(sim, seg.id, s, side, d.d);
            const r = sim.preview(cmd(pose));
            if (!r.ok || !(r.info!.demolish as number)) continue;
            if (d.project && !(r.info!.earth as { cost: number } | null)?.cost) continue;
            return { pose, r };
          }
      }
      throw new Error(`nowhere for ${def}`);
    };
    const d = CIVIC.get('clinic')!;
    const seg = [...sim.state.net.segments.values()].find((s) => ROAD_TYPES[s.type].access)!;
    let id = 0;
    for (let s = 0; !id && s < sim.net.curve(seg.id).length; s += 5) {
      const r = sim.dispatch({
        type: 'placeBuilding',
        def: 'clinic',
        ...roadsidePose(sim, seg.id, s, 1, d.d),
      });
      if (r.ok) id = r.created![0]!;
    }
    expect(id).toBeGreaterThan(0);
    const to = spot('clinic', (pose) => ({ type: 'moveBuilding', id, ...pose }));
    tool.startMove(id, 'clinic');
    tool.pointerMove(mouse(to.pose.x, to.pose.z));
    await settle();
    expect(seen.hint!.text).toMatch(/^Move the .*clinic here · \$[\d,]+ · replaces \d+ building/);
    tool.tap(mouse(to.pose.x, to.pose.z));
    await settle();
    await settle();
    expect(game.question!.text).toMatch(/^Moving the .*clinic here costs \$[\d,]+ and replaces \d+ building/);
    expect(game.question!.danger).toBe(true);

    // (One plant, "costs and replaces"; a row of turbines, "cost and replace".)
    const mills = spot('wind', (pose) => ({ type: 'placeBuilding', def: 'wind', ...pose }));
    tool.setDef('wind');
    tool.tap(mouse(mills.pose.x, mills.pose.z));
    await settle();
    await settle();
    expect(game.question!.text).toMatch(/^Wind turbines here cost \$[\d,]+ and replace \d+ building/);

    const big = spot('stadium', (pose) => ({ type: 'placeBuilding', def: 'stadium', ...pose }));
    const stages = CIVIC.get('stadium')!.project!.stages;
    const earth = (big.r.info!.earth as { cost: number }).cost;
    const money = (n: number) => '$' + n.toLocaleString('en-US');
    const all = money(stages.reduce((n, s) => n + s.cost, earth));
    expect(big.r.cost).toBe(stages[0]!.cost + earth);
    tool.setDef('stadium');
    tool.pointerMove(mouse(big.pose.x, big.pose.z));
    await settle();
    expect(seen.hint!.text).toContain(`${money(big.r.cost)} now for the`);
    expect(seen.hint!.text).toContain(`${all} in all`);
    tool.tap(mouse(big.pose.x, big.pose.z));
    await settle();
    await settle();
    expect(game.question!.text).toMatch(/ now, \$[\d,]+ in all, and replaces \d+ building/);
    expect(game.question!.text).toContain(`${money(big.r.cost)} now, ${all} in all`);
    expect(game.question!.danger).toBe(true);
  });
});

describe('a groundwater pump in hand', () => {
  it('shows where the ground water is, and puts the map away with the tool', () => {
    const { tool, overlay } = rig();
    tool.setDef('wind');
    expect(overlay.active).toBeNull();
    tool.setDef('pump');
    expect(overlay.active).toBe('groundwater');
    // The next building needs no map; nor does another tool.
    tool.setDef('septic');
    expect(overlay.active).toBeNull();
    tool.setDef('pump');
    tool.deactivate();
    expect(overlay.active).toBeNull();
    // Mines and wells show their deposits, as they did.
    tool.setDef('oremine');
    expect(overlay.active).toBe('resources');
    tool.setDef('pump');
    expect(overlay.active).toBe('groundwater');
    tool.deactivate();
    expect(overlay.active).toBeNull();
  });

  it('gives back the map the player had, and leaves one they chose since', () => {
    const { tool, overlay } = rig();
    overlay.active = 'landValue';
    tool.setDef('pump');
    expect(overlay.active).toBe('groundwater');
    tool.deactivate();
    expect(overlay.active).toBe('landValue');
    tool.setDef('pump');
    overlay.set('traffic');
    tool.deactivate();
    expect(overlay.active).toBe('traffic');
    // The player was looking at the ground water already: it is theirs, and stays.
    overlay.active = 'groundwater';
    tool.setDef('pump');
    tool.deactivate();
    expect(overlay.active).toBe('groundwater');
  });

  it('says what the pump would give at the spot, before it is paid for', async () => {
    const { sim, c, tool, seen, mouse, settle } = rig();
    tool.setDef('pump');
    const says = new Set<number>();
    for (const dx of [60, 200, 340, 460]) {
      tool.pointerMove(mouse(c.x + dx, c.z - 30));
      await settle();
      const m = /about ([\d,]+) of 260 water here/.exec(seen.hint!.text);
      expect(m, seen.hint!.text).not.toBeNull();
      says.add(Number(m![1]));
    }
    tool.pointerDown(mouse(c.x + 460, c.z - 30));
    await settle();
    const pump = [...sim.state.civics.values()].find((x) => x.def === 'pump')!;
    const gives = Math.round(civicOutput(sim, pump, 'water'));
    expect(gives).toBeGreaterThan(0);
    expect(gives).toBeLessThanOrEqual(260);
    expect(says.has(gives)).toBe(true);
    // A river pump gives its all anywhere it may stand: nothing to say.
    tool.setDef('wind');
    tool.pointerMove(mouse(c.x + 200, c.z - 30));
    await settle();
    expect(seen.hint!.text).not.toMatch(/water/);
  });

  it('calls a present one: the mayor’s house is free, it doesn’t cost $0', async () => {
    const { sim, c, tool, game, seen, mouse, settle } = rig();
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    tool.setDef('mayorhouse');
    tool.pointerMove(mouse(c.x + 200, c.z - 30));
    await settle();
    expect(seen.hint!.text).toBe('Mayor’s house · free');
    tool.tap(mouse(c.x + 200, c.z - 30));
    await settle();
    await settle();
    expect(game.question!.text).toBe('Mayor’s house here is free.');
  });

  it('says it to a finger as well, which is asked the price and never saw that label', async () => {
    const { sim, c, tool, game, mouse, settle } = rig();
    tool.setDef('pump');
    const ask = async () => {
      tool.tap(mouse(c.x + 460, c.z - 30));
      await settle();
      await settle();
      return game.question!.text;
    };
    expect(await ask()).toMatch(/^Groundwater pump here costs \$5,000\. About [\d,]+ of 260 water here\.$/);
    // Beside a town's factories and its septic tanks, a few months on.
    game.question = null;
    sim.state.groundPollution.fill(0.6);
    expect(await ask()).toMatch(/ water here, but the ground here is polluted\.$/);
  });
});

describe('a river pump in hand', () => {
  it('turns its back to the water by itself, whichever side of the shore road the mouse is on', async () => {
    let shore = 0;
    const { sim, c, tool, seen, mouse, settle } = rig(newSim({ seed: 'd', preset: 'river' }), (sim, c) => {
      shore = c.x;
      while (sim.terrain.heightAt(shore, c.z) >= SHORE_HEIGHT) shore++;
      // Down to the bank, and along it.
      road(sim, [c, { x: shore - 60, z: c.z }], 'street');
      road(
        sim,
        [
          { x: shore - 60, z: c.z },
          { x: shore - 10, z: c.z },
        ],
        'street',
      );
    });
    tool.setDef('riverpump');
    // By the end of the street, on either side of it, the pump goes on past the end into the river.
    for (const dz of [-16, 16]) {
      tool.pointerMove(mouse(shore - 24, c.z + dz));
      await settle();
      expect(seen.hint?.tone, seen.hint?.text).toBe('ok');
    }
    tool.pointerDown(mouse(shore - 24, c.z + 16));
    await settle();
    await settle();
    const pump = [...sim.state.civics.values()].at(-1)!;
    expect(pump.def).toBe('riverpump');
    expect(pump.x).toBeGreaterThan(shore - 10);
    expect(sim.terrain.heightAt(pump.x + 12, pump.z)).toBeLessThan(SHORE_HEIGHT);
    // Well back from the river nothing would do: it says what it wants.
    tool.setDef('riverpump');
    tool.pointerMove(mouse(shore - 160, c.z + 22));
    await settle();
    expect(seen.hint).toMatchObject({ tone: 'bad', text: expect.stringMatching(/its back to a river/) });
  });

  it('isn’t held out over the pier that stands at the end of the street', async () => {
    let shore = 0;
    const sim = newSim({ seed: 'd', preset: 'river', sandbox: true });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    const { c, tool, seen, mouse, settle } = rig(sim, (sim, c) => {
      shore = c.x;
      while (sim.terrain.heightAt(shore, c.z) >= SHORE_HEIGHT) shore++;
      const seg = road(sim, [c, { x: shore - 6, z: c.z }], 'street').created!.at(-1)!;
      const end = roadEndPose(sim.net, seg, 1, CIVIC.get('ferrypier')!.d);
      expect(sim.dispatch({ type: 'placeBuilding', def: 'ferrypier', ...end }).ok).toBe(true);
    });
    tool.setDef('riverpump');
    // It stays where the mouse is, and says what it wants.
    for (const dz of [-16, 16]) {
      tool.pointerMove(mouse(shore - 30, c.z + dz));
      await settle();
      expect(seen.hint).toMatchObject({ tone: 'bad', text: expect.stringMatching(/its back to a river/) });
    }
  });

  it('stays on the mouse’s side of the road in a weekly challenge that keeps the old rule', async () => {
    // (Turned to the water there, it was refused on either side: "Can't build on water".)
    const def = Array.from({ length: 6 }, (_, k) => challengeFor(50 + k)).find((d) => d.preset === 'river')!;
    expect(def.week).toBeLessThan(LANDS_WEEK);
    let shore = 0;
    const { c, tool, seen, mouse, settle } = rig(
      Sim.create(challengeOptions(def, 'Challenge town')),
      (sim, c) => {
        shore = c.x;
        while (sim.terrain.heightAt(shore, c.z) >= SHORE_HEIGHT) shore++;
        road(sim, [c, { x: shore - 14, z: c.z }], 'street');
      },
    );
    tool.setDef('riverpump');
    for (const dz of [-16, 16]) {
      tool.pointerMove(mouse(shore - 30, c.z + dz));
      await settle();
      expect(seen.hint?.tone, seen.hint?.text).toBe('ok');
    }
  });
});

describe('a ferry pier in hand', () => {
  it.skipIf(!lifeReady('lands') || !lifeReady('water'))(
    'goes on where a street ends at the shore, with the mouse out over the water, and beside it with the mouse there',
    async () => {
      const sim = Sim.create({ seed: 'isle2', preset: 'islands', disasters: false });
      sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
      let shore = 200;
      while (sim.terrain.heightAt(shore, connectPoint(sim).z) >= SHORE_HEIGHT) shore += 2;
      const { c, tool, seen, mouse, settle } = rig(
        sim,
        (sim, c) => void road(sim, [c, { x: shore - 9, z: c.z }], 'street'),
      );
      tool.setDef('ferrypier');
      tool.pointerMove(mouse(shore + 20, c.z + 6));
      await settle();
      expect(seen.hint).toMatchObject({ tone: 'ok' });
      expect(seen.hint!.text).toMatch(/Ferry pier · \$10,\d{3}/);
      tool.pointerDown(mouse(shore + 20, c.z + 6));
      await settle();
      const pier = [...sim.state.civics.values()].find((x) => x.def === 'ferrypier')!;
      // Straight on from the street, out over the water.
      expect(Math.abs(pier.z - c.z)).toBeLessThan(1);
      expect(pier.x).toBeGreaterThan(shore);
      // Beside the street, back from the shore, it would face along the sand: told what to do instead.
      tool.setDef('ferrypier');
      tool.pointerMove(mouse(shore - 160, c.z + 22));
      await settle();
      expect(seen.hint!.tone).toBe('bad');
      expect(seen.hint!.text).toMatch(/run a road down to the shore/);
      // Nothing else goes on at a road's end: a clinic stays at its side.
      tool.setDef('clinic');
      tool.pointerMove(mouse(shore - 40, c.z - 18));
      await settle();
      tool.pointerDown(mouse(shore - 40, c.z - 18));
      await settle();
      const clinic = [...sim.state.civics.values()].find((x) => x.def === 'clinic');
      if (clinic) expect(Math.abs(clinic.z - c.z)).toBeGreaterThan(10);
    },
  );

  it('goes on past the end of the street with the finger on the end itself, or beside it', async () => {
    let shore = 0;
    const lay = (sim: Sim, c: Vec2) => {
      shore = c.x;
      while (sim.terrain.heightAt(shore, c.z) >= SHORE_HEIGHT) shore++;
      road(sim, [c, { x: shore - 60, z: c.z }], 'street');
      const end = { x: shore - 6, z: c.z };
      road(sim, [{ x: shore - 60, z: c.z }, end], 'street');
    };
    const river = newSim({ seed: 'd', preset: 'river', sandbox: true });
    river.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    const { sim, c, tool, seen, mouse, settle } = rig(river, lay);
    for (const def of ['ferrypier', 'marina', 'fishingpier'])
      for (const [dx, dz] of [
        [-6, 0],
        [-9, 1],
        [-2, 2],
        [-20, 14],
        [-20, -14],
      ] as const) {
        tool.setDef(def);
        tool.pointerMove(mouse(shore + dx, c.z + dz));
        await settle();
        expect(seen.hint?.tone, `${def} at ${dx}, ${dz}: ${seen.hint?.text}`).toBe('ok');
      }
    tool.setDef('ferrypier');
    tool.pointerDown(mouse(shore - 6, c.z));
    await settle();
    const pier = [...sim.state.civics.values()].at(-1)!;
    expect(Math.abs(pier.z - c.z)).toBeLessThan(1);
    expect(pier.x).toBeGreaterThan(shore);
  });

  it('says that the water is too shallow where that is what is wrong, not that the street stops short', async () => {
    const sim = Sim.create({ seed: 's1', preset: 'islands', sandbox: true });
    sim.testMode = true;
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    // (Flats run out from the first island's east shore here.)
    let shore = 500;
    while (sim.terrain.heightAt(shore, 1140) >= SHORE_HEIGHT) shore++;
    const { tool, seen, mouse, settle } = rig(sim, (sim) => {
      const at = (back: number) => ({ x: shore - back, z: 1140 });
      road(sim, [at(85), at(5)], 'street');
    });
    tool.setDef('ferrypier');
    for (const dx of [-5, 14]) {
      tool.pointerMove(mouse(shore + dx, 1140));
      await settle();
      expect(seen.hint).toMatchObject({
        tone: 'bad',
        text: expect.stringMatching(/^Too shallow for a boat/),
      });
    }
  });

  it('says where its boats would go, and which roads they would join to the highway', () => {
    expect(givesHere({ info: {} })).toBe('');
    expect(givesHere({ info: { joins: 0 } })).toMatch(/build a second/);
    expect(givesHere({ info: { joins: 0, far: true } }, true)).toMatch(/too far for a ferry/);
    expect(givesHere({ info: { joins: 1 } })).toMatch(/same water as another pier/);
    expect(givesHere({ info: { joins: 1, opens: 'here' } }, true)).toMatch(/homes can grow here/);
    expect(givesHere({ info: { joins: 1, opens: 'there' } })).toMatch(/across the water to the highway/);
    expect(givesHere({ info: { joins: 1 } }, true)).toMatch(/no pier .* road to the highway/);
    // Nothing else on such a road speaks of boats.
    expect(givesHere({ info: {} }, true)).toBe('');
  });
});
