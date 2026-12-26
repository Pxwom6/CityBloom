import type { Setting } from '../models/kit/settings';
import type { Dye } from './colours';
import type { Floor } from './shell';
import type { Nook, NookKind, OpeningGiven, RoomRecipe, RoomUse, WallName, When } from './recipe';
import { SPECIAL, TRADES, type LayoutName, type SpecialName } from './trades';

/**
 * A room for a building that has none of its own: one of two dozen plain layouts, filled with the building's trade
 * (`trades.ts`), turned to the left or to the right. The rules every one of them keeps, and a room made by hand should
 * too: what is tall stands at the back and the sides, what is low in front; the way from the door in is clear;
 * nothing hangs on the front wall, which is never seen; three things at least answer a tap.
 */

type O = Record<string, Setting>;
/** On the floor: across (+ is the left of the picture), and back from the middle. */
const on = (p: string, x: number, z: number, deg = 0, o: O = {}, when?: When[]): RoomUse => ({
  p,
  at: [x, 0, z],
  deg,
  o,
  ...(when ? { when } : {}),
});
/** Against a wall, or (with `up`) on it. */
const by = (p: string, wall: WallName, along: number, o: O = {}, up = 0): RoomUse => ({
  p,
  wall: [wall, along, up],
  o,
});
const nook = (n: NookKind, x: number, z: number, deg = 0): Nook => ({ nook: n, at: [x, 0, z], deg });
const nookBy = (n: NookKind, wall: WallName, along: number, up = 0): Nook => ({
  nook: n,
  wall: [wall, along, up],
});
const window = (wall: WallName, along: number, w = 1.4, more: Partial<OpeningGiven> = {}): OpeningGiven => ({
  kind: 'window',
  wall,
  along,
  w,
  ...more,
});
const door = (along = 0, more: Partial<OpeningGiven> = {}): OpeningGiven => ({
  kind: 'door',
  wall: 'front',
  along,
  c: 'two',
  ...more,
});

interface Goods {
  of: string;
  and: string;
  special: SpecialName | '';
  giant: number;
  roll: number;
}
type Dressed = Omit<RoomRecipe, 'v' | 'id' | 'name'>;

/** The one thing only this room has, at a spot about 1.8 m across. Things with a back stand against the back wall. */
const special = (g: Goods, x: number, z: number, deg = 0): RoomUse[] =>
  g.special ? [{ ...(SPECIAL[g.special] as Pick<RoomUse, 'p' | 'o'>), at: [x, 0, z], deg }] : [];
/** One of its goods, far too big. */
const giant = (g: Goods, x: number, z: number, most = 9, more: O = {}): RoomUse[] =>
  g.giant && g.of !== 'none'
    ? [on('in_giant', x, z, 0, { of: g.of, s: Math.min(most, g.giant), i: g.roll % 3, ...more })]
    : [];
const and = (g: Goods) => (g.and === 'none' ? g.of : g.and);

const LAYOUT: Record<LayoutName, (g: Goods) => Dressed> = {
  // ---- homes

  cottage: (g) => {
    const fire = g.roll % 3 !== 0;
    return {
      w: 7.2,
      d: 5.2,
      h: 2.8,
      floor: (['boards', 'parquet', 'boards'] as const)[g.roll % 3],
      paper: (['dado', 'stripes', 'plain', 'dots'] as const)[g.roll % 4],
      openings: [
        door(1, { h: 2.1 }),
        window('front', -1.7),
        window('left', -0.15, 1.4, { h: 1.15, up: 1.1 }),
        window('back', 2.3, 1.35, { h: 1.2, up: 1.1 }),
        ...(fire ? [] : [window('back', -0.4, 1.6)]),
      ],
      pieces: [
        ...(fire
          ? [
              by('in_fireplace', 'back', -0.45, {
                on: (['clock', 'things', 'candles'] as const)[g.roll % 3]!,
                skin: g.roll % 2 ? 'brick' : 'stone',
              }),
            ]
          : [
              by('in_sofa', 'back', -0.4, { w: 1.9 }),
              by('in_curtains', 'back', -0.4, { w: 1.8, h: 1.3 }, 2.3),
            ]),
        on('in_rug', 0.35, 0.7, 0, {
          w: 2.6,
          d: 1.7,
          kind: (['rings', 'border', 'heart', 'check'] as const)[g.roll % 4]!,
          round: g.roll % 2 === 0,
        }),
        on('in_armchair', -0.95, 1.0, 58),
        ...(fire
          ? [
              on('in_armchair', 1.75, 1.1, -58, { skin: 'three', pillow: 'one' }, ['!old']),
              on('in_rocker', 1.8, 1.1, -58, {}, ['old']),
            ]
          : [on('in_table', 0.4, 0.7, 0, { w: 1, d: 0.6, h: 0.42, places: 2 })]),
        nook('pet', 0.5, fire ? 0.7 : -0.2, 30),
        nook('small', -1.45, 2.05),
        {
          p: 'in_bed',
          wall: ['right', -1.72],
          o: { w: 1.4, l: 1.8, pattern: (['patch', 'stripes', 'dots'] as const)[g.roll % 3]! },
        },
        by('in_curtains', 'back', 2.3, { w: 1.6, h: 1.4 }, 2.42),
        nookBy('bed', 'right', -0.05),
        by('in_counter', 'left', -0.2, {
          w: 2,
          skin: (['sage', 'one', 'snow', 'powder'] as const)[g.roll % 4]!,
          has: 'both',
        }),
        by('in_fridge', 'left', 1.5, { who: (['cat', 'food', 'food', 'penguin'] as const)[g.roll % 4]! }),
        by('in_pegs', 'left', -1.95, { n: 3 }),
        nook('table', -1.9, -1.45),
        on('in_pendant', -1.9, -1.45, 0, {
          drop: 0.7,
          kind: (['cone', 'ball', 'paper', 'star'] as const)[g.roll % 4]!,
        }),
        nookBy('fond', 'back', -2.25),
        on('in_doormat', 1, -2.2),
      ],
    };
  },

  flat: (g) => ({
    w: 8.2,
    d: 5,
    h: 2.7,
    floor: (['parquet', 'boards', 'carpet'] as const)[g.roll % 3],
    paper: (['plain', 'half', 'stripes', 'dots'] as const)[Math.floor(g.roll / 3) % 4],
    openings: [
      door(-0.2, { h: 2.1 }),
      window('back', 0.35, 3, { h: 1.7, up: 0.55, bars: 'middle' }),
      window('left', 0.4, 1.2, { h: 1.1, up: 1.15 }),
    ],
    pieces: [
      // The sofa has its back to us: the town is the picture.
      on('in_rug', -0.35, 0.55, 0, {
        w: 2.8,
        d: 1.9,
        kind: (['border', 'stripes', 'dots', 'plain'] as const)[g.roll % 4]!,
        a: 'three',
      }),
      on('in_sofa', -0.35, -0.5, 180, { w: 1.9 }),
      on('in_table', -0.35, 0.6, 0, {
        w: 1,
        d: 0.6,
        h: 0.4,
        places: 2,
        laid: (['tea', 'cake', 'none'] as const)[g.roll % 3]!,
      }),
      on('in_beanbag', 1.15, 0.95, -50, { skin: 'two' }, ['!old']),
      on('in_armchair', 1.2, 0.95, -50, {}, ['old']),
      on('in_floor_lamp', -1.35, 2.05, 30, { kind: (['shade', 'arc', 'globe'] as const)[g.roll % 3]! }),
      nook('pet', 0.6, 1.65, 40),
      by('in_curtains', 'back', 0.35, { w: 3.3, h: 1.9, kind: 'drawn back' }, 2.36),
      // The kitchen along one side, everybody's things along the other.
      by('in_counter', 'left', 0.4, {
        w: 2.2,
        has: 'both',
        skin: (['snow', 'one', 'sage'] as const)[g.roll % 3]!,
      }),
      by('in_fridge', 'left', 2.05, {
        who: (['food', 'cat', 'food', 'penguin', 'food'] as const)[g.roll % 5]!,
      }),
      by('in_pegs', 'left', -1.75, { n: 2 }),
      nook('table', 1.95, -1.3),
      {
        p: 'in_bed',
        wall: ['right', -1.55],
        o: {
          w: 1.4,
          l: 1.8,
          head: (['cushion', 'round', 'bars'] as const)[g.roll % 3]!,
          pattern: (['stripes', 'plain', 'dots', 'patch'] as const)[g.roll % 4]!,
        },
      },
      nookBy('bed', 'right', 0.35),
      nookBy('picture', 'right', -1.55, 1.7),
      nookBy('fond', 'back', -2.5),
      nookBy('fond', 'right', 1.85),
      on('in_doormat', -0.2, -2.15),
    ],
  }),

  grand: (g) => ({
    w: 9,
    d: 6,
    h: 3.3,
    floor: 'parquet',
    paper: (['dado', 'stripes'] as const)[g.roll % 2],
    openings: [
      door(0, { w: 1.5, h: 2.5, top: 'arch' }),
      window('back', -2.9, 1.3, { h: 2, up: 0.55, top: 'arch' }),
      window('back', 2.9, 1.3, { h: 2, up: 0.55, top: 'arch' }),
      window('left', 0.4, 1.3, { h: 2, up: 0.55, top: 'arch' }),
    ],
    pieces: [
      by('in_fireplace', 'back', 0, { skin: 'snow', top: 'snow', on: 'candles' }),
      by('in_curtains', 'back', -2.9, { w: 1.7, h: 2.2, kind: 'pelmet' }, 2.75),
      by('in_curtains', 'back', 2.9, { w: 1.7, h: 2.2, kind: 'pelmet' }, 2.75),
      on('in_rug', 0, 0.7, 0, { w: 3.8, d: 2.4, kind: 'border' }),
      on('in_sofa', 1.75, 0.8, -90, { w: 1.9 }),
      on('in_armchair', -1.55, 1.3, 70),
      on('in_armchair', -1.6, 0.2, 100, { skin: 'three', pillow: 'one' }),
      on('in_table', 0, 0.75, 0, { w: 1.1, round: true, h: 0.44, laid: 'cake', places: 3 }),
      nook('pet', -0.7, 1.75, 20),
      on('in_pendant', 0, 0.7, 0, { kind: 'star', drop: 0.8 }),
      nookBy('picture', 'back', -1.55, 1.9),
      nookBy('picture', 'back', 1.55, 1.9),
      by('in_bookcase', 'left', 2.1, { w: 1.4, h: 2.3 }),
      nook('table', 2.8, -1.7),
      by('in_drawers', 'left', -1.6, { w: 1.2, on: 'flowers' }),
      { p: 'in_bed', wall: ['right', -1.7], o: { w: 1.7, l: 2, head: 'cushion', pattern: 'plain' } },
      nookBy('bed', 'right', 0.3),
      nookBy('fond', 'back', -2.9),
      nookBy('fond', 'right', 1.95),
      on('in_doormat', 0, -2.55, 0, { w: 1.4, skin: 'two' }),
    ],
  }),

  // ---- shops

  shop: (g) => ({
    w: 7.6,
    d: 5.2,
    h: 3,
    floor: (['check', 'boards', 'tiles'] as const)[g.roll % 3],
    paper: (['half', 'dado', 'stripes', 'planks'] as const)[g.roll % 4],
    openings: [
      door(0, { glass: true, w: 1.3 }),
      window('front', -2.4, 1.9, { h: 1.7, up: 0.5, bars: 'none' }),
      window('front', 2.4, 1.9, { h: 1.7, up: 0.5, bars: 'none' }),
      window('left', 0.9, 1.3, { up: 1.2, h: 1.1 }),
    ],
    pieces: [
      by('in_shelves', 'back', -1.35, { w: 2.3, of: g.of, and: g.and, h: 1.9 }),
      by('in_shelves', 'back', 1.2, { w: 2.1, of: and(g), and: g.of, h: 1.9 }),
      by(
        'in_neon',
        'back',
        -0.1,
        { of: (['star', 'heart', 'ring', 'arrow'] as const)[g.roll % 4]!, s: 0.7 },
        2.45,
      ),
      ...special(g, -2.5, 0.45, 35),
      on('in_till', 2.35, 0.2, -48, { front: (['planks', 'dots', 'star'] as const)[g.roll % 3]! }),
      on('in_rug', 0, -0.9, 0, {
        w: 2.2,
        d: 1.5,
        kind: (['dots', 'star', 'border'] as const)[g.roll % 3]!,
        round: true,
      }),
      on('in_island', 0.1, 0.75, 0, {
        of: g.of,
        and: g.and,
        kind: (['table', 'steps', 'crates'] as const)[g.roll % 3]!,
        w: 1.4,
      }),
      ...giant(g, -2.6, -1.5, 5),
      on('in_island', 2.5, -1.65, 0, { of: and(g), kind: 'barrel' }),
      by('in_menu', 'left', -1.2, { w: 1, h: 0.7, of: g.of }, 1.65),
      by('in_flag', 'back', 0, { w: 7 }, 2.85),
      on('in_pendant', 0.1, 0.4, 0, { kind: 'cone', drop: 0.7 }),
      on('in_plant', 3.2, 2.0, 0, { h: 1, kind: g.roll % 5 }),
      on('in_doormat', 0, -2.2),
    ],
  }),

  cafe: (g) => ({
    w: 8.2,
    d: 5.4,
    h: 3,
    floor: 'check',
    paper: (['half', 'stripes', 'tiles'] as const)[g.roll % 3],
    openings: [
      door(0, { glass: true, w: 1.3 }),
      window('front', -2.5, 2.2, { h: 1.6, up: 0.6, bars: 'none' }),
      window('front', 2.5, 2.2, { h: 1.6, up: 0.6, bars: 'none' }),
      window('right', 0.3, 1.8, { h: 1.4, up: 0.85 }),
      window('left', 0.6, 1.3, { h: 1.2, up: 1.1 }),
    ],
    pieces: [
      on('in_glass_case', 1.5, 1.05, 0, { w: 2, of: g.of, and: and(g) }),
      on('in_till', -0.25, 1.05, 0, { w: 1.4, front: 'dots' }),
      { p: 'in_coffee_machine', at: [-0.45, 0.98, 1.1] },
      by('in_shelves', 'back', -0.4, { w: 1.6, of: and(g), h: 1.6 }),
      by('in_menu', 'back', -2.1, { w: 1.7, h: 0.95, of: g.of }, 1.85),
      ...giant(g, 3.35, 1.9, 6),
      ...special(g, -3.2, 1.75, 30),
      on('in_table', -2.1, -0.35, 0, { w: 0.85, round: true, places: 2, laid: 'cake' }),
      on('in_chair', -1.35, -0.35, 90, { back: 'round' }),
      on('in_chair', -2.85, -0.35, -90, { back: 'round', seat: 'two' }),
      on('in_table', 2.3, -0.9, 0, { w: 0.85, round: true, places: 2 }),
      on('in_chair', 3.05, -0.9, -90, { back: 'round' }),
      on('in_chair', 1.55, -0.9, 90, { back: 'round', seat: 'two' }),
      on('in_table', -2.4, -1.9, 0, { w: 0.85, round: true, places: 2 }),
      on('in_chair', -1.65, -1.9, 90, { back: 'round' }),
      on('in_chair', -3.15, -1.9, -90, { back: 'round', seat: 'two' }),
      on('in_pendant', -2.1, -0.35, 0, { kind: 'teacup', drop: 0.8 }),
      on('in_pendant', 2.3, -0.9, 0, { kind: 'teacup', drop: 0.8, skin: 'one' }),
      by('in_fairy_lights', 'back', 0, { w: 7.6 }, 2.8),
      on('in_plant', 3.5, -2.1, 0, { h: 1, kind: g.roll % 5 }),
      on('in_doormat', 0, -2.3),
    ],
  }),

  store: (g) => ({
    w: 11,
    d: 6.6,
    h: 3.4,
    floor: (['tiles', 'parquet', 'check'] as const)[g.roll % 3],
    paper: (['plain', 'dado', 'stripes'] as const)[g.roll % 3],
    openings: [
      door(0, { glass: true, w: 2, h: 2.5 }),
      window('front', -3.6, 2.8, { h: 2, up: 0.4, bars: 'none' }),
      window('front', 3.6, 2.8, { h: 2, up: 0.4, bars: 'none' }),
      window('back', 3.9, 1.5, { h: 1.7, up: 1, top: 'arch' }),
      window('back', -3.9, 1.5, { h: 1.7, up: 1, top: 'arch' }),
    ],
    pieces: [
      by('in_shelves', 'back', -1.4, { w: 2.4, of: g.of, and: g.and }),
      by('in_shelves', 'back', 1.4, { w: 2.4, of: and(g), and: g.of }),
      by('in_neon', 'back', 0, { of: (['star', 'heart', 'bolt'] as const)[g.roll % 3]!, s: 0.8 }, 2.7),
      on('in_rail', 3.9, 0.9, -20, { of: (['coats', 'dresses', 'shirts'] as const)[g.roll % 3]! }),
      on('in_mannequin', 2.75, 1.9, -15, { kind: 'coat', skin: 'one' }),
      ...special(g, -4.1, 1.3, 25),
      on('in_island', -1.9, 0.3, 0, { of: g.of, and: g.and, kind: 'steps', w: 1.5, d: 1.1 }),
      on('in_island', 1.6, 0.3, 0, { of: and(g), and: g.of, kind: 'table', w: 1.5 }),
      ...giant(g, 0, 0.9, 7, { on: true }),
      on('in_glass_case', -3.7, -1, 90, { w: 1.6, of: and(g) }),
      on('in_till', 3.9, -1.3, -90, { w: 1.6 }),
      on('in_trolley', 1.9, -1.9, 40),
      by('in_flag', 'left', 0, { w: 4.6, kind: 'banners' }, 2.9),
      by('in_flag', 'right', 0, { w: 4.6, kind: 'banners' }, 2.9),
      on('in_pendant', -2.6, 0, 0, { kind: 'ball', drop: 0.7, skin: 'butter' }),
      on('in_pendant', 2.6, 0, 0, { kind: 'ball', drop: 0.7, skin: 'butter' }),
      on('in_plant', -4.8, -2.55, 0, { h: 1.2, kind: g.roll % 5 }),
      on('in_plant', 4.75, 2.6, 0, { h: 1.2, kind: (g.roll + 2) % 5 }),
      on('in_doormat', 0, -2.9, 0, { w: 1.9 }),
    ],
  }),

  gallery: (g) => ({
    w: 8.4,
    d: 5.6,
    h: 3.4,
    floor: 'parquet',
    paper: 'plain',
    openings: [
      door(2.6, { glass: true }),
      window('front', -1.6, 3, { h: 2.2, up: 0.4, bars: 'none' }),
      window('left', 0, 1.6, { h: 1.8, up: 1, bars: 'none' }),
    ],
    pieces: [
      by('in_picture', 'back', -2.6, { of: 'sea', w: 1.6, h: 1.2, frame: 'gold' }, 1.75),
      by('in_picture', 'back', 0, { of: 'cat', w: 1.4, h: 1.7, frame: 'gold' }, 1.8),
      by('in_picture', 'back', 2.4, { of: 'mountain', w: 1.7, h: 1.2, frame: 'gold' }, 1.75),
      by('in_picture', 'right', -0.9, { of: 'fruit', w: 1.2, h: 1, frame: 'gold' }, 1.7),
      by('in_picture', 'right', 0.9, { of: 'moon', w: 1, h: 1, frame: 'gold', wonky: true }, 1.7),
      ...giant(g, 0.9, 0.2, 8, { on: true }),
      on('in_giant', -2.1, 0.4, 0, { of: 'ducks', s: 5, on: true }),
      ...special(g, 3.1, 1.2, -30),
      on('in_bench', -0.6, -1.5, 180, { w: 1.8 }),
      on('in_floor_lamp', 3.7, 2.3, 0, { kind: 'arc' }),
      on('in_till', -3.2, -0.7, 90, { w: 1.1, kind: 'plain', front: 'plain' }),
      on('in_plant', 3.5, -2.1, 0, { h: 1.2, kind: 0 }),
      on('in_doormat', 2.6, -2.4),
    ],
  }),

  hall: (g) => ({
    w: 10,
    d: 8,
    h: 3.8,
    dim: 0.45,
    floor: 'carpet',
    paper: 'dado',
    openings: [door(0, { w: 1.8, h: 2.5, c: 'gold' })],
    pieces: [
      ...(g.special === 'stage'
        ? [
            by('in_stage', 'back', 0, { w: 6.4, d: 1.9, h: 3 }),
            {
              p: g.of === 'none' ? 'in_mannequin' : 'in_giant',
              at: [0, 0.24, 3],
              o: g.of === 'none' ? { kind: 'crown' } : { of: g.of, s: Math.min(7, g.giant || 5) },
            } as RoomUse,
            { p: 'in_piano', at: [-1.9, 0.24, 2.9], deg: 20 } as RoomUse,
          ]
        : [
            by(
              'in_screen',
              'back',
              0,
              { w: 5.4, h: 2.3, of: (['rocket', 'boat', 'cat', 'moon'] as const)[g.roll % 4]! },
              2.1,
            ),
            by('in_curtains', 'back', 0, { w: 6.6, h: 3.4, kind: 'pelmet' }, 3.45),
          ]),
      on('in_seats', 0, 0.1, 0, { n: 9, rows: 3, kind: 'cinema' }),
      ...(g.of === 'none'
        ? []
        : [
            on('in_glass_case', 3.5, -2.5, 180, { w: 1.6, of: g.of, and: and(g) }),
            on('in_giant', -3.9, -2.6, 0, { of: g.of, s: 4.5 }),
          ]),
      by('in_neon', 'left', -1, { of: 'star', s: 1 }, 2.2),
      by('in_neon', 'right', 1, { of: 'star', s: 1 }, 2.2),
      by('in_picture', 'left', 1.6, { of: 'heart', w: 0.9, h: 1.2, frame: 'gold' }, 1.6),
      by('in_picture', 'right', -1.6, { of: 'fish', w: 0.9, h: 1.2, frame: 'gold' }, 1.6),
      on('in_doormat', 0, -3.6, 0, { w: 1.8, skin: 'two' }),
    ],
  }),

  // ---- offices

  office: (g) => ({
    w: 9.6,
    d: 6,
    h: 3,
    floor: (['carpet', 'parquet', 'carpet'] as const)[g.roll % 3],
    paper: (['plain', 'half', 'planks'] as const)[g.roll % 3],
    openings: [
      door(0.4, { glass: true, w: 1.5 }),
      window('back', -2.7, 3, { h: 1.6, up: 0.85, bars: 'middle' }),
      window('back', 2.3, 3, { h: 1.6, up: 0.85, bars: 'middle' }),
      window('left', 0.6, 1.8, { h: 1.6, up: 0.85, bars: 'middle' }),
    ],
    pieces: [
      on('in_desk', 2.9, 1.7, 0, { on: 'computer' }),
      on('in_desk', 0.8, 1.7, 0, {
        on: (['papers', 'typewriter', 'plans'] as const)[g.roll % 3]!,
        seat: 'two',
      }),
      on('in_desk', 2.9, -0.7, 0, { on: 'computer', seat: 'three' }),
      ...giant(g, -0.9, 0.3, 6, { on: true }),
      ...(g.special === 'cell' ? [by('in_cell', 'back', 3.05)] : special(g, -3.3, -0.5, 20)),
      by('in_files', 'back', -0.1, { n: 2 }),
      by(
        'in_clock',
        'back',
        -0.1,
        { kind: (['round', 'cat', 'cuckoo'] as const)[g.roll % 3]!, r: 0.26 },
        1.9,
      ),
      by('in_water_cooler', 'right', 2.1),
      by('in_shelves', 'right', -1.9, {
        w: 1.4,
        of: g.of === 'none' ? 'papers' : g.of,
        and: 'books',
        h: 1.6,
      }),
      on('in_chart', 0.55, -1.7, -20, { of: (['up', 'pie', 'plan', 'map'] as const)[g.roll % 4]! }),
      on('in_plant', 4.3, 2.5, 0, { h: 0.9, kind: g.roll % 5 }),
      on('in_plant', 4.15, -2.35, 0, { h: 1.1, kind: (g.roll + 3) % 5 }),
      by('in_menu', 'left', -1.4, { w: 1.3, h: 0.8 }, 1.7),
      on('in_pendant', 2.9, 0.4, 0, { kind: 'ball', drop: 0.5, skin: 'butter' }),
      on('in_doormat', 0.4, -2.6, 0, { w: 1.4 }),
    ],
  }),

  lobby: (g) => ({
    w: 9.6,
    d: 6.2,
    h: 3.6,
    floor: 'check',
    paper: 'dado',
    openings: [
      door(0, { glass: true, w: 1.8, h: 2.6, top: 'arch' }),
      window('back', -3.4, 1.4, { h: 2.1, up: 0.7, top: 'arch' }),
      window('back', 3.4, 1.4, { h: 2.1, up: 0.7, top: 'arch' }),
      window('left', 0.6, 1.4, { h: 2.1, up: 0.7, top: 'arch' }),
    ],
    pieces: [
      on('in_till', 0, 1.7, 0, { w: 2.8, kind: 'old', front: 'star' }),
      by('in_shelves', 'back', 0, { w: 2.2, h: 1.5, of: g.of, and: 'cups' }),
      by('in_clock', 'back', 0, { r: 0.42 }, 2.45),
      on('in_rug', 0, -0.9, 0, { w: 3.6, d: 2.4, kind: 'star', round: true }),
      ...giant(g, 0, -0.5, 7, { on: true }),
      on('in_sofa', 3.3, -0.9, -90, { w: 1.8 }),
      on('in_armchair', 2.9, 0.9, -30),
      on('in_side_table', 3.9, 0.5, 0, { on: 'flowers' }),
      ...special(g, -3.4, 0.9, 30),
      on('in_armchair', -3.2, -1.7, 80, { skin: 'three', pillow: 'one' }),
      on('in_giant', -2.4, 1.9, 0, { of: 'suitcases', s: 2.4 }),
      on('in_pendant', 0, -0.4, 0, { kind: 'star', drop: 0.8 }),
      by('in_curtains', 'back', -3.4, { w: 1.8, h: 2.3, kind: 'pelmet' }, 3),
      by('in_curtains', 'back', 3.4, { w: 1.8, h: 2.3, kind: 'pelmet' }, 3),
      on('in_plant', 4.05, 2.45, 0, { h: 1.3, kind: 0 }),
      on('in_bell', 1, 1.6, 0, { r: 0.12, drop: 1.7, rope: 0 }),
      on('in_doormat', 0, -2.7, 0, { w: 1.7, skin: 'two' }),
    ],
  }),

  // ---- making things

  craft: (g) => ({
    w: 8.4,
    d: 5.6,
    h: 3.2,
    floor: 'stone',
    paper: (['planks', 'brick'] as const)[g.roll % 2],
    openings: [
      door(0.6, { w: 1.7, h: 2.4 }),
      window('back', 2.7, 1.6, { h: 1.2, up: 1.1, bars: 'grid' }),
      window('left', 0.2, 1.8, { h: 1.2, up: 1.2, bars: 'grid' }),
    ],
    pieces: [
      by('in_workbench', 'back', -1.9, { w: 2.4, of: g.of }),
      by('in_shelves', 'back', 0.75, { w: 1.7, of: g.of, and: g.and, h: 1.8 }),
      ...special(g, -3.0, 0.2, 30),
      ...giant(g, 0.5, 0.35, 8),
      by('in_workbench', 'left', 0.2, { w: 2, of: and(g), tools: false }),
      by('in_pegs', 'left', 2, { n: 2, of: 'aprons' }),
      on('in_pallet', 3.2, -1.9, 10, { n: 5, of: g.of }),
      on('in_island', -2.6, -1.7, 0, { of: g.of, and: g.and, kind: 'crates', w: 1.3 }),
      on('in_stool', -1.9, 1.35, 0, { kind: 'wood' }),
      by('in_menu', 'back', -3.7, { w: 0.8, h: 0.7, of: g.of }, 1.8),
      on('in_pendant', -1.9, 1.3, 0, { kind: 'cone', drop: 1 }),
      on('in_pendant', 1.6, 0.4, 0, { kind: 'cone', drop: 1, skin: 'one' }),
      nook('pet', 1.9, -1.2, 20),
      on('in_doormat', 0.6, -2.4, 0, { w: 1.5 }),
    ],
  }),

  farm: (g) => ({
    w: 8.8,
    d: 5.8,
    h: 3.4,
    floor: 'boards',
    paper: 'planks',
    openings: [
      door(0, { w: 2.2, h: 2.6 }),
      window('back', -2.6, 1.3, { h: 1, up: 1.4 }),
      window('back', 2.6, 1.3, { h: 1, up: 1.4 }),
      window('left', 0, 1.3, { h: 1, up: 1.4 }),
    ],
    pieces: [
      by('in_shelves', 'back', 0, { w: 2.2, of: g.of, and: g.and, h: 1.7 }),
      on('in_island', -2.5, 1.4, 20, { of: g.of, and: g.and, kind: 'crates', w: 1.9 }),
      ...special(g, 3.0, 1.2, -30),
      ...giant(g, 0.4, 0.25, 8),
      on('in_pallet', 3.6, -1.4, 0, { n: 6, shape: 'sacks' }),
      on('in_island', 2.2, -2, 0, { of: and(g), kind: 'barrel' }),
      on('in_island', -3.6, -0.6, 0, { of: g.of, kind: 'barrel' }),
      on('in_giant', -1.5, -0.6, 30, { of: 'hens', s: 1.8, turn: false }),
      on('in_giant', -2.2, -1.6, -40, { of: 'hens', s: 1.6, i: 1, turn: false }),
      on('in_giant', 1.35, -0.9, 80, { of: 'hens', s: 1.7, i: 2, turn: false }),
      by('in_pegs', 'left', -1.9, { n: 3, of: 'hats' }),
      by('in_menu', 'right', 0.6, { w: 1.1, h: 0.8, of: g.of }, 1.7),
      on('in_dog', -3.7, 0.6, 60, { basket: true, pose: 'asleep' }),
      on('in_pendant', 0, 0.4, 0, { kind: 'cone', drop: 1.1 }),
      by('in_flag', 'back', 0, { w: 7.6 }, 3),
      on('in_doormat', 0, -2.5, 0, { w: 1.8 }),
    ],
  }),

  works: (g) => ({
    w: 12.4,
    d: 7,
    h: 3.8,
    floor: 'concrete',
    paper: (['half', 'brick'] as const)[g.roll % 2],
    openings: [
      door(-3.6, { w: 1.6, h: 2.4 }),
      window('back', -3.9, 2.6, { h: 1.3, up: 2, bars: 'grid' }),
      window('back', 0, 2.6, { h: 1.3, up: 2, bars: 'grid' }),
      window('back', 3.9, 2.6, { h: 1.3, up: 2, bars: 'grid' }),
      window('left', 0.5, 2, { h: 1.3, up: 2, bars: 'grid' }),
    ],
    pieces: [
      // The belt, through two machines, from the raw end to the boxes.
      on('in_belt', 0, 1.3, 0, { w: 9.4, of: g.of, n: 11, slow: 14 }),
      on('in_machine', 2.7, 1.3, 0, {
        kind: (['press', 'wrapper', 'boiler'] as const)[g.roll % 3]!,
        w: 1.5,
        h: 2.1,
        over: 0.74,
        skin: 'two',
      }),
      on('in_machine', -1.6, 1.3, 0, {
        kind: (['wrapper', 'oven', 'press'] as const)[g.roll % 3]!,
        w: 1.5,
        h: 2.1,
        over: 0.74,
        skin: 'three',
      }),
      by('in_pipes', 'back', -3.9, { w: 3 }, 0.55),
      by('in_shelves', 'back', 5.1, { w: 1.6, of: g.of, and: g.and }),
      on('in_pallet', -5.4, 1.5, 0, { n: 8, of: g.of }),
      on('in_pallet', -5.3, -0.3, 12, { n: 5 }),
      ...special(g, 3.7, -1.15, -15),
      ...giant(g, -0.1, -0.9, 7, { on: true }),
      by('in_panel', 'right', 2.1, { w: 1.4 }),
      on('in_panel', -3.4, -1.4, 160, { w: 1.6 }),
      on('in_island', 1.9, -2.2, 0, { of: and(g), and: g.of, kind: 'crates', w: 1.3 }),
      by('in_lockers', 'left', -1.6, { n: 3 }),
      by('in_clock', 'back', 1.95, { r: 0.34 }, 2.6),
      on('in_pendant', 2.7, -0.4, 0, { kind: 'cone', drop: 1, skin: 'one' }),
      on('in_pendant', -2.7, -0.4, 0, { kind: 'cone', drop: 1, skin: 'one' }),
      on('in_doormat', -3.6, -3.1, 0, { w: 1.5 }),
    ],
  }),

  lab: (g) => ({
    w: 10,
    d: 6.2,
    h: 3.2,
    floor: 'tiles',
    paper: 'tiles',
    openings: [
      door(1.2, { glass: true, w: 1.5 }),
      window('back', 0, 5, { h: 1.4, up: 1, bars: 'middle' }),
      window('left', 0.4, 1.8, { h: 1.4, up: 1, bars: 'middle' }),
    ],
    pieces: [
      on('in_lab_bench', 3, 1.4, 0, { w: 2.2 }),
      on('in_lab_bench', -0.2, 1.8, 0, { w: 1.8, top: 'two' }),
      by('in_shelves', 'back', -3.8, { w: 1.9, of: g.of, and: g.and }),
      by('in_shelves', 'back', 3.8, { w: 1.9, of: and(g), and: g.of }),
      ...giant(g, 0.5, -0.4, 7, { on: true }),
      ...special(g, -3.3, -0.4, 25),
      on('in_desk', 3.5, -0.9, 0, { on: 'computer' }),
      by('in_screen', 'left', -1.5, { w: 1.4, h: 0.9, of: 'chart' }, 1.75),
      by('in_pegs', 'right', 2.4, { n: 2, of: 'aprons', boots: false }),
      on('in_chart', 1.9, -2.2, -15, { of: 'plan' }),
      on('in_panel', -3.4, -2.1, 180, { w: 1.4, kind: 'screens' }),
      on('in_plant', 4.6, -2.6, 0, { h: 1, kind: 3 }),
      on('in_pendant', 0.4, 0.4, 0, { kind: 'ball', drop: 0.6, skin: 'snow' }),
      on('in_doormat', 1.2, -2.7, 0, { w: 1.4 }),
    ],
  }),

  // ---- the town's own

  ward: (g) => ({
    w: 10,
    d: 6,
    h: 3.1,
    floor: 'tiles',
    paper: 'half',
    openings: [
      door(-0.6, { glass: true, w: 1.6 }),
      window('back', -2.9, 1.5, { h: 1.4, up: 1 }),
      window('back', -0.6, 1.5, { h: 1.4, up: 1 }),
      window('back', 1.7, 1.5, { h: 1.4, up: 1 }),
      window('left', 0.5, 1.6, { h: 1.4, up: 1 }),
    ],
    pieces: [
      by('in_hospital_bed', 'back', -4, { who: 'nobody' }),
      by('in_hospital_bed', 'back', -1.75, { who: 'teddy', skin: 'two' }),
      by('in_hospital_bed', 'back', 0.5, { who: 'robot', skin: 'three' }),
      by('in_shelves', 'back', 3, { w: 1.7, of: g.of, and: g.and }),
      on('in_till', 3.6, -0.4, -60, { w: 1.6, kind: 'plain', front: 'star' }),
      on('in_seats', -3, -1.8, 180, { n: 4, rows: 1, kind: 'waiting' }),
      ...special(g, -4.2, -1.1, 90),
      on('in_giant', 1.35, -1.5, 0, { of: 'teddies', s: 5 }),
      on('in_toy_train', -0.7, -1.2, 0, { w: 1.4, d: 1.2 }),
      by('in_flag', 'back', 0, { w: 9 }, 2.95),
      by('in_picture', 'left', -1.4, { of: 'fish', w: 0.8, h: 0.6 }, 1.7),
      on('in_plant', 4.4, -2.35, 0, { h: 1.1, kind: 2 }),
      on('in_pendant', 0, 0, 0, { kind: 'paper', drop: 0.6 }),
      on('in_doormat', -0.6, -2.6, 0, { w: 1.5 }),
    ],
  }),

  class: (g) => ({
    w: 9.4,
    d: 6.4,
    h: 3.1,
    floor: 'boards',
    paper: 'half',
    openings: [
      door(-3.2, { c: 'two' }),
      window('left', -1.3, 1.5, { h: 1.5, up: 0.95 }),
      window('left', 1, 1.5, { h: 1.5, up: 0.95 }),
      window('back', 3.4, 1.5, { h: 1.5, up: 0.95 }),
    ],
    pieces: [
      by(
        'in_blackboard',
        'back',
        -0.3,
        { w: 3, of: (['dinosaur', 'sums', 'solar system', 'music'] as const)[g.roll % 4]! },
        1.7,
      ),
      by('in_clock', 'back', -2.6, { r: 0.26 }, 2.2),
      on('in_desk', -2.2, 1.9, 20, { on: 'papers' }),
      ...[0, 1, 2].flatMap((i) =>
        [0, 1].map((j) =>
          on('in_school_desk', 1.7 - i * 1.6, 0.2 - j * 1.45, 180, {
            on: (['drawing', 'apple', g.of, 'papers', 'drawing', 'cars'] as const)[i * 2 + j]!,
            seat: (['one', 'two', 'three'] as const)[(i + j) % 3]!,
          }),
        ),
      ),
      by('in_bookcase', 'right', 0.2, { w: 1.6, h: 1.2 }),
      by('in_pegs', 'left', -2.6, { n: 3, of: 'bags' }),
      ...special(g, 3.5, 1.7, -30),
      on('in_easel', 3.6, 0.1, -60),
      by('in_picture', 'right', -1.8, { of: 'boat', w: 0.7, h: 0.55 }, 1.7),
      by('in_picture', 'right', 1.2, { of: 'cat', w: 0.7, h: 0.55, wonky: true }, 1.7),
      by('in_flag', 'back', 0, { w: 8.6 }, 2.9),
      on('in_bell', 2.5, 1.9, 0, { r: 0.16, drop: 0.8, rope: 0.6 }),
      on('in_pendant', 0, -0.4, 0, { kind: 'paper', drop: 0.5 }),
      on('in_doormat', -3.2, -2.8),
    ],
  }),

  reading: (g) => ({
    w: 9,
    d: 6,
    h: 3.6,
    floor: 'parquet',
    paper: 'dado',
    openings: [
      door(0, { w: 1.4, h: 2.4, top: 'arch' }),
      window('back', 0, 2.2, { h: 2, up: 0.9, top: 'arch' }),
      window('left', 0.2, 1.5, { h: 1.9, up: 0.9, top: 'arch' }),
    ],
    pieces: [
      by('in_bookcase', 'back', -3, { w: 2.4, h: 2.7 }),
      by('in_bookcase', 'back', 3, { w: 2.4, h: 2.7 }),
      by('in_bookcase', 'left', 2, { w: 1.6, h: 2.3 }),
      by('in_bookcase', 'right', 0, { w: 2.4, h: 1.3 }),
      on('in_rug', 0, 0.7, 0, { w: 3.2, d: 2.2, kind: 'border' }),
      on('in_armchair', 1.15, 1.3, -40),
      on('in_armchair', -1.15, 1.3, 40, { skin: 'three', pillow: 'one' }),
      on('in_side_table', 0, 2.1, 0, { on: 'lamp' }),
      on('in_cat', 0.1, 0.6, 20, { skin: 'tabby' }),
      ...special(g, 3, 0.2, -30),
      on('in_table', -2.5, -1.3, 0, { w: 1.6, laid: 'none', places: 0 }),
      { p: 'in_book_pile', at: [-2.2, 0.72, -1.3], o: { n: 5 } },
      { p: 'in_globe', at: [-2.95, 0.72, -1.3], o: { r: 0.16, floor: false } },
      on('in_chair', -2.5, -0.55, 0),
      on('in_chair', -2.5, -2.05, 180),
      on('in_till', 2.9, -1.7, -60, { w: 1.5, kind: 'none', front: 'planks' }),
      on('in_beanbag', 1.2, -0.7, 150, { skin: 'two' }),
      on('in_book_pile', 4, -2.4, 0, { n: 14, s: 1.4 }),
      on('in_pendant', 0, 0.6, 0, { kind: 'ball', drop: 1, skin: 'butter' }),
      on('in_doormat', 0, -2.6),
    ],
  }),

  garage: (g) => {
    const kind =
      g.of === 'medicine' ? 'ambulance' : g.of === 'papers' ? 'police' : g.of === 'tyres' ? 'bus' : 'ladder';
    const boat = g.special === 'boat';
    return {
      w: 9.4,
      d: 6.8,
      h: 3.4,
      floor: 'concrete',
      paper: 'half',
      openings: [
        door(3.1, { w: 1.3 }),
        { kind: 'gap', wall: 'front', along: -1.2, w: 3, h: 2.8 },
        window('back', -2.9, 1.8, { h: 1.1, up: 1.8, bars: 'grid' }),
        window('back', 0, 1.8, { h: 1.1, up: 1.8, bars: 'grid' }),
        window('left', 0, 1.8, { h: 1.1, up: 1.6, bars: 'grid' }),
      ],
      pieces: [
        ...(boat
          ? [by('in_carriage', 'back', 0.6, { kind: 'boat', l: 4.6 }), ...special(g, -2.9, -1, 0)]
          : [
              on('in_fire_engine', -1.2, 0.2, 0, {
                of: kind,
                l: 4,
                skin: kind === 'bus' ? 'sunflower' : kind === 'ladder' ? 'two' : 'snow',
              }),
            ]),
        by('in_workbench', 'left', 1, { w: 2, of: g.of }),
        by('in_pegs', 'left', -1.4, { n: 3, of: 'coats' }),
        by('in_shelves', 'back', -3.6, { w: 1.7, of: and(g), and: g.of }),
        ...(boat ? [] : special(g, 2.6, 1.2, -10)),
        on('in_giant', 1.35, -0.6, 0, { of: g.of, s: 4 }),
        by('in_lockers', 'right', 0, { n: 4 }),
        on('in_pallet', -3.7, -2.3, 8, { n: 4 }),
        by('in_clock', 'back', -1.5, { r: 0.28 }, 2.4),
        by('in_neon', 'back', 1.8, { of: 'arrow', s: 0.8 }, 2.4),
        on('in_bell', 1.6, 2.6, 0, { r: 0.18, drop: 0.7, rope: 0.5 }),
        on('in_dog', 2.2, -2, 30, { spots: true, skin: 'dalmatian' }),
        on('in_pendant', -1.2, 2.4, 0, { kind: 'cone', drop: 0.6 }),
        on('in_doormat', 3.1, -3),
      ],
    };
  },

  power: (g) => ({
    w: 11,
    d: 6.6,
    h: 3.8,
    floor: 'check',
    paper: 'half',
    openings: [
      door(3.2, { w: 1.5 }),
      window('back', -3.4, 1.9, { h: 2, up: 1.2, top: 'arch', bars: 'grid' }),
      window('back', 3.4, 1.9, { h: 2, up: 1.2, top: 'arch', bars: 'grid' }),
      window('left', 0.6, 1.8, { h: 2, up: 1.2, top: 'arch', bars: 'grid' }),
    ],
    pieces: [
      on('in_turbine', 0.4, 1.4, 0, { l: 4, r: 0.8 }),
      by('in_pipes', 'back', 0, { w: 4.4 }, 1.7),
      ...special(g, -3.9, 0.9, 25),
      ...giant(g, 3.9, 0.9, 7, { on: true }),
      on('in_panel', 0.4, -1.2, 180, { w: 2.6, kind: 'screens' }),
      on('in_panel', 2.9, -1.4, 160, { w: 1.4, kind: 'levers' }),
      by('in_clock', 'back', 0, { r: 0.4 }, 3.1),
      on('in_office_chair', -1.5, -1.7, 150),
      on('in_side_table', -2.4, -2, 0, { on: 'tea' }),
      by('in_lockers', 'right', 1.6, { n: 2 }),
      by('in_pegs', 'left', -1.8, { n: 3, of: 'hats' }),
      by('in_water_cooler', 'right', -2.2),
      on('in_cat', 1.5, -0.4, 10, { skin: 'black', pose: 'sitting' }),
      on('in_pendant', 0.4, -0.6, 0, { kind: 'cone', drop: 1.1 }),
      on('in_doormat', 3.2, -2.9, 0, { w: 1.4 }),
    ],
  }),

  lodge: (g) => ({
    w: 7.4,
    d: 5.2,
    h: 2.9,
    floor: 'boards',
    paper: 'planks',
    openings: [
      door(0.9, { h: 2.1 }),
      window('back', -1.7, 1.7, { h: 1.3, up: 0.95 }),
      window('back', 2.2, 1.3, { h: 1.3, up: 0.95 }),
      window('left', 0.3, 1.5, { h: 1.2, up: 1 }),
      window('front', -1.7, 1.5),
    ],
    pieces: [
      by('in_shelves', 'back', 0.35, { w: 1.6, of: g.of, and: g.and, h: 1.7 }),
      ...special(g, -2.3, 0.9, 30),
      ...giant(g, 0.5, 0.35, 5),
      by('in_workbench', 'left', 0.3, { w: 1.8, of: and(g), tools: false }),
      by('in_pegs', 'left', -1.7, { n: 3, of: 'hats' }),
      on('in_armchair', 2.0, -1.0, -120, { skin: 'three', pillow: 'two' }),
      on('in_side_table', 2.75, -1.75, 0, { on: 'tea' }),
      on('in_rug', 0.3, -0.5, 0, { w: 2.2, d: 1.5, kind: 'stripes' }),
      on('in_dog', -0.9, -0.6, 25, { basket: true, skin: 'larch' }),
      on('in_island', -2.7, -1.6, 0, { of: g.of, kind: 'barrel' }),
      on('in_plant', 2.95, 2.0, 0, { h: 1.1, kind: g.roll % 5 }),
      by('in_clock', 'back', 1.35, { kind: 'cuckoo', r: 0.2 }, 1.8),
      on('in_pendant', 0.2, -0.2, 0, { kind: 'paper', drop: 0.6 }),
      on('in_doormat', 0.9, -2.2),
    ],
  }),

  museum: (g) => ({
    w: 9,
    d: 6.4,
    h: 4,
    shape: 'eight',
    floor: 'check',
    paper: 'dado',
    openings: [
      door(0, { w: 1.6, h: 2.6, top: 'arch' }),
      window('back', 0, 1.8, { h: 2.4, up: 0.9, top: 'arch' }),
    ],
    pieces: [
      ...giant(g, 0, 0.6, 11, { on: true }),
      ...special(g, 2.6, 0.9, -40),
      on('in_glass_case', -2.7, 0.9, 40, { w: 1.6, of: g.of, and: and(g) }),
      on('in_glass_case', -2.4, -1.6, 130, { w: 1.4, of: and(g), and: g.of }),
      on('in_telescope', 2.7, -1.5, 200),
      on('in_rug', 0, -1.4, 0, { w: 1.6, d: 2, kind: 'border' }),
      on('in_bell', -1.5, 2, 0, { r: 0.4, drop: 0.9, rope: 1.4 }),
      on('in_pendant', 1.5, 1.8, 0, { kind: 'star', drop: 0.9 }),
      on('in_doormat', 0, -2.8, 0, { w: 1.5 }),
    ],
  }),

  platform: (g) => ({
    w: 11,
    d: 6.6,
    h: 3.8,
    floor: 'tiles',
    paper: 'tiles',
    openings: [
      door(0, { glass: true, w: 2, h: 2.6 }),
      window('back', -2.6, 3.4, { h: 1.6, up: 2, top: 'arch', bars: 'grid' }),
      window('back', 2.6, 3.4, { h: 1.6, up: 2, top: 'arch', bars: 'grid' }),
    ],
    pieces: [
      by('in_carriage', 'back', 0, { l: 7, kind: g.of === 'planes' ? 'plane' : 'train' }),
      on('in_bench', -2.6, 0.1, 180, { w: 2, back: true }),
      on('in_bench', 2.6, 0.1, 180, { w: 2, back: true }),
      on('in_giant', 0, 0.2, 0, { of: 'clocks', s: 7, on: true }),
      on('in_belt', -3, -1.7, 0, { w: 3.4, of: 'suitcases', n: 5, h: 0.5, big: 2.2 }),
      on('in_till', 3.6, -1.6, 0, { w: 1.7, front: 'star' }),
      on('in_giant', 1.6, -1.7, 20, { of: 'suitcases', s: 3, i: 1 }),
      by('in_menu', 'left', 0.4, { w: 1.8, h: 1.1, of: g.of }, 2),
      by('in_screen', 'right', -0.4, { w: 1.8, h: 1.1, of: 'map' }, 2),
      on('in_pendant', -2.6, -0.6, 0, { kind: 'ball', drop: 1, skin: 'butter' }),
      on('in_pendant', 2.6, -0.6, 0, { kind: 'ball', drop: 1, skin: 'butter' }),
      on('in_plant', 4.8, -2.6, 0, { h: 1.1, kind: 1 }),
      on('in_doormat', 0, -2.9, 0, { w: 1.9 }),
    ],
  }),

  mess: (g) => ({
    w: 9.4,
    d: 6,
    h: 3.1,
    floor: 'boards',
    paper: 'half',
    openings: [
      door(0, { w: 1.5 }),
      window('back', -0.2, 2, { h: 1.2, up: 1.2 }),
      window('left', -0.8, 1.4, { h: 1.2, up: 1.2 }),
    ],
    pieces: [
      by('in_bunk', 'back', -3, { quilt: 'one', quilt2: 'two' }),
      by('in_bunk', 'back', 2.9, { quilt: 'three', quilt2: 'one' }),
      by('in_lockers', 'back', 0.95, { n: 3, high: 1.1 }),
      by('in_trophy', 'left', 1.6, { w: 1.4 }, 1.5),
      on('in_table', 2.2, -0.9, 0, { w: 2, laid: 'dinner', places: 6 }),
      on('in_bench', 2.2, -0.15, 0, { w: 1.9 }),
      on('in_bench', 2.2, -1.65, 180, { w: 1.9 }),
      ...giant(g, -0.4, 0.8, 7, { on: true }),
      ...special(g, -3.4, -0.9, -30),
      on('in_island', -1.5, -2, 0, { of: and(g), and: g.of, kind: 'crates', w: 1.3 }),
      by('in_flag', 'back', 0, { w: 8.6 }, 2.9),
      by('in_pegs', 'right', -1.9, { n: 3, of: 'hats' }),
      on('in_dog', 0.55, -0.9, 20, { skin: 'oak' }),
      on('in_pendant', 2.2, -0.9, 0, { kind: 'cone', drop: 0.7 }),
      on('in_doormat', 0, -2.6, 0, { w: 1.4 }),
    ],
  }),
};

/** The same room, seen in a mirror: the house over the road. */
export function mirrored(r: RoomRecipe): RoomRecipe {
  const side = (w: WallName): WallName =>
    w === 'left'
      ? 'right'
      : w === 'right'
        ? 'left'
        : typeof w === 'number' && w
          ? { square: 4, cut: 8, eight: 8, round: 14 }[r.shape ?? 'square'] - w
          : w;
  const flat = (v: number) => (v === 0 ? 0 : -v);
  return {
    ...r,
    yaw: -(r.yaw ?? 0.22),
    openings: r.openings.map((o) => ({ ...o, wall: side(o.wall), ...(o.along ? { along: -o.along } : {}) })),
    pieces: r.pieces.map((u) => ({
      ...u,
      ...(u.at ? { at: [flat(u.at[0]), u.at[1], u.at[2]] as [number, number, number] } : {}),
      ...(u.wall
        ? { wall: [side(u.wall[0]), flat(u.wall[1]), u.wall[2] ?? 0] as [WallName, number, number] }
        : {}),
      ...(u.deg ? { deg: (360 - (u.deg % 360)) % 360 } : {}),
      ...('nook' in u ? {} : { flip: !u.flip }),
    })),
  };
}

/** Which layout, and what in it, a design gets. */
export function tradeOf(design: string): readonly [LayoutName, string, string, SpecialName | '', number] {
  const t = TRADES[design] ?? TRADES[design.replace(/-\d+$/, '')];
  if (t) return [t[0], t[1], t[2], t[3], t[4] ?? 0];
  const m = /^([RCI])(\d)(\d)/.exec(design);
  if (m?.[1] === 'R')
    return [m[2] === '0' ? (m[3] === '2' ? 'grand' : 'cottage') : 'flat', 'none', 'none', '', 0];
  if (m?.[1] === 'C') return [m[2] === '0' ? 'shop' : 'office', 'gifts', 'boxes', 'tree', 4];
  if (m?.[1] === 'I') return ['works', 'boxes', 'gears', 'press', 5];
  // (A building nobody has heard of, a player's own landmark for one: somewhere to sit, and a duck.)
  return ['lodge', 'ducks', 'cups', 'pond', 6];
}

/** The colours each sort of floor comes in. */
const UNDERFOOT: Record<Floor, readonly [Dye, Dye][]> = {
  boards: [
    ['pinewood', 'larch'],
    ['birch', 'larch'],
    ['oak', 'pinewood'],
    ['walnut', 'oak'],
  ],
  parquet: [
    ['pinewood', 'oak'],
    ['birch', 'pinewood'],
    ['oak', 'walnut'],
  ],
  check: [
    ['ivory', 'powder'],
    ['ivory', 'mint'],
    ['ivory', 'blush'],
    ['snow', 'mist'],
  ],
  tiles: [
    ['ivory', 'mist'],
    ['mint', 'ivory'],
    ['powder', 'mist'],
    ['peach', 'ivory'],
  ],
  carpet: [
    ['powder', 'powder'],
    ['sage', 'sage'],
    ['oat', 'oat'],
    ['dusk', 'dusk'],
    ['apricot', 'apricot'],
  ],
  stone: [
    ['stone', 'oat'],
    ['mist', 'stone'],
  ],
  concrete: [
    ['mist', 'concrete'],
    ['stone', 'mist'],
  ],
};

/** A whole room for a design without one: always the same for the same `roll`. */
export function dress(design: string, name: string, roll: number): RoomRecipe {
  const [as, of, also, extra, big] = tradeOf(design);
  const plain = LAYOUT[as]({ of, and: also, special: extra, giant: big, roll });
  const floors = UNDERFOOT[plain.floor ?? 'boards'];
  const [floor, floor2] = floors[Math.floor(roll / 5) % floors.length]!;
  const r: RoomRecipe = { v: 1, id: design, name, ...plain, paint: { floor, floor2, ...plain.paint } };
  return Math.floor(roll / 7) % 2 ? mirrored(r) : r;
}
