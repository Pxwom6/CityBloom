import type { Door } from '../models/kit/doors';
import type { MakePart } from './parts';
import type { Place, Standing } from './place';
import { clearSpot } from './body';

/**
 * Going indoors (docs/plans/inside.md): where a building's doors are as it stands, the button by one, and the one
 * function that button calls. The rooms are another part's; until they are here nothing is open, and the button stays
 * hidden (`DOORS_OPEN`).
 */
export const DOORS_OPEN = false;

/** `door` counts a building's doors as `doorsAt` lists them. False: not open yet. */
export function goIn(buildingId: number, door: number): boolean {
  void buildingId;
  void door;
  return false;
}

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
  table: Readonly<Record<string, readonly Door[]>>,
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
const STEP = 0.8;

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

/** The button by a door. */
export const doorPart: MakePart = (street) => ({
  offer() {
    if (!DOORS_OPEN || street.car) return null;
    const { x, y, z } = street.self;
    let best: { id: number; door: number; away: number } | null = null;
    for (const b of street.place.buildings) {
      const by = doorBy(street.place.doors(b), x, y, z);
      if (by && by.away < (best?.away ?? Infinity)) best = { id: b.id, ...by };
    }
    if (!best) return null;
    const { id, door, away } = best;
    return {
      ...{ label: 'Go in', away },
      go: () => void (goIn(id, door) || street.say('Not open yet')),
    };
  },
});
