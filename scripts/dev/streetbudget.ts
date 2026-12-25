/**
 * What friends down in the street cost the room's line (docs/plans/street-mates.md, "Network"): players who walk, drive
 * and stand about for an hour of a clock that is only numbers, through the page's own `Teller` and the room's own
 * `StreetDesk`; and the same of players who are in rooms (docs/plans/mates-inside.md), and of players who ride a coaster
 * all hour, together or with nobody beside them (docs/plans/theme-park.md, "Riding together").
 * Usage: npx tsx scripts/dev/streetbudget.ts [minutes]
 */
import { StreetDesk, type RoomToys, type StreetNews, type StreetSample } from '../../relay/street';
import { RoomTeller } from '../../src/inside/roomTeller';
import { BACK, GONE, riderOf, Together } from '../../src/seat/together';
import { Teller, type Watcher } from '../../src/street/mates/teller';
import type { Pose } from '../../src/street/mates/track';

const minutes = Number(process.argv[2] ?? 60);
/** What a page in a shared city says anyway: `status` once a second, and above `here` every 600 ms with the view still. */
const ANYWAY = { below: 1, above: 1 + 1 / 0.6 };
/** The pacer's `clock`, twice a second. */
const CLOCK = 2;
/** Cloudflare's free plan: requests a day, a message in counted as a twentieth of one; and 13,000 GB-s at 128 MB. */
const DAY = { messages: 100_000 * 20, seconds: 13_000 / 0.128 };

let seed = 7;
const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

/** Somebody about town: a while on foot, a while at the wheel, a while standing and looking; or never but the one. */
type Kind = 'run' | 'drive';
class About {
  readonly p: Pose;
  private left = 0;
  private want = 0;
  private bend = 0;
  constructor(
    private readonly at: { x: number; z: number },
    private readonly roam: number,
    private readonly only?: Kind,
  ) {
    this.p = {
      x: at.x + rnd() * 40,
      y: 0,
      z: at.z + rnd() * 40,
      heading: rnd() * 6,
      speed: 0,
      doing: 'stand',
    };
  }
  step(dt: number): void {
    const { p } = this;
    if ((this.left -= dt) < 0) {
      this.left = 3 + rnd() * 9;
      const r = rnd();
      p.doing = this.only ?? (r < 0.2 ? 'stand' : r < 0.6 ? 'run' : 'drive');
      this.want = p.doing === 'stand' ? 0 : p.doing === 'run' ? 3 + rnd() * 2.6 : 9 + rnd() * 12;
    }
    if (rnd() < dt * 0.8) this.bend = (rnd() - 0.5) * (p.doing === 'drive' ? 0.9 : 2.4);
    const home = Math.atan2(this.at.z - p.z, this.at.x - p.x);
    const far = Math.hypot(this.at.x - p.x, this.at.z - p.z) > this.roam;
    p.speed += (this.want - p.speed) * (1 - Math.exp(-dt / (p.doing === 'drive' ? 0.8 : 0.1)));
    if (this.want === 0 && p.speed < 0.05) p.speed = 0;
    if (p.speed > 0.3) p.heading += (far ? Math.sin(home - p.heading) * 1.5 : this.bend) * dt;
    p.x += Math.cos(p.heading) * p.speed * dt;
    p.z += Math.sin(p.heading) * p.speed * dt;
  }
}

function run(down: number, above: number, apart: number, only?: Kind) {
  let now = 1_000_000;
  const said = { messages: 0, bytes: 0 };
  const heard = { messages: 0, bytes: 0 };
  const n = down + above;
  const walkers = Array.from({ length: down }, (_, k) => new About({ x: k * apart, z: 0 }, 70, only));
  const tellers = walkers.map(() => new Teller());
  const last = new Map<number, StreetSample>();
  const tell = (m: StreetNews) => {
    heard.messages++;
    heard.bytes += JSON.stringify(m).length;
  };
  const desk = new StreetDesk({ now: () => now }, () =>
    Array.from({ length: n }, (_, k) => ({ id: k + 1, send: tell })),
  );
  for (let k = down; k < n; k++) desk.saw(k + 1, 0, 0, 500);
  const look = { cap: '#d8433b', car: null };
  const dt = 1 / 30;
  for (let t = 0; t < minutes * 60; t += dt) {
    now += dt * 1000;
    for (const [k, w] of walkers.entries()) {
      w.step(dt);
      const watch: Watcher[] = [...last]
        .filter(([id]) => id !== k + 1)
        .map(([, s]) => ({ x: s[1] / 100, z: s[3] / 100, reach: 0 }));
      for (let a = 0; a < above; a++) watch.push({ x: 0, z: 0, reach: 300 });
      const m = tellers[k]!.next(w.p, look, watch, now);
      if (!m || !('s' in m)) continue;
      said.messages++;
      said.bytes += JSON.stringify(m).length;
      last.set(k + 1, m.s);
      desk.message(k + 1, m);
    }
  }
  const hours = minutes / 60;
  const anyway = (CLOCK + down * ANYWAY.below + above * ANYWAY.above) * 3600;
  const street = said.messages / hours;
  return {
    'down, above': `${down}, ${above}`,
    doing: only ?? 'this and that',
    apart: `${apart} m`,
    'each, a second': (street / 3600 / down).toFixed(2),
    'in/h street': Math.round(street),
    'in/h with the rest': Math.round(street + anyway),
    'kB/h in': Math.round(said.bytes / 1000 / hours),
    'kB/h to each': Math.round(heard.bytes / 1000 / hours / n),
    'hours a day free': (DAY.messages / (street + anyway)).toFixed(0),
  };
}

/** Somebody in a room: across it, a sit-down, a dance, a look about, a jump now and then, and a toy every ten seconds. */
class AtHome {
  readonly p: Pose = { x: rnd() * 2, y: 0, z: rnd() * 2, heading: 0, speed: 0, doing: 'stand' };
  readonly toys: RoomToys = [rnd() * 60_000, 0, 1].map(Math.round);
  touched = false;
  private left = 0;
  private want = 0;
  step(dt: number): void {
    const { p } = this;
    this.touched = rnd() < dt / 10;
    if (this.touched) this.toys[1]!++;
    if ((this.left -= dt) < 0) {
      const r = rnd();
      this.left = r < 0.6 ? 1 + rnd() * 1.5 : 3 + rnd() * 9;
      this.want = r < 0.6 ? 2 + rnd() * 2 : 0;
      p.doing = r < 0.6 ? 'walk' : r < 0.72 ? 'sit' : r < 0.8 ? 'dance' : r < 0.84 ? 'jump' : 'stand';
      if (p.doing === 'jump') this.left = 0.6;
      if (this.want) p.heading = Math.atan2(-p.z, -p.x) + (rnd() - 0.5) * 2;
    }
    p.speed += (this.want - p.speed) * (1 - Math.exp(-dt / 0.1));
    if (!this.want && p.speed < 0.05) p.speed = 0;
    p.x += Math.cos(p.heading) * p.speed * dt;
    p.z += Math.sin(p.heading) * p.speed * dt;
  }
}

/** `rooms`: how many are in each. */
function indoors(rooms: number[]) {
  let now = 1_000_000;
  const said = { messages: 0, bytes: 0 };
  const heard = { messages: 0, bytes: 0 };
  const all = rooms.flatMap((n, room) => Array.from({ length: n }, () => ({ room, n, who: new AtHome() })));
  const n = all.length;
  const tellers = all.map((a) => new RoomTeller([0, a.room + 1, 0]));
  const tell = (m: StreetNews) => {
    heard.messages++;
    heard.bytes += JSON.stringify(m).length;
  };
  const desk = new StreetDesk({ now: () => now }, () => all.map((_, k) => ({ id: k + 1, send: tell })));
  const look = { cap: '#d8433b', car: null };
  const dt = 1 / 30;
  for (let t = 0; t < minutes * 60; t += dt) {
    now += dt * 1000;
    for (const [k, a] of all.entries()) {
      a.who.step(dt);
      const who = a.n > 1 ? 'here' : n > 1 ? 'elsewhere' : 'nobody';
      if (a.who.touched && who === 'here') tellers[k]!.nudge();
      const door = { x: a.room * 50, y: 0, z: 0, heading: 0 };
      const m = tellers[k]!.next(a.who.p, door, look, who, a.who.touched ? a.who.toys : null, now);
      if (!m) continue;
      said.messages++;
      said.bytes += JSON.stringify(m).length;
      desk.message(k + 1, m);
    }
  }
  const hours = minutes / 60;
  const inside = said.messages / hours;
  const anyway = (CLOCK + n * ANYWAY.below) * 3600;
  return {
    'in each room': rooms.join(', '),
    'each, a second': (inside / 3600 / n).toFixed(2),
    'in/h rooms': Math.round(inside),
    'in/h with the rest': Math.round(inside + anyway),
    'kB/h in': Math.round(said.bytes / 1000 / hours),
    'kB/h to each': Math.round(heard.bytes / 1000 / hours / n),
    'hours a day free': (DAY.messages / (inside + anyway)).toFixed(0),
  };
}

/** `riders` on one coaster, round after round, hands up at every drop; `above`: that many look on from the map. */
function coaster(riders: number, above: number) {
  let now = 1_700_000_000_000;
  const said = { messages: 0, bytes: 0 };
  const heard = { messages: 0, bytes: 0 };
  const n = riders + above;
  const last = new Map<number, StreetNews>();
  const tell = (m: StreetNews) => {
    heard.messages++;
    heard.bytes += JSON.stringify(m).length;
    if (m.t === 'st' && 'from' in m) last.set(m.from, m);
  };
  const desk = new StreetDesk({ now: () => now }, () =>
    Array.from({ length: n }, (_, k) => ({ id: k + 1, send: tell })),
  );
  const ROUND = 40_000;
  const all = Array.from({ length: riders }, (_, k) => {
    const you = k + 1;
    const others = n - 1;
    return new Together(1, ROUND, () => ({
      ...{ you, others, sure: true },
      riders: () =>
        [...last.values()].flatMap((m) =>
          m.t === 'st' && 's' in m && m.from !== you && m.k ? [riderOf(m.from, m.k)] : [],
        ),
      now: () => now,
      tell: (ride) => {
        const s: StreetSample = [Math.round(now % 1e9), 15_000, 100, 15_000, 0, 0, 6];
        const m = { t: 'st', s, k: ride } as const;
        said.messages++;
        said.bytes += JSON.stringify(m).length;
        desk.message(you, m);
      },
    }));
  });
  let rounds = 0;
  for (let t = 0; t < minutes * 60_000; t += 33) {
    now += 33;
    for (const o of all) {
      o.frame(now);
      const into = now - o.at;
      if (o.state === GONE) {
        // Three drops a round, a second and a half each.
        o.hands = [12_000, 20_000, 29_000].some((d) => into > d && into < d + 1500);
        if (into >= ROUND) {
          o.back();
          rounds++;
        }
      } else if (o.state === BACK && into > ROUND + 4000 + rnd() * 3000) o.again(now);
    }
  }
  const hours = minutes / 60;
  const rides = said.messages / hours;
  const anyway = (CLOCK + riders * ANYWAY.below + above * ANYWAY.above) * 3600;
  return {
    'riding, above': `${riders}, ${above}`,
    'rounds/h each': Math.round(rounds / riders / hours),
    'words a round, each': (said.messages / Math.max(1, rounds)).toFixed(1),
    'in/h coaster': Math.round(rides),
    'in/h with the rest': Math.round(rides + anyway),
    'the same, up on the map': Math.round((CLOCK + n * ANYWAY.above) * 3600),
    'kB/h to each': Math.round(heard.bytes / 1000 / hours / n),
  };
}

console.table([
  ...[2, 4, 8].map((n) => run(n, 0, 20)),
  ...[2, 4, 8].map((n) => run(n, 0, 900)),
  run(1, 1, 20),
  run(2, 6, 20),
  // (The most there is: nobody ever stands still.)
  run(4, 0, 20, 'run'),
  run(4, 0, 20, 'drive'),
]);
console.table([[1], [1, 1], [1, 1, 1, 1], [2], [4], [8], [2, 1, 1]].map(indoors));
console.table([coaster(1, 0), coaster(1, 1), coaster(2, 0), coaster(4, 0), coaster(8, 0), coaster(4, 4)]);
console.log(
  `All the same city’s time awake: ${(DAY.seconds / 3600).toFixed(1)} h a day free, whatever is said in it.`,
);
