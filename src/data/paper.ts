/**
 * The town newspaper's shape (City Life, feature 2): what a story can be about, how its words are filled in,
 * what the paper is called and how much of it is kept. The words themselves are `paperStories.ts` (the
 * stories) and `paperSmalls.ts` (letters, small ads, corrections, the weather box). `src/client/paper.ts`
 * ranks a month's news and fills them in.
 *
 * Dry and funny, never cruel: nobody is hurt in any story, a war's included (the war's own rule), and nobody
 * is mocked for where they live or how much they have. What a story says happened did happen, and every
 * number in it is the city's own; only the garnish (a biscuit, a pigeon) is the editor's.
 *
 * A template names every fact it uses in `needs`, and uses no other: `{fact}` in the words. A template
 * whose facts aren't all there is passed over, never printed with a hole in it (`fillTemplate`).
 */

/** What a story is about. The later kinds come from City Life's other features, at the join-up. */
export type StoryKind =
  | 'quiet'
  | 'first'
  | 'paper'
  | 'milestone'
  | 'anniversary'
  | 'disaster'
  | 'project'
  | 'works'
  | 'launch'
  | 'opening'
  | 'openings'
  | 'moved'
  | 'closing'
  | 'cleared'
  | 'election'
  | 'season'
  | 'weather'
  | 'homes'
  | 'fire'
  | 'crime'
  | 'empty'
  | 'roads'
  | 'traffic'
  | 'buses'
  | 'jobs'
  | 'visitors'
  | 'mood'
  | 'war'
  | 'atom'
  | 'money'
  | 'policy'
  | 'deal'
  | 'neighbour'
  | 'complaint'
  | 'person'
  | 'festival'
  | 'match'
  | 'ferry'
  | 'beach'
  | 'sticker'
  | 'dig';

export type Facts = Readonly<Record<string, string | number>>;

export interface StoryTemplate {
  id: string;
  kind: StoryKind;
  headline: string;
  body: string;
  needs: readonly string[];
  /** Only for news that carries all of these tags (`!tag`: only without it). */
  when?: readonly string[];
  /** The story it carries on (its id): told only since that one was, and before anything that would do as well. */
  follows?: string;
}

/** The paper's name by the city's size: `{town}` in it, how the page is set, and what it calls itself. */
export const MASTHEADS: readonly {
  population: number;
  name: string;
  /** In a sentence: "the Courier". */
  short: string;
  style: 'newsletter' | 'broadsheet';
  motto: string;
  price: string;
}[] = [
  {
    population: 0,
    name: 'The {town} Newsletter',
    short: 'Newsletter',
    style: 'newsletter',
    motto: 'One page, both sides if dry',
    price: 'Free, or a biscuit',
  },
  {
    population: 5_000,
    name: 'The {town} Courier',
    short: 'Courier',
    style: 'broadsheet',
    motto: 'First with last month’s news',
    price: 'Price: one coin',
  },
];

export const PAPER = {
  /** Issues kept on the device for each city. */
  issues: 24,
  /** Small stories to a front page, beside the one that leads. */
  stories: 3,
  /** Letters and small ads to a page. */
  letters: 2,
  ads: 3,
  /** A template leads at most once in this many issues, and isn't used again in as many. */
  rest: 12,
  /** News this heavy puts the small notice on screen; anything less waits on the newsstand. */
  notice: 40,
  /** News lighter than this never leads: a quiet month does. */
  lead: 15,
  /** The picture as kept (JPEG): its shape, and the most it may weigh. */
  picture: { width: 800, height: 480, bytes: 70_000 },
  /** Every city's papers together on this device; past it, the city printed least lately goes. */
  totalBytes: 40_000_000,
} as const;

const HOLE = /\{(\w+)\}/g;

/** The facts a text has gaps for, each once. */
export function gapsIn(text: string): string[] {
  return [...new Set([...text.matchAll(HOLE)].map((m) => m[1]!))];
}

/** A text with its facts in, or null when one is missing. */
export function fillText(text: string, facts: Facts): string | null {
  if (gapsIn(text).some((k) => facts[k] === undefined || facts[k] === '')) return null;
  return text.replace(HOLE, (_, k: string) => String(facts[k]));
}

/** The words with their facts in, or null when one is missing. */
export function fillTemplate(t: StoryTemplate, facts: Facts): { headline: string; body: string } | null {
  if (t.needs.some((k) => facts[k] === undefined || facts[k] === '')) return null;
  const headline = fillText(t.headline, facts);
  const body = fillText(t.body, facts);
  return headline === null || body === null ? null : { headline, body };
}

/** Whether news carrying `tags` may be told in words that ask for `when`. */
export function fits(when: readonly string[] | undefined, tags: ReadonlySet<string>): boolean {
  return (when ?? []).every((w) => (w.startsWith('!') ? !tags.has(w.slice(1)) : tags.has(w)));
}
