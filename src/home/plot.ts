/**
 * Where things are on the plot of the mayor's house (docs/plans/mayors-house.md), on the lot's own axes: the street is at
 * −z, and +x is on the left of whoever looks at it from there. The model is made by it (`house.ts`), and whatever moves
 * there (`src/render/home`).
 */

/** The house: its middle, and how high its bedroom floor lies. */
export const HOUSE = { x: -7, z: 1, floor: 3 } as const;
/** The bedroom window that looks on the garden: what the slide starts from. */
export const SLIDE = { x: -2.5, z: 0.5, h: 3.75, out: 7, w: 1.25 } as const;
export const POND = { x: 8.25, z: 0.5, w: 8.5, d: 7.5 } as const;
/** The bell, on a post by the garden path, where a caller comes in from the street. */
export const BELL = { x: -6.9, z: -11.1 } as const;
/** Where ducks wait who have no pond: on the path, before the door. */
export const STEP = { x: HOUSE.x - 1.25, z: HOUSE.z - 3.5 } as const;

/** How far over it goes, sideways for every metre up. The other way each time it has been put straight. */
export const LEAN = 0.085;
export const leanOf = (times: number): number => (times % 2 ? -LEAN : LEAN);

/** A slide from `h` metres up to its end, `out` metres away: how high it is a share `u` of the way out. */
export function chuteY(h: number, u: number, waves = true): number {
  const end = Math.min(0.4, h * 0.3);
  const t = Math.min(1, Math.max(0, (u - 0.07) / 0.78));
  const down = t * t * (3 - 2 * t);
  const wave = waves ? 0.035 * h * Math.sin(4 * Math.PI * t) * Math.sin(Math.PI * t) : 0;
  return end + (h - end) * (1 - down) + wave;
}

/** A lot as it stands in the city: its middle, how high, and how it is turned about the y axis. */
export interface Lot {
  x: number;
  y: number;
  z: number;
  yaw: number;
}
/** From the lot's own metres to the city's, and back. */
export const onMap = (at: Lot, u: number, v: number): { x: number; z: number } => {
  const [c, s] = [Math.cos(at.yaw), Math.sin(at.yaw)];
  return { x: at.x + u * c + v * s, z: at.z - u * s + v * c };
};
export const onLot = (at: Lot, x: number, z: number): { x: number; z: number } => {
  const [c, s] = [Math.cos(at.yaw), Math.sin(at.yaw)];
  const [dx, dz] = [x - at.x, z - at.z];
  return { x: dx * c - dz * s, z: dx * s + dz * c };
};

/** On the pavement by the bell, where whoever has heard it comes out: they look at the house. */
export function gateOf(lot: Lot): { x: number; z: number; facing: number } {
  const at = onMap(lot, BELL.x - 0.5, BELL.z - 2);
  const to = onMap(lot, BELL.x - 0.5, BELL.z);
  return { ...at, facing: Math.atan2(to.z - at.z, to.x - at.x) };
}

/** The water's middle, how far it goes each way for whoever swims on it, and how high it stands. */
export const WATER = { x: POND.x, z: POND.z, rx: POND.w / 2 - 0.95, rz: POND.d / 2 - 0.95, y: 0.2 } as const;
