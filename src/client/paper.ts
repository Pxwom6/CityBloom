/**
 * The town newspaper (City Life, feature 2; docs/plans/city-life-parts.md): at each month's close the page
 * ranks what happened and writes an issue from the templates in `src/data/paper.ts`. The last
 * `PAPER.issues` of each city stay on this device, under the city's own name for itself (`SaveMeta.city`),
 * so nothing of the paper is in the save, and nothing of it is sent to anyone.
 *
 * What is here now: the shape of an issue and how a month's news becomes one. Gathering the news, the
 * picture, the store and the newsstand are feature 2's to write.
 */
import type { Game } from '../game';
import { lifeReady } from '../data/cityLife';
import { MASTHEADS, PAPER, STORIES, fillTemplate, type Facts, type StoryKind } from '../data/paper';
import type { LifePart } from './cityLife';

/** Something that happened, for the paper to weigh up. */
export interface NewsItem {
  kind: StoryKind;
  /** The heavier leads (a disaster 100, a milestone 60, a quiet month 1). */
  weight: number;
  facts: Facts;
  /** Where, for the picture and for flying the camera there. */
  at?: { x: number; z: number };
}

export interface Story {
  kind: StoryKind;
  /** The template it was written from. */
  template: string;
  headline: string;
  body: string;
  at?: { x: number; z: number };
}

export interface Issue {
  /** 1 for the city's first. */
  no: number;
  /** The month it reports (months since the city was founded), and the tick it came out. */
  month: number;
  tick: number;
  name: string;
  style: 'newsletter' | 'broadsheet';
  lead: Story;
  stories: Story[];
}

/** The month's news, heaviest first; items of one weight stay in the order they happened. */
export function rankNews(news: readonly NewsItem[]): NewsItem[] {
  return news
    .map((item, k) => ({ item, k }))
    .sort((a, b) => b.item.weight - a.item.weight || a.k - b.k)
    .map(({ item }) => item);
}

/** A story from an item, told in one of its kind's templates (`turn` picks which); null if none fits. */
export function writeStory(item: NewsItem, turn: number): Story | null {
  const kin = STORIES.filter((t) => t.kind === item.kind);
  for (let k = 0; k < kin.length; k++) {
    const t = kin[(turn + k) % kin.length]!;
    const words = fillTemplate(t, item.facts);
    if (words)
      return { kind: item.kind, template: t.id, ...words, ...(item.at ? { at: { ...item.at } } : {}) };
  }
  return null;
}

/** The paper's name in a town of this size, and how its page is set. */
export function masthead(town: string, population: number): { name: string; style: Issue['style'] } {
  const m = [...MASTHEADS].reverse().find((x) => population >= x.population) ?? MASTHEADS[0]!;
  return { name: m.name.replace('{town}', town), style: m.style };
}

/** An issue from a month's news, or null when there is nothing it has words for. */
export function writeIssue(
  about: { town: string; population: number; no: number; month: number; tick: number },
  news: readonly NewsItem[],
): Issue | null {
  const stories: Story[] = [];
  for (const item of rankNews(news)) {
    if (stories.length > PAPER.stories) break;
    const s = writeStory(item, about.no);
    if (s) stories.push(s);
  }
  const [lead, ...rest] = stories;
  if (!lead) return null;
  return {
    no: about.no,
    month: about.month,
    tick: about.tick,
    ...masthead(about.town, about.population),
    lead,
    stories: rest,
  };
}

/** What the test API's `getPaper` tells. */
export interface PaperReport {
  ready: boolean;
  open: boolean;
  issues: Issue[];
}

/** The newspaper of the city on this page: `game.life.paper`. */
export class Paper implements LifePart {
  /** The issues kept, newest first. */
  issues: Issue[] = [];

  constructor(private readonly game: Game) {}

  begin(): void {
    this.issues = [];
  }

  report(): PaperReport {
    return {
      ready: lifeReady('paper'),
      open: this.game.panel === 'paper',
      issues: structuredClone(this.issues),
    };
  }
}
