import { HOME } from './home';

/**
 * What there is to put in the mayor's house (docs/plans/mayors-house.md), and where it may stand: whole numbers, in
 * eighths of a metre, so that every computer agrees. A thing stands square to the walls, on a footprint of its own; its
 * place is the corner of that footprint nearest the room's own corner (towards −x and −z, the street's side).
 */

/** Eighths of a metre in a metre. */
export const HU = 8;

export interface HomeThing {
  /** Its number, by which it is moved and sold: never given out twice in one house. */
  n: number;
  kind: string;
  room: number;
  x: number;
  z: number;
  /** Quarter turns: 0 faces the street, 1 towards −x, 2 into the room, 3 towards +x. */
  turn: number;
}

export interface HomeKind {
  id: string;
  /** As the tray has it. */
  name: string;
  /** The piece of the rooms' furniture it is, and how it is made. */
  p: string;
  o?: Readonly<Record<string, string | number | boolean>>;
  /** Its footprint while it faces the street: across, and front to back. */
  w: number;
  d: number;
  cost: number;
  /** Its triangles, in hundreds and rounded up: what a phone can draw is a room's real limit. */
  tris: number;
  /** It lies on the floor, and other things stand on it. */
  flat?: true;
  /** It belongs with its back to a wall. */
  back?: true;
  /** Nobody can buy one: it was there. */
  old?: true;
}

const kind = (
  id: string,
  name: string,
  p: string,
  [w, d]: readonly [number, number],
  cost: number,
  tris: number,
  more: Partial<HomeKind> = {},
): HomeKind => ({ id, name, p, w, d, cost, tris, ...more });
const BACK = { back: true } as const;

// prettier-ignore
export const HOME_KINDS: readonly HomeKind[] = [
  // What was in it.
  kind('oldbed', 'The old bed', 'in_bed', [9, 16], 0, 7, { ...BACK, old: true, o: { w: 1, quilt: 'oat', pattern: 'plain', head: 'bars' } }),
  kind('oldchair', 'The old chair', 'in_chair', [4, 5], 0, 3, { old: true, o: { seat: 'oat' } }),
  // For every day.
  kind('plant', 'Plant', 'in_plant', [9, 10], 120, 3),
  kind('chair', 'Chair', 'in_chair', [4, 5], 100, 3, { o: { back: 'heart', seat: 'one' } }),
  kind('lamp', 'Lamp', 'in_floor_lamp', [4, 4], 200, 3),
  kind('beanbag', 'Bean bag', 'in_beanbag', [8, 8], 250, 3),
  kind('heartrug', 'Heart rug', 'in_rug', [13, 13], 250, 2, { flat: true, o: { w: 1.6, d: 1.6, kind: 'heart', round: true, a: 'blush', b: 'tomato' } }),
  kind('rug', 'Rug', 'in_rug', [18, 12], 300, 1, { flat: true }),
  kind('rocker', 'Rocking chair', 'in_rocker', [5, 9], 300, 6),
  kind('armchair', 'Armchair', 'in_armchair', [8, 7], 350, 5, { o: { skin: 'one', pillow: 'three' } }),
  kind('table', 'Table, laid', 'in_table', [12, 7], 400, 18, { o: { laid: 'cake' } }),
  kind('bookcase', 'Bookcase', 'in_bookcase', [10, 3], 500, 14, BACK),
  kind('wardrobe', 'Wardrobe', 'in_wardrobe', [10, 5], 700, 8, BACK),
  kind('bunk', 'Bunk bed', 'in_bunk', [15, 9], 700, 11, BACK),
  kind('sofa', 'Sofa', 'in_sofa', [17, 8], 800, 6, { ...BACK, o: { skin: 'two', pillow: 'three' } }),
  kind('bed', 'Big bed', 'in_bed', [13, 16], 900, 5, { ...BACK, o: { quilt: 'one' } }),
  kind('fridge', 'Fridge', 'in_fridge', [6, 7], 900, 14, { ...BACK, o: { who: 'penguin' } }),
  kind('kitchen', 'Kitchen', 'in_counter', [15, 6], 1_100, 24, BACK),
  kind('fire', 'Fireplace', 'in_fireplace', [14, 8], 2_500, 22, BACK),
  // For the fun of it.
  kind('cat', 'Cat', 'in_cat', [4, 4], 300, 7),
  kind('dog', 'Dog', 'in_dog', [3, 5], 400, 7),
  kind('tug', 'Tug of war', 'in_two_tug', [16, 13], 900, 27),
  kind('bubbles', 'Bubble tub', 'in_two_bubbles', [15, 13], 900, 26),
  kind('duck', 'Very large duck', 'in_giant', [6, 9], 1_000, 3, { o: { of: 'ducks', s: 5 } }),
  kind('fish', 'Fish tank', 'in_aquarium', [10, 4], 1_200, 12, BACK),
  kind('telescope', 'Telescope', 'in_telescope', [6, 10], 1_500, 3),
  kind('seal', 'Seal, with pond', 'in_pond', [16, 12], 1_500, 10, { o: { who: 'seal' } }),
  kind('train', 'Toy railway', 'in_toy_train', [13, 13], 1_800, 16),
  kind('arcade', 'Arcade machine', 'in_arcade', [6, 7], 2_000, 7, BACK),
  kind('pinball', 'Pinball', 'in_pinball', [6, 10], 2_200, 10, BACK),
  kind('jukebox', 'Jukebox', 'in_jukebox', [8, 5], 2_500, 11, BACK),
  kind('claw', 'Claw machine', 'in_claw', [8, 8], 3_000, 48, BACK),
  kind('piano', 'Grand piano', 'in_piano', [11, 19], 3_500, 15),
  kind('dance', 'Dance floor', 'in_dance_floor', [26, 21], 4_000, 3, { flat: true }),
  kind('bones', 'Dinosaur', 'in_dinosaur', [25, 9], 8_000, 16),
];
export const HOME_KIND: ReadonlyMap<string, HomeKind> = new Map(HOME_KINDS.map((k) => [k.id, k]));

/** Left, front, right, back: in the room's own eighths, counted from its corner at −x and −z. */
export type HomeRect = readonly [x0: number, z0: number, x1: number, z1: number];

export interface HomeRoom {
  name: string;
  /** Across, and back from the street. */
  w: number;
  d: number;
  /** What must stay clear: the mat inside the door, the shelf, the window with the slide. */
  keep: readonly HomeRect[];
}

export const HOME_ROOMS: readonly HomeRoom[] = [
  { name: 'Front room', w: 56, d: 44, keep: [[34, 0, 46, 10]] },
  // (Its door, and the window the slide goes out of.)
  { name: 'Bedroom', w: 48, d: 40, keep: [[4, 0, 16, 10], [33, 13, 48, 27]] }, // prettier-ignore
];

export const HOME_LIMITS = {
  /** Things in a room, and all their triangles together (hundreds). */
  things: 24,
  tris: 190,
} as const;

/** Is there room in the room for one more of these? */
export function roomFor(things: readonly HomeThing[], room: number, k: HomeKind): boolean {
  const there = things.filter((t) => t.room === room);
  const tris = there.reduce((s, t) => s + (HOME_KIND.get(t.kind)?.tris ?? 0), k.tris);
  return there.length < HOME_LIMITS.things && tris <= HOME_LIMITS.tris;
}
/** What is said when there isn't. */
export const ROOM_FULL = 'The room is full. Something has to go first';
/** What a thing fetches when it is sold, and what it costs to have it put back. */
export const fetches = (k: HomeKind): number => Math.round(k.cost * HOME.sells);
/** What is said of something that was sold too long ago to be put back. */
export const SOLD_ON = 'The shop has sold it on';

/** The ground a thing takes, standing there. */
export function rectOf(k: HomeKind, x: number, z: number, turn: number): HomeRect {
  const [w, d] = turn % 2 ? [k.d, k.w] : [k.w, k.d];
  return [x, z, x + w, z + d];
}
const meet = (a: HomeRect, b: HomeRect): boolean => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

/** Is there room for that there, whatever number `but` takes left out? */
export function fitsThere(
  room: number,
  k: HomeKind,
  at: Pick<HomeThing, 'x' | 'z' | 'turn'>,
  things: readonly HomeThing[],
  but = -1,
): boolean {
  const r = HOME_ROOMS[room];
  if (!r) return false;
  const me = rectOf(k, at.x, at.z, at.turn);
  if (me[0] < 0 || me[1] < 0 || me[2] > r.w || me[3] > r.d) return false;
  // (A rug may lie before the door.)
  if (!k.flat && r.keep.some((q) => meet(me, q))) return false;
  for (const t of things) {
    if (t.n === but || t.room !== room) continue;
    const o = HOME_KIND.get(t.kind);
    if (o && !o.flat === !k.flat && meet(me, rectOf(o, t.x, t.z, t.turn))) return false;
  }
  return true;
}
