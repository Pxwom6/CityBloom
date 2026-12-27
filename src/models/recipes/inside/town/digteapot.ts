import { piece, skin } from '../../../../inside/furniture';
import { size, yes } from '../../../kit/piece';
import type { RoomMaker } from '../../../../inside/maker';
import { wallsOf } from '../../../../inside/plan';
import type { RoomRecipe, RoomUse } from '../../../../inside/recipe';
import { ball, bend, board, cos, drum, facing, lathe, p, pipe, round, sin, soft, type P2, type Tris, type V3 } from '../../../../inside/shapes'; // prettier-ignore
import { around, bx, disc, egg, eyes, flat, half, lit, plate, ring, rod, shiny, TAU } from './_town';

/**
 * Under the cosy of the giant's teapot (docs/plans/the-dig.md): warm, woolly, and with somebody's tea in the middle of it.
 * There is a loose thread. There always is.
 */

const matt = { gloss: 0 };
/** Yarn, as it goes round the wall from the floor up: and so high is each stripe (m). */
const YARN = ['poppy', 'sunflower', 'blue'] as const;
const STRIPE = 0.667;
const ZIG = 0.1;

/** The middle of a window's height, and how far from it the wool stays away. */
const PANE = 2.325;
const AWAY = 0.72;

/**
 * A stripe of knitting on a wall `w` wide, from `x0` to `x1` of its teeth: its edges go up and down. `gap`: there is a
 * window in the middle, and the wool goes round it.
 */
function knit(t: Tris, w: number, y0: number, y1: number, x0 = 0, x1 = 8, z = -0.03, gap = false): void {
  const at = (j: number, y: number, top: boolean): V3 => {
    const x = w / 2 - (w * j) / 8;
    let h = y + (j % 2 ? ZIG : -ZIG);
    if (gap && Math.abs(x) < AWAY) {
      const off = Math.sqrt(AWAY * AWAY - x * x);
      h = top ? Math.min(h, PANE - off) : Math.max(h, PANE + off);
    }
    return [x, Math.max(0, h), z];
  };
  const low = (y0 + y1) / 2 < PANE;
  for (let j = x0; j < x1; j++) {
    const q = [at(j, y0, low), at(j + 1, y0, low), at(j + 1, y1, low), at(j, y1, low)];
    if (q[3]![1] > q[0]![1] || q[2]![1] > q[1]![1]) facing(t, q, [0, 0, -1]);
  }
}

const WIDTH = size('Width', 2.7, 1, 6, 0.01);

/** A wall somebody has knitted. `gap`: with nothing on it where a window is. */
export const wool = piece({
  id: 'in_digteapot_wool',
  name: 'Knitted wall',
  shelf: 'walls',
  zero: 'wall',
  solid: 'none',
  params: {
    w: WIDTH,
    gap: yes('Room for a window', false),
  },
  build(o, m) {
    YARN.forEach((c, k) =>
      m.part(c, (t) => {
        // (The one that would run into the window's middle is the colour of the wall.)
        for (let i = k; i < 6; i += 3) if (!o.gap || i !== 3) knit(t, o.w, i * STRIPE, (i + 1) * STRIPE, 0, 8, -0.03, o.gap);
      }, flat),
    ); // prettier-ignore
  },
});

/** Everybody pulls it. */
export const thread = piece({
  id: 'in_digteapot_thread',
  name: 'A loose thread',
  shelf: 'walls',
  zero: 'wall',
  solid: 'none',
  params: { w: WIDTH },
  build({ w }, m) {
    YARN.forEach((c, k) =>
      m.part(c, (t) => {
        for (let i = k; i < 6; i += 3) if (i !== 2) knit(t, w, i * STRIPE, (i + 1) * STRIPE);
      }, flat),
    ); // prettier-ignore
    const [y0, y1] = [2 * STRIPE, 3 * STRIPE];
    // Under it is china, with a town on it: one is standing right beside the pot.
    m.part('snow', (t) => knit(t, w, y0, y1, 0, 8, -0.012), { ...flat, gloss: 0.8 });
    m.part('navy', (t) => {
      const g = y0 + 0.2;
      const on = (line: readonly P2[]) => board(t, line, -0.02, 0.004);
      for (const [x, s] of [[-0.72, 1], [0.5, 0.8]] as const) { // prettier-ignore
        on([[x - 0.2 * s, g], [x + 0.2 * s, g], [x + 0.2 * s, g + 0.26 * s], [x, g + 0.46 * s], [x - 0.2 * s, g + 0.26 * s]]); // prettier-ignore
      }
      for (const x of [-0.18, 0.05, 0.95]) on([[x - 0.12, g], [x + 0.12, g], [x, g + 0.38]]); // prettier-ignore
    }, flat); // prettier-ignore
    m.toy(
      {
        name: 'the loose thread',
        kind: 'once',
        secs: 8.4,
        sound: 'slide',
        then: [['slide', 0.6, 3], ['slide', 1.2, 6], ['tick', 5, 5], ['tick', 5.4, 8], ['tick', 5.8, 5], ['tick', 6.2, 8], ['tick', 6.6, 5], ['giggle', 7.6, 6]], // prettier-ignore
        says: [
          'Don’t pull th… never mind.',
          'There’s a teapot under here!',
          'Everybody pulls it. A mole knits it back.',
          'That was somebody’s grandmother’s best row.',
        ],
      },
      () => {
        for (let j = 0; j < 8; j++) {
          // (Off from the left to the right, and on again the same way.)
          const after = 0.15 + j * 0.24;
          const x = w / 2 - (w * (j + 0.5)) / 8;
          m.vanish([x, y0, -0.03], () => m.part('blue', (t) => knit(t, w, y0, y1, j, j + 1), flat), { after, lasts: 4.7 + j * 0.14 }); // prettier-ignore
        }
        const x = w / 2 - 0.1;
        // The end of it, with a bead on: there is something about a bead.
        m.move({ k: 'open', way: [-0.2, -0.75, -0.25], time: 0.4 }, () => {
          m.part('blue-', (t) => pipe(t, bend([x, y0 + 0.2, -0.05], [x + 0.02, y0 - 0.1, -0.16], [x - 0.1, y0 - 0.36, -0.12], 7), 0.022, 6), matt); // prettier-ignore
          m.part('gold', (t) => ball(t, x - 0.1, y0 - 0.42, -0.12, 0.085, 1, 12, 8), shiny);
        });
        // All of it, on the floor.
        m.appear([0.3, 0, -0.55], () => {
          m.part('blue', (t) => ball(t, 0.3, 0.3, -0.55, 0.3, 1, 14, 9), matt);
          m.part('blue-', (t) => {
            for (const a of [0.3, 1.3, 2.2])
              pipe(t, Array.from({ length: 15 }, (_, i): V3 => {
                const q = (i / 14) * TAU;
                return [0.3 + cos(q) * 0.3 * cos(a), 0.3 + sin(q) * 0.3, -0.55 + cos(q) * 0.3 * sin(a)];
              }), 0.018, 4); // prettier-ignore
          }, matt); // prettier-ignore
        }, { after: 0.5, lasts: 6.3 }); // prettier-ignore
      },
    );
    m.place([0.2, 0, -1.15], 'watch', 'stand', 180);
  },
});

/** A tap and a cup, and whoever sees to the one can't see to the other. */
export const tap = piece({
  id: 'in_digteapot_tap',
  name: 'The big tap, and the big cup',
  shelf: 'show',
  zero: 'wall',
  solid: 'own',
  params: {},
  build(_, m) {
    const [cz, r, h] = [-1.6, 0.98, 1.12];
    m.solidRound(0, cz, 1.05, 1.35);
    // Brass, and as thick as a leg.
    m.part('brass', (t) => {
      plate(t, 0, 3.1, 0, 0.36, 0.07, 18);
      pipe(t, [[0, 3.1, 0], [0, 3.1, cz + 0.42], [0, 3.02, cz + 0.12], [0, 2.8, cz], [0, 2.55, cz]], [0.17, 0.17, 0.17, 0.17, 0.19], 12); // prettier-ignore
      // …down to where one can reach it.
      pipe(t, [[0, 3.1, -0.4], [-0.62, 3.1, -0.4], [-1.18, 2.9, -0.4], [-1.3, 2.4, -0.4], [-1.3, 1.45, -0.4]], 0.075, 9); // prettier-ignore
      drum(t, -1.3, -0.4, 1.28, 1.5, 0.15, 14, 0.03);
    }, shiny); // prettier-ignore
    m.part('oak', (t) => bx(t, -1.3, 0, -0.4, 0.34, 1.3, 0.34, 0.05), half);
    const wheel = m.toy(
      {
        name: 'the tap',
        kind: 'once',
        secs: 7,
        sound: 'creak',
        tread: true,
        then: [['water', 0.6], ['glug', 2.2], ['creak', 6]], // prettier-ignore
        says: [
          'It all goes past. Somebody has to hold the cup!',
          'Tea! On the floor, mostly.',
          'Somebody has to hold the cup straight. Not you, you’ve got the tap.',
        ],
      },
      () => {
        m.part('sunflower', (t) => disc(t, -1.85, 0.02, -1.15, 0.36, 20), {
          crease: 0,
          casts: false,
          pad: true,
        });
        m.part('blue', (t) => ring(t, -1.85, 0.026, -1.15, 0.26, 0.31, 20), { crease: 0, casts: false });
        const at: V3 = [-1.3, 1.42, -0.62];
        m.move({ k: 'open', axis: [0, 0, 1], at, by: TAU * 0.75, time: 0.5 }, () => {
          m.part('poppy', (t) => {
            const n = 16;
            const q = (k: number): V3 => [at[0] + cos((k / n) * TAU) * 0.36, at[1] + sin((k / n) * TAU) * 0.36, at[2]]; // prettier-ignore
            for (let i = 0; i < n; i++) pipe(t, [q(i), q(i + 1.05)], 0.05, 7);
            for (const a of [0, 1]) rod(t, q(a * 4), q(a * 4 + 8), 0.035, 7);
            ball(t, ...at, 0.09, 1, 10, 6);
          }, shiny); // prettier-ignore
        });
        m.part('brass', (t) => rod(t, [at[0], at[1], -0.45], at, 0.05, 8), shiny);
        m.appear([0, 2.5, cz], () =>
          m.part('chestnut', (t) => pipe(t, [[0, 2.62, cz], [0, 2, cz], [0, 0.7, cz]], [0.13, 0.1, 0.12], 9), shiny), { after: 0.6, lasts: 5 }); // prettier-ignore
      },
    );
    /** It stands on a biscuit, and leans: `B` puts it straight. */
    const leans = 0.24;
    const foot: V3 = [-0.62, 0.1, cz];
    m.part('snow', (t) => lathe(t, [p(0, 0), p(0.8, 0), p(1.36, 0.1), p(1.34, 0.15), p(0.8, 0.07), p(0, 0.07)], 26, 0, cz), shiny); // prettier-ignore
    m.part('blue', (t) => ring(t, 0, 0.152, cz, 1.18, 1.3, 28), flat);
    const cup = m.toy(
      {
        name: 'the big cup',
        kind: 'once',
        secs: 7,
        sound: 'clunk',
        tread: true,
        then: [['clunk', 6.2, -3]], // prettier-ignore
        says: [
          'An empty cup, held very well.',
          'Straight as anything. Now somebody turn the tap!',
          'You hold it. Somebody else does the tap.',
        ],
      },
      () => {
        m.part('poppy', (t) => disc(t, 1.95, 0.02, cz - 0.35, 0.36, 20), {
          crease: 0,
          casts: false,
          pad: true,
        });
        m.part('snow', (t) => ring(t, 1.95, 0.026, cz - 0.35, 0.26, 0.31, 20), { crease: 0, casts: false });
        m.at({ at: foot, lean: (leans * 180) / Math.PI }, () =>
          m.move({ k: 'open', axis: [0, 0, 1], at: [0, 0, 0], by: -leans, time: 0.3 }, () =>
            m.at({ at: [-foot[0], -foot[1], -cz] }, () => {
              m.part('snow', (t) => lathe(t, [p(0, 0.1), p(0.55, 0.1), p(0.62, 0.2), p(0.86, 0.5), p(r, h), p(r - 0.07, h), p(0.79, 0.54), p(0.5, 0.3), p(0, 0.3)], 26, 0, cz), shiny); // prettier-ignore
              m.part(
                'blue',
                (t) => lathe(t, [p(0.885, 0.62), p(0.965, 0.92), p(0.9, 0.92)], 26, 0, cz),
                shiny,
              );
              m.part('gold', (t) => ring(t, 0, h + 0.006, cz, r - 0.08, r + 0.01, 28), shiny);
              m.part('snow', (t) => pipe(t, [[0.84, 0.42, cz], [1.28, 0.44, cz], [1.44, 0.72, cz], [1.3, 0.98, cz], [0.93, 0.9, cz]], [0.09, 0.08, 0.08, 0.08, 0.09], 9), shiny); // prettier-ignore
              m.part('chestnut', (t) => disc(t, 0, 0.42, cz, 0.68, 22), { ...shiny, casts: false });
            }),
          ),
        );
      },
    );
    // Without anybody at it: past it, all of it.
    m.of(wheel, () => m.appear([-1, 0.01, cz], () => m.of(cup, () => m.vanish([-1, 0.01, cz], () => {
      m.part('chestnut', (t) => {
        for (const [x, z, q] of [[-0.95, -0.2, 0.52], [-1.3, 0.25, 0.3], [-0.6, -0.6, 0.34], [-1.5, -0.35, 0.18]] as const) disc(t, x, 0.014 + q * 0.004, cz + z, q, 18, 0.8); // prettier-ignore
      }, { ...shiny, casts: false }); // prettier-ignore
    })), { after: 1.4 })); // prettier-ignore
    m.pair(
      wheel,
      cup,
      {
        at: [0, 0.5, cz],
        after: 1.1,
        then: [['glug', 1.2], ['bubbles', 2.4], ['glug', 3.1, -5], ['cheer', 4.2]], // prettier-ignore
        says: [
          '“Say when.” “When!”',
          'That’s not our straw.',
          '“Aaaah,” says somebody very big. “Lovely.”',
          'It’s for upstairs. Way, way upstairs.',
        ],
      },
      () => {
        m.part('chestnut', (t) => disc(t, 0, h - 0.1, cz, r - 0.1, 24), { ...shiny, casts: false });
        m.part('cream', (t) => around(9, 0.68, (x, z, _a, i) => ball(t, x, h - 0.07, cz + z, 0.1 + (i % 3) * 0.035, 0.7, 9, 5)), half); // prettier-ignore
        // And then this comes down.
        m.move({ k: 'open', way: [0, -1.5, 0], time: 0.6 }, () => {
          const at = (y: number): V3 => [0.3 + (y - 2.2) * 0.1, y, cz - 0.42];
          for (const second of [false, true])
            m.part(second ? 'snow' : 'poppy', (t) => {
              for (let i = second ? 1 : 0; i < 12; i += 2) pipe(t, [at(2.2 + i * 0.32), at(2.2 + (i + 1) * 0.32)], 0.13, 12); // prettier-ignore
            }, half); // prettier-ignore
        });
      },
    );
    m.place([-1.85, 0, -1.15], 'play', 'stand', 160);
    m.place([1.95, 0, cz - 0.35], 'play', 'stand', 235);
  },
});

/** For dunking, so that nobody burns their fingers. It works very well, up to the biscuit. */
export const dunker = piece({
  id: 'in_digteapot_dunker',
  name: 'The dunking machine',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_, m) {
    const y = 0.76;
    // The table is a button, and its foot a cotton reel.
    m.part('teal', (t) => drum(t, 0, 0, y - 0.09, y, 0.98, 26, 0.04), half);
    m.part('teal-', (t) => {
      ring(t, 0, y + 0.004, 0, 0.8, 0.86, 26);
      around(4, 0.24, (x, z) => disc(t, x, y + 0.004, z, 0.075, 12), 0.78);
    }, flat); // prettier-ignore
    m.part('oak', (t) => {
      drum(t, 0, 0, 0, 0.1, 0.42, 18, 0.03);
      drum(t, 0, 0, y - 0.2, y - 0.09, 0.42, 18, 0.03);
    }, half); // prettier-ignore
    m.part('flamingo', (t) => lathe(t, [p(0.3, 0.1), p(0.34, 0.34), p(0.3, 0.56)], 18), matt);
    const cx = -0.18;
    m.part('snow', (t) => {
      drum(t, cx, -0.1, y, y + 0.03, 0.34, 20, 0.01);
      lathe(t, [p(0, y + 0.03), p(0.13, y + 0.03), p(0.25, y + 0.34), p(0.22, y + 0.34), p(0.14, y + 0.12), p(0, y + 0.12)], 18, cx, -0.1); // prettier-ignore
      pipe(t, [[cx - 0.2, y + 0.12, -0.1], [cx - 0.36, y + 0.15, -0.1], [cx - 0.36, y + 0.27, -0.1], [cx - 0.23, y + 0.28, -0.1]], 0.024, 6); // prettier-ignore
    }, shiny); // prettier-ignore
    m.part('chestnut', (t) => disc(t, cx, y + 0.27, -0.1, 0.215, 18), { ...shiny, casts: false });
    // A post, an arm with a wheel at its end, and a string over it.
    const top = y + 1.36;
    m.part('oak', (t) => {
      bx(t, 0.55, y, 0.25, 0.3, 0.06, 0.3, 0.02);
      rod(t, [0.55, y, 0.25], [0.55, top, 0.25], 0.035, 8);
      rod(t, [0.6, top - 0.02, 0.27], [cx, top, -0.1], 0.03, 8);
      rod(t, [0.55, top - 0.4, 0.25], [0.2, top - 0.04, 0.08], 0.022, 7);
    }, half); // prettier-ignore
    m.toy(
      {
        name: 'the dunking machine',
        kind: 'once',
        secs: 6,
        sound: 'whirr',
        then: [['splash', 1.05, 4], ['whirr', 1.7, 4], ['clunk', 2.6, -4], ['giggle', 3]], // prettier-ignore
        says: [
          'Gone. They always go.',
          'Two seconds. One too many.',
          'It was a good biscuit.',
          'The bottom of that cup is mostly biscuit.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 0, 1], at: [cx, top, -0.1], rate: 0.8 }, () => {
          m.part('sunflower', (t) => {
            plate(t, cx, top, -0.14, 0.12, 0.04, 14);
            plate(t, cx, top, -0.04, 0.12, 0.04, 14);
          }, half); // prettier-ignore
          m.part('poppy', (t) => rod(t, [cx + 0.09, top, -0.2], [cx + 0.09, top, -0.14], 0.02, 6), half);
        });
        const [by, br] = [y + 0.74, 0.21];
        const bitten = (low: boolean): P2[] => Array.from({ length: 13 }, (_, i): P2 => {
          const a = (i / 12) * Math.PI + (low ? Math.PI : 0);
          return [cx + cos(a) * br, by + sin(a) * br];
        }); // prettier-ignore
        m.cue({ lasts: 1.6, slow: 0.7 }, () =>
          m.move({ k: 'open', way: [0, -0.42, 0] }, () => {
            m.part('ivory', (t) => rod(t, [cx, by + 0.16, -0.1], [cx, top + 0.5, -0.1], 0.01, 4), matt);
            m.part('poppy', (t) => bx(t, cx, by + 0.12, -0.1, 0.07, 0.16, 0.07, 0.015), half);
            m.part('crust', (t) => board(t, bitten(false), -0.13, 0.06, 0.015), matt);
            m.part('cocoa', (t) => {
              for (const [a, b] of [[-0.1, 0.07], [0.09, 0.05], [0, 0.13]] as const) plate(t, cx + a, by + b, -0.13, 0.022, 0.012, 7); // prettier-ignore
            }, matt); // prettier-ignore
            m.vanish([cx, by - 0.3, -0.1], () => m.part('crust', (t) => board(t, bitten(true), -0.13, 0.06, 0.015), matt), { after: 1 }); // prettier-ignore
          }),
        );
        m.appear([cx, y + 0.3, -0.1], () => m.part('chestnut', (t) => around(7, 0.2, (x, z, _a, i) => ball(t, cx + x, y + 0.44 + (i % 3) * 0.09, -0.1 + z, 0.03, 1, 6, 4)), shiny), { after: 1, lasts: 0.5 }); // prettier-ignore
      },
    );
    m.place([0.1, 0, -1.4], 'watch', 'stand', 180);
  },
});

/** A chair. It goes round. */
export const cupChair = piece({
  id: 'in_digteapot_chair',
  name: 'A teacup to sit in',
  shelf: 'seats',
  zero: 'middle',
  solid: 'none',
  params: { skin: skin('leaf') },
  build(o, m) {
    m.solidRound(0, 0, 0.55, 0.4);
    m.part('snow', (t) => lathe(t, [p(0, 0), p(0.5, 0), p(0.8, 0.06), p(0.79, 0.09), p(0.5, 0.05), p(0, 0.05)], 22), shiny); // prettier-ignore
    m.toy(
      {
        name: o.skin === 'leaf' ? 'the green cup' : 'the pink cup',
        kind: 'once',
        secs: 4.2,
        sound: 'whee',
        then: [['giggle', 1.2]], // prettier-ignore
        says: ['Round we go!', 'Mind your elbows. And your tea.', 'You’re the milk. You go in last.'],
      },
      () =>
        m.cue({ lasts: 3.8 }, () =>
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.55 }, () => {
            m.part(o.skin, (t) => {
              // (Lower at the front: that is where one gets in.)
              const line = [[0.34, 0.05], [0.42, 0.16], [0.56, 0.42], [0.62, 0.74], [0.56, 0.74], [0.5, 0.45], [0.4, 0.36]] as const; // prettier-ignore
              const n = 22;
              const at = (i: number, k: number): V3 => {
                const a = (i / n) * TAU;
                const [r, y] = line[k]!;
                return [cos(a) * r, y > 0.6 ? y - 0.22 * Math.max(0, -sin(a)) : y, sin(a) * r];
              };
              for (let i = 0; i < n; i++)
                for (let k = 0; k + 1 < line.length; k++) {
                  const q = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)];
                  const a = ((i + 0.5) / n) * TAU;
                  facing(t, q, k < 3 ? [cos(a), -0.2, sin(a)] : k === 3 ? [0, 1, 0] : [-cos(a), 0.3, -sin(a)]); // prettier-ignore
                }
            }, { ...shiny, crease: 40 }); // prettier-ignore
            m.part(o.skin, (t) => pipe(t, [[0.5, 0.3, 0.18], [0.86, 0.34, 0.32], [0.9, 0.56, 0.33], [0.58, 0.64, 0.2]], 0.05, 8), shiny); // prettier-ignore
            m.part('cream', (t) => drum(t, 0, 0, 0.3, 0.43, 0.42, 18, 0.05), matt);
          }),
        ),
    );
    m.place([0, 0.43, 0.02], 'rest', 'sit', 0);
  },
});

/** Two of them, up to the chest in it. */
function mole(m: RoomMaker, x: number, z: number, k: number, cap: string | null): void {
  m.at({ at: [x, 0, z], scale: k }, () => {
    m.part('gunmetal', (t) => {
      egg(t, 0, 0.1, 0, 0.17, 0.24, 0.16, 11, 7);
      ball(t, 0, 0.36, 0, 0.15, 0.95, 12, 8);
    }, matt); // prettier-ignore
    m.part('salmon', (t) => {
      ball(t, 0, 0.35, -0.165, 0.045, 0.9, 8, 5);
      for (const s of [-1, 1]) ball(t, s * 0.21, 0.2, -0.08, 0.065, 0.95, 8, 5);
    }, half); // prettier-ignore
    eyes(m, 0.41, -0.125, 0.062, 0.02);
    if (cap) m.part(cap, (t) => lathe(t, [p(0.16, 0.44), p(0.175, 0.47), p(0.15, 0.5), p(0.13, 0.58), p(0, 0.62)], 12), half); // prettier-ignore
  });
}
export const bath = piece({
  id: 'in_digteapot_bath',
  name: 'The small teapot. It’s taken',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_, m) {
    // On a stove, as somebody likes it hot.
    m.part('gunmetal', (t) => {
      drum(t, 0, 0, 0.08, 0.5, 0.56, 20, 0.04);
      drum(t, 0, 0, 0.5, 0.56, 0.62, 20, 0.02);
      around(3, 0.42, (x, z) => ball(t, x, 0.05, z, 0.07, 1, 7, 4));
    }, half); // prettier-ignore
    m.part('marigold', (t) => {
      for (const x of [-0.16, 0, 0.16]) board(t, round(8, 0.05, x, 0.28, 1.6), -0.6 + Math.abs(x) * 0.18, 0.04);
    }, lit); // prettier-ignore
    m.part('snow', (t) => {
      lathe(t, [p(0, 0.56), p(0.42, 0.56), p(0.45, 0.62), p(0.68, 0.86), p(0.72, 1.1), p(0.6, 1.36), p(0.42, 1.46), p(0.42, 1.5), p(0.36, 1.5), p(0.36, 1.4), p(0, 1.4)], 24); // prettier-ignore
      pipe(t, [[0.6, 0.86, 0], [0.92, 0.94, 0], [1.03, 1.24, 0], [1.2, 1.46, 0]], [0.17, 0.13, 0.09, 0.075], 10); // prettier-ignore
      pipe(t, [[-0.62, 1.28, 0], [-0.94, 1.38, 0], [-1.08, 1.14, 0], [-0.94, 0.88, 0], [-0.66, 0.86, 0]], 0.055, 8); // prettier-ignore
    }, shiny); // prettier-ignore
    m.part('blue', (t) => {
      lathe(t, [p(0.715, 1.02), p(0.728, 1.1), p(0.7, 1.18)], 24);
      around(9, 0.66, (x, z) => ball(t, x, 0.84, z, 0.05, 1, 7, 4), 0.2);
    }, shiny); // prettier-ignore
    m.part('milk', (t) => disc(t, 0, 1.42, 0, 0.36, 18), flat);
    m.toy(
      {
        name: 'the small teapot',
        kind: 'once',
        secs: 5,
        sound: 'splash',
        then: [['giggle', 0.4, 6], ['bubbles', 1.6], ['clunk', 4.7, 5]], // prettier-ignore
        says: [
          '“Occupied!”',
          '“Oh, it’s you. Pass the soap?”',
          '“We’ll be out on Thursday.”',
          '“There’s a big one outside. We had to leave.”',
        ],
      },
      () => {
        m.appear([0, 1.3, 0], () => {
          m.at({ at: [0, 1.4, 0] }, () => {
            mole(m, -0.15, 0, 0.92, 'pool');
            mole(m, 0.17, 0.04, 0.7, null);
          });
          m.part('snow', (t) => around(6, 0.27, (x, z, _a, i) => ball(t, x, 1.46, z, 0.07 + (i % 2) * 0.03, 0.9, 8, 5)), half); // prettier-ignore
        }, { after: 0.15, lasts: 4.4 }); // prettier-ignore
        m.move({ k: 'open', way: [0.12, 0.86, 0.1], time: 0.18 }, () => {
          m.part('snow', (t) => lathe(t, [p(0, 1.5), p(0.44, 1.5), p(0.42, 1.55), p(0.22, 1.66), p(0, 1.69)], 22), shiny); // prettier-ignore
          m.part('gold', (t) => ball(t, 0, 1.75, 0, 0.085, 1, 11, 7), shiny);
        });
      },
    );
    m.place([0, 0, -1.15], 'watch', 'stand', 180);
  },
});

/** She does milk. */
export const jug = piece({
  id: 'in_digteapot_jug',
  name: 'The milk jug',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_, m) {
    m.toy(
      {
        name: 'the milk jug',
        kind: 'once',
        secs: 3.6,
        sound: 'moo',
        then: [['glug', 0.7, 4], ['moo', 2.6, 3]], // prettier-ignore
        says: ['That’s one moo of milk.', 'One moo or two?', 'She’s a jug. She does the accent very well.'],
      },
      () => {
        m.cue({ lasts: 2.3, slow: 0.35 }, () =>
          m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0.02, -0.4], by: -0.34 }, () => {
            m.part('ivory', (t) => lathe(t, [p(0, 0), p(0.4, 0), p(0.56, 0.16), p(0.6, 0.52), p(0.5, 0.9), p(0.46, 1.1), p(0.53, 1.28), p(0.47, 1.28), p(0.4, 1.1), p(0, 1.1)], 22), shiny); // prettier-ignore
            m.part('snow', (t) => disc(t, 0, 1.16, 0, 0.42, 18), { ...shiny, casts: false });
            m.part('walnut', (t) => {
              egg(t, 0.38, 0.52, 0.27, 0.26, 0.26, 0.24, 10, 6);
              egg(t, -0.45, 0.3, -0.02, 0.2, 0.17, 0.24, 9, 6);
              egg(t, 0.6, 1.02, -0.05, 0.17, 0.075, 0.08, 8, 5);
            }, shiny); // prettier-ignore
            m.part('ivory', (t) => {
              egg(t, -0.6, 1.02, -0.05, 0.17, 0.075, 0.08, 8, 5);
              pipe(t, [[0, 1.02, 0.42], [0, 1.12, 0.72], [0, 0.78, 0.88], [0, 0.44, 0.7], [0, 0.36, 0.5]], 0.065, 8); // prettier-ignore
            }, shiny); // prettier-ignore
            m.part('flamingo', (t) => egg(t, 0, 0.64, -0.53, 0.25, 0.18, 0.17, 12, 7), half);
            m.part('gold', (t) => {
              for (const s of [-1, 1]) pipe(t, [[s * 0.34, 1.2, -0.12], [s * 0.44, 1.4, -0.15], [s * 0.42, 1.52, -0.17]], [0.06, 0.045, 0.012], 7); // prettier-ignore
              ring(t, 0, 1.283, 0, 0.46, 0.54, 22);
            }, shiny); // prettier-ignore
            m.part('ink', (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.09, 0.68, -0.69, 0.035, 1.2, 7, 4);
            }, shiny); // prettier-ignore
            eyes(m, 0.92, -0.45, 0.19, 0.06);
          }),
        );
        m.appear([0, 1.2, -0.95], () => m.part('snow', (t) => pipe(t, [[0, 1.17, -0.9], [0, 1.12, -1.04], [0, 0.9, -1.1], [0, 0.26, -1.12]], [0.05, 0.05, 0.045, 0.04], 8), shiny), { after: 0.6, lasts: 1.5 }); // prettier-ignore
      },
    );
    m.part('sunflower', (t) => {
      lathe(t, [p(0, 0), p(0.12, 0), p(0.22, 0.28), p(0.19, 0.28), p(0.11, 0.06), p(0, 0.06)], 16, 0, -1.12);
      pipe(t, [[0.17, 0.08, -1.12], [0.32, 0.12, -1.12], [0.32, 0.22, -1.12], [0.2, 0.23, -1.12]], 0.022, 6);
    }, shiny); // prettier-ignore
    m.part('snow', (t) => disc(t, 0, 0.2, -1.12, 0.17, 14), { ...shiny, casts: false });
    m.solidRound(0, -1.12, 0.2, 0.3);
    m.place([-0.95, 0, -0.75], 'watch', 'stand', 235);
  },
});

/** One lump, or the lot? And a spoon that has opinions about distance. */
export const sugar = piece({
  id: 'in_digteapot_sugar',
  name: 'A tower of sugar, and a spoon',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_, m) {
    const s = 0.34;
    m.solid(-0.42, 0.42, -0.42, 0.42, 1.7);
    m.toy(
      {
        name: 'the sugar',
        kind: 'once',
        secs: 4,
        sound: 'clunk',
        then: [['clunk', 0.35, 4], ['tick', 0.9, 6], ['tick', 1.2, 4]], // prettier-ignore
        says: ['One lump, or the lot?', 'The tower leans a bit. So would you, if you were sugar.', 'Somebody has licked the third one.'], // prettier-ignore
      },
      () => {
        const lumps: readonly (readonly [number, number, number, number])[] = [[0.18, 0, -0.17, 4], [-0.18, 0, -0.16, -6], [0.17, 0, 0.18, 9], [-0.18, 0, 0.19, -3], [0.02, 1, -0.02, 28], [0.06, 2, 0.02, 9], [-0.01, 3, 0, 40], [0.05, 4, 0.03, 17]]; // prettier-ignore
        const one = (x: number, k: number, z: number, deg: number) =>
          m.at({ at: [x, k * s, z], deg }, () => {
            m.part('snow', (t) => bx(t, 0, 0.004, 0, s, s - 0.008, s, 0.035), half);
            m.part('mist', (t) => {
              for (const [a, b] of [[-0.09, 0.08], [0.08, 0.2], [0.02, 0.05]] as const) plate(t, a, b, -s / 2 - 0.001, 0.018, 0.004, 6); // prettier-ignore
            }, flat); // prettier-ignore
          });
        lumps.slice(0, 4).forEach((o) => one(...o));
        // (It sways, more and more of it the further up.)
        const sway = (from: number, by: number, make: () => void) =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, from * s, 0], by, every: 1.1 }, make);
        sway(1, 0.1, () => {
          one(...lumps[4]!);
          sway(2, 0.12, () => {
            one(...lumps[5]!);
            sway(3, 0.14, () => {
              one(...lumps[6]!);
              m.cue({ after: 0.3, lasts: 3 }, () => m.move({ k: 'open', way: [0.04, 0.42, 0], time: 0.15 }, () => one(...lumps[7]!))); // prettier-ignore
            });
          });
        });
      },
    );
    // A spoon over a cotton reel, with one on it.
    const [x, z] = [-1.05, -0.55];
    m.solid(x - 0.35, x + 0.35, z - 0.7, z + 0.9, 0.34);
    m.part('oak', (t) => {
      for (const y of [-0.16, 0.16]) rod(t, [x + y - 0.03, 0.15, z + 0.3], [x + y + 0.03, 0.15, z + 0.3], 0.15, 14); // prettier-ignore
    }, half); // prettier-ignore
    m.part('leaf', (t) => rod(t, [x - 0.13, 0.15, z + 0.3], [x + 0.13, 0.15, z + 0.3], 0.11, 14), matt);
    m.toy(
      {
        name: 'the spoon',
        kind: 'once',
        secs: 3.2,
        sound: 'boing',
        then: [['splash', 1.15, 5]], // prettier-ignore
        says: ['One lump. Coming over!', 'And it’s in!', 'Duck! No, not you. The other duck.'],
      },
      () => {
        const at: V3 = [x, 0.31, z + 0.3];
        m.cue({ lasts: 0.8 }, () =>
          m.move({ k: 'open', axis: [1, 0, 0], at, by: 0.46, time: 0.08 }, () =>
            m.at({ at, tip: 0 }, () => {
              m.part('silver', (t) => {
                rod(t, [0, 0, 0.95], [0, 0, -0.35], 0.04, 8);
                egg(t, 0, 0, 0.98, 0.08, 0.05, 0.12, 9, 5);
                egg(t, 0, -0.03, -0.66, 0.26, 0.07, 0.36, 16, 6);
              }, shiny); // prettier-ignore
              m.part('steel', (t) => egg(t, 0, 0.012, -0.66, 0.2, 0.045, 0.29, 14, 5), shiny);
            }),
          ),
        );
        const lump = () => m.part('snow', (t) => bx(t, x, 0.36, z - 0.36, 0.2, 0.2, 0.2, 0.025), half);
        m.vanish([x, 0.36, z - 0.36], lump);
        // (To the big cup, over everybody's heads.)
        m.far(() => m.passes([-3.35, 0.65, 3.1], lump, { after: 0.06, lasts: 1.05, up: 2.1 }));
      },
    );
    m.place([x, 0, z + 1.5], 'play', 'stand', 0);
  },
});

/** The owner. As much of him as there was room for. */
export const portrait = piece({
  id: 'in_digteapot_portrait',
  name: 'A portrait',
  shelf: 'walls',
  zero: 'wall',
  params: {},
  build(_, m) {
    const [w, h] = [1.66, 1.3];
    m.toy(
      {
        name: 'the portrait',
        kind: 'once',
        secs: 5.5,
        sound: 'slide',
        then: [['creak', 0.4, -4], ['slide', 5.1, -3]], // prettier-ignore
        says: [
          'Those are his slippers.',
          'The rest didn’t fit in the picture.',
          'He looks very nice. As far as the knees.',
          'It goes on upstairs.',
        ],
      },
      () => {
        const frame = (y0: number, y1: number, z: number, foot: boolean) =>
          m.part('gold', (t) => {
            for (const s of [-1, 1]) soft(t, s * (w / 2) - 0.06, s * (w / 2) + 0.06, y0 - 0.06, y1 + 0.06, z - 0.05, z + 0.03, 0.02); // prettier-ignore
            for (const y of foot ? [y0, y1] : [y1]) soft(t, -w / 2, w / 2, y - 0.06, y + 0.06, z - 0.05, z + 0.03, 0.02); // prettier-ignore
          }, shiny); // prettier-ignore
        // More of him, behind it: up it goes.
        m.move({ k: 'open', way: [0, h + 0.02, 0], time: 0.6 }, () => {
          frame(-h / 2, h / 2, -0.055, false);
          m.part('mint', (t) => soft(t, -w / 2, w / 2, -h / 2 - 0.04, h / 2, -0.05, -0.035, 0.005), flat);
          m.part('navy', (t) => {
            for (const s of [-1, 1]) board(t, [[s * 0.36 - 0.2, -h / 2 - 0.04], [s * 0.36 + 0.2, -h / 2 - 0.04], [s * 0.34 + 0.23, h / 2], [s * 0.34 - 0.23, h / 2]], -0.07, 0.01); // prettier-ignore
          }, matt); // prettier-ignore
          // A patch on one knee: a kind man.
          m.part('sunflower', (t) => board(t, [[0.2, 0.1], [0.5, 0.14], [0.47, 0.42], [0.18, 0.38]], -0.078, 0.006), matt); // prettier-ignore
        });
        frame(-h / 2, h / 2, -0.12, true);
        m.part('mint', (t) => soft(t, -w / 2, w / 2, -h / 2, h / 2, -0.115, -0.1, 0.005), flat);
        m.part('flamingo', (t) => board(t, round(20, 0.68, 0, -0.44, 0.24), -0.122, 0.006), matt);
        m.part('navy', (t) => {
          for (const s of [-1, 1]) board(t, [[s * 0.36 - 0.17, -0.2], [s * 0.36 + 0.17, -0.2], [s * 0.36 + 0.2, h / 2 - 0.06], [s * 0.36 - 0.2, h / 2 - 0.06]], -0.13, 0.01); // prettier-ignore
        }, matt); // prettier-ignore
        // Slippers, with a check and a bobble.
        m.part('poppy', (t) => {
          for (const s of [-1, 1]) egg(t, s * 0.38, -0.3, -0.16, 0.31, 0.17, 0.09, 14, 7);
        }, matt); // prettier-ignore
        m.part('poppy-', (t) => {
          for (const s of [-1, 1]) for (const x of [-0.14, 0, 0.14]) rod(t, [s * 0.38 + x, -0.42, -0.245], [s * 0.38 + x, -0.2, -0.245], 0.012, 4); // prettier-ignore
        }, flat); // prettier-ignore
        m.part('snow', (t) => {
          for (const s of [-1, 1]) {
            ball(t, s * 0.44, -0.2, -0.25, 0.065, 1, 9, 6);
            soft(t, s * 0.36 - 0.2, s * 0.36 + 0.2, -0.17, -0.09, -0.19, -0.13, 0.02);
          }
        }, matt); // prettier-ignore
      },
    );
  },
});

/** Everybody signs it. */
export const book = piece({
  id: 'in_digteapot_book',
  name: 'The guest book',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_, m) {
    m.part('oak', (t) => {
      drum(t, 0, 0, 0, 0.08, 0.34, 18, 0.03);
      rod(t, [0, 0.05, 0], [0, 0.95, 0.04], 0.06, 9);
    }, half); // prettier-ignore
    m.at({ at: [0, 1, 0], tip: -32 }, () => {
      m.part('oak', (t) => bx(t, 0, -0.05, 0, 1.24, 0.05, 0.84, 0.02), half);
      m.part('teal', (t) => bx(t, 0, 0, 0, 1.14, 0.03, 0.76, 0.01), half);
      m.part('cream', (t) => {
        for (const s of [-1, 1]) bx(t, s * 0.27, 0.03, 0, 0.52, 0.05, 0.7, 0.012);
      }, matt); // prettier-ignore
      const line = (t: Tris, x: number, z: number, l: number, y = 0.083) =>
        pipe(t, Array.from({ length: 7 }, (_, i): V3 => [x + l / 2 - (l * i) / 6, y, z + sin(i * 2.1) * 0.014]), 0.007, 4); // prettier-ignore
      m.part('navy', (t) => {
        for (const [z, l] of [[0.24, 0.36], [0.12, 0.4], [0, 0.3], [-0.12, 0.38], [-0.24, 0.22]] as const) line(t, 0.27, z, l); // prettier-ignore
      }, flat); // prettier-ignore
      // Page two: somebody has signed it as they could.
      m.part('chestnut', (t) => {
        const y = 0.083;
        for (const [x, z, r, k] of [[-0.29, -0.05, 0.12, 1.5], [-0.27, -0.22, 0.09, 0.9]] as const) disc(t, x, y, z, r, 16, k); // prettier-ignore
        for (const [x, z, r] of [[-0.21, 0.2, 0.055], [-0.29, 0.22, 0.04], [-0.35, 0.2, 0.035], [-0.4, 0.17, 0.03], [-0.44, 0.13, 0.026]] as const) disc(t, x, y, z, r, 12); // prettier-ignore
      }, flat); // prettier-ignore
      m.toy(
        {
          name: 'the guest book',
          kind: 'once',
          secs: 5,
          sound: 'swish',
          then: [['swish', 4.6, -3]], // prettier-ignore
          says: [
            '“Lovely tea.” Signed with a foot.',
            'Everybody wrote “nice”. One of them needed four pages.',
            '“Will come again.” Oh.',
          ],
        },
        () => {
          m.move({ k: 'open', axis: [0, 0, 1], at: [0, 0.088, 0], by: Math.PI * 0.97, time: 0.4 }, () => {
            m.part('ivory', (t) => bx(t, -0.265, 0.086, 0, 0.51, 0.006, 0.69, 0.002), matt);
            m.part('navy', (t) => {
              for (const [z, l] of [[0.22, 0.34], [0.08, 0.4], [-0.06, 0.28]] as const) line(t, -0.27, z, l, 0.096); // prettier-ignore
            }, flat); // prettier-ignore
          });
          m.part('poppy', (t) => {
            rod(t, [0.62, 0.04, -0.2], [0.62, 0.05, 0.16], 0.02, 6);
          }, half); // prettier-ignore
        },
      );
    });
    m.place([0, 0, -0.85], 'play', 'stand', 180);
  },
});

/** It does four hundred cups. */
export const teabag = piece({
  id: 'in_digteapot_bag',
  name: 'A very big teabag',
  shelf: 'walls',
  zero: 'wall',
  solid: 'none',
  params: {},
  build(_, m) {
    const top: V3 = [0, 3.3, -0.62];
    m.part('oak', (t) => {
      plate(t, 0, 3.3, 0, 0.17, 0.05, 14);
      rod(t, [0, 3.3, 0], [0, 3.3, -0.68], 0.045, 8);
      rod(t, [0, 2.98, -0.02], [0, 3.27, -0.42], 0.03, 7);
    }, half); // prettier-ignore
    m.toy(
      {
        name: 'the teabag',
        kind: 'once',
        secs: 4,
        sound: 'thump',
        then: [['steam', 0.3], ['thump', 1.3, -3]], // prettier-ignore
        says: [
          'Pff. It does four hundred cups.',
          'It hits back. Slowly.',
          'Don’t squeeze it. It’s had a long day.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: top, by: 0.3, every: 2.2 }, () => {
          m.part('ivory', (t) => rod(t, top, [0, 2.32, top[2]], 0.016, 5), matt);
          m.part('biscuit', (t) => {
            egg(t, 0, 1.86, top[2], 0.44, 0.52, 0.2, 14, 8);
            for (const s of [-1, 1]) for (const y of [1.46, 2.26]) egg(t, s * 0.33, y, top[2], 0.12, 0.12, 0.07, 8, 5); // prettier-ignore
          }, matt); // prettier-ignore
          m.part('larch-', (t) => egg(t, 0, 1.76, top[2] - 0.03, 0.33, 0.34, 0.185, 12, 6), matt);
          // Its label: a leaf, for tea.
          m.at({ at: [0.02, 2.62, top[2] - 0.05], lean: 8 }, () => {
            m.part('leaf', (t) => soft(t, -0.17, 0.17, -0.2, 0.2, -0.02, 0.01, 0.01), matt);
            m.part('snow', (t) => board(t, round(12, 0.1, 0, 0, 1.4), -0.03, 0.008), flat);
          });
        });
        m.appear([0, 2.3, top[2]], () => m.part('snow', (t) => {
          for (const [x, y, q] of [[-0.35, 2.55, 0.13], [0.3, 2.75, 0.16], [-0.12, 2.95, 0.12]] as const) ball(t, x, y, top[2] - 0.15, q, 0.9, 10, 6); // prettier-ignore
        }, matt), { after: 0.2, lasts: 1.6 }); // prettier-ignore
      },
    );
    m.solidRound(0, top[2], 0.42, 2.3, 1.2);
    m.place([0.1, 0, -1.6], 'play', 'stand', 180);
  },
});

/** They got it back. It visits. */
export const duck = piece({
  id: 'in_digteapot_duck',
  name: 'The duck',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_, m) {
    m.part('snow', (t) => lathe(t, [p(0, 0), p(0.5, 0), p(0.78, 0.13), p(0.74, 0.15), p(0.48, 0.07), p(0, 0.07)], 24), shiny); // prettier-ignore
    m.part('pool', (t) => disc(t, 0, 0.115, 0, 0.68, 22), { ...shiny, casts: false });
    m.toy(
      {
        name: 'the duck',
        kind: 'once',
        secs: 2.6,
        sound: 'squeak',
        then: [['squeak', 0.45, 4]], // prettier-ignore
        says: [
          'It’s rubber. It still has opinions.',
          'The moles got it back. It visits.',
          'It has kept the hat.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.1, 0], by: 0.2, every: 0.9 }, () => {
          m.part('sunflower', (t) => {
            egg(t, 0, 0.42, 0.05, 0.42, 0.34, 0.52, 16, 9);
            egg(t, 0, 0.56, 0.52, 0.13, 0.15, 0.17, 9, 6);
            ball(t, 0, 0.92, -0.2, 0.29, 0.98, 15, 10);
            for (const s of [-1, 1]) egg(t, s * 0.38, 0.48, 0.12, 0.09, 0.17, 0.27, 9, 6);
          }, shiny); // prettier-ignore
          m.part('tangerine', (t) => egg(t, 0, 0.86, -0.5, 0.14, 0.055, 0.14, 11, 6), shiny);
          eyes(m, 0.98, -0.435, 0.12, 0.045);
          m.part('pool', (t) => lathe(t, [p(0.3, 1), p(0.35, 1.06), p(0.29, 1.1), p(0.31, 1.18), p(0.22, 1.32), p(0, 1.38)], 16, 0, -0.18), half); // prettier-ignore
          m.part('flamingo', (t) => around(7, 0.27, (x, z, _a, i) => ball(t, x, 1.17 + (i % 2) * 0.06, z - 0.18, 0.04, 1, 7, 4)), half); // prettier-ignore
        }),
    );
    m.place([0, 0, -1.15], 'watch', 'stand', 180);
  },
});

/** A lamp somebody has knitted, by mistake. */
export const pompom = piece({
  id: 'in_digteapot_lamp',
  name: 'The pom-pom lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_, m) {
    m.part('oak', (t) => {
      drum(t, 0, 0, 0, 0.07, 0.24, 16, 0.02);
      rod(t, [0, 0.05, 0], [0, 1.72, 0], 0.03, 7);
    }, half); // prettier-ignore
    m.toy(
      { name: 'the pom-pom lamp', dusk: true, sound: 'click', says: ['It’s a pom-pom. It wanted to be a lamp.', 'Warm, soft, and a bit too bright.'] }, // prettier-ignore
      () => {
        m.part('butter', (t) => ball(t, 0, 1.94, 0, 0.27, 1, 14, 9), { gloss: 0, glow: 0.9 });
        m.part('cream', (t) => {
          for (let i = 0; i < 16; i++) {
            const a = i * 2.4;
            const u = -0.8 + (i / 15) * 1.65;
            const q = Math.sqrt(Math.max(0, 1 - u * u));
            ball(t, cos(a) * q * 0.25, 1.94 + u * 0.25, sin(a) * q * 0.25, 0.06, 1, 6, 4);
          }
        }, { gloss: 0, glow: 0.5 }); // prettier-ignore
        m.lamp([0, 1.94, 0], 'butter', 1.3, 6);
      },
    );
  },
});

/** Who knits all this? Nobody has ever seen them stop. */
export const knitting = piece({
  id: 'in_digteapot_knitting',
  name: 'Somebody’s knitting',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_, m) {
    // A basket, and wool in it.
    m.part('larch', (t) => lathe(t, [p(0, 0), p(0.5, 0), p(0.62, 0.2), p(0.66, 0.46), p(0.58, 0.46), p(0.5, 0.3), p(0, 0.3)], 20), matt); // prettier-ignore
    m.part('oak', (t) => {
      ring(t, 0, 0.465, 0, 0.56, 0.68, 20);
      lathe(t, [p(0.61, 0.17), p(0.645, 0.23), p(0.62, 0.26)], 20);
    }, matt); // prettier-ignore
    m.part('blue', (t) => ball(t, -0.28, 0.5, 0.12, 0.27, 1, 13, 8), matt);
    m.part('sunflower', (t) => ball(t, 0.26, 0.48, 0.24, 0.24, 1, 12, 8), matt);
    m.toy(
      {
        name: 'the knitting',
        kind: 'once',
        secs: 5,
        sound: 'tick',
        then: [['tick', 0.25, 4], ['tick', 0.5], ['tick', 0.75, 4], ['tick', 1], ['tick', 1.25, 4], ['tick', 1.5], ['pop', 1.9, 5]], // prettier-ignore
        says: [
          'It’s a cosy for the cosy.',
          'Knit one, drop one, blame the mole.',
          'Nearly finished. It’s been nearly finished for years.',
        ],
      },
      () => {
        m.part('poppy', (t) => ball(t, 0.05, 0.55, -0.16, 0.29, 1, 14, 9), matt);
        for (const s of [-1, 1])
          m.cue({ lasts: 1.9 }, () =>
            m.move(
              {
                k: 'swing',
                axis: [0, 0, 1],
                at: [s * 0.1, 0.66, -0.2],
                by: 0.3 * s,
                every: 0.5,
                phase: s > 0 ? 0 : 0.5,
              },
              () => {
                // prettier-ignore
                m.part('oak', (t) => rod(t, [s * 0.02, 0.62, -0.22 - s * 0.04], [s * 0.56, 1.42, -0.22 - s * 0.04], 0.032, 7), half); // prettier-ignore
                m.part('gold', (t) => ball(t, s * 0.57, 1.45, -0.22 - s * 0.04, 0.075, 1, 9, 6), shiny);
              },
            ),
          );
        // Out over the edge it comes, one more row at a time.
        m.cue({ lasts: 4.4, slow: 1.8 }, () =>
          m.move(
            { k: 'open', way: [0, 0, -0.72] },
            () =>
            (['sunflower', 'blue', 'poppy'] as const).forEach((c, k) =>
              m.part(c, (t) => {
                for (let i = k; i < 6; i += 3) bx(t, 0, 0.018, -0.62 + 0.72 - i * 0.13, 0.52, 0.035, 0.13, 0.01);
              }, matt),
            ), // prettier-ignore
          ),
        );
      },
    );
    m.place([-0.2, 0, -1.7], 'watch', 'stand', 180);
  },
});

/** The floor is a saucer, if one stands far enough back. */
export const saucer = piece({
  id: 'in_digteapot_floor',
  name: 'A saucer for a rug',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_, m) {
    const on = { crease: 0, casts: false };
    m.part('snow', (t) => disc(t, 0, 0.008, 0, 3.5, 40), on);
    m.part('blue', (t) => {
      ring(t, 0, 0.012, 0, 2.7, 2.95, 40);
      around(16, 2.4, (x, z) => disc(t, x, 0.012, z, 0.12, 10));
    }, on); // prettier-ignore
    m.part('gold', (t) => ring(t, 0, 0.012, 0, 3.36, 3.5, 40), on);
  },
});

const W = 13.8;
const D = 11;
/** (Fourteen of them, no two neighbours quite as long as each other.) */
const WALLS = wallsOf('round', W, D);
const wide = (i: number) => Math.round(WALLS[i]!.l * 100) / 100;
const wall = (i: number, gap = false): RoomUse => ({
  p: 'in_digteapot_wool',
  wall: [i, 0, 0],
  o: { w: wide(i), gap },
});

const room: RoomRecipe = {
  v: 1,
  id: 'digteapot',
  name: 'Hall of the teapot',
  w: W,
  d: D,
  h: 4,
  shape: 'round',
  floor: 'carpet',
  paper: 'plain',
  paint: {
    floor: 'lagoon',
    floor2: 'teal',
    wall: 'poppy',
    wall2: 'sunflower',
    trim: 'snow',
    wood: 'oak',
    one: 'blue',
    two: 'poppy',
    three: 'sunflower',
  },
  says: [
    'I only came for the biscuit.',
    'Is it warm in here, or is it the wool?',
    'My grandmother did that stripe. The wobbly one.',
    'Whoever he is, he takes four sugars. Big ones.',
    'Don’t touch the thread. I touched the thread.',
    'Nobody has seen anything. That’s what we say if he asks.',
  ],
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.9, h: 2.6, top: 'round', glass: true, c: 'snow' },
    ...[2, 5, 8, 12].map((i) => ({
      kind: 'window' as const,
      wall: i,
      along: 0,
      w: 1.25,
      h: 1.25,
      up: 1.7,
      top: 'round' as const,
      c: 'snow',
    })),
  ],
  pieces: [
    { p: 'in_digteapot_floor', at: [0, 0, -0.4] },
    ...[1, 3, 7, 9, 10, 11, 13].map((i) => wall(i)),
    ...[2, 5, 8, 12].map((i) => wall(i, true)),
    wall(4),
    { p: 'in_digteapot_thread', wall: [6, 0, 0], o: { w: wide(6) } },
    { p: 'in_digteapot_tap', wall: [7, 0, 0] },
    { p: 'in_digteapot_dunker', at: [0.2, 0, -0.9] },
    { p: 'in_digteapot_chair', at: [-1.75, 0, -1.35], deg: -60, o: { skin: 'leaf' } },
    { p: 'in_digteapot_chair', at: [2.15, 0, -1.2], deg: 70, o: { skin: 'flamingo' } },
    { p: 'in_digteapot_bath', at: [4.1, 0, 2.55], deg: 22 },
    { p: 'in_digteapot_portrait', wall: [9, 0, 2.5] },
    { p: 'in_digteapot_bag', wall: [11, 0, 0] },
    { p: 'in_digteapot_jug', at: [-3.7, 0, 1.75], deg: -24 },
    { p: 'in_digteapot_sugar', at: [5.2, 0, -0.3] },
    { p: 'in_digteapot_book', at: [-4.1, 0, -0.9], deg: -40 },
    { p: 'in_digteapot_duck', at: [-3.6, 0, -3.1], deg: -22 },
    { p: 'in_digteapot_knitting', at: [4.1, 0, -2.75], deg: 40 },
    { p: 'in_digteapot_lamp', at: [2.55, 0, 4.35] },
    { p: 'in_doormat', at: [0, 0, -4.7], o: { w: 1.4, skin: 'blue' } },
  ],
};
export default room;
