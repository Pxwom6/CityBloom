import type { Recipe } from '../kit/recipe';

/** The parcel hub: great brown parcels taped in red and blue, one on another and one thrown open, lorries backed up to them. */
const recipe: Recipe = {
  v: 1,
  id: 'freighthub',
  name: 'Parcel-pile hub',
  w: 56,
  d: 48,
  paint: {
    wall: 'ivory',
    wall_alt: 'stone',
    roof: 'verdigris',
    accent: 'blue',
    awning: 'poppy',
    sign: 'sunflower',
    door: 'verdigris',
    metal: 'gunmetal',
    wood: 'larch',
  },
  pieces: [
    { p: 'move_field', at: [0, 0, 0], o: { w: 56, d: 48, of: 'asphalt' } },
    { p: 'move_field', at: [0, 0, 22.5], o: { w: 56, d: 3, of: 'grass', up: 0.15 } },

    // The sorting hall, and the parcels on it.
    { p: 'move_parcel', at: [-9, 0, 10], o: { w: 30, d: 20, h: 11, tape: 3, marks: 'none' } },
    { p: 'move_parcel', at: [-15, 11.1, 12], o: { w: 14, d: 12, h: 8, tape: 2, second: 'accent' } },
    {
      p: 'move_parcel',
      at: [-1, 11.1, 9],
      turn: 1,
      o: { w: 7, d: 7, h: 5, tape: 1.25, second: 'sign', marks: 'heart', mark: 'awning' },
    },
    { p: 'roll_door', at: [-9, 1, 0], o: { w: 4.25, h: 4.25, ribs: 3, role: 'door' }, row: [4, 6.5] },
    { p: 'move_field', at: [-9, 0, -1], o: { w: 28, d: 2, of: 'paving', up: 1 } },
    { p: 'awning', at: [-17, 6, 0], o: { w: 12, out: 2.5, drop: 1, stripes: 9 } },
    { p: 'awning', at: [-1, 6, 0], o: { w: 12, out: 2.5, drop: 1, stripes: 9 } },
    // Its windows are the holes a box is lifted by.
    { p: 'window', at: [-9, 5, 20], turn: 4, o: { w: 4, h: 1.75, frame: 'flat' }, row: [4, 7] },
    { p: 'window', at: [-24, 5, 10], turn: 2, o: { w: 4, h: 1.75, frame: 'flat' }, row: [2, 9.5] },
    { p: 'window', at: [6, 5, 14.5], turn: 6, o: { w: 4, h: 1.75, frame: 'flat' } },
    { p: 'window', at: [17, 2.5, 18], turn: 4, o: { w: 3, h: 1.5, frame: 'flat' }, row: [2, 8] },
    { p: 'roll_door', at: [-9, 0.1, 20], turn: 4, o: { w: 4, h: 3.5, ribs: 3 } },

    // The open one (its door and windows are where the others have their arrows).
    {
      p: 'move_parcel',
      at: [17, 0, 11],
      o: { w: 14, d: 14, h: 8, tape: 2, second: 'accent', open: true, marks: 'none' },
    },
    { p: 'civ_ball', at: [14, 6.5, 9], o: { r: 3, skin: 'awning' } },
    { p: 'civ_ball', at: [20, 6.5, 13.5], o: { r: 2.5, skin: 'sign' } },
    {
      p: 'move_parcel',
      at: [19.5, 7, 7.5],
      turn: 1,
      o: { w: 4, d: 4, h: 3.5, tape: 0.75, second: 'sign', marks: 'none' },
    },
    { p: 'door', at: [15, 0.1, 4], o: { w: 2, h: 3, leaves: 2 } },

    { p: 'move_lorry', at: [-18.75, 0.1, -7], o: { kind: 'box', l: 10, skin: 'awning', load: 'trim' } },
    { p: 'move_lorry', at: [-5.75, 0.1, -7], o: { kind: 'box', l: 10, skin: 'awning', load: 'trim' } },
    { p: 'move_lorry', at: [0.75, 0.1, -13], o: { kind: 'box', l: 10, skin: 'accent', load: 'trim' } },
    { p: 'move_lorry', at: [18, 0.1, -10], turn: 6, o: { kind: 'box', l: 10, skin: 'sign', load: 'trim' } },
    { p: 'civ_bays', at: [-9, 0.1, -8], o: { n: 4, w: 4, d: 8 } },
    { p: 'move_field', at: [20, 0, -20.5], o: { w: 16, d: 7, of: 'grass', up: 0.15 } },
    { p: 'move_field', at: [-20, 0, -21.5], o: { w: 16, d: 5, of: 'grass', up: 0.15 } },
    { p: 'civ_flag', at: [14, 0.1, -20], o: { h: 10, w: 3 } },
    { p: 'hedge', at: [20, 0.1, -23], o: { w: 14, h: 1.25 } },
    { p: 'hedge', at: [-20, 0.1, -23], o: { w: 14, h: 1.25 } },
    { p: 'tree_spot', at: [23, 0.1, -19.5] },
    { p: 'tree_spot', at: [-24, 0.1, -20.5] },
    { p: 'tree_spot', at: [0, 0.1, 22.5], row: [4, 14] },
  ],
};
export default recipe;
