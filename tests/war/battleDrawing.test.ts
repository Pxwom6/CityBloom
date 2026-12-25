import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { ClientWorld } from '../../src/client/world';
import type { BattleFrame, BattleUnitView } from '../../src/sim/battle/types';
import { BattleSpacing, SPACING_REACH, type SpacedUnit } from '../../src/render/battleSpacing';
import { colourDistance, ourSide, sideColours } from '../../src/render/sideColours';
import { HANDOVER, UnitHandover } from '../../src/render/unitHandover';
import type { UnitPose } from '../../src/render/unitPoses';
import { UnitRenderer } from '../../src/render/units';
import { targetTone } from '../../src/ui/Battle';
import { PLAYER_COLORS } from '../../relay/protocol';
import { newSim } from '../helpers';

/**
 * How a battle is drawn (the war polish, December 2026). The battle itself keeps its units on the middle of
 * the road, often on one spot, and hands them back in one tick; none of that changes, only the picture.
 */

const tank = (key: string, over: Partial<SpacedUnit> = {}): SpacedUnit => ({
  key,
  x: 56.5,
  z: 825,
  yaw: -Math.PI / 2,
  length: 7,
  width: 3.6,
  lane: 4,
  side: Number(key) % 2 ? 1 : 0,
  ...over,
});

/** Do two hulls of the same heading stand in each other? */
function clash(a: SpacedUnit, b: SpacedUnit, s: BattleSpacing): boolean {
  const oa = s.offset(a.key);
  const ob = s.offset(b.key);
  const dx = b.x + ob.x - a.x - oa.x;
  const dz = b.z + ob.z - a.z - oa.z;
  const fx = -Math.sin(a.yaw);
  const fz = -Math.cos(a.yaw);
  const along = Math.abs(dx * fx + dz * fz);
  const across = Math.abs(dx * -fz + dz * fx);
  return along < (a.length + b.length) / 2 - 0.3 && across < (a.width + b.width) / 2 - 0.3;
}

describe('room between battle units', () => {
  it('two tanks the battle has on one spot are drawn in lanes of their own, off the median', () => {
    const s = new BattleSpacing();
    const [a, b] = [tank('3'), tank('4')];
    s.update([a, b], 100);
    const oa = s.offset('3');
    const ob = s.offset('4');
    expect(Math.hypot(oa.x - ob.x, oa.z - ob.z)).toBeGreaterThan(3.6);
    // Across the road (they drive along x): one to each side of its middle.
    expect(oa.z * ob.z).toBeLessThan(0);
    for (const o of [oa, ob]) expect(Math.abs(o.z)).toBeGreaterThan(3);
  });

  it('a whole column on one spot, with a squad in it, stands clear of itself and near where it is', () => {
    const s = new BattleSpacing();
    const all = [1, 2, 3, 4, 5, 6].map((k) => tank(String(k)));
    all.push(tank('7', { length: 4, width: 4 }));
    s.update(all, 0);
    for (let t = 1; t < 40; t++) s.update(all, t);
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++)
        expect(clash(all[i]!, all[j]!, s), `${all[i]!.key} and ${all[j]!.key}`).toBe(false);
    for (const u of all) {
      const o = s.offset(u.key);
      expect(Math.hypot(o.x, o.z)).toBeLessThanOrEqual(SPACING_REACH);
    }
  });

  it('nothing jumps as one drives round another, and a wreck stays where it fell', () => {
    const s = new BattleSpacing();
    const wreck = tank('9', { x: 60, fixed: true });
    s.update([tank('9', { x: 60 }), tank('11', { x: 20 })], 0);
    const lay = { ...s.offset('9') };
    let last = 20 + s.offset('11').x;
    // (A tick of the battle is an eighth of a second at normal speed; frames come between.)
    for (let t = 0.25; t < 60; t += 0.25) {
      const mover = tank('11', { x: 20 + t * 1.4 });
      s.update([wreck, mover], t);
      const o = s.offset('11');
      const x = mover.x + o.x;
      expect(Math.abs(x - last), `at ${t}`).toBeLessThan(1);
      last = x;
      if (Math.abs(x - 60 - lay.x) < 5) {
        // Beside it by now, on the side of the middle of the road: the two do not touch.
        expect(Math.abs(o.z - lay.z), `beside it at ${t}`).toBeGreaterThan(3.2);
        expect(Math.abs(o.z)).toBeLessThan(Math.abs(lay.z));
      }
    }
    expect(s.offset('9')).toEqual(lay);
    // The display clock steps back a little now and then: the wreck doesn't start for the middle of the road.
    s.update([wreck, tank('11', { x: 100 })], 57);
    expect(s.offset('9')).toEqual(lay);
  });
});

describe('units going into a battle and home from it', () => {
  const pose = (id: number, x: number, z: number, doing: UnitPose['doing'], over: Partial<UnitPose> = {}) =>
    ({
      id,
      kind: 'infantry',
      x,
      y: 0,
      z,
      yaw: 0,
      pitch: 0,
      bank: 0,
      turret: 0,
      barrel: 0,
      rolled: 0,
      open: 0,
      spin: 0,
      doing,
      ...over,
    }) as UnitPose;

  it('are never seen in two places a moment apart: they shrink away where they were first', () => {
    const h = new UnitHandover();
    const seen = new Map<number, { x: number; z: number }>();
    /** What is on the field at a size anyone could see. */
    const look = (poses: UnitPose[], tick: number, battle: boolean) => {
      const drawn = h.step(poses, tick, battle).filter((d) => d.scale > 0.05);
      for (const id of new Set(drawn.map((d) => d.pose.id))) {
        const here = drawn.filter((d) => d.pose.id === id);
        expect(here, `unit ${id} once at ${tick}`).toHaveLength(1);
        const { pose: p, scale } = here[0]!;
        const was = seen.get(id);
        if (was && Math.hypot(p.x - was.x, p.z - was.z) > 10) expect(scale).toBeLessThan(0.6);
        seen.set(id, { x: p.x, z: p.z });
      }
      return drawn;
    };
    const home = () => pose(381, 421, 699, 'parked');
    for (let t = 0; t < 10; t++) look([home()], t, false);
    // Off to the street, and back 189 m away when it is over.
    for (let t = 10; t < 40; t++) look([pose(381, 280, 825, 'battle')], t, true);
    expect(look([home()], 40, false).map((d) => d.pose.x)).toEqual([280]);
    // It stands a moment on the field it won.
    expect(look([home()], 40 + HANDOVER.stay - 1, false)[0]!).toMatchObject({ scale: 1, ghost: true });
    for (let t = 41 + HANDOVER.stay; t < 100; t += 0.5) look([home()], t, false);
    const after = look([home()], 101, false);
    expect(after).toEqual([{ pose: home(), scale: 1 }]);
    expect(h.busy).toBe(false);
  });

  it('wrecks smoulder on a while after the battle, then go', () => {
    const h = new UnitHandover();
    const wreck = pose(-1_000_003, 56, 825, 'battle', { wreck: true });
    h.step([wreck], 0, true);
    expect(h.wrecks).toHaveLength(1);
    h.step([], 1, false);
    expect(h.wrecks).toHaveLength(1);
    // (The display clock, a little back.)
    h.step([], 0.5, false);
    expect(h.wrecks).toHaveLength(1);
    expect(h.step([], HANDOVER.wreck - 2, false)[0]!.scale).toBe(1);
    expect(h.step([], 1 + HANDOVER.wreck + HANDOVER.wreckOut, false)).toEqual([]);
    expect(h.wrecks).toHaveLength(0);
  });

  it('a unit trained, stood down or sent away is not a battle’s: it comes and goes as it did', () => {
    const h = new UnitHandover();
    h.step([pose(1, 0, 0, 'parked')], 0, false);
    expect(h.step([pose(2, 50, 0, 'parked')], 1, false)).toEqual([
      { pose: pose(2, 50, 0, 'parked'), scale: 1 },
    ]);
    // Out on patrol from its slot: no battle, no hand-over.
    expect(h.step([pose(2, 90, 0, 'patrol')], 2, false)).toHaveLength(1);
    // A city loaded, or a day skipped, starts clean.
    h.step([pose(2, 90, 0, 'battle')], 3, true);
    expect(h.step([pose(2, 0, 0, 'parked')], 3 + 24 * 60 + 1, false)).toHaveLength(1);
  });

  it('a unit out from its base that is given another turn shrinks away where it was, and is seen once', () => {
    const h = new UnitHandover();
    // A bomber on its way round, and a frame that took two whole seconds.
    h.step([pose(3, 0, 0, 'flying')], 0, false);
    expect(h.step([pose(3, 16, 0, 'flying')], 1, false)).toHaveLength(1);
    expect(h.step([pose(3, 272, 0, 'flying')], 17, false)).toHaveLength(1);
    // Another unit of its base sent off to a battle, and one more, while the city is paused.
    for (const at of [1200, -700])
      expect(h.step([pose(3, at, 0, 'parked')], 17, false)).toEqual([
        { pose: pose(3, at, 0, 'parked'), scale: 0 },
        { pose: pose(3, 272, 0, 'flying'), scale: 1, ghost: true },
      ]);
    for (let t = 17; t < 40; t += 0.5) {
      const seen = h.step([pose(3, -700, 0, 'parked')], t, false).filter((d) => d.scale > 0.05);
      expect(seen.length, `at ${t}`).toBeLessThanOrEqual(1);
    }
    expect(h.step([pose(3, -700, 0, 'parked')], 40, false)).toEqual([
      { pose: pose(3, -700, 0, 'parked'), scale: 1 },
    ]);
  });
});

describe('a battle’s two colours', () => {
  const num = (c: string) => parseInt(c.slice(1), 16);
  const sides = (a: number, b: number) => [{ color: a }, { color: b }];

  it('the city wears its player’s own, and the raider one that can be told from it', () => {
    const mine = num(PLAYER_COLORS[0]);
    // Elmcombe's red beside the default player's orange-red: the two looked alike.
    const [them, us] = sideColours(1, mine, sides(0xd8493f, 0x3a78c8));
    expect(us).toBe(mine);
    expect(colourDistance(them, us)).toBeGreaterThan(170);
    for (const c of PLAYER_COLORS)
      for (const rival of [0xd8493f, 0x3a78c8, 0x4b8b3b, 0xcc3333, 0x8e4fa8]) {
        const [a, d] = sideColours(1, num(c), sides(rival, 0x3a78c8));
        expect(d).toBe(num(c));
        expect(colourDistance(a, d), `${c} against ${rival.toString(16)}`).toBeGreaterThan(150);
      }
  });

  it('watching its own raid, the city is the attacker, and the town wears its own', () => {
    const record = (attacker: string, defender: string) => ({
      city: 'Wartown',
      input: { attacker: { name: attacker }, defender: { name: defender } },
    });
    expect(ourSide(null)).toBe(1);
    expect(ourSide(record('Wartown', 'Thorncliffe'))).toBe(0);
    expect(ourSide(record('Elmcombe', 'Wartown'))).toBe(1);
    expect(ourSide(record('Samford', 'Adaville'))).toBeNull();
    // Renamed since it was founded as Oldwick: the battle has that name, its record the one it has now.
    expect(ourSide(record('Elmcombe', 'Oldwick'), 'Oldwick')).toBe(1);
    expect(ourSide(record('Samford', 'Adaville'), 'Oldwick')).toBeNull();
    const mine = num(PLAYER_COLORS[0]);
    const [us, them] = sideColours(0, mine, sides(0x3a78c8, 0xd8493f));
    expect(us).toBe(mine);
    expect(colourDistance(us, them)).toBeGreaterThan(170);
    // Two friends fighting: each its own.
    expect(sideColours(null, mine, sides(0x2bb673, 0x9b5de5))).toEqual([0x2bb673, 0x9b5de5]);
  });

  it('a building they are after is green while it stands whole, and empty once it has fallen', () => {
    expect([1, 0.4, 0.1, 0].map(targetTone)).toEqual(['good', 'warn', 'bad', 'fallen']);
    const css = readFileSync('src/ui/styles/main.css', 'utf8');
    expect(css).toMatch(/\.battle-target \.bar span \{[^}]*--color-positive/);
  });

  it('the battle and viewer bars stand over the street names', () => {
    const css = readFileSync('src/ui/styles/main.css', 'utf8');
    const tokens = readFileSync('src/ui/styles/tokens.css', 'utf8');
    const layer = (rule: string) => {
      const body = css.slice(css.indexOf(`\n${rule} {`)).split('}')[0]!;
      const z = /z-index:\s*([^;]+);/.exec(body)?.[1]?.trim() ?? 'auto';
      const token = /var\((--[\w-]+)\)/.exec(z)?.[1];
      return Number(token ? new RegExp(`${token}:\\s*(\\d+)`).exec(tokens)![1] : z);
    };
    for (const bar of ['.battle-bar', '.viewer-bar'])
      expect(layer(bar), bar).toBeGreaterThan(layer('.street-labels'));
  });
});

describe('the battle drawn by the unit renderer', () => {
  it('two raiders on one spot stand a tank’s width apart, and a shot starts from the gun as drawn', () => {
    const sim = newSim({ rivals: true });
    const world = new ClientWorld(sim.snapshot());
    const road = [...world.netState.segments.values()][0]!;
    const c = world.net.curve(road.id);
    const at = c.pointAt(c.length / 2);
    const unit = (id: number): BattleUnitView => ({
      id,
      kind: 'tank',
      side: 0,
      x: at.x,
      z: at.z,
      y: 0,
      yaw: 0,
      aim: 0,
      hp: 1,
      state: 0,
    });
    world.battle = {
      id: 'b',
      step: 1,
      maxSteps: 100,
      units: [unit(-3), unit(-5)],
      shots: [],
      sides: [
        { name: 'Elmcombe', color: 0xd8493f, alive: 2, total: 2 },
        { name: 'Wartown', color: 0x3a78c8, alive: 0, total: 0 },
      ],
      targets: [],
      outcome: null,
    } satisfies BattleFrame;
    const r = new UnitRenderer(world);
    r.update(world.displayTick, new Vector3(at.x, 60, at.z + 60), 0);
    expect(r.shown).toHaveLength(2);
    const [a, b] = r.shown;
    expect(Math.hypot(a!.x - b!.x, a!.z - b!.z)).toBeGreaterThan(3.6);
    const o = r.drawnOffset(at.x, at.z);
    expect(Math.hypot(o.x, o.z)).toBeGreaterThan(1);
  });
});
