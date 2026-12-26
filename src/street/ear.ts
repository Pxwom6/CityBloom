import type { AmbientMix } from '../audio/mix';
import type { Loop, OnceName, Spot } from '../audio/streetSounds';
import type { Mover } from '../render/roadFlow';
import { SPEED_TICKS_PER_SECOND } from '../sim/time';
import type { StreetHost, StreetPart } from './parts';

/** Cars near by that are heard going past, and from how far (m). */
const PASSING = 3;
const EARSHOT = 42;
/** Seconds from one look round to the next. */
const ROUND = 0.25;
/** A tyre's hold given up before it is heard to slide, and how fast it must be going (m/s). */
const GRIP = 0.82;

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/** Who calls out in a zoo now and then, and how high. (Giraffes, turtles and the rest have nothing to say.) */
const CALLS: Readonly<Record<string, readonly [OnceName, number]>> = {
  zoo_lion: ['lion', 1],
  zoo_elephant: ['elephant', 1],
  zoo_monkey: ['monkey', 1],
  zoo_penguin: ['penguin', 1],
  zoo_panda: ['bear', 1.3],
  zoo_koala: ['bear', 0.85],
  zoo_flamingo: ['duck', 0.8],
};

/** What is heard only out there, close to. */
const OUTSIDE = ['chatter', 'water', 'fountain', 'works'] as const;

/** A park or square with water playing in it. */
const FOUNTAINS = new Set(['plaza']);

interface Pass {
  loop: Loop;
  /** Where it is, by reference: the sound goes with it. */
  at: Spot;
  /** How far off it was, and how fast it comes nearer (m/s). */
  far: number;
  near: number;
}

/**
 * What the player hears of the street without doing anything (`StreetPart`): cars going by, a siren, tyres sliding, and
 * what is round about, from people talking to the water's edge. While it listens, the city's own bed of sound
 * (`AudioEngine`) leaves to it what it does better close to.
 */
export function ear(street: StreetHost): StreetPart {
  const { game, sounds, self } = street;
  const { all } = sounds;
  const r = game.renderer;
  const passing = new Map<Mover, Pass>();
  let siren: { loop: Loop; m: Mover } | null = null;
  let skid: Loop | null = null;
  let was = 0;
  let slow = 0;
  let due = 0;
  let braked = 0;
  let calls = 2;
  let mix: AmbientMix | null = null;

  if (game.audio)
    game.audio.share = (m) => {
      mix = m;
      return {
        ...m,
        birds: 0,
        crickets: 0,
        construction: 0,
        rain: 0,
        wind: 0,
        traffic: m.traffic * 0.5,
        sirens: 0,
      };
    };

  const facing = (): number => {
    const e = r.camera.matrixWorld.elements;
    return Math.atan2(-e[10]!, -e[8]!);
  };

  /** Metres a second of the page's time that a metre a tick is now: nothing while the city stands still. */
  const pace = () => SPEED_TICKS_PER_SECOND[game.speed];

  function pass(dt: number): void {
    const near: { m: Mover; far: number; rank: number }[] = [];
    const p = pace();
    let call: { m: Mover; far: number } | null = null;
    for (const m of r.traffic.flow.movers) {
      if (m.gone || Math.abs(m.x - self.x) > 160 || Math.abs(m.z - self.z) > 160) continue;
      const far = Math.hypot(m.x - self.x, m.z - self.z);
      if (m.blue && p && (!call || far < call.far)) call = { m, far };
      // (One that is heard already stays so as it slows, and gives way only to one a good deal nearer.)
      const heard = passing.has(m);
      if (heard ? p && far < EARSHOT * 1.15 : far < EARSHOT && m.v * p > 1.5)
        near.push({ m, far, rank: heard ? far * 0.7 : far });
    }
    near.sort((a, b) => a.rank - b.rank);
    const keep = new Set(near.slice(0, PASSING).map((n) => n.m));
    for (const [m, s] of passing)
      if (!keep.has(m)) {
        s.loop.stop();
        passing.delete(m);
      }
    for (const { m, far } of near.slice(0, PASSING)) {
      let s = passing.get(m);
      if (!s) {
        const at = { x: m.x, z: m.z };
        s = {
          loop: sounds.loop(m.kind === 'tram' ? 'engineTram' : 'passing', { at, n: 0 }),
          at,
          far,
          near: 0,
        };
        passing.set(m, s);
      }
      s.at.x = m.x;
      s.at.z = m.z;
      s.near += (clamp((s.far - far) / Math.max(dt, 1e-3), -30, 30) - s.near) * (1 - Math.exp(-dt / 0.12));
      s.far = far;
      // It falls as it goes by: more than a real one's would, or nobody would notice.
      const big = m.kind === 'bus' || m.kind === 'service' ? 0.76 : 1;
      s.loop.set({ n: m.v * p, pitch: big * (1 + s.near / 95), gain: m.kind === 'tram' ? 0.7 : 1 });
    }
    if (siren && siren.m !== call?.m) {
      siren.loop.stop();
      siren = null;
    }
    if (call) {
      siren ??= { loop: sounds.loop('siren', { at: call.m, n: 0.3 }), m: call.m };
      siren.loop.set({ at: { x: call.m.x, z: call.m.z } });
    }
  }

  function tyres(dt: number): void {
    const b = street.car?.body;
    if (!b) {
      skid?.stop();
      skid = null;
      was = slow = 0;
      return;
    }
    const v = Math.abs(b.v);
    slow += ((was - v) / Math.max(dt, 1e-3) - slow) * (1 - Math.exp(-dt / 0.08));
    was = v;
    braked = Math.max(0, braked - dt);
    skid ??= sounds.loop('skid');
    // (Only what the driver does to them: a car that finds its own way takes its bends quietly, and a bump is no brake.)
    const corner = b.led ? 0 : (Math.abs(b.lean) / 0.07 - GRIP) * 3.2;
    const brake = street.braking ? (slow / 26 - 0.7) * 2 : 0;
    const quick = clamp((v - 7) / 6);
    // (Grass doesn't squeak.)
    skid.set({ n: b.rough ? 0 : clamp(Math.max(corner, brake)) * quick, pitch: 1 - 0.1 * (b.size.half - 2) });
    if (street.braking && !b.rough && slow > 18 && v < 4 && v > 0.5 && !braked) {
      braked = 3;
      sounds.play(b.size.half > 3 ? 'airBrakes' : 'brakes', { gain: 0.8 });
    }
  }

  /** Where the nearest water is, within a stone's throw. */
  function shore(): (Spot & { far: number }) | null {
    const { ground } = game.world;
    for (const far of [2, 6, 11, 17, 24])
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2 + far;
        const x = self.x + Math.cos(a) * far;
        const z = self.z + Math.sin(a) * far;
        if (ground.h(x, z) < -0.1) return { x, z, far };
      }
    return null;
  }

  function round(): void {
    const { world } = game;
    const going = game.speed > 0 ? 1 : 0;
    const night = clamp(r.lighting.night);
    const rain = mix?.rain ?? 0;
    // (Even a street without a tree has a sparrow.)
    all.ambience('birds', Math.max(mix?.birds ?? 0, 0.28) * (1 - night) * (1 - 0.9 * rain));
    all.ambience('crickets', Math.max(mix?.crickets ?? 0, 0.16 * (1 - rain)) * night);
    all.ambience('rain', rain);
    const high = clamp((self.y - 14) / 60);
    all.ambience('wind', clamp((mix?.wind ?? 0.1) * 0.8 + 0.7 * high));

    let people = 0;
    const them = { x: 0, z: 0 };
    for (const w of r.pedestrians.walkers) {
      if (Math.abs(w.x - self.x) > 16 || Math.abs(w.z - self.z) > 16) continue;
      people++;
      them.x += w.x;
      them.z += w.z;
    }
    if (people)
      all.ambience('chatter', going * clamp(people / 7), { x: them.x / people, z: them.z / people });
    else all.ambience('chatter', 0);

    const edge = shore();
    all.ambience('water', edge ? 1 : 0, edge ? { x: edge.x, z: edge.z } : undefined);

    const box = { minX: self.x - 60, minZ: self.z - 60, maxX: self.x + 60, maxZ: self.z + 60 };
    let play: (Spot & { far: number }) | null = null;
    const pens: { x: number; z: number; def: string }[] = [];
    for (const id of world.civHash.query(box)) {
      const c = world.civics.get(id);
      if (c && CALLS[c.def]) pens.push(c);
      if (!c || !FOUNTAINS.has(c.def)) continue;
      const far = Math.hypot(c.x - self.x, c.z - self.z);
      if (!play || far < play.far) play = { x: c.x, z: c.z, far };
    }
    all.ambience('fountain', play ? 1 : 0, play ? { x: play.x, z: play.z } : undefined);
    // One of the animals, every so often; they are asleep by nine.
    if ((calls -= ROUND) <= 0 && pens.length && going && night < 0.6) {
      calls = 4 + Math.random() * 7;
      const { x, z, def } = pens[Math.floor(Math.random() * pens.length)]!;
      const [name, pitch] = CALLS[def]!;
      sounds.play(name, { at: { x, z }, pitch: pitch * (0.94 + Math.random() * 0.12), gain: 0.8 });
    }
    let site: (Spot & { far: number }) | null = null;
    for (const id of world.bldHash.query(box)) {
      const b = world.buildings.get(id);
      if (!b || b.state !== 0) continue;
      const far = Math.hypot(b.x - self.x, b.z - self.z);
      if (!site || far < site.far) site = { x: b.x, z: b.z, far };
    }
    // (They knock off for the night.)
    all.ambience('works', site ? going * (1 - night) : 0, site ? { x: site.x, z: site.z } : undefined);
  }

  return {
    frame(dt) {
      all.listen(self.x, self.z, facing());
      pass(dt);
      tyres(dt);
      if ((due -= dt) <= 0) {
        due = ROUND;
        round();
      }
      all.tick();
    },
    indoors() {
      // (What went by is out of sight; the birds, the rain and the wind are heard through the walls.)
      for (const s of passing.values()) s.loop.stop();
      passing.clear();
      siren?.loop.stop();
      skid?.stop();
      siren = skid = null;
      for (const kind of OUTSIDE) all.ambience(kind, 0);
      due = 0;
      all.tick();
    },
    heard(what, how) {
      if (what !== 'answer') return;
      // Each car has a voice of its own, and takes a moment to think of it.
      const id = how ?? 0;
      const c = r.traffic.cars.find((x) => x.id === id);
      const at = c && { x: c.x, z: c.z };
      sounds.play('hornCar', { at, pitch: 0.74 + ((id * 0.618) % 1) * 0.55, after: 0.45 + (id % 5) * 0.07 });
    },
    dispose() {
      if (game.audio) game.audio.share = null;
    },
  };
}
