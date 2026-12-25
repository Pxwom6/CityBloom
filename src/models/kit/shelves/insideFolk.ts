import { FACE } from '../../../data/people';
import { figureParts, JOINTS, PIVOT, type Build, type Wear } from '../../../inside/figure';
import { count, pick, piece, size, skin, yes } from '../../../inside/furniture';
import type { Motion, PartOptions, RoomMaker } from '../../../inside/maker';
import { ball, bend, cos, drum, facing, lathe, p, pipe, sin, soft, v, type V3 } from '../../../inside/shapes';

/**
 * Whoever is always in a room: one of the town's own people, standing, and the animals who mind its shops and works.
 * They are furniture (they never walk about); whoever lives or works there is put there by `who.ts`.
 */

const shiny: PartOptions = { gloss: 1 };
const matt: PartOptions = { gloss: 0 };

type Turned = Partial<Record<(typeof JOINTS)[number], readonly [forwards: number, out: number]>>;

/**
 * One of the town's own, their feet at 0, facing −z. `held` turns arms, legs and head (degrees); `moves` sets one of
 * those joints going, about itself. `colour`: another colour for each of theirs (a statue).
 */
export function person(
  m: RoomMaker,
  build: Build,
  held: Turned = {},
  moves: Partial<Record<(typeof JOINTS)[number], (at: V3) => Motion>> = {},
  waits?: boolean,
  colour: (c: string) => string = (c) => c,
): void {
  const parts = figureParts(build);
  JOINTS.forEach((name, j) => {
    const [lean, tip] = held[name] ?? [0, 0];
    const at = PIVOT[name];
    const own = () =>
      m.at({ at, lean, tip }, () =>
        m.at({ at: [-at[0], -at[1], -at[2]] }, () => {
          for (const { joint, part: q } of parts)
            if (joint === j)
              m.part(colour(q.c), (t) => t.push(...q.t), { gloss: q.gloss, glow: q.glow, casts: q.casts });
        }),
      );
    const how = moves[name];
    if (how) m.move(how(at), own, waits);
    else own();
  });
}
/** Somebody's looks by a number: a dozen or more who aren't alike. */
export const looks = (i: number, wear: Wear = 'none', age = 34): Build => ({
  face: {
    skin: (i * 5 + 1) % FACE.skin.length,
    hair: (i * 3 + 2) % (FACE.hair.length - 1),
    cut: (i * 2 + 1) % FACE.cut.length,
    hat: 0,
    shirt: (i * 7 + 3) % FACE.shirt.length,
    glasses: i % 5 === 2,
  },
  age,
  wear,
});

const STANCES: Record<string, Turned> = {
  stand: { armL: [4, 7], armR: [4, -7] },
  wave: { armL: [168, 22], armR: [4, -7], head: [0, 5] },
  cheer: { armL: [165, 26], armR: [165, -26], head: [-8, 0] },
  point: { armL: [88, 6], armR: [4, -7], head: [0, 6] },
  hold: { armL: [74, -8], armR: [74, 8], head: [10, 0] },
  shrug: { armL: [38, 34], armR: [38, -34], head: [0, 12] },
};

export const somebody = piece({
  id: 'in_somebody',
  name: 'Somebody standing',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {
    who: count('Who', 0, 0, 23),
    pose: pick('Pose', ['stand', 'wave', 'cheer', 'point', 'hold', 'shrug'], 'stand'),
    wear: pick(
      'Dressed',
      ['none', 'apron', 'overalls', 'fire', 'chef', 'coat', 'gown', 'guard', 'cleaner'],
      'none',
    ),
    age: size('Age', 34, 5, 80, 1),
    s: size('How big', 1, 0.3, 3, 0.05),
    taps: yes('Waves back', true),
  },
  build(o, m) {
    const held = STANCES[o.pose]!;
    const young = o.age < 18 ? 0.66 + ((o.age - 5) / 13) * 0.32 : 1;
    m.at({ scale: o.s * young }, () => {
      const who = looks(o.who, o.wear, o.age);
      if (!o.taps) return person(m, who, held);
      m.toy(
        {
          name: 'somebody',
          kind: 'once',
          secs: 2.4,
          sound: 'giggle',
          says: ['Hello, you.', 'I’m not a statue. Nearly.', 'Is it five yet?'],
        },
        () =>
          person(m, who, held, {
            armL: (at) => ({ k: 'swing', axis: [0, 0, 1], at, by: 0.45, every: 0.6 }),
            head: (at) => ({ k: 'swing', axis: [0, 0, 1], at, by: 0.14, every: 1.2 }),
          }),
      );
    });
  },
});

// ---- animals on their hind legs

export interface Folk {
  /** Fur, tummy, inside of the ears, muzzle, nose. */
  c: string;
  belly?: string;
  ear?: 'cat' | 'rabbit' | 'round' | 'floppy' | 'small' | 'none';
  inner?: string;
  muzzle?: string;
  nose?: string;
  /** Where the arms are. */
  arms?: 'down' | 'front' | 'up' | 'wave' | 'none';
  sit?: boolean;
  tail?: 'puff' | 'long' | 'none';
  asleep?: boolean;
  /** Fatter (1.2) or thinner. */
  fat?: number;
  feet?: string;
  /** What goes on the head, made with its zero in the middle of the head (radius 0.21), and on the body. */
  head?: () => void;
  body?: () => void;
  /** The head nods, turns, or tilts. */
  nods?: Motion;
}

/** The middle of an animal's head, for what is worn or held near it. */
export const HEAD: V3 = [0, 0.7, -0.02];

/**
 * An animal on its hind legs, a metre tall and as round as the people of the town, facing −z. Who it is comes from
 * its ears, its muzzle and what it wears.
 */
export function folk(m: RoomMaker, f: Folk): void {
  const k = f.fat ?? 1;
  const low = f.sit ? -0.02 : 0.05;
  m.part(
    f.c,
    (t) =>
      lathe(
        t,
        [p(0, low), p(0.15 * k, low), p(0.21 * k, 0.15), p(0.195 * k, 0.33), p(0.13 * k, 0.5), p(0, 0.55)],
        12,
      ),
    { gloss: 0.12 },
  );
  if (f.belly) m.part(f.belly, (t) => ball(t, 0, 0.25, -0.075 * k, 0.15 * k, 1.2, 10, 6), { gloss: 0.1 });
  m.part(f.feet ?? f.c, (t) => {
    for (const s of [-1, 1])
      if (f.sit) {
        pipe(t, [v(s * 0.1 * k, 0.08, -0.1), v(s * 0.13 * k, 0.07, -0.34)], [0.075, 0.062], 7);
        ball(t, s * 0.13 * k, 0.1, -0.37, 0.07, 1.15, 8, 4);
      } else ball(t, s * 0.1 * k, 0.045, -0.07, 0.08, 0.6, 8, 4);
  });
  const arms = f.arms ?? 'down';
  if (arms !== 'none')
    m.part(f.c, (t) => {
      for (const s of [-1, 1]) {
        const from = v(s * 0.13 * k, 0.44, 0);
        const up = arms === 'up' || (arms === 'wave' && s > 0);
        const to = up
          ? v(s * 0.33 * k, 0.72, -0.05)
          : arms === 'front'
            ? v(s * 0.13 * k, 0.33, -0.3)
            : v(s * 0.27 * k, 0.2, -0.04);
        const by = up
          ? v(s * 0.33 * k, 0.45, 0)
          : arms === 'front'
            ? v(s * 0.3 * k, 0.3, -0.12)
            : v(s * 0.25 * k, 0.4, 0);
        pipe(t, bend(from, by, to, 3), [0.055, 0.052, 0.048, 0.055], 7);
        ball(t, to[0], to[1], to[2], 0.06, 1, 7, 4);
      }
    });
  if (f.tail === 'puff') m.part(f.belly ?? f.c, (t) => ball(t, 0, 0.16, 0.2 * k, 0.085, 1, 8, 5), matt);
  if (f.tail === 'long')
    m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0.16], by: 0.3, every: 2.8 }, () =>
      m.part(f.c, (t) =>
        pipe(
          t,
          bend([0, 0.12, 0.14], [0.05, 0.05, 0.42], [0.14, 0.42, 0.4], 5),
          [0.04, 0.036, 0.03, 0.026],
          6,
        ),
      ),
    );
  f.body?.();
  const face = () =>
    m.at({ at: HEAD }, () => {
      m.part(f.c, (t) => ball(t, 0, 0, 0, 0.21, 0.94, 14, 8), { gloss: 0.12 });
      const ear = f.ear ?? 'round';
      const inner = f.inner ?? 'icing';
      if (ear === 'cat') {
        m.part(f.c, (t) => {
          for (const s of [-1, 1]) lathe(t, [p(0.075, 0.12), p(0, 0.3)], 6, s * 0.12, 0);
        });
        m.part(inner, (t) => {
          for (const s of [-1, 1])
            facing(
              t,
              [v(s * 0.075, 0.16, -0.055), v(s * 0.165, 0.16, -0.05), v(s * 0.12, 0.26, -0.022)],
              [0, 0.3, -1],
            );
        });
      } else if (ear === 'rabbit') {
        m.part(f.c, (t) => {
          pipe(
            t,
            [v(0.07, 0.15, 0), v(0.09, 0.34, 0), v(0.1, 0.5, 0.01), v(0.1, 0.57, 0.02)],
            [0.05, 0.066, 0.058, 0.03],
            7,
          );
          pipe(
            t,
            [v(-0.07, 0.15, 0), v(-0.09, 0.34, 0), v(-0.13, 0.44, -0.02), v(-0.22, 0.45, -0.06)],
            [0.05, 0.066, 0.058, 0.03],
            7,
          );
        });
        m.part(inner, (t) => soft(t, 0.068, 0.112, 0.22, 0.47, -0.074, -0.05, 0.02), matt);
      } else if (ear === 'floppy')
        m.part(`${f.c}-`, (t) => {
          for (const s of [-1, 1])
            pipe(
              t,
              bend([s * 0.13, 0.14, 0], [s * 0.3, 0.16, 0], [s * 0.27, -0.1, -0.03], 4),
              [0.05, 0.07, 0.078, 0.075, 0.05],
              7,
            );
        });
      else if (ear === 'round') {
        m.part(f.c, (t) => {
          for (const s of [-1, 1]) ball(t, s * 0.15, 0.16, 0, 0.075, 1, 8, 5);
        });
        m.part(inner, (t) => {
          for (const s of [-1, 1]) ball(t, s * 0.15, 0.16, -0.035, 0.05, 1, 7, 4);
        });
      } else if (ear === 'small')
        m.part(f.c, (t) => {
          for (const s of [-1, 1]) ball(t, s * 0.17, 0.11, 0, 0.045, 1.1, 7, 4);
        });
      if (f.muzzle) m.part(f.muzzle, (t) => ball(t, 0, -0.055, -0.155, 0.095, 0.78, 10, 6), { gloss: 0.1 });
      m.part(
        f.nose ?? 'ink',
        (t) => ball(t, 0, f.muzzle ? -0.01 : -0.03, f.muzzle ? -0.245 : -0.208, 0.028, 0.8, 7, 4),
        shiny,
      );
      if (f.asleep)
        m.part('ink', (t) => {
          for (const s of [-1, 1])
            soft(t, s * 0.08 - 0.032, s * 0.08 + 0.032, 0.035, 0.049, -0.206, -0.185, 0.005);
        });
      else {
        m.part(
          'ink',
          (t) => {
            for (const s of [-1, 1]) ball(t, s * 0.08, 0.045, -0.182, 0.03, 1.3, 8, 5);
          },
          shiny,
        );
        m.part('snow', (t) => {
          for (const s of [-1, 1]) ball(t, s * 0.08 + 0.01, 0.062, -0.209, 0.009, 1, 5, 3);
        });
      }
      m.part('coral', (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.135, -0.03, -0.148, 0.026, 0.7, 6, 3);
      });
      f.head?.();
    });
  if (f.nods) m.move(f.nods, face, false);
  else face();
}

type Sort = Pick<Folk, 'c' | 'belly' | 'ear' | 'inner' | 'muzzle' | 'nose' | 'tail' | 'fat' | 'feet'>;
const SORTS: Record<string, Sort> = {
  bear: { c: 'oak', belly: 'crust', ear: 'round', muzzle: 'oat', fat: 1.15 },
  panda: { c: 'snow', ear: 'round', inner: 'ink', muzzle: 'snow', feet: 'ink', fat: 1.15 },
  rabbit: { c: 'mist', belly: 'snow', ear: 'rabbit', muzzle: 'snow', nose: 'rose', tail: 'puff' },
  cat: { c: 'ginger', belly: 'cream', ear: 'cat', muzzle: 'cream', nose: 'rose', tail: 'long', fat: 0.95 },
  fox: { c: 'rust', belly: 'snow', ear: 'cat', inner: 'ink', muzzle: 'snow', tail: 'long', feet: 'ink' },
  dog: { c: 'crust', belly: 'cream', ear: 'floppy', muzzle: 'cream', tail: 'long' },
  mouse: { c: 'mist', belly: 'snow', ear: 'round', nose: 'rose', tail: 'long', fat: 0.9 },
  pig: { c: 'blush', belly: 'icing', ear: 'small', muzzle: 'rose', nose: 'coral', fat: 1.2 },
};

/** Something to put on an animal's head, whose middle is zero (it is 0.21 across). */
function hatOf(m: RoomMaker, what: string, c: string): void {
  if (what === 'top hat')
    m.part(
      c,
      (t) => {
        drum(t, 0, 0, 0.15, 0.175, 0.21, 16, 0.01);
        drum(t, 0, 0, 0.17, 0.4, 0.125, 14, 0.02, 0.14);
      },
      { gloss: 0.6 },
    );
  else if (what === 'chef')
    m.part('snow', (t) => {
      drum(t, 0, 0, 0.15, 0.25, 0.13, 12, 0.01);
      ball(t, 0, 0.32, 0, 0.15, 0.7, 10, 5);
    });
  else if (what === 'crown')
    m.part(
      'sunflower',
      (t) => {
        lathe(t, [p(0.13, 0.14), p(0.15, 0.24), p(0.12, 0.24), p(0.11, 0.15)], 12);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * 6.28318;
          ball(t, cos(a) * 0.14, 0.27, sin(a) * 0.14, 0.032, 1.2, 6, 4);
        }
      },
      shiny,
    );
  else if (what === 'cap') {
    m.part(c, (t) => lathe(t, [p(0.2, 0.09), p(0.19, 0.17), p(0.12, 0.245), p(0, 0.26)], 14));
    m.part(`${c}-`, (t) => soft(t, -0.12, 0.12, 0.09, 0.115, -0.36, -0.12, 0.012));
  } else if (what === 'glasses')
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1])
          pipe(
            t,
            Array.from({ length: 11 }, (_, i) => {
              const a = (i / 10) * 6.28318;
              return v(s * 0.082 + cos(a) * 0.06, 0.045 + sin(a) * 0.056, -0.224);
            }),
            0.011,
            5,
          );
        pipe(t, [v(-0.022, 0.05, -0.23), v(0.022, 0.05, -0.23)], 0.01, 4);
      },
      shiny,
    );
}

export const animal = piece({
  id: 'in_animal',
  name: 'Animal on its hind legs',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {
    kind: pick('Animal', ['bear', 'panda', 'rabbit', 'cat', 'fox', 'dog', 'mouse', 'pig'], 'bear'),
    s: size('How big', 1, 0.3, 3, 0.05),
    arms: pick('Arms', ['down', 'front', 'up', 'wave'], 'down'),
    hat: pick('On its head', ['nothing', 'top hat', 'chef', 'crown', 'cap', 'glasses'], 'nothing'),
    bow: yes('Bow tie', false),
    skin: skin('two'),
    sit: yes('Sits', false),
    asleep: yes('Asleep', false),
  },
  build(o, m) {
    const sort = SORTS[o.kind]!;
    m.at({ scale: o.s }, () =>
      m.toy(
        {
          name: `the ${o.kind}`,
          kind: 'once',
          secs: 1.6,
          sound: o.asleep ? 'snore' : 'boing',
          says: o.asleep
            ? ['It’s on its break.', 'Shh.']
            : ['It works here.', 'It nodded. That’s high praise.'],
        },
        () =>
          m.move({ k: 'bob', way: [0, o.asleep ? 0.03 : 0.16, 0], every: o.asleep ? 1.6 : 0.4 }, () =>
            folk(m, {
              ...sort,
              ...{ arms: o.arms, sit: o.sit, asleep: o.asleep },
              nods: { k: 'swing', axis: [0, 0, 1], at: [0, 0.5, 0], by: o.asleep ? 0.03 : 0.05, every: 3.4 },
              head: () => {
                if (o.kind === 'panda' && !o.asleep)
                  m.part('ink', (t) => {
                    for (const s of [-1, 1]) ball(t, s * 0.082, 0.04, -0.158, 0.05, 1.15, 8, 5);
                  });
                hatOf(m, o.hat, o.skin);
              },
              body: () => {
                if (!o.bow) return;
                m.part(
                  o.skin,
                  (t) => {
                    for (const s of [-1, 1]) {
                      const q = [v(0, 0.5, -0.175), v(s * 0.1, 0.555, -0.185), v(s * 0.1, 0.44, -0.185)];
                      facing(t, q, [0, 0, -1]);
                      facing(t, q, [0, 0, 1]);
                    }
                    ball(t, 0, 0.5, -0.18, 0.025, 1, 6, 4);
                  },
                  { gloss: 0.5 },
                );
              },
            }),
          ),
      ),
    );
  },
});
