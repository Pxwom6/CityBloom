/** What there is of the High Street (the test API's `getHighStreet()`). */
import type { Game } from '../game';
import type { Serving } from '../street/high/stall';

export interface HighView {
  /** Steps paid for (0: none); null in a city that can't have one. */
  step: number | null;
  segs: number[];
  /** Those of them no car may use now. */
  shut: number[];
  middle: { x: number; z: number; seg: number; name: string } | null;
  /** Somebody looks for one: what is lit up on the map. */
  looking: boolean;
  lit: { would: number[]; here: number[]; narrow: number | null } | null;
  /** The step whose card says it is up (`HighClient.moment`), and the one that is on its way up now (0: none). */
  moment: number | null;
  rising: number;
  /** What is drawn of it, once its part is here. */
  drawn: {
    shut: boolean;
    thing: string;
    sunk: number;
    poles: number;
    tables: number;
    stalls: number;
    bollards: number;
    people: number;
    triangles: number;
    listeners: number;
    ms: number;
    noon: number | null;
    fountain: { x: number; y: number; z: number } | null;
    busker: { x: number; y: number; z: number } | null;
    clock: { x: number; y: number; z: number } | null;
  } | null;
  /** On the player's own table, down there: what there is, how much of it, and who has had how much. */
  meal: { name: string; left: number; mine: number; theirs: number } | null;
  /** Behind the counter of a stall, down there: what is said over it, and what the player may do. */
  counter: Pick<Serving, 'role' | 'phase' | 'asked' | 'said' | 'n' | 'sold' | 'slips'> | null;
}

export function highView(game: Game): HighView {
  const { world, high, renderer } = game;
  const segs = [...world.netState.segments.values()].filter((s) => s.high).map((s) => s.id);
  const e = renderer.high.effects;
  const lens = game.street?.lens;
  const serving = lens && 'stall' in lens ? (lens as Serving) : null;
  const at = (o: { x: number; y: number; z: number } | null | undefined) =>
    o ? { x: o.x, y: o.y, z: o.z } : null;
  return {
    step: world.stats.highStreet,
    segs,
    shut: [...world.closedToCars()],
    middle: high.middle(),
    looking: high.looking,
    lit: high.lit,
    moment: high.moment?.step ?? null,
    rising: e?.rise.step ?? 0,
    drawn: e?.plan
      ? {
          shut: e.shut,
          thing: e.thing,
          sunk: e.sunk,
          poles: e.plan.poles.length,
          tables: e.stats.tables,
          stalls: e.stats.stalls,
          bollards: e.plan.bollards.length,
          people: e.stats.people,
          triangles: e.stats.triangles,
          listeners: e.listeners,
          ms: e.stats.ms,
          noon: e.noon(world.displayTick),
          fountain: at(e.plan.fountain),
          busker: at(e.plan.busker),
          clock: at(e.plan.clock),
        }
      : null,
    meal: e?.meal ?? null,
    counter: serving && {
      ...{ role: serving.role, phase: serving.phase, asked: serving.asked, said: serving.said },
      ...{ n: serving.n, sold: serving.sold, slips: serving.slips },
    },
  };
}
