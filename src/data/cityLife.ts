/**
 * City Life's features and whether each is ready for players (docs/plans/city-life.md). This is the one
 * list the interface reads: a feature that isn't ready has no button, tab, tool, map or building on
 * screen, and nothing says it is coming. An agent turns its own line on when its part is done
 * (docs/plans/city-life-parts.md) and changes no other line.
 *
 * A constant of the build, never a setting and never in a save: every player of a build has the same.
 * The sim takes City Life's commands whatever the flags say; what a flag hides is the way to send them,
 * and what a player would build or found with (`WATER_DEFS` in `civic.ts`, `MAP_PRESETS`).
 */
export type LifeFeature = 'people' | 'paper' | 'festivals' | 'water' | 'stickers' | 'lands';

export const CITY_LIFE: Readonly<Record<LifeFeature, boolean>> = {
  /** 1. Residents with names: the People panel, names in the inspector. */
  people: false,
  /** 2. The town newspaper: the newsstand, the notice on screen. */
  paper: false,
  /** 3. Festivals and match days: the City panel's Festivals tab. */
  festivals: false,
  /** 4. Life on the water: ferry piers, marina, fishing pier and the beach brush. */
  water: false,
  /** 5. The sticker book, and the looks its stickers unlock. */
  stickers: false,
  /** 6. Islands and Desert in the map picker, and the arid climate. */
  lands: false,
};

export const LIFE_FEATURES = Object.keys(CITY_LIFE) as LifeFeature[];

export function lifeReady(f: LifeFeature): boolean {
  return CITY_LIFE[f];
}
