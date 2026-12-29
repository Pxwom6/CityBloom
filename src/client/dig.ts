import { DIG } from '../data/dig';
import type { Game } from '../game';
import { DIG_PART } from '../render/digShow';
import type { CivicData, FrameDiff } from '../sim/protocol';
import type { DigSpot } from '../sim/systems/dig';
import { TICKS_PER_HOUR } from '../sim/time';
import { isOpen } from './opensAt';
import { firstTime, QUIET } from './toldOnce';

/**
 * Something under the hill (docs/plans/the-dig.md) as the page knows it: where the flag stands, asked of the sim now
 * and then, and which city has been told. All that is said and shown of it is a late part (`DIG_PART`), fetched by a
 * city that has something down there.
 */

/** Asked again after so many game hours: with a flag standing (somebody may build there), and without. */
const AGAIN = { flag: 4, none: 24 };
/** So near the flag a pointer is right on it, and so near it means it if there is nothing else there (px). */
const REACH = { finger: { on: 7, near: 40 }, mouse: { on: 4, near: 20 } } as const;
/** The cities whose first clonk was told of on this device. */
const TOLD = 'citybloom.clonk';

export class DigClient {
  spot: DigSpot | null = null;
  private due = 0;
  private asking = false;
  /** Is something else being told of just now? One thing at a time: the flag goes up after it (`HomeClient.first`). */
  waits: () => boolean = () => false;
  /** The sim has said where the flag may stand, or that it can't. */
  private answered = false;
  /** When this city was first told of it (tick). */
  private told = -Infinity;

  constructor(private readonly game: Game) {
    game.world.on('stats', () => this.look());
    game.world.onCivics(() => this.look());
  }

  /** The city's pit, or the hall over it. */
  get pit(): CivicData | null {
    for (const c of this.game.world.civics.values()) if (c.dig) return c;
    return null;
  }

  /** It is the flag's turn, or was only just: whatever comes after it waits (`HomeClient.first`, which goes before it). */
  get first(): boolean {
    const { world, settings } = this.game;
    if (!settings.tips || this.pit || !isOpen(world, DIG.from)) return false;
    const since = world.stats.tick - this.told;
    return !this.answered || (since >= 0 && since < QUIET * TICKS_PER_HOUR);
  }

  /** Does anything of it show on the map: a flag, a pit, a hall? */
  get any(): boolean {
    return !!this.spot || !!this.pit;
  }

  private look(): void {
    const { game } = this;
    const { world } = game;
    if (this.pit) {
      void DIG_PART.load();
      // (Taken back, or filled in: what is down there is still down there, and the flag is up again at once.)
      this.due = 0;
      return this.stand(null);
    }
    if (game.mode !== 'play' || game.readOnly || !isOpen(world, DIG.from)) return this.stand(null);
    if (!this.spot && this.waits()) return;
    const { tick } = world.stats;
    // (Somebody has built where it stands: another place, now.)
    const taken = !!this.spot && this.built(this.spot);
    if (this.asking || (tick < this.due && !taken && tick >= this.due - 48 * TICKS_PER_HOUR)) return;
    this.asking = true;
    this.due = tick + AGAIN.none * TICKS_PER_HOUR;
    void game.client
      .query<DigSpot | null>({ type: 'digSpot' })
      .then(async (at) => {
        if (at) this.due = tick + AGAIN.flag * TICKS_PER_HOUR;
        // (What is said of it comes with its part: no flag before there are words for it.)
        if (at) await DIG_PART.load();
        if (!this.spot && this.waits()) return void (this.due = 0);
        this.answered = true;
        this.stand(this.pit ? null : at);
      })
      .catch(() => undefined)
      .finally(() => (this.asking = false));
  }

  private built(s: DigSpot): boolean {
    const { world } = this.game;
    const near = (id: number, all: ReadonlyMap<number, { x: number; z: number }>) => {
      const o = all.get(id);
      return !!o && Math.hypot(o.x - s.x, o.z - s.z) < DIG.d / 2;
    };
    return (
      world.bldHash.queryPoint(s.x, s.z, DIG.d / 2).some((id) => near(id, world.buildings)) ||
      world.civHash.queryPoint(s.x, s.z, DIG.d / 2).some((id) => near(id, world.civics))
    );
  }

  /** The flag stands there now, or (null) nowhere. */
  private stand(at: DigSpot | null): void {
    const was = this.spot;
    if (at?.x === was?.x && at?.z === was?.z) return;
    const { game } = this;
    this.spot = at;
    game.renderer.dig.flag = at;
    const part = DIG_PART.here;
    if (game.selected?.kind === 'dig') game.select(null);
    if (at && part) {
      const street = game.names.address(at.x, at.z);
      if (firstTime(TOLD, game.city.id)) {
        this.told = game.world.stats.tick;
        game.notice('dig', part.clonk(street), 'info', at);
      } else if (was) game.notice('dig', part.further(street), 'info', at, false);
    }
    game.notify();
  }

  /** The map has been taken to this place ("Show me"): if it is the flag's or the pit's, its card is what one came for. */
  shown(at: { x: number; z: number }): void {
    const { game, spot, pit } = this;
    const is = (o: { x: number; z: number } | null) => o?.x === at.x && o.z === at.z;
    if (is(spot)) game.select({ kind: 'dig', id: 0 });
    else if (pit?.def === 'dig' && is(pit)) game.select({ kind: 'civic', id: pit.id });
  }

  /** The player is back on the map from here: out of the pit, there is its card, with what comes next on it. */
  cameUp(from: { x: number; z: number }): void {
    const { game, pit } = this;
    if (pit?.def !== 'dig' || game.selected || game.screen || game.modal || game.viewing) return;
    if (Math.hypot(pit.x - from.x, pit.z - from.z) < DIG.w / 2) game.select({ kind: 'civic', id: pit.id });
  }

  /**
   * Is the flag what somebody means who points here? Right on its pole or its cloth it is, unless a house stands before it;
   * a little beside it only if there is nothing else there. (With a wide reach all round, a factory next to one couldn't be
   * tapped at all.)
   */
  hit(x: number, y: number, touch: boolean): boolean {
    const { renderer } = this.game;
    const { canvas, dig } = renderer;
    if (!this.spot || !dig.effects) return false;
    const r = canvas.getBoundingClientRect();
    const reach = REACH[touch ? 'finger' : 'mouse'];
    const off = dig.effects.flagOff(x - r.left, y - r.top, r.width, r.height);
    if (!off || off.px > reach.near) return false;
    const there = renderer.pick(x, y);
    return !there || (off.px <= reach.on && !this.before(there, off.far));
  }

  /** Does what is there hide the flag, which is so far from the eye? */
  private before(there: { kind: string; id: number }, far: number): boolean {
    const { world, renderer } = this.game;
    const o =
      there.kind === 'building'
        ? world.buildings.get(there.id)
        : there.kind === 'civic'
          ? world.civics.get(there.id)
          : null;
    const { x, z } = renderer.camera.position;
    return !!o && Math.hypot(o.x - x, o.z - z) < far;
  }

  /** What the sim says has happened to it. */
  heard(events: NonNullable<FrameDiff['events']>): void {
    for (const e of events) {
      if (e.kind !== 'digDone' && e.kind !== 'digOpen') continue;
      const c = this.game.world.civics.get(e.id);
      void DIG_PART.load().then((part) => {
        const text = part.told(e.kind, e.info ?? {});
        if (text) this.game.notice(`dig:${e.kind}`, text, 'ok', c && { x: c.x, z: c.z });
      });
    }
  }
}
