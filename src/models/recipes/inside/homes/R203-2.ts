import { catSitting } from '../../../kit/shelves/insideHome';
import { count, pick, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import type { RoomMaker } from '../../../../inside/maker';
import {
  bend,
  board,
  cos,
  facing,
  heart,
  p,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
  type P2,
  type V3,
} from '../../../../inside/shapes';
import { beast, flat, matt, satin } from './_tower';

const SIGNS = ['star', 'heart', 'moon', 'boat', 'apple', 'house', 'cup', 'fish', 'sun', 'plain'] as const;
type Sign = (typeof SIGNS)[number];
const INKS = ['tomato', 'lagoon', 'sunflower', 'leaf', 'plum', 'navy'] as const;

/** What is on a block's face: no letter anybody can read, for whoever stacked these can't either. */
function sign(of: Sign, k: number): P2[][] {
  const at = (l: [number, number][]): P2[] => l.map(([x, y]) => p(x * k, y * k));
  switch (of) {
    case 'star':
      return [star(5, k, k * 0.46)];
    case 'heart':
      return [heart(k * 1.9, 0, 0)];
    case 'moon': {
      const out: P2[] = [];
      for (let i = 0; i <= 10; i++)
        out.push(p(cos(0.9 + i * 0.45) * k * 0.95 + k * 0.1, sin(0.9 + i * 0.45) * k * 0.95));
      for (let i = 8; i >= 0; i--)
        out.push(p(cos(1.35 + i * 0.45) * k * 0.68 + k * 0.42, sin(1.35 + i * 0.45) * k * 0.68));
      return [out];
    }
    case 'boat':
      return [
        at([
          [-0.95, -0.3],
          [-0.6, -0.8],
          [0.6, -0.8],
          [0.95, -0.3],
        ]),
        at([
          [-0.05, -0.2],
          [-0.05, 0.95],
          [-0.75, -0.2],
        ]),
        at([
          [0.1, -0.2],
          [0.1, 0.7],
          [0.65, -0.2],
        ]),
      ];
    case 'apple':
      return [
        round(14, k * 0.75, 0, -k * 0.12, 0.92),
        at([
          [-0.06, 0.5],
          [0.06, 0.5],
          [0.16, 0.95],
          [0.03, 0.95],
        ]),
      ];
    case 'house':
      return [
        at([
          [-0.65, -0.8],
          [0.65, -0.8],
          [0.65, 0.1],
          [-0.65, 0.1],
        ]),
        at([
          [-0.9, 0.16],
          [0.9, 0.16],
          [0, 0.95],
        ]),
      ];
    case 'cup':
      return [
        at([
          [-0.55, -0.7],
          [0.4, -0.7],
          [0.6, 0.5],
          [-0.75, 0.5],
        ]),
        at([
          [0.62, 0.35],
          [0.95, 0.3],
          [0.95, -0.25],
          [0.52, -0.35],
          [0.54, -0.18],
          [0.78, -0.12],
          [0.78, 0.15],
          [0.6, 0.2],
        ]),
      ];
    case 'fish':
      return [
        round(14, k * 0.62, k * 0.15, 0, 0.72),
        at([
          [-0.35, 0],
          [-0.95, 0.5],
          [-0.95, -0.5],
        ]),
      ];
    case 'sun':
      return [star(10, k * 0.98, k * 0.68)];
    default:
      return [];
  }
}

/** One wooden block: `s` across (`h` high), painted rims, a picture on each side that is seen. Its foot is at y 0. */
function block(m: RoomMaker, s: number, ink: string, of: Sign, h = s, o: { glow?: boolean } = {}): void {
  const a = s / 2;
  m.part('birch', (t) => soft(t, -a, a, 0, h, -a, a, s * 0.06), { gloss: 0.35 });
  const e = s * 0.085;
  const rim = (t: number[], w: number, t0: number) => {
    // (A frame lying on the face at z = −a.)
    const z = -a - 0.006;
    const put = (x0: number, x1: number, y0: number, y1: number) =>
      facing(
        t,
        [v(x0, h / 2 + y0, z), v(x1, h / 2 + y0, z), v(x1, h / 2 + y1, z), v(x0, h / 2 + y1, z)],
        [0, 0, -1],
      );
    put(-w, w, t0 - e, t0);
    put(-w, w, -t0, -t0 + e);
    for (const k of [-1, 1]) put(Math.min(k * w, k * (w - e)), Math.max(k * w, k * (w - e)), -t0 + e, t0 - e);
  };
  const [w, t0] = [a - s * 0.07, h / 2 - s * 0.07];
  const k = Math.min(w, t0) * 0.6;
  const face = () => {
    m.part(ink, (t) => rim(t, w, t0), flat);
    if (h > s * 0.45)
      m.at({ at: [0, h / 2, 0] }, () =>
        m.part(
          ink,
          (t) => sign(of, k).forEach((q) => board(t, q, -a - 0.012, 0.014)),
          o.glow ? { glow: 0.9, casts: false } : flat,
        ),
      );
  };
  face();
  m.at({ deg: 90 }, face);
  // Its top.
  m.part(
    ink,
    (t) => {
      const y = h + 0.006;
      const put = (x0: number, x1: number, z0: number, z1: number) =>
        facing(t, [v(x0, y, z0), v(x1, y, z0), v(x1, y, z1), v(x0, y, z1)], [0, 1, 0]);
      put(-w, w, w - e, w);
      put(-w, w, -w, -w + e);
      put(-w, -w + e, -w + e, w - e);
      put(w - e, w, -w + e, w - e);
    },
    flat,
  );
}

/** A single one, for wherever it was left. */
export const one = piece({
  id: 'in_r203_2_block',
  name: 'Toy block',
  shelf: 'fun',
  zero: 'middle',
  params: {
    s: size('How big', 0.5, 0.3, 1.2, 0.02),
    of: pick('Picture', SIGNS, 'star'),
    ink: skin('tomato'),
  },
  build(o, m) {
    block(m, o.s, o.ink, o.of);
  },
});

/** The tower in the corner, taller than its builder, who is on a chair, and has one more. */
export const tower = piece({
  id: 'in_r203_2_tower',
  name: 'Tower, nearly finished',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.solid(-0.5, 0.5, -0.5, 0.5, 3);
    const sizes: [number, string, Sign, number][] = [
      [0.95, 'tomato', 'house', 6],
      [0.82, 'lagoon', 'sun', -14],
      [0.7, 'plum', 'fish', 10],
      [0.58, 'leaf', 'cup', -20],
      [0.46, 'navy', 'moon', 16],
    ];
    m.toy(
      {
        name: 'tower',
        kind: 'once',
        secs: 3,
        sound: 'creak',
        says: [
          'Don’t breathe.',
          'It’s meant to do that.',
          'He says it’s nearly the right height for a tower.',
        ],
      },
      () => {
        const next = (i: number, y: number): void => {
          const q = sizes[i];
          if (!q) return;
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [0, y, 0], by: 0.028, every: 1.5, phase: i * 0.06 },
            () => {
              m.at({ at: [((i * 7) % 3) * 0.03 - 0.03, y, 0], deg: q[3] }, () => block(m, q[0], q[1], q[2]));
              next(i + 1, y + q[0]);
            },
          );
        };
        next(0, 0);
      },
    );
    // Its builder.
    m.at({ at: [-1.12, 0, -0.1], deg: -78 }, () => {
      m.solid(-0.24, 0.24, -0.24, 0.24, 0.9);
      m.part(
        'coral',
        (t) => {
          soft(t, -0.23, 0.23, 1.2, 1.28, -0.23, 0.23, 0.03);
          for (const x of [-1, 1])
            for (const z of [-1, 1])
              pipe(t, [v(x * 0.18, 1.22, z * 0.18), v(x * 0.25, 0, z * 0.25)], 0.028, 6);
          for (const y of [0.4, 0.8])
            for (const s of [-1, 1]) {
              pipe(t, [v(-0.22, y, s * 0.21), v(0.22, y, s * 0.21)], 0.018, 5);
            }
        },
        satin,
      );
      m.at({ at: [0, 1.27, 0] }, () => {
        beast(m, { c: 'ginger', belly: 'butter', ears: 'round', inner: 'butter', arms: 'up', s: 1.25 });
        m.part(
          'lagoon',
          (t) => {
            pipe(t, [v(-0.19, 0.35, -0.17), v(0, 0.3, -0.24), v(0.19, 0.35, -0.17)], 0.035, 6);
          },
          matt,
        );
        m.toy(
          {
            name: 'builder',
            kind: 'once',
            secs: 2,
            sound: 'tap',
            says: ['One more.', 'He has been on “one more” since Tuesday.'],
          },
          () =>
            m.move({ k: 'bob', way: [0, 0.12, -0.04], every: 1 }, () =>
              m.at({ at: [0, 0.82, -0.12], deg: 12 }, () => block(m, 0.36, 'sunflower', 'star')),
            ),
        );
      });
    });
  },
});

/** The one that tips over. Somebody's cat rolls out. */
export const tipper = piece({
  id: 'in_r203_2_tipper',
  name: 'Block with a cat in it',
  shelf: 'pets',
  zero: 'middle',
  params: { s: size('How big', 0.84, 0.6, 1.1, 0.02), cat: skin('ginger', 'Cat') },
  build(o, m) {
    const s = o.s;
    m.toy(
      {
        name: 'wobbly block',
        sound: 'thump',
        says: ['C is for him.', 'He was in the middle of something.', 'Again! Again! (That was the cat.)'],
      },
      () => {
        m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0, s / 2], by: 0.72 }, () =>
          m.at({ deg: 0 }, () => block(m, s, 'plum', 'apple')),
        );
        m.move({ k: 'open', way: [-0.12, 0, -0.72] }, () =>
          m.at({ at: [0, 0, 0.1], deg: 20, scale: 1.7 }, () =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.07, every: 0.7 }, () =>
              catSitting(m, o.cat),
            ),
          ),
        );
      },
    );
  },
});

/** A sofa of six. */
export const sofa = piece({
  id: 'in_r203_2_sofa',
  name: 'Block sofa',
  shelf: 'seats',
  zero: 'back',
  params: {},
  build(_o, m) {
    const row: [number, string, Sign][] = [
      [-0.62, 'lagoon', 'boat'],
      [0, 'tomato', 'heart'],
      [0.62, 'sunflower', 'cup'],
    ];
    for (const [x, c, of] of row) {
      m.at({ at: [x, 0, -0.62] }, () => block(m, 0.6, c, of, 0.4));
      m.at({ at: [x, 0.36, -0.2] }, () =>
        block(m, 0.6, INKS[(INKS.indexOf(c as 'tomato') + 3) % 6]!, 'plain', 0.56),
      );
    }
    for (const s of [-1, 1])
      m.at({ at: [s * 1.13, 0, -0.5] }, () => block(m, 0.42, 'leaf', s > 0 ? 'moon' : 'star', 0.62));
    m.part(
      'three',
      (t) => {
        for (const x of [-0.62, 0, 0.62]) soft(t, x - 0.28, x + 0.28, 0.39, 0.5, -0.9, -0.42, 0.05);
      },
      matt,
    );
    for (const x of [-0.4, 0.4]) m.place([x, 0.47, -0.62], 'rest', 'sit');
  },
});

/** Up to bed by blocks: five of them, each a bit more than the last, and the mattress on top. */
export const stairs = piece({
  id: 'in_r203_2_stairs',
  name: 'Bed on blocks, and stairs',
  shelf: 'beds',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    // (From its back left corner. The bed is on four; the stairs come up on its right.)
    const H = 0.8;
    const inks: [string, Sign][] = [
      ['tomato', 'star'],
      ['lagoon', 'fish'],
    ];
    for (let i = 0; i < 2; i++)
      for (let k = 0; k < 2; k++)
        m.at({ at: [-0.42 - i * 0.82, 0, -0.55 - k * 0.98] }, () =>
          block(m, 0.8, inks[i]![0], k ? inks[i]![1] : 'plain', H),
        );
    m.part('birch', (t) => soft(t, -1.68, 0, H, H + 0.07, -2, 0, 0.02), { gloss: 0.35 });
    m.at({ at: [-0.84, H + 0.06, -0.08] }, () => {
      const [w, l] = [1.54, 1.86];
      m.part(
        'snow',
        (t) => {
          soft(t, -w / 2, w / 2, 0, 0.16, -l, 0, 0.05);
          for (const x of [-0.38, 0.38]) soft(t, x - 0.28, x + 0.28, 0.14, 0.28, -0.42, -0.08, 0.06);
        },
        matt,
      );
      // A quilt of squares, each with its own idea.
      const skins = ['tomato', 'sunflower', 'lagoon', 'leaf'];
      for (let q = 0; q < 4; q++)
        m.part(
          skins[q]!,
          (t) => {
            for (let i = 0; i < 4; i++)
              for (let k = 0; k < 3; k++)
                if ((i + k * 2 + ((k / 2) | 0)) % 4 === q)
                  soft(
                    t,
                    -w / 2 - 0.02 + i * 0.395,
                    -w / 2 + 0.375 + i * 0.395,
                    0.05,
                    0.25,
                    -l - 0.02 + k * 0.4,
                    -l + 0.38 + k * 0.4,
                    0.05,
                  );
          },
          matt,
        );
      for (const x of [-0.38, 0.38]) m.place([x, 0.12, -l / 2], 'sleep', 'lie');
    });
    m.solid(-1.68, 0, -2, 0, H + 0.3);
    const steps: [number, string, Sign][] = [
      [0.27, 'sunflower', 'plain'],
      [0.54, 'plum', 'sun'],
      [0.81, 'leaf', 'house'],
    ];
    steps.forEach(([h, c, of], i) => {
      const z = -1.72 + i * 0.57;
      m.at({ at: [-1.98, 0, z] }, () => block(m, 0.55, c, of, h));
      m.step(-2.26, -1.7, z - 0.29, z + 0.29, h);
    });
  },
});

/** Lamps: the blocks' own pictures, lit from inside, as they are on the tower at night. */
export const lamp = piece({
  id: 'in_r203_2_lamp',
  name: 'Block lamps',
  shelf: 'lights',
  zero: 'middle',
  params: { n: count('Blocks', 2, 1, 3), of: pick('Picture', SIGNS, 'star'), ink: skin('bulb') },
  build(o, m) {
    const names: Sign[] = [o.of, 'heart', 'moon'];
    let y = 0;
    for (let i = 0; i < o.n; i++) {
      const s = 0.56 - i * 0.09;
      const at: V3 = [0, y, 0];
      m.toy(
        {
          name: 'block lamp',
          sound: 'click',
          dusk: true,
          says: ['The star’s on. That means it’s bedtime.', 'Click. Star. Click. Star.'],
          note: i * 4,
        },
        () =>
          m.at({ at, deg: i % 2 ? 14 : -8 }, () => {
            const a = s / 2;
            m.part(INKS[(i + 5) % 6]!, (t) => soft(t, -a, a, 0, s, -a, a, s * 0.06), { gloss: 0.4 });
            for (const deg of [0, 90, -90])
              m.at({ at: [0, s / 2, 0], deg }, () =>
                m.part(
                  'bulb',
                  (t) => sign(names[i]!, s * 0.3).forEach((q) => board(t, q, -a - 0.012, 0.014)),
                  { glow: 1, casts: false },
                ),
              );
            m.lamp([-0.1, s * 0.6, -a - 0.35], o.ink, 0.9, 4);
          }),
      );
      y += s;
    }
  },
});

/** What a push along a floor has left behind: crayon, round the whole room. */
export const crayon = piece({
  id: 'in_r203_2_crayon',
  name: 'Crayon on the wall',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('How long', 2.4, 0.6, 5, 0.1) },
  build(o, m) {
    const w = o.w;
    const line = (c: string, q: V3[]) => m.part(c, (t) => pipe(t, q, 0.014, 4), flat);
    m.toy(
      {
        name: 'crayon',
        kind: 'once',
        secs: 1,
        sound: 'scratch',
        says: ['Nobody knows who did it. It’s signed.', 'We’re keeping that bit.'],
      },
      () => {
        line(
          'tomato',
          Array.from({ length: 24 }, (_, i) => v(w / 2 - (i / 23) * w, 0.12 + 0.07 * sin(i * 1.9), -0.012)),
        );
        // The family: four pins, a dog, a tower.
        ['navy', 'lagoon', 'plum'].forEach((c, i) => {
          const [x, h] = [w * 0.28 - i * 0.3, 0.44 - i * 0.08];
          line(
            c,
            Array.from({ length: 11 }, (_, k) =>
              v(x + cos((k / 10) * 6.2832) * 0.07, 0.2 + h + sin((k / 10) * 6.2832) * 0.07, -0.012),
            ),
          );
          line(c, [v(x, 0.2 + h - 0.07, -0.012), v(x, 0.34, -0.012), v(x - 0.06, 0.24, -0.012)]);
          line(c, [v(x, 0.34, -0.012), v(x + 0.06, 0.24, -0.012)]);
          line(c, [v(x - 0.1, 0.48 - i * 0.03, -0.012), v(x + 0.1, 0.5 - i * 0.03, -0.012)]);
        });
        line('leaf', bend([-w * 0.2, 0.24, -0.012], [-w * 0.22, 0.75, -0.012], [-w * 0.24, 0.24, -0.012], 6));
        line(
          'sunflower',
          Array.from({ length: 12 }, (_, k) =>
            v(-w * 0.38 + cos((k / 11) * 6.2832) * 0.12, 0.72 + sin((k / 11) * 6.2832) * 0.12, -0.012),
          ),
        );
      },
    );
  },
});

/** The letter-block tower: built by somebody small, and lived in by people who are careful on the stairs. */
const room: RoomRecipe = {
  v: 1,
  id: 'R203-2',
  name: 'Letter-block tower',
  w: 9.4,
  d: 6.2,
  h: 3.6,
  floor: 'carpet',
  paper: 'dots',
  paint: {
    wall: 'shell',
    floor: 'mintice',
    floor2: 'mintice',
    wood: 'birch',
    trim: 'snow',
    one: 'lagoon',
    two: 'tomato',
    three: 'sunflower',
  },
  openings: [
    { kind: 'door', wall: 'front', along: 0.6, w: 1.1, h: 2.2, c: 'tomato' },
    { kind: 'window', wall: 'front', along: 3, w: 1.8, h: 1.3 },
    { kind: 'window', wall: 'back', along: -0.6, w: 1.7, h: 1.7, up: 1.35, bars: 'cross', c: 'sunflower' },
    { kind: 'window', wall: 'back', along: 1.6, w: 1.7, h: 1.7, up: 1.35, bars: 'cross', c: 'tomato' },
    { kind: 'window', wall: 'left', along: -0.5, w: 1.4, h: 1.2, up: 1.3, bars: 'cross', c: 'lagoon' },
  ],
  pieces: [
    { p: 'in_r203_2_stairs', at: [4.62, 0, 3.02] },
    { p: 'in_r203_2_sofa', at: [0.35, 0, 2.98] },
    { p: 'in_r203_2_tower', at: [-2.35, 0, 2.3], deg: 8 },
    { p: 'in_r203_2_tipper', at: [-1.25, 0, -0.15], deg: 16, o: { s: 0.86 } },
    { p: 'in_rug', at: [0.35, 0, 1.05], o: { w: 2.6, d: 1.7, kind: 'dots', a: 'sunflower', b: 'snow' } },
    { p: 'in_r203_2_block', at: [0.35, 0, 1.15], deg: 12, o: { s: 0.44, of: 'house', ink: 'navy' } },
    { p: 'in_r203_2_lamp', at: [1.95, 0, 2.55], deg: 10, o: { n: 2, of: 'star' } },
    { p: 'in_r203_2_lamp', at: [-2.45, 0, -2.45], deg: 24, o: { n: 2, of: 'sun' } },
    { p: 'in_r203_2_crayon', wall: ['left', -2.0, 0.15], o: { w: 1.6 } },
    { p: 'in_counter', wall: ['left', -0.3], o: { w: 1.5, skin: 'three', has: 'both' } },
    { nook: 'table', at: [2.35, 0, -1.35] },
    { p: 'in_pendant', at: [2.35, 0, -1.35], o: { kind: 'star', drop: 1.4, skin: 'three' } },
    { nook: 'bed', wall: ['right', 0.95] },
    { nook: 'bed', wall: ['right', -0.5] },
    { nook: 'fond', at: [-0.55, 0, -1.65], deg: 15 },
    { p: 'in_doormat', at: [0.6, 0, -2.7] },
  ],
};
export default room;
