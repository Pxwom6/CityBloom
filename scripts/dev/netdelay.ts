/**
 * How direct a shared city feels (net-smooth): two or three players without screens in one room, over
 * lines slowed by so many milliseconds there and back, each sim paced as the page's worker paces it. For
 * what one of them does it prints the time until it stands in their own city and in their mate's, how far
 * behind the room each one runs, how evenly the time on show moves, and the messages it all took.
 *
 *   npx tsx scripts/dev/netdelay.ts [seconds=40] [speeds=1,3] [lines=60,150,400] [cases=plain,hiccup,slow]
 *
 * plain: two good machines. hiccup: the guest's page stands still for three seconds, five seconds in
 * (a phone put away, a big panel), and is measured from when it is back. slow: the guest's phone manages
 * two thirds of the ticks the speed asks for. spikes: the guest's line stops for two seconds now and then.
 */
import { MemoryStore, Room } from '../../relay/room';
import { HeadlessDriver } from '../../src/net/driver';
import { loopbackPair, type Link } from '../../src/net/link';
import { RoomSession } from '../../src/net/session';
import { Sim } from '../../src/sim/sim';
import { SPEED_TICKS_PER_SECOND } from '../../src/sim/time';
import { showTime } from '../../src/client/showTime';
import type { Command } from '../../src/sim/commands';
import type { Speed } from '../../relay/protocol';
import { buildTown, serveTown } from '../../tests/helpers';

const seconds = Number(process.argv[2] ?? 40);
const speeds = (process.argv[3] ?? '1,3').split(',').map(Number) as Speed[];
const lines = (process.argv[4] ?? '60,150,400').split(',').map(Number);
/** `OLD=1`: the time on show as it was before `showTime`. */
const old = !!process.env.OLD;
const cases = (process.argv[5] ?? 'plain,hiccup,slow').split(',');

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** One way of a line: when its last message arrives, and those under way. */
interface Way {
  at: number;
  queue: (() => void)[];
}

/** A line with a delay of half of `rtt` each way and some jitter, in order as a socket keeps it. */
class SlowLine {
  heldUntil = 0;
  constructor(private readonly rtt: number) {}
  send(fn: () => void, way: Way): void {
    const now = performance.now();
    const jitter = Math.random() ** 3 * this.rtt * 0.5;
    way.at = Math.max(way.at, now + this.rtt / 2 + jitter, this.heldUntil);
    // (Whichever timer rings first delivers the oldest: two timers due together may ring in either order.)
    way.queue.push(fn);
    setTimeout(() => way.queue.shift()!(), way.at - now);
  }
}

function connectTo(room: Room, line: SlowLine): () => Promise<Link> {
  return async () => {
    const [mine, theirs] = loopbackPair();
    const down: Way = { at: 0, queue: [] };
    const up: Way = { at: 0, queue: [] };
    const conn = {
      send: (m: unknown) => {
        const text = JSON.stringify(m);
        line.send(() => theirs.send(text), down);
      },
      close: () => theirs.close(),
    };
    room.open(conn);
    theirs.onmessage = (t) => line.send(() => room.message(conn, t), up);
    theirs.onclose = () => room.closed(conn);
    return mine;
  };
}

const town = Sim.create({ seed: 'delay', preset: 'river', cityName: 'Lagford' });
buildTown(town, { zone: true });
serveTown(town);
const save = town.save('');

interface Player {
  s: RoomSession;
  d: HeadlessDriver;
  applied: Map<string, number>;
  behind: number[];
  shown: number;
  frozen: number;
  leaps: number;
}

const pct = (list: number[], p: number) => {
  const l = [...list].sort((a, b) => a - b);
  return l.length ? l[Math.min(l.length - 1, Math.floor(l.length * p))]! : NaN;
};
const ms = (list: number[]) =>
  `${pct(list, 0.5).toFixed(0).padStart(5)} ${pct(list, 0.95).toFixed(0).padStart(5)}`;

async function play(kind: string, speed: Speed, rtt: number): Promise<string> {
  const room = new Room('DELAY2', 'local', new MemoryStore(), { now: () => performance.now() });
  const tps = SPEED_TICKS_PER_SECOND[speed]!;
  const players: Player[] = [];
  const lineOf: SlowLine[] = [];
  for (let i = 0; i < 2; i++) {
    const line = new SlowLine(rtt);
    lineOf.push(line);
    const d = new HeadlessDriver(i ? Sim.create({ seed: 'x' }) : Sim.fromSave(save), 35, 50);
    const s = new RoomSession(d, connectTo(room, line), {
      name: i ? 'Guest' : 'Host',
      color: i,
      ...(i ? {} : { create: { cityName: 'Lagford', speed } }),
    });
    d.pace = () => SPEED_TICKS_PER_SECOND[s.room?.speed ?? 0]!;
    const p: Player = { s, d, applied: new Map(), behind: [], shown: 0, frozen: 0, leaps: 0 };
    s.onApplied = (a) => {
      if (a.ev.kind === 'cmd') p.applied.set(`${a.ev.by}:${a.ev.ref}`, performance.now());
    };
    s.onNotice = (n) =>
      n.kind === 'warn' && console.log(`  (${kind} ${speed}x ${rtt} ms, ${p.s.me?.name}: ${n.text})`);
    s.onResync = (m) => console.log(`  (${kind} ${speed}x ${rtt} ms: out of step at ${m.tick})`);
    await s.start();
    players.push(p);
  }
  const [host, guest] = players as [Player, Player];
  await sleep(3000);
  if (kind === 'slow') guest.d.most = (tps * 2) / 3;
  if (kind === 'hiccup') {
    guest.d.frozen = true;
    await sleep(3000);
    guest.d.frozen = false;
  }
  await sleep(4000);
  for (const p of players) {
    p.shown = p.d.tick;
    p.s.sent = { messages: 0, bytes: 0 };
  }
  const t0 = performance.now();
  const from = room.allowed;
  let last = t0;
  // The page's clock, as `Game.frame` moves it: how often it stands still or leaps.
  const eye = setInterval(() => {
    const now = performance.now();
    const dt = (now - last) / 1000;
    last = now;
    for (const p of players) {
      p.behind.push(room.allowed - p.d.tick);
      const to = old ? Math.min(p.shown + dt * tps, p.d.tick + 8) : showTime(p.shown, p.d.tick, dt, tps);
      if (to < p.shown + dt * tps * 0.1) p.frozen += dt;
      p.shown = Math.max(to, p.shown);
      if (Math.abs(p.shown - p.d.tick) > 30) {
        p.shown = p.d.tick;
        p.leaps++;
      }
    }
  }, 16);
  const own: number[] = [];
  const mates: number[] = [];
  const waits: Promise<void>[] = [];
  let k = 0;
  let spikeAt = t0 + 4000;
  while (performance.now() - t0 < seconds * 1000) {
    if (kind === 'spikes' && performance.now() > spikeAt) {
      lineOf[1]!.heldUntil = performance.now() + 2000;
      spikeAt = performance.now() + 9000;
    }
    const [me, mate] = k % 2 ? [host, guest] : [guest, host];
    const cmd: Command = { type: 'setTax', zone: 'C', wealth: 'all', rate: 0.09 + 0.001 * (k % 5) };
    k++;
    const at = performance.now();
    const ref = (me.s as unknown as { nextRef: number }).nextRef;
    waits.push(
      me.s.command(cmd).then(async (r) => {
        if (!r.ok) return console.log('  refused:', r.reason);
        const key = `${me.s.you}:${ref}`;
        if (me === guest) own.push(performance.now() - at);
        // (A mate given a fresh copy of the city meanwhile has it there, and never applies it.)
        while (!mate.applied.has(key) && performance.now() - at < 20_000) await sleep(5);
        if (me === host && mate.applied.has(key)) mates.push(mate.applied.get(key)! - at);
      }),
    );
    await sleep(600 + Math.random() * 500);
  }
  const secs = (performance.now() - t0) / 1000;
  const sent = players.reduce((a, p) => a + p.s.sent.messages, 0);
  const rate = (room.allowed - from) / secs / tps;
  await Promise.all(waits);
  clearInterval(eye);
  const t1 = performance.now();
  guest.s.setSpeed(0);
  let mine = 0;
  let theirs = 0;
  while (!mine || !theirs) {
    if (!mine && guest.s.room?.speed === 0) mine = performance.now() - t1;
    if (!theirs && host.s.room?.speed === 0) theirs = performance.now() - t1;
    await sleep(2);
  }
  // Paused, both run out what they were allowed: the same city, to the bit?
  // (A slow one takes as long as it takes, while it gets anywhere at all.)
  for (const p of players)
    for (let i = 0, was = -1; p.d.tick < room.allowed && i < 2000; i++) {
      if (p.d.tick !== was) i = 0;
      was = p.d.tick;
      await sleep(5);
    }
  const same = host.d.tick === guest.d.tick && host.d.sim.hash() === guest.d.sim.hash();
  for (const p of players) {
    p.s.leave();
    p.d.stop();
  }
  const s = (p: Player) => (pct(p.behind, 0.5) / tps).toFixed(1);
  return (
    `${kind.padEnd(7)} ${speed}x ${String(rtt).padStart(3)} ms | own ${ms(own)} | mate's ${ms(mates)} | pause ${mine.toFixed(0).padStart(4)} ${theirs.toFixed(0).padStart(4)}` +
    ` | behind ${s(host)} ${s(guest)} s | stood still ${((host.frozen / secs) * 100).toFixed(0)} ${((guest.frozen / secs) * 100).toFixed(0)} %` +
    ` | leaps ${host.leaps} ${guest.leaps} | city at ${(rate * 100).toFixed(0)} % | ${(sent / secs / 2).toFixed(2)} msgs/s each | ${same ? 'the same city' : `NOT THE SAME CITY (ticks ${host.d.tick} and ${guest.d.tick})`}`
  );
}

console.log(
  `What the guest does until it stands (median, 95th; ms): in the guest's own city; what the host does, in the guest's`,
);
for (const kind of cases)
  for (const speed of speeds)
    for (const row of await Promise.all(lines.map((l) => play(kind, speed, l)))) console.log(row);
process.exit(0);
