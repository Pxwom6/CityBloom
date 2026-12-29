import type { FindDoing } from './find';
import { TeapotPlay } from './teapotPlay';
import { Steaming } from './teapotSteam';

/** The giant's teapot, from down there: a thumb on its steam; and then a lid to lift, and a cup to pour. */
export const teapot: FindDoing = {
  free: (street, effects, view) => new Steaming(street, effects, view),
  play: (street, effects) => new TeapotPlay(street, effects),
};
