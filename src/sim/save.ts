import { repairPark } from './park/repair';
import type { RunEntry } from './runReplay';
import { emptyChronicle } from './systems/chronicle';
import { emptyTotals } from './systems/totals';
import { newElectionState } from './systems/elections';
import { MILESTONES } from '../data/progression';
import { GRID_RES, HEIGHT_RES, type MapPreset } from '../data/world';
import { Rng } from './rng';
import { initialWeather, seasonsGrace } from './systems/weather';
import { initialRegion } from './systems/region';
import { GAME_TITLE } from '../config';
import { LOOK_HASH } from '../data/civic';
import { canonicalStringify, decodeValue, encodeValue } from './serialize';
import { legacyStreetNames } from './world/legacyStreetNames';
import type { SimState } from './state';
import { rivalAllies } from './systems/war';
import { repairFestivals } from './systems/festivals';
import { repairStars, repairZoo } from './systems/zoo';
import { repairPaints } from './systems/districts';
import { repairShore } from './systems/waterLeisure';
import { repairSilly } from './systems/silly';
import { repairDigs } from './systems/dig';
import { repairHomes } from './systems/home';
import { repairHighStreet } from './systems/highStreet';
import type { Personality } from '../data/war';
import { SAVE_FORMAT, SAVE_VERSION } from './saveVersion';

export { SAVE_FORMAT, SAVE_VERSION };

export interface SaveMeta {
  title: string;
  cityName: string;
  population: number;
  tick: number;
  savedAt: string;
  /**
   * The shared region this city stands in (M32, F6), written by the page beside the city, never by
   * the sim: the city rejoins it when this save is opened again. Older saves have none.
   */
  region?: RegionBinding;
  /**
   * A weekly challenge city's run so far (M44): every command and save point since it was founded,
   * kept beside the city by the worker so a challenge picked up again from a save can still be posted
   * (and replayed). Older saves, and every other city's, have none.
   */
  run?: { entries: RunEntry[]; final?: RunFinal };
  /**
   * The city's timelapse (M45): the key its frames are kept under on this device, written by the page
   * beside the city (never the sim's state). Older saves have none: their recording starts when opened.
   */
  timelapse?: string;
  /**
   * The city's name for itself (`src/client/autosave.ts`), written by the page beside the city, never
   * the sim's: whose an autosave is, so one city's never lands on another's. Older saves have none.
   */
  city?: string;
  /**
   * The players' own models its buildings wear (M46), written by the page beside the city so it opens
   * anywhere with them: each checked again when the city opens. Older saves have none.
   */
  models?: { hash: string; name: string; target: unknown; glb?: string; recipe?: string }[];
  /** A weekly challenge city (M44): its week, and whether the challenge has ended (the load list's mark). */
  challenge?: { week: number; done: boolean };
  /** What its land is like (`ClimateId`), for its picture in the lists; written by the page. Older saves have none. */
  climate?: string;
  /**
   * City Life's page part, written by the page beside the city and never by the sim: the residents the
   * player follows, with their diaries, and the month in hand for its newspaper (`keptLog.ts`). (The paper's
   * issues stay on the device, under `city` above, and the sticker book is the player's, not a city's.)
   * Cleaned on opening (`cleanFollowed`, `takeUpLog`); older saves have none. The copy a region keeps for
   * visitors has the looks its town wears, by their ids (`cleanLooks`).
   */
  life?: { people?: unknown; paper?: unknown; looks?: unknown };
}

/**
 * A challenge run as it stood when the challenge ended (M44): how many of the entries it had, the
 * tick, and the city's hash and score there. Playing on afterwards adds entries, never changes these.
 */
export interface RunFinal {
  count: number;
  end: number;
  hash: string;
  score: number;
}

/** A city's place in a shared region: the region's invite (its key too, for one in a browser), its slot. */
export interface RegionBinding {
  invite: string;
  slot: number;
  /** The region ran in this browser (peer-to-peer): it closed when the page did. */
  hosted?: boolean;
}

export interface SaveFile {
  format: typeof SAVE_FORMAT;
  version: number;
  meta: SaveMeta;
  state: unknown;
}

/** A finished save (`saveBytes.ts`): the bytes it is kept in, and the parts of its head the lists show. */
export interface PackedSave {
  meta: Omit<SaveMeta, 'run' | 'models'>;
  data: Uint8Array;
}

/** migrations[v] converts an encoded state of version v into version v + 1. */
export const migrations: Record<number, (state: Record<string, unknown>) => Record<string, unknown>> = {
  // v1 → v2 (M3): the economy (taxes, funding, loans, ledger) arrived. Start from defaults.
  1: (s) => {
    const funding: Record<string, number> = {};
    for (const d of [
      'roads',
      'power',
      'water',
      'sewage',
      'garbage',
      'fire',
      'police',
      'health',
      'education',
      'parks',
      'transit',
    ])
      funding[d] = 100;
    return {
      ...s,
      economy: {
        taxes: { R: [9, 9, 9], C: [9, 9, 9], I: [9, 9, 9] },
        funding,
        loans: [],
        month: {},
        carry: {},
        monthStartTreasury: s.treasury,
        history: [],
        negativeHours: 0,
        bankrupt: false,
      },
    };
  },
  // v2 → v3 (M4): utilities, garbage, civic buildings, vehicles and ground pollution.
  2: (s) => {
    const blds = s.buildings as { $m: [number, Record<string, unknown>][] };
    for (const [, b] of blds.$m)
      Object.assign(b, {
        power: 1,
        water: 1,
        sewage: 1,
        polluted: 0,
        garbage: 0,
        noPowerH: 0,
        noWaterH: 0,
        closed: false,
      });
    const zeros = encodeValue(new Float32Array(128 * 128));
    const stat = { supply: 0, demand: 0, served: 0, unserved: 0 };
    return {
      ...s,
      civics: { $m: [] },
      vehicles: { $m: [] },
      groundPollution: zeros,
      utilityStats: { power: { ...stat }, water: { ...stat }, sewage: { ...stat } },
      unlockAll: false,
    };
  },
  // v3 → v4 (M5): services, incidents, fires and crime.
  3: (s) => {
    const blds = s.buildings as { $m: [number, Record<string, unknown>][] };
    for (const [, b] of blds.$m)
      Object.assign(b, {
        covFire: 0,
        covPolice: 0,
        covHealth: 0,
        covEdu: 0,
        covPark: 0,
        fire: 0,
        burn: 0,
        rubbleH: 0,
      });
    const veh = s.vehicles as { $m: [number, Record<string, unknown>][] };
    for (const [, v] of veh.$m) v.ref = 0;
    return { ...s, burning: [], incidents: { $m: [] }, crime: encodeValue(new Float32Array(128 * 128)) };
  },
  // v4 → v5 (M6): traffic volumes per segment (they build up again within a game day).
  4: (s) => ({ ...s, traffic: { $m: [] } }),
  // v5 → v6 (M6): bus stops and ridership.
  5: (s) => ({ ...s, transit: { stops: { $m: [] }, riders: { $m: [] }, load: { $m: [] } } }),
  // v6 → v7 (M7): air pollution, sickness and education.
  6: (s) => {
    const blds = s.buildings as { $m: [number, Record<string, unknown>][] };
    for (const [, b] of blds.$m)
      Object.assign(b, { sick: 0, treated: 0, edu: b.zone === 1 ? 0.5 : 0, seat1: 0, seat2: 0, seat3: 0 });
    const totals = { ...(s.totals as Record<string, unknown>), eduWorkforce: [0.5, 0] };
    return { ...s, totals, airPollution: encodeValue(new Float32Array(128 * 128)) };
  },
  // v7 → v8 (M9): disasters, road damage, craters; flood and damage state on buildings.
  7: (s) => {
    const blds = s.buildings as { $m: [number, Record<string, unknown>][] };
    for (const [, b] of blds.$m) b.flooded = 0;
    const civs = s.civics as { $m: [number, Record<string, unknown>][] };
    for (const [, c] of civs.$m) Object.assign(c, { damage: 0, flooded: false });
    return { ...s, disasters: [], roadDamage: { $m: [] }, craters: [] };
  },
  // v8 → v9 (M10): progression, policies and civic modules.
  8: (s) => {
    const civs = s.civics as { $m: [number, Record<string, unknown>][] };
    for (const [, c] of civs.$m) c.modules = [];
    const pop = Number((s.totals as { population?: number }).population ?? 0);
    const milestone = MILESTONES.reduce((k, m, i) => (pop >= m.population ? i : k), 0);
    const econ = s.economy as { funding: Record<string, number> };
    econ.funding = { ...econ.funding, tourism: 100, trade: 100 };
    return {
      ...s,
      progress: { peak: pop, milestone, achievements: {}, recoverTo: 0 },
      policies: [],
      tourism: { visitors: 0, overnight: 0 },
    };
  },
  // v9 → v10 (M12): terrain generator versions. Older cities keep the original terrain.
  9: (s) => ({ ...s, options: { ...(s.options as Record<string, unknown>), terrain: 1 } }),
  // v10 → v11 (playtest fixes): garbage trucks do rounds; vehicles note when they set out and
  // how many stops they've made.
  10: (s) => {
    const vs = s.vehicles as { $m: [number, Record<string, unknown>][] };
    for (const [, v] of vs.$m) Object.assign(v, { born: s.tick, stops: 0 });
    return s;
  },
  // v11 → v12 (M13): road earthworks change the terrain; older cities have none.
  11: (s) => ({ ...s, terrainDelta: encodeValue(new Float32Array(HEIGHT_RES * HEIGHT_RES)) }),
  // v12 → v13 (M14): undo history lives with the running game, not in saves.
  12: (s) => {
    const { undo: _undo, ...rest } = s as Record<string, unknown>;
    return rest;
  },
  // v13 → v14 (M16): city history. An older city's history starts on the day it's loaded.
  13: (s) => ({ ...s, chronicle: emptyChronicle(s.tick as number) }),
  // v14 → v15 (M17): big projects (civics gain an optional build state), match days and elections.
  // An older city gets elections from its next four-year mark, unless it's a sandbox.
  14: (s) => {
    const options: Record<string, unknown> = { ...(s.options as Record<string, unknown>), elections: true };
    return {
      ...s,
      options,
      matchDay: null,
      election: newElectionState(s.tick as number, !options.sandbox),
    };
  },
  // v15 → v16 (M18): scenarios. An older city isn't playing one.
  15: (s) => ({ ...s, scenario: null }),
  // v16 → v17 (M19): one-way roads (an optional direction on segments). Older roads are two-way.
  16: (s) => s,
  // v17 → v18 (M20): railways, stations and trams. An older city has no regional rail link; it needs
  // the terrain and the network to place, so `Sim.fromSave` lays one where it fits.
  17: (s) => s,
  // v18 → v19 (M21): districts. An older city has none.
  18: (s) => ({
    ...s,
    districts: { $m: [] },
    districtCells: encodeValue(new Uint8Array(GRID_RES * GRID_RES)),
  }),
  // v19 → v20 (M22): seasons and weather. An older city gets its preset's climate, a fair spell to
  // start with, and its own weather dice; its first winter spares it heating, which eases in by the
  // next (Phase 2 review: it was built for mild weather all year, with no headroom for winter).
  19: (s) => {
    const options = s.options as { seed: string; preset: MapPreset };
    const rng = s.rng as Record<string, unknown>;
    const tick = s.tick as number;
    return {
      ...s,
      weather: s.weather ?? {
        ...initialWeather(options.preset, tick),
        grace: seasonsGrace(tick),
      },
      rng: { ...rng, weather: rng.weather ?? Rng.fromSeed(`${options.seed}:weather`).getState() },
    };
  },
  // v20 → v21 (M23): the region. An older city gets its seed's neighbours, no deals yet, and its
  // own dice for the neighbours' fortunes.
  20: (s) => {
    const options = s.options as { seed: string };
    const rng = s.rng as Record<string, unknown>;
    return {
      ...s,
      region: s.region ?? initialRegion(options.seed),
      rng: { ...rng, region: rng.region ?? Rng.fromSeed(`${options.seed}:region`).getState() },
    };
  },
  // v21 → v22 (M24): custom maps. Every older city was founded on a generated map.
  21: (s) => ({ ...s, map: s.map ?? null }),
  // v22 → v23 (Phase 2 review): a city new to seasons eases into heating (`weather.grace`, set by
  // the v19 → v20 step); a v22 city already has its seasons, so nothing changes.
  22: (s) => s,
  // v23 → v24 (P10): streets keep their names. Every road gets the name the client used to work out
  // for it, so a loaded city keeps the names its player has seen (duplicates and all). A road that
  // somehow has a name already (tests make a "v12 save" by relabelling a current one) keeps it.
  23: (s) => {
    const net = s.net as { nodes: unknown; segments: { $m: [number, { name?: string }][] } };
    const names = legacyStreetNames(
      decodeValue(net.nodes) as never,
      decodeValue(net.segments) as never,
      (s.options as { seed: string }).seed,
    );
    const $m = net.segments.$m.map(([id, seg]) => [id, { ...seg, name: seg.name ?? names.get(id)! }]);
    return { ...s, net: { ...net, segments: { $m } } };
  },
  // v24 → v25 (M31): who built what in a shared city. Older cities were built by one player.
  24: (s) => ({ ...s, builtBy: s.builtBy ?? { $m: [] } }),
  // v25 → v26 (M32): shared regions. Neighbours may be other players' cities and deals may be signed
  // by them; an older city's are all its own, and it has no region project.
  25: (s) => ({
    ...s,
    region: { ...(s.region as object), project: (s.region as { project?: unknown }).project ?? null },
  }),
  // v26 → v27 (M34): war. Every older city is at peace: no rival neighbours, no forces (both keys
  // stay absent, as in a peaceful city founded now).
  26: (s) => s,
  // v27 → v28 (M35): battles. A city saved before them has none on, no raids on their way and no
  // reports (the keys stay absent, as in a war city that has never fought).
  27: (s) => s,
  // v28 → v29 (M36): diplomacy. A war city's computer neighbours get the alliances a city founded
  // now would have (from the same dice); the city's own diplomacy appears when first used.
  28: (s) => {
    if (!s.war) return s;
    type Rival = { personality: Personality; allies?: number[] };
    const region = s.region as { neighbours: { id: number; player?: unknown; rival?: Rival }[] };
    const rivals = region.neighbours.filter((n) => n.rival && !n.player);
    const allies = rivalAllies(
      (s.options as { seed: string }).seed,
      rivals.map((n) => ({ id: n.id, personality: n.rival!.personality })),
    );
    const neighbours = region.neighbours.map((n) =>
      n.rival && !n.player
        ? { ...n, rival: { ...n.rival, allies: n.rival.allies ?? allies.get(n.id) ?? [] } }
        : n,
    );
    return { ...s, region: { ...region, neighbours } };
  },
  // v29 → v30 (M37): weapons research and intelligence. A city saved before them has done none (its
  // research and intelligence appear when first used), so nothing changes but the version.
  29: (s) => s,
  // v30 → v31 (M38): the war economy. A city saved before it holds no stakes, has lent nothing and
  // funds no ally (`WarState.economy` appears when first used), so nothing changes but the version.
  30: (s) => s,
  // v31 → v32 (M40): the atom bomb. A city saved before it has made no fuel and built nothing for it
  // (`WarState.atom`, and with later steps the fallout, the nuclear winters, a pariah's mark and a
  // computer neighbour's race, appear when first used), so nothing changes but the version.
  31: (s) => s,
  // v32 → v33 (M44): the weekly challenge. A city saved before it isn't a challenge city
  // (`GameOptions.challenge` and the challenge's parts of `ScenarioState` appear only in one), so
  // nothing changes but the version.
  32: (s) => s,
  // v33 → v34 (M46): players' own models for civic buildings (a civic’s optional `look`). An older city
  // has none: every building wears the game's own look.
  33: (s) => s,
  // v34 → v35 (City Life): festivals and the stadium's season, the beach, ferry piers and the shore's
  // buildings. A city saved before them has chosen no festival and painted no beach (`festivals` and
  // `beach` appear when first used; a pier is a civic building like any other), so nothing changes but
  // the version.
  34: (s) => s,
  // v35 → v36 (something under the hill): a pit and its hall are civic buildings an older game has never heard of. A
  // city saved before them has neither, and none of its own keys changed, so nothing does but the version.
  35: (s) => s,
  // v36 → v37 (the mayor's house): the same again, for one building more.
  36: (s) => s,
  // v37 → v38 (the High Street): `highStreet` and a mark on its pieces of road, once a town picks one. A city saved
  // before has neither, so nothing changes but the version.
  37: (s) => s,
};

export function encodeState(state: SimState): unknown {
  return encodeValue(state);
}

export function makeSaveFile(state: SimState, population: number, savedAt: string): SaveFile {
  return {
    format: SAVE_FORMAT,
    version: SAVE_VERSION,
    meta: { title: GAME_TITLE, cityName: state.cityName, population, tick: state.tick, savedAt },
    state: encodeState(state),
  };
}

export function readSaveFile(save: SaveFile): SimState {
  if (!save || save.format !== SAVE_FORMAT) throw new Error('Not a save file');
  if (save.version > SAVE_VERSION) throw new Error(`Save is from a newer version (${save.version})`);
  let encoded = save.state as Record<string, unknown>;
  for (let v = save.version; v < SAVE_VERSION; v++) {
    const m = migrations[v];
    if (!m) throw new Error(`No migration from save version ${v}`);
    encoded = m(encoded);
  }
  const state = decodeValue(encoded) as SimState;
  state.version = SAVE_VERSION;
  repairState(state);
  return state;
}

/**
 * Load-time repair (Phase 2 review): running figures that later versions added and the systems only
 * write as they next run. An older save (or one saved soon after loading an older one) lacked them
 * for the first ticks after loading: Ashton's totals had no `toRegion` or `fromRegion` for 39 ticks.
 */
function repairState(state: SimState): void {
  const totals = state.totals as unknown as Record<string, unknown>;
  for (const [k, v] of Object.entries(emptyTotals())) if (totals[k] === undefined) totals[k] = v;
  state.tourism.by ??= { road: 0, rail: 0, air: 0, sea: 0 };
  // A player's own model is named by a hash (M46): anything else a hand-edited or hostile save carries
  // is dropped, so no page asks a room for a name it would refuse (every player loads the same save).
  for (const c of state.civics.values())
    if (c.look !== undefined && !(typeof c.look === 'string' && LOOK_HASH.test(c.look))) delete c.look;
  // City Life: who crosses by ferry, a line at a time; anything that isn't two counts is dropped.
  const { transit } = state;
  if (transit.crossing !== undefined) {
    const count = (n: unknown) => Number.isInteger(n) && (n as number) >= 0;
    const ok =
      transit.crossing instanceof Map &&
      [...transit.crossing].every(
        ([id, use]) => count(id) && Array.isArray(use) && use.length === 2 && use.every(count),
      );
    if (!ok) delete transit.crossing;
  }
  // City Life: a festival there isn't, or a beach of the wrong size, is dropped the same way.
  if (state.festivals) repairFestivals(state.festivals);
  if (state.beach && !(state.beach instanceof Uint8Array && state.beach.length === GRID_RES * GRID_RES))
    delete state.beach;
  if (state.shore) {
    const shore = repairShore(state.shore);
    if (shore) state.shore = shore;
    else delete state.shore;
  }
  // The zoo's figures and its stars' names: what isn't any is dropped, and the next hour works it out again.
  if (state.zoo) {
    const zoo = repairZoo(state.zoo);
    if (zoo) state.zoo = zoo;
    else delete state.zoo;
  }
  repairStars(state);
  repairDigs(state);
  repairHomes(state);
  repairHighStreet(state);
  // A unit brought back by an undo after its force had fought without it was away for good, with no force to come
  // home with. (Undo sees to it now; this is for the cities that have one.)
  for (const u of state.war?.units.values() ?? [])
    if (
      u.away !== undefined &&
      !state.war!.expeditions?.some((e) => e.id === u.away && e.units.includes(u.id))
    )
      delete u.away;
  repairSilly(state);
  // The theme park: brought into range, or dropped if it is none.
  if (state.park !== undefined) {
    const park = repairPark(state.park);
    if (park) state.park = park;
    else delete state.park;
  }
  if (state.fair !== 'here' && state.fair !== 'gone') delete state.fair;
  // A paint there isn't (one of a later version's, say) is dropped too: that place is as it was built.
  repairPaints(state);
}

export function stateToCanonicalJson(state: SimState): string {
  return canonicalStringify(encodeState(state));
}
