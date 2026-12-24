import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type V3,
} from '../../../../inside/shapes';
import { appears, flat, shiny, squiggle, TAU } from './_highstreet';

/** The telephone exchange, inside its own telephone: you walk in over the dial. */

/** A cord that curls, from a to b, sagging on the way. */
function curly(t: number[], a: V3, b: V3, sag: number, turns: number, r = 0.05, thick = 0.018): void {
  const n = turns * 6;
  const q: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    const w = (i / 6) * TAU;
    const down = sag * 4 * k * (1 - k);
    q.push(
      v(
        a[0] + (b[0] - a[0]) * k + cos(w) * r,
        a[1] + (b[1] - a[1]) * k - down + sin(w) * r,
        a[2] + (b[2] - a[2]) * k + sin(w) * r * 0.5,
      ),
    );
  }
  pipe(t, q, thick, 4);
}

/** A handset lying along x: `l` from middle to middle of its two ends, which hang down. */
function handset(m: RoomMaker, l: number, r: number, c: string): void {
  m.part(
    c,
    (t) => {
      pipe(
        t,
        [
          v(-l / 2, r * 0.9, 0),
          v(-l * 0.28, r * 1.75, 0),
          v(0, r * 1.95, 0),
          v(l * 0.28, r * 1.75, 0),
          v(l / 2, r * 0.9, 0),
        ],
        [r * 0.62, r * 0.5, r * 0.46, r * 0.5, r * 0.62],
        9,
      );
      for (const s of [-1, 1]) drum(t, (s * l) / 2, 0, 0, r * 0.95, r * 0.95, 16, r * 0.14, r * 0.72);
    },
    shiny,
  );
}

/** The dial. Walk on it and it goes round with you, a number at a time. */
export const dial = piece({
  id: 'in_c112_dial',
  name: 'Dial in the floor',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 2, 0.8, 3.6, 0.1), skin: skin('ivory'), rim: skin('sunflower', 'Rim') },
  build(o, m) {
    const { r } = o;
    m.part('ink', (t) => drum(t, 0, 0, 0, 0.05, r, 40, 0.01), { gloss: 0.5 });
    m.part(o.rim, (t) => hoop(t, 0, 0.05, 0, r, 0.045, 40, 5), shiny);
    const cs = [
      'tomato',
      'marigold',
      'sunflower',
      'leaf',
      'teal',
      'pool',
      'dusk',
      'plum',
      'flamingo',
      'snow',
    ];
    // What shows through its ten holes stays where it is.
    cs.forEach((c, i) => {
      const a = (i / 12) * TAU - 0.4;
      m.part(c, (t) => drum(t, cos(a) * r * 0.74, sin(a) * r * 0.74, 0.05, 0.066, r * 0.15, 16, 0), flat);
    });
    m.toy(
      {
        name: 'dial',
        kind: 'once',
        secs: 1.8,
        tread: true,
        sound: 'whirr',
        says: [
          'You’ve dialled a bakery. Again.',
          'Trrrrrrrr — tick.',
          'Stand on three. No, wait for it to come back.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 1.3, every: 1.8 }, () => {
          // The plate, round each hole: a ring in ten pieces and what's between them.
          m.part(
            o.skin,
            (t) => {
              drum(t, 0, 0, 0.05, 0.11, r * 0.54, 30, 0.012);
              for (let i = 0; i < 12; i++) {
                const a = (i / 12) * TAU - 0.4;
                const b = a + TAU / 24;
                pipe(
                  t,
                  [
                    v(cos(b) * r * 0.52, 0.07, sin(b) * r * 0.52),
                    v(cos(b) * r * 0.95, 0.07, sin(b) * r * 0.95),
                  ],
                  r * 0.05,
                  5,
                );
                if (i < 10) hoop(t, cos(a) * r * 0.74, 0.075, sin(a) * r * 0.74, r * 0.165, r * 0.035, 14, 4);
                else drum(t, cos(a) * r * 0.74, sin(a) * r * 0.74, 0.05, 0.1, r * 0.2, 14, 0.01);
              }
              hoop(t, 0, 0.07, 0, r * 0.93, r * 0.035, 34, 4);
            },
            { gloss: 0.7 },
          );
          m.part(o.rim, (t) => drum(t, 0, 0, 0.11, 0.125, r * 0.3, 24, 0), { gloss: 0.6 });
          m.part(
            'ink',
            (t) => {
              for (const [x, z] of [
                [-0.3, 0.1],
                [0, 0.16],
                [0.3, 0.1],
              ] as const)
                box(t, x * r * 0.5 - 0.05, x * r * 0.5 + 0.05, 0.125, 0.13, z * r - 0.012, z * r + 0.012);
            },
            flat,
          );
        });
      },
    );
    m.part(
      'gold',
      (t) => pipe(t, [v(r * 0.98, 0.16, -r * 0.2), v(r * 0.6, 0.16, -r * 0.16)], 0.045, 6),
      shiny,
    );
    for (let i = 0; i < 3; i++)
      m.at({ deg: i * 30 }, () => m.step(-r * 0.72, r * 0.72, -r * 0.72, r * 0.72, 0.12));
  },
});

/** Where everybody is put through to everybody else, more or less. */
export const switchboard = piece({
  id: 'in_c112_switchboard',
  name: 'Switchboard',
  shelf: 'work',
  zero: 'back',
  params: { w: size('Width', 4.4, 2, 7, 0.1), h: size('Height', 2.5, 1.6, 3.4, 0.1), skin: skin('red') },
  build(o, m) {
    const x = o.w / 2;
    const { h } = o;
    m.part(
      o.skin,
      (t) => {
        soft(t, -x, x, 0, 0.72, -0.8, 0, 0.03, true);
        soft(t, -x, x, 0.7, h, -0.32, 0, 0.05);
        soft(t, -x - 0.05, x + 0.05, 0.7, 0.8, -0.86, -0.3, 0.03);
      },
      { gloss: 0.5 },
    );
    m.part(
      'sunflower',
      (t) => {
        soft(t, -x - 0.05, x + 0.05, h - 0.03, h + 0.06, -0.38, 0, 0.03);
        for (const s of [-1, 1]) ball(t, s * (x - 0.05), h + 0.13, -0.19, 0.1, 1, 9, 6);
      },
      shiny,
    );
    const bays = Math.max(2, Math.round(o.w / 1.45));
    const each = (o.w - 0.2) / bays;
    const [y0, rows, cols] = [1.0, 5, 6];
    const hole = (b: number, r: number, c: number): [number, number] => [
      -x + 0.1 + (b + (c + 0.5) / cols) * each,
      y0 + 0.14 + r * ((h - y0 - 0.3) / rows),
    ];
    m.part(
      'ink',
      (t) => {
        for (let b = 0; b < bays; b++)
          soft(t, -x + 0.14 + b * each, -x + 0.06 + (b + 1) * each, y0, h - 0.12, -0.345, -0.3, 0.02);
      },
      { gloss: 0.3 },
    );
    m.part(
      'gold',
      (t) => {
        for (let b = 0; b < bays; b++)
          for (let r = 0; r < rows; r++)
            for (let c = 0; c < cols; c++) {
              const [hx, hy] = hole(b, r, c);
              board(t, round(6, 0.036, hx, hy), -0.355, 0.012);
            }
      },
      { gloss: 0.8 },
    );
    const cs = ['sunflower', 'pool', 'flamingo', 'leaf', 'snow', 'marigold'];
    const lines = [
      ['Putting you through… to the wrong one. Nearly.', 'He’s engaged. Congratulations.'],
      ['Hello? Hello? No, you hang up.', 'It’s your mother. It’s always your mother.'],
      ['Two people who’d never have met. They’re both called Pip.', 'Hold the line. Not that line.'],
    ];
    for (let b = 0; b < bays; b++)
      for (let k = 0; k < 2; k++) {
        const i = b * 2 + k;
        const [ax, ay] = hole(b, (i * 2 + 1) % rows, (i * 3 + 1) % cols);
        const [bx, by] = hole((b + (k ? 1 : 0)) % bays, (i * 3 + 2) % rows, (i * 5 + 4) % cols);
        const rest = -x + 0.1 + (b + 0.3 + k * 0.4) * each;
        const cord = (tx: number, ty: number) =>
          m.part(
            cs[i % 6]!,
            (t) => {
              pipe(
                t,
                bend([rest, 0.8, -0.6], [(rest + tx) / 2, 0.55 + ty * 0.2, -0.95], [tx, ty, -0.44], 7),
                0.022,
                5,
              );
              pipe(t, [v(tx, ty, -0.5), v(tx, ty, -0.34)], [0.03, 0.045], 6);
            },
            { gloss: 0.6 },
          );
        const glow = (gx: number, gy: number, on: boolean) => {
          const make = () =>
            m.part(cs[i % 6]!, (t) => ball(t, gx, gy + 0.075, -0.36, 0.05, 1, 8, 5), { glow: 1.6 });
          if (on)
            m.move({ k: 'flicker', at: [gx, gy + 0.075, -0.36], by: 0.25, rate: 2 }, () =>
              appears(m, [gx, gy + 0.075, -0.36], make),
            );
          else make();
        };
        if (k === 0)
          m.toy({ name: `line ${b + 1}`, sound: 'clunk', says: lines[b % 3]! }, () => {
            cord(ax, ay);
            glow(ax, ay, true);
            glow(bx, by, true);
            m.lamp([(ax + bx) / 2, ay, -0.9], cs[i % 6] === 'pool' ? 'screen' : 'bulb', 0.8, 2.6);
          });
        else {
          cord(bx, by);
          glow(bx, by, false);
        }
      }
    for (const s of [-1, 1]) m.place([s * x * 0.48, 0, -1.3], 'work', 'sit', 180);
  },
});

/** One telephone, wearing its dial like a face. */
function phone(m: RoomMaker, c: string, lift = 0): void {
  m.part(
    c,
    (t) => {
      lathe(t, [p(0.24, 0), p(0.23, 0.05), p(0.14, 0.2), p(0.12, 0.25), p(0, 0.25)], 4 * 4);
      for (const s of [-1, 1]) soft(t, s * 0.12 - 0.02, s * 0.12 + 0.02, 0.22, 0.31, -0.05, 0.05, 0.012);
    },
    shiny,
  );
  m.at({ at: [0, 0.13, -0.155], lean: 34 }, () => {
    m.part('snow', (t) => board(t, round(14, 0.1), -0.02, 0.03), { gloss: 0.6 });
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 8; i++)
          board(
            t,
            round(5, 0.016, cos((i / 10) * TAU - 0.6) * 0.07, sin((i / 10) * TAU - 0.6) * 0.07),
            -0.026,
            0.008,
          );
      },
      flat,
    );
  });
  m.at({ at: [0, 0.25 + lift, 0] }, () => handset(m, 0.42, 0.085, c));
}

/** The line of telephones, in a line. */
export const phones = piece({
  id: 'in_c112_phones',
  name: 'Telephones to use',
  shelf: 'shop',
  zero: 'back',
  params: {
    n: count('How many', 4, 1, 8),
    gap: size('Apart', 0.95, 0.7, 1.5, 0.05),
    skin: skin('red'),
    hood: skin('sunflower', 'Hoods'),
  },
  build(o, m) {
    const says = [
      ['Hello? Yes, this is… no. No, this is a telephone.', 'Wrong number. Nice voice, though.'],
      ['They want to know if you’re in. Are you in?', 'Ring ring. It’s for you. It’s always for you.'],
      ['It’s the pigeon. He’s coming in person.', 'Heavy breathing. It’s the dog again.'],
      ['Nobody there. They sounded lovely.', 'You are number four in the queue. You are also number three.'],
    ];
    for (let i = 0; i < o.n; i++) {
      const x = (i - (o.n - 1) / 2) * o.gap;
      const w = o.gap * 0.42;
      m.part(
        o.hood,
        (t) => {
          // A hood each, so that nobody hears you say you're nearly home.
          const arc = Array.from({ length: 9 }, (_, k) =>
            p(x + cos((k / 8) * 3.14159) * w, 1.65 + sin((k / 8) * 3.14159) * w * 0.8),
          );
          for (let k = 0; k < 8; k++) {
            const [[a0, b0], [a1, b1]] = [arc[k]!, arc[k + 1]!];
            t.push(a0, b0, -0.5, a0, b0, 0, a1, b1, 0, a0, b0, -0.5, a1, b1, 0, a1, b1, -0.5);
            t.push(a1, b1, 0, a0, b0, 0, a0, b0, -0.5, a1, b1, -0.5, a1, b1, 0, a0, b0, -0.5);
          }
          for (const s of [-1, 1]) soft(t, x + s * w - 0.02, x + s * w + 0.02, 0.95, 1.68, -0.5, 0, 0.01);
          pipe(
            t,
            arc.map(([a, b]) => v(a, b, -0.5)),
            0.03,
            5,
          );
        },
        { gloss: 0.6 },
      );
      m.part(
        'snow',
        (t) => {
          soft(t, x - w, x + w, 0.92, 0.98, -0.5, 0, 0.015);
          soft(t, x - 0.06, x + 0.06, 0, 0.94, -0.2, -0.08, 0.02);
        },
        { gloss: 0.5 },
      );
      m.toy({ name: `telephone ${i + 1}`, kind: 'once', secs: 2, sound: 'ring', says: says[i % 4]! }, () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [x, 1, -0.25], by: 0.09, every: 0.12 }, () =>
          m.at({ at: [x, 0.98, -0.25], scale: 1.15 }, () => phone(m, o.skin)),
        ),
      );
      if (i % 2 === 0) m.place([x, 0, -1.0], 'shop', 'stand', 180);
    }
  },
});

/** The one that's ringing, and why nobody's answering it. */
export const ringing = piece({
  id: 'in_c112_ringing',
  name: 'The ringing one',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 2.6, 1, 4, 0.1), skin: skin('teal') },
  build(o, m) {
    m.part(
      'snow',
      (t) => {
        drum(t, 0, 0, 0, 0.42, 0.62, 24, 0.04);
      },
      { gloss: 0.5 },
    );
    m.part('sunflower', (t) => hoop(t, 0, 0.4, 0, 0.62, 0.03, 24, 5), shiny);
    m.toy(
      {
        name: 'ringing telephone',
        kind: 'once',
        secs: 2.6,
        sound: 'ring',
        says: [
          'It’s been ringing since Tuesday. He’s asleep on it.',
          'We’ll ring back when he’s up.',
          'Prrrrr. Prrrrr. That’s him, not the phone.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.42, 0], by: 0.05, every: 0.14 }, () => {
          m.at({ at: [0, 0.42, 0], scale: o.s }, () => phone(m, o.skin));
        });
        const y = 0.42 + o.s * 0.42;
        m.move(
          { k: 'bob', way: [0, 0.03, 0], every: 1.6 },
          () => {
            m.part(
              'ginger',
              (t) => {
                ball(t, 0.08, y + 0.12, 0, 0.27, 0.68, 12, 7);
                ball(t, -0.26, y + 0.16, -0.08, 0.15, 0.9, 10, 6);
                for (const s of [-1, 1])
                  pipe(
                    t,
                    [v(-0.28 + s * 0.08, y + 0.26, -0.08), v(-0.29 + s * 0.11, y + 0.37, -0.08)],
                    [0.045, 0.008],
                    5,
                  );
                pipe(
                  t,
                  [
                    v(0.3, y + 0.08, 0.02),
                    v(0.42, y - 0.12, -0.04),
                    v(0.4, y - 0.36, -0.06),
                    v(0.48, y - 0.46, -0.06),
                  ],
                  [0.06, 0.05, 0.045, 0.03],
                  7,
                );
                for (const z of [-0.14, 0.06])
                  pipe(t, [v(-0.1, y + 0.08, z - 0.06), v(-0.2, y - 0.14, z - 0.12)], [0.055, 0.045], 6);
              },
              { gloss: 0.1 },
            );
            m.part(
              'oak',
              (t) => {
                for (let i = 0; i < 3; i++)
                  box(
                    t,
                    0.0 + i * 0.12,
                    0.05 + i * 0.12,
                    y + 0.27 - i * 0.02,
                    y + 0.31 - i * 0.02,
                    -0.1,
                    0.1,
                  );
              },
              flat,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1])
                  box(
                    t,
                    -0.29 + s * 0.055 - 0.025,
                    -0.29 + s * 0.055 + 0.025,
                    y + 0.175,
                    y + 0.188,
                    -0.232,
                    -0.215,
                  );
                ball(t, -0.29, y + 0.13, -0.225, 0.016, 0.8, 5, 3);
              },
              flat,
            );
          },
          false,
        );
      },
    );
    m.place([0.6, 0, -1.05], 'watch', 'stand', 200);
  },
});

/** A handset to sit on while you wait to be put through. Talk into the left arm. */
export const sofa = piece({
  id: 'in_c112_sofa',
  name: 'Handset to sit on',
  shelf: 'seats',
  zero: 'middle',
  params: { w: size('Width', 2.4, 1.6, 3.6, 0.1), skin: skin('tomato') },
  build(o, m) {
    const x = o.w / 2 - 0.3;
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) drum(t, s * x, 0, 0, 0.62, 0.36, 18, 0.07, 0.42);
        soft(t, -x, x, 0.18, 0.44, -0.3, 0.26, 0.1);
        pipe(
          t,
          [
            v(-x, 0.62, 0.22),
            v(-x * 0.6, 0.82, 0.28),
            v(0, 0.88, 0.3),
            v(x * 0.6, 0.82, 0.28),
            v(x, 0.62, 0.22),
          ],
          [0.17, 0.16, 0.16, 0.16, 0.17],
          9,
        );
      },
      shiny,
    );
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1])
          for (let i = 0; i < 7; i++) {
            const k = i ? 0.17 : 0;
            drum(t, s * x + cos(i * 1.05) * k, sin(i * 1.05) * k, 0.62, 0.632, 0.035, 6, 0);
          }
      },
      flat,
    );
    m.part('ink', (t) => curly(t, v(-x - 0.3, 0.2, 0.1), v(-x - 0.7, 0.12, 0.75), 0, 9, 0.07, 0.024), {
      gloss: 0.5,
    });
    m.place([-0.35, 0.42, -0.06], 'rest', 'sit');
    m.place([0.4, 0.42, -0.06], 'rest', 'sit');
  },
});

/** They're on the line. */
export const birds = piece({
  id: 'in_c112_birds',
  name: 'Birds on the line',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Length', 9, 2, 14, 0.1), n: count('Birds', 6, 1, 12) },
  build(o, m) {
    const sag = (x: number) => -0.32 * (1 - (4 * x * x) / (o.w * o.w));
    m.part('ink', (t) => {
      pipe(
        t,
        Array.from({ length: 13 }, (_, i) => {
          const x = -o.w / 2 + (i * o.w) / 12;
          return v(x, sag(x), -0.25);
        }),
        0.014,
        4,
      );
      for (const s of [-1, 1]) pipe(t, [v((s * o.w) / 2, 0, 0), v((s * o.w) / 2, 0.02, -0.28)], 0.03, 5);
    });
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) drum(t, (s * o.w) / 2, -0.25, -0.03, 0.1, 0.05, 8, 0.012);
      },
      shiny,
    );
    const cs = ['pool', 'tomato', 'sunflower', 'leaf', 'flamingo', 'marigold'];
    m.toy(
      {
        name: 'birds on the line',
        kind: 'once',
        secs: 2,
        sound: 'tweet',
        says: [
          'They’re on the line. They’re always on the line.',
          'It’s a long-distance tweet.',
          'One of them works here. We don’t know which.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const x = ((i + 0.5) / o.n - 0.5) * o.w * 0.86 + ((i * 7) % 3) * 0.14;
          m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.3 + (i % 3) * 0.08 }, () =>
            m.at({ at: [x, sag(x), -0.25], deg: ((i * 37) % 60) - 30, scale: 1.5 }, () => {
              m.part(
                cs[i % 6]!,
                (t) => {
                  ball(t, 0, 0.1, 0, 0.1, 0.95, 9, 6);
                  pipe(t, [v(0, 0.08, 0.07), v(0, 0.02, 0.2)], [0.045, 0.02], 5);
                },
                { gloss: 0.3 },
              );
              m.part('marigold', (t) => pipe(t, [v(0, 0.12, -0.09), v(0, 0.11, -0.15)], [0.022, 0.003], 5));
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.042, 0.14, -0.08, 0.012, 1, 5, 3);
                  if (i % 2 === 0) {
                    const q = Array.from({ length: 6 }, (_, k) =>
                      v(cos((k / 5) * 3.14159) * 0.1, 0.12 + sin((k / 5) * 3.14159) * 0.1, 0),
                    );
                    pipe(t, q, 0.012, 4);
                    pipe(t, [v(0.1, 0.1, 0), v(0.07, 0.06, -0.09)], 0.008, 3);
                  }
                },
                { gloss: 0.5 },
              );
            }),
          );
        }
      },
    );
  },
});

/** A booth for private matters, with a seat for long ones. */
export const booth = piece({
  id: 'in_c112_booth',
  name: 'Booth for long calls',
  shelf: 'show',
  zero: 'middle',
  params: { skin: skin('sunflower'), roof: skin('snow', 'Roof') },
  build(o, m) {
    const [x, z, h] = [0.6, 0.55, 2.1];
    m.part(
      o.skin,
      (t) => {
        soft(t, -x, x, 0, 0.1, -z, z, 0.02);
        for (const a of [-1, 1])
          for (const b of [-1, 1])
            soft(t, a * x - 0.05, a * x + 0.05, 0, h, b * z - 0.05, b * z + 0.05, 0.02);
        soft(t, -x, x, 0.1, 1.0, z - 0.03, z + 0.02, 0.01);
        for (const s of [-1, 1]) soft(t, s * x - 0.02, s * x + 0.02, 0.1, 0.7, -z, z, 0.01);
        soft(t, -x - 0.08, x + 0.08, h, h + 0.16, -z - 0.08, z + 0.08, 0.04);
      },
      { gloss: 0.7 },
    );
    m.part(o.roof, (t) => ball(t, 0, h + 0.14, 0, 0.5, 0.42, 14, 6), shiny);
    m.part(
      'ice',
      (t) => {
        for (const s of [-1, 1]) box(t, s * x - 0.008, s * x + 0.008, 0.7, h, -z, z);
        box(t, -x, x, 1, h, z - 0.008, z + 0.008);
      },
      { clear: true, gloss: 1 },
    );
    m.part('tomato', (t) => soft(t, -0.42, 0.42, 0.42, 0.52, 0.1, z - 0.04, 0.04), { gloss: 0.1 });
    m.part('snow', (t) => soft(t, x - 0.24, x - 0.03, 1.0, 1.05, -0.24, 0.24, 0.01));
    m.at({ at: [x - 0.17, 1.05, 0], deg: 90, scale: 0.85 }, () => phone(m, 'tomato'));
    m.part(
      'ink',
      (t) => {
        // They've been in there some time.
        curly(t, v(x - 0.1, 1.2, -0.2), v(-0.3, 0.12, -0.2), 0.1, 14, 0.04, 0.014);
        squiggle(t, -0.35, 0.35, h + 0.08, -z - 0.095, 0.03, 2);
      },
      flat,
    );
    m.lamp([0, h - 0.1, 0], 'bulb', 0.8, 2.2);
    m.place([-0.05, 0.5, 0.2], 'rest', 'sit');
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C112',
  name: 'Telephone exchange',
  w: 11,
  d: 7,
  h: 3.8,
  shape: 'cut',
  floor: 'check',
  paper: 'half',
  paint: {
    floor: 'powder',
    floor2: 'snow',
    wall: 'pool',
    wall2: 'navy',
    trim: 'snow',
    wood: 'birch',
    one: 'red',
    two: 'sunflower',
    three: 'teal',
  },
  says: [
    'Putting you through. Oops. Putting you back.',
    'Hold the line, caller. With both hands.',
    'I only listen to the good ones.',
    'It’s for you. It’s for everyone. I’ve crossed something.',
    'We never hang up. It’s rude. It’s also why we’re tired.',
    'Speak up! Not you, the one from Tuesday.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.7, h: 2.5, glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: -2.9, w: 1.6, h: 1.6, up: 0.9, top: 'round' },
    { kind: 'window', wall: 'front', along: 2.9, w: 1.6, h: 1.6, up: 0.9, top: 'round' },
  ],
  pieces: [
    { p: 'in_c112_dial', at: [0, 0, -0.75], o: { r: 2.05 } },
    { p: 'in_c112_switchboard', wall: ['back', 0], o: { w: 5.6, h: 2.3 } },
    { p: 'in_office_chair', at: [1.35, 0, 2.15], deg: 180, o: { skin: 'sunflower' } },
    { p: 'in_office_chair', at: [-1.35, 0, 2.15], deg: 180, o: { skin: 'sunflower' } },
    { p: 'in_c112_birds', wall: ['back', 0, 3.45], o: { w: 7.4, n: 7 } },
    { p: 'in_c112_phones', wall: ['left', 0], o: { n: 4, gap: 1 } },
    { p: 'in_c112_ringing', at: [-3.3, 0, 1.35], deg: -14, o: { s: 2.5 } },
    { p: 'in_c112_sofa', at: [-3.55, 0, -1.35], deg: -62, o: { w: 2.3 } },
    { p: 'in_c112_booth', at: [3.7, 0, 2.35], deg: 42 },
    { p: 'in_pendant', at: [2.4, 0, -0.6], o: { kind: 'ball', drop: 0.6, skin: 'butter' } },
    { p: 'in_pendant', at: [-2.4, 0, -0.6], o: { kind: 'ball', drop: 0.6, skin: 'butter' } },
  ],
};
export default room;
