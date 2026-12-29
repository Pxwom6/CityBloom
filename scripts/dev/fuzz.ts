/**
 * Plays towns of many kinds with random commands of every type, valid and nearly valid, at random moments
 * (in the middle of a matching round, a battle, a flood, a vote…), and looks for what a player must never see:
 *
 *   npx tsx scripts/dev/fuzz.ts [--towns a,b|all] [--trials 20] [--ops 60] [--seed s] [--minutes 5] [--only type,type]
 *   npx tsx scripts/dev/fuzz.ts --replay <failure.json> [--shrink 60]   (one failure again, with its stack)
 *   npx tsx scripts/dev/fuzz.ts --list                       (the towns)
 *
 * After every command: nothing threw, the invariants hold, what the city keeps points at things that are there,
 * a dry run said the same as the command and changed nothing, the money moved by the price, an undo put the city
 * back to the bit and a redo forward again. Now and then: the save opens to the same city and both play on alike,
 * and a copy nobody looked at (no frames, queries or previews) is still the same city.
 *
 * `--patient` lets months go by between commands, `--counts` tells which commands were taken and what came to
 * pass, `--cache dir` keeps the towns (built once, a minute for them all). The towns are `fuzzTowns.ts`.
 *
 * A failure is written with its seed as the shortest list of steps that still brings it on (`--out dir`).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { friend } from '../../tests/war/liveTown';
import { ATOM_STAGES, RIVAL_STAGES } from '../../src/data/atom';
import { CIVIC, CIVIC_DEFS, SERVICE_KINDS } from '../../src/data/civic';
import { ANIMALS, ZOO_NAMES } from '../../src/data/zoo';
import { digIn } from '../../src/sim/systems/dig';
import { homeIn } from '../../src/sim/systems/home';
import { HOME_KINDS } from '../../src/data/homeThings';
import { zooPieces } from '../../src/sim/systems/zoo';
import { zooSpots } from '../../src/sim/world/zooPlan';
import { DEPTS, LOAN_OPTIONS } from '../../src/data/economy';
import { DIPLOMACY, type Term } from '../../src/data/diplomacy';
import { PROMISES } from '../../src/data/elections';
import { FESTIVAL_IDS, FESTIVAL_SIZES } from '../../src/data/festivals';
import { MAP_BRUSHES } from '../../src/data/mapEditor';
import { MODULES, modulesFor } from '../../src/data/modules';
import { DRESSES } from '../../src/data/dress';
import { PAINTS } from '../../src/data/paints';
import { POLICIES } from '../../src/data/policies';
import { DEAL_RESOURCES } from '../../src/data/region';
import { BRANCH_IDS, DOME_MODES, TIER_KEYS } from '../../src/data/research';
import { BUILDABLE_ROADS, ROAD_TYPES } from '../../src/data/roads';
import { SABOTAGE_TARGETS, SPY_OPS } from '../../src/data/intel';
import { TERRAFORM_MODES } from '../../src/data/terraform';
import { UNIT_DEFS, WAR } from '../../src/data/war';
import { ARMS, INVEST, LENDING, WAR_AID } from '../../src/data/warEconomy';
import { WEATHER_KINDS, CLIMATES } from '../../src/data/climate';
import { ALL_PRESETS, GRID_RES, MAP_SIZE } from '../../src/data/world';
import { awayCity, awayForce, awayInput, awayResult } from '../../src/sim/battle/away';
import { Battle } from '../../src/sim/battle/battle';
import { checkCommand, PAGE_ONLY } from '../../src/sim/commandCheck';
import { COMMAND_TYPES, type Command, type CommandResult, type CommandType } from '../../src/sim/commands';
import type { Vec2 } from '../../src/sim/geom';
import { checkInvariants } from '../../src/sim/invariants';
import type { Query } from '../../src/sim/protocol';
import { Rng } from '../../src/sim/rng';
import { decodeSave, encodeSave } from '../../src/sim/saveBytes';
import { DISASTER_KINDS } from '../../src/sim/systems/disasters';
import { campaignOpen } from '../../src/sim/systems/elections';
import { readSaveFile, stateToCanonicalJson, type SaveFile } from '../../src/sim/save';
import { Sim } from '../../src/sim/sim';
import { stateParts } from '../../src/sim/sync';
import { landingsOf } from './fuzzHelp';
import { roadsidePose } from '../../src/sim/world/civic';
import { TOWNS } from './fuzzTowns';
import { COASTER_LOOK_IDS, PARK_KINDS } from '../../src/data/park';
import { landKey, lineOf, snapTo, type ParkThing, type Turn } from '../../src/sim/park/plan';

/** One step of a trial. */
export type Op =
  | { k: 'wait'; n: number }
  | { k: 'cmd'; cmd: Command; by?: number }
  | { k: 'save' }
  | { k: 'look' }
  | { k: 'query'; q: Query }
  | { k: 'undoCheck'; cmd: Command; by?: number };

export interface Trial {
  town: string;
  seed: string;
  /** Another player's commands in a shared city are checked and undone apart. */
  shared?: boolean;
  ops: Op[];
}

class Fault extends Error {
  constructor(
    public kind: string,
    message: string,
  ) {
    super(message);
  }
}

const args = process.argv.slice(2);
const opt = (k: string) => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
const CACHE = opt('--cache') ?? 'bench-results/fuzz-towns';
const OUT = opt('--out') ?? 'bench-results/fuzz';
const only = opt('--only')?.split(',') as CommandType[] | undefined;
const EDITOR_TYPES: CommandType[] = ['editMap', 'setMapEntry', 'setMapInfo', 'undo', 'redo'];

// ---------------------------------------------------------------- the towns

const saves = new Map<string, SaveFile>();
function townSave(name: string): SaveFile {
  let save = saves.get(name);
  if (save) return save;
  const file = join(CACHE, `${name}.citybloom`);
  if (existsSync(file)) save = decodeSave(readFileSync(file));
  else {
    const make = TOWNS[name];
    if (!make) throw new Error(`no town called ${name}`);
    const sim = make();
    save = sim.save();
    mkdirSync(CACHE, { recursive: true });
    writeFileSync(file, encodeSave(save));
    save = decodeSave(readFileSync(file));
  }
  saves.set(name, save);
  return save;
}

function open(name: string, shared = false): Sim {
  const sim = Sim.fromSave(structuredClone(townSave(name)));
  sim.testMode = true;
  sim.shared = shared;
  return sim;
}

// ---------------------------------------------------------------- what must hold

const EPS = 1e-9;

/** Everything the city keeps that names something else names something that is there. */
export function checkLinks(sim: Sim): void {
  const s = sim.state;
  const bad = (what: string) => {
    throw new Fault('links', what);
  };
  const { nodes, segments, blocks } = s.net;
  for (const g of segments.values()) {
    if (!nodes.has(g.a) || !nodes.has(g.b)) bad(`segment ${g.id} has no end`);
    for (const b of [g.left, g.right]) if (b && !blocks.has(b)) bad(`segment ${g.id} has no lots ${b}`);
    if (!sim.net.segmentsAt(g.a).includes(g.id) || !sim.net.segmentsAt(g.b).includes(g.id))
      bad(`segment ${g.id} is not at its ends`);
  }
  for (const n of nodes.values())
    if (!sim.net.segmentsAt(n.id).length && n.id !== s.highway.outside) bad(`node ${n.id} joins nothing`);
  for (const b of blocks.values()) {
    const g = segments.get(b.seg);
    if (!g) bad(`lots ${b.id} have no road ${b.seg}`);
    if (g!.left !== b.id && g!.right !== b.id) bad(`lots ${b.id} are not its road's`);
    for (const id of b.bld) if (id && !s.buildings.has(id)) bad(`lots ${b.id} hold a building gone: ${id}`);
  }
  // (A challenge from before City Life keeps two old faults of undo's, as its runs were recorded with them.)
  const mended = !sim.asRecorded;
  const alight = new Set(s.burning);
  for (const b of s.buildings.values()) {
    if (mended && b.fire > 0 && !alight.has(b.id))
      bad(`building ${b.id} burns and is on no list: it would for ever`);
    const l = blocks.get(b.block);
    if (!l?.bld.includes(b.id)) bad(`building ${b.id} is not on its lots ${b.block}`);
  }
  for (const c of s.civics.values()) {
    if (!CIVIC.has(c.def)) bad(`civic ${c.id} is a ${c.def}`);
    if (c.access && !segments.has(c.access.seg)) bad(`civic ${c.id} faces a road gone: ${c.access.seg}`);
    if (![c.x, c.z, c.y, c.stored, c.processedToday, c.out, c.cost].every(Number.isFinite))
      bad(`civic ${c.id} has a figure that is no number`);
    if (c.stored < -EPS || c.processedToday < -EPS || c.out < 0 || c.cost < 0)
      bad(`civic ${c.id}: stored ${c.stored}, today ${c.processedToday}, out ${c.out}, cost ${c.cost}`);
  }
  const outs = new Map<number, number>();
  for (const v of s.vehicles.values()) {
    if (!s.civics.has(v.home)) bad(`vehicle ${v.id} has no home ${v.home}`);
    outs.set(v.home, (outs.get(v.home) ?? 0) + 1);
  }
  // (More out than there are: a truck, an engine or an ambulance the building never has again.)
  for (const c of s.civics.values())
    if (mended && c.out !== (outs.get(c.id) ?? 0))
      bad(`civic ${c.id} (${c.def}) counts ${c.out} out, and ${outs.get(c.id) ?? 0} are`);
  for (const t of s.transit.stops.values()) if (!segments.has(t.seg)) bad(`stop ${t.id} on a road gone`);
  // Ids are given out from `nextId` on: one still to come that is there already would be given twice.
  const kept: [string, ReadonlyMap<number, unknown>][] = [
    ['node', nodes],
    ['segment', segments],
    ['lots', blocks],
    ['building', s.buildings],
    ['civic', s.civics],
    ['vehicle', s.vehicles],
    ['incident', s.incidents],
    ['stop', s.transit.stops],
    ['unit', s.war?.units ?? new Map()],
    ['training', s.war?.orders ?? new Map()],
  ];
  for (const [what, map] of kept)
    for (const id of map.keys())
      if (id >= s.nextId) bad(`${what} ${id} is there, and the next id is ${s.nextId}`);
  if (!segments.has(s.highway.segment) || !nodes.has(s.highway.connect))
    if (!s.options.editor) bad('no highway');
  if (s.railway && !(segments.has(s.railway.segment) && nodes.has(s.railway.connect))) bad('no railway');
  for (const v of s.districtCells) if (v && !s.districts.has(v)) bad(`a cell of a district gone: ${v}`);
  const w = s.war;
  if (w) {
    for (const u of w.units.values()) {
      if (!s.civics.has(u.base)) bad(`unit ${u.id} has no base ${u.base}`);
      if (u.away !== undefined && !w.expeditions?.some((e) => e.id === u.away && e.units.includes(u.id)))
        bad(`unit ${u.id} away with a force gone: ${u.away}`);
      if (!(u.hp > 0 && u.hp <= 1)) bad(`unit ${u.id} hp ${u.hp}`);
    }
    for (const o of w.orders.values()) if (!s.civics.has(o.base)) bad(`training ${o.id} at a base gone`);
    for (const [k, v] of Object.entries(w.stock))
      if (!(v >= 0) || !Number.isFinite(v)) bad(`stock ${k} ${v}`);
    if (!(w.readiness >= 0 && w.readiness <= 1 + EPS)) bad(`readiness ${w.readiness}`);
    for (const b of w.bonds) if (!(b.balance >= 0)) bad(`bond ${b.id} ${b.balance}`);
    const d = w.diplomacy;
    if (d && !(d.reputation >= -1e-6 && d.reputation <= 100)) bad(`reputation ${d.reputation}`);
    for (const p of d?.pacts ?? [])
      if (p.with !== undefined && !s.region.neighbours.some((n) => n.id === p.with))
        bad(`pact ${p.id} with nobody`);
  }
  for (const n of s.region.neighbours) {
    if (!(n.population >= 0) || !Number.isFinite(n.population)) bad(`${n.name} population ${n.population}`);
    const r = n.rival;
    if (r && !(r.forces >= 0 && r.defences >= 0 && Number.isFinite(r.relation)))
      bad(`${n.name}: forces ${r.forces}, defences ${r.defences}, relation ${r.relation}`);
  }
  // (A friend's deal may bring nothing for a while: `RegionContract`.)
  for (const d of s.region.deals)
    if (!(d.remote ? d.amount >= 0 : d.amount > 0)) bad(`deal ${d.id} of ${d.amount}`);
}

/** No number in the state is NaN or infinite (a save would write null, and the city would open broken). */
export function checkNumbers(v: unknown, path = 'state', seen = new Set<unknown>()): void {
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) throw new Fault('number', `${path} is ${v}`);
    return;
  }
  if (!v || typeof v !== 'object' || seen.has(v)) return;
  seen.add(v);
  if (ArrayBuffer.isView(v)) {
    const a = v as unknown as ArrayLike<number>;
    for (let i = 0; i < a.length; i++)
      if (!Number.isFinite(a[i]!)) throw new Fault('number', `${path}[${i}] is ${a[i]}`);
    return;
  }
  if (v instanceof Map) for (const [k, x] of v) checkNumbers(x, `${path}.${String(k)}`, seen);
  else if (v instanceof Set) for (const x of v) checkNumbers(x, `${path}()`, seen);
  else for (const [k, x] of Object.entries(v)) checkNumbers(x, `${path}.${k}`, seen);
}

/** The parts of the state that differ, by name, with the first place in the first of them. */
function differing(a: Sim, b: Sim): string {
  const p = new Map(stateParts(a.state));
  const q = new Map(stateParts(b.state));
  const out: string[] = [];
  for (const k of new Set([...p.keys(), ...q.keys()])) if (p.get(k) !== q.get(k)) out.push(k);
  const k = out[0];
  if (!k) return 'nothing';
  const x = p.get(k) ?? '';
  const y = q.get(k) ?? '';
  let i = 0;
  while (i < x.length && x[i] === y[i]) i++;
  return `${out.join(', ')}; ${k} at ${i}: …${x.slice(Math.max(0, i - 60), i + 50)}… against …${y.slice(Math.max(0, i - 60), i + 50)}…`;
}

const canon = (sim: Sim): string => {
  sim.syncRngState();
  return stateToCanonicalJson(sim.state);
};

/**
 * The city but for who is out driving: when the road under an engine or a lorry goes it looks for another way at once,
 * or turns for home (`driveOnAsBuilt`), and an undo that brings the road back leaves it to that.
 */
const parked = (json: string): string => {
  const s = JSON.parse(json) as { vehicles?: unknown; civics: { $m: [number, { out?: number }][] } };
  delete s.vehicles;
  for (const [, c] of s.civics.$m) delete c.out;
  return JSON.stringify(s);
};

/** Where two canonical states first differ. */
function firstDiff(x: string, y: string): string {
  let i = 0;
  while (i < x.length && x[i] === y[i]) i++;
  return `…${x.slice(Math.max(0, i - 90), i + 60)}… against …${y.slice(Math.max(0, i - 90), i + 60)}…`;
}

/** The page's own copy of the city, kept from frames alone: it must be the city. */
/** What came to pass in all the trials, by kind of event (`--counts`): which moments were met at all. */
const happened = new Map<string, number>();

/** A record as text, whatever order its fields were set in. */
const plainText = (o: object): string =>
  JSON.stringify(Object.entries(o).sort((a, b) => (a[0] < b[0] ? -1 : 1)));

class Mirror {
  nodes = new Map<number, string>();
  segments = new Map<number, string>();
  buildings = new Map<number, string>();
  civics = new Map<number, string>();
  constructor(sim: Sim) {
    const s = sim.snapshot();
    for (const n of s.net.nodes) this.nodes.set(n.id, plainText(n));
    for (const n of s.net.segments) this.segments.set(n.id, plainText({ ...n, snow: 0 }));
    for (const n of s.buildings) this.buildings.set(n.id, `${n.def}:${n.x}:${n.z}:${n.state}`);
    for (const n of s.civics)
      this.civics.set(n.id, `${n.def}:${n.x}:${n.z}:${n.look ?? ''}:${n.modules.length}`);
  }
  take(sim: Sim): void {
    const f = sim.collectFrame();
    for (const e of f.events ?? []) happened.set(e.kind, (happened.get(e.kind) ?? 0) + 1);
    for (const id of f.net?.removedNodes ?? []) this.nodes.delete(id);
    for (const id of f.net?.removedSegments ?? []) this.segments.delete(id);
    for (const n of f.net?.nodes ?? []) this.nodes.set(n.id, plainText(n));
    for (const n of f.net?.segments ?? []) this.segments.set(n.id, plainText({ ...n, snow: 0 }));
    for (const id of f.buildings?.removed ?? []) this.buildings.delete(id);
    for (const n of f.buildings?.upserts ?? []) this.buildings.set(n.id, `${n.def}:${n.x}:${n.z}:${n.state}`);
    for (const id of f.civics?.removed ?? []) this.civics.delete(id);
    for (const n of f.civics?.upserts ?? [])
      this.civics.set(n.id, `${n.def}:${n.x}:${n.z}:${n.look ?? ''}:${n.modules.length}`);
  }
  check(sim: Sim): void {
    const same = (what: string, mine: Map<number, string>, real: [number, string][]) => {
      const seen = new Set<number>();
      for (const [id, v] of real) {
        seen.add(id);
        if (mine.get(id) !== v)
          throw new Fault('mirror', `the page has ${what} ${id} as ${mine.get(id)}, the city as ${v}`);
      }
      for (const id of mine.keys())
        if (!seen.has(id)) throw new Fault('mirror', `the page still has ${what} ${id}`);
    };
    const n = sim.state.net;
    same(
      'node',
      this.nodes,
      [...n.nodes.values()].map((x) => [x.id, plainText({ ...x })]),
    );
    same(
      'segment',
      this.segments,
      [...n.segments.values()].map((x) => [x.id, plainText({ ...x, snow: 0 })]),
    );
    same(
      'building',
      this.buildings,
      [...sim.state.buildings.values()].map((b) => [b.id, `${b.def}:${b.x}:${b.z}:${b.state}`]),
    );
    same(
      'civic',
      this.civics,
      [...sim.state.civics.values()].map((c) => [
        c.id,
        `${c.def}:${c.x}:${c.z}:${c.look ?? ''}:${c.modules.length}`,
      ]),
    );
  }
}

// ---------------------------------------------------------------- playing a list of steps

interface Player {
  sim: Sim;
  /** The same city with nobody looking: only the commands and the time. */
  quiet: Sim | null;
  mirror: Mirror;
  shared: boolean;
}

/**
 * Commands whose price is not all that moves the money (a battle taken whole, the cheats), and those that say
 * nothing of theirs because the war room does: a spy's mission, the sums in a treaty or an offer.
 */
const UNPRICED: ReadonlySet<CommandType> = new Set<CommandType>([
  'cheat',
  'battleResolve',
  'battleLive',
  'spyMission',
  'answerOffer',
]);

const UNDOABLE: ReadonlySet<CommandType> = new Set<CommandType>([
  'zone',
  'terraform',
  'editMap',
  'createDistrict',
  'paintDistrict',
  'renameDistrict',
  'removeDistrict',
  'setDistrictPolicy',
  'setPaint',
  'setDress',
  'paintBeach',
  'buildPark',
  'placeRide',
  'moveRide',
  'removeRide',
  'paintPark',
  'paintPath',
  'setCoaster',
  'buildRoad',
  'setOneWay',
  'setTram',
  'roundabout',
  'removeRoundabout',
  'bulldoze',
  'placeStop',
  'upgradeRoad',
  'placeBuilding',
  'addModule',
  'moveBuilding',
  'buildRailLink',
  'setLook',
  'zooPen',
  'highStreet',
]);

function dispatch(p: Player, cmd: Command, by: number): CommandResult {
  const { sim } = p;
  const undoing = cmd.type === 'undo' || cmd.type === 'redo';
  const small = sim.state.buildings.size < 900;
  // (A region's page-only commands say nothing in a dry run.)
  const before = small ? canon(sim) : '';
  const dry = sim.preview(structuredClone(cmd), by);
  if (small && canon(sim) !== before)
    throw new Fault('preview', `a dry run of ${cmd.type} changed the city: ${firstDiff(before, canon(sim))}`);
  const money = sim.state.treasury;
  const r = sim.dispatch(structuredClone(cmd), by);
  if (p.quiet) {
    const q = p.quiet.dispatch(structuredClone(cmd), by);
    if (q.ok !== r.ok)
      throw new Fault(
        'looks',
        `${cmd.type} went ${r.ok ? 'through' : `refused (${(r as { reason: string }).reason})`} and not in the city nobody looks at`,
      );
  }
  if (!r.ok && small && canon(sim) !== before)
    throw new Fault(
      'refused',
      `${cmd.type} was refused and changed the city: ${firstDiff(before, canon(sim))}`,
    );
  // (The map editor's brush is only known to change nothing once it has been tried.)
  if (dry.ok !== r.ok && !undoing && cmd.type !== 'editMap' && !(p.shared && by))
    throw new Fault(
      'dry',
      `${cmd.type}: the preview said ${dry.ok ? 'yes' : (dry as { reason: string }).reason}, the command ${r.ok ? 'yes' : r.reason}`,
    );
  if (r.ok && dry.ok) {
    const moved = money - sim.state.treasury;
    if (!UNPRICED.has(cmd.type)) {
      // (A loan's balance has cents, and its price is said in whole dollars.)
      const slack = cmd.type === 'repayLoan' || cmd.type === 'repayBond' ? 1 : 0.5;
      // (Gifts given back say how much they came to beside the price, which is nothing.)
      const price = cmd.type === 'giftsBack' ? -Number(r.info?.back ?? 0) : r.cost;
      if (Math.abs(moved - price) > slack || Math.abs(dry.cost - r.cost) > 0.5)
        throw new Fault('price', `${cmd.type}: preview ${dry.cost}, said ${r.cost}, moved ${moved}`);
    }
  }
  if (!Number.isFinite(r.ok ? r.cost : 0))
    throw new Fault('price', `${cmd.type} cost ${(r as { cost: number }).cost}`);
  return r;
}

function settled(p: Player): void {
  checkInvariants(p.sim);
  checkLinks(p.sim);
}

const flat = (v: unknown): string =>
  JSON.stringify(v, (_, x: unknown) =>
    x instanceof Map
      ? [...x].sort((a, b) => (a[0] as number) - (b[0] as number))
      : x instanceof Set
        ? [...x].sort((a, b) => (a as number) - (b as number))
        : ArrayBuffer.isView(x)
          ? Array.from(x as unknown as ArrayLike<number>)
          : x,
  );

/** What is worked out from the city and kept is what a city just opened works out. */
function checkKept(sim: Sim, back: Sim): void {
  const kept: Record<string, (x: Sim) => unknown> = {
    'closed roads': (x) => x.blockedSegments(),
    coverage: (x) => x.coverage,
    'road islands': (x) => x.roadIslands(),
    'ferry stretches': (x) => x.ferryStretches(),
    'the ground': (x) => x.terrain.heights,
    'way to water': (x) => x.waterDist(),
    'joined to the highway': (x) => [...x.state.net.segments.keys()].map((id) => x.isSegmentConnected(id)),
    decks: (x) => [...x.state.net.segments.keys()].map((id) => x.deck(id)),
    'order of lots': (x) => x.blockOrder(),
    'road costs': (x) => x.graph().cost,
    'district policies': (x) => x.districtPolicies(),
    'lots about': (x) => x.net.cellHash.query({ minX: 0, minZ: 0, maxX: MAP_SIZE, maxZ: MAP_SIZE }).length,
    'roads about': (x) =>
      x.net.segHash.query({ minX: -500, minZ: -500, maxX: MAP_SIZE, maxZ: MAP_SIZE }).length,
    'buildings about': (x) =>
      [...x.bldHash.query({ minX: 0, minZ: 0, maxX: MAP_SIZE, maxZ: MAP_SIZE })].sort((a, b) => a - b),
    'civics about': (x) =>
      [...x.civHash.query({ minX: 0, minZ: 0, maxX: MAP_SIZE, maxZ: MAP_SIZE })].sort((a, b) => a - b),
  };
  for (const [what, of] of Object.entries(kept)) {
    const a = flat(of(sim));
    const b = flat(of(back));
    if (a !== b) throw new Fault('kept', `${what}: ${firstDiff(a, b)}`);
  }
}

function step(p: Player, op: Op): CommandResult | null {
  const { sim } = p;
  switch (op.k) {
    case 'wait': {
      for (let i = 0; i < op.n; i++) {
        const had = sim.state.war?.battle;
        sim.step();
        p.quiet?.step();
        // (A bomb that has waited half a day for a battle ends it: `ATOM.impact.battleWait`.)
        const over = sim.events.some((e) => e.kind === 'battleEnded' || e.kind === 'bombLanded');
        if (had && !sim.state.war?.battle && !over)
          throw new Fault('battle', 'a battle was given up: it threw');
        if (i % 7 === 0) p.mirror.take(sim);
      }
      settled(p);
      return null;
    }
    case 'cmd': {
      const r = dispatch(p, op.cmd, op.by ?? 0);
      if (r.ok) settled(p);
      return r;
    }
    case 'undoCheck': {
      // To the bit, there and back, with no time in between.
      const by = op.by ?? 0;
      const x0 = canon(sim);
      const r = dispatch(p, op.cmd, by);
      if (!r.ok) return r;
      settled(p);
      const x1 = canon(sim);
      if (x0 === x1) return r;
      const roads = op.cmd.type !== 'moveBuilding' && op.cmd.type !== 'placeBuilding';
      const say = (dir: 'undo' | 'redo', want: string) => {
        const u = dispatch(p, { type: dir }, by);
        if (!u.ok) throw new Fault('undo', `${dir} of ${op.cmd.type} at once was refused: ${u.reason}`);
        settled(p);
        const now = canon(sim);
        if (now !== want && !(roads && parked(now) === parked(want)))
          throw new Fault('undo', `${dir} of ${op.cmd.type} left another city: ${firstDiff(want, now)}`);
      };
      say('undo', x0);
      say('redo', x1);
      return r;
    }
    case 'look': {
      if (sim.state.buildings.size < 900) checkKept(sim, Sim.fromSave(structuredClone(sim.save('', false))));
      p.mirror.take(sim);
      p.mirror.check(sim);
      sim.stats(true);
      sim.budget();
      return null;
    }
    case 'query':
      sim.query(op.q);
      return null;
    case 'save': {
      const file = JSON.stringify(sim.save());
      p.quiet?.save();
      checkNumbers(sim.state);
      const back = Sim.fromSave(JSON.parse(file) as SaveFile);
      back.testMode = true;
      back.shared = p.shared;
      back.setHistoryState(sim.historyState());
      if (canon(back) !== canon(sim))
        throw new Fault('save', `the save opens to another city: ${differing(sim, back)}`);
      if (p.quiet && canon(p.quiet) !== canon(sim))
        throw new Fault('looks', `looking changed the city: ${differing(sim, p.quiet)}`);
      checkKept(sim, Sim.fromSave(JSON.parse(file) as SaveFile));
      // Both play on alike.
      p.quiet = back;
      return null;
    }
  }
}

export interface Failure {
  sig: string;
  message: string;
  stack: string;
  at: number;
}

const frames = (stack: string) =>
  stack
    .split('\n')
    .slice(1)
    .filter((l) => /src\/sim|src\/data/.test(l))
    .map((l) =>
      l
        .trim()
        .replace(/^at /, '')
        .replace(/\(?file:.*\/src\//, 'src/')
        .replace(/\(?\/.*\/src\//, 'src/')
        .replace(/:\d+:\d+\)?$/, ''),
    );

function failureOf(err: unknown, at: number): Failure {
  const e = err instanceof Error ? err : new Error(String(err));
  const kind = e instanceof Fault ? e.kind : e.constructor.name;
  const plain = e.message
    .split(/: …/)[0]!
    .replace(/-?\d+(\.\d+)?(e-?\d+)?/g, '#')
    .slice(0, 120);
  const where = e instanceof Fault ? '' : (frames(e.stack ?? '')[0] ?? '');
  return { sig: `${kind}|${plain}|${where}`, message: e.message, stack: e.stack ?? '', at };
}

function start(town: string, shared: boolean): Player {
  const sim = open(town, shared);
  return { sim, quiet: open(town, shared), mirror: new Mirror(sim), shared };
}

/** Play the steps from the town as saved; what went wrong, or null. */
export function play(
  t: Trial,
  watch?: (i: number, op: Op, r: CommandResult | null, p: Player) => void,
): Failure | null {
  const p = start(t.town, !!t.shared);
  for (let i = 0; i < t.ops.length; i++)
    try {
      const r = step(p, t.ops[i]!);
      watch?.(i, t.ops[i]!, r, p);
    } catch (err) {
      return failureOf(err, i);
    }
  return null;
}

/** The shortest list of steps that still fails the same way (a budget of replays). */
function shrink(t: Trial, sig: string, budgetMs: number): Trial {
  const until = Date.now() + budgetMs;
  let ops = t.ops;
  const fails = (list: Op[]) => play({ ...t, ops: list })?.sig === sig;
  for (let size = Math.ceil(ops.length / 2); size >= 1 && Date.now() < until;) {
    let cut = false;
    for (let i = 0; i < ops.length && Date.now() < until;) {
      const less = [...ops.slice(0, i), ...ops.slice(i + size)];
      if (less.length < ops.length && fails(less)) {
        ops = less;
        cut = true;
      } else i += size;
    }
    if (size === 1 && !cut) break;
    size = size === 1 ? 1 : Math.ceil(size / 2);
  }
  // Shorter waits.
  for (let i = 0; i < ops.length && Date.now() < until; i++) {
    const op = ops[i]!;
    if (op.k !== 'wait') continue;
    for (const n of [1, Math.floor(op.n / 4), Math.floor(op.n / 2)]) {
      if (n < 1 || n >= op.n) continue;
      const less = ops.map((o, k) => (k === i ? { k: 'wait' as const, n } : o));
      if (fails(less)) {
        ops = less;
        break;
      }
    }
  }
  return { ...t, ops };
}

// ---------------------------------------------------------------- random commands

const at = (r: Rng, lo: number, hi: number) => Math.round((lo + (hi - lo) * r.next()) * 10) / 10;
const keys = <K>(m: ReadonlyMap<K, unknown>): K[] => [...m.keys()];

/** Something that is there, mostly; now and then something else, or nothing at all. */
function someId(r: Rng, sim: Sim, ids: number[]): number {
  if (ids.length && !r.chance(0.04)) return r.pick(ids);
  return r.int(sim.state.nextId + 5);
}

function somewhere(r: Rng, sim: Sim): Vec2 {
  const s = sim.state;
  const k = r.next();
  const near = (p: Vec2, d: number): Vec2 => ({ x: at(r, p.x - d, p.x + d), z: at(r, p.z - d, p.z + d) });
  if (k < 0.35 && s.net.segments.size) {
    const id = r.pick(keys(s.net.segments));
    const c = sim.net.curve(id);
    return near(c.pointAt(c.length * r.next()), r.pick([0, 3, 12, 40]));
  }
  if (k < 0.55 && s.net.nodes.size)
    return near(s.net.nodes.get(r.pick(keys(s.net.nodes)))!, r.pick([0, 2, 30]));
  if (k < 0.75 && s.buildings.size) return near(s.buildings.get(r.pick(keys(s.buildings)))!, r.pick([0, 20]));
  if (k < 0.85 && s.civics.size) return near(s.civics.get(r.pick(keys(s.civics)))!, r.pick([0, 30]));
  if (k < 0.98) return { x: at(r, 0, MAP_SIZE), z: at(r, 0, MAP_SIZE) };
  return { x: at(r, -200, MAP_SIZE + 200), z: at(r, -200, MAP_SIZE + 200) };
}

function brush(r: Rng, sim: Sim, lo: number, hi: number) {
  const a = somewhere(r, sim);
  const points = [a];
  for (let k = r.int(4); k > 0; k--) {
    const p = points[points.length - 1]!;
    points.push({ x: at(r, p.x - 90, p.x + 90), z: at(r, p.z - 90, p.z + 90) });
  }
  return { points, radius: at(r, lo, hi) };
}

/** Something in the theme park, and a place on its grid (now and then off it). */
const someRide = (r: Rng, sim: Sim): ParkThing | null => {
  const list = [...(sim.state.park?.things.values() ?? [])];
  return list.length && !r.chance(0.04) ? r.pick(list) : null;
};
const snapped = (
  kind: ParkThing['kind'],
  at: { u: number; v: number; turn: Turn },
  t?: ParkThing,
): { u: number; v: number } => {
  const p = snapTo({ kind, turn: at.turn, w: t?.w, d: t?.d }, at.u, at.v);
  return { u: p.x, v: p.z };
};

function pose(r: Rng, sim: Sim, def: string) {
  const d = CIVIC.get(def)!;
  // A piece of a zoo: mostly where one would fit.
  const zoo = d.zoo && r.chance(0.9) ? zooSpots(zooPieces(sim.state), def) : [];
  if (zoo.length) return zoo[r.int(Math.min(4, zoo.length))]!;
  const segs = [...sim.state.net.segments.values()].filter((g) =>
    d.track === 'rail'
      ? g.type === 'rail' || g.type === 'mainline'
      : ROAD_TYPES[g.type].access || r.chance(0.02),
  );
  if (!segs.length || r.chance(0.03))
    return { ...somewhere(r, sim), angle: at(r, -4, 4), side: r.pick([1, -1] as const) };
  if (d.waterfront === 'pier' || d.waterfront || d.nearWater !== undefined || d.seaport) {
    const spots = landingsOf(sim, def, r);
    if (spots) return spots;
  }
  const g = r.pick(segs);
  const len = sim.net.curve(g.id).length;
  return roadsidePose(sim.net, g.id, len * r.next(), r.pick([1, -1] as const), d.d);
}

const someTerm = (r: Rng, sim: Sim): Term => {
  const L = DIPLOMACY.limits;
  const party = () => r.pick(['us', 'them'] as const);
  const months = () => L.months[0]! + r.int(6);
  switch (r.int(14)) {
    case 0:
      return { k: 'ceasefire', hours: L.ceasefireHours[0]! + r.int(20) };
    case 1:
      return { k: 'peace' };
    case 2:
      return { k: 'reparations', payer: party(), amount: 100 + r.int(200_000) };
    case 3:
      return { k: 'tribute', payer: party(), amount: 100 + r.int(5_000), months: months() };
    case 4:
      return { k: 'dmz', side: party(), months: months() };
    case 5:
      return { k: 'occupy', side: party(), district: 1 + r.int(4) };
    case 6:
      return { k: 'release', side: party(), district: 1 + r.int(4) };
    case 7:
      return { k: 'nonAggression', months: months() };
    case 8:
      return { k: 'alliance' };
    case 9:
      return { k: 'defensivePact' };
    case 10:
      return { k: 'embargo' };
    case 11:
      return { k: 'trade' };
    case 12:
      return { k: 'independence' };
    default:
      return {
        k: 'liberate',
        town:
          someId(
            r,
            sim,
            sim.state.region.neighbours.map((n) => n.id),
          ) || 1,
      };
  }
};

const LOOKS = ['0123456789abcdef', 'fedcba9876543210'];

/** A command of a type, made to fit the city as it stands; null where there is nothing of the kind to ask. */
function command(r: Rng, sim: Sim, type: CommandType): Command | null {
  const s = sim.state;
  const w = s.war;
  const segs = keys(s.net.segments);
  const seg = () => someId(r, sim, segs);
  const civic = () => someId(r, sim, keys(s.civics));
  const hood = () =>
    someId(
      r,
      sim,
      s.region.neighbours.map((n) => n.id),
    );
  const bool = () => r.chance(0.5);
  const units = () => keys(w?.units ?? new Map<number, unknown>());
  // (Every stroke of every tool has a number of its own: `src/tools/strokes.ts`.)
  const stroke = () => (r.chance(0.3) ? { stroke: COMMAND_TYPES.indexOf(type) * 10 + r.int(2) } : {});
  const friendSlot = () => {
    const f = s.region.neighbours.filter((n) => n.player);
    return f.length ? r.pick(f).player!.slot : 2;
  };
  switch (type) {
    case 'cheat':
      return cheat(r, sim);
    case 'renameCity':
      return { type, name: r.pick(['Ashby', ' ', 'x'.repeat(60), 'Ω 🏙']) };
    case 'buildRoad': {
      const a = somewhere(r, sim);
      const road = r.chance(0.6) ? r.pick(['street', 'avenue'] as const) : r.pick(BUILDABLE_ROADS);
      const far = r.pick([20, 60, 160, 400]);
      const next = (p: Vec2): Vec2 =>
        r.chance(0.35)
          ? somewhere(r, sim)
          : r.chance(0.5)
            ? r.chance(0.5)
              ? { x: at(r, p.x - far, p.x + far), z: p.z }
              : { x: p.x, z: at(r, p.z - far, p.z + far) }
            : { x: at(r, p.x - far, p.x + far), z: at(r, p.z - far, p.z + far) };
      const points = [a, next(a)];
      if (r.chance(0.25))
        for (let k = 1 + r.int(2) * 2; k > 0; k--) points.push(next(points[points.length - 1]!));
      if (r.chance(0.02)) points[1] = { ...a };
      return { type, road, points, ...(r.chance(0.2) ? { oneway: true } : {}) };
    }
    case 'bulldoze': {
      const kind = r.pick(['segment', 'segment', 'building', 'civic', 'civic', 'stop'] as const);
      const id =
        kind === 'segment'
          ? seg()
          : kind === 'building'
            ? someId(r, sim, keys(s.buildings))
            : kind === 'civic'
              ? civic()
              : someId(r, sim, keys(s.transit.stops));
      return { type, target: { kind, id } };
    }
    case 'placeStop':
      return { type, ...somewhere(r, sim), ...(r.chance(0.3) ? { tram: true } : {}) };
    case 'upgradeRoad':
      return { type, seg: seg(), road: r.pick(BUILDABLE_ROADS) };
    case 'setOneWay':
      return { type, seg: seg(), dir: r.pick([0, 1, -1] as const) };
    case 'setTram':
      return { type, seg: seg(), on: r.chance(0.75), ...stroke() };
    case 'roundabout':
      return r.chance(0.6)
        ? {
            type,
            node: someId(r, sim, keys(s.net.nodes)),
            ...(r.chance(0.3) ? { radius: at(r, 4, 40) } : {}),
          }
        : { type, at: somewhere(r, sim), ...(r.chance(0.3) ? { radius: at(r, 4, 40) } : {}) };
    case 'removeRoundabout': {
      const rings = [...s.net.nodes.values()].filter((n) => n.roundabout).map((n) => n.id);
      return { type, node: someId(r, sim, rings) };
    }
    case 'zone':
      return {
        type,
        zone: r.pick(['R', 'C', 'I', 'none'] as const),
        area: r.chance(0.2) ? { kind: 'segment', id: seg() } : { kind: 'brush', ...brush(r, sim, 4, 90) },
        ...stroke(),
      };
    case 'undo':
    case 'redo':
      return { type };
    case 'setTax':
      return {
        type,
        zone: r.pick(['R', 'C', 'I'] as const),
        wealth: r.pick([0, 1, 2, 'all'] as const),
        rate: r.pick([-5, 0, 6.5, 9, 14, 20, 21, 9.123]),
      };
    case 'setFunding':
      return { type, dept: r.pick(DEPTS).id, pct: r.pick([-10, 0, 33.3, 50, 100, 150, 151]) };
    case 'takeLoan':
      return { type, amount: r.pick(LOAN_OPTIONS).amount };
    case 'promise':
      // (Only in the months before a vote, whose date the city keeps.)
      if (!campaignOpen(sim) && !r.chance(0.1)) return null;
      return { type, promise: r.pick(PROMISES).id, on: bool() };
    case 'repayLoan':
      return {
        type,
        id: someId(
          r,
          sim,
          s.economy.loans.map((l) => l.id),
        ),
      };
    case 'placeBuilding': {
      const def = r.chance(0.8)
        ? r.pick(CIVIC_DEFS.filter((d) => !d.railLink && (!d.military || w))).id
        : r.pick(CIVIC_DEFS).id;
      return { type, def, ...pose(r, sim, def), ...(r.chance(0.1) ? { look: r.pick(LOOKS) } : {}) };
    }
    case 'setLook':
      return { type, civic: civic(), look: r.chance(0.7) ? r.pick(LOOKS) : null };
    case 'zooPen': {
      const name = r.chance(0.5) ? { name: r.pick(ZOO_NAMES) } : {};
      return { type, civic: civic(), ...(r.chance(0.7) ? { animal: r.pick(ANIMALS) } : name), ...name };
    }
    case 'digOn':
      return { type, civic: digIn(s)?.id ?? civic() };
    case 'highStreet': {
      const has = s.highStreet?.step ?? 0;
      const step = r.chance(0.85) ? has + 1 : r.int(7);
      return { type, step, ...(step === 1 || r.chance(0.1) ? { seg: seg() } : {}) };
    }
    case 'digBrush':
      return { type, civic: digIn(s)?.id ?? civic(), piece: r.int(9) };
    case 'homeDo':
      return { type, civic: homeIn(s)?.id ?? civic(), work: r.pick(['slide', 'pond', 'straight'] as const) };
    case 'homePut': {
      const at = { room: r.int(2), x: r.int(56), z: r.int(44), turn: r.int(4) };
      const id = homeIn(s)?.id ?? civic();
      return r.int(3)
        ? { type, civic: id, kind: r.pick(HOME_KINDS).id, ...at }
        : { type, civic: id, n: r.int(20), ...(r.int(2) ? { back: true } : {}), ...at };
    }
    case 'homeSell':
      return { type, civic: homeIn(s)?.id ?? civic(), n: r.int(20) };
    case 'ringBell':
    case 'slideDown':
      return { type, civic: homeIn(s)?.id ?? civic() };
    case 'disaster':
      return {
        type,
        kind: r.pick(DISASTER_KINDS),
        at: somewhere(r, sim),
      };
    case 'setDisasters':
    case 'setWalk':
    case 'lightsOut':
      return { type, on: bool() };
    case 'layBread':
      return { type, at: somewhere(r, sim) };
    case 'setWeather':
      return {
        type,
        ...(bool() ? { seasons: bool() } : {}),
        ...(bool() ? { intensity: r.pick([0, 1, 2, 3] as const) } : {}),
      };
    case 'setDeal':
      return {
        type,
        neighbour: hood(),
        resource: r.pick(DEAL_RESOURCES),
        direction: r.pick(['buy', 'sell'] as const),
        amount: r.pick([0, 1, 50, 400, 12.5, 1e6]),
      };
    case 'setElections':
      return { type, on: bool() };
    case 'startScenario':
      // (Only ever sent for a city just opened: the scenario towns begin with it.)
      return null;
    case 'setPolicy':
      return { type, id: r.pick(POLICIES).id, on: bool() };
    case 'moveBuilding': {
      const id = civic();
      const c = s.civics.get(id);
      return { type, id, ...pose(r, sim, c?.def ?? 'clinic') };
    }
    case 'createDistrict':
      return { type, name: r.pick(['Old Town', '', 'y'.repeat(80)]) };
    case 'paintDistrict':
      return {
        type,
        district: r.chance(0.2) ? 0 : someId(r, sim, keys(s.districts)) % 256,
        area: { kind: 'brush', ...brush(r, sim, 8, 190) },
        ...stroke(),
      };
    case 'renameDistrict':
      return { type, district: someId(r, sim, keys(s.districts)) % 255 || 1, name: 'Newer Town' };
    case 'removeDistrict':
      return { type, district: someId(r, sim, keys(s.districts)) % 255 || 1 };
    case 'setDistrictPolicy':
      return {
        type,
        district: someId(r, sim, keys(s.districts)) % 255 || 1,
        policy: r.pick(POLICIES.filter((p) => p.scope !== 'city' || r.chance(0.1))).id,
        on: r.chance(0.7),
      };
    case 'setPaint':
      return {
        type,
        paint: r.pick([...PAINTS.map((p) => p.id), 'built', null] as const),
        ...(r.chance(0.6) ? { district: someId(r, sim, keys(s.districts)) % 255 || 1 } : {}),
      };
    case 'setDress':
      return {
        type,
        dress: r.pick([...DRESSES.map((d) => d.id), 'season', 'none', null] as const),
        ...(r.chance(0.6) ? { district: someId(r, sim, keys(s.districts)) % 255 || 1 } : {}),
      };
    case 'buildRailLink':
      return { type, z: at(r, 0, MAP_SIZE) };
    case 'terraform': {
      const mode = r.pick(TERRAFORM_MODES).id;
      return {
        type,
        mode,
        ...brush(r, sim, 16, 128),
        ...(mode === 'level' ? { level: at(r, -8, 40) } : {}),
        ...stroke(),
      };
    }
    case 'editMap':
      return {
        type,
        brush: r.pick(MAP_BRUSHES).id,
        ...brush(r, sim, 16, 256),
        ...(bool() ? { strength: at(r, 0, 3) } : {}),
        ...(bool() ? { level: at(r, -20, 60) } : {}),
        ...stroke(),
      };
    case 'setMapEntry':
      return {
        type,
        entry: r.pick(['highway', 'rail'] as const),
        z: r.chance(0.2) ? null : at(r, 0, MAP_SIZE),
      };
    case 'setMapInfo':
      return {
        type,
        ...(bool() ? { name: 'A map' } : {}),
        ...(bool() ? { climate: r.pick(Object.keys(CLIMATES)) as never } : {}),
      };
    case 'regionUpdate': {
      const friends = s.region.neighbours.filter((n) => n.player).map((n) => n.player!.slot);
      if (!s.region.rules && !friends.length) return null;
      const NONE = { power: r.int(3) * 100, water: r.int(3) * 100, garbage: 0 };
      const cities = [...friends, ...(r.chance(0.15) ? [2 + r.int(4)] : [])]
        .filter((v, i, a) => a.indexOf(v) === i)
        .map((slot) =>
          friend(slot, `Friend ${slot}`, `Mayor ${slot}`, {
            population: r.int(30_000),
            offers: { buy: { ...NONE }, sell: { ...NONE } },
            workers: r.int(300),
            jobs: r.int(300),
            shoppers: r.int(500),
            online: r.chance(0.8),
            raid: r.pick(['open', 'new', 'neutral', 'spent', 'absent'] as const),
            coast: bool(),
            ...(r.chance(0.3) ? { dues: r.int(4000) } : {}),
            ...(r.chance(0.3)
              ? {
                  atom: {
                    stage: r.int(9),
                    boom: r.int(2),
                    stopped: 0,
                    ...(bool() ? { plume: r.int(50) } : {}),
                  },
                }
              : {}),
          }),
        );
      return {
        type,
        update: {
          endDeals: true as const,
          ...(r.chance(0.1) ? { fresh: true as const } : {}),
          cities: cities as never,
          contracts:
            friends.length && bool()
              ? ([
                  {
                    slot: r.pick(friends),
                    resource: r.pick(DEAL_RESOURCES),
                    direction: r.pick(['buy', 'sell'] as const),
                    amount: r.int(200),
                  },
                ] as never)
              : [],
          project: r.chance(0.3)
            ? null
            : ({
                total: r.int(600_000),
                goal: 600_000,
                host: bool(),
                funded: bool(),
                built: r.chance(0.1),
                power: 0,
              } as never),
          rules: {
            war: r.chance(0.9),
            scale: r.pick(['skirmish', 'war', 'total'] as const),
            supers: true,
            ...(bool() ? { bomb: true } : {}),
          } as never,
        },
      };
    }
    case 'contributeProject':
      return {
        type,
        amount: r.pick([0, 100, 5000, 50_000, 1e7]),
        ...(bool() ? { gift: `g${r.int(5)}` } : {}),
      };
    case 'settleGift':
      return { type, gift: `g${r.int(5)}`, counted: r.pick([0, 100, 5000]) };
    case 'giftsBack':
    case 'atomFirst':
    case 'buildBomb':
    case 'cancelBomb':
    case 'cancelLaunch':
      return { type };
    case 'endMatch':
      return s.options.match || r.chance(0.05) ? { type } : null;
    case 'addModule': {
      const id = civic();
      const fits = modulesFor(s.civics.get(id)?.def ?? '');
      return { type, civic: id, module: fits.length ? r.pick(fits).id : r.pick(MODULES).id };
    }
    case 'trainUnit': {
      const bases = [...s.civics.values()].filter((c) => UNIT_DEFS.some((u) => u.base === c.def));
      const base = someId(
        r,
        sim,
        bases.map((c) => c.id),
      );
      const kinds = UNIT_DEFS.filter((u) => u.base === s.civics.get(base)?.def);
      return { type, base, kind: r.pick(kinds.length && !r.chance(0.05) ? kinds : UNIT_DEFS).id };
    }
    case 'sendForce': {
      const list = units()
        .filter(() => r.chance(0.6))
        .slice(0, 24);
      return {
        type,
        units: list,
        to: hood(),
        route: r.pick(['highway', 'highway', 'air', 'sea', 'rail'] as const),
        target: r.pick(['military', 'industry', 'power', 'cityhall'] as const),
        stance: r.pick(['cautious', 'bold'] as const),
        breakPact: bool(),
        ...(r.chance(0.2) ? { gate: true } : {}),
      };
    }
    case 'recallForce':
      return {
        type,
        expedition: someId(
          r,
          sim,
          (w?.expeditions ?? []).map((e) => e.id),
        ),
      };
    case 'battleReport': {
      const e = (w?.expeditions ?? []).find((x) => x.state === 'fighting' && !x.help);
      if (!e) return null;
      const city = awayCity(sim, e);
      const input = awayInput(city, open(r.pick(['war', 'plain-river'])));
      return { type, expedition: e.id, result: awayResult(input, Battle.run(structuredClone(input))) };
    }
    case 'battleSettling': {
      const e = (w?.expeditions ?? [])[0];
      return {
        type,
        expedition: e?.id ?? 1,
        on: bool(),
        ...(e && bool() ? { force: awayForce(awayCity(sim, e)) } : {}),
      };
    }
    case 'helpSend':
      return {
        type,
        units: units()
          .filter(() => r.chance(0.5))
          .slice(0, 8),
        to: hood(),
        battle: `b${r.int(5)}`,
        route: r.pick(['highway', 'air'] as const),
      };
    case 'helpEnd': {
      const e = (w?.expeditions ?? []).find((x) => x.help);
      if (!e) return null;
      return {
        type,
        expedition: e.id,
        ...(bool()
          ? {
              result: {
                outcome: r.pick(['raided', 'repelled', 'withdrew'] as const),
                units: e.units.map((id) => ({ id, hp: at(r, 0, 1), out: r.chance(0.3) })),
              },
            }
          : {}),
      };
    }
    case 'battleResolve': {
      if (!w || !s.region.neighbours.some((n) => n.player)) return null;
      const slot = friendSlot();
      const from = s.region.neighbours.find((n) => n.player?.slot === slot);
      const call = {
        id: `b${r.int(30)}`,
        from: slot,
        force: {
          name: from?.name ?? 'Friend',
          color: 1,
          route: r.pick(['highway', 'air'] as const),
          target: r.pick(['military', 'industry', 'power'] as const),
          stance: 'bold' as const,
          readiness: 0.9,
          units: Array.from({ length: 1 + r.int(8) }, (_, k) => ({
            id: k + 1,
            kind: r.pick(UNIT_DEFS.filter((u) => u.domain !== 'sea' && !u.super)).id,
            hp: 1,
            x: 0,
            z: 0,
            base: -1,
          })),
        },
      };
      const live = sim.query({ type: 'liveBattle', call: call as never }) as { input?: never };
      if (!live.input) return null;
      const mode = r.pick(['watch', 'instant', 'live'] as const);
      return { type, input: live.input, mode, from: slot, ...(r.chance(0.3) ? { away: true } : {}) };
    }
    case 'battleLive': {
      const live = w?.battle?.live;
      return {
        type,
        id: live?.id ?? 'b1',
        allow: (live?.allow ?? 0) + r.int(400),
        orders: bool()
          ? []
          : [
              {
                seq: (live?.seq ?? 0) + 1,
                step: (live?.allow ?? 0) + 1,
                side: r.pick([0, 1] as const),
                kind: r.pick(['withdraw', 'hold', 'free']),
              },
            ],
        ...(r.chance(0.1) ? { abort: true } : {}),
      };
    }
    case 'cancelTraining':
      return { type, order: someId(r, sim, keys(w?.orders ?? new Map<number, unknown>())) };
    case 'disbandUnit':
      return { type, unit: someId(r, sim, units()) };
    case 'issueBond':
      return { type, amount: r.pick(WAR.bonds).amount };
    case 'repayBond':
      return {
        type,
        id: someId(
          r,
          sim,
          (w?.bonds ?? []).map((b) => b.id),
        ),
      };
    case 'declareWar':
      return {
        type,
        neighbour: hood(),
        scale: r.pick(['war', 'total'] as const),
        reason: 'Because',
        breakPact: bool(),
      };
    case 'propose':
      return {
        type,
        neighbour: hood(),
        terms: Array.from({ length: 1 + r.int(3) }, () => someTerm(r, sim)),
        ...(r.chance(0.2)
          ? {
              counters: someId(
                r,
                sim,
                (w?.diplomacy?.proposals ?? []).map((p) => p.id),
              ),
            }
          : {}),
      };
    case 'answerProposal':
      return {
        type,
        proposal: someId(
          r,
          sim,
          (w?.diplomacy?.proposals ?? []).map((p) => p.id),
        ),
        accept: bool(),
      };
    case 'withdrawProposal':
      return {
        type,
        proposal: someId(
          r,
          sim,
          (w?.diplomacy?.proposals ?? []).map((p) => p.id),
        ),
      };
    case 'endPact':
      return {
        type,
        pact: someId(
          r,
          sim,
          (w?.diplomacy?.pacts ?? []).map((p) => p.id),
        ),
        breakPact: bool(),
      };
    case 'buyBack':
      return {
        type,
        pact: someId(
          r,
          sim,
          (w?.diplomacy?.pacts ?? []).map((p) => p.id),
        ),
      };
    case 'setNeutral':
      return { type, on: bool() };
    case 'queueResearch':
    case 'unqueueResearch':
      return { type, key: r.pick(TIER_KEYS) };
    case 'startTrial':
      return {
        type,
        ground: someId(
          r,
          sim,
          [...s.civics.values()].filter((c) => c.def === 'provingground').map((c) => c.id),
        ),
        kind: r.pick(UNIT_DEFS).id,
      };
    case 'stopTrial':
      return { type, ground: civic() };
    case 'setDome':
      return { type, mode: r.pick(DOME_MODES) };
    case 'useBlackout':
      return { type, neighbour: hood(), breakPact: bool() };
    case 'spyMission':
      return {
        type,
        neighbour: hood(),
        op: r.pick(SPY_OPS),
        ...(bool() ? { target: r.pick(SABOTAGE_TARGETS) } : {}),
        ...(bool() ? { branch: r.pick(BRANCH_IDS) } : {}),
        breakPact: bool(),
      };
    case 'spySettling':
    case 'missionResult': {
      const list = ((w?.intel as { missions?: { id: number }[] } | undefined)?.missions ?? []).map(
        (m) => m.id,
      );
      const mission = someId(r, sim, list);
      return type === 'spySettling'
        ? { type, mission, on: bool() }
        : {
            type,
            mission,
            outcome: r.pick(['success', 'failed', 'caught', 'refused'] as const),
            ...(bool() ? { stole: r.pick(TIER_KEYS) } : {}),
          };
    }
    case 'opResolve': {
      const op = r.pick(['reveal', 'sabotage', 'steal', 'blackout', 'atom'] as const);
      return {
        type,
        from: friendSlot(),
        id: `op${r.int(40)}`,
        op,
        outcome:
          op === 'blackout' || op === 'atom' ? 'success' : r.pick(['success', 'failed', 'caught'] as const),
        ...(op === 'sabotage' ? { target: r.pick(SABOTAGE_TARGETS) } : {}),
        late: bool(),
      };
    }
    case 'warClock':
      return {
        type,
        cap: r.chance(0.4) ? null : (w?.clock ?? 0) + r.int(100),
        ...(r.chance(0.1) ? { left: true as const } : {}),
      };
    case 'friendWar':
      return {
        type,
        room: 1 + r.int(4),
        slot: friendSlot(),
        by: r.pick(['us', 'them'] as const),
        scale: r.pick(['war', 'total'] as const),
        reason: 'Because',
        state: r.pick(['declared', 'open', 'ceasefire', 'capitulated', 'ended'] as const),
        score: at(r, -100, 100),
        battles: r.int(5),
        ...(r.chance(0.2) ? { hold: r.pick(['us', 'them'] as const) } : {}),
        ...(r.chance(0.1) ? { capitulated: r.pick(['us', 'them'] as const) } : {}),
      };
    case 'friendTreaty':
      return {
        type,
        id: `t${r.int(20)}`,
        slot: friendSlot(),
        side: r.pick(['a', 'b'] as const),
        terms: Array.from({ length: 1 + r.int(3) }, () =>
          r.chance(0.1) ? { k: 'vassal' } : someTerm(r, sim),
        ) as never,
        ...(r.chance(0.2) ? { imposed: true as const } : {}),
      };
    case 'friendPacts':
      return {
        type,
        me: 1,
        pacts: Array.from({ length: r.int(3) }, (_, k) => ({
          room: k + 1,
          slot: friendSlot(),
          kind: r.pick(['ceasefire', 'nonAggression', 'alliance', 'defensivePact', 'embargo'] as const),
          hours: 1 + r.int(20),
          months: 1 + r.int(5),
        })) as never,
        vassals: r.chance(0.2)
          ? [bool() ? { vassal: 1, overlord: friendSlot() } : { vassal: friendSlot(), overlord: 1 }]
          : [],
        ...(bool() ? { wars: [1, 2].slice(r.int(3)) } : {}),
      };
    case 'buyStake':
      return { type, neighbour: hood(), share: INVEST.step * (1 + r.int(5)) };
    case 'sellStake':
      return { type, neighbour: hood() };
    case 'lendAlly':
      return { type, neighbour: hood(), amount: r.pick(LENDING.amounts) };
    case 'fundAlly':
      return { type, neighbour: hood(), perMonth: r.pick([0, 1000, 10_000, WAR_AID.max]) };
    case 'setArmsDeal':
      return { type, neighbour: hood(), crates: r.pick([0, 1, 10, ARMS.max]) };
    case 'sellUnit':
      return { type, unit: someId(r, sim, units()), neighbour: hood() };
    case 'setSanction':
      return { type, neighbour: hood(), on: bool() };
    case 'answerOffer':
      return {
        type,
        offer: someId(
          r,
          sim,
          ((w?.economy as { offers?: { id: number }[] } | undefined)?.offers ?? []).map((o) => o.id),
        ),
        accept: bool(),
      };
    case 'launchBomb':
      return { type, to: hood() };
    case 'cleanFallout':
      return { type, x: at(r, 0, MAP_SIZE), z: at(r, 0, MAP_SIZE) };
    case 'friendFallout':
      return { type, from: friendSlot(), total: r.int(400), ...(r.chance(0.3) ? { base: r.int(100) } : {}) };
    case 'friendWinter':
      return { type, id: `${1 + r.int(4)}:${r.int(9)}` };
    case 'setFestival': {
      const parks = [...s.civics.values()]
        .filter((c) => CIVIC.get(c.def)?.service?.kind === 'park')
        .map((c) => c.id);
      return {
        type,
        festival: r.pick(FESTIVAL_IDS),
        size: r.pick(FESTIVAL_SIZES),
        ...(bool() ? { at: r.chance(0.3) ? null : someId(r, sim, parks) } : {}),
      };
    }
    case 'setClub':
      return { type, size: r.pick(FESTIVAL_SIZES) };
    // The theme park: a gate by a road, and things about its field, some of them on top of one another.
    case 'buildPark': {
      const p = somewhere(r, sim);
      return { type, x: at(r, p.x - 20, p.x + 20), z: at(r, p.z - 20, p.z + 20) };
    }
    case 'placeRide': {
      const spotIn = { u: 2 * r.int(60) - 60, v: 2 * r.int(60), turn: r.int(4) as Turn };
      if (r.chance(0.2))
        return {
          type,
          kind: 'coaster',
          ...spotIn,
          coaster: { ready: r.pick(COASTER_LOOK_IDS), called: [r.int(12), r.int(12)] },
        };
      const kind = r.pick(PARK_KINDS);
      return { type, kind, ...spotIn, ...snapped(kind, spotIn) };
    }
    case 'moveRide': {
      const t = someRide(r, sim);
      const spotIn = { u: 2 * r.int(60) - 60, v: 2 * r.int(60), turn: r.int(4) as Turn };
      return { type, id: t?.id ?? r.int(50), ...spotIn, ...(t ? snapped(t.kind, spotIn, t) : {}) };
    }
    case 'removeRide':
      return { type, id: someRide(r, sim)?.id ?? r.int(50) };
    case 'paintPark': {
      const [i, j] = [r.int(14) - 7, r.int(10)];
      const squares = [0, 1, 2, 3].map((n) => landKey(i + (n % 2), j + (n >> 1)));
      return { type, on: r.chance(0.7), squares, ...stroke() };
    }
    case 'paintPath': {
      const from = { x: 4 * r.int(24) - 48, z: 4 * r.int(20) };
      const to = { x: at(r, from.x - 40, from.x + 40), z: Math.max(0, at(r, from.z - 40, from.z + 40)) };
      return { type, on: r.chance(0.75), squares: lineOf([from, to]), ...stroke() };
    }
    case 'setPark':
      return { type, price: r.int(41), ...(r.chance(0.3) ? { open: r.chance(0.6) } : {}) };
    case 'setCoaster': {
      const t = [...(s.park?.things.values() ?? [])].find((x) => x.kind === 'coaster');
      return {
        type,
        id: t?.id ?? r.int(50),
        rev: r.chance(0.8) ? (t?.rev ?? 0) : r.int(4),
        ...(r.chance(0.5) ? { ready: r.pick(COASTER_LOOK_IDS) } : { look: r.pick(COASTER_LOOK_IDS) }),
      };
    }
    case 'paintBeach': {
      const wd = sim.waterDist();
      const shore: number[] = [];
      for (let k = r.int(37); k < wd.length; k += 37) if (wd[k]! > 0 && wd[k]! < 40) shore.push(k);
      const b = brush(r, sim, 8, 60);
      if (shore.length) {
        const k = r.pick(shore);
        b.points[0] = {
          x: ((k % GRID_RES) + 0.5) * (MAP_SIZE / GRID_RES),
          z: (Math.floor(k / GRID_RES) + 0.5) * (MAP_SIZE / GRID_RES),
        };
      }
      return { type, on: r.chance(0.75), area: { kind: 'brush', ...b }, ...stroke() };
    }
  }
}

/** The moments themselves: a raid, a bomb, a storm, a vote, a festival, brought on now. */
function cheat(r: Rng, sim: Sim): Command | null {
  const s = sim.state;
  const rivals = s.region.neighbours.filter((n) => n.rival).map((n) => n.id);
  const rival = () => (rivals.length ? r.pick(rivals) : 1);
  const list: (() => Command)[] = [
    () => ({ type: 'cheat', cheat: 'addMoney', amount: r.pick([200_000, 2_000_000, -50_000]) }),
    () => ({ type: 'cheat', cheat: 'unlockAll' }),
    () => ({ type: 'cheat', cheat: 'ignite', id: someId(r, sim, keys(s.buildings)) }),
    () => ({ type: 'cheat', cheat: 'electionIn', months: r.int(3) }),
    () => ({
      type: 'cheat',
      cheat: 'weather',
      kind: r.pick(WEATHER_KINDS),
      strength: at(r, 0.2, 1),
      hours: 1 + r.int(30),
    }),
    () => ({
      type: 'cheat',
      cheat: 'festival',
      festival: r.pick(FESTIVAL_IDS),
      size: r.pick(['small', 'big'] as const),
    }),
    () => ({ type: 'cheat', cheat: 'removeRailLink' }),
    () => ({
      type: 'cheat',
      cheat: 'finishStages',
      civic: someId(
        r,
        sim,
        [...s.civics.values()].filter((c) => c.build).map((c) => c.id),
      ),
    }),
  ];
  if (s.war)
    list.push(
      () => ({
        type: 'cheat',
        cheat: 'raidIn',
        hours: r.pick([0, 0, 1, 3]),
        ...(r.chance(0.3) ? { seat: true } : {}),
      }),
      () => ({ type: 'cheat', cheat: 'raidIn', hours: 0 }),
      () => ({ type: 'cheat', cheat: 'proposal', neighbour: rival(), terms: [someTerm(r, sim)] }),
      () => ({ type: 'cheat', cheat: 'fall', neighbour: rival() }),
      () => ({ type: 'cheat', cheat: 'unshield' }),
      () => ({ type: 'cheat', cheat: 'researchPoints', points: r.int(4000) }),
      () => ({
        type: 'cheat',
        cheat: 'research',
        tiers: r.chance(0.3) ? [...TIER_KEYS] : [r.pick(TIER_KEYS)],
      }),
      () => ({ type: 'cheat', cheat: 'superReady' }),
      () => ({
        type: 'cheat',
        cheat: 'spyIn',
        neighbour: rival(),
        op: r.pick(SPY_OPS),
        target: r.pick(SABOTAGE_TARGETS),
      }),
      () => ({ type: 'cheat', cheat: 'rivalTech', neighbour: rival(), tech: r.int(5) }),
      () => ({
        type: 'cheat',
        cheat: 'offer',
        neighbour: rival(),
        offer: r.pick(['arms', 'invest', 'loan'] as const),
      }),
      () => ({ type: 'cheat', cheat: 'atom', stage: r.pick(ATOM_STAGES) }),
      () => ({ type: 'cheat', cheat: 'bombIn', hours: r.pick([0, 0, 1, 24]) }),
      () => ({
        type: 'cheat',
        cheat: 'rivalBomb',
        neighbour: rival(),
        stage: r.pick([...RIVAL_STAGES, 'none'] as const),
        ...(r.chance(0.5) ? { hours: r.int(5) } : {}),
      }),
      () => ({ type: 'cheat', cheat: 'rival', neighbour: rival(), forces: r.int(60), defences: r.int(40) }),
    );
  return r.pick(list)();
}

/** How long to let time run: to the next tick of a matching round, over midnight, a few ticks, a day. */
function someTicks(r: Rng, sim: Sim): number {
  const t = sim.tick;
  // (Whole months go by with `--patient`: votes, stages, treaties, a neighbour's own moves.)
  if (args.includes('--patient') && r.chance(0.4)) return 700 + r.int(4000);
  const k = r.next();
  if (k < 0.35) {
    const slot = 30 + r.int(4);
    return (slot - (t % 120) + 120) % 120 || 120;
  }
  if (k < 0.45) return Math.max(1, 1440 - ((t + 420) % 1440) - r.int(3));
  if (k < 0.75) return 1 + r.int(4);
  if (k < 0.92) return 1 + r.int(90);
  if (k < 0.985) return 60 + r.int(400);
  return 1440 + r.int(1440);
}

const QUERIES: ((r: Rng, sim: Sim) => Query)[] = [
  (r, sim) => ({ type: 'building', id: someId(r, sim, keys(sim.state.buildings)) }),
  (r, sim) => ({ type: 'civic', id: someId(r, sim, keys(sim.state.civics)) }),
  (r, sim) => ({ type: 'civic', id: someId(r, sim, keys(sim.state.civics)) }),
  (r, sim) => ({ type: 'home', id: someId(r, sim, keys(sim.state.buildings)) }),
  () => ({ type: 'summary' }),
  () => ({ type: 'budget' }),
  () => ({ type: 'supply' }),
  () => ({ type: 'chronicle' }),
  () => ({ type: 'advisors' }),
  () => ({ type: 'thoughts' }),
  () => ({ type: 'festivals' }),
  () => ({ type: 'water' }),
  () => ({ type: 'stickers' }),
  () => ({ type: 'districts' }),
  () => ({ type: 'regionReport' }),
  (r, sim) => ({ type: 'fallout', ...somewhere(r, sim) }),
  (r) => ({ type: 'coverageRoads', kind: r.pick(SERVICE_KINDS) }),
  (r) => ({
    type: 'overlay',
    map: r.pick([
      'power',
      'water',
      'sewage',
      'garbage',
      'groundwater',
      'groundPollution',
      'landValue',
      'resources',
      'fire',
      'police',
      'health',
      'education',
      'park',
      'crime',
      'happiness',
      'wealth',
      'traffic',
      'airPollution',
      'eduLevel',
      'transit',
      'noise',
      'region',
      'radiation',
    ] as const),
  }),
  (r, sim) => {
    const def = r.pick(CIVIC_DEFS.filter((d) => d.service)).id;
    return { type: 'coveragePreview', def, ...pose(r, sim, def) };
  },
];

const HEAVY: CommandType[] = [
  'buildRoad',
  'buildRoad',
  'buildRoad',
  'bulldoze',
  'bulldoze',
  'bulldoze',
  'upgradeRoad',
  'roundabout',
  'placeBuilding',
  'placeBuilding',
  'moveBuilding',
  'undo',
  'undo',
  'redo',
  'cheat',
  'cheat',
  'cheat',
  'terraform',
  'zone',
  'disaster',
  'layBread',
  'lightsOut',
];
/** What a city at war is asked to do much of the time. */
const HEAVY_WAR: CommandType[] = [
  'sendForce',
  'sendForce',
  'sendForce',
  'recallForce',
  'trainUnit',
  'trainUnit',
  'cancelTraining',
  'declareWar',
  'propose',
  'answerProposal',
  'spyMission',
  'useBlackout',
  'buildBomb',
  'cancelBomb',
  'launchBomb',
  'launchBomb',
  'cancelLaunch',
  'cleanFallout',
  'queueResearch',
  'lendAlly',
  'setArmsDeal',
  'sellUnit',
];
const WAR_TYPES = new Set<CommandType>([
  'trainUnit',
  'sendForce',
  'recallForce',
  'battleReport',
  'battleSettling',
  'helpSend',
  'helpEnd',
  'battleResolve',
  'battleLive',
  'cancelTraining',
  'disbandUnit',
  'issueBond',
  'repayBond',
  'declareWar',
  'propose',
  'answerProposal',
  'withdrawProposal',
  'endPact',
  'buyBack',
  'setNeutral',
  'queueResearch',
  'unqueueResearch',
  'startTrial',
  'stopTrial',
  'setDome',
  'useBlackout',
  'spyMission',
  'spySettling',
  'missionResult',
  'opResolve',
  'warClock',
  'friendWar',
  'friendTreaty',
  'friendPacts',
  'buyStake',
  'sellStake',
  'lendAlly',
  'fundAlly',
  'setArmsDeal',
  'sellUnit',
  'setSanction',
  'answerOffer',
  'buildBomb',
  'cancelBomb',
  'launchBomb',
  'cancelLaunch',
  'cleanFallout',
  'friendFallout',
  'friendWinter',
  'atomFirst',
]);

function nextOp(r: Rng, p: Player): Op {
  const { sim } = p;
  const k = r.next();
  if (k < 0.27) return { k: 'wait', n: someTicks(r, sim) };
  if (k < 0.3) return { k: 'save' };
  if (k < 0.34) return { k: 'look' };
  if (k < 0.4) return { k: 'query', q: r.pick(QUERIES)(r, sim) };
  const types = only ?? (sim.state.options.editor ? EDITOR_TYPES : COMMAND_TYPES);
  for (let tries = 0; tries < 40; tries++) {
    let type = !only && !sim.state.options.editor && r.chance(0.45) ? r.pick(HEAVY) : r.pick(types);
    if (sim.state.war && !only && r.chance(0.3)) type = r.pick(HEAVY_WAR);
    if (!sim.state.war && WAR_TYPES.has(type) && !r.chance(0.05)) type = 'buildRoad';
    const by = p.shared ? r.int(3) : 0;
    if (p.shared && PAGE_ONLY.has(type)) continue;
    const cmd = command(r, sim, type);
    if (!cmd) continue;
    // What a page or a room would never pass on isn't asked.
    if (!PAGE_ONLY.has(type) && 'problem' in checkCommand(cmd)) continue;
    const who = by ? { by } : {};
    // (Most random spots fit nothing: a few more tries where a dry run says no.)
    if (tries < 25 && !r.chance(0.12) && !sim.preview(structuredClone(cmd), by).ok) continue;
    if (UNDOABLE.has(type) && r.chance(0.25) && sim.state.buildings.size < 900) {
      // (A stroke's parts are undone together, with those before this one.)
      if ('stroke' in cmd) delete cmd.stroke;
      return { k: 'undoCheck', cmd, ...who };
    }
    return { k: 'cmd', cmd, ...who };
  }
  return { k: 'wait', n: 1 };
}

// ---------------------------------------------------------------- running

const said = new Map<string, number>();
const did = new Map<string, [number, number]>();
/** Why commands were refused, and how often. */
const no = new Map<string, number>();

function trial(
  town: string,
  seed: string,
  ops: number,
  shared: boolean,
): { trial: Trial; failure: Failure | null } {
  const r = Rng.fromSeed(`${town}:${seed}`);
  const p = start(town, shared);
  const t: Trial = { town, seed, ...(shared ? { shared } : {}), ops: [] };
  for (let i = 0; i < ops; i++) {
    let op: Op;
    try {
      op = nextOp(r, p);
    } catch (err) {
      // (A preview or a query of the generator's own that threw is a fault of the city's too.)
      return { trial: t, failure: failureOf(err, i) };
    }
    t.ops.push(op);
    try {
      const res = step(p, op);
      if (op.k === 'cmd' || op.k === 'undoCheck') {
        const key = op.cmd.type === 'cheat' ? `cheat:${op.cmd.cheat}` : op.cmd.type;
        const d = did.get(key) ?? [0, 0];
        d[0]++;
        if (res?.ok) d[1]++;
        else if (res) no.set(`${key}: ${res.reason}`, (no.get(`${key}: ${res.reason}`) ?? 0) + 1);
        did.set(key, d);
      }
    } catch (err) {
      return { trial: t, failure: failureOf(err, i) };
    }
  }
  // Time goes on, and the city still saves.
  for (const op of [{ k: 'save' }, { k: 'wait', n: 150 }, { k: 'look' }, { k: 'save' }] as Op[]) {
    t.ops.push(op);
    try {
      step(p, op);
    } catch (err) {
      return { trial: t, failure: failureOf(err, t.ops.length - 1) };
    }
  }
  return { trial: t, failure: null };
}

function brief(op: Op): string {
  if (op.k === 'wait') return `wait ${op.n}`;
  if (op.k === 'cmd' || op.k === 'undoCheck')
    return `${op.k === 'undoCheck' ? 'there and back: ' : ''}${JSON.stringify(op.cmd).slice(0, 300)}${op.by ? ` by ${op.by}` : ''}`;
  if (op.k === 'query') return `query ${JSON.stringify(op.q)}`;
  return op.k;
}

function main(): void {
  if (args.includes('--list')) {
    console.log(Object.keys(TOWNS).join('\n'));
    return;
  }
  const replay = opt('--replay');
  if (replay) {
    let t = JSON.parse(readFileSync(replay, 'utf8')) as Trial;
    if (opt('--shrink')) {
      const found = play(t);
      if (found) t = shrink(t, found.sig, Number(opt('--shrink')) * 1000);
      writeFileSync(replay, JSON.stringify(t));
    }
    const f = play(t, (i, op, r) =>
      console.log(`${i}: ${brief(op)}${r ? (r.ok ? ` → ok ${r.cost}` : ` → ${r.reason}`) : ''}`),
    );
    console.log(f ? `FAILED at ${f.at}: ${brief(t.ops[f.at]!)}\n${f.message}\n${f.stack}` : 'no failure');
    return;
  }
  const towns = !opt('--towns') || opt('--towns') === 'all' ? Object.keys(TOWNS) : opt('--towns')!.split(',');
  const trials = Number(opt('--trials') ?? 1e9);
  const ops = Number(opt('--ops') ?? 60);
  const base = opt('--seed') ?? '1';
  const until = Date.now() + Number(opt('--minutes') ?? 5) * 60_000;
  const shrinkMs = Number(opt('--shrink') ?? 60) * 1000;
  mkdirSync(OUT, { recursive: true });
  let n = 0;
  for (const town of [...towns])
    try {
      townSave(town);
    } catch (err) {
      console.log(`${town} left out: ${String(err)}`);
      towns.splice(towns.indexOf(town), 1);
    }
  for (let k = 0; k < trials && Date.now() < until; k++)
    for (const town of towns) {
      if (Date.now() > until) break;
      const seed = `${base}-${k}`;
      const editor = !!(readTownOptions(town) as { editor?: boolean }).editor;
      const shared = !editor && k % 4 === 3;
      const { trial: t, failure: f } = trial(town, seed, ops, shared);
      n++;
      if (!f) continue;
      const seen = said.get(f.sig) ?? 0;
      said.set(f.sig, seen + 1);
      if (seen) continue;
      const again = play(t);
      const small = again?.sig === f.sig ? shrink(t, f.sig, shrinkMs) : t;
      const file = join(OUT, `${town}-${seed}-${said.size}.json`);
      writeFileSync(file, JSON.stringify(small));
      console.log(
        `\n### ${f.sig}\n${file}${again?.sig === f.sig ? '' : ' (not seen again when replayed)'}\n${f.message.slice(0, 900)}`,
      );
      if (!f.sig.startsWith('undo') && !f.sig.startsWith('save'))
        console.log(frames(f.stack).slice(0, 7).join(' < '));
      for (const op of small.ops) console.log(`  ${brief(op)}`);
    }
  console.log(`\n${n} trials of ${ops} steps; ${said.size} kinds of failure`);
  for (const [sig, c] of said) console.log(`  ${c}× ${sig}`);
  if (args.includes('--counts'))
    console.log(
      [...happened]
        .sort((a, b) => b[1] - a[1])
        .map(([k, n]) => `${k} ${n}`)
        .join(', '),
    );
  if (args.includes('--counts'))
    console.log(
      [...did]
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([k, [a, b]]) => `${k} ${b}/${a}`)
        .join(', '),
    );
  // The commands never once taken, and why: a command always refused hasn't been tried.
  if (args.includes('--counts'))
    for (const [k, [, taken]] of did)
      if (!taken)
        console.log(
          `never taken: ${[...no]
            .filter(([w]) => w.startsWith(`${k}: `))
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3)
            .map(([w, n]) => `${w} (${n})`)
            .join('; ')}`,
        );
}

const optionsOf = new Map<string, object>();
function readTownOptions(town: string): object {
  let o = optionsOf.get(town);
  if (!o) optionsOf.set(town, (o = readSaveFile(structuredClone(townSave(town))).options));
  return o;
}

void ALL_PRESETS;
if (process.argv[1]?.endsWith('fuzz.ts')) main();
