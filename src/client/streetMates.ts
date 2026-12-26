import type { Game } from '../game';
import type { StreetLine, VisitLine } from '../net/streetLine';
import type { Mates } from '../street/mates/mates';
import { Later } from './later';

/** Friends down in the street, and the games there: fetched once somebody has gone down in a city with others in it. */
export const MATES = new Later('mates', () => import('../late/mates'));

/**
 * The way to whoever else may be down in the street of the city that is open: nothing at all in a city played alone,
 * and in one shared with friends nothing more than this until one of them goes down (docs/plans/street-mates.md).
 */
export class StreetMates {
  /** Friends as they are shown; null until there is somebody to show or to tell. */
  here: Mates | null = null;
  line: StreetLine | null = null;
  private last = 0;

  constructor(private readonly game: Game) {}

  /** The city that is open has these people in it (null: it is played alone). */
  use(line: StreetLine | null): void {
    if (line === this.line) return;
    this.here?.dispose();
    this.here = null;
    if (this.line) {
      this.line.box.onNews = null;
      if (this.line.kind === 'visit') (this.line as VisitLine).close();
    }
    this.line = line;
    if (line) line.box.onNews = () => void this.fetch();
    // (The theme park's trains go by the time the friends share, so that all of them see one at the same place.)
    this.game.renderer.life.park.clock = line ? () => line.box.clock.now() / 1000 : null;
  }

  private fetch(): Promise<void> | void {
    const { line } = this;
    if (!line || this.here) return;
    line.box.onNews = null;
    return MATES.load().then((part) => {
      if (this.line === line && !this.here) this.here = new part.Mates(this.game, line);
      this.game.notify();
    });
  }

  /** This player goes down. */
  down(): void {
    if (this.line?.kind === 'visit') (this.line as VisitLine).open();
    void this.fetch();
  }

  /** This player is about to get on a coaster: with others in the city, what tells them of it is here first. */
  async aboard(): Promise<void> {
    if (this.line?.kind === 'visit') (this.line as VisitLine).open();
    else if (!this.line?.others().length) return;
    // (On a poor line the ride begins without it; the seat says it is taken as soon as it can.)
    await Promise.race([this.fetch(), new Promise((done) => setTimeout(done, 1500))]);
  }

  /** Each frame, after the player has moved. */
  frame(now: number): void {
    const dt = Math.min(0.1, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    this.here?.frame(dt);
  }

  /** A quick reaction of somebody's: true if it was shown over them down in the street. */
  cheered(id: number, e: number): boolean {
    return this.here?.cheered(id, e) ?? false;
  }

  /** Is this friend down in the street? */
  isDown(id: number): boolean {
    return this.here?.friends.has(id) ?? false;
  }
}
