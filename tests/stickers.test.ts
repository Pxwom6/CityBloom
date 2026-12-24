import { readFileSync } from 'node:fs';
import type { InstancedMesh, Mesh } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { cleanStickers, figureWords, newlyWon, stickerFigure, stickerProgress } from '../src/client/stickers';
import { decodeSave } from '../src/client/saves';
import { CIVIC } from '../src/data/civic';
import { ACHIEVEMENTS } from '../src/data/achievements';
import {
  ALL_STICKERS,
  LOOKS,
  LOOK_KINDS,
  PAGE_COUNTS,
  PAGE_SETS,
  STICKERS,
  STICKER_FACTS,
  STICKER_PAGES,
  type StickerFact,
} from '../src/data/stickers';
import {
  FLAGS,
  ROOF_UNIFORM,
  benchPaint,
  busPaint,
  carPaints,
  flagPieces,
  lampShape,
  lookVersion,
  wearLooks,
} from '../src/render/looks';
import { RoadRenderer } from '../src/render/roads';
import { StreetLightRenderer } from '../src/render/streetLights';
import { StreetProps } from '../src/render/streetProps';
import { Sim } from '../src/sim/sim';
import { stickerFacts, type StickerFacts } from '../src/sim/systems/stickerFacts';
import { sandyCell } from '../src/sim/systems/waterLeisure';
import { TICKS_PER_HOUR, TICKS_PER_MONTH } from '../src/sim/time';
import { Player } from '../src/sim/ai/mayor';
import { FESTIVALS } from '../src/data/festivals';
import { GRID_CELL, GRID_RES } from '../src/data/world';
import { roadsidePose } from '../src/sim/world/civic';
import { ART } from '../src/ui/stickerArt';
import { worldOf } from './drawn';
import { buildTown, connectPoint, newSim, placeAlong, road } from './helpers';
import { trainCorridor, tramCorridor } from './railTown';
import { stadiumTown } from './stadiumTown';
import { twoDistricts } from './trafficTown';
import { addUnit, friendTakesPlace, rivals, treaty, warCity } from './war/economyHelpers';
import { islandTown } from './waterTown';
import { addPiece, layZoo, zooTurn } from './zooTown';
import { zooSite } from '../scripts/lib/zooSite';
import { ANIMALS, zooId } from '../src/data/zoo';

const load = (file: string): Sim => {
  const sim = Sim.fromSave(decodeSave(readFileSync(file)));
  sim.testMode = true;
  return sim;
};
const rich = (sim: Sim): Sim => {
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 5e6 });
  return sim;
};
/** What the city's figures win. */
const won = (sim: Sim): string[] => {
  const facts = stickerFacts(sim);
  return newlyWon({ won: {}, counts: {}, looks: {} }, { achievements: {}, facts, counts: {} }).map(
    (s) => s.id,
  );
};
/** Place a building by a road, as near (x, z) as there is room for it. */
function placeNear(sim: Sim, def: string, at: { x: number; z: number }, reach = 260): number {
  const poses = [...sim.state.net.segments.values()]
    .filter((s) => s.type !== 'highway' && s.type !== 'mainline')
    .flatMap(({ id }) =>
      Array.from({ length: Math.floor(sim.net.curve(id).length / 8) }, (_, k) =>
        ([1, -1] as const).map((side) => roadsidePose(sim.net, id, 4 + k * 8, side, CIVIC.get(def)!.d)),
      ).flat(),
    )
    .map((pose) => ({ pose, d: Math.hypot(pose.x - at.x, pose.z - at.z) }))
    .filter((p) => p.d < reach)
    .sort((a, b) => a.d - b.d);
  for (const { pose } of poses) {
    const r = sim.dispatch({ type: 'placeBuilding', def, ...pose });
    if (r.ok) return r.created![0]!;
  }
  throw new Error(`no room for ${def}`);
}

describe('the book', () => {
  it('has a page for each theme, with room on it, and a drawing and few words for every sticker', () => {
    expect(new Set(ALL_STICKERS.map((s) => s.name)).size).toBe(ALL_STICKERS.length);
    for (const p of STICKER_PAGES) {
      const list = ALL_STICKERS.filter((s) => s.page === p.id);
      expect(list.length, p.id).toBeGreaterThanOrEqual(5);
      expect(list.length, p.id).toBeLessThanOrEqual(6);
      // One hard one to a page, gold-edged.
      expect(list.filter((s) => s.shiny).length, p.id).toBe(1);
    }
    for (const s of ALL_STICKERS) {
      expect(ART[s.id], s.id).toBeTruthy();
      expect(s.blurb.length, s.id).toBeLessThanOrEqual(75);
      expect((s.riddle ?? '').length, s.id).toBeLessThanOrEqual(75);
    }
    expect(Object.keys(ART).sort()).toEqual(ALL_STICKERS.map((s) => s.id).sort());
    // Silly is all secrets, and nothing else is one.
    for (const s of ALL_STICKERS) expect(!!s.riddle, s.id).toBe(s.page === 'silly');
  });

  it('the drawings weigh under 40 KB and use only paints and shapes there are', () => {
    const art = Object.values(ART).join('');
    expect(art.length).toBeLessThan(40 * 1024);
    for (const [id, line] of Object.entries(ART))
      for (const op of line.split('|'))
        expect(op, id).toMatch(
          /^(&[a-zA-Z]+(\*\w)?( ?-?[\d.]+)+|(-[a-zA-Z][\d.]+(:[\d.]+ [\d.]+)?|[a-zA-Z])(M[^|]*|[oer]-?[\d.][\d. -]*|[DSOUC]))$/,
        );
  });

  it('every figure and count wins something', () => {
    const facts = new Set(
      ALL_STICKERS.flatMap((s) => [
        ...(s.check.by === 'city' ? [s.check.fact] : []),
        ...(s.towards ? [s.towards.fact] : []),
      ]),
    );
    expect([...STICKER_FACTS].filter((f) => !facts.has(f))).toEqual([]);
    const counts = new Set(
      ALL_STICKERS.flatMap((s) => (s.check.by === 'page' ? [s.check.count as string] : [])),
    );
    expect([...PAGE_COUNTS, ...Object.keys(PAGE_SETS)].filter((c) => !counts.has(c))).toEqual([]);
    for (const s of ALL_STICKERS)
      if (s.check.by === 'page' && s.check.count in PAGE_SETS)
        expect(s.check.goal, s.id).toBe(PAGE_SETS[s.check.count as keyof typeof PAGE_SETS].length);
  });

  it('white words are read on every page’s colour', () => {
    for (const p of STICKER_PAGES) {
      const lum = [1, 3, 5]
        .map((i) => parseInt(p.colour.slice(i, i + 2), 16) / 255)
        .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
        .reduce((n, v, k) => n + v * [0.2126, 0.7152, 0.0722][k]!, 0);
      expect(1.05 / (lum + 0.05), p.id).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('says how far along each is in words, and nothing of a secret', () => {
    const w = {
      achievements: {},
      facts: { residents: 412, savings: 20_300, ploughed: 1_260, visitors: 412, covered: 57, schooling: 40 },
      counts: { fires: 3 },
      seen: { photoSeasons: ['spring'] },
    };
    const say = (id: string) => {
      const s = STICKERS.find((x) => x.id === id)!;
      const f = stickerFigure(s, w);
      return f && figureWords(s, f);
    };
    expect(say('touristTrap')).toBe('412 of 1,000');
    expect(say('nestEgg')).toBe('$20,300 of $500,000');
    expect(say('snowPatrol')).toBe('1.2 of 2 km');
    expect(say('safeStreets')).toBe('57% of 90%');
    expect(say('scholars')).toBe('40% of the way');
    expect(say('blueLights')).toBe('3 of 10');
    expect(say('fourSeasons')).toBe('1 of 4');
    expect(say('roundWeGo')).toBeNull();
    expect(say('dizzy')).toBeNull();
  });

  it('a hostile record is only what a book can hold', () => {
    const raw = {
      won: { village: 5, nightOwl: -1, dizzy: Infinity, __proto__: { metropolis: 4 }, junk: 9 },
      places: { village: '<b>Ashford</b>'.repeat(20), junk: 'x', dizzy: 'y' },
      counts: { photos: 1e300, fires: 2.5, videos: '7', papers: 4 },
      seen: { photoSeasons: ['summer', 'summer', 'monsoon', 4], weatherSeen: 'rain', disastersSeen: null },
      looks: { lamp: 'lamp-lantern', bench: 'bench-red', car: 'bus-red', roof: 7 },
      fresh: ['village', 'metropolis', 9],
      untold: 'village',
    };
    const r = cleanStickers(raw);
    expect(r.won).toEqual({ village: 5 });
    expect(r.places!.village).toHaveLength(60);
    expect(r.counts).toEqual({ papers: 4, photos: 1e9 });
    expect(r.seen).toEqual({ photoSeasons: ['summer'] });
    expect(r.looks).toEqual({ bench: 'bench-red' });
    expect(r.fresh).toEqual(['village']);
    expect(r.untold).toBeUndefined();
    // Cleaned twice is cleaned once, and it is what is stored.
    expect(cleanStickers(JSON.parse(JSON.stringify(r)))).toEqual(r);
  });
});

describe('the looks', () => {
  it('each has a shape or a colour, and nothing worn, or something unknown, is the game’s own', () => {
    for (const k of LOOK_KINDS)
      expect(LOOKS.filter((l) => l.kind === k.id).length, k.id).toBeGreaterThanOrEqual(3);
    expect(new Set(LOOKS.map((l) => l.id)).size).toBe(LOOKS.length);
    const drawn = {
      lamp: () => lampShape(),
      bench: () => benchPaint(0),
      car: () => carPaints(),
      bus: () => busPaint(),
      roof: () => ROOF_UNIFORM.value.w || null,
      flag: () => null,
    };
    for (const l of LOOKS) {
      wearLooks({ [l.kind]: l.id });
      if (l.kind !== 'flag') expect(drawn[l.kind](), l.id).toBeTruthy();
      else expect(flagPieces(l.id)!.length, l.id).toBeGreaterThan(1);
    }
    for (const own of [{}, { lamp: 'lamp-disco', bench: 'x', car: 'x', bus: 'x', roof: 'x', flag: 'x' }]) {
      wearLooks(own);
      for (const [k, f] of Object.entries(drawn)) expect(f(), k).toBeNull();
    }
    wearLooks({});
    const v = lookVersion();
    wearLooks({});
    expect(lookVersion()).toBe(v);
  });

  it('swaps shapes and paint on the streets and adds no mesh, and off again they are as they were', () => {
    const sim = newSim({ disasters: false });
    buildTown(sim);
    const w = worldOf(sim);
    const roads = new RoadRenderer(w);
    const lamps = new StreetLightRenderer(w, roads);
    const props = new StreetProps(w, roads);
    const look = () => {
      lamps.update(1);
      props.update(100, true);
      const [posts, heads] = lamps.group.children as InstancedMesh[];
      const street = props.group.children as Mesh[];
      return {
        meshes: lamps.group.children.length + street.length,
        lamps: lamps.count,
        post: posts!.geometry.getAttribute('position').count,
        head: heads!.geometry.getAttribute('position').count,
        street: street.map((m) => m.geometry.getAttribute('position').count),
        paint: street.map((m) => [...(m.geometry.getAttribute('color').array as Float32Array)].join()),
      };
    };
    wearLooks({});
    const own = look();
    expect(own.lamps).toBeGreaterThan(10);
    wearLooks({ lamp: 'lamp-lantern', bench: 'bench-red', flag: 'flag-smile' });
    const worn = look();
    expect([worn.meshes, worn.lamps]).toEqual([own.meshes, own.lamps]);
    expect(worn.post).not.toBe(own.post);
    expect(worn.head).toBeLessThan(400);
    expect(worn.street[0]).toBeGreaterThan(own.street[0]!);
    wearLooks({ bench: 'bench-red' });
    expect(look().street).toEqual(own.street);
    expect(look().paint).not.toEqual(own.paint);
    wearLooks({});
    expect(look()).toEqual(own);
  });

  it('the town’s flag flies at the gates of its schools, parks and stations, whatever the shops do', () => {
    const sim = newSim({ disasters: false });
    buildTown(sim);
    rich(sim);
    const w = worldOf(sim);
    const props = new StreetProps(w, new RoadRenderer(w));
    const size = () => {
      props.update(100, true);
      return (props.group.children as Mesh[]).reduce(
        (n, m) => n + m.geometry.getAttribute('position').count,
        0,
      );
    };
    wearLooks({});
    const bare = size();
    wearLooks({ flag: 'flag-stripes' });
    const shops = size();
    // A power plant flies nothing; a school does; and it goes when the school does.
    const add = (def: string) => {
      const id = placeNear(sim, def, { x: 300, z: connectPoint(sim).z }, 900);
      const c = sim.state.civics.get(id)!;
      const [{ net }, { civics }] = [sim.collectFrame(), { civics: { upserts: [c], removed: [] } }];
      void net;
      w.applyFrame({ ...structuredClone(sim.collectFrame()), civics } as never);
      return id;
    };
    add('wind');
    expect(size()).toBe(shops);
    add('primary');
    const flown = size() - shops;
    expect(flown).toBeGreaterThan(60);
    wearLooks({});
    expect(size()).toBe(bare);
  });

  it('a flag is cut into pieces that cover it once', () => {
    for (const id of Object.keys(FLAGS)) {
      const area = flagPieces(id)!.reduce((n, p) => n + (p.x1 - p.x0) * (p.y1 - p.y0), 0);
      expect(area, id).toBeCloseTo(1, 6);
      expect(new Set(FLAGS[id]!.map((r) => r.length))).toEqual(new Set([12]));
    }
    expect(flagPieces('flag-stripes')).toHaveLength(5);
  });
});

describe('every sticker of the city’s can be won', () => {
  /** The figures seen in some city below, at their best: each test adds what it played for. */
  const best = {} as Partial<StickerFacts>;
  const see = (sim: Sim): StickerFacts => {
    const f = stickerFacts(sim);
    for (const [k, v] of Object.entries(f) as [StickerFact, number][]) best[k] = Math.max(best[k] ?? 0, v);
    return f;
  };
  let big: Sim;
  beforeAll(() => {
    big = rich(load('Saves/Town20k.citybloom'));
  });

  it('none in the first minutes of a new city, on any map, with nobody at the wheel', () => {
    for (const preset of ['river', 'coast', 'lakes', 'highlands'] as const) {
      const sim = Sim.create({ seed: 'first', preset });
      expect(won(sim), preset).toEqual([]);
      sim.advance(6 * TICKS_PER_HOUR);
      expect(won(sim), preset).toEqual([]);
    }
  });

  it('in towns as they are: a careful mayor’s, a harbour, and a snowy one', () => {
    expect(won(load('Saves/Town20k.citybloom'))).toEqual(
      expect.arrayContaining(['topFloor', 'secondTerm', 'payday', 'lightTouch', 'secondLife']),
    );
    expect(won(load('Saves/legacy/v34-coast.citybloom'))).toEqual(
      expect.arrayContaining(['roomForOneMore', 'landAhoy']),
    );
    const snowy = load('public/scenarios/liberation.citybloom');
    expect(won(snowy)).toContain('snowPatrol');
    for (const f of [
      'Saves/Town20k.citybloom',
      'Saves/legacy/v34-coast.citybloom',
      'public/scenarios/gridlock.citybloom',
    ])
      see(load(f));
    see(snowy);
    expect(best.cleanSewage).toBe(1);
  });

  it('by building for them: parks, roundabouts, a ribbon to cut, a hotel in the wrong place', () => {
    expect(won(big)).not.toContain('greenThumb');
    const mid = { x: 300, z: 1000 };
    while (see(big).parks < 10) placeNear(big, 'park_small', mid, 900);
    expect(won(big)).toContain('greenThumb');

    const joins = [...big.state.net.nodes.keys()].filter((id) => big.net.segmentsAt(id).length >= 3);
    for (const node of joins) {
      if (see(big).roundabouts >= 5) break;
      big.dispatch({ type: 'roundabout', node });
      if (see(big).roundabouts === 1) {
        expect(won(big)).toContain('roundWeGo');
        expect(won(big)).not.toContain('dizzy');
      }
    }
    expect(won(big)).toContain('dizzy');

    const landfill = [...big.state.civics.values()].find((c) => c.def === 'landfill')!;
    expect(see(big).smellyHotels).toBe(0);
    placeNear(big, 'hotel', landfill, 120);
    expect(see(big).smellyHotels).toBe(1);

    const stadium = placeNear(big, 'stadium', mid, 1500);
    expect(see(big).projects).toBe(0);
    big.dispatch({ type: 'cheat', cheat: 'finishStages', civic: stadium });
    big.advance(2 * TICKS_PER_MONTH);
    expect(see(big).projects).toBe(1);
  });

  it('shops for the wealthy come where there are parks and landmarks', () => {
    const sim = rich(load('Saves/Town20k.citybloom'));
    expect(see(sim).boutiques).toBe(0);
    const near = { x: 202, z: 1011 };
    for (const def of [
      'conservatory',
      'skyneedle',
      'grandarch',
      'wheel',
      'park_large',
      'park_large',
      'plaza',
    ])
      placeNear(sim, def, near);
    for (const def of ['plaza', 'park_small', 'park_small', 'firestation', 'police', 'clinic'])
      placeNear(sim, def, near);
    for (let m = 0; m < 6 && see(sim).boutiques < 3; m++) sim.advance(TICKS_PER_MONTH);
    expect(won(sim)).toContain('windowShopping');
  });

  it('a heatwave with the lights on, two deals, and planes', () => {
    big.dispatch({ type: 'cheat', cheat: 'weather', kind: 'heat', strength: 0.5, hours: 24 });
    for (let n = 0; n < 4 && big.state.utilityStats.power.unserved; n++)
      placeNear(big, 'gas', { x: 300, z: 1000 }, 1500);
    big.advance(2 * TICKS_PER_HOUR);
    if (big.state.utilityStats.power.unserved === 0) expect(see(big).keptCool).toBe(1);

    const deals = big.state.region.neighbours.flatMap((n) =>
      (['power', 'water', 'garbage'] as const).flatMap((resource) =>
        (['buy', 'sell'] as const).map((direction) => ({ neighbour: n.id, resource, direction })),
      ),
    );
    const partners = new Set<number>();
    for (const d of deals)
      if (!partners.has(d.neighbour) && big.dispatch({ type: 'setDeal', ...d, amount: 10 }).ok)
        partners.add(d.neighbour);
    expect(see(big).partners).toBe(partners.size);
    expect(won(big)).toContain('goodNeighbours');

    placeNear(big, 'airport', { x: 300, z: 1000 }, 2000);
    big.advance(2 * TICKS_PER_HOUR);
    see(big);
    expect(won(big)).toContain('nowBoarding');
  });

  it('a street under a flyover, a one-way road to nowhere, and oil', () => {
    const sim = rich(newSim({ disasters: false }));
    const c = connectPoint(sim);
    const at = (x: number, z: number) => ({ x: c.x + x, z: c.z + z });
    road(sim, [c, at(400, 0)]);
    road(sim, [at(400, 0), at(400, 200)]);
    expect(see(sim)).toMatchObject({ flyovers: 0, deadEnds: 0, diggings: 0 });
    road(sim, [at(250, 60), at(700, 60)], 'motorway');
    expect(see(sim).flyovers).toBeGreaterThan(0);

    // One way in is a dead end only if it is the way in.
    const lane = road(sim, [at(200, 0), at(200, -160)]).created![0]!;
    const end = sim.state.net.segments.get(lane)!;
    const inwards = sim.net.segmentsAt(end.b).length === 1 ? 1 : -1;
    sim.dispatch({ type: 'setOneWay', seg: lane, dir: -inwards as 1 | -1 });
    expect(see(sim).deadEnds).toBe(0);
    sim.dispatch({ type: 'setOneWay', seg: lane, dir: inwards });
    expect(see(sim).deadEnds).toBe(1);

    placeNear(sim, 'oilwell', at(200, 0));
    expect(see(sim).diggings).toBe(0);
    sim.advance(2 * TICKS_PER_HOUR);
    expect(see(sim).diggings).toBe(1);
  });

  it('a park beside a crater', () => {
    const sim = rich(newSim({ disasters: false }));
    const { streets } = buildTown(sim);
    placeAlong(sim, 'park_small', streets[0]!);
    const c = connectPoint(sim);
    sim.dispatch({ type: 'disaster', kind: 'meteor', at: { x: c.x + 384, z: c.z + 60 } });
    sim.advance(TICKS_PER_HOUR);
    const crater = sim.state.craters[0]!;
    expect(see(sim).craterParks).toBe(0);
    placeNear(sim, 'park_small', crater, 160);
    expect(see(sim).craterParks).toBe(1);
  });

  it('a train line and a tram line, each through a jammed town of a few streets', () => {
    // (The towns of tests/trains.test.ts and trams.test.ts, played the same way.)
    const run = (
      seed: string,
      link: 'dirt' | 'street',
      lay: (sim: Sim, c: { x: number; z: number }) => unknown,
    ) => {
      const sim = newSim({ seed });
      const t = twoDistricts(sim, link);
      sim.advance(5 * TICKS_PER_MONTH);
      sim.finishMatching();
      expect(see(sim)).toMatchObject({ trainTrips: 0, tramTrips: 0 });
      lay(sim, t.c);
      sim.advance(3 * TICKS_PER_MONTH);
      see(sim);
      return sim;
    };
    const train = run('rail', 'dirt', trainCorridor);
    expect(stickerFacts(train)).toMatchObject({ tramTrips: 0, busTrips: 0 });
    expect(won(train)).toContain('allAboard');
    const tram = run('tram3', 'street', tramCorridor);
    expect(stickerFacts(tram)).toMatchObject({ trainTrips: 0, busTrips: 0 });
    expect(won(tram)).toContain('dingDing');
  });

  it('clean air is only won by a town with factories to keep it from', () => {
    const sim = load('public/scenarios/cleanwar.citybloom');
    const before = see(sim).freshAir;
    expect(before).toBeGreaterThan(0);
    // The same town with its smoke blown away.
    sim.state.airPollution.fill(0);
    expect(see(sim).freshAir).toBe(100);
    for (const b of sim.state.buildings.values()) if (b.zone === 3) sim.state.buildings.delete(b.id);
    expect(see(sim).freshAir).toBe(0);
  });

  it('war and friends: units, a raid beaten off, a pact, and a friend next door', () => {
    const sim = warCity();
    expect(see(sim)).toMatchObject({ units: 0, raidsBeaten: 0, pacts: 0, friendsNext: 0 });
    for (let k = 0; k < 5; k++) addUnit(sim, 'infantry');
    treaty(sim, rivals(sim)[1]!.id, [{ k: 'nonAggression', months: 12 }]);
    const report = { ours: false, outcome: 'raided' };
    sim.state.war!.reports = [report, { ours: true, outcome: 'repelled' }] as never;
    expect(see(sim)).toMatchObject({ units: 5, raidsBeaten: 0, pacts: 1 });
    report.outcome = 'repelled';
    expect(see(sim).raidsBeaten).toBe(1);
    friendTakesPlace(sim);
    expect(see(sim).friendsNext).toBe(1);
  });

  it('two islands with a ferry between them and sand to dig, and enough people to be cast away on them', () => {
    const sim = newSim({ seed: 'isle72', preset: 'islands', disasters: false });
    const town = islandTown(sim);
    sim.advance(5 * TICKS_PER_MONTH);
    expect(see(sim)).toMatchObject({ ferryTrips: 0, beach: 0 });
    expect(town.piers()).toHaveLength(2);
    // The sand nearest the piers, a cell at a time, as a small brush lays it.
    for (let k = 0; k < GRID_RES * GRID_RES && see(sim).beach < 20; k++)
      if (sandyCell(sim, k)) {
        const at = { x: ((k % GRID_RES) + 0.5) * GRID_CELL, z: (Math.floor(k / GRID_RES) + 0.5) * GRID_CELL };
        sim.dispatch({ type: 'paintBeach', on: true, area: { kind: 'brush', points: [at], radius: 8 } });
      }
    expect(won(sim)).toContain('sandcastle');
    const there = () => see(sim).islanders >= 2_000 && see(sim).ferryTrips >= 200;
    for (let m = 0; m < 8 && !there(); m++) sim.advance(TICKS_PER_MONTH);
    expect(won(sim)).toEqual(expect.arrayContaining(['shipmates', 'castaway']));
    expect(won(sim)).not.toContain('highNoon');
  });

  it('a careful mayor’s town in the desert, grown by itself', () => {
    const p = new Player('careful', { seed: 'one', preset: 'desert' });
    expect(won(p.sim)).toEqual([]);
    for (let k = 0; k < 48 * 4 && see(p.sim).desertFolk < 2_000; k++) {
      p.play();
      p.sim.advance(6 * TICKS_PER_HOUR);
    }
    expect(won(p.sim)).toContain('highNoon');
    expect(won(p.sim)).not.toContain('castaway');
  });

  it('three festivals held, and a season won by the stadium’s team', () => {
    const { sim } = stadiumTown('season');
    for (const f of FESTIVALS) sim.dispatch({ type: 'setFestival', festival: f.id, size: 'small' });
    sim.dispatch({ type: 'setClub', size: 'big' });
    const seen: number[] = [];
    for (let m = 0; m < 36 && !see(sim).titles; m++) {
      sim.advance(TICKS_PER_MONTH);
      seen.push(see(sim).festivals);
      // (Chosen is not held: the third opens before it is won.)
      expect(won(sim).includes('oohAah')).toBe(see(sim).festivals >= 3);
    }
    expect(seen[0]).toBeLessThan(3);
    expect(won(sim)).toEqual(expect.arrayContaining(['oohAah', 'backOfTheNet']));
  });

  it('a zoo with one of everything', () => {
    const sim = rich(newSim({ seed: 'zoo', disasters: false }));
    buildTown(sim, { length: 420, streets: 2 });
    layZoo(sim, ANIMALS.slice(0, 11));
    zooTurn(sim);
    expect(see(sim)).toMatchObject({ zooKinds: 11, zooNamed: 0 });
    expect(won(sim)).toEqual(expect.arrayContaining(['openDay', 'headKeeper']));
    expect(won(sim)).not.toContain('wholeArk');
    const last = addPiece(sim, zooId(ANIMALS[11]!));
    zooTurn(sim);
    sim.dispatch({ type: 'zooPen', civic: last, name: 'Biscuit' });
    expect(see(sim)).toMatchObject({ zooKinds: 12, zooNamed: 1 });
    expect(won(sim)).toEqual(expect.arrayContaining(['wholeArk', 'answersToBiscuit']));
    expect(won(sim)).not.toContain('formAQueue');
  });

  it('a zoo in a town with enough people to queue for it', () => {
    const sim = rich(load('Saves/Town20k.citybloom'));
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    layZoo(sim, ANIMALS, { keepers: 3, stalls: 3, gate: zooSite(sim, 100, 144)! });
    for (let k = 0; k < 48 && see(sim).zooGuests < 500; k++) sim.advance(TICKS_PER_HOUR);
    expect(won(sim)).toContain('formAQueue');
  });

  it('and between them, those towns have won every one that this build has', () => {
    const missing = STICKERS.filter((s) => s.check.by === 'city' && (best[s.check.fact] ?? 0) < s.check.goal);
    expect(missing.map((s) => s.id)).toEqual([]);
  });

  it('asking changes nothing: a city plays on to the same place, the book full or empty', () => {
    const [a, b] = [1, 2].map(() => load('Saves/legacy/v34-coast.citybloom')) as [Sim, Sim];
    for (let k = 0; k < 12; k++) {
      a.query({ type: 'stickers' });
      a.advance(30);
      b.advance(30);
    }
    expect(a.hash()).toBe(b.hash());
  });
});

describe('the old 14', () => {
  it('are won by the achievement and by nothing else, however far along they are', () => {
    const facts = Object.fromEntries(STICKER_FACTS.map((f) => [f, 1e9])) as StickerFacts;
    const w = { achievements: {}, facts, counts: {} };
    for (const a of ACHIEVEMENTS) {
      const s = STICKERS.find((x) => x.id === a.id)!;
      expect(s).toMatchObject({ name: a.name, blurb: a.blurb });
      expect(stickerProgress(s, w).have, a.id).toBe(0);
      expect(stickerProgress(s, { ...w, achievements: { [a.id]: 900 } })).toEqual({ have: 1, goal: 1 });
    }
  });
});
