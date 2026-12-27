import { MeshBasicMaterial } from 'three';
import { SeatSounds } from '../../../src/audio/seatSounds';
import { CHECK_RATE } from '../../../src/audio/streetCheck';
import { dressed } from '../../../src/client/parkModels';
import { READY_COASTERS } from '../../../src/data/park';
import { PLAIN } from '../../../src/look/look';
import { makeDesign } from '../../../src/models/kit/design';
import '../../../src/models/kit/parkPieces';
import { readRecipe } from '../../../src/models/kit/recipe';
import carousel from '../../../src/models/recipes/park/carousel';
import dodgems from '../../../src/models/recipes/park/dodgems';
import haunted from '../../../src/models/recipes/park/haunted';
import ship from '../../../src/models/recipes/park/ship';
import slide from '../../../src/models/recipes/park/slide';
import teacups from '../../../src/models/recipes/park/teacups';
import tower from '../../../src/models/recipes/park/tower';
import wheel from '../../../src/models/recipes/park/wheel';
import type { ParkPicture } from '../../../src/render/parkPicture';
import { eyesFor } from '../../../src/seat/eyes';
import { riddenOf } from '../../../src/seat/kinds';
import type { Sat } from '../../../src/seat/ridden';
import type { ParkThing } from '../../../src/sim/park/plan';

/** Dev (theme park): a whole round of a ride, heard from its first seat, for `ridesound.mjs`. */
const RECIPES = { wheel, tower, ship, carousel, teacups, haunted, slide, dodgems } as const;

/** Through a phone's little speaker, which plays next to nothing below 350 Hz. */
function small(x: Float32Array): Float32Array {
  const w = (2 * Math.PI * 350) / CHECK_RATE;
  const [c, a] = [Math.cos(w), Math.sin(w) / Math.SQRT2];
  const [b0, b1, a1, a2] = [(1 + c) / 2, -(1 + c), -2 * c, 1 - a].map((v) => v / (1 + a)) as [number, number, number, number]; // prettier-ignore
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  return x.map((v) => {
    const y = b0 * v + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2;
    [x2, x1, y2, y1] = [x1, v, y1, y];
    return y;
  });
}

async function heard(kind: keyof typeof RECIPES | 'coaster', many = 0) {
  const own = kind === 'coaster' ? null : RECIPES[kind];
  const model = own && dressed(makeDesign(readRecipe(JSON.parse(JSON.stringify(own))).recipe!, { kind: 'civic', def: kind, design: 1 })); // prettier-ignore
  const thing = { id: 9, kind, u: 0, v: 90, turn: 0, y: 0, ring: kind === 'coaster' ? READY_COASTERS[0]!.ring : undefined } as unknown as ParkThing; // prettier-ignore
  const picture = {
    models: { get: () => model },
    plain: new MeshBasicMaterial(),
    angles: () => (model?.turns ?? []).map(() => 0),
    carry: () => {},
  } as unknown as ParkPicture;
  const on = riddenOf(thing, picture, { x: 100, z: 100 })!;
  const ctx = new OfflineAudioContext(1, Math.ceil(CHECK_RATE * (on.seconds + 2)), CHECK_RATE);
  const sounds = new SeatSounds(() => ({ ctx: ctx as unknown as AudioContext, out: ctx.destination }));
  const mates = Array.from({ length: many }, (_, i) => ({ id: i + 2, seat: i + 1, hands: false, look: PLAIN, shirt: '#d8433b' })); // prettier-ignore
  const sat = { seat: 0, mates, up: 0, handsUp: false, clock: 0, speed: 0, calm: false, soft: false, nameOf: () => 'Sam' }; // prettier-ignore
  const eyes = eyesFor();
  const dt = 1 / 30;
  let [t, snapped] = [0, false];
  const frame = () => {
    const was = t;
    t += dt;
    if (t >= on.seconds) return;
    mates.forEach((o, i) => (o.hands = (t + i * 1.3) % 5 > 3));
    const s = Object.assign(sat, { clock: t, speed: on.speedAt(t) }) as unknown as Sat;
    on.place({ all: mates, t, dt, time: t, mine: 0, eyes: true, out: true });
    on.eyes(s, eyes, dt, 844 / 390);
    // (The button: when it asks to be pressed; otherwise a couple of seconds on, and as long off.)
    if (on.now) {
      if (on.now(s) || (was < 3 && t >= 3 && !sat.handsUp)) sat.handsUp = !sat.handsUp;
    } else sat.handsUp = t % 6 > 3;
    on.tells?.();
    if (on.drops?.()) sat.handsUp = false;
    sat.up += ((sat.handsUp ? 1 : 0) - sat.up) * Math.min(1, dt * 9);
    on.hear(sounds, was, t, s);
    if (!snapped && t >= on.photoAt) {
      snapped = true;
      sounds.play('snap');
    }
  };
  sounds.play('bell');
  for (let at = dt; at < on.seconds; at += dt)
    void ctx.suspend(at).then(() => {
      try {
        frame();
      } finally {
        void ctx.resume();
      }
    });
  const buffer = await ctx.startRendering();
  const x = buffer.getChannelData(0);
  const peak = x.reduce((n, v) => Math.max(n, Math.abs(v)), 0);
  // Every second of it, and which are the loudest.
  const seconds = (y: Float32Array) =>
    Array.from({ length: Math.floor(on.seconds) }, (_, i) => {
      let sum = 0;
      for (let k = i * CHECK_RATE; k < (i + 1) * CHECK_RATE; k++) sum += y[k]! * y[k]!;
      return [i, 10 * Math.log10(sum / CHECK_RATE + 1e-12)] as const;
    });
  const mean = (of: ReturnType<typeof seconds>) =>
    10 * Math.log10(of.reduce((n, [, db]) => n + 10 ** (db / 10), 0) / of.length);
  const each = seconds(x);
  const all = mean(each);
  const phone = mean(seconds(small(x)));
  const pcm = Array.from(x, (v) => Math.max(-32767, Math.min(32767, Math.round(v * 32767))));
  const loudest = [...each].sort((a, b) => b[1] - a[1]).slice(0, 5).sort((a, b) => a[0] - b[0]); // prettier-ignore
  return { seconds: on.seconds, all, phone, peak, loudest, rate: CHECK_RATE, pcm };
}
Object.assign(window, { heard });
