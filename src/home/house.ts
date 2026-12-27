import type { Recipe, Use } from '../models/kit/recipe';
import { BELL, HOUSE, POND, SLIDE } from './plot';

/**
 * The mayor's house as the kit builds it, with and without what has been done to it: a small house of two storeys that
 * don't quite agree where the walls go. (That it leans is the game's doing, `leant` in src/render/leaning.ts.)
 */
export function mayorsHouse(id: string, name: string, has: { slide?: boolean; pond?: boolean }): Recipe {
  const { x, z, floor } = HOUSE;
  // Below, and above, where it stands out over the street and the garden.
  const [w, d] = [8, 7];
  const up = { x: x + 0.25, z: z - 0.25, w: 8.5, d: 8, h: 2.75 };
  const [front, back] = [z - d / 2, z + d / 2];
  const gable = floor + up.h;
  const on = (p: string, at: Use['at'], turn: number, o: Use['o']): Use => ({ p, at, turn, o });
  return {
    v: 1,
    id,
    name,
    w: 32,
    d: 24,
    paint: {
      wall: 'cream',
      wall_alt: 'peach',
      roof: 'teal',
      trim: 'snow',
      wood: 'oak',
      door: 'red',
      awning: 'red',
      sign: 'sunflower',
      accent: 'sky',
      metal: 'gunmetal',
    },
    pieces: [
      { p: 'ground', at: [0, 0, 0], o: { w: 32, d: 24, of: 'grass' } },
      {
        p: 'ground',
        at: [x - 1.25, 0, (front - 12) / 2],
        o: { w: 1.75, d: 12 + front, of: 'paving', layer: 1 },
      },

      // Downstairs: a door that is not in the middle, and two windows of two minds.
      { p: 'block', at: [x, 0, z], o: { w, d, h: floor } },
      { p: 'band', at: [x, 0, z], o: { w, d, style: 'plinth', h: 0.5, out: 0.15, skin: 'accent' } },
      on('door', [x - 1.25, 0.1, front], 0, { w: 1.25, h: 2.25, top: 'round', glass: 'light' }),
      on('stairs', [x - 1.25, 0, front], 0, { w: 2, n: 1, rise: 0.25, tread: 0.75, skin: 'paving' }),
      on('window', [x + 1.75, 0.95, front], 0, { w: 1.75, h: 1.25, bars: 'cross', sill: true }),
      on('flower_box', [x + 1.75, 0.55, front], 0, { w: 1.75, flowers: 'awning' }),
      on('window', [x + w / 2, 0.9, z + 1.25], 6, { w: 1.25, h: 1.5, bars: 'cross' }),
      on('window', [x - w / 2, 1.1, z], 2, { w: 1.25, h: 1.25, bars: 'cross' }),
      on('door', [x + 1, 0.1, back], 4, { w: 1, h: 2.25, glass: 'light' }),

      // Upstairs, by somebody else.
      { p: 'block', at: [up.x, floor, up.z], o: { w: up.w, d: up.d, h: up.h, skin: 'wall_alt' } },
      on('timbers', [up.x, floor, up.z - up.d / 2], 0, {
        w: up.w,
        h: up.h,
        bays: 4,
        braces: 'ends',
        peak: 0,
      }),
      on('timbers', [up.x, floor, up.z + up.d / 2], 4, {
        w: up.w,
        h: up.h,
        bays: 4,
        braces: 'ends',
        peak: 0,
      }),
      on('window', [up.x + 1.5, floor + 0.7, up.z - up.d / 2], 0, {
        w: 1.25,
        h: 1.5,
        bars: 'cross',
        shutters: true,
      }),
      on('window', [up.x - 2.25, floor + 0.95, up.z - up.d / 2], 0, { w: 1, h: 1, bars: 'cross' }),
      on('window', [up.x - up.w / 2, floor + 0.6, up.z - 0.75], 2, { w: 1.25, h: 1.5, bars: 'cross' }),
      on('window', [up.x + 0.75, floor + 0.75, up.z + up.d / 2], 4, { w: 1.5, h: 1.25, bars: 'cross' }),
      // (The one on the garden: it is the slide's, once there is one, and open as far as it goes.)
      on('window', [SLIDE.x, floor + 0.7, SLIDE.z], 6, has.slide ? { w: 1.5, h: 1.75, top: 'arch' } : { w: 1.25, h: 1.5, bars: 'cross', shutters: true }), // prettier-ignore
      { p: 'house_roof', at: [up.x, gable, up.z], o: { w: up.w, d: up.d, rise: 4, eave: 0.45, verge: 0.4, courses: 4, ends: 'wall_alt', edge: 'trim' } }, // prettier-ignore
      on('round_window', [up.x + 0.25, gable + 1.4, up.z - up.d / 2], 0, { r: 0.6, bars: 'cross' }),
      {
        p: 'again_crooked_chimney',
        at: [up.x - 2.5, gable + 0.9, up.z + 1.5],
        o: { w: 1, h: 4, bend: 0.65 },
      },
      on('hs_hanging_sign', [x - 3, 2.1, front], 0, { size: 0.75, shape: 'round' }),

      // The garden: grass, mostly, and room.
      { p: 'home_bell', at: [BELL.x, 0, BELL.z], o: { h: 1.75 } },
      ...(has.slide
        ? [on('home_slide', [SLIDE.x, 0, SLIDE.z], 6, { h: SLIDE.h, out: SLIDE.out, w: SLIDE.w })]
        : []),
      ...(has.pond
        ? [
            { p: 'civ_pond', at: [POND.x, 0.03, POND.z], o: { w: POND.w, d: POND.d, path: 0.75, pads: 4, wavy: 0.15 } } as Use, // prettier-ignore
            { p: 'seat', at: [POND.x + 1, 0.05, POND.z + 6], o: { w: 2 } } as Use,
          ]
        : []),
      { p: 'fence', at: [6.25, 0, -11.5], o: { w: 9.5, h: 1 }, row: [2, 9.5] },
      { p: 'fence', at: [-12.75, 0, -11.5], o: { w: 6, h: 1 } },
      { p: 'hedge', at: [15.5, 0, 0], turn: 2, o: { w: 22.5, h: 1.25 } },
      { p: 'hedge', at: [-15.5, 0, 0], turn: 2, o: { w: 22.5, h: 1.25 } },
      { p: 'hedge', at: [0, 0, 11.5], o: { w: 23, h: 1.25 }, row: [1, 1] },
      { p: 'flower_bed', at: [-4.25, 0.03, -9.75], o: { w: 5, d: 0.75 } },
      { p: 'topiary', at: [-11.5, 0, -4.5], o: { shape: 'ball', r: 0.6, h: 1.5 } },
      { p: 'washing', at: [4, 0, 9], o: { w: 4.5, n: 5 } },
      { p: 'tree_spot', at: [12.5, 0, 9] },
      { p: 'tree_spot', at: [-12.75, 0, 9] },
      { p: 'tree_spot', at: [12.75, 0, -8.25] },
    ],
  };
}
