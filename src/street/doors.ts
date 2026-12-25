import { noDoor, type Door } from '../client/entry';
import type { Door as Way } from '../models/kit/doors';
import { INSIDE } from '../ui/parts';
import type { NearBuilding } from './cityPlace';
import type { MakePart } from './parts';
import type { Place, Standing } from './place';
import { clearSpot } from './body';

/**
 * Going indoors (docs/plans/inside.md): where a building's doors are as it stands, the button by one, and the few steps
 * through it and out again. The room behind it is another part's (`Game.goInside`).
 */

/** The way a design stands on a lot: each copy of it, how far along and whether it is mirrored. */
export interface Stood {
  design: string;
  /** How deep the design is (m). */
  deep: number;
  at: readonly { x: number; z: number; mirror: boolean }[];
}

/** A door in the city: the middle of its sill, the way out of it, and how wide it is. */
export interface StreetDoor {
  x: number;
  y: number;
  z: number;
  out: number;
  wide: number;
}

/**
 * The doors of a building as it stands. Without one of its own (a park, a generated house) it is gone in at by the
 * middle of its front.
 */
export function doorsAt(
  table: Readonly<Record<string, readonly Way[]>>,
  stood: Stood | null,
  standing: Standing,
): StreetDoor[] {
  const { at, solid } = standing;
  const put = (x: number, y: number, z: number, out: number, wide: number): StreetDoor => {
    const p = standing.out(x, z);
    const q = standing.out(x + Math.cos(out), z + Math.sin(out));
    return { x: p.x, z: p.z, y: at.y + y, out: Math.atan2(q.z - p.z, q.x - p.x), wide };
  };
  const list = (stood?.at ?? []).flatMap((c) => {
    const own = table[stood!.design];
    if (!own?.length) return [put(c.x, 0, c.z - stood!.deep / 2, -Math.PI / 2, 1.2)];
    return own.map(([x, y, z, out, wide]) =>
      put(c.x + (c.mirror ? -x : x), y, c.z + z, c.mirror ? Math.PI - out : out, wide),
    );
  });
  return list.length ? list : [put((solid.x0 + solid.x1) / 2, 0, solid.z0, -Math.PI / 2, 1.2)];
}

/** How near its sill one must be to be asked in (m), and how far outside it somebody who comes out is put. */
const NEAR = 1.9;
const STEP = 1.4;

/** Where somebody who comes out of a door stands: on its step, or the nearest place to it, facing away from it. */
export function doorstep(
  place: Place,
  d: StreetDoor,
  r: number,
): { x: number; y: number; z: number; heading: number } | null {
  const at = clearSpot(
    place,
    d.x + Math.cos(d.out) * (STEP + r),
    d.z + Math.sin(d.out) * (STEP + r),
    d.y + 0.9,
    r,
    3,
  );
  return at && { ...at, heading: d.out };
}

/** The door somebody at (x, y, z) stands at, of a building's: within reach and on its outer side. */
export function doorBy(doors: readonly StreetDoor[], x: number, y: number, z: number) {
  let best: { door: number; away: number } | null = null;
  doors.forEach((d, door) => {
    const away = Math.hypot(x - d.x, z - d.z) - Math.max(0, d.wide / 2 - 0.5);
    const outside = (x - d.x) * Math.cos(d.out) + (z - d.z) * Math.sin(d.out);
    if (away < (best?.away ?? NEAR) && outside > -0.2 && Math.abs(y - d.y) < 1.3) best = { door, away };
  });
  return best as { door: number; away: number } | null;
}

/** How far below its sill the foot of a lot's wall may be, and how near that foot one stands to be asked in (m). */
const UP = { least: 0.45, most: 6, foot: 1.2, beside: 1.3 };

/**
 * The door above somebody who stands on the pavement before it: a lot on a slope is held up by a wall, one to four
 * metres high, with no steps in it. In a town in the hills every other front door is up there, and none of them would
 * ever answer. They hop up on their way in (`Led`).
 */
export function doorUp(doors: readonly StreetDoor[], lot: Standing, x: number, y: number, z: number) {
  let best: { door: number; away: number } | null = null;
  doors.forEach((d, door) => {
    const up = d.y - y;
    if (up < UP.least || up > UP.most) return;
    const [c, s] = [Math.cos(d.out), Math.sin(d.out)];
    const beside = Math.abs((z - d.z) * c - (x - d.x) * s);
    if (beside > d.wide / 2 + UP.beside) return;
    // How far out of the door the lot ends: there is its wall.
    const p = lot.into(d.x, d.z);
    const q = lot.into(d.x + c, d.z + s);
    const { x0, x1, z0, z1 } = lot.solid;
    const till = (at: number, way: number, a: number, b: number) =>
      Math.abs(way) < 1e-3 ? Infinity : ((way > 0 ? b : a) - at) / way;
    const edge = Math.max(0, Math.min(till(p.x, q.x - p.x, x0, x1), till(p.z, q.z - p.z, z0, z1)));
    const off = (x - d.x) * c + (z - d.z) * s - edge;
    if (off < -0.6 || off > UP.foot) return;
    // (A door they can walk to, or somebody to pick up, comes before it.)
    const away = 1 + Math.max(0, off) + beside / 2;
    if (away < (best?.away ?? Infinity)) best = { door, away };
  });
  return best as { door: number; away: number } | null;
}

/** The button by a door: what is behind it, or a knock where nobody can go in just now. */
export const doorPart: MakePart = (street) => ({
  offer() {
    if (street.car) return null;
    const { x, y, z } = street.self;
    let best: { b: NearBuilding; door: number; away: number } | null = null;
    for (const b of street.place.buildings) {
      const doors = street.place.doors(b);
      const by = doorBy(doors, x, y, z) ?? doorUp(doors, b.standing, x, y, z);
      if (by && by.away < (best?.away ?? Infinity) && !noDoor(street.game, doorOf(b))) best = { b, ...by };
    }
    if (!best) return null;
    const { b, door, away } = best;
    // (The rooms' part of the game, and the room behind this door, are fetched while they stand there: it opens the
    // sooner.)
    if (INSIDE.here) INSIDE.here.expectRoom(street.designOf(b) ?? '');
    else void INSIDE.load();
    // (A friend behind it is worth more than its name.)
    const note = street.game.mates.here?.hereWords(b.kind, b.id) ?? street.nameOf(b);
    return {
      ...{ label: street.shut(b) ? 'Knock' : 'Go in', note, away },
      go: () => street.enter(b, door),
    };
  },
});

/** The building, as the rooms know a door. */
export const doorOf = (b: Pick<NearBuilding, 'kind' | 'id'>): Door =>
  b.kind === 'building' ? { building: b.id } : { civic: b.id };
