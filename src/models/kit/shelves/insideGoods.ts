import { count, pick, piece, size, skin, yes } from '../../../inside/furniture';
import { RoomMaker } from '../../../inside/maker';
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
} from '../../../inside/shapes';
import { books, chestOf, cup, flowersOn, pot, trinket } from './insideHome';

/**
 * Everything the town sells, makes, carries and eats: one little thing each, about 0.2 m across, made to stand in a
 * row on a shelf, ride along a belt or be held. A shop is its shelves with its own goods on them, a factory its belt
 * with its own goods riding by: fifty trades from one list.
 */

type Make = (m: RoomMaker, i: number) => void;
const cols = ['one', 'two', 'three', 'tomato', 'lagoon', 'sunflower', 'plum', 'moss'];
const c = (i: number) => cols[((i % cols.length) + cols.length) % cols.length]!;
const shiny = { gloss: 1 };
const flat = { crease: 0, casts: false };

export const GOODS: Record<string, Make> = {
  apples: (m, i) => {
    m.part(
      ['tomato2', 'lettuce', 'marigold'][i % 3]!,
      (t) => {
        for (const [x, z] of [
          [-0.05, 0.02],
          [0.05, 0.03],
          [0, -0.05],
        ] as const)
          ball(t, x, 0.045, z, 0.05, 0.92, 8, 4);
        ball(t, 0, 0.12, 0, 0.05, 0.92, 8, 4);
      },
      shiny,
    );
    m.part('leaf', (t) => soft(t, 0, 0.03, 0.165, 0.175, -0.01, 0.01, 0.003), { casts: false });
  },
  bread: (m, i) => {
    if (i % 2)
      m.part('toast', (t) => {
        for (const x of [-0.06, 0, 0.06])
          pipe(t, [v(x, 0.03, 0.09), v(x, 0.16, 0.02), v(x, 0.28, -0.02)], [0.02, 0.032, 0.018], 6);
      });
    else m.part('bread', (t) => soft(t, -0.11, 0.11, 0, 0.13, -0.06, 0.06, 0.05));
  },
  buns: (m) => {
    m.part('bread', (t) => {
      for (const x of [-0.065, 0.065]) for (const z of [-0.05, 0.05]) dome(t, x, 0.01, z, 0.06, 0.06, 9, 3);
    });
    m.part(
      'jam',
      (t) => {
        for (const x of [-0.065, 0.065]) for (const z of [-0.05, 0.05]) ball(t, x, 0.07, z, 0.017, 1, 6, 3);
      },
      shiny,
    );
  },
  milk: (m, i) => {
    m.part('milk', (t) => {
      soft(t, -0.05, 0.05, 0, 0.17, -0.05, 0.05, 0.008);
      facing(
        t,
        [v(-0.05, 0.17, -0.045), v(0.05, 0.17, -0.045), v(0.05, 0.23, 0), v(-0.05, 0.23, 0)],
        [0, 1, -1],
      );
      facing(
        t,
        [v(-0.05, 0.17, 0.045), v(0.05, 0.17, 0.045), v(0.05, 0.23, 0), v(-0.05, 0.23, 0)],
        [0, 1, 1],
      );
    });
    m.part(['pool', 'icing', 'mintice'][i % 3]!, (t) => {
      box(t, -0.052, 0.052, 0.03, 0.1, -0.053, 0.053, ['y-', 'y+']);
    });
  },
  tins: (m, i) => {
    m.part(
      'chrome',
      (t) => {
        drum(t, 0, 0, 0, 0.13, 0.055, 10, 0.006);
        drum(t, 0.01, 0, 0.13, 0.25, 0.055, 10, 0.006);
      },
      shiny,
    );
    m.part(
      c(i),
      (t) => {
        lathe(t, [p(0.0565, 0.02), p(0.0565, 0.11)], 10);
        lathe(t, [p(0.0565, 0.15), p(0.0565, 0.235)], 10, 0.01, 0);
      },
      { gloss: 0.5 },
    );
  },
  boxes: (m, i) => {
    const w = 0.07 + speck(i, 3) * 0.03;
    const h = 0.18 + speck(i, 5) * 0.08;
    m.part(c(i), (t) => soft(t, -w, w, 0, h, -0.04, 0.04, 0.006));
    m.part(
      i % 2 ? 'snow' : 'butter',
      (t) =>
        board(
          t,
          i % 3 ? round(10, w * 0.6, 0, h * 0.55) : star(5, w * 0.65, w * 0.3, 0, h * 0.55),
          -0.042,
          0.003,
        ),
      flat,
    );
  },
  cheese: (m, i) => {
    if (i % 2) {
      m.part('cheese', (t) => board(t, [p(-0.1, 0), p(0.1, 0), p(-0.1, 0.12)], -0.06, 0.12, 0.008));
      m.part(
        'sunflower-',
        (t) => {
          for (const [x, y] of [
            [-0.06, 0.05],
            [0, 0.03],
            [-0.07, 0.085],
          ] as const)
            board(t, round(7, 0.014, x, y), -0.062, 0.003);
        },
        flat,
      );
    } else {
      m.part('tomato', (t) => ball(t, 0, 0.08, 0, 0.085, 0.95, 10, 5), shiny);
    }
  },
  fish: (m, i) => {
    m.part('ice', (t) => soft(t, -0.12, 0.12, 0, 0.04, -0.08, 0.08, 0.015));
    m.part(
      i % 2 ? 'salmon' : 'steel',
      (t) => {
        ball(t, 0.01, 0.065, 0, 0.055, 0.6, 8, 4);
        soft(t, -0.12, -0.05, 0.055, 0.07, -0.04, 0.04, 0.006);
      },
      shiny,
    );
    m.part('ink', (t) => ball(t, 0.045, 0.085, -0.02, 0.008, 1, 5, 3));
  },
  cake: (m, i) => {
    m.part(['icing', 'choc', 'mintice', 'cream2'][i % 4]!, (t) => {
      drum(t, 0, 0, 0.012, 0.1, 0.1, 14, 0.015);
      drum(t, 0, 0, 0.1, 0.17, 0.068, 12, 0.015);
    });
    m.part('snow', (t) => drum(t, 0, 0, 0, 0.012, 0.12, 14, 0.004), shiny);
    m.part(
      'jam',
      (t) => {
        ball(t, 0, 0.185, 0, 0.02, 1, 7, 4);
        for (let k = 0; k < 6; k++)
          ball(t, cos(k * 1.047) * 0.084, 0.108, sin(k * 1.047) * 0.084, 0.012, 1, 5, 3);
      },
      shiny,
    );
  },
  doughnuts: (m, i) => {
    m.part('bread', (t) => hoop(t, 0, 0.03, 0, 0.06, 0.032, 12, 7));
    m.part(
      ['icing', 'choc', 'mintice', 'sunflower'][i % 4]!,
      (t) => hoop(t, 0, 0.042, 0, 0.06, 0.028, 12, 7),
      shiny,
    );
  },
  sweets: (m, i) => {
    m.part(
      c(i),
      (t) => {
        for (let k = 0; k < 9; k++)
          ball(
            t,
            (speck(k, i) - 0.5) * 0.09,
            0.03 + (k % 3) * 0.04,
            (speck(i, k) - 0.5) * 0.09,
            0.026,
            1,
            6,
            3,
          );
      },
      shiny,
    );
    m.part('powder', (t) => lathe(t, [p(0.07, 0), p(0.078, 0.03), p(0.078, 0.14), p(0.05, 0.17)], 12), {
      clear: true,
      gloss: 1,
    });
    m.part(
      c(i + 1),
      (t) => {
        drum(t, 0, 0, 0.17, 0.195, 0.056, 10, 0.006);
        ball(t, 0, 0.21, 0, 0.016, 1, 6, 3);
      },
      shiny,
    );
  },
  ice: (m, i) => {
    m.part('bread', (t) => lathe(t, [p(0, 0), p(0.045, 0.14)], 9));
    m.part(['icing', 'mintice', 'cream2', 'choc'][i % 4]!, (t) => {
      ball(t, 0, 0.165, 0, 0.055, 0.95, 9, 5);
      ball(t, 0, 0.23, 0, 0.042, 0.95, 8, 4);
    });
  },
  pizza: (m) => {
    m.part('bread', (t) => drum(t, 0, 0, 0, 0.022, 0.12, 14, 0.01));
    m.part('cheese', (t) => drum(t, 0, 0, 0.02, 0.026, 0.1, 14, 0.002));
    m.part('tomato', (t) => {
      for (let k = 0; k < 5; k++)
        drum(t, cos(k * 1.257) * 0.06, sin(k * 1.257) * 0.06, 0.025, 0.031, 0.022, 7, 0.002);
    });
  },
  burger: (m) => {
    m.part('bread', (t) => {
      drum(t, 0, 0, 0, 0.035, 0.075, 12, 0.012);
      dome(t, 0, 0.08, 0, 0.078, 0.06, 12, 4);
    });
    m.part('choc', (t) => drum(t, 0, 0, 0.035, 0.062, 0.078, 12, 0.008));
    m.part('lettuce', (t) => drum(t, 0, 0, 0.06, 0.072, 0.088, 9, 0.004));
    m.part('cheese', (t) => soft(t, -0.065, 0.065, 0.07, 0.08, -0.065, 0.065, 0.003));
  },
  noodles: (m, i) => {
    m.part(
      c(i),
      (t) => lathe(t, [p(0, 0), p(0.04, 0), p(0.085, 0.07), p(0.08, 0.075), p(0, 0.05)], 12),
      shiny,
    );
    m.part('butter', (t) => dome(t, 0, 0.055, 0, 0.07, 0.03, 10, 3));
    m.part('wood', (t) => pipe(t, [v(-0.02, 0.07, 0), v(0.12, 0.16, 0.03)], 0.005, 4));
  },
  bottles: (m, i) => {
    m.part(
      ['leaf', 'wine', 'pool', 'marigold'][i % 4]!,
      (t) => lathe(t, [p(0, 0), p(0.042, 0), p(0.044, 0.12), p(0.018, 0.17), p(0.018, 0.24), p(0, 0.24)], 9),
      shiny,
    );
    m.part('cream2', (t) => lathe(t, [p(0.0455, 0.03), p(0.0455, 0.1)], 9));
  },
  cups: (m, i) => cup(m, 0, 0, 0, c(i)),
  teapots: (m, i) => {
    m.part(
      c(i),
      (t) => {
        ball(t, 0, 0.075, 0, 0.075, 0.9, 11, 5);
        pipe(t, bend([-0.06, 0.06, 0], [-0.13, 0.07, 0], [-0.14, 0.13, 0], 3), [0.02, 0.016, 0.012, 0.01], 5);
        pipe(t, bend([0.06, 0.11, 0], [0.15, 0.11, 0], [0.065, 0.04, 0], 4), 0.009, 4);
        ball(t, 0, 0.155, 0, 0.014, 1, 6, 3);
      },
      shiny,
    );
  },
  vases: (m, i) => trinket(m, i % 2 ? 6 : 0, 0.24),
  plants: (m, i) => pot(m, i, 0.28),
  flowers: (m, i) => flowersOn(m, c(i + 1), 0.85),
  books: (m, i) => {
    m.part(c(i), (t) => {
      soft(t, -0.08, 0.08, 0, 0.035, -0.06, 0.06, 0.005);
      soft(t, -0.07, 0.075, 0.07, 0.1, -0.055, 0.06, 0.005);
    });
    m.part(c(i + 3), (t) => soft(t, -0.075, 0.08, 0.035, 0.07, -0.06, 0.055, 0.005));
  },
  records: (m, i) => {
    m.at({ lean: -14 }, () => {
      m.part(c(i), (t) => soft(t, -0.12, 0.12, 0, 0.24, -0.008, 0.008, 0.003));
      m.part('ink', (t) => board(t, round(14, 0.09, 0, 0.13), -0.011, 0.003), { ...flat, gloss: 1 });
      m.part(c(i + 2), (t) => board(t, round(9, 0.034, 0, 0.13), -0.013, 0.002), flat);
    });
  },
  teddies: (m) => trinket(m, 4, 0.25),
  cars: (m, i) => {
    m.part(
      c(i),
      (t) => {
        soft(t, -0.11, 0.11, 0.03, 0.085, -0.05, 0.05, 0.02);
        soft(t, -0.05, 0.06, 0.08, 0.13, -0.042, 0.042, 0.018);
      },
      shiny,
    );
    m.part('ink', (t) => {
      for (const x of [-0.065, 0.065]) for (const z of [-0.045, 0.045]) ball(t, x, 0.028, z, 0.028, 1, 8, 4);
    });
  },
  robots: (m, i) => {
    m.part(
      c(i),
      (t) => {
        soft(t, -0.055, 0.055, 0.05, 0.15, -0.035, 0.035, 0.01);
        for (const s of [-1, 1]) {
          soft(t, s * 0.03 - 0.018, s * 0.03 + 0.018, 0, 0.06, -0.03, 0.025, 0.006);
          soft(t, s * 0.07 - 0.014, s * 0.07 + 0.014, 0.06, 0.14, -0.018, 0.018, 0.006);
        }
      },
      shiny,
    );
    m.part(
      'chrome',
      (t) => {
        soft(t, -0.045, 0.045, 0.155, 0.225, -0.035, 0.035, 0.012);
        pipe(t, [v(0, 0.22, 0), v(0, 0.25, 0)], 0.005, 4);
        ball(t, 0, 0.255, 0, 0.01, 1, 5, 3);
      },
      shiny,
    );
    m.part(
      'neonyellow',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.02, 0.19, -0.036, 0.011, 1, 6, 3);
      },
      { glow: 0.8 },
    );
  },
  balls: (m, i) => {
    m.part(c(i), (t) => ball(t, 0, 0.09, 0, 0.09, 1, 12, 7), { gloss: 0.7 });
    m.part('snow', (t) => lathe(t, [p(0.0875, 0.07), p(0.0915, 0.09), p(0.0875, 0.11)], 12), { gloss: 0.7 });
  },
  ducks: (m) => {
    m.part(
      'sunflower',
      (t) => {
        ball(t, 0, 0.05, 0.01, 0.07, 0.75, 10, 5);
        ball(t, 0, 0.125, -0.035, 0.045, 1, 9, 5);
        lathe(t, [p(0.03, 0.06), p(0, 0.12)], 5, 0, 0.075);
      },
      shiny,
    );
    m.part('marigold', (t) => soft(t, -0.02, 0.02, 0.112, 0.124, -0.1, -0.06, 0.005));
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.025, 0.14, -0.07, 0.007, 1, 5, 3);
      },
      shiny,
    );
  },
  drums: (m, i) => {
    m.part(c(i), (t) => lathe(t, [p(0.09, 0.02), p(0.09, 0.13)], 14), shiny);
    m.part('cream2', (t) => {
      drum(t, 0, 0, 0.128, 0.14, 0.088, 14, 0.003);
    });
    m.part(
      'gold',
      (t) => {
        lathe(t, [p(0.094, 0), p(0.094, 0.022)], 14);
        lathe(t, [p(0.094, 0.12), p(0.094, 0.14)], 14);
      },
      shiny,
    );
  },
  guitars: (m, i) => {
    m.at({ lean: -8 }, () => {
      m.part(
        ['wood', 'two', 'one'][i % 3]!,
        (t) => {
          board(t, round(14, 0.085, 0, 0.08), -0.02, 0.04, 0.01);
          board(t, round(12, 0.062, 0, 0.18), -0.02, 0.04, 0.01);
        },
        shiny,
      );
      m.part('walnut', (t) => {
        box(t, -0.013, 0.013, 0.2, 0.44, -0.026, -0.008);
        soft(t, -0.022, 0.022, 0.43, 0.49, -0.026, -0.006, 0.004);
      });
      m.part('ink', (t) => board(t, round(10, 0.026, 0, 0.13), -0.022, 0.003), flat);
    });
  },
  shoes: (m, i) => {
    m.part(
      c(i),
      (t) => {
        for (const x of [-0.045, 0.045]) {
          soft(t, x - 0.032, x + 0.032, 0.015, 0.06, -0.09, 0.05, 0.02);
          soft(t, x - 0.032, x + 0.032, 0.02, 0.11, 0, 0.06, 0.02);
        }
      },
      { gloss: 0.7 },
    );
    m.part('snow', (t) => {
      for (const x of [-0.045, 0.045]) soft(t, x - 0.035, x + 0.035, 0, 0.02, -0.095, 0.063, 0.006);
    });
  },
  hats: (m, i) =>
    m.part(c(i), (t) => {
      drum(t, 0, 0, 0, 0.014, 0.13, 14, 0.005);
      if (i % 2) lathe(t, [p(0.075, 0.01), p(0.07, 0.13), p(0, 0.135)], 14);
      else dome(t, 0, 0.01, 0, 0.08, 0.09, 12, 4);
    }),
  jumpers: (m, i) => {
    m.part(c(i), (t) => {
      soft(t, -0.1, 0.1, 0, 0.05, -0.08, 0.08, 0.018);
    });
    m.part(c(i + 2), (t) => soft(t, -0.1, 0.1, 0.05, 0.1, -0.08, 0.08, 0.018));
    m.part(c(i + 4), (t) => soft(t, -0.1, 0.1, 0.1, 0.15, -0.08, 0.08, 0.018));
  },
  wool: (m, i) => {
    for (const [k, x, y] of [
      [0, -0.055, 0.055],
      [1, 0.055, 0.055],
      [2, 0, 0.145],
    ] as const)
      m.part(
        c(i + k),
        (t) => {
          ball(t, x, y, 0, 0.055, 1, 8, 5);
        },
        { crease: 10, gloss: 0 },
      );
  },
  umbrellas: (m, i) => {
    m.part(c(i), (t) => lathe(t, [p(0.006, 0.03), p(0.035, 0.1), p(0.028, 0.3), p(0, 0.33)], 8));
    m.part('wood', (t) => pipe(t, [v(0, 0, 0), v(0, 0.4, 0), v(0.02, 0.43, 0), v(0.045, 0.4, 0)], 0.008, 5));
  },
  clocks: (m, i) => {
    m.part(c(i), (t) => board(t, round(14, 0.085, 0, 0.1), -0.03, 0.06, 0.01), shiny);
    m.part('snow', (t) => board(t, round(14, 0.068, 0, 0.1), -0.033, 0.006), flat);
    m.part(
      'ink',
      (t) => {
        box(t, -0.004, 0.004, 0.1, 0.15, -0.037, -0.034);
        box(t, -0.002, 0.036, 0.096, 0.104, -0.037, -0.034);
        for (const s of [-1, 1]) box(t, s * 0.05 - 0.01, s * 0.05 + 0.01, 0, 0.03, -0.01, 0.01);
      },
      flat,
    );
  },
  lamps: (m, i) => {
    m.part('brass', (t) => lathe(t, [p(0.05, 0), p(0.045, 0.02), p(0.01, 0.04), p(0.01, 0.14)], 9), shiny);
    m.part(c(i), (t) => lathe(t, [p(0.085, 0.12), p(0.05, 0.22)], 12), { glow: 0.55, casts: false });
  },
  screens: (m, i) => {
    m.part(
      'ink',
      (t) => {
        soft(t, -0.13, 0.13, 0.04, 0.22, -0.02, 0.02, 0.008);
        soft(t, -0.05, 0.05, 0, 0.012, -0.04, 0.04, 0.004);
        box(t, -0.015, 0.015, 0, 0.05, -0.01, 0.01);
      },
      shiny,
    );
    m.part(
      ['screen', 'neongreen', 'neonpink', 'marigold'][i % 4]!,
      (t) => box(t, -0.115, 0.115, 0.055, 0.205, -0.023, -0.019),
      { glow: 0.75, casts: false },
    );
  },
  radios: (m, i) => {
    m.part(
      c(i),
      (t) => {
        soft(t, -0.11, 0.11, 0, 0.13, -0.04, 0.04, 0.02);
        pipe(t, [v(0.08, 0.12, 0), v(0.12, 0.26, 0)], 0.004, 4);
      },
      shiny,
    );
    m.part('cream2', (t) => board(t, round(12, 0.042, 0.045, 0.065), -0.043, 0.004), flat);
    m.part(
      'ink',
      (t) => {
        box(t, -0.09, -0.02, 0.075, 0.1, -0.043, -0.038);
        ball(t, -0.075, 0.04, -0.042, 0.012, 1, 6, 3);
        ball(t, -0.035, 0.04, -0.042, 0.012, 1, 6, 3);
      },
      flat,
    );
  },
  cameras: (m, i) => {
    m.part(
      i % 2 ? 'ink' : c(i),
      (t) => {
        soft(t, -0.08, 0.08, 0, 0.1, -0.03, 0.03, 0.012);
        soft(t, -0.03, 0.03, 0.095, 0.12, -0.02, 0.02, 0.006);
      },
      shiny,
    );
    m.at({ at: [0, 0.05, -0.03], lean: 90 }, () =>
      m.part('chrome', (t) => drum(t, 0, 0, -0.04, 0, 0.036, 10, 0.006), shiny),
    );
    m.part('pool', (t) => board(t, round(9, 0.024, 0, 0.05), -0.072, 0.003), { ...flat, gloss: 1 });
  },
  tools: (m, i) => {
    m.part('wood', (t) => pipe(t, [v(-0.06, 0.012, 0.02), v(0.1, 0.012, 0.02)], 0.012, 5));
    m.part(
      'steel',
      (t) => {
        if (i % 2) soft(t, -0.09, -0.05, 0, 0.03, -0.05, 0.07, 0.006);
        else {
          board(t, [p(-0.12, 0), p(0.02, 0), p(0.02, 0.05), p(-0.12, 0.02)], 0.01, 0.01);
        }
      },
      shiny,
    );
    m.part(c(i), (t) => soft(t, 0.03, 0.12, 0, 0.028, 0.003, 0.037, 0.008));
  },
  paint: (m, i) => {
    m.part(
      'chrome',
      (t) => {
        lathe(t, [p(0, 0), p(0.075, 0), p(0.075, 0.15), p(0.068, 0.15), p(0.068, 0.135)], 12);
      },
      shiny,
    );
    m.part(
      c(i),
      (t) => {
        drum(t, 0, 0, 0.13, 0.14, 0.068, 12, 0.002);
        lathe(t, [p(0.0765, 0.03), p(0.0765, 0.12)], 12);
        soft(t, 0.03, 0.055, 0.06, 0.145, -0.078, -0.066, 0.004);
      },
      { gloss: 0.8 },
    );
  },
  wheels: (m, i) => {
    m.at({ at: [0, 0.13, 0], lean: 90 }, () => {
      m.part('rubber', (t) => hoop(t, 0, 0, 0, 0.11, 0.018, 16, 6));
      m.part(
        c(i),
        (t) => {
          drum(t, 0, 0, -0.015, 0.015, 0.025, 8, 0.004);
          for (let k = 0; k < 6; k++)
            pipe(t, [v(0, 0, 0), v(cos(k * 1.047) * 0.1, 0, sin(k * 1.047) * 0.1)], 0.004, 3);
        },
        shiny,
      );
    });
  },
  gems: (m, i) => {
    m.part('plum', (t) => soft(t, -0.06, 0.06, 0, 0.03, -0.06, 0.06, 0.01), { gloss: 0 });
    m.part(
      ['neonpink', 'neonblue', 'neongreen', 'gold'][i % 4]!,
      (t) => lathe(t, [p(0, 0.03), p(0.05, 0.08), p(0.034, 0.105), p(0, 0.108)], 8),
      { gloss: 1, glow: 0.2, crease: 0, casts: true },
    );
  },
  parcels: (m, i) => {
    const w = 0.08 + speck(i, 6) * 0.04;
    const h = 0.1 + speck(i, 9) * 0.08;
    m.part('crust', (t) => soft(t, -w, w, 0, h, -0.08, 0.08, 0.004));
    m.part(
      i % 3 ? 'butter' : 'two',
      (t) => {
        box(t, -0.018, 0.018, 0, h + 0.002, -0.082, 0.082);
      },
      { crease: 0 },
    );
  },
  gifts: (m, i) => {
    m.part(c(i), (t) => soft(t, -0.08, 0.08, 0, 0.13, -0.08, 0.08, 0.005), { gloss: 0.6 });
    m.part(
      c(i + 3),
      (t) => {
        box(t, -0.014, 0.014, 0, 0.132, -0.082, 0.082);
        box(t, -0.082, 0.082, 0, 0.132, -0.014, 0.014);
        for (const s of [-1, 1]) ball(t, s * 0.03, 0.15, 0, 0.028, 0.7, 7, 4);
      },
      { gloss: 0.6 },
    );
  },
  melons: (m, i) => {
    m.part(i % 2 ? 'leaf' : 'marigold', (t) => ball(t, 0, 0.09, 0, 0.1, 0.9, 11, 6), {
      crease: i % 2 ? 60 : 15,
    });
    m.part('moss', (t) => pipe(t, [v(0, 0.17, 0), v(0.01, 0.21, 0)], 0.01, 5));
  },
  carrots: (m) => {
    m.part('marigold', (t) => {
      for (const x of [-0.05, 0, 0.05]) pipe(t, [v(x, 0.03, 0.05), v(x, 0.03, -0.1)], [0.026, 0.004], 6);
    });
    m.part('leaf', (t) => {
      for (const x of [-0.05, 0, 0.05]) pipe(t, [v(x, 0.03, 0.05), v(x, 0.06, 0.12)], [0.012, 0.022], 5);
    });
  },
  greens: (m, i) =>
    m.part(
      i % 2 ? 'lettuce' : 'mintice',
      (t) => {
        ball(t, 0, 0.07, 0, 0.08, 0.9, 8, 4);
        for (let k = 0; k < 5; k++)
          ball(t, cos(k * 1.257) * 0.055, 0.06, sin(k * 1.257) * 0.055, 0.05, 1.1, 6, 3);
      },
      { crease: 25 },
    ),
  eggs: (m, i) => {
    m.part('powder', (t) => soft(t, -0.1, 0.1, 0, 0.035, -0.06, 0.06, 0.01));
    m.part(i % 2 ? 'cream2' : 'larch', (t) => {
      for (const x of [-0.066, 0, 0.066])
        for (const z of [-0.03, 0.03]) ball(t, x, 0.05, z, 0.028, 1.2, 7, 4);
    });
  },
  honey: (m) => {
    m.part(
      'marigold',
      (t) => lathe(t, [p(0, 0), p(0.05, 0), p(0.068, 0.04), p(0.068, 0.09), p(0.05, 0.13), p(0, 0.13)], 11),
      shiny,
    );
    m.part('wood', (t) => drum(t, 0, 0, 0.13, 0.155, 0.054, 10, 0.006));
    m.part('cream2', (t) => board(t, heart(0.06, 0, 0.065), -0.071, 0.004), flat);
  },
  biscuits: (m, i) => {
    m.part(i % 3 === 2 ? 'choc' : 'bread', (t) => drum(t, 0, 0, 0, 0.026, 0.085, 13, 0.009));
    m.part(i % 3 === 2 ? 'cream2' : 'choc', (t) => {
      for (let k = 0; k < 6; k++)
        ball(
          t,
          cos(k * 2.3) * (k % 2 ? 0.05 : 0.022),
          0.026,
          sin(k * 2.3) * (k % 2 ? 0.05 : 0.022),
          0.013,
          0.6,
          6,
          3,
        );
    });
  },
  bricks: (m) =>
    m.part('brick', (t) => {
      soft(t, -0.1, 0, 0, 0.06, -0.05, 0.05, 0.006);
      soft(t, 0.005, 0.105, 0, 0.06, -0.05, 0.05, 0.006);
      soft(t, -0.05, 0.055, 0.062, 0.122, -0.05, 0.05, 0.006);
    }),
  planks: (m) =>
    m.part('birch', (t) => {
      for (let k = 0; k < 3; k++)
        for (const z of [-0.045, 0.045])
          soft(t, -0.12, 0.12, k * 0.035, k * 0.035 + 0.03, z - 0.04, z + 0.04, 0.005);
    }),
  gears: (m, i) => {
    m.at({ at: [0, 0.1, 0], lean: 90 }, () =>
      m.part(
        i % 2 ? 'gold' : 'steel',
        (t) => {
          drum(t, 0, 0, -0.02, 0.02, 0.07, 14, 0.004);
          for (let k = 0; k < 8; k++) {
            const a = k * 0.785;
            const [x, z] = [cos(a) * 0.08, sin(a) * 0.08];
            soft(t, x - 0.016, x + 0.016, -0.018, 0.018, z - 0.016, z + 0.016, 0.003);
          }
        },
        shiny,
      ),
    );
  },
  candles: (m, i) => {
    m.part(c(i), (t) => {
      drum(t, -0.05, 0, 0, 0.14, 0.03, 9, 0.006);
      drum(t, 0.04, 0.02, 0, 0.1, 0.034, 9, 0.006);
    });
    m.part(
      'flame',
      (t) => {
        ball(t, -0.05, 0.165, 0, 0.012, 1.8, 6, 3);
        ball(t, 0.04, 0.125, 0.02, 0.012, 1.8, 6, 3);
      },
      { glow: 1, casts: false },
    );
  },
  medicine: (m, i) => {
    m.part(['sunflower', 'pool', 'mintice'][i % 3]!, (t) => drum(t, 0, 0, 0, 0.12, 0.05, 10, 0.01), shiny);
    m.part('snow', (t) => drum(t, 0, 0, 0.12, 0.155, 0.044, 10, 0.006));
    m.part(
      'tomato',
      (t) => {
        box(t, -0.02, 0.02, 0.054, 0.066, -0.0535, -0.049);
        box(t, -0.006, 0.006, 0.04, 0.08, -0.0535, -0.049);
      },
      flat,
    );
  },
  rockets: (m, i) => {
    m.part(
      'snow',
      (t) => lathe(t, [p(0, 0.02), p(0.03, 0.02), p(0.045, 0.1), p(0.035, 0.18), p(0, 0.25)], 10),
      shiny,
    );
    m.part(
      c(i),
      (t) => {
        for (let k = 0; k < 3; k++) {
          const a = k * 2.094 + 0.5;
          pipe(
            t,
            [v(cos(a) * 0.035, 0.09, sin(a) * 0.035), v(cos(a) * 0.08, 0, sin(a) * 0.08)],
            [0.016, 0.01],
            4,
          );
        }
        lathe(t, [p(0.0365, 0.178), p(0, 0.255)], 10);
      },
      shiny,
    );
  },
  chips: (m, i) => {
    m.part('moss', (t) => soft(t, -0.1, 0.1, 0, 0.012, -0.08, 0.08, 0.003));
    m.part(
      'ink',
      (t) => {
        soft(t, -0.045, 0.045, 0.012, 0.035, -0.04, 0.04, 0.006);
      },
      shiny,
    );
    m.part(
      'gold',
      (t) => {
        for (let k = -3; k <= 3; k++) {
          box(t, k * 0.024 - 0.005, k * 0.024 + 0.005, 0.012, 0.016, -0.075, -0.045);
          box(t, k * 0.024 - 0.005, k * 0.024 + 0.005, 0.012, 0.016, 0.045, 0.075);
        }
      },
      { ...flat, gloss: 1 },
    );
    m.part(['neongreen', 'neonpink'][i % 2]!, (t) => ball(t, 0.07, 0.02, 0.06, 0.012, 1, 5, 3), {
      glow: 1,
      casts: false,
    });
  },
  nuts: (m, i) =>
    m.part(
      i % 2 ? 'brass' : 'steel',
      (t) => {
        for (const [x, z] of [
          [-0.06, 0],
          [0.05, 0.03],
          [0, -0.05],
        ] as const) {
          drum(t, x, z, 0, 0.03, 0.036, 6, 0.004);
        }
        pipe(t, [v(0.02, 0.05, 0.03), v(0.02, 0.05, -0.08)], 0.014, 6);
      },
      shiny,
    ),
  hens: (m, i) => {
    m.part(i % 2 ? 'snow' : 'toast', (t) => {
      ball(t, 0, 0.085, 0.01, 0.08, 0.9, 9, 5);
      ball(t, 0, 0.18, -0.05, 0.042, 1.1, 8, 5);
      pipe(t, [v(0, 0.1, 0.06), v(0, 0.19, 0.12)], [0.045, 0.01], 5);
    });
    m.part('tomato', (t) => {
      for (let k = 0; k < 3; k++) ball(t, 0, 0.225 - k * 0.006, -0.065 + k * 0.022, 0.014, 1.2, 5, 3);
    });
    m.part('marigold', (t) => {
      lathe(t, [p(0.012, 0.165), p(0, 0.19)], 5, 0, -0.095);
      for (const s of [-1, 1]) box(t, s * 0.03 - 0.006, s * 0.03 + 0.006, 0, 0.03, -0.01, 0.002);
    });
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.028, 0.19, -0.08, 0.006, 1, 4, 3);
      },
      shiny,
    );
  },
  papers: (m, i) => {
    m.part('snow', (t) => {
      soft(t, -0.09, 0.09, 0, 0.05 + (i % 3) * 0.02, -0.065, 0.065, 0.004);
    });
    m.part(c(i), (t) => soft(t, -0.092, -0.06, 0, 0.055 + (i % 3) * 0.02, -0.067, 0.067, 0.004));
  },
  choc: (m, i) => {
    m.part(i % 2 ? 'tomato' : 'gold', (t) => soft(t, -0.09, 0.09, 0, 0.1, -0.022, 0.022, 0.004), {
      gloss: 0.7,
    });
    m.part(
      'choc',
      (t) => {
        for (let a = 0; a < 3; a++)
          for (let b = 0; b < 2; b++)
            soft(
              t,
              -0.085 + a * 0.058,
              -0.031 + a * 0.058,
              0.1 + b * 0.056,
              0.154 + b * 0.056,
              -0.02,
              0.02,
              0.008,
            );
      },
      shiny,
    );
  },
  coins: (m, i) =>
    m.part(
      'gold',
      (t) => {
        for (let k = 0; k < 6; k++)
          drum(t, (speck(k, i) - 0.5) * 0.02 - 0.045, 0, k * 0.024, k * 0.024 + 0.022, 0.05, 11, 0.003);
        for (let k = 0; k < 3; k++) drum(t, 0.06, 0.02, k * 0.024, k * 0.024 + 0.022, 0.05, 11, 0.003);
      },
      shiny,
    ),
  buttons: (m, i) => {
    m.at({ at: [0, 0.09, 0], lean: 78 }, () => {
      m.part(
        c(i),
        (t) => {
          drum(t, 0, 0, 0, 0.018, 0.09, 14, 0.008);
          hoop(t, 0, 0.018, 0, 0.078, 0.01, 14, 5);
        },
        shiny,
      );
      m.part(
        'ink',
        (t) => {
          for (const x of [-0.022, 0.022])
            for (const z of [-0.022, 0.022]) drum(t, x, z, 0.017, 0.02, 0.011, 7, 0);
        },
        flat,
      );
    });
  },
  pencils: (m, i) => {
    for (const [k, x] of [-0.06, 0, 0.06].entries()) {
      m.part(c(i + k), (t) => lathe(t, [p(0.022, 0), p(0.022, 0.2)], 6, x, 0), { crease: 10, gloss: 0.6 });
      m.part('birch', (t) => lathe(t, [p(0.022, 0.2), p(0.008, 0.24)], 6, x, 0));
      m.part(c(i + k), (t) => lathe(t, [p(0.008, 0.24), p(0, 0.256)], 6, x, 0));
    }
  },
  magnets: (m) => {
    m.part(
      'tomato',
      (t) => {
        const q = bend([-0.06, 0.12, 0], [-0.07, 0.3, 0], [0, 0.25, 0], 4).concat(
          bend([0, 0.25, 0], [0.07, 0.3, 0], [0.06, 0.12, 0], 4).slice(1),
        );
        pipe(t, q, 0.03, 6);
      },
      shiny,
    );
    m.part(
      'chrome',
      (t) => {
        for (const s of [-1, 1]) pipe(t, [v(s * 0.06, 0.04, 0), v(s * 0.06, 0.13, 0)], 0.031, 6);
      },
      shiny,
    );
  },
  batteries: (m, i) => {
    m.part('ink', (t) => lathe(t, [p(0, 0), p(0.045, 0), p(0.045, 0.14)], 10), shiny);
    m.part(
      'copper',
      (t) => {
        lathe(t, [p(0.0455, 0.14), p(0.045, 0.2), p(0.02, 0.2), p(0.02, 0.22), p(0, 0.22)], 10);
      },
      shiny,
    );
    m.part(
      i % 2 ? 'neongreen' : 'neonyellow',
      (t) => {
        for (let k = 0; k < 3; k++) box(t, -0.02, 0.02, 0.03 + k * 0.034, 0.055 + k * 0.034, -0.048, -0.043);
      },
      { glow: 0.7, casts: false },
    );
  },
  phones: (m, i) => {
    m.part(
      c(i),
      (t) => {
        board(t, [p(-0.1, 0), p(0.1, 0), p(0.06, 0.11), p(-0.06, 0.11)], -0.07, 0.14, 0.012);
        pipe(t, bend([-0.12, 0.13, 0], [0, 0.2, 0], [0.12, 0.13, 0], 5), 0.022, 6);
        for (const s of [-1, 1]) drum(t, s * 0.12, 0, 0.09, 0.135, 0.035, 8, 0.01);
      },
      shiny,
    );
    m.part('snow', (t) => board(t, round(11, 0.04, 0, 0.055), -0.078, 0.01), flat);
  },
  dice: (m, i) => {
    m.at({ deg: 20 }, () => {
      m.part(i % 2 ? 'tomato' : 'snow', (t) => soft(t, -0.075, 0.075, 0, 0.15, -0.075, 0.075, 0.018), shiny);
      m.part(
        i % 2 ? 'snow' : 'ink',
        (t) => {
          for (const [x, y] of [
            [-0.035, 0.04],
            [0.035, 0.11],
            [0, 0.075],
            [-0.035, 0.11],
            [0.035, 0.04],
          ] as const)
            board(t, round(7, 0.013, x, y), -0.077, 0.003);
          for (const [x, z] of [
            [-0.03, -0.03],
            [0.03, 0.03],
          ] as const)
            drum(t, x, z, 0.149, 0.152, 0.014, 7, 0);
        },
        flat,
      );
    });
  },
  blocks: (m, i) => {
    for (const [k, x, y] of [
      [0, -0.055, 0],
      [1, 0.055, 0],
      [2, 0, 0.105],
    ] as const) {
      m.part(c(i + k), (t) => soft(t, x - 0.05, x + 0.05, y, y + 0.1, -0.05, 0.05, 0.008), { gloss: 0.6 });
      m.part(
        'snow',
        (t) =>
          board(
            t,
            k === 0
              ? round(9, 0.028, x, y + 0.05)
              : k === 1
                ? star(5, 0.034, 0.015, x, y + 0.05)
                : heart(0.055, x, y + 0.05),
            -0.053,
            0.004,
          ),
        flat,
      );
    }
  },
  bells: (m) =>
    m.part(
      'brass',
      (t) => {
        lathe(t, [p(0.1, 0.02), p(0.09, 0.04), p(0.062, 0.1), p(0.05, 0.16), p(0, 0.19)], 13);
        ball(t, 0, 0.03, 0, 0.022, 1, 7, 4);
        hoop(t, 0, 0.19, 0, 0.018, 0.007, 8, 4);
      },
      shiny,
    ),
  pumpkins: (m) => {
    m.part(
      'marigold',
      (t) => {
        for (let k = 0; k < 7; k++)
          ball(t, cos(k * 0.8976) * 0.045, 0.075, sin(k * 0.8976) * 0.045, 0.07, 1.05, 7, 5);
      },
      { crease: 60 },
    );
    m.part('moss', (t) => pipe(t, [v(0, 0.14, 0), v(0.015, 0.2, 0)], [0.018, 0.01], 5));
  },
  strawberries: (m) => {
    m.part(
      'tomato2',
      (t) => {
        for (const [x, z] of [
          [-0.05, 0.02],
          [0.05, 0.02],
          [0, -0.05],
        ] as const)
          lathe(t, [p(0, 0.0), p(0.03, 0.03), p(0.042, 0.075), p(0, 0.09)], 8, x, z);
      },
      shiny,
    );
    m.part('leaf', (t) => {
      for (const [x, z] of [
        [-0.05, 0.02],
        [0.05, 0.02],
        [0, -0.05],
      ] as const)
        lathe(t, [p(0.034, 0.083), p(0, 0.105)], 5, x, z);
    });
  },
  soap: (m, i) => {
    m.part(
      ['mintice', 'icing', 'powder'][i % 3]!,
      (t) => soft(t, -0.09, 0.09, 0, 0.06, -0.055, 0.055, 0.025),
      { gloss: 0.8 },
    );
    m.part(
      'snow',
      (t) => {
        for (let k = 0; k < 5; k++)
          ball(
            t,
            (speck(k, i) - 0.5) * 0.15,
            0.065 + speck(k, 4) * 0.05,
            (speck(i, k) - 0.5) * 0.08,
            0.016 + speck(k, 7) * 0.012,
            1,
            7,
            4,
          );
      },
      shiny,
    );
  },
  toothpaste: (m, i) => {
    m.part(
      'snow',
      (t) => {
        soft(t, -0.035, 0.035, 0.03, 0.17, -0.025, 0.025, 0.018);
        soft(t, -0.05, 0.05, 0.165, 0.18, -0.008, 0.008, 0.003);
      },
      shiny,
    );
    m.part(
      c(i),
      (t) => {
        box(t, -0.036, 0.036, 0.075, 0.13, -0.0265, 0.0265);
        drum(t, 0, 0, 0, 0.035, 0.022, 8, 0.004);
      },
      shiny,
    );
  },
  gum: (m, i) => {
    m.part(
      ['icing', 'neonpink', 'mintice', 'neonblue', 'sunflower'][i % 5]!,
      (t) => ball(t, 0, 0.075, 0, 0.075, 1, 12, 7),
      shiny,
    );
  },
  suitcases: (m, i) => {
    m.part(
      c(i),
      (t) => {
        soft(t, -0.11, 0.11, 0.01, 0.17, -0.04, 0.04, 0.014);
        pipe(t, [v(-0.03, 0.165, 0), v(-0.03, 0.2, 0), v(0.03, 0.2, 0), v(0.03, 0.165, 0)], 0.008, 4);
      },
      { gloss: 0.6 },
    );
    m.part('wood', (t) => {
      for (const x of [-0.06, 0.06]) box(t, x - 0.01, x + 0.01, 0.008, 0.172, -0.043, 0.043);
    });
  },
  headphones: (m, i) => {
    m.part('ink', (t) =>
      pipe(
        t,
        bend([-0.08, 0.07, 0], [-0.09, 0.26, 0], [0, 0.23, 0], 4).concat(
          bend([0, 0.23, 0], [0.09, 0.26, 0], [0.08, 0.07, 0], 4).slice(1),
        ),
        0.012,
        5,
      ),
    );
    m.part(
      c(i),
      (t) => {
        for (const s of [-1, 1])
          soft(t, s * 0.075 - 0.025, s * 0.075 + 0.025, 0.01, 0.11, -0.045, 0.045, 0.02);
      },
      shiny,
    );
  },
  drones: (m, i) => {
    m.part(c(i), (t) => soft(t, -0.045, 0.045, 0.04, 0.085, -0.045, 0.045, 0.018), shiny);
    m.part('ink', (t) => {
      for (const x of [-1, 1])
        for (const z of [-1, 1]) {
          pipe(t, [v(0, 0.065, 0), v(x * 0.09, 0.08, z * 0.09)], 0.009, 4);
          pipe(t, [v(x * 0.035, 0.045, z * 0.035), v(x * 0.05, 0, z * 0.05)], 0.006, 4);
        }
    });
    m.part(
      'powder',
      (t) => {
        for (const x of [-1, 1])
          for (const z of [-1, 1]) drum(t, x * 0.09, z * 0.09, 0.09, 0.094, 0.055, 9, 0);
      },
      { clear: true },
    );
  },
  planes: (m, i) => {
    m.part(
      'snow',
      (t) => {
        pipe(t, [v(0.12, 0.09, 0), v(0.08, 0.09, 0), v(-0.12, 0.1, 0)], [0.012, 0.032, 0.014], 7);
      },
      shiny,
    );
    m.part(
      c(i),
      (t) => {
        soft(t, -0.02, 0.045, 0.085, 0.093, -0.13, 0.13, 0.003);
        board(t, [p(-0.13, 0.1), p(-0.08, 0.1), p(-0.12, 0.17)], -0.004, 0.008);
        soft(t, -0.12, -0.085, 0.1, 0.106, -0.05, 0.05, 0.002);
      },
      shiny,
    );
    m.part('wood', (t) => {
      pipe(t, [v(0, 0, 0), v(0, 0.08, 0)], 0.007, 4);
      drum(t, 0, 0, 0, 0.012, 0.045, 9, 0.004);
    });
  },
  horns: (m) =>
    m.part(
      'brass',
      (t) => {
        pipe(
          t,
          [v(-0.12, 0.14, 0), v(0.02, 0.14, 0), v(0.09, 0.14, 0), v(0.13, 0.14, 0)],
          [0.01, 0.013, 0.03, 0.065],
          9,
        );
        pipe(
          t,
          bend([-0.06, 0.14, 0], [-0.1, 0.04, 0], [0, 0.05, 0], 5).concat(
            bend([0, 0.05, 0], [0.07, 0.05, 0], [0.03, 0.13, 0], 4),
          ),
          0.011,
          5,
        );
        for (const x of [-0.03, 0, 0.03]) drum(t, x, 0, 0.1, 0.18, 0.011, 6, 0.003);
        drum(t, 0, 0, 0, 0.012, 0.045, 9, 0.004);
        pipe(t, [v(0, 0, 0), v(0, 0.06, 0)], 0.006, 4);
      },
      shiny,
    ),
  accordions: (m, i) => {
    m.part(
      c(i),
      (t) => {
        for (const s of [-1, 1]) soft(t, s * 0.095 - 0.03, s * 0.095 + 0.03, 0, 0.17, -0.05, 0.05, 0.012);
      },
      shiny,
    );
    m.part('ink', (t) => {
      for (let k = 0; k < 5; k++)
        soft(t, -0.065 + k * 0.026, -0.041 + k * 0.026, 0.01, 0.16, -0.045, 0.045, 0.008);
    });
    m.part(
      'snow',
      (t) => {
        for (let k = 0; k < 5; k++) box(t, 0.09, 0.126, 0.02 + k * 0.027, 0.042 + k * 0.027, -0.054, -0.048);
      },
      flat,
    );
  },
  bars: (m, i) => {
    for (let k = 0; k < 5; k++)
      m.part(
        ['tomato', 'marigold', 'sunflower', 'leaf', 'pool'][k]!,
        (t) =>
          soft(
            t,
            -0.11 + k * 0.045,
            -0.075 + k * 0.045,
            0.04,
            0.055,
            -0.09 + k * 0.011,
            0.09 - k * 0.011,
            0.005,
          ),
        shiny,
      );
    m.part('wood', (t) => {
      for (const z of [-0.05, 0.05]) box(t, -0.11, 0.11, 0, 0.04, z - 0.008, z + 0.008);
      pipe(t, [v(-0.08, 0.06, 0.05), v(0.06, 0.09, -0.06)], 0.005, 4);
    });
    m.part('two', (t) => ball(t, 0.06, 0.09 + (i % 2) * 0.004, -0.06, 0.016, 1, 7, 4), shiny);
  },
  balloons: (m, i) => {
    for (const [k, x, y] of [
      [0, -0.06, 0.2],
      [1, 0.06, 0.23],
      [2, 0, 0.3],
    ] as const) {
      m.part(c(i + k), (t) => ball(t, x, y, 0, 0.055, 1.2, 9, 6), shiny);
      m.part('snow', (t) => pipe(t, [v(x, y - 0.06, 0), v(0, 0.02, 0)], 0.003, 3), { casts: false });
    }
    m.part('two', (t) => soft(t, -0.03, 0.03, 0, 0.03, -0.03, 0.03, 0.008));
  },
  tiles: (m, i) => {
    for (let k = 0; k < 4; k++)
      m.part(
        [c(i), 'snow', c(i + 1), 'terracotta'][k]!,
        (t) =>
          soft(t, -0.075 + speck(k, i) * 0.012, 0.075, k * 0.028, k * 0.028 + 0.025, -0.075, 0.075, 0.004),
        { gloss: 0.8 },
      );
  },
  scopes: (m) => {
    m.part(
      'snow',
      (t) => {
        soft(t, -0.06, 0.06, 0, 0.022, -0.06, 0.07, 0.008);
        pipe(t, bend([0, 0.02, 0.05], [0, 0.17, 0.09], [0, 0.18, 0.0], 5), 0.018, 6);
        soft(t, -0.045, 0.045, 0.07, 0.08, -0.05, 0.04, 0.003);
      },
      shiny,
    );
    m.part(
      'ink',
      (t) => {
        pipe(t, [v(0, 0.1, -0.02), v(0, 0.24, 0.03)], [0.016, 0.022], 7);
      },
      shiny,
    );
  },
  specs: (m, i) =>
    m.part(
      c(i),
      (t) => {
        for (const s of [-1, 1]) {
          const q = round(12, 0.045, s * 0.055, 0.07);
          for (let k = 0; k < 12; k++) {
            const [a, b] = [q[k]!, q[(k + 1) % 12]!];
            pipe(t, [v(a[0], a[1], -0.03), v(b[0], b[1], -0.03)], 0.008, 4);
          }
          pipe(t, [v(s * 0.1, 0.08, -0.03), v(s * 0.1, 0.07, 0.08), v(s * 0.1, 0.03, 0.11)], 0.007, 4);
        }
        pipe(t, [v(-0.012, 0.08, -0.03), v(0.012, 0.08, -0.03)], 0.008, 4);
      },
      shiny,
    ),
  flasks: (m, i) => {
    const k = ['neongreen', 'neonpink', 'neonblue', 'marigold'][i % 4]!;
    m.part(k, (t) => ball(t, 0, 0.065, 0, 0.06, 1, 10, 6), { glow: 0.5, gloss: 1, casts: false });
    m.part('powder', (t) => lathe(t, [p(0.03, 0.115), p(0.024, 0.2), p(0.034, 0.21)], 9), {
      clear: true,
      gloss: 1,
    });
    m.part('wood', (t) => {
      drum(t, 0, 0, 0.2, 0.225, 0.022, 8, 0.004);
      hoop(t, 0, 0.012, 0, 0.045, 0.012, 10, 4);
    });
  },
  matches: (m, i) => {
    m.part(c(i), (t) => soft(t, -0.1, 0.1, 0, 0.05, -0.06, 0.06, 0.004));
    m.part('snow', (t) => board(t, star(5, 0.02, 0.009, 0, 0.026), -0.063, 0.003), flat);
    m.part('birch', (t) => {
      for (let k = 0; k < 3; k++)
        pipe(
          t,
          [v(-0.08, 0.056 + k * 0.012, -0.03 + k * 0.03), v(0.07, 0.058 + k * 0.012, -0.02 + k * 0.025)],
          0.006,
          4,
        );
    });
    m.part('tomato', (t) => {
      for (let k = 0; k < 3; k++) ball(t, 0.075, 0.058 + k * 0.012, -0.02 + k * 0.025, 0.012, 1, 6, 3);
    });
  },
  logs: (m) => {
    m.part('walnut', (t) => {
      for (const [x, y] of [
        [-0.05, 0.045],
        [0.05, 0.045],
        [0, 0.125],
      ] as const)
        pipe(t, [v(x, y, -0.1), v(x, y, 0.1)], 0.046, 8);
    });
    m.part(
      'birch',
      (t) => {
        for (const [x, y] of [
          [-0.05, 0.045],
          [0.05, 0.045],
          [0, 0.125],
        ] as const)
          board(t, round(8, 0.036, x, y), -0.103, 0.004);
      },
      flat,
    );
  },
  spools: (m, i) => {
    for (const [k, x] of [-0.055, 0.055].entries()) {
      m.part('birch', (t) => {
        drum(t, x, 0, 0, 0.018, 0.048, 10, 0.004);
        drum(t, x, 0, 0.122, 0.14, 0.048, 10, 0.004);
      });
      m.part(c(i + k), (t) => lathe(t, [p(0.036, 0.018), p(0.041, 0.07), p(0.036, 0.122)], 10, x, 0), {
        gloss: 0.4,
      });
    }
  },
  tyres: (m) => {
    m.part('rubber', (t) => {
      for (let k = 0; k < 3; k++) hoop(t, 0, 0.035 + k * 0.066, 0, 0.085, 0.036, 14, 7);
    });
    m.part('steel', (t) => drum(t, 0, 0, 0.17, 0.19, 0.045, 10, 0.004), shiny);
  },
  anchors: (m) =>
    m.part(
      'gunmetal',
      (t) => {
        pipe(t, [v(0, 0.03, 0), v(0, 0.22, 0)], 0.014, 6);
        pipe(
          t,
          bend([-0.1, 0.09, 0], [-0.07, 0.01, 0], [0, 0.025, 0], 4).concat(
            bend([0, 0.025, 0], [0.07, 0.01, 0], [0.1, 0.09, 0], 4).slice(1),
          ),
          0.015,
          6,
        );
        pipe(t, [v(-0.055, 0.17, 0), v(0.055, 0.17, 0)], 0.011, 5);
        hoop(t, 0, 0.24, 0, 0.022, 0.008, 9, 4);
      },
      shiny,
    ),
  hourglasses: (m) => {
    m.part('wood', (t) => {
      for (const y of [0, 0.2]) drum(t, 0, 0, y, y + 0.016, 0.065, 10, 0.004);
      for (let k = 0; k < 3; k++)
        pipe(
          t,
          [
            v(cos(k * 2.09) * 0.055, 0.01, sin(k * 2.09) * 0.055),
            v(cos(k * 2.09) * 0.055, 0.21, sin(k * 2.09) * 0.055),
          ],
          0.006,
          4,
        );
    });
    m.part('honey', (t) => {
      lathe(t, [p(0, 0.075), p(0.04, 0.02), p(0, 0.018)].reverse(), 9);
      lathe(t, [p(0.0, 0.115), p(0.03, 0.15), p(0, 0.152)], 9);
    });
    m.part(
      'powder',
      (t) => {
        lathe(t, [p(0.045, 0.018), p(0.045, 0.05), p(0.008, 0.108), p(0.045, 0.165), p(0.045, 0.2)], 10);
      },
      { clear: true, gloss: 1 },
    );
  },
  crowns: (m) => {
    m.part(
      'gold',
      (t) => {
        lathe(t, [p(0.085, 0), p(0.09, 0.06), p(0.078, 0.06), p(0.074, 0)], 14);
        for (let k = 0; k < 6; k++) {
          const a = k * 1.047;
          pipe(
            t,
            [v(cos(a) * 0.083, 0.05, sin(a) * 0.083), v(cos(a) * 0.1, 0.14, sin(a) * 0.1)],
            [0.03, 0.004],
            4,
          );
          ball(t, cos(a) * 0.1, 0.145, sin(a) * 0.1, 0.013, 1, 6, 4);
        }
      },
      shiny,
    );
    m.part('tomato', (t) => {
      ball(t, 0, 0.05, 0, 0.07, 0.8, 9, 5);
    });
  },
  chairs: (m, i) => {
    m.part(
      c(i),
      (t) => {
        soft(t, -0.06, 0.06, 0.1, 0.118, -0.06, 0.06, 0.005);
        soft(t, -0.06, 0.06, 0.17, 0.25, 0.048, 0.06, 0.004);
        for (const x of [-0.05, 0.05]) {
          box(t, x - 0.007, x + 0.007, 0, 0.1, -0.055, -0.041);
          box(t, x - 0.007, x + 0.007, 0, 0.2, 0.047, 0.059);
        }
      },
      { gloss: 0.4 },
    );
  },
  boats: (m, i) => {
    m.part(
      c(i),
      (t) => {
        board(t, [p(-0.13, 0.08), p(-0.09, 0.015), p(0.08, 0.015), p(0.14, 0.09)], -0.035, 0.07, 0.012);
      },
      shiny,
    );
    m.part('snow', (t) => {
      board(t, [p(0.012, 0.09), p(0.1, 0.09), p(0.012, 0.25)], -0.003, 0.006);
      board(t, [p(-0.005, 0.09), p(-0.005, 0.22), p(-0.08, 0.09)], -0.003, 0.006);
    });
    m.part('wood', (t) => pipe(t, [v(0.003, 0.07, 0), v(0.003, 0.27, 0)], 0.006, 4));
  },
  dough: (m, i) =>
    m.part('cream2', (t) => drum(t, 0, 0, 0, 0.035, 0.1 + (i % 3) * 0.006, 13, 0.016), { gloss: 0.1 }),
  none: () => undefined,
};
export const GOODS_NAMES = Object.keys(GOODS);

const costs = new Map<string, number>();
/** Triangles one of these is made of: a row of accordions is a shorter row than one of tins. */
export function costOf(of: string): number {
  let n = costs.get(of);
  if (n === undefined) {
    const m = new RoomMaker();
    good(m, of, 1);
    costs.set(of, (n = m.parts.reduce((k, q) => k + q.t.length / 9, 0)));
  }
  return n;
}
/** How much further apart rich ones stand: a shelf of a few fine things rather than a crowd of them. */
export const roomy = (of: string): number => Math.sqrt(Math.max(1, Math.min(6, costOf(of) / 80)));

/** One of a kind of thing, standing at 0. */
export const good = (m: RoomMaker, of: string, i: number): void => (GOODS[of] ?? GOODS.boxes!)(m, i);

/** A row of them along x, `w` long, `step` apart. */
export function rowOf(m: RoomMaker, of: string, w: number, seed: number, step = 0.26, scale = 1): void {
  const apart = step * roomy(of);
  const n = Math.max(1, Math.floor(w / apart + 0.3));
  for (let i = 0; i < n; i++)
    m.at(
      { at: [(i - (n - 1) / 2) * Math.min(apart, w / n), 0, 0], deg: (speck(i, seed) - 0.5) * 24, scale },
      () => good(m, of, i + seed),
    );
}

const goodsParam = (def: string, name = 'What') => pick(name, GOODS_NAMES, def);

export const shelves = piece({
  id: 'in_shelves',
  name: 'Shop shelves',
  shelf: 'shop',
  zero: 'back',
  params: {
    w: size('Width', 1.8, 0.8, 4, 0.1),
    h: size('Height', 1.8, 0.7, 2.6, 0.1),
    of: goodsParam('boxes', 'Goods'),
    and: goodsParam('none', 'And'),
    skin: skin('wood'),
    n: count('Shelves', 3, 1, 5),
    big: size('How big', 1.25, 0.8, 2, 0.05),
  },
  build(o, m) {
    const { w, h } = o;
    const d = 0.38;
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1])
          soft(t, s * (w / 2 - 0.025) - 0.025, s * (w / 2 - 0.025) + 0.025, 0, h, -d, 0, 0.01);
        soft(t, -w / 2 - 0.02, w / 2 + 0.02, h - 0.02, h + 0.04, -d - 0.02, 0, 0.015);
      },
      { gloss: 0.35 },
    );
    m.part(`${o.skin}-`, (t) => box(t, -w / 2, w / 2, 0.02, h, -0.03, 0, ['z+']), { crease: 0 });
    const each = (h - 0.12) / o.n;
    m.part(
      `${o.skin}+`,
      (t) => {
        for (let i = 0; i < o.n; i++)
          box(t, -w / 2 + 0.04, w / 2 - 0.04, 0.1 + i * each, 0.14 + i * each, -d - 0.01, -0.02, ['z+']);
      },
      { crease: 0, gloss: 0.35 },
    );
    for (let i = 0; i < o.n; i++) {
      const of = o.and !== 'none' && i % 2 ? o.and : o.of;
      const k = Math.min(o.big, (each - 0.06) / 0.26);
      m.at({ at: [0, 0.14 + i * each, -0.2] }, () =>
        of === 'books'
          ? books(m, -w / 2 + 0.07, w / 2 - 0.07, 0, 0.17, each - 0.07, i * 3 + 2)
          : rowOf(m, of, w - 0.14, i * 5 + 1, 0.27 * k, k),
      );
    }
    m.place([0, 0, -d - 0.45], 'shop', 'stand', 180);
  },
});

export const island = piece({
  id: 'in_island',
  name: 'Display table',
  shelf: 'shop',
  zero: 'middle',
  params: {
    w: size('Width', 1.4, 0.7, 3, 0.1),
    d: size('Depth', 0.8, 0.5, 1.6, 0.1),
    of: goodsParam('gifts', 'Goods'),
    and: goodsParam('none', 'And'),
    skin: skin('wood'),
    kind: pick('Kind', ['table', 'steps', 'crates', 'barrel'], 'table'),
    big: size('How big', 1.35, 0.8, 2.4, 0.05),
  },
  build(o, m) {
    const { w, d } = o;
    const other = o.and === 'none' ? o.of : o.and;
    if (o.kind === 'barrel') {
      m.part('oak', (t) =>
        lathe(
          t,
          [p(0, 0), p(0.27, 0), p(0.33, 0.35), p(0.28, 0.7), p(0.25, 0.7), p(0.25, 0.62), p(0, 0.62)],
          14,
        ),
      );
      m.part(
        'iron',
        (t) => {
          for (const [y, r] of [
            [0.12, 0.3],
            [0.56, 0.31],
          ] as const)
            lathe(t, [p(r + 0.004, y - 0.03), p(r + 0.012, y), p(r, y + 0.03)], 14);
        },
        { gloss: 0.8 },
      );
      m.at({ at: [0, 0.62, 0] }, () => {
        for (let i = 0; i < (roomy(o.of) > 1.6 ? 3 : 5); i++)
          m.at({ at: [i ? cos(i * 1.57) * 0.13 : 0, i ? 0 : 0.1, i ? sin(i * 1.57) * 0.13 : 0] }, () =>
            good(m, o.of, i),
          );
      });
      return;
    }
    if (o.kind === 'crates') {
      const n = Math.max(1, Math.round(w / 0.62));
      for (let i = 0; i < n; i++)
        for (let j = 0; j < 2; j++)
          m.at({ at: [(i - (n - 1) / 2) * 0.62, j ? 0.56 : 0.3, j ? 0.18 : -0.24], lean: -16 }, () => {
            m.part(
              o.skin,
              (t) => {
                for (const s of [-1, 1]) {
                  box(t, s * 0.28 - 0.012, s * 0.28 + 0.012, 0, 0.17, -0.2, 0.2);
                  box(t, -0.29, 0.29, 0, 0.17, s * 0.2 - 0.012, s * 0.2 + 0.012);
                }
                box(t, -0.28, 0.28, 0, 0.03, -0.2, 0.2, ['y-']);
              },
              { crease: 0 },
            );
            const of = (i + j) % 2 ? other : o.of;
            m.at({ at: [0, 0.07, 0] }, () => {
              const few = roomy(of) > 1.3;
              for (let k = 0; k < (few ? 2 : 6); k++)
                m.at(
                  few
                    ? { at: [(k - 0.5) * 0.26, 0, 0], scale: 1.3, deg: k * 20 }
                    : { at: [((k % 3) - 1) * 0.17, 0, k < 3 ? -0.09 : 0.09], scale: 0.95 },
                  () => good(m, of, j + (few ? k : 0)),
                );
            });
          });
      m.part(`${o.skin}-`, (t) => {
        soft(t, -w / 2, w / 2, 0, 0.26, -0.42, -0.04, 0.02);
        soft(t, -w / 2, w / 2, 0, 0.52, -0.04, 0.4, 0.02);
      });
      m.place([0, 0, -0.85], 'shop', 'stand', 180);
      return;
    }
    if (o.kind === 'steps') {
      const n = 3;
      for (let j = 0; j < n; j++) {
        const [r, y] = [1 - j * 0.3, 0.3 + j * 0.28];
        m.part(
          j % 2 ? 'trim' : o.skin,
          (t) => soft(t, (-w / 2) * r, (w / 2) * r, y - 0.3, y, (-d / 2) * r, (d / 2) * r, 0.02),
          { gloss: 0.5 },
        );
        m.at({ at: [0, y, (-d / 2) * r + 0.13] }, () =>
          rowOf(m, j % 2 ? other : o.of, w * r - 0.1, j * 4, 0.27 * o.big * 0.8, o.big * 0.8),
        );
      }
    } else {
      m.part(
        o.skin,
        (t) => {
          soft(t, -w / 2, w / 2, 0.68, 0.74, -d / 2, d / 2, 0.02);
          for (const x of [-1, 1])
            for (const z of [-1, 1])
              soft(
                t,
                x * (w / 2 - 0.07) - 0.035,
                x * (w / 2 - 0.07) + 0.035,
                0,
                0.7,
                z * (d / 2 - 0.07) - 0.035,
                z * (d / 2 - 0.07) + 0.035,
                0.01,
              );
        },
        { gloss: 0.4 },
      );
      const rows = d > 0.7 ? 2 : 1;
      for (let j = 0; j < rows; j++)
        m.at({ at: [0, 0.74, rows > 1 ? (j - 0.5) * d * 0.5 : 0] }, () =>
          rowOf(m, j ? other : o.of, w - 0.1, j * 3 + 1, 0.27 * o.big, o.big),
        );
    }
    m.place([0, 0, -d / 2 - 0.45], 'shop', 'stand', 180);
  },
});

/** One big one, as a shop has in its window or a factory over its door. */
export const giant = piece({
  id: 'in_giant',
  name: 'A giant one',
  shelf: 'show',
  zero: 'middle',
  params: {
    of: goodsParam('ducks'),
    s: size('How big', 5, 1, 14, 0.5),
    i: count('Which', 0, 0, 8),
    turn: yes('Turns when tapped', true),
    on: yes('Stands on a block', false),
  },
  build(o, m) {
    const y = o.on ? 0.3 : 0;
    if (o.on) m.part('trim', (t) => drum(t, 0, 0, 0, 0.3, 0.13 * o.s, 20, 0.03), { gloss: 0.6 });
    m.toy(
      {
        name: 'the big one',
        kind: 'once',
        secs: 4,
        sound: 'whirr',
        says: ['It goes round.', 'Not for sale. People ask.'],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: o.turn ? 0.25 : 0 }, () =>
          m.at({ at: [0, y, 0], scale: o.s }, () => good(m, o.of, o.i)),
        ),
    );
  },
});

/** A pile of goods in a cabinet of glass, lit up. */
export const glassCase = piece({
  id: 'in_glass_case',
  name: 'Glass counter',
  shelf: 'shop',
  zero: 'middle',
  params: {
    w: size('Width', 1.8, 0.8, 4, 0.1),
    of: goodsParam('cake', 'Goods'),
    and: goodsParam('none', 'And'),
    skin: skin('one'),
    top: skin('snow', 'Top'),
  },
  build(o, m) {
    const w = o.w;
    const d = 0.6;
    m.part(
      o.skin,
      (t) => {
        soft(t, -w / 2, w / 2, 0.06, 0.5, -d / 2, d / 2, 0.02);
      },
      { gloss: 0.6 },
    );
    m.part(`${o.skin}-`, (t) =>
      box(t, -w / 2 + 0.03, w / 2 - 0.03, 0, 0.07, -d / 2 + 0.03, d / 2 - 0.03, ['y+', 'y-']),
    );
    m.part(
      'snow',
      (t) => {
        box(t, -w / 2 + 0.02, w / 2 - 0.02, 0.5, 0.52, -d / 2 + 0.02, d / 2 - 0.02);
        box(t, -w / 2 + 0.03, w / 2 - 0.03, 0.8, 0.815, -d / 2 + 0.16, d / 2 - 0.05);
      },
      { crease: 0, gloss: 0.9 },
    );
    m.at({ at: [0, 0.52, -0.08] }, () => rowOf(m, o.of, w - 0.1, 1, 0.27, 1.02));
    m.at({ at: [0, 0.815, 0.05] }, () => rowOf(m, o.and === 'none' ? o.of : o.and, w - 0.14, 4, 0.27, 0.95));
    m.part(o.top, (t) => box(t, -w / 2, w / 2, 0.5, 1.08, d / 2 - 0.04, d / 2 - 0.02), { gloss: 0.8 });
    m.part(
      'chrome',
      (t) => {
        for (const z of [-d / 2 + 0.1, d / 2 - 0.02])
          pipe(t, [v(-w / 2, 1.08, z), v(w / 2, 1.08, z)], 0.014, 5);
        for (const s of [-1, 1])
          pipe(
            t,
            [
              v((s * w) / 2, 1.08, d / 2 - 0.02),
              v((s * w) / 2, 1.08, -d / 2 + 0.1),
              v((s * w) / 2, 0.5, -d / 2),
            ],
            0.014,
            5,
          );
      },
      shiny,
    );
    m.part(
      'powder',
      (t) => {
        facing(
          t,
          [
            v(-w / 2, 0.5, -d / 2),
            v(w / 2, 0.5, -d / 2),
            v(w / 2, 1.07, -d / 2 + 0.1),
            v(-w / 2, 1.07, -d / 2 + 0.1),
          ],
          [0, 0, -1],
        );
        for (const s of [-1, 1])
          facing(
            t,
            [
              v((s * w) / 2, 0.5, -d / 2),
              v((s * w) / 2, 1.07, -d / 2 + 0.1),
              v((s * w) / 2, 1.07, d / 2),
              v((s * w) / 2, 0.5, d / 2),
            ],
            [s, 0, 0],
          );
      },
      { clear: true, gloss: 1, crease: 0 },
    );
    m.lamp([0, 0.95, -0.3], 'bulb', 0.45, 2.4);
    m.place([0, 0, d / 2 + 0.4], 'serve', 'serve', 0);
    m.place([0, 0, -d / 2 - 0.5], 'shop', 'stand', 180);
  },
});

/** The counter with its till, and who stands behind it. */
export const till = piece({
  id: 'in_till',
  name: 'Counter and till',
  shelf: 'shop',
  zero: 'middle',
  params: {
    w: size('Width', 1.5, 0.8, 4, 0.1),
    skin: skin('one'),
    top: skin('wood', 'Top'),
    kind: pick('Kind', ['old', 'plain', 'none'], 'old'),
    front: pick('Its front', ['plain', 'planks', 'dots', 'star'], 'planks'),
  },
  build(o, m) {
    const w = o.w;
    const d = 0.6;
    const h = 0.98;
    m.part(o.skin, (t) => soft(t, -w / 2, w / 2, 0, h - 0.04, -d / 2, d / 2, 0.02), { gloss: 0.4 });
    m.part(
      o.top,
      (t) => soft(t, -w / 2 - 0.04, w / 2 + 0.04, h - 0.05, h, -d / 2 - 0.05, d / 2 + 0.03, 0.018),
      { gloss: 0.6 },
    );
    if (o.front === 'planks')
      m.part(
        `${o.skin}+`,
        (t) => {
          const n = Math.round(w / 0.24);
          for (let i = 0; i < n; i++)
            soft(
              t,
              -w / 2 + (i * w) / n + 0.015,
              -w / 2 + ((i + 1) * w) / n - 0.015,
              0.08,
              h - 0.1,
              -d / 2 - 0.015,
              -d / 2 + 0.01,
              0.01,
            );
        },
        { gloss: 0.4 },
      );
    if (o.front === 'dots')
      m.part(
        'trim',
        (t) => {
          const n = Math.round(w / 0.26);
          for (let i = 0; i < n; i++)
            for (let j = 0; j < 3; j++)
              board(
                t,
                round(9, 0.06, -w / 2 + ((i + 0.5 + (j % 2 ? 0.25 : -0.25)) * w) / n, 0.2 + j * 0.27),
                -d / 2 - 0.004,
                0.006,
              );
        },
        flat,
      );
    if (o.front === 'star')
      m.part('three', (t) => board(t, star(5, 0.28, 0.12, 0, h / 2), -d / 2 - 0.02, 0.03, 0.01), {
        gloss: 0.7,
      });
    if (o.kind !== 'none') m.at({ at: [w / 2 - 0.35, h, 0.02] }, () => tillOf(m, o.kind));
    m.place([0, 0, d / 2 + 0.4], 'serve', 'serve', 0);
    m.place([w / 2 - 0.4, 0, -d / 2 - 0.5], 'shop', 'stand', 180);
  },
});

/** The change, all of it at once: out of a till's drawer and over the counter. For inside a till's toy (1.6 s). */
export function coins(m: RoomMaker): void {
  m.far(() => {
    for (let i = 0; i < 8; i++) {
      const a = 0.35 + (i / 7) * 2.45;
      m.passes(
        [cos(a) * 0.85, -0.25, -0.15 - sin(a) * 0.55],
        () =>
          m.part('gold', (t) => board(t, round(8, 0.08, 0, 0.22), 0.1 - (i % 3) * 0.05, 0.02), {
            gloss: 1,
            glow: 0.25,
            casts: false,
          }),
        { after: 0.08 + (i % 3) * 0.12, lasts: 0.95, up: 0.75 + (i % 4) * 0.12 },
      );
    }
  });
}

function tillOf(m: RoomMaker, kind: string): void {
  // (Its keys face whoever serves, its little flag everybody else.)
  m.toy(
    {
      name: 'till',
      kind: 'once',
      secs: 1.6,
      sound: 'till',
      says: ['Ker-ching.', 'Three buttons and a biscuit. Fair.', 'It won’t give change. It never has.'],
    },
    () => {
      m.part(
        kind === 'old' ? 'brass' : 'ink',
        (t) => {
          soft(t, -0.17, 0.17, 0, 0.14, -0.16, 0.16, 0.02);
          board(t, [p(-0.15, 0.14), p(0.15, 0.14), p(0.13, 0.32), p(-0.13, 0.32)], -0.13, 0.1, 0.012);
        },
        { gloss: 1 },
      );
      m.part(
        'snow',
        (t) => {
          for (let i = 0; i < 4; i++)
            for (let j = 0; j < 2; j++)
              drum(t, -0.09 + i * 0.06, 0.03 + j * 0.055, 0.14, 0.165, 0.02, 7, 0.004);
        },
        { gloss: 0.8 },
      );
      m.part('ink', (t) => box(t, -0.09, 0.09, 0.2, 0.28, -0.134, -0.129), flat);
      coins(m);
      m.move({ k: 'open', way: [0, 0.09, 0] }, () =>
        m.part('three', (t) => board(t, star(5, 0.05, 0.022, 0, 0.29), -0.09, 0.02, 0.004), { gloss: 0.8 }),
      );
      m.move({ k: 'open', way: [0, 0, 0.17] }, () => {
        m.part('wood', (t) => soft(t, -0.15, 0.15, 0.02, 0.1, -0.12, 0.15, 0.008));
        m.part(
          'gold',
          (t) => {
            for (let i = 0; i < 4; i++) drum(t, -0.1 + i * 0.066, 0.1, 0.1, 0.112, 0.022, 7, 0.003);
          },
          { gloss: 1 },
        );
      });
    },
  );
}

export const pallet = piece({
  id: 'in_pallet',
  name: 'Stack of boxes',
  shelf: 'work',
  zero: 'middle',
  params: {
    n: count('Boxes', 6, 1, 14),
    of: goodsParam('none', 'What is on top'),
    skin: skin('crust'),
    shape: pick('Kind', ['boxes', 'sacks', 'barrels'], 'boxes'),
  },
  build(o, m) {
    m.part('birch-', (t) => {
      for (const z of [-0.36, 0, 0.36]) soft(t, -0.48, 0.48, 0.08, 0.12, z - 0.1, z + 0.1, 0.008);
      for (const x of [-0.4, 0, 0.4]) box(t, x - 0.05, x + 0.05, 0, 0.08, -0.44, 0.44);
    });
    let top = 0.12;
    for (let i = 0; i < o.n; i++) {
      const layer = Math.floor(i / 4);
      const k = i % 4;
      const [x, z] = [
        (k % 2 ? 0.23 : -0.23) + (speck(i, 3) - 0.5) * 0.03,
        (k < 2 ? -0.22 : 0.22) + (speck(i, 4) - 0.5) * 0.03,
      ];
      const y = 0.12 + layer * (o.shape === 'sacks' ? 0.26 : o.shape === 'barrels' ? 0.52 : 0.36);
      m.at({ at: [x, y, z], deg: (speck(i, 9) - 0.5) * 10 }, () => {
        if (o.shape === 'sacks') {
          m.part(i % 3 ? 'linen' : 'crust+', (t) => soft(t, -0.23, 0.23, 0, 0.27, -0.2, 0.2, 0.1));
          m.part('two', (t) => board(t, round(9, 0.07, 0, 0.14), -0.205, 0.012), flat);
        } else if (o.shape === 'barrels') {
          m.part('oak', (t) => lathe(t, [p(0, 0), p(0.16, 0), p(0.2, 0.25), p(0.16, 0.5), p(0, 0.5)], 12));
          m.part('iron', (t) => {
            for (const yy of [0.09, 0.41])
              lathe(
                t,
                [p(0.183, yy - 0.025), p(0.192, yy + (yy < 0.2 ? 0.02 : -0.02)), p(0.183, yy + 0.025)],
                12,
              );
          });
        } else {
          m.part(i % 4 === 1 ? `${o.skin}-` : o.skin, (t) => soft(t, -0.21, 0.21, 0, 0.35, -0.2, 0.2, 0.01));
          m.part('butter', (t) => box(t, -0.035, 0.035, -0.001, 0.352, -0.202, 0.202, ['y-']), { crease: 0 });
        }
      });
      top = Math.max(top, y + (o.shape === 'sacks' ? 0.26 : o.shape === 'barrels' ? 0.5 : 0.35));
    }
    if (o.of !== 'none') m.at({ at: [-0.2, top, -0.2], scale: 1.6 }, () => good(m, o.of, 1));
  },
});

export { chestOf, cup };
