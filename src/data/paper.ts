/**
 * The town newspaper's words (City Life, feature 2). `src/client/paper.ts` ranks a month's events and
 * fills these in. Dry and funny, never cruel: nobody is hurt in any story, a war's included (the war's
 * own rule), and nobody is mocked for where they live or how much they have.
 *
 * A template names every fact it uses in `needs`, and uses no other: `{fact}` in the words. A template
 * whose facts aren't all there is passed over, never printed with a hole in it (`fillTemplate`).
 */

/** What a story is about. The later kinds come from City Life's other features, at the join-up. */
export type StoryKind =
  | 'quiet'
  | 'milestone'
  | 'disaster'
  | 'project'
  | 'election'
  | 'season'
  | 'war'
  | 'atom'
  | 'money'
  | 'complaint'
  | 'person'
  | 'festival'
  | 'match'
  | 'ferry'
  | 'beach'
  | 'sticker';

export type Facts = Readonly<Record<string, string | number>>;

export interface StoryTemplate {
  id: string;
  kind: StoryKind;
  headline: string;
  body: string;
  needs: readonly string[];
}

export const STORIES: readonly StoryTemplate[] = [
  {
    id: 'quiet-1',
    kind: 'quiet',
    headline: 'Nothing happens in {town}',
    body: 'Residents of {town} report a month without incident. A committee has been formed to look into it.',
    needs: ['town'],
  },
  {
    id: 'milestone-1',
    kind: 'milestone',
    headline: '{town} is now a {rank}',
    body: 'With {residents} residents, {town} may call itself a {rank}. The sign at the highway has been repainted, and the painter says there is room for more.',
    needs: ['town', 'rank', 'residents'],
  },
];

/** The paper's name by the city's size: `{town}` in it, and how the page is set. */
export const MASTHEADS: readonly { population: number; name: string; style: 'newsletter' | 'broadsheet' }[] =
  [
    { population: 0, name: 'The {town} Newsletter', style: 'newsletter' },
    { population: 5_000, name: 'The {town} Courier', style: 'broadsheet' },
  ];

/** Issues kept on the device for each city, and small stories to a front page. */
export const PAPER = { issues: 24, stories: 3 };

/** The words with their facts in, or null when one is missing. */
export function fillTemplate(t: StoryTemplate, facts: Facts): { headline: string; body: string } | null {
  if (t.needs.some((k) => facts[k] === undefined || facts[k] === '')) return null;
  const put = (s: string) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(facts[k] ?? ''));
  return { headline: put(t.headline), body: put(t.body) };
}
