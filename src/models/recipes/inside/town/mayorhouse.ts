import type { RoomRecipe } from '../../../../inside/recipe';
import { SHELF } from './_home';

/** The mayor's front room as the town gave it: bare boards, one bulb, and nothing quite straight. The rest is the player's. */
const room: RoomRecipe = {
  v: 1,
  id: 'mayorhouse',
  name: 'The mayor’s house',
  w: 7,
  d: 5.5,
  h: 3,
  floor: 'boards',
  paper: 'plain',
  paint: { wall: 'powder', wall2: 'cream', trim: 'snow', floor: 'pinewood', floor2: 'larch', wood: 'oak', metal: 'steel', one: 'lagoon', two: 'coral', three: 'sunflower' }, // prettier-ignore
  openings: [
    { kind: 'door', wall: 'front', along: 1.5, w: 1.1, h: 2.1, c: 'tomato' },
    { kind: 'window', wall: 'front', along: -1.4, w: 1.4, h: 1.2 },
    { kind: 'window', wall: 'left', along: 0, w: 1.3, h: 1.2 },
  ],
  also: ['mayorhouse-3', 'mayorhouse-4'],
  pieces: [
    { p: 'in_doormat', at: [1.5, 0, -2.35] },
    { p: 'in_pendant', at: [0, 0, 0], o: { drop: 0.7, kind: 'cone', skin: 'sunflower' } },
    { p: 'in_home_picture', wall: ['back', -2.5, 1.7] },
    { p: 'in_home_mouse', wall: ['back', -3.1, 0] },
    // (What is on it is worked out as somebody comes in: `homeRecipe`, src/home/rooms.ts.)
    { p: 'in_home_shelf', wall: ['back', 0.75, SHELF] },
  ],
};
export default room;
