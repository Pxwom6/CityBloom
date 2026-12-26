/** What there is of something under the hill (the test API's `getDig()`). */
import type { Game } from '../game';
import type { Dig, DigSpot } from '../sim/systems/dig';
import { buildingYaw } from '../render/buildings';

export interface DigView {
  /** Where the flag stands. */
  spot: DigSpot | null;
  /** The pit, or the hall over it, and which way it is turned on the map (radians about the y axis). */
  pit: { id: number; def: string; x: number; y: number; z: number; yaw: number; dig: Dig } | null;
  /** Its part has come, and the gnomes in it stand here, in the lot's own metres. */
  stood: { x: number; z: number; yaw: number }[] | null;
  /** Bent over a piece with a brush: which, what is said of it, and how many are out. */
  brush: { piece: number; said: string | null; over: boolean; out: number; all: number } | null;
}

export function digView(game: Game): DigView {
  const { spot, pit } = game.dig;
  const army = game.renderer.dig.effects?.army;
  const lens = game.street?.lens as
    (DigView['brush'] & { count: { out: number; all: number } }) | null | undefined;
  return {
    spot: spot && { ...spot },
    pit: pit && {
      id: pit.id,
      def: pit.def,
      x: pit.x,
      y: pit.y,
      z: pit.z,
      yaw: buildingYaw(pit),
      dig: { ...pit.dig! },
    },
    stood: army ? army.shown.map((k) => ({ ...army.stood[k]! })) : null,
    brush: lens ? { piece: lens.piece, said: lens.said, over: lens.over, ...lens.count } : null,
  };
}
