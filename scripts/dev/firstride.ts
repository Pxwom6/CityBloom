/**
 * How long a small town takes from its thousandth resident, when a theme park may be built, to its first ride: as it was,
 * with the travelling fair's ride alone, and with its pitch too; and how the town stands afterwards
 * (docs/plans/first-ride.md).
 *
 *   npx tsx scripts/dev/firstride.ts [seed:preset …] [--log] [--save dir]   (--save: only the towns, at their thousand)
 *
 * The town is laid out street by street as one was in a played second hour (docs/plans/first-hour-2.md), by a player who
 * looks at it four times a month: what runs short first, then services, then the next streets while people want in. At
 * 1,000 residents it is saved, and played on several ways: with no park, and with one, by somebody who saves for it and
 * by somebody who goes on building meanwhile.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { decodeSave, encodeSave } from '../../src/client/saves';
import { CIVIC } from '../../src/data/civic';
import { FUNFAIR, PARK, PARK_THING } from '../../src/data/park';
import type { MapPreset } from '../../src/data/world';
import type { Command } from '../../src/sim/commands';
import { snapTo } from '../../src/sim/park/plan';
import { Sim } from '../../src/sim/sim';
import { TICKS_PER_MONTH } from '../../src/sim/time';
import { roadsidePose } from '../../src/sim/world/civic';

type Line = [x0: number, z0: number, x1: number, z1: number];
type Kind = 'R' | 'C' | 'I';
interface Block {
  roads: Line[];
  zones: [Kind, ...Line][];
}
/** The streets as they were drawn that hour: metres east of the highway's end, and north (less) or south of it. */
const BLOCKS: Block[] = [
  {
    roads: [
      [0, 0, 536, 0],
      [96, 0, 96, -170],
      [206, 0, 206, -170],
      [96, -170, 206, -170],
    ],
    zones: [
      ['R', 36, -24, 76, -24],
      ['R', 118, -24, 184, -24],
      ['R', 36, 24, 206, 24],
      ['R', 74, -60, 74, -150],
      ['C', 238, -24, 296, -24],
      ['I', 396, 24, 456, 24],
      ['I', 396, -24, 456, -24],
    ],
  },
  {
    roads: [],
    zones: [
      ['R', 228, -60, 228, -150],
      ['R', 184, -60, 184, -150],
      ['R', 118, -60, 118, -150],
    ],
  },
  {
    roads: [
      [316, 0, 316, -170],
      [206, -170, 316, -170],
      [96, 0, 96, 170],
      [206, 0, 206, 170],
      [96, 170, 206, 170],
    ],
    zones: [
      ['R', 294, -40, 294, -150],
      ['R', 226, -192, 296, -192],
      ['R', 74, 45, 74, 150],
      ['R', 118, 45, 118, 150],
      ['R', 184, 45, 184, 150],
      ['C', 228, 45, 228, 110],
      ['I', 356, 24, 376, 24],
      ['I', 356, -24, 376, -24],
    ],
  },
  {
    roads: [
      [536, 0, 676, 0],
      [436, 0, 436, -170],
    ],
    zones: [
      ['I', 414, -45, 414, -150],
      ['I', 458, -45, 458, -150],
    ],
  },
  {
    roads: [
      [316, -170, 316, -300],
      [206, -170, 206, -300],
      [206, -300, 316, -300],
      [206, 170, 316, 170],
      [316, 170, 316, 0],
    ],
    zones: [
      ['R', 294, -200, 294, -280],
      ['R', 228, -200, 228, -280],
      ['R', 184, -200, 184, -280],
      ['R', 226, -322, 296, -322],
      ['R', 338, -200, 338, -280],
      ['R', 294, 45, 294, 150],
      ['R', 226, 192, 296, 192],
      ['C', 338, 45, 338, 120],
    ],
  },
  {
    roads: [
      [96, 170, 96, 300],
      [206, 170, 206, 300],
      [96, 300, 206, 300],
      [316, 170, 316, 300],
      [206, 300, 316, 300],
    ],
    zones: [
      ['R', 74, 200, 74, 280],
      ['R', 118, 200, 118, 280],
      ['R', 184, 200, 184, 280],
      ['R', 228, 200, 228, 280],
      ['R', 294, 200, 294, 280],
      ['R', 338, 200, 338, 280],
      ['I', 536, -24, 596, -24],
    ],
  },
  {
    roads: [
      [536, 0, 536, -170],
      [436, -170, 536, -170],
    ],
    zones: [
      ['I', 514, -45, 514, -150],
      ['I', 558, -45, 558, -150],
      ['C', 338, -60, 338, -150],
    ],
  },
  {
    roads: [
      [96, 300, 96, 420],
      [206, 300, 206, 420],
      [96, 420, 206, 420],
    ],
    zones: [
      ['R', 74, 330, 74, 400],
      ['R', 118, 330, 118, 400],
      ['R', 184, 330, 184, 400],
      ['C', 228, 330, 228, 400],
      ['R', 116, 442, 196, 442],
    ],
  },
  {
    roads: [
      [206, 420, 316, 420],
      [316, 300, 316, 420],
    ],
    zones: [
      ['R', 294, 330, 294, 400],
      ['R', 338, 330, 338, 400],
      ['R', 226, 442, 296, 442],
    ],
  },
];
/** What a town wants besides, where it stood that hour, and from how many residents on somebody thinks of it. */
const SERVICES: [def: string, from: number, x: number, dz: number][] = [
  ['clinic', 430, 206, -80],
  ['landfill', 700, 600, -24],
  ['police', 900, 316, -90],
  ['primary', 900, 96, 90],
];
/** Kept in hand when anything else is bought ($). */
const PURSE = 1500;
/** So often the player looks (ticks). */
const LOOK = TICKS_PER_MONTH / 4;

type Habit = 'no park' | 'saves' | 'builds on';
/** What a first park costs: as it was before the fair; its ride for nothing; its pitch as well (as it is). */
type Deal = 'as it was' | 'the ride alone' | 'pitch and ride';
interface Told {
  gate?: number;
  ride?: number;
  after?: number;
  paid: number;
}

class Mayor {
  blocks = 0;
  bought = new Set<string>();
  readonly told: Told = { paid: 0 };
  readonly lines: string[] = [];
  readonly at: { x: number; z: number };

  constructor(
    readonly sim: Sim,
    readonly habit: Habit = 'no park',
    readonly deal: Deal = 'pitch and ride',
  ) {
    const c = sim.state.net.nodes.get(sim.state.highway.connect)!;
    this.at = { x: c.x, z: c.z };
  }

  get cash(): number {
    return this.sim.state.treasury;
  }
  get month(): number {
    return this.sim.state.tick / TICKS_PER_MONTH;
  }
  private note(what: string): void {
    this.lines.push(`${this.month.toFixed(2)} ${what} ($${Math.round(this.cash)} left)`);
  }

  /** By the nearest road to there that has room. */
  private near(def: string, dx: number, dz: number): boolean {
    const d = CIVIC.get(def)!;
    const { sim } = this;
    if (this.cash < d.cost + PURSE) return false;
    const p = { x: this.at.x + dx, z: this.at.z + dz };
    const spots = [...sim.state.net.segments.values()]
      .filter((g) => g.type !== 'highway' && sim.isSegmentConnected(g.id))
      .flatMap((g) => {
        const curve = sim.net.curve(g.id);
        const out = [];
        for (let at = d.w / 2 + 8; at < curve.length - d.w / 2 - 8; at += 8)
          for (const side of [1, -1] as const) out.push(roadsidePose(sim.net, g.id, at, side, d.d));
        return out;
      })
      .map((q) => ({ q, far: Math.hypot(q.x - p.x, q.z - p.z) }))
      .sort((a, b) => a.far - b.far);
    for (const { q } of spots) {
      const cmd: Command = { type: 'placeBuilding', def, ...q };
      const dry = sim.preview(cmd);
      // (Nobody clears homes for it while there is a field.)
      if (!dry.ok || (dry.info?.demolish as number) > 0 || !sim.dispatch(cmd).ok) continue;
      this.note(def);
      return true;
    }
    return false;
  }

  private next(): boolean {
    const b = BLOCKS[this.blocks];
    if (!b) return false;
    const { x, z } = this.at;
    const road = ([x0, z0, x1, z1]: Line): Command => ({
      type: 'buildRoad',
      road: 'street',
      points: [
        { x: x + x0, z: z + z0 },
        { x: x + x1, z: z + z1 },
      ],
    });
    const cost = b.roads.reduce((n, l) => {
      const r = this.sim.preview(road(l));
      return n + (r.ok ? r.cost : 0);
    }, 0);
    if (this.cash < cost * 1.15 + PURSE) return false;
    for (const l of b.roads) this.sim.dispatch(road(l));
    for (const [zone, x0, z0, x1, z1] of b.zones)
      this.sim.dispatch({
        type: 'zone',
        zone,
        area: {
          kind: 'brush',
          points: [
            { x: x + x0, z: z + z0 },
            { x: x + x1, z: z + z1 },
          ],
          radius: 24,
        },
      });
    this.blocks++;
    this.note(`streets ${this.blocks}`);
    return true;
  }

  /** The gate where most field is to be had and no home goes, then the ride: the cheapest there is. */
  private park(): boolean {
    const { sim } = this;
    if (!sim.state.park) {
      const price = this.deal === 'pitch and ride' ? FUNFAIR.gate : PARK.cost;
      if (this.cash < price + PURSE) return false;
      let best: { cmd: Command; n: number } | null = null;
      for (const g of sim.state.net.segments.values()) {
        if (g.type === 'highway') continue;
        const curve = sim.net.curve(g.id);
        for (let at = 20; at < curve.length - 20; at += 24)
          for (const side of [1, -1] as const) {
            const q = roadsidePose(sim.net, g.id, at, side, 12);
            const cmd: Command = { type: 'buildPark', x: q.x, z: q.z };
            const r = sim.preview(cmd);
            if (!r.ok) continue;
            const n = (r.info!.squares as number[]).length - 8 * (r.info!.demolish as number);
            if (n > (best?.n ?? 0)) best = { cmd, n };
          }
      }
      if (this.deal === 'as it was') sim.state.fair = 'gone';
      if (!best || !sim.dispatch(best.cmd).ok) return false;
      if (this.deal === 'the ride alone') sim.spend(PARK.cost - FUNFAIR.gate, 'construction');
      this.told.gate = this.month;
      this.told.paid += price;
      this.note('the gate');
    }
    if (this.told.ride !== undefined) return false;
    for (let v = 8; v < 80; v += 4)
      for (const way of [-1, 1])
        for (let u = 0; u < 50; u += 4) {
          const at = snapTo({ kind: FUNFAIR.ride, turn: 0 }, u * way, v);
          const cmd: Command = { type: 'placeRide', kind: FUNFAIR.ride, u: at.x, v: at.z, turn: 0 };
          const r = sim.preview(cmd);
          if (!r.ok || !r.info!.joined) continue;
          if (r.cost && this.cash < r.cost + PURSE) return false;
          if (!sim.dispatch(cmd).ok) continue;
          this.told.ride = this.month;
          this.told.paid += r.cost;
          this.told.after = this.cash;
          this.note(`the ride, $${Math.round(r.cost)}`);
          return true;
        }
    return false;
  }

  /** What somebody does who looks at the town just then. */
  look(): void {
    const { sim } = this;
    const { utilities: u, population: people, demand } = sim.stats();
    // What runs short comes before anything.
    const short = (n: { supply: number; demand: number; unserved: number }) =>
      n.unserved > 0 || n.supply < n.demand * 1.12;
    if (this.blocks) {
      if (short(u.power) && !(this.cash > 20_000 && this.near('coal', 640, 40))) this.near('wind', 520, 24);
      if (short(u.water)) this.near('pump', 96 + 40 * (this.month % 3), -190);
      if (short(u.sewage)) this.near('septic', 600, 24);
      if (!this.bought.has('firestation') && this.near('firestation', 276, 24))
        this.bought.add('firestation');
    }
    const parkSoon =
      this.habit !== 'no park' && this.told.ride === undefined && people >= PARK.unlockPopulation;
    if (parkSoon && this.park()) return;
    const saving = parkSoon && this.habit === 'saves';
    for (const [def, from, x, dz] of SERVICES)
      if (!saving && people >= from && !this.bought.has(def) && this.near(def, x, dz)) this.bought.add(def);
    if (saving) return;
    const wanted = Math.max(demand.R, demand.C, demand.I);
    if (!this.blocks || (this.blocks === 1 ? people > 180 : wanted > 0.25)) this.next();
  }

  /** On to `done`, or so many months at most. */
  play(months: number, done: () => boolean = () => false): void {
    const end = this.sim.state.tick + months * TICKS_PER_MONTH;
    while (this.sim.state.tick < end && !done()) {
      if (this.sim.state.tick % LOOK === 0) this.look();
      this.sim.step();
    }
  }
}

const args = process.argv.slice(2);
const dir = args.includes('--save') ? args[args.indexOf('--save') + 1]! : null;
const towns = args.filter((a) => !a.startsWith('--') && a !== dir);
const log = args.includes('--log');
const money = (n: number) => `${n < 0 ? '−' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
/** Game months as minutes of play: three at the plain speed, one at the fastest. */
const minutes = (m: number) =>
  `${m.toFixed(1)} months, ${(m * 3).toFixed(0)} min at 1×, ${m.toFixed(0)} at 3×`;

for (const town of towns.length ? towns : ['phone:river', 'phone:coast', 'phone:lakes']) {
  const [seed, preset] = town.split(':') as [string, MapPreset];
  const sim = Sim.create({ seed, preset, difficulty: 'normal' });
  const first = new Mayor(sim);
  first.look();
  first.play(60, () => sim.stats().population >= PARK.unlockPopulation);
  const at = sim.stats();
  console.log(`\n== ${town}`);
  if (log) console.log(first.lines.join('\n'));
  if (at.population < PARK.unlockPopulation) {
    console.log(
      `never 1,000: ${at.population} after ${first.month.toFixed(0)} months, ${money(at.treasury)}`,
    );
    continue;
  }
  console.log(
    `1,000 residents after ${minutes(first.month)}; ${money(at.treasury)} in hand, ${money(at.netMonthly)} a month`,
  );
  const file = encodeSave(sim.save());
  if (dir) {
    mkdirSync(dir, { recursive: true });
    writeFileSync(`${dir}/${seed}-${preset}.citybloom`, file);
    continue;
  }
  const from = first.month;
  const on = (habit: Habit, deal?: Deal): Mayor => {
    const m = new Mayor(Sim.fromSave(decodeSave(file)), habit, deal);
    m.blocks = first.blocks;
    m.bought = new Set(first.bought);
    return m;
  };
  const YEAR = 12;
  const plain = on('no park');
  plain.play(YEAR);
  const p = plain.sim.stats();
  console.log(
    `no park: a year on ${p.population} residents, ${money(p.treasury)}, ${money(p.netMonthly)} a month`,
  );
  for (const habit of ['saves', 'builds on'] as const)
    for (const deal of ['as it was', 'the ride alone', 'pitch and ride'] as const) {
      const m = on(habit, deal);
      m.play(60, () => m.told.ride !== undefined);
      const words = `${habit}, ${deal}`;
      if (m.told.ride === undefined) {
        console.log(`${words}: no ride in five years (gate ${m.told.gate?.toFixed(1) ?? 'never'})`);
        continue;
      }
      const day = m.sim.stats();
      let least = m.cash;
      const till = m.month + YEAR;
      while (m.month < till) {
        m.play(0.25);
        least = Math.min(least, m.cash);
      }
      const y = m.sim.stats();
      console.log(
        `${words}: the ride after ${minutes(m.told.ride - from)} (the gate after ${(m.told.gate! - from).toFixed(1)}); ` +
          `paid ${money(m.told.paid)}, ${money(m.told.after!)} left that day, ${money(day.netMonthly)} a month, ` +
          `${day.population} residents. The year after: never under ${money(least)}, then ${money(y.treasury)}, ` +
          `${money(y.netMonthly)} a month, ${y.population} residents, ${y.park?.guests ?? 0} guests a day, ` +
          `${m.sim.state.economy.loans.length} loans`,
      );
      if (log) console.log(m.lines.join('\n'));
    }
}
console.log(
  `\n(The gate ${money(PARK.cost)}, a first one ${money(FUNFAIR.gate)}; the first ride ${money(PARK_THING.get(FUNFAIR.ride)!.cost)}, or nothing.)`,
);
