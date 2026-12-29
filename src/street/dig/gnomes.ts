import { Army } from '../../render/dig/army';
import { Brushing } from './brushing';
import type { FindDoing } from './find';
import { Watching } from './watching';

/** The gnomes, from down there: a brush for the earth on them, and they only move when nobody looks. */
export const gnomes: FindDoing = {
  free: (street, effects, view) => new Brushing(street, effects, view),
  play: (street) => {
    const watching = new Watching((words) => street.say(words));
    return {
      frame(dt, { show, ...o }) {
        if (show instanceof Army) watching.frame(dt, { army: show, ...o });
      },
    };
  },
};
