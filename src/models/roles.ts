/**
 * The part of the model spec that the conversion needs: the material roles, and the part names the game gives
 * meaning to. Apart from `spec.ts`, which knows the game's own data, so that the worker that builds the kit's
 * designs (src/client/kitWorker.ts) stays small.
 */

/** Material roles, in the order the converter numbers them. */
export const ROLES = [
  'wall',
  'wall_alt',
  'trim',
  'roof',
  'glass',
  'shop_glass',
  'frame',
  'door',
  'awning',
  'sign',
  'metal',
  'wood',
  'accent',
  'grass',
  'paving',
  'asphalt',
  'water',
  'hedge',
  // War buildings only (PROMPTS-WAR.md: the atom silo's searchlights): lamps that glow at night.
  // Last, so every other role keeps its number in the models file.
  'light',
] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_INDEX = new Map<string, number>(ROLES.map((r, i) => [r, i]));

/** Roles the game repaints for each copy from its palettes. */
export const REPAINTED: readonly Role[] = ['wall', 'wall_alt', 'roof', 'awning', 'sign'];
/** Roles that lie flat on the ground of a site. */
export const GROUND_ROLES: readonly Role[] = ['grass', 'paving', 'asphalt', 'water'];
/**
 * The lowest a model's own ground (lawns, paving) may lie, in metres: just above the lot base the
 * game draws under every building (4 cm up). Ground laid lower would flicker against the base or
 * hide under it, so the conversion lifts it (all of it alike, so a path stays on its lawn).
 */
export const GROUND_FLOOR = 0.05;

/** Parts the game swaps or drives itself. */
export const PART = {
  treeSpot: 'tree_spot',
  smokeStack: 'smoke_stack',
  window: 'window',
  windowGlass: 'window_glass',
  windowBand: 'window_band',
  mound: 'mound',
} as const;
