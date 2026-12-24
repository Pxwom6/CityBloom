import type { FestivalId } from './festivals';

/**
 * Dressing up (docs/plans/dress-up.md): small things put up on homes, shops, offices and works for a season or a
 * festival, over whatever paint they wear (src/data/paints.ts). Here is what the sim, a save and the menus know of a
 * set; what it looks like, and where it goes, is `src/render/dress`. It changes how a city looks and nothing else.
 *
 * An id is written in saves, so it is never used again for another set. A page that doesn't know one leaves that
 * place undressed.
 */
export const DRESSES = [
  { id: 'winter', name: 'Winter lights', words: 'Strings of bulbs, wreaths and a snowman' },
  { id: 'spooky', name: 'Spooky', words: 'Pumpkins, paper bats and friendly ghosts' },
  { id: 'blossom', name: 'Spring blossom', words: 'Garlands, and window boxes in flower' },
  { id: 'fete', name: 'Summer fête', words: 'Bunting, parasols and paddling pools' },
  { id: 'lanterns', name: 'Harvest lanterns', words: 'Paper lanterns, hay and pumpkins' },
] as const;

export type DressId = (typeof DRESSES)[number]['id'];
/** What a place may be told to wear: a set, or whichever suits the time of year. */
export type DressChoice = DressId | 'season';

const IDS: ReadonlySet<unknown> = new Set(DRESSES.map((d) => d.id));
/** Is it a set this version knows? */
export const isDress = (id: unknown): id is DressId => IDS.has(id);
export const isDressChoice = (id: unknown): id is DressChoice => id === 'season' || IDS.has(id);

/** The set of each calendar month (0 = January): December to February are winter, and so on round. */
const MONTHS: readonly DressId[] = [
  'winter',
  'winter',
  'blossom',
  'blossom',
  'blossom',
  'fete',
  'fete',
  'fete',
  'lanterns',
  'spooky',
  'lanterns',
  'winter',
];
/** What goes up for a festival, whatever the month. (The New Year and Town Day are seen in as the season is.) */
const FOR: Partial<Record<FestivalId, DressId>> = {
  blossom: 'blossom',
  midsummer: 'fete',
  harvest: 'lanterns',
  lights: 'winter',
};

/**
 * What a place that dresses by the season wears in a calendar month (0 = January), and while a festival is held:
 * October is pumpkins and ghosts, but the harvest market has its lanterns until it closes.
 */
export const seasonDress = (month: number, festival?: FestivalId): DressId =>
  (festival && FOR[festival]) ?? MONTHS[((month % 12) + 12) % 12]!;

/** What a choice is called; nothing: 'Nothing up'. */
export const dressName = (c: string | null | undefined): string =>
  c === 'season' ? 'By the season' : (DRESSES.find((d) => d.id === c)?.name ?? 'Nothing up');
