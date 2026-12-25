import { describe, expect, it } from 'vitest';
import { decodeSave, encodeSave } from '../src/client/saves';
import { CIVIC, CIVIC_DEFS } from '../src/data/civic';
import { challengeFor, challengeOptions } from '../src/data/challenges';
import { MILESTONES } from '../src/data/progression';
import { ANIMALS, ANIMAL_INFO, ZOO, ZOO_DEFS, ZOO_NAMES } from '../src/data/zoo';
import { battleLayout } from '../src/sim/battle/layout';
import { simRefusal, type SharedRules, type Stakes } from '../src/sim/rules';
import type { SaveFile } from '../src/sim/save';
import { Sim } from '../src/sim/sim';
import { monthlyRates } from '../src/sim/systems/economy';
import { zooDetails, zooDraw, zooLook, zooPieces } from '../src/sim/systems/zoo';
import { joinedPieces, touches, zooSpots } from '../src/sim/world/zooPlan';
import { rectsOverlap } from '../src/sim/geom';
import { civicRect } from '../src/sim/world/civic';
import { buildTown, connectPoint, newSim, road } from './helpers';
import { addPiece, layZoo, placeGate, zooTurn } from './zooTown';

const packed = (sim: Sim): SaveFile => decodeSave(encodeSave(sim.save()));

/** A city with room for a zoo, everything open and money no matter. */
function park(seed = 'zoo', sandbox = true) {
  const sim = newSim({ seed, sandbox });
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'setWeather', seasons: false, intensity: 0 });
  const c = connectPoint(sim);
  road(sim, [c, { x: c.x + 620, z: c.z }], 'avenue');
  return sim;
}

describe('what a zoo is made of', () => {
  it('is a gate, twelve animals, a keeper’s house and a snack stall, that fit one another', () => {
    expect(ANIMAL_INFO.map((a) => a.id)).toEqual([...ANIMALS]);
    expect(new Set(ZOO_DEFS.map((d) => d.id)).size).toBe(ANIMALS.length + 3);
    for (const d of ZOO_DEFS) {
      expect(CIVIC.get(d.id)).toBe(d);
      expect(d.w % ZOO.step, d.id).toBe(0);
      expect(d.d % ZOO.step, d.id).toBe(0);
      expect(
        MILESTONES.some((m) => m.population === d.unlockPopulation),
        d.id,
      ).toBe(true);
      expect(d.upkeep, d.id).toBeGreaterThan(0);
    }
    // The owner's own.
    expect(ANIMALS).toEqual(expect.arrayContaining(['kangaroo', 'echidna', 'koala']));
    expect(new Set(ZOO_NAMES).size).toBe(ZOO_NAMES.length);
    // Every other building is as it was: none of them is a piece of a zoo.
    expect(CIVIC_DEFS.filter((d) => d.zoo).length).toBe(ZOO_DEFS.length);
  });
});

describe('laying a zoo out', () => {
  it('starts with the gate, and every other piece joins on to it', () => {
    const sim = park();
    const c = connectPoint(sim);
    const alone = {
      type: 'placeBuilding',
      def: 'zoo_lion',
      x: c.x + 200,
      z: c.z - 80,
      angle: 0,
      side: 1,
    } as const;
    expect(sim.preview(alone)).toMatchObject({
      ok: false,
      reason: 'A zoo starts with its gate: build that first',
    });
    const gate = placeGate(sim);
    expect(sim.preview(alone)).toMatchObject({
      ok: false,
      reason: 'It goes right beside your zoo, square to it',
    });
    const lions = addPiece(sim, 'zoo_lion');
    const at = sim.state.civics.get(lions)!;
    // Straight ahead through the gate, as high as it, with no road of its own.
    expect(touches(sim.state.civics.get(gate)!, at)).toBe(true);
    expect(at.y).toBeCloseTo(sim.state.civics.get(gate)!.y, 1);
    expect(
      sim.preview({ type: 'placeBuilding', def: 'zoogate', x: at.x, z: at.z, angle: 0, side: 1 }),
    ).toMatchObject({
      ok: false,
    });
    // Past the lions there is room for more, and what stands askew isn't joined.
    const next = zooSpots(zooPieces(sim.state), 'zoo_panda');
    expect(next.length).toBeGreaterThan(8);
    expect(sim.preview({ type: 'placeBuilding', def: 'zoo_panda', ...next[0]!, angle: 0.4 }).ok).toBe(false);
  });

  it('offers only places that touch the zoo and lie clear of it, and a big one still fits together', () => {
    const sim = park();
    const { pens } = layZoo(sim);
    const pieces = zooPieces(sim.state);
    expect(joinedPieces(pieces).size).toBe(pieces.length);
    expect(pens).toHaveLength(12);
    for (const def of ['zoo_panda', 'zookeeper'])
      for (const at of zooSpots(pieces, def)) {
        const here = { def, ...at };
        expect(pieces.some((p) => touches(p, here))).toBe(true);
        expect(pieces.every((p) => !rectsOverlap(civicRect(here, 0.5), civicRect(p)))).toBe(true);
      }
    // All on one level, however the ground was.
    const ys = pieces.map((p) => p.y);
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(0.05);
    for (const p of pieces) expect(Math.abs(sim.terrain.heightAt(p.x, p.z) - p.y)).toBeLessThan(0.05);
  });

  it('is undone and done again piece by piece, and keeps its gate while there is something behind it', () => {
    const sim = park();
    const before = sim.hash();
    const gate = placeGate(sim);
    const at = sim.state.civics.get(gate)!;
    const pen = addPiece(sim, 'zoo_penguin');
    const both = sim.hash();
    const away = { x: at.x + 160, z: at.z, angle: at.angle, side: at.side };
    expect(sim.preview({ type: 'moveBuilding', id: gate, ...away })).toMatchObject({
      ok: false,
      reason: expect.stringMatching(/stays with its zoo/),
    });
    sim.dispatch({ type: 'undo' });
    expect(sim.state.civics.has(pen)).toBe(false);
    sim.dispatch({ type: 'redo' });
    expect(sim.hash()).toBe(both);
    sim.dispatch({ type: 'undo' });
    sim.dispatch({ type: 'undo' });
    expect(sim.hash()).toBe(before);
  });

  it('has an end: a city’s zoo is never bigger than the game can draw', () => {
    const sim = park();
    layZoo(
      sim,
      Array.from({ length: ZOO.most }, (_, i) => ANIMALS[i % 12]!),
      { keepers: 0, stalls: 0 },
    );
    expect(() => addPiece(sim, 'zoo_lion')).toThrow(/as big as a zoo gets/);
    expect(() => addPiece(sim, 'zookeeper')).not.toThrow();
  });
});

describe('visitors, money and mood', () => {
  it('opens within the hour, is told of once, and pays', () => {
    const sim = park();
    const { gate } = layZoo(sim, ['penguin', 'kangaroo'], { stalls: 0 });
    expect(sim.state.zoo).toBeUndefined();
    sim.events.length = 0;
    zooTurn(sim);
    expect(sim.events.filter((e) => e.kind === 'zooOpened')).toEqual([{ kind: 'zooOpened', id: gate }]);
    const z = sim.state.zoo!;
    expect(z).toMatchObject({ gate, open: 2, waiting: 0, kinds: 2 });
    expect(z.guests).toBeGreaterThan(50);
    expect(z.tickets).toBe(z.guests * ZOO.ticket);
    expect(sim.state.tourism.visitors).toBe(Math.round(z.guests * ZOO.tourists));
    expect(monthlyRates(sim).zoo).toBe(z.tickets);
    sim.events.length = 0;
    zooTurn(sim, 3);
    expect(sim.events.some((e) => e.kind === 'zooOpened')).toBe(false);
  });

  it('does better with more kinds than with more of one, and with keepers and stalls enough', () => {
    const guests = (animals: Parameters<typeof layZoo>[1], o?: Parameters<typeof layZoo>[2]) => {
      const sim = park();
      sim.state.totals.population = 20_000;
      layZoo(sim, animals, o);
      const look = zooLook(sim)!;
      return { draw: zooDraw(look, 0), look, gate: zooDetails(sim, look.gate)! };
    };
    const same = guests(['lion', 'lion', 'lion', 'lion', 'lion', 'lion']);
    const mixed = guests(['lion', 'penguin', 'turtle', 'echidna', 'kangaroo', 'flamingo']);
    expect(mixed.draw).toBeGreaterThan(1.8 * same.draw);
    // Two enclosures have the gate's keeper; the others wait, oldest first.
    const short = guests(['lion', 'penguin', 'turtle', 'panda'], { keepers: 0 });
    expect(short.look.open.map((c) => c.def)).toEqual(['zoo_lion', 'zoo_penguin']);
    expect(short.look.waiting.map((c) => c.def)).toEqual(['zoo_turtle', 'zoo_panda']);
    expect(short.gate.waiting).toBe(2);
    const cared = guests(['lion', 'penguin', 'turtle', 'panda'], { keepers: 1 });
    expect(cared.gate.fine).toBeGreaterThan(1.3 * short.gate.fine);
    const hungry = guests(['lion', 'penguin', 'turtle', 'panda'], { keepers: 1, stalls: 0 });
    expect(cared.gate.fine).toBeGreaterThan(hungry.gate.fine);
  });

  it('has fewer visitors in the rain, and none with its road cut off', () => {
    const sim = park();
    const { gate, pens } = layZoo(sim, ['penguin', 'lion']);
    zooTurn(sim);
    const fine = sim.state.zoo!.guests;
    sim.dispatch({ type: 'cheat', cheat: 'weather', kind: 'rain', strength: 1, hours: 6 });
    zooTurn(sim);
    expect(sim.state.zoo!.guests).toBeLessThan(0.6 * fine);
    expect(sim.state.zoo!.guests).toBeGreaterThan(0);
    const seg = sim.state.civics.get(gate)!.access!.seg;
    sim.state.civics.get(gate)!.access = null;
    zooTurn(sim);
    expect(sim.state.zoo).toMatchObject({ guests: 0, tickets: 0, glad: 0 });
    expect(zooDetails(sim, sim.state.civics.get(pens[0]!)!)).toMatchObject({ open: false, why: 'road' });
    sim.state.civics.get(gate)!.access = { seg, s: 10 };
  });

  it('pleases the neighbours, the nearer and the more kinds the better', () => {
    const sim = newSim({ seed: 'zoo', sandbox: true });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    buildTown(sim, { length: 480, streets: 3 });
    for (let i = 0; i < 60 * 24 * 3; i++) sim.step();
    layZoo(sim, ['penguin', 'lion', 'turtle', 'echidna', 'koala', 'monkey']);
    zooTurn(sim, 2);
    const gate = sim.state.civics.get(sim.state.zoo!.gate)!;
    const homes = [...sim.state.buildings.values()].filter((b) => b.zone === 1);
    expect(homes.length).toBeGreaterThan(5);
    const lift = (b: (typeof homes)[number]) =>
      sim.buildingDetails(b.id)!.factors.find((f) => f.label === 'Zoo nearby')?.value ?? 0;
    const far = (b: (typeof homes)[number]) => Math.hypot(b.x - gate.x, b.z - gate.z);
    homes.sort((a, b) => far(a) - far(b));
    expect(lift(homes[0]!)).toBeGreaterThan(0.03);
    expect(lift(homes[0]!)).toBeLessThanOrEqual(ZOO.mood);
    expect(lift(homes.at(-1)!)).toBeLessThanOrEqual(lift(homes[0]!));
  });

  it('is forgotten when the last of it is gone', () => {
    const sim = park();
    const { gate, pens } = layZoo(sim, ['penguin']);
    zooTurn(sim);
    sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: gate } });
    zooTurn(sim);
    expect(sim.state.zoo).toBeUndefined();
    // The penguins are still there, and open again as soon as there is a gate beside them.
    expect(zooDetails(sim, sim.state.civics.get(pens[0]!)!)).toMatchObject({ joined: false, why: 'gate' });
    sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: pens[0]! } });
    zooTurn(sim);
    expect('zoo' in sim.state).toBe(false);
  });
});

describe('an enclosure’s own command', () => {
  it('has another animal move in for the difference, and its star renamed for nothing', () => {
    const sim = park('zoo', false);
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 200_000 });
    const { pens } = layZoo(sim, ['turtle']);
    const pen = pens[0]!;
    const c = sim.state.civics.get(pen)!;
    const money = sim.state.treasury;
    const before = sim.hash();
    expect(sim.dispatch({ type: 'zooPen', civic: pen, name: 'Biscuit' })).toMatchObject({
      ok: true,
      cost: 0,
    });
    expect(c.star).toBe('Biscuit');
    expect(sim.civicData(c).star).toBe('Biscuit');
    const swap = { type: 'zooPen', civic: pen, animal: 'panda' } as const;
    const price = sim.preview(swap);
    expect(price.ok && price.cost).toBeGreaterThan(20_000);
    expect(sim.state.treasury).toBe(money);
    expect(sim.dispatch(swap).ok).toBe(true);
    expect(c).toMatchObject({ def: 'zoo_panda', star: 'Biscuit', cost: 26_000 });
    expect(sim.state.treasury).toBe(money - (price.ok ? price.cost! : 0));
    // Smaller animals for bigger ones: some money back.
    const back = sim.preview({ type: 'zooPen', civic: pen, animal: 'echidna' });
    expect(back.ok && back.cost).toBeLessThan(0);
    expect(sim.history.undo.at(-1)!.label).toBe('new animal');
    sim.dispatch({ type: 'undo' });
    expect(sim.state.civics.get(pen)).toMatchObject({ def: 'zoo_turtle', star: 'Biscuit' });
    sim.dispatch({ type: 'undo' });
    expect(sim.hash()).toBe(before);
  });

  it('takes no name that isn’t on the list, and nothing that is no enclosure', () => {
    const sim = park();
    const { gate, pens } = layZoo(sim, ['turtle']);
    const say = (cmd: object) => sim.dispatch({ type: 'zooPen', ...cmd } as never);
    expect(say({ civic: pens[0], name: 'Something rude' })).toMatchObject({ ok: false });
    expect(say({ civic: gate, name: 'Biscuit' })).toMatchObject({
      ok: false,
      reason: 'That is no enclosure',
    });
    expect(say({ civic: 999_999, animal: 'panda' }).ok).toBe(false);
    expect(say({ civic: pens[0], animal: 'dragon' }).ok).toBe(false);
    expect(say({ civic: pens[0], animal: 'turtle' }).ok).toBe(false);
  });

  it('takes no model of a player’s own in an enclosure, where the animals know their way, but its other buildings do', () => {
    const sim = park();
    const { gate, pens } = layZoo(sim, ['turtle']);
    const look = '0123456789abcdef';
    expect(sim.dispatch({ type: 'setLook', civic: pens[0]!, look })).toMatchObject({ ok: false });
    expect(sim.state.civics.get(pens[0]!)!.look).toBeUndefined();
    expect(sim.dispatch({ type: 'setLook', civic: gate, look }).ok).toBe(true);
  });

  it('in a shared city anyone may join in, but not turn out what another built', () => {
    const rules: SharedRules = { host: 1, perms: { 2: [] }, spendLimit: null };
    const by = (builder?: number): Stakes => ({
      builder: () => builder,
      road: () => undefined,
      movesRules: () => false,
      cost: 0,
    });
    const place = { type: 'placeBuilding', def: 'zoo_lion', x: 0, z: 0, angle: 0, side: 1 } as const;
    const swap = { type: 'zooPen', civic: 5, animal: 'panda' } as const;
    const name = { type: 'zooPen', civic: 5, name: 'Biscuit' } as const;
    expect(simRefusal(rules, 2, place, by(3))).toBeNull();
    expect(simRefusal(rules, 2, name, by(3))).toBeNull();
    expect(simRefusal(rules, 2, swap, by(3))).toMatch(/let you change the animals others chose/);
    // What was there when the room opened is on nobody's record: it is the host's.
    expect(simRefusal(rules, 2, swap, by())).toMatch(/let you change the animals others chose/);
    expect(simRefusal(rules, 2, swap, by(2))).toBeNull();
    expect(simRefusal(rules, 1, swap, by(3))).toBeNull();
  });
});

describe('what a zoo leaves alone', () => {
  it('is saved and opened again as it was, and mended if a file is wrong', () => {
    const sim = park();
    const { pens } = layZoo(sim, ['penguin', 'lion', 'monkey']);
    sim.dispatch({ type: 'zooPen', civic: pens[1]!, name: 'Sir Nibbles' });
    zooTurn(sim);
    const back = Sim.fromSave(packed(sim));
    expect(back.hash()).toBe(sim.hash());
    back.testMode = true;
    for (let i = 0; i < 180; i++) {
      sim.step();
      back.step();
    }
    expect(back.hash()).toBe(sim.hash());
    const s = Sim.fromSave(packed(sim));
    s.state.zoo = { gate: -3, guests: Number.NaN } as never;
    s.state.civics.get(pens[1]!)!.star = 'Something rude';
    const mended = Sim.fromSave(packed(s));
    expect(mended.state.zoo).toBeUndefined();
    expect(mended.state.civics.get(pens[1]!)!.star).toBeUndefined();
  });

  it('a town without one has no trace of it', () => {
    const sim = newSim({ seed: 'zoo' });
    buildTown(sim, { length: 300, streets: 2 });
    for (let i = 0; i < 60 * 30; i++) sim.step();
    expect('zoo' in sim.state).toBe(false);
    expect(JSON.stringify(monthlyRates(sim))).not.toContain('zoo');
    expect([...sim.state.civics.values()].some((c) => 'star' in c)).toBe(false);
  });

  it('is not for weekly challenges or scenarios', () => {
    const sim = Sim.create(challengeOptions(challengeFor(80), 'Weekly'));
    sim.testMode = true;
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    const c = connectPoint(sim);
    expect(
      sim.preview({ type: 'placeBuilding', def: 'zoogate', x: c.x + 60, z: c.z - 20, angle: 0, side: 1 }),
    ).toMatchObject({ ok: false, reason: 'No zoo in this challenge' });
  });

  it('nobody fires at', () => {
    const sim = newSim({ seed: 'zoo', sandbox: true, rivals: true });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    const c = connectPoint(sim);
    road(sim, [c, { x: c.x + 400, z: c.z }], 'avenue');
    const { pens } = layZoo(sim, ['penguin']);
    const field = battleLayout(sim, { target: 'military' } as never);
    expect(JSON.stringify(field)).not.toContain(`"id":${pens[0]!},`);
  });
});
