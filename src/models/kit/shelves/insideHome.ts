import { count, pick, piece, size, skin, yes } from '../../../inside/furniture';
import type { RoomMaker } from '../../../inside/maker';
import { speck } from '../../../inside/shell';
import {
  ball,
  bend,
  board,
  box,
  dome,
  drum,
  facing,
  heart,
  hoop,
  lathe,
  pipe,
  round,
  soft,
  star,
  type P2,
  type Tris,
  type V3,
  cos,
  sin,
  v,
  p,
} from '../../../inside/shapes';

/**
 * Furniture for homes. Grown-ups in this town are 1.5 m tall with large heads, so things are a little lower and
 * a good deal fatter than real ones: a seat is 0.45 up, a table 0.72, a worktop 0.88. A piece that stands against a
 * wall has its back at z = 0 and reaches towards −z.
 */

// ---- bits many of them share

/** Four legs under something `w` by `d`, its middle at (0, z). */
export function legs(t: Tris, w: number, d: number, h: number, z = 0, r = 0.03, splay = 0.03, y = 0): void {
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      pipe(
        t,
        [
          v(sx * (w / 2 - r), y + h, z + sz * (d / 2 - r)),
          v(sx * (w / 2 - r + splay), y, z + sz * (d / 2 - r + splay)),
        ],
        [r, r * 0.72],
        6,
      );
}

/** A cushion: a fat soft box, dented by nobody. */
export function cushion(t: Tris, x: number, y: number, z: number, w: number, h: number, d: number): void {
  soft(t, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, Math.min(h, w, d) * 0.42);
}

const BOOKS = ['one', 'two', 'three', 'cream', 'teal', 'plum', 'tomato', 'navy', 'moss', 'linen'];
/** Books side by side from x0 to x1 on a shelf at `y`, their backs at `z`, no two quite as tall. */
export function books(
  m: RoomMaker,
  x0: number,
  x1: number,
  y: number,
  z: number,
  high: number,
  seed: number,
): void {
  const by = new Map<string, Tris>();
  let x = x0 + 0.01;
  for (let i = 0; x < x1 - 0.05 && i < 40; i++) {
    const r = speck(i + seed * 17, seed);
    const w = 0.035 + r * 0.045;
    if (x + w > x1) break;
    const h = high * (0.7 + 0.28 * speck(seed, i * 3));
    const c = BOOKS[Math.floor(speck(i, seed + 9) * BOOKS.length)]!;
    if (!by.has(c)) by.set(c, []);
    // (One in nine leans on its neighbour's place: a gap.)
    if (speck(i + 5, seed + 2) > 0.89) x += 0.07;
    else box(by.get(c)!, x, x + w, y, y + h, z - 0.17 - r * 0.03, z - 0.02, ['y-', 'z+']);
    x += w + 0.004;
  }
  for (const [c, t] of by) m.part(c, (o) => o.push(...t), { crease: 0, gloss: 0.2 });
}

// ---- seats

export const sofa = piece({
  id: 'in_sofa',
  name: 'Sofa',
  shelf: 'seats',
  zero: 'back',
  params: {
    w: size('Width', 2, 1.4, 3.2, 0.1),
    skin: skin('one'),
    pillow: skin('two', 'Cushions'),
    throw: yes('Blanket', false),
  },
  build(o, m) {
    const w = o.w;
    m.part('wood', (t) => legs(t, w - 0.1, 0.7, 0.14, -0.45));
    m.part(o.skin, (t) => {
      soft(t, -w / 2, w / 2, 0.12, 0.36, -0.86, -0.04, 0.05);
      soft(t, -w / 2 + 0.05, w / 2 - 0.05, 0.3, 0.86, -0.27, -0.03, 0.1);
      for (const s of [-1, 1])
        soft(t, s * (w / 2 - 0.1) - 0.11, s * (w / 2 - 0.1) + 0.11, 0.2, 0.62, -0.88, -0.04, 0.09);
    });
    const n = w > 2.3 ? 3 : 2;
    const each = (w - 0.42) / n;
    m.part(`${o.skin}+`, (t) => {
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + 0.21 + each * (i + 0.5);
        cushion(t, x, 0.32, -0.55, each - 0.015, 0.17, 0.62);
        soft(t, x - each / 2 + 0.01, x + each / 2 - 0.01, 0.46, 0.92, -0.36, -0.2, 0.075);
      }
    });
    m.at({ at: [-w / 2 + 0.4, 0.47, -0.42], deg: -18, lean: 22, tip: 8 }, () =>
      m.part(o.pillow, (t) => soft(t, -0.2, 0.2, 0, 0.38, -0.07, 0.07, 0.068)),
    );
    if (o.w >= 1.8)
      m.at({ at: [w / 2 - 0.4, 0.47, -0.42], deg: 22, lean: 24, tip: -6 }, () =>
        m.part(`${o.pillow}+`, (t) => soft(t, -0.18, 0.18, 0, 0.35, -0.07, 0.07, 0.068)),
      );
    if (o.throw)
      m.part('three', (t) => {
        const x = w / 2 - 0.55;
        soft(t, x - 0.24, x + 0.24, 0.48, 0.52, -0.9, -0.36, 0.02);
        soft(t, x - 0.24, x + 0.24, 0.2, 0.52, -0.91, -0.87, 0.02);
        soft(t, x - 0.24, x + 0.24, 0.5, 0.96, -0.38, -0.33, 0.02);
        soft(t, x - 0.24, x + 0.24, 0.92, 0.96, -0.36, -0.01, 0.02);
      });
    for (let i = 0; i < n; i++) m.place([-w / 2 + 0.21 + each * (i + 0.5), 0.47, -0.5], 'rest', 'sit');
  },
});

export const armchair = piece({
  id: 'in_armchair',
  name: 'Armchair',
  shelf: 'seats',
  zero: 'middle',
  params: { skin: skin('two'), pillow: skin('three', 'Cushion'), wings: yes('Wings', true) },
  build(o, m) {
    m.part('wood', (t) => legs(t, 0.76, 0.7, 0.14));
    m.part(o.skin, (t) => {
      soft(t, -0.43, 0.43, 0.12, 0.34, -0.42, 0.4, 0.05);
      soft(t, -0.36, 0.36, 0.3, 1.06, 0.2, 0.44, 0.1);
      for (const s of [-1, 1]) {
        soft(t, s * 0.36 - 0.1, s * 0.36 + 0.1, 0.2, 0.62, -0.43, 0.36, 0.09);
        if (o.wings) soft(t, s * 0.38 - 0.06, s * 0.38 + 0.06, 0.55, 0.98, -0.02, 0.38, 0.055);
      }
    });
    m.part(`${o.skin}+`, (t) => cushion(t, 0, 0.32, -0.1, 0.52, 0.17, 0.64));
    m.at({ at: [0.02, 0.47, 0.12], lean: 20, tip: 5 }, () =>
      m.part(o.pillow, (t) => soft(t, -0.19, 0.19, 0, 0.36, -0.06, 0.06, 0.06)),
    );
    m.place([0, 0.47, -0.05], 'rest', 'sit');
  },
});

export const chair = piece({
  id: 'in_chair',
  name: 'Chair',
  shelf: 'seats',
  zero: 'middle',
  params: {
    skin: skin('wood'),
    seat: skin('one', 'Seat'),
    back: pick('Back', ['slats', 'round', 'heart', 'plain'], 'slats'),
  },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        legs(t, 0.4, 0.4, 0.43, 0, 0.026, 0.02);
        soft(t, -0.22, 0.22, 0.4, 0.45, -0.22, 0.22, 0.02);
      },
      { gloss: 0.35 },
    );
    m.part(o.seat, (t) => cushion(t, 0, 0.44, -0.01, 0.38, 0.055, 0.38));
    m.at({ at: [0, 0.43, 0.19], lean: 7 }, () => {
      if (o.back === 'round')
        m.part(
          o.skin,
          (t) => {
            pipe(
              t,
              [v(-0.19, 0, 0), ...bend([-0.2, 0.22, 0], [0, 0.72, 0], [0.2, 0.22, 0], 7), v(0.19, 0, 0)],
              0.022,
              6,
            );
            for (const x of [-0.08, 0, 0.08]) pipe(t, [v(x, 0, 0), v(x, 0.42, 0)], 0.013, 5);
          },
          { gloss: 0.35 },
        );
      else if (o.back === 'heart')
        m.part(o.skin, (t) => board(t, heart(0.44, 0, 0.25), -0.02, 0.04, 0.012), { gloss: 0.35 });
      else {
        m.part(
          o.skin,
          (t) => {
            for (const x of [-0.19, 0.19]) pipe(t, [v(x, 0, 0), v(x, 0.5, 0.01)], 0.024, 6);
            soft(t, -0.21, 0.21, 0.38, 0.5, -0.018, 0.018, 0.016);
            if (o.back === 'slats') soft(t, -0.19, 0.19, 0.18, 0.26, -0.014, 0.014, 0.012);
            else soft(t, -0.19, 0.19, 0.08, 0.36, -0.012, 0.012, 0.01);
          },
          { gloss: 0.35 },
        );
      }
    });
    m.place([0, 0.48, -0.02], 'eat', 'sit');
  },
});

export const stool = piece({
  id: 'in_stool',
  name: 'Stool',
  shelf: 'seats',
  zero: 'middle',
  solid: 'round',
  params: {
    h: size('Height', 0.5, 0.35, 0.85, 0.05),
    skin: skin('one'),
    leg: skin('metal', 'Leg'),
    kind: pick('Kind', ['pad', 'wood', 'spin'], 'pad'),
  },
  build(o, m) {
    const h = o.h;
    if (o.kind === 'wood') {
      m.part(
        o.skin,
        (t) => {
          drum(t, 0, 0, h - 0.06, h, 0.18, 12, 0.02);
          for (let i = 0; i < 3; i++) {
            const a = (i * Math.PI * 2) / 3 + 0.5;
            pipe(
              t,
              [v(cos(a) * 0.1, h - 0.05, sin(a) * 0.1), v(cos(a) * 0.19, 0, sin(a) * 0.19)],
              [0.026, 0.02],
              6,
            );
          }
        },
        { gloss: 0.3 },
      );
    } else {
      m.part(
        o.leg,
        (t) => {
          lathe(
            t,
            [
              p(0, 0),
              p(0.19, 0),
              p(0.19, 0.02),
              p(0.05, 0.05),
              p(0.028, 0.1),
              p(0.028, h - 0.09),
              p(0.1, h - 0.07),
              p(0, h - 0.07),
            ],
            12,
          );
          if (h > 0.6) hoop(t, 0, 0.24, 0, 0.15, 0.012, 12, 5);
        },
        { gloss: 1 },
      );
      const seat = () => {
        m.part(o.skin, (t) => drum(t, 0, 0, h - 0.08, h + 0.02, 0.2, 14, 0.04), { gloss: 0.6 });
        m.part('chrome', (t) => drum(t, 0, 0, h - 0.09, h - 0.045, 0.206, 14, 0.008), { gloss: 1 });
      };
      if (o.kind === 'spin')
        m.toy({ name: 'stool', kind: 'once', secs: 2.2, sound: 'whirr' }, () =>
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 1.4 }, seat),
        );
      else seat();
    }
    m.place([0, h + 0.02, 0], 'eat', 'sit');
  },
});

export const rocker = piece({
  id: 'in_rocker',
  name: 'Rocking chair',
  shelf: 'seats',
  zero: 'middle',
  params: { skin: skin('wood'), pillow: skin('two', 'Cushion') },
  build(o, m) {
    m.toy({ name: 'rocking chair', sound: 'creak' }, () =>
      m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.9, 0], by: 0.11, every: 2.4 }, () => {
        m.part(
          o.skin,
          (t) => {
            for (const x of [-0.27, 0.27]) {
              pipe(t, bend([x, 0.1, -0.52], [x, -0.05, 0], [x, 0.14, 0.56], 7), 0.026, 6);
              pipe(t, [v(x, 0.05, -0.26), v(x, 0.66, -0.26), v(x, 0.68, -0.3)], 0.024, 6);
              pipe(t, [v(x, 0.06, 0.24), v(x, 0.45, 0.24), v(x, 1.2, 0.42)], 0.026, 6);
              soft(t, x - 0.035, x + 0.035, 0.65, 0.69, -0.36, 0.31, 0.015);
            }
            soft(t, -0.29, 0.29, 0.4, 0.45, -0.3, 0.27, 0.02);
            soft(t, -0.29, 0.29, 1.08, 1.24, 0.38, 0.43, 0.022);
            for (const x of [-0.16, -0.055, 0.055, 0.16])
              pipe(t, [v(x, 0.45, 0.24), v(x, 1.12, 0.4)], 0.014, 5);
          },
          { gloss: 0.35 },
        );
        m.part(o.pillow, (t) => cushion(t, 0, 0.44, -0.02, 0.48, 0.08, 0.5));
      }),
    );
    m.place([0, 0.52, -0.02], 'rest', 'sit');
  },
});

export const beanbag = piece({
  id: 'in_beanbag',
  name: 'Bean bag',
  shelf: 'seats',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('three') },
  build(o, m) {
    m.part(o.skin, (t) => {
      lathe(
        t,
        [p(0, 0), p(0.4, 0), p(0.47, 0.12), p(0.42, 0.28), p(0.28, 0.4), p(0.12, 0.46), p(0, 0.44)],
        12,
      );
      ball(t, 0, 0.42, 0.2, 0.26, 0.9, 10, 5);
    });
    m.part(`${o.skin}-`, (t) => ball(t, 0, 0.67, 0.22, 0.05, 1, 6, 4));
    m.place([0, 0.4, -0.08], 'play', 'sit');
  },
});

// ---- tables

/** What a table is laid with. */
export function laid(
  m: RoomMaker,
  what: string,
  w: number,
  d: number,
  y: number,
  n: number,
  isRound: boolean,
): void {
  if (what === 'none') return;
  const seat = (i: number): [number, number] => {
    if (isRound) {
      const a = (i / n) * Math.PI * 2 + Math.PI / 2;
      return [cos(a) * w * 0.33, sin(a) * w * 0.33];
    }
    const side = i % 2 ? 1 : -1;
    const k = Math.floor(i / 2);
    const row = Math.ceil(n / 2);
    return [((k + 0.5) / row - 0.5) * w * 0.86, side * d * 0.27];
  };
  if (what === 'tea' || what === 'cake') {
    m.part(
      'one',
      (t) => {
        ball(t, 0, y + 0.1, 0, 0.1, 0.85, 12, 6);
        pipe(
          t,
          bend([-0.08, y + 0.08, 0], [-0.17, y + 0.09, 0], [-0.19, y + 0.17, 0], 4),
          [0.026, 0.024, 0.02, 0.016, 0.014],
          6,
        );
        pipe(t, bend([0.08, y + 0.14, 0], [0.2, y + 0.14, 0], [0.09, y + 0.05, 0], 5), 0.011, 5);
        dome(t, 0, y + 0.175, 0, 0.055, 0.03, 10, 2);
        ball(t, 0, y + 0.215, 0, 0.016, 1, 6, 3);
      },
      { gloss: 1 },
    );
  }
  if (what === 'cake') {
    m.at({ at: [w * 0.22, y, -d * 0.06] }, () => {
      m.part('snow', (t) => drum(t, 0, 0, 0, 0.05, 0.05, 10, 0.01, 0.15), { gloss: 1 });
      m.part('icing', (t) => drum(t, 0, 0, 0.05, 0.16, 0.13, 14, 0.02), { gloss: 0.5 });
      m.part(
        'jam',
        (t) => {
          for (let i = 0; i < 6; i++)
            ball(t, cos(i * 1.047) * 0.09, 0.175, sin(i * 1.047) * 0.09, 0.02, 1, 6, 3);
        },
        { gloss: 1 },
      );
    });
  }
  for (let i = 0; i < n; i++) {
    const [x, z] = seat(i);
    if (what === 'tea' || what === 'cake') cup(m, x, y, z, i % 2 ? 'two' : 'one');
    else {
      m.part('snow', (t) => drum(t, x, z, y, y + 0.02, 0.1, 12, 0.01, 0.13), { gloss: 1 });
      const food = what === 'breakfast' ? ['toast', 'snow', 'sunflower'] : ['tomato2', 'lettuce', 'bread'];
      m.part(food[0]!, (t) => soft(t, x - 0.055, x + 0.02, y + 0.02, y + 0.045, z - 0.05, z + 0.03, 0.01));
      m.part(food[1]!, (t) => drum(t, x + 0.045, z + 0.02, y + 0.018, y + 0.03, 0.04, 8, 0.005));
      m.part(food[2]!, (t) => ball(t, x + 0.045, y + 0.03, z + 0.02, 0.018, 0.7, 7, 3), { gloss: 0.6 });
    }
  }
}

/** A cup and saucer. */
export function cup(m: RoomMaker, x: number, y: number, z: number, c: string, drink = 'coffee'): void {
  m.part('snow', (t) => drum(t, x, z, y, y + 0.012, 0.05, 10, 0.005, 0.075), { gloss: 1 });
  m.part(
    c,
    (t) => {
      lathe(
        t,
        [
          p(0, y + 0.012),
          p(0.026, y + 0.012),
          p(0.045, y + 0.04),
          p(0.048, y + 0.08),
          p(0.04, y + 0.08),
          p(0.036, y + 0.068),
          p(0, y + 0.068),
        ],
        10,
        x,
        z,
      );
      pipe(t, bend([x + 0.045, y + 0.07, z], [x + 0.1, y + 0.06, z], [x + 0.04, y + 0.03, z], 4), 0.008, 5);
    },
    { gloss: 1 },
  );
  m.part(
    drink,
    (t) =>
      facing(
        t,
        round(8, 0.036).map(([a, b]) => [x + a, y + 0.07, z + b] as V3),
        [0, 1, 0],
      ),
    { crease: 0, casts: false },
  );
}

export const table = piece({
  id: 'in_table',
  name: 'Table',
  shelf: 'tables',
  zero: 'middle',
  params: {
    w: size('Width', 1.4, 0.7, 3.2, 0.1),
    d: size('Depth', 0.8, 0.6, 1.4, 0.1),
    round: yes('Round', false),
    skin: skin('wood'),
    cloth: yes('Tablecloth', false),
    laid: pick('Laid with', ['none', 'tea', 'cake', 'dinner', 'breakfast'], 'tea'),
    places: count('Places', 4, 0, 8),
    h: size('Height', 0.72, 0.4, 1.05, 0.02),
  },
  solid: 'own',
  build(o, m) {
    const h = o.h;
    const wood = { gloss: 0.4 };
    if (o.round) {
      const r = o.w / 2;
      m.part(
        o.skin,
        (t) => {
          drum(t, 0, 0, h - 0.06, h, r, 20, 0.02);
          lathe(
            t,
            [
              p(0, 0),
              p(0.26, 0),
              p(0.24, 0.04),
              p(0.07, 0.1),
              p(0.05, 0.3),
              p(0.09, h - 0.12),
              p(0.2, h - 0.05),
              p(0, h - 0.05),
            ],
            12,
          );
        },
        wood,
      );
      if (o.cloth) {
        m.part('trim', (t) => drum(t, 0, 0, h, h + 0.012, r * 1.01, 20, 0.004));
        m.part('two', (t) =>
          lathe(t, [p(r * 1.03, h - 0.2), p(r * 1.015, h + 0.004), p(r * 0.9, h + 0.016)], 20),
        );
      }
      m.solidRound(0, 0, r, h);
    } else {
      m.part(
        o.skin,
        (t) => {
          soft(t, -o.w / 2, o.w / 2, h - 0.06, h, -o.d / 2, o.d / 2, 0.02);
          soft(t, -o.w / 2 + 0.08, o.w / 2 - 0.08, h - 0.15, h - 0.05, -o.d / 2 + 0.07, o.d / 2 - 0.07, 0.01);
          legs(t, o.w - 0.1, o.d - 0.1, h - 0.06, 0, 0.04, 0);
        },
        wood,
      );
      if (o.cloth)
        m.part('trim', (t) =>
          soft(t, -o.w * 0.22, o.w * 0.22, h, h + 0.01, -o.d / 2 - 0.01, o.d / 2 + 0.01, 0.004),
        );
      m.solid(-o.w / 2, o.w / 2, -o.d / 2, o.d / 2, h);
    }
    laid(m, o.laid, o.w, o.d, h + (o.cloth ? 0.012 : 0), o.places, o.round);
  },
});

export const sideTable = piece({
  id: 'in_side_table',
  name: 'Side table',
  shelf: 'tables',
  zero: 'middle',
  solid: 'round',
  params: {
    skin: skin('wood'),
    on: pick('On it', ['nothing', 'lamp', 'flowers', 'books', 'clock', 'tea', 'phone'], 'lamp'),
  },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        drum(t, 0, 0, 0.47, 0.52, 0.24, 14, 0.018);
        for (let i = 0; i < 3; i++) {
          const a = (i * Math.PI * 2) / 3 + 0.3;
          pipe(
            t,
            [v(cos(a) * 0.13, 0.48, sin(a) * 0.13), v(cos(a) * 0.21, 0, sin(a) * 0.21)],
            [0.022, 0.016],
            6,
          );
        }
      },
      { gloss: 0.4 },
    );
    m.at({ at: [0, 0.52, 0] }, () => {
      if (o.on === 'lamp') lampOn(m, 'three');
      else if (o.on === 'flowers') flowersOn(m);
      else if (o.on === 'tea') cup(m, 0, 0, 0, 'two');
      else if (o.on === 'books') {
        m.part('two', (t) => soft(t, -0.1, 0.1, 0, 0.035, -0.07, 0.07, 0.006));
        m.at({ deg: 14 }, () =>
          m.part('teal', (t) => soft(t, -0.09, 0.09, 0.035, 0.065, -0.065, 0.065, 0.006)),
        );
        m.at({ deg: -9 }, () =>
          m.part('sunflower', (t) => soft(t, -0.08, 0.08, 0.065, 0.1, -0.06, 0.06, 0.006)),
        );
      } else if (o.on === 'clock') alarm(m);
      else if (o.on === 'phone') phone(m);
    });
  },
});

function phone(m: RoomMaker): void {
  m.toy(
    {
      name: 'telephone',
      kind: 'once',
      secs: 2.4,
      sound: 'ring',
      says: ['Wrong number. They were after the zoo.', 'Nobody there. Only breathing. It was the dog.'],
    },
    () => {
      m.part('two', (t) => soft(t, -0.1, 0.1, 0, 0.07, -0.07, 0.07, 0.03), { gloss: 1 });
      m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.08, 0], by: 0.14, every: 0.12 }, () =>
        m.part(
          'two-',
          (t) => {
            pipe(t, bend([-0.12, 0.11, 0], [0, 0.17, 0], [0.12, 0.11, 0], 5), 0.02, 6);
            for (const s of [-1, 1]) drum(t, s * 0.12, 0, 0.075, 0.11, 0.035, 8, 0.01);
          },
          { gloss: 1 },
        ),
      );
      m.part(
        'snow',
        (t) =>
          facing(
            t,
            round(10, 0.045, 0, 0.0).map(([a, b]) => [a, 0.045 + b * 0.6, -0.071] as V3),
            [0, 0, -1],
          ),
        { crease: 0 },
      );
    },
  );
}

function alarm(m: RoomMaker): void {
  m.toy({ name: 'alarm clock', kind: 'once', secs: 1.8, sound: 'ring', says: ['Five more minutes.'] }, () =>
    m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.12, every: 0.09 }, () => {
      m.part(
        'two',
        (t) => {
          board(t, round(14, 0.085, 0, 0.1), -0.04, 0.08, 0.014);
          for (const s of [-1, 1]) {
            dome(t, s * 0.055, 0.175, 0, 0.035, 0.03, 8, 3);
            pipe(t, [v(s * 0.05, 0.04, 0), v(s * 0.075, 0, 0)], 0.012, 5);
          }
        },
        { gloss: 0.8 },
      );
      m.part('snow', (t) => board(t, round(14, 0.068, 0, 0.1), -0.043, 0.01), { gloss: 0.6 });
      m.move(
        { k: 'hand', axis: [0, 0, 1], at: [0, 0.1, 0], of: 'minute' },
        () => m.part('ink', (t) => box(t, -0.005, 0.005, 0.095, 0.158, -0.05, -0.045)),
        false,
      );
      m.move(
        { k: 'hand', axis: [0, 0, 1], at: [0, 0.1, 0], of: 'hour' },
        () => m.part('ink', (t) => box(t, -0.007, 0.007, 0.095, 0.142, -0.049, -0.044)),
        false,
      );
    }),
  );
}

/** A small lamp that stands on something; a tap turns it on and off. */
export function lampOn(m: RoomMaker, c: string): void {
  m.toy({ name: 'lamp', sound: 'click', dusk: true }, () => {
    m.part(
      'brass',
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(0.08, 0),
            p(0.075, 0.02),
            p(0.03, 0.05),
            p(0.045, 0.1),
            p(0.03, 0.15),
            p(0.012, 0.18),
            p(0.012, 0.24),
            p(0, 0.24),
          ],
          10,
        ),
      { gloss: 1 },
    );
    m.part(c, (t) => lathe(t, [p(0.15, 0.2), p(0.1, 0.39), p(0.092, 0.39), p(0.14, 0.2)], 14), {
      glow: 0.75,
      casts: false,
    });
    m.part('bulb', (t) => ball(t, 0, 0.27, 0, 0.045, 1.1, 8, 5), { glow: 1, casts: false });
    m.lamp([0, 0.32, 0], 'bulb', 0.9, 4.2);
  });
}

/** Flowers in a jug. */
export function flowersOn(m: RoomMaker, c = 'two', k = 1): void {
  m.at({ scale: k }, () => {
    m.part(
      'one',
      (t) =>
        lathe(
          t,
          [p(0, 0), p(0.05, 0), p(0.07, 0.06), p(0.045, 0.13), p(0.055, 0.17), p(0.045, 0.17), p(0, 0.12)],
          10,
        ),
      { gloss: 1 },
    );
    m.part('leaf', (t) => {
      for (let i = 0; i < 6; i++) {
        const a = i * 1.1;
        pipe(
          t,
          bend(
            [0, 0.14, 0],
            [cos(a) * 0.03, 0.24, sin(a) * 0.03],
            [cos(a) * 0.09, 0.27 + (i % 3) * 0.035, sin(a) * 0.09],
            3,
          ),
          0.007,
          4,
        );
      }
    });
    const petals = [c, 'three', `${c}+`];
    for (let q = 0; q < 3; q++)
      m.part(petals[q]!, (t) => {
        for (let i = q; i < 6; i += 3) {
          const a = i * 1.1;
          ball(t, cos(a) * 0.09, 0.29 + (i % 3) * 0.035, sin(a) * 0.09, 0.038, 0.75, 7, 4);
        }
      });
  });
}

// ---- beds

export const bed = piece({
  id: 'in_bed',
  name: 'Bed',
  shelf: 'beds',
  zero: 'back',
  params: {
    w: size('Width', 1.5, 0.8, 2, 0.1),
    l: size('Length', 1.9, 1.2, 2.1, 0.1),
    skin: skin('wood'),
    quilt: skin('one', 'Quilt'),
    pattern: pick('Pattern', ['plain', 'patch', 'stripes', 'dots'], 'patch'),
    head: pick('Head', ['round', 'square', 'bars', 'cushion'], 'round'),
  },
  build(o, m) {
    const { w, l } = o;
    m.part(
      o.skin,
      (t) => {
        legs(t, w - 0.06, l - 0.06, 0.22, -l / 2, 0.045, 0);
        soft(t, -w / 2, w / 2, 0.16, 0.32, -l, 0, 0.03);
        if (o.head === 'square') soft(t, -w / 2, w / 2, 0.2, 0.92, -0.08, 0, 0.03);
        if (o.head === 'round') {
          const back: P2[] = [p(-w / 2, 0.2), p(w / 2, 0.2), p(w / 2, 0.7)];
          for (let i = 1; i < 8; i++) {
            const a = (i / 8) * Math.PI;
            back.push([cos(a) * (w / 2), 0.7 + sin(a) * 0.3]);
          }
          back.push([-w / 2, 0.7]);
          board(t, back, -0.07, 0.07, 0.02);
        }
        if (o.head === 'bars') {
          for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) {
            pipe(t, [v(x, 0.1, -0.03), v(x, 0.98, -0.03)], 0.028, 7);
            ball(t, x, 1, -0.03, 0.045, 1, 8, 5);
          }
          pipe(t, [v(-w / 2, 0.86, -0.03), v(w / 2, 0.86, -0.03)], 0.02, 6);
          for (let i = 1; i < 6; i++)
            pipe(t, [v(-w / 2 + (w * i) / 6, 0.3, -0.03), v(-w / 2 + (w * i) / 6, 0.86, -0.03)], 0.012, 5);
        }
        soft(t, -w / 2, w / 2, 0.16, 0.5, -l - 0.02, -l + 0.05, 0.025);
      },
      { gloss: 0.4 },
    );
    if (o.head === 'cushion')
      m.part(`${o.quilt}-`, (t) => {
        const n = Math.round(w / 0.4);
        for (let i = 0; i < n; i++)
          soft(
            t,
            -w / 2 + (i * w) / n + 0.005,
            -w / 2 + ((i + 1) * w) / n - 0.005,
            0.2,
            0.98,
            -0.12,
            0,
            0.05,
          );
      });
    m.part('snow', (t) => soft(t, -w / 2 + 0.03, w / 2 - 0.03, 0.3, 0.47, -l + 0.06, -0.08, 0.05));
    const two = w > 1.25;
    m.part('snow', (t) => {
      for (const x of two ? [-w / 4, w / 4] : [0])
        soft(t, x - Math.min(0.3, w * 0.4), x + Math.min(0.3, w * 0.4), 0.45, 0.6, -0.48, -0.12, 0.07);
    });
    quilt(m, o.quilt, o.pattern, w, l);
    for (const x of two ? [-w / 4, w / 4] : [0]) m.place([x, 0.42, -l * 0.5], 'sleep', 'lie');
  },
});

function quilt(m: RoomMaker, c: string, pattern: string, w: number, l: number): void {
  const [z0, z1, y] = [-l + 0.08, -l * 0.34, 0.56];
  m.part(c, (t) => soft(t, -w / 2 - 0.02, w / 2 + 0.02, 0.28, y, z0, z1, 0.06));
  m.part('snow', (t) =>
    soft(t, -w / 2 - 0.022, w / 2 + 0.022, y - 0.05, y + 0.02, z1 - 0.16, z1 + 0.05, 0.03),
  );
  const top = y + 0.004;
  const bits = new Map<string, Tris>();
  const lay = (k: string, x0: number, x1: number, a: number, b: number) => {
    if (!bits.has(k)) bits.set(k, []);
    facing(bits.get(k)!, [v(x0, top, a), v(x1, top, a), v(x1, top, b), v(x0, top, b)], [0, 1, 0]);
  };
  const [X, Z0, Z1] = [w / 2 - 0.05, z0 + 0.06, z1 - 0.17];
  if (pattern === 'patch') {
    const nx = Math.max(3, Math.round(w / 0.24));
    const nz = Math.max(3, Math.round((Z1 - Z0) / 0.24));
    const cs = ['two', 'three', 'trim', `${c}+`, `${c}-`];
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const g = 0.006;
        const [a, b] = [-X + (i * 2 * X) / nx, Z0 + (j * (Z1 - Z0)) / nz];
        lay(cs[(i * 2 + j * 3) % 5]!, a + g, a + (2 * X) / nx - g, b + g, b + (Z1 - Z0) / nz - g);
      }
  } else if (pattern === 'stripes') {
    const n = Math.round((Z1 - Z0) / 0.12);
    for (let j = 0; j < n; j += 2)
      lay(j % 4 ? 'trim' : 'two', -X, X, Z0 + (j * (Z1 - Z0)) / n, Z0 + ((j + 1) * (Z1 - Z0)) / n);
  } else if (pattern === 'dots') {
    if (!bits.has('trim')) bits.set('trim', []);
    for (let j = 0; j * 0.19 < Z1 - Z0 - 0.08; j++)
      for (let x = -X + 0.08 + (j % 2) * 0.11; x < X - 0.03; x += 0.22)
        facing(
          bits.get('trim')!,
          round(7, 0.04).map(([a, b]) => [x + a, top, Z0 + 0.08 + j * 0.19 + b] as V3),
          [0, 1, 0],
        );
  }
  for (const [k, t] of bits) m.part(k, (out) => out.push(...t), { crease: 0, casts: false });
}

export const bunk = piece({
  id: 'in_bunk',
  name: 'Bunk bed',
  shelf: 'beds',
  zero: 'back',
  params: {
    skin: skin('wood'),
    quilt: skin('one', 'Quilt'),
    quilt2: skin('three', 'Top quilt'),
    l: size('Length', 1.8, 1.5, 2, 0.1),
  },
  build(o, m) {
    // It stands along the wall: its long side is its back.
    const [L, D] = [o.l, 0.9];
    m.part(
      o.skin,
      (t) => {
        for (const x of [-L / 2 + 0.04, L / 2 - 0.04])
          for (const z of [-0.05, -D + 0.05]) soft(t, x - 0.04, x + 0.04, 0, 1.75, z - 0.04, z + 0.04, 0.015);
        for (const y of [0.22, 1.12]) {
          soft(t, -L / 2, L / 2, y, y + 0.12, -D, -D + 0.06, 0.015);
          soft(t, -L / 2, L / 2, y, y + 0.12, -0.06, 0, 0.015);
          for (const x of [-L / 2, L / 2 - 0.05]) soft(t, x, x + 0.05, y, y + 0.36, -D, 0, 0.015);
        }
        soft(t, -L / 2 + 0.5, L / 2, 1.42, 1.5, -D, -D + 0.04, 0.012);
        // The ladder.
        for (const x of [-L / 2 + 0.1, -L / 2 + 0.44])
          pipe(t, [v(x, 0, -D - 0.14), v(x, 1.55, -D - 0.02)], 0.02, 6);
        for (let i = 1; i < 6; i++)
          pipe(
            t,
            [
              v(-L / 2 + 0.1, i * 0.25, -D - 0.14 + i * 0.02),
              v(-L / 2 + 0.44, i * 0.25, -D - 0.14 + i * 0.02),
            ],
            0.016,
            5,
          );
      },
      { gloss: 0.35 },
    );
    for (const [y, q] of [
      [0.3, o.quilt],
      [1.2, o.quilt2],
    ] as const) {
      m.part('snow', (t) => {
        soft(t, -L / 2 + 0.05, L / 2 - 0.05, y, y + 0.13, -D + 0.05, -0.05, 0.03);
        soft(t, L / 2 - 0.42, L / 2 - 0.08, y + 0.11, y + 0.23, -D + 0.18, -0.18, 0.055);
      });
      m.part(q, (t) => soft(t, -L / 2 + 0.04, L / 2 - 0.55, y + 0.03, y + 0.2, -D + 0.03, -0.04, 0.05));
      m.part(`${q}+`, (t) =>
        soft(t, L / 2 - 0.66, L / 2 - 0.5, y + 0.1, y + 0.215, -D + 0.028, -0.038, 0.03),
      );
      m.at({ at: [0, y + 0.1, -D / 2], deg: -90 }, () => m.place([0, 0, 0], 'sleep', 'lie'));
    }
  },
});

export const cot = piece({
  id: 'in_cot',
  name: 'Cot',
  shelf: 'beds',
  zero: 'back',
  params: { skin: skin('trim'), quilt: skin('three', 'Quilt') },
  build(o, m) {
    const [L, D] = [1.05, 0.62];
    m.part(o.skin, (t) => {
      for (const x of [-L / 2, L / 2])
        for (const z of [0, -D]) pipe(t, [v(x, 0, z - 0.02), v(x, 0.86, z - 0.02)], 0.026, 6);
      for (const z of [-0.02, -D - 0.02]) {
        pipe(t, [v(-L / 2, 0.8, z), v(L / 2, 0.8, z)], 0.02, 6);
        for (let i = 1; i < 8; i++)
          pipe(t, [v(-L / 2 + (L * i) / 8, 0.28, z), v(-L / 2 + (L * i) / 8, 0.8, z)], 0.01, 4);
      }
      soft(t, -L / 2, L / 2, 0.24, 0.32, -D - 0.02, -0.02, 0.02);
    });
    m.part('snow', (t) => soft(t, -L / 2 + 0.03, L / 2 - 0.03, 0.3, 0.4, -D, -0.04, 0.03));
    m.part(o.quilt, (t) => soft(t, -L / 2 + 0.03, L / 2 - 0.35, 0.36, 0.47, -D, -0.04, 0.04));
    // Stars on strings, going round over it.
    m.toy({ name: 'mobile', sound: 'musicbox', on: true, says: ['Shh.'] }, () => {
      m.part('wood', (t) =>
        pipe(t, bend([L / 2, 0.8, -0.02], [L / 2 + 0.05, 1.6, -0.1], [0.1, 1.5, -D / 2], 6), 0.014, 5),
      );
      m.move({ k: 'spin', axis: [0, 1, 0], at: [0.1, 1.5, -D / 2], rate: 0.12 }, () =>
        m.at({ at: [0.1, 1.5, -D / 2] }, () => {
          const cs = ['three', 'two', 'one', 'sunflower'];
          for (let i = 0; i < 4; i++)
            m.at({ deg: i * 90 }, () => {
              m.part('wood', (t) => box(t, 0, 0.2, -0.006, 0.006, -0.006, 0.006));
              m.part('trim', (t) => box(t, 0.196, 0.2, -0.16, 0, -0.002, 0.002));
              m.part(cs[i]!, (t) => board(t, star(5, 0.065, 0.03, 0.198, -0.22), -0.012, 0.024, 0.006), {
                gloss: 0.6,
              });
            });
        }),
      );
    });
    m.at({ at: [-0.05, 0.36, -D / 2], deg: -90 }, () => m.place([0, 0, 0], 'baby', 'lie'));
  },
});

// ---- cupboards and shelves

export const bookcase = piece({
  id: 'in_bookcase',
  name: 'Bookcase',
  shelf: 'storage',
  zero: 'back',
  params: {
    w: size('Width', 1.2, 0.5, 2.6, 0.1),
    h: size('Height', 1.9, 0.6, 2.8, 0.1),
    skin: skin('wood'),
    things: yes('Things among them', true),
  },
  build(o, m) {
    const { w, h } = o;
    const d = 0.3;
    m.part(
      o.skin,
      (t) => {
        soft(t, -w / 2, -w / 2 + 0.05, 0, h, -d, 0, 0.012);
        soft(t, w / 2 - 0.05, w / 2, 0, h, -d, 0, 0.012);
        soft(t, -w / 2 - 0.02, w / 2 + 0.02, h - 0.02, h + 0.05, -d - 0.02, 0, 0.018);
        box(t, -w / 2, w / 2, 0, 0.08, -d + 0.02, 0, ['z+', 'y-']);
      },
      { gloss: 0.35 },
    );
    m.part(
      `${o.skin}--`,
      (t) => box(t, -w / 2 + 0.04, w / 2 - 0.04, 0.05, h, -0.03, 0, ['z+', 'x-', 'x+', 'y-', 'y+']),
      { crease: 0 },
    );
    const n = Math.max(1, Math.round((h - 0.08) / 0.42));
    const each = (h - 0.1) / n;
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < n; i++)
          box(t, -w / 2 + 0.05, w / 2 - 0.05, 0.08 + i * each, 0.11 + i * each, -d + 0.01, -0.03, [
            'z+',
            'x-',
            'x+',
          ]);
      },
      { crease: 0 },
    );
    for (let i = 0; i < n; i++) {
      const y = 0.11 + i * each;
      const seed = Math.round(w * 10) + i * 7 + Math.round(h * 10);
      const gap = o.things && speck(seed, 4) > 0.35;
      const left = speck(seed, 8) > 0.5;
      const g = gap ? Math.min(0.32, w * 0.36) : 0;
      books(m, -w / 2 + 0.06 + (left ? g : 0), w / 2 - 0.06 - (left ? 0 : g), y, -0.03, each - 0.06, seed);
      if (gap)
        m.at({ at: [left ? -w / 2 + 0.06 + g / 2 : w / 2 - 0.06 - g / 2, y, -0.17] }, () =>
          trinket(m, Math.floor(speck(seed, 2) * 7), Math.min(0.26, each - 0.1)),
        );
    }
  },
});

/** One small thing for a shelf, `s` high. */
export function trinket(m: RoomMaker, kind: number, s: number): void {
  m.at({ scale: s / 0.26 }, () => {
    if (kind === 0) flowersOn(m, 'two', 0.75);
    else if (kind === 1) {
      m.part(
        'sunflower',
        (t) =>
          lathe(
            t,
            [
              p(0, 0),
              p(0.05, 0),
              p(0.05, 0.02),
              p(0.015, 0.05),
              p(0.02, 0.09),
              p(0.07, 0.15),
              p(0.075, 0.2),
              p(0.06, 0.2),
              p(0, 0.12),
            ],
            10,
          ),
        { gloss: 1 },
      );
    } else if (kind === 2) {
      m.part('pool', (t) => ball(t, 0, 0.13, 0, 0.09, 1, 12, 7), { gloss: 0.8 });
      m.part('leaf', (t) => {
        for (const [a, b] of [
          [0.4, 0.3],
          [2.2, -0.2],
          [4.1, 0.5],
        ] as const)
          ball(t, cos(a) * 0.035, 0.13 + b * 0.09, sin(a) * 0.035, 0.068, 0.8, 7, 5);
      });
      m.part(
        'brass',
        (t) => {
          drum(t, 0, 0, 0, 0.02, 0.055, 10, 0.006);
          pipe(t, [v(0, 0.02, 0), v(0, 0.05, 0)], 0.012, 6);
        },
        { gloss: 1 },
      );
    } else if (kind === 3) {
      m.part('wood+', (t) => {
        soft(t, -0.1, 0.1, 0.04, 0.1, -0.04, 0.04, 0.02);
        soft(t, -0.02, 0.09, 0.1, 0.16, -0.035, 0.035, 0.015);
      });
      m.part(
        'tomato',
        (t) => {
          for (const x of [-0.06, 0.06])
            for (const z of [-0.045, 0.045]) ball(t, x, 0.035, z, 0.035, 1, 8, 5);
        },
        { gloss: 0.7 },
      );
    } else if (kind === 4) {
      m.part('ginger', (t) => {
        ball(t, 0, 0.08, 0, 0.07, 1.1, 9, 5);
        ball(t, 0, 0.19, 0, 0.06, 1, 9, 5);
        for (const s2 of [-1, 1]) {
          ball(t, s2 * 0.045, 0.235, 0, 0.02, 1, 6, 4);
          ball(t, s2 * 0.065, 0.1, -0.03, 0.025, 1.3, 6, 4);
          ball(t, s2 * 0.045, 0.025, -0.05, 0.028, 0.9, 6, 4);
        }
      });
      m.part(
        'ink',
        (t) => {
          for (const s2 of [-1, 1]) ball(t, s2 * 0.022, 0.2, -0.055, 0.008, 1, 5, 3);
          ball(t, 0, 0.18, -0.06, 0.01, 1, 5, 3);
        },
        { gloss: 1 },
      );
    } else if (kind === 5) {
      m.part('snow', (t) =>
        board(t, [p(-0.08, 0.0), p(0.08, 0), p(0.08, 0.2), p(-0.08, 0.2)], -0.012, 0.024, 0.008),
      );
      m.part('one', (t) => box(t, -0.06, 0.06, 0.02, 0.18, -0.016, -0.012));
      m.part('two', (t) => board(t, heart(0.07, 0, 0.1), -0.019, 0.004));
    } else {
      m.part(
        'one',
        (t) =>
          lathe(
            t,
            [
              p(0, 0),
              p(0.05, 0),
              p(0.085, 0.07),
              p(0.07, 0.14),
              p(0.03, 0.18),
              p(0.035, 0.21),
              p(0.025, 0.21),
              p(0, 0.17),
            ],
            12,
          ),
        { gloss: 1 },
      );
      m.part('trim', (t) => lathe(t, [p(0.087, 0.06), p(0.088, 0.075), p(0.082, 0.09)], 12), { gloss: 1 });
    }
  });
}

export const wallShelf = piece({
  id: 'in_shelf',
  name: 'Shelf',
  shelf: 'storage',
  zero: 'wall',
  params: {
    w: size('Width', 1, 0.4, 3, 0.1),
    skin: skin('wood'),
    of: pick('On it', ['books', 'things', 'plants', 'jars', 'plates', 'cups'], 'things'),
    n: count('Shelves', 1, 1, 3),
  },
  build(o, m) {
    for (let k = 0; k < o.n; k++) {
      const y = k * 0.42;
      m.part(
        o.skin,
        (t) => {
          soft(t, -o.w / 2, o.w / 2, y - 0.04, y, -0.24, 0, 0.012);
          for (const s of [-1, 1])
            facing(
              t,
              [
                v(s * (o.w / 2 - 0.12), y - 0.04, 0),
                v(s * (o.w / 2 - 0.12), y - 0.04, -0.18),
                v(s * (o.w / 2 - 0.12), y - 0.2, 0),
              ],
              [s, 0, 0],
            );
        },
        { gloss: 0.35 },
      );
      onShelf(m, o.of, o.w, y, k + 1);
    }
  },
});

/** Things in a row on a shelf `w` wide at `y`, their backs to the wall. */
export function onShelf(m: RoomMaker, of: string, w: number, y: number, seed: number): void {
  if (of === 'books') {
    books(m, -w / 2 + 0.05, w / 2 - 0.05, y, -0.02, 0.3, seed + 20);
    return;
  }
  const step = of === 'plates' ? 0.26 : of === 'cups' ? 0.17 : 0.24;
  const n = Math.max(1, Math.floor((w - 0.1) / step));
  for (let i = 0; i < n; i++)
    m.at({ at: [(i - (n - 1) / 2) * step, y, -0.13] }, () => {
      if (of === 'things') trinket(m, Math.floor(speck(i + seed * 5, seed) * 7), 0.24);
      else if (of === 'plants') pot(m, i + seed, 0.24);
      else if (of === 'jars') {
        const c = ['jam', 'sunflower', 'lettuce', 'choc', 'marigold', 'plum'][(i + seed) % 6]!;
        m.part(c, (t) => drum(t, 0, 0, 0, 0.13, 0.06, 10, 0.012), { gloss: 1 });
        m.part(i % 2 ? 'two' : 'trim', (t) => drum(t, 0, 0, 0.13, 0.165, 0.064, 10, 0.008));
      } else if (of === 'plates')
        m.at({ at: [0, 0.11, 0.04], lean: -12 }, () => {
          m.part(i % 2 ? 'one' : 'trim', (t) => board(t, round(14, 0.11), -0.012, 0.024, 0.008), {
            gloss: 1,
          });
          m.part(i % 2 ? 'trim' : 'two', (t) => board(t, round(12, 0.065), -0.0145, 0.004), { gloss: 1 });
        });
      else cup(m, 0, 0, 0, ['one', 'two', 'three'][(i + seed) % 3]!);
    });
}

export const dresser = piece({
  id: 'in_dresser',
  name: 'Kitchen dresser',
  shelf: 'storage',
  zero: 'back',
  params: { w: size('Width', 1.4, 0.9, 2.2, 0.1), skin: skin('one') },
  build(o, m) {
    const w = o.w;
    chestOf(m, w, 0.86, 0.46, o.skin, 2, 'wood');
    m.part(
      o.skin,
      (t) => {
        for (const x of [-w / 2 + 0.03, w / 2 - 0.03])
          soft(t, x - 0.03, x + 0.03, 0.88, 1.95, -0.26, 0, 0.012);
        box(t, -w / 2 + 0.05, w / 2 - 0.05, 0.9, 1.9, -0.03, 0, ['z+']);
        soft(t, -w / 2 - 0.04, w / 2 + 0.04, 1.92, 2.0, -0.3, 0, 0.02);
        for (const y of [1.22, 1.58]) soft(t, -w / 2 + 0.05, w / 2 - 0.05, y - 0.03, y, -0.24, 0, 0.01);
      },
      { gloss: 0.35 },
    );
    onShelf(m, 'plates', w - 0.1, 1.22, 1);
    onShelf(m, 'cups', w - 0.1, 1.58, 2);
    m.at({ at: [-w * 0.22, 0.89, -0.22] }, () => trinket(m, 0, 0.3));
  },
});

/** A chest with doors or drawers: `rows` of them. */
export function chestOf(
  m: RoomMaker,
  w: number,
  h: number,
  d: number,
  c: string,
  rows: number,
  top = c,
): void {
  m.part(
    c,
    (t) => {
      soft(t, -w / 2, w / 2, 0.08, h - 0.03, -d, 0, 0.018);
      for (const x of [-w / 2 + 0.05, w / 2 - 0.05])
        for (const z of [-0.05, -d + 0.05]) drum(t, x, z, 0, 0.1, 0.035, 8, 0.008);
    },
    { gloss: 0.35 },
  );
  m.part(top, (t) => soft(t, -w / 2 - 0.025, w / 2 + 0.025, h - 0.04, h, -d - 0.025, 0, 0.016), {
    gloss: 0.45,
  });
  const cols = w > 0.75 ? 2 : 1;
  m.part(
    `${c}+`,
    (t) => {
      for (let i = 0; i < cols; i++)
        for (let j = 0; j < rows; j++) {
          const x0 = -w / 2 + 0.04 + (i * (w - 0.08)) / cols;
          const y0 = 0.12 + (j * (h - 0.2)) / rows;
          soft(
            t,
            x0 + 0.012,
            x0 + (w - 0.08) / cols - 0.012,
            y0 + 0.01,
            y0 + (h - 0.2) / rows - 0.01,
            -d - 0.018,
            -d + 0.02,
            0.012,
          );
        }
    },
    { gloss: 0.35 },
  );
  m.part(
    'brass',
    (t) => {
      for (let i = 0; i < cols; i++)
        for (let j = 0; j < rows; j++) {
          const x = -w / 2 + 0.04 + ((i + 0.5) * (w - 0.08)) / cols;
          const y = 0.12 + ((j + 0.55) * (h - 0.2)) / rows;
          ball(t, x, y, -d - 0.035, 0.022, 1, 7, 4);
        }
    },
    { gloss: 1 },
  );
}

export const drawers = piece({
  id: 'in_drawers',
  name: 'Chest of drawers',
  shelf: 'storage',
  zero: 'back',
  params: {
    w: size('Width', 1, 0.5, 2, 0.1),
    h: size('Height', 0.85, 0.45, 1.3, 0.05),
    rows: count('Drawers', 3, 1, 5),
    skin: skin('wood'),
    on: pick('On it', ['nothing', 'things', 'lamp', 'flowers', 'mirror'], 'things'),
  },
  build(o, m) {
    chestOf(m, o.w, o.h, 0.44, o.skin, o.rows);
    m.at({ at: [0, o.h, -0.22] }, () => {
      if (o.on === 'things') {
        m.at({ at: [-o.w * 0.28, 0, 0] }, () => trinket(m, 5, 0.24));
        m.at({ at: [o.w * 0.26, 0, 0] }, () => trinket(m, 6, 0.26));
      } else if (o.on === 'lamp') lampOn(m, 'three');
      else if (o.on === 'flowers') flowersOn(m, 'two', 1.2);
      else if (o.on === 'mirror') {
        m.part('brass', (t) => board(t, round(18, 0.3, 0, 0.36), 0.12, 0.05, 0.012), { gloss: 1 });
        m.part('powder', (t) => board(t, round(18, 0.26, 0, 0.36), 0.112, 0.02), { gloss: 1 });
      }
    });
  },
});

export const wardrobe = piece({
  id: 'in_wardrobe',
  name: 'Wardrobe',
  shelf: 'storage',
  zero: 'back',
  params: { skin: skin('wood'), who: pick('In it', ['coats', 'cat', 'snow'], 'coats') },
  build(o, m) {
    const [w, h, d] = [1.1, 1.95, 0.55];
    m.part(
      o.skin,
      (t) => {
        soft(t, -w / 2, -w / 2 + 0.05, 0.06, h, -d, 0, 0.012);
        soft(t, w / 2 - 0.05, w / 2, 0.06, h, -d, 0, 0.012);
        soft(t, -w / 2 - 0.05, w / 2 + 0.05, h - 0.02, h + 0.1, -d - 0.05, 0, 0.03);
        soft(t, -w / 2 - 0.02, w / 2 + 0.02, 0, 0.14, -d - 0.02, 0, 0.02);
      },
      { gloss: 0.4 },
    );
    m.part(`${o.skin}--`, (t) => box(t, -w / 2 + 0.04, w / 2 - 0.04, 0.12, h, -0.03, 0, ['z+']), {
      crease: 0,
    });
    if (o.who === 'coats') {
      const cs = ['one', 'two', 'three', 'plum', 'teal'];
      cs.forEach((c, i) =>
        m.part(c, (t) =>
          soft(t, -0.4 + i * 0.17, -0.28 + i * 0.17, 0.7 + (i % 3) * 0.1, 1.68, -0.42, -0.1, 0.05),
        ),
      );
      m.part(
        'brass',
        (t) => pipe(t, [v(-w / 2 + 0.05, 1.75, -0.26), v(w / 2 - 0.05, 1.75, -0.26)], 0.015, 6),
        { gloss: 1 },
      );
    } else if (o.who === 'cat') {
      m.part('two', (t) => soft(t, -0.4, 0.4, 0.14, 0.4, -0.45, -0.08, 0.1));
      m.at({ at: [0, 0.4, -0.26] }, () => catSitting(m, 'ginger'));
    } else {
      // Somebody has kept a winter in here.
      m.part('snow', (t) => {
        for (const [x, r] of [
          [-0.3, 0.2],
          [0.05, 0.26],
          [0.34, 0.18],
        ] as const)
          dome(t, x, 0.13, -0.25, r, r * 0.6, 9, 3);
      });
      m.part('pine', (t) => {
        for (const [x, y] of [
          [-0.25, 0.3],
          [0.2, 0.36],
        ] as const)
          for (let i = 0; i < 3; i++)
            lathe(t, [p(0.17 - i * 0.045, y + i * 0.2), p(0, y + 0.3 + i * 0.2)], 8, x, -0.22);
      });
    }
    m.toy(
      {
        name: 'wardrobe',
        sound: 'creak',
        says:
          o.who === 'snow'
            ? ['It’s snowing in there.', 'Mind the lamp post.']
            : o.who === 'cat'
              ? ['There you are.']
              : ['Coats. Only coats.'],
      },
      () => {
        for (const s of [-1, 1])
          m.move({ k: 'open', axis: [0, 1, 0], at: [s * (w / 2 - 0.05), 0, -d], by: s * 1.9 }, () => {
            const [a, b] = s < 0 ? [-w / 2 + 0.05, -0.005] : [0.005, w / 2 - 0.05];
            m.part(o.skin, (t) => soft(t, a, b, 0.15, h - 0.03, -d - 0.005, -d + 0.04, 0.012), {
              gloss: 0.4,
            });
            m.part(
              `${o.skin}+`,
              (t) => {
                soft(t, a + 0.07, b - 0.07, 0.24, 0.85, -d - 0.02, -d + 0.02, 0.015);
                soft(t, a + 0.07, b - 0.07, 0.95, h - 0.13, -d - 0.02, -d + 0.02, 0.015);
              },
              { gloss: 0.4 },
            );
            m.part('brass', (t) => ball(t, s * 0.05, 0.92, -d - 0.035, 0.026, 1, 7, 4), { gloss: 1 });
          });
      },
    );
  },
});

export const pegs = piece({
  id: 'in_pegs',
  name: 'Coat pegs',
  shelf: 'storage',
  zero: 'wall',
  params: {
    n: count('Pegs', 4, 2, 8),
    of: pick('Hung on them', ['coats', 'hats', 'fire', 'aprons', 'bags'], 'coats'),
    skin: skin('wood'),
    boots: yes('Boots under them', true),
  },
  build(o, m) {
    const w = o.n * 0.32;
    m.part(o.skin, (t) => soft(t, -w / 2, w / 2, 1.4, 1.52, -0.03, 0, 0.012), { gloss: 0.35 });
    const cs = o.of === 'fire' ? ['tomato', 'tomato-'] : ['one', 'two', 'three', 'denim', 'plum', 'moss'];
    for (let i = 0; i < o.n; i++) {
      const x = -w / 2 + 0.16 + i * 0.32;
      const c = cs[i % cs.length]!;
      m.part('brass', (t) => pipe(t, [v(x, 1.45, 0), v(x, 1.45, -0.08), v(x, 1.5, -0.1)], 0.012, 5), {
        gloss: 1,
      });
      if (o.of === 'coats' || o.of === 'fire' || o.of === 'aprons') {
        const low = o.of === 'aprons' ? 0.85 : 0.72 + (i % 3) * 0.1;
        m.part(o.of === 'aprons' ? 'linen' : c, (t) => {
          board(
            t,
            [
              p(x - 0.13, low),
              p(x + 0.13, low),
              p(x + 0.11, 1.28),
              p(x + 0.03, 1.42),
              p(x - 0.03, 1.42),
              p(x - 0.11, 1.28),
            ],
            -0.13,
            0.11,
            0.03,
          );
          if (o.of !== 'aprons')
            for (const s of [-1, 1])
              soft(t, x + s * 0.13 - 0.04, x + s * 0.13 + 0.04, low + 0.12, 1.3, -0.11, -0.03, 0.03);
        });
        if (o.of === 'fire') {
          m.part('lemon', (t) => {
            box(t, x - 0.132, x + 0.132, low + 0.14, low + 0.19, -0.136, -0.12);
          });
          m.part(
            'sunflower',
            (t) => {
              dome(t, x, 1.52, -0.1, 0.14, 0.12, 12, 4);
              drum(t, x, -0.1, 1.51, 1.53, 0.18, 12, 0.006);
            },
            { gloss: 0.7 },
          );
        }
      } else if (o.of === 'hats')
        m.part(c, (t) => {
          drum(t, x, -0.1, 1.44, 1.46, 0.16, 12, 0.006);
          dome(t, x, 1.46, -0.1, 0.1, 0.12, 12, 4);
        });
      else
        m.part(c, (t) => {
          soft(t, x - 0.11, x + 0.11, 1.0, 1.28, -0.14, -0.02, 0.05);
          pipe(t, bend([x - 0.05, 1.27, -0.07], [x, 1.56, -0.07], [x + 0.05, 1.27, -0.07], 5), 0.012, 5);
        });
      if (o.boots)
        boots(
          m,
          x,
          -0.17,
          o.of === 'fire' ? 'black' : ['sunflower', 'tomato', 'teal'][i % 3]!,
          o.of === 'fire' ? 'lemon' : 'trim',
        );
    }
  },
});

/** A pair of boots, toes to the room. */
export function boots(m: RoomMaker, x: number, z: number, c: string, sole: string): void {
  m.part(
    c,
    (t) => {
      for (const s of [-1, 1]) {
        soft(t, x + s * 0.06 - 0.045, x + s * 0.06 + 0.045, 0.02, 0.26, z - 0.02, z + 0.08, 0.025);
        soft(t, x + s * 0.06 - 0.045, x + s * 0.06 + 0.045, 0.02, 0.1, z - 0.12, z + 0.04, 0.035);
      }
    },
    { gloss: 0.9 },
  );
  m.part(sole, (t) => {
    for (const s of [-1, 1])
      soft(t, x + s * 0.06 - 0.05, x + s * 0.06 + 0.05, 0, 0.03, z - 0.125, z + 0.085, 0.01);
  });
}

// ---- kitchen

export const counter = piece({
  id: 'in_counter',
  name: 'Kitchen worktop',
  shelf: 'kitchen',
  zero: 'back',
  params: {
    w: size('Width', 1.8, 0.6, 4, 0.1),
    skin: skin('one'),
    top: skin('wood', 'Top'),
    has: pick('In it', ['sink', 'hob', 'plain', 'both'], 'both'),
    on: yes('Things on it', true),
  },
  build(o, m) {
    const { w } = o;
    const [h, d] = [0.88, 0.6];
    m.part(
      `${o.skin}-`,
      (t) => box(t, -w / 2 + 0.02, w / 2 - 0.02, 0, 0.1, -d + 0.06, 0, ['z+', 'y-', 'y+']),
      { crease: 0 },
    );
    m.part(o.skin, (t) => soft(t, -w / 2, w / 2, 0.09, h - 0.03, -d + 0.02, 0, 0.012), { gloss: 0.4 });
    m.part(o.top, (t) => soft(t, -w / 2 - 0.015, w / 2 + 0.015, h - 0.045, h, -d - 0.015, 0, 0.014), {
      gloss: 0.5,
    });
    const n = Math.max(1, Math.round(w / 0.55));
    const each = w / n;
    const hob = o.has === 'hob' || o.has === 'both';
    const sink = o.has === 'sink' || o.has === 'both';
    const hobAt = hob ? n - 1 : -1;
    m.part(
      `${o.skin}+`,
      (t) => {
        for (let i = 0; i < n; i++) {
          if (i === hobAt) continue;
          const x = -w / 2 + i * each;
          soft(t, x + 0.02, x + each - 0.02, 0.13, 0.62, -d + 0.0, -d + 0.04, 0.012);
          soft(t, x + 0.02, x + each - 0.02, 0.66, h - 0.07, -d + 0.0, -d + 0.04, 0.012);
        }
      },
      { gloss: 0.4 },
    );
    m.part(
      'brass',
      (t) => {
        for (let i = 0; i < n; i++) {
          if (i === hobAt) continue;
          const x = -w / 2 + (i + 0.5) * each;
          soft(t, x - 0.06, x + 0.06, 0.73, 0.75, -d - 0.025, -d + 0.0, 0.008);
          soft(t, x - 0.06, x + 0.06, 0.55, 0.57, -d - 0.025, -d + 0.0, 0.008);
        }
      },
      { gloss: 1 },
    );
    if (hob) m.at({ at: [-w / 2 + (hobAt + 0.5) * each, 0, 0] }, () => cookerFront(m, each - 0.04, h, d));
    if (sink) {
      const x = -w / 2 + (n > 2 ? 1.1 : 0.5) * each;
      const says = [
        'It’s been in there since Monday.',
        'That’s the duck’s bath. We borrow it.',
        'It does the drying up as well.',
      ];
      m.toy({ name: 'tap', sound: 'water', then: [['quack', 1]], says }, () => {
        // Foam, and who comes up in it.
        m.appear(
          [x, h, -0.3],
          () =>
            m.part(
              'snow',
              (t) => {
                for (const [dx, dz, r] of [
                  [-0.17, -0.4, 0.1],
                  [0.16, -0.42, 0.11],
                  [0, -0.52, 0.1],
                  [0.04, -0.24, 0.1],
                  [-0.15, -0.22, 0.08],
                ] as const)
                  ball(t, x + dx, h + 0.03, dz, r, 0.9, 7, 4);
              },
              { casts: false },
            ),
          { after: 0.3 },
        );
        m.appear(
          [x, h, -0.42],
          () =>
            m.move({ k: 'bob', way: [0, 0.07, 0], every: 1.1 }, () => {
              m.part(
                'sunflower',
                (t) => {
                  ball(t, x, h + 0.14, -0.4, 0.14, 0.75, 9, 5);
                  ball(t, x, h + 0.29, -0.45, 0.1, 0.95, 9, 5);
                },
                { gloss: 0.9 },
              );
              m.part('marigold', (t) => ball(t, x, h + 0.28, -0.56, 0.05, 0.45, 7, 4), { gloss: 0.9 });
              m.part('ink', (t) => {
                for (const s of [-1, 1]) ball(t, x + s * 0.045, h + 0.32, -0.535, 0.015, 1.2, 5, 3);
              });
            }),
          { after: 0.9 },
        );
        m.part(
          'chrome',
          (t) => {
            pipe(
              t,
              [...bend([x, h, -0.1], [x, h + 0.42, -0.08], [x, h + 0.3, -0.3], 6), v(x, h + 0.24, -0.3)],
              0.016,
              6,
            );
            for (const s of [-1, 1]) {
              drum(t, x + s * 0.09, -0.1, h, h + 0.05, 0.018, 7, 0.004);
              pipe(t, [v(x + s * 0.06, h + 0.055, -0.1), v(x + s * 0.12, h + 0.055, -0.1)], 0.011, 5);
            }
          },
          { gloss: 1 },
        );
        m.move({ k: 'flicker', at: [x, h, -0.3], by: 0.02, rate: 2 }, () =>
          m.part('pool', (t) => drum(t, x, -0.3, h, h + 0.24, 0.011, 6, 0), { glow: 0.2, casts: false }),
        );
      });
      m.part(
        'chrome',
        (t) => {
          soft(t, x - 0.23, x + 0.23, h - 0.01, h + 0.012, -0.47, -0.14, 0.008);
        },
        { gloss: 1 },
      );
      m.part(
        'steel-',
        (t) =>
          facing(
            t,
            [
              v(x - 0.2, h + 0.0125, -0.44),
              v(x + 0.2, h + 0.0125, -0.44),
              v(x + 0.2, h + 0.0125, -0.17),
              v(x - 0.2, h + 0.0125, -0.17),
            ],
            [0, 1, 0],
          ),
        { crease: 0, gloss: 1 },
      );
    }
    if (o.on) {
      const free = sink ? -w / 2 + 0.16 : -w / 2 + 0.25;
      if (!hob || n > 2) m.at({ at: [w / 2 - (hob ? each + 0.22 : 0.25), h, -0.25] }, () => bread(m));
      m.at({ at: [free, h, -0.16] }, () =>
        m.part(
          'three',
          (t) => {
            drum(t, 0, 0, 0, 0.2, 0.07, 10, 0.012);
            drum(t, 0, 0, 0.2, 0.23, 0.074, 10, 0.01);
          },
          { gloss: 1 },
        ),
      );
    }
    m.place([0, 0, -d - 0.35], 'cook', 'work', 180);
  },
});

function bread(m: RoomMaker): void {
  m.part('birch', (t) => soft(t, -0.17, 0.17, 0, 0.025, -0.11, 0.11, 0.01));
  m.part('bread', (t) => soft(t, -0.12, 0.05, 0.025, 0.14, -0.06, 0.06, 0.05));
  m.at({ at: [0.075, 0.025, 0], tip: -14 }, () =>
    m.part('toast', (t) => soft(t, -0.012, 0.012, 0, 0.1, -0.055, 0.055, 0.01)),
  );
}

function cookerFront(m: RoomMaker, w: number, h: number, d: number): void {
  m.part('snow', (t) => soft(t, -w / 2, w / 2, 0.1, h - 0.05, -d - 0.005, -d + 0.05, 0.015), { gloss: 0.9 });
  m.part(
    'ink',
    (t) => {
      soft(t, -w / 2 + 0.05, w / 2 - 0.05, 0.22, 0.58, -d - 0.018, -d, 0.015);
      soft(t, -w / 2 + 0.02, w / 2 - 0.02, h - 0.004, h + 0.012, -d + 0.04, -0.06, 0.006);
    },
    { gloss: 1 },
  );
  m.part(
    'steel',
    (t) => {
      pipe(t, [v(-w / 2 + 0.07, 0.63, -d - 0.04), v(w / 2 - 0.07, 0.63, -d - 0.04)], 0.012, 6);
      for (let i = 0; i < 4; i++) drum(t, -w * 0.3 + i * w * 0.2, -d - 0.012, 0.72, 0.755, 0.018, 7, 0.004);
    },
    { gloss: 1 },
  );
  m.toy(
    {
      name: 'pan',
      sound: 'sizzle',
      says: ['And… hup!', 'It’s meant to be that colour.', 'The one on the ceiling is from Tuesday.'],
    },
    () => {
      m.part(
        'steel',
        (t) => {
          for (const [x, z] of [
            [0, -0.2],
            [0, -0.43],
          ] as const)
            hoop(t, x, h + 0.014, z, 0.08, 0.008, 12, 4);
        },
        { gloss: 1 },
      );
      m.part(
        'tomato',
        (t) => {
          lathe(
            t,
            [p(0, h + 0.02), p(0.1, h + 0.02), p(0.115, h + 0.13), p(0.105, h + 0.13), p(0, h + 0.1)],
            12,
            0,
            -0.2,
          );
          pipe(t, [v(0.1, h + 0.1, -0.2), v(0.27, h + 0.12, -0.24)], 0.014, 5);
        },
        { gloss: 0.9 },
      );
      // A pancake, and it is thrown properly: over once each time, and always caught.
      m.move({ k: 'bob', way: [0, 0.8, 0], every: 0.9 }, () =>
        m.move({ k: 'spin', axis: [1, 0, 0], at: [0, h + 0.145, -0.2], rate: 1 / 0.9 }, () => {
          m.part('crust', (t) => drum(t, 0, -0.2, h + 0.13, h + 0.16, 0.13, 14, 0.012));
          m.part('butter', (t) => soft(t, -0.035, 0.035, h + 0.155, h + 0.185, -0.235, -0.165, 0.01), {
            gloss: 0.8,
          });
        }),
      );
      m.part(
        'neonblue',
        (t) => {
          for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4;
            lathe(t, [p(0.014, h + 0.012), p(0, h + 0.05)], 4, cos(a) * 0.075, -0.2 + sin(a) * 0.075);
          }
        },
        { glow: 1, casts: false },
      );
      steam(m, 0, h + 0.13, -0.2, 2);
    },
  );
}

/** Puffs that rise from something hot, while its toy is on (or always). */
export function steam(m: RoomMaker, x: number, y: number, z: number, n = 2, c = 'snow', k = 1): void {
  for (let i = 0; i < n; i++)
    m.move(
      {
        k: 'flicker',
        at: [x + (i - (n - 1) / 2) * 0.05 * k, y + 0.05 * k, z],
        by: 0.1,
        rate: 0.34 + i * 0.07,
        rise: 0.42 * k,
      },
      () =>
        m.part(c, (t) => ball(t, x + (i - (n - 1) / 2) * 0.05 * k, y + 0.05 * k, z, 0.055 * k, 1, 7, 4), {
          clear: true,
          casts: false,
          gloss: 0,
        }),
    );
}

export const wallCupboards = piece({
  id: 'in_cupboards',
  name: 'Wall cupboards',
  shelf: 'kitchen',
  zero: 'wall',
  params: { w: size('Width', 1.6, 0.5, 4, 0.1), skin: skin('one') },
  build(o, m) {
    const n = Math.max(1, Math.round(o.w / 0.5));
    m.part(o.skin, (t) => soft(t, -o.w / 2, o.w / 2, 0, 0.62, -0.32, 0, 0.012), { gloss: 0.4 });
    m.part(
      `${o.skin}+`,
      (t) => {
        for (let i = 0; i < n; i++)
          soft(
            t,
            -o.w / 2 + (i * o.w) / n + 0.02,
            -o.w / 2 + ((i + 1) * o.w) / n - 0.02,
            0.03,
            0.59,
            -0.335,
            -0.3,
            0.012,
          );
      },
      { gloss: 0.4 },
    );
    m.part(
      'brass',
      (t) => {
        for (let i = 0; i < n; i++)
          ball(t, -o.w / 2 + ((i + 0.5) * o.w) / n + (i % 2 ? -0.17 : 0.17), 0.12, -0.35, 0.018, 1, 6, 4);
      },
      { gloss: 1 },
    );
  },
});

export const fridge = piece({
  id: 'in_fridge',
  name: 'Fridge',
  shelf: 'kitchen',
  zero: 'back',
  params: { skin: skin('three'), who: pick('Behind it', ['food', 'cat', 'penguin'], 'cat') },
  build(o, m) {
    const [w, h, d] = [0.72, 1.5, 0.62];
    m.part(
      o.skin,
      (t) => {
        soft(t, -w / 2, -w / 2 + 0.07, 0.05, h, -d, 0, 0.03);
        soft(t, w / 2 - 0.07, w / 2, 0.05, h, -d, 0, 0.03);
        soft(t, -w / 2, w / 2, h - 0.09, h, -d, 0, 0.04);
        soft(t, -w / 2, w / 2, 0.05, 0.14, -d, 0, 0.03);
      },
      { gloss: 0.9 },
    );
    m.part(
      'snow',
      (t) => {
        box(t, -w / 2 + 0.05, w / 2 - 0.05, 0.12, h - 0.06, -0.06, 0, ['z+']);
        for (const y of [0.5, 0.86, 1.14]) box(t, -w / 2 + 0.06, w / 2 - 0.06, y, y + 0.02, -d + 0.08, -0.05);
      },
      { crease: 0, gloss: 0.6 },
    );
    const food = () => {
      m.part(
        'tomato2',
        (t) => {
          for (const x of [-0.18, -0.08]) ball(t, x, 0.93, -0.3, 0.05, 0.9, 8, 5);
        },
        { gloss: 1 },
      );
      m.part('milk', (t) => soft(t, 0.1, 0.22, 0.88, 1.1, -0.36, -0.24, 0.015));
      m.part('cheese', (t) => board(t, [p(-0.2, 1.16), p(-0.02, 1.16), p(-0.2, 1.27)], -0.36, 0.12, 0.008));
      m.part('lettuce', (t) => ball(t, 0.14, 0.61, -0.3, 0.09, 0.85, 9, 5));
      m.part('icing', (t) => drum(t, 0.1, -0.3, 1.16, 1.26, 0.1, 12, 0.02), { gloss: 0.6 });
    };
    food();
    if (o.who === 'cat') m.at({ at: [0.0, 0.14, -0.33] }, () => catSitting(m, 'ginger'));
    else if (o.who === 'penguin')
      m.at({ at: [0, 0.14, -0.3] }, () => {
        m.part(
          'ink',
          (t) => {
            ball(t, 0, 0.15, 0, 0.13, 1.2, 10, 6);
            for (const s of [-1, 1]) ball(t, s * 0.13, 0.14, 0, 0.04, 2, 6, 4);
          },
          { gloss: 0.5 },
        );
        m.part('snow', (t) => {
          ball(t, 0, 0.13, -0.04, 0.105, 1.15, 10, 6);
        });
        m.part('marigold', (t) => {
          ball(t, 0, 0.24, -0.13, 0.03, 0.6, 6, 4);
          for (const s of [-1, 1]) ball(t, s * 0.05, 0.012, -0.06, 0.04, 0.4, 7, 4);
        });
        m.part(
          'ink',
          (t) => {
            for (const s of [-1, 1]) ball(t, s * 0.04, 0.275, -0.1, 0.012, 1, 5, 3);
          },
          { gloss: 1 },
        );
      });
    m.toy(
      {
        name: 'fridge',
        sound: 'fridge',
        says:
          o.who === 'cat'
            ? ['The cat again.', 'That explains the milk.']
            : o.who === 'penguin'
              ? ['Shut the door, you’re letting the warm in.']
              : ['Nothing. Look again in five minutes.'],
      },
      () => {
        m.lamp([0, 1.0, -d - 0.1], 'chrome', 0.8, 2.4);
        m.part('snow', (t) => box(t, -0.1, 0.1, h - 0.12, h - 0.09, -0.4, -0.2), { glow: 1, casts: false });
        m.move({ k: 'open', axis: [0, 1, 0], at: [w / 2 - 0.02, 0, -d], by: 1.85 }, () => {
          m.part(
            o.skin,
            (t) => {
              soft(t, -w / 2, w / 2, 0.08, 0.98, -d - 0.07, -d + 0.005, 0.035);
              soft(t, -w / 2, w / 2, 1.0, h, -d - 0.07, -d + 0.005, 0.035);
            },
            { gloss: 0.9 },
          );
          m.part(
            'chrome',
            (t) => {
              soft(t, -w / 2 + 0.05, -w / 2 + 0.085, 0.6, 0.9, -d - 0.12, -d - 0.06, 0.014);
              soft(t, -w / 2 + 0.05, -w / 2 + 0.085, 1.08, 1.26, -d - 0.12, -d - 0.06, 0.014);
            },
            { gloss: 1 },
          );
          m.part('two', (t) => board(t, heart(0.07, 0.1, 1.24), -d - 0.082, 0.014));
          m.part('snow', (t) => box(t, 0.02, 0.2, 0.62, 0.86, -d - 0.076, -d - 0.06));
          m.part(
            'one',
            (t) => {
              for (let i = 0; i < 3; i++)
                box(t, 0.05, 0.17 - (i % 2) * 0.04, 0.68 + i * 0.05, 0.69 + i * 0.05, -d - 0.079, -d - 0.07);
            },
            { crease: 0 },
          );
        });
      },
    );
  },
});

// ---- lamps

export const floorLamp = piece({
  id: 'in_floor_lamp',
  name: 'Standard lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('three', 'Shade'), kind: pick('Kind', ['shade', 'arc', 'globe'], 'shade') },
  build(o, m) {
    m.toy({ name: 'lamp', sound: 'click', dusk: true }, () => {
      m.part(
        'brass',
        (t) => {
          lathe(
            t,
            [p(0, 0), p(0.16, 0), p(0.15, 0.025), p(0.03, 0.05), p(0.014, 0.08), p(0.014, 0.5), p(0, 0.5)],
            12,
          );
          if (o.kind === 'arc') pipe(t, bend([0, 0.45, 0], [0, 2.3, 0], [0, 1.62, -0.75], 9), 0.014, 6);
          else pipe(t, [v(0, 0.45, 0), v(0, 1.35, 0)], 0.014, 6);
        },
        { gloss: 1 },
      );
      const z = o.kind === 'arc' ? -0.75 : 0;
      if (o.kind === 'globe')
        m.part(o.skin, (t) => ball(t, 0, 1.45, 0, 0.17, 1, 14, 8), { glow: 1, casts: false });
      else {
        m.part(
          o.skin,
          (t) => lathe(t, [p(0.24, 1.25), p(0.15, 1.56), p(0.14, 1.56), p(0.23, 1.25)], 16, 0, z),
          { glow: 0.75, casts: false },
        );
        m.part('bulb', (t) => ball(t, 0, 1.36, z, 0.06, 1.1, 8, 5), { glow: 1, casts: false });
      }
      m.lamp([0, 1.4, z], 'bulb', 1.25, 5.5);
    });
  },
});

export const pendant = piece({
  id: 'in_pendant',
  name: 'Hanging lamp',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: {
    drop: size('How far down', 0.9, 0.2, 2.4, 0.1),
    skin: skin('two'),
    kind: pick('Kind', ['cone', 'ball', 'paper', 'star', 'teacup'], 'cone'),
    power: size('How bright', 1, 0.2, 1.6, 0.1),
  },
  build(o, m) {
    const y = -o.drop;
    m.toy({ name: 'lamp', sound: 'click', dusk: true }, () => {
      m.part('ink', (t) => pipe(t, [v(0, 0, 0), v(0, y + 0.1, 0)], 0.006, 4), { casts: false });
      if (o.kind === 'cone') {
        m.part(
          o.skin,
          (t) => lathe(t, [p(0.23, y - 0.1), p(0.05, y + 0.1), p(0.03, y + 0.14), p(0, y + 0.14)], 16),
          { gloss: 0.8 },
        );
        m.part('butter', (t) => lathe(t, [p(0, y + 0.09), p(0.05, y + 0.085), p(0.222, y - 0.1)], 16), {
          glow: 0.7,
          casts: false,
        });
        m.part('bulb', (t) => ball(t, 0, y - 0.05, 0, 0.06, 1, 8, 5), { glow: 1, casts: false });
      } else if (o.kind === 'teacup') {
        m.at({ at: [0, y, 0] }, () => {
          m.part(
            o.skin,
            (t) => {
              lathe(t, [p(0.2, -0.13), p(0.19, 0.02), p(0.1, 0.11), p(0, 0.11)], 14);
              pipe(t, bend([0.19, -0.08, 0], [0.36, -0.03, 0], [0.16, 0.06, 0], 5), 0.018, 6);
            },
            { gloss: 1 },
          );
          m.part('butter', (t) => lathe(t, [p(0, 0.09), p(0.1, 0.09), p(0.178, 0.01), p(0.19, -0.128)], 14), {
            glow: 0.7,
            casts: false,
          });
          m.part('bulb', (t) => ball(t, 0, -0.07, 0, 0.055, 1, 8, 5), { glow: 1, casts: false });
        });
      } else if (o.kind === 'star')
        m.part(
          o.skin,
          (t) => {
            board(t, star(5, 0.24, 0.11, 0, y), -0.05, 0.1, 0.04);
          },
          { glow: 1, casts: false },
        );
      else
        m.part(
          o.kind === 'paper' ? 'cream2' : o.skin,
          (t) => ball(t, 0, y, 0, o.kind === 'paper' ? 0.26 : 0.17, o.kind === 'paper' ? 0.85 : 1, 14, 8),
          { glow: 0.95, casts: false },
        );
      m.lamp([0, y - 0.12, 0], 'bulb', 1.2 * o.power, 6);
    });
  },
});

export const fairyLights = piece({
  id: 'in_fairy_lights',
  name: 'Fairy lights',
  shelf: 'lights',
  zero: 'wall',
  params: { w: size('Width', 3, 0.8, 9, 0.1), skin: pick('Colours', ['warm', 'party'], 'warm') },
  build(o, m) {
    const n = Math.max(2, Math.round(o.w / 1.1));
    const each = o.w / n;
    const at = (k: number): V3 => {
      const i = Math.min(n - 1, Math.floor(k));
      const f = k - i;
      return [-o.w / 2 + (i + f) * each, -0.2 * 4 * f * (1 - f), -0.05];
    };
    m.toy({ name: 'lights', sound: 'click', dusk: true }, () => {
      m.part(
        'moss',
        (t) =>
          pipe(
            t,
            Array.from({ length: n * 5 + 1 }, (_, i) => at(i / 5)),
            0.006,
            3,
          ),
        { casts: false },
      );
      const cs = o.skin === 'warm' ? ['bulb'] : ['neonpink', 'neonblue', 'neonyellow', 'neongreen'];
      cs.forEach((c, q) =>
        m.part(
          c,
          (t) => {
            for (let i = q; i < n * 5; i += cs.length) {
              const [x, y, z] = at((i + 0.5) / 5);
              ball(t, x, y - 0.03, z, 0.026, 1.3, 6, 4);
            }
          },
          { glow: 1, casts: false },
        ),
      );
      m.lamp([-o.w / 4, -0.2, -0.3], 'bulb', 0.35, 2.6);
      m.lamp([o.w / 4, -0.2, -0.3], 'bulb', 0.35, 2.6);
    });
  },
});

/** A wall between two rooms, no higher than a table lamp, so that both are seen. */
export const partition = piece({
  id: 'in_partition',
  name: 'Low wall',
  shelf: 'walls',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Length', 3, 0.4, 12, 0.1),
    h: size('Height', 1, 0.3, 2.4, 0.05),
    gap: size('Way through', 0, 0, 4, 0.1),
    along: size('Way through, along', 0, -5, 5, 0.1),
    skin: skin('wall2'),
    top: skin('trim', 'Top'),
  },
  build(o, m) {
    const { w, h, gap } = o;
    const at = Math.min(w / 2 - gap / 2, Math.max(gap / 2 - w / 2, o.along));
    const runs = gap > 0.2 ? [v(-w / 2, at - gap / 2, 0), v(at + gap / 2, w / 2, 0)] : [v(-w / 2, w / 2, 0)];
    for (const [a, b] of runs) {
      if (b - a < 0.08) continue;
      m.part(o.skin, (t) => box(t, a, b, 0, h - 0.05, -0.07, 0.07));
      m.part(o.top, (t) => soft(t, a - 0.02, b + 0.02, h - 0.06, h, -0.1, 0.1, 0.015), { gloss: 0.4 });
      m.solid(a, b, -0.08, 0.08, h);
    }
  },
});

// ---- on the walls

export const PICTURES = [
  'sea',
  'boat',
  'flowers',
  'cat',
  'moon',
  'mountain',
  'heart',
  'fish',
  'rocket',
  'hen',
  'star',
  'fruit',
] as const;

export const picture = piece({
  id: 'in_picture',
  name: 'Picture',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 0.6, 0.3, 2.4, 0.05),
    h: size('Height', 0.5, 0.3, 1.8, 0.05),
    of: pick('Of', PICTURES, 'boat'),
    frame: skin('wood', 'Frame'),
    wonky: yes('Crooked', false),
  },
  build(o, m) {
    const { w, h } = o;
    m.at({ tip: o.wonky ? 5 : 0 }, () => {
      m.part(
        o.frame,
        (t) => {
          const f = 0.045;
          soft(t, -w / 2 - f, w / 2 + f, -h / 2 - f, -h / 2, -0.05, 0, 0.014);
          soft(t, -w / 2 - f, w / 2 + f, h / 2, h / 2 + f, -0.05, 0, 0.014);
          soft(t, -w / 2 - f, -w / 2, -h / 2, h / 2, -0.05, 0, 0.014);
          soft(t, w / 2, w / 2 + f, -h / 2, h / 2, -0.05, 0, 0.014);
        },
        { gloss: 0.6 },
      );
      paintPicture(m, o.of, w, h, -0.012);
    });
  },
});

/** A picture `w` by `h`, painted in flat shapes at `z`. */
export function paintPicture(m: RoomMaker, of: string, w: number, h: number, z: number): void {
  let k = 0;
  const flat = (c: string, p: readonly P2[]) => {
    const q = z - 0.0015 * k++;
    m.part(c, (t) => fan(t, p, q), { crease: 0, casts: false, gloss: 0.1 });
  };
  const all: P2[] = [p(-w / 2, -h / 2), p(w / 2, -h / 2), p(w / 2, h / 2), p(-w / 2, h / 2)];
  const s = Math.min(w, h);
  const band = (y0: number, y1: number): P2[] => [
    p(-w / 2, y0 * h),
    p(w / 2, y0 * h),
    p(w / 2, y1 * h),
    p(-w / 2, y1 * h),
  ];
  if (of === 'sea' || of === 'boat') {
    flat('sky', all);
    flat('butter', round(12, s * 0.13, -w * 0.24, h * 0.2));
    flat('lagoon', band(-0.5, -0.08));
    flat('teal', band(-0.5, -0.24));
    if (of === 'boat') {
      flat('tomato', [
        p(-s * 0.24, -h * 0.05),
        p(-s * 0.16, -h * 0.2),
        p(s * 0.16, -h * 0.2),
        p(s * 0.24, -h * 0.05),
      ]);
      flat('snow', [p(0.01, -h * 0.02), p(s * 0.2, -h * 0.02), p(0.01, h * 0.32)]);
      flat('sunflower', [p(-0.01, -h * 0.02), p(-0.01, h * 0.24), p(-s * 0.15, -h * 0.02)]);
    }
  } else if (of === 'moon') {
    flat('navy', all);
    flat('butter', round(14, s * 0.24, w * 0.08, h * 0.08));
    flat('navy', round(14, s * 0.21, w * 0.08 + s * 0.11, h * 0.08 + s * 0.05));
    for (const [x, y] of [
      [-0.3, 0.25],
      [-0.2, -0.12],
      [0.32, -0.28],
    ] as const)
      flat('snow', star(4, s * 0.06, s * 0.022, x * w, y * h));
  } else if (of === 'mountain') {
    flat('peach', all);
    flat('marigold', round(12, s * 0.12, -w * 0.18, h * 0.22));
    flat('periwinkle', [p(-w * 0.5, -h * 0.3), p(w * 0.2, -h * 0.3), p(-w * 0.12, h * 0.2)]);
    flat('dusk', [p(-w * 0.15, -h * 0.3), p(w * 0.5, -h * 0.3), p(w * 0.2, h * 0.32)]);
    flat('snow', [p(w * 0.105, h * 0.13), p(w * 0.2, h * 0.08), p(w * 0.29, h * 0.13), p(w * 0.2, h * 0.32)]);
    flat('leaf', band(-0.5, -0.29));
  } else if (of === 'heart') {
    flat('shell', all);
    flat('two', heart(s * 0.62));
  } else if (of === 'star') {
    flat('one', all);
    flat('sunflower', star(5, s * 0.38, s * 0.16));
  } else if (of === 'rocket') {
    flat('ink', all);
    flat('snow', [
      p(-s * 0.1, -h * 0.22),
      p(s * 0.1, -h * 0.22),
      p(s * 0.1, h * 0.12),
      p(0, h * 0.36),
      p(-s * 0.1, h * 0.12),
    ]);
    flat('tomato', [p(-s * 0.1, -h * 0.02), p(-s * 0.1, -h * 0.24), p(-s * 0.22, -h * 0.28)]);
    flat('tomato', [p(s * 0.1, -h * 0.24), p(s * 0.1, -h * 0.02), p(s * 0.22, -h * 0.28)]);
    flat('pool', round(10, s * 0.055, 0, h * 0.06));
    flat('marigold', [p(-s * 0.06, -h * 0.23), p(0, -h * 0.42), p(s * 0.06, -h * 0.23)]);
  } else if (of === 'fish') {
    flat('powder', all);
    flat('marigold', round(12, s * 0.26, s * 0.04, 0, 0.6));
    flat('marigold', [p(-s * 0.16, 0), p(-s * 0.36, s * 0.15), p(-s * 0.36, -s * 0.15)]);
    flat('snow', round(8, s * 0.05, s * 0.17, s * 0.05));
    flat('ink', round(8, s * 0.024, s * 0.18, s * 0.05));
  } else if (of === 'cat' || of === 'hen') {
    flat(of === 'cat' ? 'sage' : 'butter', all);
    const c = of === 'cat' ? 'ginger' : 'snow';
    flat(c, round(14, s * 0.28, 0, -h * 0.05));
    if (of === 'cat') {
      for (const q of [-1, 1])
        flat(c, [p(q * s * 0.26, -h * 0.05), p(q * s * 0.24, s * 0.34), p(q * s * 0.05, s * 0.2)]);
      flat('ink', [p(-s * 0.04, -h * 0.08), p(0, -h * 0.13), p(s * 0.04, -h * 0.08)]);
    } else {
      flat('tomato', round(8, s * 0.08, 0, s * 0.26));
      flat('marigold', [p(-s * 0.06, -h * 0.05), p(0, -h * 0.17), p(s * 0.06, -h * 0.05)]);
    }
    for (const q of [-1, 1]) flat('ink', round(8, s * 0.032, q * s * 0.11, h * 0.02));
  } else if (of === 'fruit') {
    flat('linen', all);
    flat('one', [
      p(-s * 0.32, -h * 0.05),
      p(-s * 0.2, -h * 0.3),
      p(s * 0.2, -h * 0.3),
      p(s * 0.32, -h * 0.05),
    ]);
    flat('tomato2', round(10, s * 0.13, -s * 0.14, h * 0.04));
    flat('marigold', round(10, s * 0.13, s * 0.12, h * 0.04));
    flat('lettuce', round(10, s * 0.12, 0, h * 0.13));
  } else {
    flat('linen', all);
    for (const [x, y, c] of [
      [-0.2, 0.12, 'two'],
      [0.16, 0.22, 'three'],
      [0.02, -0.02, 'plum'],
    ] as const) {
      flat('leaf', [
        p(x * w - 0.012, -h * 0.4),
        p(x * w + 0.012, -h * 0.4),
        p(x * w + 0.008, y * h),
        p(x * w - 0.008, y * h),
      ]);
      flat(c, star(6, s * 0.15, s * 0.1, x * w, y * h));
      flat('butter', round(8, s * 0.045, x * w, y * h));
    }
  }
}

function fan(t: Tris, p: readonly P2[], z: number): void {
  board(t, p, z, 0.0008);
}

export const clock = piece({
  id: 'in_clock',
  name: 'Clock',
  shelf: 'walls',
  zero: 'wall',
  params: {
    r: size('Size', 0.24, 0.14, 1.1, 0.02),
    kind: pick('Kind', ['round', 'cuckoo', 'cat'], 'round'),
    skin: skin('two'),
  },
  build(o, m) {
    const hands = (y: number, r: number, z: number) => {
      m.part('snow', (t) => board(t, round(18, r, 0, y), z, 0.02), { gloss: 0.5 });
      m.part(
        'ink',
        (t) => {
          for (let i = 0; i < 12; i++) {
            const a = (i * Math.PI) / 6;
            const [c, s] = [cos(a), sin(a)];
            const b = i % 3 ? 0.06 : 0.1;
            board(
              t,
              [
                p(c * r * (0.92 - b) - s * r * 0.02, y + s * r * (0.92 - b) + c * r * 0.02),
                p(c * r * 0.92 - s * r * 0.02, y + s * r * 0.92 + c * r * 0.02),
                p(c * r * 0.92 + s * r * 0.02, y + s * r * 0.92 - c * r * 0.02),
                p(c * r * (0.92 - b) + s * r * 0.02, y + s * r * (0.92 - b) - c * r * 0.02),
              ],
              z - 0.003,
              0.002,
            );
          }
        },
        { crease: 0, casts: false },
      );
      // (Clockwise as you look at it, which is towards +x here.)
      m.move(
        { k: 'hand', axis: [0, 0, 1], at: [0, y, 0], of: 'hour' },
        () =>
          m.part(
            'ink',
            (t) =>
              board(
                t,
                [
                  p(-r * 0.045, y - r * 0.1),
                  p(r * 0.045, y - r * 0.1),
                  p(r * 0.03, y + r * 0.52),
                  p(-r * 0.03, y + r * 0.52),
                ],
                z - 0.012,
                0.007,
              ),
            { casts: false },
          ),
        false,
      );
      m.move(
        { k: 'hand', axis: [0, 0, 1], at: [0, y, 0], of: 'minute' },
        () =>
          m.part(
            'ink',
            (t) =>
              board(
                t,
                [
                  p(-r * 0.03, y - r * 0.12),
                  p(r * 0.03, y - r * 0.12),
                  p(r * 0.018, y + r * 0.8),
                  p(-r * 0.018, y + r * 0.8),
                ],
                z - 0.021,
                0.007,
              ),
            { casts: false },
          ),
        false,
      );
      m.part(o.skin, (t) => board(t, round(8, r * 0.07, 0, y), z - 0.028, 0.02), { casts: false });
    };
    const r = o.r;
    if (o.kind === 'round') {
      m.part(o.skin, (t) => board(t, round(20, r * 1.14), -0.06, 0.06, 0.02), { gloss: 0.8 });
      hands(0, r, -0.066);
    } else if (o.kind === 'cat') {
      m.part(
        'black',
        (t) => {
          ball(t, 0, r * 1.9, -0.06, r * 0.75, 0.8, 12, 6);
          for (const s of [-1, 1])
            board(
              t,
              [p(s * r * 0.65, r * 2), p(s * r * 0.62, r * 2.75), p(s * r * 0.12, r * 2.4)],
              -0.08,
              0.05,
              0.01,
            );
          board(t, round(18, r * 1.12), -0.08, 0.08, 0.03);
        },
        { gloss: 0.7 },
      );
      m.move({ k: 'swing', axis: [0, 0, 1], at: [0, r * 1.9, 0], by: 0.02, every: 1 }, () => {
        for (const s of [-1, 1]) {
          m.part('snow', (t) => ball(t, s * r * 0.28, r * 1.98, -0.06 - r * 0.62, r * 0.17, 1.2, 8, 5), {
            gloss: 1,
          });
        }
      });
      m.move({ k: 'bob', way: [r * 0.16, 0, 0], every: 2 }, () =>
        m.part(
          'ink',
          (t) => {
            for (const s of [-1, 1])
              ball(t, s * r * 0.28 - r * 0.08, r * 1.98, -0.06 - r * 0.75, r * 0.075, 1.3, 7, 4);
          },
          { gloss: 1 },
        ),
      );
      hands(0, r * 0.85, -0.086);
      m.move({ k: 'swing', axis: [0, 0, 1], at: [0, -r, 0], by: 0.32, every: 2 }, () =>
        m.part(
          'black',
          (t) =>
            pipe(
              t,
              bend([0, -r, -0.04], [0, -r * 2.3, -0.04], [r * 0.5, -r * 2.2, -0.04], 6),
              [r * 0.16, r * 0.14, r * 0.1],
              6,
            ),
          { gloss: 0.7 },
        ),
      );
    } else {
      m.part(
        'wood',
        (t) => {
          board(t, [p(-r, -r), p(r, -r), p(r, r * 0.8), p(0, r * 1.9), p(-r, r * 0.8)], -0.16, 0.16, 0.02);
        },
        { gloss: 0.4 },
      );
      m.part('two', (t) => {
        for (const s of [-1, 1])
          board(
            t,
            [p(0, r * 2.1), p(0, r * 1.85), p(s * r * 1.25, r * 0.55), p(s * r * 1.3, r * 0.8)],
            -0.22,
            0.22,
            0.01,
          );
      });
      hands(-r * 0.12, r * 0.72, -0.17);
      m.toy(
        {
          name: 'cuckoo',
          kind: 'once',
          secs: 2.6,
          sound: 'cuckoo',
          says: ['Cuckoo!', 'Cuckoo! (It is never right.)'],
        },
        () => {
          m.part('ink', (t) => box(t, -r * 0.24, r * 0.24, r * 0.72, r * 1.2, -0.164, -0.158), {
            casts: false,
          });
          m.move({ k: 'open', way: [0, 0, -0.16], time: 0.2 }, () => {
            m.part('sunflower', (t) => {
              ball(t, 0, r * 0.94, -0.12, r * 0.17, 1, 8, 5);
              ball(t, 0, r * 1.08, -0.16, r * 0.12, 1, 8, 5);
            });
            m.part('marigold', (t) =>
              pipe(t, [v(0, r * 1.07, -0.18), v(0, r * 1.05, -0.2 - r * 0.2)], [r * 0.06, 0.002], 5),
            );
          });
        },
      );
      m.move({ k: 'swing', axis: [0, 0, 1], at: [0, -r, -0.08], by: 0.25, every: 1.4 }, () =>
        m.part(
          'brass',
          (t) => {
            pipe(t, [v(0, -r, -0.08), v(0, -r * 2.1, -0.08)], 0.008, 4);
            board(t, round(12, r * 0.24, 0, -r * 2.2), -0.095, 0.03, 0.008);
          },
          { gloss: 1 },
        ),
      );
    }
  },
});

export const curtains = piece({
  id: 'in_curtains',
  name: 'Curtains',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 1.7, 0.8, 5, 0.1),
    h: size('Height', 1.6, 0.8, 4, 0.1),
    skin: skin('two'),
    kind: pick('Kind', ['drawn back', 'half', 'pelmet'], 'drawn back'),
  },
  build(o, m) {
    // (Its zero is the middle of its rail.)
    const { w, h } = o;
    m.part(
      'brass',
      (t) => {
        pipe(t, [v(-w / 2 - 0.08, 0, -0.09), v(w / 2 + 0.08, 0, -0.09)], 0.016, 6);
        for (const s of [-1, 1]) ball(t, s * (w / 2 + 0.1), 0, -0.09, 0.03, 1, 7, 4);
      },
      { gloss: 1 },
    );
    const cloth = (x0: number, x1: number, y0: number, tie: number, c: string) =>
      m.part(
        c,
        (t) => {
          const n = 7;
          const rows = [0, 0.35, 0.62, 1].map((v) => -v * (0 - y0));
          const side = Math.sign(x0 + x1);
          const at = (i: number, k: number): V3 => {
            const v = k / 3;
            // Gathered at the tie, falling free under it.
            const pull = tie ? [0, 0.3, 0.62, 0.42][k]! : 0;
            const edge = side > 0 ? x1 : x0;
            const x = x0 + ((x1 - x0) * i) / n;
            return [x + (edge - x) * pull, rows[k]! * 1 + v * 0, -0.09 - (i % 2 ? 0.055 : -0.02)];
          };
          for (let k = 0; k < 3; k++)
            for (let i = 0; i < n; i++)
              facing(t, [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)], [0, 0, -1]);
        },
        { crease: 85 },
      );
    if (o.kind === 'half') {
      cloth(-w / 2, -0.01, -h * 0.5, 0, o.skin);
      cloth(0.01, w / 2, -h * 0.5, 0, o.skin);
    } else {
      cloth(-w / 2 - 0.04, -w * 0.16, -h, 1, o.skin);
      cloth(w * 0.16, w / 2 + 0.04, -h, 1, o.skin);
      m.part(`${o.skin}-`, (t) => {
        for (const s of [-1, 1])
          soft(
            t,
            s * (w / 2 - 0.1) - 0.13,
            s * (w / 2 - 0.1) + 0.13,
            -h * 0.65,
            -h * 0.6,
            -0.17,
            -0.03,
            0.02,
          );
      });
    }
    if (o.kind === 'pelmet')
      m.part(`${o.skin}+`, (t) => {
        const n = Math.round(w / 0.25);
        for (let i = 0; i < n; i++)
          board(
            t,
            [
              p(-w / 2 - 0.06 + (i * (w + 0.12)) / n, 0.05),
              p(-w / 2 - 0.06 + ((i + 1) * (w + 0.12)) / n, 0.05),
              p(-w / 2 - 0.06 + ((i + 1) * (w + 0.12)) / n, -0.12),
              p(-w / 2 - 0.06 + ((i + 0.5) * (w + 0.12)) / n, -0.2),
              p(-w / 2 - 0.06 + (i * (w + 0.12)) / n, -0.12),
            ],
            -0.19,
            0.03,
            0.008,
          );
      });
  },
});

// ---- on the floor

export const rug = piece({
  id: 'in_rug',
  name: 'Rug',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: {
    w: size('Width', 2.2, 0.6, 9, 0.1),
    d: size('Depth', 1.5, 0.5, 7, 0.1),
    kind: pick(
      'Pattern',
      ['border', 'stripes', 'rings', 'check', 'dots', 'heart', 'plain', 'star'],
      'border',
    ),
    round: yes('Round', false),
    a: skin('two', 'Colour'),
    b: skin('trim', 'Second colour'),
  },
  build(o, m) {
    const { w, d } = o;
    const y = 0.018;
    const lay = (c: string, p: P2[], up: number) =>
      m.part(
        c,
        (t) =>
          facing(
            t,
            p.map(([x, z]) => [x, y + up * 0.0016, z] as V3),
            [0, 1, 0],
          ),
        { crease: 0, casts: false, gloss: 0 },
      );
    const rectOf = (k: number): P2[] => [
      p(-w / 2 + k, -d / 2 + k),
      p(w / 2 - k, -d / 2 + k),
      p(w / 2 - k, d / 2 - k),
      p(-w / 2 + k, d / 2 - k),
    ];
    const roundOf = (k: number): P2[] => round(22, w / 2 - k, 0, 0, (d / 2 - k) / (w / 2 - k));
    const shape = o.round ? roundOf : rectOf;
    m.part(
      `${o.a}-`,
      (t) => {
        const p = shape(0);
        for (let i = 0; i < p.length; i++) {
          const [a, b] = [p[i]!, p[(i + 1) % p.length]!];
          facing(
            t,
            [v(a[0], 0, a[1]), v(b[0], 0, b[1]), v(b[0], y, b[1]), v(a[0], y, a[1])],
            [a[0] + b[0], 0, a[1] + b[1]],
          );
        }
      },
      { crease: 0, casts: false, gloss: 0 },
    );
    lay(o.a, shape(0), 0);
    if (o.kind === 'rings')
      for (let i = 1; i * 0.17 < Math.min(w, d) / 2 - 0.08; i++)
        lay(i % 2 ? o.b : i % 4 ? 'three' : o.a, shape(i * 0.17), i);
    else if (o.kind === 'stripes') {
      const n = Math.max(3, Math.round(w / 0.24));
      for (let i = 1; i < n; i += 2)
        lay(
          i % 4 === 1 ? o.b : 'three',
          [
            p(-w / 2 + (i * w) / n, -d / 2),
            p(-w / 2 + ((i + 1) * w) / n, -d / 2),
            p(-w / 2 + ((i + 1) * w) / n, d / 2),
            p(-w / 2 + (i * w) / n, d / 2),
          ],
          1,
        );
    } else if (o.kind === 'check') {
      const nx = Math.max(2, Math.round(w / 0.4));
      const nz = Math.max(2, Math.round(d / 0.4));
      m.part(
        o.b,
        (t) => {
          for (let i = 0; i < nx; i++)
            for (let j = i % 2; j < nz; j += 2)
              facing(
                t,
                [
                  v(-w / 2 + (i * w) / nx, y + 0.0016, -d / 2 + (j * d) / nz),
                  v(-w / 2 + ((i + 1) * w) / nx, y + 0.0016, -d / 2 + (j * d) / nz),
                  v(-w / 2 + ((i + 1) * w) / nx, y + 0.0016, -d / 2 + ((j + 1) * d) / nz),
                  v(-w / 2 + (i * w) / nx, y + 0.0016, -d / 2 + ((j + 1) * d) / nz),
                ],
                [0, 1, 0],
              );
        },
        { crease: 0, casts: false, gloss: 0 },
      );
    } else if (o.kind === 'dots')
      m.part(
        o.b,
        (t) => {
          for (let j = 0; j * 0.4 < d - 0.3; j++)
            for (let x = -w / 2 + 0.25 + (j % 2) * 0.22; x < w / 2 - 0.15; x += 0.44)
              facing(
                t,
                round(9, 0.09).map(([a, b]) => [x + a, y + 0.0016, -d / 2 + 0.22 + j * 0.4 + b] as V3),
                [0, 1, 0],
              );
        },
        { crease: 0, casts: false, gloss: 0 },
      );
    else if (o.kind !== 'plain') {
      lay(o.b, shape(0.1), 1);
      lay(o.a, shape(0.17), 2);
      const s = Math.min(w, d);
      if (o.kind === 'heart')
        m.part(o.b, (t) => heartFlat(t, s * 0.5, y + 0.005), { crease: 0, casts: false, gloss: 0 });
      if (o.kind === 'star')
        m.part(o.b, (t) => flatOutline(t, star(5, s * 0.3, s * 0.13), y + 0.005), {
          crease: 0,
          casts: false,
          gloss: 0,
        });
    }
  },
});

const heartFlat = (t: Tris, s: number, y: number) => flatOutline(t, heart(s), y);
/** An outline ([x, y] of a picture, its top away from the street) laid on the floor. */
export function flatOutline(t: Tris, p: readonly P2[], y: number): void {
  const flat: Tris = [];
  board(flat, p, 0, 0.0008);
  for (let i = 0; i < flat.length; i += 9) {
    // (Its face, laid back: what looked to the street looks up.)
    const q = [0, 1, 2].map((k) => [flat[i + k * 3]!, y, flat[i + k * 3 + 1]!] as V3);
    if ([0, 1, 2].every((k) => Math.abs(flat[i + k * 3 + 2]!) < 1e-6)) facing(t, q, [0, 1, 0]);
  }
}

export const doormat = piece({
  id: 'in_doormat',
  name: 'Doormat',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 0.95, 0.6, 2.4, 0.05), skin: skin('crust') },
  build(o, m) {
    m.part(o.skin, (t) => soft(t, -o.w / 2, o.w / 2, 0, 0.025, -0.28, 0.28, 0.01), {
      casts: false,
      gloss: 0,
    });
    m.part(
      `${o.skin}-`,
      (t) => {
        box(t, -o.w / 2 + 0.05, o.w / 2 - 0.05, 0.025, 0.027, -0.23, 0.23, ['y-']);
      },
      { casts: false, gloss: 0, crease: 0 },
    );
    m.part('cream', (t) => flatOutline(t, heart(0.22), 0.029), { casts: false, gloss: 0, crease: 0 });
  },
});

// ---- plants

/** A plant in a pot, `s` high. */
export function pot(m: RoomMaker, kind: number, s: number): void {
  const k = s / 0.5;
  m.at({ scale: k }, () => {
    m.part(
      ['terracotta', 'one', 'three', 'trim'][kind % 4]!,
      (t) => {
        lathe(
          t,
          [
            p(0, 0),
            p(0.1, 0),
            p(0.145, 0.2),
            p(0.155, 0.2),
            p(0.155, 0.24),
            p(0.13, 0.24),
            p(0.125, 0.2),
            p(0, 0.2),
          ],
          12,
        );
      },
      { gloss: 0.4 },
    );
    m.part(
      'choc',
      (t) =>
        facing(
          t,
          round(10, 0.13).map(([a, b]) => [a, 0.215, b] as V3),
          [0, 1, 0],
        ),
      { crease: 0 },
    );
    const q = kind % 5;
    if (q === 0)
      m.part('leaf', (t) => {
        for (let i = 0; i < 9; i++) leafBlade(t, i * 0.7, 0.2 + (i % 3) * 0.04, 0.24 + (i % 2) * 0.06, 0.05);
      });
    else if (q === 1) {
      m.part(
        'moss',
        (t) => {
          ball(t, 0, 0.36, 0, 0.09, 1.7, 9, 6);
          ball(t, 0.11, 0.4, 0, 0.045, 1.5, 7, 4);
          ball(t, -0.1, 0.33, 0, 0.04, 1.4, 7, 4);
        },
        { gloss: 0.2 },
      );
      m.part('two', (t) => ball(t, 0, 0.52, 0, 0.035, 0.8, 7, 4));
    } else if (q === 2) {
      m.part('leaf', (t) => ball(t, 0, 0.36, 0, 0.17, 0.9, 9, 6), { crease: 20 });
      m.part('two', (t) => {
        for (let i = 0; i < 7; i++) {
          const a = i * 2.4;
          const v = 0.2 + (i % 3) * 0.4;
          ball(t, cos(a) * cos(v) * 0.165, 0.36 + sin(v) * 0.15, sin(a) * cos(v) * 0.165, 0.032, 1, 6, 4);
        }
      });
    } else if (q === 3)
      m.part(
        'meadow',
        (t) => {
          for (let i = 0; i < 7; i++) {
            const a = i * 0.9;
            pipe(
              t,
              bend(
                [0, 0.2, 0],
                [cos(a) * 0.03, 0.42, sin(a) * 0.03],
                [cos(a) * 0.12, 0.5 - (i % 3) * 0.05, sin(a) * 0.12],
                4,
              ),
              [0.026, 0.022, 0.016, 0.01, 0.003],
              4,
            );
          }
        },
        { gloss: 0.4 },
      );
    else {
      m.part('oak', (t) => pipe(t, [v(0, 0.2, 0), v(0.01, 0.36, 0)], 0.016, 5));
      m.part(
        'leaf',
        (t) => {
          ball(t, 0.01, 0.46, 0, 0.14, 1, 9, 6);
        },
        { crease: 20 },
      );
      m.part('marigold', (t) => {
        for (let i = 0; i < 5; i++)
          ball(t, cos(i * 1.9) * 0.13, 0.42 + (i % 3) * 0.05, sin(i * 1.9) * 0.13, 0.026, 1, 6, 4);
      });
    }
  });
}

function leafBlade(t: Tris, a: number, y: number, out: number, w: number): void {
  const [c, s] = [cos(a), sin(a)];
  const at = (r: number, h: number, q: number): V3 => [c * r - s * q, h, s * r + c * q];
  const rows: [number, number, number][] = [
    v(0.02, y, 0.012),
    v(out * 0.45, y + 0.16, w),
    v(out * 0.85, y + 0.14, w * 0.8),
    v(out * 1.15, y + 0.02, 0.004),
  ];
  for (let i = 0; i + 1 < rows.length; i++) {
    const [p, q] = [rows[i]!, rows[i + 1]!];
    facing(
      t,
      [at(p[0], p[1], -p[2]), at(q[0], q[1], -q[2]), at(q[0], q[1], q[2]), at(p[0], p[1], p[2])],
      [0, 1, 0],
    );
    facing(
      t,
      [
        at(p[0], p[1] - 0.004, -p[2]),
        at(q[0], q[1] - 0.004, -q[2]),
        at(q[0], q[1] - 0.004, q[2]),
        at(p[0], p[1] - 0.004, p[2]),
      ],
      [0, -1, 0],
    );
  }
}

export const plant = piece({
  id: 'in_plant',
  name: 'Pot plant',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 0.9, 0.2, 2.2, 0.1), kind: count('Kind', 0, 0, 19) },
  build(o, m) {
    pot(m, o.kind, o.h);
  },
});

// ---- the fire

export const fireplace = piece({
  id: 'in_fireplace',
  name: 'Fireplace',
  shelf: 'fun',
  zero: 'back',
  params: {
    skin: skin('brick'),
    top: skin('wood', 'Shelf'),
    bent: yes('Leaning chimney', false),
    on: pick('On the shelf', ['clock', 'things', 'candles'], 'clock'),
  },
  build(o, m) {
    const [w, h, d] = [1.5, 1.12, 0.5];
    m.part(
      o.skin,
      (t) => {
        soft(t, -w / 2, -0.42, 0, h, -d, 0, 0.025);
        soft(t, 0.42, w / 2, 0, h, -d, 0, 0.025);
        soft(t, -w / 2, w / 2, 0.82, h, -d + 0.01, 0, 0.025);
      },
      { gloss: 0.1 },
    );
    m.part(`${o.skin}+`, (t) => {
      // Bricks that catch the light, here and there.
      for (const [x, y] of [
        [-0.62, 0.2],
        [-0.55, 0.56],
        [0.6, 0.36],
        [0.55, 0.74],
        [-0.2, 0.96],
        [0.25, 0.97],
        [0.62, 0.98],
        [-0.64, 0.9],
      ] as const)
        soft(t, x - 0.1, x + 0.1, y, y + 0.09, -d - 0.012, -d + 0.02, 0.012);
      // Its arch.
      for (let i = 0; i < 7; i++) {
        const x = -0.36 + i * 0.12;
        soft(t, x - 0.05, x + 0.05, 0.76, 0.9, -d - 0.015, -d + 0.04, 0.012);
      }
    });
    m.part(
      'soot',
      (t) => {
        box(t, -0.42, 0.42, 0, 0.84, -0.06, -0.02, ['z+']);
        for (const s of [-1, 1])
          facing(
            t,
            [
              v(s * 0.419, 0, -d + 0.02),
              v(s * 0.419, 0.82, -d + 0.02),
              v(s * 0.419, 0.82, -0.05),
              v(s * 0.419, 0, -0.05),
            ],
            [-s, 0, 0],
          );
        facing(
          t,
          [
            v(-0.42, 0.819, -d + 0.02),
            v(0.42, 0.819, -d + 0.02),
            v(0.42, 0.819, -0.05),
            v(-0.42, 0.819, -0.05),
          ],
          [0, -1, 0],
        );
      },
      { crease: 0 },
    );
    m.part('stone', (t) => soft(t, -0.85, 0.85, 0, 0.06, -d - 0.4, 0, 0.02), { casts: false });
    // The chimney breast, up to the roof: crooked in a cottage whose chimney is.
    m.part(
      o.skin,
      (t) => {
        const b = o.bent ? 0.16 : 0;
        const [y0, y1] = [h, m.high - 0.01];
        const at = (s: number, v: number, z: number): V3 => [
          s * (0.55 - v * 0.17) + b * v * v,
          y0 + (y1 - y0) * v,
          z,
        ];
        const n = o.bent ? 4 : 1;
        for (let i = 0; i < n; i++) {
          const [v0, v1] = [i / n, (i + 1) / n];
          facing(t, [at(-1, v0, -0.36), at(1, v0, -0.36), at(1, v1, -0.36), at(-1, v1, -0.36)], [0, 0, -1]);
          for (const s of [-1, 1])
            facing(t, [at(s, v0, -0.36), at(s, v0, 0), at(s, v1, 0), at(s, v1, -0.36)], [s, 0, 0]);
        }
        facing(t, [at(-1, 1, -0.36), at(1, 1, -0.36), at(1, 1, 0), at(-1, 1, 0)], [0, 1, 0]);
      },
      { crease: 30, gloss: 0.1 },
    );
    m.part(o.top, (t) => soft(t, -w / 2 - 0.1, w / 2 + 0.1, h, h + 0.09, -d - 0.1, 0, 0.025), {
      gloss: 0.45,
    });
    m.at({ at: [0, h + 0.09, -0.4] }, () => {
      if (o.on === 'candles') for (const x of [-0.5, -0.3, 0.5]) candle(m, x, 0, 0, 0.12 + Math.abs(x) * 0.1);
      else if (o.on === 'things')
        for (const [x, k] of [
          [-0.55, 0],
          [-0.2, 6],
          [0.2, 5],
          [0.55, 1],
        ] as const)
          m.at({ at: [x, 0, 0] }, () => trinket(m, k, 0.24));
      else {
        m.at({ at: [0, 0, 0] }, () => alarm(m));
        for (const x of [-0.55, 0.55]) m.at({ at: [x, 0, 0] }, () => trinket(m, x < 0 ? 0 : 6, 0.24));
      }
    });
    fire(m, 0, 0.06, -0.26, true);
  },
});

/** A fire on its logs: a tap lights it and puts it out. */
export function fire(m: RoomMaker, x: number, y: number, z: number, on: boolean, k = 1): void {
  m.part('walnut', (t) => {
    pipe(
      t,
      [v(x - 0.26 * k, y + 0.05 * k, z - 0.06 * k), v(x + 0.24 * k, y + 0.07 * k, z + 0.05 * k)],
      0.05 * k,
      7,
    );
    pipe(
      t,
      [v(x - 0.22 * k, y + 0.06 * k, z + 0.08 * k), v(x + 0.26 * k, y + 0.05 * k, z - 0.07 * k)],
      0.045 * k,
      7,
    );
  });
  m.toy({ name: 'fire', sound: 'fire', on, says: [] }, () => {
    const tongues: [number, number, number, string][] = [
      [-0.12, 0.3, 0.075, 'flame'],
      [0.1, 0.36, 0.085, 'flame'],
      [0, 0.46, 0.1, 'marigold'],
      [-0.03, 0.26, 0.06, 'neonyellow'],
      [0.17, 0.2, 0.05, 'neonyellow'],
      [-0.19, 0.18, 0.05, 'marigold'],
    ];
    for (const [dx, h, r, c] of tongues)
      m.move({ k: 'flicker', at: [x + dx * k, y + 0.05 * k, z], by: 0.2, rate: 0.55 + Math.abs(dx) }, () =>
        m.part(
          c,
          (t) =>
            lathe(
              t,
              [
                p(0, y + 0.03 * k),
                p(r * k, y + 0.1 * k),
                p(r * 0.75 * k, y + 0.05 * k + h * 0.45 * k),
                p(r * 0.25 * k, y + h * 0.8 * k),
                p(0, y + 0.06 * k + h * k),
              ],
              7,
              x + dx * k,
              z - (c === 'neonyellow' ? 0.06 * k : 0),
            ),
          { glow: 1, casts: false },
        ),
      );
    m.lamp([x, y + 0.3 * k, z - 0.4 * k], 'flame', 1.5 * k, 4.6 * k);
  });
}

export function candle(m: RoomMaker, x: number, y: number, z: number, h: number, power = 0.3): void {
  m.part('brass', (t) => drum(t, x, z, y, y + 0.015, 0.05, 10, 0.004), { gloss: 1 });
  m.part('cream2', (t) => drum(t, x, z, y + 0.012, y + h, 0.022, 8, 0.005));
  m.toy({ name: 'candle', sound: 'match', dusk: true }, () => {
    m.move({ k: 'flicker', at: [x, y + h, z], by: 0.2, rate: 1 }, () =>
      m.part('flame', (t) => lathe(t, [p(0, y + h), p(0.014, y + h + 0.02), p(0, y + h + 0.06)], 6, x, z), {
        glow: 1,
        casts: false,
      }),
    );
    m.lamp([x, y + h + 0.05, z], 'flame', power, 1.4 + 2 * power);
  });
}

// ---- animals

/** A cat sitting up, `c` its coat, its tail to one side. */
export function catSitting(m: RoomMaker, c: string): void {
  m.part(
    c,
    (t) => {
      lathe(t, [p(0, 0), p(0.1, 0), p(0.115, 0.06), p(0.09, 0.17), p(0.05, 0.25), p(0, 0.26)], 10);
      ball(t, 0, 0.3, -0.03, 0.085, 0.92, 10, 6);
      for (const s of [-1, 1]) {
        lathe(t, [p(0.034, 0.36), p(0, 0.42)], 5, s * 0.048, -0.02);
        ball(t, s * 0.045, 0.02, -0.095, 0.03, 0.8, 6, 4);
      }
    },
    { gloss: 0.1 },
  );
  m.move({ k: 'swing', axis: [0, 1, 0], at: [0.02, 0, 0.08], by: 0.3, every: 3.4 }, () =>
    m.part(
      c,
      (t) =>
        pipe(
          t,
          bend([0.02, 0.03, 0.08], [0.2, 0.02, 0.14], [0.22, 0.12, 0.02], 5),
          [0.03, 0.028, 0.024, 0.02],
          6,
        ),
      { gloss: 0.1 },
    ),
  );
  m.part('snow', (t) => {
    ball(t, 0, 0.275, -0.095, 0.034, 0.75, 7, 4);
    ball(t, 0, 0.13, -0.075, 0.05, 1.5, 7, 4);
  });
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.034, 0.315, -0.105, 0.011, 1.4, 5, 3);
    },
    { gloss: 1 },
  );
  m.part('coral', (t) => ball(t, 0, 0.288, -0.128, 0.009, 0.8, 5, 3));
}

export const cat = piece({
  id: 'in_cat',
  name: 'Cat',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { skin: skin('ginger'), pose: pick('Doing', ['asleep', 'sitting', 'stretched'], 'asleep') },
  build(o, m) {
    const c = o.skin;
    const says = ['Mrrp.', 'It opens one eye.', 'Purring. Like a small tractor.'];
    m.toy({ name: 'cat', kind: 'once', secs: 2, sound: 'meow', says }, () => {
      // It likes you. It won't be told so, but there it is.
      m.far(() => {
        for (let i = 0; i < 4; i++)
          m.passes(
            [(i % 2 ? 0.28 : -0.28) * (1 + i * 0.2), 0.95, 0],
            () =>
              m.part('tomato', (t) => board(t, heart(0.21, 0, 0.3), -0.16, 0.035, 0.008), {
                gloss: 0.8,
                glow: 0.35,
                casts: false,
              }),
            { after: 0.1 + i * 0.3, lasts: 0.95 },
          );
      });
      if (o.pose === 'sitting') return catSitting(m, c);
      if (o.pose === 'stretched') {
        m.part(c, (t) => {
          soft(t, -0.3, 0.2, 0, 0.13, -0.09, 0.09, 0.06);
          ball(t, 0.26, 0.1, -0.02, 0.085, 0.9, 10, 6);
          for (const s of [-1, 1]) lathe(t, [p(0.032, 0.16), p(0, 0.22)], 5, 0.25, -0.02 + s * 0.05);
          pipe(t, bend([-0.28, 0.06, 0], [-0.45, 0.02, 0.1], [-0.5, 0.05, 0.24], 5), [0.03, 0.022], 6);
          for (const z of [-0.05, 0.05]) pipe(t, [v(0.16, 0.03, z), v(0.42, 0.025, z - 0.02)], 0.026, 5);
        });
        return;
      }
      // Curled up like a bun, and breathing.
      m.move(
        { k: 'flicker', at: [0, 0, 0], by: 0.012, rate: 0.12 },
        () => {
          m.part(
            c,
            (t) => {
              lathe(t, [p(0, 0), p(0.18, 0), p(0.225, 0.06), p(0.19, 0.14), p(0.09, 0.17), p(0, 0.17)], 12);
              ball(t, -0.12, 0.12, -0.13, 0.085, 0.85, 10, 6);
              for (const s of [-1, 1]) lathe(t, [p(0.032, 0.17), p(0, 0.23)], 5, -0.12 + s * 0.05, -0.12);
            },
            { gloss: 0.1 },
          );
          m.part(`${c}-`, (t) => {
            pipe(
              t,
              bend([0.18, 0.06, 0.1], [0.2, 0.04, -0.24], [-0.06, 0.05, -0.2], 6),
              [0.034, 0.034, 0.03, 0.026, 0.02],
              6,
            );
          });
          m.part('snow', (t) => ball(t, -0.12, 0.1, -0.2, 0.03, 0.7, 6, 4));
        },
        false,
      );
    });
  },
});

/** Up and down on the spot, and once round after his own tail; a sleeper stays where he is. (2.4 s: he lands as he was.) */
function hopping(m: RoomMaker, still: boolean, make: () => void): void {
  if (still) return make();
  m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 1 / 2.4 }, () =>
    m.move({ k: 'bob', way: [0, 0.36, 0], every: 0.48 }, make),
  );
}

export const dog = piece({
  id: 'in_dog',
  name: 'Dog',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: {
    skin: skin('oak'),
    spots: yes('Spots', false),
    pose: pick('Doing', ['sitting', 'asleep'], 'sitting'),
    basket: yes('In a basket', false),
  },
  build(o, m) {
    const c = o.skin;
    if (o.basket) {
      m.part('crust', (t) =>
        lathe(t, [p(0, 0.02), p(0.36, 0.02), p(0.42, 0.15), p(0.38, 0.16), p(0.33, 0.06), p(0, 0.06)], 16),
      );
      m.part('two', (t) => drum(t, 0, 0, 0.05, 0.1, 0.33, 14, 0.03));
    }
    const y = o.basket ? 0.09 : 0;
    m.toy(
      {
        name: 'dog',
        kind: 'once',
        secs: 2.4,
        sound: 'woof',
        says: [
          'Woof.',
          'Best visitor all day. He says that to everybody.',
          'He would like the ball. There is no ball.',
        ],
      },
      () =>
        hopping(m, o.pose === 'asleep', () =>
          m.at({ at: [0, y, 0] }, () => {
            if (o.pose === 'asleep') {
              // What he is dreaming of. It is as big as he is.
              m.appear(
                [0.24, 0.2, -0.05],
                () => {
                  m.part(
                    'snow',
                    (t) => {
                      ball(t, 0.22, 0.31, -0.05, 0.04, 1, 7, 4);
                      ball(t, 0.17, 0.43, -0.04, 0.065, 1, 8, 5);
                      ball(t, -0.02, 0.76, 0, 0.3, 0.75, 13, 8);
                    },
                    { casts: false, glow: 0.2 },
                  );
                  m.part('crust', (t) => {
                    pipe(t, [v(-0.14, 0.7, -0.29), v(0.1, 0.82, -0.29)], 0.03, 6);
                    for (const [bx, by] of [
                      [-0.18, 0.72],
                      [-0.13, 0.65],
                      [0.09, 0.87],
                      [0.14, 0.8],
                    ] as const)
                      ball(t, bx, by, -0.29, 0.045, 1, 7, 4);
                  });
                },
                { after: 0.15, lasts: 2.1 },
              );
              m.part(c, (t) => {
                soft(t, -0.26, 0.2, 0, 0.17, -0.13, 0.13, 0.08);
                ball(t, 0.24, 0.1, -0.08, 0.1, 0.9, 10, 6);
                soft(t, 0.26, 0.4, 0.03, 0.11, -0.16, -0.05, 0.035);
              });
              m.part(o.spots ? 'black' : `${c}--`, (t) => {
                ball(t, 0.2, 0.12, 0.02, 0.05, 1.3, 6, 4);
                ball(t, 0.4, 0.09, -0.105, 0.02, 1, 6, 4);
              });
              m.part('ink', (t) => box(t, 0.28, 0.32, 0.12, 0.126, -0.168, -0.15), { casts: false });
              if (o.spots)
                spots(m, [
                  v(-0.1, 0.165, -0.04),
                  v(0.05, 0.168, 0.05),
                  v(-0.2, 0.15, 0.06),
                  v(-0.05, 0.1, -0.13),
                  v(0.12, 0.12, -0.125),
                ]);
              return;
            }
            m.part(c, (t) => {
              lathe(t, [p(0, 0), p(0.14, 0), p(0.16, 0.09), p(0.125, 0.26), p(0.09, 0.4), p(0, 0.42)], 10);
              ball(t, 0, 0.5, -0.05, 0.125, 0.95, 11, 6);
              soft(t, -0.055, 0.055, 0.42, 0.51, -0.24, -0.1, 0.04);
              for (const s of [-1, 1]) {
                pipe(t, [v(s * 0.07, 0.26, -0.09), v(s * 0.075, 0.02, -0.13)], [0.045, 0.038], 6);
                ball(t, s * 0.08, 0.025, -0.15, 0.045, 0.7, 7, 4);
              }
            });
            m.part(o.spots ? 'black' : `${c}--`, (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.12, 0.49, -0.02, 0.045, 1.8, 7, 5);
              ball(t, 0, 0.5, -0.235, 0.025, 0.9, 7, 4);
            });
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.05, 0.545, -0.155, 0.015, 1.3, 6, 4);
              },
              { gloss: 1 },
            );
            if (o.spots)
              spots(m, [
                v(0.09, 0.3, -0.07),
                v(-0.1, 0.2, -0.09),
                v(-0.03, 0.34, -0.09),
                v(0.13, 0.13, -0.03),
                v(-0.13, 0.36, 0.01),
                v(0.05, 0.6, -0.08),
              ]);
            m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0.12], by: 0.6, every: 0.42 }, () =>
              m.part(c, (t) =>
                pipe(t, bend([0, 0.06, 0.13], [0, 0.08, 0.3], [0, 0.24, 0.33], 4), [0.03, 0.024, 0.016], 6),
              ),
            );
            m.part('tomato', (t) => lathe(t, [p(0.104, 0.36), p(0.112, 0.38), p(0.1, 0.4)], 10));
          }),
        ),
    );
  },
});

function spots(m: RoomMaker, at: readonly V3[]): void {
  m.part('black', (t) => {
    at.forEach(([x, y, z], i) => ball(t, x, y, z, 0.026 + (i % 3) * 0.008, 0.8, 7, 4));
  });
}

export const birdcage = piece({
  id: 'in_birdcage',
  name: 'Birdcage',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('sunflower', 'Bird') },
  build(o, m) {
    m.part(
      'brass',
      (t) => {
        lathe(t, [p(0, 0), p(0.2, 0), p(0.18, 0.03), p(0.02, 0.06), p(0.016, 0.95), p(0, 0.95)], 12);
        drum(t, 0, 0, 0.94, 0.99, 0.24, 16, 0.012);
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6;
          const [c, s] = [cos(a) * 0.22, sin(a) * 0.22];
          pipe(t, [v(c, 0.98, s), v(c, 1.3, s), v(c * 0.7, 1.44, s * 0.7), v(0, 1.52, 0)], 0.006, 3);
        }
        hoop(t, 0, 1.3, 0, 0.22, 0.007, 16, 4);
        hoop(t, 0, 1.57, 0, 0.03, 0.006, 8, 4);
      },
      { gloss: 1 },
    );
    m.toy(
      {
        name: 'bird',
        kind: 'once',
        secs: 2,
        sound: 'tweet',
        says: ['Who’s a pretty boy? You are.', 'It says a word it learnt from Dad.'],
      },
      () => {
        m.part('wood', (t) => pipe(t, [v(-0.13, 1.14, 0), v(0.13, 1.14, 0)], 0.009, 5));
        m.move({ k: 'bob', way: [0, 0.045, 0], every: 0.3 }, () => {
          m.part(o.skin, (t) => {
            ball(t, 0, 1.2, 0, 0.055, 1.2, 8, 5);
            ball(t, 0, 1.28, -0.02, 0.04, 1, 8, 5);
            soft(t, -0.015, 0.015, 1.13, 1.17, 0.03, 0.14, 0.01);
          });
          m.part('marigold', (t) => lathe(t, [p(0.012, 1.275), p(0, 1.29)], 5, 0, -0.063));
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.024, 1.292, -0.05, 0.006, 1, 5, 3);
            },
            { gloss: 1 },
          );
        });
      },
    );
  },
});

export const aquarium = piece({
  id: 'in_aquarium',
  name: 'Fish tank',
  shelf: 'pets',
  zero: 'back',
  params: { w: size('Width', 1.1, 0.6, 3, 0.1), stand: yes('On a stand', true), skin: skin('wood', 'Stand') },
  build(o, m) {
    const w = o.w;
    const y = o.stand ? 0.6 : 0;
    const [h, d] = [0.55, 0.42];
    if (o.stand) chestOf(m, w, 0.6, d, o.skin, 1);
    m.part('butter', (t) => box(t, -w / 2 + 0.02, w / 2 - 0.02, y, y + 0.06, -d + 0.02, -0.02));
    m.part('leaf', (t) => {
      for (let i = 0; i < Math.round(w * 5); i++) {
        const x = -w / 2 + 0.1 + (i * (w - 0.2)) / Math.round(w * 5);
        const l = 0.2 + speck(i, 5) * 0.18;
        pipe(
          t,
          bend(
            [x, y + 0.05, -0.1 - speck(i, 2) * 0.12],
            [x + 0.05, y + l * 0.6, -0.15],
            [x - 0.02, y + 0.05 + l, -0.14],
            3,
          ),
          [0.014, 0.012, 0.008, 0.003],
          4,
        );
      }
    });
    m.part('coral', (t) => {
      dome(t, w * 0.25, y + 0.05, -d * 0.45, 0.09, 0.1, 9, 3);
      ball(t, w * 0.25, y + 0.16, -d * 0.45, 0.05, 1, 7, 4);
    });
    m.toy(
      {
        name: 'fish',
        kind: 'once',
        secs: 4,
        sound: 'bubbles',
        says: ['The orange one is called Admiral.', 'They have been round nine hundred times today.'],
      },
      () => {
        const fish: [string, number, number, number][] = [
          ['marigold', 0.3, 0.16, 5.2],
          ['neonblue', 0.42, 0.26, 6.7],
          ['tomato', 0.2, 0.3, 8.1],
        ];
        for (const [c, up, z, every] of fish)
          m.move(
            { k: 'swing', axis: [0, 1, 0], at: [0, y + up, -d / 2], by: 0.06, every: 0.5 },
            () =>
              m.move(
                { k: 'bob', way: [w * 0.55, 0.04, 0], every, phase: up },
                () =>
                  m.part(
                    c,
                    (t) => {
                      const x = -w * 0.3;
                      ball(t, x, y + up, -z, 0.045, 0.75, 8, 5);
                      board(
                        t,
                        [p(x - 0.035, y + up), p(x - 0.1, y + up + 0.04), p(x - 0.1, y + up - 0.04)],
                        -z - 0.006,
                        0.012,
                      );
                    },
                    { gloss: 0.9, glow: 0.15 },
                  ),
                false,
              ),
            false,
          );
        m.move(
          { k: 'flicker', at: [w * 0.25, y + 0.2, -d * 0.45], by: 0.2, rate: 0.6, rise: 0.3 },
          () =>
            m.part(
              'snow',
              (t) => {
                ball(t, w * 0.25, y + 0.2, -d * 0.45, 0.014, 1, 6, 4);
                ball(t, w * 0.25 + 0.03, y + 0.23, -d * 0.43, 0.01, 1, 5, 3);
              },
              { casts: false },
            ),
          false,
        );
      },
    );
    m.part('pool', (t) => soft(t, -w / 2, w / 2, y, y + h, -d, 0, 0.02), {
      clear: true,
      gloss: 1,
      glow: 0.12,
    });
    m.part(
      'ink',
      (t) => {
        soft(t, -w / 2 - 0.01, w / 2 + 0.01, y + h, y + h + 0.06, -d - 0.01, 0, 0.012);
      },
      { gloss: 0.5 },
    );
    m.lamp([0, y + h - 0.05, -d / 2 - 0.2], 'neonblue', 0.5, 2.2);
  },
});
