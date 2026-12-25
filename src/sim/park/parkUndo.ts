import { PARK } from '../../data/park';
import type { Curve } from '../geom';
import { outcome, type Edit } from '../history';
import type { Sim } from '../sim';
import { cityThere, parkHere } from '../systems/themePark';
import { civicRect, type Civic } from '../world/civic';
import {
  boxOf,
  gateOf,
  landOf,
  LAND_SIZE,
  parkUnder,
  passageOf,
  squaresOf,
  standing,
  whyNot,
  type ParkLayout,
  type ParkThing,
} from './plan';

const CHANGED = 'the park has changed there since';
const BUILT = 'something else has been built there since';
const THERE = 'the theme park is there now';

/** Which park this is, for as long as it stands: ids are given out again once their maker is undone. */
export const gateSpot = (park: Pick<ParkLayout, 'things'>): string => {
  const { x, z, angle } = gateOf(park)!.at!;
  return `${x},${z},${angle}`;
};

/**
 * Why an undo or a redo can't be, for the theme park's sake (`groundTaken` asks). With one player the newest edit is
 * undone first and none of this comes up; in a shared city a friend may have laid a street over a field given up, set a
 * carousel on the grass that would go, or taken the whole park away and begun another.
 */
export function parkTaken(sim: Sim, edit: Edit, dir: 'undo' | 'redo'): string | null {
  const { park } = sim.state;
  const to = dir === 'undo' ? 'b' : 'a';
  const mine = edit.changes.filter((c) => c.c === 'rides' || c.c === 'parkLand' || c.c === 'parkPaths');
  if (!mine.length) return null;

  const rides = outcome<ParkThing>(park?.things ?? new Map(), edit, dir, 'rides');
  const things = new Map(park?.things);
  for (const [id, t] of rides)
    if (t) things.set(id, t);
    else things.delete(id);
  // (One that goes with its gate, or comes back with it, is `applyEdit`'s to look at.)
  const was = gateOf(park);
  if (was && rides.get(was.id) === null) return null;
  // There is none for this to be about, or it is another one, with its field elsewhere.
  if (park ? gateSpot(park) !== edit.park : !gateOf({ things })) return CHANGED;
  const is = gateOf({ things })!;

  const land = park ? park.land.slice() : new Uint8Array(LAND_SIZE);
  const [come, gone] = [[] as number[], new Set<number>()];
  for (const c of mine) {
    if (c.c !== 'parkLand') continue;
    const on = c[to] ? 1 : 0;
    if (on !== land[c.i!]) {
      if (on) come.push(c.i!);
      else gone.add(c.i!);
    }
    land[c.i!] = on;
  }
  // The field as it would be: nothing of the city on what comes to it, nothing of the park on what goes.
  for (const k of come) if (cityThere(sim, is.at!, k)) return BUILT;
  if (gone.size)
    for (const t of things.values()) {
      const under = t.kind === 'coaster' ? [...passageOf(t).keys()] : squaresOf(boxOf(t));
      if (under.some((k) => gone.has(landOf(k)))) return CHANGED;
    }

  const stays = standing({
    things: new Map([...things].filter(([id]) => !rides.has(id))),
    land,
    paths: land,
  });
  for (const c of mine)
    if (c.c === 'parkPaths' && c[to] && !park?.paths[c.i!] && stays.has(c.i!)) return CHANGED;

  // What comes back, or goes back to where it stood, finds room there.
  const after: ParkLayout = { things, land, paths: park?.paths ?? new Uint8Array(0) };
  const coasters = [...things.values()].filter((t) => t.kind === 'coaster').length;
  for (const t of rides.values()) {
    if (!t || t.kind === 'gate') continue;
    const now = park?.things.get(t.id);
    if (!now && (things.size > PARK.things + 1 || (t.kind === 'coaster' && coasters > PARK.coasters)))
      return CHANGED;
    if (whyNot(after, t, t.id)) return CHANGED;
  }
  return null;
}

/** Why a road or a building can't come back: the theme park is there by now. */
export function parkCovers(
  sim: Sim,
  roads: readonly { curve: Curve; half: number }[],
  comers: readonly Civic[],
): string | null {
  const { park } = sim.state;
  if (!park) return null;
  // (Either may stand right against the fence.)
  for (const c of comers) if (parkUnder(park, civicRect(c, 0.6))) return THERE;
  for (const { curve, half } of roads)
    for (let i = 0; i < curve.xs.length; i++)
      if (parkHere(sim, curve.xs[i]!, curve.zs[i]!, half - 0.5)) return THERE;
  return null;
}
