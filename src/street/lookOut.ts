import type { NearBuilding } from './cityPlace';
import { clearSpot } from './body';
import { doorstep, type StreetDoor } from './doors';
import { meet } from './jobs/hose';
import type { Place } from './place';
import type { Followed, Shoulder } from './shoulder';
import { WALK, Walker } from './walker';

/**
 * Out of a door (docs/plans/two-in-a-car.md, "The deep porch"): where they are set down, and where the camera stands to
 * begin with. It is as a rule over their shoulder; with the wall at its back, or a porch's beams right before it, it
 * looks along the house instead, and out from under the deepest porches they are brought another step or two.
 */

/** How far round from straight ahead the camera may look (radians), the ones it likes best first, and how much room it wants (m). */
const TURNS = [0, 0.5, -0.5, 0.85, -0.85, 1.15, -1.15, 1.45, -1.45];
const ROOM = 2.5;
/** So many steps further out than the door's own they may be brought (m). */
const FURTHER = [0, 1, 2, 3];
/** Or, where a summer house stands before a back door, beside it: this far out, and so far along the wall (m). */
const BESIDE = { out: 0.75, along: [1.3, -1.3, 2.4, -2.4], bad: 0.3 };
/** The picture is looked at by so many rays across and up, and what is nearer than this fills it (m). */
const RAYS = { across: 7, up: 4, near: 2, wide: 0.95, high: 0.44 };
/** With no more of it so filled than this, it will do. */
const WILL_DO = 0.12;
/** How near the door a wall must be to be in the way of anything here (m). */
const ABOUT = 7.5;

/** Everything drawn of the buildings round a door: x, y, z of three corners each. */
function wallsBy(buildings: readonly NearBuilding[], d: StreetDoor): number[] {
  const tris: number[] = [];
  for (const { standing: s, model } of buildings) {
    if (!s.reaches(d.x, d.z, ABOUT)) continue;
    const { pos } = model;
    const q = s.into(d.x, d.z);
    const y = d.y - s.at.y;
    for (let k = 0; k + 8 < pos.length; k += 9) {
      const past = (i: 0 | 1 | 2, at: number, below: number, over: number): boolean => {
        const [a, b, c] = [pos[k + i]!, pos[k + 3 + i]!, pos[k + 6 + i]!];
        return Math.max(a, b, c) < at - below || Math.min(a, b, c) > at + over;
      };
      // (A knob or a flower fills no picture.)
      const long = (i: 0 | 1 | 2) =>
        Math.max(pos[k + i]!, pos[k + 3 + i]!, pos[k + 6 + i]!) -
        Math.min(pos[k + i]!, pos[k + 3 + i]!, pos[k + 6 + i]!);
      if (long(0) < 0.25 && long(1) < 0.25 && long(2) < 0.25) continue;
      if (past(0, q.x, ABOUT, ABOUT) || past(2, q.z, ABOUT, ABOUT) || past(1, y, 1, 5)) continue;
      for (let i = 0; i < 9; i += 3) {
        const p = s.out(pos[k + i]!, pos[k + i + 2]!);
        tris.push(p.x, pos[k + i + 1]! + s.at.y, p.z);
      }
    }
  }
  return tris;
}

/** How much of what the camera sees is a wall or a beam right before it (0 to 1), and one more if they are behind it. */
function filled(walls: readonly number[], view: Shoulder, who: Followed): number {
  const { look, tip } = view;
  const [c, s, ct, st] = [Math.cos(look), Math.sin(look), Math.cos(tip), Math.sin(tip)];
  let n = 0;
  for (let i = 0; i < RAYS.across; i++)
    for (let j = 0; j < RAYS.up; j++) {
      const u = ((i + 0.5) / RAYS.across - 0.5) * 2 * RAYS.wide;
      const v = ((j + 0.5) / RAYS.up - 0.5) * 2 * RAYS.high;
      const flat = ct - st * v;
      const d = { x: c * flat - s * u, y: st + ct * v, z: s * flat + c * u };
      const long = Math.hypot(d.x, d.y, d.z);
      if (meet(walls, view, { x: d.x / long, y: d.y / long, z: d.z / long }, RAYS.near)) n++;
    }
  const to = { x: who.x - view.x, y: who.y + 1.5 - view.y, z: who.z - view.z };
  const far = Math.hypot(to.x, to.y, to.z);
  const hides = meet(walls, view, { x: to.x / far, y: to.y / far, z: to.z / far }, far - 0.3);
  return n / (RAYS.across * RAYS.up) + (hides ? 1 : 0);
}

/** The camera at its best there, and how good that is (0: nothing in its way at all). */
function best(view: Shoulder, place: Place, who: Followed, walls: readonly number[]): number {
  let [turned, least] = [0, Infinity];
  for (const turn of TURNS) {
    view.set({ ...who, heading: who.heading + turn }, false);
    view.follow(place, who, 0);
    // (Close behind them it sees little else than their hat.)
    const bad = filled(walls, view, who) + Math.max(0, 1 - view.distance / ROOM);
    if (bad < least - 0.02) [turned, least] = [turn, bad];
    if (least <= WILL_DO) break;
  }
  view.set({ ...who, heading: who.heading + turned }, false);
  return least;
}

/** Can they walk so far straight on from there? Where that is; null: something is in the way. */
function onFrom(place: Place, at: Followed, far: number): Followed | null {
  const w = new Walker();
  if (!w.put(place, at.x, at.z, at.y + 0.5, at.heading)) return null;
  const [x, z] = [Math.cos(at.heading), Math.sin(at.heading)];
  for (let t = 0; t < (far / WALK.run) * 1.6 + 0.4; t += 1 / 20) {
    if (Math.hypot(w.x - at.x, w.z - at.z) >= far)
      return { x: w.x, y: w.y, z: w.z, heading: at.heading, speed: 0 };
    w.step(place, { x, z, jump: false }, 1 / 20);
  }
  return null;
}

/** Where somebody who comes out of `door` stands, and the camera (`view`) with them. Null: there is nowhere. */
export function lookOut(
  view: Shoulder,
  place: Place & { still: Place; buildings: readonly NearBuilding[] },
  door: StreetDoor,
): Followed | null {
  const step = doorstep(place, door, WALK.r);
  if (!step) return null;
  const walls = wallsBy(place.buildings, door);
  const first = { ...step, speed: 0 };
  let [spot, least] = [first, Infinity];
  for (const further of FURTHER) {
    const at = further ? onFrom(place, first, further) : first;
    if (!at) break;
    const bad = best(view, place.still, at, walls);
    if (bad < least - 0.05) [spot, least] = [at, bad];
    if (least <= WILL_DO) return spot;
  }
  if (least > BESIDE.bad)
    for (const along of BESIDE.along) {
      const [c, s] = [Math.cos(door.out), Math.sin(door.out)];
      const [x, z] = [door.x + c * BESIDE.out - s * along, door.z + s * BESIDE.out + c * along];
      const by = clearSpot(place, x, z, door.y + 0.9, WALK.r, 0);
      if (!by || Math.abs(by.y - door.y) > 0.7) continue;
      const at = { ...by, heading: door.out, speed: 0 };
      const bad = best(view, place.still, at, walls);
      if (bad < least - 0.05) [spot, least] = [at, bad];
    }
  best(view, place.still, spot, walls);
  return spot;
}
