import { Color } from 'three';
import { HIGH } from '../data/highStreet';
import type { Game } from '../game';
import { HIGH_PART } from '../render/highShow';
import { RoadTint, type RoadTintPiece } from '../render/roadTint';
import type { HighChoice, HighChoices } from '../sim/systems/highStreet';
import { TICKS_PER_HOUR } from '../sim/time';
import { isOpen } from './opensAt';
import { firstTime } from './toldOnce';

/**
 * The High Street (docs/plans/high-street.md) as the page knows it: a town that is big enough and has a street for it is
 * told so once, whoever looks for one has those that would do lit up on the map, and each step is told as it is paid.
 * What is said and shown of it is a late part (`HIGH_PART`).
 */

/** Would any street do? Asked again after so many hours, as long as none would. */
const AGAIN = 24;
const TOLD = 'citybloom.high';
/** On the map: one that would do, the one somebody points at, and the road that is too narrow. (Told apart without red or green.) */
const LIT = { would: new Color('#17a78c'), this: new Color('#ffc93c'), narrow: new Color('#e8602c') };

export class HighClient {
  /** The player is looking for one: a road's card says whether it would do. */
  looking = false;
  /** Is something else being told of just now, or will be first? One thing at a time (`QUIET`). */
  waits: () => boolean = () => false;
  /** What is lit up on the map now, for the test API. */
  lit: { would: number[]; here: number[]; narrow: number | null } | null = null;
  private best: HighChoice | null = null;
  private due = 0;
  private asking = false;
  private told = false;
  /** Steps paid for, as this page last saw them (-1: not yet). */
  private was = -1;
  private tint: RoadTint | null = null;

  constructor(private readonly game: Game) {
    game.world.on('stats', () => this.look());
  }

  /** Is there one to be had in this city: not a scenario, a challenge, a match or a map? */
  get may(): boolean {
    return this.game.world.stats.highStreet !== null;
  }
  get open(): boolean {
    return this.may && isOpen(this.game.world, HIGH.from);
  }

  private look(): void {
    const { game } = this;
    const { stats } = game.world;
    const step = stats.highStreet ?? 0;
    if (game.mode !== 'play') return;
    if (step) void HIGH_PART.load();
    if (step !== this.was) {
      const { was } = this;
      this.was = step;
      if (step) {
        this.looking = false;
        this.best = null;
      }
      if (was >= 0 && step > was && !game.readOnly) this.tell(step);
      // (The road that was picked out in blue is the High Street now, and shown as it is.)
      const { selected } = game;
      if (selected?.kind === 'road')
        queueMicrotask(() => game.selected === selected && game.select(selected));
    }
    // (Whoever looked at something else since, or at nothing, isn't looking for one any more.)
    if (this.looking && game.selected?.kind !== 'road') this.looking = false;
    if (step || this.told || this.asking || game.readOnly || !this.open || stats.tick < this.due) return;
    if (this.waits()) return;
    this.asking = true;
    this.due = stats.tick + AGAIN * TICKS_PER_HOUR;
    void Promise.all([this.ask(), HIGH_PART.load()])
      .then(([r, part]) => {
        const best = r?.others[0];
        if (!best || this.was) return;
        if (this.waits()) return void (this.due = 0);
        this.told = true;
        this.best = best;
        if (!firstTime(TOLD, game.city.id)) return;
        const people = Math.round(game.world.stats.population).toLocaleString('en-US');
        game.notice('high', part.nowhereToStroll(people, best.name || 'One street'), 'info', best);
      })
      .finally(() => (this.asking = false));
  }

  /** A step has been paid for, by this player or a friend. */
  private tell(step: number): void {
    const { game } = this;
    void HIGH_PART.load().then((part) => {
      const at = this.middle();
      if (!at) return;
      game.notice('high', part.STEP_WORDS[step - 1]!.done(at.name), 'ok', at);
    });
  }

  private ask(seg?: number): Promise<HighChoices | null> {
    return this.game.client
      .query<HighChoices>({ type: 'highStreets', ...(seg === undefined ? {} : { seg }) })
      .catch(() => null);
  }

  /** The town's own, and the middle of it: its longest piece's. */
  middle(): { x: number; z: number; seg: number; name: string } | null {
    const { net, netState } = this.game.world;
    let best: { x: number; z: number; seg: number; name: string } | null = null;
    let long = 0;
    for (const s of netState.segments.values()) {
      if (!s.high) continue;
      const c = net.curve(s.id);
      if (c.length <= long) continue;
      long = c.length;
      const { x, z } = c.pointAt(long / 2);
      best = { x, z, seg: s.id, name: s.name ?? 'The High Street' };
    }
    return best;
  }

  /** The button: to the town's own, or to the street that would make the best one. */
  async show(): Promise<void> {
    const { game } = this;
    const own = this.middle();
    if (own) {
      game.flyTo(own);
      return game.select({ kind: 'road', id: own.seg }, own);
    }
    if (!this.open) return;
    const [r, part] = await Promise.all([this.ask(), HIGH_PART.load()]);
    if (!r || game.mode !== 'play') return;
    const best = r.others[0];
    if (best) this.go(best);
    else game.toast(part.HIGH_WORDS.none, 'info', 6000);
  }

  /** A step has just been paid for: near enough to see it, the card left where it is. */
  closer(): void {
    const own = this.middle();
    if (!own) return;
    const { controller } = this.game.renderer;
    const { distance, yaw, tilt } = controller.goal;
    controller.setPose({ x: own.x, z: own.z, distance: Math.min(distance, 170), yaw, tilt }, false);
  }

  /** To one that would do: its card says the rest. */
  go(to: HighChoice): void {
    const { game } = this;
    this.looking = true;
    game.flyTo(to);
    this.pick(to);
  }

  /** To a road that stands in the way of one. */
  goTo(seg: number): void {
    const { net, netState } = this.game.world;
    if (!netState.segments.has(seg)) return;
    const c = net.curve(seg);
    const at = c.pointAt(c.length / 2);
    this.game.flyTo(at);
    this.game.select({ kind: 'road', id: seg }, at);
  }

  private pick(c: HighChoice): void {
    if (this.game.world.netState.segments.has(c.seg)) this.game.select({ kind: 'road', id: c.seg }, c);
  }

  /** The map has been taken to this place ("Show me"): if it is the street that was spoken of, its card comes too. */
  shown(at: { x: number; z: number }): void {
    const { best } = this;
    if (best && best.x === at.x && best.z === at.z && !this.was) {
      this.looking = true;
      this.pick(best);
    } else {
      const own = this.was > 0 ? this.middle() : null;
      if (own && own.x === at.x && own.z === at.z) this.game.select({ kind: 'road', id: own.seg }, own);
    }
  }

  /** Light them up on the map, or (null) put them out: those that would do, this one, and the road that is in the way. */
  light(r: HighChoices | null): void {
    const { world, renderer } = this.game;
    if (!r && !this.lit) return;
    const { net, netState } = world;
    const here = r?.here && !('no' in r.here) ? r.here.segs : [];
    const narrow = r?.here && 'no' in r.here ? (r.here.narrow ?? null) : null;
    const would = (r?.others ?? []).flatMap((o) => o.segs).filter((id) => !here.includes(id));
    this.lit = r && { would, here, narrow };
    if (!this.tint) {
      this.tint = new RoadTint(world.ground, 'sequential', 0.8);
      // (With the other marks on the roads: hidden in photographs, and by whatever hides those.)
      renderer.routeTint.group.add(this.tint.group);
    }
    const lay = (ids: readonly number[], col: Color): RoadTintPiece[] =>
      ids
        .filter((id) => netState.segments.has(id))
        .map((id) => ({
          curve: net.curve(id),
          v: [1, 1],
          half: net.halfWidth(id),
          deck: world.deckOf(id),
          col,
        }));
    this.tint.show(
      r && [
        ...lay(would, LIT.would),
        ...lay(here, LIT.this),
        ...lay(narrow === null ? [] : [narrow], LIT.narrow),
      ],
    );
  }
}
