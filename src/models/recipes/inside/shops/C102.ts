import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  board,
  box,
  cos,
  drum,
  heart,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type P2,
  type V3,
} from '../../../../inside/shapes';
import { flat, patch, scribble, shiny, someone, squiggle } from './_highstreet';

/** The filing-cabinet office: you are in the drawer that was left open, and people are working between the folders. */

const card = { gloss: 0.06 };

/** A folder standing up: card, a tab with something on it, and papers that were put in crooked. */
export const folder = piece({
  id: 'in_c102_folder',
  name: 'Folder',
  shelf: 'storage',
  zero: 'middle',
  params: {
    w: size('Width', 3, 0.8, 10, 0.1),
    h: size('Height', 2, 0.6, 3.6, 0.1),
    tab: size('Tab along', 0, -4, 4, 0.1),
    skin: skin('butter'),
    label: skin('tomato', 'Label'),
    sheets: count('Papers', 3, 0, 6),
    lean: count('Leans back', 4, 0, 14),
  },
  build(o, m) {
    const [x, h] = [o.w / 2, o.h];
    const t0 = Math.max(-x + 0.5, Math.min(x - 0.5, o.tab));
    m.at({ lean: o.lean }, () => {
      const q: P2[] = [
        p(-x, 0),
        p(x, 0),
        p(x, h),
        p(t0 + 0.52, h),
        p(t0 + 0.44, h + 0.3),
        p(t0 - 0.44, h + 0.3),
        p(t0 - 0.52, h),
        p(-x, h),
      ];
      m.part(o.skin, (t) => board(t, q, 0.06, 0.05, 0.012), { ...card, crease: 25 });
      m.part(
        `${o.skin}-`,
        (t) => board(t, [p(-x, 0), p(x, 0), p(x, h - 0.14), p(-x, h - 0.14)], -0.1, 0.05, 0.012),
        { ...card, crease: 25 },
      );
      m.part(
        'snow',
        (t) =>
          board(
            t,
            [p(t0 - 0.36, h + 0.05), p(t0 + 0.36, h + 0.05), p(t0 + 0.36, h + 0.23), p(t0 - 0.36, h + 0.23)],
            0.045,
            0.02,
          ),
        card,
      );
      m.part(
        o.label,
        (t) => {
          squiggle(t, t0 + 0.28, t0 - 0.12, h + 0.14, 0.043, 0.06, Math.round(o.tab * 7));
          board(t, round(8, 0.045, t0 - 0.24, h + 0.14), 0.036, 0.008);
        },
        flat,
      );
      for (let i = 0; i < o.sheets; i++) {
        const s = ((i * 7) % 5) / 5 - 0.4;
        m.at({ at: [s * o.w * 0.75, 0.05, -0.03 + i * 0.022], tip: ((i * 5) % 7) - 3 }, () =>
          m.part(
            i % 2 ? 'snow' : 'paper',
            (t) => box(t, -0.6, 0.6, 0.1, h - 0.02 + ((i * 3) % 4) * 0.035, 0, 0.008),
            card,
          ),
        );
      }
    });
    m.solid(-x, x, -0.12, 0.14, h);
  },
});

/** The rails a drawer runs on, down the side of the room, and the balls in them. */
export const runner = piece({
  id: 'in_c102_runner',
  name: 'Drawer runner',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Length', 5, 2, 9, 0.1) },
  build(o, m) {
    m.part(
      'chrome',
      (t) => {
        for (const y of [-0.16, 0.16]) soft(t, -o.w / 2, o.w / 2, y - 0.035, y + 0.035, -0.13, 0, 0.015);
        box(t, -o.w / 2, o.w / 2, -0.16, 0.16, -0.035, 0, ['z+']);
      },
      shiny,
    );
    m.part(
      'brass',
      (t) => {
        for (let i = 0; i < 7; i++) ball(t, ((i + 0.5) / 7 - 0.5) * o.w, 0, -0.08, 0.11, 1, 9, 6);
      },
      shiny,
    );
  },
});

/** A cabinet as high as the wall. One of its drawers is somebody's lunch hour. */
export const cabinet = piece({
  id: 'in_c102_cabinet',
  name: 'Filing cabinet with somebody in it',
  shelf: 'storage',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 1.5, 1, 2.4, 0.1), n: count('Drawers', 3, 2, 4), skin: skin('three') },
  build(o, m) {
    const w = o.w;
    const [each, d] = [0.82, 0.95];
    const H = o.n * each + 0.14;
    m.part(
      o.skin,
      (t) => {
        soft(t, -w / 2 - 0.05, w / 2 + 0.05, 0, H, -d, 0, 0.04, true);
      },
      { gloss: 0.8 },
    );
    const face = (y: number) => {
      m.part(
        `${o.skin}+`,
        (t) => soft(t, -w / 2 + 0.03, w / 2 - 0.03, y + 0.04, y + each - 0.04, -d - 0.06, -d + 0.02, 0.03),
        { gloss: 0.8 },
      );
      m.part(
        'brass',
        (t) => {
          pipe(
            t,
            [
              v(-0.2, y + 0.26, -d - 0.06),
              v(-0.2, y + 0.26, -d - 0.15),
              v(0.2, y + 0.26, -d - 0.15),
              v(0.2, y + 0.26, -d - 0.06),
            ],
            0.032,
            6,
          );
          for (const [x0, x1, y0, y1] of [
            [-0.3, 0.3, 0.68, 0.71],
            [-0.3, 0.3, 0.45, 0.48],
            [-0.3, -0.27, 0.45, 0.71],
            [0.27, 0.3, 0.45, 0.71],
          ] as const)
            box(t, x0, x1, y + y0, y + y1, -d - 0.09, -d - 0.05);
        },
        shiny,
      );
      m.part('snow', (t) => box(t, -0.27, 0.27, y + 0.48, y + 0.68, -d - 0.075, -d - 0.05), flat);
    };
    for (let i = 0; i < o.n; i++) {
      const y = 0.07 + i * each;
      if (i !== 1) {
        face(y);
        m.part('ink', (t) => squiggle(t, 0.2, -0.2, y + 0.58, -d - 0.08, 0.09, i * 5), flat);
        continue;
      }
      m.toy(
        {
          name: 'drawer',
          kind: 'once',
          secs: 6,
          sound: 'slide',
          says: [
            'Filed under L. For lunch.',
            '“Shut the drawer, would you? There’s a draught.”',
            'He’s in here every day from twelve till one. Alphabetically.',
          ],
        },
        () =>
          m.move({ k: 'open', way: [0, 0, -0.95] }, () => {
            face(y);
            // (A sandwich on the label: anybody would know.)
            m.part(
              'bread',
              (t) => board(t, [p(-0.12, y + 0.51), p(0.12, y + 0.51), p(0, y + 0.66)], -d - 0.085, 0.01),
              flat,
            );
            m.part('lettuce', (t) => box(t, -0.13, 0.13, y + 0.495, y + 0.515, -d - 0.09, -d - 0.075), flat);
            m.part(
              o.skin,
              (t) => {
                box(t, -w / 2 + 0.06, w / 2 - 0.06, y + 0.05, y + 0.1, -d + 0.02, -0.05);
                for (const s of [-1, 1])
                  box(
                    t,
                    s * (w / 2 - 0.08) - 0.02,
                    s * (w / 2 - 0.08) + 0.02,
                    y + 0.05,
                    y + 0.5,
                    -d + 0.02,
                    -0.05,
                  );
              },
              { gloss: 0.8 },
            );
            m.at({ at: [0.1, y - 0.28, -0.34] }, () =>
              someone(
                m,
                {
                  face: { skin: 1, hair: 2, cut: 1, hat: 0, shirt: 4, glasses: true },
                  age: 41,
                  wear: 'none',
                },
                { armL: [-62, -12], armR: [-62, 12] },
              ),
            );
            m.at({ at: [0.08, y + 0.36, -0.72] }, () => {
              m.part('snow', (t) => drum(t, 0, 0, 0, 0.03, 0.2, 14, 0.01), shiny);
              m.part('bread', (t) => {
                for (const s of [-1, 1])
                  board(t, [p(-0.15, 0.03), p(0.15, 0.03), p(0.15, 0.24)], s * 0.06 - 0.03, 0.05, 0.01);
              });
              m.part(
                'lettuce',
                (t) => board(t, [p(-0.17, 0.035), p(0.16, 0.035), p(0.16, 0.27)], -0.012, 0.024),
                card,
              );
            });
            m.at({ at: [-w / 2 + 0.22, y + 0.1, -0.78] }, () =>
              m.part(
                'tomato',
                (t) => {
                  drum(t, 0, 0, 0, 0.42, 0.08, 10, 0.02);
                },
                shiny,
              ),
            );
          }),
      );
    }
    m.solid(-w / 2 - 0.05, w / 2 + 0.05, -d - 0.1, 0, H);
  },
});

const clipWay = (s: number): V3[] => {
  const q: V3[] = [];
  const arc = (x: number, y: number, r: number, up: boolean) => {
    for (let i = 0; i <= 6; i++) {
      const k = i / 6;
      const c = Math.sqrt(Math.max(0, 1 - (2 * k - 1) * (2 * k - 1)));
      q.push(v((x + (up ? -r + 2 * r * k : r - 2 * r * k)) * s, (y + (up ? c : -c) * r) * s, 0));
    }
  };
  q.push(v(0.17 * s, 0.5 * s, 0));
  arc(0, 0.3, 0.17, false);
  arc(0.07, 1.25, 0.24, true);
  arc(0.02, 0.2, 0.29, false);
  arc(0.02, 1.15, 0.29, true);
  q.pop();
  return q;
};
/** The paper clip. It holds nothing. It doesn't have to. */
export const clip = piece({
  id: 'in_c102_clip',
  name: 'The Paper Clip',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.25, 0.6, 2.2, 0.05), skin: skin('gold') },
  build(o, m) {
    m.part(
      'snow',
      (t) => {
        drum(t, 0, 0, 0, 0.12, 0.62, 24, 0.03);
        drum(t, 0, 0, 0.12, 0.5, 0.46, 24, 0.03);
      },
      { gloss: 0.7 },
    );
    m.part('gold', (t) => soft(t, -0.16, 0.16, 0.24, 0.36, -0.48, -0.44, 0.01), shiny);
    m.toy(
      {
        name: 'paper clip',
        kind: 'once',
        secs: 3,
        sound: 'chime',
        says: [
          'The very first one. The papers are long gone.',
          'People come from other drawers to see it.',
          'Please don’t bend it. We know you want to.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.33 }, () =>
          m.at({ at: [0, 0.53 + 0.1 * o.s, 0], tip: -14 }, () =>
            m.part(o.skin, (t) => pipe(t, clipWay(o.s), 0.05 * o.s, 8), shiny),
          ),
        );
        m.lamp([0, 0.9, -0.9], 'butter', 0.7, 3);
      },
    );
    m.place([0.9, 0, -0.9], 'watch', 'stand', 140);
    m.place([-0.95, 0, -0.75], 'watch', 'stand', -140);
  },
});

/** A stapler with room for three on its back. */
export const stapler = piece({
  id: 'in_c102_stapler',
  name: 'Stapler to sit on',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { l: size('Length', 2, 1.2, 3, 0.1), skin: skin('tomato') },
  build(o, m) {
    const x = o.l / 2;
    m.part('ink', (t) => soft(t, -x, x, 0, 0.14, -0.3, 0.3, 0.04), shiny);
    m.part(
      'chrome',
      (t) => {
        soft(t, -x + 0.05, x - 0.3, 0.22, 0.32, -0.16, 0.16, 0.02);
        for (const s of [-1, 1]) drum(t, x - 0.24, s * 0.26, 0.05, 0.42, 0.13, 10, 0.02);
      },
      shiny,
    );
    m.toy(
      {
        name: 'stapler',
        kind: 'once',
        secs: 1.2,
        sound: 'clunk',
        says: ['Ker-chunk.', 'Mind your coat-tails.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [x - 0.2, 0.3, 0], by: 0.07, every: 0.6 }, () =>
          m.part(o.skin, (t) => soft(t, -x - 0.05, x, 0.33, 0.5, -0.28, 0.28, 0.08), { gloss: 0.85 }),
        ),
    );
    m.solid(-x, x, -0.3, 0.3, 0.5);
    m.place([-0.45, 0.5, 0], 'rest', 'sit');
    m.place([0.35, 0.5, 0], 'rest', 'sit');
  },
});

/** A treasury tag, a rubber band and a pencil end: what is at the bottom of every drawer. */
export const bits = piece({
  id: 'in_c102_bits',
  name: 'What’s at the bottom of a drawer',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    m.part(
      'salmon',
      (t) => {
        const q: V3[] = Array.from({ length: 19 }, (_, i) => {
          const a = (i / 18) * 6.28318;
          const k = 0.42 + 0.09 * ((i * 5) % 3);
          return v(Math.round(k * 100 * cos(a)) / 100, 0.03, Math.round(k * 62 * sin(a)) / 100);
        });
        q[18] = q[0]!;
        pipe(t, q, 0.028, 5);
      },
      { gloss: 0.4 },
    );
    m.toy(
      {
        name: 'rubber',
        kind: 'once',
        secs: 1.4,
        sound: 'boing',
        says: ['Boing. So that’s where the rubbers go.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.5, 0], every: 0.7 }, () => {
          m.part('icing', (t) => soft(t, 0.52, 0.98, 0, 0.24, -0.62, -0.32, 0.05), { gloss: 0.3 });
          m.part('lagoon', (t) => soft(t, 0.68, 1.0, -0.005, 0.245, -0.63, -0.31, 0.05), { gloss: 0.3 });
        }),
    );
    m.part('chrome', (t) => pipe(t, [v(-0.7, 0.03, -0.3), v(-0.35, 0.03, -0.5)], 0.028, 6), shiny);
    m.part('tomato', (t) => ball(t, -0.72, 0.06, -0.29, 0.075, 0.8, 9, 5), shiny);
  },
});

/** A sticky note, fallen off something important. */
export const note = piece({
  id: 'in_c102_note',
  name: 'Sticky note',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { s: size('How big', 1.7, 0.6, 3, 0.1), skin: skin('neonyellow') },
  build(o, m) {
    const s = o.s / 2;
    m.toy(
      {
        name: 'sticky note',
        kind: 'once',
        secs: 1.6,
        sound: 'scratch',
        tread: true,
        says: [
          'It says “REMEMBER”. It doesn’t say what.',
          'It’s stuck to your shoe. It’s stuck to everyone’s shoe.',
        ],
      },
      () => {
        m.part(
          o.skin,
          (t) => {
            box(t, -s, s, 0.004, 0.012, -s, s * 0.55, ['y-']);
            box(t, -s, s, 0.004, 0.02, s * 0.55, s, ['y-']);
          },
          { gloss: 0.05, casts: false, crease: 0 },
        );
        m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0.01, -s * 0.5], by: 0.5 }, () =>
          m.part(
            `${o.skin}-`,
            (t) => patch(t, [p(-s, -s), p(s * 0.9, -s), p(s, -s * 0.6), p(-s, -s * 0.5)], 0.03),
            flat,
          ),
        );
      },
    );
    m.part(
      'navy',
      (t) => {
        scribble(t, s * 0.75, -s * 0.6, s * 0.45, 0.024, s * 0.2, 1);
        scribble(t, s * 0.75, -s * 0.2, s * 0.02, 0.024, s * 0.2, 4);
        patch(
          t,
          heart(s * 0.4, -s * 0.5, -s * 0.05).map(([x, z]) => p(x, z)),
          0.024,
        );
      },
      flat,
    );
  },
});

/** A mug of pens and pencils, taller than whoever uses them. */
export const pens = piece({
  id: 'in_c102_pens',
  name: 'Mug of pencils',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('tomato'), h: size('Mug', 0.8, 0.4, 1.4, 0.05) },
  build(o, m) {
    const r = o.h * 0.48;
    m.part(
      o.skin,
      (t) => {
        lathe(
          t,
          [p(0, 0), p(r * 0.94, 0), p(r, 0.05), p(r, o.h), p(r * 0.9, o.h), p(r * 0.88, 0.1), p(0, 0.1)],
          18,
        );
        pipe(
          t,
          [
            v(r * 0.95, o.h * 0.78, 0),
            v(r * 1.5, o.h * 0.72, 0),
            v(r * 1.5, o.h * 0.32, 0),
            v(r * 0.95, o.h * 0.25, 0),
          ],
          0.055,
          7,
        );
      },
      shiny,
    );
    m.part('snow', (t) => board(t, heart(o.h * 0.42, 0, o.h * 0.52), -r - 0.012, 0.03), flat);
    const cs = ['sunflower', 'lagoon', 'leaf', 'tomato', 'plum'];
    for (let i = 0; i < 5; i++)
      m.at(
        {
          at: [cos(i * 1.26) * r * 0.4, 0.1, sin(i * 1.26) * r * 0.4],
          deg: 90 - i * 72,
          lean: 9 + (i % 3) * 3,
        },
        () => {
          const L = o.h * (1.75 + (i % 3) * 0.2);
          m.part(cs[i]!, (t) => drum(t, 0, 0, 0, L, 0.075, 6, 0), { gloss: 0.7, crease: 20 });
          m.part('birch', (t) => lathe(t, [p(0.075, L), p(0.03, L + 0.15)], 6), { crease: 20 });
          m.part('ink', (t) => lathe(t, [p(0.03, L + 0.15), p(0, L + 0.22)], 6));
        },
      );
  },
});

/** In, out, and pending. She's been pending since the spring. */
export const trays = piece({
  id: 'in_c102_trays',
  name: 'Trays, one of them slept in',
  shelf: 'storage',
  zero: 'middle',
  params: { w: size('Width', 2, 1.6, 3, 0.1), skin: skin('ink') },
  build(o, m) {
    const x = o.w / 2;
    const ys = [0.16, 0.62, 1.08];
    m.part(
      o.skin,
      (t) => {
        for (const a of [-1, 1])
          for (const z of [-0.42, 0.42]) pipe(t, [v(a * x, 0, z), v(a * x, 1.3, z)], 0.028, 5);
        for (const y of ys) {
          for (const k of [0, 0.2]) {
            pipe(t, [v(-x, y + k, 0.42), v(x, y + k, 0.42)], 0.018, 4);
            if (!k) pipe(t, [v(-x, y, -0.42), v(x, y, -0.42)], 0.018, 4);
            for (const a of [-1, 1]) pipe(t, [v(a * x, y + k, -0.42), v(a * x, y + k, 0.42)], 0.018, 4);
          }
          for (let i = 1; i < 10; i++) {
            const u = -x + (i / 10) * o.w;
            pipe(t, [v(u, y, -0.42), v(u, y, 0.42)], 0.01, 3);
          }
        }
      },
      { gloss: 0.7 },
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 6; i++)
          box(
            t,
            -x + 0.1 + (i % 3) * 0.05,
            x - 0.16 + (i % 2) * 0.06,
            0.18 + i * 0.035,
            0.205 + i * 0.035,
            -0.4 + (i % 3) * 0.03,
            0.36,
          );
        for (let i = 0; i < 2; i++)
          box(t, -x + 0.2, x - 0.3 + i * 0.1, 0.64 + i * 0.035, 0.665 + i * 0.035, -0.36, 0.3 + i * 0.05);
        soft(t, x - 0.52, x - 0.08, 1.11, 1.24, -0.34, 0.34, 0.05);
      },
      card,
    );
    // The signs on the ends: an arrow in, an arrow out, and three dots.
    m.part(
      'sunflower',
      (t) => {
        for (const y of ys) soft(t, -0.24, 0.24, y - 0.03, y + 0.2, -0.47, -0.43, 0.012);
      },
      { gloss: 0.3 },
    );
    m.part(
      'ink',
      (t) => {
        for (const [y, d] of [
          [0.705, 1],
          [0.245, -1],
        ] as const) {
          box(t, -0.12, 0.12, y - 0.018, y + 0.018, -0.478, -0.47);
          const tip = [p(d * 0.17, y), p(d * 0.08, y + 0.06), p(d * 0.08, y - 0.06)];
          board(t, d > 0 ? tip : tip.slice().reverse(), -0.478, 0.008);
        }
        for (const u of [-1, 0, 1]) board(t, round(8, 0.026, u * 0.09, 1.165), -0.478, 0.008);
      },
      flat,
    );
    m.toy(
      {
        name: 'pending',
        kind: 'once',
        secs: 3,
        sound: 'creak',
        says: [
          'Zzz… awaiting signature… zzz…',
          'She’s pending. She’s been pending since the spring.',
          'Shh. If she goes in the other tray, she has to go home.',
        ],
      },
      () => {
        m.at({ at: [-0.68, 1.3, 0.02], deg: 90 }, () =>
          m.at({ lean: 90 }, () => {
            m.part(
              'plum',
              (t) =>
                pipe(
                  t,
                  [
                    v(-0.19, 1.33, -0.19),
                    v(-0.07, 1.33, -0.255),
                    v(0.07, 1.33, -0.255),
                    v(0.19, 1.33, -0.19),
                  ],
                  0.062,
                  7,
                ),
              { gloss: 0.2 },
            );
            someone(
              m,
              { face: { skin: 2, hair: 3, cut: 2, hat: 0, shirt: 4, glasses: false }, age: 34, wear: 'none' },
              { armL: [-20, 0], armR: [-20, 0] },
              true,
            );
          }),
        );
        // Her blanket is a form, and it goes up and down.
        m.move({ k: 'bob', way: [0, 0.05, 0], every: 1.6 }, () => {
          m.part(
            'butter',
            (t) => {
              const row = (u: number) => [
                v(u, 1.15, -0.4),
                v(u, 1.42, -0.33),
                v(u, 1.52, 0.02),
                v(u, 1.42, 0.36),
                v(u, 1.15, 0.4),
              ];
              const [a, b] = [row(-x + 0.08), row(0.12)];
              for (let i = 0; i < 4; i++)
                t.push(...a[i]!, ...a[i + 1]!, ...b[i + 1]!, ...a[i]!, ...b[i + 1]!, ...b[i]!);
              for (let i = 0; i < 4; i++)
                t.push(...b[i + 1]!, ...a[i + 1]!, ...a[i]!, ...b[i]!, ...b[i + 1]!, ...a[i]!);
            },
            { gloss: 0.05, crease: 60 },
          );
          m.part(
            'navy',
            (t) => {
              for (let i = 0; i < 3; i++)
                scribble(t, -x + 0.2, -0.08, -0.2 + i * 0.11, 1.482 + i * 0.024, 0.05, i);
            },
            flat,
          );
        });
      },
    );
    m.solid(-x, x, -0.45, 0.45, 1.5);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C102',
  name: 'Filing-cabinet office',
  w: 10.4,
  d: 6.8,
  h: 3.1,
  floor: 'carpet',
  paper: 'plain',
  paint: {
    floor: 'mintice',
    floor2: 'mintice',
    wall: 'lagoon',
    trim: 'chrome',
    wood: 'pinewood',
    one: 'navy',
    two: 'sunflower',
    three: 'verdigris',
  },
  says: [
    'I’m under M, for Marjorie.',
    'If the drawer shuts, just knock.',
    'It’s somewhere between “snakes” and “snacks”.',
    'We don’t lose things. We file them very well.',
    'Copies in the back, copies of copies in the back of the back.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 1.6, w: 1.4, h: 2.4, glass: true, c: 'sunflower' },
    { kind: 'window', wall: 'front', along: -2.6, w: 3.2, h: 1.4, up: 0.9, bars: 'middle' },
    { kind: 'window', wall: 'left', along: 1.75, w: 1.7, h: 1.2, up: 1.55, bars: 'middle' },
  ],
  pieces: [
    // Folders, up to the lid at the back and lower as they come forward.
    {
      p: 'in_c102_folder',
      at: [0, 0, 3.12],
      o: { w: 9.6, h: 2.75, tab: 3.6, skin: 'salmon', label: 'navy', sheets: 4 },
    },
    {
      p: 'in_c102_folder',
      at: [-0.3, 0, 2.7],
      o: { w: 9, h: 2.45, tab: 1.9, skin: 'butter', label: 'tomato', sheets: 5 },
    },
    {
      p: 'in_c102_folder',
      at: [-0.4, 0, 2.28],
      o: { w: 8.8, h: 2.15, tab: 0.2, skin: 'sage', label: 'navy', sheets: 4 },
    },
    {
      p: 'in_c102_folder',
      at: [-0.5, 0, 1.86],
      o: { w: 8.6, h: 1.85, tab: -1.6, skin: 'powder', label: 'tomato', sheets: 5 },
    },
    {
      p: 'in_c102_folder',
      at: [-0.6, 0, 1.44],
      o: { w: 8.4, h: 1.55, tab: -3.3, skin: 'butter', label: 'teal', sheets: 4 },
    },
    // Two that have been left lying about, with desks behind them.
    {
      p: 'in_c102_folder',
      at: [1.35, 0, -0.45],
      deg: 74,
      o: { w: 1.7, h: 1.15, tab: 0.2, skin: 'salmon', label: 'navy', sheets: 2 },
    },
    {
      p: 'in_c102_folder',
      at: [-1.35, 0, -0.3],
      deg: 82,
      o: { w: 1.7, h: 1.15, tab: -0.1, skin: 'sage', label: 'tomato', sheets: 2 },
    },
    {
      p: 'in_desk',
      at: [0.0, 0, 0.1],
      deg: 6,
      o: { w: 1.5, on: 'typewriter', skin: 'pinewood', seat: 'tomato' },
    },
    {
      p: 'in_desk',
      at: [2.55, 0, 0.35],
      deg: -8,
      o: { w: 1.4, on: 'papers', skin: 'pinewood', seat: 'sunflower' },
    },
    { p: 'in_c102_clip', at: [-3.35, 0, -0.35], deg: -8, o: { s: 1.3 } },
    { p: 'in_c102_cabinet', at: [4.75, 0, 0.3], deg: 52, o: { w: 1.5, n: 3, skin: 'marigold' } },
    { p: 'in_c102_note', at: [2.55, 0, -2.0], deg: -16 },
    { p: 'in_c102_trays', at: [4.55, 0, -1.85], deg: 74, o: { w: 1.9, skin: 'navy' } },
    { p: 'in_c102_pens', at: [-4.55, 0, 0.75], deg: 20 },
    { p: 'in_c102_runner', wall: ['right', 0, 1.0], o: { w: 5.4 } },
    { p: 'in_c102_stapler', at: [-1.2, 0, -2.3], deg: 8 },
    { p: 'in_c102_bits', at: [-3.6, 0, -2.35], deg: 24 },
    { p: 'in_pendant', at: [1.3, 0, 0.6], o: { kind: 'cone', drop: 0.5, skin: 'sunflower' } },
    { p: 'in_pendant', at: [-3.1, 0, 0.6], o: { kind: 'cone', drop: 0.6, skin: 'sunflower' } },
  ],
};
export default room;
