import { PerspectiveCamera } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { ambientMix } from '../src/audio/mix';
import { MOST, type Bus } from '../src/audio/streetSounds';
import { ear } from '../src/street/ear';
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

  function listen() {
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
    const host = { game, sounds, self, car: null } as unknown as StreetHost;
    return { ctx, sounds, audio, self, game, part: ear(host) };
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
});
