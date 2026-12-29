import { BState } from '../sim/world/buildings';
import type { Game } from '../game';
import { noEntry } from './entry';

/**
 * The way down into the street from the city's screen (docs/plans/first-steps.md): when it is offered, and where a
 * player who only says "down" comes out. (The street itself is `src/street`, fetched when somebody first goes.)
 */

/**
 * Somebody lives here, so there is a street to walk along. Nobody walks out of a match or a visit by this, or in a
 * city founded without it.
 */
export function mayWalk(g: Game): boolean {
  return (
    g.walks &&
    g.mode === 'play' &&
    !g.readOnly &&
    !g.street &&
    !(g.match.active && !g.match.kept) &&
    g.world.stats.population > 0
  );
}

/**
 * May "Step inside" be switched for the open city, and whose is it? A room's host chooses for everybody in it. Null
 * where there is nothing to switch: somebody else's city on a visit, a map, a match, a challenge while it is played.
 */
export function walkSwitch(g: Game): 'mine' | 'hosts' | null {
  const { options, stats } = g.world;
  if (g.mode !== 'play' || g.readOnly || g.viewing || options.editor) return null;
  if (g.match.active && !g.match.kept) return null;
  if (g.challengeDef && stats.scenario?.status === 'playing') return null;
  return g.net && !g.net.session.isHost ? 'hosts' : 'mine';
}

/** Under attack, or about to be: the map's corners belong to that. */
export function underFire(g: Game): boolean {
  const war = g.world.stats.war;
  return !!war && (!!war.incoming || !!war.battle || !!war.atom?.inbound);
}

/**
 * Nothing in hand, open or asked: a finger moves the map, so its corner is free for the button. A row of choices left
 * open is no tool in hand: by touch each thing built is put down and its row stays, so for as long as somebody built
 * there was no such button, and the card that says "Tap Walk" came just then.
 */
export function walkButton(g: Game): boolean {
  return (
    mayWalk(g) &&
    g.canGoDown &&
    g.tools.activeId === 'select' &&
    !g.panel &&
    !g.selected &&
    !g.popup &&
    !g.question &&
    !g.overlay.active &&
    !underFire(g)
  );
}

/** The phone's layout is on (`isPhone` in game.ts, for what is read without the game). */
export const onPhone = (): boolean =>
  typeof document !== 'undefined' && document.getElementById('ui')?.dataset.phone !== undefined;

/** What to press to go down: a phone has a button of its own on the map, any other screen the toolbar's. */
export const walkTarget = (): string => (onPhone() ? 'walk-down' : 'tool-walk');

/** With houses this near the middle of the view, the middle it is (m). */
const NEAR = 70;

/** The middle of the view, or where that is out in the fields, by the nearest front door. */
export function spotDown(g: Game): { x: number; z: number } {
  const { x, z } = g.renderer.controller.goal;
  let best = { x, z };
  let far = Infinity;
  for (const b of g.world.buildings.values()) {
    if (b.state !== BState.Active) continue;
    const d = Math.hypot(b.x - x, b.z - z);
    if (d < far) [best, far] = [{ x: b.x, z: b.z }, d];
  }
  return far < NEAR ? { x, z } : best;
}

/** Friends out there this near what the player is looking at are who they mean to be with (m). */
const WITH = 400;

/**
 * Down, there and then, wherever the player is looking; or beside a friend who is on foot down there already: the second
 * to come down came out by the middle of their own view, and the two stood 170 m apart. (`meet`: it was said that they
 * would meet, so it is beside them wherever in the city they are.)
 */
export async function walkDown(g: Game, meet = false): Promise<boolean> {
  const at = spotDown(g);
  const mate = g.mates.here?.near(at, meet ? Infinity : WITH) ?? null;
  if (mate === null) return g.goDown(at);
  await g.mates.here!.goTo(mate);
  return !!g.street;
}

/** The building to show somebody who only says "inside": a shop near by, or whatever is nearest that lets people in. */
export function doorNear(g: Game): { building: number } | null {
  const { x, z } = g.renderer.controller.goal;
  let best: number | null = null;
  let far = Infinity;
  for (const b of g.world.buildings.values()) {
    if (b.state !== BState.Active || noEntry(g, { building: b.id })) continue;
    // (A shop three streets off is more to look at than the house next door.)
    const d = Math.hypot(b.x - x, b.z - z) - (b.def.startsWith('C') ? 200 : 0);
    if (d < far) [best, far] = [b.id, d];
  }
  return best === null ? null : { building: best };
}
