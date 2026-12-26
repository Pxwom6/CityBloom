import type { RoomRecipe } from '../../../../inside/recipe';
import type { RoomMaker } from '../../../../inside/maker';
import { count, pick, piece, size, skin } from '../../../../inside/furniture';
import {
  outward,
  ball,
  bend,
  box,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import {
  shiny,
  satin,
  matt,
  flat,
  lit,
  TAU,
  show,
  rod,
  disc,
  laidOut,
  mat,
  ring,
  lamp,
  eyes,
} from './_terraces';

/** Somebody seen from straight above: a hat, two shoulders, and a foot now and then. */
function above(
  m: RoomMaker,
  hat: string,
  coat: string,
  kind: 'hat' | 'umbrella' | 'bald' | 'dog' | 'bike' | 'pram' | 'cat',
  y: number,
): void {
  const lay = (c: string, q: readonly P2[], up: number) =>
    m.part(c, (t) => laidOut(t, q, y + up), { ...flat, gloss: 0.3 });
  const oval = (rx: number, rz: number, x = 0, z = 0, n = 12): P2[] =>
    round(n, 1).map(([a, b]) => p(x + a * rx, z + b * rz));
  const step = (z: number, phase: number) =>
    m.move({ k: 'bob', way: [0.2, 0, 0], every: 0.7, phase }, () =>
      lay('ink', oval(0.075, 0.04, -0.1, z, 8), 0.001),
    );
  if (kind === 'dog' || kind === 'cat') {
    for (const z of [-0.045, 0.045])
      m.move({ k: 'bob', way: [0.09, 0, 0], every: 0.32, phase: z > 0 ? 0 : 0.5 }, () =>
        lay(coat, [p(-0.16, z - 0.02), p(-0.1, z - 0.02), p(-0.1, z + 0.02), p(-0.16, z + 0.02)], 0.001),
      );
    m.move({ k: 'swing', axis: [0, 1, 0], at: [0.17, 0, 0], by: 0.5, every: 0.4 }, () =>
      lay(coat, [p(0.16, -0.02), p(0.32, -0.012), p(0.32, 0.012), p(0.16, 0.02)], 0.002),
    );
    lay(coat, oval(0.19, 0.075), 0.003);
    lay(hat, oval(0.08, 0.07, -0.2), 0.004);
    for (const s of [-1, 1]) lay(coat, oval(0.03, 0.035, -0.18, s * 0.065, 7), 0.005);
    return;
  }
  if (kind === 'bike') {
    lay('ink', [p(-0.5, -0.018), p(0.5, -0.018), p(0.5, 0.018), p(-0.5, 0.018)], 0.001);
    lay('chrome', [p(-0.34, -0.19), p(-0.3, -0.19), p(-0.3, 0.19), p(-0.34, 0.19)], 0.002);
  } else for (const s of [-1, 1]) step(s * 0.07, s > 0 ? 0 : 0.5);
  if (kind === 'pram') {
    lay('lagoon', [p(-0.72, -0.13), p(-0.34, -0.13), p(-0.34, 0.13), p(-0.72, 0.13)], 0.003);
    lay('shell', oval(0.06, 0.06, -0.44), 0.005);
    lay('butter', [p(-0.7, -0.11), p(-0.52, -0.11), p(-0.52, 0.11), p(-0.7, 0.11)], 0.004);
  }
  lay(coat, oval(0.1, 0.2), 0.004);
  if (kind === 'umbrella') {
    for (const [c, odd] of [
      [hat, 0],
      ['snow', 1],
    ] as const)
      m.part(
        c,
        (t) => {
          for (let i = odd; i < 8; i += 2) {
            const at = (k: number): V3 => v(cos((k * TAU) / 8) * 0.34, y + 0.006, sin((k * TAU) / 8) * 0.34);
            facing(t, [v(0, y + 0.012, 0), at(i), at(i + 1)], [0, 1, 0]);
          }
        },
        { ...flat, gloss: 0.4 },
      );
    lay('ink', oval(0.018, 0.018), 0.014);
    return;
  }
  lay(kind === 'bald' ? 'shell' : hat, oval(0.13, 0.13), 0.007);
  if (kind === 'bald')
    lay(
      'mist',
      oval(0.13, 0.13).map(([x, z]) => p(x * 0.45 + 0.06, z)),
      0.008,
    );
  else {
    lay(`${hat}-`, oval(0.085, 0.085), 0.0085);
    lay(`${hat}+`, oval(0.07, 0.07), 0.0095);
  }
}

/** A strip of glass from one wall to the other, and the street, going to work underneath it. */
export const strip = piece({
  id: 'in_r113_strip',
  name: 'Glass over the street',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { l: size('How long', 9, 3, 14, 0.1), w: size('How wide', 1.7, 1, 3, 0.05) },
  build(o, m) {
    const [l, w] = [o.l / 2, o.w / 2];
    m.part('slate', (t) => mat(t, -l, l, -w, w, 0.005), { ...flat, gloss: 0.5 });
    m.part(
      'pebble',
      (t) => {
        mat(t, -l, l, w - 0.42, w, 0.006);
        mat(t, -l, l, -w, -w + 0.34, 0.006);
      },
      { ...flat, gloss: 0.5 },
    );
    m.part(
      'gravel-',
      (t) => {
        for (let x = -l + 0.3; x < l; x += 0.62) {
          mat(t, x, x + 0.012, w - 0.42, w, 0.0068);
          mat(t, x + 0.2, x + 0.212, -w, -w + 0.34, 0.0068);
        }
      },
      flat,
    );
    m.part(
      'snow',
      (t) => {
        for (let x = -l + 0.4; x < l - 0.4; x += 0.8) mat(t, x, x + 0.42, -0.025, 0.015, 0.0065);
      },
      flat,
    );
    const walk = (z: number, dir: 1 | -1, every: number, phase: number, make: () => void) =>
      m.move({ k: 'ride', way: [-dir * (o.l - 1.7), 0, 0], every, phase }, () =>
        m.at({ at: [dir * (l - 0.85), 0, z], deg: dir > 0 ? 0 : 180, scale: 1.75 }, make),
      );
    walk(w - 0.21, 1, 15, 0.02, () => above(m, 'tomato', 'navy', 'hat', 0.01));
    walk(w - 0.21, 1, 15, 0.27, () => above(m, 'sunflower', 'plum', 'umbrella', 0.012));
    walk(w - 0.2, 1, 15, 0.5, () => above(m, 'crust', 'oak', 'dog', 0.01));
    walk(w - 0.21, 1, 15, 0.57, () => above(m, 'ink', 'tomato', 'bald', 0.01));
    walk(w - 0.21, 1, 15, 0.8, () => above(m, 'leaf', 'coral', 'pram', 0.01));
    walk(-w + 0.17, -1, 19, 0.12, () => above(m, 'plum', 'sunflower', 'hat', 0.01));
    walk(-w + 0.17, -1, 19, 0.4, () => above(m, 'lagoon', 'tomato', 'umbrella', 0.012));
    walk(-w + 0.17, -1, 19, 0.7, () => above(m, 'coral', 'pine', 'hat', 0.01));
    walk(-w + 0.17, -1, 19, 0.75, () => above(m, 'black', 'black', 'cat', 0.01));
    walk(0.2, 1, 7, 0.1, () => above(m, 'butter', 'leaf', 'bike', 0.01));
    walk(-0.22, -1, 8.5, 0.55, () => above(m, 'tomato', 'mist', 'bike', 0.01));
    // Beams across, and the frame: what one is really standing on.
    m.part(
      'tomato',
      (t) => {
        for (const s of [-1, 1])
          soft(t, -l, l, 0.02, 0.05, s * (w + 0.05) - 0.05, s * (w + 0.05) + 0.05, 0.01);
        for (let i = 1; i < 6; i++)
          box(t, -l + (i * o.l) / 6 - 0.025, -l + (i * o.l) / 6 + 0.025, 0.03, 0.042, -w, w);
      },
      { gloss: 0.5, casts: false },
    );
    m.part(
      'gunmetal',
      (t) => {
        for (const s of [-1, 1])
          for (let i = 0; i <= 12; i++)
            disc(t, -l + 0.2 + (i * (o.l - 0.4)) / 12, 0.052, s * (w + 0.05), 0.02, 6);
      },
      flat,
    );
    m.part(
      'oak',
      (t) => {
        for (const s of [-1, 1]) soft(t, s * (l - 0.4) - 0.4, s * (l - 0.4) + 0.4, 0.02, 0.055, -w, w, 0.01);
      },
      { gloss: 0.3, casts: false },
    );
  },
});

/**
 * For whatever they drop. It has a hat on it now. The hat has somebody holding on to it. There are two of them, a mat
 * before each: whoever stands on one winds it in, so two people have a fishing match.
 */
export const rodAndLine = piece({
  id: 'in_r113_rod',
  name: 'Fishing rod over the street',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    end: pick('On the end', ['hat', 'swan'], 'hat'),
    skin: skin('tomato'),
    note: count('Note', 0, 0, 12),
  },
  build(o, m) {
    m.solidRound(0, 0, 0.3, 0.6);
    m.part(
      'oak',
      (t) => {
        lathe(t, [p(0, 0), p(0.24, 0), p(0.24, 0.34), p(0, 0.34)], 12);
      },
      satin,
    );
    m.part(
      'oak-',
      (t) => {
        for (const y of [0.05, 0.27]) lathe(t, [p(0.244, y), p(0.25, y + 0.02), p(0.244, y + 0.04)], 12);
      },
      satin,
    );
    m.part(o.skin, (t) => soft(t, -0.16, 0.16, 0.34, 0.41, -0.16, 0.16, 0.03), matt);
    m.place([0, 0.38, 0], 'play', 'sit');
    m.part('gunmetal', (t) => ring(t, 0, 0.058, -0.98, 0.26, 0.34, 18), { ...flat, gloss: 0.6 });
    m.part('ink', (t) => disc(t, 0, 0.056, -0.98, 0.27, 18), flat);
    m.toy(
      {
        name: 'fishing rod',
        kind: 'once',
        secs: 3.2,
        sound: 'splash',
        tread: true,
        note: o.note,
        then: [
          ['zap', 0.1, o.note],
          [o.end === 'hat' ? 'squeak' : 'honk', 1.1],
        ],
        says:
          o.end === 'hat'
            ? [
                'A hat! …And Mr Bibby. “Do you MIND?”',
                '“That’s the third time this week.”',
                'Put him back. He’s under size.',
                'Biggest catch wins. Fetch a mate!',
              ]
            : [
                'A swan! That beats a hat.',
                'She isn’t cross. That’s just her face.',
                'We only wanted the sandwich.',
                'Biggest catch wins. Fetch a mate!',
              ],
      },
      () => {
        m.part('snow', (t) => soft(t, 0.62, 1.42, 0, 0.022, -0.42, 0.38, 0.008), { ...matt, pad: true });
        m.part(o.skin, (t) => soft(t, 0.69, 1.35, 0.018, 0.03, -0.35, 0.31, 0.006), matt);
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0.36, 0.3, 0.1], by: 0.04, every: 0.5 }, () => {
          m.part(
            'larch',
            (t) =>
              pipe(
                t,
                [
                  v(0.36, 0.06, 0.22),
                  v(0.36, 0.7, -0.14),
                  v(0.3, 1.32, -0.56),
                  v(0.1, 1.72, -0.9),
                  v(0, 1.74, -0.98),
                ],
                [0.03, 0.026, 0.02, 0.013, 0.009],
                6,
              ),
            satin,
          );
          m.part(
            'brass',
            (t) => {
              const q: Tris = [];
              drum(q, 0, 0, -0.05, 0.05, 0.08, 10, 0.01);
              outward(t, (r) => {
                for (let i = 0; i < q.length; i += 3)
                  r.push(q[i + 1]! + 0.42, q[i]! + 0.52, q[i + 2]! - 0.04);
              });
            },
            shiny,
          );
        });
        m.part('snow', (t) => rod(t, v(0, 1.74, -0.98), v(0, 0.06, -0.98), 0.006, 3), flat);
        m.move({ k: 'open', way: [0, 1.0, 0], time: 0.7 }, () =>
          show(m, [0, 0.1, -0.98], () =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.7, -0.98], by: 0.12, every: 0.8 }, () =>
              m.at({ at: [0, 0.04, -0.98], scale: 1.25 }, () => {
                if (o.end === 'swan') return swan(m);
                m.part(
                  'chrome',
                  (t) =>
                    pipe(t, [v(0, 0.66, 0), v(0.0, 0.56, 0), v(0.05, 0.5, 0), v(0.02, 0.46, 0)], 0.012, 5),
                  shiny,
                );
                m.part(
                  'ink',
                  (t) =>
                    lathe(
                      t,
                      [p(0.3, 0.2), p(0.31, 0.23), p(0.17, 0.25), p(0.18, 0.4), p(0.12, 0.49), p(0, 0.5)],
                      16,
                    ),
                  satin,
                );
                m.part('tomato', (t) => lathe(t, [p(0.178, 0.25), p(0.184, 0.31)], 16), matt);
                for (const s of [-1, 1]) {
                  m.part(
                    'shell',
                    (t) => {
                      ball(t, s * 0.26, 0.2, -0.06, 0.055, 1, 8, 5);
                    },
                    satin,
                  );
                  m.part(
                    'plum',
                    (t) => pipe(t, [v(s * 0.26, 0.16, -0.06), v(s * 0.24, -0.02, -0.04)], [0.055, 0.07], 7),
                    matt,
                  );
                  m.part(
                    'snow',
                    (t) => rod(t, v(s * 0.26, 0.13, -0.06), v(s * 0.258, 0.165, -0.06), 0.064, 7),
                    satin,
                  );
                }
                m.part('shell', (t) => ball(t, 0, 0.12, 0, 0.17, 0.95, 12, 7), satin);
                eyes(m, 0, 0.16, -0.14, 0.06, 0.034);
                m.part(
                  'mist',
                  (t) => {
                    for (const s of [-1, 1])
                      pipe(
                        t,
                        [v(0, 0.075, -0.18), v(s * 0.07, 0.085, -0.17), v(s * 0.13, 0.13, -0.13)],
                        [0.03, 0.028, 0.006],
                        5,
                      );
                  },
                  matt,
                );
                m.part('coral', (t) => ball(t, 0, 0.115, -0.18, 0.036, 1, 7, 4), satin);
              }),
            ),
          ),
        );
      },
    );
    m.part(
      'waffle',
      (t) => {
        lathe(t, [p(0, 0), p(0.13, 0), p(0.17, 0.2), p(0.15, 0.2), p(0, 0.12)], 10, -0.42, 0.06);
      },
      matt,
    );
    m.part(
      'lagoon',
      (t) => {
        soft(t, -0.5, -0.36, 0.14, 0.34, -0.02, 0.06, 0.02);
      },
      satin,
    );
    m.part(
      'umber',
      (t) => {
        pipe(t, [v(-0.38, 0.34, 0.12), v(-0.38, 0.2, 0.12), v(-0.44, 0.16, 0.0)], [0.055, 0.055, 0.045], 7);
      },
      satin,
    );
  },
});

/** She was only looking at the sandwich. Hung by the beak, her feet at 0. */
function swan(m: RoomMaker): void {
  m.part(
    'snow',
    (t) => {
      ball(t, 0, -0.02, 0.12, 0.2, 1.05, 12, 7);
      lathe(t, [p(0, -0.32), p(0.1, -0.22), p(0.15, 0)], 9, 0, 0.18);
      pipe(
        t,
        bend([0, 0.08, 0.04], [0, 0.34, 0.16], [0, 0.46, -0.02], 6),
        [0.09, 0.07, 0.06, 0.055, 0.055, 0.06],
        8,
      );
      ball(t, 0, 0.47, -0.05, 0.085, 0.95, 10, 6);
    },
    matt,
  );
  for (const s of [-1, 1])
    m.move(
      {
        k: 'swing',
        axis: [0, 0, 1],
        at: [s * 0.15, 0.04, 0.12],
        by: 0.55,
        every: 0.35,
        phase: s > 0 ? 0 : 0.5,
      },
      () =>
        m.part(
          'snow',
          (t) => {
            for (let i = 0; i < 4; i++)
              pipe(
                t,
                [
                  v(s * 0.14, 0.05 - i * 0.02, 0.06 + i * 0.05),
                  v(s * (0.6 - i * 0.09), 0.14 - i * 0.07, 0.1 + i * 0.07),
                ],
                [0.06, 0.025],
                6,
              );
          },
          matt,
        ),
    );
  m.part(
    'tangerine',
    (t) => {
      pipe(t, [v(0, 0.47, -0.12), v(0, 0.52, -0.24)], [0.045, 0.02], 7);
      for (const s of [-1, 1]) {
        pipe(t, [v(s * 0.08, -0.18, 0.1), v(s * 0.09, -0.36, 0.06)], 0.018, 5);
        soft(t, s * 0.09 - 0.06, s * 0.09 + 0.06, -0.38, -0.355, -0.06, 0.08, 0.01);
      }
    },
    satin,
  );
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.06, 0.5, -0.1, 0.018, 1.2, 6, 4);
      pipe(t, [v(-0.09, 0.545, -0.08), v(-0.03, 0.515, -0.13)], 0.012, 4);
      pipe(t, [v(0.09, 0.545, -0.08), v(0.03, 0.515, -0.13)], 0.012, 4);
    },
    shiny,
  );
}

/** Two towers and a cable, in case anybody forgets what they live on. The lights are for the boats. */
export const cables = piece({
  id: 'in_r113_cables',
  name: 'Bridge along the wall',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: {
    w: size('From tower to tower', 7, 3, 12, 0.1),
    h: size('Height', 3.1, 2, 4.5, 0.05),
    skin: skin('tomato'),
  },
  build(o, m) {
    const [w, h] = [o.w / 2, o.h];
    for (const s of [-1, 1]) m.solid(s * w - 0.3, s * w + 0.3, -0.34, 0, h);
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) {
          for (const q of [-1, 1])
            soft(t, s * w + q * 0.2 - 0.07, s * w + q * 0.2 + 0.07, 0, h, -0.3, -0.12, 0.012);
          for (const y of [0.85, h - 0.72, h - 0.14])
            soft(t, s * w - 0.27, s * w + 0.27, y - 0.07, y + 0.07, -0.28, -0.14, 0.01);
          for (const [a, b] of [
            [0.92, h * 0.45],
            [h * 0.45, h - 0.79],
          ] as const)
            for (const q of [-1, 1])
              rod(t, v(s * w - q * 0.18, a, -0.21), v(s * w + q * 0.18, b, -0.21), 0.022, 4);
          soft(t, s * w - 0.32, s * w + 0.32, 0, 0.16, -0.36, 0, 0.02);
        }
      },
      satin,
    );
    const y = (x: number) => 1.16 + (h - 1.36) * (x / w) * (x / w);
    m.part(
      o.skin,
      (t) => {
        pipe(
          t,
          Array.from({ length: 21 }, (_, i) => {
            const x = -w + (i * o.w) / 20;
            return v(x, y(x), -0.21);
          }),
          0.035,
          6,
        );
        rod(t, v(-w, 0.86, -0.21), v(w, 0.86, -0.21), 0.03, 6);
      },
      satin,
    );
    m.part(
      `${o.skin}+`,
      (t) => {
        for (let i = 1; i < 16; i++) {
          const x = -w + (i * o.w) / 16;
          rod(t, v(x, 0.86, -0.21), v(x, y(x), -0.21), 0.011, 4);
        }
      },
      satin,
    );
    lamp(
      m,
      {
        name: 'bridge lights',
        at: [0, 1.6, -0.9],
        c: 'flame',
        power: 1.3,
        reach: 5.4,
        says: [
          'Lights on. A boat says thank you.',
          'There are sixteen. He counts them, every evening, with his feet up.',
        ],
      },
      () => {
        m.part(
          'bulb',
          (t) => {
            for (let i = 0; i <= 16; i++) {
              const x = -w + (i * o.w) / 16;
              ball(t, x, y(x) + 0.075, -0.21, 0.045, 1.1, 7, 4);
            }
          },
          lit,
        );
        for (const s of [-1, 1]) m.lamp([s * w * 0.9, h - 0.5, -0.9], 'flame', 0.8, 3.8);
      },
    );
  },
});

/** There's always one, under a bridge. This one pays rent, and takes it back at the barrier. */
export const troll = piece({
  id: 'in_r113_troll',
  name: 'Toll troll',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('moss'), s: size('How big', 1.4, 0.8, 1.6, 0.05) },
  build: (o, m) =>
    m.at({ scale: o.s }, () => {
      m.solid(-0.42, 0.42, -0.36, 0.4, 1.2);
      m.part(
        'pine',
        (t) => {
          soft(t, -0.42, 0.42, 0, 0.62, -0.34, 0.36, 0.02);
          for (const s of [-1, 1]) soft(t, s * 0.38 - 0.03, s * 0.38 + 0.03, 0.6, 1.32, 0.28, 0.34, 0.01);
        },
        satin,
      );
      m.part('larch', (t) => soft(t, -0.48, 0.48, 0.62, 0.68, -0.42, 0.4, 0.012), satin);
      for (const [c, odd] of [
        ['tomato', 0],
        ['snow', 1],
      ] as const)
        m.part(
          c,
          (t) => {
            for (let i = odd; i < 8; i += 2) {
              const x = -0.52 + i * 0.13;
              facing(
                t,
                [v(x, 1.5, 0.3), v(x + 0.13, 1.5, 0.3), v(x + 0.13, 1.28, -0.28), v(x, 1.28, -0.28)],
                [0, 1, -0.4],
              );
              facing(
                t,
                [v(x, 1.28, -0.28), v(x + 0.13, 1.28, -0.28), v(x + 0.13, 1.18, -0.28), v(x, 1.18, -0.28)],
                [0, 0, -1],
              );
            }
          },
          { crease: 0 },
        );
      m.part(
        'sunflower',
        (t) => {
          drum(t, 0.27, -0.24, 0.68, 0.8, 0.075, 10, 0.01);
        },
        satin,
      );
      m.toy(
        {
          name: 'toll troll',
          kind: 'once',
          secs: 3,
          sound: 'bell',
          says: [
            '“That’ll be one biscuit.”',
            '“Goats is extra.”',
            'Up she goes. “Mind the gap. I LIVE in the gap.”',
            '“Trip-trap yourself.”',
          ],
        },
        () => {
          m.move({ k: 'bob', way: [0, 0.06, 0], every: 0.7 }, () =>
            m.at({ at: [0, 0.68, 0.06], scale: 0.95 }, () => {
              m.part(
                o.skin,
                (t) => {
                  ball(t, 0, 0.2, 0, 0.24, 0.92, 12, 7);
                  for (const s of [-1, 1]) {
                    pipe(t, [v(s * 0.2, 0.22, 0), v(s * 0.36, 0.3, 0.02)], [0.07, 0.012], 6);
                    pipe(
                      t,
                      [v(s * 0.2, 0.06, -0.06), v(s * 0.26, 0.02, -0.2), v(s * 0.16, 0.03, -0.28)],
                      [0.05, 0.05, 0.055],
                      6,
                    );
                  }
                },
                matt,
              );
              m.part(`${o.skin}+`, (t) => ball(t, 0, 0.17, -0.23, 0.075, 0.9, 9, 5), satin);
              eyes(m, 0, 0.27, -0.19, 0.075, 0.042);
              m.part(
                'snow',
                (t) => {
                  for (const s of [-1, 1]) lathe(t, [p(0.022, 0.09), p(0, 0.15)], 5, s * 0.06, -0.225);
                },
                satin,
              );
              m.part(
                'ink',
                (t) => pipe(t, bend([-0.11, 0.1, -0.21], [0, 0.07, -0.25], [0.11, 0.1, -0.21], 5), 0.009, 4),
                flat,
              );
              m.part(
                'navy',
                (t) => {
                  drum(t, 0, 0.0, 0.38, 0.49, 0.19, 13, 0.03);
                  soft(t, -0.13, 0.13, 0.37, 0.395, -0.29, -0.12, 0.01);
                },
                satin,
              );
              m.part('brass', (t) => ball(t, 0, 0.44, -0.19, 0.03, 0.9, 7, 4), shiny);
            }),
          );
          m.move({ k: 'open', axis: [0, 0, 1], at: [-0.48, 0.86, -0.1], by: -1.2, time: 0.5 }, () => {
            for (const [c, odd] of [
              ['tomato', 0],
              ['snow', 1],
            ] as const)
              m.part(
                c,
                (t) => {
                  for (let i = odd; i < 6; i += 2)
                    rod(t, v(-0.42 - i * 0.22, 0.86, -0.1), v(-0.64 - i * 0.22, 0.86, -0.1), 0.034, 7);
                },
                satin,
              );
          });
        },
      );
      m.part(
        'gunmetal',
        (t) => {
          rod(t, v(-0.52, 0, -0.1), v(-0.52, 0.9, -0.1), 0.045, 7);
        },
        satin,
      );
    }),
});

/** The foghorn. Everybody has been asked not to. In comes the weather, and then whoever was waiting for it. */
export const fog = piece({
  id: 'in_r113_fog',
  name: 'Foghorn, and the fog',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    skin: skin('tomato'),
    w: size('The room’s width', 9.4, 4, 14, 0.1),
    d: size('Its depth', 5.2, 3, 10, 0.1),
    x: size('The room’s middle from it', 0, -6, 6, 0.05),
    z: size('And its depth from it', 0, -6, 6, 0.05),
    turn: size('Which way it points', 0, -180, 180, 1),
  },
  build(o, m) {
    m.part(
      'steel',
      (t) => {
        drum(t, 0, 0, 0, 0.09, 0.3, 14, 0.03);
        drum(t, 0, 0, 0.09, 0.78, 0.07, 9);
      },
      satin,
    );
    m.toy(
      {
        name: 'foghorn',
        kind: 'once',
        secs: 12,
        sound: 'horn',
        hush: 0.45,
        then: [
          ['horn', 1.3, -5],
          ['toot', 4.6, -7],
          ['bell', 6.2, -3],
          ['toot', 7.6, -7],
          ['quack', 8.6],
        ],
        says: [
          'Mooooooop. …Who did that?',
          'That’s the four o’clock ferry. She’s early. She’s in the kitchen.',
          'Can’t see my feet. Can’t see YOUR feet.',
          'It rolls in every afternoon. Mind the ship.',
        ],
      },
      () => {
        m.at({ deg: o.turn }, () =>
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.85, 0], by: 0.09, every: 0.16 }, () => {
            m.part(
              o.skin,
              (t) => {
                pipe(
                  t,
                  [v(0, 0.9, 0.3), v(0, 0.92, 0.05), v(0, 0.97, -0.2), v(0, 1.05, -0.44)],
                  [0.07, 0.09, 0.14, 0.3],
                  14,
                );
                ball(t, 0, 0.9, 0.32, 0.12, 1, 10, 6);
              },
              shiny,
            );
            m.part('ink', (t) => pipe(t, [v(0, 1.045, -0.43), v(0, 1.055, -0.45)], 0.24, 14), matt);
          }),
        );
        m.far(() => {
          const [W, D] = [o.w / 2, o.d / 2];
          // Down here it is all wool. It comes in from one side, and goes out by the way it came.
          let n = 0;
          for (let i = 0; i < 7; i++)
            for (let k = 0; k < 4; k++) {
              const x = o.x + W - 0.5 - (i + 0.5 * (k % 2)) * ((2 * W - 1) / 6.5);
              const z = o.z - D + 0.5 + k * ((2 * D - 1) / 3);
              const r = 0.62 + 0.16 * ((i * 3 + k * 5) % 4);
              m.cue({ after: 0.7 + i * 0.22 + (k % 2) * 0.1, lasts: 10.2 - (n % 5) * 0.12 }, () =>
                m.move({ k: 'show', at: [x, 0, z] }, () =>
                  m.move(
                    {
                      k: 'bob',
                      way: [0.3 - 0.2 * (k % 3), 0.05, 0.16],
                      every: 4 + ((i + k) % 3),
                      phase: n * 0.17,
                    },
                    () =>
                      m.part(
                        (i + k) % 3 ? 'snow' : 'frost',
                        (t) => {
                          ball(t, x, 0.1, z, r, 0.5, 9, 5);
                          ball(t, x + r * 0.7, 0.05, z + 0.2, r * 0.6, 0.55, 8, 4);
                        },
                        { gloss: 0, glow: 0.12, casts: false },
                      ),
                  ),
                ),
              );
              n++;
            }
          // And out of it, with her lights on: the ferry.
          m.passes(
            [-2 * W + 2, 0, 0],
            () =>
              m.move({ k: 'bob', way: [0, 0.07, 0], every: 1.7 }, () =>
                m.at({ at: [o.x + W - 1, 0.28, o.z + 0.45], deg: 90, scale: 1.1 }, () => ferry(m)),
              ),
            { after: 4.2, lasts: 6.6 },
          );
        });
      },
    );
    m.solidRound(0, 0, 0.32, 1);
  },
});
/** A small stout ferry, her bow at −z, her waterline at 0. */
function ferry(m: RoomMaker): void {
  const deck = (y: number, k: number): V3[] =>
    (
      [
        [0, -0.95],
        [0.26, -0.6],
        [0.34, -0.1],
        [0.34, 0.6],
        [0.24, 0.78],
        [-0.24, 0.78],
        [-0.34, 0.6],
        [-0.34, -0.1],
        [-0.26, -0.6],
      ] as const
    ).map(([x, z]) => v(x * k, y + (z < -0.5 ? (k - 0.75) * 0.3 : 0), z * (0.85 + k * 0.15)));
  const [low, high] = [deck(-0.12, 0.78), deck(0.32, 1)];
  m.part(
    'tomato',
    (t) => {
      for (let i = 0; i < low.length; i++) {
        const j = (i + 1) % low.length;
        facing(
          t,
          [low[i]!, low[j]!, high[j]!, high[i]!],
          [low[i]![0] + low[j]![0], 0, low[i]![2] + low[j]![2] - 0.1],
        );
      }
    },
    shiny,
  );
  m.part(
    'cream2',
    (t) => {
      facing(
        t,
        high.map((q) => v(q[0], 0.31, q[2])),
        [0, 1, 0],
      );
      soft(t, -0.22, 0.22, 0.31, 0.62, -0.32, 0.52, 0.03);
      soft(t, -0.16, 0.16, 0.62, 0.84, -0.26, 0.1, 0.03);
    },
    satin,
  );
  m.part(
    'bulb',
    (t) => {
      for (const z of [-0.12, 0.12, 0.36])
        for (const s of [-1, 1]) box(t, s * 0.222 - 0.004, s * 0.222 + 0.004, 0.4, 0.54, z - 0.07, z + 0.07);
      box(t, -0.11, 0.11, 0.68, 0.79, -0.268, -0.26);
    },
    lit,
  );
  m.part('navy', (t) => drum(t, 0, 0.3, 0.6, 1.02, 0.1, 12, 0.02), shiny);
  m.part('snow', (t) => drum(t, 0, 0.3, 0.78, 0.88, 0.104, 12), shiny);
  for (const i of [0, 1, 2])
    m.move({ k: 'flicker', at: [0, 1.05, 0.3], by: 0.1, rate: 0.7, rise: 0.6 }, () =>
      m.part('mist', (t) => ball(t, 0.04 * i, 1.08 + i * 0.02, 0.3, 0.1, 0.9, 7, 4), { casts: false }),
    );
  // At the front, in a hat much too big: a duck. Of course it is.
  m.part('sunflower', (t) => {
    ball(t, 0, 0.42, -0.62, 0.12, 0.85, 9, 5);
    ball(t, 0, 0.58, -0.66, 0.085, 1, 9, 5);
  });
  m.part('marigold', (t) => ball(t, 0, 0.565, -0.755, 0.04, 0.45, 7, 3));
  m.part('ink', (t) => {
    for (const s of [-1, 1]) ball(t, s * 0.04, 0.6, -0.735, 0.013, 1.2, 5, 3);
  });
  m.part('navy', (t) => lathe(t, [p(0, 0.64), p(0.1, 0.64), p(0.11, 0.7), p(0, 0.72)], 11, 0, -0.65), satin);
  m.lamp([0, 0.75, -1.2], 'bulb', 1.8, 3.6);
}

/** The city's idea of a standard lamp. */
export const lampPost = piece({
  id: 'in_r113_lamp',
  name: 'Bridge lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 1.9, 1, 3, 0.1), skin: skin('teal') },
  build(o, m) {
    const h = o.h;
    m.solidRound(0, 0, 0.16, h);
    m.part(
      o.skin,
      (t) => {
        lathe(
          t,
          [
            p(0, 0),
            p(0.19, 0),
            p(0.17, 0.09),
            p(0.08, 0.16),
            p(0.065, 0.34),
            p(0.035, 0.4),
            p(0.032, h - 0.3),
            p(0, h - 0.28),
          ],
          11,
        );
        for (const s of [-1, 1])
          pipe(t, bend([0, h - 0.42, 0], [s * 0.3, h - 0.5, 0], [s * 0.27, h - 0.22, 0], 6), 0.022, 6);
      },
      satin,
    );
    lamp(
      m,
      {
        name: 'bridge lamp',
        at: [0, h - 0.1, -0.35],
        power: 1.4,
        reach: 5,
        says: ['Pop, pop, pop.', 'It’s got moths. They’re commuting.'],
      },
      () =>
        m.part(
          'butter',
          (t) => {
            for (const s of [-1, 1]) ball(t, s * 0.27, h - 0.13, 0, 0.11, 1, 11, 7);
            ball(t, 0, h - 0.18, 0, 0.13, 1, 12, 7);
          },
          { glow: 0.95, casts: false },
        ),
    );
    m.part(
      'brass',
      (t) => {
        for (const s of [-1, 0, 1]) ball(t, s * 0.27, h - 0.02 + (s ? 0 : 0.0), 0, 0.028, 1, 6, 4);
      },
      shiny,
    );
  },
});

/** The bridge flats: a very quiet street, upstairs, over a very busy one. */
const room: RoomRecipe = {
  v: 1,
  id: 'R113',
  name: 'Bridge flats',
  w: 10,
  d: 6.2,
  h: 3.4,
  yaw: -0.22,
  floor: 'boards',
  paper: 'half',
  dim: 0.25,
  paint: {
    floor: 'honey',
    floor2: 'sunflower',
    wood: 'oak',
    trim: 'snow',
    wall: 'pool',
    wall2: 'navy',
    one: 'tomato',
    two: 'teal',
    three: 'sunflower',
  },
  openings: [
    { kind: 'door', wall: 'front', along: 2.1, w: 1.25, h: 2.3, c: 'tomato' },
    { kind: 'window', wall: 'front', along: -1.8, w: 2.2, h: 1.4, up: 0.9 },
    { kind: 'window', wall: 'back', along: 0, w: 2.6, h: 1.5, up: 1.35, top: 'flat', bars: 'middle' },
    { kind: 'window', wall: 'right', along: 1.1, w: 1.1, h: 1.2, up: 1.2 },
  ],
  pieces: [
    { p: 'in_r113_cables', wall: ['back', 0], o: { w: 7.2, h: 3.2 } },
    { p: 'in_r113_strip', at: [0, 0, 0.5], o: { l: 9.9, w: 2.1 } },
    { p: 'in_r113_rod', at: [-0.35, 0, 2.05], deg: 0, o: { end: 'hat', skin: 'tomato' } },
    { p: 'in_r113_rod', at: [0.95, 0, -1.1], deg: 180, o: { end: 'swan', skin: 'navy', note: 5 } },
    { p: 'in_r113_fog', at: [-1.3, 0, -2.45], o: { w: 8.7, d: 4.6, x: 1.3, z: 2.4, turn: 168 } },
    { p: 'in_r113_troll', at: [1.95, 0, 2.2], deg: -8, o: { s: 1.4 } },
    { p: 'in_sofa', at: [-2.35, 0, 2.5], o: { w: 1.8, skin: 'sunflower', pillow: 'tomato' } },
    { p: 'in_r113_lamp', at: [-4.5, 0, 2.6], o: { h: 2, skin: 'tomato' } },
    { p: 'in_r113_lamp', at: [4.5, 0, -0.35], o: { h: 1.75, skin: 'tomato' } },
    { p: 'in_counter', wall: ['right', 1.35], o: { w: 1.9, skin: 'tomato', has: 'both' } },
    { nook: 'table', at: [-3.0, 0, -1.75] },
    {
      p: 'in_bed',
      wall: ['left', 1.95],
      o: { w: 1.5, l: 1.9, quilt: 'teal', pattern: 'stripes', head: 'bars', skin: 'brass' },
    },
    { nook: 'bed', wall: ['left', -1.85] },
    { nook: 'fond', at: [-0.1, 0, -1.95], deg: 25 },
    { p: 'in_doormat', at: [2.1, 0, -2.7], o: { skin: 'tomato' } },
  ],
};
export default room;
