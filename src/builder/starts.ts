import type { Colour } from '../models/kit/colours';
import type { Recipe, Setting, Use } from '../models/kit/recipe';
import type { Role } from '../models/roles';

/**
 * Buildings to begin with: each whole and good to look at as it is, and made of few enough pieces that a player can
 * see how. Plain ones on purpose (one body, one roof), for they are there to be changed.
 */
export interface Start {
  id: string;
  name: string;
  recipe: Recipe;
}

type O = Record<string, Setting>;
/** A piece at a place; `turn`: 0 the front, 2 the right as you look at it, 4 the back, 6 the left. */
const u = (p: string, at: [number, number, number], o: O = {}, more: Partial<Use> = {}): Use => ({
  p,
  at,
  o,
  ...more,
});
const start = (
  id: string,
  name: string,
  [w, d]: [number, number],
  paint: Partial<Record<Role, Colour>>,
  pieces: Use[],
  of = 'grass',
): Start => ({
  id,
  name,
  recipe: { v: 1, id: 'mine', name, w, d, paint, pieces: [u('ground', [0, 0, 0], { w, d, of }), ...pieces] },
});
/** The same on both sides. */
const pair = (x: number, make: (x: number) => Use): Use[] => [make(x), make(-x)];

export const blankPlot = (w: number, d: number, of = 'grass'): Recipe => ({
  v: 1,
  id: 'mine',
  name: 'Mine',
  w,
  d,
  paint: {},
  pieces: [u('ground', [0, 0, 0], { w, d, of })],
});

const house = start(
  'house',
  'House',
  [16, 16],
  { wall: 'honey', roof: 'terracotta', door: 'teal', awning: 'red', sign: 'yellow', accent: 'brick' },
  [
    u('ground', [-1.5, 0, -6.1], { w: 1.5, d: 3.75, of: 'paving', layer: 1 }),
    u('block', [-1, 0, -0.75], { w: 9, d: 7, h: 3.25 }),
    u('house_roof', [-1, 3.25, -0.75], { w: 7, d: 9, rise: 3, eave: 0.5 }, { turn: 2 }),
    u('chimney', [1.75, 4.6, 0.75], { h: 2.75 }),
    u('door', [-1.5, 0.1, -4.25], { w: 1.25, h: 2.25, top: 'round' }),
    u('window', [1.25, 1, -4.25], { w: 1.5, h: 1.5, bars: 'cross', shutters: true }),
    u('window', [-4, 1, -4.25], { w: 1.5, h: 1.5, bars: 'cross', shutters: true }),
    u('dormer', [-1, 4.1, -3.1], { w: 1.75, h: 1, d: 2 }),
    ...pair(1.75, (z) => u('window', [3.5, 1, -0.75 + z], { w: 1.25, h: 1.5, bars: 'cross' }, { turn: 6 })),
    ...pair(1.75, (z) => u('window', [-5.5, 1, -0.75 + z], { w: 1.25, h: 1.5, bars: 'cross' }, { turn: 2 })),
    u('window', [1.25, 1, 2.75], { w: 1.5, h: 1.5, bars: 'cross' }, { turn: 4 }),
    u('door', [-1.5, 0.1, 2.75], { w: 1.25, h: 2.25 }, { turn: 4 }),
    u('hedge', [4.25, 0, -7.4], { w: 7, d: 0.75, h: 0.75 }),
    u('hedge', [-5.25, 0, -7.4], { w: 5, d: 0.75, h: 0.75 }),
    u('flower_bed', [1.25, 0, -4.75], { w: 2.5, d: 0.75 }),
    u('tree_spot', [6, 0, -4]),
    u('tree_spot', [5.5, 0, 5.5]),
    u('seat', [-6.5, 0, 5], { w: 1.75 }, { turn: 6 }),
  ],
);

const shop = start(
  'shop',
  'Shop',
  [8, 8],
  { wall: 'lagoon', awning: 'red', sign: 'yellow', door: 'navy', accent: 'coral', wall_alt: 'cream' },
  [
    u('block', [0, 0, 0.75], { w: 7, d: 5.5, h: 4.25 }),
    u('parapet', [0, 4.25, 0.75], { w: 7, d: 5.5, h: 0.75 }),
    u('shopfront', [0, 0.1, -2], { w: 6.25, h: 2.75, panes: 2, door: 'left' }),
    u('awning', [0, 3.5, -2], { w: 6.75, out: 1.25, drop: 0.75, stripes: 7, edge: 0.3 }),
    u('sign', [0, 3.6, -2], { w: 4, h: 0.75 }),
    u('window', [-3.5, 1, 0.75], { w: 1.5, h: 1.75 }, { turn: 2 }),
    u('window', [3.5, 1, 0.75], { w: 1.5, h: 1.75 }, { turn: 6 }),
    u('door', [1.5, 0.1, 3.5], { w: 1.25, h: 2.25 }, { turn: 4 }),
    u('window', [-1.5, 1, 3.5], { w: 1.5, h: 1.5 }, { turn: 4 }),
    u('flat_tree', [-3.2, 0, -3.2], { r: 0.5, h: 1.75 }),
  ],
  'paving',
);

const cafe = start(
  'cafe',
  'Café',
  [16, 16],
  { wall: 'rose', wall_alt: 'ivory', awning: 'blue', sign: 'yellow', door: 'teal', accent: 'walnut' },
  [
    u('ground', [0, 0, -5.5], { w: 16, d: 5, of: 'paving', layer: 1 }),
    u('block', [-1.5, 0, 0.75], { w: 10, d: 7.5, h: 4, corner: 'round', which: 'front', r: 1.5 }),
    u('parapet', [-1.5, 4, 0.75], { w: 10, d: 7.5, h: 0.5, corner: 'round', which: 'front', r: 1.5 }),
    u('giant_cup', [-1.5, 4.05, 0.25], { size: 3.5 }),
    u('shopfront', [-1.5, 0.1, -3], { w: 6, h: 2.75, panes: 2, door: 'middle' }),
    u('awning', [-1.5, 3.5, -3], { w: 6.75, out: 1.25, drop: 0.75, stripes: 7 }),
    ...pair(1.75, (z) => u('window', [3.5, 1, 1.25 + z], { w: 1.5, h: 1.75, top: 'round' }, { turn: 6 })),
    ...pair(1.75, (z) => u('window', [-6.5, 1, 1.25 + z], { w: 1.5, h: 1.75, top: 'round' }, { turn: 2 })),
    u('door', [-1.5, 0.1, 4.5], { w: 1.25, h: 2.25 }, { turn: 4 }),
    u('parasol', [-5, 0, -5.5], { r: 1.25 }),
    u('parasol', [2, 0, -5.5], { r: 1.25, skin: 'sign' }),
    u('parasol', [5.5, 0, -4.5], { r: 1.25 }),
    u('planter', [6, 0, -7.25], { w: 2.5, of: 'sign' }),
    u('planter', [-6, 0, -7.25], { w: 2.5, of: 'sign' }),
    u('tree_spot', [6, 0, 1.5]),
    u('tree_spot', [6, 0, 5.75]),
  ],
);

const tower = start(
  'tower',
  'Tower',
  [16, 16],
  {
    wall: 'periwinkle',
    wall_alt: 'snow',
    trim: 'snow',
    awning: 'yellow',
    sign: 'red',
    door: 'navy',
    accent: 'coral',
  },
  [
    u('ground', [0, 0, -6], { w: 5, d: 4, of: 'paving', layer: 1 }),
    u('block', [0, 0, 0], { w: 10.5, d: 10.5, h: 4, skin: 'wall_alt' }),
    u('band', [0, 3.75, 0], { w: 10.5, d: 10.5, style: 'crown', h: 0.5, out: 0.3, skin: 'accent' }),
    u('tow_floors', [0, 4, 0], { w: 9, d: 9, floors: 7 }),
    u('parapet', [0, 25, 0], { w: 9, d: 9, h: 0.75 }),
    u('green_edge', [0, 25.05, 0], { w: 8.25, d: 8.25, h: 0.75, wide: 0.75 }),
    u('water_tank', [1.75, 25.05, 1.75], { r: 1.25, h: 2, legs: 1 }),
    u('shopfront', [0, 0.1, -5.25], { w: 8, h: 2.75, panes: 3, door: 'middle' }),
    u('awning', [0, 3.5, -5.25], { w: 8.5, out: 1.25, stripes: 9 }),
    ...pair(2.75, (z) => u('window', [5.25, 1, z], { w: 2, h: 2 }, { turn: 6 })),
    ...pair(2.75, (z) => u('window', [-5.25, 1, z], { w: 2, h: 2 }, { turn: 2 })),
    u('door', [0, 0.1, 5.25], { w: 2, h: 2.5, leaves: 2 }, { turn: 4 }),
    u('tree_spot', [-6.5, 0, -6.25]),
    u('tree_spot', [6.5, 0, -6.25]),
  ],
);

const factory = start(
  'factory',
  'Factory',
  [24, 24],
  {
    wall: 'brick',
    wall_alt: 'cream',
    roof: 'slate',
    door: 'sunflower',
    sign: 'yellow',
    accent: 'marigold',
    awning: 'red',
  },
  [
    u('ground', [0, 0, -7], { w: 24, d: 10, of: 'asphalt', layer: 1 }),
    u('block', [-1.5, 0, 2], { w: 18, d: 12, h: 5 }),
    u('saw_roof', [-1.5, 5, 2], { w: 18, d: 12, teeth: 4, rise: 3 }),
    u('band', [-1.5, 0, 2], { w: 18, d: 12, style: 'plinth', h: 0.5, out: 0.1, skin: 'wall_alt' }),
    u('roll_door', [-5.5, 0.1, -4], { w: 3.5, h: 3.5 }),
    u('roll_door', [-0.5, 0.1, -4], { w: 3.5, h: 3.5 }),
    u('door', [3, 0.1, -4], { w: 1.25, h: 2.25 }),
    u('window', [5.5, 1.5, -4], { w: 2, h: 1.75, bars: 'cross' }),
    u('sign', [-3, 4, -4], { w: 7, h: 1 }),
    u('ribbon', [7.5, 1.5, 2], { w: 9, h: 2, runs: 3 }, { turn: 6 }),
    u('ribbon', [-10.5, 1.5, 2], { w: 9, h: 2, runs: 3 }, { turn: 2 }),
    u('ribbon', [-1.5, 1.5, 8], { w: 14, h: 2, runs: 5 }, { turn: 4 }),
    u('smoke_stack', [9.75, 0, 5], { r: 1, h: 15, base: 2.25, skin: 'wall' }),
    u('water_tank', [9.75, 0, -1], { r: 1.25, h: 2.5, legs: 2.5 }),
    u('fac_toy_car', [5.5, 0, -8.5], { l: 3.5 }, { turn: 2 }),
    u('tree_spot', [-9.5, 0, 10]),
    u('tree_spot', [-4, 0, 10]),
    u('tree_spot', [2, 0, 10]),
  ],
);

const folly = start(
  'folly',
  'Park folly',
  [16, 16],
  { trim: 'snow', roof: 'verdigris', accent: 'coral', sign: 'yellow', awning: 'red', wall: 'ivory' },
  [
    u('ground', [0, 0, -5], { w: 2, d: 6, of: 'paving', layer: 1 }),
    u('turret', [0, 0, 1], { r: 3.5, h: 1, sides: 12, skin: 'trim' }),
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) =>
      u(
        'column',
        [
          Math.round(Math.sin(((k + 0.5) * Math.PI) / 4) * 58) / 20,
          1,
          1 + Math.round(Math.cos(((k + 0.5) * Math.PI) / 4) * 58) / 20,
        ],
        { r: 0.25, h: 3.25 },
      ),
    ),
    u('turret_band', [0, 4.25, 1], { r: 3.25, sides: 12, h: 0.5, out: 0.25 }),
    u('dome', [0, 4.75, 1], { r: 3.25, h: 2.75, sides: 12 }),
    u('lantern', [0, 7.25, 1], { r: 0.5, h: 1, rise: 0.75 }),
    u('stairs', [0, 0, -2.5], { w: 2, n: 3, rise: 1 }),
    ...pair(3.5, (x) => u('hedge', [x, 0, -7.25], { w: 4.5, d: 0.75, h: 0.75 })),
    ...pair(2.5, (x) => u('flower_bed', [x, 0, -5], { w: 2, d: 1 })),
    ...pair(5.75, (x) => u('tree_spot', [x, 0, 5.5])),
    ...pair(5.5, (x) => u('seat', [x, 0, -2], { w: 1.75 }, { turn: x > 0 ? 2 : 6 })),
  ],
);

const castle = start(
  'castle',
  'Castle',
  [24, 24],
  {
    wall: 'stone',
    wall_alt: 'mist',
    trim: 'ivory',
    roof: 'navy',
    accent: 'gunmetal',
    awning: 'red',
    sign: 'yellow',
    door: 'walnut',
  },
  [
    u('ground', [0, 0, -9], { w: 3, d: 6, of: 'paving', layer: 1 }),
    u('block', [0, 0, 1], { w: 14, d: 12, h: 6 }),
    u('battlements', [0, 6, 1], { w: 14, d: 12 }),
    u('block', [0, 6, 2.5], { w: 7, d: 7, h: 5 }),
    u('battlements', [0, 11, 2.5], { w: 7, d: 7 }),
    ...[
      [7, -5],
      [-7, -5],
      [7, 7],
      [-7, 7],
    ].flatMap(([x, z]) => [
      u('turret', [x!, 0, z!], { r: 1.75, h: 8.5, sides: 12 }),
      u('cone_roof', [x!, 8.5, z!], { r: 1.75, rise: 4, sides: 12, eave: 0.4 }),
      u('window', [x!, 4.5, z! - 1.75], { w: 0.75, h: 1.75, top: 'round' }),
    ]),
    u('door', [0, 0.1, -5], { w: 3, h: 3.75, top: 'round', leaves: 2, glass: 'none' }),
    ...pair(3.75, (x) => u('window', [x, 2.5, -5], { w: 1, h: 2, top: 'round' })),
    ...pair(1.75, (x) => u('window', [x, 7.75, -1], { w: 1, h: 2, top: 'round' })),
    ...pair(3, (z) => u('window', [7, 2.5, 1 + z], { w: 1, h: 2, top: 'round' }, { turn: 6 })),
    ...pair(3, (z) => u('window', [-7, 2.5, 1 + z], { w: 1, h: 2, top: 'round' }, { turn: 2 })),
    ...pair(3.5, (x) => u('window', [x, 2.5, 7], { w: 1, h: 2, top: 'round' }, { turn: 4 })),
    u('civ_flag', [0, 11.05, 2.5], { h: 5, w: 2, skin: 'awning' }),
    ...pair(8.5, (x) => u('tree_spot', [x, 0, -9])),
    ...pair(4, (x) => u('topiary', [x, 0, -8.5], { shape: 'cone', r: 0.75, h: 2.25 })),
  ],
);

const hall = start(
  'hall',
  'Town hall',
  [24, 24],
  {
    wall: 'ivory',
    wall_alt: 'rose',
    roof: 'redbrick',
    accent: 'navy',
    door: 'teal',
    awning: 'red',
    sign: 'yellow',
  },
  [
    u('ground', [0, 0, -8.5], { w: 8, d: 7, of: 'paving', layer: 1 }),
    u('block', [0, 0, 1.5], { w: 17, d: 9, h: 6.5, skin: 'wall_alt' }),
    u('hip_roof', [0, 6.5, 1.5], { w: 17, d: 9, rise: 3, eave: 0.6 }),
    u('band', [0, 6, 1.5], { w: 17, d: 9, style: 'crown', h: 0.5, out: 0.3 }),
    u('block', [0, 0, -2.25], { w: 5, d: 3.5, h: 11 }),
    u('band', [0, 10.5, -2.25], { w: 5, d: 3.5, style: 'crown', h: 0.5, out: 0.3 }),
    u('civ_belfry', [0, 11, -2.25], { w: 3, h: 2.25, rise: 2.75 }),
    u('clock', [0, 8.75, -4], { r: 1.25 }),
    u('door', [0, 0.6, -4], { w: 2.25, h: 3, top: 'round', leaves: 2 }),
    u('stairs', [0, 0, -4], { w: 3.5, n: 2, rise: 0.5 }),
    u('window', [0, 4.5, -4], { w: 1.5, h: 2, top: 'round' }),
    ...pair(5.5, (x) =>
      u('window', [x, 1, -3], { w: 1.25, h: 2, top: 'round' }, { row: [2, 2.75], up: [2, 3] }),
    ),
    u('window', [8.5, 1, 1.5], { w: 1.25, h: 2, top: 'round' }, { turn: 6, row: [3, 2.75], up: [2, 3] }),
    u('window', [-8.5, 1, 1.5], { w: 1.25, h: 2, top: 'round' }, { turn: 2, row: [3, 2.75], up: [2, 3] }),
    u('window', [0, 1, 6], { w: 1.25, h: 2, top: 'round' }, { turn: 4, row: [5, 3], up: [2, 3] }),
    ...pair(8, (x) => u('hedge', [x, 0, -11.25], { w: 7, d: 0.75, h: 0.75 })),
    ...pair(9, (x) => u('tree_spot', [x, 0, -7])),
    ...pair(5.5, (x) => u('flower_bed', [x, 0, -4.25], { w: 5, d: 1 })),
    ...pair(9.5, (x) => u('tree_spot', [x, 0, 9.5])),
  ],
);

const windmill = start(
  'windmill',
  'Windmill',
  [16, 16],
  {
    wall: 'snow',
    accent: 'tomato',
    wood: 'oak',
    door: 'blue',
    roof: 'terracotta',
    sign: 'yellow',
    awning: 'red',
  },
  [
    u('ground', [0, 0, -5.5], { w: 1.75, d: 5, of: 'paving', layer: 1 }),
    u('taper_tower', [0, 0, 1], { r: 3, h: 9, sides: 12, lean: 0.1, stripes: 1 }),
    u('cone_roof', [0, 9, 1], { r: 2, rise: 2.5, sides: 12, flared: false }),
    u('sails', [0, 7.5, -1.25], { r: 4.25 }),
    u('door', [0, 0.1, -1.9], { w: 1.5, h: 2.5, top: 'round' }),
    u('round_window', [0, 4.25, -1.55], { r: 0.75 }),
    u('work_crops', [-5.25, 0, 3], { n: 3, l: 8, apart: 1.5 }),
    u('work_crops', [5.25, 0, 3], { n: 3, l: 8, apart: 1.5 }),
    ...pair(4.5, (x) => u('fence', [x, 0, -7.5], { w: 6 })),
    u('work_beast', [4.5, 0, -4], { of: 'cow' }, { turn: 1 }),
    u('work_beast', [-4.5, 0, -4.5], { of: 'sheep', s: 1.25 }, { turn: 6 }),
  ],
);

const lighthouse = start(
  'lighthouse',
  'Lighthouse',
  [16, 16],
  {
    wall: 'snow',
    accent: 'tomato',
    trim: 'snow',
    roof: 'terracotta',
    door: 'blue',
    sign: 'yellow',
    wall_alt: 'cream',
    awning: 'red',
  },
  [
    u('taper_tower', [-2, 0, 0.5], { r: 2.75, h: 14, sides: 12, lean: 0.05, stripes: 5 }),
    u('lantern', [-2, 14, 0.5], { r: 1.5, h: 2, out: 0.75, rise: 1.75, sides: 12 }),
    u('door', [-2, 0.1, -2.2], { w: 1.25, h: 2.25, top: 'round' }),
    u('block', [4, 0, 1.5], { w: 5.5, d: 5, h: 3, skin: 'wall_alt' }),
    u('house_roof', [4, 3, 1.5], { w: 5, d: 5.5, rise: 2 }, { turn: 2 }),
    u('door', [3, 0.1, -1], { w: 1.25, h: 2.25 }),
    u('window', [5.25, 1, -1], { w: 1.5, h: 1.25, bars: 'cross' }),
    u('window', [6.75, 1, 1.5], { w: 1.5, h: 1.25, bars: 'cross' }, { turn: 6 }),
    u('window', [4, 1, 4], { w: 1.5, h: 1.25, bars: 'cross' }, { turn: 4 }),
    u('ground', [0, 0, -5], { w: 12, d: 1.5, of: 'paving', layer: 1 }),
    u('ground', [3, 0, -3], { w: 1.25, d: 4, of: 'paving', layer: 1 }),
    u('ground', [-2, 0, -3.5], { w: 1.25, d: 3, of: 'paving', layer: 1 }),
    u('low_wall', [0, 0, -7.4], { w: 15, h: 0.75 }),
    u('civ_boat', [-5.5, 0, 5.5], { kind: 'rowing' }, { turn: 1 }),
    u('topiary', [6.75, 0, -3.5], { shape: 'ball', r: 0.75, h: 1.5, box: false }),
  ],
);

const barn = start(
  'barn',
  'Farm',
  [24, 24],
  {
    wall: 'tomato',
    wall_alt: 'snow',
    trim: 'snow',
    roof: 'slate',
    door: 'snow',
    wood: 'oak',
    accent: 'gunmetal',
    sign: 'yellow',
    awning: 'poppy',
  },
  [
    u('ground', [-3, 0, -7], { w: 4, d: 10, of: 'paving', layer: 1 }),
    u('block', [-3, 0, 2.5], { w: 10, d: 12, h: 4 }),
    u('house_roof', [-3, 4, 2.5], { shape: 'barn', w: 10, d: 12, rise: 4.5, eave: 0.4, courses: 2 }),
    u('barn_door', [-3, 0.1, -3.5], { w: 3.5, h: 3.25, skin: 'door' }),
    u('round_window', [-3, 6, -3.5], { r: 1 }),
    ...pair(3.75, (x) => u('window', [-3 + x, 1.25, -3.5], { w: 1, h: 1.25, bars: 'cross' })),
    u('window', [2, 1.25, 2.5], { w: 1.25, h: 1.25, bars: 'cross' }, { turn: 6, row: [3, 3.25] }),
    u('window', [-8, 1.25, 2.5], { w: 1.25, h: 1.25, bars: 'cross' }, { turn: 2, row: [3, 3.25] }),
    u('barn_door', [-3, 0.1, 8.5], { w: 3.5, h: 3.25 }, { turn: 4 }),
    u('turret', [5, 0, 5.5], { r: 2, h: 8, sides: 12, skin: 'wall_alt' }),
    u('dome', [5, 8, 5.5], { r: 2, h: 1.75, sides: 12, skin: 'metal' }),
    u('work_crops', [7, 0, -3.5], { n: 5, l: 8, apart: 1.5, of: 'pumpkins' }),
    ...pair(7.5, (x) => u('fence', [x, 0, -11.5], { w: 9 })),
    u('work_beast', [-9.5, 0, -6], { of: 'cow', s: 1.75 }, { turn: 7 }),
    u('work_beast', [2, 0, -7.5], { of: 'hen', s: 1.25 }, { turn: 2 }),
    u('tree_spot', [-9.5, 0, 9.5]),
    u('work_fruit_tree', [9, 0, 9.5]),
  ],
);

const rocket = start(
  'rocket',
  'Rocket base',
  [16, 16],
  {
    wall: 'snow',
    wall_alt: 'mist',
    trim: 'snow',
    roof: 'blue',
    awning: 'red',
    accent: 'coral',
    sign: 'yellow',
    door: 'navy',
  },
  [
    u('civ_helipad', [3.25, 0, 0.5], { r: 3.5, h: 0.75 }),
    u('fac_space_rocket', [3.25, 0.75, 0.5], { r: 1.5, h: 12 }),
    u('block', [-4, 0, 1.5], { w: 6, d: 8, h: 3.5, corner: 'round', r: 1.5 }),
    u('dome', [-4, 3.5, 2.5], { r: 2.5, h: 2, sides: 14 }),
    u('door', [-4, 0.1, -2.5], { w: 2, h: 2.5, leaves: 2, glass: 'full' }),
    u('canopy', [-4, 2.75, -2.5], { w: 3, out: 1, h: 0.3 }),
    u('ribbon', [-1, 1, 1.5], { w: 4, h: 1.5, runs: 2, frame: 'thin' }, { turn: 6 }),
    u('ribbon', [-7, 1, 1.5], { w: 4, h: 1.5, runs: 2, frame: 'thin' }, { turn: 2 }),
    u('ribbon', [-4, 1, 5.5], { w: 2.5, h: 1.5, runs: 1, frame: 'thin' }, { turn: 4 }),
    u('civ_flag', [6.75, 0, -6.5], { h: 5, w: 1.75 }),
    u('fence', [2.5, 0, -7.5], { w: 6 }),
    u('tree_spot', [-6.25, 0, -6]),
    u('tree_spot', [6, 0, 6.25]),
  ],
  'paving',
);

export const STARTS: readonly Start[] = [
  house,
  shop,
  cafe,
  tower,
  castle,
  folly,
  factory,
  hall,
  windmill,
  lighthouse,
  barn,
  rocket,
];
