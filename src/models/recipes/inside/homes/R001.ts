import type { RoomRecipe } from '../../../../inside/recipe';

/** The storybook cottage: its chimney has leant a bit in here too, and there is always cake. */
const room: RoomRecipe = {
  v: 1,
  id: 'R001',
  name: 'Storybook cottage',
  w: 7.2,
  d: 5.2,
  h: 2.8,
  floor: 'boards',
  paper: 'dado',
  paint: {
    wall: 'cream',
    wall2: 'sage',
    floor: 'pinewood',
    floor2: 'oak',
    wood: 'oak',
    one: 'lagoon',
    two: 'coral',
    three: 'sunflower',
    trim: 'snow',
  },
  openings: [
    { kind: 'door', wall: 'front', along: 1, w: 1.2, h: 2.2, top: 'arch', c: 'sunflower' },
    { kind: 'window', wall: 'front', along: -1.7, w: 1.6, h: 1.2 },
    { kind: 'window', wall: 'left', along: -0.15, w: 1.4, h: 1.15, up: 1.1 },
    { kind: 'window', wall: 'back', along: 2.35, w: 1.35, h: 1.2, up: 1.1 },
    { kind: 'window', wall: 'back', along: -2.55, up: 1.2, w: 0.95, h: 0.95, top: 'round' },
  ],
  pieces: [
    // The fire, and everybody's own chair by it.
    { p: 'in_fireplace', wall: ['back', -0.45], o: { bent: true, on: 'clock' } },
    { p: 'in_rug', at: [0.35, 0, 0.75], o: { w: 2.7, d: 1.8, kind: 'rings', round: true } },
    { p: 'in_armchair', at: [-0.95, 0, 1.05], deg: 58, o: { skin: 'two', pillow: 'three' } },
    { p: 'in_rocker', at: [1.95, 0, 1.15], deg: -58, o: { pillow: 'one' } },
    { p: 'in_cat', at: [0.5, 0.02, 0.8], deg: 30 },
    { p: 'in_side_table', at: [-1.35, 0, 1.95], o: { on: 'lamp' } },
    { p: 'in_picture', wall: ['back', -1.62, 1.75], o: { of: 'hen', w: 0.42, h: 0.42, wonky: true } },
    // A bed under the window.
    { p: 'in_bed', wall: ['right', -1.72], o: { w: 1.4, l: 1.8, pattern: 'patch' } },
    { p: 'in_curtains', wall: ['back', 2.35, 2.42], o: { w: 1.6, h: 1.4 } },
    { p: 'in_drawers', wall: ['right', -0.55], o: { w: 0.8, h: 0.75, on: 'flowers' } },
    // The kitchen.
    { p: 'in_counter', wall: ['left', -0.2], o: { w: 2, skin: 'sage', has: 'both' } },
    { p: 'in_fridge', wall: ['left', 1.45], o: { skin: 'three', who: 'cat' } },
    { p: 'in_shelf', wall: ['left', 1.45, 1.95], o: { w: 0.9, of: 'plates' } },
    { p: 'in_pegs', wall: ['left', -1.95], o: { n: 3 } },
    // Tea, with cake.
    {
      p: 'in_table',
      at: [-1.95, 0, -1.35],
      o: { w: 1.15, round: true, cloth: true, laid: 'cake', places: 3 },
    },
    { p: 'in_chair', at: [-1.05, 0, -1.3], deg: 90, o: { back: 'heart' } },
    { p: 'in_chair', at: [-2.85, 0, -1.3], deg: -90, o: { back: 'heart', seat: 'two' } },
    { p: 'in_pendant', at: [-1.95, 0, -1.35], o: { kind: 'teacup', drop: 0.75 } },
    { p: 'in_doormat', at: [1, 0, -2.2] },
    { p: 'in_plant', at: [3.2, 0, 2.2], o: { h: 0.5, kind: 2 }, when: ['!tiny'] },
  ],
};
export default room;
