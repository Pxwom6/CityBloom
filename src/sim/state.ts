import type { Chronicle } from './systems/chronicle';
import type { ElectionState } from './systems/elections';
import type { MapPreset } from '../data/world';
import type { MatchStart } from '../data/match';
import type { ChallengeDef } from '../data/challenges';
import type { Difficulty } from '../data/economy';
import type { RngState } from './rng';
import type { NetworkState } from './world/network';
import type { Building } from './world/buildings';
import type { CityTotals } from './systems/totals';
import type { DemandState } from './systems/demand';
import type { EconomyState } from './systems/economy';
import type { Civic } from './world/civic';
import type { Vehicle } from './systems/vehicles';
import type { UtilityStats } from './systems/utilities';
import type { Incident } from './systems/incidents';
import type { TransitState } from './systems/transit';
import type { ScenarioState } from './systems/scenario';
import type { Crater, Disaster } from './systems/disasters';
import type { TourismState } from './systems/specialisations';
import { TERRAIN_VERSION } from './terrain/generate';
import type { District } from './systems/districts';
import type { DressChoice } from '../data/dress';
import type { PaintId } from '../data/paints';
import type { WeatherState } from './systems/weather';
import type { Fallout } from './systems/fallout';
import type { MapData } from './terrain/customMap';
import type { RegionState } from './systems/region';
import type { WarState } from './systems/war';
import type { Festivals } from './systems/festivals';
import type { ZooState } from './systems/zoo';
import type { HighStreet } from './systems/highStreet';
import type { ShoreState } from './systems/waterLeisure';
import type { Silly } from './systems/silly';
import type { ParkState } from './systems/themePark';

export type { Difficulty };

export interface GameOptions {
  seed: string;
  preset: MapPreset;
  difficulty: Difficulty;
  sandbox: boolean;
  disasters: boolean;
  /** Elections every four years (M17); never in sandbox cities. */
  elections: boolean;
  cityName: string;
  /** Terrain generator version the city was founded with (see TERRAIN_VERSION). */
  terrain: number;
  /**
   * Neighbouring towns (M23); on unless set false. A city without them has no regional commuters,
   * shoppers or deals (controlled test towns; scenarios set their own).
   */
  region?: boolean;
  /**
   * The map editor (M24): a paused city with no highway, railway or neighbours, whose ground,
   * forests and resources are edited by the map editor's brushes.
   */
  editor?: boolean;
  /**
   * Rival neighbours (M34): war is on for this city, with military buildings, forces and (later)
   * battles. Off unless set; a peaceful city's options have no such key, so its saves are as before.
   */
  rivals?: boolean;
  /**
   * A quick match's fast start (M43): more money, quicker growth and a short unlock path. Absent in
   * every other city; taken away when a player keeps the city as an ordinary save (`endMatch`).
   */
  match?: MatchStart;
  /**
   * A weekly challenge (M44): its whole definition, so the city is founded from its options alone (a
   * run's replay needs nothing more than these and its commands); `Sim.create` starts it.
   */
  challenge?: ChallengeDef;
  /**
   * May players go down into this city as a person: walk, drive, go in at a door, ride the coasters? Yes unless set
   * false, when it is founded or later on (`setWalk`); any other city's options have no such key, so its saves are as
   * before. The city itself plays the same either way.
   */
  walk?: boolean;
}

export const DEFAULT_OPTIONS: GameOptions = {
  seed: 'citybloom',
  preset: 'river',
  difficulty: 'normal',
  sandbox: false,
  disasters: true,
  elections: true,
  cityName: 'New Town',
  terrain: TERRAIN_VERSION,
};

export const RNG_STREAMS = [
  'world',
  'growth',
  'events',
  'traffic',
  'disasters',
  'weather',
  'region',
] as const;
export type RngStream = (typeof RNG_STREAMS)[number];

/**
 * Everything that is saved. Derived data (road adjacency, spatial indexes, terrain heights) lives
 * in `Sim` and is rebuilt on load. DESIGN.md §2.2.
 */
export interface SimState {
  version: number;
  options: GameOptions;
  tick: number;
  /** Next entity id (shared by every entity type; ids are never reused). */
  nextId: number;
  rng: Record<RngStream, RngState>;
  treasury: number;
  cityName: string;
  /** Tree density per raster cell (0..255); roads and buildings clear it. */
  trees: Uint8Array;
  net: NetworkState;
  /** The regional highway: off-map node and the connection node inside the map. */
  highway: { outside: number; connect: number; segment: number };
  /**
   * The regional railway (M20): off-map node, the connection node inside the map, and the segment
   * between them. Placed on the west edge near the highway where there's room; null if none fits.
   */
  railway: { outside: number; connect: number; segment: number } | null;
  buildings: Map<number, Building>;
  totals: CityTotals;
  demand: DemandState;
  /** Land value raster (GRID_RES²), 0..1. */
  landValue: Float32Array;
  /** Round-robin positions of sliced systems. */
  cursors: { growth: number; matchRound: number };
  economy: EconomyState;
  civics: Map<number, Civic>;
  vehicles: Map<number, Vehicle>;
  /** Ground pollution raster (GRID_RES²), 0..1. */
  groundPollution: Float32Array;
  utilityStats: UtilityStats;
  /** Debug cheat: ignore unlock thresholds. */
  unlockAll: boolean;
  /** Buildings on fire (ids, ascending). */
  burning: number[];
  incidents: Map<number, Incident>;
  /** Crime raster (GRID_RES²), 0..1. */
  crime: Float32Array;
  /** Earthworks (M13): height change at each terrain sample (HEIGHT_RES²), on top of the seed. */
  terrainDelta: Float32Array;
  /** Daily traffic per road segment (passenger-car units, both directions). */
  traffic: Map<number, number>;
  /** Bus stops and last round's ridership. */
  transit: TransitState;
  /** Air pollution raster (GRID_RES²), 0..1, drifting with the wind. */
  airPollution: Float32Array;
  /** Disasters under way. */
  disasters: Disaster[];
  /** Damaged roads: segment → hours until repaired (impassable until then). */
  roadDamage: Map<number, number>;
  /** Meteor craters (scorch marks fade after a while). */
  craters: Crater[];
  /** Progression: the highest population reached (unlocks keep), milestone index, achievements (id → tick). */
  progress: {
    peak: number;
    milestone: number;
    achievements: Record<string, number>;
    /** Population to beat for the comeback achievement (0 until a big disaster). */
    recoverTo: number;
  };
  /** Policies in force. */
  policies: string[];
  /** Visitors a day and overnight guests (tourism specialisation). */
  tourism: TourismState;
  /** City history (M16): key figures over the city's life, and its milestones and disasters. */
  chronicle: Chronicle;
  /** The stadium's match day under way (M17): which stadium, and the tick it ends. */
  matchDay: { civic: number; until: number } | null;
  /** Elections (M17): the next vote, promises made, results, and a term's perk or limits. */
  election: ElectionState;
  /** The scenario this city is playing (M18), or null. */
  scenario: ScenarioState | null;
  /** Districts (M21) by id, and the district each raster cell (GRID_RES²) belongs to (0: none). */
  districts: Map<number, District>;
  districtCells: Uint8Array;
  /** Seasons and weather (M22): the spell now, temperature, snow, wet ground, river and dryness. */
  weather: WeatherState;
  /** The region (M23): neighbouring towns and the deals made with them. */
  region: RegionState;
  /** The custom map the city was founded on (M24), or null for a generated one. */
  map: MapData | null;
  /**
   * Who built what in a shared city (M31): the id of a road, roundabout, civic building or stop → the
   * player who made it. Empty in single player.
   */
  builtBy: Map<number, number>;
  /**
   * War (M34): the city's forces, training, readiness, stores and war bonds. Present only in a city
   * with war on; a peaceful city has no such key.
   */
  war?: WarState;
  /**
   * Fallout (M40): what an atom bomb left on the ground and in the air. Made by the first strike or
   * the first stream in from a neighbour; a city that never has any has no such key.
   */
  fallout?: Fallout;
  /**
   * Festivals (City Life): the mayor's choices, the last of each held, the one on now, and the stadium's
   * season. Made by the first choice or the first match day; any other city has no such key.
   */
  festivals?: Festivals;
  /**
   * The beach (City Life): a byte per raster cell (GRID_RES²; 1: beach), as `districtCells` is. Made with
   * the first cell painted and gone with the last taken up; a city without one has no such key.
   * (Ferries keep nothing here: their piers are civic buildings, and their riders are in `transit`.)
   */
  beach?: Uint8Array;
  /** What the shore remembers (City Life): the first ferry, and the beach's cells open and closed. Absent until then. */
  shore?: ShoreState;
  /** The zoo as it was at the last hour (`systems/zoo.ts`); a city without a zoo gate has no such key. */
  zoo?: ZooState;
  /**
   * The flying saucer and the giant duck (docs/plans/silly-disasters.md): one on its way, and what they left.
   * Made when the first is seen; any other city has no such key.
   */
  silly?: Silly;
  /**
   * The theme park (docs/plans/theme-park.md): its gate, its field, its paths and what stands in it. Made with
   * the gate and gone with it; a city without one has no such key.
   */
  park?: ParkState;
  /**
   * The travelling fair's present (`FUNFAIR`): `here` from a city's first gate on, `gone` once it stands in a park. No
   * such key: no gate yet, or a park from before there was a present, which gets none (nor does the next one there).
   */
  fair?: 'here' | 'gone';
  /** The High Street (docs/plans/high-street.md); a town that has picked none has no such key. */
  highStreet?: HighStreet;
  /** The paint the whole city wears (`setPaint`, src/data/paints.ts); a city as built has no such key. */
  paint?: PaintId;
  /** What the whole city is dressed up with (`setDress`, src/data/dress.ts); no key: nothing. */
  dress?: DressChoice;
}
