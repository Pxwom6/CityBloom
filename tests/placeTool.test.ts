import { describe, expect, it } from 'vitest';
import { ClientWorld } from '../src/client/world';
import type { Game } from '../src/game';
import type { Command } from '../src/sim/commands';
import type { Sim } from '../src/sim/sim';
import { civicOutput } from '../src/sim/systems/utilities';
import type { ToolHint, ToolPointer } from '../src/tools/tool';
import { PlaceTool, givesHere } from '../src/tools/placeTool';
import { connectPoint, newSim, road } from './helpers';

/**
 * The place tool in a stand-in for the game (the first hour, December 2026): a real sim answers its
 * previews and commands, and the test sees what the player would, the footprint, the hint and the map.
 */
function rig() {
  const sim: Sim = newSim();
  const c = connectPoint(sim);
  road(sim, [c, { x: c.x + 480, z: c.z }], 'avenue');
  const seen = {
    hint: null as ToolHint | null,
    foot: null as { state: string } | null,
    toasts: [] as string[],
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
    tools: { activeId: 'place', use: () => undefined },
    buildings: { get: () => undefined },
    audio: null,
    question: null,
    setHint: (h: ToolHint | null) => void (seen.hint = h),
    toast: (t: string) => void seen.toasts.push(t),
    notify: () => undefined,
    dispatch: async (cmd: Command) => sim.dispatch(cmd),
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
  return { sim, c, tool, overlay, seen, mouse, settle };
}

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
    expect(seen.hint).toMatchObject({ tone: 'bad', text: 'Not enough money' });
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
});

describe('a ferry pier in hand', () => {
  it('says where its boats would go, and which roads they would join to the highway', () => {
    expect(givesHere({ info: {} })).toBe('');
    expect(givesHere({ info: { joins: 0 } })).toMatch(/build a second/);
    expect(givesHere({ info: { joins: 1 } })).toMatch(/same water as another pier/);
    expect(givesHere({ info: { joins: 1, opens: 'here' } }, true)).toMatch(/homes can grow here/);
    expect(givesHere({ info: { joins: 1, opens: 'there' } })).toMatch(/across the water to the highway/);
    expect(givesHere({ info: { joins: 1 } }, true)).toMatch(/no pier .* road to the highway/);
    // Nothing else on such a road speaks of boats.
    expect(givesHere({ info: {} }, true)).toBe('');
  });
});
