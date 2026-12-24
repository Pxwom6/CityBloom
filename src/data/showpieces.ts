/**
 * How much of a show each of the kit's buildings makes. Most say nothing: they are everyday buildings, and an
 * ordinary street is made of them. A *character* (1) is a building with something big on it or beside it: every
 * few streets. A *showpiece* (2) is a building that is the thing itself (a toadstool, a telephone, a
 * pineapple): one to a neighbourhood, or a town is all jokes and no town.
 *
 * What a lot offers decides what this means there (`HandmadeModels.wheel`): where every design that fits is a
 * character or more, the quietest of them do as the everyday ones, each kept out of sight of its like while there
 * is another to choose.
 */
export type Show = 1 | 2;

const CHARACTERS = [
  // Homes.
  'R002-3 R003 R022 R102 R102-2 R122 R122-2 R202-2 R223-2 R223-5',
  // Shops and offices.
  'C002-2 C002-3 C003-2 C003-3 C012 C012-2 C013-3 C021 C022-2 C022-3',
  'C113-4 C122-2 C123 C123-2 C202-2 C202-3 C203 C203-2 C211-2 C212-3 C212-4 C213-5 C221-2 C222-4 C223-4',
  // Farms, works and labs.
  'I001-2 I002-3 I003 I011-2 I012-2 I013 I013-3 I013-4 I021 I022 I022-3 I023 I023-3 I023-4',
  'I102-3 I102-4 I103-4 I111-2 I111-3 I112-2 I112-4 I113-3 I113-5 I121 I122-2 I122-3 I123-2 I123-3 I123-5',
  'I202 I203-2 I203-4 I211 I212-2 I213 I213-2 I213-3 I213-4 I221 I223 I223-3 I223-4',
];

const SHOWPIECES = [
  'R011-2 R012-2 R013 R021-2 R023 R102-3 R112-2 R202-4 R203-2 R222 R223-4',
  'C001-2 C011-2 C012-3 C021-3 C022 C023-2 C102 C112 C113 C121 C122',
  'C202-4 C203-4 C212-2 C221 C222 C222-2 C223-2',
  'I002-2 I003-3 I012 I012-3 I021-2 I023-2 I112 I112-3 I113-4 I121-2 I122 I123-4',
  'I203-3 I212 I212-3 I222-2',
];

const ids = (lists: string[], show: Show) =>
  lists.flatMap((l) => l.split(' ').map((id) => [id, show] as const));

/** The show each design makes; what isn't here makes none. */
export const SHOWS: ReadonlyMap<string, Show> = new Map([...ids(CHARACTERS, 1), ...ids(SHOWPIECES, 2)]);

/** Designs with letters on them: no copy of one is mirrored left to right, or its letters would read backwards. */
export const LETTERED: ReadonlySet<string> = new Set(['R203-2']);

export const SHOW = {
  /** Of a lot's twelve looks, how many are a character’s, and how many a showpiece’s. */
  looks: { 1: 2, 2: 2 } satisfies Record<Show, number>,
  /** How far apart (m) two of one character, or of one showpiece, stand at the least. */
  sight: { 1: 80, 2: 150 } satisfies Record<Show, number>,
  /** A tower taller than this (m) is seen over the roofs from all over town: its like stand this much further off. */
  tower: { over: 40, times: 4 },
};

/** From how far (m) another of a design would be one too many. */
export const sightOf = (show: Show, tall: number): number =>
  SHOW.sight[show] * (tall > SHOW.tower.over ? SHOW.tower.times : 1);
