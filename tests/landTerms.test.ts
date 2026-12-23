import { beforeAll, describe, expect, it } from 'vitest';
import { CIVIC } from '../src/data/civic';
import { lifeReady } from '../src/data/cityLife';
import { LAND_TERMS, defOn, milestoneBlurb } from '../src/data/lands';
import { MILESTONES } from '../src/data/progression';
import { unlocksAt } from '../src/data/unlocks';
import { GRID_CELL, MAP_PRESETS, SHORE_HEIGHT, type MapPreset } from '../src/data/world';
import { TIPS, TUTORIAL, cardWords } from '../src/client/tutorial';
import type { Game } from '../src/game';
import { givesHere } from '../src/tools/placeTool';
import { DMath } from '../src/sim/dmath';
import { Sim } from '../src/sim/sim';
import { advise } from '../src/sim/systems/advisors';
import { pierLanding } from '../src/sim/systems/ferries';
import { extractionPerDay } from '../src/sim/systems/specialisations';
import { winterOutlook } from '../src/sim/systems/utilities';
import { thoughts } from '../src/sim/systems/thoughts';
import { TICKS_PER_HOUR, TICKS_PER_MONTH } from '../src/sim/time';
import { awayDir, findAccess, resourceRichness, roadEndPose } from '../src/sim/world/civic';
import { buildTown, connectPoint, placeAlong, road, roadsidePose } from './helpers';

/**
 * What playing the two new lands from the main menu showed (December 2026): nothing of a land's own to save up
 * for until 2,000 or 10,000 residents, a ferry pier that would not go where a road runs down to the shore, a
 * winter that needed heating on a warm island, a plough promised where it never snows, and a street 10 m short
 * of the next one told to take a ferry.
 */
const OLD: MapPreset[] = ['river', 'coast', 'lakes', 'highlands'];
const city = (preset: MapPreset, seed = 'isle2') => {
  const sim = Sim.create({ seed, preset, disasters: false });
  sim.testMode = true;
  return sim;
};

describe.skipIf(!lifeReady('lands') || !lifeReady('water'))('a land’s own buildings', () => {
  it('open early and cost their own on the islands and in the desert, and nowhere else', () => {
    for (const p of OLD) expect(city(p).land, p).toBeUndefined();
    for (const id of CIVIC.keys()) expect(defOn(undefined, CIVIC.get(id)!)).toBe(CIVIC.get(id));
    expect([city('islands').land, city('desert').land]).toEqual(['islands', 'desert']);
    for (const [land, terms] of Object.entries(LAND_TERMS))
      for (const [id, t] of Object.entries(terms)) {
        const def = CIVIC.get(id)!;
        // Every one opens with a milestone, sooner than elsewhere, and is no dearer.
        expect(MILESTONES.map((m) => m.population)).toContain(t.unlockPopulation);
        expect(t.unlockPopulation!, `${land} ${id}`).toBeLessThan(def.unlockPopulation);
        expect(t.cost ?? def.cost).toBeLessThanOrEqual(def.cost);
      }
  });

  it('are what the City panel says comes next, first on its list, and no plough is promised', () => {
    expect(unlocksAt(800, false, 'islands')[0]).toBe('Ferry pier');
    expect(unlocksAt(2_000, false, 'islands')).not.toContain('Ferry pier');
    expect(unlocksAt(800, false, 'desert')[0]).toBe('Oil well');
    expect(unlocksAt(10_000, false, 'desert')).not.toContain('Oil well');
    expect(unlocksAt(2_000)).toContain('Ferry pier');
    expect(unlocksAt(10_000)).toContain('Oil well');
    expect(milestoneBlurb(1)).toBe(MILESTONES[1]!.blurb);
    expect(milestoneBlurb(1)).toMatch(/plough/);
    for (const land of ['islands', 'desert'] as const) {
      MILESTONES.forEach((_, k) => expect(milestoneBlurb(k, land)).not.toMatch(/snow|plough/));
      expect(unlocksAt(800, false, land)).not.toContain('Public works depot');
    }
  });

  it('an oil well goes on the desert’s oil at 800 residents, for its price there, and pays for itself in two years', () => {
    const sim = city('desert', 'dune');
    const def = CIVIC.get('oilwell')!;
    const here = sim.defHere(def);
    const c = connectPoint(sim);
    // The nearest rich spot a road can be run to.
    let spot: { x: number; z: number; d: number } | null = null;
    for (let x = c.x + 60; x < c.x + 900; x += GRID_CELL)
      for (let z = c.z - 700; z < c.z + 700; z += GRID_CELL) {
        const rich = resourceRichness(sim, 'oil', { x, z, hw: 12, hd: 12, angle: 0 });
        const d = DMath.hypot(x - c.x, z - c.z);
        if (rich > 0.9 && sim.terrain.heightAt(x, z) > 7 && (!spot || d < spot.d)) spot = { x, z, d };
      }
    expect(spot).not.toBeNull();
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 200_000 });
    const from = { x: spot!.x - 60, z: spot!.z + 18 };
    const seg = sim.dispatch({
      type: 'buildRoad',
      road: 'street',
      points: [from, { x: spot!.x + 60, z: spot!.z + 18 }],
    });
    expect(seg.ok).toBe(true);
    const pose = roadsidePose(sim, seg.ok ? seg.created![0]! : 0, 60, 1, def.d);
    const cmd = { type: 'placeBuilding' as const, def: 'oilwell', ...pose };
    expect(sim.preview(cmd)).toMatchObject({ ok: false, reason: 'Unlocks at 800 residents' });
    sim.state.progress.peak = 800;
    const said = sim.preview(cmd);
    const told = said.ok ? (said.info!.sells as number) : 0;
    expect(givesHere(said)).toBe(` · pays about $${told.toLocaleString('en-US')} a month here`);
    const before = sim.state.treasury;
    const r = sim.dispatch(cmd);
    expect(r.ok ? 'ok' : r.reason).toBe('ok');
    const paid = before - sim.state.treasury;
    expect(paid).toBeGreaterThanOrEqual(here.cost);
    expect(paid).toBeLessThan(here.cost + 1_500);
    const well = sim.state.civics.get(r.ok ? r.created![0]! : 0)!;
    const day = extractionPerDay(sim, well);
    // (The place tool said so first.)
    expect(told).toBeCloseTo(day * here.resource!.price, -1);
    expect(day).toBeGreaterThan(CIVIC.get('oilwell')!.resource!.perDay);
    // (A game day is a month.)
    const net = day * here.resource!.price - def.upkeep;
    expect(here.cost / net).toBeLessThan(24);
    // (Nor a money machine: slower than homes, which are back in about half a year.)
    expect(here.cost / net).toBeGreaterThan(12);
  });
});

describe.skipIf(!lifeReady('lands') || !lifeReady('water'))('a pier where a road ends', () => {
  it('goes straight on out from it, facing it, on every shore a road runs down to', () => {
    // Its pose is the road's end carried on, whichever way the road points and whichever end it is.
    const sim = city('islands');
    const c = connectPoint(sim);
    const def = CIVIC.get('ferrypier')!;
    const id = road(sim, [c, { x: c.x + 160, z: c.z + 60 }]).created!.at(-1)!;
    const seg = sim.net.segment(id);
    const last = sim.net.node(seg.b).x > sim.net.node(seg.a).x ? 1 : 0;
    const pose = roadEndPose(sim.net, id, last, def.d);
    const end = sim.net.node(last ? seg.b : seg.a);
    const away = awayDir(pose.angle, pose.side);
    const len = DMath.hypot(160, 60);
    expect([away.x, away.z].map((v) => Math.round(v * 100) / 100)).toEqual(
      [160 / len, 60 / len].map((v) => Math.round(v * 100) / 100),
    );
    expect(DMath.hypot(pose.x - end.x, pose.z - end.z)).toBeCloseTo(sim.net.halfWidth(id) + 12.5, 1);
    expect(findAccess(sim, { ...pose, def: 'ferrypier' })?.seg).toBe(id);
  });

  it('needs a road on dry land: not one out on a bridge, nor none at all', () => {
    const sim = city('islands');
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    const c = connectPoint(sim);
    const p = sim.preview({
      type: 'placeBuilding',
      def: 'ferrypier',
      x: c.x + 300,
      z: c.z + 200,
      angle: 0,
      side: 1,
    });
    expect(p.ok ? '' : p.reason).toMatch(/run one down to the water/);
  });

  it('nearly every street run down to the shore of an island takes one, however near the water it stops', () => {
    let tried = 0;
    let fits = 0;
    for (const seed of ['isle2', 'open1', 'fhyr6a']) {
      const sim = city('islands', seed);
      sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
      sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 900_000 });
      const c = connectPoint(sim);
      const mid = { x: c.x + 420, z: c.z };
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        const u = { x: DMath.cos(a), z: DMath.sin(a) };
        // Out from the middle of the first island to its shore, as a player drags a road to the beach.
        let d = 60;
        while (d < 900 && sim.terrain.heightAt(mid.x + u.x * d, mid.z + u.z * d) >= SHORE_HEIGHT) d += 2;
        const shore = { x: mid.x + u.x * d, z: mid.z + u.z * d };
        if (d >= 900 || shore.x < 160 || shore.x > 1_900 || shore.z < 120 || shore.z > 1_900) continue;
        const short = 4 + (k % 4) * 5;
        const to = { x: mid.x + u.x * (d - short), z: mid.z + u.z * (d - short) };
        const from = { x: mid.x + u.x * (d - 70), z: mid.z + u.z * (d - 70) };
        const r = sim.dispatch({ type: 'buildRoad', road: 'street', points: [from, to] });
        if (!r.ok) continue;
        const id = r.created!.at(-1)!;
        const s = sim.net.segment(id);
        const b = sim.net.node(s.b);
        const end = DMath.hypot(b.x - to.x, b.z - to.z) < 4 ? 1 : 0;
        const pose = roadEndPose(sim.net, id, end, CIVIC.get('ferrypier')!.d);
        tried++;
        const p = sim.dispatch({ type: 'placeBuilding', def: 'ferrypier', ...pose });
        if (!p.ok) continue;
        fits++;
        expect(pierLanding(sim, sim.state.civics.get(p.created![0]!)!)).not.toBeNull();
      }
    }
    console.log(`[lands] ${fits} of ${tried} streets to the shore take a pier at their end`);
    expect(tried).toBeGreaterThan(20);
    expect(fits / tried).toBeGreaterThan(0.85);
  });
});

describe.skipIf(!lifeReady('lands'))('what the advisors say on the new lands', () => {
  let islands: Sim;
  beforeAll(() => {
    islands = city('islands');
  });

  it('no winter to heat for on a warm island; the desert’s nights are cold, and so is an ash winter anywhere', () => {
    expect(winterOutlook(islands)).toBeNull();
    expect(winterOutlook(city('desert'))).not.toBeNull();
    for (const p of OLD) expect(winterOutlook(city(p)), p).not.toBeNull();
    const ash = city('islands');
    ash.state.weather.winters = [{ id: 'x', from: ash.state.tick - 6 * TICKS_PER_MONTH, depth: 1 }];
    expect(winterOutlook(ash)).not.toBeNull();
  });

  it('a street a few metres short of the next is told to join it, not to take a ferry', () => {
    const cut = (gap: { x: number; z: number }) => {
      const sim = city('islands');
      const c = connectPoint(sim);
      road(sim, [c, { x: c.x + 240, z: c.z }]);
      const x = c.x + 120 + gap.x;
      road(sim, [
        { x, z: c.z + gap.z },
        { x, z: c.z + gap.z + 90 },
      ]);
      return advise(sim).find((a) => /can.t reach the highway/.test(a.title))!.text;
    };
    expect(cut({ x: 0, z: 30 })).toMatch(/Draw a road/);
    expect(cut({ x: 0, z: 30 })).not.toMatch(/ferry/);
  });
});

describe.skipIf(!lifeReady('lands'))('what residents say of the land they live on', () => {
  const LOCAL =
    /sea from our kitchen|wouldn’t swap|bought a boat|coconut|Washed the car|shady side|cactus|stars from/;
  const said = (preset: MapPreset) => {
    const sim = city(preset, 'open1');
    buildTown(sim);
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 400_000 });
    const roads = [...sim.state.net.segments.values()].filter((g) => g.type === 'street').map((g) => g.id);
    for (const def of ['wind', 'wind', 'wind', 'pump', 'pump', 'septic', 'septic', 'clinic', 'park_small'])
      roads.some((id) => {
        try {
          return placeAlong(sim, def, id) > 0;
        } catch {
          return false;
        }
      });
    sim.advance(2 * TICKS_PER_MONTH);
    const out = new Set<string>();
    for (let h = 0; h < 48; h++) {
      sim.advance(TICKS_PER_HOUR);
      for (const t of thoughts(sim)) out.add(t.text);
    }
    return [...out];
  };

  it('now and then, on the islands and in the desert, and never on the four old lands', () => {
    for (const p of ['islands', 'desert'] as const) {
      const all = said(p);
      const local = all.filter((t) => LOCAL.test(t));
      expect(local.length, p).toBeGreaterThan(1);
      // (Most of what they say is still about their street.)
      expect(all.length, p).toBeGreaterThan(local.length * 1.5);
    }
    expect(said('river').filter((t) => LOCAL.test(t))).toEqual([]);
  });
});

describe.skipIf(!lifeReady('lands') || !lifeReady('water'))('what a new player is told there', () => {
  const at = (preset: MapPreset, o: { peak?: number; civics?: string[]; map?: object } = {}) =>
    ({
      world: {
        options: { preset },
        gen: { params: { land: ['islands', 'desert'].includes(preset) ? { kind: preset } : undefined } },
        civics: new Map((o.civics ?? []).map((def, k) => [k, { def }])),
        stats: { peak: o.peak ?? 0, unlockAll: false, map: o.map ?? null, weather: { climate: 'arid' } },
      },
    }) as unknown as Game;
  const words = (id: string, g: Game) =>
    cardWords(
      TUTORIAL.find((t) => t.id === id)!,
      g,
    ).text;
  const says = (id: string, g: Game) => TIPS.find((t) => t.id === id)!.when(g);

  it('the desert keeps its works off the old well, and each land’s last card says what is next there', () => {
    expect(words('jobs', at('desert'))).toMatch(/old well/);
    expect(words('jobs', at('river'))).not.toMatch(/well/);
    expect(words('finish', at('islands'))).toMatch(/next island/);
    expect(words('finish', at('desert'))).toMatch(/oil well/);
    for (const p of MAP_PRESETS.map((m) => m.id).filter((id) => OLD.includes(id)))
      expect(words('finish', at(p))).toMatch(/Try Scenarios/);
    expect(words('finish', at('islands', { map: { name: 'Mine' } }))).toMatch(/Try Scenarios/);
  });

  it('the next island and the oil come up as soon as they open, before the general advice', () => {
    expect(says('nextIsland', at('islands', { peak: 799 }))).toBe(false);
    expect(says('nextIsland', at('islands', { peak: 800 }))).toBe(true);
    expect(says('nextIsland', at('islands', { peak: 800, civics: ['ferrypier'] }))).toBe(false);
    expect(says('desertOil', at('desert', { peak: 799 }))).toBe(false);
    expect(says('desertOil', at('desert', { peak: 800 }))).toBe(true);
    expect(says('desertOil', at('desert', { peak: 800, civics: ['oilwell'] }))).toBe(false);
    expect(says('desertOil', at('river', { peak: 90_000 }))).toBe(false);
    const ids = TIPS.map((t) => t.id);
    for (const id of ['nextIsland', 'desertOil', 'desertWater']) {
      expect(ids.indexOf(id), id).toBeLessThan(ids.indexOf('region'));
      expect(TIPS.find((t) => t.id === id)!.text.split(/\s+/).length, id).toBeLessThanOrEqual(56);
    }
  });
});
