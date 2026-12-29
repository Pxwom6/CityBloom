import { READY_COASTERS, type ParkKind } from '../../src/data/park';
import type { Command } from '../../src/sim/commands';
import { checkInvariants } from '../../src/sim/invariants';
import { fineKey, landKey, snapTo } from '../../src/sim/park/plan';
import type { SaveFile } from '../../src/sim/save';
import { Sim } from '../../src/sim/sim';
import { checksum } from '../../src/sim/sync';
import type { CoasterWish } from '../../src/sim/systems/themePark';
import { TICKS_PER_MONTH } from '../../src/sim/time';
import { buildTown } from '../helpers';
import type { Note } from '../lockstep/lifeSection';
import { played, storyOf } from './thumbs';
import { readyRing, ringFromLine, type P2 } from '../../src/sim/park/ring';
import { placeAt, type Track, type Ride } from '../../src/sim/park/track';
import { DMath } from '../../src/sim/dmath';

/**
 * The theme park's coasters across browsers: the `park` section of the determinism run. The three ready-made ones laid
 * and ridden, and three drawn with a finger, each as a hash of every number's bits: a city shared by a phone and a
 * laptop must make the same coaster of the same few corners, and pay the same for it.
 */

/** FNV-1a over the bits of any numbers. */
function bits(lists: readonly ArrayLike<number>[]): string {
  let h = 0x811c9dc5;
  for (const l of lists) {
    const bytes = new Uint8Array(Float64Array.from(l).buffer);
    for (const b of bytes) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
const hashOf = (t: Track, r: Ride): string =>
  bits([t.at, t.way, t.up, t.s, r.speed, r.time, r.down, r.aside, [r.seconds, r.top, r.home]]);

/** A line as a finger draws it: round, a figure of eight, a bean; a point every couple of metres. */
export function drawn(shape: 'oval' | 'eight' | 'bean', k = 1): P2[] {
  return Array.from({ length: 90 }, (_, i): P2 => {
    const a = (i / 90) * Math.PI * 2;
    const [c, s] = [DMath.cos(a), DMath.sin(a)];
    if (shape === 'oval') return [c * 66 * k, s * 38 * k];
    if (shape === 'eight') return [s * 62 * k, DMath.sin(2 * a) * 32 * k];
    return [c * 56 * k, (s * 30 + 16 * DMath.cos(2 * a)) * k];
  });
}

export function runParkSection(): string[] {
  const out: string[] = [];
  for (const r of READY_COASTERS) {
    const c = readyRing(r.ring);
    out.push(
      `${r.id} ${hashOf(c.track, c.ride)} ${c.thrill.score} ${c.thrill.wobble} ${placeAt(c.track, c.ride, 20)}`,
    );
  }
  for (const [shape, mood] of [
    ['oval', 'gentle'],
    ['eight', 'wild'],
    ['bean', 'classic'],
  ] as const) {
    const c = ringFromLine(drawn(shape), mood);
    out.push(
      c.ring ? `${shape} ${hashOf(c.coaster.track, c.coaster.ride)} ${JSON.stringify(c.ring)}` : c.say,
    );
  }
  return out;
}

/** Two rounds of the dodgems, which every page reckons by itself from everybody's thumbs. */
export const runDodgems = (): string[] =>
  ([[7, 2], [8, 8]] as const).map(([seed, players]) => `dodgems ${storyOf(played(seed, players))}`); // prettier-ignore

/**
 * A park in a town, by the same commands in every browser: its gate, a bigger field, a coaster, rides and stalls, paths,
 * a price, undo and redo, two months of guests, and the save played on to the same city.
 */
export function runParkTown(note: Note): string[] {
  const sim = Sim.create({ seed: 'park-xb', preset: 'river', disasters: false });
  sim.testMode = true;
  const out: string[] = [];
  const go = (cmd: Command) => {
    const r = sim.dispatch(cmd);
    note(cmd, r);
    out.push(`${cmd.type} ${r.ok ? r.cost : r.reason} ${checksum(sim)}`);
    return r;
  };
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 900_000 });
  buildTown(sim, { length: 520, streets: 3 });
  sim.advance(TICKS_PER_MONTH);
  // The first place by a road that has room for a whole field, whatever the ground is like there.
  let gate: { x: number; z: number } | null = null;
  for (const id of [...sim.state.net.segments.keys()].sort((a, b) => a - b)) {
    if (gate) break;
    const c = sim.net.curve(id);
    for (let s = 20; s < c.length - 20 && !gate; s += 20) {
      const [p, t] = [c.pointAt(s), c.tangentAt(s)];
      for (const side of [1, -1]) {
        const at = { x: p.x + t.z * side * 14, z: p.z - t.x * side * 14 };
        const r = sim.preview({ type: 'buildPark', ...at });
        if (r.ok && (r.info!.squares as number[]).length === 30) gate ??= at;
      }
    }
  }
  if (!gate) return ['no room for a park'];
  go({ type: 'placeRide', kind: 'wheel', u: 0, v: 20, turn: 0 });
  go({ type: 'buildPark', ...gate });
  const wider: number[] = [];
  for (let j = 0; j < 8; j++) for (let i = -5; i < 5; i++) wider.push(landKey(i, j));
  go({ type: 'paintPark', on: true, squares: wider, stroke: 1 });
  go({ type: 'paintPark', on: false, squares: [landKey(-5, 7), landKey(-4, 7)], stroke: 2 });
  /** On the first square of the grid that takes it. */
  const put = (kind: ParkKind | 'coaster', wish?: CoasterWish): number => {
    const ready = READY_COASTERS.find((r) => r.id === wish?.ready);
    for (let v = 12; v < 130; v += 4)
      for (let u = -80; u <= 80; u += 4) {
        const at = snapTo({ kind, turn: 0, w: ready?.w, d: ready?.d }, u, v);
        const cmd: Command = { type: 'placeRide', kind, u: at.x, v: at.z, turn: 0, ...(wish ? { coaster: wish } : {}) }; // prettier-ignore
        const dry = sim.preview(cmd);
        if (!dry.ok || !dry.info!.joined) continue;
        const r = go(cmd);
        return r.ok ? r.created![0]! : 0;
      }
    out.push(`nowhere for ${kind}`);
    return 0;
  };
  const grub = put('coaster', { ready: 'caterpillar' });
  const ship = put('ship');
  put('carousel');
  put('popcorn');
  put('bench');
  // The travelling fair's present: up, taken back and up again; and the next one, paid for.
  put('slide');
  go({ type: 'undo' });
  go({ type: 'redo' });
  put('slide');
  // A path of three squares wherever there is room for one, and the last of it taken up again.
  for (let b = 1; b < 30; b++)
    for (let a = -16; a < 14; a++) {
      const squares = [fineKey(a, b), fineKey(a + 1, b), fineKey(a + 2, b)];
      const dry = sim.preview({ type: 'paintPath', on: true, squares });
      if (!dry.ok || dry.cost < 60) continue;
      go({ type: 'paintPath', on: true, squares, stroke: 3 });
      go({ type: 'paintPath', on: false, squares: squares.slice(2), stroke: 4 });
      [a, b] = [99, 99];
    }
  go({ type: 'setPark', price: 9, name: 3 });
  go({ type: 'setCoaster', id: grub, rev: 0, look: 'dipper', called: [2, 5] });
  go({ type: 'setCoaster', id: grub, rev: 0, look: 'noodle' });
  const t = sim.state.park!.things.get(ship);
  if (t) go({ type: 'moveRide', id: ship, u: t.u, v: t.v, turn: 2 });
  go({ type: 'removeRide', id: ship });
  go({ type: 'undo' });
  go({ type: 'undo' });
  go({ type: 'redo' });
  sim.advance(TICKS_PER_MONTH);
  checkInvariants(sim);
  const { now } = sim.state.park!;
  out.push(`${now.guests} ${now.tickets} ${now.stalls} ${now.fun} ${sim.hash()}`);
  const again = Sim.fromSave(JSON.parse(JSON.stringify(sim.save('Park', true))) as SaveFile);
  sim.advance(TICKS_PER_MONTH);
  again.advance(TICKS_PER_MONTH);
  checkInvariants(sim);
  out.push(sim.hash(), again.hash());
  return out;
}
