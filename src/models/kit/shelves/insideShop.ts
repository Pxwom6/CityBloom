import { count, pick, piece, size, skin, yes } from '../../../inside/furniture';
import type { RoomMaker } from '../../../inside/maker';
import { speck } from '../../../inside/shell';
import {
  ball,
  bend,
  board,
  box,
  cos,
  dome,
  drum,
  facing,
  heart,
  hoop,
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
} from '../../../inside/shapes';
import { good, GOODS_NAMES, rowOf } from './insideGoods';
import { cup, flatOutline, paintPicture, PICTURES, steam } from './insideHome';

/** Shops, cafés, arcades: what is in them beside their goods. */

const shiny = { gloss: 1 };
const flat = { crease: 0, casts: false };
const lit = { glow: 1, casts: false };

export const coffeeMachine = piece({
  id: 'in_coffee_machine',
  name: 'Coffee machine',
  shelf: 'shop',
  zero: 'middle',
  solid: 'none',
  params: { skin: skin('two'), w: size('Width', 0.9, 0.6, 1.4, 0.1) },
  build(o, m) {
    // (It stands on a counter: its zero is the counter's top. Its spouts face whoever works it.)
    const w = o.w;
    m.toy(
      {
        name: 'coffee machine',
        kind: 'once',
        secs: 4,
        sound: 'steam',
        says: [
          'Psssshhhh.',
          'One flat white. It isn’t flat and it isn’t white.',
          'It does that when it’s happy.',
        ],
      },
      () => {
        m.part(
          o.skin,
          (t) => {
            soft(t, -w / 2, w / 2, 0.28, 0.5, -0.24, 0.2, 0.04);
            soft(t, -w / 2, w / 2, 0, 0.07, -0.22, 0.24, 0.02);
            soft(t, -w / 2 + 0.03, w / 2 - 0.03, 0.05, 0.3, -0.22, -0.02, 0.02);
          },
          shiny,
        );
        m.part(
          'brass',
          (t) => {
            dome(t, 0, 0.5, 0, 0.15, 0.17, 14, 5);
            ball(t, 0, 0.69, 0, 0.028, 1, 7, 4);
            lathe(t, [p(0.16, 0.49), p(0.165, 0.51), p(0.15, 0.53)], 14);
            for (const s of [-1, 1])
              pipe(t, bend([s * 0.14, 0.52, 0], [s * 0.34, 0.6, 0], [s * 0.36, 0.36, 0.14], 5), 0.014, 5);
          },
          shiny,
        );
        m.part(
          'chrome',
          (t) => {
            for (const x of [-w * 0.24, w * 0.24]) {
              drum(t, x, 0.12, 0.2, 0.29, 0.05, 9, 0.008);
              pipe(t, [v(x, 0.22, 0.14), v(x, 0.21, 0.3)], 0.014, 5);
            }
          },
          shiny,
        );
        m.part(
          'snow',
          (t) => {
            board(t, round(12, 0.055, 0, 0.39), -0.245, 0.01);
            for (const s of [-1, 1]) board(t, round(10, 0.035, s * 0.2, 0.39), -0.245, 0.01);
          },
          shiny,
        );
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.39, 0], by: 1, every: 0.5 }, () =>
          m.part('tomato', (t) => box(t, -0.005, 0.005, 0.39, 0.435, -0.252, -0.246), flat),
        );
        m.at({ at: [-w * 0.24, 0.07, 0.13] }, () => cup(m, 0, 0, 0, 'one'));
        for (const x of [-0.16, 0.16]) steam(m, x, 0.56, 0, 3, 'snow', 1.3);
      },
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 4; i++)
          lathe(
            t,
            [p(0.03, 0.5), p(0.045, 0.56), p(0.035, 0.56), p(0, 0.51)],
            8,
            -w / 2 + 0.1 + i * 0.09 * (i % 2 ? 1 : 1),
            0.12,
          );
      },
      shiny,
    );
  },
});

export const menuBoard = piece({
  id: 'in_menu',
  name: 'Chalk menu',
  shelf: 'shop',
  zero: 'wall',
  params: {
    w: size('Width', 1.6, 0.6, 3, 0.1),
    h: size('Height', 0.9, 0.5, 1.6, 0.1),
    of: pick('Things on it', GOODS_NAMES, 'cups'),
  },
  build(o, m) {
    const { w, h } = o;
    m.part('wood', (t) => {
      const f = 0.05;
      soft(t, -w / 2 - f, w / 2 + f, -h / 2 - f, -h / 2, -0.05, 0, 0.012);
      soft(t, -w / 2 - f, w / 2 + f, h / 2, h / 2 + f, -0.05, 0, 0.012);
      for (const s of [-1, 1])
        soft(t, s * (w / 2 + f / 2) - f / 2, s * (w / 2 + f / 2) + f / 2, -h / 2, h / 2, -0.05, 0, 0.012);
    });
    m.part('ink', (t) => box(t, -w / 2, w / 2, -h / 2, h / 2, -0.015, 0, ['z+']), {
      crease: 0,
      casts: false,
      gloss: 0,
    });
    // No words: a drawing of each thing, a squiggle, and dots for what it costs.
    const n = Math.max(2, Math.round(h / 0.3));
    const kinds = ['two', 'three', 'one', 'chalk'];
    for (let i = 0; i < n; i++) {
      const y = h / 2 - ((i + 0.5) * h) / n;
      m.part(
        kinds[i % 4]!,
        (t) => {
          const x = w / 2 - 0.18;
          if (i % 3 === 0) {
            board(
              t,
              [p(x - 0.06, y - 0.06), p(x + 0.05, y - 0.06), p(x + 0.07, y + 0.05), p(x - 0.08, y + 0.05)],
              -0.02,
              0.003,
            );
          } else if (i % 3 === 1) board(t, heart(0.13, x, y), -0.02, 0.003);
          else board(t, star(5, 0.08, 0.035, x, y), -0.02, 0.003);
        },
        flat,
      );
      m.part(
        'chalk',
        (t) => {
          const a = w / 2 - 0.34;
          const l = w * (0.3 + 0.14 * speck(i, 3));
          for (let k = 0; k < 7; k++) {
            const x = a - (k * l) / 7;
            const s = k % 2 ? 0.014 : -0.014;
            board(
              t,
              [
                p(x - l / 7, y - s - 0.008),
                p(x, y + s - 0.008),
                p(x, y + s + 0.008),
                p(x - l / 7, y - s + 0.008),
              ],
              -0.018,
              0.002,
            );
          }
          for (let k = 0; k <= (i * 2) % 3; k++)
            board(t, round(6, 0.017, -w / 2 + 0.12 + k * 0.07, y), -0.018, 0.002);
        },
        flat,
      );
    }
  },
});

export const chiller = piece({
  id: 'in_chiller',
  name: 'Shop fridge',
  shelf: 'shop',
  zero: 'back',
  params: {
    w: size('Width', 1.8, 0.8, 4, 0.1),
    of: pick('Goods', GOODS_NAMES, 'milk'),
    and: pick('And', GOODS_NAMES, 'cheese'),
    skin: skin('one'),
    who: yes('Somebody in it', false),
  },
  build(o, m) {
    const { w } = o;
    const [h, d] = [1.85, 0.6];
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1])
          soft(t, s * (w / 2 - 0.03) - 0.03, s * (w / 2 - 0.03) + 0.03, 0, h, -d, 0, 0.015);
        soft(t, -w / 2, w / 2, h - 0.2, h, -d - 0.02, 0, 0.025);
        soft(t, -w / 2, w / 2, 0, 0.3, -d - 0.02, 0, 0.025);
      },
      { gloss: 0.8 },
    );
    m.part(
      'snow',
      (t) => {
        box(t, -w / 2 + 0.04, w / 2 - 0.04, 0.28, h - 0.18, -0.05, 0, ['z+']);
        for (const y of [0.3, 0.72, 1.14])
          box(t, -w / 2 + 0.05, w / 2 - 0.05, y, y + 0.025, -d + 0.04, -0.04, ['z+']);
      },
      { crease: 0, gloss: 0.8 },
    );
    m.part(
      'snow',
      (t) => box(t, -w / 2 + 0.08, w / 2 - 0.08, h - 0.215, h - 0.2, -d + 0.03, -d + 0.09, ['y+']),
      lit,
    );
    for (const [j, y] of [0.325, 0.745, 1.165].entries())
      m.at({ at: [0, y, -0.32] }, () => rowOf(m, j % 2 ? o.and : o.of, w - 0.12, j * 5, 0.29, 1.15));
    m.part(
      'trim',
      (t) => {
        const n = Math.round(w / 0.3);
        for (let i = 0; i < n; i++)
          board(t, round(8, 0.05, -w / 2 + ((i + 0.5) * w) / n, h - 0.1), -d - 0.026, 0.01);
      },
      flat,
    );
    m.lamp([0, 1.3, -d - 0.1], 'chrome', 0.55, 2.6);
    if (o.who)
      m.toy(
        {
          name: 'penguin',
          kind: 'once',
          secs: 2,
          sound: 'honk',
          says: ['He’s on his break.', 'He works here. Nobody hired him.'],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [w * 0.28, h, -0.3], by: 0.14, every: 0.4 }, () =>
            m.at({ at: [w * 0.28, h, -0.3] }, () => penguin(m)),
          ),
      );
    m.place([0, 0, -d - 0.5], 'shop', 'stand', 180);
  },
});

export function penguin(m: RoomMaker): void {
  m.part(
    'ink',
    (t) => {
      ball(t, 0, 0.17, 0, 0.14, 1.25, 11, 6);
      for (const s of [-1, 1]) ball(t, s * 0.14, 0.16, 0, 0.045, 2, 6, 4);
    },
    { gloss: 0.5 },
  );
  m.part('snow', (t) => ball(t, 0, 0.15, -0.045, 0.112, 1.2, 10, 6));
  m.part('marigold', (t) => {
    soft(t, -0.03, 0.03, 0.255, 0.28, -0.19, -0.12, 0.01);
    for (const s of [-1, 1]) ball(t, s * 0.055, 0.012, -0.06, 0.045, 0.4, 7, 4);
  });
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.045, 0.3, -0.11, 0.013, 1, 5, 3);
    },
    shiny,
  );
}

export const checkout = piece({
  id: 'in_checkout',
  name: 'Checkout',
  shelf: 'shop',
  zero: 'middle',
  params: { skin: skin('one'), of: pick('Goods', GOODS_NAMES, 'boxes'), n: count('Goods on it', 5, 2, 8) },
  build(o, m) {
    const l = 1.9;
    m.part(
      o.skin,
      (t) => {
        soft(t, -l / 2, l / 2, 0, 0.72, -0.3, 0.3, 0.03);
      },
      { gloss: 0.7 },
    );
    m.part('chrome', (t) => soft(t, -l / 2 - 0.02, l / 2 + 0.02, 0.7, 0.75, -0.33, 0.33, 0.012), shiny);
    m.part('rubber', (t) => box(t, -l / 2 + 0.05, l / 2 - 0.55, 0.75, 0.765, -0.24, 0.24, ['y-']), {
      crease: 0,
    });
    const run = l - 0.75;
    m.toy(
      {
        name: 'checkout',
        on: true,
        sound: 'beep',
        says: ['Beep.', 'Unexpected penguin in the bagging area.'],
      },
      () => {
        const kinds = [o.of, 'apples', 'milk', 'bread', 'tins', 'bottles'];
        for (let i = 0; i < o.n; i++)
          m.move({ k: 'ride', way: [run, 0, 0], every: 7, phase: i / o.n }, () =>
            m.at({ at: [-l / 2 + 0.12, 0.765, i % 2 ? 0.08 : -0.08] }, () =>
              good(m, kinds[i % kinds.length]!, i),
            ),
          );
        m.part(
          'neongreen',
          (t) => {
            pipe(t, [v(l / 2 - 0.1, 0.75, 0.2), v(l / 2 - 0.1, 1.35, 0.2)], 0.012, 5);
            ball(t, l / 2 - 0.1, 1.42, 0.2, 0.07, 1, 10, 6);
          },
          lit,
        );
      },
    );
    m.at({ at: [l / 2 - 0.35, 0.75, 0.05], deg: 180 }, () =>
      m.part(
        'ink',
        (t) => {
          soft(t, -0.12, 0.12, 0.12, 0.3, -0.02, 0.02, 0.01);
          box(t, -0.02, 0.02, 0, 0.14, -0.015, 0.015);
        },
        shiny,
      ),
    );
    m.place([l / 2 - 0.35, 0, 0.62], 'serve', 'serve', 0);
    m.place([l / 2 - 0.5, 0, -0.75], 'shop', 'stand', 180);
    m.place([-0.4, 0, -0.75], 'shop', 'stand', 180);
  },
});

export const trolley = piece({
  id: 'in_trolley',
  name: 'Trolley',
  shelf: 'shop',
  zero: 'middle',
  params: { skin: skin('two'), full: yes('Full', true) },
  build(o, m) {
    m.part(
      'chrome',
      (t) => {
        for (const y of [0.4, 0.58, 0.76]) {
          const k = (y - 0.4) * 0.25;
          pipe(
            t,
            [
              v(-0.22 - k, y, -0.34 - k),
              v(0.22 + k, y, -0.34 - k),
              v(0.22 + k, y, 0.3),
              v(-0.22 - k, y, 0.3),
              v(-0.22 - k, y, -0.34 - k),
            ],
            0.01,
            4,
          );
        }
        for (let i = 0; i < 5; i++)
          for (const s of [-1, 1])
            pipe(t, [v(s * 0.22, 0.4, -0.3 + i * 0.15), v(s * 0.31, 0.76, -0.33 + i * 0.155)], 0.007, 3);
        for (let i = 0; i < 4; i++)
          for (const z of [-0.34, 0.3])
            pipe(t, [v(-0.15 + i * 0.1, 0.4, z), v(-0.2 + i * 0.133, 0.76, z < 0 ? z - 0.09 : z)], 0.007, 3);
        for (const s of [-1, 1])
          pipe(t, [v(s * 0.2, 0.4, 0.28), v(s * 0.2, 0.12, 0.3), v(s * 0.2, 0.12, -0.36)], 0.014, 5);
      },
      shiny,
    );
    m.part(o.skin, (t) => pipe(t, [v(-0.32, 0.86, 0.42), v(0.32, 0.86, 0.42)], 0.024, 7), shiny);
    m.part('rubber', (t) => {
      for (const x of [-0.2, 0.2]) for (const z of [-0.34, 0.28]) ball(t, x, 0.05, z, 0.05, 1, 8, 5);
    });
    m.part('steel', (t) => box(t, -0.22, 0.22, 0.4, 0.41, -0.34, 0.3), { crease: 0 });
    if (o.full)
      for (let i = 0; i < 6; i++)
        m.at(
          {
            at: [i % 2 ? 0.1 : -0.1, 0.41 + Math.floor(i / 4) * 0.16, -0.22 + (i % 4 < 2 ? 0 : 0.26)],
            scale: 1.1,
          },
          () => good(m, ['boxes', 'milk', 'melons', 'bread', 'greens', 'ducks'][i]!, i),
        );
  },
});

export const rail = piece({
  id: 'in_rail',
  name: 'Clothes rail',
  shelf: 'shop',
  zero: 'middle',
  params: {
    w: size('Width', 1.6, 0.8, 3, 0.1),
    of: pick('Clothes', ['coats', 'dresses', 'shirts', 'suits'], 'coats'),
  },
  build(o, m) {
    const w = o.w;
    m.part(
      'brass',
      (t) => {
        pipe(t, [v(-w / 2, 0.04, 0), v(-w / 2, 1.42, 0), v(w / 2, 1.42, 0), v(w / 2, 0.04, 0)], 0.018, 6);
        for (const s of [-1, 1]) pipe(t, [v((s * w) / 2, 0.03, -0.26), v((s * w) / 2, 0.03, 0.26)], 0.018, 6);
      },
      shiny,
    );
    const n = Math.round(w / 0.16);
    const cs = ['one', 'two', 'three', 'plum', 'moss', 'navy', 'tomato'];
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + ((i + 0.5) * w) / n;
      const low = { coats: 0.55, dresses: 0.4, shirts: 0.8, suits: 0.6 }[o.of] ?? 0.6;
      const c = o.of === 'suits' ? ['navy', 'ink', 'steel'][i % 3]! : cs[(i * 3) % 7]!;
      m.at({ at: [x, 0, 0], deg: 90 + (speck(i, 2) - 0.5) * 14 }, () => {
        const wide = o.of === 'dresses' ? 0.24 : 0.17;
        m.part(
          c,
          (t) =>
            board(
              t,
              [
                p(-wide, low + speck(i, 5) * 0.08),
                p(wide, low + speck(i, 5) * 0.08),
                p(0.2, 1.24),
                p(0.05, 1.34),
                p(-0.05, 1.34),
                p(-0.2, 1.24),
              ],
              -0.045,
              0.09,
              0.02,
            ),
          { gloss: 0.1 },
        );
        m.part('chrome', (t) => pipe(t, [v(0, 1.33, 0), v(0, 1.42, 0)], 0.008, 3), { casts: false });
      });
    }
    m.place([0, 0, -0.7], 'shop', 'stand', 180);
  },
});

export const mannequin = piece({
  id: 'in_mannequin',
  name: 'Dummy',
  shelf: 'shop',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('two'), kind: pick('In', ['dress', 'coat', 'crown'], 'dress') },
  build(o, m) {
    m.part('wood', (t) => {
      lathe(t, [p(0, 0), p(0.2, 0), p(0.19, 0.03), p(0.03, 0.06), p(0.02, 0.6)], 12);
      ball(t, 0, 1.36, 0, 0.05, 1.1, 8, 5);
    });
    m.part(
      o.skin,
      (t) => {
        if (o.kind === 'dress' || o.kind === 'crown')
          lathe(
            t,
            [p(0.36, 0.42), p(0.3, 0.5), p(0.13, 0.88), p(0.17, 1.1), p(0.15, 1.24), p(0.05, 1.31)],
            14,
          );
        else
          lathe(
            t,
            [p(0.24, 0.5), p(0.22, 0.7), p(0.17, 0.92), p(0.2, 1.14), p(0.16, 1.25), p(0.05, 1.32)],
            14,
          );
      },
      { gloss: 0.3 },
    );
    m.part('trim', (t) => {
      lathe(t, [p(0.138, 0.86), p(0.145, 0.89), p(0.14, 0.92)], 14);
      if (o.kind !== 'coat') lathe(t, [p(0.368, 0.41), p(0.372, 0.44), p(0.35, 0.46)], 14);
    });
    if (o.kind === 'crown')
      m.part(
        'gold',
        (t) => {
          for (let k = 0; k < 6; k++) {
            const a = k * 1.047;
            pipe(
              t,
              [v(cos(a) * 0.07, 1.42, sin(a) * 0.07), v(cos(a) * 0.09, 1.52, sin(a) * 0.09)],
              [0.026, 0.004],
              4,
            );
          }
          lathe(t, [p(0.075, 1.4), p(0.082, 1.45), p(0.07, 1.45)], 12);
        },
        shiny,
      );
  },
});

export const booth = piece({
  id: 'in_booth',
  name: 'Café booth',
  shelf: 'seats',
  zero: 'back',
  params: {
    skin: skin('two'),
    laid: pick('Laid with', ['cups', 'burger', 'pizza', 'ice', 'noodles', 'none'], 'cups'),
    w: size('Width', 1.1, 0.9, 1.8, 0.1),
  },
  solid: 'own',
  build(o, m) {
    // Two benches and a table between them, its end to the wall.
    const D = o.w;
    for (const s of [-1, 1]) {
      const x = s * 0.72;
      m.part(
        o.skin,
        (t) => {
          soft(t, x - 0.24, x + 0.24, 0.12, 0.46, -D, -0.02, 0.05);
          soft(t, x + s * 0.2 - 0.07, x + s * 0.2 + 0.07, 0.3, 1.02, -D, -0.02, 0.05);
        },
        { gloss: 0.7 },
      );
      m.part(
        'trim',
        (t) => soft(t, x + s * 0.2 - 0.075, x + s * 0.2 + 0.075, 0.97, 1.04, -D - 0.005, -0.01, 0.02),
        { gloss: 0.7 },
      );
      m.part('ink', (t) => box(t, x - 0.2, x + 0.2, 0, 0.13, -D + 0.05, -0.05, ['y+', 'y-']));
      m.solid(x - 0.24, x + 0.28, -D, 0, 1);
      m.at({ at: [x - s * 0.02, 0.47, -D / 2] }, () => m.place([0, 0, 0], 'eat', 'sit', s > 0 ? 90 : -90));
    }
    m.part(
      'chrome',
      (t) => {
        soft(t, -0.36, 0.36, 0.68, 0.73, -D - 0.02, -0.02, 0.02);
        lathe(t, [p(0.2, 0), p(0.18, 0.03), p(0.04, 0.05), p(0.035, 0.68)], 10, 0, -D / 2);
      },
      shiny,
    );
    m.part('snow', (t) => box(t, -0.33, 0.33, 0.725, 0.735, -D + 0.01, -0.05, ['y-']), {
      crease: 0,
      gloss: 0.8,
    });
    m.solid(-0.36, 0.36, -D, 0, 0.73);
    if (o.laid !== 'none')
      for (const [x, z, i] of [
        [-0.19, -D * 0.62, 1],
        [0.19, -D * 0.4, 2],
      ] as const)
        m.at({ at: [x, 0.735, z] }, () => good(m, o.laid, i));
  },
});

// ---- the arcade

export const arcade = piece({
  id: 'in_arcade',
  name: 'Arcade machine',
  shelf: 'fun',
  zero: 'back',
  params: { skin: skin('one'), game: pick('Game', ['maze', 'space', 'race', 'bricks', 'pong'], 'space') },
  build(o, m) {
    const side: P2[] = [
      p(0, 0),
      p(-0.62, 0),
      p(-0.62, 0.72),
      p(-0.78, 0.82),
      p(-0.74, 0.92),
      p(-0.42, 1.0),
      p(-0.32, 1.42),
      p(-0.52, 1.5),
      p(-0.5, 1.75),
      p(0, 1.75),
    ];
    for (const s of [-1, 1])
      m.at({ at: [s * 0.33, 0, 0], deg: -90 }, () => {
        // (Its side, on edge: drawn as an outline and turned.)
        m.part(
          o.skin,
          (t) =>
            board(
              t,
              side.map(([x, y]) => p(x, y)),
              -0.03,
              0.06,
              0.012,
            ),
          { gloss: 0.6 },
        );
      });
    m.part('ink', (t) => {
      box(t, -0.31, 0.31, 0.02, 0.74, -0.56, -0.02, ['z+']);
      box(t, -0.31, 0.31, 0.74, 1.74, -0.3, -0.02, ['z+']);
    });
    const cs: Record<string, string> = {
      maze: 'neonyellow',
      space: 'neongreen',
      race: 'neonpink',
      bricks: 'marigold',
      pong: 'neonblue',
    };
    const c = cs[o.game] ?? 'neongreen';
    m.toy(
      {
        name: 'arcade machine',
        on: true,
        sound: 'arcade',
        says: ['High score: nine. Everybody’s is nine.', 'Pew. Pew pew.', 'Just one more go.'],
      },
      () => {
        m.part(`${o.skin}+`, (t) => box(t, -0.3, 0.3, 1.5, 1.72, -0.49, -0.3, ['z+']), {
          glow: 0.85,
          casts: false,
        });
        m.part(
          'snow',
          (t) => {
            for (let i = -1; i <= 1; i++) board(t, star(5, 0.065, 0.028, i * 0.17, 1.61), -0.496, 0.004);
          },
          { ...lit, crease: 0 },
        );
        // The screen leans back; its picture moves.
        m.at({ at: [0, 1.0, -0.42], lean: 14 }, () => {
          m.part('navy', (t) => box(t, -0.28, 0.28, 0.0, 0.43, -0.012, 0, ['z+']), {
            glow: 0.45,
            crease: 0,
            casts: false,
          });
          const px = (x: number, y: number, w: number, h: number, col: string) =>
            m.part(col, (t) => box(t, x - w / 2, x + w / 2, y - h / 2, y + h / 2, -0.02, -0.013, ['z+']), {
              ...lit,
              crease: 0,
            });
          if (o.game === 'space') {
            m.move({ k: 'bob', way: [0.1, -0.02, 0], every: 2.4 }, () => {
              for (let i = 0; i < 4; i++)
                for (let j = 0; j < 2; j++) {
                  px(-0.2 + i * 0.1, 0.36 - j * 0.075, 0.055, 0.03, j ? 'neonpink' : c);
                  px(-0.2 + i * 0.1, 0.342 - j * 0.075, 0.075, 0.012, j ? 'neonpink' : c);
                }
            });
            m.move({ k: 'bob', way: [0.3, 0, 0], every: 3.1 }, () => {
              px(-0.15, 0.05, 0.07, 0.022, 'neonblue');
              px(-0.15, 0.068, 0.02, 0.02, 'neonblue');
              m.move({ k: 'ride', way: [0, 0.32, 0], every: 0.7, phase: 0 }, () =>
                px(-0.15, 0.09, 0.009, 0.035, 'snow'),
              );
            });
          } else if (o.game === 'race') {
            px(0, 0.33, 0.56, 0.17, 'neonblue');
            m.part(
              'steel',
              (t) => board(t, [p(-0.26, 0.01), p(0.26, 0.01), p(0.05, 0.24), p(-0.05, 0.24)], -0.018, 0.003),
              { glow: 0.5, ...flat },
            );
            for (let i = 0; i < 3; i++)
              m.move({ k: 'ride', way: [0, -0.22, 0], every: 0.9, phase: i / 3 }, () =>
                px(0, 0.23, 0.012, 0.03, 'snow'),
              );
            m.move({ k: 'bob', way: [0.16, 0, 0], every: 2 }, () => {
              px(-0.08, 0.05, 0.09, 0.035, c);
              px(-0.08, 0.075, 0.055, 0.025, c);
            });
          } else if (o.game === 'maze') {
            for (const [x, y, w, h] of [
              [0, 0.41, 0.52, 0.012],
              [0, 0.02, 0.52, 0.012],
              [-0.14, 0.3, 0.15, 0.012],
              [0.14, 0.3, 0.15, 0.012],
              [0, 0.14, 0.24, 0.012],
              [-0.21, 0.17, 0.012, 0.12],
              [0.21, 0.17, 0.012, 0.12],
            ] as const)
              px(x, y, w, h, 'neonblue');
            for (let i = 0; i < 6; i++) px(-0.2 + i * 0.08, 0.22, 0.012, 0.012, 'snow');
            m.move({ k: 'bob', way: [0.4, 0, 0], every: 3 }, () =>
              m.part(c, (t) => board(t, round(10, 0.028, -0.2, 0.22), -0.022, 0.003), { ...lit, crease: 0 }),
            );
            m.move({ k: 'bob', way: [0.4, 0, 0], every: 3, phase: 0.08 }, () =>
              px(-0.2, 0.36, 0.045, 0.045, 'neonpink'),
            );
          } else if (o.game === 'bricks') {
            for (let i = 0; i < 6; i++)
              for (let j = 0; j < 3; j++)
                if ((i * 7 + j * 5) % 4)
                  px(-0.225 + i * 0.09, 0.38 - j * 0.045, 0.08, 0.034, ['neonpink', c, 'neongreen'][j]!);
            m.move({ k: 'bob', way: [0.34, 0, 0], every: 1.7 }, () => px(-0.17, 0.045, 0.11, 0.018, 'snow'));
            m.move({ k: 'bob', way: [0, 0.18, 0], every: 1.1 }, () =>
              m.move({ k: 'bob', way: [0.36, 0, 0], every: 1.7 }, () => px(-0.18, 0.07, 0.02, 0.02, 'snow')),
            );
          } else {
            for (let i = 0; i < 6; i++) px(0, 0.05 + i * 0.065, 0.008, 0.03, 'snow');
            for (const s of [-1, 1])
              m.move({ k: 'bob', way: [0, 0.22, 0], every: 1.5 + s * 0.2 }, () =>
                px(s * 0.24, 0.1, 0.016, 0.09, s > 0 ? c : 'neonpink'),
              );
            m.move({ k: 'bob', way: [0.42, 0, 0], every: 1.6 }, () =>
              m.move({ k: 'bob', way: [0, 0.2, 0], every: 1.1 }, () => px(-0.21, 0.11, 0.022, 0.022, 'snow')),
            );
          }
        });
        m.lamp([0, 1.2, -0.75], c, 0.5, 1.9);
      },
    );
    m.part(
      'ink',
      (t) => {
        facing(
          t,
          [v(-0.3, 0.8, -0.75), v(0.3, 0.8, -0.75), v(0.3, 0.98, -0.42), v(-0.3, 0.98, -0.42)],
          [0, 1, -0.5],
        );
      },
      { crease: 0, gloss: 0.6 },
    );
    m.part(
      'tomato',
      (t) => {
        pipe(t, [v(0.16, 0.87, -0.62), v(0.16, 0.99, -0.65)], 0.01, 4);
        ball(t, 0.16, 1.0, -0.65, 0.032, 1, 8, 5);
      },
      shiny,
    );
    m.part(
      'neonyellow',
      (t) => {
        for (const [x, z] of [
          [-0.06, -0.62],
          [-0.15, -0.6],
          [-0.1, -0.54],
        ] as const)
          ball(t, x, 0.86 + (z + 0.62) * 0.5, z, 0.024, 0.8, 7, 3);
      },
      { gloss: 1, glow: 0.4 },
    );
    m.part('brass', (t) => soft(t, -0.12, 0.12, 0.3, 0.55, -0.6, -0.55, 0.01), shiny);
    m.place([0, 0, -1.12], 'play', 'work', 180);
  },
});

export const claw = piece({
  id: 'in_claw',
  name: 'Claw machine',
  shelf: 'fun',
  zero: 'back',
  params: { skin: skin('two'), of: pick('Prizes', GOODS_NAMES, 'teddies') },
  build(o, m) {
    const [w, d] = [0.95, 0.85];
    m.part(
      o.skin,
      (t) => {
        soft(t, -w / 2, w / 2, 0, 0.68, -d, 0, 0.03);
        soft(t, -w / 2, w / 2, 1.58, 1.86, -d, 0, 0.03);
        for (const x of [-1, 1])
          for (const z of [-0.035, -d + 0.035])
            soft(
              t,
              x * (w / 2 - 0.035) - 0.03,
              x * (w / 2 - 0.035) + 0.03,
              0.6,
              1.62,
              z - 0.03,
              z + 0.03,
              0.01,
            );
      },
      { gloss: 0.8 },
    );
    m.part('snow', (t) => box(t, -w / 2 + 0.05, w / 2 - 0.05, 0.66, 0.69, -d + 0.05, -0.05), { crease: 0 });
    for (let i = 0; i < 9; i++)
      m.at(
        {
          at: [
            ((i % 3) - 1) * 0.25 + (speck(i, 1) - 0.5) * 0.07,
            0.68 + (i > 6 ? 0.12 : 0),
            -0.2 - Math.floor(i / 3) * 0.22,
          ],
          deg: speck(i, 3) * 300,
          lean: speck(i, 4) * 40 - 20,
          scale: 0.92,
        },
        () => good(m, o.of, i),
      );
    m.toy(
      {
        name: 'claw machine',
        kind: 'once',
        secs: 5.6,
        sound: 'claw',
        says: ['So close.', 'It had it. You saw it had it.', 'Somebody won, once. They still talk about it.'],
      },
      () => {
        m.move({ k: 'bob', way: [0.42, 0, 0], every: 5.6 }, () => {
          m.part('chrome', (t) => box(t, -0.26, -0.16, 1.5, 1.56, -d / 2 - 0.06, -d / 2 + 0.06), shiny);
          m.move({ k: 'bob', way: [0, -0.34, 0], every: 2.8 }, () =>
            m.part(
              'chrome',
              (t) => {
                pipe(t, [v(-0.21, 1.9, -d / 2), v(-0.21, 1.4, -d / 2)], 0.008, 4);
                dome(t, -0.21, 1.36, -d / 2, 0.055, 0.05, 9, 3);
                for (let k = 0; k < 3; k++) {
                  const a = k * 2.094;
                  pipe(
                    t,
                    bend(
                      [-0.21 + cos(a) * 0.04, 1.37, -d / 2 + sin(a) * 0.04],
                      [-0.21 + cos(a) * 0.13, 1.28, -d / 2 + sin(a) * 0.13],
                      [-0.21 + cos(a) * 0.03, 1.2, -d / 2 + sin(a) * 0.03],
                      4,
                    ),
                    0.011,
                    4,
                  );
                }
              },
              shiny,
            ),
          );
        });
        m.part(
          'neonyellow',
          (t) => {
            for (let i = 0; i < 7; i++)
              ball(t, -w / 2 + 0.1 + i * ((w - 0.2) / 6), 1.72, -d - 0.01, 0.032, 1, 7, 4);
          },
          lit,
        );
      },
    );
    m.part(
      'powder',
      (t) => {
        const z = -d + 0.02;
        facing(
          t,
          [
            v(-w / 2 + 0.05, 0.68, z),
            v(w / 2 - 0.05, 0.68, z),
            v(w / 2 - 0.05, 1.58, z),
            v(-w / 2 + 0.05, 1.58, z),
          ],
          [0, 0, -1],
        );
        for (const s of [-1, 1])
          facing(
            t,
            [
              v(s * (w / 2 - 0.02), 0.68, -0.05),
              v(s * (w / 2 - 0.02), 0.68, z),
              v(s * (w / 2 - 0.02), 1.58, z),
              v(s * (w / 2 - 0.02), 1.58, -0.05),
            ],
            [s, 0, 0],
          );
      },
      { clear: true, gloss: 1, crease: 0 },
    );
    m.part(
      'ink',
      (t) => {
        box(t, 0.12, 0.36, 0.2, 0.44, -d - 0.006, -d + 0.02);
        soft(t, -0.36, -0.02, 0.55, 0.62, -d - 0.12, -d + 0.02, 0.015);
      },
      { gloss: 0.6 },
    );
    m.part(
      'tomato',
      (t) => {
        pipe(t, [v(-0.12, 0.6, -d - 0.05), v(-0.12, 0.72, -d - 0.07)], 0.01, 4);
        ball(t, -0.12, 0.73, -d - 0.07, 0.032, 1, 8, 5);
        ball(t, -0.27, 0.62, -d - 0.05, 0.035, 0.6, 8, 4);
      },
      shiny,
    );
    m.lamp([0, 1.5, -d - 0.1], 'bulb', 0.6, 2.2);
    m.place([0, 0, -d - 0.45], 'play', 'work', 180);
  },
});

export const danceFloor = piece({
  id: 'in_dance_floor',
  name: 'Dance floor',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: {
    n: count('Tiles across', 5, 3, 9),
    m: count('Tiles deep', 4, 2, 8),
    t: size('Tile', 0.62, 0.4, 1, 0.02),
  },
  build(o, m) {
    const s = o.t;
    const [w, d] = [o.n * s, o.m * s];
    m.part(
      'chrome',
      (t) => soft(t, -w / 2 - 0.05, w / 2 + 0.05, 0, 0.04, -d / 2 - 0.05, d / 2 + 0.05, 0.015),
      { gloss: 1, casts: false },
    );
    const cs = ['neonpink', 'neonblue', 'neonyellow', 'neongreen'];
    m.toy(
      {
        name: 'dance floor',
        on: true,
        sound: 'disco',
        says: ['Nobody is watching. Everybody is watching. Dance.'],
      },
      () => {
        // Every tile breathes in its own time.
        for (let i = 0; i < o.n; i++)
          for (let j = 0; j < o.m; j++) {
            const [x, z] = [(i + 0.5) * s - w / 2, (j + 0.5) * s - d / 2];
            const c = cs[(i + j * 2) % 4]!;
            m.part(
              `${c}--`,
              (t) =>
                box(t, x - s / 2 + 0.02, x + s / 2 - 0.02, 0.03, 0.044, z - s / 2 + 0.02, z + s / 2 - 0.02, [
                  'y-',
                ]),
              { ...flat, gloss: 0.9 },
            );
            m.move({ k: 'swing', axis: [1, 0, 0], at: [x, 0.04, z], by: 0.00001, every: 1 }, () =>
              m.move(
                { k: 'flicker', at: [x, 0.0455, z], by: 0, rate: 0.35 + speck(i, j) * 0.3, rise: 0.004 },
                () =>
                  m.part(
                    c,
                    (t) =>
                      box(
                        t,
                        x - s / 2 + 0.03,
                        x + s / 2 - 0.03,
                        0.045,
                        0.047,
                        z - s / 2 + 0.03,
                        z + s / 2 - 0.03,
                        ['y-', 'x-', 'x+', 'z-', 'z+'],
                      ),
                    { ...flat, glow: 1 },
                  ),
              ),
            );
          }
        m.lamp([-w / 4, 0.6, 0], 'neonpink', 0.8, 3.2);
        m.lamp([w / 4, 0.6, 0], 'neonblue', 0.8, 3.2);
      },
    );
    for (const [x, z] of [
      [-w / 4, -d / 6],
      [w / 4, d / 6],
      [0, d / 3.4],
    ] as const)
      m.place([x, 0.045, z], 'play', 'dance', x * 50);
  },
});

export const jukebox = piece({
  id: 'in_jukebox',
  name: 'Jukebox',
  shelf: 'fun',
  zero: 'back',
  params: { skin: skin('two'), s: size('How big', 1, 0.8, 2.6, 0.1) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      const arch = (r: number, y: number, low = 0): P2[] => {
        const q: P2[] = [
          [-r, low],
          [r, low],
          [r, y],
        ];
        for (let i = 1; i < 10; i++) q.push([cos((i / 10) * Math.PI) * r, y + sin((i / 10) * Math.PI) * r]);
        q.push([-r, y]);
        return q;
      };
      m.part('wood', (t) => board(t, arch(0.45, 1.0), -0.42, 0.42, 0.03), { gloss: 0.7 });
      m.toy(
        {
          name: 'jukebox',
          on: true,
          sound: 'jukebox',
          says: ['Side B. Always side B.', 'It only knows the one song, but it is a good one.'],
        },
        () => {
          const tubes = ['neonpink', 'neonyellow', 'neonblue'];
          tubes.forEach((c, i) =>
            m.part(
              c,
              (t) => {
                const r = 0.4 - i * 0.055;
                const way: V3[] = [v(r, 0.1, -0.45), v(r, 1.0, -0.45)];
                for (let k = 1; k < 10; k++)
                  way.push(v(cos((k / 10) * Math.PI) * r, 1.0 + sin((k / 10) * Math.PI) * r, -0.45));
                way.push(v(-r, 1.0, -0.45), v(-r, 0.1, -0.45));
                pipe(t, way, 0.022, 6);
              },
              lit,
            ),
          );
          m.part('butter', (t) => board(t, arch(0.24, 1.0, 0.72), -0.43, 0.01), { glow: 0.7, ...flat });
          m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0.98, -0.44], rate: 0.5 }, () => {
            m.part('ink', (t) => board(t, round(18, 0.17, 0, 0.98), -0.452, 0.012), shiny);
            m.part(
              'two',
              (t) => {
                board(t, round(10, 0.06, 0.0, 0.98), -0.456, 0.004);
              },
              flat,
            );
            m.part(
              'snow',
              (t) => {
                board(t, round(6, 0.012, 0.03, 0.98), -0.46, 0.004);
              },
              flat,
            );
          });
          m.lamp([0, 1.0, -0.8], 'neonpink', 0.9, 3);
          // Notes float out of it.
          for (let i = 0; i < 3; i++)
            m.move(
              { k: 'flicker', at: [-0.3 + i * 0.3, 1.5, -0.4], by: 0, rate: 0.35 + i * 0.05, rise: 0.6 },
              () =>
                m.part(
                  tubes[i]!,
                  (t) => {
                    const x = -0.3 + i * 0.3;
                    ball(t, x, 1.5, -0.4, 0.04, 0.8, 7, 4);
                    box(t, x - 0.045, x - 0.03, 1.5, 1.64, -0.408, -0.392);
                    box(t, x - 0.1, x - 0.03, 1.61, 1.64, -0.408, -0.392);
                  },
                  { glow: 0.8, casts: false },
                ),
            );
        },
      );
      m.part(
        'chrome',
        (t) => {
          for (let i = 0; i < 5; i++) box(t, -0.22, 0.22, 0.16 + i * 0.08, 0.2 + i * 0.08, -0.44, -0.41);
          soft(t, -0.26, 0.26, 0.6, 0.68, -0.52, -0.41, 0.02);
        },
        shiny,
      );
      m.part(
        'snow',
        (t) => {
          for (let i = 0; i < 6; i++) box(t, -0.21 + i * 0.075, -0.155 + i * 0.075, 0.68, 0.69, -0.5, -0.45);
        },
        flat,
      );
    });
  },
});

export const pinball = piece({
  id: 'in_pinball',
  name: 'Pinball table',
  shelf: 'fun',
  zero: 'back',
  params: { skin: skin('three') },
  build(o, m) {
    m.part(
      'chrome',
      (t) => {
        for (const x of [-0.26, 0.26])
          for (const [z, h] of [
            [-0.12, 0.8],
            [-1.1, 0.66],
          ] as const)
            pipe(t, [v(x, 0, z), v(x, h, z)], 0.02, 6);
      },
      shiny,
    );
    m.at({ at: [0, 0.72, -0.62], lean: -7 }, () => {
      m.part(
        o.skin,
        (t) => {
          soft(t, -0.32, -0.27, -0.08, 0.16, -0.55, 0.55, 0.012);
          soft(t, 0.27, 0.32, -0.08, 0.16, -0.55, 0.55, 0.012);
          soft(t, -0.32, 0.32, -0.08, 0.12, -0.57, -0.52, 0.012);
          box(t, -0.3, 0.3, -0.07, 0, -0.55, 0.55);
        },
        { gloss: 0.8 },
      );
      m.toy(
        {
          name: 'pinball',
          kind: 'once',
          secs: 4,
          sound: 'pinball',
          says: ['TILT.', 'Ding ding ding ding. Oh.'],
        },
        () => {
          m.part('navy', (t) => box(t, -0.28, 0.28, 0, 0.01, -0.53, 0.53, ['y-']), { crease: 0, gloss: 0.8 });
          for (const [x, z, c] of [
            [-0.12, 0.25, 'neonpink'],
            [0.12, 0.3, 'neonyellow'],
            [0, 0.08, 'neongreen'],
          ] as const) {
            m.part('snow', (t) => drum(t, x, z, 0.01, 0.05, 0.05, 10, 0.006));
            m.part(c, (t) => drum(t, x, z, 0.05, 0.08, 0.06, 10, 0.01), lit);
          }
          m.part('tomato', (t) => {
            for (const s of [-1, 1])
              pipe(t, [v(s * 0.17, 0.03, -0.36), v(s * 0.04, 0.03, -0.42)], [0.022, 0.012], 5);
          });
          m.move({ k: 'bob', way: [0.3, 0, 0], every: 0.9 }, () =>
            m.move({ k: 'bob', way: [0, 0, 0.6], every: 1.37 }, () =>
              m.part('chrome', (t) => ball(t, -0.15, 0.035, -0.3, 0.025, 1, 8, 5), shiny),
            ),
          );
        },
      );
    });
    m.part(o.skin, (t) => soft(t, -0.32, 0.32, 0.85, 1.5, -0.16, -0.02, 0.02), { gloss: 0.8 });
    m.at({ at: [0, 1.19, -0.165] }, () => paintPicture(m, 'rocket', 0.54, 0.5, 0));
    m.lamp([0, 1.2, -0.5], 'neonyellow', 0.4, 1.8);
    m.place([0, 0, -1.55], 'play', 'work', 180);
  },
});

/** A shape in light on the wall: shops here have no letters. */
export const neon = piece({
  id: 'in_neon',
  name: 'Neon sign',
  shelf: 'lights',
  zero: 'wall',
  params: {
    of: pick('Shape', ['star', 'heart', 'cup', 'arrow', 'note', 'fish', 'ring', 'bolt'], 'star'),
    s: size('Size', 0.9, 0.3, 2.6, 0.1),
    c: pick('Colour', ['neonpink', 'neonblue', 'neonyellow', 'neongreen'], 'neonpink'),
    c2: pick('Second', ['neonpink', 'neonblue', 'neonyellow', 'neongreen'], 'neonyellow'),
  },
  build(o, m) {
    const s = o.s;
    const tube = (c: string, q: readonly P2[], shut = true) =>
      m.part(
        c,
        (t) =>
          pipe(
            t,
            [...q, ...(shut ? [q[0]!] : [])].map(([x, y]) => v(x, y, -0.07)),
            0.018 + s * 0.008,
            6,
          ),
        lit,
      );
    m.toy({ name: 'neon sign', on: true, sound: 'buzz', says: ['Bzzt.'] }, () => {
      if (o.of === 'star') {
        tube(o.c, star(5, s * 0.5, s * 0.21));
        tube(o.c2, star(5, s * 0.33, s * 0.14));
      } else if (o.of === 'heart') {
        tube(o.c, heart(s));
        tube(o.c2, heart(s * 0.66));
      } else if (o.of === 'ring') {
        tube(o.c, round(20, s * 0.5));
        tube(o.c2, round(18, s * 0.36));
      } else if (o.of === 'cup') {
        tube(o.c, [
          p(-s * 0.3, -s * 0.3),
          p(s * 0.22, -s * 0.3),
          p(s * 0.32, s * 0.15),
          p(-s * 0.4, s * 0.15),
        ]);
        tube(
          o.c,
          [p(s * 0.3, s * 0.08), p(s * 0.5, s * 0.05), p(s * 0.45, -s * 0.15), p(s * 0.26, -s * 0.15)],
          false,
        );
        for (const x of [-0.2, 0, 0.18])
          tube(
            o.c2,
            [
              p(x * s, s * 0.24),
              p((x + 0.05) * s, s * 0.33),
              p((x - 0.03) * s, s * 0.42),
              p((x + 0.03) * s, s * 0.52),
            ],
            false,
          );
      } else if (o.of === 'arrow') {
        tube(o.c, [
          p(-s * 0.5, s * 0.12),
          p(s * 0.1, s * 0.12),
          p(s * 0.1, s * 0.3),
          p(s * 0.5, 0),
          p(s * 0.1, -s * 0.3),
          p(s * 0.1, -s * 0.12),
          p(-s * 0.5, -s * 0.12),
        ]);
      } else if (o.of === 'note') {
        tube(o.c, round(12, s * 0.14, s * 0.2, -s * 0.32, 0.8));
        tube(o.c, round(12, s * 0.14, -s * 0.25, -s * 0.22, 0.8));
        tube(
          o.c2,
          [p(s * 0.07, -s * 0.3), p(s * 0.07, s * 0.4), p(-s * 0.38, s * 0.5), p(-s * 0.38, -s * 0.2)],
          false,
        );
      } else if (o.of === 'fish') {
        tube(
          o.c,
          [...Array(11)].map((_, i) =>
            p(cos(0.5 + (i / 10) * 5.28) * s * 0.36, sin(0.5 + (i / 10) * 5.28) * s * 0.22),
          ),
        );
        tube(
          o.c2,
          [p(s * 0.3, 0.1 * s), p(s * 0.55, s * 0.2), p(s * 0.55, -s * 0.2), p(s * 0.3, -s * 0.1)],
          false,
        );
      } else
        tube(o.c2, [
          p(s * 0.1, s * 0.5),
          p(-s * 0.28, -s * 0.05),
          p(-s * 0.02, -s * 0.05),
          p(-s * 0.12, -s * 0.5),
          p(s * 0.28, s * 0.1),
          p(s * 0.02, s * 0.1),
        ]);
      m.lamp([0, 0, -0.4], o.c, 0.6 * s, 2.6);
    });
  },
});

export const stage = piece({
  id: 'in_stage',
  name: 'Stage',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: {
    w: size('Width', 3, 1.4, 9, 0.2),
    d: size('Depth', 1.4, 0.8, 4, 0.1),
    skin: skin('wood'),
    curtain: yes('Curtains', true),
    c: skin('two', 'Curtain'),
    h: size('Height', 2.4, 1.6, 5, 0.1),
  },
  build(o, m) {
    const { w, d } = o;
    m.part(
      o.skin,
      (t) => {
        soft(t, -w / 2, w / 2, 0, 0.24, -d, 0, 0.02);
      },
      { gloss: 0.5 },
    );
    m.part(
      `${o.skin}+`,
      (t) => {
        const n = Math.round(w / 0.3);
        for (let i = 0; i < n; i += 2)
          box(t, -w / 2 + (i * w) / n, -w / 2 + ((i + 1) * w) / n, 0.24, 0.243, -d + 0.02, -0.02, ['y-']);
      },
      flat,
    );
    m.part(o.skin, (t) => soft(t, w / 2 - 0.9, w / 2 - 0.3, 0, 0.12, -d - 0.28, -d, 0.015));
    m.step(-w / 2, w / 2, -d, 0, 0.24);
    m.step(w / 2 - 0.9, w / 2 - 0.3, -d - 0.28, -d, 0.12);
    m.part(
      'bulb',
      (t) => {
        const n = Math.round(w / 0.4);
        for (let i = 0; i < n; i++)
          dome(t, -w / 2 + ((i + 0.5) * w) / n, 0.13, -d - 0.005, 0.035, 0.035, 7, 3);
      },
      { glow: 0.8, casts: false },
    );
    if (o.curtain) {
      m.toy({ name: 'curtains', on: true, sound: 'swish', says: ['Ta-da.'] }, () => {
        for (const s of [-1, 1])
          m.move({ k: 'open', way: [s * w * 0.0, 0, 0] }, () =>
            m.part(
              o.c,
              (t) => {
                const n = 6;
                const [a, b] = [s * w * 0.5, s * w * 0.26];
                for (let i = 0; i < n; i++) {
                  const [x0, x1] = [a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n];
                  const [z0, z1] = [i % 2 ? -0.16 : -0.05, i % 2 ? -0.05 : -0.16];
                  facing(t, [v(x0, 0.25, z0), v(x1, 0.25, z1), v(x1, o.h, z1), v(x0, o.h, z0)], [0, 0, -1]);
                }
              },
              { crease: 85 },
            ),
          );
      });
      m.part(`${o.c}-`, (t) => {
        const n = Math.round(w / 0.4);
        for (let i = 0; i < n; i++) {
          const [x0, x1] = [-w / 2 + (i * w) / n, -w / 2 + ((i + 1) * w) / n];
          const q: P2[] = [p(x0, o.h + 0.06), p(x1, o.h + 0.06), p(x1, o.h - 0.1)];
          q.push(
            p((x0 * 1 + x1 * 3) / 4, o.h - 0.24),
            p((x0 + x1) / 2, o.h - 0.28),
            p((x0 * 3 + x1) / 4, o.h - 0.24),
            p(x0, o.h - 0.1),
          );
          board(t, q, -0.24, 0.04, 0.01);
        }
      });
      m.part(
        'gold',
        (t) => soft(t, -w / 2 - 0.05, w / 2 + 0.05, o.h + 0.04, o.h + 0.12, -0.26, 0, 0.02),
        shiny,
      );
    }
    m.place([0, 0.24, -d / 2], 'work', 'stand', 0);
  },
});

export const wallScreen = piece({
  id: 'in_screen',
  name: 'Big screen',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 1.4, 0.5, 6, 0.1),
    h: size('Height', 0.8, 0.3, 3, 0.1),
    of: pick('Showing', [...PICTURES, 'chart', 'map'] as const, 'boat'),
    stand: yes('On legs', false),
  },
  build(o, m) {
    const { w, h } = o;
    m.part(
      'ink',
      (t) => soft(t, -w / 2 - 0.05, w / 2 + 0.05, -h / 2 - 0.05, h / 2 + 0.05, -0.07, 0, 0.02),
      shiny,
    );
    m.toy(
      {
        name: 'screen',
        on: true,
        sound: 'click',
        says: ['There’s nothing on.', 'It’s the one with the boat again.'],
      },
      () => {
        m.part('screen', (t) => box(t, -w / 2, w / 2, -h / 2, h / 2, -0.075, -0.07, ['z+']), {
          glow: 0.5,
          ...flat,
        });
        m.lamp([0, 0, -0.5], 'screen', 0.5, 2.2 + w * 0.4);
      },
    );
    if (o.of === 'chart')
      m.part(
        'two',
        (t) => {
          for (let i = 0; i < 6; i++)
            box(
              t,
              w / 2 - ((i + 0.8) * w) / 6,
              w / 2 - ((i + 0.3) * w) / 6,
              -h * 0.4,
              -h * 0.4 + h * (0.12 + i * 0.13),
              -0.08,
              -0.075,
              ['z+'],
            );
        },
        { glow: 0.6, ...flat },
      );
    else if (o.of === 'map') {
      m.part(
        'leaf',
        (t) => {
          board(t, round(9, h * 0.22, -w * 0.2, h * 0.1), -0.08, 0.004);
          board(t, round(7, h * 0.3, w * 0.18, -h * 0.08, 0.7), -0.08, 0.004);
        },
        { glow: 0.5, ...flat },
      );
      m.part('tomato', (t) => board(t, star(5, h * 0.06, h * 0.025, w * 0.12, 0), -0.084, 0.003), lit);
    } else paintPicture(m, o.of, w, h, -0.077);
  },
});

export const giantRecord = piece({
  id: 'in_record',
  name: 'Giant record',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    r: size('Size', 1.4, 0.6, 3.4, 0.1),
    skin: skin('two', 'Label'),
    arm: yes('Needle', true),
    ride: yes('Can be stood on', true),
  },
  build(o, m) {
    const r = o.r;
    m.part('wood', (t) => soft(t, -r - 0.3, r + 0.55, 0, 0.14, -r - 0.15, r + 0.15, 0.05), { gloss: 0.6 });
    m.toy(
      {
        name: 'record',
        on: true,
        sound: 'scratch',
        says: ['Wicka-wicka.', 'Hold on to something.', '45 turns a minute. Don’t be sick.'],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.14 }, () => {
          m.part('ink', (t) => drum(t, 0, 0, 0.15, 0.19, r, 36, 0.01), { gloss: 1 });
          m.part(
            'steel--',
            (t) => {
              for (const k of [0.9, 0.76, 0.62]) lathe(t, [p(r * k, 0.191), p(r * (k - 0.02), 0.191)], 36);
            },
            { ...flat, gloss: 1 },
          );
          m.part(o.skin, (t) => drum(t, 0, 0, 0.19, 0.195, r * 0.36, 22, 0.002), flat);
          m.part(
            'three',
            (t) => {
              const q = star(5, r * 0.2, r * 0.09);
              for (let i = 0; i < 10; i++) {
                const [a, b] = [q[i]!, q[(i + 1) % 10]!];
                facing(t, [v(0, 0.198, 0), v(a[0], 0.198, a[1]), v(b[0], 0.198, b[1])], [0, 1, 0]);
              }
            },
            flat,
          );
        });
        if (o.arm)
          m.move({ k: 'swing', axis: [0, 1, 0], at: [r + 0.3, 0, r * 0.7], by: 0.03, every: 3 }, () => {
            m.part(
              'chrome',
              (t) => {
                drum(t, r + 0.3, r * 0.7, 0.14, 0.42, 0.11, 12, 0.02);
                pipe(
                  t,
                  [v(r + 0.3, 0.4, r * 0.7), v(r + 0.1, 0.42, -r * 0.1), v(r * 0.62, 0.32, -r * 0.3)],
                  0.035,
                  7,
                );
              },
              shiny,
            );
            m.part(
              o.skin,
              (t) =>
                soft(t, r * 0.62 - 0.1, r * 0.62 + 0.08, 0.2, 0.32, -r * 0.3 - 0.14, -r * 0.3 + 0.08, 0.03),
              shiny,
            );
          });
      },
    );
    m.part('gold', (t) => ball(t, 0, 0.21, 0, 0.05, 1, 9, 5), shiny);
    m.step(-r - 0.3, r + 0.55, -r - 0.15, r + 0.15, 0.17);
    if (o.arm) m.solidRound(r + 0.3, r * 0.7, 0.14, 0.6);
    if (o.ride) m.place([-r * 0.5, 0.19, -r * 0.2], 'play', 'dance', 30);
  },
});

export const mirrorBall = piece({
  id: 'in_mirror_ball',
  name: 'Mirror ball',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { r: size('Size', 0.32, 0.15, 0.9, 0.05), drop: size('How far down', 0.8, 0.3, 2.4, 0.1) },
  build(o, m) {
    const y = -o.drop;
    m.part('ink', (t) => pipe(t, [v(0, 0, 0), v(0, y + o.r, 0)], 0.008, 4), { casts: false });
    m.toy({ name: 'mirror ball', on: true, sound: 'disco', dusk: false }, () => {
      m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.12 }, () => {
        m.part('chrome', (t) => ball(t, 0, y, 0, o.r, 1, 14, 9), { gloss: 1, crease: 0 });
        m.part(
          'snow',
          (t) => {
            for (let i = 0; i < 16; i++) {
              const [a, b] = [speck(i, 1) * 6.28, (speck(i, 2) - 0.5) * 2.4];
              const k = o.r * 1.0;
              ball(t, cos(a) * cos(b) * k, y + sin(b) * k, sin(a) * cos(b) * k, o.r * 0.09, 1, 5, 3);
            }
          },
          lit,
        );
      });
      m.lamp([0, y, 0], 'neonblue', 0.7, 5);
    });
  },
});

export const parasol = piece({
  id: 'in_parasol',
  name: 'Parasol',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('two'), h: size('Height', 2, 1.4, 3, 0.1), r: size('Size', 0.9, 0.5, 1.8, 0.1) },
  build(o, m) {
    m.part('wood', (t) => {
      pipe(t, [v(0, 0, 0), v(0, o.h, 0)], 0.022, 6);
      drum(t, 0, 0, 0, 0.06, 0.2, 12, 0.02);
    });
    for (let k = 0; k < 2; k++)
      m.part(
        k ? 'trim' : o.skin,
        (t) => {
          for (let i = k; i < 10; i += 2) {
            const [a, b] = [(i * Math.PI) / 5, ((i + 1) * Math.PI) / 5];
            const lo = (x: number): V3 => v(cos(x) * o.r, o.h - 0.32, sin(x) * o.r);
            facing(t, [v(0, o.h, 0), lo(a), lo(b)], [0, 1, 0]);
            facing(t, [v(0, o.h - 0.01, 0), lo(a), lo(b)], [0, -1, 0]);
          }
        },
        { crease: 0 },
      );
    m.part(o.skin, (t) => {
      ball(t, 0, o.h + 0.03, 0, 0.04, 1, 7, 4);
      hoop(t, 0, o.h - 0.33, 0, o.r, 0.012, 20, 4);
    });
  },
});

/** A piano, grand or upright, that plays by itself when it is tapped: the keys go down one after another. */
export const piano = piece({
  id: 'in_piano',
  name: 'Piano',
  shelf: 'fun',
  zero: 'middle',
  params: {
    kind: pick('Kind', ['grand', 'upright'], 'grand'),
    skin: skin('ink'),
    s: size('How big', 1, 0.6, 2.5, 0.1),
    stool: yes('Stool', true),
  },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      const grand = o.kind === 'grand';
      const w = 0.62;
      const front = grand ? -0.55 : -0.28;
      m.toy(
        {
          name: 'piano',
          kind: 'once',
          secs: 5,
          sound: 'piano',
          says: [
            'It knows one tune, and it is very proud of it.',
            'Somebody has left a biscuit on middle C.',
          ],
        },
        () => {
          if (grand) {
            // The body: straight on one side, a wave down the other.
            const side: P2[] = [
              p(-w, front),
              p(w, front),
              p(w, 0.1),
              p(0.42, 0.42),
              p(0.2, 0.95),
              p(-0.25, 1.15),
              p(-w, 0.95),
            ];
            m.part(
              o.skin,
              (t) => {
                wallOf(t, side, 0.52, 0.76);
                for (const [x, z] of [
                  [-0.5, -0.4],
                  [0.5, -0.4],
                  [-0.2, 0.9],
                ] as const)
                  pipe(t, [v(x, 0.53, z), v(x, 0.03, z)], [0.05, 0.03], 7);
              },
              { gloss: 1 },
            );
            m.part('brass', (t) => flatOutline(t, side, 0.72), { gloss: 0.9 });
            m.part(
              'ink',
              (t) => {
                for (let i = 0; i < 9; i++)
                  box(t, -0.5 + i * 0.11, -0.49 + i * 0.11, 0.722, 0.73, -0.1, 0.75 - i * 0.05);
              },
              { crease: 0 },
            );
            m.at({ at: [-w, 0.77, 0.3], tip: 38 }, () =>
              m.part(
                o.skin,
                (t) =>
                  lid(
                    t,
                    side.map(([x, z]) => p(x + w, z - 0.3)),
                    0.025,
                  ),
                { gloss: 1, crease: 30 },
              ),
            );
            m.part('brass', (t) => pipe(t, [v(0.45, 0.76, 0.15), v(0.4, 1.5, 0.15)], 0.012, 5), {
              gloss: 0.8,
            });
          } else {
            m.part(
              o.skin,
              (t) => {
                soft(t, -w - 0.05, w + 0.05, 0, 1.12, -0.02, 0.3, 0.02);
                soft(t, -w - 0.05, w + 0.05, 0.52, 0.68, front - 0.05, 0, 0.02);
                for (const s of [-1, 1])
                  soft(t, s * w - 0.05, s * w + 0.05, 0, 0.54, front, front + 0.1, 0.02);
                soft(t, -w - 0.08, w + 0.08, 1.12, 1.16, -0.05, 0.32, 0.012);
              },
              { gloss: 0.8 },
            );
            m.part('one', (t) => soft(t, -0.4, 0.4, 0.78, 1.02, -0.035, 0, 0.01));
          }
          // The keys: whites that dip in turn, blacks that stay.
          const y = grand ? 0.765 : 0.685;
          const z0 = grand ? front - 0.02 : front - 0.03;
          for (let i = 0; i < 14; i++) {
            const x = -w + 0.06 + ((i + 0.5) * (2 * w - 0.12)) / 14;
            m.move({ k: 'bob', way: [0, -0.02, 0], every: 0.62, phase: ((i * 5) % 14) / 14 }, () =>
              m.part('milk', (t) => soft(t, x - 0.037, x + 0.037, y - 0.03, y, z0, z0 + 0.2, 0.005), {
                gloss: 0.9,
              }),
            );
          }
          m.part(
            'ink',
            (t) => {
              for (let i = 0; i < 13; i++)
                if (![2, 6, 9].includes(i)) {
                  const x = -w + 0.06 + ((i + 1) * (2 * w - 0.12)) / 14;
                  soft(t, x - 0.02, x + 0.02, y, y + 0.022, z0 + 0.08, z0 + 0.2, 0.004);
                }
            },
            { gloss: 0.8 },
          );
          m.part('snow', (t) => soft(t, -0.2, 0.2, y + 0.06, y + 0.32, z0 + 0.24, z0 + 0.255, 0.003), flat);
        },
      );
      if (o.stool) {
        m.part('two', (t) => soft(t, -0.24, 0.24, 0.4, 0.48, front - 0.55, front - 0.27, 0.03));
        m.part(
          o.skin,
          (t) => {
            for (const s of [-1, 1])
              box(t, s * 0.18 - 0.03, s * 0.18 + 0.03, 0, 0.4, front - 0.5, front - 0.32);
          },
          { gloss: 0.8 },
        );
      }
      m.place([0, o.stool ? 0.48 : 0, front - 0.42], 'play', o.stool ? 'sit' : 'stand', 180);
    });
  },
});

/** A flat outline (x, z) as a board lying down, `h` thick, its foot at y 0. */
function lid(t: Tris, q: readonly P2[], h: number): void {
  flatOutline(t, q, h);
  const under: Tris = [];
  flatOutline(under, q, 0);
  for (let i = 0; i < under.length; i += 9)
    t.push(...under.slice(i, i + 3), ...under.slice(i + 6, i + 9), ...under.slice(i + 3, i + 6));
  wallOf(t, q, 0, h);
}

/** The side of an outline, all the way round, facing out. */
function wallOf(t: Tris, q: readonly P2[], y0: number, y1: number): void {
  const middle = q.reduce((s, a) => [s[0] + a[0] / q.length, s[1] + a[1] / q.length], [0, 0]);
  q.forEach((a, i) => {
    const b = q[(i + 1) % q.length]!;
    const n: V3 = [a[1] - b[1], 0, b[0] - a[0]];
    const out =
      n[0] * ((a[0] + b[0]) / 2 - middle[0]!) + n[2] * ((a[1] + b[1]) / 2 - middle[1]!) < 0 ? -1 : 1;
    facing(
      t,
      [v(a[0], y0, a[1]), v(b[0], y0, b[1]), v(b[0], y1, b[1]), v(a[0], y1, a[1])],
      [n[0] * out, 0, n[2] * out],
    );
  });
}
