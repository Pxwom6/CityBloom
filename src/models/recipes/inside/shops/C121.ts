import { good } from '../../../kit/shelves/insideGoods';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  box,
  cos,
  drum,
  hoop,
  pipe,
  sin,
  soft,
  star,
  board,
  round,
  v,
  type V3,
} from '../../../../inside/shapes';

/** The jukebox arcade: you are standing in the jukebox, and it is playing. */

const shiny = { gloss: 1 };
const flat = { crease: 0, casts: false };

/** The jukebox's own front, seen from behind it: bands of light, tubes with bubbles going up, a record turning. */
export const arch = piece({
  id: 'in_c121_arch',
  name: 'Bands of light',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { r: size('How big', 1.95, 1, 2.6, 0.05) },
  build(o, m) {
    const { r } = o;
    const foot = 1.15;
    const band = (k: number): V3[] => {
      const q: V3[] = [v(k, 0.02, -0.2), v(k, foot, -0.2)];
      for (let i = 1; i <= 12; i++) {
        const a = (i / 12) * 3.14159;
        q.push(v(cos(a) * k, foot + sin(a) * k, -0.2));
      }
      q.push(v(-k, 0.02, -0.2));
      return q;
    };
    m.part(
      'wine',
      (t) => {
        soft(t, -r - 0.1, r + 0.1, 0, 0.62, -0.42, 0, 0.04);
        const q = band(r + 0.03).slice(1, -1);
        pipe(t, q, 0.15, 6);
      },
      { gloss: 0.8 },
    );
    m.toy(
      {
        name: 'jukebox',
        on: true,
        sound: 'jukebox',
        says: [
          'Track one: “My Other Hat”.',
          'Track two is the same, but with a trumpet.',
          'It takes requests. It ignores them.',
        ],
      },
      () => {
        for (const [i, c] of ['neonpink', 'neonyellow', 'neonblue', 'neongreen'].entries())
          m.part(c, (t) => pipe(t, band(r - 0.17 - i * 0.17), 0.062, 6), { glow: 1 });
        // The glass, and what turns behind it.
        m.part('slate', (t) => drum(t, 0, 0, 0, 0.02, 0.02, 3, 0));
        m.at({ at: [0, foot + 0.12, -0.12], lean: -90 }, () =>
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.55 }, () => {
            const k = r - 0.92;
            m.part(
              'ink',
              (t) => {
                drum(t, 0, 0, 0, 0.05, k, 30, 0.012);
                for (const q of [0.55, 0.7, 0.85]) hoop(t, 0, 0.05, 0, k * q, 0.008, 28, 3);
              },
              shiny,
            );
            m.part('neonpink', (t) => drum(t, 0, 0, 0.05, 0.06, k * 0.36, 20, 0), { glow: 0.5 });
            m.part(
              'snow',
              (t) => {
                ball(t, k * 0.2, 0.06, 0, 0.05, 0.3, 7, 3);
                box(t, -k * 0.3, -k * 0.1, 0.06, 0.065, -0.03, 0.03);
              },
              flat,
            );
          }),
        );
        for (const s of [-1, 1])
          for (let i = 0; i < 5; i++)
            m.move({ k: 'ride', way: [0, foot, 0], every: 3.4 + i * 0.5, phase: i / 5 }, () =>
              m.part(
                i % 2 ? 'neonyellow' : 'snow',
                (t) =>
                  ball(
                    t,
                    s * (r + 0.03) + ((i % 3) - 1) * 0.04,
                    0.6,
                    -0.36,
                    0.035 + (i % 3) * 0.012,
                    1,
                    6,
                    4,
                  ),
                { glow: 0.8 },
              ),
            );
        m.lamp([0, foot + r * 0.6, -0.9], 'neonpink', 1.4, 7);
        m.lamp([0, 0.9, -1.2], 'neonyellow', 0.8, 5);
      },
    );
    // Its buttons: far too many, all of them the same song.
    m.part('chrome', (t) => soft(t, -r + 0.2, r - 0.2, 0.62, 0.7, -0.62, -0.1, 0.02), shiny);
    for (let i = 0; i < 11; i++)
      m.part(
        ['neonpink', 'neonyellow', 'neonblue', 'neongreen'][i % 4]!,
        (t) => {
          const x = (i - 5) * ((r - 0.35) / 5.5);
          soft(t, x - 0.07, x + 0.07, 0.7, 0.75, -0.55, -0.41, 0.015);
          soft(t, x - 0.07, x + 0.07, 0.7, 0.75, -0.34, -0.2, 0.015);
        },
        { gloss: 0.8 },
      );
    m.solid(-r - 0.1, r + 0.1, -0.62, 0, 2);
    m.place([-0.7, 0, -1], 'play', 'work', 180);
  },
});

/** The prize counter: what a thousand tickets gets you, and what a million does. */
export const prizes = piece({
  id: 'in_c121_prizes',
  name: 'Prizes',
  shelf: 'show',
  zero: 'back',
  params: { w: size('Width', 2.6, 1.4, 4, 0.1), skin: skin('plum') },
  build(o, m) {
    const { w } = o;
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < 3; i++)
          soft(t, -w / 2, w / 2, 0, 0.5 + i * 0.45, -0.75 + i * 0.25, -0.5 + i * 0.25, 0.02);
      },
      { gloss: 0.5 },
    );
    m.part(
      'neonyellow',
      (t) => {
        for (let i = 0; i < 3; i++)
          box(t, -w / 2, w / 2, 0.47 + i * 0.45, 0.495 + i * 0.45, -0.756 + i * 0.25, -0.75 + i * 0.25);
      },
      { glow: 1 },
    );
    const rows = [
      ['ducks', 'balls', 'robots', 'ducks', 'cars'],
      ['teddies', 'robots', 'teddies', 'drums'],
      ['teddies', 'rockets', 'teddies'],
    ];
    rows.forEach((row, j) =>
      row.forEach((g, i) =>
        m.at(
          {
            at: [((i + 0.5) / row.length - 0.5) * w * 0.94, 0.5 + j * 0.45, -0.62 + j * 0.25],
            scale: 1.35 + j * 0.45,
          },
          () => good(m, g, i + j),
        ),
      ),
    );
    m.toy(
      {
        name: 'enormous teddy',
        kind: 'once',
        secs: 3,
        sound: 'cheer',
        says: ['One million tickets. Somebody has nine.', 'His name is Not Yet.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [w / 2 + 0.55, 0, -0.5], by: 0.08, every: 1 }, () =>
          m.at({ at: [w / 2 + 0.55, 0, -0.5], deg: -14, scale: 5.6 }, () => good(m, 'teddies', 1)),
        ),
    );
    m.solidRound(w / 2 + 0.55, -0.5, 0.5, 1.6);
  },
});

/** A machine that turns coins into tickets, and has turned out rather more than was asked. */
export const tickets = piece({
  id: 'in_c121_tickets',
  name: 'Ticket machine',
  shelf: 'fun',
  zero: 'back',
  params: { skin: skin('sunflower'), n: count('How many too many', 3, 1, 5) },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.36, 0.36, 0, 1.35, -0.5, 0, 0.06);
      },
      shiny,
    );
    m.part('ink', (t) => soft(t, -0.24, 0.24, 0.78, 1.18, -0.515, -0.45, 0.02), shiny);
    m.part(
      'tomato',
      (t) => {
        board(t, star(5, 0.13, 0.055, 0, 0.98), -0.525, 0.012);
        soft(t, -0.2, 0.2, 0.52, 0.6, -0.54, -0.45, 0.02);
      },
      { gloss: 0.8 },
    );
    m.toy(
      {
        name: 'ticket machine',
        kind: 'once',
        secs: 4,
        sound: 'whirr',
        says: ['It has stuck again. Nobody is complaining.', 'Tickets! Tickets! Tickets!'],
      },
      () => {
        const way: V3[] = [v(0, 0.56, -0.53), v(0, 0.5, -0.66), v(0.02, 0.1, -0.72), v(0.1, 0.02, -0.95)];
        for (let i = 0; i < 7 + o.n * 5; i++) {
          const a = i * 0.9;
          way.push(
            v(0.12 + cos(a) * (0.16 + i * 0.012), 0.02 + i * 0.012, -1.02 + sin(a) * (0.14 + i * 0.009)),
          );
        }
        m.move({ k: 'bob', way: [0, 0.03, 0], every: 0.3 }, () =>
          m.part('icing', (t) => ribbon(t, way, 0.05), { gloss: 0.1, crease: 20 }),
        );
      },
    );
    m.part('neonyellow', (t) => board(t, round(12, 0.09, 0, 1.45), -0.32, 0.06), { glow: 1 });
    m.solid(-0.36, 0.36, -0.5, 0, 1.4);
  },
});
/** A flat strip along a line, twice as wide as `r`. */
function ribbon(t: number[], way: readonly V3[], r: number): void {
  for (let i = 0; i + 1 < way.length; i++) pipe(t, [way[i]!, way[i + 1]!], r * 0.62, 4);
}

/** Air hockey, with nobody at the far end and the puck coming back anyway. */
export const hockey = piece({
  id: 'in_c121_hockey',
  name: 'Air hockey',
  shelf: 'fun',
  zero: 'middle',
  params: { skin: skin('neonblue') },
  build(o, m) {
    const [w, d] = [2, 1.1];
    m.part(
      'navy',
      (t) => {
        soft(t, -w / 2, w / 2, 0.55, 0.78, -d / 2, d / 2, 0.06);
        for (const s of [-1, 1]) soft(t, s * 0.65 - 0.14, s * 0.65 + 0.14, 0, 0.56, -0.3, 0.3, 0.03);
      },
      shiny,
    );
    m.toy(
      {
        name: 'air hockey',
        on: true,
        sound: 'click',
        says: ['Four hundred and six, all.', 'The other player is very good, and not there.'],
      },
      () => {
        m.part(
          'ice',
          (t) => box(t, -w / 2 + 0.09, w / 2 - 0.09, 0.78, 0.787, -d / 2 + 0.09, d / 2 - 0.09, ['y-']),
          { glow: 0.55, crease: 0 },
        );
        m.part(
          o.skin,
          (t) => {
            hoop(t, 0, 0.788, 0, 0.2, 0.008, 18, 3);
            box(t, -0.008, 0.008, 0.787, 0.792, -d / 2 + 0.1, d / 2 - 0.1);
          },
          { glow: 0.8 },
        );
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 3.2], by: 0.24, every: 1.5 }, () =>
          m.part('neonpink', (t) => drum(t, 0, 0.05, 0.79, 0.82, 0.075, 14, 0.008), { glow: 1 }),
        );
        for (const s of [-1, 1])
          m.move({ k: 'bob', way: [0, 0, s * 0.3], every: 1.5, phase: s > 0 ? 0 : 0.5 }, () =>
            m.part(
              s > 0 ? 'neongreen' : 'tomato',
              (t) => {
                drum(t, s * 0.78, 0, 0.79, 0.84, 0.11, 14, 0.015);
                drum(t, s * 0.78, 0, 0.84, 0.93, 0.04, 10, 0.02);
              },
              shiny,
            ),
          );
        m.lamp([0, 1.1, 0], 'neonblue', 0.5, 2.5);
      },
    );
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1])
          for (const z of [-1, 1])
            soft(t, s * (w / 2) - 0.05, s * (w / 2) + 0.05, 0.72, 0.83, z * 0.3 - 0.24, z * 0.3 + 0.24, 0.02);
        for (const z of [-1, 1])
          soft(t, -w / 2, w / 2, 0.77, 0.83, z * (d / 2 - 0.045) - 0.045, z * (d / 2 - 0.045) + 0.045, 0.02);
      },
      shiny,
    );
    m.place([-w / 2 - 0.42, 0, 0], 'play', 'work', -90);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C121',
  name: 'Jukebox arcade',
  w: 12,
  d: 7.6,
  h: 3.9,
  dim: 0.85,
  floor: 'carpet',
  paper: 'plain',
  paint: {
    floor: 'dusk',
    floor2: 'dusk',
    wall: 'plum',
    wall2: 'navy',
    trim: 'gold',
    one: 'lagoon',
    two: 'tomato',
    three: 'sunflower',
    wood: 'mahogany',
  },
  says: [
    'Change? I’ve only got tickets.',
    'The claw is fair. It just doesn’t like people.',
    'High score’s held by the cleaner.',
    'No running. Dancing’s fine. Dance over there if you’re in a hurry.',
    'You need one more ticket. You always need one more ticket.',
  ],
  openings: [{ kind: 'door', wall: 'front', along: 0, w: 1.9, h: 2.6, top: 'arch', c: 'gold', glass: true }],
  pieces: [
    { p: 'in_c121_arch', wall: ['back', 0], o: { r: 1.95 } },
    // A dance floor before it, and a record to go round on.
    { p: 'in_dance_floor', at: [0.2, 0, 0.55], o: { n: 5, m: 4, t: 0.6 } },
    { p: 'in_mirror_ball', at: [0.2, 0, 0.5], o: { r: 0.4, drop: 0.7 } },
    { p: 'in_record', at: [-3.25, 0, -1.35], o: { r: 1.25, skin: 'neonpink', arm: true } },
    // The machines.
    { p: 'in_arcade', wall: ['back', -2.75], o: { skin: 'tomato', game: 'space' } },
    { p: 'in_arcade', wall: ['back', -3.75], o: { skin: 'lagoon', game: 'maze' } },
    { p: 'in_arcade', wall: ['back', -4.75], o: { skin: 'sunflower', game: 'race' } },
    { p: 'in_arcade', wall: ['back', 2.75], o: { skin: 'verdigris', game: 'bricks' } },
    { p: 'in_arcade', wall: ['back', 3.75], o: { skin: 'flamingo', game: 'pong' } },
    { p: 'in_claw', wall: ['left', 2.1], o: { of: 'teddies', skin: 'tomato' } },
    { p: 'in_claw', wall: ['left', 0.7], o: { of: 'ducks', skin: 'lagoon' } },
    { p: 'in_c121_hockey', at: [3.1, 0, -0.75], deg: 14 },
    // Prizes, low down on the right where they don't hide anything.
    { p: 'in_c121_tickets', wall: ['left', -1] },
    { p: 'in_c121_prizes', wall: ['right', -0.6], o: { w: 2.2 } },
    {
      p: 'in_glass_case',
      at: [-3.9, 0, 1.0],
      deg: 90,
      o: { w: 1.7, of: 'sweets', and: 'ducks', skin: 'plum' },
    },
    { p: 'in_neon', wall: ['left', 1.4, 2.95], o: { of: 'arrow', s: 1.1, c: 'neonyellow', c2: 'neonpink' } },
    { p: 'in_neon', wall: ['back', -3.75, 2.75], o: { of: 'star', s: 0.95, c: 'neonblue', c2: 'neonpink' } },
    {
      p: 'in_neon',
      wall: ['back', 3.75, 2.75],
      o: { of: 'note', s: 0.95, c: 'neongreen', c2: 'neonyellow' },
    },
    { p: 'in_doormat', at: [0, 0, -3.4], o: { w: 1.7, skin: 'gold' } },
  ],
};
export default room;
