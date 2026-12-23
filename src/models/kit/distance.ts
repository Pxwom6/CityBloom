import { TRI_FAR, TRI_NEAR, TRI_SKY } from '../baked';
import type { Role } from '../roles';
import { EMBLEMS } from './extras';
import { framedPanes } from './frames';
import {
  box,
  cap,
  cosSin,
  lathe,
  offset,
  plan,
  prismZ,
  quad,
  roughly,
  roundsMade,
  sweep,
  type P2,
  type Tris,
  type V3,
} from './geometry';
import { Maker, type KitPart, type Piece } from './piece';
import { PIECES } from './pieces';
import { finish, makeUse, readSettings, type Recipe, type Setting, type Use } from './recipe';
import { gableRoof, hipRoof, leanRoof, sawRoof } from './roofs';
import { block, gableLine, outline } from './walls';

/**
 * How a building of the kit looks from far off. Its file holds what stands there close up, and the conversion
 * leaves the small fittings out of the distant versions as it does for any model; but a kit building spends its
 * triangles on what catches the light (piers, icing, tiles in courses, round things), and from half a kilometre
 * that is a pixel each. So a piece may say here what stands in for it on the skyline: nothing, a plainer make of
 * itself, or a shape of a dozen triangles with its outline and its colour. A piece that says nothing (a batch's
 * own) is left to the conversion's rule. Glass always stays: it is what lights up.
 */

type Settings = Record<string, Setting>;
type Make = (m: Maker) => void;
/** What stands in for a piece on the skyline: a make of it, nothing, or the piece itself. */
type StandIn = (o: Settings, u: Use, r: Recipe) => Make | 'nothing' | 'itself';

const n = (o: Settings, k: string) => o[k] as number;
const role = (o: Settings, k = 'skin') => o[k] as Role;
const nothing: StandIn = () => 'nothing';
/**
 * A roof with some of its settings changed (past what a recipe may ask for), and without its underside: the
 * eaves of it are all that ever showed, less than a pixel of them.
 */
const roof =
  (piece: Piece, change: Settings): StandIn =>
  (o) =>
  (m) => {
    const from = m.parts.length;
    piece.build({ ...o, ...change }, m);
    for (const p of m.parts.slice(from)) p.tris = lookingUp(p.tris);
  };

/** The faces that don't look down. */
function lookingUp(t: Tris): Tris {
  const out: Tris = [];
  for (let i = 0; i < t.length; i += 9) {
    // (Twice the area it covers seen from above: less than nothing for a face that looks down.)
    const down =
      (t[i + 5]! - t[i + 2]!) * (t[i + 6]! - t[i]!) - (t[i + 3]! - t[i]!) * (t[i + 8]! - t[i + 2]!);
    if (down > -1e-6) for (let k = 0; k < 9; k++) out.push(t[i + k]!);
  }
  return out;
}

/** Is there a pitched roof on this gable: as wide, as steep and as long, give or take, and right over it? */
const roofed = (o: Settings, u: Use, r: Recipe): boolean =>
  !u.row &&
  !u.up &&
  r.pieces.some(
    (v) =>
      v.p === 'gable_roof' &&
      (v.turn ?? 0) % 4 === (u.turn ?? 0) % 4 &&
      v.at.every((c, k) => Math.abs(c - u.at[k]!) < 0.5) &&
      (v.o?.w ?? 6) === o.w &&
      (v.o?.rise ?? 2.5) === o.rise &&
      Math.abs(((v.o?.d as number) ?? 6) - n(o, 'd')) < 1,
  );
/** The plan of a block and of what goes round it, a rounded corner as one flat. */
const about = (o: Settings): P2[] =>
  outline({ ...o, corner: o.corner === 'round' ? 'cut' : o.corner } as Parameters<typeof outline>[0]);

/** Trim lower than this (m) is less than a pixel there. */
const THIN = 0.5;
/** A stripe this tall (m) still shows. */
const TALL = 5;

const SKYLINE: Record<string, StandIn> = {
  // ---- walls
  block: (o) => (o.corner === 'round' ? (m) => block.build({ ...o, corner: 'cut' }, m) : 'itself'),
  // Under its roof only its two ends show.
  gable: (o, u, r) =>
    roofed(o, u, r)
      ? (m) =>
          m.part('gable', role(o), (t) => {
            const line = gableLine(n(o, 'w'), n(o, 'rise'), o.flared === true);
            for (const s of [-1, 1])
              cap(
                t,
                line.map(([x, y]): V3 => [x, y, (s * n(o, 'd')) / 2]),
                [0, 0, s],
              );
          })
      : 'itself',
  // A tall one is a stripe down a tower, and half of the colour of its front.
  pier: (o) => {
    if (n(o, 'out') >= 0.75) return 'itself';
    if (n(o, 'h') < TALL) return 'nothing';
    return (m) =>
      m.part('pier', role(o), (t) => {
        const [x, z, h] = [n(o, 'w') / 2, -n(o, 'out'), n(o, 'h')];
        quad(t, [x, 0, z], [-x, 0, z], [-x, h, z], [x, h, z]);
      });
  },
  // Half the drop, all along: as much white as its points.
  icing: (o) => {
    if (n(o, 'drop') < THIN) return 'nothing';
    return (m) =>
      m.part('icing', role(o), (t) => {
        const [x, z, h] = [n(o, 'w') / 2, -n(o, 'out'), -n(o, 'drop') / 2];
        quad(t, [x, h, z / 2], [-x, h, z / 2], [-x, 0, z], [x, 0, z]);
      });
  },
  panel: (o) => (m) =>
    m.part('panel', role(o), (t) => {
      const [x, z, h] = [n(o, 'w') / 2, -n(o, 'out'), n(o, 'h')];
      quad(t, [x, 0, z], [-x, 0, z], [-x, h, z], [x, h, z]);
    }),
  band: (o) => {
    const h = n(o, 'h');
    if (h < THIN || o.style === 'plinth') return 'nothing';
    return (m) =>
      m.part('cornice', role(o), (t) =>
        sweep(t, about(o), [
          [0, 0],
          [n(o, 'out'), h],
          [0, h],
        ]),
      );
  },
  turret_band: (o) => (n(o, 'h') < THIN ? 'nothing' : 'itself'),
  // The steps as plain walls, each under its pale top.
  step_gable: (o) => (m) => {
    const steps = n(o, 'steps');
    const [w, z, step] = [n(o, 'w'), n(o, 'd') / 2, n(o, 'h') / steps];
    const half = (k: number) => (w - (w * 0.72 * k) / (steps - 1)) / 2;
    m.part('gable', role(o), (t) => {
      for (let k = 0; k < steps; k++)
        box(t, -half(k), half(k), k * step, (k + 1) * step, -z, z, ['y-', 'y+']);
    });
    const tops = () =>
      m.part('coping', role(o, 'coping'), (t) => {
        for (let k = 0; k < steps; k++) {
          const [x, y] = [half(k), (k + 1) * step];
          quad(t, [-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]);
        }
      });
    m.only(TRI_SKY, tops, true);
  },
  // Its outer face and the floor brought up to it; on a big roof, the rim of its coping between them.
  parapet: (o) => (m) => {
    const line = about(o);
    const h = n(o, 'h');
    m.part('parapet', role(o), (t) =>
      sweep(t, line, [
        [0, 0],
        [0, h],
      ]),
    );
    const wide = Math.max(n(o, 'w'), n(o, 'd')) > 14 ? 0.42 : 0;
    if (wide)
      m.part('coping', role(o, 'coping'), (t) =>
        sweep(t, line, [
          [0, h],
          [-wide, h],
        ]),
      );
    const floor = (wide ? offset(plan(line), -wide) : plan(line)).map(([x, z]): V3 => [x, h, z]);
    m.part('roof_deck', o.floor === 'none' ? 'paving' : role(o, 'floor'), (t) => cap(t, floor, [0, 1, 0]));
  },
  column: (o) => (m) =>
    m.part('column', role(o), (t) => {
      const r = n(o, 'r');
      box(t, -r, r, 0, n(o, 'h'), -r, r, ['y-']);
    }),
  clock: nothing,
  // A shaft in its first stripe's colour: a little shop is told by it, and its stripes are a pixel each.
  barber_pole: (o) => (m) =>
    m.only(
      TRI_SKY,
      () =>
        m.part('pole', role(o, 'a'), (t) => {
          const r = n(o, 'r');
          box(t, -r, r, 0, n(o, 'h'), -r, r, ['y-']);
        }),
      true,
    ),

  // ---- openings: the glass stays, its frame goes
  window: nothing,
  round_window: nothing,
  ribbon: nothing,
  door: nothing,
  shopfront: nothing,
  roll_door: (o) => (m) =>
    m.part('garage_door', role(o, 'role'), (t) => {
      const [x, h] = [n(o, 'w') / 2, n(o, 'h')];
      quad(t, [x, 0, -0.1], [-x, 0, -0.1], [-x, h, -0.1], [x, h, -0.1]);
    }),
  // One slope from the wall to the hem, there however small it is: a street's shops are told by them.
  awning: (o) => (m) =>
    m.only(
      TRI_SKY,
      () =>
        m.part('awning', 'awning', (t) => {
          const [x, z, y] = [n(o, 'w') / 2, -n(o, 'out'), -n(o, 'drop') - n(o, 'edge')];
          quad(t, [x, y, z], [-x, y, z], [-x, 0, 0], [x, 0, 0]);
        }),
      true,
    ),
  sign: (o) => (m) =>
    m.part('sign', 'sign', (t) => {
      const [x, h] = [n(o, 'w') / 2, n(o, 'h')];
      quad(t, [x, 0, -0.14], [-x, 0, -0.14], [-x, h, -0.14], [x, h, -0.14]);
    }),
  flower_box: nothing,

  // ---- roofs: without their courses, boards, ridge and underside
  gable_roof: roof(gableRoof, { courses: 0, boards: 'none', ridge: 'none' }),
  hip_roof: roof(hipRoof, { courses: 0 }),
  lean_roof: roof(leanRoof, { courses: 0 }),
  saw_roof: roof(sawRoof, { courses: 0, boards: 'none' }),
  cone_roof: (o) => (m) =>
    m.part('roof', role(o), (t) => {
      const [r, rise, eave] = [n(o, 'r'), n(o, 'rise'), n(o, 'eave')];
      // Its eaves hang below the wall's top by its slope, and it is set down by as much (`coneRoof`).
      const up = 0.24 + eave * (o.flared ? (rise * 0.27) / (r * 0.38) : rise / r);
      const knee: P2[] = o.flared && r >= 2 ? [[r * 0.62, rise * 0.27 + up]] : [];
      lathe(t, [[r + eave, 0], ...knee, [0, rise + up]], Math.min(6, n(o, 'sides')));
    }),
  dome: (o) => (m) =>
    m.part('dome', role(o), (t) => {
      const [r, h] = [n(o, 'r'), n(o, 'h')];
      lathe(
        t,
        [
          [r, 0],
          [r * 0.72, h * 0.7],
          [0, h],
        ],
        r > 3 ? 8 : 6,
      );
    }),
  chimney: (o) => (m) =>
    m.part('chimney', role(o), (t) => {
      const [x, z] = [n(o, 'w') / 2, n(o, 'd') / 2];
      box(t, -x, x, 0, n(o, 'h'), -z, z, ['y-']);
    }),

  // ---- on the roof and in the yard
  green_edge: (o) => (m) => {
    const room = Math.min(n(o, 'w'), n(o, 'd')) / 2 - 0.1;
    const wide = Math.min(n(o, 'wide'), room - 0.1);
    const from = Math.min(n(o, 'from'), room - wide);
    m.part('roof_hedge', 'hedge', (t) =>
      sweep(t, about(o), [
        [-from, 0],
        [-from - wide * 0.4, n(o, 'h')],
      ]),
    );
  },
  water_tank: (o) => (m) => {
    const [r, y0, y1] = [n(o, 'r'), n(o, 'legs'), n(o, 'legs') + n(o, 'h')];
    if (y0 > 0)
      m.part('tank_leg', 'metal', (t) => box(t, -r * 0.5, r * 0.5, 0, y0, -r * 0.5, r * 0.5, ['y-', 'y+']));
    m.part('water_tank', role(o), (t) =>
      lathe(
        t,
        [
          [0, y0],
          [r, y0],
          [r, y1],
        ],
        6,
      ),
    );
    m.part('tank_hat', role(o, 'hat'), (t) =>
      lathe(
        t,
        [
          [r + 0.25, y1],
          [0, y1 + r * 0.85],
        ],
        6,
      ),
    );
  },
  vent: nothing,
  smoke_stack: (o) => (m) => {
    const [r, base] = [n(o, 'r'), n(o, 'base')];
    const h = Math.max(n(o, 'h'), base + r * 1.1 + 1.5);
    const at = (y: number) => r * (1 - 0.34 * (y / h));
    const neck = h - r * 1.1;
    const b = r + 0.3;
    if (base > 0) m.part('stack_base', role(o), (t) => box(t, -b, b, 0, base, -b, b, ['y-']));
    // (Not called a smoke stack: the smoke comes from the real one's top.)
    m.part('stack_far', role(o), (t) =>
      lathe(
        t,
        [
          [at(base), base],
          [at(neck), neck],
          [at(neck) + 0.32, neck + 0.45],
          [at(neck) + 0.32, h],
          [0, h],
        ],
        6,
      ),
    );
  },
  tank: (o) => (m) =>
    m.part('tank', role(o), (t) => {
      const [r, h] = [n(o, 'r'), n(o, 'h')];
      lathe(
        t,
        [
          [r, 0],
          [r, h],
          [0, o.lid === 'flat' ? h : h + r * 0.58],
        ],
        r > 3 ? 8 : 6,
      );
    }),
  crates: nothing,
  barrels: nothing,
  dock: nothing,
  fence: nothing,
  low_wall: nothing,
  planter: nothing,
  flower_bed: nothing,
  parasol: nothing,
  produce: nothing,
  stairs: nothing,

  // ---- the one thing to remember about a shop: there however small it is
  emblem: (o) => {
    const s = n(o, 'size');
    if (s < 1.25) return 'nothing';
    const make = EMBLEM[o.shape as (typeof EMBLEMS)[number]];
    return (m) => m.only(TRI_SKY, () => m.part('sign', role(o), (t) => make(t, s)), true);
  },
};

const EMBLEM: Record<(typeof EMBLEMS)[number], (t: Tris, s: number) => void> = {
  fruit: (t, s) =>
    lathe(
      t,
      [
        [0, 0],
        [s * 0.5, s * 0.42],
        [0, s * 0.84],
      ],
      4,
    ),
  cup: (t, s) =>
    lathe(
      t,
      [
        [s * 0.26, 0],
        [s * 0.42, s * 0.72],
        [0, s * 0.66],
      ],
      5,
    ),
  gear: (t, s) => prismZ(t, flat(6, 0, s * 0.46, s * 0.5), -s * 0.12, s * 0.12),
  loaf: (t, s) => box(t, -s * 0.5, s * 0.5, 0, s * 0.43, -s * 0.24, s * 0.24, ['y-']),
  star: (t, s) => prismZ(t, flat(5, 1, s * 0.42, s * 0.405), -s * 0.1, s * 0.1),
};

/** A shape of `sides` equal sides standing upright, its middle at height y, its first corner `from` quarters round. */
const flat = (sides: number, from: number, r: number, y: number): P2[] =>
  Array.from({ length: sides }, (_, i) => {
    const [c, s] = cosSin(from + (i * 4) / sides);
    return [c * r, s * r + y];
  });

/** What stands in for some of a piece's parts from a few hundred metres off, where most of a building stays as it is. */
const FAR: Record<string, { parts: string; make: (o: Settings) => Make }> = {
  // A row of pots as one low block of their colour: a terrace is told by them.
  flat_stack: {
    parts: 'chimney_pot',
    make: (o) => (m) =>
      m.part('pots', role(o, 'pot'), (t) => {
        const [x, y] = [n(o, 'w') / 2 - n(o, 'w') / (4 * n(o, 'pots')), n(o, 'h')];
        box(t, -x, x, y, y + 0.42, -0.13, 0.13, ['y-']);
      }),
  },
};

/** The pieces with a stand-in on the skyline (the tests: every one of them is in the kit). */
export const STAND_INS: readonly string[] = Object.keys(SKYLINE);

/** Lit glass is the same pane at every distance, so a window that is lit stays lit as the camera goes. */
const isGlass = (p: KitPart) => p.role === 'glass' || p.role === 'shop_glass';

/** The versions a part is drawn in, less one. */
const without = (p: KitPart, level: number) => (p.on ?? TRI_NEAR | TRI_FAR | TRI_SKY) & ~level;

/** How far a round thing's outline may be from its own on the skyline (m): half a pixel there. */
const ROUND = 0.25;

/** On the skyline a piece's round things (a reel, a silo, a great cup) have the few sides that show there. */
function plainRounds(m: Maker, own: readonly KitPart[], make: (m: Maker) => void): void {
  const plain = new Maker(true);
  roughly(ROUND, () => make(plain));
  if (plain.parts.length !== own.length) return;
  own.forEach((p, i) => {
    const { tris } = plain.parts[i]!;
    if (isGlass(p) || !((p.on ?? TRI_SKY) & TRI_SKY || p.room) || tris.length >= p.tris.length) return;
    m.parts.push({ ...p, tris, on: TRI_SKY });
    p.on = without(p, TRI_SKY);
    delete p.room;
  });
}

/**
 * What a piece leaves off the skyline is drawn there after all if the building has room for it (`KitPart.room`):
 * a landfill's tyres, the arms over a pool. Not what the piece has something plainer in the place of: of the same
 * name, or all round it (each pile of a port's boxes is one great box there).
 */
function ifRoom(own: readonly KitPart[]): void {
  const plainer = own.filter((p) => p.on === TRI_SKY);
  const round = extent(plainer.flatMap((p) => p.tris));
  for (const p of own) {
    if (p.on !== (TRI_NEAR | TRI_FAR) || isGlass(p)) continue;
    const { lo, hi } = extent(p.tris);
    if (plainer.some((q) => q.name === p.name)) continue;
    if ([0, 1, 2].every((k) => lo[k]! > round.lo[k]! - 0.25 && hi[k]! < round.hi[k]! + 0.25)) continue;
    p.room = true;
  }
}
/** The box round some triangles. */
function extent(t: Tris): { lo: number[]; hi: number[] } {
  const [lo, hi] = [
    [Infinity, Infinity, Infinity],
    [-Infinity, -Infinity, -Infinity],
  ];
  for (let i = 0; i < t.length; i++) {
    lo[i % 3] = Math.min(lo[i % 3]!, t[i]!);
    hi[i % 3] = Math.max(hi[i % 3]!, t[i]!);
  }
  return { lo, hi };
}

/** A recipe's parts for every distance: those of its file, and what stands in for some of them far off. */
export function levelParts(r: Recipe): KitPart[] {
  const m = new Maker(true);
  for (const u of r.pieces) {
    const piece = PIECES.get(u.p);
    if (!piece) continue;
    const o = readSettings(piece, u.o);
    const from = m.parts.length;
    const make = (into: Maker) => makeUse(into, u, () => piece.build(o, into));
    const rounds = roundsMade();
    make(m);
    const round = roundsMade() > rounds;
    const own = m.parts.slice(from);
    const plain = FAR[u.p];
    if (plain && m.parts.slice(from).some((p) => p.name === plain.parts)) {
      for (const p of m.parts.slice(from)) if (p.name === plain.parts) p.on = without(p, TRI_FAR);
      m.only(TRI_FAR, () => makeUse(m, u, plain.make(o)), true);
    }
    const standIn = SKYLINE[u.p]?.(o, u, r) ?? 'itself';
    if (standIn === 'itself') {
      ifRoom(own);
      if (round) plainRounds(m, own, make);
      continue;
    }
    const mine = m.parts.length;
    for (const p of m.parts.slice(from)) if (!isGlass(p)) p.on = without(p, TRI_SKY);
    if (standIn === 'nothing') {
      for (const p of m.parts.slice(from)) if (!isGlass(p)) p.room = true;
      continue;
    }
    m.only(TRI_SKY, () => makeUse(m, u, standIn));
    const made = m.parts.splice(mine).filter((p) => !isGlass(p));
    m.parts.push(...made);
  }
  m.parts.splice(0, m.parts.length, ...framedPanes(m.parts));
  return finish(m);
}
