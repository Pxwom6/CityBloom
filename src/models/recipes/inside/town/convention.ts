import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import {
  TAU,
  appears,
  around,
  bx,
  chip,
  egg,
  facing2,
  flat,
  glasses,
  lit,
  matt,
  rod,
  satin,
  shiny,
} from './_out';

/** Inside the shell: a world fair of beds, buttons and bees. The pearl is on at three. */

/** The ribs of the shell, up the wall and over. */
export const flutes = piece({
  id: 'in_convention_flutes',
  name: 'Ribs of the shell',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('How wide', 2.4, 1, 8, 0.1),
    h: size('How high', 4.1, 2, 6, 0.1),
    skin: skin('coral'),
    two: skin('blush'),
  },
  build(o, m) {
    const n = Math.max(3, Math.round(o.w / 0.5));
    // Each rib a hollow half-round, narrow at the foot and wide at the top, with a scallop over it.
    for (const q of [0, 1])
      m.part(
        q ? o.two : o.skin,
        (t) => {
          for (let i = q; i < n; i += 2) {
            const u = (i + 0.5) / n - 0.5;
            const wide = o.w / n / 2;
            const top = -0.3 - Math.abs(u) * 0.55 - wide;
            const at = (k: number, j: number): V3 => {
              // `k` across the rib, `j` up it: past 4 it is going round the top.
              const a = (k / 4) * Math.PI;
              const r = wide * (0.42 + 0.58 * Math.min(1, j / 4));
              const x = u * o.w * (0.42 + 0.58 * Math.min(1, j / 4));
              if (j <= 4) return [x - cos(a) * r, -o.h + ((o.h + top) * j) / 4, -0.015 - sin(a) * r * 0.62];
              const b = ((j - 4) / 3) * (Math.PI / 2);
              return [x - cos(a) * r * cos(b), top + sin(b) * r, -0.015 - sin(a) * r * 0.62 * cos(b)];
            };
            for (let j = 0; j < 7; j++)
              for (let k = 0; k < 4; k++)
                facing(t, [at(k, j), at(k + 1, j), at(k + 1, j + 1), at(k, j + 1)], [(k - 1.5) * 0.4, 0, -1]);
          }
        },
        { gloss: 0.7, crease: 50 },
      );
  },
});

/** One half of a shell: a fan with its ribs, hinged at the back, curving. Flat on the ground, opening towards −z. */
function valve(t: Tris, r: number, deep: number, n = 11, up = 1, off = 0.35): void {
  const at = (i: number, k: number): V3 => {
    const a = Math.PI * (-0.06 + (i / n) * 1.12);
    const q = k * r * (0.9 + 0.1 * sin(a)) * (1 + (i % 2 ? 0.045 : -0.03) * k);
    return [cos(a) * q, up * deep * k * k + 0.012 + (i % 2 ? 0.03 * r * k : 0), -sin(a) * q + r * off];
  };
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 4; j++)
      facing2(
        t,
        j
          ? [at(i, j / 4), at(i + 1, j / 4), at(i + 1, (j + 1) / 4), at(i, (j + 1) / 4)]
          : [at(i, 0), at(i, 0.25), at(i + 1, 0.25)],
      );
}

/** The speaker. It is very round, and it has been going for an hour. */
export const pearl = piece({
  id: 'in_convention_pearl',
  name: 'Pearl giving a speech',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 0.56, 0.3, 0.8, 0.02) },
  build(o, m) {
    const r = o.r;
    m.part(
      'ivory',
      (t) => {
        drum(t, 0, 0, 0, 0.16, 1.45, 30, 0.03);
        drum(t, 0, 0, 0.15, 0.3, 1.15, 28, 0.03);
      },
      satin,
    );
    m.part('verdigris', (t) => lathe(t, [p(1.16, 0.16), p(1.2, 0.18), p(1.16, 0.2)], 28), satin);
    m.part('coral', (t) => m0(t, 0.3, 1.08, 0.34), { gloss: 0.9, crease: 30 });
    m.at({ at: [0, 0.36, 0.98], lean: 78 }, () =>
      m.part('coral', (t) => valve(t, 1.8, 0.42, 13, -1, 0), { gloss: 0.9, crease: 30 }),
    );
    m.part('flamingo', (t) => egg(t, 0, 0.55, 0.05, 0.62, 0.1, 0.5, 14, 6), { gloss: 0.6 });
    m.toy(
      {
        name: 'pearl',
        sound: 'cheer',
        says: [
          '“…”',
          '“Ahem,” says the pearl. It’s the best bit.',
          '“I started out as some grit,” says the pearl. Everybody writes it down.',
          '“Any questions?” There is one. It’s “How are you talking?”',
          'Very moving. Mostly sideways.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.12, 0], every: 1.1 }, () =>
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.3, every: 2.3 }, () => {
            m.part('snow', (t) => ball(t, 0, 0.62 + r, 0, r, 1, 24, 15), { gloss: 1, glow: 0.32 });
            m.part(
              'blush',
              (t) => egg(t, r * 0.35, 0.62 + r * 1.35, -r * 0.72, r * 0.2, r * 0.13, 0.03, 9, 5),
              { gloss: 1, casts: false },
            );
            // Reading glasses.
            m.at({ at: [0, 0.6 + r, 0.02], scale: r / 0.21 }, () => glasses(m, 'ink'));
          }),
        );
        m.lamp([0, 0.62 + r * 2.4, -0.5], 'bulb', 1.5, 4.2);
        for (let i = 0; i < 7; i++)
          appears(m, [sin(i * 2.1) * 0.9, 1.6 + (i % 3) * 0.25, -0.5], () =>
            m.part(
              ['sunflower', 'lagoon', 'flamingo', 'tomato'][i % 4]!,
              (t) =>
                board(
                  t,
                  star(5, 0.09, 0.045, sin(i * 2.1) * 0.95, 1.6 + (i % 3) * 0.26),
                  -0.5 - (i % 2) * 0.2,
                  0.02,
                ),
              lit,
            ),
          );
      },
    );
    // The microphone, and its notes, which are blank.
    m.part(
      'ink',
      (t) => {
        pipe(t, [v(0.55, 0.3, -0.85), v(0.5, 0.9, -0.85), v(0.34, 1.12, -0.82)], 0.018, 5);
        egg(t, 0.3, 1.15, -0.81, 0.055, 0.055, 0.055, 9, 6);
      },
      satin,
    );
    m.part(
      'verdigris',
      (t) => {
        bx(t, 0, 0.3, -0.98, 0.7, 0.5, 0.1, 0.02);
      },
      satin,
    );
    m.at({ at: [0, 0.8, -0.98], lean: 24 }, () => {
      m.part('ivory', (t) => bx(t, 0, 0, 0, 0.8, 0.04, 0.36, 0.01), satin);
      m.part('paper', (t) => bx(t, 0, 0.04, 0, 0.3, 0.01, 0.26, 0.002), matt);
    });
    m.toy(
      {
        name: 'spotlight',
        sound: 'click',
        dusk: true,
        says: ['It lights up by itself, really. The light’s to be polite.'],
      },
      () => {
        m.part(
          'bulb',
          (t) =>
            around(7, (c, s) => ball(t, c * 1.3, 0.2, s * 1.3, 0.055, 1, 7, 4), Math.PI * 1.1, Math.PI * 1.9),
          lit,
        );
        m.lamp([0, 1.0, -1.2], 'bulb', 1.8, 4.6);
      },
    );
    m.solidRound(0, 0, 1.4, 2);
  },
});
/** The bottom valve, lying in its step. */
function m0(t: Tris, y: number, r: number, deep: number): void {
  const q: Tris = [];
  valve(q, r, deep, 13, 1, 0.55);
  for (let i = 0; i < q.length; i += 3) t.push(q[i]!, q[i + 1]! + y, q[i + 2]!);
}

/** The audience. They are oysters. Tap them, and they clap, which for an oyster is all of it. */
export const oysters = piece({
  id: 'in_convention_oysters',
  name: 'Audience of oysters',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    n: { kind: 'count', name: 'In a row', min: 2, max: 5, def: 3 },
    rows: { kind: 'count', name: 'Rows', min: 1, max: 3, def: 2 },
  },
  build(o, m) {
    const gap = 0.74;
    const cs = ['periwinkle', 'lagoon', 'lilac', 'steel', 'verdigris'];
    m.toy(
      {
        name: 'audience',
        kind: 'once',
        secs: 2.4,
        sound: 'cheer',
        says: [
          'Clap clap clap clap clap.',
          'Standing ovation! They’re already standing.',
          'One of them’s a clam. We’re not to say.',
          'They’re all somebody’s mum. The pearl’s.',
        ],
      },
      () => {
        for (let j = 0; j < o.rows; j++)
          for (let i = 0; i < o.n; i++) {
            const x = (i - (o.n - 1) / 2) * gap + (j % 2) * 0.2;
            const z = j * 0.85;
            const c = cs[(i + j * 2) % 5]!;
            m.part(
              'gold',
              (t) => {
                drum(t, x, z, 0, 0.03, 0.16, 12, 0.01);
                rod(t, v(x, 0.02, z), v(x, 0.38, z), 0.022, 5);
              },
              shiny,
            );
            m.at({ at: [x, 0.38, z] }, () => {
              m.part(c, (t) => valve(t, 0.33, 0.14, 7), { gloss: 0.5, crease: 25 });
              m.part('blush', (t) => egg(t, 0, 0.1, 0, 0.2, 0.05, 0.16, 9, 5), { gloss: 1 });
              m.part(
                'snow',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.08, 0.2, -0.07, 0.06, 1, 8, 5);
                },
                shiny,
              );
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.08, 0.205, -0.118, 0.026, 1, 6, 4);
                },
                shiny,
              );
              m.at({ at: [0, 0.14, 0.1], lean: 38 }, () =>
                m.move(
                  {
                    k: 'swing',
                    axis: [1, 0, 0],
                    at: [0, 0, 0.02],
                    by: 0.42,
                    every: 0.3,
                    phase: ((i * 3 + j) % 4) * 0.13,
                  },
                  () => m.part(c, (t) => valve(t, 0.34, 0.15, 7, -1), { gloss: 0.5, crease: 25 }),
                ),
              );
            });
          }
      },
    );
    m.solid(
      -((o.n - 1) / 2) * gap - 0.32,
      ((o.n - 1) / 2) * gap + 0.5,
      -0.3,
      (o.rows - 1) * 0.85 + 0.25,
      0.75,
    );
  },
});

/** A stall: two posts, a counter's worth of awning, and what it is all about on the top. */
function awning(
  m: Parameters<Parameters<typeof piece>[0]['build']>[1],
  w: number,
  d: number,
  h: number,
  c: string,
): void {
  const k = w / 2;
  m.part(
    'ivory',
    (t) => {
      for (const s of [-1, 1])
        for (const z of [-d, 0]) rod(t, v(s * k, 0, z), v(s * k, h + (z ? 0 : 0.3), z), 0.035, 7);
    },
    satin,
  );
  const n = Math.round(w / 0.3);
  for (const q of [0, 1])
    m.part(
      q ? 'snow' : c,
      (t) => {
        for (let i = q; i < n; i += 2) {
          const [a, b] = [-k + (i * w) / n, -k + ((i + 1) * w) / n];
          facing2(t, [v(a, h + 0.3, 0.02), v(b, h + 0.3, 0.02), v(b, h, -d - 0.12), v(a, h, -d - 0.12)]);
          const line: P2[] = [p(a, h), p(b, h), p(b, h - 0.12), p((a + b) / 2, h - 0.2), p(a, h - 0.12)];
          facing2(
            t,
            line.map(([x, y]) => v(x, y, -d - 0.12)),
          );
        }
      },
      matt,
    );
}

/** Beds. Somebody came in at nine to test one. He is being very thorough. */
export const beds = piece({
  id: 'in_convention_beds',
  name: 'Stall of beds, being tested',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { skin: skin('lagoon') },
  build(o, m) {
    awning(m, 2.3, 1.5, 2.15, o.skin);
    m.part(
      'gold',
      (t) => {
        for (const x of [-0.72, 0.72])
          for (const z of [-0.12, -1.98]) {
            rod(t, v(x, 0, z), v(x, z > -1 ? 1.15 : 0.62, z), 0.03, 7);
            ball(t, x, z > -1 ? 1.2 : 0.66, z, 0.06, 1, 8, 5);
          }
        for (const [y, z] of [
          [1.1, -0.12],
          [0.8, -0.12],
          [0.55, -1.98],
        ] as const)
          rod(t, v(-0.72, y, z), v(0.72, y, z), 0.022, 6);
        for (let i = 0; i < 5; i++)
          rod(t, v(-0.48 + i * 0.24, 0.8, -0.12), v(-0.48 + i * 0.24, 1.1, -0.12), 0.012, 4);
      },
      shiny,
    );
    m.part(
      'snow',
      (t) => {
        soft(t, -0.72, 0.72, 0.26, 0.5, -1.94, -0.14, 0.07);
        soft(t, -0.4, 0.4, 0.5, 0.68, -0.62, -0.18, 0.08);
      },
      matt,
    );
    m.toy(
      {
        name: 'bed tester',
        kind: 'once',
        secs: 4,
        sound: 'musicbox',
        says: [
          'Zzz. “Firm.” Zzz. “But fair.”',
          'He’s been testing it since Tuesday.',
          '“Five more minutes,” he says. He’s given it five stars, too.',
        ],
      },
      () => {
        // He tests the springs in his sleep.
        m.move({ k: 'bob', way: [0, 0.42, 0], every: 0.8 }, () => {
          m.part(
            'biscuit',
            (t) => {
              egg(t, 0, 0.8, -0.44, 0.24, 0.2, 0.22, 13, 8);
              for (const s of [-1, 1]) ball(t, s * 0.18, 0.95, -0.34, 0.07, 1, 8, 5);
              for (const s of [-1, 1]) egg(t, s * 0.36, 0.72, -0.95, 0.09, 0.08, 0.13, 8, 5);
            },
            matt,
          );
          m.part('cream', (t) => egg(t, 0, 0.83, -0.63, 0.1, 0.075, 0.07, 9, 6), matt);
          m.part(
            'ink',
            (t) => {
              ball(t, 0, 0.88, -0.69, 0.03, 0.8, 7, 4);
              for (const s of [-1, 1])
                pipe(
                  t,
                  [v(s * 0.13, 0.9, -0.63), v(s * 0.1, 0.88, -0.645), v(s * 0.06, 0.9, -0.65)],
                  0.01,
                  4,
                );
            },
            satin,
          );
          m.move(
            { k: 'bob', way: [0, 0.06, 0], every: 2.6 },
            () => {
              for (const q of [0, 1])
                m.part(
                  q ? 'snow' : 'flamingo',
                  (t) => {
                    const n = 8;
                    const at = (i: number, j: number): V3 => {
                      const a = (i / n) * Math.PI;
                      return [cos(a) * 0.79, 0.5 + sin(a) * (0.36 - 0.12 * (j / 4)), -0.86 - j * 0.28];
                    };
                    for (let j = 0; j < 4; j++)
                      for (let i = 0; i < n; i++)
                        if ((i + j) % 2 === q)
                          facing2(t, [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]);
                    if (!q)
                      facing2(
                        t,
                        Array.from({ length: n + 1 }, (_, i) => at(i, 4)),
                      );
                  },
                  { gloss: 0, crease: 40 },
                );
            },
            false,
          );
        });
        for (let i = 0; i < 3; i++)
          m.move({ k: 'flicker', at: [0.35, 1.15, -0.5], by: 0.1, rate: 0.42 + i * 0.13, rise: 0.75 }, () =>
            m.part(
              'periwinkle',
              (t) => {
                const [x, y, s] = [0.35 + i * 0.16, 1.15 + i * 0.06, 0.07 + i * 0.02];
                for (const [a, b, c, d] of [
                  [-1, 1, 1, 1],
                  [1, 1, -1, -1],
                  [-1, -1, 1, -1],
                ] as const)
                  rod(t, v(x + a * s, y + b * s, -0.5), v(x + c * s, y + d * s, -0.5), 0.018, 4);
              },
              lit,
            ),
          );
      },
    );
    m.solid(-0.78, 0.78, -2.02, -0.08, 0.9);
    for (const s of [-1, 1]) m.solidRound(s * 1.15, -1.5, 0.08, 2);
    m.place([1.05, 0, -1.95], 'shop', 'stand', 20);
  },
});

/** Buttons: small ones, posh ones, one you press, and one you do not. */
export const buttons = piece({
  id: 'in_convention_buttons',
  name: 'Stall of buttons',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { skin: skin('sunflower') },
  build(o, m) {
    awning(m, 2.3, 1.05, 2.15, o.skin);
    const one = (x: number, y: number, r: number, c: string, holes: number) => {
      m.part(
        c,
        (t) => {
          board(t, round(18, r, x, y), -0.2, 0.07, 0.02);
          const q = Array.from({ length: 17 }, (_, i) =>
            v(x + cos((i / 16) * TAU) * r * 0.8, y + sin((i / 16) * TAU) * r * 0.8, -0.205),
          );
          pipe(t, q, r * 0.1, 4);
        },
        shiny,
      );
      m.part(
        'ink',
        (t) => {
          for (let i = 0; i < holes; i++) {
            const a = (i / holes) * TAU + 0.78;
            board(t, round(8, r * 0.13, x + cos(a) * r * 0.32, y + sin(a) * r * 0.32), -0.215, 0.012);
          }
        },
        flat,
      );
    };
    m.part('teal', (t) => soft(t, -1.08, 1.08, 0.75, 2.0, -0.14, -0.04, 0.03), matt);
    for (const [x, y, r, c, h] of [
      [-0.78, 1.62, 0.27, 'tomato', 4],
      [-0.15, 1.7, 0.21, 'snow', 2],
      [0.36, 1.62, 0.3, 'periwinkle', 4],
      [0.86, 1.76, 0.16, 'flamingo', 2],
      [-0.4, 1.2, 0.24, 'sunflower', 4],
      [0.12, 1.16, 0.18, 'leaf', 2],
      [0.6, 1.12, 0.22, 'coral', 4],
      [-0.88, 1.1, 0.16, 'lilac', 2],
      [0.93, 1.3, 0.12, 'gold', 4],
    ] as const)
      one(x, y, r, c, h);
    m.part(
      'ivory',
      (t) => {
        bx(t, 0, 0, -0.85, 2.2, 0.74, 0.5, 0.03);
        bx(t, 0, 0.73, -0.85, 2.3, 0.06, 0.6, 0.02);
      },
      satin,
    );
    m.part(
      'teal',
      (t) => {
        for (let i = 0; i < 5; i++) board(t, round(12, 0.13, -0.88 + i * 0.44, 0.4), -1.13, 0.03, 0.01);
      },
      satin,
    );
    // The big one.
    m.part(
      'sunflower',
      (t) => {
        drum(t, 0.1, -0.88, 0.79, 0.88, 0.32, 22, 0.02);
      },
      shiny,
    );
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 8; i++) {
          const [a, b] = [(i / 8) * TAU, ((i + 0.5) / 8) * TAU];
          const q = (r: number, w: number): V3 => [0.1 + cos(w) * r, 0.884, -0.88 + sin(w) * r];
          facing(t, [q(0.23, a), q(0.31, a), q(0.31, b), q(0.23, b)], [0, 1, 0]);
        }
      },
      flat,
    );
    m.toy(
      {
        name: 'big red button',
        sound: 'buzz',
        says: [
          'BZZZT. Nothing happened. Here.',
          'Somewhere a long way off, a hen gets a surprise.',
          'It says DON’T. It doesn’t say don’t what.',
          'BZZT. That was the bus lane.',
        ],
      },
      () => {
        m.move({ k: 'open', way: [0, -0.075, 0] }, () =>
          m.part('tomato', (t) => drum(t, 0.1, -0.88, 0.88, 1.03, 0.2, 20, 0.05), { gloss: 1, glow: 0.12 }),
        );
        for (let i = 0; i < 5; i++)
          appears(m, [0.1, 1.05, -0.9], () =>
            m.part(
              'neonpink',
              (t) => {
                const a = 0.35 + (i / 4) * 2.44;
                rod(
                  t,
                  v(0.1 + cos(a) * 0.3, 1.05 + sin(a) * 0.26, -0.92),
                  v(0.1 + cos(a) * 0.46, 1.05 + sin(a) * 0.42, -0.92),
                  0.022,
                  4,
                );
              },
              lit,
            ),
          );
      },
    );
    for (const [x, c] of [
      [-0.75, 'lagoon'],
      [-0.55, 'flamingo'],
      [-0.68, 'leaf'],
      [0.82, 'gold'],
      [0.95, 'coral'],
    ] as const)
      m.part(c, (t) => drum(t, x, -0.8 - ((x * 100) % 3) * 0.09, 0.79, 0.82, 0.075, 12, 0.01), shiny);
    m.solid(-1.15, 1.15, -1.15, 0, 2);
    m.place([-0.1, 0, -1.65], 'watch', 'stand', 180);
  },
});

/** Bees. They have their own stand, their own lanyards, and a very short queue. */
export const bees = piece({
  id: 'in_convention_bees',
  name: 'Stand run by bees',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.part(
      'ivory',
      (t) => {
        drum(t, 0, 0, 0, 0.7, 0.62, 24, 0.03);
        drum(t, 0, 0, 0.69, 0.76, 0.7, 24, 0.02);
      },
      satin,
    );
    m.part(
      'sunflower',
      (t) => {
        for (let i = 0; i < 9; i++) {
          const a = Math.PI + (i / 8) * Math.PI;
          const hex = Array.from({ length: 6 }, (_, j) => {
            const b = (j / 6) * TAU + 0.52;
            const w = a + (cos(b) * 0.11) / 0.63;
            return v(cos(w) * 0.632, 0.36 + (i % 2) * 0.1 - 0.05 + sin(b) * 0.11, sin(w) * 0.632);
          });
          facing(t, hex, [cos(a), 0, sin(a)]);
        }
      },
      satin,
    );
    // The skep.
    m.part(
      'honey',
      (t) => {
        for (let i = 0; i < 7; i++) {
          const r = 0.4 * Math.sqrt(1 - (i / 7.4) * (i / 7.4));
          lathe(
            t,
            [
              p(r * 0.9, 0.76 + i * 0.105),
              p(r, 0.79 + i * 0.105),
              p(r, 0.85 + i * 0.105),
              p(r * 0.86, 0.875 + i * 0.105),
            ],
            20,
          );
        }
        ball(t, 0, 1.5, 0, 0.09, 1, 8, 5);
      },
      matt,
    );
    m.part(
      'ink',
      (t) =>
        board(
          t,
          [p(-0.09, 0.79), p(0.09, 0.79), p(0.09, 0.88), p(0.05, 0.95), p(-0.05, 0.95), p(-0.09, 0.88)],
          -0.41,
          0.04,
        ),
      matt,
    );
    const bee = (s: number) => {
      m.at({ scale: s }, () => {
        m.part('sunflower', (t) => egg(t, 0, 0, 0, 0.1, 0.1, 0.14, 12, 7), satin);
        m.part(
          'ink',
          (t) => {
            for (const z of [0.0, 0.075])
              pipe(
                t,
                Array.from({ length: 11 }, (_, i) =>
                  v(
                    cos((i / 10) * TAU) * 0.098 * (z ? 0.86 : 1.02),
                    sin((i / 10) * TAU) * 0.098 * (z ? 0.86 : 1.02),
                    z,
                  ),
                ),
                0.018,
                4,
              );
            for (const k of [-1, 1]) {
              ball(t, k * 0.04, 0.03, -0.125, 0.017, 1.1, 6, 4);
              pipe(
                t,
                bend([k * 0.03, 0.08, -0.1], [k * 0.05, 0.16, -0.12], [k * 0.08, 0.17, -0.16], 3),
                0.007,
                4,
              );
            }
          },
          satin,
        );
        m.part(
          'ice',
          (t) => {
            for (const k of [-1, 1]) egg(t, k * 0.1, 0.13, 0.03, 0.09, 0.012, 0.055, 8, 4);
          },
          { gloss: 1 },
        );
        m.part(
          'tomato',
          (t) => pipe(t, [v(-0.05, -0.02, -0.125), v(0, -0.1, -0.13), v(0.05, -0.02, -0.125)], 0.008, 4),
          matt,
        );
        m.part('snow', (t) => bx(t, 0, -0.16, -0.13, 0.07, 0.06, 0.01, 0.003), matt);
      });
    };
    m.toy(
      {
        name: 'bees',
        sound: 'buzz',
        on: true,
        says: [
          '“Bzz.” That’s “welcome”. Or “help”.',
          'They’ve all got lanyards. It took ages.',
          'Free samples! Bring your own toast.',
          '“To bee,” says the bee. It’s going to be a long talk.',
        ],
      },
      () => {
        for (const [r, y, rate, k, s] of [
          [0.85, 1.35, 0.13, 0, 1.25],
          [0.98, 1.15, 0.13, 2.2, 1.1],
          [0.72, 1.62, -0.17, 4.2, 1.15],
          [1.02, 1.7, 0.1, 5.2, 0.95],
        ] as const)
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate }, () =>
            m.move({ k: 'bob', way: [0, 0.18, 0], every: 1.1 + k * 0.1, phase: k * 0.13 }, () =>
              m.at(
                {
                  at: [cos(k) * r, y, sin(k) * r],
                  deg: rate > 0 ? -(k * 180) / Math.PI : 180 - (k * 180) / Math.PI,
                },
                () => bee(s),
              ),
            ),
          );
      },
    );
    m.part(
      'honey+',
      (t) => {
        for (const [x, z] of [
          [-0.42, -0.35],
          [0.44, -0.32],
          [0.5, -0.12],
        ] as const)
          lathe(t, [p(0, 0.76), p(0.07, 0.76), p(0.075, 0.86), p(0, 0.87)], 11, x, z);
      },
      { gloss: 1, glow: 0.2 },
    );
    m.part(
      'tomato',
      (t) => {
        for (const [x, z] of [
          [-0.42, -0.35],
          [0.44, -0.32],
          [0.5, -0.12],
        ] as const)
          drum(t, x, z, 0.87, 0.91, 0.075, 11, 0.01);
      },
      satin,
    );
    m.solidRound(0, 0, 0.7, 1.6);
    m.place([0.35, 0, -1.2], 'shop', 'stand', 165);
  },
});

/** Somebody important, in marble, with the lanyard on. No exceptions. */
export const bust = piece({
  id: 'in_convention_bust',
  name: 'Statue with a lanyard',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato'), bag: skin('lagoon') },
  build(o, m) {
    m.part(
      'ivory',
      (t) => {
        bx(t, 0, 0, 0, 0.62, 0.12, 0.62, 0.02);
        drum(t, 0, 0, 0.12, 0.78, 0.22, 18, 0.02);
        bx(t, 0, 0.77, 0, 0.56, 0.09, 0.56, 0.02);
      },
      satin,
    );
    m.toy(
      {
        name: 'statue',
        kind: 'once',
        secs: 1.8,
        sound: 'scratch',
        says: [
          'He’s here for the buttons.',
          'No lanyard, no lunch. He’s never had lunch.',
          'His badge says HELLO MY NAME IS and then a crack.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.7, every: 0.9 }, () => {
          m.part(
            'snow',
            (t) => {
              egg(t, 0, 1.02, 0, 0.27, 0.19, 0.17, 13, 7);
              rod(t, v(0, 1.1, 0), v(0, 1.3, -0.01), 0.085, 10);
              egg(t, 0, 1.45, -0.02, 0.165, 0.2, 0.175, 14, 9);
              pipe(t, [v(0, 1.52, -0.18), v(0, 1.44, -0.24), v(0, 1.41, -0.2)], [0.02, 0.034, 0.03], 6);
              for (let i = 0; i < 9; i++) {
                const a = (i / 9) * TAU;
                ball(t, cos(a) * 0.12, 1.6, 0.0 + sin(a) * 0.12, 0.06, 1, 6, 4);
              }
              for (const s of [-1, 1]) egg(t, s * 0.06, 1.49, -0.165, 0.028, 0.016, 0.014, 6, 4);
              egg(t, 0, 1.33, -0.14, 0.07, 0.06, 0.05, 8, 5);
            },
            { gloss: 0.5 },
          );
          m.part(
            o.skin,
            (t) => {
              pipe(t, [v(-0.09, 1.19, 0.03), v(-0.13, 1.12, -0.12), v(0, 0.98, -0.185)], 0.014, 4);
              pipe(t, [v(0.09, 1.19, 0.03), v(0.13, 1.12, -0.12), v(0, 0.98, -0.185)], 0.014, 4);
            },
            matt,
          );
          m.part('snow', (t) => bx(t, 0, 0.83, -0.2, 0.16, 0.14, 0.014, 0.004), satin);
          m.part(o.skin, (t) => chip(t, 0, 0.925, -0.21, 0.16, 0.045), flat);
          m.part('ink', (t) => chip(t, 0, 0.87, -0.21, 0.1, 0.014), flat);
        }),
    );
    // The bag they gave him.
    m.part(o.bag, (t) => bx(t, 0.36, 0.25, -0.05, 0.05, 0.4, 0.34, 0.015), matt);
    m.part(
      'snow',
      (t) => {
        pipe(
          t,
          [v(0.36, 0.63, -0.16), v(0.3, 0.84, -0.12), v(0.3, 0.84, 0.02), v(0.36, 0.63, 0.06)],
          0.012,
          4,
        );
      },
      matt,
    );
    m.solidRound(0, 0, 0.34, 1.6);
  },
});

/** The desk where you say who you are, and get a badge that says somebody else. */
export const badges = piece({
  id: 'in_convention_badges',
  name: 'Badge desk',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('How long', 2.1, 1.4, 3, 0.1) },
  build(o, m) {
    const k = o.w / 2;
    m.part('verdigris', (t) => soft(t, -k, k, 0, 0.86, -0.3, 0.3, 0.06, true), satin);
    m.part(
      'ivory',
      (t) => {
        soft(t, -k - 0.05, k + 0.05, 0.85, 0.93, -0.36, 0.36, 0.03);
        for (let i = 0; i < 5; i++) {
          // A shell on every panel.
          const x = -k + 0.22 + (i * (o.w - 0.44)) / 4;
          for (let j = 0; j < 5; j++) {
            const a = 0.5 + j * 0.535;
            pipe(t, [v(x, 0.32, -0.3), v(x + cos(a) * 0.14, 0.32 + sin(a) * 0.17, -0.31)], [0.012, 0.03], 5);
          }
        }
      },
      satin,
    );
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1]) rod(t, v(s * 0.55, 0.93, 0.12), v(s * 0.55, 1.62, 0.12), 0.018, 5);
        rod(t, v(-0.55, 1.6, 0.12), v(0.55, 1.6, 0.12), 0.018, 5);
      },
      shiny,
    );
    m.toy(
      {
        name: 'lanyards',
        kind: 'once',
        secs: 1.8,
        sound: 'swish',
        says: [
          'Name? “Steve.” You’re Brenda today. We’ve only got Brendas.',
          'Wear it at all times. Even in the bath.',
          'Hello, Brenda!',
        ],
      },
      () => {
        for (let i = 0; i < 7; i++) {
          const x = -0.45 + i * 0.15;
          m.move(
            { k: 'swing', axis: [1, 0, 0.4], at: [x, 1.6, 0.12], by: 0.24, every: 0.6, phase: i * 0.11 },
            () => {
              m.part(
                ['tomato', 'lagoon', 'sunflower', 'flamingo'][i % 4]!,
                (t) => {
                  for (const s of [-1, 1])
                    rod(t, v(x, 1.6, 0.12), v(x + s * 0.025, 1.24 - (i % 3) * 0.05, 0.1), 0.01, 3);
                },
                matt,
              );
              m.part('snow', (t) => bx(t, x, 1.12 - (i % 3) * 0.05, 0.1, 0.1, 0.13, 0.012, 0.003), satin);
            },
          );
        }
      },
    );
    m.solid(-k, k, -0.34, 0.34, 0.95);
    m.place([0.35, 0, 0.7], 'desk', 'serve', 0);
    m.place([-0.2, 0, -0.9], 'shop', 'stand', 180);
  },
});

/** A shell on the wall, with the sea in it, and a bulb. */
export const lamp = piece({
  id: 'in_convention_lamp',
  name: 'Shell lamp',
  shelf: 'lights',
  zero: 'wall',
  params: { s: size('Size', 1, 0.5, 1.8, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'ivory',
        (t) => {
          for (let i = 0; i < 7; i++) {
            const a = 0.34 + i * 0.41;
            pipe(
              t,
              [
                v(0, -0.18, -0.2),
                v(cos(a) * 0.2, -0.18 + sin(a) * 0.22, -0.3),
                v(cos(a) * 0.33, -0.18 + sin(a) * 0.4, -0.26),
              ],
              [0.03, 0.055, 0.05],
              6,
            );
          }
        },
        satin,
      );
      m.toy(
        {
          name: 'shell lamp',
          sound: 'click',
          dusk: true,
          says: ['Put your ear to it. You can hear the electric.'],
        },
        () => {
          m.part('bulb', (t) => ball(t, 0, 0.02, -0.17, 0.13, 1, 9, 6), lit);
          m.lamp([0, 0.25, -0.5], 'bulb', 1.7, 4.8);
        },
      );
    });
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'convention',
  name: 'Inside the shell',
  w: 12.4,
  d: 9.4,
  h: 4,
  shape: 'round',
  floor: 'parquet',
  paper: 'half',
  paint: {
    floor: 'birch',
    floor2: 'larch',
    wall: 'shell',
    wall2: 'verdigris',
    trim: 'ivory',
    one: 'verdigris',
    two: 'coral',
    three: 'sunflower',
    metal: 'gold',
    wood: 'larch',
  },
  dim: 0.3,
  says: [
    'I’ve been to the beds. I’ve been to the beds twice.',
    'If you hold it to your ear, you can hear the car park.',
    'The talk’s called “Round: Why?”',
    'I got a tote bag to put my tote bags in.',
    'Queue here for bees. Nobody’s queuing. More bees for me.',
    'Hello, Brenda.',
  ],
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 2, h: 2.8, top: 'arch', glass: true, c: 'verdigris' },
    { kind: 'window', wall: 1, along: 0, w: 1.4, h: 1.7, up: 0.9, top: 'arch' },
    { kind: 'window', wall: 13, along: 0, w: 1.4, h: 1.7, up: 0.9, top: 'arch' },
  ],
  pieces: [
    ...[4, 5, 6, 7, 8, 9, 10].map((wall) => ({
      p: 'in_convention_flutes',
      wall: [wall, 0, 3.98] as [number, number, number],
      o: { w: 2.3, h: 2.95, skin: wall % 2 ? 'coral' : 'blush', two: wall % 2 ? 'blush' : 'coral' },
    })),
    { p: 'in_convention_pearl', at: [2.6, 0, 2.0], deg: 34 },
    { p: 'in_convention_oysters', at: [1.15, 0, -0.35], deg: -146, o: { n: 3, rows: 2 } },
    { p: 'in_convention_beds', wall: [7, 0.55] },
    { p: 'in_convention_buttons', wall: [5, -0.1] },
    { p: 'in_convention_bees', at: [-1.3, 0, 0.6] },
    { p: 'in_convention_badges', at: [-3.6, 0, -1.5], deg: 24 },
    { p: 'in_convention_bust', at: [4.75, 0, -0.7], deg: -40 },
    { p: 'in_convention_bust', at: [3.3, 0, -2.6], deg: -24, o: { skin: 'sunflower', bag: 'tomato' } },
    { p: 'in_convention_lamp', wall: [10, 0, 2.3] },
    { p: 'in_convention_lamp', wall: [4, 0.2, 2.3] },
    { p: 'in_convention_lamp', wall: [6, -0.2, 2.9] },
    { p: 'in_floor_lamp', at: [-1.95, 0, -2.3], o: { skin: 'coral' } },
    { p: 'in_doormat', at: [0, 0, -4], o: { w: 1.7, skin: 'coral' } },
  ],
};
export default room;
