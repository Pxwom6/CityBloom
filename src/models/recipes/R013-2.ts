import type { Recipe } from '../kit/recipe';

/**
 * The turret house: a tall, steep-roofed villa on a narrow lot with a round corner tower under a witch's
 * hat, a porch beside it and a little garage at its side.
 */
const recipe: Recipe = {
  v: 1,
  id: 'R013-2',
  name: 'Turret house',
  w: 8,
  d: 16,
  paint: {
    wall: 'cream',
    wall_alt: 'lagoon',
    roof: 'terracotta',
    accent: 'brick',
    door: 'teal',
    wood: 'walnut',
  },
  pieces: [
    // The garden, the drive, the path and the terrace at the back.
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16, of: 'grass' } },
    { p: 'ground', at: [-2.75, 0, -4.5], o: { w: 2.5, d: 7, of: 'paving', layer: 1 } },
    { p: 'ground', at: [-0.45, 0, -6.6], o: { w: 1.25, d: 2.75, of: 'paving', layer: 1 } },
    { p: 'ground', at: [1.1, 0, 4.75], o: { w: 4, d: 2.5, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [2.25, 0, -7.55], o: { w: 3.5, d: 0.75, h: 0.75 } },
    { p: 'tree_spot', at: [-2.5, 0, 7] },

    // The house: a flared roof with its gable to the road.
    { p: 'block', at: [0.7, 0, 0], o: { w: 5, d: 7, h: 5.75 } },
    { p: 'band', at: [0.7, 0, 0], o: { w: 5, d: 7, style: 'plinth', h: 0.6, out: 0.12, skin: 'accent' } },
    { p: 'gable', at: [0.7, 5.75, 0], o: { w: 5, d: 7, rise: 3, flared: true, skin: 'wall_alt' } },
    {
      p: 'gable_roof',
      at: [0.7, 5.75, 0],
      o: { w: 5, d: 7, rise: 3, eave: 0.25, verge: 0.4, courses: 3, flared: true },
    },
    { p: 'chimney', at: [-0.5, 6, 1.75], o: { w: 0.75, d: 1, h: 3.5, pots: 1 } },

    // The tower on its corner.
    { p: 'turret', at: [2.3, 0, -3.4], o: { r: 1.35, h: 6.5, skin: 'wall_alt' } },
    { p: 'turret_band', at: [2.3, 3.05, -3.4], o: { r: 1.35, h: 0.3, out: 0.12 } },
    { p: 'cone_roof', at: [2.3, 6.5, -3.4], o: { r: 1.35, rise: 3, eave: 0.3, courses: 2 } },
    { p: 'window', at: [2.3, 0.95, -4.75], o: { w: 0.85, h: 1.75 }, up: [2, 3.05] },
    { p: 'window', at: [3.25, 0.95, -4.35], turn: 7, o: { w: 0.85, h: 1.75 }, up: [2, 3.05] },
    { p: 'window', at: [3.65, 0.95, -3.4], turn: 6, o: { w: 0.85, h: 1.75 }, up: [2, 3.05] },

    // The front: a porch and door, a window over it, a round one in the gable.
    { p: 'porch', at: [-0.45, 0, -3.5], o: { w: 2.25, out: 1.5, h: 2.5, step: 0.25, stairs: 1 } },
    { p: 'door', at: [-0.45, 0.25, -3.5], o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [-0.45, 3.95, -3.5], o: { w: 1.25, h: 1.5, bars: 'cross' } },
    { p: 'round_window', at: [0.3, 6.85, -3.5], o: { r: 0.5, bars: 'none' } },

    // The sides and the back.
    { p: 'window', at: [3.2, 0.95, 0.75], turn: 6, o: { w: 1.25, h: 1.5 }, row: [2, 2.5], up: [2, 3] },
    { p: 'window', at: [-1.8, 4, 0], turn: 2, o: { w: 1.25, h: 1.5 }, row: [2, 3.5] },
    { p: 'door', at: [1.75, 0.1, 3.5], turn: 4, o: { w: 2, h: 2.4, glass: 'full', leaves: 2 } },
    {
      p: 'awning',
      at: [1.75, 2.9, 3.5],
      turn: 4,
      o: { w: 2.75, out: 1.25, drop: 0.4, stripes: 3, edge: 0.2 },
    },
    { p: 'window', at: [0.7, 3.95, 3.5], turn: 4, o: { w: 1.25, h: 1.5 }, row: [2, 2.5] },

    // The garage.
    { p: 'block', at: [-2.6, 0, 1], o: { w: 2.4, d: 4, h: 2.5 } },
    {
      p: 'lean_roof',
      at: [-2.6, 2.5, 1],
      turn: 2,
      o: { w: 4, d: 2.5, rise: 1, eave: 0.15, courses: 2 },
    },
    { p: 'roll_door', at: [-2.6, 0, -1], o: { w: 2, h: 2.25, ribs: 2 } },
  ],
};
export default recipe;
