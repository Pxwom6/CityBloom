import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  hoop,
  lathe,
  pipe,
  p,
  round,
  sin,
  soft,
  v,
  prismY,
  type P2,
} from '../../../../inside/shapes';
import { good } from '../../../kit/shelves/insideGoods';
import { catSitting, steam } from '../../../kit/shelves/insideHome';
import { shiny, flat, show, bedding, hat } from './_small';

/** The sea, half way up a porthole, and whatever is going by. */
export const sea = piece({
  id: 'in_r012_2_sea',
  name: 'Sea at the porthole',
  shelf: 'walls',
  zero: 'wall',
  solid: 'none',
  params: {
    r: size('How big', 0.5, 0.3, 1, 0.01),
    who: { kind: 'pick', name: 'Going by', of: ['fish', 'swimmer', 'duck', 'whale'], def: 'fish' },
    wave: size('Its own time', 3.1, 2, 6, 0.1),
  },
  build(o, m) {
    const r = o.r;
    m.at({ lean: -90 }, () => {
      m.part(
        'brass',
        (t) => {
          hoop(t, 0, 0.03, 0, r + 0.05, 0.075, 24, 7);
          for (let i = 0; i < 8; i++)
            ball(t, cos(i * 0.785) * (r + 0.05), 0.1, sin(i * 0.785) * (r + 0.05), 0.025, 0.8, 6, 3);
        },
        shiny,
      );
    });
    const half = (y: number): P2[] => {
      const out: P2[] = [];
      for (let i = 0; i <= 14; i++) {
        const a = Math.PI + (i / 14) * Math.PI;
        out.push(p(cos(a) * r, Math.min(y, sin(a) * r)));
      }
      return out.concat(
        Array.from({ length: 7 }, (_, i) => p(r * (1 - (i + 1) / 4) * 0.98, y + (i % 2 ? 0.03 : -0.015))),
      );
    };
    m.move({ k: 'bob', way: [0, 0.035, 0], every: o.wave }, () => {
      m.part('lagoon', (t) => board(t, half(-0.06), -0.02, 0.012), { ...flat, gloss: 1 });
      m.part(
        'snow',
        (t) =>
          pipe(
            t,
            Array.from({ length: 9 }, (_, i) =>
              v(-r * 0.98 + (i * r * 1.96) / 8, -0.055 + (i % 2 ? 0.028 : -0.014), -0.03),
            ),
            0.014,
            4,
          ),
        { casts: false },
      );
    });
    const says = {
      fish: ['A fish looks in. It thinks you’re the aquarium.', 'Half past sea.'],
      swimmer: ['Morning! Is this the way to the beach?', 'He’s been alongside since Tuesday.'],
      duck: ['Quack. Ahoy.', 'Bath toy, off course.'],
      whale: ['Thar she blows. Only a small she.', 'It’s just come up for a look.'],
    }[o.who as 'fish'];
    m.toy({ name: o.who, kind: 'once', secs: 2.6, sound: 'splash', says }, () => {
      const up = (way: number, make: () => void) =>
        m.move(
          { k: 'open', way: [0, way, 0], time: 0.6 },
          () => m.move({ k: 'bob', way: [0, 0.03, 0], every: o.wave * 0.7 }, make, false),
          false,
        );
      if (o.who === 'fish')
        up(0.2, () => {
          m.part(
            'marigold',
            (t) => {
              board(t, round(14, 0.13, -0.02, -0.24, 0.65), -0.045, 0.02, 0.006);
              board(t, [p(0.08, -0.24), p(0.23, -0.15), p(0.2, -0.24), p(0.23, -0.33)], -0.045, 0.015);
            },
            { gloss: 0.7 },
          );
          m.part('snow', (t) => board(t, round(8, 0.03, -0.09, -0.215), -0.055, 0.01), flat);
          m.part('ink', (t) => board(t, round(6, 0.014, -0.095, -0.215), -0.06, 0.006), flat);
        });
      else if (o.who === 'swimmer')
        up(0.09, () => {
          m.part('shell-', (t) => board(t, round(14, 0.15, 0, 0.02), -0.05, 0.03, 0.01));
          m.part(
            'tomato',
            (t) =>
              board(
                t,
                round(14, 0.155, 0, 0.06).map(([x, y]) => p(x, Math.max(y, 0.09))),
                -0.055,
                0.035,
                0.008,
              ),
            { gloss: 0.6 },
          );
          m.part('ice', (t) => board(t, softRing(0.115, 0.05, 0, 0.045), -0.068, 0.018, 0.006), shiny);
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) board(t, round(7, 0.018, s * 0.05, 0.045), -0.074, 0.006);
              pipe(t, [v(0.13, -0.03, -0.06), v(0.2, 0.02, -0.06), v(0.2, 0.3, -0.06)], 0.02, 6);
            },
            { gloss: 0.6 },
          );
        });
      else if (o.who === 'duck')
        up(0.1, () => m.at({ at: [0, -0.07, -0.05], deg: 60, scale: 1.4 }, () => good(m, 'ducks', 0)));
      else
        up(0.12, () => {
          m.part(
            'denim',
            (t) =>
              board(
                t,
                round(18, 0.28, -0.02, -0.12, 0.62).map(([x, y]) => p(x, Math.max(y, -0.17))),
                -0.045,
                0.02,
                0.006,
              ),
            { gloss: 0.6 },
          );
          m.part('snow', (t) => board(t, round(8, 0.03, -0.16, -0.06), -0.055, 0.01), flat);
          m.part('ink', (t) => board(t, round(7, 0.016, -0.165, -0.06), -0.062, 0.006), flat);
          show(m, [0.04, 0.05, -0.05], () =>
            m.part(
              'ice',
              (t) => {
                for (const s of [-1, 0, 1])
                  pipe(
                    t,
                    bend(
                      [0.04, 0.05, -0.05],
                      [0.04 + s * 0.02, 0.24, -0.05],
                      [0.04 + s * 0.14, 0.2, -0.05],
                      4,
                    ),
                    0.016,
                    5,
                  );
              },
              { gloss: 1, casts: false },
            ),
          );
        });
    });
  },
});
const softRing = (w: number, h: number, x: number, y: number): P2[] =>
  round(14, 1, 0, 0).map(([a, b]) => p(x + a * w, y + b * h));

/** The telegraph to the engine room: Full Ahead, Stop, and Tea. It has only ever been at Tea. */
export const telegraph = piece({
  id: 'in_r012_2_telegraph',
  name: 'Engine telegraph',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'brass',
      (t) => {
        lathe(
          t,
          [
            p(0, 0),
            p(0.24, 0),
            p(0.22, 0.05),
            p(0.1, 0.1),
            p(0.075, 0.2),
            p(0.075, 0.78),
            p(0.12, 0.86),
            p(0, 0.86),
          ],
          14,
        );
        pipe(t, [v(0, 1.08, -0.13), v(0, 1.08, 0.13)], 0.27, 20);
        for (let i = 0; i < 6; i++)
          ball(t, cos(i * 1.047) * 0.19, 0.05, sin(i * 1.047) * 0.19, 0.022, 0.8, 6, 3);
      },
      shiny,
    );
    m.part('snow', (t) => board(t, round(20, 0.235, 0, 1.08), -0.134, 0.012), flat);
    // The three orders there are, each in its slice of the dial: a pair of steam puffs, a hand, a teapot.
    m.part(
      'tomato',
      (t) => board(t, [p(0, 1.08), p(-0.21, 1.17), p(-0.12, 1.28), p(0, 1.31)], -0.14, 0.004),
      flat,
    );
    m.part(
      'navy',
      (t) => board(t, [p(0, 1.08), p(-0.21, 0.99), p(-0.23, 1.08), p(-0.21, 1.17)], -0.14, 0.004),
      flat,
    );
    m.part(
      'sunflower',
      (t) => board(t, [p(0, 1.08), p(0, 1.31), p(0.13, 1.28), p(0.22, 1.14), p(0.2, 0.98)], -0.14, 0.004),
      flat,
    );
    m.part(
      'choc',
      (t) => {
        board(t, round(10, 0.045, 0.12, 1.15, 0.85), -0.146, 0.004);
        pipe(t, [v(0.16, 1.15, -0.15), v(0.195, 1.19, -0.15)], 0.011, 4);
        board(t, round(6, 0.014, 0.12, 1.2), -0.146, 0.004);
      },
      flat,
    );
    m.toy(
      {
        name: 'telegraph',
        kind: 'once',
        secs: 3.2,
        sound: 'bell',
        says: [
          'Ding ding! TEA. The engine room says two sugars.',
          'Full ahead! …to the kettle.',
          'Stop. Listen. Is that the biscuit tin?',
        ],
      },
      () =>
        m.move({ k: 'open', axis: [0, 0, 1], at: [0, 1.08, 0], by: 1.9, time: 0.5 }, () => {
          m.part(
            'brass',
            (t) => {
              pipe(t, [v(0, 1.08, -0.165), v(0, 1.08, 0.165)], 0.05, 10);
              for (const s of [-1, 1]) pipe(t, [v(0, 1.08, s * 0.16), v(0.02, 1.42, s * 0.16)], 0.02, 6);
            },
            shiny,
          );
          m.part('walnut', (t) => pipe(t, [v(0.02, 1.43, -0.18), v(0.02, 1.43, 0.18)], 0.034, 8), {
            gloss: 0.6,
          });
          m.part('ink', (t) => board(t, [p(-0.018, 1.08), p(0.018, 1.08), p(0, 0.9)], -0.152, 0.006), flat);
        }),
    );
    m.place([0, 0, -0.6], 'work', 'stand', 180);
  },
});

/** The funnel. It comes down through the ceiling, and it is where the heating is. */
export const funnel = piece({
  id: 'in_r012_2_funnel',
  name: 'Funnel stove',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato') },
  build(o, m) {
    const R = 0.5;
    m.solidRound(0, 0, R + 0.1, 2.5);
    const top = m.high - 0.05;
    m.part(
      o.skin,
      (t) => {
        lathe(t, [p(R, 0.12), p(R, 1.55)], 20);
        lathe(t, [p(R, 1.95), p(R, top - 0.32)], 20);
      },
      { gloss: 0.8 },
    );
    m.part('snow', (t) => lathe(t, [p(R, 1.55), p(R + 0.012, 1.56), p(R + 0.012, 1.94), p(R, 1.95)], 20), {
      gloss: 0.8,
    });
    m.part(
      'ink',
      (t) => {
        lathe(
          t,
          [
            p(R, top - 0.32),
            p(R + 0.05, top - 0.31),
            p(R + 0.05, top - 0.02),
            p(R - 0.06, top),
            p(R - 0.06, top - 0.2),
            p(0, top - 0.2),
          ],
          20,
        );
        lathe(t, [p(R + 0.1, 0), p(R + 0.1, 0.1), p(R, 0.14)], 20);
      },
      { gloss: 0.5 },
    );
    m.part(
      'brass',
      (t) => {
        for (let i = 0; i < 10; i++)
          ball(t, cos(i * 0.628) * (R + 0.05), 0.12, sin(i * 0.628) * (R + 0.05), 0.028, 0.8, 6, 3);
        m.at({ at: [0, 0.62, -R + 0.01], lean: 90 }, () => undefined);
        pipe(
          t,
          Array.from({ length: 17 }, (_, i) =>
            v(cos(i * 0.3927) * 0.23, 0.62 + sin(i * 0.3927) * 0.23, -R + 0.02),
          ),
          0.045,
          6,
        );
      },
      shiny,
    );
    m.toy(
      {
        name: 'funnel',
        on: true,
        sound: 'horn',
        says: [
          'TOOOOT. Sorry. It’s the heating.',
          'Next door set their clock by it.',
          'We are under way! We are not.',
        ],
      },
      () => {
        m.part('flame', (t) => board(t, round(18, 0.21, 0, 0.62), -R - 0.025, 0.02), {
          glow: 0.9,
          casts: false,
        });
        m.move({ k: 'flicker', at: [0, 0.45, -R - 0.03], by: 0.16, rate: 1.4 }, () =>
          m.part(
            'lemon',
            (t) =>
              board(
                t,
                [
                  p(-0.12, 0.46),
                  p(0.12, 0.46),
                  p(0.09, 0.62),
                  p(0.03, 0.56),
                  p(0, 0.74),
                  p(-0.05, 0.6),
                  p(-0.1, 0.66),
                ],
                -R - 0.035,
                0.008,
              ),
            { glow: 1, casts: false },
          ),
        );
        m.lamp([0, 0.7, -1.1], 'flame', 1.3, 4.2);
        steam(m, 0, top - 0.1, 0, 3, 'snow', 2.6);
      },
    );
    m.part('ink', (t) => {
      for (const x of [-0.08, 0.08]) pipe(t, [v(x, 0.42, -R - 0.05), v(x, 0.82, -R - 0.05)], 0.014, 5);
    });
  },
});

/** The captain's bunk: a cupboard with a bed in it, drawers under, a curtain, and a rail so as not to be found on the floor. */
export const bunk_ = piece({
  id: 'in_r012_2_bunk',
  name: 'Captain’s bunk',
  shelf: 'beds',
  zero: 'back',
  params: { quilt: skin('navy', 'Quilt'), curtain: skin('tomato', 'Curtain') },
  build(o, m) {
    const [w, d] = [1.15, 1.25];
    m.part(
      'wood',
      (t) => {
        soft(t, -w, w, 0, 0.62, -d, 0, 0.02);
        for (const s of [-1, 1]) soft(t, s * w - 0.05, s * w + 0.05, 0, 2.3, -d, 0, 0.02);
        soft(t, -w - 0.08, w + 0.08, 2.28, 2.42, -d - 0.05, 0, 0.025);
        soft(t, -w, -w + 0.5, 0.62, 0.86, -d, -d + 0.05, 0.015);
        soft(t, w - 1.25, w, 0.62, 0.86, -d, -d + 0.05, 0.015);
      },
      { gloss: 0.5 },
    );
    m.part(
      'wood+',
      (t) => {
        for (let i = 0; i < 3; i++)
          for (const y of [0.07, 0.34])
            soft(t, -w + 0.09 + i * 0.72, -w + 0.75 + i * 0.72, y, y + 0.23, -d - 0.02, -d + 0.02, 0.015);
      },
      { gloss: 0.5 },
    );
    m.part(
      'brass',
      (t) => {
        for (let i = 0; i < 3; i++)
          for (const y of [0.19, 0.46])
            pipe(
              t,
              [v(-w + 0.34 + i * 0.72, y, -d - 0.035), v(-w + 0.5 + i * 0.72, y, -d - 0.035)],
              0.014,
              5,
            );
        pipe(t, [v(-w, 2.2, -d + 0.08), v(w, 2.2, -d + 0.08)], 0.014, 5);
      },
      shiny,
    );
    m.at({ at: [w - 0.06, 0.62, -d / 2], deg: 90 }, () =>
      bedding(m, d - 0.12, 2.15, 0, o.quilt, { c2: 'snow', kind: 'stripes', two: false }),
    );
    m.toy(
      {
        name: 'bunk curtain',
        kind: 'once',
        secs: 2.4,
        sound: 'slide',
        says: [
          'Shh. The captain is thinking with his eyes shut.',
          'Occupied by the First Mate. The First Mate is a cat.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [-0.5, 0, 0] }, () =>
          m.part(
            o.curtain,
            (t) => {
              for (let i = 0; i < 6; i++)
                ball(t, w - 0.1 - i * 0.085, 1.54, -d + 0.08 + (i % 2) * 0.03, 0.062, 11, 7, 5);
            },
            { gloss: 0 },
          ),
        ),
    );
    m.part(
      o.curtain,
      (t) => {
        for (let i = 0; i < 4; i++)
          ball(t, -w + 0.1 + i * 0.085, 1.54, -d + 0.08 + (i % 2) * 0.03, 0.062, 11, 7, 5);
      },
      { gloss: 0 },
    );
  },
});

/** Shuffleboard, painted on the deck, for when the captain isn't thinking. */
export const shuffle = piece({
  id: 'in_r012_2_shuffle',
  name: 'Shuffleboard',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { l: size('Length', 3.2, 2, 5, 0.1) },
  build(o, m) {
    const [x0, x1] = [-o.l / 2, o.l / 2];
    m.part('lagoon', (t) => prismY(t, [p(x0, 0), p(x0 + 1.7, -0.62), p(x0 + 1.7, 0.62)], 0.002, 0.007), {
      ...flat,
      gloss: 0.4,
    });
    m.part(
      'snow',
      (t) => {
        const line = (a: P2, b: P2) => pipe(t, [v(a[0], 0.008, a[1]), v(b[0], 0.008, b[1])], 0.018, 4);
        line(p(x0, 0), p(x0 + 1.7, -0.62));
        line(p(x0, 0), p(x0 + 1.7, 0.62));
        line(p(x0 + 1.7, -0.62), p(x0 + 1.7, 0.62));
        line(p(x0 + 0.65, -0.24), p(x0 + 0.65, 0.24));
        line(p(x0 + 1.2, -0.44), p(x0 + 1.2, 0.44));
        line(p(x0 + 0.65, 0), p(x0 + 1.7, 0));
        line(p(x1, -0.62), p(x1, 0.62));
      },
      { ...flat, gloss: 0.4 },
    );
    const puck = (x: number, z: number, c: string) =>
      m.part(
        c,
        (t) => {
          drum(t, x, z, 0.008, 0.06, 0.13, 14, 0.015);
          hoop(t, x, 0.06, z, 0.07, 0.014, 12, 4);
        },
        shiny,
      );
    puck(x0 + 0.95, -0.14, 'tomato');
    puck(x0 + 1.42, 0.22, 'sunflower');
    puck(x0 + 0.42, 0.02, 'sunflower');
    m.toy(
      {
        name: 'puck',
        kind: 'once',
        secs: 2.2,
        sound: 'slide',
        says: ['Ten! Off by a cabin.', 'Mind the captain.', 'The floor’s in it with them.'],
      },
      () =>
        m.move({ k: 'open', way: [-(o.l - 1.55), 0, 0.1], time: 0.8 }, () => puck(x1 - 0.25, 0, 'tomato')),
    );
  },
});

/** An orange that has been rolling from side to side since they put to sea. Nobody can catch it. */
export const orange = piece({
  id: 'in_r012_2_orange',
  name: 'Rolling orange',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { l: size('How far', 2.4, 1, 6, 0.1) },
  build(o, m) {
    m.toy(
      {
        name: 'orange',
        on: true,
        sound: 'boing',
        says: ['There it goes.', 'And here it comes.', 'It’s how we know which way is port.'],
      },
      () =>
        m.move({ k: 'bob', way: [o.l / 2, 0, 0], every: 6 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.09, 0], by: -o.l / 2 / 0.09, every: 6 }, () => {
            m.part('marigold', (t) => ball(t, 0, 0.09, 0, 0.09, 1, 12, 7), { gloss: 0.6 });
            m.part('leaf', (t) => board(t, round(7, 0.035, 0.03, 0.185, 0.5), -0.005, 0.01));
          }),
        ),
    );
  },
});

/** The First Mate, in a lifebelt, for the look of the thing. */
export const mate = piece({
  id: 'in_r012_2_mate',
  name: 'Cat in a lifebelt',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    m.toy(
      {
        name: 'First Mate',
        kind: 'once',
        secs: 2.4,
        sound: 'meow',
        says: ['Aye aye.', 'She has never once been wet, and means to keep it that way.'],
      },
      () =>
        m.at({ scale: 1.9 }, () => {
          catSitting(m, 'steel');
          m.at({ at: [0, 0.4, -0.02] }, () => hat(m, 'sailor', 'snow', 'navy', 0.46));
          for (let i = 0; i < 8; i++)
            m.part(
              i % 2 ? 'snow' : 'tomato',
              (t) => {
                const pts = Array.from({ length: 5 }, (_, k) => {
                  const a = ((i + k / 4) / 8) * 6.2832;
                  return v(cos(a) * 0.155, 0.13 + sin(a) * 0.03, sin(a) * 0.155 - 0.005);
                });
                pipe(t, pts, 0.046, 7);
              },
              { gloss: 0.6 },
            );
        }),
    );
  },
});

/** The little ocean liner: the captain has never left the street, but he is ready to. */
const room: RoomRecipe = {
  v: 1,
  id: 'R012-2',
  name: 'Little ocean liner',
  w: 8,
  d: 5.6,
  h: 2.9,
  floor: 'boards',
  paper: 'half',
  paint: { floor: 'birch', floor2: 'birch', wood: 'mahogany', wall: 'snow', wall2: 'lagoon' },
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.25, h: 2.25, top: 'round', c: 'sunflower' },
    {
      kind: 'window',
      wall: 'front',
      along: 2.4,
      w: 1,
      h: 1,
      up: 1.05,
      top: 'round',
      bars: 'none',
      c: 'brass',
    },
    {
      kind: 'window',
      wall: 'front',
      along: -2.4,
      w: 1,
      h: 1,
      up: 1.05,
      top: 'round',
      bars: 'none',
      c: 'brass',
    },
    {
      kind: 'window',
      wall: 'back',
      along: -2.9,
      w: 1,
      h: 1,
      up: 1.15,
      top: 'round',
      bars: 'none',
      c: 'brass',
    },
    {
      kind: 'window',
      wall: 'back',
      along: -0.55,
      w: 1,
      h: 1,
      up: 1.15,
      top: 'round',
      bars: 'none',
      c: 'brass',
    },
    {
      kind: 'window',
      wall: 'back',
      along: 0.85,
      w: 1,
      h: 1,
      up: 1.15,
      top: 'round',
      bars: 'none',
      c: 'brass',
    },
    {
      kind: 'window',
      wall: 'left',
      along: -1.2,
      w: 1,
      h: 1,
      up: 1.2,
      top: 'round',
      bars: 'none',
      c: 'brass',
    },
  ],
  pieces: [
    { p: 'in_r012_2_sea', wall: ['back', -2.9, 1.65], o: { who: 'swimmer', wave: 3.4 } },
    { p: 'in_r012_2_sea', wall: ['back', -0.55, 1.65], o: { who: 'fish' } },
    { p: 'in_r012_2_sea', wall: ['back', 0.85, 1.65], o: { who: 'whale', wave: 3.7 } },
    { p: 'in_r012_2_sea', wall: ['left', -1.2, 1.7], o: { who: 'duck', wave: 2.8 } },
    { p: 'in_r012_2_bunk', wall: ['back', 2.75], o: { quilt: 'navy', curtain: 'tomato' } },
    { p: 'in_r012_2_funnel', at: [1.75, 0, 2.05], o: { skin: 'tomato' } },
    { p: 'in_flag', wall: ['back', -1.5, 2.55], o: { w: 4.4, kind: 'bunting' } },
    { p: 'in_counter', wall: ['left', -1.2], o: { w: 2, skin: 'snow', has: 'both' } },
    { p: 'in_fridge', wall: ['left', 0.2], o: { skin: 'tomato', who: 'penguin' } },
    { p: 'in_desk', at: [-0.1, 0, 1.75], deg: 180, o: { on: 'plans', skin: 'wood', seat: 'two' } },
    { p: 'in_r012_2_telegraph', at: [-1.3, 0, 1.5], deg: 10 },
    { nook: 'table', at: [1.75, 0, -0.95] },
    { p: 'in_pendant', at: [1.75, 0, -0.95], o: { kind: 'ball', drop: 0.85 } },
    { p: 'in_r012_2_mate', at: [3.25, 0, 1.35], deg: 35 },
    { p: 'in_r012_2_shuffle', at: [-1.7, 0, 0.1], o: { l: 3.3 } },
    { p: 'in_r012_2_orange', at: [0, 0, -2.05], o: { l: 2.6 } },
    { nook: 'fond', at: [3.4, 0, 2.1] },
    { nook: 'bed', wall: ['right', 1.55] },
    { nook: 'two', at: [-1.25, 0, -1.1] },
  ],
};
export default room;
