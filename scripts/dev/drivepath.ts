/**
 * How the player's car drives, in numbers and as a picture of its path (Step Inside): how soon it is at speed, how it
 * stops, how wide it turns, a turn off a street at a junction taken by a thumb, and what a thumb's wobble does.
 * Usage: npx tsx scripts/dev/drivepath.ts [out.svg]
 */
import { writeFileSync } from 'node:fs';
import { DRIVE, steerOf, ToyCar, type Pedals } from '../../src/street/car';
import type { Place } from '../../src/street/place';

/** A flat plain. */
const PLAIN: Place = { floor: () => 0, walls: () => undefined, posts: () => undefined };
const DT = 1 / 60;
const car = (v = 0): ToyCar => {
  const c = new ToyCar({ half: 2.2, wide: 0.9, axle: 1.38 });
  c.put(PLAIN, 0, 0, 1, 0, v);
  return c;
};
const run = (c: ToyCar, s: number, ask: (t: number) => Pedals, each?: (t: number) => void) => {
  for (let t = 0; t < s; t += DT) {
    c.step(PLAIN, ask(t), DT, () => true);
    each?.(t);
  }
};
const GO: Pedals = { go: 1, brake: 0, steer: 0 };
const f = (v: number, d = 1) => v.toFixed(d);

// Off from the lights, and stopping again.
{
  const c = car();
  const at: string[] = [];
  let next = 0;
  run(
    c,
    6,
    () => GO,
    (t) => {
      const marks = [0.25, 0.5, 0.75, 0.95];
      if (next < marks.length && c.v >= DRIVE.top * marks[next]!)
        at.push(`${marks[next++]! * 100}% ${f(t + DT, 2)} s (${f(c.x, 0)} m)`);
    },
  );
  console.log(`From rest to its top of ${DRIVE.top} m/s: ${at.join(', ')}`);
  const b = car(DRIVE.top);
  let stopped = 0;
  run(
    b,
    3,
    () => ({ go: 0, brake: b.v > 0.2 ? 1 : 0, steer: 0 }),
    (t) => (stopped ||= b.v < 0.3 ? t : 0),
  );
  const roll = car(DRIVE.top);
  run(roll, 2, () => ({ go: 0, brake: 0, steer: 0 }));
  console.log(
    `Brakes from there: ${f(stopped, 2)} s, ${f(b.x, 0)} m; let go for 2 s it still does ${f(roll.v)} m/s`,
  );
}
// The wheel hard over and held, at one speed.
for (const v of [4, 8, 12, 18, 25]) {
  const c = car(v);
  const rate = c.turnRate(v);
  console.log(
    `Turning at ${v} m/s: a circle of ${f(v / rate)} m, a quarter turn in ${f(Math.PI / 2 / rate, 2)} s`,
  );
}

/** A thumb on the stick: where it is pushed to, a tenth of a second late, trembling. */
function thumb(seed: number, tremble: number) {
  let s = seed;
  const roll = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32 - 0.5;
  let shake = 0;
  let at = 0;
  return (want: number) => {
    shake += (roll() * 2 * tremble - shake) * 0.25;
    at += (want - at) * (1 - Math.exp(-DT / 0.07));
    return Math.max(-1, Math.min(1, at + shake * 2.2));
  };
}

const paths: { name: string; colour: string; points: [number, number][] }[] = [];
// Straight on for four seconds with a thumb that trembles.
for (const [name, tremble, road] of [
  ['steady', 0.08, 0],
  ['shaky', 0.25, 0],
] as const) {
  const c = car(18);
  const hand = thumb(5, tremble);
  c.guide = { heading: road, top: Infinity };
  let worst = 0;
  let turned = 0;
  let last = c.heading;
  run(
    c,
    4,
    () => ({ ...GO, go: 0.72, steer: steerOf(hand(0)) }),
    () => {
      worst = Math.max(worst, Math.abs(c.z));
      turned = Math.max(turned, Math.abs(c.heading - last) / DT);
      last = c.heading;
    },
  );
  console.log(
    `A ${name} thumb, straight on for 4 s: ${f(c.x, 0)} m on, ${f(worst, 2)} m off the line at most`,
  );
}

/**
 * A turn off a street into another (each 8 m wide, a lane 2 m from the middle): off the pedal `early` metres before
 * the crossing's middle, round with the thumb until they look along the new street.
 */
function corner(way: 1 | -1, early: number, push: number, colour: string) {
  const c = car(18);
  c.x = -45;
  c.z = 2;
  const hand = thumb(way + 3, 0.08);
  const points: [number, number][] = [];
  const begin = way > 0 ? -9 : -7.4;
  let out = 0;
  run(
    c,
    9,
    () => {
      const turned = Math.abs(c.heading);
      const to = c.x < -6 ? 0 : Math.abs(c.z) > 7 ? (way * Math.PI) / 2 : null;
      c.guide = to === null ? null : { heading: to, top: Infinity };
      const near = c.x > begin && turned < Math.PI / 2 - 0.12;
      const steer = steerOf(hand(near ? way * push : 0));
      const slow = c.x > -early && turned < 0.9;
      return { go: slow ? (c.v < 8 ? 0.5 : 0) : 1, brake: slow && c.v > 10 ? 1 : 0, steer };
    },
    () => {
      if (Math.hypot(c.x, c.z) < 60) points.push([c.x, c.z]);
      if (Math.abs(c.z) > 9 && Math.abs(c.z) < 30) out = Math.max(out, Math.abs(c.x + 2 * way));
    },
  );
  paths.push({ name: way > 0 ? 'right' : 'left', colour, points });
  console.log(
    `Turning ${way > 0 ? 'right' : 'left'} at a junction: ${f(out, 1)} m off its new lane's middle at most`,
  );
}
corner(1, 17, 1, '#d8433b');
corner(-1, 17, 0.8, '#2f86c9');
// A slalom round something in the road, and a U-turn on an avenue.
{
  const c = car(16);
  c.x = -45;
  c.z = 26;
  const hand = thumb(9, 0.08);
  const points: [number, number][] = [];
  run(
    c,
    5,
    () => ({ ...GO, go: 0.65, steer: steerOf(hand(0.62 * Math.sin(((c.x + 45) / 24) * Math.PI))) }),
    () => points.push([c.x, c.z]),
  );
  paths.push({ name: 'slalom', colour: '#4f9a6a', points });
}

const out = process.argv[2];
if (out) {
  const line = (p: [number, number][]) => p.map(([x, z]) => `${f(x)},${f(z)}`).join(' ');
  writeFileSync(
    out,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -40 100 80" width="1000" height="800">
<rect x="-50" y="-40" width="100" height="80" fill="#a9cf8b"/>
<path d="M-50-4H-6Q-4-4-4-6V-40H4V-6Q4-4 6-4H50V4H6Q4 4 4 6V40H-4V6Q-4 4-6 4H-50z" fill="#6d747c"/>
<path d="M-50 0H-7M7 0H50M0-40V-7M0 7V40" stroke="#ffd257" stroke-width=".25" stroke-dasharray="2 2"/>
${paths.map((p) => `<polyline points="${line(p.points)}" fill="none" stroke="${p.colour}" stroke-width="1.8" opacity=".55"/><polyline points="${line(p.points)}" fill="none" stroke="${p.colour}" stroke-width=".3"/>`).join('\n')}
</svg>`,
  );
}
