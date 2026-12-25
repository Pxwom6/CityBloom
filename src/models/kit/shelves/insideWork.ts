import { count, pick, piece, size, skin, yes } from '../../../inside/furniture';
import type { RoomMaker } from '../../../inside/maker';
import type { RoomSound } from '../../../inside/sounds';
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
} from '../../../inside/shapes';
import { good, GOODS_NAMES, roomy } from './insideGoods';
import { cup, laid, legs, steam, trinket } from './insideHome';

/** Offices, workshops, factories, laboratories. Machines here are toys: round corners, one big lever, a friendly noise. */

const shiny = { gloss: 1 };
const flat = { crease: 0, casts: false };
const lit = { glow: 1, casts: false };

/** A wheel with teeth, flat against a wall or on edge: its middle at 0, facing the street. */
export function cog(m: RoomMaker, c: string, r: number, teeth: number, thick = 0.08): void {
  m.part(
    c,
    (t) => {
      const q: P2[] = [];
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * Math.PI * 2;
        const s = (Math.PI * 2) / teeth;
        for (const [k, d] of [
          [1, -0.28],
          [1.16, -0.16],
          [1.16, 0.16],
          [1, 0.28],
        ] as const)
          q.push(p(cos(a + d * s) * r * k, sin(a + d * s) * r * k));
      }
      board(t, q, -thick, thick, 0.01);
    },
    { gloss: 0.7 },
  );
  m.part(
    `${c}--`,
    (t) => {
      for (let i = 0; i < 5; i++)
        board(
          t,
          round(9, r * 0.17, cos(i * 1.257) * r * 0.55, sin(i * 1.257) * r * 0.55),
          -thick - 0.002,
          0.003,
        );
    },
    flat,
  );
  m.part('chrome', (t) => board(t, round(12, r * 0.2), -thick - 0.04, 0.05, 0.012), shiny);
}

export const desk = piece({
  id: 'in_desk',
  name: 'Desk',
  shelf: 'work',
  zero: 'middle',
  params: {
    w: size('Width', 1.4, 0.9, 2.6, 0.1),
    skin: skin('wood'),
    on: pick('On it', ['computer', 'papers', 'plans', 'typewriter', 'nothing'], 'computer'),
    mug: yes('Mug', true),
    chair: yes('Chair', true),
    seat: skin('one', 'Seat'),
  },
  solid: 'own',
  build(o, m) {
    const { w } = o;
    m.part(
      o.skin,
      (t) => {
        soft(t, -w / 2, w / 2, 0.68, 0.73, -0.34, 0.34, 0.018);
        for (const s of [-1, 1])
          soft(t, s * (w / 2 - 0.22) - 0.18, s * (w / 2 - 0.22) + 0.18, 0, 0.69, -0.3, 0.3, 0.014);
      },
      { gloss: 0.4 },
    );
    m.part(
      `${o.skin}+`,
      (t) => {
        for (const s of [-1, 1])
          for (let i = 0; i < 3; i++)
            soft(
              t,
              s * (w / 2 - 0.22) - 0.155,
              s * (w / 2 - 0.22) + 0.155,
              0.06 + i * 0.21,
              0.24 + i * 0.21,
              0.28,
              0.315,
              0.01,
            );
        soft(t, -w / 2 + 0.05, w / 2 - 0.05, 0.1, 0.66, -0.31, -0.28, 0.01);
      },
      { gloss: 0.4 },
    );
    m.solid(-w / 2, w / 2, -0.34, 0.34, 0.75);
    m.at({ at: [0, 0.73, 0] }, () => {
      if (o.on === 'computer') computer(m);
      else if (o.on === 'typewriter') {
        m.toy(
          { name: 'typewriter', kind: 'once', secs: 1.6, sound: 'type', says: ['Tik tik tik DING.'] },
          () => {
            m.part(
              'two',
              (t) => {
                soft(t, -0.2, 0.2, 0, 0.12, -0.12, 0.18, 0.03);
              },
              { gloss: 0.8 },
            );
            m.part(
              'ink',
              (t) => {
                pipe(t, [v(-0.22, 0.17, -0.06), v(0.22, 0.17, -0.06)], 0.035, 7);
              },
              shiny,
            );
            m.move({ k: 'bob', way: [0.12, 0, 0], every: 0.5 }, () =>
              m.part('snow', (t) => box(t, -0.13, 0.09, 0.17, 0.4, -0.065, -0.055)),
            );
            m.part('snow', (t) => {
              for (let i = 0; i < 12; i++)
                ball(t, -0.13 + (i % 4) * 0.087, 0.125, 0.05 + Math.floor(i / 4) * 0.045, 0.014, 0.7, 6, 3);
            });
          },
        );
      } else if (o.on === 'papers') {
        for (const [x, d, i] of [
          [-0.3, 8, 0],
          [0.25, -14, 1],
          [0.0, 4, 2],
        ] as const)
          m.at({ at: [x, 0, 0.05], deg: d }, () => good(m, 'papers', i));
      } else if (o.on === 'plans') {
        m.part('pool', (t) => soft(t, -0.36, 0.3, 0, 0.008, -0.22, 0.24, 0.003), flat);
        m.part(
          'snow',
          (t) => {
            for (const [x0, x1, z0, z1] of [
              [-0.28, 0.2, -0.14, -0.13],
              [-0.28, 0.2, 0.15, 0.16],
              [-0.28, -0.27, -0.14, 0.15],
              [0.19, 0.2, -0.14, 0.15],
              [-0.05, -0.04, -0.14, 0.02],
              [-0.28, -0.04, 0.02, 0.03],
            ] as const)
              box(t, x0, x1, 0.008, 0.01, z0, z1, ['y-']);
          },
          flat,
        );
        m.at({ at: [0.42, 0, 0.1] }, () => good(m, 'tools', 0));
      }
      if (o.mug) m.at({ at: [w / 2 - 0.16, 0, 0.14] }, () => cup(m, 0, 0, 0, 'three'));
    });
    if (o.chair) m.at({ at: [0, 0, 0.62] }, () => swivel(m, o.seat));
    m.at({ at: [0, 0.5, 0.6] }, () => m.place([0, 0, 0], 'desk', 'sit', 0));
  },
});

function computer(m: RoomMaker): void {
  // (Its screen looks at whoever sits behind the desk; its back, with a sticker, at us.)
  m.toy(
    {
      name: 'computer',
      on: true,
      sound: 'click',
      says: ['Have you tried turning it off and on again?', 'It’s a spreadsheet of biscuits.'],
    },
    () => {
      m.part(
        'ink',
        (t) => {
          soft(t, -0.24, 0.24, 0.1, 0.42, -0.12, -0.08, 0.014);
          soft(t, -0.11, 0.11, 0, 0.015, -0.17, -0.01, 0.006);
          box(t, -0.025, 0.025, 0, 0.2, -0.115, -0.085);
        },
        { gloss: 0.8 },
      );
      m.part('screen', (t) => box(t, -0.215, 0.215, 0.125, 0.395, -0.081, -0.076, ['z-']), {
        ...lit,
        crease: 0,
      });
      m.lamp([0, 0.25, 0.12], 'screen', 0.35, 1.4);
      m.part('sunflower', (t) => board(t, star(5, 0.045, 0.02, 0, 0.27), -0.124, 0.004), flat);
      m.part('snow', (t) => {
        soft(t, -0.17, 0.15, 0, 0.018, 0.08, 0.2, 0.006);
        soft(t, 0.2, 0.26, 0, 0.022, 0.1, 0.18, 0.01);
      });
    },
  );
}

export function swivel(m: RoomMaker, c: string): void {
  m.part(
    'iron',
    (t) => {
      for (let k = 0; k < 5; k++) {
        const a = k * 1.257;
        pipe(t, [v(0, 0.09, 0), v(cos(a) * 0.24, 0.04, sin(a) * 0.24)], 0.018, 4);
        ball(t, cos(a) * 0.24, 0.03, sin(a) * 0.24, 0.03, 1, 6, 3);
      }
      pipe(t, [v(0, 0.08, 0), v(0, 0.42, 0)], 0.026, 6);
    },
    shiny,
  );
  m.part(c, (t) => {
    soft(t, -0.22, 0.22, 0.41, 0.49, -0.21, 0.21, 0.035);
    soft(t, -0.2, 0.2, 0.56, 0.98, 0.17, 0.24, 0.032);
  });
  m.part('iron', (t) => pipe(t, [v(0, 0.44, 0.16), v(0, 0.66, 0.25)], 0.018, 5));
}

export const officeChair = piece({
  id: 'in_office_chair',
  name: 'Swivel chair',
  shelf: 'seats',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('one') },
  build(o, m) {
    m.toy({ name: 'chair', kind: 'once', secs: 3, sound: 'whee', says: ['Wheeee.'] }, () =>
      m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 1.1 }, () => swivel(m, o.skin)),
    );
    m.place([0, 0.5, 0], 'desk', 'sit');
  },
});

export const meeting = piece({
  id: 'in_meeting',
  name: 'Meeting table',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Length', 2.4, 1.4, 4.4, 0.2),
    skin: skin('wood'),
    seat: skin('one', 'Seats'),
    on: pick('On it', ['cake', 'tea', 'dinner', 'none'], 'cake'),
  },
  build(o, m) {
    const w = o.w;
    m.part(
      o.skin,
      (t) => {
        const q: P2[] = [];
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * Math.PI * 2;
          const [c, s] = [cos(a), sin(a)];
          q.push(
            p(
              (c < 0 ? -1 : 1) * Math.sqrt(Math.abs(c)) * (w / 2),
              (s < 0 ? -1 : 1) * Math.sqrt(Math.abs(s)) * 0.5,
            ),
          );
        }
        facing(
          t,
          q.map(([x, z]) => v(x, 0.73, z)),
          [0, 1, 0],
        );
        facing(
          t,
          q.map(([x, z]) => v(x, 0.67, z)),
          [0, -1, 0],
        );
        for (let i = 0; i < 20; i++) {
          const [a, b] = [q[i]!, q[(i + 1) % 20]!];
          facing(
            t,
            [v(a[0], 0.67, a[1]), v(b[0], 0.67, b[1]), v(b[0], 0.73, b[1]), v(a[0], 0.73, a[1])],
            [a[0] + b[0], 0, a[1] + b[1]],
          );
        }
        for (const s of [-1, 1])
          lathe(t, [p(0.28, 0), p(0.24, 0.05), p(0.09, 0.09), p(0.08, 0.66)], 10, s * w * 0.26, 0);
      },
      { gloss: 0.7 },
    );
    m.solid(-w / 2, w / 2, -0.5, 0.5, 0.75);
    laid(m, o.on, w * 0.9, 1, 0.73, Math.max(2, Math.round(w / 0.8) * 2), false);
    const n = Math.round(w / 0.8);
    for (const s of [-1, 1])
      for (let i = 0; i < n; i++)
        m.at({ at: [((i + 0.5) / n - 0.5) * w * 0.88, 0, s * 0.72], deg: s > 0 ? 0 : 180 }, () => {
          swivel(m, o.seat);
          m.place([0, 0.5, 0], 'desk', 'sit');
        });
  },
});

export const chart = piece({
  id: 'in_chart',
  name: 'Chart on legs',
  shelf: 'work',
  zero: 'middle',
  params: { of: pick('Shows', ['up', 'pie', 'plan', 'map'], 'up') },
  build(o, m) {
    m.part('wood', (t) => {
      for (const s of [-1, 1]) pipe(t, [v(s * 0.12, 1.7, 0.02), v(s * 0.42, 0, -0.1)], 0.02, 5);
      pipe(t, [v(0, 1.7, 0.02), v(0, 0, 0.42)], 0.02, 5);
    });
    m.at({ at: [0, 0.72, -0.075], lean: 4 }, () => {
      m.part('snow', (t) => soft(t, -0.5, 0.5, 0, 0.78, -0.03, 0, 0.01), { gloss: 0.6 });
      const z = -0.034;
      if (o.of === 'up') {
        for (let i = 0; i < 5; i++)
          m.part(
            ['one', 'two', 'three', 'leaf', 'plum'][i]!,
            (t) => box(t, 0.3 - i * 0.16, 0.4 - i * 0.16, 0.1, 0.2 + i * 0.09, z, -0.03, ['z+']),
            flat,
          );
        m.part(
          'tomato',
          (t) => pipe(t, [v(0.4, 0.3, z), v(0.1, 0.45, z), v(0, 0.4, z), v(-0.38, 0.7, z)], 0.012, 4),
          flat,
        );
      } else if (o.of === 'pie') {
        const cs = ['one', 'two', 'three'];
        let a = 0;
        for (const [i, k] of [0.5, 0.3, 0.2].entries()) {
          const n = 8;
          m.part(
            cs[i]!,
            (t) => {
              const q: P2[] = [p(0, 0.39)];
              for (let j = 0; j <= n; j++) {
                const b = (a + (k * j) / n) * Math.PI * 2;
                q.push(p(cos(b) * 0.29, 0.39 + sin(b) * 0.29));
              }
              board(t, q, z, 0.003);
            },
            flat,
          );
          a += k;
        }
      } else if (o.of === 'plan') {
        m.part('pool', (t) => box(t, -0.42, 0.42, 0.08, 0.7, z, -0.03, ['z+']), flat);
        m.part(
          'snow',
          (t) => {
            board(
              t,
              [p(-0.25, 0.15), p(0.25, 0.15), p(0.25, 0.42), p(0, 0.62), p(-0.25, 0.42)],
              z - 0.002,
              0.002,
            );
          },
          flat,
        );
        m.part(
          'pool',
          (t) => {
            box(t, -0.06, 0.06, 0.15, 0.32, z - 0.005, z - 0.002, ['z+']);
            for (const s of [-1, 1])
              box(t, s * 0.15 - 0.04, s * 0.15 + 0.04, 0.28, 0.38, z - 0.005, z - 0.002, ['z+']);
          },
          flat,
        );
      } else {
        m.part('powder', (t) => box(t, -0.45, 0.45, 0.05, 0.73, z, -0.03, ['z+']), flat);
        m.part(
          'leaf',
          (t) => {
            board(t, round(9, 0.17, 0.18, 0.45), z - 0.003, 0.003);
            board(t, round(8, 0.2, -0.16, 0.3, 0.7), z - 0.003, 0.003);
          },
          flat,
        );
        m.part('tomato', (t) => board(t, star(4, 0.05, 0.02, -0.12, 0.32), z - 0.006, 0.003), flat);
      }
    });
    m.place([0.75, 0, -0.35], 'teach', 'stand', 20);
  },
});

export const waterCooler = piece({
  id: 'in_water_cooler',
  name: 'Water cooler',
  shelf: 'work',
  zero: 'back',
  params: { skin: skin('snow') },
  build(o, m) {
    m.part(o.skin, (t) => soft(t, -0.18, 0.18, 0, 0.95, -0.36, 0, 0.03), { gloss: 0.7 });
    m.toy(
      {
        name: 'water cooler',
        kind: 'once',
        secs: 2.4,
        sound: 'glug',
        says: ['Glug.', 'Best gossip in the building.'],
      },
      () => {
        m.part(
          'pool',
          (t) =>
            lathe(
              t,
              [p(0, 0.95), p(0.06, 0.95), p(0.15, 1.04), p(0.155, 1.3), p(0.12, 1.38), p(0, 1.4)],
              13,
              0,
              -0.18,
            ),
          { gloss: 1, glow: 0.12 },
        );
        m.move({ k: 'flicker', at: [0, 1.05, -0.18], by: 0.2, rate: 0.9, rise: 0.24 }, () =>
          m.part('snow', (t) => ball(t, 0.03, 1.05, -0.31, 0.035, 1, 7, 4), { casts: false }),
        );
      },
    );
    m.part('tomato', (t) => soft(t, -0.1, -0.05, 0.72, 0.8, -0.4, -0.35, 0.01), shiny);
    m.part('pool', (t) => soft(t, 0.05, 0.1, 0.72, 0.8, -0.4, -0.35, 0.01), shiny);
    m.place([0, 0, -0.85], 'rest', 'stand', 180);
  },
});

export const belt = piece({
  id: 'in_belt',
  name: 'Conveyor belt',
  shelf: 'work',
  zero: 'middle',
  params: {
    w: size('Length', 4, 1.2, 12, 0.2),
    h: size('Height', 0.72, 0.3, 1.6, 0.02),
    of: pick('Carries', GOODS_NAMES, 'biscuits'),
    n: count('How many', 7, 2, 18),
    skin: skin('one'),
    big: size('How big', 1.7, 0.8, 3, 0.1),
    slow: size('Seconds to cross', 9, 3, 30, 1),
  },
  build(o, m) {
    const { w, h } = o;
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1])
          soft(t, -w / 2, w / 2, h - 0.12, h + 0.03, s * 0.31 - 0.03, s * 0.31 + 0.03, 0.014);
        const n = Math.max(2, Math.round(w / 1.4) + 1);
        for (let i = 0; i < n; i++) {
          const x = -w / 2 + 0.12 + (i * (w - 0.24)) / (n - 1);
          for (const z of [-0.26, 0.26]) box(t, x - 0.035, x + 0.035, 0, h - 0.1, z - 0.035, z + 0.035);
          box(t, x - 0.03, x + 0.03, h * 0.3, h * 0.3 + 0.05, -0.26, 0.26);
        }
      },
      { gloss: 0.7 },
    );
    m.toy({ name: 'belt', on: true, sound: 'belt', says: ['Mind your sleeves.'] }, () => {
      m.part(
        'rubber',
        (t) => {
          box(t, -w / 2 + 0.04, w / 2 - 0.04, h - 0.03, h, -0.28, 0.28, ['y-']);
          for (const s of [-1, 1])
            pipe(
              t,
              [v(s * (w / 2 - 0.04), h - 0.045, -0.28), v(s * (w / 2 - 0.04), h - 0.045, 0.28)],
              0.045,
              8,
            );
        },
        { crease: 30 },
      );
      const lines = Math.round(w / 0.4);
      for (let i = 0; i < lines; i++)
        m.move({ k: 'ride', way: [w - 0.1, 0, 0], every: o.slow, phase: i / lines }, () =>
          m.part(
            'iron',
            (t) => box(t, -w / 2 + 0.05, -w / 2 + 0.08, h, h + 0.004, -0.27, 0.27, ['y-', 'z-', 'z+']),
            flat,
          ),
        );
      const n = Math.max(2, Math.round((o.n * 2) / (1 + roomy(o.of))));
      for (let i = 0; i < n; i++)
        m.move({ k: 'ride', way: [w - 0.3, 0, 0], every: o.slow, phase: i / n }, () =>
          m.at({ at: [-w / 2 + 0.15, h + 0.004, 0], scale: o.big, deg: speck(i, 5) * 20 - 10 }, () =>
            good(m, o.of, i),
          ),
        );
    });
    m.place([w * 0.2, 0, 0.72], 'work', 'work', 0);
    m.place([-w * 0.25, 0, 0.72], 'work', 'work', 0);
  },
});

/** A machine: a toy's box of a body with one thing about it that moves. */
export const machine = piece({
  id: 'in_machine',
  name: 'Machine',
  shelf: 'work',
  zero: 'middle',
  params: {
    kind: pick(
      'Kind',
      ['oven', 'press', 'mixer', 'boiler', 'wrapper', 'saw', 'loom', 'printer', 'arm'],
      'press',
    ),
    w: size('Width', 1.2, 0.8, 2.6, 0.1),
    skin: skin('two'),
    h: size('Height', 1.5, 0.8, 2.8, 0.1),
    over: size('Gap for a belt', 0, 0, 1.2, 0.02),
    of: pick('Makes', GOODS_NAMES, 'gears'),
  },
  build(o, m) {
    const { w, h } = o;
    const d = 0.8;
    const says: Record<string, string[]> = {
      oven: ['Two hundred degrees and a good mood.', 'Smells like Saturday.'],
      press: ['Ker-CHUNK.', 'It has never once missed.'],
      mixer: ['Glop.', 'Stirred, eleven thousand times.'],
      boiler: ['Toot.', 'She’s temperamental.'],
      wrapper: ['It wraps things. It wrapped a sandwich once. And a hat.'],
      saw: ['Bzzzzz.', 'Measured twice.'],
      loom: ['Clack, clack, clack.'],
      printer: ['Hot off the press.', 'PC LOAD BISCUIT.'],
      arm: ['It waves back.', 'Good robot.'],
    };
    const y0 = o.over;
    // Its legs either side of a belt, where one goes through.
    m.part(
      o.skin,
      (t) => {
        if (o.kind === 'arm') {
          lathe(t, [p(0.4, 0), p(0.38, 0.1), p(0.24, 0.16), p(0.2, 0.4), p(0, 0.42)], 14);
          return;
        }
        if (y0 > 0.1) {
          for (const z of [-d / 2 + 0.05, d / 2 - 0.05])
            soft(t, -w / 2, w / 2, 0, y0 + 0.36, z - 0.05, z + 0.05, 0.02);
          soft(t, -w / 2, w / 2, y0 + 0.32, h, -d / 2, d / 2, 0.06);
        } else
          soft(
            t,
            -w / 2,
            w / 2,
            0.04,
            o.kind === 'mixer' ? h * 0.42 : o.kind === 'saw' || o.kind === 'loom' ? h * 0.5 : h,
            -d / 2,
            d / 2,
            0.06,
          );
      },
      { gloss: 0.7 },
    );
    const face = y0 > 0.1 ? y0 + 0.36 : 0.1;
    m.toy(
      {
        name: o.kind === 'arm' ? 'robot arm' : o.kind,
        on: true,
        sound: (
          {
            oven: 'fire',
            press: 'thump',
            mixer: 'glug',
            boiler: 'toot',
            wrapper: 'whirr',
            saw: 'whirr',
            loom: 'thump',
            printer: 'type',
            arm: 'whirr',
          } as Record<string, RoomSound>
        )[o.kind],
        says: says[o.kind] ?? [],
      },
      () => {
        const mid = (face + h) / 2;
        if (o.kind === 'oven') {
          const [oy, oh] = [face + 0.08, Math.min(0.42, h - face - 0.3)];
          m.part(
            'flame',
            (t) => box(t, -w * 0.32, w * 0.32, oy, oy + oh, -d / 2 - 0.012, -d / 2 + 0.01, ['z+']),
            { glow: 0.9, ...flat },
          );
          m.part('ink', (t) => {
            for (let i = 0; i < 4; i++)
              box(
                t,
                -w * 0.32 + (i * w * 0.64) / 3 - 0.012,
                -w * 0.32 + (i * w * 0.64) / 3 + 0.012,
                oy,
                oy + oh,
                -d / 2 - 0.02,
                -d / 2,
              );
            box(t, -w * 0.36, w * 0.36, oy - 0.03, oy, -d / 2 - 0.025, -d / 2);
            box(t, -w * 0.36, w * 0.36, oy + oh, oy + oh + 0.03, -d / 2 - 0.025, -d / 2);
          });
          m.lamp([0, oy + oh / 2, -d / 2 - 0.35], 'flame', 1, 3.2);
          m.part(
            'steel',
            (t) =>
              lathe(
                t,
                [
                  p(0.16, h - 0.02),
                  p(0.13, h + 0.16),
                  p(0.13, h + 0.7),
                  p(0.2, h + 0.72),
                  p(0.2, h + 0.78),
                  p(0, h + 0.8),
                ],
                12,
                w * 0.2,
                0.1,
              ),
            shiny,
          );
          steam(m, w * 0.2, h + 0.82, 0.1, 3, 'snow', 2);
        } else if (o.kind === 'press') {
          m.part('ink', (t) =>
            box(t, -w * 0.3, w * 0.3, face + 0.12, h - 0.2, -d / 2 - 0.006, -d / 2 + 0.02, ['z+']),
          );
          m.move({ k: 'bob', way: [0, -(h - face) * 0.28, 0], every: 1.5 }, () => {
            m.part(
              'chrome',
              (t) => {
                soft(t, -w * 0.24, w * 0.24, h - 0.36, h - 0.24, -d / 2 - 0.12, -d / 2 + 0.01, 0.015);
              },
              shiny,
            );
            m.part('three', (t) => box(t, -0.04, 0.04, h - 0.26, h + 0.26, -d / 2 - 0.08, -d / 2 - 0.02));
          });
          m.move({ k: 'spin', axis: [0, 0, 1], at: [0, h + 0.05, 0], rate: 0.33 }, () =>
            m.at({ at: [0, h + 0.05, -d / 2 - 0.02] }, () => cog(m, 'sunflower', 0.2, 9)),
          );
        } else if (o.kind === 'mixer') {
          const by = y0 > 0.1 ? h : h * 0.42;
          m.part(
            'chrome',
            (t) =>
              lathe(
                t,
                [
                  p(0.12, by - 0.01),
                  p(0.34, by + 0.14),
                  p(0.42, by + 0.42),
                  p(0.44, by + 0.42),
                  p(0.4, by + 0.42),
                  p(0.36, by + 0.3),
                  p(0, by + 0.28),
                ],
                18,
              ),
            shiny,
          );
          m.part(
            'cream2',
            (t) =>
              facing(
                t,
                round(16, 0.37).map(([a, b]) => v(a, by + 0.33, b)),
                [0, 1, 0],
              ),
            flat,
          );
          m.part('choc', (t) => {
            for (let i = 0; i < 8; i++)
              ball(
                t,
                cos(i * 2.4) * 0.05 * (1 + (i % 5)),
                by + 0.335,
                sin(i * 2.4) * 0.05 * (1 + (i % 5)),
                0.02,
                0.6,
                6,
                3,
              );
          });
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.6 }, () =>
            m.part('wood', (t) => {
              pipe(t, [v(0.18, by + 0.3, 0), v(0.05, by + 0.85, 0)], 0.026, 6);
              for (let k = -1; k <= 1; k++)
                pipe(
                  t,
                  bend(
                    [0.18, by + 0.42, k * 0.03],
                    [0.18 + k * 0.05, by + 0.2, k * 0.1],
                    [0.16, by + 0.26, 0],
                    3,
                  ),
                  0.012,
                  4,
                );
            }),
          );
          m.part(
            o.skin,
            (t) => {
              soft(t, -w / 2 + 0.02, -w / 2 + 0.16, by - 0.02, by + 1.0, -0.1, 0.1, 0.04);
              soft(t, -w / 2 + 0.02, 0.16, by + 0.84, by + 1.02, -0.12, 0.12, 0.06);
            },
            { gloss: 0.7 },
          );
        } else if (o.kind === 'boiler') {
          m.part(
            'brass',
            (t) => {
              dome(t, 0, h, 0, w * 0.36, w * 0.3, 16, 5);
              for (const y of [face + 0.1, h - 0.14])
                soft(t, -w / 2 - 0.02, w / 2 + 0.02, y, y + 0.05, -d / 2 - 0.02, d / 2 + 0.02, 0.02);
              pipe(t, bend([w * 0.25, h, 0], [w * 0.3, h + 0.7, 0], [w * 0.6, h + 0.6, 0], 5), 0.06, 7);
            },
            shiny,
          );
          m.part('snow', (t) => board(t, round(16, 0.17, 0, mid), -d / 2 - 0.05, 0.05, 0.01), shiny);
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, mid, 0], by: 1.1, every: 2.6 }, () =>
            m.part(
              'tomato',
              (t) => box(t, -0.01, 0.01, mid, mid + 0.14, -d / 2 - 0.062, -d / 2 - 0.054),
              flat,
            ),
          );
          steam(m, 0, h + w * 0.3, 0, 3, 'snow', 2);
        } else if (o.kind === 'wrapper' || o.kind === 'printer') {
          m.part('ink', (t) =>
            box(t, -w * 0.38, w * 0.38, mid - 0.1, mid + 0.1, -d / 2 - 0.008, -d / 2 + 0.02, ['z+']),
          );
          for (const [i, c] of ['neongreen', 'neonyellow', 'neonpink'].entries())
            m.move(
              { k: 'flicker', at: [-0.2 + i * 0.2, mid, -d / 2 - 0.02], by: 0.6, rate: 0.8 + i * 0.3 },
              () => m.part(c, (t) => ball(t, -0.2 + i * 0.2, mid, -d / 2 - 0.02, 0.05, 1, 8, 4), lit),
            );
          m.move({ k: 'spin', axis: [1, 0, 0], at: [0, h + 0.12, 0], rate: 0.5 }, () =>
            m.at({ at: [0, h + 0.12, 0], tip: 90 }, () =>
              m.part(
                o.kind === 'printer' ? 'snow' : 'three',
                (t) => {
                  drum(t, 0, 0, -w * 0.32, w * 0.32, 0.17, 14, 0.02);
                },
                { gloss: 0.6 },
              ),
            ),
          );
          m.part(
            'steel',
            (t) => {
              for (const s of [-1, 1])
                soft(t, s * w * 0.38 - 0.03, s * w * 0.38 + 0.03, h - 0.05, h + 0.2, -0.05, 0.05, 0.015);
            },
            shiny,
          );
          if (o.kind === 'printer')
            m.move({ k: 'ride', way: [0, 0, -0.3], every: 1.2, phase: 0 }, () =>
              m.part('snow', (t) =>
                box(t, -0.16, 0.16, mid - 0.02, mid - 0.01, -d / 2 - 0.02, -d / 2 + 0.24),
              ),
            );
        } else if (o.kind === 'saw') {
          m.move({ k: 'spin', axis: [0, 0, 1], at: [0, h * 0.5 + 0.08, 0], rate: 2 }, () =>
            m.at({ at: [0, h * 0.5 + 0.08, 0] }, () =>
              m.part(
                'chrome',
                (t) => {
                  const q: P2[] = [];
                  for (let i = 0; i < 16; i++) {
                    const a = (i / 16) * 6.2832;
                    q.push(p(cos(a) * 0.3, sin(a) * 0.3), p(cos(a + 0.12) * 0.25, sin(a + 0.12) * 0.25));
                  }
                  board(t, q, -0.012, 0.024);
                },
                shiny,
              ),
            ),
          );
          m.move({ k: 'bob', way: [w * 0.3, 0, 0], every: 4 }, () =>
            m.part('birch', (t) => soft(t, -w * 0.45, w * 0.15, h * 0.5, h * 0.5 + 0.07, 0.03, 0.26, 0.01)),
          );
          m.part('sunflower', (t) => dome(t, 0, h * 0.5 + 0.2, 0, 0.3, 0.2, 12, 4), { gloss: 0.8 });
        } else if (o.kind === 'loom') {
          const y = h * 0.5;
          const cs = ['one', 'two', 'three', 'plum', 'moss'];
          m.part('wood', (t) => {
            for (const s of [-1, 1])
              soft(t, s * (w / 2 - 0.05) - 0.04, s * (w / 2 - 0.05) + 0.04, y, h, -0.05, 0.05, 0.015);
            soft(t, -w / 2, w / 2, h - 0.1, h, -0.06, 0.06, 0.02);
          });
          for (let i = 0; i < 9; i++)
            m.part(cs[i % 5]!, (t) =>
              pipe(
                t,
                [
                  v(-w * 0.38 + (i * w * 0.76) / 8, h - 0.06, 0),
                  v(-w * 0.38 + (i * w * 0.76) / 8, y + 0.02, -0.3),
                ],
                0.012,
                4,
              ),
            );
          m.part('one', (t) => box(t, -w * 0.4, w * 0.4, y, y + 0.02, -0.38, -0.16));
          m.part('three', (t) => box(t, -w * 0.4, w * 0.4, y + 0.02, y + 0.024, -0.34, -0.28), flat);
          m.move({ k: 'bob', way: [w * 0.7, 0, 0], every: 1.1 }, () =>
            m.part(
              'tomato',
              (t) => soft(t, -w * 0.42, -w * 0.26, y + 0.16, y + 0.23, -0.24, -0.14, 0.025),
              shiny,
            ),
          );
        } else {
          // The arm: shoulder, elbow and a hand that never stops putting one thing down.
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.7, every: 5 }, () => {
            m.part(
              o.skin,
              (t) => {
                ball(t, 0, 0.48, 0, 0.17, 1, 11, 6);
                pipe(t, [v(0, 0.5, 0), v(0, h * 0.86, 0.16)], [0.11, 0.08], 8);
              },
              { gloss: 0.8 },
            );
            m.move({ k: 'swing', axis: [1, 0, 0], at: [0, h * 0.86, 0.16], by: 0.22, every: 2.5 }, () => {
              m.part('ink', (t) => ball(t, 0, h * 0.86, 0.16, 0.11, 1, 10, 5));
              m.part(o.skin, (t) => pipe(t, [v(0, h * 0.86, 0.16), v(0, h * 0.8, -0.5)], [0.075, 0.06], 8), {
                gloss: 0.8,
              });
              m.part(
                'chrome',
                (t) => {
                  ball(t, 0, h * 0.8, -0.52, 0.075, 1, 9, 5);
                  for (const s of [-1, 1])
                    pipe(
                      t,
                      [
                        v(s * 0.05, h * 0.8, -0.55),
                        v(s * 0.13, h * 0.76, -0.62),
                        v(s * 0.08, h * 0.76 - 0.16, -0.62),
                      ],
                      0.018,
                      5,
                    );
                },
                shiny,
              );
              m.at({ at: [0, h * 0.76 - 0.3, -0.62] }, () => good(m, o.of, 1));
            });
          });
          m.part(
            'neongreen',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.06, 0.52, -0.155, 0.025, 1, 6, 4);
            },
            lit,
          );
        }
      },
    );
    if (o.kind !== 'arm') m.place([0, 0, -d / 2 - 0.55], 'work', 'work', 180);
  },
});

export const vat = piece({
  id: 'in_vat',
  name: 'Vat',
  shelf: 'work',
  zero: 'middle',
  solid: 'round',
  params: {
    r: size('Size', 0.7, 0.35, 1.6, 0.05),
    h: size('Height', 1.4, 0.6, 3, 0.1),
    skin: skin('metal'),
    of: skin('jam', 'What is in it'),
    open: yes('Open', true),
  },
  build(o, m) {
    const { r, h } = o;
    m.part(
      o.skin,
      (t) => {
        lathe(
          t,
          o.open
            ? [p(r * 0.7, 0.16), p(r, 0.3), p(r, h), p(r * 0.93, h), p(r * 0.93, h - 0.14)]
            : [
                p(r * 0.7, 0.16),
                p(r, 0.3),
                p(r, h - 0.12),
                p(r * 0.72, h + 0.06),
                p(r * 0.18, h + 0.12),
                p(0, h + 0.12),
              ],
          20,
        );
        for (let i = 0; i < 4; i++)
          pipe(
            t,
            [
              v(cos(i * 1.57 + 0.78) * r * 0.75, 0.25, sin(i * 1.57 + 0.78) * r * 0.75),
              v(cos(i * 1.57 + 0.78) * r * 0.8, 0, sin(i * 1.57 + 0.78) * r * 0.8),
            ],
            0.045,
            6,
          );
      },
      shiny,
    );
    m.part(
      'brass',
      (t) => {
        for (const y of [0.36, h - 0.18])
          lathe(t, [p(r + 0.005, y - 0.03), p(r + 0.02, y), p(r + 0.005, y + 0.03)], 20);
      },
      shiny,
    );
    if (o.open)
      m.toy({ name: 'vat', on: true, sound: 'glug', says: ['Bloop.', 'Don’t lean.'] }, () => {
        m.part(
          o.of,
          (t) =>
            facing(
              t,
              round(18, r * 0.935).map(([a, b]) => v(a, h - 0.1, b)),
              [0, 1, 0],
            ),
          { ...flat, gloss: 1 },
        );
        for (let i = 0; i < 4; i++) {
          const a = i * 2.1;
          const [x, z] = [cos(a) * r * 0.5, sin(a) * r * 0.5];
          m.move({ k: 'flicker', at: [x, h - 0.1, z], by: 0, rate: 0.4 + i * 0.09, rise: 0.05 }, () =>
            m.part(`${o.of}+`, (t) => dome(t, x, h - 0.1, z, r * 0.14, r * 0.12, 8, 3), {
              gloss: 1,
              casts: false,
            }),
          );
        }
      });
  },
});

export const pipes = piece({
  id: 'in_pipes',
  name: 'Pipes on the wall',
  shelf: 'work',
  zero: 'wall',
  params: { w: size('Width', 3, 1, 8, 0.2), a: skin('one'), b: skin('three'), cogs: yes('Cogs', true) },
  build(o, m) {
    const w = o.w;
    m.part(
      o.a,
      (t) => {
        pipe(
          t,
          [
            v(-w / 2, 0.55, -0.1),
            v(-w * 0.12, 0.55, -0.1),
            v(-w * 0.12, 0.2, -0.1),
            v(w * 0.24, 0.2, -0.1),
            v(w * 0.24, 0.55, -0.1),
            v(w / 2, 0.55, -0.1),
          ],
          0.065,
          8,
        );
      },
      { gloss: 0.8 },
    );
    m.part(
      o.b,
      (t) =>
        pipe(
          t,
          [v(-w / 2, 0.78, -0.1), v(w * 0.08, 0.78, -0.1), v(w * 0.08, 0.42, -0.1), v(w / 2, 0.42, -0.1)],
          0.045,
          7,
        ),
      { gloss: 0.8 },
    );
    m.part(
      'brass',
      (t) => {
        for (const [x, y, r] of [
          [-w * 0.35, 0.55, 0.085],
          [w * 0.4, 0.55, 0.085],
          [-w * 0.25, 0.78, 0.062],
        ] as const)
          soft(t, x - 0.04, x + 0.04, y - r, y + r, -0.1 - r, -0.1 + r, 0.02);
      },
      shiny,
    );
    m.toy({ name: 'valve', kind: 'once', secs: 2, sound: 'steam', says: ['Righty-tighty.', 'Psst.'] }, () => {
      m.move({ k: 'spin', axis: [0, 0, 1], at: [w * 0.06, 0.2, 0], rate: 0.6 }, () =>
        m.at({ at: [w * 0.06, 0.2, -0.24], lean: 90 }, () =>
          m.part(
            'tomato',
            (t) => {
              hoop(t, 0, 0, 0, 0.13, 0.02, 14, 6);
              for (let k = 0; k < 3; k++)
                pipe(t, [v(cos(k * 2.09) * 0.13, 0, sin(k * 2.09) * 0.13), v(0, 0, 0)], 0.012, 4);
            },
            shiny,
          ),
        ),
      );
      steam(m, w * 0.24, 0.62, -0.18, 2, 'snow', 1.4);
    });
    m.part('snow', (t) => board(t, round(12, 0.1, -w * 0.12, 0.38), -0.19, 0.04, 0.01), shiny);
    m.move({ k: 'swing', axis: [0, 0, 1], at: [-w * 0.12, 0.38, 0], by: 0.8, every: 3.3 }, () =>
      m.part('tomato', (t) => box(t, -w * 0.12 - 0.006, -w * 0.12 + 0.006, 0.38, 0.46, -0.197, -0.191), flat),
    );
    if (o.cogs) {
      m.move({ k: 'spin', axis: [0, 0, 1], at: [-w * 0.4, 1.1, 0], rate: 0.1 }, () =>
        m.at({ at: [-w * 0.4, 1.1, -0.02] }, () => cog(m, 'sunflower', 0.26, 10)),
      );
      m.move({ k: 'spin', axis: [0, 0, 1], at: [-w * 0.4 + 0.44, 1.22, 0], rate: -0.143 }, () =>
        m.at({ at: [-w * 0.4 + 0.44, 1.22, -0.02], tip: 12 }, () => cog(m, 'two', 0.18, 7)),
      );
    }
  },
});

export const workbench = piece({
  id: 'in_workbench',
  name: 'Workbench',
  shelf: 'work',
  zero: 'back',
  params: {
    w: size('Width', 1.8, 1, 4, 0.1),
    of: pick('Being made', GOODS_NAMES, 'clocks'),
    skin: skin('wood'),
    tools: yes('Tools over it', true),
  },
  build(o, m) {
    const w = o.w;
    m.part(
      o.skin,
      (t) => {
        soft(t, -w / 2, w / 2, 0.78, 0.86, -0.68, 0, 0.02);
        for (const x of [-w / 2 + 0.08, w / 2 - 0.08])
          for (const z of [-0.08, -0.6]) soft(t, x - 0.05, x + 0.05, 0, 0.8, z - 0.05, z + 0.05, 0.012);
        soft(t, -w / 2 + 0.06, w / 2 - 0.06, 0.24, 0.29, -0.62, -0.06, 0.012);
      },
      { gloss: 0.3 },
    );
    m.at({ at: [w * 0.12, 0.86, -0.36], scale: 1.5 }, () => good(m, o.of, 1));
    m.at({ at: [-w * 0.3, 0.86, -0.4], deg: 30, scale: 1.2 }, () => good(m, 'tools', 0));
    m.at({ at: [-w * 0.12, 0.86, -0.5], deg: -50, scale: 1.2 }, () => good(m, 'tools', 1));
    m.at({ at: [-w * 0.25, 0.29, -0.34], scale: 1.4 }, () => good(m, 'boxes', 2));
    m.at({ at: [w * 0.22, 0.29, -0.34], scale: 1.4 }, () => good(m, o.of, 3));
    m.part(
      'tomato',
      (t) => {
        soft(t, w / 2 - 0.24, w / 2 - 0.06, 0.86, 0.96, -0.72, -0.56, 0.015);
        soft(t, w / 2 - 0.22, w / 2 - 0.08, 0.92, 1.0, -0.8, -0.74, 0.012);
        pipe(t, [v(w / 2 - 0.15, 0.94, -0.56), v(w / 2 - 0.15, 0.94, -0.86)], 0.014, 5);
        pipe(t, [v(w / 2 - 0.22, 0.94, -0.86), v(w / 2 - 0.08, 0.94, -0.86)], 0.01, 4);
      },
      { gloss: 0.7 },
    );
    if (o.tools) {
      m.part('birch', (t) => soft(t, -w / 2 + 0.05, w / 2 - 0.05, 1.12, 1.85, -0.03, 0, 0.008));
      const n = Math.floor((w - 0.3) / 0.24);
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + 0.24 + i * 0.24;
        const c = ['two', 'one', 'three'][i % 3]!;
        m.part('wood', (t) => pipe(t, [v(x, 1.2, -0.06), v(x, 1.45, -0.06)], 0.018, 5));
        m.part(
          'steel',
          (t) => {
            if (i % 4 === 0) soft(t, x - 0.08, x + 0.05, 1.45, 1.53, -0.09, -0.03, 0.012);
            else if (i % 4 === 1)
              board(
                t,
                [p(x - 0.03, 1.45), p(x + 0.03, 1.45), p(x + 0.05, 1.72), p(x - 0.07, 1.72)],
                -0.07,
                0.014,
              );
            else if (i % 4 === 2) {
              board(t, round(8, 0.045, x, 1.5), -0.075, 0.03);
              board(t, round(8, 0.03, x, 1.62), -0.07, 0.02);
              box(t, x - 0.014, x + 0.014, 1.45, 1.62, -0.07, -0.05);
            } else pipe(t, [v(x, 1.45, -0.06), v(x, 1.7, -0.06)], 0.009, 4);
          },
          shiny,
        );
        m.part(c, (t) => pipe(t, [v(x, 1.2, -0.06), v(x, 1.32, -0.06)], 0.024, 6));
      }
    }
    m.place([0.1, 0, -1.05], 'work', 'work', 180);
  },
});

export const panel = piece({
  id: 'in_panel',
  name: 'Control desk',
  shelf: 'work',
  zero: 'middle',
  params: {
    w: size('Width', 1.6, 0.8, 4, 0.1),
    skin: skin('one'),
    kind: pick('Kind', ['levers', 'screens', 'one red button'], 'levers'),
  },
  build(o, m) {
    const w = o.w;
    // (Whoever works it stands on the street's side of it and faces the back wall… or turn it round.)
    m.part(
      o.skin,
      (t) => {
        soft(t, -w / 2, w / 2, 0, 0.72, -0.24, 0.3, 0.03);
        for (const [a, b] of [[0, 1]] as const)
          facing(
            t,
            [
              v(-w / 2, 0.72, -0.3 + a),
              v(w / 2, 0.72, -0.3 + a),
              v(w / 2, 1.0, 0.24 * b),
              v(-w / 2, 1.0, 0.24 * b),
            ],
            [0, 1, -1],
          );
        for (const s of [-1, 1])
          facing(
            t,
            [v((s * w) / 2, 0.71, -0.3), v((s * w) / 2, 1.0, 0.24), v((s * w) / 2, 0.71, 0.3)],
            [s, 0, 0],
          );
        facing(
          t,
          [v(-w / 2, 1.0, 0.24), v(w / 2, 1.0, 0.24), v(w / 2, 0.7, 0.3), v(-w / 2, 0.7, 0.3)],
          [0, 0, 1],
        );
      },
      { gloss: 0.6, crease: 20 },
    );
    m.at({ at: [0, 0.725, -0.29], lean: 62.6 }, () => {
      // (On the slope: x across, y up it, −z out of it.)
      if (o.kind === 'one red button') {
        m.part('lemon', (t) => board(t, round(18, 0.24, 0, 0.3), -0.02, 0.02, 0.006));
        m.toy(
          {
            name: 'red button',
            kind: 'once',
            secs: 2.6,
            sound: 'alarm',
            says: [
              'Everybody asked you not to.',
              'Nothing happened. That you know of.',
              'You have ordered forty pizzas.',
            ],
          },
          () => {
            m.move({ k: 'open', way: [0, 0, 0.05] }, () =>
              m.part(
                'tomato',
                (t) => {
                  board(t, round(18, 0.17, 0, 0.3), -0.1, 0.09, 0.03);
                },
                { gloss: 1, glow: 0.3 },
              ),
            );
          },
        );
      } else {
        const n = Math.round(w / 0.32);
        for (let i = 0; i < n; i++) {
          const x = -w / 2 + ((i + 0.5) * w) / n;
          m.part('ink', (t) => soft(t, x - 0.11, x + 0.11, 0.3, 0.5, -0.012, 0, 0.004), shiny);
          const c = ['neongreen', 'neonyellow', 'neonblue', 'neonpink'][i % 4]!;
          m.part(
            c,
            (t) => {
              if (o.kind === 'screens')
                for (let k = 0; k < 4; k++)
                  box(
                    t,
                    x - 0.085 + k * 0.045,
                    x - 0.05 + k * 0.045,
                    0.32,
                    0.36 + speck(i, k) * 0.12,
                    -0.016,
                    -0.012,
                    ['z+'],
                  );
              else board(t, round(10, 0.06, x, 0.4), -0.018, 0.006);
            },
            { glow: 0.8, casts: false },
          );
          if (o.kind === 'levers')
            m.toy(
              {
                name: 'lever',
                sound: 'clunk',
                says: i
                  ? []
                  : ['Clunk. Somewhere, something started.', 'Clunk. Somewhere, something stopped.'],
              },
              () =>
                m.move({ k: 'open', axis: [1, 0, 0], at: [x, 0.13, 0], by: -0.9 }, () => {
                  m.part('chrome', (t) => pipe(t, [v(x, 0.13, 0), v(x, 0.2, -0.16)], 0.014, 5), shiny);
                  m.part(
                    ['tomato', 'sunflower', 'pool'][i % 3]!,
                    (t) => ball(t, x, 0.21, -0.18, 0.042, 1, 9, 5),
                    shiny,
                  );
                }),
            );
          else
            m.part(
              ['tomato', 'sunflower', 'pool'][i % 3]!,
              (t) => {
                for (let k = 0; k < 3; k++)
                  board(t, round(8, 0.025, x - 0.07 + k * 0.07, 0.15), -0.02, 0.02, 0.005);
              },
              { gloss: 1, glow: 0.3 },
            );
        }
      }
    });
    m.place([0, 0, -0.75], 'work', 'work', 180);
  },
});

export const labBench = piece({
  id: 'in_lab_bench',
  name: 'Laboratory bench',
  shelf: 'work',
  zero: 'middle',
  params: { w: size('Width', 1.8, 1, 4, 0.1), skin: skin('snow'), top: skin('one', 'Top') },
  build(o, m) {
    const w = o.w;
    m.part(o.skin, (t) => soft(t, -w / 2, w / 2, 0.06, 0.82, -0.32, 0.32, 0.02), { gloss: 0.5 });
    m.part(o.top, (t) => soft(t, -w / 2 - 0.03, w / 2 + 0.03, 0.82, 0.88, -0.36, 0.36, 0.018), {
      gloss: 0.8,
    });
    m.toy(
      {
        name: 'experiment',
        on: true,
        sound: 'bubbles',
        says: [
          'It’s only blue lemonade.',
          'Nobody remembers starting this one.',
          'Do not drink. Do not look at it funny.',
        ],
      },
      () => {
        const cs = ['neongreen', 'neonpink', 'neonblue', 'marigold'];
        const n = Math.max(2, Math.floor(w / 0.42));
        for (let i = 0; i < n; i++) {
          const x = -w / 2 + 0.24 + (i * (w - 0.48)) / Math.max(1, n - 1);
          const c = cs[i % 4]!;
          if (i % 2) {
            m.part(c, (t) => lathe(t, [p(0, 0.88), p(0.1, 0.88), p(0.07, 0.99), p(0, 0.99)], 12, x, 0), {
              glow: 0.6,
              gloss: 1,
              casts: false,
            });
            m.part(
              'powder',
              (t) => lathe(t, [p(0.115, 0.88), p(0.035, 1.12), p(0.035, 1.2), p(0.05, 1.21)], 12, x, 0),
              { clear: true, gloss: 1 },
            );
          } else {
            m.part(c, (t) => ball(t, x, 1.03, 0, 0.09, 1, 11, 6), { glow: 0.6, gloss: 1, casts: false });
            m.part(
              'powder',
              (t) => {
                lathe(t, [p(0.03, 1.12), p(0.03, 1.26), p(0.045, 1.27)], 10, x, 0);
              },
              { clear: true, gloss: 1 },
            );
            m.part(
              'iron',
              (t) => {
                pipe(t, [v(x - 0.13, 0.88, 0), v(x - 0.13, 1.3, 0)], 0.01, 4);
                hoop(t, x, 0.95, 0, 0.08, 0.01, 10, 4);
                pipe(t, [v(x - 0.13, 0.95, 0), v(x - 0.08, 0.95, 0)], 0.01, 4);
              },
              shiny,
            );
          }
          steam(m, x, i % 2 ? 1.22 : 1.28, 0, 1, c, 0.8);
        }
        m.part(
          'powder',
          (t) => {
            for (let i = 0; i + 1 < n; i += 2) {
              const [a, b] = [
                -w / 2 + 0.24 + (i * (w - 0.48)) / Math.max(1, n - 1),
                -w / 2 + 0.24 + ((i + 1) * (w - 0.48)) / Math.max(1, n - 1),
              ];
              pipe(t, bend([a, 1.25, 0], [(a + b) / 2, 1.5, 0], [b, 1.18, 0], 6), 0.014, 5);
            }
          },
          { gloss: 1 },
        );
        m.lamp([0, 1.15, -0.3], 'neongreen', 0.45, 2);
      },
    );
    m.place([0, 0, 0.75], 'work', 'work', 0);
    m.place([-w * 0.3, 0, -0.8], 'work', 'work', 180);
  },
});

export const forklift = piece({
  id: 'in_forklift',
  name: 'Forklift',
  shelf: 'work',
  zero: 'middle',
  params: { skin: skin('sunflower'), of: pick('Carries', GOODS_NAMES, 'parcels') },
  build(o, m) {
    // (Its forks point at the street.)
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.42, 0.42, 0.14, 0.52, -0.42, 0.62, 0.05);
        soft(t, -0.4, 0.4, 0.45, 0.78, 0.28, 0.62, 0.07);
      },
      { gloss: 0.8 },
    );
    m.part('ink', (t) => {
      for (const s of [-1, 1])
        for (const z of [0.02, 0.52])
          pipe(t, [v(s * 0.36, z > 0.3 ? 0.75 : 0.5, z), v(s * 0.36, 1.62, z > 0.3 ? 0.42 : 0.02)], 0.025, 5);
      soft(t, -0.42, 0.42, 1.6, 1.66, -0.06, 0.5, 0.02);
      soft(t, -0.2, 0.2, 0.52, 0.6, 0, 0.26, 0.03);
    });
    m.part('rubber', (t) => {
      for (const s of [-1, 1])
        for (const z of [-0.26, 0.42]) {
          const q = round(12, 0.17);
          for (let i = 0; i < 12; i++) {
            const [a, b] = [q[i]!, q[(i + 1) % 12]!];
            facing(
              t,
              [
                v(s * 0.3, a[1] + 0.17, z + a[0]),
                v(s * 0.45, a[1] + 0.17, z + a[0]),
                v(s * 0.45, b[1] + 0.17, z + b[0]),
                v(s * 0.3, b[1] + 0.17, z + b[0]),
              ],
              [0, a[1] + b[1], a[0] + b[0]],
            );
          }
          facing(
            t,
            q.map(([a, b]) => v(s * 0.45, b + 0.17, z + a)),
            [s, 0, 0],
          );
        }
    });
    m.toy(
      {
        name: 'forklift',
        sound: 'beep',
        says: ['Beep. Beep. Beep.', 'He’s never even had a scratch. The wall has.'],
      },
      () => {
        m.part(
          'steel',
          (t) => {
            for (const s of [-1, 1]) box(t, s * 0.24 - 0.03, s * 0.24 + 0.03, 0.1, 1.5, -0.5, -0.44);
          },
          shiny,
        );
        m.move({ k: 'open', way: [0, 0.6, 0], time: 1 }, () => {
          m.part(
            'steel',
            (t) => {
              for (const s of [-1, 1]) {
                box(t, s * 0.2 - 0.04, s * 0.2 + 0.04, 0.08, 0.11, -1.2, -0.5);
                box(t, s * 0.2 - 0.04, s * 0.2 + 0.04, 0.08, 0.5, -0.54, -0.5);
              }
            },
            shiny,
          );
          m.part('birch', (t) => soft(t, -0.38, 0.38, 0.11, 0.18, -1.2, -0.58, 0.01));
          m.at({ at: [0.1, 0.18, -0.88], scale: 2.4 }, () => good(m, o.of, 1));
          m.at({ at: [-0.2, 0.18, -0.8], scale: 1.5 }, () => good(m, o.of, 2));
        });
        m.part(
          'marigold',
          (t) => {
            drum(t, 0, 0.35, 1.66, 1.76, 0.05, 9, 0.02);
          },
          lit,
        );
      },
    );
    m.at({ at: [0, 0.58, 0.14] }, () => m.place([0, 0, 0], 'work', 'sit'));
  },
});

export const lockers = piece({
  id: 'in_lockers',
  name: 'Lockers',
  shelf: 'storage',
  zero: 'back',
  params: { n: count('How many', 4, 1, 12), skin: skin('one'), high: size('Height', 1.3, 0.8, 1.9, 0.1) },
  build(o, m) {
    const w = o.n * 0.36;
    m.part(o.skin, (t) => soft(t, -w / 2, w / 2, 0.05, o.high, -0.4, 0, 0.012), { gloss: 0.6 });
    m.part(
      `${o.skin}+`,
      (t) => {
        for (let i = 0; i < o.n; i++)
          if (i !== Math.floor(o.n / 2))
            soft(
              t,
              -w / 2 + i * 0.36 + 0.02,
              -w / 2 + (i + 1) * 0.36 - 0.02,
              0.09,
              o.high - 0.04,
              -0.42,
              -0.38,
              0.012,
            );
      },
      { gloss: 0.6 },
    );
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < o.n; i++)
          for (let k = 0; k < 3; k++)
            box(
              t,
              -w / 2 + i * 0.36 + 0.1,
              -w / 2 + i * 0.36 + 0.26,
              o.high - 0.16 - k * 0.05,
              o.high - 0.14 - k * 0.05,
              -0.424,
              -0.42,
              ['z+'],
            );
      },
      flat,
    );
    m.part(
      'chrome',
      (t) => {
        for (let i = 0; i < o.n; i++)
          box(
            t,
            -w / 2 + i * 0.36 + 0.06,
            -w / 2 + i * 0.36 + 0.09,
            o.high * 0.45,
            o.high * 0.55,
            -0.44,
            -0.41,
          );
      },
      shiny,
    );
    const j = Math.floor(o.n / 2);
    m.toy(
      {
        name: 'locker',
        kind: 'once',
        secs: 2.4,
        sound: 'clunk',
        says: [
          'Smells of trainers.',
          'So that’s where the good stapler went.',
          'It won’t shut again. It never has.',
        ],
        then: [['whee', 0.35]],
      },
      () => {
        const x = -w / 2 + j * 0.36 + 0.18;
        m.part('soot', (t) => box(t, x - 0.15, x + 0.15, 0.1, o.high - 0.05, -0.404, -0.4, ['z+']), flat);
        // Everything lost since September, all at once.
        m.far(() => {
          const cs = ['tomato', 'sunflower', 'lagoon', 'snow', 'plum', 'moss', 'flamingo'];
          for (let i = 0; i < 7; i++)
            m.passes(
              [(((i * 3) % 7) - 3) * 0.24, -0.15 - (i % 3) * 0.15, -0.75 - (i % 2) * 0.5],
              () =>
                m.part(cs[i]!, (t) => {
                  if (i % 2) ball(t, x, 0.55 + i * 0.07, -0.5, 0.11, 1, 7, 5);
                  else soft(t, x - 0.13, x + 0.13, 0.5 + i * 0.07, 0.62 + i * 0.07, -0.58, -0.44, 0.03);
                }),
              { after: 0.2 + i * 0.12, lasts: 0.95, up: 0.55 },
            );
        });
        m.move({ k: 'open', axis: [0, 1, 0], at: [x - 0.16, 0, -0.4], by: -1.9, time: 0.25 }, () => {
          m.part(`${o.skin}+`, (t) => soft(t, x - 0.16, x + 0.16, 0.09, o.high - 0.04, -0.42, -0.38, 0.012), {
            gloss: 0.6,
          });
          m.part(
            ['two', 'three', 'plum'][o.n % 3]!,
            (t) => board(t, star(5, 0.07, 0.03, -w / 2 + j * 0.36 + 0.18, o.high * 0.68), -0.428, 0.006),
            flat,
          );
        });
      },
    );
    m.at({ at: [w * 0.25, o.high, -0.2] }, () => trinket(m, o.n % 7, 0.24));
  },
});

export const toyTrain = piece({
  id: 'in_toy_train',
  name: 'Toy railway',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 2.2, 1, 6, 0.1), d: size('Depth', 1.4, 0.8, 4, 0.1), skin: skin('two') },
  build(o, m) {
    // An oval of track; its train goes round about the middle, on a wheel nobody sees.
    const R = Math.min(o.w, o.d) / 2;
    m.part(
      'birch',
      (t) => {
        for (let i = 0; i < 26; i++) {
          const a = (i / 26) * 6.2832;
          const [c, s] = [cos(a), sin(a)];
          facing(
            t,
            [
              v((R + 0.07) * c - 0.025 * s, 0.012, (R + 0.07) * s + 0.025 * c),
              v((R + 0.07) * c + 0.025 * s, 0.012, (R + 0.07) * s - 0.025 * c),
              v((R - 0.07) * c + 0.025 * s, 0.012, (R - 0.07) * s - 0.025 * c),
              v((R - 0.07) * c - 0.025 * s, 0.012, (R - 0.07) * s + 0.025 * c),
            ],
            [0, 1, 0],
          );
        }
      },
      flat,
    );
    m.part(
      'steel',
      (t) => {
        for (const r of [R - 0.04, R + 0.04]) hoop(t, 0, 0.02, 0, r, 0.007, 30, 4);
      },
      { gloss: 1, casts: false },
    );
    m.toy(
      { name: 'train', on: true, sound: 'toot', says: ['Toot toot!', 'All stations to the skirting board.'] },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.11 }, () => {
          const cs = [o.skin, 'one', 'three', 'plum'];
          cs.forEach((c, i) =>
            m.at({ deg: i * (15 / R) * 0.9 }, () =>
              m.at({ at: [R, 0.03, 0] }, () => {
                m.part(
                  c,
                  (t) => {
                    soft(t, -0.05, 0.05, 0.03, i ? 0.13 : 0.09, -0.1, 0.1, 0.012);
                    if (!i) {
                      soft(t, -0.05, 0.05, 0.08, 0.2, 0.02, 0.1, 0.012);
                      pipe(t, [v(0, 0.12, 0.03), v(0, 0.12, -0.1)], 0.045, 8);
                      lathe(t, [p(0.02, 0.15), p(0.032, 0.22)], 7, 0, -0.06);
                    }
                  },
                  { gloss: 0.8 },
                );
                m.part('ink', (t) => {
                  for (const s of [-1, 1])
                    for (const z of [-0.06, 0.06]) ball(t, s * 0.05, 0.026, z, 0.026, 1, 7, 4);
                });
                if (!i) steam(m, 0, 0.24, -0.06, 2, 'snow', 0.6);
              }),
            ),
          );
        }),
    );
  },
});

export const shelvesOfFiles = piece({
  id: 'in_files',
  name: 'Filing cabinet',
  shelf: 'storage',
  zero: 'back',
  params: { n: count('How many', 2, 1, 6), skin: skin('metal') },
  build(o, m) {
    for (let i = 0; i < o.n; i++)
      m.at({ at: [(i - (o.n - 1) / 2) * 0.48, 0, 0] }, () => {
        m.part(o.skin, (t) => soft(t, -0.23, 0.23, 0, 1.1, -0.5, 0, 0.014), { gloss: 0.7 });
        for (let k = 0; k < 3; k++) {
          const y = 0.05 + k * 0.35;
          const make = () => {
            m.part(`${o.skin}+`, (t) => soft(t, -0.205, 0.205, y, y + 0.32, -0.525, -0.46, 0.012), {
              gloss: 0.7,
            });
            m.part('ink', (t) => {
              box(t, -0.06, 0.06, y + 0.2, y + 0.225, -0.545, -0.52);
            });
            m.part(
              'snow',
              (t) => {
                box(t, -0.06, 0.06, y + 0.24, y + 0.28, -0.528, -0.524, ['z+']);
                if (k === 1)
                  for (let q = 0; q < 6; q++)
                    box(
                      t,
                      -0.17,
                      0.17,
                      y + 0.02,
                      y + 0.26 + (q % 2) * 0.03,
                      -0.44 + q * 0.05,
                      -0.43 + q * 0.05,
                    );
              },
              { crease: 0 },
            );
          };
          if (k === 1 && i === 0)
            m.toy(
              {
                name: 'drawer',
                kind: 'once',
                secs: 2.4,
                sound: 'swish',
                says: ['Filed under B, for biscuits.', 'Receipts. Since the beginning of time.'],
              },
              () => m.move({ k: 'open', way: [0, 0, -0.32] }, make),
            );
          else make();
        }
      });
  },
});

export { legs };
