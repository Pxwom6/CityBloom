import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AROUND, type AroundName } from '../src/audio/streetAmbience';
import { dice } from '../src/audio/streetCheck';
import { Kit } from '../src/audio/streetKit';
import { TRIM } from '../src/audio/streetLevels';
import { Gearbox, LOOPS, type LoopName } from '../src/audio/streetLoops';
import { ONCE, type OnceName } from '../src/audio/streetOnce';
import { fall, MOST, StreetSounds, type Bus } from '../src/audio/streetSounds';
import { StreetSound, voiceOf } from '../src/street/sound';
import { FakeAudio, type FakeNode } from './fakeAudio';

const once = Object.keys(ONCE) as OnceName[];
const loops = Object.keys(LOOPS) as LoopName[];
const around = Object.keys(AROUND) as AroundName[];

function street(seed = 3) {
  const ctx = new FakeAudio();
  const out = ctx.node('effects');
  const amb = ctx.node('ambience');
  let on = true;
  const bus = () => (on ? ({ ctx, out, amb } as unknown as Bus) : null);
  const sounds = new StreetSounds(bus, dice(seed));
  /** So many seconds of the street, sixty frames in each. */
  const run = (seconds: number, each?: () => void) => {
    const until = ctx.currentTime + seconds;
    while (ctx.currentTime < until) {
      ctx.currentTime += 1 / 60;
      each?.();
      sounds.tick();
    }
  };
  return { ctx, out, amb, sounds, run, bus, mute: (m: boolean) => (on = !m) };
}

describe('the recipes', () => {
  it('ask nothing of a browser it would refuse, gently and hard, big and small, and end', () => {
    for (const name of once)
      for (const how of [0, 0.5, 1])
        for (const pitch of [0.35, 1, 1.4])
          for (let seed = 1; seed <= 6; seed++) {
            const ctx = new FakeAudio();
            const k = new Kit(
              ctx.as(),
              ctx.destination as unknown as AudioNode,
              0.01,
              dice(seed),
              pitch,
              how,
              seed,
            );
            expect(() => ONCE[name].make(k), `${name} ${how} ${pitch}`).not.toThrow();
            expect(k.sources.length, name).toBeGreaterThan(0);
            for (const s of k.sources as unknown as FakeNode[])
              expect(s.stopped, name).toBeLessThanOrEqual(k.end);
            expect(k.end, name).toBeLessThan(pitch < 1 ? 7 : 4);
            // (What a phone can make in one breath: sixteen of these may be going.)
            expect(ctx.nodes.length, name).toBeLessThan(260);
          }
  });

  it('a step is never quite the step before', () => {
    for (const name of once.filter((n) => n.startsWith('step'))) {
      const roll = dice(9);
      const seen = new Set<string>();
      for (let nth = 0; nth < 30; nth++) {
        const ctx = new FakeAudio();
        ONCE[name].make(new Kit(ctx.as(), ctx.destination as unknown as AudioNode, 0, roll, 1, 0.3, nth));
        seen.add(JSON.stringify(ctx.nodes.map((n) => n.frequency?.told)));
      }
      expect(seen.size, name).toBe(30);
    }
  });

  it('every sound has a level of its own, and a line in the plan that says when to use it', () => {
    const plan = readFileSync('docs/plans/street-sounds.md', 'utf8');
    const told = new Set([...plan.matchAll(/`([a-zA-Z]+)`/g)].map((m) => m[1]!));
    for (const n of [...once, ...loops, ...around]) {
      expect(told.has(n), `${n} is not in docs/plans/street-sounds.md`).toBe(true);
      expect(TRIM[n], `${n} was never measured`).toBeLessThan(0);
    }
    const rows = plan.split('\n').filter((l) => l.startsWith('| `'));
    const known = new Set<string>([...once, ...loops, ...around]);
    for (const l of rows)
      for (const m of l.split('|')[1]!.matchAll(/`(\w+)`/g))
        expect(known.has(m[1]!), `${m[1]} isn't a sound`).toBe(true);
  });
});

describe('how many at once', () => {
  it('never more than so many, whatever happens', () => {
    const s = street();
    const roll = dice(4);
    const all = loops.flatMap((n) =>
      [0, 1, 2].map((k) => s.sounds.loop(n, { n: 5, at: k ? { x: k * 9, z: 4 } : undefined })),
    );
    for (const n of around) s.sounds.ambience(n, 1);
    let most = 0;
    let beds = 0;
    let going = 0;
    s.run(12, () => {
      for (let i = 0; i < 4; i++)
        s.sounds.play(once[Math.floor(roll() * once.length)]!, {
          at: roll() < 0.3 ? undefined : { x: roll() * 80 - 40, z: roll() * 80 - 40 },
        });
      for (const l of all) l.set({ n: 1 + roll() * 9 });
      const now = s.sounds.now;
      most = Math.max(most, now.voices);
      beds = Math.max(beds, now.beds);
      going = Math.max(going, s.ctx.sounding.length);
      expect(now.names.filter((n) => n in LOOPS).length).toBeLessThanOrEqual(MOST.loops);
    });
    expect(most).toBe(MOST.voices);
    expect(beds).toBe(MOST.beds);
    // What was sent away really stops: this many sources at the very most, never piling up.
    expect(going).toBeLessThan(420);
  });

  it('the nearest first: one far off makes way for one near by, never the other way about', () => {
    const s = street();
    for (let i = 0; i < MOST.voices; i++)
      expect(s.sounds.play(once[i + 6]!, { at: { x: 6 + i * 0.1, z: 0 } })).toBe(true);
    expect(s.sounds.now.voices).toBe(MOST.voices);
    const farthest = once[MOST.voices - 1 + 6]!;
    expect(s.sounds.now.names).toContain(farthest);
    expect(s.sounds.play('lion', { at: { x: 12, z: 0 } })).toBe(false);
    expect(s.sounds.play('lion', { at: { x: 1, z: 0 } })).toBe(true);
    expect(s.sounds.now.names).not.toContain(farthest);
    expect(s.sounds.now.voices).toBe(MOST.voices);
  });

  it("the player's own engine is never sent away, whatever is played on top of it", () => {
    const s = street();
    const car = s.sounds.loop('engineCar', { n: 9 });
    s.run(0.2);
    expect(car.heard).toBe(true);
    s.run(4, () => {
      for (const n of once) s.sounds.play(n);
      expect(car.heard).toBe(true);
    });
  });

  it('a loop that finds no room waits, and is heard as it comes near', () => {
    const s = street();
    const cars = Array.from({ length: 12 }, (_, i) =>
      s.sounds.loop('passing', { n: 10, at: { x: 5 + i, z: 0 } }),
    );
    s.run(0.3);
    expect(cars.map((c) => c.heard)).toEqual(cars.map((_, i) => i < MOST.loops));
    cars[11]!.set({ at: { x: 1, z: 0 } });
    s.run(0.3);
    expect(cars[11]!.heard).toBe(true);
    expect(cars[MOST.loops - 1]!.heard).toBe(false);
    // One standing still makes no sound and takes nobody's place.
    for (const c of cars) c.set({ n: 0 });
    s.run(1);
    expect(s.sounds.now.voices).toBe(0);
  });

  it("the same sound twice in one breath is made once, and far off isn't made at all", () => {
    const s = street();
    expect(s.sounds.play('coins')).toBe(true);
    expect(s.sounds.play('coins')).toBe(false);
    expect(s.sounds.play('coins', { at: { x: 200, z: 0 } })).toBe(false);
    s.run(0.1);
    expect(s.sounds.play('coins')).toBe(true);
  });
});

describe('near and far, left and right', () => {
  it('half as loud at its distance, nothing far off, and falling all the way', () => {
    expect(fall(0, 10)).toBe(1);
    expect(fall(10, 10)).toBeCloseTo(0.5, 5);
    expect(fall(70, 10)).toBe(0);
    for (let d = 0; d < 70; d++) expect(fall(d + 1, 10)).toBeLessThan(fall(d, 10));
  });

  it('what is on their right is heard on the right, however they turn', () => {
    // Looking along x, right is towards z (a heading grows to the right).
    for (const [yaw, right] of [
      [0, { x: 0, z: 9 }],
      [Math.PI / 2, { x: -9, z: 0 }],
      [Math.PI, { x: 0, z: -9 }],
    ] as const) {
      const s = street();
      s.sounds.listen(0, 0, yaw);
      s.sounds.play('hornCar', { at: right });
      s.sounds.play('hornBus', { at: { x: -right.x, z: -right.z } });
      const pans = s.ctx.nodes.filter((n) => n.kind === 'pan').map((n) => n.pan.value);
      expect(pans[0]).toBeGreaterThan(0.6);
      expect(pans[1]).toBeLessThan(-0.6);
    }
  });
});

describe('the sliders, and going back up', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('effects go out by the effects, what is round about by the ambience', () => {
    const s = street();
    s.sounds.play('coins');
    s.sounds.ambience('rain', 1);
    s.run(1);
    const into = (to: FakeNode) => s.ctx.nodes.filter((n) => n.to.has(to));
    expect(into(s.out)).toHaveLength(1);
    expect(into(s.amb)).toHaveLength(1);
    expect(into(s.ctx.destination)).toHaveLength(0);
  });

  it('muted, nothing at all is kept going; unmuted, what goes on is heard again', () => {
    const s = street();
    const car = s.sounds.loop('engineBus', { n: 5 });
    s.sounds.ambience('birds', 1);
    s.sounds.ambience('water', 1);
    s.run(3);
    expect(s.ctx.sounding.length).toBeGreaterThan(4);
    s.mute(true);
    s.run(0.1);
    expect(s.ctx.sounding).toHaveLength(0);
    expect(s.sounds.play('coins')).toBe(false);
    expect(car.heard).toBe(false);
    s.mute(false);
    s.run(0.2);
    expect(car.heard).toBe(true);
    expect(s.sounds.now.names).toContain('water');
  });

  it('leaving the street stops all of it and lets go of every bit', () => {
    const s = street();
    const car = s.sounds.loop('engineFire', { n: 5 });
    for (const n of around) s.sounds.ambience(n, 1);
    s.run(3, () => void s.sounds.play('coins'));
    s.sounds.dispose();
    expect(s.sounds.now).toEqual({ voices: 0, beds: 0, names: [] });
    vi.advanceTimersByTime(300);
    s.ctx.currentTime += 0.3;
    expect(s.ctx.sounding).toHaveLength(0);
    // Nothing of it leads to a loudspeaker any more.
    for (const n of s.ctx.nodes) for (const to of [s.out, s.amb]) expect(n.to.has(to)).toBe(false);
    // And whoever still holds a handle does no harm.
    car.set({ n: 9 });
    car.stop();
    const nodes = s.ctx.nodes.length;
    expect(s.sounds.play('coins')).toBe(false);
    s.sounds.loop('siren');
    s.sounds.ambience('birds', 1);
    s.run(1);
    expect(s.ctx.nodes).toHaveLength(nodes);
  });

  it('nothing piles up however long it goes on', () => {
    const s = street();
    s.sounds.loop('engineTram', { n: 12, load: 1 });
    s.sounds.loop('carousel');
    for (const n of around) s.sounds.ambience(n, 0.7);
    const joined = () =>
      s.ctx.nodes.filter((n) => n.kind === 'gain' && n.to.size && n.stopped === Infinity).length;
    s.run(20);
    const early = s.ctx.sounding.length;
    s.run(60);
    expect(s.ctx.sounding.length).toBeLessThan(early * 2 + 40);
    expect(joined()).toBeGreaterThan(0);
  });
});

describe('indoors', () => {
  it('the street is shut out, and the rain is on the roof', () => {
    const s = street();
    s.sounds.ambience('rain', 1);
    s.sounds.ambience('chatter', 1);
    s.run(1);
    expect(s.sounds.now.names).toContain('rain');
    s.sounds.indoors = 1;
    s.run(4);
    expect(s.sounds.now.names).toContain('rainRoof');
    expect(s.sounds.now.names).not.toContain('rain');
    s.sounds.indoors = 0;
    s.run(4);
    expect(s.sounds.now.names).toContain('rain');
    expect(s.sounds.now.names).not.toContain('rainRoof');
  });
});

describe('gears', () => {
  it('go up through each once and down again, without hunting between two', () => {
    const box = new Gearbox([7, 15, 25, 40]);
    const seen: number[] = [];
    const at = (v: number) => {
      const rev = box.rev(v);
      expect(rev).toBeGreaterThanOrEqual(0);
      expect(rev).toBeLessThanOrEqual(1);
      if (seen.at(-1) !== box.gear) seen.push(box.gear);
    };
    for (let v = 0; v < 38; v += 0.1) at(v);
    for (let k = 0; k < 200; k++) at(15 + Math.sin(k) * 0.8);
    for (let v = 38; v > 0; v -= 0.1) at(v);
    expect(seen.length).toBeLessThanOrEqual(12);
    expect(seen[0]).toBe(0);
    expect(seen.at(-1)).toBe(0);
    // Hovering at the top of a gear, it stays in the next.
    const hover = new Gearbox([7, 15]);
    hover.rev(7.2);
    for (let k = 0; k < 50; k++) {
      hover.rev(6.6 + (k % 2) * 0.6);
      expect(hover.gear).toBe(1);
    }
  });
});

describe("the street's own calls", () => {
  const made = () => {
    const s = street();
    const sound = new StreetSound(s.bus);
    return { ...s, sound, played: sound.all.played };
  };

  it('a step sounds like what is underfoot', () => {
    const m = made();
    for (const under of ['stone', 'grass', 'sand', 'snow', 'wood', 'water'] as const)
      m.sound.play('step', 3, under);
    expect(Object.keys(m.played).sort()).toEqual(
      ['stepGrass', 'stepSand', 'stepSnow', 'stepStone', 'stepWater', 'stepWood'].sort(),
    );
  });

  it('a door opens and shuts: getting in, it only shuts behind them', () => {
    const m = made();
    m.sound.play('hop');
    m.ctx.currentTime += 0.5;
    m.sound.play('door');
    expect(m.played).toMatchObject({ carOpen: 1, carShut: 1 });
    m.ctx.currentTime += 5;
    m.sound.play('door');
    expect(m.played).toMatchObject({ carOpen: 2, carShut: 2 });
  });

  it('what they drive has its own engine and horn, and any sound can be asked for by name', () => {
    const m = made();
    m.sound.motor(5, true, 'bus');
    m.ctx.currentTime += 0.1;
    m.sound.all.tick();
    m.sound.play('horn');
    m.sound.play('coins', { how: 1 });
    m.sound.play('wellDone');
    expect(m.played).toMatchObject({ engineBus: 1, hornBus: 1, coins: 1, wellDone: 1 });
    m.sound.motor(null, false);
    expect(m.sound.all.now.names).not.toContain('engineBus');
    expect(voiceOf('sedan')).toEqual({ engine: 'engineCar', horn: 'hornCar', pitch: 1 });
    expect(voiceOf('truck').engine).toBe('engineVan');
    expect(voiceOf('fire engine').horn).toBe('hornFire');
    expect(voiceOf('motorboat').engine).toBe('engineBoat');
  });
});
