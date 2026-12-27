import { count, pick, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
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
import { bowTie, disc, flat, folk, glasses, matt, mouse, satin, shiny, TAU } from './_towers';

/** The bar chart: it comes up through the floor, and accounts has to climb to its desks. */

/**
 * A bar, grass on top, and a pedal in front of it. Whoever steps on that sends the bar up, with a note, and whoever has
 * a desk on it as well; six in a row are a tune, and two people running about on them a very good year.
 */
export const bar = piece({
  id: 'in_c212_bar',
  name: 'Bar of the chart',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    h: size('Height', 1.2, 0.2, 3, 0.05),
    w: size('Width', 1.4, 0.7, 2.4, 0.05),
    d: size('Depth', 1.3, 0.7, 2.4, 0.05),
    up: size('How far it goes up', 0.9, 0.1, 1.6, 0.05),
    skin: skin('coral'),
    on: pick('On it', ['nothing', 'mole', 'pig', 'duck', 'goat', 'tree', 'tent'], 'nothing'),
    ladder: count('Ladder', 0, 0, 1),
    note: count('Note', 0, 0, 24),
  },
  build(o, m) {
    const [x, z, h] = [o.w / 2, o.d / 2, o.h];
    // Where it comes through the floor.
    m.part(
      'cocoa',
      (t) => {
        soft(t, -x - 0.12, x + 0.12, 0, 0.05, -z - 0.12, z + 0.12, 0.02);
      },
      matt,
    );
    m.toy(
      {
        name: 'a bar',
        note: o.note,
        kind: 'once',
        secs: 1.5,
        tread: true,
        sound: 'piano',
        then: [['boing', 0.05, o.note]],
        says: [
          'Up a bit. That’ll be the biscuits.',
          'It’s gone up! Hold on to your tea!',
          'And down. There’s been a correction.',
          'We don’t know what it’s a chart of. It’s doing well, though.',
        ],
      },
      () => {
        m.part(o.skin, (t) => soft(t, -x + 0.06, x - 0.06, 0, 0.05, -z - 1.12, -z - 0.42, 0.03), {
          gloss: 0.8,
          pad: true,
        });
        m.part(
          'snow',
          (t) => {
            const at = -z - 0.77;
            const q = [
              [-0.09, -0.2],
              [0.09, -0.2],
              [0.09, 0.02],
              [0.24, 0.02],
              [0, 0.24],
              [-0.24, 0.02],
              [-0.09, 0.02],
            ] as const;
            facing(
              t,
              q.map(([a, b]) => v(a, 0.054, at + b)),
              [0, 1, 0],
            );
          },
          flat,
        );
        m.move({ k: 'open', way: [0, o.up, 0], time: 0.16 }, () => {
          m.part(o.skin, (t) => soft(t, -x, x, -o.up - 0.08, h - 0.05, -z, z, 0.05), { gloss: 0.7 });
          m.part(
            `${o.skin}+`,
            (t) => {
              for (let y = 0.25; y < h - 0.15; y += 0.25)
                box(t, -x * 0.98, x * 0.98, y - 0.008, y + 0.008, -z - 0.005, -z, ['z+']);
            },
            flat,
          );
          // Turf, hanging over.
          m.part(
            'meadow',
            (t) => {
              soft(t, -x - 0.05, x + 0.05, h - 0.09, h + 0.03, -z - 0.05, z + 0.05, 0.05);
              const n = Math.round(o.w * 5);
              for (let i = 0; i < n; i++) {
                const a = -x + ((i + 0.5) / n) * o.w;
                board(
                  t,
                  [
                    p(a - o.w / n / 2, h - 0.05),
                    p(a + o.w / n / 2, h - 0.05),
                    p(a, h - 0.17 - (i % 3) * 0.05),
                  ],
                  -z - 0.05,
                  0.04,
                );
              }
            },
            matt,
          );
          m.part(
            'leaf',
            (t) => {
              for (let i = 0; i < 9; i++) {
                const [a, b] = [
                  (((i * 37) % 100) / 100 - 0.5) * o.w * 0.9,
                  (((i * 61) % 100) / 100 - 0.5) * o.d * 0.9,
                ];
                for (const s of [-1, 0, 1])
                  pipe(t, [v(a, h + 0.02, b), v(a + s * 0.05, h + 0.13, b)], [0.014, 0.003], 4);
              }
            },
            matt,
          );
          m.part(
            'snow',
            (t) => {
              for (let i = 0; i < 4; i++) {
                const [a, b] = [
                  (((i * 53) % 100) / 100 - 0.5) * o.w * 0.85,
                  (((i * 29) % 100) / 100 - 0.5) * o.d * 0.85,
                ];
                ball(t, a, h + 0.05, b, 0.035, 0.7, 6, 3);
              }
            },
            matt,
          );
          // (Whoever is on it hangs about in the air for a bit.)
          m.move({ k: 'bob', way: [0, 0.34, 0], every: 0.75 }, () =>
            m.at({ at: [0, h + 0.02, 0] }, () => onTop(m, o.on)),
          );
          if (o.ladder)
            m.at({ at: [x * 0.45, 0, -z - 0.12], lean: 8 }, () =>
              m.part(
                'larch',
                (t) => {
                  for (const s of [-1, 1])
                    pipe(t, [v(s * 0.19, 0.02, -0.1), v(s * 0.19, h + 0.32, -0.1)], 0.03, 6);
                  for (let y = 0.22; y < h + 0.2; y += 0.26)
                    pipe(t, [v(-0.19, y, -0.1), v(0.19, y, -0.1)], 0.022, 5);
                },
                { gloss: 0.4 },
              ),
            );
        });
      },
    );
    m.solid(-x, x, -z, z, h);
  },
});

/** A desk just big enough, for up there. */
function littleDesk(m: RoomMaker, c: string): void {
  m.part(
    c,
    (t) => {
      soft(t, -0.46, 0.46, 0.44, 0.5, -0.5, -0.14, 0.02);
      for (const s of [-1, 1]) soft(t, s * 0.36 - 0.07, s * 0.36 + 0.07, 0, 0.45, -0.46, -0.18, 0.02);
    },
    satin,
  );
}
function onTop(m: RoomMaker, who: string): void {
  if (who === 'mole') {
    littleDesk(m, 'oak');
    m.part(
      'snow',
      (t) => {
        soft(t, -0.4, -0.12, 0.5, 0.62, -0.42, -0.2, 0.01);
      },
      matt,
    );
    m.part(
      'ink',
      (t) => {
        soft(t, 0.1, 0.38, 0.5, 0.56, -0.42, -0.2, 0.012);
      },
      satin,
    );
    m.at({ at: [0, 0.12, 0.2] }, () =>
      folk(m, {
        c: 'slate',
        belly: 'cream2',
        ear: 'none',
        muzzle: 'icing',
        nose: 'coral',
        arms: 'front',
        head: () => {
          glasses(m, 'gold');
          m.part(
            'sunflower',
            (t) => {
              drum(t, 0, 0, 0.13, 0.25, 0.17, 13, 0.05);
              box(t, -0.17, 0.17, 0.12, 0.15, -0.24, -0.1);
            },
            shiny,
          );
          m.part('neonyellow', (t) => ball(t, 0, 0.2, -0.17, 0.045, 1, 8, 5), { glow: 1 });
        },
        body: () => bowTie(m, 'tomato'),
      }),
    );
  } else if (who === 'pig') {
    littleDesk(m, 'larch');
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i < 9; i++)
          drum(
            t,
            -0.28 + (i % 3) * 0.06 * ((i % 2) + 1),
            -0.32 + (i % 2) * 0.1,
            0.5 + Math.floor(i / 3) * 0.035,
            0.53 + Math.floor(i / 3) * 0.035,
            0.07,
            10,
            0.006,
          );
      },
      shiny,
    );
    m.at({ at: [0, 0.1, 0.22] }, () =>
      folk(m, {
        c: 'icing',
        belly: 'shell',
        ear: 'floppy',
        muzzle: 'flamingo',
        nose: 'flamingo',
        arms: 'front',
        fat: 1.2,
        body: () => m.part('navy', (t) => lathe(t, [p(0.262, 0.1), p(0.24, 0.32), p(0.17, 0.48)], 13), matt),
      }),
    );
  } else if (who === 'duck') {
    // Quack-ounts receivable.
    m.part(
      'snow',
      (t) => {
        ball(t, 0, 0.2, 0.05, 0.22, 0.85, 12, 7);
        ball(t, 0, 0.46, -0.08, 0.14, 1, 11, 7);
        pipe(t, [v(0, 0.22, 0.2), v(0, 0.32, 0.36)], [0.12, 0.03], 7);
      },
      { gloss: 0.3 },
    );
    m.part(
      'marigold',
      (t) => {
        ball(t, 0, 0.44, -0.23, 0.08, 0.4, 9, 4);
        for (const s of [-1, 1]) soft(t, s * 0.09 - 0.05, s * 0.09 + 0.05, 0, 0.03, -0.14, 0.04, 0.01);
      },
      shiny,
    );
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.065, 0.5, -0.195, 0.022, 1.2, 6, 4);
      },
      shiny,
    );
    m.part(
      'teal',
      (t) => {
        drum(t, 0, -0.08, 0.56, 0.6, 0.16, 12, 0.01);
      },
      satin,
    );
  } else if (who === 'goat') {
    // The mountaineer. He came for the audit and stayed for the view.
    m.at({ at: [0.1, 0, 0.05], deg: 8, scale: 1.12 }, () =>
      folk(m, {
        c: 'snow',
        belly: 'cream2',
        ear: 'floppy',
        muzzle: 'cream2',
        arms: 'wave',
        head: () => {
          m.part(
            'walnut',
            (t) => {
              for (const s of [-1, 1])
                pipe(
                  t,
                  bend([s * 0.07, 0.16, 0], [s * 0.1, 0.36, 0.06], [s * 0.17, 0.32, 0.24], 5),
                  [0.042, 0.036, 0.03, 0.02, 0.006],
                  6,
                );
            },
            satin,
          );
          m.part(
            'cream2',
            (t) =>
              lathe(
                t,
                [p(0.05, -0.12), p(0.035, -0.22), p(0, -0.32)].map(([a, b]) => p(a, b)),
                7,
                0,
                -0.15,
              ),
            matt,
          );
          m.part(
            'tomato',
            (t) => {
              lathe(t, [p(0.2, 0.09), p(0.17, 0.17), p(0.09, 0.22), p(0, 0.23)], 13);
            },
            matt,
          );
          m.part(
            'lagoon',
            (t) => {
              for (const s of [-1, 1]) board(t, round(10, 0.058, s * 0.082, 0.05), -0.232, 0.02);
            },
            shiny,
          );
        },
        body: () => {
          m.part(
            'tomato',
            (t) => {
              lathe(t, [p(0.225, 0.1), p(0.21, 0.33), p(0.15, 0.48)], 13);
              soft(t, -0.16, 0.16, 0.16, 0.5, 0.14, 0.34, 0.05);
            },
            { gloss: 0.3 },
          );
          m.part(
            'sunflower',
            (t) => {
              pipe(
                t,
                Array.from({ length: 13 }, (_, i) => {
                  const a = (i / 12) * TAU;
                  return v(cos(a) * 0.19, 0.3 + cos(a) * 0.16, sin(a) * 0.21);
                }),
                0.026,
                5,
              );
            },
            matt,
          );
        },
      }),
    );
    // The flag he is waving at the finance director.
    m.part('chrome', (t) => pipe(t, [v(0.5, 0.0, -0.05), v(0.5, 1.5, -0.05)], 0.022, 6), shiny);
    m.move(
      { k: 'swing', axis: [0, 1, 0], at: [0.5, 0, -0.05], by: 0.24, every: 1.2 },
      () =>
        m.part(
          'sunflower',
          (t) => {
            const at = (i: number, y: number): V3 => v(0.5 - i * 0.12, y, -0.05 + sin(i * 1.3) * 0.04);
            for (let i = 0; i < 5; i++) {
              const q = [at(i, 1.06), at(i + 1, 1.06), at(i + 1, 1.48), at(i, 1.48)];
              facing(t, q, [0, 0, -1]);
              facing(t, q, [0, 0, 1]);
            }
          },
          { gloss: 0.3 },
        ),
      false,
    );
  } else if (who === 'tent') {
    // Somebody from invoices. It was a long way up, and it got dark.
    m.part(
      'sunflower',
      (t) => {
        for (const s of [-1, 1])
          for (const e of [-1, 1])
            facing(
              t,
              [v(s * 0.5, 0, -0.4), v(0, 0.72, -0.42), v(0, 0.72, 0.42), v(s * 0.5, 0, 0.4)].map(
                ([a, y, b]) => v(a + s * e * 0.008, y, b),
              ),
              [s * e, 0.6 * e, 0],
            );
        facing(t, [v(-0.5, 0, 0.4), v(0.5, 0, 0.4), v(0, 0.72, 0.42)], [0, 0, 1]);
      },
      matt,
    );
    m.part(
      'tangerine',
      (t) => {
        for (const s of [-1, 1])
          for (const e of [-1, 1])
            facing(t, [v(s * 0.5, 0, -0.4), v(s * 0.2, 0, -0.52), v(0, 0.72, -0.42)], [0, 0, e]);
      },
      matt,
    );
    m.part(
      'ink',
      (t) => facing(t, [v(-0.44, 0.01, -0.3), v(0.44, 0.01, -0.3), v(0, 0.66, -0.3)], [0, 0, -1]),
      flat,
    );
    m.part(
      'tomato',
      (t) => {
        for (const s of [-1, 1]) {
          pipe(t, [v(s * 0.1, 0.09, -0.3), v(s * 0.11, 0.09, -0.62)], 0.07, 7);
          ball(t, s * 0.12, 0.16, -0.66, 0.085, 1.4, 8, 5);
        }
      },
      matt,
    );
  } else if (who === 'tree') {
    m.part('walnut', (t) => pipe(t, [v(0.1, 0, 0.1), v(0.1, 0.6, 0.1)], [0.07, 0.05], 7), matt);
    m.part(
      'leaf',
      (t) => {
        ball(t, 0.1, 0.78, 0.1, 0.34, 0.9, 11, 7);
        ball(t, -0.1, 0.62, 0, 0.2, 0.9, 9, 5);
      },
      matt,
    );
    m.part(
      'tomato',
      (t) => {
        for (let i = 0; i < 6; i++)
          ball(
            t,
            0.1 + cos(i * 2.4) * 0.3,
            0.72 + sin(i * 1.7) * 0.16,
            0.1 - Math.abs(sin(i * 2.4)) * 0.3,
            0.045,
            1,
            6,
            4,
          );
      },
      shiny,
    );
  }
}

/** The line graph has got out. */
export const line = piece({
  id: 'in_c212_line',
  name: 'Line that got out',
  shelf: 'show',
  zero: 'wall',
  params: {
    w: size('Width', 6.4, 3, 10, 0.1),
    h: size('Height', 2.6, 1.4, 4, 0.05),
    skin: skin('tomato'),
    way: count('Which way', 0, 0, 1),
  },
  build(o, m) {
    const k = o.way ? -1 : 1;
    const pts: P2[] = [
      [0, 0.04],
      [0.12, 0.2],
      [0.22, 0.12],
      [0.36, 0.42],
      [0.47, 0.3],
      [0.62, 0.62],
      [0.72, 0.5],
      [0.88, 0.9],
    ].map(([a, b]) => p(k * (0.5 - a!) * o.w, b! * o.h));
    // The squared paper behind it.
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i <= 8; i++) {
          const x = (i / 8 - 0.5) * o.w;
          box(t, x - 0.008, x + 0.008, 0, o.h, -0.008, 0, ['z+']);
        }
        for (let j = 0; j <= 5; j++)
          box(t, -o.w / 2, o.w / 2, (j / 5) * o.h - 0.008, (j / 5) * o.h + 0.008, -0.008, 0, ['z+']);
      },
      flat,
    );
    m.toy(
      {
        name: 'the line',
        kind: 'once',
        secs: 3,
        sound: 'slide',
        says: [
          'It went up, and up, and then it saw the window.',
          'Somebody hold the other end!',
          'It’s halfway to the harbour. Sales are up, though.',
        ],
      },
      () => {
        m.move(
          { k: 'swing', axis: [0, 0, 1], at: [pts[0]![0], pts[0]![1], 0], by: 0.035, every: 0.4 },
          () => {
            m.part(
              o.skin,
              (t) => {
                for (let i = 0; i + 1 < pts.length; i++)
                  pipe(
                    t,
                    [v(pts[i]![0], pts[i]![1], -0.09), v(pts[i + 1]![0], pts[i + 1]![1], -0.09)],
                    0.07,
                    8,
                  );
              },
              shiny,
            );
            m.part(
              'snow',
              (t) => {
                for (const [a, b] of pts) ball(t, a, b, -0.1, 0.11, 1, 10, 6);
              },
              shiny,
            );
            // A mouse, going along.
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1])
                  ball(t, pts[7]![0] + s * 0.035, pts[7]![1] + 0.03, -0.2, 0.016, 1.2, 6, 3);
              },
              shiny,
            );
          },
        );
      },
    );
  },
});

/** The pie chart. It is a pie. Somebody has had the biggest slice. */
export const pie = piece({
  id: 'in_c212_pie',
  name: 'Pie chart',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 0.85, 0.5, 1.4, 0.05), skin: skin('teal') },
  build(o, m) {
    const r = o.r;
    m.part(
      o.skin,
      (t) => {
        drum(t, 0, 0, 0, 0.06, r * 0.55, 18, 0.02);
        pipe(t, [v(0, 0.05, 0), v(0, 0.5, 0)], 0.1, 9);
        drum(t, 0, 0, 0.5, 0.58, r * 1.18, 28, 0.03);
      },
      satin,
    );
    m.part(
      'snow',
      (t) =>
        lathe(
          t,
          [p(0, 0.59), p(r * 0.8, 0.59), p(r * 1.06, 0.68), p(r * 1.02, 0.69), p(r * 0.8, 0.63), p(0, 0.63)],
          26,
        ),
      shiny,
    );
    const slices: [number, number, string][] = [
      [0, 0.34, 'jam'],
      [0.34, 0.6, 'marigold'],
      [0.6, 0.76, 'meadow'],
    ];
    const wedge = (a0: number, a1: number, filling: string) => {
      const n = Math.max(3, Math.round((a1 - a0) * 26));
      const at = (e: number, q: number, y: number): V3 => {
        const a = (a0 + ((a1 - a0) * e) / n) * TAU;
        return v(cos(a) * q, y, sin(a) * q);
      };
      m.part(
        'crust',
        (t) => {
          for (let i = 0; i < n; i++) {
            const d = at(i + 0.5, 1, 0);
            facing(
              t,
              [
                at(i, r * 0.94, 0.64),
                at(i + 1, r * 0.94, 0.64),
                at(i + 1, r * 0.98, 0.88),
                at(i, r * 0.98, 0.88),
              ],
              [d[0], 0, d[2]],
            );
            facing(
              t,
              [
                at(i, r * 0.76, 0.85),
                at(i + 1, r * 0.76, 0.85),
                at(i + 1, r * 0.98, 0.88),
                at(i, r * 0.98, 0.88),
              ],
              [0, 1, 0],
            );
            if (i % 2 === 0) {
              const c = at(i + 0.5, r * 0.88, 0.89);
              ball(t, c[0], c[1], c[2], r * 0.075, 0.6, 7, 4);
            }
          }
          for (const e of [0, n]) {
            const a = (a0 + ((a1 - a0) * e) / n) * TAU;
            const s = e ? 1 : -1;
            facing(
              t,
              [v(0, 0.64, 0), at(e, r * 0.94, 0.64), at(e, r * 0.94, 0.7), v(0, 0.7, 0)],
              [-sin(a) * s, 0, cos(a) * s],
            );
          }
        },
        matt,
      );
      m.part(
        filling,
        (t) => {
          for (let i = 0; i < n; i++)
            facing(t, [v(0, 0.85, 0), at(i, r * 0.77, 0.85), at(i + 1, r * 0.77, 0.85)], [0, 1, 0]);
          for (const e of [0, n]) {
            const a = (a0 + ((a1 - a0) * e) / n) * TAU;
            const s = e ? 1 : -1;
            facing(
              t,
              [v(0, 0.7, 0), at(e, r * 0.94, 0.7), at(e, r * 0.94, 0.85), v(0, 0.85, 0)],
              [-sin(a) * s, 0, cos(a) * s],
            );
          }
        },
        shiny,
      );
    };
    m.toy(
      {
        name: 'the pie chart',
        kind: 'once',
        secs: 9.5,
        sound: 'slide',
        then: [
          ['swish', 1.1],
          ['swish', 2.4, 3],
          ['swish', 3.7, 6],
          ['boing', 5],
          ['parp', 6.1, 5],
          ['giggle', 7],
        ],
        says: [
          'Watch it. It’s shrinking. WATCH it.',
          'Red’s jam. Orange is apricot. Green’s a mistake.',
          'A quarter of it’s missing. It was like that when I found it.',
          'We’re behind on pie. We’re ahead on crumbs.',
          'Any way you slice it. So we did.',
        ],
      },
      () => {
        slices.forEach(([a, b, c], i) => {
          const q = ((a + b) / 2) * TAU;
          // Out it comes, a little; and then it isn't there.
          const mid = v(cos(q) * r * 0.5, 0.72, sin(q) * r * 0.5);
          m.vanish(
            mid,
            () =>
              m.move({ k: 'open', way: [cos(q) * 0.16, i === 1 ? 0.18 : 0.02, sin(q) * 0.16] }, () =>
                wedge(a, b, c),
              ),
            { after: 1.1 + i * 1.3 },
          );
          for (let k = 0; k < 6; k++)
            m.passes(
              [cos(q + k) * 0.5, -0.6, sin(q + k) * 0.5],
              () =>
                m.part(k % 2 ? 'crust' : c, (t) => ball(t, mid[0], 0.8, mid[2], 0.045, 0.8, 5, 3), {
                  casts: false,
                }),
              { after: 1.1 + i * 1.3, lasts: 0.7, up: 0.5 },
            );
        });
        // It was him. He has a figure of his own now.
        m.appear(
          [0, 0.6, 0],
          () =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.62, 0], by: 0.08, every: 1.1 }, () =>
              m.at({ at: [0, 0.62, 0], scale: 3.5, deg: 14 }, () => {
                mouse(m, 'mist');
                m.part('snow', (t) => ball(t, 0, 0.095, -0.05, 0.088, 0.95, 10, 6), { gloss: 0.15 });
                m.part('jam', (t) => {
                  ball(t, 0.03, 0.168, -0.092, 0.013, 0.7, 6, 3);
                  ball(t, -0.028, 0.158, -0.09, 0.01, 0.7, 6, 3);
                });
                m.part('tomato', (t) =>
                  pipe(t, [v(-0.05, 0.15, -0.075), v(0, 0.135, -0.1), v(0.05, 0.15, -0.075)], 0.012, 5),
                );
              }),
            ),
          { after: 5 },
        );
      },
    );
    m.part(
      'crust',
      (t) => {
        for (let i = 0; i < 8; i++) {
          const a = (0.79 + i * 0.024) * TAU;
          const q = r * (0.3 + ((i * 5) % 7) / 11);
          ball(t, cos(a) * q, 0.64, sin(a) * q, 0.022, 0.7, 5, 3);
        }
      },
      matt,
    );
    m.part(
      'chrome',
      (t) => {
        const a = 0.88 * TAU;
        const [c, s] = [cos(a), sin(a)];
        const at = (q: number, w: number) => v(c * q - s * w, 0.66, s * q + c * w);
        pipe(t, [at(r * 1.12, 0), at(r * 0.62, 0)], 0.022, 6);
        for (const w of [-0.05, 0, 0.05]) pipe(t, [at(r * 0.62, w), at(r * 0.4, w)], 0.012, 5);
        pipe(t, [at(r * 0.62, -0.05), at(r * 0.62, 0.05)], 0.014, 5);
      },
      shiny,
    );
    m.solidRound(0, 0, r * 1.1, 0.8);
    m.place([0, 0, -r - 0.75], 'eat', 'stand', 180);
  },
});

/** Two round rugs, and what belongs on both. */
export const venn = piece({
  id: 'in_c212_venn',
  name: 'Two rugs and a cat',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 1.35, 0.8, 2, 0.05), a: skin('pool'), b: skin('flamingo', 'And') },
  build(o, m) {
    const { r } = o;
    const q = r * 0.62;
    m.part(o.a, (t) => disc(t, q, 0.012, 0, r, 40), matt);
    m.part(o.b, (t) => disc(t, -q, 0.016, 0, r, 40), matt);
    // Where they meet.
    m.part(
      'violet',
      (t) => {
        const top = Math.sqrt(r * r - q * q);
        const n = 12;
        const pts: V3[] = [];
        for (let i = 0; i <= n; i++) {
          const z = top - (2 * top * i) / n;
          pts.push(v(-q + Math.sqrt(Math.max(0, r * r - z * z)), 0.02, z));
        }
        for (let i = 1; i < n; i++) {
          const z = -top + (2 * top * i) / n;
          pts.push(v(q - Math.sqrt(Math.max(0, r * r - z * z)), 0.02, z));
        }
        facing(t, pts, [0, 1, 0]);
      },
      matt,
    );
    // On the one: a ball of wool. On the other: paperwork. In the middle, one who sleeps on both.
    m.part(
      'marigold',
      (t) => {
        ball(t, q * 1.75, 0.2, 0.15, 0.2, 1, 12, 7);
        pipe(
          t,
          [
            v(q * 1.75 - 0.15, 0.06, 0),
            v(q * 1.45, 0.03, -0.25),
            v(q * 1.7, 0.03, -0.5),
            v(q * 1.3, 0.03, -0.62),
          ],
          0.018,
          5,
        );
      },
      matt,
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 5; i++) sheaf(t, -q * 1.72 + (i % 2) * 0.03, 0.02 + i * 0.05, 0.1);
      },
      matt,
    );
    m.toy(
      {
        name: 'the cat',
        kind: 'once',
        secs: 2.6,
        sound: 'meow',
        says: [
          'Things that are soft. Things that are ours. Her.',
          'She’s in both. She’s in everything.',
          'It’s a very good diagram. Don’t wake it.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.65 }, () => {
          m.at({ at: [0, 0.02, 0], scale: 1.35 }, () => {
            m.part(
              'ginger',
              (t) => {
                pipe(
                  t,
                  bend([0.2, 0.13, 0.08], [0, 0.2, 0.32], [-0.2, 0.13, 0.05], 5),
                  [0.12, 0.145, 0.15, 0.14, 0.11],
                  10,
                );
                ball(t, 0.14, 0.14, -0.1, 0.125, 0.9, 12, 7);
                for (const s of [-1, 1]) lathe(t, [p(0.045, 0.22), p(0, 0.33)], 6, 0.14 + s * 0.07, -0.09);
                pipe(
                  t,
                  bend([-0.22, 0.09, 0.08], [-0.3, 0.05, -0.2], [0.0, 0.05, -0.24], 5),
                  [0.055, 0.05, 0.045, 0.04, 0.025],
                  7,
                );
              },
              { gloss: 0.12 },
            );
            m.part(
              'cream2',
              (t) => {
                ball(t, 0.14, 0.1, -0.2, 0.055, 0.7, 8, 4);
                for (const a of [-0.12, 0, 0.12]) pipe(t, [v(a, 0.29, 0.1), v(a, 0.25, 0.24)], 0.02, 4);
              },
              matt,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1])
                  pipe(
                    t,
                    bend(
                      [0.14 + s * 0.055 - 0.025, 0.165, -0.215],
                      [0.14 + s * 0.055, 0.15, -0.225],
                      [0.14 + s * 0.055 + 0.025, 0.165, -0.215],
                      3,
                    ),
                    0.006,
                    4,
                  );
              },
              flat,
            );
          });
        });
      },
    );
    m.solidRound(0, 0, 0.35, 0.4);
  },
});

/** The scatter graph: somebody was carrying peas. */
export const scatter = piece({
  id: 'in_c212_scatter',
  name: 'Scatter graph',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { s: size('How big', 1.7, 0.8, 2.6, 0.1) },
  build(o, m) {
    const s = o.s / 2;
    m.part('snow', (t) => box(t, -s, s, 0, 0.012, -s, s, ['y-']), matt);
    m.part(
      'periwinkle',
      (t) => {
        for (let i = 1; i < 8; i++) {
          const a = -s + (o.s * i) / 8;
          facing(
            t,
            [
              v(a - 0.006, 0.015, -s),
              v(a + 0.006, 0.015, -s),
              v(a + 0.006, 0.015, s),
              v(a - 0.006, 0.015, s),
            ],
            [0, 1, 0],
          );
          facing(
            t,
            [
              v(-s, 0.015, a - 0.006),
              v(s, 0.015, a - 0.006),
              v(s, 0.015, a + 0.006),
              v(-s, 0.015, a + 0.006),
            ],
            [0, 1, 0],
          );
        }
      },
      flat,
    );
    m.part(
      'ink',
      (t) => {
        facing(
          t,
          [
            v(s * 0.9, 0.017, -s * 0.9),
            v(s * 0.9, 0.017, s * 0.95),
            v(s * 0.87, 0.017, s * 0.95),
            v(s * 0.87, 0.017, -s * 0.9),
          ],
          [0, 1, 0],
        );
        facing(
          t,
          [
            v(s * 0.9, 0.017, -s * 0.9),
            v(-s * 0.95, 0.017, -s * 0.9),
            v(-s * 0.95, 0.017, -s * 0.87),
            v(s * 0.9, 0.017, -s * 0.87),
          ],
          [0, 1, 0],
        );
      },
      flat,
    );
    m.toy(
      {
        name: 'the scatter graph',
        kind: 'once',
        secs: 2.4,
        sound: 'pop',
        says: [
          'Peas. They’re going up, mostly.',
          'I tripped. It’s very good data.',
          'That one there is a sprout. We ignore that one.',
        ],
      },
      () => {
        for (let k = 0; k < 4; k++)
          m.move({ k: 'bob', way: [0, 0.16 + k * 0.05, 0], every: 0.48, phase: k / 4 }, () =>
            m.part(
              'meadow',
              (t) => {
                for (let i = k; i < 26; i += 4) {
                  const u = ((i * 41) % 100) / 100;
                  const e = (((i * 67) % 100) / 100 - 0.5) * 0.5;
                  ball(
                    t,
                    s * (0.8 - u * 1.6),
                    0.05,
                    s * Math.max(-0.8, Math.min(0.85, -0.7 + u * 1.45 + e)),
                    0.042,
                    1,
                    7,
                    4,
                  );
                }
              },
              shiny,
            ),
          );
        m.part('leaf', (t) => ball(t, s * 0.45, 0.08, s * 0.7, 0.08, 1, 9, 5), matt);
      },
    );
    m.at({ at: [-s * 0.95, 0.1, -s * 0.7], tip: 105, deg: 30 }, () =>
      m.part(
        'coral',
        (t) =>
          lathe(t, [p(0.08, 0), p(0.2, 0.1), p(0.26, 0.24), p(0.235, 0.24), p(0.17, 0.12), p(0, 0.05)], 16),
        shiny,
      ),
    );
  },
});
/** A pile's one sheaf. */
function sheaf(t: Tris, x: number, y: number, z: number): void {
  soft(t, x - 0.17, x + 0.17, y, y + 0.045, z - 0.22, z + 0.22, 0.008);
}

/** The view from accounts: an area chart, or mountains. */
export const range = piece({
  id: 'in_c212_range',
  name: 'Mountains on the wall',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 10, 3, 14, 0.1), h: size('Height', 2.4, 1, 4, 0.05) },
  build(o, m) {
    const tops = [0.3, 0.52, 0.36, 0.7, 0.45, 0.62, 0.4, 0.95, 0.6, 0.74, 0.35];
    const at = (i: number, k: number, d: number): P2 =>
      p((0.5 - i / (tops.length - 1)) * o.w, tops[(i + d) % tops.length]! * o.h * k);
    for (const [c, k, d, z] of [
      ['cloud', 1, 3, -0.01],
      ['dusk+', 0.78, 0, -0.018],
    ] as const)
      m.part(
        c,
        (t) => {
          for (let i = 0; i + 1 < tops.length; i++) {
            const [a, b] = [at(i, k, d), at(i + 1, k, d)];
            facing(t, [v(a[0], 0, z), v(b[0], 0, z), v(b[0], b[1], z), v(a[0], a[1], z)], [0, 0, -1]);
          }
        },
        flat,
      );
    m.part(
      'snow',
      (t) => {
        for (const [k, d, z] of [
          [1, 3, -0.013],
          [0.78, 0, -0.021],
        ] as const)
          for (let i = 1; i + 1 < tops.length; i++) {
            const [a, b, c] = [at(i - 1, k, d), at(i, k, d), at(i + 1, k, d)];
            if (b[1] < a[1] || b[1] < c[1]) continue;
            const q = (e: P2, u: number): V3 => v(b[0] + (e[0] - b[0]) * u, b[1] + (e[1] - b[1]) * u, z);
            facing(
              t,
              [
                q(a, 0.4),
                v(b[0] + (a[0] - b[0]) * 0.16, b[1] - 0.12, z),
                v(b[0], b[1] - 0.26, z),
                v(b[0] + (c[0] - b[0]) * 0.16, b[1] - 0.12, z),
                q(c, 0.4),
                v(b[0], b[1], z),
              ],
              [0, 0, -1],
            );
          }
      },
      flat,
    );
    m.part(
      'snow',
      (t) => {
        for (const [x, y, s] of [
          [0.3, 1.25, 0.5],
          [-0.12, 1.32, 0.38],
          [-0.38, 1.18, 0.44],
        ] as const)
          for (const [a, b, r] of [
            [-0.6, 0, 0.32],
            [0, 0.14, 0.46],
            [0.6, 0, 0.34],
          ] as const)
            facing(
              t,
              round(14, r * s, x * o.w + a * s, y * o.h + b * s).map(([e, f]) => v(e, f, -0.026)),
              [0, 0, -1],
            );
      },
      flat,
    );
  },
});

/** The floor is graph paper: it helps them to find their desks. */
export const paper = piece({
  id: 'in_c212_paper',
  name: 'Graph paper for a floor',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {
    w: size('Width', 11, 4, 14, 0.1),
    d: size('Depth', 8, 3, 12, 0.1),
    skin: skin('lavender', 'Lines'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i <= Math.round(o.w / 0.6); i++) {
          const [a, e] = [-x + i * 0.6, i % 4 ? 0.012 : 0.03];
          facing(
            t,
            [v(a - e, 0.006, -z), v(a + e, 0.006, -z), v(a + e, 0.006, z), v(a - e, 0.006, z)],
            [0, 1, 0],
          );
        }
        for (let i = 0; i <= Math.round(o.d / 0.6); i++) {
          const [b, e] = [-z + i * 0.6, i % 4 ? 0.012 : 0.03];
          facing(
            t,
            [v(-x, 0.007, b - e), v(x, 0.007, b - e), v(x, 0.007, b + e), v(-x, 0.007, b + e)],
            [0, 1, 0],
          );
        }
      },
      { ...flat, casts: false },
    );
  },
});

const HILLS = [
  [0.45, 'coral', 'duck', 0, 1.2, 0],
  [0.95, 'sunflower', 'pig', 4, 1.1, 1],
  [1.4, 'lagoon', 'mole', 7, 1.0, 1],
  [1.1, 'aqua', 'tree', 9, 1.1, 0],
  [1.75, 'tangerine', 'tent', 12, 0.9, 0],
  [2.2, 'flamingo', 'goat', 16, 0.7, 0],
] as const;

const room: RoomRecipe = {
  v: 1,
  id: 'C212',
  name: 'Bar-chart tower',
  w: 11.4,
  d: 8.4,
  h: 4,
  dim: 0.2,
  floor: 'carpet',
  paper: 'plain',
  paint: {
    wall: 'lavender',
    wall2: 'violet',
    floor: 'violet',
    floor2: 'plum',
    trim: 'snow',
    wood: 'oak',
    one: 'coral',
    two: 'navy',
    three: 'sunflower',
  },
  says: [
    'Where’s accounts? Up. Up a bit more.',
    'Profits have grown grass.',
    'I had a ground-floor desk. Then we had a good year.',
    'He’s planting a flag in the figures.',
    'It’s all going up. I’m getting off.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.7, h: 2.5, glass: true, c: 'coral' },
    { kind: 'window', wall: 'front', along: 3.2, w: 2.4, h: 1.9, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'front', along: -3.2, w: 2.4, h: 1.9, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'left', along: 2.35, w: 1.5, h: 1.3, up: 2.0, bars: 'none', c: 'snow' },
  ],
  pieces: [
    { p: 'in_c212_range', wall: ['back', 0, 0.12], o: { w: 11.2, h: 2.5 } },
    ...HILLS.map(([h, skin, on, note, up, ladder], i) => ({
      p: 'in_c212_bar',
      at: [4.55 - i * 1.82, 0, 3.15] as [number, number, number],
      o: { h, skin, on, note, up, ladder, w: 1.62 },
    })),
    { p: 'in_c212_line', wall: ['left', -0.1, 0.75], o: { w: 7.2, h: 2.4, skin: 'tomato' } },
    { p: 'in_c212_pie', at: [3.6, 0, -1.2], o: { r: 1.05, skin: 'snow' } },
    { p: 'in_c212_venn', at: [0, 0, -1.5], o: { r: 1.4 } },
    { p: 'in_c212_scatter', at: [-3.3, 0, -2.3], deg: 12, o: { s: 2.0 } },
    {
      p: 'in_desk',
      at: [-4.5, 0, -0.1],
      deg: 62,
      o: { w: 1.4, skin: 'snow', on: 'computer', seat: 'coral' },
    },
    { p: 'in_c212_paper', at: [0, 0, 0], o: { w: 11.3, d: 8.3 } },
    { p: 'in_tower_lamp', at: [0.9, 0, 3.95], o: { drop: 0.35, skin: 'sunflower', power: 2.3 } },
    { p: 'in_tower_lamp', at: [-5.1, 0, -2.2], o: { drop: 0.35, skin: 'sunflower', power: 2.3 } },
    { p: 'in_doormat', at: [0, 0, -3.8], o: { w: 1.4, skin: 'coral' } },
  ],
};
export default room;
