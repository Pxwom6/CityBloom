/**
 * What a High Street does to a saved town (docs/plans/high-street.md):
 *
 *   npx tsx scripts/dev/highstreet.ts <save…> [--all] [--months 6] [--street "Elm Street"]
 *
 * How many of its streets could be one, and why the others can't. Then, with one closed to cars (the one with the most
 * shops, one of a name, or each in turn with `--all`), against the same town with it open: how much longer people take to
 * work and lorries to the shops, how long a fire engine takes, whether anybody is cut off, what the buses' round takes, and
 * how much busier the other streets get. `--months` plays both towns on as well.
 */
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { TRAFFIC } from '../../src/data/balance';
import { CIVIC } from '../../src/data/civic';
import { HIGH, STROLLS } from '../../src/data/highStreet';
import { ZONE_C, ZONE_I, ZONE_R } from '../../src/data/zones';
import { decodeSave } from '../../src/sim/saveBytes';
import { Sim } from '../../src/sim/sim';
import { attachmentOf, MatchRound } from '../../src/sim/systems/commute';
import { Dijkstra, type RoadGraph } from '../../src/sim/systems/graph';
import { squeeze, stretchAt, type Stretch } from '../../src/sim/systems/highStreet';
import { carCosts } from '../../src/sim/systems/highWays';
import { coverageNear } from '../../src/sim/systems/services';
import { segVC } from '../../src/sim/systems/traffic';
import { route } from '../../src/sim/systems/vehicles';
import { roadEnds } from '../../src/sim/systems/vehicles';
import { TICKS_PER_MONTH } from '../../src/sim/time';
import { accessOf, BState } from '../../src/sim/world/buildings';

const args = process.argv.slice(2);
const opt = (k: string) => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
const files = args.filter((a) => a.endsWith('.citybloom'));
const months = Number(opt('--months') ?? 0);
/** Rounds of traffic, each counting as much as all before it: by then it has found its way round. */
const ROUNDS = 20;
/** So many of the last are looked at for the way to work: some towns have a road that is full one round and not the next. */
const LAST = 8;

function open(file: string): Sim {
  const sim = Sim.fromSave(decodeSave(readFileSync(file)));
  sim.testMode = true;
  // (Money and size are no matter here.)
  sim.state.options.sandbox = true;
  // (Nor is a scenario's goal, or whether it may be here.)
  sim.state.scenario = null;
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  return sim;
}
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const top = (xs: number[], q = 1) => [...xs].sort((a, b) => a - b)[Math.floor((xs.length - 1) * q)] ?? 0;
const f = (x: number, d = 1) => x.toFixed(d);

/** Seconds to every node from here, by these costs. */
function from(g: RoadGraph, starts: { node: number; cost: number }[], costs: Float64Array): Float64Array {
  const t = new Float64Array(g.size).fill(Infinity);
  new Dijkstra().run(g, starts, Infinity, (n, d) => ((t[n] = d), true), costs);
  return t;
}

/** A stretch, and the piece it was pointed at by. */
type Found = Stretch & { from: number };

interface Look {
  commute: number;
  slow: number;
  jobs: number;
  shops: number;
  /** From the highway to every shop and works: a lorry, and the walk from the corner. Those on the street too. */
  lorry: number;
  lorryHere: number;
  /** A fire engine from the nearest station, at the hour's traffic: all houses, and those on the street. */
  engine: number;
  engineHere: number;
  engineWorst: number;
  /** Who can't be driven to, or can't get out; who no engine and no dustcart comes to. */
  cut: number;
  noEngine: number;
  noCart: number;
  covered: number;
  bus: number;
  lines: number;
  vc: number;
  jams: number;
  /** Cars a day on the street itself. */
  cars: number;
  /** What was foretold of the way round. */
  squeeze?: number;
  through?: number;
  longer?: number;
}

/** Some rounds of traffic where the town stands still: the way to work, the mean and the slowest twentieth. */
function settle(sim: Sim): [number, number] {
  const pace = TRAFFIC as { msa: number };
  const was = pace.msa;
  const each: [number, number][] = [];
  for (let i = 0; i < ROUNDS; i++) {
    pace.msa = 1 / (i + 1);
    new MatchRound(sim).finish();
    const homes = [...sim.state.buildings.values()].filter(
      (b) => b.state === BState.Active && b.zone === ZONE_R && b.employed > 0,
    );
    const trips = homes.flatMap((b) =>
      Array<number>(Math.max(1, Math.round(b.employed / 5))).fill(b.commute),
    );
    each.push([mean(trips), top(trips, 0.95)]);
  }
  pace.msa = was;
  const last = each.slice(-LAST);
  return [mean(last.map((x) => x[0])), mean(last.map((x) => x[1]))];
}

/** The town with its traffic settled, measured. */
function look(sim: Sim, street: ReadonlySet<number>, [commute, slow] = settle(sim)): Look {
  const s = sim.state;
  const all = [...s.buildings.values()].filter((b) => b.state === BState.Active);
  const on = (b: (typeof all)[number]) => street.has(accessOf(sim, b)?.seg ?? -1);
  const homes = all.filter((b) => b.zone === ZONE_R && b.employed > 0);
  const g = sim.graph();
  const hw = g.index.get(s.highway.connect)!;
  const drive = carCosts(g, sim.peakCosts());
  const out = from(g, [{ node: hw, cost: 0 }], drive);
  // (And back to the highway: a search against the arrows.)
  const back = g.hasOneWay ? new Float64Array(g.size).fill(Infinity) : out;
  if (g.hasOneWay)
    new Dijkstra().runReverse(g, [{ node: hw, cost: 0 }], Infinity, (n, d) => ((back[n] = d), true), drive);
  const lorry: number[] = [];
  const lorryHere: number[] = [];
  let cut = 0;
  for (const b of all) {
    const at = attachmentOf(sim, g, b);
    if (!at || out[at.node] === Infinity || back[at.node] === Infinity) {
      cut++;
      continue;
    }
    if (b.zone !== ZONE_C && b.zone !== ZONE_I) continue;
    const t = out[at.node]! + at.offset;
    lorry.push(t);
    if (on(b)) lorryHere.push(t);
  }
  const stations = [...s.civics.values()].filter(
    (c) => CIVIC.get(c.def)?.service?.kind === 'fire' && c.access,
  );
  const tips = [...s.civics.values()].filter((c) => CIVIC.get(c.def)?.garbage && c.access);
  const trees = stations.map((c) => from(g, roadEnds(sim, g, c.access!, 'out'), sim.congestedCosts()));
  const engine: number[] = [];
  const engineHere: number[] = [];
  let noEngine = 0;
  let noCart = 0;
  for (const b of all) {
    const to = accessOf(sim, b)!;
    let best = Infinity;
    for (const e of to ? roadEnds(sim, g, to, 'in') : [])
      for (const t of trees) best = Math.min(best, t[e.node]! + e.cost);
    if (best < Infinity) engine.push(best);
    else if (stations.length) noEngine++;
    if (best < Infinity && on(b)) engineHere.push(best);
    if (on(b) && stations.length && !stations.some((c) => route(sim, c.access!, to, 'fire'))) noEngine++;
    if (
      on(b) &&
      tips.length &&
      !tips.some((c) => route(sim, c.access!, to, 'garbage') && route(sim, to, c.access!, 'garbage'))
    )
      noCart++;
  }
  const covered = all.filter((b) => coverageNear(sim, sim.coverage, b.x, b.z, 'fire') > 0).length;
  const roads = [...s.net.segments.values()].filter((x) => !street.has(x.id) && STROLLS.has(x.type));
  const vcs = roads.map((x) => segVC(sim, x.id, 1));
  const lines = sim.lines().filter((l) => l.mode === 'bus');
  return {
    commute,
    slow,
    jobs: s.totals.employed,
    shops: mean(homes.map((b) => b.shop)),
    lorry: mean(lorry),
    lorryHere: mean(lorryHere),
    engine: mean(engine),
    engineHere: mean(engineHere),
    engineWorst: top(engineHere),
    cut,
    noEngine,
    noCart,
    covered,
    bus: mean(lines.map((l) => l.loopTime)),
    lines: lines.length,
    vc: mean(vcs),
    jams: vcs.filter((v) => v > 1).length,
    cars: Math.max(0, ...[...street].map((id) => s.traffic.get(id) ?? 0)),
  };
}

const row = (what: string, a: number, b: number, d = 1) =>
  console.log(
    `  ${what.padEnd(46)}${f(a, d).padStart(9)}${f(b, d).padStart(9)}  ${a ? `${b >= a ? '+' : ''}${f(((b - a) / a) * 100)} %` : ''}`,
  );

/** The town with every street open, its traffic settled once. (To be played on, it is opened again.) */
let kept: [string, Sim, [number, number]] | null = null;
function opened(file: string): [Sim, [number, number]] {
  if (months || kept?.[0] !== file) {
    const sim = open(file);
    kept = [file, sim, settle(sim)];
  }
  return [kept[1], kept[2]];
}

function compare(file: string, st: Found, say: boolean): [Look, Look] {
  const street = new Set(st.segs);
  const [open0, way] = opened(file);
  const shut = open(file);
  for (const step of [1, 2]) {
    const r = shut.dispatch({ type: 'highStreet', step, seg: st.from });
    if (!r.ok) throw new Error(`${r.reason}`);
  }
  if ([...(shut.graph().high?.shut ?? [])].sort((x, y) => x - y).join() !== st.segs.join())
    throw new Error('not closed');
  const a = look(open0, street, way);
  const sq = squeeze(open0, street, open0.peakCosts());
  a.squeeze = sq.full;
  a.through = sq.through;
  a.longer = sq.longer;
  const b = look(shut, street);
  if (say) {
    row('to work, mean (s)', a.commute, b.commute);
    row('to work, the slowest 5 % take at least (s)', a.slow, b.slow);
    row('have work', a.jobs, b.jobs, 0);
    row('shopping done (share)', a.shops, b.shops, 3);
    row('lorry from the highway, all (s)', a.lorry, b.lorry);
    row('lorry from the highway, to this street (s)', a.lorryHere, b.lorryHere);
    row('fire engine, all houses (s)', a.engine, b.engine);
    row('fire engine, this street (s)', a.engineHere, b.engineHere);
    row('fire engine, its slowest house (s)', a.engineWorst, b.engineWorst);
    row('houses a fire station covers', a.covered, b.covered, 0);
    row('houses nobody can drive to or from', a.cut, b.cut, 0);
    row('houses with no engine', a.noEngine, b.noEngine, 0);
    row('houses here with no dustcart', a.noCart, b.noCart, 0);
    row(`the buses' round, ${a.lines} and ${b.lines} lines (s)`, a.bus, b.bus);
    row('how full the other streets are (share)', a.vc, b.vc, 3);
    row('streets over full', a.jams, b.jams, 0);
    row('cars a day on the street', a.cars, b.cars, 0);
  }
  if (months) {
    for (const [what, sim] of [
      ['open', open0],
      ['shut', shut],
    ] as const) {
      // prettier-ignore
      sim.advance(months * TICKS_PER_MONTH);
      const t = sim.state.totals;
      const here = [...sim.state.buildings.values()].filter((x) => street.has(accessOf(sim, x)?.seg ?? -1));
      console.log(
        `  after ${months} months, ${what}: ${t.population} residents, approval ${f(t.approval, 3)}, garbage ` +
          `${f(
            [...sim.state.buildings.values()].reduce((n, x) => n + x.garbage, 0),
            0,
          )}, on the street ` +
          `${here.length} houses, ${here.filter((x) => x.zone === ZONE_C).length} shops, mood ${f(mean(here.map((x) => x.happiness)), 2)}, garbage ${f(
            here.reduce((n, x) => n + x.garbage, 0),
            0,
          )}, closed to cars: ${!!sim.graph().high?.shut.size}`,
      );
    }
  }
  return [a, b];
}

for (const file of files) {
  const sim = open(file);
  const s = sim.state;
  const roads = [...s.net.segments.values()].filter((x) => STROLLS.has(x.type));
  const can = new Map<string, Found>();
  const no = new Map<string, number>();
  for (const x of roads) {
    const st = stretchAt(sim, x.id);
    if ('no' in st) no.set(st.no, (no.get(st.no) ?? 0) + 1);
    else can.set(st.segs.join(), { ...st, from: x.id });
  }
  const list = [...can.values()].sort((a, b) => b.shops - a.shops || b.long - a.long);
  const shopping = list.filter((x) => x.shops >= HIGH.shops);
  console.log(
    `\n${basename(file)}: ${s.totals.population} residents, ${roads.length} pieces of street, avenue and boulevard. ` +
      `${can.size} stretches can be closed, ${shopping.length} of them with ${HIGH.shops} shops or more.`,
  );
  for (const [why, n] of [...no].sort((a, b) => b[1] - a[1]))
    console.log(`  ${String(n).padStart(4)}  ${why}`);
  const name = (st: Stretch) => s.net.segments.get(st.segs[0]!)!.name ?? '?';
  const wanted = opt('--street');
  const first = wanted ? list.find((x) => name(x) === wanted) : shopping[0];
  if (!first) {
    console.log('  No High Street here.');
    continue;
  }
  if (args.includes('--all')) {
    // How much the way to work swings by itself, with nothing closed: less than that is nothing.
    const [open0] = opened(file);
    const swing = [0, 1, 2, 3].map(() => settle(open0)[0]);
    console.log(
      `  To work with nothing closed, measured four times over: ${swing.map((x) => f(x)).join(', ')} s`,
    );
    kept = null;
    const worse: { st: Found; a: Look; b: Look }[] = [];
    for (const st of shopping) {
      const [a, b] = compare(file, st, false);
      worse.push({ st, a, b });
      console.log(
        `  ${name(st).padEnd(22)} ${f(st.long, 0).padStart(4)} m ${String(st.shops).padStart(3)} shops ${f(a.cars, 0).padStart(6)} cars a day, ${f(a.through!, 0)} right through, the way round ${f(a.squeeze!, 2)} full, ${f(a.longer!)} s longer` +
          `   to work ${f(a.commute)} to ${f(b.commute)} s   lorries ${f(a.lorry)} to ${f(b.lorry)}   engines here ${f(a.engineHere)} to ${f(b.engineHere)}` +
          `   over full ${a.jams} to ${b.jams}   not covered ${a.covered - b.covered}   buses ${f(a.bus, 0)} to ${f(b.bus, 0)}`,
      );
    }
    const more = (get: (l: Look) => number) => worse.map((w) => get(w.b) - get(w.a));
    const say = (what: string, xs: number[], d = 1) =>
      console.log(
        `  ${what.padEnd(46)}mean ${f(mean(xs), d).padStart(7)}   least ${f(-top(xs.map((x) => -x)), d).padStart(7)}   most ${f(top(xs), d).padStart(7)}`,
      );
    console.log(`  Each of the ${worse.length} closed on its own, against the town with it open:`);
    say(
      'longer to work, mean (s)',
      more((l) => l.commute),
      2,
    );
    say(
      'fewer in work',
      more((l) => l.jobs).map((x) => -x),
      0,
    );
    say(
      'longer for a lorry, all (s)',
      more((l) => l.lorry),
      2,
    );
    say(
      'longer for a lorry, to the street (s)',
      more((l) => l.lorryHere),
    );
    say(
      'longer for an engine, all (s)',
      more((l) => l.engine),
      2,
    );
    say(
      'longer for an engine, to the street (s)',
      more((l) => l.engineHere),
    );
    say(
      'houses no longer covered',
      more((l) => l.covered).map((x) => -x),
      0,
    );
    say(
      'houses cut off',
      more((l) => l.cut),
      0,
    );
    say(
      'houses with no engine',
      more((l) => l.noEngine),
      0,
    );
    say(
      'houses with no dustcart',
      more((l) => l.noCart),
      0,
    );
    say(
      'longer for the buses (s)',
      more((l) => l.bus),
    );
    say(
      'more streets over full',
      more((l) => l.jams),
      0,
    );
    say(
      'cars on the closed street',
      worse.map((w) => w.b.cars),
      0,
    );
    continue;
  }
  console.log(`  ${name(first)}: ${f(first.long, 0)} m in ${first.segs.length} pieces, ${first.shops} shops`);
  console.log(`  ${''.padEnd(46)}${'open'.padStart(9)}${'closed'.padStart(9)}`);
  compare(file, first, true);
}
