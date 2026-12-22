/**
 * Residents' names, faces and diaries (City Life, feature 1): only the words and the choices. Who lives
 * where is worked out on the page by `src/client/people.ts`; the sim knows nothing of any of it.
 *
 * Names are ordinary ones from many places, first and family names drawn apart, so any pairing can come
 * up. A pairing that is a famous person's goes in `AVOID` and is never made. Append to the lists, never
 * reorder them: a resident's name is a place in a list, and a player's friend must not wake up renamed.
 */

export const FIRST_NAMES: readonly string[] = [
  'Aisha',
  'Alba',
  'Amara',
  'Anders',
  'Anneke',
  'Arjun',
  'Beatriz',
  'Bram',
  'Callum',
  'Chidi',
  'Clara',
  'Daan',
  'Dilnoza',
  'Edith',
  'Emeka',
  'Esra',
  'Farid',
  'Fiona',
  'Gareth',
  'Hana',
  'Hyun-woo',
  'Ines',
  'Ivo',
  'Jarrah',
  'Joao',
  'Kaia',
  'Kofi',
  'Lerato',
  'Linh',
  'Mateo',
  'Meera',
  'Mei',
  'Nadia',
  'Niamh',
  'Noor',
  'Olek',
  'Paloma',
  'Petra',
  'Rafiq',
  'Rosa',
  'Sanna',
  'Sione',
  'Tamsin',
  'Tomasz',
  'Uma',
  'Wanjiru',
  'Yuki',
  'Zeynep',
];

export const FAMILY_NAMES: readonly string[] = [
  'Abara',
  'Achterberg',
  'Aydin',
  'Bakare',
  'Bellweather',
  'Bergstrom',
  'Castellano',
  'Chaudhry',
  'Cho',
  'Dlamini',
  'Doyle',
  'Eklund',
  'Fairweather',
  'Farrow',
  'Fernandes',
  'Gunawan',
  'Haddad',
  'Hargreave',
  'Ibarra',
  'Ito',
  'Jankowski',
  'Karimov',
  'Kaur',
  'Kiplagat',
  'Lindqvist',
  'Mahlangu',
  'Marchetti',
  'Moana',
  'Nakamura',
  'Nguyen',
  'Novak',
  'Oduya',
  'Okonjo',
  'Pillai',
  'Pinheiro',
  'Quispe',
  'Rahman',
  'Rautio',
  'Sandoval',
  'Siddiqui',
  'Tamihana',
  'Thistlewood',
  'Tran',
  'Underhill',
  'Vandermeer',
  'Whitlock',
  'Yildiz',
  'Zielinski',
];

/** "First Family" pairs never made, because somebody famous has that name. */
export const AVOID: ReadonlySet<string> = new Set([
  'Anders Eklund',
  'Noor Siddiqui',
  'Tomasz Zielinski',
  'Yuki Ito',
]);

/** What a face is drawn from (`Face` holds a place in each list). Toy colours, as the walkers wear. */
export const FACE = {
  skin: ['#f6d7bd', '#e8b98f', '#c98d5f', '#9b6440', '#6e452c', '#4b2f20'],
  hair: ['#2b2320', '#5a3a24', '#8a5a2b', '#c98a3a', '#e2c27a', '#b9b9bd', '#a5402c'],
  /** Shapes, drawn in `src/ui/People.tsx`. */
  cut: ['short', 'long', 'bun', 'curls', 'bald', 'plaits'] as const,
  hat: ['none', 'none', 'none', 'none', 'cap', 'beanie', 'sunhat'] as const,
};

/** What can go in a followed person's diary. */
export type DiaryKind =
  | 'met'
  | 'movedIn'
  | 'birthday'
  | 'school'
  | 'job'
  | 'laidOff'
  | 'retired'
  | 'powerCut'
  | 'fire'
  | 'festival'
  | 'movedAway';

/**
 * The words for each kind, `{name}` and the like filled in from the entry's facts. Several to a kind, so a
 * long life doesn't repeat itself; which one an entry has is part of the entry.
 */
export const DIARY: Partial<Record<DiaryKind, readonly string[]>> = {
  met: ['You were introduced to {name} on {street}.', 'You and {name} got talking on {street}.'],
  movedAway: ['{name} has moved away from {street}. The neighbours waved until the van was out of sight.'],
};

/** People that can be followed at once, and entries kept for each (the oldest go first). */
export const FOLLOW = { most: 6, entries: 60 };
