import { NOON_WORDS } from '../../data/highWords';
import type { HighEffects } from '../../render/high/show';
import type { Lens, Offer, StreetHost, StreetPart } from '../parts';
import { Band } from './band';
import { Benches } from './bench';
import { away, MakesWay, Turns, type Here, type Mate, type Play } from './play';
import { Solids } from './solid';
import { highSound, loud } from './sounds';
import { Stalls } from './stall';
import { Tables } from './table';
import { Water } from './water';

/**
 * The High Street from down there (docs/plans/high-street.md): what stands about to walk round, lanterns that come on
 * overhead, noon, and whatever there is to do about each thing on it (`Play`).
 */

/** Seen from further off than this (m) nothing of it matters. */
const NEAR = 60;
/** The clock strikes so often, so far apart (s); then it opens. */
const STRIKES = { times: 3, every: 0.62, opens: 2.1 };
/** Up a scale without a wrong note in it, whichever lanterns one walks under. */
const SCALE = [0, 2, 4, 7, 9];

export interface HighDown extends StreetPart {
  frame(dt: number): void;
  /** The street is gone, or was never there. */
  gone(): void;
}

export function highDown(street: StreetHost, stallView: Lens['View']): HighDown {
  const { game } = street;
  const plays: Play[] = [
    new Water(street),
    new Tables(street),
    new Stalls(street, stallView),
    new Band(street),
    new Benches(street),
  ];
  const solids = new Solids();
  const turns = new Turns();
  const way = new MakesWay(street);
  let fx: HighEffects | null = null;
  let plan: HighEffects['plan'] = null;
  let here: Here | null = null;
  let struck = false;

  const shown = (): HighEffects | null => {
    const e = game.renderer.high.effects;
    return e?.plan ? e : null;
  };
  const clear = (e: HighEffects | null) => {
    if (!e) return;
    e.feet.length = 0;
    e.onLamp = null;
    e.taken.clear();
    e.served.clear();
  };
  const gone = () => {
    if (!fx) return;
    for (const p of plays) p.anew();
    clear(fx);
    solids.posts.length = 0;
    fx = plan = here = null;
  };
  /** Is somebody on the street itself, or its pavements? */
  const on = (e: HighEffects, o: { x: number; z: number }): boolean =>
    e.plan!.pieces.some((p) => p.curve.project(o).d < p.half + p.walk + 0.4);

  const noon = (e: HighEffects, me: { x: number; z: number }) => {
    const out = e.noon(game.world.displayTick) !== null;
    const { clock } = e.plan!;
    if (out && !struck && clock) {
      const gain = loud(away(clock, me), 90);
      const bus = street.sound();
      for (let i = 0; i < STRIKES.times; i++) highSound(bus, 'bong', { gain, after: i * STRIKES.every });
      highSound(bus, 'creak', { gain, after: STRIKES.opens - 0.4 });
      highSound(bus, e.thing, { gain, after: STRIKES.opens });
      if (away(clock, me) < NEAR) street.say(turns.next(NOON_WORDS[e.thing]));
    }
    struck = out;
  };

  return {
    frame(dt) {
      const e = shown();
      if (!e) return gone();
      const { place, self } = street;
      if (e !== fx || e.plan !== plan) {
        if (plan) for (const p of plays) p.anew();
        fx = e;
        plan = e.plan;
      }
      if (!place.besides.includes(solids.posts)) place.besides.push(solids.posts);
      solids.update(e);
      const mates = game.mates.here;
      const friends: Mate[] = [];
      const heard: [Mate, number][] = [];
      e.feet.length = 0;
      if (!street.car && !street.guest) e.feet.push({ x: self.x, z: self.z });
      for (const f of mates?.friends.values() ?? []) {
        const { at } = f;
        if (!at || at.doing === 'drive' || f.inside || !on(e, at)) continue;
        const mate = { id: f.id, x: at.x, y: at.y, z: at.z, heading: at.heading, sits: at.doing === 'sit' };
        friends.push(mate);
        e.feet.push({ x: at.x, z: at.z });
        for (const part of f.done.splice(0)) heard.push([mate, part]);
      }
      e.onLamp = (i) => {
        const l = e.plan?.poles[i]?.lantern;
        if (!l) return;
        const k = (i >> 1) % 10;
        const semis = SCALE[k % 5]! + 12 * Math.floor(k / 5);
        highSound(street.sound(), 'lamp', { gain: loud(away(l, self), 30), pitch: Math.pow(2, semis / 12) });
      };
      const now = (game.mates.line?.box.clock.now() ?? performance.now()) / 1000;
      here = { fx: e, plan: e.plan!, me: self, friends, now };
      for (const [mate, part] of heard) for (const p of plays) p.heard?.(mate, part, here);
      way.frame(dt, here);
      for (const p of plays) p.frame(dt, here);
      noon(e, self);
    },
    offer(): Offer | null {
      if (!here || street.car || street.lens) return null;
      const [of, all] = [here, here.fx.shut];
      const can = plays.filter((p) => all || p.always);
      const offers = can.flatMap((p) => {
        const o = p.offer?.(of);
        const go = () => {
          way.took(p);
          o!.go();
        };
        return o ? [{ ...o, go }] : [];
      });
      return offers.sort((a, b) => a.away - b.away)[0] ?? null;
    },
    /** (Nobody can be called a car to where none may go.) */
    noCar: () => !!fx?.shut && on(fx, street.self),
    indoors() {
      clear(fx);
    },
    /** (A race with friends begins: up from the table.) */
    called() {
      if (street.stay) street.settle(null);
    },
    gone,
    dispose() {
      gone();
      for (const p of plays) p.dispose();
      clear(shown());
    },
  };
}
