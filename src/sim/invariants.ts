import { landOf, standing, whole, whyNot } from './park/plan';
import { SILLY, isSilly } from '../data/silly';
import { visitSound } from './systems/silly';
import type { Sim } from './sim';
import { ATOM, RIVAL_STAGES, WINTER } from '../data/atom';
import { FESTIVAL, LEAGUE, type FestivalId } from '../data/festivals';
import { GRID_RES, MAP_SIZE } from '../data/world';
import { TICKS_PER_HOUR } from './time';
import { buildingCapacity } from './world/buildings';
import { CIVIC } from '../data/civic';
import { dugOut } from './systems/dig';
import { highTrouble } from './systems/highStreet';

export class InvariantError extends Error {}

/** Checked every tick in test mode (SPEC §8): finite numbers, no negatives, money balances. */
export function checkInvariants(sim: Sim): void {
  const s = sim.state;
  if (!Number.isInteger(s.tick) || s.tick < 0) throw new InvariantError(`bad tick ${s.tick}`);
  if (!Number.isFinite(s.treasury) || !Number.isInteger(s.treasury)) {
    throw new InvariantError(`treasury is not a finite integer: ${s.treasury}`);
  }
  const e = s.economy;
  const booked = Object.values(e.month).reduce((a, b) => a + b, 0);
  if (s.treasury !== e.monthStartTreasury + booked) {
    throw new InvariantError(
      `money does not balance: treasury ${s.treasury} ≠ ${e.monthStartTreasury} + ${booked}`,
    );
  }
  for (const [k, v] of Object.entries(e.month))
    if (!Number.isInteger(v)) throw new InvariantError(`ledger ${k} not an integer: ${v}`);
  for (const d of s.disasters)
    for (const k of ['x', 'z', 'size', 'start', 'end', 'heading'] as const)
      if (!Number.isFinite(d[k])) throw new InvariantError(`disaster ${d.id} ${k} = ${d[k]}`);
  // Every road has a name (P10): any way of making one has to go through `Sim.nameSegments`.
  for (const seg of s.net.segments.values())
    if (!seg.name) throw new InvariantError(`segment ${seg.id} has no name`);
  for (const [seg, h] of s.roadDamage)
    if (!(h > 0) || !s.net.segments.has(seg)) throw new InvariantError(`road damage ${seg}: ${h}`);
  for (const c of s.civics.values())
    if (!Number.isFinite(c.damage) || c.damage < 0)
      throw new InvariantError(`civic ${c.id} damage ${c.damage}`);
  for (const c of s.civics.values()) {
    const d = c.dig;
    if (!d !== !CIVIC.get(c.def)?.dig) throw new InvariantError(`civic ${c.id} (${c.def}) dig ${!!d}`);
    if (d && (d.next === undefined) !== (dugOut(d) || c.def !== 'dig'))
      throw new InvariantError(`dig ${c.id} state ${d.state} free ${d.free} next ${d.next}`);
    if (!c.home !== !CIVIC.get(c.def)?.home)
      throw new InvariantError(`civic ${c.id} (${c.def}) home ${!!c.home}`);
  }
  const high = highTrouble(s);
  if (high) throw new InvariantError(high);
  for (const loan of e.loans)
    if (!Number.isFinite(loan.balance) || loan.balance < 0)
      throw new InvariantError(`loan balance ${loan.balance}`);
  for (const b of s.buildings.values()) {
    for (const k of [
      'pop',
      'cap',
      'employed',
      'seekers',
      'commute',
      'shop',
      'happiness',
      'distress',
      'x',
      'z',
      'y',
      'progress',
      'flooded',
      'sick',
      'treated',
      'edu',
    ] as const) {
      const v = b[k];
      if (!Number.isFinite(v)) throw new InvariantError(`building ${b.id} ${k} is ${v}`);
      if (k !== 'y' && v < 0) throw new InvariantError(`building ${b.id} ${k} is negative: ${v}`);
    }
    if (b.x < 0 || b.z < 0 || b.x > MAP_SIZE || b.z > MAP_SIZE)
      throw new InvariantError(`building ${b.id} outside the map`);
    if (b.zone === 1 && b.pop > Math.max(b.cap, buildingCapacity(b)))
      throw new InvariantError(`building ${b.id} over capacity`);
    if (b.employed > Math.max(b.pop, b.seekers))
      throw new InvariantError(`building ${b.id} employs more than live there`);
    if (!s.net.blocks.has(b.block)) throw new InvariantError(`building ${b.id} has no lot`);
    if (b.sick > b.pop + 1e-6) throw new InvariantError(`building ${b.id} has more sick than residents`);
    if (b.edu > 3 || b.treated > 1) throw new InvariantError(`building ${b.id} edu/treated out of range`);
  }
  const t = s.totals;
  for (const [k, v] of Object.entries(t)) {
    if (typeof v === 'number' && (!Number.isFinite(v) || v < 0))
      throw new InvariantError(`totals.${k} = ${v}`);
  }
  for (const k of ['R', 'C', 'I'] as const) {
    const v = s.demand[k];
    if (!Number.isFinite(v) || v < -1 || v > 1) throw new InvariantError(`demand ${k} = ${v}`);
  }
  checkAtom(sim);
  checkRivalBombs(sim);
  checkPariah(sim);
  checkFallout(sim);
  checkWinters(sim);
  checkFlash(sim);
  checkFestivals(sim);
  checkSilly(sim);
  checkBeach(sim);
  checkPark(sim);
}

/** The theme park: one gate, one field that hangs together, everything inside it and nothing on top of anything. */
function checkPark(sim: Sim): void {
  const { park } = sim.state;
  if (!park || sim.state.tick % TICKS_PER_HOUR !== 0) return;
  const bad = (what: string) => {
    throw new InvariantError(`the theme park: ${what}`);
  };
  const gates = [...park.things.values()].filter((t) => t.kind === 'gate');
  if (gates.length !== 1) bad(`${gates.length} gates`);
  const joined = whole(park.land);
  park.land.forEach((v, k) => {
    if (v > 1 || (v && !joined.has(k))) bad(`square ${k} of the field is ${v}, and not joined to the rest`);
  });
  const others = standing(park);
  park.paths.forEach((v, k) => {
    if (v > 1 || (v && (park.land[landOf(k)] !== 1 || others.has(k))))
      bad(`path ${k} is ${v}, off the grass`);
  });
  for (const [id, t] of park.things) {
    if (t.id !== id || !Number.isFinite(t.y) || !(t.cost >= 0)) bad(`${t.kind} ${id} stands at ${t.y}`);
    const no = t.kind === 'gate' ? null : whyNot(park, t, id);
    if (no) bad(`${t.kind} ${id}: ${no}`);
  }
  const { guests, tickets, stalls, open, fun } = park.now;
  if (![guests, tickets, stalls, open].every((n) => Number.isInteger(n) && n >= 0) || !(fun >= 0))
    bad(JSON.stringify(park.now));
}

/** Festivals (City Life): known ones at known sizes, finite figures, and a table whose sums agree. */
function checkFestivals(sim: Sim): void {
  const f = sim.state.festivals;
  if (!f) return;
  const size = (what: string, v: string) => {
    if (v !== 'small' && v !== 'big') throw new InvariantError(`festival ${what} size ${v}`);
  };
  for (const [id, c] of Object.entries(f.choice)) {
    if (!FESTIVAL.has(id as FestivalId)) throw new InvariantError(`no such festival: ${id}`);
    size(id, c.size);
  }
  for (const [id, h] of Object.entries(f.last)) {
    if (!FESTIVAL.has(id as FestivalId)) throw new InvariantError(`no such festival: ${id}`);
    size(id, h.size);
    if (![h.tick, h.visitors, h.cost].every((v) => Number.isFinite(v) && v >= 0))
      throw new InvariantError(`festival ${id} last held at ${h.tick}: ${h.visitors}, ${h.cost}`);
  }
  const now = f.now;
  if (now) {
    size(now.id, now.size);
    if (![now.x, now.z, now.from, now.until, now.visitors].every(Number.isFinite) || now.until <= now.from)
      throw new InvariantError(`festival ${now.id} from ${now.from} to ${now.until}`);
  }
  if (f.club !== undefined) size('club', f.club);
  if (f.glow && !Object.values(f.glow).every(Number.isFinite)) throw new InvariantError('a festival’s glow');
  const season = f.season;
  if (!season) return;
  for (const r of season.table)
    if (r.won + r.drawn + r.lost !== r.played) throw new InvariantError(`team ${r.team} played ${r.played}`);
  if (season.table.length !== LEAGUE.teams || season.table[0]!.team !== 0)
    throw new InvariantError(`a league of ${season.table.length} teams`);
  if (season.round > LEAGUE.rounds || season.results.length > LEAGUE.results)
    throw new InvariantError(`round ${season.round}, ${season.results.length} results`);
  const m = season.match;
  if (m && (![m.kickOff, m.until, m.crowd].every(Number.isFinite) || m.until <= m.kickOff))
    throw new InvariantError(`a match from ${m.kickOff} to ${m.until}`);
}

/** A flying saucer or a giant duck: one at a time, on its way or here, whole, and nothing of it that never fades. */
function checkSilly(sim: Sim): void {
  const { silly, disasters, tick } = sim.state;
  const here = disasters.filter((d) => isSilly(d.kind) || d.visit);
  if (!silly) {
    if (here.length) throw new InvariantError(`a ${here[0]!.kind} in a city that has never seen one`);
    return;
  }
  if (here.length > 1 || (here.length && silly.coming))
    throw new InvariantError('two silly visitors at once');
  for (const d of here) {
    if (!visitSound(d))
      throw new InvariantError(`a ${d.kind}'s visit: ${JSON.stringify(d.visit)?.slice(0, 200)}`);
    if (d.visit!.until < tick) throw new InvariantError(`a ${d.kind} stuck at ${d.visit!.act}`);
  }
  if (silly.coming && !(silly.coming.at >= tick))
    throw new InvariantError(`a ${silly.coming.kind} that never came`);
  if ((silly.bread?.length ?? 1) < 1 || (silly.bread?.length ?? 0) > SILLY.bread.most)
    throw new InvariantError(`${silly.bread?.length} spreads of bread`);
  if ((silly.dark !== undefined || silly.bread) && !here.length && !silly.coming)
    throw new InvariantError('lights out, or bread put out, for nobody');
  if (silly.marks.length > SILLY.marks) throw new InvariantError(`${silly.marks.length} marks`);
  for (const m of silly.marks)
    if (![m.x, m.z, m.a, m.r, m.from, m.until].every(Number.isFinite) || m.until <= m.from)
      throw new InvariantError(`a ${m.k} left at ${m.x}, ${m.z} from ${m.from} to ${m.until}`);
}

/** The beach (City Life): one byte a raster cell, painted or not, and gone once nothing is painted. */
function checkBeach(sim: Sim): void {
  const cells = sim.state.beach;
  const shore = sim.state.shore;
  if (shore) {
    if (![shore.open, shore.dirty, shore.sailed ?? 0].every((n) => Number.isInteger(n) && n >= 0))
      throw new InvariantError(`shore ${JSON.stringify(shore)}`);
    if ((shore.sailed ?? 0) > sim.state.tick) throw new InvariantError(`a ferry sailed at ${shore.sailed}`);
  }
  // (Scanned once an hour, not every tick: it only changes when it is painted.)
  if (!cells || sim.state.tick % TICKS_PER_HOUR !== 0) return;
  if (cells.length !== GRID_RES * GRID_RES) throw new InvariantError(`beach of ${cells.length} cells`);
  let n = 0;
  for (const v of cells) {
    if (v > 1) throw new InvariantError(`beach cell ${v}`);
    n += v;
  }
  if (!n) throw new InvariantError('a beach with no cell painted');
}

/** Computer neighbours' races for the bomb (M40 step 7): a known stage, finite times, at most one still racing. */
function checkRivalBombs(sim: Sim): void {
  if (!sim.state.war) return;
  let racing = 0;
  for (const n of sim.state.region.neighbours) {
    const b = n.rival?.bomb;
    if (!b) continue;
    if (!RIVAL_STAGES.includes(b.stage)) throw new InvariantError(`${n.name}’s bomb race stage ${b.stage}`);
    if (!Number.isFinite(b.at) || !Number.isFinite(b.delay) || b.delay < 0)
      throw new InvariantError(`${n.name}’s bomb race at ${b.at}, delay ${b.delay}`);
    if (b.stage !== 'spent') racing++;
  }
  if (racing > 1) throw new InvariantError('two neighbours race for the atom bomb');
}

/** A flash flood on its way (City Life): when it comes, where, and how high it will stand. */
function checkFlash(sim: Sim): void {
  const f = sim.state.weather.flash;
  if (!f) return;
  if (!Number.isInteger(f.at) || ![f.x, f.z, f.level].every(Number.isFinite) || !(f.level > 0))
    throw new InvariantError(`flash flood at ${f.at}, ${f.x}, ${f.z}, ${f.level} m`);
}

/** Nuclear winters (M40): each has a name of its own, a start in the past and a depth in range. */
function checkWinters(sim: Sim): void {
  const list = sim.state.weather.winters;
  if (!list) return;
  const seen = new Set<string>();
  for (const e of list) {
    if (!e.id || seen.has(e.id))
      throw new InvariantError(`nuclear winter ${e.id || '(no id)'} twice or nameless`);
    seen.add(e.id);
    if (!Number.isInteger(e.from) || e.from < 0 || e.from > sim.state.tick)
      throw new InvariantError(`nuclear winter ${e.id} began at ${e.from}`);
    if (!Number.isFinite(e.depth) || e.depth <= 0 || e.depth > WINTER.cap)
      throw new InvariantError(`nuclear winter ${e.id} depth ${e.depth}`);
  }
}

/** Fallout (M40): finite rasters, the ground in [0, 1], the air not negative, the counters not negative. */
function checkFallout(sim: Sim): void {
  const f = sim.state.fallout;
  if (!f) return;
  // (The rasters are scanned once an hour, not every tick: they change only at an update or a strike.)
  if (sim.state.tick % TICKS_PER_HOUR === 0)
    for (let k = 0; k < f.ground.length; k++) {
      const g = f.ground[k]!;
      if (!Number.isFinite(g) || g < 0 || g > 1) throw new InvariantError(`fallout ground[${k}] = ${g}`);
      const a = f.air[k]!;
      if (!Number.isFinite(a) || a < 0 || a > 1) throw new InvariantError(`fallout air[${k}] = ${a}`);
    }
  for (const side of ['north', 'south', 'west'] as const)
    if (!Number.isFinite(f.out[side]) || f.out[side] < 0) throw new InvariantError(`fallout out.${side}`);
  for (const j of f.jobs)
    if (![j.x, j.z, j.left].every(Number.isFinite) || j.left <= 0)
      throw new InvariantError(`fallout clean-up job ${j.x},${j.z}: ${j.left}`);
}

/** The race for the atom bomb (M40): finite facts in range, one bomb, a flight with somewhere to go. */
function checkAtom(sim: Sim): void {
  const a = sim.state.war?.atom;
  if (!a) return;
  const within = (what: string, v: number, max: number) => {
    if (!Number.isFinite(v) || v < 0 || v > max) throw new InvariantError(`atom ${what} = ${v}`);
  };
  within('fuel', a.fuel, ATOM.fuel.hours);
  within('boom', a.boom, Infinity);
  within('stopped', a.stopped, Infinity);
  if (a.bomb) {
    within('bomb done', a.bomb.done, ATOM.bomb.hours);
    within('bomb paid', a.bomb.paid, ATOM.bomb.hours / ATOM.bomb.every);
  }
  if (a.prep) {
    within('prep done', a.prep.done, ATOM.launch.prepHours);
    if (!Number.isFinite(a.prep.to)) throw new InvariantError('atom launch without a target');
    // A strike with the region's room is only ever of a bomb fully prepared.
    const send = a.prep.send;
    if (send && !(Number.isFinite(send.op) && Number.isFinite(send.at) && Number.isInteger(send.slot)))
      throw new InvariantError('atom strike without a number');
    if (send && a.prep.done < ATOM.launch.prepHours) throw new InvariantError('atom strike sent unprepared');
  }
  // One bomb: being built, or finished and then prepared, or gone; never two of these at once.
  if (a.bomb && (a.have || a.prep || a.fired)) throw new InvariantError('atom bomb built twice');
  if (a.prep && !a.have) throw new InvariantError('atom launch prepared without a bomb');
  if (a.fired && (a.have || a.prep)) throw new InvariantError('atom bomb fired and still held');
  if (a.fired && !(Number.isFinite(a.fired.tick) && Number.isFinite(a.fired.to) && a.fired.name))
    throw new InvariantError('atom flight without a target');
  if (a.struck && !a.struck.every((slot) => Number.isInteger(slot) && slot >= 1))
    throw new InvariantError('atom struck by a city that is no place');
  const hit = a.inbound;
  if (hit && ![hit.warn, hit.arrive, hit.x, hit.z].every(Number.isFinite))
    throw new InvariantError('atom flight without a landing');
  const im = a.impact;
  if (im && ![im.done, im.fled, im.x, im.z].every(Number.isFinite))
    throw new InvariantError('atom impact is not finite');
}

/** The firer of the bomb (M40): its reputation is nothing, for good, and the mark is a past tick. */
function checkPariah(sim: Sim): void {
  const d = sim.state.war?.diplomacy;
  if (!d?.pariah) return;
  if (!Number.isFinite(d.pariah.tick) || d.pariah.tick > sim.state.tick)
    throw new InvariantError(`pariah since ${d.pariah.tick}`);
  if (d.reputation !== 0) throw new InvariantError(`a pariah's reputation is ${d.reputation}`);
}
