import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, cos, drum, hoop, lathe, p, pipe, sin, soft, v } from '../../../../inside/shapes';
import { beltOf, eyes, flat, folk, mouse, mouth, patch, shiny, someone, wander, TAU } from './_works-one';

/** The button works: a pool of them with a springboard, one as big as a door on a thread, and a coin who wants to be one. */

const CS = ['tomato', 'sunflower', 'pool', 'flamingo', 'leaf', 'plum', 'marigold', 'teal'];
/** A button lying down: its rim, its dish and its holes (dark), `r` across half of it. */
function buttonOn(m: RoomMaker, c: string, r: number, holes = 4, h = 0.24, n = 22): void {
  const k = r * h;
  m.part(
    c,
    (t) =>
      lathe(
        t,
        [
          p(0, 0),
          p(r * 0.86, 0),
          p(r, k * 0.4),
          p(r, k * 0.7),
          p(r * 0.9, k),
          p(r * 0.8, k),
          p(r * 0.7, k * 0.62),
          p(0, k * 0.56),
        ],
        n,
      ),
    shiny,
  );
  m.part(
    'soot',
    (t) => {
      for (let i = 0; i < holes; i++) {
        const g = (i / holes) * TAU + TAU / 8;
        drum(t, cos(g) * r * 0.27, sin(g) * r * 0.27, k * 0.5, k * 0.56 + 0.012, r * 0.115, 10, 0);
      }
    },
    flat,
  );
}

/** A small plain one, for where there are hundreds. */
function chipOn(m: RoomMaker, c: string, r: number, holes: number): void {
  const k = r * 0.3;
  m.part(c, (t) => lathe(t, [p(r * 0.94, 0), p(r, k * 0.6), p(r * 0.84, k), p(0, k * 0.6)], 8), {
    gloss: 0.8,
  });
  m.part(
    'soot',
    (t) => {
      for (let i = 0; i < holes; i++) {
        const g = (i / holes) * TAU + 0.4;
        const [x, z] = [cos(g) * r * 0.34, sin(g) * r * 0.34];
        const q = r * 0.13;
        const y = k * 0.76 + 0.006;
        quad(t, [x - q, y, z - q], [x + q, y, z - q], [x + q, y, z + q], [x - q, y, z + q], [0, 1, 0]);
      }
    },
    flat,
  );
}

/** A drift of small ones: drawn as a heap with buttons lying every way on it. */
function heap(m: RoomMaker, x: number, z: number, r: number, h: number, seed: number): void {
  const n = Math.round(9 + r * 13);
  m.part(
    CS[seed % 8]!,
    (t) => lathe(t, [p(r * 1.02, 0), p(r * 0.78, h * 0.42), p(r * 0.4, h * 0.78), p(0, h * 0.86)], 14, x, z),
    { gloss: 0.5 },
  );
  for (let i = 0; i < n; i++) {
    const g = i * 2.39996 + seed;
    const k = Math.sqrt((i + 0.4) / n);
    const y = h * (1 - k) * 0.98 + 0.02;
    m.at(
      {
        at: [x + cos(g) * k * r, y, z + sin(g) * k * r],
        deg: i * 57,
        lean: ((i * 37) % 50) - 25 - k * 8,
        tip: ((i * 53) % 44) - 22,
      },
      () => chipOn(m, CS[(i + seed) % 8]!, 0.15 + ((i * 7) % 4) * 0.022, i % 3 ? 4 : 2),
    );
  }
}

/** The pool. You are not to run. */
export const pool = piece({
  id: 'in_i111_pool',
  name: 'Button pool',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 4.6, 3, 7, 0.1), d: size('Depth', 2.5, 1.5, 4, 0.1), skin: skin('pool') },
  build(o, m) {
    const [a, d] = [o.w / 2, o.d / 2];
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) {
          soft(t, -a, a, 0, 0.62, s * d - 0.12, s * d + 0.12, 0.06);
          soft(t, s * a - 0.12, s * a + 0.12, 0, 0.62, -d, d, 0.06);
        }
      },
      { gloss: 0.6 },
    );
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) {
          soft(t, -a - 0.03, a + 0.03, 0.56, 0.66, s * d - 0.16, s * d + 0.16, 0.04);
          soft(t, s * a - 0.16, s * a + 0.16, 0.56, 0.66, -d - 0.03, d + 0.03, 0.04);
        }
      },
      { gloss: 0.6 },
    );
    m.part('marigold', (t) => soft(t, -a + 0.1, a - 0.1, 0.05, 0.42, -d + 0.1, d - 0.1, 0.02), {
      gloss: 0.3,
    });
    // The water: every colour of button there is.
    const [nx, nz] = [Math.round(o.w / 0.34), Math.round(o.d / 0.32)];
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const [x, z] = [-a + 0.3 + (i * (o.w - 0.6)) / (nx - 1), -d + 0.3 + (j * (o.d - 0.6)) / (nz - 1)];
        const q = i * 7 + j * 13;
        m.at(
          {
            at: [
              x + ((q * 3) % 5) * 0.02 - 0.04,
              0.42 + ((q * 5) % 7) * 0.015,
              z + ((q * 7) % 5) * 0.02 - 0.04,
            ],
            deg: q * 41,
            lean: ((q * 29) % 36) - 18,
            tip: ((q * 17) % 36) - 18,
          },
          () => chipOn(m, CS[(q + (i % 3)) % 8]!, 0.22, q % 3 ? 4 : 2),
        );
      }
    // Somebody swimming: a head, two arms, a rubber cap. And round goes the ring.
    m.toy(
      {
        name: 'swimmer',
        kind: 'once',
        secs: 4,
        sound: 'splash',
        says: [
          '“Come in! It’s lovely! It’s sharp!”',
          'He does ten lengths before work. It takes all day.',
          'Click, clack, click, clack. That’s front crawl.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [1.3, 0, 0], every: 4 }, () =>
          m.at({ at: [-0.95, -0.42, 0.2], deg: 0 }, () => {
            someone(
              m,
              { ...folk(0, 'none'), face: { skin: 1, hair: 0, cut: 0, hat: 0, shirt: 2, glasses: false } },
              { armL: [-150, -20], armR: [-60, 20], head: [6, 0] },
              ['legL', 'legR'],
            );
            m.part(
              'tomato',
              (t) => {
                lathe(t, [p(0.25, 1.35), p(0.24, 1.5), p(0.12, 1.6), p(0, 1.62)], 14);
              },
              shiny,
            );
          }),
        );
      },
    );
    // The board, and who has been standing on the end of it since nine.
    m.at({ at: [a - 0.35, 0, 0.1] }, () => {
      m.part(
        'chrome',
        (t) => {
          for (const s of [-1, 1]) {
            pipe(t, [v(0.42, 0, s * 0.3), v(0.42, 1.5, s * 0.3)], 0.04, 6);
            pipe(
              t,
              [v(0.95, 0, s * 0.3), v(0.95, 1.95, s * 0.3), v(0.42, 1.95, s * 0.3), v(0.42, 1.45, s * 0.3)],
              0.032,
              6,
            );
          }
          for (let i = 0; i < 5; i++)
            pipe(t, [v(0.95, 0.25 + i * 0.27, -0.3), v(0.95, 0.25 + i * 0.27, 0.3)], 0.028, 5);
        },
        shiny,
      );
      m.toy(
        {
          name: 'diving board',
          kind: 'once',
          secs: 3,
          sound: 'boing',
          says: [
            '“I’m just getting used to the height.”',
            '“You go. No, you go. I’m looking at the view.”',
            'Boing. Boing. Boing. Not today.',
          ],
        },
        () => {
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0.7, 1.48, 0], by: 0.09, every: 0.5 }, () => {
            m.part('sunflower', (t) => soft(t, -0.95, 1.0, 1.46, 1.53, -0.27, 0.27, 0.02), { gloss: 0.5 });
            m.at({ at: [-0.62, 1.53, 0], deg: 60, scale: 1.5 }, () => {
              mouse(m, 'mist', 'none');
              m.part(
                'tomato',
                (t) => {
                  hoop(t, 0, 0.16, 0, 0.15, 0.05, 14, 7);
                },
                shiny,
              );
              m.part(
                'snow',
                (t) => {
                  for (let i = 0; i < 4; i++) {
                    const g = (i / 4) * TAU;
                    ball(t, cos(g) * 0.15, 0.16, sin(g) * 0.15, 0.054, 1, 7, 4);
                  }
                },
                shiny,
              );
            });
          });
        },
      );
      m.solid(0.35, 1.0, -0.36, 0.36, 2);
    });
    m.solid(-a - 0.1, a + 0.1, -d - 0.1, d + 0.1, 0.7);
    m.place([-0.6, 0, -d - 0.75], 'watch', 'stand', 180);
  },
});

/** The biggest, with its needle, and as much thread as it needs. */
export const giant = piece({
  id: 'in_i111_giant',
  name: 'The big button, and its needle',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 1.45, 0.8, 1.9, 0.05), skin: skin('tomato') },
  build(o, m) {
    const { r } = o;
    m.part(
      'oak',
      (t) => {
        for (const s of [-1, 1]) soft(t, s * r * 0.55 - 0.14, s * r * 0.55 + 0.14, 0, 0.34, -0.35, 0.5, 0.04);
        soft(t, -r * 0.8, r * 0.8, 0, 0.14, -0.3, 0.45, 0.03);
      },
      { gloss: 0.4 },
    );
    m.toy(
      {
        name: 'big button',
        kind: 'once',
        secs: 3,
        sound: 'clunk',
        says: [
          'It’s for a giant’s coat. He’s only lost the one.',
          'Four holes. You could post a cat through. We don’t.',
          'It fell off the clouds. No, it did.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, r + 0.14, 0], by: 0.16, every: 1.5 }, () => {
          m.at({ at: [0, r + 0.14, 0.2], lean: -90 }, () => buttonOn(m, o.skin, r, 4, 0.2, 36));
          const q = r * 0.27 * 0.7071;
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1])
                pipe(
                  t,
                  [
                    v(-q, r + 0.14 + s * q, 0.03),
                    v(0, r + 0.14, -0.07 - s * 0.02),
                    v(q, r + 0.14 - s * q, 0.03),
                  ],
                  0.055,
                  7,
                );
            },
            { gloss: 0.1 },
          );
        });
        // The needle, right through the floor beside it, and the thread that goes in and out of everything.
        m.part(
          'silver',
          (t) => {
            pipe(t, [v(-r - 0.72, 0, -0.5), v(-r - 0.42, 2.5, -0.1)], [0.05, 0.075], 9);
            pipe(
              t,
              Array.from({ length: 11 }, (_, i) =>
                v(-r - 0.4 + cos((i / 10) * TAU) * 0.09, 2.72 + sin((i / 10) * TAU) * 0.22, -0.08),
              ),
              0.045,
              6,
            );
          },
          shiny,
        );
        m.part(
          'snow',
          (t) =>
            pipe(
              t,
              wander(
                [
                  v(0.1, r + 0.1, -0.08),
                  v(-r * 0.6, r * 0.9, -0.5),
                  v(-r - 0.2, 1.8, -0.55),
                  v(-r - 0.4, 2.75, -0.1),
                  v(-r - 0.7, 2.2, 0.4),
                  v(-r - 0.75, 0.6, 0.3),
                  v(-r - 0.4, 0.05, -0.2),
                  v(-r + 0.2, 0.045, -0.75),
                  v(-r + 1.0, 0.045, -0.7),
                ],
                5,
              ),
              0.035,
              6,
            ),
          { gloss: 0.1 },
        );
      },
    );
    m.solid(-r * 0.95, r * 0.95, -0.3, 0.45, 2.6);
    m.solidRound(-r - 0.62, -0.35, 0.16, 2.6);
    m.place([0.4, 0, -1.2], 'work', 'work', 180);
  },
});

/** The foreman. Look at his buttons. Then look away. */
export const foreman = piece({
  id: 'in_i111_foreman',
  name: 'Foreman, done up wrong',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.35, 1, 2, 0.05), skin: skin('periwinkle') },
  build(o, m) {
    m.at({ scale: o.s }, () =>
      m.toy(
        {
          name: 'foreman',
          kind: 'once',
          secs: 2.4,
          sound: 'type',
          says: [
            'Everybody’s seen it. Nobody’s said.',
            '“Detail! That’s what counts!”',
            'Forty years in buttons.',
            'It’s been like that since the Christmas party.',
          ],
        },
        () => {
          someone(
            m,
            { face: { skin: 3, hair: 5, cut: 2, hat: 0, shirt: 4, glasses: true }, age: 60, wear: 'none' },
            { armL: [-14, 34], armR: [-14, -34], head: [-6, 6] },
          );
          // The coat: one side a button higher than the other, all the way down.
          m.part(
            o.skin,
            (t) => {
              for (const s of [-1, 1]) {
                const u = s > 0 ? 0.075 : 0;
                const at = (g: number, k: number, y: number) => v(s * sin(g) * k, y, -cos(g) * k);
                const N = 6;
                for (let i = 0; i < N; i++) {
                  const [g, e] = [(i / N) * Math.PI * 0.98 - 0.12, ((i + 1) / N) * Math.PI * 0.98 - 0.12];
                  const row: [number, number][] = [
                    [0.3, 0.3 + u],
                    [0.29, 0.6 + u],
                    [0.255, 0.88 + u * 0.5],
                    [0.16, 0.98 + u * 0.4],
                  ];
                  for (let k = 0; k + 1 < row.length; k++) {
                    const [[r0, y0], [r1, y1]] = [row[k]!, row[k + 1]!];
                    const nn: [number, number, number] = [s * sin((g + e) / 2), 0.1, -cos((g + e) / 2)];
                    quad(t, at(g, r0, y0), at(e, r0, y0), at(e, r1, y1), at(g, r1, y1), nn);
                  }
                }
              }
            },
            { gloss: 0.1, casts: false },
          );
          m.part(
            'sunflower',
            (t) => {
              for (let i = 0; i < 4; i++) {
                const y = 0.42 + i * 0.145;
                ball(t, 0.035 + (i % 2) * 0.01, y, -0.315 + i * 0.012, 0.038, 0.95, 9, 6);
              }
            },
            shiny,
          );
          m.part(
            'soot',
            (t) => {
              for (let i = 0; i < 4; i++) {
                const y = 0.49 + i * 0.145;
                pipe(t, [v(-0.09, y, -0.3 + i * 0.012), v(-0.03, y, -0.312 + i * 0.012)], 0.011, 4);
              }
            },
            flat,
          );
          m.at({ at: [0.3, 0.62, -0.12] }, () => {
            m.part('oak', (t) => soft(t, -0.12, 0.14, 0, 0.32, -0.09, -0.065, 0.008));
            m.part('paper', (t) => soft(t, -0.1, 0.12, 0.02, 0.29, -0.105, -0.09, 0.004), flat);
          });
        },
      ),
    );
  },
});
function quad(
  t: number[],
  a: readonly number[],
  b: readonly number[],
  c: readonly number[],
  d: readonly number[],
  n: readonly [number, number, number],
): void {
  const e = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!];
  const f = [d[0]! - a[0]!, d[1]! - a[1]!, d[2]! - a[2]!];
  const k =
    (e[1]! * f[2]! - e[2]! * f[1]!) * n[0] +
    (e[2]! * f[0]! - e[0]! * f[2]!) * n[1] +
    (e[0]! * f[1]! - e[1]! * f[0]!) * n[2];
  const q = k > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c];
  for (const w of q) t.push(w[0]!, w[1]!, w[2]!);
}

/** Buttons go by; one of them is a coin with a brave face, and two holes drawn on in pen. */
export const line = piece({
  id: 'in_i111_belt',
  name: 'Buttons, and a coin',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 5.2, 2, 9, 0.1), skin: skin('two') },
  build(o, m) {
    beltOf(
      m,
      {
        w: o.w,
        n: 7,
        slow: 17,
        skin: o.skin,
        sound: 'clunk',
        says: [
          'One of them’s a coin. Shh. It’s its dream.',
          '“I’m a button.” “You’re worth two pounds.” “I’m a BUTTON.”',
          'Click. Click. Click. Clink?',
        ],
      },
      (i) => {
        m.at({ at: [0, 0.26, 0.05], lean: -78 }, () => {
          if (i === 3) return;
          buttonOn(m, CS[i % 8]!, 0.27, i % 2 ? 4 : 2, 0.24, 18);
        });
        if (i === 3) {
          m.at({ at: [0, 0.27, 0.02], lean: -78 }, () => {
            m.part(
              'gold',
              (t) => {
                lathe(
                  t,
                  [
                    p(0, 0),
                    p(0.27, 0),
                    p(0.28, 0.02),
                    p(0.28, 0.05),
                    p(0.25, 0.07),
                    p(0.23, 0.05),
                    p(0, 0.05),
                  ],
                  22,
                );
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) drum(t, s * 0.08, 0.13, 0.05, 0.056, 0.032, 8, 0);
              },
              flat,
            );
          });
          eyes(m, 0, 0.31, -0.06, 0.055, 0.13, [0.2, 0.1]);
          m.part('ink', (t) => mouth(t, 0, 0.24, -0.075, 0.09, 1, 0.012), flat);
        }
      },
    );
    m.place([o.w * 0.24, 0, 0.8], 'work', 'work', 0);
    m.place([-o.w * 0.16, 0, 0.8], 'work', 'work', 0);
  },
});

/** Drifts of them, in the corners, where the broom sends them. One is on a spring. */
export const drift = piece({
  id: 'in_i111_drift',
  name: 'Drift of buttons',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {
    r: size('How big', 0.75, 0.4, 1.3, 0.05),
    h: size('How high', 0.75, 0.3, 1.4, 0.05),
    n: count('Which colours', 1, 0, 7),
  },
  build(o, m) {
    heap(m, 0, 0, o.r, o.h, o.n);
    m.toy(
      {
        name: 'button on a spring',
        kind: 'once',
        secs: 2.4,
        sound: 'boing',
        note: o.n,
        says: [
          'Boing! We don’t know which one it is until it is.',
          'Every heap’s got one.',
          'Popped off a waistcoat in 1961. Still going.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.8, 0], every: 0.8 }, () => {
          m.at({ at: [0, o.h * 0.88, 0], lean: -20 }, () => {
            buttonOn(m, CS[(o.n + 3) % 8]!, 0.26, 2, 0.26, 16);
            eyes(m, 0, 0.12, -0.06, 0.05, 0.14);
          });
        });
      },
    );
  },
});

/** A rug, sewn on. */
export const rug = piece({
  id: 'in_i111_rug',
  name: 'Rug, sewn on',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 3, 1, 5, 0.1), d: size('Depth', 1.7, 0.8, 4, 0.1), skin: skin('powder') },
  build(o, m) {
    const [a, d] = [o.w / 2, o.d / 2];
    m.part(o.skin, (t) => soft(t, -a, a, 0, 0.03, -d, d, 0.012), { gloss: 0.03, casts: false });
    m.part(
      'snow',
      (t) => {
        const n = Math.round(o.w / 0.26);
        for (let i = 0; i < n; i++)
          for (const s of [-1, 1]) {
            const x = -a + 0.18 + (i * (o.w - 0.36)) / (n - 1);
            patch(
              t,
              [
                p(x - 0.07, s * (d - 0.13) - 0.018),
                p(x + 0.07, s * (d - 0.13) - 0.018),
                p(x + 0.07, s * (d - 0.13) + 0.018),
                p(x - 0.07, s * (d - 0.13) + 0.018),
              ],
              0.045,
            );
          }
      },
      { ...flat, casts: false },
    );
    for (const [x, z, i] of [
      [-1, -1, 0],
      [1, -1, 1],
      [1, 1, 2],
      [-1, 1, 3],
    ] as const)
      m.at({ at: [x * (a - 0.32), 0.02, z * (d - 0.36)] }, () => buttonOn(m, CS[i + 3]!, 0.17, 4, 0.2, 14));
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I111',
  name: 'Button works',
  w: 13,
  d: 7.8,
  h: 3.9,
  floor: 'boards',
  paper: 'dots',
  paint: { floor: 'birch', floor2: 'oat' },
  says: [
    'I’ve found the one that fell off. Now I’ve lost the shirt.',
    'Don’t tell him about his coat.',
    'It all came undone on Wednesday.',
    'Bright as one, my mum says.',
    'They get everywhere. EVERYWHERE.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 1, w: 1.9, h: 2.7, c: 'tomato' },
    { kind: 'window', wall: 'back', along: -0.9, w: 1.5, h: 1.5, up: 1.7, top: 'round' },
    { kind: 'window', wall: 'back', along: -2.8, w: 1.5, h: 1.5, up: 1.7, top: 'round' },
    { kind: 'window', wall: 'left', along: 0, w: 1.7, h: 1.7, up: 1.3, top: 'round' },
    { kind: 'window', wall: 'front', along: 4.2, w: 1.8, h: 1.6, up: 1 },
    { kind: 'window', wall: 'front', along: -3.6, w: 1.8, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_i111_giant', at: [3.4, 0, 2.3], deg: -6, o: { r: 1.5 } },
    { p: 'in_i111_belt', at: [-1.9, 0, 2.55], o: { w: 5 } },
    { p: 'in_i111_pool', at: [-3.4, 0, -0.5], deg: 5, o: { w: 4.4, d: 2.3 } },
    { p: 'in_i111_foreman', at: [0.75, 0, -0.1], deg: 14 },
    { p: 'in_i111_drift', at: [5.4, 0, -0.1], o: { r: 0.85, h: 0.85, n: 1 } },
    { p: 'in_i111_drift', at: [4.6, 0, -1.4], o: { r: 0.6, h: 0.5, n: 4 } },
    { p: 'in_i111_rug', at: [2.0, 0, -1.8], deg: -8 },
    { p: 'in_w1_lunch', at: [4.5, 0, -2.9], deg: -24, o: { in: 'cake', skin: 'leaf', s: 1.5 } },
    { p: 'in_w1_lamp', at: [2.9, 0, -0.4], o: { drop: 0.7, skin: 'two' } },
    { p: 'in_w1_lamp', at: [-0.7, 0, 1.0], o: { drop: 0.7, skin: 'two' } },
    { p: 'in_w1_lamp', at: [-4.0, 0, -1.6], o: { drop: 0.7, skin: 'two' } },
  ],
};
export default room;
