import { bounds, type Recipe } from '../models/kit/recipe';
import type { KitPart } from '../models/kit/piece';

/**
 * What a building made of pieces is called where nobody may be told what its maker calls it: a friend's, in a shared
 * city or a visit. Its maker's own words never leave their device; these are the game's, from what it is made of
 * ("Shop with a giant duck").
 */

/** What makes a building one kind or another, the plainest first. */
const KINDS: readonly [name: string, ...pieces: string[]][] = [
  ['Windmill', 'mill_cap', 'sails'],
  ['Lighthouse', 'lantern'],
  ['Castle', 'battlements'],
  ['Cinema', 'film_canopy'],
  ['Barn', 'barn_door'],
  ['Factory', 'saw_roof', 'smoke_stack', 'dock', 'roll_door', 'fac_shed_roof'],
  ['Shop', 'shopfront', 'top_light_front', 'arched_shop', 'awning', 'wares', 'produce'],
  ['Hall', 'pillars', 'civ_belfry', 'dome', 'hs_grand_window'],
];
const WALLS = ['block', 'turret', 'taper_tower', 'tow_floors', 'off_floors', 'flat_archway'];

/** Something nobody would forget to mention. `emblem` and the lit signs are what their shape says. */
const THINGS: Readonly<Record<string, string>> = {
  civ_duck: 'a giant duck',
  'emblem:fruit': 'a giant apple',
  'emblem:gear': 'a giant cog',
  work_giant_kettle: 'a giant kettle',
  giant_cup: 'a giant cup',
  dropped_cone: 'a dropped ice cream',
  fac_space_rocket: 'a space rocket',
  fac_robot_head: 'a robot head',
  fac_giant_teddy: 'a giant teddy',
  work_giant_strawberry: 'a giant strawberry',
  work_giant_pumpkin: 'a giant pumpkin',
  'off_roof_sign:star': 'a lit star',
  'off_roof_sign:heart': 'a lit heart',
  giant_loaf: 'a giant loaf',
  fac_giant_pencil: 'a giant pencil',
  work_bee: 'a giant bee',
  tow_planet: 'a planet',
  fac_airship: 'an airship',
  sails: 'windmill sails',
  mill_cap: 'windmill sails',
  off_crown: 'a crown',
  giant_record: 'a giant record',
  giant_gem: 'a giant jewel',
  eared_front: 'bear’s ears',
  gift_ribbon: 'a ribbon and bow',
  fac_giant_umbrella: 'a giant umbrella',
  fac_giant_bulb: 'a giant light bulb',
  fac_headphones: 'giant headphones',
  civ_boat: 'a swan boat',
  civ_slide: 'a slide',
  fac_steam_engine: 'a steam engine',
  work_candle: 'a giant candle',
  off_great_wheel: 'a great wheel',
  civ_fountain: 'a fountain',
  civ_maze: 'a hedge maze',
  civ_pond: 'a pond',
  glasshouse: 'a greenhouse',
  clock: 'a clock',
};

/** The words for a piece as it is set, if it is one of those things. */
export const thingWords = (p: string, o?: Record<string, unknown>): string | undefined =>
  THINGS[p] ?? THINGS[`${p}:${String(o?.shape)}`];

/** `parts`: the building made, for how tall it is. */
export function plainName(r: Recipe, parts: readonly KitPart[]): string {
  const has = new Set(r.pieces.map((u) => u.p));
  let top = 0;
  for (const p of parts) if (p.name !== 'tree_spot') top = Math.max(top, bounds(p.tris).y1);
  const walls = WALLS.some((p) => has.has(p));
  let kind = KINDS.find(([, ...of]) => of.some((p) => has.has(p)))?.[0];
  const tall = walls && top > Math.max(14, Math.min(r.w, r.d) * 1.4);
  if (tall && (!kind || kind === 'Shop' || kind === 'Hall')) kind = 'Tower';
  if (!kind) {
    if (!walls) kind = top < 4 ? 'Garden' : 'Building';
    else kind = [...has].some((p) => /roof/.test(p)) ? 'House' : 'Building';
  }
  const things = r.pieces
    .map((u) => thingWords(u.p, u.o))
    .filter((w): w is string => !!w && !(kind === 'Windmill' && w === THINGS.sails));
  // (The most surprising of them, by the list's own order.)
  const first = Object.values(THINGS).find((w) => things.includes(w));
  return first ? `${kind} with ${first}` : kind;
}
