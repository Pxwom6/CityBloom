import type { Setting } from '../models/kit/recipe';

/**
 * The pieces the builder's tray offers, by shelf, the most useful first: a hundred and more out of the whole kit,
 * each with a plain name, the settings it comes with and where it goes when it is tapped (`fit`). Every other piece
 * of the kit still works in a building that has it (a game building opened to be changed): it only has no tile.
 */

/** Where a tapped piece goes by itself (`place.ts`). */
export type Fit =
  /** Walls to live in: in the middle of the plot, on top of the last, or beside what is there. */
  | 'body'
  /** A round or narrow tower: the middle, or the corner of what is there. */
  | 'tower'
  /** Runs round a body, as wide and as deep as it is: at its foot, between storeys, under its roof. */
  | 'ring'
  /** Lies over a body, its size: a roof. */
  | 'cap'
  /** The same over a round one. */
  | 'roundcap'
  /** Round the edge of the topmost flat roof. */
  | 'deck'
  /** In a wall's bays, storey by storey: a window. */
  | 'bay'
  /** At the foot of a wall: a door. */
  | 'foot'
  /** Along the foot of the front, as wide as the wall. */
  | 'front'
  /** Over an opening, as wide as it is: an awning. */
  | 'over'
  /** Higher than those: a sign board. */
  | 'board'
  /** High in the middle of a wall: a clock. */
  | 'high'
  /** Right across a wall's top edge. */
  | 'span'
  /** All over a wall. */
  | 'sheet'
  /** At a window: its shutters, its flowers. */
  | 'sill'
  | 'shutter'
  /** From an upper storey: a balcony. */
  | 'storey'
  /** At the front door, on the ground against the wall. */
  | 'step'
  /** Up a wall, from its foot to its top. */
  | 'pier'
  /** On a roof's slope. */
  | 'slope'
  /** A small thing on a flat roof. */
  | 'roof'
  /** In the middle of the very top. */
  | 'crown'
  /** On the grass. */
  | 'garden'
  /** Out in front of the shop window. */
  | 'pavement'
  /** From the door to the road. */
  | 'path';

export const SHELVES = [
  { id: 'walls', name: 'Walls' },
  { id: 'windows', name: 'Windows' },
  { id: 'doors', name: 'Doors' },
  { id: 'shops', name: 'Shopfronts' },
  { id: 'roofs', name: 'Roofs' },
  { id: 'top', name: 'On top' },
  { id: 'balconies', name: 'Balconies' },
  { id: 'garden', name: 'Garden' },
  { id: 'fun', name: 'Fun' },
] as const;
export type ShelfId = (typeof SHELVES)[number]['id'];

export interface Tile {
  /** Its own name in the code (a piece may be on the tray twice, set differently). */
  id: string;
  shelf: ShelfId;
  /** What it is called. */
  name: string;
  /** The kit's piece. */
  p: string;
  fit: Fit;
  o?: Record<string, Setting>;
}

type Row = [id: string, name: string, p: string, fit: Fit, o?: Record<string, Setting>];

const shelf = (id: ShelfId, rows: Row[]): Tile[] =>
  rows.map(([tile, name, p, fit, o]) => ({ id: tile, shelf: id, name, p, fit, ...(o ? { o } : {}) }));

export const TILES: readonly Tile[] = [
  ...shelf('walls', [
    ['block', 'Wall block', 'block', 'body', { w: 6, d: 6, h: 3 }],
    ['block-round', 'Round corners', 'block', 'body', { w: 6, d: 6, h: 3, corner: 'round', r: 1.5 }],
    ['block-cut', 'Cut corners', 'block', 'body', { w: 6, d: 6, h: 3, corner: 'cut', r: 1.5 }],
    ['turret', 'Round tower', 'turret', 'tower', { r: 1.75, h: 6, sides: 12 }],
    ['taper', 'Narrowing tower', 'taper_tower', 'tower', { r: 2.25, h: 7, stripes: 5, sides: 12 }],
    ['floors', 'Tower with windows', 'tow_floors', 'body', { w: 8, d: 8, floors: 6 }],
    ['office', 'Glass office', 'off_floors', 'body', { w: 8, d: 8, h: 21, rows: 6 }],
    ['archway', 'Way through', 'flat_archway', 'body', { w: 7, d: 5, h: 5, aw: 3, ah: 3.75 }],
    ['band', 'Band', 'band', 'ring', { style: 'line', h: 0.3 }],
    ['plinth', 'Stone foot', 'band', 'ring', { style: 'plinth', h: 0.5, out: 0.1, skin: 'accent' }],
    ['cornice', 'Cornice', 'band', 'ring', { style: 'crown', h: 0.5, out: 0.35 }],
    ['pier', 'Pier', 'pier', 'pier', { w: 0.5, out: 0.2, top: 'flat', skin: 'trim' }],
    ['column', 'Column', 'column', 'step', { r: 0.25, h: 3 }],
    ['pillars', 'Row of pillars', 'pillars', 'step', { w: 5, n: 4, h: 2.75 }],
    ['arcade', 'Arches', 'arcade', 'step', { w: 6, n: 3, h: 3, out: 1.25 }],
    ['timbers', 'Timber beams', 'timbers', 'sheet', {}],
    ['stripes', 'Painted stripes', 'flat_stripes', 'sheet', { n: 5 }],
    ['panel', 'Wall panel', 'panel', 'bay', { w: 1.5, h: 1 }],
    ['icing', 'Icing', 'icing', 'span', { drop: 0.75, out: 0.35 }],
    ['ivy', 'Climbing plant', 'flat_ivy', 'pier', { w: 1.75, blooms: 'sign' }],
  ]),
  ...shelf('windows', [
    ['window', 'Window', 'window', 'bay', { w: 1.25, h: 1.5 }],
    [
      'window-cross',
      'Cottage window',
      'window',
      'bay',
      { w: 1.25, h: 1.25, bars: 'cross', frame: 'moulded' },
    ],
    ['window-arch', 'Arched window', 'window', 'bay', { w: 1.25, h: 1.75, top: 'round' }],
    ['window-shutters', 'With shutters', 'window', 'bay', { w: 1.25, h: 1.5, bars: 'cross', shutters: true }],
    ['window-tall', 'Tall window', 'window', 'bay', { w: 1.25, h: 2.25, bars: 'rail', sill: true }],
    ['round', 'Round window', 'round_window', 'high', { r: 0.75 }],
    ['ribbon', 'Long window', 'ribbon', 'bay', { w: 4, h: 1.5, runs: 3 }],
    ['bay', 'Bay window', 'bay', 'step', { w: 2.5, h: 2.75 }],
    ['bow', 'Tall bay', 'flat_bow', 'step', { w: 3, storeys: 2, foot: 'ground', cap: 'hat' }],
    ['picture', 'Picture window', 'picture_frame', 'bay', { w: 3.5, h: 2.25, out: 0.5, wide: 0.3, runs: 2 }],
    ['lancets', 'Pointed windows', 'flat_lancets', 'bay', { n: 3 }],
    ['fan', 'Fan window', 'fac_fan_window', 'high', { w: 3 }],
    ['great', 'Great window', 'hs_grand_window', 'foot', { w: 3, h: 5, storeys: 2, across: 2 }],
    ['wall-of-glass', 'Wall of windows', 'off_front', 'sheet', { rows: 4 }],
    ['lens', 'Porthole', 'lens_window', 'high', { r: 1, out: 0.5 }],
    ['flower-box', 'Flower box', 'flower_box', 'sill', { flowers: 'sign' }],
    ['shutters', 'Shutters', 'flat_shutters', 'shutter', {}],
  ]),
  ...shelf('doors', [
    ['door', 'Door', 'door', 'foot', { w: 1.25, h: 2.25 }],
    ['door-round', 'Round-topped door', 'door', 'foot', { w: 1.25, h: 2.5, top: 'round' }],
    ['door-double', 'Double doors', 'door', 'foot', { w: 2, h: 2.5, leaves: 2, glass: 'full' }],
    ['porch', 'Porch', 'porch', 'step', { w: 2.25, out: 1.25, h: 2.5 }],
    ['canopy', 'Canopy', 'canopy', 'over', { out: 1.25, h: 0.3 }],
    ['steps', 'Steps', 'stairs', 'step', { w: 2, n: 2, rise: 0.5 }],
    ['stoop', 'Front steps', 'flat_stoop', 'step', { n: 4, rise: 1 }],
    ['veranda', 'Veranda', 'veranda', 'step', { w: 5.5, out: 1.5, h: 2.5 }],
    ['garage', 'Garage door', 'roll_door', 'foot', { w: 2.5, h: 2.25 }],
    ['barn-door', 'Barn door', 'barn_door', 'foot', { w: 2.5, h: 2.5 }],
    ['grand-door', 'Grand way in', 'off_portal', 'foot', { w: 4, h: 4.5, out: 0.75, edge: 0.5 }],
    ['keyhole', 'Keyhole door', 'hs_keyhole_door', 'foot', { w: 2.5, h: 3.5 }],
    ['dock', 'Loading dock', 'dock', 'step', { w: 4 }],
  ]),
  ...shelf('shops', [
    ['shopfront', 'Shop window', 'shopfront', 'front', { h: 2.75 }],
    ['top-lights', 'With small panes', 'top_light_front', 'front', { h: 2.75 }],
    ['arched-shop', 'Arched shop window', 'arched_shop', 'foot', { w: 2, h: 2.75 }],
    ['awning', 'Awning', 'awning', 'over', { out: 1.25, drop: 0.75, edge: 0.3 }],
    ['sign', 'Sign board', 'sign', 'board', { w: 4, h: 0.75 }],
    ['hanging-sign', 'Hanging sign', 'hs_hanging_sign', 'board', { size: 1 }],
    ['fin-sign', 'Tall sign', 'fin_sign', 'board', { h: 4, out: 1.25, wide: 0.5 }],
    ['bulbs', 'Row of lamps', 'bulbs', 'span', {}],
    ['bunting', 'Bunting', 'bunting', 'span', {}],
    ['badge', 'Badge', 'civ_badge', 'high', { shape: 'star', s: 1.75, back: 'disc' }],
    ['clock', 'Clock', 'clock', 'high', { r: 1 }],
    ['produce', 'Fruit stand', 'produce', 'pavement', { w: 1.75 }],
    ['flower-stand', 'Flower stand', 'wares', 'pavement', { of: 'flowers', w: 1.75 }],
    ['bread-stand', 'Bread stand', 'wares', 'pavement', { of: 'loaves', w: 1.75 }],
    ['parasol', 'Table and parasol', 'parasol', 'pavement', {}],
    ['barber', 'Barber’s pole', 'barber_pole', 'pavement', { r: 0.4, h: 3.5 }],
    ['cinema', 'Cinema canopy', 'film_canopy', 'over', { out: 1.75, h: 1 }],
    ['market-tent', 'Market tent', 'market_tent', 'garden', { w: 4, d: 4, h: 2.5, rise: 1.25 }],
  ]),
  ...shelf('roofs', [
    ['pitched', 'Pitched roof', 'house_roof', 'cap', { shape: 'pitched' }],
    ['hipped', 'Hipped roof', 'hip_roof', 'cap', { style: 'hip' }],
    ['flat', 'Flat roof', 'parapet', 'cap', { h: 0.75 }],
    ['tower-roof', 'Pointed hat', 'cone_roof', 'roundcap', { rise: 3.5 }],
    ['mansard', 'Tall old roof', 'hip_roof', 'cap', { style: 'mansard', rise: 2.75, lean: 0.75, eave: 0.3 }],
    ['barn', 'Barn roof', 'house_roof', 'cap', { shape: 'barn', rise: 3 }],
    ['arch-roof', 'Round roof', 'house_roof', 'cap', { shape: 'arch', rise: 2.5 }],
    ['bell-roof', 'Curved roof', 'hat_roof', 'cap', { style: 'bell', rise: 3, eave: 0.75 }],
    ['cosy', 'Cosy roof', 'hat_roof', 'cap', { style: 'cosy', rise: 2.5 }],
    ['lean', 'Lean-to roof', 'lean_roof', 'cap', { rise: 1.25 }],
    ['dome', 'Dome', 'dome', 'roundcap', { sides: 14 }],
    ['battlements', 'Castle top', 'battlements', 'cap', {}],
    ['saw', 'Factory roof', 'saw_roof', 'cap', { rise: 2.25 }],
    ['sheet', 'Sheet roof', 'fac_shed_roof', 'cap', { shape: 'pitched' }],
    ['glass-roof', 'Glass roof', 'glass_roof', 'cap', { rise: 2 }],
    ['wave', 'Wave roof', 'wave_roof', 'cap', { rise: 2 }],
    ['chocolate', 'Chocolate-bar roof', 'chocolate_roof', 'cap', { rise: 2.75 }],
    ['quilt', 'Patchwork roof', 'work_quilt_roof', 'cap', { rise: 2.75, eave: 0.4 }],
    ['book-roof', 'Open-book roof', 'book_roof', 'cap', { rise: 1.75 }],
    ['boat-roof', 'Upturned boat', 'boat_roof', 'cap', {}],
    ['dormer', 'Dormer window', 'dormer', 'slope', { w: 1.5, h: 1, d: 2 }],
  ]),
  ...shelf('top', [
    ['chimney', 'Chimney', 'chimney', 'slope', { h: 2, pots: 1 }],
    ['chimneys', 'Chimney stack', 'flat_stack', 'slope', { w: 1.75, h: 2, pots: 3 }],
    ['water-tank', 'Water tank', 'water_tank', 'roof', { r: 1.25, h: 2, legs: 1 }],
    ['solar', 'Solar panel', 'solar_panel', 'roof', { w: 2.5, d: 1.5 }],
    ['air', 'Air unit', 'air_unit', 'roof', {}],
    ['skylight', 'Roof light', 'skylight', 'roof', { w: 2, d: 1.25 }],
    ['roof-hedge', 'Roof hedge', 'green_edge', 'deck', { h: 0.5, wide: 0.5, from: 0.5 }],
    ['pergola', 'Pergola', 'flat_pergola', 'roof', { w: 3.5, d: 2.5 }],
    ['roof-washing', 'Washing', 'washing_line', 'roof', { w: 3.5, n: 4 }],
    ['flag', 'Flag', 'civ_flag', 'crown', { h: 4, w: 1.5 }],
    ['pennant', 'Pennant', 'pennant', 'crown', { h: 2 }],
    ['belfry', 'Bell turret', 'civ_belfry', 'crown', { w: 1.75, h: 1.75, rise: 1.75 }],
    ['lamp-room', 'Lighthouse lamp', 'lantern', 'crown', { r: 1 }],
    ['finials', 'Two balls', 'hs_finials', 'roof', { w: 3, n: 2 }],
    ['helipad', 'Helipad', 'civ_helipad', 'crown', { r: 2.5, h: 0.75 }],
    ['smoke-stack', 'Factory chimney', 'smoke_stack', 'garden', { r: 1, h: 11, base: 1.5 }],
    ['mast', 'Radio mast', 'off_radio_mast', 'crown', { h: 12, w: 1.75 }],
  ]),
  ...shelf('balconies', [
    ['balcony', 'Balcony', 'balcony', 'storey', { w: 2.25, out: 1, h: 1 }],
    ['balcony-door', 'With glass doors', 'flat_balcony', 'storey', { w: 2.5, out: 1 }],
    ['teacup', 'Tea-cup balcony', 'flat_teacup', 'storey', { r: 1 }],
    ['balcony-stack', 'Stack of balconies', 'tow_balconies', 'storey', { w: 3, out: 1.25, floors: 3 }],
    ['fire-escape', 'Fire escape', 'hs_fire_escape', 'storey', { w: 3.5, n: 2 }],
    ['hanging-plants', 'Hanging plants', 'flat_trail', 'span', { drop: 1.25 }],
  ]),
  ...shelf('garden', [
    ['tree', 'Tree', 'tree_spot', 'garden'],
    ['hedge', 'Hedge', 'hedge', 'garden', { w: 2.5, d: 0.75, h: 0.75 }],
    ['flower-bed', 'Flower bed', 'flower_bed', 'garden', { w: 2, d: 0.75 }],
    ['path', 'Path', 'ground', 'path', { w: 1.5, d: 3, of: 'paving', layer: 1 }],
    ['fence', 'Picket fence', 'fence', 'garden', { w: 3 }],
    ['bush', 'Clipped bush', 'topiary', 'garden', { shape: 'ball', r: 0.5, h: 1.5 }],
    ['tub', 'Tree in a tub', 'flat_tree', 'pavement', { r: 0.5, h: 1.75 }],
    ['planter', 'Planter', 'planter', 'pavement', { w: 1.5, of: 'sign' }],
    ['bench', 'Bench', 'seat', 'garden', { w: 1.75 }],
    ['pond', 'Pond', 'civ_pond', 'garden', { w: 4, d: 3.5, path: 0.5, pads: 2 }],
    ['fountain', 'Fountain', 'civ_fountain', 'garden', { r: 1.5, h: 2 }],
    ['wall', 'Low wall', 'low_wall', 'garden', { w: 3 }],
    ['apple-tree', 'Apple tree', 'work_fruit_tree', 'garden', {}],
    ['palm', 'Palm', 'civ_palm', 'garden', { h: 5, r: 2 }],
    ['washing', 'Washing line', 'washing', 'garden', { w: 3 }],
    ['greenhouse', 'Greenhouse', 'glasshouse', 'garden', { w: 2.5, d: 3 }],
    ['maze', 'Hedge maze', 'civ_maze', 'garden', { w: 8, d: 8, h: 1, rings: 3, thick: 0.5 }],
    ['crops', 'Rows of flowers', 'work_crops', 'garden', { n: 3, l: 4, apart: 1.25 }],
    ['pool', 'Swimming pool', 'ground', 'garden', { w: 4, d: 2.5, of: 'water', layer: 2 }],
    ['paving', 'Paved patch', 'ground', 'garden', { w: 4, d: 3, of: 'paving', layer: 1 }],
    ['car', 'Little car', 'fac_toy_car', 'garden', { l: 3 }],
    ['cow', 'Cow', 'work_beast', 'garden', { of: 'cow' }],
    ['hen', 'Hen', 'work_beast', 'garden', { of: 'hen', s: 1 }],
  ]),
  ...shelf('fun', [
    ['duck', 'Giant duck', 'civ_duck', 'crown', { s: 3 }],
    ['apple', 'Giant apple', 'emblem', 'crown', { shape: 'fruit', size: 2.5, skin: 'awning' }],
    ['teapot', 'Giant kettle', 'work_giant_kettle', 'crown', { r: 1.5 }],
    ['cog', 'Giant cog', 'emblem', 'crown', { shape: 'gear', size: 2.5, skin: 'metal' }],
    ['cup', 'Giant cup', 'giant_cup', 'crown', { size: 2.5 }],
    ['ice-cream', 'Dropped ice cream', 'dropped_cone', 'crown', { r: 1.75, h: 2.5 }],
    ['rocket', 'Space rocket', 'fac_space_rocket', 'garden', { r: 1, h: 8 }],
    ['robot', 'Robot head', 'fac_robot_head', 'crown', { w: 3, h: 2.5, d: 2.5 }],
    ['teddy', 'Giant teddy', 'fac_giant_teddy', 'crown', { s: 4 }],
    ['strawberry', 'Giant strawberry', 'work_giant_strawberry', 'crown', { r: 1.5, h: 3 }],
    ['pumpkin', 'Giant pumpkin', 'work_giant_pumpkin', 'garden', { r: 1.75, h: 2.5 }],
    ['star', 'Lit star', 'off_roof_sign', 'crown', { r: 1.5, legs: 1, shape: 'star' }],
    ['heart', 'Lit heart', 'off_roof_sign', 'crown', { r: 1.5, legs: 1, shape: 'heart', skin: 'awning' }],
    ['loaf', 'Giant loaf', 'giant_loaf', 'crown', { size: 4 }],
    ['pencil', 'Giant pencil', 'fac_giant_pencil', 'garden', { r: 0.5, h: 7 }],
    ['bee', 'Giant bee', 'work_bee', 'crown', { l: 2.5 }],
    ['planet', 'Planet', 'tow_planet', 'crown', { r: 1.5, ring: 2.75, wide: 0.75, neck: 0.75 }],
    ['airship', 'Airship', 'fac_airship', 'crown', { l: 9, r: 1.75, legs: 1.25 }],
    ['sails', 'Windmill sails', 'sails', 'high', { r: 2.5 }],
    ['crown', 'Crown', 'off_crown', 'cap', { h: 3, band: 1, cut: 1, ball: 0.5 }],
    ['pop', 'Giant record', 'giant_record', 'crown', { r: 1.75 }],
    ['gem', 'Giant jewel', 'giant_gem', 'crown', { r: 1.25 }],
    ['ears', 'Bear’s ears', 'eared_front', 'sheet', { ear: 1.5 }],
    ['bow-ribbon', 'Ribbon and bow', 'gift_ribbon', 'cap', {}],
    ['umbrella', 'Giant umbrella', 'fac_giant_umbrella', 'garden', { r: 2.5, h: 3 }],
    ['bulb', 'Giant light bulb', 'fac_giant_bulb', 'crown', { r: 1.25 }],
    [
      'headphones',
      'Giant headphones',
      'fac_headphones',
      'crown',
      { w: 6, h: 5, cup: 1.75, r: 1.25, thick: 0.75 },
    ],
    ['swan', 'Swan boat', 'civ_boat', 'garden', { kind: 'swan' }],
    ['slide', 'Slide', 'civ_slide', 'garden', {}],
    ['steam-engine', 'Steam engine', 'fac_steam_engine', 'garden', { l: 5, r: 0.75 }],
    ['candle', 'Giant candle', 'work_candle', 'garden', { r: 0.75, h: 5 }],
    ['wheel', 'Great wheel', 'off_great_wheel', 'crown', { r: 4, gap: 1, cars: 8, wide: 0.75 }],
  ]),
];

export const TILE: ReadonlyMap<string, Tile> = new Map(TILES.map((t) => [t.id, t]));
/** The first tile of each piece: what one is called when it is tapped in the building, and where it goes. */
const BY_PIECE = new Map<string, Tile>();
for (const t of TILES) if (!BY_PIECE.has(t.p)) BY_PIECE.set(t.p, t);
export const tileOfPiece = (p: string): Tile | undefined => BY_PIECE.get(p);
