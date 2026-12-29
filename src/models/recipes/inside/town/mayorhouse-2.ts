import type { RoomRecipe } from '../../../../inside/recipe';
import { STARS } from './_home';

/**
 * The mayor's bedroom, as the town gave it: a window on the garden, and one picture, of the same boat. (Filed under the
 * design with the slide, which begins in it: `homeRecipe`, src/home/rooms.ts.)
 */
const room: RoomRecipe = {
  v: 1,
  id: 'mayorhouse-2',
  name: 'The mayor’s bedroom',
  w: 6,
  d: 5,
  h: 2.75,
  floor: 'boards',
  paper: 'dots',
  paint: {
    wall: 'butter',
    wall2: 'cream',
    trim: 'snow',
    floor: 'larch',
    floor2: 'pinewood',
    wood: 'oak',
    // (As in the pictures one buys by, `USUAL_PAINT`: a red sofa came out of the tray yellow.)
    metal: 'steel',
    one: 'lagoon',
    two: 'coral',
    three: 'sunflower',
  },
  openings: [
    { kind: 'door', wall: 'front', along: -1.75, w: 1, h: 2.05, c: 'oak' },
    { kind: 'window', wall: 'front', along: 1.25, w: 1.2, h: 1.1 },
    { kind: 'window', wall: 'left', along: 0, w: 1.3, h: 1.3 },
  ],
  pieces: [
    { p: 'in_doormat', at: [-1.75, 0, -2.1] },
    { p: 'in_pendant', at: [-0.4, 0, 0], o: { drop: 0.5, kind: 'cone', skin: 'one' } },
    { p: 'in_home_picture', wall: ['back', 2.1, 1.65], o: { again: true } },
    { p: 'in_home_stars', wall: ['back', -0.7, STARS] },
  ],
};
export default room;
