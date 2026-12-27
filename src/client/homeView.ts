/** What there is of the mayor's house (the test API's `getHome()`). */
import type { Game } from '../game';
import { buildingYaw } from '../render/buildings';
import type { CivicData } from '../sim/protocol';

export interface HomeView {
  /** The town's present is told of, and nobody has chosen where. */
  offered: boolean;
  /** Who is at the door. */
  caller: { by: number; name: string; duck: boolean } | null;
  house: {
    id: number;
    x: number;
    y: number;
    z: number;
    yaw: number;
    home: NonNullable<CivicData['home']>;
  } | null;
  /** What is drawn about it: ducks, those with a hat on, somebody on the slide, drops of water. Null: its part isn't here. */
  shown: { ducks: number; hats: number; rider: boolean; riders: number; drops: number } | null;
}

export function homeView(game: Game): HomeView {
  const { offered, caller, house: c } = game.home;
  return {
    offered,
    caller: caller && { by: caller.by, name: caller.name, duck: caller.duck },
    house: c && { id: c.id, x: c.x, y: c.y, z: c.z, yaw: buildingYaw(c), home: structuredClone(c.home!) },
    shown: game.renderer.home.effects?.state ?? null,
  };
}
