import { Group, type Camera, type Object3D } from 'three';
import { Later } from '../client/later';
import type { Quality } from '../client/settings';
import type { ClientWorld } from '../client/world';
import type { Calm } from './calm';
import type { FestivalEffects, FestivalStats, Guests } from './festivals';
import type { LifeFrame } from './life';

/** Stalls, crowds, fireworks and the stadium's match: the first of a city's year is months off. */
export const FESTIVALS = new Later('festivals', () => import('../late/festivals'));

const NOTHING: FestivalStats = { sparks: 0, lights: 0, crowd: 0, stalls: 0, closed: 0, stands: 0, ms: 0 };

/**
 * The festivals' picture as the renderer knows it: nothing until its part of the game is here. That comes in
 * the background with the rest once a city is open, or with the city, if it opens on a festival or a match
 * (`main.ts`); and it is asked for again as one begins, should it still be missing.
 */
export class FestivalShow {
  readonly group = new Group();
  /** The traffic, for people to step aside from (set by the renderer). */
  flow: FestivalEffects['flow'] = null;
  /** The trees in a civic building's garden (set by the renderer). */
  trees: FestivalEffects['trees'] = null;
  /** A sound of the fair's, for the page to play (set by the game). */
  onSound: FestivalEffects['onSound'] = null;
  quality: Quality = 'high';
  private effects: FestivalEffects | null = null;

  constructor(
    private readonly world: ClientWorld,
    private readonly calm: Calm,
  ) {}

  /** Is there a festival or a match to see? */
  static on(world: ClientWorld): boolean {
    const f = world.stats.festivals;
    return !!f && !!(f.now || f.match);
  }

  get stats(): FestivalStats {
    return this.effects?.stats ?? NOTHING;
  }
  /** Shells open at their widest now: a photographer waits for a couple. */
  get bloom(): number {
    return this.effects?.bloom ?? 0;
  }
  /** Who is walking to it from home. */
  get guests(): Guests | null {
    return this.effects?.guests ?? null;
  }
  /** The stadium's boards, drawn over the picture. */
  get signs(): Object3D[] {
    return this.effects ? [this.effects.match.signs] : [];
  }

  /** Does the match's scoreboard cover this spot of the picture? */
  boardOver(nx: number, ny: number, camera: Camera): boolean {
    return this.effects?.match.boardOver(nx, ny, camera) ?? false;
  }

  /** Did the closed streets change since this was last asked? */
  takeStreetsMoved(): boolean {
    return this.effects?.takeStreetsMoved() ?? false;
  }
  /** These streets (a battle's) and the fair's. */
  closedWith(others: ReadonlySet<number>): ReadonlySet<number> {
    return this.effects?.closedWith(others) ?? others;
  }

  update(f: LifeFrame): void {
    const e = this.effects ?? this.bring();
    if (!e) return;
    e.flow = this.flow;
    e.trees = this.trees;
    e.onSound = this.onSound;
    e.update(f);
  }

  /** Made as soon as its part is here, so that nothing it brings ever lands in the middle of a photo. */
  private bring(): FestivalEffects | null {
    const { here } = FESTIVALS;
    if (!here) {
      if (FestivalShow.on(this.world)) void FESTIVALS.load();
      return null;
    }
    this.effects = new here.FestivalEffects(this.world, this.calm);
    this.effects.quality = here.FESTIVAL_QUALITY[this.quality];
    this.group.add(this.effects.group);
    return this.effects;
  }

  setQuality(q: Quality): void {
    this.quality = q;
    if (this.effects) this.effects.quality = FESTIVALS.here!.FESTIVAL_QUALITY[q];
  }
}
