import type { Recipe, Use } from '../kit/recipe';

/** A teapot as big as a house, kept warm by everybody's grandmother. It pours. */
const X = -1.5;
const Z = 5.5;
const tree = (x: number, z: number): Use => ({ p: 'tree_spot', at: [x, 0, z] });
/** One more in the queue. */
const cup = (z: number, skin: string, stripe: string): Use => ({
  p: 'giant_cup',
  at: [X + 4.5, 0.05, z],
  turn: 1,
  o: { size: 1.75, skin, stripe, steam: false },
});
/** A window in the wool, so far from the pot's middle. */
const pane = (x: number, z: number, turn: number): Use => ({
  p: 'round_window',
  at: [X + x, 5.5, Z + z],
  turn,
  o: { r: 0.9, bars: 'cross' },
});

const recipe: Recipe = {
  v: 1,
  id: 'digteapot',
  name: 'Somebody’s tea',
  w: 48,
  d: 40,
  paint: {
    wall: 'cream',
    wall_alt: 'larch',
    awning: 'poppy',
    accent: 'blue',
    sign: 'sunflower',
    door: 'cocoa',
    // (Of the tea, too.)
    wood: 'chestnut',
    // (Of the spoon.)
    metal: 'steel',
    trim: 'snow',
    roof: 'flamingo',
    paving: 'sand',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 48, d: 40, of: 'grass' } },
    { p: 'ground', at: [X, 0, -13.5], o: { w: 5, d: 13, of: 'paving', layer: 1 } },
    { p: 'ground', at: [16.5, 0, Z], o: { w: 9, d: 9, of: 'paving', layer: 1, r: 4.5 } },

    // The pot, in its cosy; and what comes out of it.
    { p: 'digteapot_cosy', at: [X, 0, Z], o: { r: 10.5, h: 14, stripes: 7 } },
    { p: 'digteapot_spout', at: [X + 10.5, 1, Z], turn: 6, o: { h: 11, drip: true, tea: 'wood' } },
    { p: 'digteapot_handle', at: [X - 10.25, 0.75, Z], turn: 2, o: { h: 11.5 } },
    { p: 'digteapot_steam', at: [X + 18, 12.25, Z], o: { r: 1.25 } },
    { p: 'giant_cup', at: [16.5, 0.05, Z], turn: 5, o: { size: 4.5, steam: false } },

    // (Under a cosy one still wants to see who is coming.)
    pane(7.5, -7.5, 7),
    pane(-7.5, -7.5, 1),
    pane(7.5, 7.5, 5),
    pane(-7.5, 7.5, 3),
    { p: 'round_window', at: [X, 5.5, Z + 10.25], turn: 4, o: { r: 0.9, bars: 'cross' }, row: [2, 4] },

    // Lights, from its spout over the pom-pom to its handle: it is somebody's birthday every day.
    { p: 'digship_lights', at: [7.25, 12, Z], o: { w: 17.5, a: 4, b: 0.25, n: 8, r: 0.45, sag: 1 } },
    { p: 'digship_lights', at: [-7.75, 12, Z], o: { w: 12.5, a: 0.25, b: 4, n: 6, r: 0.45, sag: 0.75 } },

    // The way in, under a lid of its own.
    { p: 'block', at: [X, 0, -4.5], o: { w: 5.5, d: 5, h: 4 } },
    { p: 'digteapot_lid', at: [X, 4, -4.75], o: { r: 4 } },
    { p: 'door', at: [X, 0.1, -7], o: { w: 2.5, h: 2.75, top: 'round', glass: 'light', leaves: 2 } },

    // The queue.
    cup(-18, 'accent', 'sign'),
    cup(-15, 'sign', 'awning'),
    cup(-12, 'trim', 'accent'),
    cup(-9, 'awning', 'sign'),

    // Two lumps, and something to stir with; a biscuit; milk.
    { p: 'block', at: [17.5, 0, -11.5], o: { w: 3, d: 3, h: 2.5, skin: 'trim' } },
    { p: 'block', at: [13.75, 0, -13], turn: 1, o: { w: 2.5, d: 2.5, h: 2, skin: 'trim' } },
    { p: 'digteapot_spoon', at: [17.5, 2.25, -11.5], turn: 1, o: { h: 9.5 } },
    { p: 'fac_giant_biscuit', at: [9.5, 0.05, -14.5], o: { r: 2.25, lying: true, skin: 'wall_alt', drop: 'wood' } }, // prettier-ignore
    { p: 'digteapot_jug', at: [20.5, 0.05, -3], turn: 1, o: { h: 4.5, nose: 'roof' } },

    // One more stripe.
    { p: 'digteapot_needles', at: [-14.5, 0.05, -11.5], o: { h: 7.5 } },
    { p: 'zoo_wool', at: [-19.5, 0.05, -13.5], o: { r: 2 } },
    { p: 'zoo_wool', at: [-10, 0.05, -15.5], o: { r: 1.25, skin: 'sign', line: 'awning' } },
    { p: 'seat', at: [-18.5, 0.1, -7.5], turn: 0, o: { skin: 'accent' } },

    { p: 'hedge', at: [0, 0.05, -19.25], o: { w: 17, h: 1 }, row: [2, 28.5] },
    tree(20.5, 16.5),
    tree(-20.5, 16.5),
    tree(11, 17.5),
    tree(-13.5, 17.5),
    tree(-21, -1.5),
  ],
};
export default recipe;
