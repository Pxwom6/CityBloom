import { piece, pick, yes } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import { ball, cos, drum, lathe, p, pipe, sin, soft, v, type P2 } from '../../../../inside/shapes';
import type { V3 } from '../../../kit/geometry';
import { picture as boat } from '../../../kit/shelves/insideHome';
import { bx, eyes, half, lit, mouse, shiny, TAU } from './_town';

/**
 * What only the mayor's house has (docs/plans/mayors-house.md): the shelf nobody can buy anything for, with what has
 * happened in the town on it, and the way down into the garden.
 */

const matt = { gloss: 0 };
/** Where on the shelf each stands, from the left as one sees it. */
const SPOTS = { page: 1.12, wheel: 0.38, jar: -0.4, gnome: -1.12 } as const;
/** How high it hangs. */
export const SHELF = 2.02;
/** What is in the jar. */
export const JARS = ['none', 'earthquake', 'tornado', 'flood', 'meteor', 'ufo', 'duck'] as const;

/** The front page of the day there were a thousand of us. The mayor's name is on it, and it isn't. */
function page(m: RoomMaker): void {
  m.toy(
    {
      name: 'the front page',
      kind: 'once',
      secs: 2.4,
      sound: 'swish',
      says: [
        '“A thousand of us!” They spelt your name wrong.',
        'Page two says sorry about page one.',
        'There’s a crossword on the back. You did seven of it.',
      ],
    },
    () =>
      m.move({ k: 'open', axis: [0, 1, 0], at: [0, 0, -0.17], by: Math.PI * 2, time: 0.7 }, () =>
        m.at({ at: [0, 0.02, -0.17], lean: -6 }, () => {
          m.part('brass', (t) => soft(t, -0.32, 0.32, 0, 0.62, -0.03, 0.03, 0.02), shiny);
          m.part('ivory', (t) => bx(t, 0, 0.05, -0.032, 0.53, 0.52, 0.02, 0.004), matt);
          // A headline as large as they had, and a picture of the wrong person.
          m.part('ink', (t) => {
            bx(t, 0, 0.47, -0.044, 0.45, 0.06, 0.012, 0.003);
            for (const [x, w] of [[-0.12, 0.2], [-0.13, 0.18], [-0.12, 0.2], [-0.14, 0.16]].entries()) bx(t, w[0]!, 0.1 + x * 0.075, -0.044, w[1]!, 0.028, 0.012, 0.003); // prettier-ignore
          }, matt); // prettier-ignore
          m.part('mintice', (t) => bx(t, 0.12, 0.1, -0.044, 0.2, 0.29, 0.012, 0.003), matt);
          m.part('salmon', (t) => ball(t, 0.12, 0.29, -0.052, 0.052, 1, 9, 5), matt);
          m.part('ink', (t) => {
            drum(t, 0.12, -0.052, 0.335, 0.41, 0.045, 10, 0.004);
            drum(t, 0.12, -0.052, 0.33, 0.342, 0.075, 10, 0.004);
          }, matt); // prettier-ignore
        }),
      ),
  );
}

/** What the van went home without. */
function wheel(m: RoomMaker): void {
  const r = 0.29;
  m.toy(
    {
      name: 'the van’s wheel',
      kind: 'once',
      secs: 3,
      sound: 'squeak',
      then: [['squeak', 0.7, 3], ['squeak', 1.4, 5], ['clunk', 2.6]], // prettier-ignore
      says: [
        'The fair left you a wheel as well. They got home on three.',
        'It squeaks in the key of G.',
        'They rang. They’d like it back, but not today.',
      ],
    },
    () =>
      m.at({ at: [0, r + 0.01, -0.17] }, () =>
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0, 0], rate: 3.4 }, () =>
          m.at({ lean: 90 }, () => {
            const tyre: P2[] = [p(r - 0.1, -0.075), p(r - 0.02, -0.08), p(r, -0.04), p(r, 0.04), p(r - 0.02, 0.08), p(r - 0.1, 0.075), p(r - 0.1, -0.075)]; // prettier-ignore
            m.part('rubber', (t) => lathe(t, tyre, 22), matt);
            m.part('snow', (t) => drum(t, 0, 0, -0.05, 0.05, r - 0.095, 20, 0.01), half);
            m.part('tomato', (t) => {
              for (let i = 0; i < 5; i++)
                drum(t, cos((i / 5) * TAU) * 0.11, sin((i / 5) * TAU) * 0.11, -0.066, 0.066, 0.034, 8, 0.004);
            }, half); // prettier-ignore
            m.part('sunflower', (t) => drum(t, 0, 0, -0.085, 0.085, 0.055, 12, 0.01), shiny);
          }),
        ),
      ),
  );
}

const JAR_SAYS: Record<Exclude<(typeof JARS)[number], 'none'>, string[]> = {
  earthquake: ['A bit of the earthquake. Keep the lid on.', 'It still does that when a tram goes by.'],
  tornado: [
    'The last of the tornado. It’s much better behaved now.',
    'Don’t open it. Nan’s hat is in there.',
  ],
  flood: [
    'The flood, or as much of it as we could carry.',
    'The fish came with it. He says it was his idea.',
  ],
  meteor: ['A piece of the meteor. It’s still warm.', 'It’s good for toast.'],
  ufo: ['Something the saucer left. It seems happy.', 'It blinked. Did it blink?'],
  duck: ['One feather. The rest of the duck wouldn’t fit.', 'It still smells of bread.'],
};

/** What the town came through first, with a lid on. */
function jar(m: RoomMaker, of: Exclude<(typeof JARS)[number], 'none'>): void {
  m.at({ at: [0, 0, -0.17] }, () =>
    m.toy(
      {
        name: 'the jar',
        kind: 'once',
        secs: 2.6,
        sound:
          of === 'flood'
            ? 'splash'
            : of === 'meteor'
              ? 'sizzle'
              : of === 'ufo'
                ? 'giggle'
                : of === 'duck'
                  ? 'quack'
                  : 'scratch',
        says: JAR_SAYS[of],
      },
      () =>
        m.move(
          { k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: of === 'earthquake' ? 0.2 : 0.09, every: 0.16 },
          () => {
            const glass: P2[] = [p(0, 0.02), p(0.2, 0.02), p(0.23, 0.08), p(0.23, 0.4), p(0.17, 0.47), p(0.17, 0.5), p(0, 0.5)]; // prettier-ignore
            m.part('ice', (t) => lathe(t, glass, 16), { clear: true, gloss: 1 });
            m.part('tomato', (t) => drum(t, 0, 0, 0.49, 0.56, 0.19, 16, 0.02), half);
            m.part('ivory', (t) => bx(t, 0, 0.14, -0.232, 0.17, 0.1, 0.012, 0.004), matt);
            inside(m, of);
          },
        ),
    ),
  );
}

function inside(m: RoomMaker, of: Exclude<(typeof JARS)[number], 'none'>): void {
  if (of === 'tornado')
    // (It never stops: it goes round by itself, tapped or not.)
    m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 9 }, () =>
      m.part('stone', (t) => {
        for (let i = 0; i < 5; i++) ball(t, 0.03 * cos(i * 2), 0.09 + i * 0.07, 0.03 * sin(i * 2), 0.035 + i * 0.028, 0.45, 9, 4); // prettier-ignore
      }, matt), false); // prettier-ignore
  else if (of === 'flood') {
    m.part('pool', (t) => drum(t, 0, 0, 0.04, 0.33, 0.2, 14, 0.02), shiny);
    m.move({ k: 'bob', way: [0, 0.07, 0], every: 1.7 }, () =>
      m.part('tangerine', (t) => {
        ball(t, 0, 0.35, 0, 0.09, 0.8, 9, 5);
        pipe(t, [v(0.07, 0.35, 0), v(0.16, 0.41, 0)], [0.02, 0.055], 6);
      }, half), false); // prettier-ignore
  } else if (of === 'meteor') {
    m.part('gunmetal', (t) => ball(t, 0, 0.17, 0, 0.14, 0.85, 7, 4), { crease: 0 });
    m.part('flame', (t) => {
      for (const [x, y, z] of [[0.08, 0.22, -0.1], [-0.09, 0.14, -0.09], [0.01, 0.28, -0.03]] as const) ball(t, x, y, z, 0.035, 1, 6, 4); // prettier-ignore
    }, lit); // prettier-ignore
  } else if (of === 'earthquake')
    // Two halves of a small street, not quite meeting.
    for (const s of [-1, 1])
      m.at({ at: [s * 0.075, s * 0.035 + 0.04, 0] }, () => {
        m.part('leaf', (t) => soft(t, -0.065, 0.065, 0, 0.1, -0.12, 0.12, 0.015), matt);
        m.part(s > 0 ? 'cream' : 'blush', (t) => bx(t, 0, 0.1, 0.01, 0.085, 0.1, 0.11, 0.008), matt);
        m.part('tomato', (t) => lathe(t, [p(0, 0.2), p(0.075, 0.2), p(0, 0.28)], 4, 0, 0.01), matt);
      });
  else if (of === 'duck')
    m.at({ at: [0, 0.06, 0], tip: 14 }, () => {
      m.part('sunflower', (t) => ball(t, 0, 0.19, 0, 0.115, 1.6, 9, 6), matt);
      m.part('snow', (t) => pipe(t, [v(0, 0, -0.02), v(0.02, 0.36, -0.03)], [0.022, 0.008], 6), half);
    });
  else {
    m.part('neongreen', (t) => ball(t, 0, 0.18, 0, 0.15, 0.9, 12, 6), { glow: 0.35, casts: false });
    eyes(m, 0.22, -0.135, 0.055, 0.028);
  }
}

/** One of the forty. He faced the other way last time. */
function gnome(m: RoomMaker): void {
  m.at({ at: [0, 0, -0.17], scale: 0.62 }, () =>
    m.toy(
      {
        name: 'a gnome',
        kind: 'once',
        secs: 3,
        sound: 'creak',
        then: [['giggle', 2, 7]], // prettier-ignore
        says: [
          'He faced the other way last time.',
          'There are thirty-nine in the hall. Nobody has counted lately.',
          'He says he’s only visiting.',
        ],
      },
      () => {
        m.move({ k: 'open', axis: [0, 1, 0], at: [0, 0, 0], by: Math.PI, time: 0.8 }, () => {
          m.part(
            'blue',
            (t) => lathe(t, [p(0, 0), p(0.24, 0.02), p(0.28, 0.22), p(0.2, 0.5), p(0, 0.5)], 9),
            matt,
          );
          m.part('salmon', (t) => {
            lathe(t, [p(0, 0.44), p(0.17, 0.48), p(0.18, 0.62), p(0, 0.66)], 9);
            ball(t, 0, 0.56, -0.2, 0.06, 0.9, 7, 4);
          });
          m.part(
            'snow',
            (t) => lathe(t, [p(0, 0.1), p(0.1, 0.26), p(0.17, 0.5), p(0, 0.54)], 7, 0, -0.09),
            matt,
          );
          m.part('tomato', (t) => lathe(t, [p(0, 0.62), p(0.23, 0.62), p(0.24, 0.67), p(0.1, 0.9), p(0, 1.06)], 10), matt); // prettier-ignore
        });
      },
    ),
  );
}

export const shelf = piece({
  id: 'in_home_shelf',
  name: 'The mayor’s shelf',
  shelf: 'show',
  zero: 'wall',
  solid: 'none',
  params: {
    page: yes('The front page', true),
    wheel: yes('The van’s wheel', false),
    jar: pick('What is in the jar', JARS, 'none'),
    gnome: yes('A gnome', false),
  },
  build(o, m) {
    m.part('wood', (t) => soft(t, -1.55, 1.55, -0.07, 0, -0.36, 0, 0.02), half);
    m.part('brass', (t) => {
      for (const s of [-1.2, 0, 1.2]) pipe(t, [v(s, -0.08, -0.28), v(s, -0.1, -0.12), v(s, -0.3, -0.02)], 0.022, 6); // prettier-ignore
    }, shiny); // prettier-ignore
    // (Where one stands and looks up at it: it hangs at `SHELF`.)
    m.place([0, -SHELF, -1.1], 'watch', 'stand', 180);
    const at = (x: number, make: () => void) => m.at({ at: [x, 0, 0] }, make);
    if (o.page) at(SPOTS.page, () => page(m));
    if (o.wheel) at(SPOTS.wheel, () => wheel(m));
    const { jar: of } = o;
    if (of !== 'none') at(SPOTS.jar, () => jar(m, of));
    if (o.gnome) at(SPOTS.gnome, () => gnome(m));
  },
});

/** A boat, never quite straight. (Nor is the wall. One has to choose.) */
export const crooked = piece({
  id: 'in_home_picture',
  name: 'A picture of a boat',
  shelf: 'show',
  zero: 'wall',
  solid: 'none',
  params: { again: yes('The same one again', false) },
  build(o, m) {
    const off = (o.again ? -1 : 1) * 9;
    m.toy(
      {
        name: 'the picture',
        kind: 'once',
        secs: 2.8,
        sound: 'scratch',
        then: [['creak', 2.1], ['thump', 2.6, 5]], // prettier-ignore
        says: o.again
          ? ['It’s the same boat. It came with the house.', 'This one leans the other way. They’re a pair.']
          : ['There! Straight.', 'Straight as the house. Oh.', 'It’s the sea that’s crooked.'],
      },
      () =>
        m.move({ k: 'open', axis: [0, 0, 1], at: [0, 0.2, 0], by: (-off * Math.PI) / 180, time: 0.35 }, () =>
          m.at({ tip: off }, () =>
            boat.build({ w: 0.72, h: 0.56, of: 'boat', frame: o.again ? 'one' : 'wood', wonky: false }, m),
          ),
        ),
    );
  },
});

/** Whoever lived here first. */
export const mousehole = piece({
  id: 'in_home_mouse',
  name: 'A mouse hole',
  shelf: 'show',
  zero: 'wall',
  solid: 'none',
  params: {},
  build(_, m) {
    m.toy(
      {
        name: 'the mouse hole',
        kind: 'once',
        secs: 3.4,
        sound: 'scratch',
        then: [['squeak', 0.35, 7], ['squeak', 0.8, 9]], // prettier-ignore
        says: [
          'She was here first. She doesn’t mind you.',
          'She’d like a slide as well. A small one.',
          'She voted for you. Twice.',
        ],
      },
      () => {
        m.part('trim', (t) => pipe(t, arch(0.17, 0.2), 0.022, 6), half);
        m.part('ink', (t) => {
          const p = arch(0.16, 0.19);
          for (let i = 0; i + 1 < p.length; i++) t.push(...p[i + 1]!, ...p[i]!, 0, 0.02, -0.012);
        }, { ...matt, casts: false }); // prettier-ignore
        m.appear([0, 0, -0.05], () => m.at({ at: [0, 0, -0.16], scale: 1.35 }, () => mouse(m, 'tomato')), { after: 0.2 }); // prettier-ignore
      },
    );
  },
});
const arch = (r: number, up: number): V3[] => [
  v(r, 0.01, -0.014),
  ...Array.from({ length: 9 }, (_, i): V3 => [cos((i / 8) * Math.PI) * r, up - r + sin((i / 8) * Math.PI) * r + 0.06, -0.014]), // prettier-ignore
  v(-r, 0.01, -0.014),
];

/** How high up they are. */
export const STARS = 1.7;
/** Somebody has stuck these up. One of them says MADE IN THE WORKS. */
export const stars = piece({
  id: 'in_home_stars',
  name: 'Stars on the wall',
  shelf: 'lights',
  zero: 'wall',
  solid: 'none',
  params: {},
  build(_, m) {
    m.place([0, -STARS, -1.1], 'watch', 'stand', 180);
    m.toy(
      {
        name: 'the stars',
        kind: 'once',
        secs: 5,
        sound: 'musicbox',
        says: [
          'They glow in the dark. A bit. If you hold them to a lamp.',
          'That’s the Great Duck. That’s the Lesser Duck.',
          'One of them says “Made in the Works”.',
        ],
      },
      () => {
        SKY.forEach(([x, y, r], i) => {
          const make = (k: number) => (t: number[]) => {
            for (let j = 0; j < 10; j++) {
              const at = (n: number): V3 => {
                const a = (n / 10) * TAU + i;
                const q = r * k * (n % 2 ? 0.45 : 1);
                return [x + sin(a) * q, y + cos(a) * q, -0.02];
              };
              t.push(x, y, -0.035, ...at(j), ...at(j + 1));
            }
          };
          m.part('one', make(1), { ...matt, casts: false });
          m.appear([x, y, -0.03], () => m.part('bulb', make(1.45), lit), { after: i * 0.12 });
        });
      },
    );
  },
});
const SKY = [[-0.9, 0.3, 0.09], [-0.55, 0.5, 0.06], [-0.2, 0.28, 0.11], [0.2, 0.52, 0.07], [0.45, 0.2, 0.08], [0.85, 0.42, 0.1]] as const; // prettier-ignore

/** The top of the slide: a step up, a red mouth, and two bars to hold on to while one thinks about it. */
export const slideTop = piece({
  id: 'in_home_slide',
  name: 'The way down',
  shelf: 'fun',
  zero: 'back',
  solid: 'own',
  params: {},
  build(_, m) {
    m.part('wood', (t) => {
      soft(t, -0.72, 0.72, 0, 0.34, -0.86, 0, 0.03);
      soft(t, -0.5, 0.5, 0, 0.17, -1.16, -0.86, 0.02);
    }, half); // prettier-ignore
    m.solid(-0.72, 0.72, -0.86, 0, 1.2);
    m.toy(
      {
        name: 'the slide',
        kind: 'once',
        secs: 0.5,
        sound: 'slide',
        says: [],
      },
      () => {
        // It goes out through the window, and down.
        m.part('tomato', (t) => {
          const [x, rise] = [0.5, 0.06];
          const line: P2[] = [[-0.8, 0.44], [-0.25, 0.43], [0.05, 0.4]]; // prettier-ignore
          for (let i = 0; i + 1 < line.length; i++) {
            const [[z0, y0], [z1, y1]] = [line[i]!, line[i + 1]!];
            pipe(t, [v(-x, y0, z0), v(-x, y1, z1)], 0.09, 8);
            pipe(t, [v(x, y0, z0), v(x, y1, z1)], 0.09, 8);
            for (let k = -4; k <= 4; k++)
              pipe(t, [v((k * x) / 4.4, y0 - rise, z0), v((k * x) / 4.4, y1 - rise, z1)], 0.075, 5);
          }
        }, shiny); // prettier-ignore
        m.part('sunflower', (t) => {
          for (const s of [-1, 1])
            pipe(t, [v(s * 0.62, 0.34, -0.72), v(s * 0.62, 1.12, -0.66), v(s * 0.62, 1.22, -0.5), v(s * 0.62, 1.12, -0.34), v(s * 0.62, 0.34, -0.28)], 0.036, 8); // prettier-ignore
        }, shiny); // prettier-ignore
      },
    );
    m.place([0, 0, -1.45], 'play', 'stand', 180);
  },
});
