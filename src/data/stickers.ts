/**
 * The sticker book (City Life, feature 5): its pages, its stickers and how each is won, and the looks
 * stickers unlock for the player's own screen. The book is the player's, not a city's: what is won is
 * kept in the browser (`src/client/stickers.ts`).
 *
 * How a sticker is won is one of three kinds, named by `check.by`:
 * - `achievement`: one of the 14 the sim has always awarded (`achievements.ts`, `progress.ts`). Their ids
 *   and their meaning are kept, and so is their place in each city's save.
 * - `city`: a figure the sim can count from the state it has, asked for by the `stickers` query
 *   (`src/sim/systems/stickerFacts.ts`). It is only read, never saved: a new sticker of this kind must not
 *   become an achievement, or every city that has earned it would play on from a different state.
 * - `page`: something the page counts for itself (photos taken, lessons done), kept with the book.
 */
import { ACHIEVEMENTS } from './achievements';

export type StickerPageId =
  | 'building'
  | 'people'
  | 'money'
  | 'green'
  | 'travel'
  | 'weather'
  | 'disasters'
  | 'trade'
  | 'war'
  | 'friends'
  | 'making'
  | 'silly';

export const STICKER_PAGES: readonly { id: StickerPageId; name: string }[] = [
  { id: 'building', name: 'Building' },
  { id: 'people', name: 'People' },
  { id: 'money', name: 'Money' },
  { id: 'green', name: 'Green' },
  { id: 'travel', name: 'Getting about' },
  { id: 'weather', name: 'Weather' },
  { id: 'disasters', name: 'Disasters' },
  { id: 'trade', name: 'Trade' },
  { id: 'war', name: 'War' },
  { id: 'friends', name: 'Friends' },
  { id: 'making', name: 'Making' },
  { id: 'silly', name: 'Silly' },
];

/** Figures the sim counts for stickers (the `stickers` query answers with every one of them). */
export type StickerFact = 'parks' | 'visitors' | 'stops';
export const STICKER_FACTS: readonly StickerFact[] = ['parks', 'visitors', 'stops'];

/** Things the page counts for itself. */
export type PageCount = 'photos' | 'lessons';

export type StickerCheck =
  | { by: 'achievement'; id: string }
  | { by: 'city'; fact: StickerFact; goal: number }
  | { by: 'page'; count: PageCount; goal: number };

export interface StickerDef {
  id: string;
  page: StickerPageId;
  name: string;
  /** How it is won, in a few words (shown under its silver outline). */
  blurb: string;
  check: StickerCheck;
}

/** The page each of the 14 goes on. */
const OLD_PAGES: Record<string, StickerPageId> = {
  firstStreet: 'building',
  village: 'people',
  lightsOn: 'building',
  debtFree: 'money',
  safeStreets: 'people',
  greenGrid: 'green',
  scholars: 'people',
  comeback: 'disasters',
  touristTrap: 'trade',
  skyline: 'building',
  nestEgg: 'money',
  metropolis: 'people',
  underTheDome: 'war',
  firstBomb: 'war',
};

export const STICKERS: readonly StickerDef[] = [
  ...ACHIEVEMENTS.map((a): StickerDef => ({
    id: a.id,
    page: OLD_PAGES[a.id] ?? 'building',
    name: a.name,
    blurb: a.blurb,
    check: { by: 'achievement', id: a.id },
  })),
  {
    id: 'greenThumb',
    page: 'green',
    name: 'Green thumb',
    blurb: 'Ten parks and plazas in one city.',
    check: { by: 'city', fact: 'parks', goal: 10 },
  },
  {
    id: 'sayCheese',
    page: 'making',
    name: 'Say cheese',
    blurb: 'Save a photo from photo mode.',
    check: { by: 'page', count: 'photos', goal: 1 },
  },
];

/** What a look changes on the player's own screen. */
export type LookKind = 'lamp' | 'bench' | 'car' | 'bus' | 'roof' | 'flag';

/**
 * A look a sticker unlocks. Only drawn: the sim never hears of it, and in a shared room nothing but its id
 * is ever sent (an id no page knows is drawn as the game's own).
 */
export interface LookDef {
  id: string;
  kind: LookKind;
  name: string;
  /** The sticker that unlocks it. */
  sticker: string;
}

export const LOOKS: readonly LookDef[] = [
  { id: 'lamp-lantern', kind: 'lamp', name: 'Lantern lamps', sticker: 'lightsOn' },
  { id: 'bench-green', kind: 'bench', name: 'Park green benches', sticker: 'greenThumb' },
];
