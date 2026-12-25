/**
 * A shared city with a theme park, a zoo and dressed-up districts, and three players who send it everything Step Inside
 * brought, well meant and not: right and nearly right commands, undo and redo, while the host changes what the others
 * may do. Each command goes the way a real one does (written, read by the room, checked, held to the rules, played by two
 * games, one of which looks at everything beforehand), with a fixed seed.
 *
 * What must hold: nothing throws; what can't be isn't in the city (`checkInvariants`); both games stay one city; and
 * nobody does what the host hasn't let them, by any of the ways there are of doing it.
 */
import { describe, expect, it } from 'vitest';
import { parseClientMsg } from '../../relay/protocol';
import { DRESSES } from '../../src/data/dress';
import { COASTER_LOOK_IDS, PARK_KINDS, PARK_NAMES } from '../../src/data/park';
import { ANIMALS, ZOO_NAMES, zooId } from '../../src/data/zoo';
import { checkCommand } from '../../src/sim/commandCheck';
import type { Command, CommandResult } from '../../src/sim/commands';
import { checkInvariants } from '../../src/sim/invariants';
import { FINE_SIZE, landKey, LAND_SIZE, lineOf, snapTo, type Turn } from '../../src/sim/park/plan';
import { Rng } from '../../src/sim/rng';
import { may, PERMISSIONS, roomRefusal, type SharedRules } from '../../src/sim/rules';
import { Sim } from '../../src/sim/sim';
import { gateOf } from '../../src/sim/park/plan';
import { zooPieces } from '../../src/sim/systems/zoo';
import { zooSpots } from '../../src/sim/world/zooPlan';
import { connectPoint, newSim, road } from '../helpers';
import { placeGate } from '../zooTown';

const HOST = 1;
const PLAYERS = [1, 2, 3];
/** What a field may hold instead of what it should. */
const WRONG: readonly unknown[] = [
  ...[null, '', 'x', '__proto__', 'constructor', 'a'.repeat(9000), true, [], {}, [[]], [null], { x: 1 }],
  ...[-1, 0, 0.5, 1e9, -1e9, 1e300, 2 ** 53, 4096, 255, 256, Array.from({ length: 5000 }, (_, k) => k)],
];

/** A town by an avenue, everything open and the money no matter, before anybody else is in it. */
function town(): Sim {
  const sim = newSim({ seed: 'zoo', sandbox: true });
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'setWeather', seasons: false, intensity: 0 });
  const c = connectPoint(sim);
  road(sim, [c, { x: c.x + 620, z: c.z }], 'avenue');
  road(sim, [
    { x: c.x + 300, z: c.z },
    { x: c.x + 300, z: c.z - 260 },
  ]);
  sim.dispatch({
    type: 'zone',
    zone: 'R1',
    area: { kind: 'brush', points: [{ x: c.x + 300, z: c.z - 140 }], radius: 100 },
  } as unknown as Command);
  placeGate(sim);
  sim.advance(600);
  return sim;
}

/** The same town with the host's own park in it: a coaster, and whatever else finds room. */
function withPark(first: Sim): Sim {
  const { sim } = share(first);
  const c = connectPoint(sim);
  const gates = Array.from({ length: 50 }, (_, k) => ({
    ...{ type: 'buildPark' as const, x: c.x + 80 + 20 * (k >> 1) },
    z: c.z + (k % 2 ? 20 : -20),
  })).map((cmd) => {
    const r = sim.preview(cmd);
    return { cmd, n: r.ok ? (r.info!.squares as number[]).length : 0 };
  });
  sim.dispatch(gates.sort((a, b) => b.n - a.n)[0]!.cmd, HOST);
  for (const kind of ['coaster', 'carousel', 'wheel', 'bench'] as const) {
    place: for (let v = 8; v < 140; v += 6)
      for (const u of [0, 16, -16, 30, -30]) {
        const p = snapTo({ kind, turn: 0 }, u, v);
        const more = kind === 'coaster' ? { coaster: { ready: COASTER_LOOK_IDS[0]! } } : {};
        const cmd: Command = { type: 'placeRide', kind, u: p.x, v: p.z, turn: 0, ...more };
        if (sim.dispatch(cmd, HOST).ok) break place;
      }
  }
  return sim;
}

interface City {
  sim: Sim;
  /** The same city on another page, which looks before it leaps. */
  twin: Sim;
  rules: SharedRules;
}
function share(first: Sim): City {
  const rules: SharedRules = { host: HOST, perms: {}, spendLimit: null, roles: true };
  const copy = () => {
    const s = Sim.fromSave(JSON.parse(JSON.stringify(first.save('Fuzz', true))) as ReturnType<Sim['save']>);
    s.shared = true;
    s.rules = structuredClone(rules);
    return s;
  };
  return { sim: copy(), twin: copy(), rules };
}

const someone = <T>(r: Rng, of: Iterable<T>): T | undefined => {
  const all = [...of];
  return all.length ? r.pick(all) : undefined;
};

/** Something one of the new tools might send. */
function command(r: Rng, sim: Sim): Command {
  const s = sim.state;
  const ride = someone(r, s.park?.things.values() ?? []);
  const id = ride?.id ?? r.int(80);
  const district = () => someone(r, s.districts.keys()) ?? 1 + r.int(4);
  const stroke = r.chance(0.4) ? { stroke: r.int(5) } : {};
  const at = (kind: string) => {
    const spot = { u: 2 * r.int(60) - 60, v: 2 * r.int(60), turn: r.int(4) as Turn };
    const p = snapTo({ kind: kind as never, turn: spot.turn }, spot.u, spot.v);
    return { u: p.x, v: p.z, turn: spot.turn };
  };
  const c = connectPoint(sim);
  switch (r.int(17)) {
    case 0:
    case 1:
      return { type: 'undo' };
    case 2:
    case 3:
      return { type: 'redo' };
    case 4:
      return {
        type: 'buildPark',
        x: c.x + 60 + 20 * r.int(27),
        z: c.z + (r.chance(0.5) ? 20 : -20),
      };
    case 5:
    case 6: {
      if (r.chance(0.25))
        return {
          type: 'placeRide',
          kind: 'coaster',
          ...{ u: 4 * r.int(16) - 32, v: 4 * r.int(24), turn: r.int(4) as Turn },
          coaster: r.chance(0.7) ? { ready: r.pick(COASTER_LOOK_IDS) } : { ring: ring(r) as never },
        };
      const kind = r.pick(PARK_KINDS);
      return { type: 'placeRide', kind, ...at(kind) };
    }
    case 7:
      return { type: 'moveRide', id, ...at(ride?.kind ?? 'bench') };
    case 8:
      return { type: 'removeRide', id };
    case 9: {
      const [i, j] = [r.int(14) - 7, r.int(10)];
      const squares = [0, 1, 2, 3].map((n) => landKey(i + (n % 2), j + (n >> 1)));
      return { type: 'paintPark', on: r.chance(0.6), squares, ...stroke };
    }
    case 10: {
      const from = { x: 4 * r.int(24) - 48, z: 4 * r.int(20) };
      const to = { x: from.x + 4 * r.int(12) - 24, z: Math.max(0, from.z + 4 * r.int(12) - 24) };
      return { type: 'paintPath', on: r.chance(0.6), squares: lineOf([from, to]), ...stroke };
    }
    case 11:
      return {
        type: 'setPark',
        ...(r.chance(0.6) ? { price: r.int(41) } : { name: r.int(PARK_NAMES.length) }),
        ...(r.chance(0.3) ? { open: r.chance(0.6) } : {}),
      };
    case 12: {
      const t = [...(s.park?.things.values() ?? [])].find((x) => x.kind === 'coaster');
      return {
        type: 'setCoaster',
        id: t?.id ?? id,
        rev: r.chance(0.8) ? (t?.rev ?? 0) : r.int(4),
        ...(r.chance(0.6) ? { ready: r.pick(COASTER_LOOK_IDS) } : { called: [r.int(9), r.int(9)] }),
      };
    }
    case 13: {
      const pen = someone(
        r,
        zooPieces(s).filter((p) => p.def.startsWith('zoo_')),
      );
      return {
        type: 'zooPen',
        civic: pen?.id ?? r.int(80),
        ...(r.chance(0.6) ? { animal: r.pick(ANIMALS) } : { name: r.pick(ZOO_NAMES) }),
      };
    }
    case 14: {
      const def = r.pick([...ANIMALS.map((a) => zooId(a)), 'zookeeper', 'zoosnacks']);
      const spot = someone(r, zooSpots(zooPieces(s), def)) ?? { x: c.x, z: c.z, angle: 0, side: 1 as const };
      return { type: 'placeBuilding', def, ...spot };
    }
    case 15:
      return {
        type: 'setDress',
        dress: r.pick([...DRESSES.map((d) => d.id), 'season', 'none', null] as never[]),
        ...(r.chance(0.4) ? { district: district() } : {}),
      };
    default: {
      const k = r.int(4);
      if (k === 0) return { type: 'createDistrict', name: 'Fuzz End' };
      if (k === 1) return { type: 'removeDistrict', district: district() };
      if (k === 2)
        return { type: 'bulldoze', target: { kind: 'civic', id: someone(r, s.civics.keys()) ?? 5 } };
      return {
        type: 'paintDistrict',
        district: district(),
        area: {
          kind: 'brush',
          points: [{ x: c.x + 60 + r.int(500), z: c.z - 200 + r.int(400) }],
          radius: 40,
        },
      };
    }
  }
}

/** Any ring at all: corners all over, and everything there is on its runs. */
function ring(r: Rng): object {
  const n = 3 + r.int(12);
  const things = ['station', 'lift', 'drop', 'hill', 'loop', 'corkscrew', 'brakes', 'x'];
  return {
    corners: Array.from({ length: n }, () => ({
      ...{ x: r.range(-120, 120), z: r.range(-120, 120) },
      ...(r.chance(0.4) ? { r: r.range(-5, 60) } : {}),
      ...(r.chance(0.3) ? { to: r.range(-5, 60) } : {}),
    })),
    runs: Array.from({ length: n }, () =>
      Array.from({ length: r.int(5) }, () => ({
        ...{ t: r.pick(things), to: r.range(-5, 90), h: r.range(-5, 60), r: r.range(-5, 30) },
        side: r.pick([-1, 1]),
      })),
    ),
  };
}

/** The command with one of its fields gone, or holding what it shouldn't. */
function spoiled(r: Rng, cmd: Command): unknown {
  const c = structuredClone(cmd) as unknown as Record<string, unknown>;
  const paths: [Record<string, unknown>, string][] = [];
  const walk = (o: Record<string, unknown>) => {
    for (const k of Object.keys(o)) {
      if (o !== c || k !== 'type') paths.push([o, k]);
      if (o[k] && typeof o[k] === 'object') walk(o[k] as Record<string, unknown>);
    }
  };
  walk(c);
  const at = paths.length ? r.pick(paths) : null;
  if (!at || r.chance(0.1)) return { ...c, extra: 'words of my own', by: HOST };
  if (r.chance(0.2)) delete at[0][at[1]];
  else at[0][at[1]] = structuredClone(r.pick(WRONG));
  return c;
}

/** What of the city is whose, and what the host decides, before a command: held against it afterwards. */
function standing(sim: Sim, makers: ReadonlyMap<string, number>) {
  const s = sim.state;
  const gate = gateOf(s.park);
  return {
    policies: JSON.stringify([
      ...[s.dress ?? null, s.paint ?? null],
      [...s.districts.values()]
        .filter((d) => d.dress !== undefined || d.paint !== undefined)
        .map((d) => [d.id, d.dress ?? null, d.paint ?? null]),
    ]),
    money: gate ? JSON.stringify([gate.id, gate.price, gate.open, gate.name]) : null,
    things: new Map(
      [...(s.park?.things.values() ?? [])].map((t) => [
        t.id,
        { by: makers.get(`park ${t.id}`), as: JSON.stringify([t.kind, t.u, t.v, t.turn, t.ring, t.rev]) },
      ]),
    ),
    civics: new Map(
      [...s.civics.values()].map((c) => [
        c.id,
        { by: makers.get(`civic ${c.id}`), as: JSON.stringify([c.def, c.x, c.z]) },
      ]),
    ),
  };
}

type Standing = ReturnType<typeof standing>;

function holds(
  was: Standing,
  now: Standing,
  rules: SharedRules,
  by: number,
  cmd: Command,
  r: CommandResult,
): void {
  if (by === rules.host || !r.ok) return;
  // (Taking back what one did while one might is always allowed: only new doings are held to the rules.)
  const undo = cmd.type === 'undo';
  if (!undo && !may(rules, by, 'policies') && cmd.type !== 'createDistrict')
    expect(now.policies, `${by} may not set policies: ${cmd.type}`).toBe(was.policies);
  if (!undo && !may(rules, by, 'money') && was.money && now.money)
    if (JSON.parse(was.money)[0] === JSON.parse(now.money)[0])
      expect(now.money, `${by} may not set prices: ${cmd.type}`).toBe(was.money);
  if (!may(rules, by, 'bulldoze')) {
    for (const [what, a, b] of [
      ['park', was.things, now.things],
      ['civic', was.civics, now.civics],
    ] as const)
      for (const [id, t] of a)
        // (An undo may put a friend's back as it was, and never takes one away.)
        if (t.by !== by)
          expect(undo ? b.has(id) : b.get(id)?.as, `${by} may not touch ${what} ${id}: ${cmd.type}`).toBe(
            undo || t.as,
          );
  }
  if (!undo && rules.spendLimit !== null && !may(rules, by, 'spend'))
    expect(r.cost, `${by} spent past the limit: ${cmd.type}`).toBeLessThanOrEqual(rules.spendLimit);
}

const first = town();
const towns = [first, withPark(first)] as const;

function play(seed: string, steps: number, tell: Map<string, number>): number {
  const r = Rng.fromSeed(seed);
  const { sim, twin, rules } = share(towns[Number(seed.at(-1)) % 2]!);
  let slowest = 0;
  /** Who made each thing that stands, as seen from outside (nobody: it was there). */
  const makers = new Map<string, number>();
  for (let k = 0; k < steps; k++) {
    if (r.chance(0.06)) {
      // The host has another word with somebody.
      const who = r.pick([2, 3]);
      rules.perms[who] = PERMISSIONS.map((p) => p.id).filter(() => r.chance(0.5));
      rules.spendLimit = r.chance(0.5) ? r.pick([0, 500, 20_000]) : null;
      sim.rules = structuredClone(rules);
      twin.rules = structuredClone(rules);
    }
    if (r.chance(0.1)) {
      const n = r.pick([1, 59, 60, 240]);
      sim.advance(n);
      twin.advance(n);
    }
    const by = r.pick(PLAYERS);
    const meant = command(r, sim);
    const sent = r.chance(0.15) ? spoiled(r, meant) : meant;
    const note = `${seed} ${k}: ${by} ${JSON.stringify(sent).slice(0, 300)}`;
    // As it reaches the room.
    const msg = parseClientMsg(JSON.stringify({ t: 'cmd', ref: k, cmd: sent }));
    if (!msg) continue;
    if (msg.t !== 'cmd') throw new Error(note);
    const checked = checkCommand(msg.cmd);
    if ('problem' in checked) continue;
    const { cmd } = checked;
    expect(checkCommand(cmd), note).toEqual({ cmd });
    if (roomRefusal(rules, by, cmd)) {
      const before = sim.hash();
      expect(sim.dispatch(cmd, by).ok, `${note}: the room refused it and the city didn’t`).toBe(false);
      expect(sim.hash(), note).toBe(before);
      twin.dispatch(structuredClone(cmd), by);
      continue;
    }
    const was = standing(sim, makers);
    let [a, b]: [CommandResult | null, CommandResult | null] = [null, null];
    try {
      twin.preview(structuredClone(cmd), by);
      const t0 = performance.now();
      a = sim.dispatch(structuredClone(cmd), by);
      slowest = Math.max(slowest, performance.now() - t0);
      b = twin.dispatch(structuredClone(cmd), by);
      checkInvariants(sim);
    } catch (e) {
      throw new Error(`${note}: ${String((e as Error).stack)}`, { cause: e });
    }
    expect(b, note).toEqual(a);
    for (const [what, before, after] of [
      ['park', was.things, sim.state.park?.things],
      ['civic', was.civics, sim.state.civics],
    ] as const)
      for (const id of after?.keys() ?? []) {
        const known = (cmd.type === 'undo' || cmd.type === 'redo') && makers.has(`${what} ${id}`);
        if (!before.has(id) && !known) makers.set(`${what} ${id}`, by);
      }
    const key = `${cmd.type} ${a.ok ? 'done' : 'refused'}`;
    tell.set(key, (tell.get(key) ?? 0) + 1);
    try {
      holds(was, standing(sim, makers), rules, by, cmd, a);
    } catch (e) {
      throw new Error(`${note} (perms ${rules.perms[by]?.join() ?? 'all'}, limit ${rules.spendLimit})`, {
        cause: e,
      });
    }
    if (k % 12 === 0) expect(twin.hash(), note).toBe(sim.hash());
  }
  expect(twin.hash()).toBe(sim.hash());
  // What it comes to opens again as the same city.
  const back = Sim.fromSave(JSON.parse(JSON.stringify(sim.save('Back', true))) as ReturnType<Sim['save']>);
  expect(back.hash()).toBe(sim.hash());
  return slowest;
}

describe('everything Step Inside brought, from anybody, in a shared city', () => {
  it('nothing throws, everybody keeps one city, and the host’s word holds', () => {
    const tell = new Map<string, number>();
    let slowest = 0;
    const seeds = Number(process.env.FUZZ_SEEDS ?? 6);
    for (let n = 0; n < seeds; n++)
      slowest = Math.max(slowest, play(`${process.env.FUZZ_SEED ?? 'inside'}-${n}`, 160, tell));
    if (process.env.FUZZ_TELL) console.log([...tell].sort().join('\n'), `\nslowest ${slowest.toFixed(1)} ms`);
    // It did get somewhere: every one of the new commands went through at least once.
    for (const t of ['buildPark', 'placeRide', 'moveRide', 'removeRide', 'paintPark', 'paintPath', 'setPark'])
      expect(tell.get(`${t} done`) ?? 0, t).toBeGreaterThan(0);
    for (const t of ['setCoaster', 'zooPen', 'setDress', 'undo', 'redo'])
      expect(tell.get(`${t} done`) ?? 0, t).toBeGreaterThan(0);
  });

  it('squares by the thousand are turned away before they are looked at', () => {
    const many = Array.from({ length: LAND_SIZE }, (_, k) => k);
    expect('problem' in checkCommand({ type: 'paintPark', on: true, squares: many })).toBe(true);
    expect('problem' in checkCommand({ type: 'paintPath', on: true, squares: [FINE_SIZE] })).toBe(true);
  });
});
