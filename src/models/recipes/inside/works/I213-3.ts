import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { speck } from '../../../../inside/shell';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  heart,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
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
  SIDES,
  egg,
  rod,
  plate,
  appears,
  eyes,
  bird,
  mouse,
} from './_works-three';

/** The accordion works: the biggest one breathes in and out along the wall, and two birds on it have nearly met. */

/** The big one, breathing. `w` is as long as it gets. */
export const breathing = piece({
  id: 'in_i213_3_breathing',
  name: 'The big accordion, breathing',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: {
    w: size('Opened out', 10, 6, 12, 0.1),
    h: size('Height', 2.1, 1.4, 2.8, 0.05),
    skin: skin('tomato'),
    fold: skin('cream2', 'The folds'),
    every: size('Seconds a breath', 6, 3, 12, 0.5),
  },
  build(o, m) {
    const { w, h, every } = o;
    const [d, end] = [1.25, 1.75];
    const n = 11;
    const pitch = (w - end * 2) / n;
    const shut = pitch * 0.42;
    const x0 = w / 2 - end;
    const low = 0.16;
    m.solid(-w / 2, w / 2, -d - 0.1, 0, h);
    // The end that stays: keys.
    m.part(o.skin, (t) => soft(t, x0, w / 2, 0.08, h + 0.16, -d, -0.05, 0.14, true), shiny);
    m.part(
      'gold',
      (t) => {
        soft(t, x0 - 0.02, x0 + 0.08, 0.05, h + 0.2, -d - 0.03, -0.04, 0.03);
        soft(t, w / 2 - 0.1, w / 2 + 0.02, 0.05, h + 0.2, -d - 0.03, -0.04, 0.03);
      },
      shiny,
    );
    m.part('ink', (t) => soft(t, x0 + 0.18, w / 2 - 0.18, 0.5, 1.72, -d - 0.05, -d + 0.05, 0.03), satin);
    const keys = 5;
    const kh = 1.12 / keys;
    for (let i = 0; i < keys; i++) {
      const y = 0.55 + i * kh;
      m.toy(
        {
          name: 'key',
          kind: 'once',
          secs: 0.5,
          sound: 'piano',
          note: [0, 2, 4, 7, 9][i]!,
          says: ['Hooo.', 'Do you know “Happy Birthday”? It knows “Hap”.'],
        },
        () =>
          m.move({ k: 'bob', way: [0, 0, 0.06], every: 0.5 }, () =>
            m.part(
              'paper',
              (t) => soft(t, x0 + 0.24, w / 2 - 0.24, y + 0.012, y + kh - 0.012, -d - 0.16, -d, 0.025),
              shiny,
            ),
          ),
      );
    }
    m.part(
      'ink',
      (t) => {
        for (const i of [1, 2, 4])
          soft(t, x0 + 0.24, x0 + 0.78, 0.55 + i * kh - 0.06, 0.55 + i * kh + 0.06, -d - 0.21, -d, 0.02);
      },
      shiny,
    );
    m.part(
      'gold',
      (t) =>
        board(
          t,
          [p(x0 + 0.5, 1.9), p(w / 2 - 0.5, 1.9), p(w / 2 - 0.4, 2.08), p(x0 + 0.4, 2.08)],
          -d - 0.03,
          0.04,
          0.01,
        ),
      shiny,
    );
    // The folds, every one going its own share of the way.
    const goes = (k: number, make: () => void) =>
      m.move({ k: 'bob', way: [pitch * n * 0.58 * k, 0, 0], every }, make);
    for (let i = 0; i < n; i++)
      goes((i + 0.5) / n, () => {
        const x = x0 - (i + 0.5) * pitch;
        const [a, b] = [x - shut / 2, x + shut / 2];
        const c = i % 2 ? 'marigold' : o.fold;
        m.part(
          c,
          (t) => {
            for (const [y0, y1, z0, z1, nn] of [
              [low, h, -d, -d, v(0, 0, -1)],
              [h, h, -d, -0.1, v(0, 1, 0)],
            ] as const) {
              const back = 0.16;
              const at = (xx: number, inset: number): V3[] =>
                nn[1]
                  ? [v(xx, h - inset, z0 + inset), v(xx, h - inset, z1)]
                  : [v(xx, y0, z0 + inset), v(xx, y1 - inset, z0 + inset)];
              const mid = at(x, 0);
              for (const [e, s] of [
                [a - pitch * 0.32, -1],
                [b + pitch * 0.32, 1],
              ] as const) {
                const q = at(e, back);
                facing(t, [mid[0]!, mid[1]!, q[1]!, q[0]!], [s * 0.5, nn[1], nn[2]]);
              }
            }
          },
          { gloss: 0.2, crease: 0 },
        );
        m.part('gold', (t) => pipe(t, [v(x, low, -d), v(x, h, -d), v(x, h, -0.1)], 0.028, 5), {
          ...shiny,
          crease: 40,
        });
      });
    // Two birds. It is a slow sort of courtship.
    for (const [k, turn, c, wing] of [
      [2.5, 90, 'pool', 'blue'],
      [8.5, -90, 'flamingo', 'coral'],
    ] as const)
      goes(k / n, () => {
        m.at({ at: [x0 - k * pitch, h + 0.02, -d * 0.62], deg: turn, scale: 1.35 }, () =>
          bird(m, { c, wing, belly: 'cream2', tail: 0.2 }),
        );
      });
    m.toy(
      {
        name: 'two birds, hoping',
        kind: 'once',
        secs: every / 2,
        sound: 'tweet',
        says: [
          'In… and out. So close.',
          'They’ve nearly met six thousand times.',
          'She’s learned to wave. It’s a start.',
        ],
      },
      () => {
        const x = x0 - 5.5 * pitch + pitch * n * 0.58 * 0.5;
        for (let i = 0; i < 3; i++)
          m.move({ k: 'ride', way: [(i - 1) * 0.35, 0.7, 0], every: every / 4, phase: i / 3 }, () =>
            m.part(
              'neonpink',
              (t) => board(t, heart(0.3 - i * 0.05, x, h + 0.35), -d * 0.62, 0.05, 0.01),
              lit,
            ),
          );
      },
    );
    // The end that goes: buttons.
    goes(1, () => {
      m.part(o.skin, (t) => soft(t, -w / 2, -w / 2 + end, 0.08, h + 0.16, -d, -0.05, 0.14, true), shiny);
      m.part(
        'gold',
        (t) => {
          soft(t, -w / 2 - 0.02, -w / 2 + 0.1, 0.05, h + 0.2, -d - 0.03, -0.04, 0.03);
          soft(t, -w / 2 + end - 0.08, -w / 2 + end + 0.02, 0.05, h + 0.2, -d - 0.03, -0.04, 0.03);
        },
        shiny,
      );
      m.part(
        'walnut',
        (t) =>
          pipe(
            t,
            bend([-w / 2 + 0.3, 0.45, -d], [-w / 2 + 0.22, 1.1, -d - 0.5], [-w / 2 + 0.3, 1.8, -d], 7),
            0.06,
            6,
          ),
        satin,
      );
      const cs = ['sunflower', 'pool', 'leaf', 'paper'];
      for (let j = 0; j < 4; j++)
        m.part(
          cs[j]!,
          (t) => {
            for (let i = 0; i < 6; i++)
              plate(t, -w / 2 + 0.62 + j * 0.27, 0.42 + i * 0.27 + (j % 2) * 0.1, -d + 0.01, 0.095, 0.05, 12);
          },
          shiny,
        );
    });
    m.place([x0 + 0.85, 0, -d - 0.85], 'play', 'work', 180);
  },
});

/** The works' dog. There was an accident with the glue, and he has never been happier. */
export const dog = piece({
  id: 'in_i213_3_dog',
  name: 'Dog, extending',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    l: size('How far he goes', 1.9, 0.8, 3, 0.1),
    skin: skin('oak'),
    fold: skin('tomato', 'His middle'),
  },
  build(o, m) {
    const c = o.skin;
    const n = 9;
    const half = (z: number, front: boolean) =>
      m.part(
        c,
        (t) => {
          egg(t, 0, 0.42, z, 0.24, 0.24, 0.27, 13, 8);
          for (const s of SIDES) {
            pipe(t, [v(s * 0.15, 0.36, z), v(s * 0.17, 0.08, z)], [0.1, 0.075], 8);
            egg(t, s * 0.17, 0.05, z - 0.05, 0.085, 0.055, 0.12, 8, 5);
          }
          if (!front)
            pipe(t, [v(0, 0.52, z + 0.2), v(0, 0.7, z + 0.36), v(0, 0.92, z + 0.4)], [0.06, 0.045, 0.02], 7);
        },
        { gloss: 0.3 },
      );
    m.toy(
      {
        name: 'accordion dog',
        sound: 'toot',
        says: [
          'Hooooonk. He’s pleased to see you.',
          'His front half goes for walks. His back half waits.',
          'He’s at the door AND in his basket.',
          'He wags in B flat.',
        ],
      },
      () => {
        half(0.42, false);
        const go = (k: number, make: () => void) => m.move({ k: 'open', way: [0, 0, -o.l * k] }, make);
        for (let i = 0; i < n; i++)
          go((i + 1) / (n + 1), () =>
            m.part(
              i % 2 ? 'cream2' : o.fold,
              (t) => {
                const z = 0.3 - (i + 0.5) * 0.045;
                const R = 0.245;
                const N = 12;
                for (let k = 0; k < N; k++) {
                  const [a, b] = [(k / N) * TAU, ((k + 1) / N) * TAU];
                  const q = (e: number, r: number, zz: number): V3 => v(cos(e) * r, 0.43 + sin(e) * r, zz);
                  for (const s of SIDES) {
                    const zz = z + s * (0.03 + o.l * 0.05);
                    facing(
                      t,
                      [q(a, R, z), q(b, R, z), q(b, R * 0.74, zz), q(a, R * 0.74, zz)],
                      [cos((a + b) / 2), sin((a + b) / 2), s * 0.6],
                    );
                  }
                }
              },
              { gloss: 0.2, crease: 30 },
            ),
          );
        go(1, () => {
          half(-0.2, true);
          m.at({ at: [0, 0.72, -0.42] }, () => {
            m.part(
              c,
              (t) => {
                pipe(t, [v(0, -0.2, 0.16), v(0, 0, 0.02)], [0.16, 0.14], 9);
                egg(t, 0, 0.08, 0, 0.19, 0.18, 0.2, 12, 8);
                egg(t, 0, 0.0, -0.24, 0.1, 0.09, 0.17, 10, 6);
              },
              { gloss: 0.3 },
            );
            m.part(
              'walnut',
              (t) => {
                for (const s of SIDES) egg(t, s * 0.2, -0.02, 0.03, 0.055, 0.2, 0.11, 9, 6);
              },
              matt,
            );
            m.part('ink', (t) => ball(t, 0, 0.05, -0.4, 0.055, 0.85, 8, 5), shiny);
            m.part('flamingo', (t) => egg(t, 0.02, -0.1, -0.29, 0.045, 0.02, 0.07, 8, 4), satin);
            eyes(m, 0, 0.17, -0.165, 0.075, 0.045);
          });
          m.part('gold', (t) => ball(t, 0, 0.5, -0.46, 0.045, 1, 7, 4), shiny);
        });
      },
    );
    m.solid(-0.3, 0.3, -0.75, 0.75, 1);
    m.place([-0.95, 0, -0.5], 'watch', 'stand', 80);
  },
});

/** Stools with a breath in them. Nobody sits down quietly here. */
export const stool = piece({
  id: 'in_i213_3_stool',
  name: 'Stool that says hoo',
  shelf: 'seats',
  zero: 'middle',
  solid: 'none',
  params: { skin: skin('teal'), note: count('Its note', 0, 0, 12) },
  build(o, m) {
    m.toy(
      {
        name: 'stool that says hoo',
        kind: 'once',
        secs: 1,
        sound: 'toot',
        note: o.note,
        tread: true,
        says: ['Hoo.', 'Excuse me. That was the stool.', 'It WAS the stool.'],
      },
      () => {
        m.part('walnut', (t) => drum(t, 0, 0, 0, 0.06, 0.3, 18, 0.02), satin);
        for (let i = 0; i < 4; i++)
          m.move({ k: 'bob', way: [0, -0.05 * (i + 1), 0], every: 1 }, () =>
            m.part(
              i % 2 ? 'cream2' : o.skin,
              (t) =>
                lathe(t, [p(0.2, 0.05 + i * 0.09), p(0.28, 0.1 + i * 0.09), p(0.2, 0.16 + i * 0.09)], 16),
              { gloss: 0.2, crease: 30 },
            ),
          );
        m.move({ k: 'bob', way: [0, -0.24, 0], every: 1 }, () => {
          m.part('walnut', (t) => drum(t, 0, 0, 0.41, 0.46, 0.3, 18, 0.02), satin);
          m.part(o.skin, (t) => drum(t, 0, 0, 0.45, 0.54, 0.28, 18, 0.04), matt);
        });
      },
    );
    m.step(-0.24, 0.24, -0.24, 0.24, 0.28);
    m.place([0, 0.52, 0], 'rest', 'sit', 0);
  },
});

/** Somebody has got the map out. It was folded when it came. */
export const map = piece({
  id: 'in_i213_3_map',
  name: 'A map, open',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('How big', 2.4, 1.2, 3.4, 0.1) },
  build(o, m) {
    const [w, d] = [o.w, o.w * 0.56];
    const n = 8;
    m.part(
      'oak',
      (t) => {
        soft(t, -w * 0.4, w * 0.4, 0.68, 0.76, -d * 0.42, d * 0.42, 0.03);
        for (const x of SIDES)
          for (const z of SIDES)
            soft(
              t,
              x * w * 0.34 - 0.05,
              x * w * 0.34 + 0.05,
              0,
              0.7,
              z * d * 0.32 - 0.05,
              z * d * 0.32 + 0.05,
              0.015,
              true,
            );
      },
      satin,
    );
    m.solid(-w * 0.42, w * 0.42, -d * 0.44, d * 0.44, 1);
    m.toy(
      {
        name: 'map',
        sound: 'swish',
        says: [
          'It doesn’t go back. It never goes back.',
          'We make bellows. We cannot do maps. Nobody can.',
          'That’s the sea. That’s jam.',
        ],
      },
      () => {
        for (let i = 0; i < n; i++)
          // (Folded, more or less; and then out over both ends of the table.)
          m.at({ at: [(i - (n - 1) / 2) * 0.13 * (w / 2.4), i * 0.004, 0] }, () =>
            m.move({ k: 'open', way: [(i - (n - 1) / 2) * -0.13 * (w / 2.4), 0.04, 0] }, () => {
              const [x0, x1] = [w / 2 - (i * w) / n, w / 2 - ((i + 1) * w) / n];
              const [y0, y1] = i % 2 ? [0.9, 0.79] : [0.79, 0.9];
              const at = (k: number, z: number): V3 => v(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, z);
              m.part(
                i % 3 === 1 ? 'pool' : i % 3 ? 'pistachio' : 'mint',
                (t) => {
                  facing(t, [at(0, -d / 2), at(1, -d / 2), at(1, d / 2), at(0, d / 2)], [0, 1, 0]);
                  facing(
                    t,
                    [at(0, -d / 2), at(1, -d / 2), at(1, d / 2), at(0, d / 2)].map((q) =>
                      v(q[0], q[1] - 0.008, q[2]),
                    ),
                    [0, -1, 0],
                  );
                },
                { gloss: 0.2, crease: 0 },
              );
              m.part(
                i % 2 ? 'tomato' : 'paper',
                (t) => {
                  const z = (speck(i, 4) - 0.5) * d * 0.6;
                  const up = (q: V3): V3 => v(q[0], q[1] + 0.008, q[2]);
                  facing(
                    t,
                    [up(at(0, z - 0.03)), up(at(1, z + 0.09)), up(at(1, z + 0.14)), up(at(0, z + 0.02))],
                    [0, 1, 0],
                  );
                },
                flat,
              );
            }),
          );
      },
    );
    m.place([0, 0, -d / 2 - 0.5], 'work', 'work', 180);
  },
});

/** Paper fans, for want of anything better to do with the off-cuts. */
export const fans = piece({
  id: 'in_i213_3_fans',
  name: 'Fans on the wall',
  shelf: 'walls',
  zero: 'wall',
  params: { r: size('How big', 0.7, 0.3, 1.4, 0.05), a: skin('teal'), b: skin('sunflower') },
  build(o, m) {
    const n = 14;
    const at = (i: number, r: number): V3 =>
      v(cos((i / n) * Math.PI) * r, sin((i / n) * Math.PI) * r, -0.03 - (i % 2) * 0.09 * (r / o.r));
    for (const [c, r0, r1] of [
      [o.a, 0.68, 1],
      [o.b, 0.36, 0.68],
      ['paper', 0.04, 0.36],
    ] as const)
      m.part(
        c,
        (t) => {
          for (let i = 0; i < n; i++)
            facing(
              t,
              [at(i, r0 * o.r), at(i, r1 * o.r), at(i + 1, r1 * o.r), at(i + 1, r0 * o.r)],
              [0, 0, -1],
            );
        },
        { gloss: 0.2, crease: 0 },
      );
    m.part('gold', (t) => plate(t, 0, 0.02, -0.02, o.r * 0.09, 0.05, 12), shiny);
  },
});

/** A paper lantern in folds: it lets itself down when it is lit. */
export const lantern = piece({
  id: 'in_i213_3_lantern',
  name: 'Concertina lantern',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: {
    drop: size('How far down', 0.4, 0.1, 2, 0.05),
    r: size('How big', 0.36, 0.2, 0.7, 0.02),
    skin: skin('marigold'),
    power: size('How bright', 1.8, 0.3, 3, 0.1),
  },
  build(o, m) {
    const { r } = o;
    const n = 6;
    const each = r * 0.3;
    m.toy(
      {
        name: 'lantern',
        sound: 'swish',
        dusk: true,
        says: ['Down it comes.', 'Up it goes. We made too much bellows one year.'],
      },
      () => {
        m.part('ink', (t) => rod(t, v(0, 0, 0), v(0, -o.drop, 0), 0.012, 4));
        m.part('walnut', (t) => drum(t, 0, 0, -o.drop - 0.04, -o.drop, r * 0.6, 14, 0.01), satin);
        for (let i = 0; i < n; i++)
          m.move({ k: 'open', way: [0, -each * 0.55 * i, 0] }, () => {
            const y = -o.drop - 0.04 - i * each * 0.42;
            const k = 0.72 + 0.28 * sin(((i + 0.5) / n) * Math.PI);
            m.part(
              o.skin,
              (t) => lathe(t, [p(r * k * 0.8, y - each), p(r * k, y - each / 2), p(r * k * 0.8, y)], 16),
              { glow: 0.75, casts: false, crease: 30 },
            );
          });
        m.lamp([0, -o.drop - r * 2.3, 0], 'bulb', o.power, 5.5);
      },
    );
  },
});

/** The song, folded like the thing that plays it; and a mouse who has got as far as page nine. */
export const score = piece({
  id: 'in_i213_3_score',
  name: 'A very long song',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {
    n: count('Pages', 9, 4, 12),
    w: size('How wide a page', 0.62, 0.4, 0.9, 0.02),
    h: size('How tall', 1.15, 0.6, 1.6, 0.05),
  },
  build(o, m) {
    const [n, w, h] = [o.n, o.w, o.h];
    const left = (n * w) / 2;
    const up = (i: number) => (i % 2 ? 0.17 : 0.02);
    // (Read from the front, left to right: the picture's left is +x, and the top of a page is towards the back.)
    const at = (i: number, a: number, b: number, over = 0): V3 =>
      v(left - (i + a) * w, up(i) + (up(i + 1) - up(i)) * a + 0.012 + over, (b - 0.5) * h);
    const quad = (t: Tris, i: number, a0: number, a1: number, b0: number, b1: number, over: number): void =>
      facing(
        t,
        [at(i, a0, b0, over), at(i, a1, b0, over), at(i, a1, b1, over), at(i, a0, b1, over)],
        [0, 1, 0],
      );
    for (const k of [0, 1])
      m.part(
        k ? 'cream2' : 'paper',
        (t) => {
          for (let i = k; i < n; i += 2) quad(t, i, 0, 1, 0, 1, 0);
        },
        { gloss: 0, crease: 0 },
      );
    m.part(
      'steel',
      (t) => {
        for (let i = 0; i < n; i++)
          for (const b of [0.2, 0.62])
            for (let l = 0; l < 4; l++) quad(t, i, 0, 1, b + l * 0.065, b + l * 0.065 + 0.014, 0.006);
      },
      flat,
    );
    const C = ['tomato', 'marigold', 'leaf', 'pool', 'plum'];
    C.forEach((c, k) =>
      m.part(
        c,
        (t) => {
          for (let j = k; j < n * 4 - 2; j += C.length) {
            const [i, a] = [Math.floor(j / 2) % n, j % 2 ? 0.74 : 0.3];
            const b = (j >= n * 2 ? 0.2 : 0.62) + 0.02 + speck(j, 3) * 0.17;
            const ring = Array.from({ length: 9 }, (_, q) =>
              at(i, a + (cos((q / 9) * TAU) * 0.06) / w, b + (sin((q / 9) * TAU) * 0.045) / h, 0.014),
            );
            facing(t, ring, [0, 1, 0]);
            quad(t, i, a + 0.034 / w, a + 0.06 / w, b, b + 0.19 / h, 0.014);
          }
        },
        flat,
      ),
    );
    m.toy(
      {
        name: 'very long song',
        kind: 'once',
        secs: 2.6,
        sound: 'musicbox',
        says: [
          'It’s one song. It’s nine pages. It’s mostly the same bit.',
          'She nodded off on page nine. It’s page nine that does it.',
          'Don’t wake her. She’ll start again from the beginning.',
          'Page six is a rest.',
        ],
      },
      () => {
        // The one who was turning the pages.
        m.at({ at: [-left + w * 0.45, 0.14, -h * 0.12], deg: 40, tip: 78, scale: 1.5 }, () =>
          m.move({ k: 'bob', way: [0, 0.012, 0], every: 2.6 }, () => mouse(m, 'mist'), false),
        );
        // What comes off a page when it is touched.
        for (let i = 0; i < 3; i++)
          appears(m, [left - (1.5 + i * 2.6) * w, 0.2, 0.1], () =>
            m.move({ k: 'bob', way: [0.05, 0.55, 0], every: 2.6, phase: i * 0.12 }, () =>
              m.part(
                C[i + 1]!,
                (t) => {
                  const x = left - (1.5 + i * 2.6) * w;
                  ball(t, x, 0.35, 0.1, 0.085, 0.8, 9, 6);
                  rod(t, v(x - 0.07, 0.36, 0.1), v(x - 0.07, 0.74, 0.1), 0.018, 5);
                  pipe(
                    t,
                    bend([x - 0.07, 0.73, 0.1], [x - 0.2, 0.68, 0.1], [x - 0.18, 0.55, 0.1], 4),
                    0.02,
                    5,
                  );
                },
                shiny,
              ),
            ),
          );
      },
    );
    m.place([left - w * 2.5, 0, -h * 0.5 - 0.35], 'watch', 'stand', 180);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I213-3',
  name: 'Accordion works',
  w: 12.4,
  d: 7.4,
  h: 3.8,
  floor: 'parquet',
  paper: 'stripes',
  paint: { wall: 'cream2', wall2: 'honey', trim: 'walnut', floor: 'larch', floor2: 'waffle', wood: 'walnut' },
  says: [
    'In… and out… and in… and tea.',
    'You don’t play it. You argue with it.',
    'My arms are longer than when I started.',
    'It snores. We’re near the harbour, so nobody minds.',
    'Shh. I think they’re going to touch this time.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -2.8, w: 1.6, h: 2.3, c: 'tomato' },
    {
      kind: 'window',
      wall: 'left',
      along: 0.8,
      w: 1.4,
      h: 1.7,
      up: 1.2,
      top: 'arch',
      bars: 'middle',
      c: 'walnut',
    },
    {
      kind: 'window',
      wall: 'left',
      along: -1.4,
      w: 1.4,
      h: 1.7,
      up: 1.2,
      top: 'arch',
      bars: 'middle',
      c: 'walnut',
    },
    { kind: 'window', wall: 'front', along: 0.6, w: 1.9, h: 1.6, up: 1 },
    { kind: 'window', wall: 'front', along: 4, w: 1.9, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_i213_3_breathing', wall: ['back', 0.4], o: { w: 10.6, h: 1.95 } },
    { p: 'in_i213_3_fans', wall: ['back', 3.2, 2.75], o: { r: 0.72, a: 'teal', b: 'sunflower' } },
    { p: 'in_i213_3_fans', wall: ['back', 0, 2.75], o: { r: 0.85, a: 'tomato', b: 'marigold' } },
    { p: 'in_i213_3_fans', wall: ['back', -3.2, 2.75], o: { r: 0.72, a: 'plum', b: 'flamingo' } },
    { p: 'in_i213_3_dog', at: [1.6, 0, 0.2], deg: 62, o: { l: 1.7 } },
    { p: 'in_i213_3_map', at: [4.1, 0, -0.9], deg: -14, o: { w: 2.5 } },
    { p: 'in_i213_3_stool', at: [-2.6, 0, 0.5], o: { skin: 'teal', note: 0 } },
    { p: 'in_i213_3_stool', at: [-3.6, 0, 0.0], o: { skin: 'sunflower', note: 4 } },
    { p: 'in_i213_3_stool', at: [-2.9, 0, -0.7], o: { skin: 'plum', note: 7 } },
    {
      p: 'in_shelves',
      wall: ['right', 0.2],
      o: { w: 2.6, h: 1.25, n: 2, of: 'accordions', big: 1.7, skin: 'walnut' },
    },
    { p: 'in_i213_3_lantern', at: [5.0, 0, 1.0], o: { drop: 0.3, skin: 'marigold' } },
    { p: 'in_i213_3_lantern', at: [0.45, 0, 1.75], o: { drop: 0.1, skin: 'coral', r: 0.42 } },
    { p: 'in_i213_3_lantern', at: [-3.1, 0, 1.75], o: { drop: 0.1, skin: 'honey' } },
    { p: 'in_i213_3_lantern', at: [-5.1, 0, 0.9], o: { drop: 0.3, skin: 'teal', r: 0.3 } },
    { p: 'in_i213_3_score', at: [1.7, 0, -2.0], deg: 5, o: { n: 9, w: 0.62, h: 1.1 } },
    { p: 'in_doormat', at: [-2.8, 0, -3.35], o: { w: 1.4 } },
  ],
};
export default room;
