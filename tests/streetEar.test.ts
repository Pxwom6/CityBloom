import { PerspectiveCamera } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { ambientMix } from '../src/audio/mix';
import { MOST, type Bus } from '../src/audio/streetSounds';
import { ear } from '../src/street/ear';
import { ToyCar, type Pedals } from '../src/street/car';
import { CityPlace } from '../src/street/cityPlace';
import { lead } from '../src/street/guide';
import type { StreetHost } from '../src/street/parts';
import { StreetSound } from '../src/street/sound';
import { along, tour } from '../src/street/tour';
import { FakeAudio } from './fakeAudio';
import { streetTown, type StreetTown } from './streetTown';

/** What somebody hears who walks through a real town with its traffic running, and what listening costs. */
describe('the ear, in Ashton', () => {
  let town: StreetTown;
  beforeAll(async () => {
    town = await streetTown('Saves/Ashton.citybloom');
  }, 120_000);

  function listen(body?: ToyCar) {
    const ctx = new FakeAudio();
    const out = ctx.node('effects');
    const amb = ctx.node('ambience');
    const sounds = new StreetSound(() => ({ ctx, out, amb }) as unknown as Bus);
    const audio = { share: null as ((m: ReturnType<typeof ambientMix>) => unknown) | null };
    const self = { x: 0, y: 0, z: 0, heading: 0, speed: 1.4 };
    const game = {
      ...{ world: town.world, speed: 1 as number, audio },
      renderer: {
        ...{ camera: new PerspectiveCamera(), lighting: { night: 0 } },
        ...{ traffic: town.streets.traffic, pedestrians: town.streets.people },
      },
    };
    const host = { game, sounds, self, car: body ? { body } : null, braking: false };
    return { ctx, sounds, audio, self, game, host, part: ear(host as unknown as StreetHost) };
  }

  it('cars go by, people talk, and there are never more voices than there may be', () => {
    const { ctx, sounds, audio, self, game, part } = listen();
    audio.share!(
      ambientMix({
        ...{ distance: 14, cars: 20, buildings: 40, construction: 0, fires: 0, sirens: 0 },
        ...{ trees: 0.2, night: 0, paused: false, tornado: Infinity, flood: 0 },
      }),
    );
    const way = tour(town.world, { seed: 5, length: 300, by: 'foot' });
    const heard = new Set<string>();
    const took: number[] = [];
    let voices = 0;
    for (let k = 0; k < 60 * 90; k++) {
      const p = along(way, (k / 60) * 2.6);
      Object.assign(self, p);
      town.streets.view.cam = { x: p.x, z: p.z, distance: 60 };
      town.streets.step(8 / 60);
      ctx.currentTime += 1 / 60;
      const t = performance.now();
      part.frame!(1 / 60);
      took.push(performance.now() - t);
      const now = sounds.all.now;
      for (const n of now.names) heard.add(n);
      voices = Math.max(voices, now.voices);
    }
    expect([...heard]).toEqual(expect.arrayContaining(['passing', 'birds', 'wind']));
    expect(voices).toBeLessThanOrEqual(MOST.voices);
    took.sort((a, b) => a - b);
    const mean = took.reduce((s, v) => s + v, 0) / took.length;
    console.log(
      `the ear: ${mean.toFixed(3)} ms a frame, 99 % under ${took[Math.floor(took.length * 0.99)]!.toFixed(2)}`,
    );
    console.log(`heard: ${JSON.stringify(sounds.all.played)}`);

    // The city stands still: the traffic is silent, the birds aren't.
    game.speed = 0;
    for (let k = 0; k < 180; k++) {
      ctx.currentTime += 1 / 60;
      part.frame!(1 / 60);
    }
    expect(sounds.all.now.names).not.toContain('passing');
    part.dispose!();
    expect(audio.share).toBeNull();
    sounds.dispose();
    expect(sounds.all.now.voices).toBe(0);
  }, 120_000);

  it('a car that finds its own way round the bends never squeals; one thrown about, or stopped dead, does', () => {
    const car = new ToyCar({ half: 2.2, wide: 0.88, axle: 1.35 });
    const { ctx, sounds, self, host, part } = listen(car);
    const loop = sounds.loop.bind(sounds);
    let squeal = 0;
    sounds.loop = (name, first) => {
      const l = loop(name, first);
      const set = l.set.bind(l);
      if (name === 'skid')
        l.set = (to) => {
          squeal = Math.max(squeal, to.n ?? 0);
          set(to);
        };
      return l;
    };
    const place = new CityPlace({ ...town.city, movers: [] });
    const [dt, onRoad] = [1 / 60, (x: number, z: number) => town.roads.onRoad(x, z, 0.4)];
    /** Drives so for some seconds: how loud the tyres got (0 to 1), and how often the brakes were heard. */
    const drive = (seconds: number, pedals: (k: number) => Pedals) => {
      const before = sounds.all.played.brakes ?? 0;
      squeal = 0;
      for (let k = 0; k < seconds * 60; k++) {
        place.look(car.x, car.z);
        lead(town.world, town.flow.shape, car);
        const ask = pedals(k);
        host.braking = ask.brake > 0 && car.v > 0.5;
        car.step(place, ask, dt, onRoad);
        Object.assign(self, { x: car.x, y: car.y, z: car.z });
        ctx.currentTime += dt;
        part.frame!(dt);
      }
      return { squeal, brakes: (sounds.all.played.brakes ?? 0) - before };
    };
    const start = (seed: number) => {
      const way = tour(town.world, { seed, length: 200, by: 'lane' });
      const [p, q] = [along(way, 10), along(way, 12)];
      place.look(p.x, p.z);
      car.put(place, p.x, p.z, p.y + 3, Math.atan2(q.z - p.z, q.x - p.x));
    };

    let [alone, stops, fast] = [0, 0, 0];
    for (let seed = 0; seed < 12; seed++) {
      start(seed);
      const calm = drive(25, () => {
        fast = Math.max(fast, car.v);
        return { go: 1, brake: 0, steer: 0 };
      });
      alone = Math.max(alone, calm.squeal);
      stops += calm.brakes;
    }
    let [hard, heard, thrown] = [0, 0, 0];
    for (let seed = 0; seed < 12; seed++) {
      start(seed);
      drive(3, () => ({ go: 1, brake: 0, steer: 0 }));
      const stop = drive(2, () => ({ go: 0, brake: 1, steer: 0 }));
      hard = Math.max(hard, stop.squeal);
      heard += stop.brakes;
      start(seed);
      drive(2, () => ({ go: 1, brake: 0, steer: 0 }));
      thrown = Math.max(thrown, drive(1.5, () => ({ go: 1, brake: 0, steer: 1 })).squeal);
    }
    console.log('tyres', JSON.stringify({ fast, alone, stops, hard, heard, thrown }));
    expect(fast).toBeGreaterThan(12);
    expect(alone).toBeLessThan(0.05);
    expect(stops).toBe(0);
    expect(hard).toBeGreaterThan(0.4);
    expect(heard).toBeGreaterThan(5);
    expect(thrown).toBeGreaterThan(0.3);
    part.dispose!();
    sounds.dispose();
  }, 240_000);
});
