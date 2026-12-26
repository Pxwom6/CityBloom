import { FACE, GREY } from '../data/people';
import type { Face } from '../client/peopleWho';
import { ROOM_BODY } from '../look/body';
import { dressed } from '../look/dressed';
import type { Look } from '../look/look';
import type { Pose } from './maker';
import { RoomMaker, type Part } from './maker';
import { ball, bend, dome, facing, p, pipe, soft, v, type V3 } from './shapes';

/**
 * A toy person: a round head on a peg of a body, arms and legs that swing, their own hair, hat, glasses and shirt
 * (`Face`, as the People panel draws them). Made of the room's own parts; six joints, moved each frame by `pose`.
 * The one the player walks about as is one of these too, in what they wear in the street (`outfit`).
 */

export interface Build {
  face: Face;
  /** Years: how tall they are, and whether their hair has gone. */
  age: number;
  /** What they have on for work, over their shirt. */
  wear?: Wear;
  /** The player: in what they have on in the street (`look/`), and their own colour. All the rest is not asked. */
  outfit?: { readonly look: Look; readonly mine: string };
  /** Their eyes are shut. */
  asleep?: boolean;
}
export type Wear = 'apron' | 'overalls' | 'fire' | 'chef' | 'coat' | 'gown' | 'guard' | 'cleaner' | 'none';

/** Which joint each part of them hangs on. */
export const JOINTS = ['body', 'head', 'armL', 'armR', 'legL', 'legR'] as const;
/** Where a joint turns, in a grown-up's own metres (feet at 0). */
export const PIVOT: Record<(typeof JOINTS)[number], V3> = {
  body: [0, 0.42, 0],
  head: [0, 1.02, 0],
  armL: [0.235, 0.94, 0],
  armR: [-0.235, 0.94, 0],
  legL: [0.1, 0.44, 0],
  legR: [-0.1, 0.44, 0],
};

/** How tall somebody is beside a grown-up, by their age. */
export function sizeOf(age: number): number {
  if (age < 1) return 0.42;
  if (age < 5) return 0.5 + age * 0.03;
  if (age < 18) return 0.66 + ((age - 5) / 13) * 0.32;
  return age > 72 ? 0.95 : 1;
}

const hexName = (hex: string) => hex;

/** Somebody's parts, joint by joint, standing at the origin and facing −z. Colours are hex codes. */
export function figureParts(b: Build): { joint: number; part: Part }[] {
  const out: { joint: number; part: Part }[] = [];
  if (b.outfit) return own(b.outfit);
  const { face: f, age } = b;
  const skin = hexName(FACE.skin[f.skin] ?? FACE.skin[0]!);
  const hair = hexName(FACE.hair[f.hair] ?? FACE.hair[GREY]!);
  const shirt = hexName(FACE.shirt[f.shirt] ?? FACE.shirt[0]!);
  const cut = FACE.cut[f.cut] ?? 'short';
  const wear = b.wear ?? 'none';
  const hat = /^(fire|chef|guard|cleaner)$/.test(wear) ? 'none' : (FACE.hat[f.hat] ?? 'none');
  const trousers =
    wear === 'fire'
      ? '#8a3a2c'
      : wear === 'guard'
        ? '#2f3b5e'
        : ['#3c4a63', '#54606e', '#6b5442', '#3f5a52'][(f.shirt + f.cut) % 4]!;
  const joint = (name: (typeof JOINTS)[number], make: (m: RoomMaker) => void) => {
    const m = new RoomMaker();
    make(m);
    for (const part of m.parts) out.push({ joint: JOINTS.indexOf(name), part });
  };
  const tops: Partial<Record<Wear, string>> = {
    ...{ fire: '#d8492f', chef: '#fbfaf4', coat: '#f6f8fa', guard: '#4f6aa6', cleaner: '#f3d36b' },
  };
  const top = tops[wear] ?? shirt;
  joint('body', (m) => {
    // A peg: narrow at the shoulders, wide at the hips.
    m.part(top, (t) => peg(t, [p(0.205, 0.4), p(0.225, 0.5), p(0.215, 0.75), p(0.18, 0.95), p(0.1, 1.03)]), {
      gloss: 0.25,
    });
    m.part(trousers, (t) => peg(t, [p(0.12, 0.36), p(0.2, 0.38), p(0.212, 0.46), p(0.212, 0.5)]), {
      gloss: 0.2,
    });
    if (wear === 'apron' || wear === 'chef')
      m.part(wear === 'chef' ? '#e9e4d6' : '#f4efe2', (t) =>
        soft(t, -0.15, 0.15, 0.4, 0.8, -0.245, -0.2, 0.03),
      );
    if (wear === 'overalls') {
      m.part('#3f6fb0', (t) => peg(t, [p(0.21, 0.39), p(0.232, 0.5), p(0.227, 0.7), p(0.21, 0.74)]));
      m.part('#3f6fb0', (t) => soft(t, -0.1, 0.1, 0.7, 0.86, -0.225, -0.17, 0.02));
      m.part('#f0b93a', (t) => {
        for (const x of [-0.08, 0.08]) soft(t, x - 0.02, x + 0.02, 0.8, 0.84, -0.24, -0.21, 0.01);
      });
    }
    if (wear === 'fire') m.part('#ffe14d', (t) => peg(t, [p(0.229, 0.56), p(0.232, 0.6), p(0.228, 0.64)]));
    if (wear === 'cleaner') {
      m.part('#7fc4b8', (t) => peg(t, [p(0.236, 0.42), p(0.236, 0.52), p(0.226, 0.76), p(0.2, 0.86)]));
      m.part('#5fa598', (t) => soft(t, -0.1, 0.1, 0.5, 0.62, -0.225, -0.185, 0.02));
    }
    if (wear === 'guard') {
      m.part('#ffd24a', (t) => soft(t, 0.05, 0.12, 0.76, 0.84, -0.205, -0.15, 0.015), { gloss: 1 });
      m.part('#23283a', (t) => peg(t, [p(0.226, 0.48), p(0.23, 0.5), p(0.228, 0.55)]), { gloss: 0.6 });
    }
    if (wear === 'coat') m.part('#8fb6d9', (t) => soft(t, 0.05, 0.13, 0.72, 0.8, -0.225, -0.18, 0.01));
    if (wear === 'gown')
      m.part('#3a4668', (t) => peg(t, [p(0.2, 0.2), p(0.245, 0.24), p(0.235, 0.6), p(0.19, 0.96)]));
  });
  for (const s of [1, -1] as const) {
    joint(s > 0 ? 'armL' : 'armR', (m) => {
      const [x, y] = [s * 0.235, 0.94];
      m.part(
        top,
        (t) =>
          pipe(
            t,
            [v(x - s * 0.04, y + 0.01, 0), v(x + s * 0.02, y - 0.12, 0), v(x + s * 0.03, y - 0.25, -0.01)],
            [0.068, 0.062, 0.055],
            7,
          ),
        { gloss: 0.25 },
      );
      m.part(skin, (t) => ball(t, x + s * 0.03, y - 0.31, -0.012, 0.06, 1.1, 8, 4), { gloss: 0.3 });
      if (s < 0) carried(m, wear, [x + s * 0.03, y - 0.31, -0.012]);
    });
    joint(s > 0 ? 'legL' : 'legR', (m) => {
      const x = s * 0.1;
      m.part(trousers, (t) => pipe(t, [v(x, 0.46, 0), v(x, 0.09, 0)], [0.088, 0.075], 7), { gloss: 0.2 });
      m.part(
        wear === 'fire' ? '#33343a' : '#4a3a34',
        (t) => {
          soft(t, x - 0.075, x + 0.075, 0, 0.1, -0.16, 0.08, 0.035);
        },
        { gloss: 0.4 },
      );
    });
  }
  joint('head', (m) => {
    const y = 1.27;
    m.part(
      skin,
      (t) => {
        ball(t, 0, y, 0, 0.245, 0.98, 14, 8);
        ball(t, 0, y - 0.025, -0.245, 0.032, 0.9, 6, 4);
        for (const s of [1, -1]) ball(t, s * 0.24, y - 0.02, 0.01, 0.045, 1.2, 6, 4);
      },
      { gloss: 0.32 },
    );
    // Eyes, wide awake (or shut), and a smile.
    if (b.asleep)
      m.part('#2b2622', (t) => {
        for (const s of [1, -1])
          pipe(
            t,
            bend(
              [s * 0.085 + 0.036, y + 0.035, -0.234],
              [s * 0.085, y - 0.008, -0.247],
              [s * 0.085 - 0.036, y + 0.035, -0.234],
              4,
            ),
            0.009,
            4,
          );
      });
    else {
      m.part(
        '#2b2622',
        (t) => {
          for (const s of [1, -1]) ball(t, s * 0.085, y + 0.035, -0.222, 0.027, 1.35, 7, 4);
        },
        { gloss: 1 },
      );
      m.part(
        '#ffffff',
        (t) => {
          for (const s of [1, -1]) ball(t, s * 0.085 + 0.009, y + 0.05, -0.246, 0.0085, 1, 5, 3);
        },
        { glow: 0.5 },
      );
    }
    m.part('#8d3f38', (t) =>
      pipe(
        t,
        bend([0.065, y - 0.09, -0.222], [0, y - 0.135, -0.245], [-0.065, y - 0.09, -0.222], 4),
        0.011,
        4,
      ),
    );
    m.part(
      '#f0958a',
      (t) => {
        for (const s of [1, -1])
          facing(
            t,
            Array.from({ length: 8 }, (_, i) => cheek(s, y, i)),
            [s * 0.5, -0.1, -1],
          );
      },
      { gloss: 0.1, casts: false },
    );
    if (f.glasses) {
      m.part(
        '#2f3440',
        (t) => {
          for (const s of [1, -1]) rim(t, s * 0.088, y + 0.033, -0.258, 0.06);
          soft(t, -0.03, 0.03, y + 0.03, y + 0.045, -0.266, -0.252, 0.004);
          for (const s of [1, -1])
            pipe(t, [v(s * 0.145, y + 0.04, -0.25), v(s * 0.238, y + 0.03, -0.02)], 0.008, 4);
        },
        { gloss: 0.8 },
      );
    }
    const covered = hat !== 'none' || ['fire', 'chef', 'guard', 'cleaner'].includes(wear);
    hairOn(m, age < 1 ? 'bald' : cut, hair, y, covered);
    if (hat === 'cap') {
      m.part('one', (t) => dome(t, 0, y + 0.08, 0.01, 0.262, 0.2, 14, 4), { gloss: 0.3 });
      m.part('one-', (t) => soft(t, -0.15, 0.15, y + 0.075, y + 0.1, -0.42, -0.18, 0.012), { gloss: 0.3 });
    } else if (hat === 'beanie') {
      m.part('two', (t) => dome(t, 0, y + 0.06, 0.01, 0.268, 0.25, 14, 5));
      m.part('two+', (t) => {
        peg(t, [p(0.262, y + 0.03), p(0.285, y + 0.05), p(0.285, y + 0.1), p(0.262, y + 0.12)]);
        ball(t, 0, y + 0.33, 0.01, 0.065, 1, 8, 5);
      });
    } else if (hat === 'sunhat') {
      m.part('butter', (t) => {
        peg(t, [p(0.24, y + 0.06), p(0.43, y + 0.055), p(0.43, y + 0.075), p(0.25, y + 0.1)]);
        dome(t, 0, y + 0.08, 0, 0.25, 0.2, 14, 4);
      });
      m.part('two', (t) =>
        peg(t, [p(0.25, y + 0.08), p(0.262, y + 0.1), p(0.255, y + 0.14), p(0.24, y + 0.15)]),
      );
    }
    if (wear === 'fire') {
      m.part(
        '#ffcf3f',
        (t) => {
          dome(t, 0, y + 0.06, 0, 0.268, 0.24, 14, 5);
          peg(t, [p(0.25, y + 0.045), p(0.35, y + 0.035), p(0.35, y + 0.055), p(0.26, y + 0.09)]);
          soft(t, -0.02, 0.02, y + 0.2, y + 0.33, -0.2, 0.2, 0.015);
        },
        { gloss: 0.6 },
      );
    }
    if (wear === 'guard') {
      // A peaked cap, a size too large, with the badge polished.
      m.part(
        '#2f3b5e',
        (t) => {
          dome(t, 0, y + 0.08, 0.01, 0.262, 0.13, 14, 3);
          peg(t, [p(0.262, y + 0.12), p(0.315, y + 0.2), p(0.31, y + 0.225), p(0.2, y + 0.245)]);
        },
        { gloss: 0.4 },
      );
      m.part('#1d2336', (t) => soft(t, -0.15, 0.15, y + 0.075, y + 0.1, -0.36, -0.18, 0.012), { gloss: 1 });
      m.part('#ffd24a', (t) => ball(t, 0, y + 0.16, -0.262, 0.035, 1, 7, 4), { gloss: 1 });
    }
    if (wear === 'cleaner') {
      // A headscarf, tied in front.
      m.part('#ef6f5b', (t) => {
        dome(t, 0, y + 0.06, 0.012, 0.27, 0.2, 14, 4);
        for (const s of [1, -1]) ball(t, s * 0.06, y + 0.255, -0.12, 0.045, 0.75, 7, 4);
      });
    }
    if (wear === 'chef')
      m.part('#ffffff', (t) => {
        peg(t, [p(0.21, y + 0.1), p(0.21, y + 0.26)]);
        ball(t, 0, y + 0.33, 0, 0.27, 0.55, 12, 5);
      });
  });
  return out;
}

/**
 * What they carry in their right hand (`at`: where that hand is with the arm hanging down), made for an arm held out
 * in front of them, as `holding` has it: a guard's torch, a cleaner's mop.
 */
function carried(m: RoomMaker, wear: Wear, at: V3): void {
  if (wear === 'guard')
    m.at({ at, lean: HELD.guard }, () => {
      m.part(
        '#23283a',
        (t) => pipe(t, [v(0, 0, 0.1), v(0, 0, -0.14), v(0, 0, -0.2)], [0.032, 0.032, 0.055], 8),
        { gloss: 1 },
      );
      m.part('#fff2c4', (t) => ball(t, 0, 0, -0.2, 0.05, 1, 8, 4), { glow: 1 });
    });
  if (wear === 'cleaner')
    m.at({ at, lean: HELD.cleaner }, () => {
      m.part('#d9a25f', (t) => pipe(t, [v(0, 0.42, 0.02), v(0, -0.62, -0.06)], 0.018, 6));
      m.part('#eef2f4', (t) => {
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2;
          const [c, s] = [Math.cos(a), Math.sin(a)];
          pipe(
            t,
            [v(0, -0.6, -0.06), v(c * 0.09, -0.66, -0.06 + s * 0.09), v(c * 0.13, -0.735, -0.06 + s * 0.13)],
            0.03,
            5,
          );
        }
      });
    });
}
/** Degrees their right arm is held forwards while they carry it. */
const HELD: Partial<Record<Wear, number>> = { guard: 62, cleaner: 48 };
/** Whoever carries something holds that arm out, whatever else they do: mopping to and fro, or shining about. */
export function holding(h: Held, wear: Wear | undefined, t: number, own: number, calm = false): void {
  const deg = wear && HELD[wear];
  if (!deg) return;
  const s = calm ? 0 : 1;
  const a = (deg * Math.PI) / 180;
  h.turns[3] =
    wear === 'cleaner'
      ? [a + Math.sin(t * 3.4 + own) * 0.16 * s, -0.05]
      : [a + Math.sin(t * 0.9 + own) * 0.1 * s, Math.sin(t * 0.6 + own) * 0.12 * s - 0.05];
}

/** The player in their own things. (A room moves six joints: wings and tails are still in there.) */
function own({ look, mine }: NonNullable<Build['outfit']>): { joint: number; part: Part }[] {
  const d = dressed(look, ROOM_BODY, mine);
  return d.parts
    .filter(({ joint }) => joint !== 'tail' || d.tail !== 'jet')
    .map(({ joint, part }) => ({
      joint: Math.max(0, (JOINTS as readonly string[]).indexOf(joint === 'spin' ? 'head' : joint)),
      part,
    }));
}

/** A round body: [radius, height] going up. */
function peg(t: number[], line: readonly (readonly [number, number])[]): void {
  const n = 12;
  const at = (i: number, [r, y]: readonly [number, number]): V3 => {
    const a = (i / n) * Math.PI * 2;
    // (A little flatter front to back than across.)
    return [Math.cos(a) * r, y, Math.sin(a) * r * 0.86];
  };
  for (let k = 0; k + 1 < line.length; k++)
    for (let i = 0; i < n; i++) {
      const mid = ((i + 0.5) / n) * Math.PI * 2;
      facing(
        t,
        [at(i, line[k]!), at(i + 1, line[k]!), at(i + 1, line[k + 1]!), at(i, line[k + 1]!)],
        [
          Math.cos(mid),
          (line[k]![0] - line[k + 1]![0]) / Math.max(0.02, line[k + 1]![1] - line[k]![1]),
          Math.sin(mid),
        ],
      );
    }
  const [a, b] = [line[0]!, line[line.length - 1]!];
  facing(
    t,
    Array.from({ length: n }, (_, i) => at(i, a)),
    [0, -1, 0],
  );
  facing(
    t,
    Array.from({ length: n }, (_, i) => at(i, b)),
    [0, 1, 0],
  );
}

const cheek = (s: number, y: number, i: number): V3 => {
  const a = (i / 8) * Math.PI * 2;
  const [dx, dy] = [Math.cos(a) * 0.03, Math.sin(a) * 0.022];
  const x = s * 0.145 + dx;
  const v = -0.05 + dy;
  // On the head's own curve, a hair above it.
  const z = -Math.sqrt(Math.max(0.001, 0.2485 * 0.2485 - x * x - (v / 0.98) * (v / 0.98)));
  return [x, y + v, z];
};

function rim(t: number[], x: number, y: number, z: number, r: number): void {
  const n = 10;
  const way: V3[] = Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r, z];
  });
  pipe(t, way, 0.0085, 4);
}

function hairOn(m: RoomMaker, cut: string, hair: string, y: number, hatted: boolean): void {
  if (cut === 'bald') return;
  /** A cap of hair over the back and the top of the head, down to `low` behind and `brow` in front. */
  const cap = (t: number[], r: number, low: number, brow: number) => {
    const n = 14;
    const rows = 5;
    const at = (i: number, k: number): V3 => {
      const a = (i / n) * Math.PI * 2;
      const front = (1 - Math.cos(a)) / 2;
      const from = low + (brow - low) * smooth(front);
      const v = Math.asin(from / r) + (Math.PI / 2 - Math.asin(from / r)) * (k / rows);
      // (a = 0 is behind.)
      return [
        Math.sin(a) * Math.cos(v) * r,
        y + Math.sin(v) * r * 0.99,
        Math.cos(a) * Math.cos(v) * r + 0.004,
      ];
    };
    for (let k = 0; k < rows; k++)
      for (let i = 0; i < n; i++) {
        const p = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)];
        const c = p.reduce<V3>((s, q) => [s[0] + q[0], s[1] + q[1] - y, s[2] + q[2]], [0, 0, 0]);
        facing(t, p, c);
      }
    for (let i = 0; i < n; i++) {
      const [a, b] = [at(i, 0), at(i + 1, 0)];
      const k = 0.9;
      const inn = (q: V3): V3 => [q[0] * k, y + (q[1] - y) * k, q[2] * k];
      facing(t, [a, b, inn(b), inn(a)], [0, -1, -0.2]);
    }
  };
  const smooth = (v: number) => v * v * (3 - 2 * v);
  const r = hatted ? 0.256 : 0.272;
  m.part(
    hair,
    (t) => {
      if (cut === 'long') {
        cap(t, r, -0.18, 0.11);
        soft(t, -0.2, 0.2, y - 0.34, y - 0.05, 0.05, 0.25, 0.08);
      } else if (cut === 'plaits') {
        cap(t, r, -0.12, 0.11);
        for (const s of [1, -1]) {
          for (let i = 0; i < 4; i++)
            ball(t, s * (0.24 + i * 0.012), y - 0.1 - i * 0.075, 0.06, 0.052 - i * 0.005, 0.9, 6, 4);
        }
      } else if (cut === 'curls') {
        cap(t, r * 0.98, -0.1, 0.12);
        if (!hatted)
          for (let i = 0; i < 15; i++) {
            const a = i * 2.39996;
            const v = 0.35 + (i / 15) * 1.15;
            const q: V3 = [
              Math.sin(a) * Math.cos(v) * 0.25,
              y + Math.sin(v) * 0.25,
              Math.cos(a) * Math.cos(v) * 0.25 + 0.03,
            ];
            ball(t, q[0], q[1], q[2], 0.085, 1, 6, 4);
          }
        for (const s of [1, -1])
          for (let i = 0; i < 3; i++) ball(t, s * 0.23, y + 0.06 - i * 0.09, 0.05 + i * 0.03, 0.07, 1, 6, 4);
      } else if (cut === 'bun') {
        cap(t, r, -0.1, 0.13);
        if (!hatted) ball(t, 0, y + 0.31, 0.06, 0.1, 0.9, 9, 5);
        else ball(t, 0, y - 0.05, 0.28, 0.085, 0.9, 8, 5);
      } else if (cut === 'fringe') {
        cap(t, r * 1.01, -0.12, 0.07);
      } else cap(t, r, -0.07, 0.13);
    },
    { gloss: 0.25 },
  );
}

/** How somebody holds themselves at a moment: a turn for each joint about x (nodding, swinging), and z; and the body's lift. */
export interface Held {
  up: number;
  /** Radians the whole of them is laid back (asleep). */
  laid: number;
  turns: [x: number, z: number][];
}

/** Seconds a wave takes, as in the street. */
export const WAVES = 1.5;
/** Their right arm up and to and fro, whatever the rest of them does: `t` seconds into it. */
export function waving(h: Held, t: number, calm = false): void {
  const up = Math.min(1, t / 0.18, (WAVES - t) / 0.2);
  if (up <= 0) return;
  const [x, z] = h.turns[3]!;
  const to = -2.55 + (calm ? 0 : Math.sin(t * 13) * 0.32);
  h.turns[3] = [x * (1 - up), z + (to - z) * up];
}

/** `t` seconds, `walk` 0 (still) to 1, `phase` metres walked, `own` a number of theirs so nobody moves in step. */
export function poseAt(
  pose: Pose | 'walk' | 'jump',
  t: number,
  own: number,
  walk = 0,
  phase = 0,
  calm = false,
): Held {
  const s = calm ? 0 : 1;
  const breath = Math.sin(t * 1.7 + own) * 0.012 * s;
  const look = Math.sin(t * 0.43 + own * 3) * Math.sin(t * 0.29 + own) * s;
  const still: Held = {
    up: breath,
    laid: 0,
    turns: [p(0, 0), p(look * 0.05, look * 0.06), p(breath * 3, 0.1), p(breath * 3, -0.1), p(0, 0), p(0, 0)],
  };
  if (walk > 0.02) {
    const a = Math.sin(phase * 5.2) * 0.85 * walk;
    still.up = Math.abs(Math.cos(phase * 5.2)) * 0.05 * walk;
    still.turns = [
      p(-0.07 * walk, Math.sin(phase * 5.2) * 0.05 * walk),
      p(0.05 * walk, 0),
      p(a * 0.9, 0.12),
      p(-a * 0.9, -0.12),
      p(-a, 0),
      p(a, 0),
    ];
    return still;
  }
  if (pose === 'jump') {
    still.up = 0;
    still.turns = [p(-0.1, 0), p(0.08, 0), p(1.1, 0.5), p(-1.1, -0.5), p(0.65, 0), p(-0.45, 0)];
  } else if (pose === 'sit') {
    still.up = -0.44 + breath * 0.6;
    still.turns = [
      p(0.02, 0),
      p(look * 0.07 - 0.02, look * 0.07),
      p(0.75 + breath * 4, 0.06),
      p(0.75 + breath * 4, -0.06),
      p(1.42, 0.08),
      p(1.42, -0.08),
    ];
  } else if (pose === 'doze') {
    // Head down on their arms, and slowly up and down with every breath.
    const deep = Math.sin(t * 1.25 + own) * 0.03 * s;
    still.up = -0.44;
    still.turns = [
      p(-0.42 + deep, 0),
      p(-0.52 + deep, 0.16),
      p(1.55, -0.25),
      p(1.55, 0.25),
      p(1.42, 0.08),
      p(1.42, -0.08),
    ];
  } else if (pose === 'lie') {
    still.up = 0;
    still.laid = 1;
    still.turns = [p(0, 0), p(0.1, 0.12), p(0.05, 0.12), p(0.05, -0.12), p(0, 0), p(0, 0)];
  } else if (pose === 'work') {
    const w = Math.sin(t * 3.1 + own) * s;
    still.turns = [
      p(-0.05, 0),
      p(-0.16 + look * 0.04, look * 0.08),
      p(1.0 + w * 0.2, 0.05),
      p(1.0 - w * 0.2, -0.05),
      p(0, 0),
      p(0, 0),
    ];
  } else if (pose === 'serve') {
    still.turns[2] = [0.75 + breath * 5, 0.02];
    still.turns[3] = [0.75 + Math.max(0, Math.sin(t * 0.8 + own)) * 0.5 * s, -0.02];
  } else if (pose === 'dance') {
    // (On the beat, twice a second: `BEAT`. Some go left as others go right, and some have the other arm up.)
    const w = Math.sin((t * 2 + (own % 2)) * Math.PI) * s;
    const q = Math.sin((t + (own % 4) / 2) * Math.PI) * s;
    still.up = Math.abs(w) * 0.07;
    still.turns = [
      p(0, w * 0.1),
      p(0.05, -w * 0.12),
      p(1.4 + q * 1.1, 0.4),
      p(1.4 - q * 1.1, -0.4),
      p(w * 0.35, 0.06),
      p(-w * 0.35, -0.06),
    ];
  } else if (pose === 'float') {
    still.up = 0.5 + Math.sin(t * 1.1 + own) * 0.1 * s;
    still.turns[2] = [0.2, 1.1 + Math.sin(t * 1.3 + own) * 0.2 * s];
    still.turns[3] = [-0.2, -1.1 - Math.sin(t * 1.2 + own) * 0.2 * s];
  }
  return still;
}
