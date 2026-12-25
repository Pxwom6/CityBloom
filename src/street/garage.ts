import type { BufferGeometry } from 'three';
import { lookVersion } from '../render/looks';
import type { Drive } from './car';
import { Chunk, TURN, type P3, type Turn } from './chunky';
import { wheels } from './garageBits';
import { bubble, cabrio, estate, pickup, police, scooter, taxi } from './garageCars';
import { bus, motorboat, rowboat, tram, tramMiddle } from './garageTransport';
import { ambulance, delivery, fire, garbage, icecream, plough } from './garageVans';
import type { CarParts } from './toys';

/**
 * The garage: every vehicle seen from close by down in the street beyond the four everyday ones in `toys.ts`. Here is
 * what each is and how it drives; what it looks like is in `garageCars.ts`, `garageVans.ts` and `garageTransport.ts`,
 * made when first wanted and let go of with `emptyGarage`.
 */

/** Something on a vehicle that moves by itself: a key, an oar. `at` is what it turns about; `make` has its zero there. */
export interface Moving {
  turn: Turn;
  at: P3;
  make(b: Chunk): void;
}

/** How one is made. Everything stands on y = 0 with x forward, as in `toys.ts`; white takes the paint. */
export interface Recipe {
  size: { half: number; wide: number; tall: number };
  wheels: { axles: readonly number[]; track: number; radius: number; wide: number };
  /** Where whoever drives has their feet's zero, and which way they look (0: ahead). */
  seat: P3;
  facing?: number;
  /** Its own colours, if it has any: it isn't painted then, and this is only what it is known by. */
  readonly paint?: string;
  /** Its blue lights: their middle, and how far out each is. */
  beacons?: { at: P3; out: number };
  /** Its solid parts into `b`, its windows into `g`. */
  body(b: Chunk, g: Chunk): void;
  /** Windows of a shape of their own. */
  glass?(g: Chunk): void;
  /** A wheel, about its own middle, its outside at +z. */
  wheel(b: Chunk): void;
  moving?: readonly Moving[];
  /** Whoever is at the wheel when the player isn't. */
  driver?(b: Chunk, seat: P3): void;
  /** Whoever rides along, whoever drives. */
  riders?(b: Chunk): void;
}

export const GARAGE_KINDS = [
  'bubble',
  'estate',
  'cabrio',
  'pickup',
  'taxi',
  'police',
  'fire',
  'ambulance',
  'garbage',
  'plough',
  'delivery',
  'icecream',
  'scooter',
  'bus',
  'tram',
  'tramMiddle',
  'motorboat',
  'rowboat',
] as const;
export type GarageKind = (typeof GARAGE_KINDS)[number];

const RECIPES: Record<GarageKind, Recipe> = {
  ...{ bubble, estate, cabrio, pickup, taxi, police, fire, ambulance, garbage, plough, delivery, icecream },
  ...{ scooter, bus, tram, tramMiddle, motorboat, rowboat },
};

/** Horns and motors by the names the street's sounds have for them (docs/plans/street-sounds.md). */
export type Horn =
  'hornCar' | 'hornTaxi' | 'hornVan' | 'hornBus' | 'hornFire' | 'hornTram' | 'hornBoat' | 'hornScooter';
export type Engine =
  | 'engineCar'
  | 'engineTaxi'
  | 'engineVan'
  | 'engineBus'
  | 'engineFire'
  | 'engineTram'
  | 'engineBoat'
  | 'engineScooter';

/** What one sounds like: its horn and how high (1: as it is), and its motor, if it has one. */
export interface Voice {
  horn: Horn;
  pitch: number;
  engine: Engine | null;
}

export interface Vehicle {
  /** What it is called on a button or a sign. */
  name: string;
  /** On what it goes: `road` anywhere a car can, `rails`, `water`. */
  on: 'road' | 'rails' | 'water';
  voice: Voice;
  /** Its paint, if nobody chose one. */
  colour: string;
  /** How it drives, where that isn't as `DRIVE` has it (`car.ts`). */
  feel: Partial<Drive>;
  /** How it moves on its springs next to a car: more is softer. Less than nothing: it leans into its turns. */
  sway: number;
  /** How far behind it the player's view stands, how high the point it looks past is, and how far to its side (m). */
  view: { back: number; up: number; side?: number };
  /** How far forward a driver's legs go (radians), if not straight out. */
  legs?: number;
}

/** Where something can be put on a roof: how far along it, and how high (m). A parcel van's is in front of its giraffe. */
export const ROOF: Partial<Record<GarageKind, readonly [number, number]>> = {
  delivery: [0.2, 2.3],
};

const voice = (horn: Horn, pitch: number, engine: Engine | null): Voice => ({ horn, pitch, engine });

export const VEHICLES: Record<GarageKind, Vehicle> = {
  bubble: {
    ...{
      name: 'Wind-up car',
      on: 'road',
      voice: voice('hornScooter', 1.25, 'engineScooter'),
      colour: '#59b8a9',
      sway: 1.5,
      view: { back: 5.4, up: 1.6 },
    },
    // Light, and round a corner before you have thought of it; it isn't fast.
    feel: { top: 19, back: 8, pull: 13.5, tight: 3.2, grip: 16, over: 0.16, weight: 0.05 },
  },
  estate: {
    ...{
      name: 'Holiday car',
      on: 'road',
      voice: voice('hornCar', 0.9, 'engineCar'),
      colour: '#5f8f4e',
      sway: 1.7,
      view: { back: 7, up: 2.2 },
    },
    feel: { top: 23, pull: 10, brake: 22, tight: 5, grip: 12, over: 0.26, weight: 0.14 },
  },
  cabrio: {
    ...{
      name: 'Open-top',
      on: 'road',
      voice: voice('hornCar', 1.2, 'engineCar'),
      colour: '#4fa3d8',
      sway: 0.8,
      view: { back: 6, up: 1.6 },
    },
    feel: { top: 28, pull: 15, grip: 17, over: 0.19, weight: 0.07 },
  },
  pickup: {
    ...{
      name: 'Pickup',
      on: 'road',
      voice: voice('hornVan', 0.8, 'engineVan'),
      colour: '#c8553d',
      sway: 1.5,
      view: { back: 7.2, up: 2.2 },
    },
    // The one for the fields.
    feel: { top: 24, offRoad: 18, pull: 12, tight: 5.2, grip: 13, weight: 0.12 },
  },
  taxi: {
    ...{
      name: 'Taxi',
      on: 'road',
      voice: voice('hornTaxi', 1, 'engineTaxi'),
      colour: '#f2b81c',
      sway: 1.2,
      view: { back: 6.6, up: 2 },
    },
    feel: { top: 26, pull: 14, tight: 4.4, grip: 15.5 },
  },
  police: {
    ...{
      name: 'Police car',
      on: 'road',
      voice: voice('hornCar', 1.1, 'engineCar'),
      colour: '#f2f4f7',
      sway: 0.8,
      view: { back: 6.5, up: 1.85 },
    },
    feel: { top: 29, pull: 15.5, brake: 28, grip: 17.5, over: 0.19, weight: 0.07 },
  },
  fire: {
    ...{
      name: 'Fire engine',
      on: 'road',
      voice: voice('hornFire', 1, 'engineFire'),
      colour: '#d0342c',
      sway: 1.4,
      view: { back: 10.4, up: 3.1 },
    },
    feel: {
      top: 22,
      offRoad: 9,
      back: 5,
      pull: 8.5,
      brake: 20,
      tight: 7.4,
      grip: 10.5,
      over: 0.34,
      centre: 0.2,
      weight: 0.17,
    },
  },
  ambulance: {
    ...{
      name: 'Ambulance',
      on: 'road',
      voice: voice('hornFire', 1.25, 'engineVan'),
      colour: '#f4f4f2',
      sway: 1.5,
      view: { back: 8.4, up: 2.7 },
    },
    feel: { top: 26, back: 6, pull: 11.5, brake: 23, tight: 5.8, grip: 12.5, over: 0.26, weight: 0.13 },
  },
  garbage: {
    ...{
      name: 'Dustcart',
      on: 'road',
      voice: voice('hornBus', 0.8, 'engineBus'),
      colour: '#3f8f4f',
      sway: 1.6,
      view: { back: 9.8, up: 3 },
    },
    feel: {
      top: 17,
      offRoad: 8,
      back: 5,
      pull: 7,
      brake: 18,
      tight: 7,
      grip: 9,
      over: 0.38,
      centre: 0.22,
      weight: 0.2,
    },
  },
  plough: {
    ...{
      name: 'Snow plough',
      on: 'road',
      voice: voice('hornBus', 0.9, 'engineBus'),
      colour: '#e8792a',
      sway: 1.3,
      view: { back: 9.8, up: 3 },
    },
    feel: {
      top: 16,
      offRoad: 13,
      back: 5,
      pull: 7.5,
      brake: 18,
      tight: 7,
      grip: 9.5,
      over: 0.38,
      centre: 0.22,
      weight: 0.2,
    },
  },
  delivery: {
    ...{
      name: 'Parcel van',
      on: 'road',
      voice: voice('hornVan', 1, 'engineVan'),
      colour: '#2f8f9d',
      sway: 1.6,
      view: { back: 7.8, up: 2.6 },
    },
    feel: { top: 23, pull: 11, brake: 23, tight: 5.2, grip: 12.5, over: 0.25, weight: 0.12 },
  },
  icecream: {
    ...{
      name: 'Ice cream van',
      on: 'road',
      voice: voice('hornVan', 1.5, 'engineVan'),
      colour: '#f7a8c4',
      sway: 2,
      view: { back: 7.8, up: 2.7 },
    },
    feel: { top: 16, pull: 8, brake: 19, tight: 5.2, grip: 10, over: 0.28, weight: 0.15 },
  },
  scooter: {
    ...{
      name: 'Scooter',
      on: 'road',
      voice: voice('hornScooter', 1, 'engineScooter'),
      colour: '#7ec8a0',
      sway: -6,
      view: { back: 4.6, up: 1.5 },
      legs: 0.86,
    },
    feel: {
      top: 18,
      offRoad: 12,
      back: 3,
      pull: 11,
      brake: 22,
      tight: 2.5,
      grip: 14,
      over: 0.15,
      centre: 0.12,
      weight: 0.05,
    },
  },
  bus: {
    ...{
      name: 'Bus',
      on: 'road',
      voice: voice('hornBus', 1, 'engineBus'),
      colour: '#f2b31b',
      sway: 1.9,
      view: { back: 13, up: 3.4 },
    },
    // Gently, there are people standing.
    feel: {
      top: 19,
      offRoad: 7,
      back: 4,
      pull: 5.6,
      brake: 14,
      coast: 2,
      // (Slow to come round, and yet round every corner that the city's own get round.)
      tight: 5.5,
      grip: 7.6,
      over: 0.42,
      centre: 0.26,
      weight: 0.07,
      scrub: 4,
    },
  },
  // (Seen from inside, over the driver's shoulder: from behind there would be roof, and the wire across the view.)
  tram: {
    ...{
      name: 'Tram',
      on: 'rails',
      voice: voice('hornTram', 1, 'engineTram'),
      colour: '#efe6cf',
      sway: 1,
      view: { back: 0.4, up: 2.85 },
    },
    feel: {},
  },
  tramMiddle: {
    ...{
      name: 'Tram',
      on: 'rails',
      voice: voice('hornTram', 1, 'engineTram'),
      colour: '#efe6cf',
      sway: 1,
      view: { back: 0.4, up: 2.85 },
    },
    feel: {},
  },
  motorboat: {
    ...{
      name: 'Motor boat',
      on: 'water',
      voice: voice('hornBoat', 1, 'engineBoat'),
      colour: '#c9423a',
      sway: 1,
      view: { back: 8.4, up: 2.4 },
    },
    feel: {},
  },
  rowboat: {
    ...{
      name: 'Rowing boat',
      on: 'water',
      voice: voice('hornBoat', 1.5, null),
      colour: '#2b6f8f',
      sway: 1,
      view: { back: 6.4, up: 2 },
    },
    feel: {},
  },
};

export const isGarageKind = (kind: string): kind is GarageKind =>
  (GARAGE_KINDS as readonly string[]).includes(kind);

/** The four everyday ones have voices too. */
export function voiceOf(kind: string): Voice {
  if (isGarageKind(kind)) return VEHICLES[kind].voice;
  if (kind === 'truck') return voice('hornBus', 1.1, 'engineBus');
  return kind === 'van' ? voice('hornVan', 1, 'engineVan') : voice('hornCar', 1, 'engineCar');
}

/** The ones that come when a car is called, one after another: each time a surprise. */
export const CALLED = [
  ...[
    'cabrio',
    'taxi',
    'bubble',
    'icecream',
    'scooter',
    'fire',
    'pickup',
    'police',
    'bus',
    'estate',
    'delivery',
  ],
  ...['garbage', 'ambulance', 'plough'],
] as readonly GarageKind[];
let calls = 0;
/** The next to come, and its colour: the player's own where it is painted at all. */
export function nextCalled(own: string): { kind: GarageKind; colour: string } {
  const kind = CALLED[calls++ % CALLED.length]!;
  return { kind, colour: RECIPES[kind].paint ?? own };
}

// Shapes ---------------------------------------------------------------------------------------------

/** One in parts, as `toys.ts` has a car, and what moves on it. */
export interface VehicleParts extends CarParts {
  tall: number;
  facing: number;
  beacons: Recipe['beacons'] | null;
  moving: { turn: Turn; at: P3; shape: BufferGeometry }[];
}

const parts = new Map<GarageKind, VehicleParts>();
const wholes = new Map<string, Whole>();
let worn = -1;

/** (The bus wears what the sticker book says: another look, another shape.) */
function fresh(): void {
  if (worn === lookVersion()) return;
  worn = lookVersion();
  letGo('bus');
}

/** A vehicle to be driven: body, windows and a wheel apart. */
export function partsFor(kind: GarageKind): VehicleParts {
  fresh();
  let p = parts.get(kind);
  if (!p) {
    const r = RECIPES[kind];
    const [body, glass, wheel] = [new Chunk(), new Chunk(), new Chunk()];
    r.body(body, glass);
    r.glass?.(glass);
    r.wheel(wheel);
    r.riders?.(body);
    p = {
      ...{ body: body.build(), glass: glass.build(), wheel: wheel.build() },
      ...{ axles: r.wheels.axles, track: r.wheels.track, radius: r.wheels.radius },
      ...{ half: r.size.half, wide: r.size.wide, tall: r.size.tall },
      ...{ seat: r.seat, facing: r.facing ?? 0, legs: VEHICLES[kind].legs, beacons: r.beacons ?? null },
      moving: (r.moving ?? []).map((m) => {
        const b = new Chunk();
        m.make(b);
        return { turn: m.turn, at: m.at, shape: b.build() };
      }),
    };
    parts.set(kind, p);
  }
  return p;
}

/** One in a single piece, for many: from close by with somebody aboard and its windows apart, or plain, from afar. */
export interface Whole {
  solid: BufferGeometry;
  glass: BufferGeometry | null;
}
export type Level = 'near' | 'far';

export function wholeOf(kind: GarageKind, level: Level): Whole {
  fresh();
  const key = `${kind}/${level}`;
  let w = wholes.get(key);
  if (!w) {
    const near = level === 'near';
    const r = RECIPES[kind];
    const solid = new Chunk(near, false);
    const glass = new Chunk(near, false);
    r.body(solid, glass);
    r.glass?.(glass);
    if (r.wheels.axles.length) wheels(solid, r.wheels, r.wheel);
    for (const m of r.moving ?? []) solid.turns(m.turn, m.at, () => solid.at(m.at, m.make));
    if (near) {
      solid.turns(TURN.who, r.seat, () => r.driver?.(solid, r.seat));
      r.riders?.(solid);
    } else solid.with(glass);
    w = { solid: solid.build(true), glass: near && glass.triangles ? glass.build() : null };
    wholes.set(key, w);
  }
  return w;
}

export const recipeOf = (kind: GarageKind): Readonly<Recipe> => RECIPES[kind];

function letGo(kind: GarageKind): void {
  const p = parts.get(kind);
  if (p) for (const g of [p.body, p.glass, p.wheel, ...p.moving.map((m) => m.shape)]) g.dispose();
  parts.delete(kind);
  for (const level of ['near', 'far'] as const) {
    const w = wholes.get(`${kind}/${level}`);
    w?.solid.dispose();
    w?.glass?.dispose();
    wholes.delete(`${kind}/${level}`);
  }
}

/** Let go of every shape made: the player has gone back up. */
export function emptyGarage(): void {
  for (const kind of GARAGE_KINDS) letGo(kind);
}

/** Triangles, as drawn: what stands in the budget. */
export function countOf(kind: GarageKind, level: Level): number {
  const w = wholeOf(kind, level);
  return (w.solid.index!.count + (w.glass?.index!.count ?? 0)) / 3;
}
