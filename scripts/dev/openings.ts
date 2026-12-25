/**
 * Hand-written openings: how a new city's first years go on each land when it is laid out as a person would,
 * by a plan of its own and not the balance mayor's. Streets in blocks of 240 by 320 m off one avenue, zoned
 * homes, shops and work; power, water and drains when they run short; a clinic, a fire engine, a landfill and a
 * school as the town grows, in the order the advisors ask for them; another block when homes or work are wanted
 * and there is money for it. `--late` builds the landfill first and the clinic and fire station whenever, as
 * somebody would who never opens the advisors: on Tough that town empties, then burns, on any land.
 *
 *   npx tsx scripts/dev/openings.ts [river,desert,islands,…] [easy,normal,hard] [seeds=5] [months=36] [--plan highway|river|both] [--each] [--late]
 *
 * `highway`: the town begins where the highway comes in, on ground water. `river`: a street runs to the river
 * first (or 700 m in, where there is none) and the town begins there, on a river pump. Prints the residents at
 * months 6, 12, 24 and 36, the least money on hand, and how many went broke (medians over the seeds: nine or
 * more on Tough, where one fire makes a town's fortune or ruin).
 */
import { CIVIC } from '../../src/data/civic';
import { GRID_CELL, GRID_RES, MAP_SIZE, SHORE_HEIGHT, type MapPreset } from '../../src/data/world';
import { ROWS } from '../../src/data/zones';
import type { Command } from '../../src/sim/commands';
import type { Vec2 } from '../../src/sim/geom';
import { Sim } from '../../src/sim/sim';
import type { Difficulty } from '../../src/sim/state';
import { TICKS_PER_HOUR } from '../../src/sim/time';
import { pumpWouldGive } from '../../src/sim/systems/utilities';
import { deadEnds, roadsidePose } from '../../src/sim/world/civic';

const args = process.argv.slice(2);
const opt = (n: string, d: string) => {
  const i = args.indexOf(n);
  return i >= 0 ? args.splice(i, 2)[1]! : d;
};
const plans = opt('--plan', 'both');
const each = args.includes('--each');
if (each) args.splice(args.indexOf('--each'), 1);
const late = args.includes('--late');
if (late) args.splice(args.indexOf('--late'), 1);
const presets = (args[0] ?? 'river,desert').split(',') as MapPreset[];
const levels = (args[1] ?? 'easy,normal,hard').split(',') as Difficulty[];
const seeds = Number(args[2] ?? 5);
const months = Number(args[3] ?? 36);

const [BLOCK, HALF, ROW] = [240, 160, 380];
/** The blocks in the order they are built: along the avenue's line, then the rows either side. */
const ORDER: [number, number][] = [
  [0, 0],
  [1, 0],
  [0, -1],
  [1, -1],
  [0, 1],
  [1, 1],
  [2, 0],
  [0, -2],
  [0, 2],
  [1, -2],
  [1, 2],
  [2, -1],
  [2, 1],
];

/** Kept to the south end of a street, by the work; the rest goes to the north end, by the homes. */
const DIRTY = new Set(['septic', 'landfill', 'coal', 'wind']);

class Opening {
  readonly sim: Sim;
  readonly c: Vec2;
  /** Where the town begins, along the avenue's line, and which way it grows from there. */
  private x0 = 0;
  private way: 1 | -1 = 1;
  private blocks: { at: string; x: number; z: number; streets: number[] }[] = [];
  private tried = new Set<string>();
  least = Infinity;
  broke = false;

  constructor(
    seed: string,
    preset: MapPreset,
    difficulty: Difficulty,
    readonly byRiver: boolean,
  ) {
    this.sim = Sim.create({ seed, preset, difficulty, disasters: false });
    const hw = this.sim.state.net.nodes.get(this.sim.state.highway.connect)!;
    this.c = { x: hw.x, z: hw.z };
    if (byRiver) this.toTheRiver();
    else if (preset === 'islands') this.inland();
    this.block();
    if (this.sim.state.treasury > 40_000) this.block();
    this.put('wind');
    this.put('wind');
    this.water();
    this.put('septic');
    this.put('septic');
  }

  private go(cmd: Command) {
    return this.sim.dispatch(cmd);
  }
  private wet(x: number, z: number): boolean {
    return this.sim.terrain.heightAt(x, z) < SHORE_HEIGHT;
  }
  private road(road: 'street' | 'avenue', a: Vec2, b: Vec2): number[] {
    const r = this.go({ type: 'buildRoad', road, points: [a, b] });
    return r.ok ? r.created! : [];
  }

  /** The islands' highway comes ashore on a causeway: a street in to where the first block is dry all over. */
  private inland(): void {
    const dry = (x0: number) => {
      for (let dx = 0; dx <= BLOCK; dx += 40)
        for (let dz = -HALF; dz <= HALF; dz += 40)
          if (this.wet(this.c.x + x0 + dx, this.c.z + dz)) return false;
      return true;
    };
    let x0 = 0;
    while (x0 < 500 && !dry(x0)) x0 += 20;
    if (!x0 || x0 >= 500) return;
    this.x0 = x0;
    this.road('street', this.c, { x: this.c.x + x0, z: this.c.z });
  }

  private toTheRiver(): void {
    // The first water along any of the first block's streets.
    let bank = this.c.x + 40;
    const dry = (x: number) => [-HALF, -80, 0, 80, HALF].every((dz) => !this.wet(x, this.c.z + dz));
    while (bank < this.c.x + 700 && dry(bank)) bank += 8;
    // The town's last street stands a pump's reach from the water, and it grows back towards the highway.
    const end = bank - 48;
    this.x0 = end - BLOCK - this.c.x;
    if (this.x0 < 60) this.x0 = 0;
    else {
      this.road('street', this.c, { x: this.c.x + this.x0, z: this.c.z });
      this.way = -1;
    }
  }

  /** The next block there is room for: its avenue, two streets and what they are zoned for. */
  private block(): boolean {
    for (const [i, j] of ORDER) {
      const at = `${i},${j}`;
      // (Each beside one that is there, or the town would have no way to it.)
      const beside = [`${i - 1},${j}`, `${i + 1},${j}`, `${i},${j - 1}`, `${i},${j + 1}`];
      if (this.tried.has(at) || (this.blocks.length && !this.blocks.some((b) => beside.includes(b.at))))
        continue;
      this.tried.add(at);
      const x = this.c.x + this.x0 + this.way * i * BLOCK;
      const z = this.c.z + j * ROW;
      if (x < this.c.x - 1 || x + BLOCK > MAP_SIZE - 40 || z - HALF < 40 || z + HALF > MAP_SIZE - 40)
        continue;
      let dry = true;
      for (let dx = 0; dx <= BLOCK && dry; dx += 40)
        for (let dz = -HALF; dz <= HALF && dry; dz += 40) dry = !this.wet(x + dx, z + dz);
      if (!dry) continue;
      const main = this.road('avenue', { x, z }, { x: x + BLOCK, z });
      if (!main.length) continue;
      const streets: number[] = [];
      for (const dx of [70, 170]) {
        streets.push(...this.road('street', { x: x + dx, z: z - HALF }, { x: x + dx, z: z + HALF }));
        // Joined to the row between it and the avenue's.
        if (j) {
          const from = z - Math.sign(j) * HALF;
          this.road(
            'street',
            { x: x + dx, z: from },
            { x: x + dx, z: from - Math.sign(j) * (ROW - 2 * HALF) },
          );
        }
      }
      const zone = (letter: 'R' | 'C' | 'I', dz: number, radius: number) =>
        this.go({
          type: 'zone',
          zone: letter,
          area: {
            kind: 'brush',
            points: [
              { x: x + 10, z: z + dz },
              { x: x + BLOCK - 10, z: z + dz },
            ],
            radius,
          },
        });
      zone('R', -95, 66);
      // (Work goes on the side away from the homes of the row above, in every other block.)
      zone(this.blocks.length % 2 ? 'R' : 'I', 95, 66);
      zone('C', 0, 24);
      this.blocks.push({ at, x, z, streets });
      return true;
    }
    return false;
  }

  /** Put a building beside a street of the town's, the newest block's first. */
  private put(def: string, only?: number[]): boolean {
    const d = CIVIC.get(def)!;
    if (!this.sim.isUnlocked(d.unlockPopulation) || this.sim.state.treasury < d.cost + 1_000) return false;
    const segs = only ?? [...this.blocks].reverse().flatMap((b) => b.streets);
    if (def === 'pump') return this.pump();
    for (const id of segs) {
      if (!this.sim.state.net.segments.has(id)) continue;
      // (A river pump goes on where the street ends at the river.)
      for (const { pose } of d.bank ? deadEnds(this.sim.net, id, d.d) : [])
        if (this.go({ type: 'placeBuilding', def, ...pose }).ok) return true;
      const len = this.sim.net.curve(id).length;
      // From a far end in, for shops and homes want the avenue: what is dirty at the end where the work is.
      const spots: number[] = [];
      for (let s = d.w / 2 + 4; s < len - d.w / 2 - 4; s += 8) spots.push(s);
      if (DIRTY.has(def)) spots.reverse();
      for (const s of spots)
        for (const side of [1, -1] as const)
          if (this.go({ type: 'placeBuilding', def, ...roadsidePose(this.sim.net, id, s, side, d.d) }).ok)
            return true;
    }
    return false;
  }

  /** A ground water pump where the place tool says it gives the most, off the avenue or a side street. */
  private pump(): boolean {
    const d = CIVIC.get('pump')!;
    let best: { gives: number; pose: ReturnType<typeof roadsidePose> } | null = null;
    for (const g of this.sim.state.net.segments.values()) {
      if ((g.type !== 'street' && g.type !== 'avenue') || !this.sim.isSegmentConnected(g.id)) continue;
      const len = this.sim.net.curve(g.id).length;
      for (let s = 14; s < len - 14; s += 24)
        for (const side of [1, -1] as const) {
          const pose = roadsidePose(this.sim.net, g.id, s, side, d.d);
          // (Not by the drains and the works.)
          if (this.sim.groundPollutionAt(pose.x, pose.z) > 0.1) continue;
          const gives = pumpWouldGive(this.sim, d, pose.x, pose.z)!.water;
          if (gives <= (best?.gives ?? 0)) continue;
          if (this.sim.preview({ type: 'placeBuilding', def: 'pump', ...pose }).ok) best = { gives, pose };
        }
    }
    return !!best && this.go({ type: 'placeBuilding', def: 'pump', ...best.pose }).ok;
  }

  private river: number[] | null = null;
  /** More water: from the river if the town is by it (or can pay for the way there), or from the ground. */
  private water(): boolean {
    if (this.byRiver || this.river) {
      const near = this.river ?? this.byTheWater();
      if (near.length && this.put('riverpump', near)) return true;
    }
    return this.put('pump');
  }

  /** Streets with an end by the water; one is built to it from the town's nearest if there is none. */
  private byTheWater(): number[] {
    const wd = this.sim.waterDist();
    const at = (p: Vec2) =>
      wd[
        Math.min(GRID_RES - 1, Math.floor(p.z / GRID_CELL)) * GRID_RES +
          Math.min(GRID_RES - 1, Math.floor(p.x / GRID_CELL))
      ]!;
    const found = [...this.sim.state.net.segments.values()]
      .filter((g) => g.type === 'street' || g.type === 'avenue')
      .filter((g) => {
        const c = this.sim.net.curve(g.id);
        return Math.min(at(c.pointAt(0)), at(c.pointAt(c.length))) < 56;
      })
      .map((g) => g.id);
    if (found.length) return (this.river = found);
    for (const dz of [0, 160, -160]) {
      const x = Math.max(...this.blocks.map((b) => b.x)) + (dz ? 170 : BLOCK);
      let to = x;
      while (to < x + 700 && !this.wet(to + 24, this.c.z + dz)) to += 8;
      if (to >= x + 700 || to - x < 30) continue;
      const made = this.road('street', { x, z: this.c.z + dz }, { x: to, z: this.c.z + dz });
      if (made.length) return (this.river = made.reverse());
    }
    return [];
  }

  /** What a person does on looking at the town, four times a day. */
  private look(): void {
    const { sim } = this;
    const st = sim.stats();
    const { power, water, sewage } = st.utilities;
    if (power.supply < power.demand * 1.12 + 6) {
      if (!this.put(power.demand > 260 ? 'coal' : 'wind')) this.put('wind');
    }
    if (water.supply < water.demand * 1.12 + 6) this.water();
    if (sewage.supply < sewage.demand * 1.12 + 6) this.put('septic');
    const has = (def: string) => [...sim.state.civics.values()].filter((c) => c.def === def).length;
    const pop = st.population;
    const due: [string, number][] = [
      ...((late
        ? [
            ['landfill', 120],
            ['park_small', 200],
            ['clinic', 350],
            ['firestation', 500],
          ]
        : [
            ['clinic', 150],
            ['firestation', 250],
            ['landfill', 260],
            ['park_small', 300],
          ]) as [string, number][]),
      ['primary', 800],
      ['park_small', 1_000],
      ['police', 1_400],
      ['landfill', 2_600],
      ['clinic', 3_200],
      ['primary', 3_200],
      ['firestation', 4_500],
    ];
    const want = new Map<string, number>();
    for (const [def, at] of due) {
      want.set(def, (want.get(def) ?? 0) + 1);
      if (pop >= at && has(def) < want.get(def)!) {
        this.put(def);
        break;
      }
    }
    // Another block when homes or work are wanted, with some money kept back; a loan for it once.
    const cost = BLOCK * 26 + 2 * 2 * HALF * 10 + 1_500;
    const d = st.demand;
    const flush = st.treasury > 2 * cost + 10_000;
    const wanted = (v: number, zone: 1 | 2 | 3) =>
      v > (flush ? 0.08 : 0.16) && this.full(zone, flush ? 0.4 : 0.3);
    if (wanted(d.R, 1) || wanted(d.I, 3) || wanted(d.C, 2)) {
      if (st.treasury > cost + 2_500) this.block();
      else if (st.netMonthly > 400 && !sim.state.economy.loans.length)
        this.go({ type: 'takeLoan', amount: 25_000 });
    }
    if (st.treasury < 2_000 && !sim.state.economy.loans.length) this.go({ type: 'takeLoan', amount: 25_000 });
  }

  /** Are the lots zoned for something (1 homes, 2 shops, 3 work) nearly all built on? */
  private full(zone: 1 | 2 | 3, share: number): boolean {
    let lots = 0;
    let empty = 0;
    for (const b of this.sim.state.net.blocks.values())
      // (A lot's front cell: a deep building fills the ones behind it, and a shallow one leaves them.)
      for (let i = 0; i < b.zone.length; i += ROWS)
        if (b.zone[i] === zone && b.valid[i]) {
          lots++;
          if (!b.bld[i]) empty++;
        }
    return !lots || empty / lots < share;
  }

  /** What the town is short of, for a look at one run. */
  story(): string {
    const st = this.sim.stats();
    const d = st.demand;
    return `demand R ${d.R.toFixed(2)} C ${d.C.toFixed(2)} I ${d.I.toFixed(2)}, jobs ${this.sim.state.totals.jobs}, blocks ${this.blocks.length}, ${[...this.sim.state.civics.values()].map((c) => c.def).join(' ')}`;
  }

  play(): { pop: number[]; net: number } {
    const pop: number[] = [];
    for (let m = 1; m <= months; m++) {
      for (let q = 0; q < 4; q++) {
        this.sim.advance(6 * TICKS_PER_HOUR);
        if (!this.sim.state.economy.bankrupt) this.look();
        this.least = Math.min(this.least, this.sim.state.treasury);
      }
      if ([6, 12, 24, 36].includes(m)) pop.push(this.sim.state.totals.population);
    }
    this.broke = this.sim.state.economy.bankrupt;
    return { pop, net: this.sim.stats().netMonthly };
  }
}

const median = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1]!;
const fmt = (n: number) => Math.round(n).toLocaleString('en-US').padStart(8);
console.log(
  `${'land'.padEnd(10)}${'level'.padEnd(8)}${'plan'.padEnd(9)}   month 6      12      24      36   net/mo  least money  broke`,
);
for (const preset of presets)
  for (const level of levels)
    for (const plan of plans === 'both' ? ['highway', 'river'] : [plans]) {
      const runs = Array.from({ length: seeds }, (_, k) => {
        const o = new Opening(`open${k}`, preset, level, plan === 'river');
        return { ...o.play(), least: o.least, broke: o.broke, end: o.sim.state.treasury, story: o.story() };
      });
      if (each)
        for (const [k, r] of runs.entries())
          console.log(
            `   open${k}`,
            r.pop.map(fmt).join(''),
            fmt(r.net),
            fmt(r.least),
            fmt(r.end),
            r.broke ? 'broke' : '',
            '\n     ',
            r.story,
          );
      console.log(
        `${preset.padEnd(10)}${level.padEnd(8)}${plan.padEnd(9)}${[0, 1, 2, 3].map((i) => (runs[0]?.pop[i] === undefined ? '' : fmt(median(runs.map((r) => r.pop[i]!))))).join('')} ${fmt(median(runs.map((r) => r.net)))} ${fmt(median(runs.map((r) => r.least)))}     ${runs.filter((r) => r.broke).length}/${seeds}`,
      );
    }
