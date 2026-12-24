import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MonthLog, knownOf, type Known } from '../src/client/monthLog';
import { Paper } from '../src/client/paper';
import { ClientWorld } from '../src/client/world';
import { LANDS_WEEK, challengeFor, challengeOptions } from '../src/data/challenges';
import type { Game } from '../src/game';
import { festivalPlaces, repairFestivals, type Festivals } from '../src/sim/systems/festivals';
import { CHALLENGE_TOWN } from '../src/sim/runReplay';
import { Sim } from '../src/sim/sim';
import { nextStroke } from '../src/tools/strokes';
import { pressed } from '../src/ui/Slider';
import { buildTown, newSim, placeAlong } from './helpers';

/** What a second reading of City Life found, by somebody else who hadn't written it (December 2026). */
describe('City Life, reviewed again', () => {
  it('a challenge from before the new lands refuses the roads it always refused', () => {
    // On week 52's map this street needs its cuts moved onto land.
    const built = (week: number) => {
      const options = challengeOptions(challengeFor(52), CHALLENGE_TOWN);
      options.challenge = { ...options.challenge!, week };
      const points = [
        { x: 920, z: 220 },
        { x: 1380, z: 220 },
      ];
      return Sim.create(options).dispatch({ type: 'buildRoad', road: 'street', points }).ok;
    };
    expect(built(52)).toBe(false);
    expect(built(LANDS_WEEK)).toBe(true);
  });

  it('a festival isn’t held in a park no road reaches', () => {
    const sim = newSim({ disasters: false, sandbox: true });
    buildTown(sim);
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    const near = festivalPlaces(sim).length;
    // A street of its own, joined to nothing, with a park on it.
    let park: number | null = null;
    for (let z = 200; z < 1900 && park === null; z += 60)
      for (let x = 200; x < 1700 && park === null; x += 60) {
        const points = [
          { x, z },
          { x: x + 120, z },
        ];
        const before = new Set(sim.state.net.segments.keys());
        if (!sim.dispatch({ type: 'buildRoad', road: 'street', points }).ok) continue;
        const own = [...sim.state.net.segments.keys()].filter((id) => !before.has(id));
        if (own.length === 1 && !sim.isSegmentConnected(own[0]!))
          park = placeAlong(sim, 'park_small', own[0]!);
      }
    expect(park).not.toBeNull();
    expect(festivalPlaces(sim).map((c) => c.id)).not.toContain(park);
    expect(festivalPlaces(sim)).toHaveLength(near);
  });

  it('a save whose festivals are damaged opens without them', () => {
    for (const bad of [undefined, null, 7, [], 'x']) {
      const f = { choice: bad, last: bad } as unknown as Festivals;
      repairFestivals(f);
      expect(f).toMatchObject({ choice: {}, last: {} });
    }
    const f = { choice: { townday: null }, last: { townday: null } } as unknown as Festivals;
    repairFestivals(f);
    expect(f).toMatchObject({ choice: {}, last: {} });
  });

  it('no two strokes share a number, whichever brushes they are of', () => {
    expect(new Set([nextStroke(), nextStroke(), nextStroke()]).size).toBe(3);
    for (const file of readdirSync('src/tools')) {
      const text = readFileSync(`src/tools/${file}`, 'utf8');
      const given = [...text.matchAll(/this\.stroke = ([^;]+);/g)].map((m) => m[1]);
      for (const g of given) expect(['0', 'nextStroke()'], file).toContain(g);
      if (file !== 'strokes.ts') expect(text, file).not.toMatch(/stroke\w*\+\+|\+\+[\w.]*stroke/i);
    }
  });

  it('the closed month is told with the buildings that stood as it began', () => {
    const sim = newSim({ disasters: false });
    const world = new ClientWorld(sim.snapshot());
    const known = knownOf(world);
    const log = new MonthLog(world.stats, known);
    // The town's first clinic, built in the month that now closes.
    known.civics.set(1, { def: 'clinic', x: 0, z: 0 });
    let told: Known | null = null;
    const paper = Object.assign(Object.create(Paper.prototype) as object, {
      game: { world } as Game,
      log,
      known,
      room: { closed() {} },
      press: Promise.resolve(),
      write: (_k: number, _l: MonthLog, then: Known) => ((told = then), Promise.resolve(null)),
    });
    Paper.prototype.month.call(paper as unknown as Paper, 0);
    return paper.press.then(() => {
      expect(told!.had.get('clinic') ?? 0).toBe(0);
      expect(known.had.get('clinic')).toBe(1);
    });
  });

  it('− and + do nothing beside a slider that is switched off', () => {
    const p = { min: 0, max: 1, step: 0.25 };
    expect(pressed(p, 0.5, 1)).toBe(0.75);
    expect(pressed(p, 1, 1)).toBeNull();
    expect(pressed({ ...p, disabled: true }, 0.5, 1)).toBeNull();
  });
});
