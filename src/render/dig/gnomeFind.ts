import { PIT_STATES } from '../../data/dig';
import { IN_FAR, type ModelBuilder } from '../assets/builder';
import { Army, GNOME_COST } from './army';
import type { FindKind, Spot } from './find';
import { brushed, GNOMES, type Earth } from './gnomes';
import { beam, DEEPEST, EARTH, floorAt, sheet, type P } from './pit';

/** The gnomes as a find: where one stands to brush them, and the bones of their hat. */

/** Which way one looks at a lump of earth to brush it: at the half of it there is, or him in the face (radians round him). */
export const sideOf = (e: Earth): number => {
  const mid = (e.a0 + e.a1) / 2;
  if (e.a1 - e.a0 > 6) return Math.PI * 1.5;
  // (Halves are brushed from the front as well as from their own side: one sees what one does.)
  return e.a1 - e.a0 > 3 ? Math.PI * 1.5 + (mid > Math.PI * 1.5 ? 0.75 : -0.75) : mid;
};

/**
 * Before a lump of earth, near enough to brush it, and turned so that it is beside them in the picture. The front rank
 * has a wall close before it: they come to it along the rank, so that the view has room behind them in the pit.
 */
function before(e: Earth, state: number, off = 2.3): Spot {
  const g = GNOMES[e.gnome]!;
  const straight = sideOf(e);
  const at = (lean: number): Spot => {
    const side = straight + lean;
    const way = side + Math.PI + (lean > 0 ? -BESIDE : BESIDE);
    return [g.x + Math.cos(side) * off * g.size, g.z + Math.sin(side) * off * g.size, way];
  };
  for (const view of VIEWS)
    for (const lean of LEANS) {
      const [u, v, way] = at(lean);
      if (floorAt(state, u, v) === null) continue;
      if (floorAt(state, u - Math.cos(way) * view, v - Math.sin(way) * view) !== null) return [u, v, way];
    }
  return at(0);
}
/** Turned so far past it, and so far round it from straight before it, the best first (radians). */
const BESIDE = 0.38;
const LEANS = [-1.2, -0.8, 1.2, 0.8, -1.45, 1.45, -1.1, 1.1, 0] as const;
/** Where the view is, so far behind them (m; `FOLLOW`): on a phone held upright, and on anything else. */
const VIEWS = [4.3, 3.5] as const;

/** The hall is a hat (`recipes/dighall.ts`). */
const HAT = { r: 12, z: 3, y: 7, h: 21, leans: 6.5, ribs: 10 };
/** Where its ribs stand on the pit's floor, clear of everybody down there. */
const LEGS = [0, 1, 3, 4, 6, 8];

function hat(b: ModelBuilder): void {
  const us = [0, 0.2, 0.42, 0.62, 0.8, 1];
  // Up its middle: it leans over to one side towards its tip.
  const at = (u: number, k: number): P => {
    const s = Math.max(0, (u - 0.3) / 0.7);
    const a = ((k + 0.5) / HAT.ribs) * Math.PI * 2;
    const r = HAT.r * (1 - u * 0.97) * (1 - 0.18 * Math.sin(u * Math.PI));
    return [
      HAT.leans * s * s + Math.cos(a) * r,
      HAT.y + HAT.h * u - 1.9 * s * s * s - Math.cos(a) * r * s * 0.35,
      HAT.z + Math.sin(a) * r,
    ];
  };
  b.detail(IN_FAR, () => {
    for (let k = 0; k < HAT.ribs; k++) {
      for (let j = 0; j + 1 < us.length; j++) {
        beam(b, at(us[j]!, k), at(us[j + 1]!, k), 0.13, EARTH.pole);
        beam(b, at(us[j]!, k), at(us[j]!, k + 1), 0.1, EARTH.plank);
      }
      if (!LEGS.includes(k)) continue;
      const [x, y, z] = at(0, k);
      beam(b, [x, DEEPEST, z], [x, y, z], 0.14, EARTH.pole);
    }
  });
  // They have begun to sew it on.
  for (const [k, to] of [
    [6, 3],
    [7, 4],
    [8, 2],
  ] as const)
    for (let j = 0; j < to; j++)
      sheet(b, [at(us[j]!, k), at(us[j + 1]!, k), at(us[j + 1]!, k + 1), at(us[j]!, k + 1)], EARTH.hat);
}

export const gnomes: FindKind = {
  show: (state, free, quality) => {
    const army = new Army(state, free, GNOME_COST[quality]);
    army.near = GNOME_COST[quality].near;
    return army;
  },
  dugAt(state, piece) {
    const e = brushed(state, piece);
    return e && GNOMES[e.gnome]!;
  },
  standBy(state, piece) {
    const e = piece === null ? null : brushed(state, piece);
    if (e) return before(e, state);
    return state < PIT_STATES ? before(brushed(state, 0)!, state, 2.7) : [-14.6, -9.6, 0.5];
  },
  near: 3.4,
  bones: hat,
};
