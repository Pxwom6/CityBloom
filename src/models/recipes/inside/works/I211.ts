import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  cos,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { catSitting } from '../../../kit/shelves/insideHome';
import {
  shiny,
  satin,
  flat,
  lit,
  TAU,
  SIDES,
  bx,
  plate,
  loop,
  mat,
  chip,
  smile,
  disc,
  eyes,
  beltOf,
} from './_works-three';

/** The dice works: you are inside a die, the floor is the game, and what is thrown in the middle is done. */

const PIPS: Record<number, readonly P2[]> = {
  1: [p(0, 0)],
  2: [p(-1, -1), p(1, 1)],
  3: [p(-1, -1), p(0, 0), p(1, 1)],
  4: [p(-1, -1), p(1, 1), p(-1, 1), p(1, -1)],
  5: [p(-1, -1), p(1, 1), p(-1, 1), p(1, -1), p(0, 0)],
  6: [p(-1, -1), p(-1, 0), p(-1, 1), p(1, -1), p(1, 0), p(1, 1)],
};
/** The spots of one face: `k` of them on the plane through `c`, across `u` and up `w`, looking along `n`. */
function spots(t: Tris, k: number, c: V3, u: V3, w: V3, n: V3, s: number, sides = 9): void {
  for (const [a, b] of PIPS[k]!) {
    const at = (x: number, y: number): V3 => [0, 1, 2].map((i) => c[i]! + u[i]! * x + w[i]! * y) as V3;
    const r = s * 0.095;
    facing(
      t,
      Array.from({ length: sides }, (_, i) =>
        at(a * s * 0.26 + cos((i / sides) * TAU) * r, b * s * 0.26 + sin((i / sides) * TAU) * r),
      ),
      n,
    );
  }
}
/** A die `s` across, its middle at zero: a one on top, a six below it, or (`top`) turned over. */
function die(
  m: RoomMaker,
  s: number,
  c = 'snow',
  pip = 'ink',
  faces: readonly number[] = [1, 6, 2, 5, 3, 4],
): void {
  const h = s / 2;
  const e = h + 0.004;
  m.part(c, (t) => soft(t, -h, h, -h, h, -h, h, s * 0.13), { gloss: 0.9 });
  const [up, down, front, back, left, right] = faces as [number, number, number, number, number, number];
  const X = v(1, 0, 0);
  const Y = v(0, 1, 0);
  const Z = v(0, 0, 1);
  m.part(
    pip,
    (t) => {
      if (up) spots(t, up, [0, e, 0], X, Z, [0, 1, 0], s);
      if (down) spots(t, down, [0, -e, 0], X, Z, [0, -1, 0], s);
      if (front) spots(t, front, [0, 0, -e], X, Y, [0, 0, -1], s);
      if (back) spots(t, back, [0, 0, e], X, Y, [0, 0, 1], s);
      if (left) spots(t, left, [e, 0, 0], Z, Y, [1, 0, 0], s);
      if (right) spots(t, right, [-e, 0, 0], Z, Y, [-1, 0, 0], s);
    },
    { ...flat, gloss: 0.9 },
  );
}
/** Seen from the front and above, that is all of it. */
const seen = (n: number): number[] => [n, 0, n === 6 ? 4 : 6, 0, 0, 0];

const CREW = ['tomato', 'marigold', 'sunflower', 'leaf', 'pool', 'plum'];
/** A piece from a board game, with a face and a job. */
function pawn(m: RoomMaker, c: string): void {
  m.part(
    c,
    (t) => {
      lathe(t, [p(0.2, 0), p(0.215, 0.05), p(0.17, 0.13), p(0.1, 0.4), p(0.15, 0.45), p(0.09, 0.49)], 14);
      ball(t, 0, 0.64, 0, 0.175, 1, 14, 8);
    },
    { gloss: 0.9 },
  );
  m.at({ at: [0, 0.66, 0] }, () => eyes(m, 0, 0.02, -0.135, 0.062, 0.042));
  smile(m, 0, 0.6, -0.172, 0.09, 0.01);
}

/** The tray in the middle: a die as big as a fridge, and the six who do as it says. */
export const throwing = piece({
  id: 'in_i211_throwing',
  name: 'The big die',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1.35, 0.8, 1.6, 0.05), skin: skin('leaf-' as 'leaf') },
  build(o, m) {
    const { s } = o;
    const [w, d] = [s * 3.1, s * 1.75];
    m.part(
      'walnut',
      (t) => {
        for (const k of SIDES) {
          soft(t, -w / 2, w / 2, 0, 0.2, k * (d / 2) - 0.08, k * (d / 2) + 0.08, 0.04);
          soft(t, k * (w / 2) - 0.08, k * (w / 2) + 0.08, 0, 0.2, -d / 2, d / 2, 0.04);
        }
      },
      satin,
    );
    m.part(o.skin, (t) => mat(t, -w / 2, w / 2, -d / 2, d / 2, 0.03), { ...flat, gloss: 0 });
    m.part(
      `${o.skin}+`,
      (t) => {
        for (const k of SIDES) disc(t, k * s * 0.82, 0.05, 0, s * 0.72, 24);
      },
      { ...flat, gloss: 0 },
    );
    m.solid(-w / 2 - 0.08, w / 2 + 0.08, -d / 2 - 0.08, d / 2 + 0.08, 1.3);
    m.toy(
      {
        name: 'big die',
        sound: 'thump',
        says: [
          'Six! Everybody sits.',
          'One. Back to work, five of you.',
          'It is never a seven. They keep checking.',
        ],
      },
      () => {
        // Over it goes, on its corner: half a turn about the middle of the tray takes the one to the six.
        m.move({ k: 'open', axis: [0, 0, 1], at: [0, s / 2 + 0.05, 0], by: Math.PI }, () =>
          m.at({ at: [s * 0.82, s / 2 + 0.05, 0] }, () => die(m, s, 'snow', 'tomato')),
        );
        // The crew: at a one the first sits, at a six they all do.
        m.at({ at: [0, 0, 2.75] }, () => {
          m.part(
            'walnut',
            (t) => {
              soft(t, -2.3, 2.3, 0, 0.5, 0.22, 0.72, 0.03, true);
              soft(t, -2.3, 2.3, 0.0, 0.3, -0.62, 0.0, 0.03, true);
            },
            satin,
          );
          m.solid(-2.3, 2.3, -0.64, 0.74, 0.55);
          CREW.forEach((c, i) => {
            const x = 1.88 - i * 0.75;
            m.part(`${c}-`, (t) => drum(t, x, -0.32, 0.3, 0.36, 0.26, 16, 0.02));
            const make = (y: number, z: number) => m.at({ at: [x, y, z] }, () => pawn(m, c));
            if (i === 0) make(0.36, -0.32);
            else m.move({ k: 'open', way: [0, -0.14, -0.79] }, () => make(0.5, 0.47));
          });
        });
      },
    );
    m.place([-w / 2 - 0.55, 0, -0.2], 'watch', 'stand', -90);
    m.place([0.4, 0, -d / 2 - 0.6], 'watch', 'stand', 180);
  },
});

/** The squares of the game, from the door to the star, spots for numbers; and the snake on it. */
export const game = piece({
  id: 'in_i211_game',
  name: 'The game on the floor',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { n: count('Squares along the front', 9, 4, 12), up: count('Squares up the side', 4, 0, 6) },
  build(o, m) {
    const cs = ['coral', 'butter', 'lagoon', 'snow', 'honey', 'powder'];
    const S = 0.94;
    const all = [
      ...Array.from({ length: o.n }, (_, i) => p(i * S, 0)),
      ...Array.from({ length: o.up }, (_, i) => p((o.n - 1) * S, (i + 1) * S)),
    ];
    all.forEach(([x, z], i) => {
      const last = i === all.length - 1;
      m.part(
        last ? 'sunflower' : cs[i % cs.length]!,
        (t) =>
          soft(t, x - S / 2 + 0.02, x + S / 2 - 0.02, 0, 0.016, z - S / 2 + 0.02, z + S / 2 - 0.02, 0.004),
        { casts: false, gloss: 0.4 },
      );
      if (!last)
        m.part(
          'ink',
          (t) => spots(t, (i % 6) + 1, [x, 0.02, z], v(1, 0, 0), v(0, 0, 1), [0, 1, 0], S * 0.7, 8),
          flat,
        );
    });
    const [ex, ez] = all[all.length - 1]!;
    m.part(
      'tomato',
      (t) => {
        facing(
          t,
          Array.from({ length: 10 }, (_, i) => {
            const r = i % 2 ? 0.13 : 0.33;
            return v(ex + cos((i / 10) * TAU + 0.3) * r, 0.021, ez + sin((i / 10) * TAU + 0.3) * r);
          }),
          [0, 1, 0],
        );
      },
      flat,
    );
    // The snake: from the fifth square back to the second.
    const way: V3[] = [];
    for (let i = 0; i <= 16; i++) {
      const k = i / 16;
      way.push(v(5.4 - k * 3.9, 0.1, 0.32 + sin(k * 14) * 0.26 + k * 0.1));
    }
    m.toy(
      {
        name: 'snake',
        kind: 'once',
        secs: 2.4,
        sound: 'steam',
        says: [
          'Down you go. Sorry. It’s the job.',
          'Ssssix. Ssssorry.',
          'It only gets the ones who throw a five.',
        ],
      },
      () => {
        m.part(
          'leaf',
          (t) =>
            pipe(
              t,
              way,
              way.map((_, i) => 0.04 + 0.07 * Math.min(1, i / 5)),
              8,
            ),
          satin,
        );
        m.part('sunflower', (t) => {
          for (let i = 3; i < 16; i += 2) ball(t, way[i]![0], 0.19, way[i]![2], 0.055, 0.5, 7, 3);
        });
        const head = way[16]!;
        m.move({ k: 'swing', axis: [0, 1, 0], at: head, by: 0.35, every: 0.8 }, () =>
          m.at({ at: [head[0] - 0.06, 0.13, head[2]], deg: 65 }, () => {
            m.part('leaf', (t) => ball(t, 0, 0.05, 0, 0.19, 0.78, 12, 7), satin);
            eyes(m, 0, 0.17, -0.09, 0.085, 0.06);
            smile(m, 0, 0.02, -0.185, 0.16, 0.012);
            m.part('tomato', (t) => {
              pipe(t, [v(0, 0.0, -0.18), v(0, 0.01, -0.32)], 0.012, 4);
              for (const s of SIDES) pipe(t, [v(0, 0.01, -0.32), v(s * 0.04, 0.03, -0.39)], 0.01, 4);
            });
          }),
        );
      },
    );
  },
});

/** Where the spots go on: white in at one end, a stamp, and somebody in the queue who is only here for a top-up. */
export const spotter = piece({
  id: 'in_i211_spotter',
  name: 'Spot stamp',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Belt', 4, 2.4, 6, 0.1), skin: skin('one') },
  build(o, m) {
    const { w } = o;
    for (const s of SIDES)
      m.at({ at: [s * (w / 4 + 0.1), 0, 0] }, () =>
        beltOf(
          m,
          { w: w / 2 - 0.2, n: 3, h: 0.6, d: 0.7, skin: o.skin, slow: 9, says: ['Blank in, busy out.'] },
          (i) =>
            m.at({ at: [0, 0.2, 0], deg: 12 }, () =>
              die(m, 0.38, CREW[(i * 2 + 1) % 6], 'snow', s > 0 ? seen((i % 6) + 1) : [0, 0, 0, 0, 0, 0]),
            ),
        ),
      );
    m.part(
      'gunmetal',
      (t) => {
        soft(t, -0.42, 0.42, 0, 1.0, 0.32, 0.62, 0.04, true);
        soft(t, -0.42, 0.42, 1.5, 1.95, -0.42, 0.62, 0.08);
        soft(t, -0.42, 0.42, 0.9, 1.6, 0.36, 0.62, 0.04);
      },
      shiny,
    );
    m.part('sunflower', (t) => soft(t, -0.36, 0.36, 1.58, 1.87, -0.46, -0.4, 0.02), shiny);
    m.part('ink', (t) => spots(t, 5, [0, 1.725, -0.465], v(1.9, 0, 0), v(0, 0.8, 0), [0, 0, -1], 0.36), flat);
    m.toy(
      {
        name: 'spot stamp',
        on: true,
        sound: 'clunk',
        says: ['Five. Five. Five. It’s Friday.', 'Do not put your nose in.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, -0.34, 0], every: 1.5 }, () => {
          m.part('chrome', (t) => pipe(t, [v(0, 1.62, 0), v(0, 1.3, 0)], 0.09, 10), shiny);
          m.part('tomato', (t) => soft(t, -0.24, 0.24, 1.22, 1.36, -0.24, 0.24, 0.04), shiny);
        }),
    );
    m.solid(-0.42, 0.42, -0.35, 0.62, 1.9);
    m.place([-w * 0.3, 0, -0.95], 'work', 'work', 180);
    m.place([w * 0.32, 0, -0.95], 'work', 'work', 180);
  },
});

export const ladybird = piece({
  id: 'in_i211_ladybird',
  name: 'Somebody in the queue',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.5, 2, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () =>
      m.toy(
        {
          name: 'ladybird',
          kind: 'once',
          secs: 2.2,
          sound: 'pop',
          says: ['Just two more, please. On the left.', 'She comes in every spring to be topped up.'],
        },
        () => {
          m.part(
            'ink',
            (t) => {
              ball(t, 0, 0.2, -0.3, 0.17, 0.95, 11, 6);
              for (const s of SIDES) {
                pipe(
                  t,
                  bend([s * 0.07, 0.33, -0.36], [s * 0.1, 0.46, -0.4], [s * 0.17, 0.5, -0.46], 3),
                  0.014,
                  4,
                );
                ball(t, s * 0.17, 0.5, -0.46, 0.03, 1, 6, 4);
                for (const z of [-0.12, 0.05, 0.22])
                  pipe(t, [v(s * 0.2, 0.12, z), v(s * 0.38, 0.0, z)], 0.026, 5);
              }
            },
            shiny,
          );
          eyes(m, 0, 0.25, -0.42, 0.075, 0.05);
          const half = (s: number) => {
            m.part(
              'tomato',
              (t) => {
                // Half a dome, split along her back.
                const [n, k] = [9, 5];
                const at = (i: number, j: number): V3 => {
                  const a = (i / n) * Math.PI;
                  const b = (j / k) * (Math.PI / 2);
                  return v(s * sin(a) * cos(b) * 0.33, 0.07 + sin(b) * 0.34, -cos(a) * cos(b) * 0.38 + 0.04);
                };
                for (let i = 0; i < n; i++)
                  for (let j = 0; j < k; j++) {
                    const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
                    facing(t, q, [q[0]![0] + q[1]![0] + s * 0.05, 0.12 + j * 0.1, q[0]![2] + q[1]![2]]);
                  }
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                for (const [x, y, z] of [
                  [0.17, 0.32, -0.06],
                  [0.24, 0.22, 0.18],
                  [0.1, 0.36, 0.17],
                ] as const)
                  ball(t, s * x, y, z, 0.052, 0.6, 7, 4);
              },
              shiny,
            );
          };
          for (const s of SIDES)
            m.move(
              { k: 'swing', axis: [0, 1, 0.3], at: [s * 0.03, 0.3, -0.24], by: -s * 0.3, every: 0.44 },
              () => half(s),
            );
        },
      ),
    );
  },
});

/** The testing table: a hundred throws, a hundred sixes. */
export const testing = piece({
  id: 'in_i211_testing',
  name: 'Testing table',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 2.2, 1.4, 3, 0.1), n: count('Throws', 13, 3, 20) },
  build(o, m) {
    const { w } = o;
    m.part(
      'walnut',
      (t) => {
        soft(t, -w / 2, w / 2, 0.72, 0.82, -0.6, 0.6, 0.03);
        for (const x of SIDES)
          for (const z of SIDES) bx(t, x * (w / 2 - 0.14), 0, z * 0.46, 0.13, 0.73, 0.13, 0.02);
      },
      satin,
    );
    m.part('navy', (t) => mat(t, -w / 2 + 0.08, w / 2 - 0.08, -0.52, 0.52, 0.825), { ...flat, gloss: 0 });
    m.solid(-w / 2, w / 2, -0.6, 0.6, 0.85);
    for (let i = 0; i < o.n; i++) {
      const a = i * 2.4;
      const k = Math.sqrt((i + 0.5) / o.n);
      m.at({ at: [-0.3 + cos(a) * k * (w / 2 - 0.55), 0.93, sin(a) * k * 0.38], deg: i * 47 }, () =>
        die(m, 0.2, 'snow', 'tomato', seen(6)),
      );
    }
    m.toy(
      {
        name: 'dice cup',
        kind: 'once',
        secs: 1.8,
        sound: 'pinball',
        says: ['Six.', 'Six. Again.', 'We don’t talk about it any more. Six.', 'A hundred and one.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [w / 2 - 0.35, 1.0, 0], by: 0.5, every: 0.3 }, () =>
          m.at({ at: [w / 2 - 0.35, 0.82, 0] }, () => {
            m.part(
              'mahogany',
              (t) =>
                lathe(t, [p(0, 0), p(0.13, 0), p(0.17, 0.36), p(0.14, 0.36), p(0.11, 0.06), p(0, 0.06)], 14),
              satin,
            );
            m.part('gold', (t) => hoop(t, 0, 0.36, 0, 0.155, 0.022, 14, 5), shiny);
          }),
        ),
    );
    m.place([-0.4, 0, 1.0], 'work', 'work', 0);
    m.place([0.5, 0, 1.0], 'desk', 'stand', 0);
  },
});

/** Fluffy, for the mirror; hung up, for the light. */
export const fluffy = piece({
  id: 'in_i211_fluffy',
  name: 'Dice on a string',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: {
    drop: size('How far down', 0.9, 0.3, 2, 0.05),
    s: size('How big', 0.42, 0.2, 0.8, 0.02),
    skin: skin('sunflower'),
    power: size('How bright', 1.6, 0.4, 3, 0.1),
  },
  build(o, m) {
    const { s, drop } = o;
    m.part(
      'ink',
      (t) => {
        pipe(t, [v(0, 0, 0), v(s * 0.5, -drop + s * 0.5, 0)], 0.012, 4);
        pipe(t, [v(0, 0, 0), v(-s * 0.55, -drop - s * 0.1, 0)], 0.012, 4);
      },
      flat,
    );
    m.toy({ name: 'fluffy dice', sound: 'click', dusk: true, says: [] }, () => {
      for (const [x, y, n, tilt] of [
        [0.5, 0, 3, 14],
        [-0.55, -0.6, 5, -10],
      ] as const)
        m.at({ at: [x * s, -drop + y * s, 0], deg: 25, tip: tilt }, () => {
          m.part(o.skin, (t) => soft(t, -s / 2, s / 2, -s / 2, s / 2, -s / 2, s / 2, s * 0.15), {
            ...lit,
            glow: 0.85,
          });
          m.part(
            'ink',
            (t) => {
              spots(t, n, [0, 0, -s / 2 - 0.004], v(1, 0, 0), v(0, 1, 0), [0, 0, -1], s);
              spots(t, n - 1, [-s / 2 - 0.004, 0, 0], v(0, 0, 1), v(0, 1, 0), [-1, 0, 0], s);
            },
            flat,
          );
        });
      m.lamp([0, -drop - s * 1.3, 0], 'bulb', o.power, 5.5);
    });
  },
});

/** A spot of the wall that is no window, and the ladder that goes with the snake. */
export const wallSpot = piece({
  id: 'in_i211_wallspot',
  name: 'A spot',
  shelf: 'walls',
  zero: 'wall',
  params: { r: size('How big', 0.475, 0.2, 1, 0.025), skin: skin('navy') },
  build(o, m) {
    m.part(o.skin, (t) => plate(t, 0, 0, 0, o.r, 0.03, 22), { ...shiny, casts: false });
    m.part('trim', (t) => loop(t, 0, 0, -0.03, o.r + 0.04, 0.045, 22, 5), { gloss: 0.4 });
  },
});
export const ladder = piece({
  id: 'in_i211_ladder',
  name: 'A ladder',
  shelf: 'show',
  zero: 'back',
  params: { h: size('How tall', 2.5, 1.4, 3.2, 0.1), skin: skin('sunflower') },
  build(o, m) {
    const at = (x: number, k: number): V3 => v(x, k * o.h, -0.95 + k * 0.85);
    m.part(
      o.skin,
      (t) => {
        for (const s of SIDES) pipe(t, [at(s * 0.3, 0), at(s * 0.26, 1)], 0.05, 6);
      },
      satin,
    );
    const n = Math.round(o.h / 0.36);
    for (let i = 1; i < n; i++)
      m.part('snow', (t) => pipe(t, [at(-0.29, i / n), at(0.29, i / n)], 0.035, 6), satin);
    m.at({ at: [0, o.h * 0.9 + 0.03, -0.16] }, () =>
      m.toy(
        {
          name: 'cat on the ladder',
          kind: 'once',
          secs: 2,
          sound: 'meow',
          says: ['She landed on it once. She isn’t coming down.', 'Up is good. Everybody knows up is good.'],
        },
        () => catSitting(m, 'ginger'),
      ),
    );
  },
});
/** What the testing room has thrown so far. */
export const tally = piece({
  id: 'in_i211_tally',
  name: 'What came up',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 1.7, 1, 3, 0.1) },
  build(o, m) {
    const w = o.w;
    m.part('walnut', (t) => soft(t, -w / 2 - 0.06, w / 2 + 0.06, -0.62, 0.62, -0.05, 0, 0.02), satin);
    m.part('slateboard', (t) => chip(t, 0, -0.56, -0.053, w, 1.12), flat);
    m.part(
      'chalk',
      (t) => {
        // One small heap for each number, and one that goes off the top.
        for (let i = 0; i < 6; i++) {
          const x = w * 0.4 - (i * w * 0.8) / 5;
          spots(t, i + 1, [x, -0.44, -0.056], v(1, 0, 0), v(0, 1, 0), [0, 0, -1], 0.2, 6);
          chip(t, x, -0.31, -0.056, 0.2, 0.015);
        }
        for (let k = 0; k < 8; k++) chip(t, -w * 0.4, -0.27 + k * 0.095, -0.056, 0.17, 0.06);
      },
      flat,
    );
  },
});

const pip = (wall: 'back' | 'left', along: number, up: number) =>
  ({ kind: 'window', wall, along, up, w: 0.95, h: 0.95, top: 'round', bars: 'none' }) as const;

const room: RoomRecipe = {
  v: 1,
  id: 'I211',
  name: 'Dice works',
  w: 11.8,
  d: 7.6,
  h: 3.7,
  floor: 'concrete',
  paint: { floor: 'oat', floor2: 'sand', one: 'blue', two: 'tomato' },
  says: [
    'I’m on the fours. Lovely steady work.',
    'Go back three squares? I’ve only just come in.',
    'We don’t blow on them. That’s an extra.',
    'Somebody rolled a seven once. He works in the kitchen now.',
    'If it lands on its corner, we all go home.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -3.9, w: 1.5, h: 2.3, c: 'navy' },
    // A five on one wall (the lower two aren't windows), a three on the next.
    pip('back', 1.55, 2.55),
    pip('back', -1.55, 2.55),
    pip('back', 0, 1.75),
    pip('left', 1.9, 2.45),
    pip('left', 0, 1.6),
    pip('left', -1.9, 0.75),
    { kind: 'window', wall: 'front', along: 0.4, w: 1.9, h: 1.5, up: 1 },
    { kind: 'window', wall: 'front', along: 3.8, w: 1.9, h: 1.5, up: 1 },
  ],
  pieces: [
    { p: 'in_i211_wallspot', wall: ['back', 1.55, 1.42] },
    { p: 'in_i211_wallspot', wall: ['back', -1.55, 1.42] },
    { p: 'in_i211_throwing', at: [0, 0, 0.05] },
    { p: 'in_i211_game', at: [-3.4, 0, -2.75], o: { n: 9, up: 4 } },
    { p: 'in_i211_testing', at: [3.95, 0, 2.2], deg: 0 },
    { p: 'in_i211_spotter', at: [-4.5, 0, 1.6], deg: 90, o: { w: 3.8 } },
    { p: 'in_i211_ladybird', at: [-3.3, 0, 2.7], deg: -60, o: { s: 1.1 } },
    { p: 'in_i211_fluffy', at: [-1.75, 0, 0.55], o: { drop: 0.35, s: 0.45, power: 2.4 } },
    { p: 'in_i211_fluffy', at: [3.7, 0, 1.3], o: { drop: 1.1, skin: 'coral', power: 1.2 } },
    { p: 'in_i211_fluffy', at: [-3.5, 0, 0.6], o: { drop: 0.9, skin: 'pool', power: 1.3 } },
    { p: 'in_i211_tally', wall: ['back', -3.9, 2.3], o: { w: 2 } },
    { p: 'in_i211_ladder', wall: ['left', -2.9], o: { h: 2.6 } },
    { p: 'in_doormat', at: [-3.9, 0, -3.45], o: { w: 1.3 } },
  ],
};
export default room;
