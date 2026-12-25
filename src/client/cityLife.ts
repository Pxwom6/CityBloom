/**
 * City Life on the page (docs/plans/city-life.md): the residents, the newspaper and the sticker book of the
 * city on this page, in one place (`game.life`), so the game itself has one line for them all. A part whose
 * feature isn't ready (`CITY_LIFE`) is made but never called, so nothing of it runs or is kept.
 *
 * Festivals and life on the water have no part here: they are the sim's, drawn from the frame's stats.
 */
import type { Game } from '../game';
import type { SaveMeta } from '../sim/save';
import type { FrameDiff } from '../sim/protocol';
import { lifeReady } from '../data/cityLife';
import { dateOf } from '../sim/time';
import type { People } from './people';
import type { Paper } from './paper';
import type { StickerBook } from './stickers';
import { reportProblem } from './reports';

/** The part of a save's head that is City Life's. */
export type LifeMeta = Pick<SaveMeta, 'life'>;

/** What a part may be told. All but the city's opening are optional. */
export interface LifePart {
  /** The player's city has opened, from a save (its meta) or founded (null); `practice`: Learn's town for it. */
  begin(meta: SaveMeta | null, practice?: boolean): void;
  /** A frame of the player's city arrived, about 20 a second: keep it light. */
  frame?(diff: FrameDiff): void;
  /** Month `k` (months since the city was founded) has closed. */
  month?(k: number): void;
  /** The city is being saved: put what goes beside it in the save's head. */
  save?(meta: LifeMeta): void;
}

/** What the three are made of: they come with a city's page (`src/late/town.ts`), and the menu has none. */
export interface LifeKinds {
  People: typeof People;
  Paper: typeof Paper;
  StickerBook: typeof StickerBook;
}

export class CityLife {
  people!: People;
  paper!: Paper;
  stickers!: StickerBook;
  private monthNow = -1;
  /** A lesson's town: its people and its paper are there to try, and nothing is kept or won. */
  private practice = false;

  constructor(private readonly game: Game) {}

  /** A city's page: before its first frame. */
  bring({ People, Paper, StickerBook }: LifeKinds): void {
    this.people = new People(this.game);
    this.paper = new Paper(this.game);
    this.stickers = new StickerBook(this.game);
  }

  /**
   * Is there a city of the player's to live in on this page? In a visit, a quick match or a run watched the
   * panels have no way in: they would say that the first issue is at the printer's, and never have one.
   */
  get running(): boolean {
    return this.monthNow >= 0;
  }

  private parts(): LifePart[] {
    const out: LifePart[] = [];
    if (lifeReady('people')) out.push(this.people);
    if (lifeReady('paper')) out.push(this.paper);
    if (lifeReady('stickers') && !this.practice) out.push(this.stickers);
    return out;
  }

  /**
   * The city on this page is the player's to live in (not the menu's town, a visit, a lesson but City Life's own
   * (`practice`), or a replay).
   */
  begin(meta: SaveMeta | null, practice = false): void {
    this.practice = practice;
    this.monthNow = dateOf(this.game.world.stats.tick).totalMonths;
    for (const p of this.parts()) p.begin(meta, practice);
  }

  frame(diff: FrameDiff): void {
    if (this.monthNow < 0) return;
    const parts = this.parts();
    if (!parts.length) return;
    for (const p of parts) p.frame?.(diff);
    const k = dateOf(diff.tick).totalMonths;
    // (Nor twice: a room can send a page an older snapshot, and its clock goes back a month or two. The paper
    // would have printed an old month again, empty, over the real issues.)
    if (k <= this.monthNow) return;
    // (A jump of several months, in a fast-forward or a slow page, closes only the last of them.)
    this.monthNow = k;
    for (const p of parts) p.month?.(k - 1);
  }

  /** (A fault in one of them is no reason for the city not to be saved.) */
  save(meta: LifeMeta): void {
    if (this.monthNow < 0) return;
    for (const p of this.parts())
      try {
        p.save?.(meta);
      } catch (e) {
        reportProblem('save', e, { message: 'City Life left out of a save' });
      }
  }
}
