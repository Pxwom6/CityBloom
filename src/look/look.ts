import {
  BACKS,
  COMES_IN,
  DYES,
  FACES,
  HAIR_DYES,
  HAIRS,
  HATS,
  LEGS,
  SHOES,
  SKINS,
  SUITS,
  TOPS,
} from './wardrobe';

/**
 * What somebody looks like: a short list of small numbers, each a place in one of the wardrobe's lists. It lives on the
 * player's device and goes to friends as that list and nothing else. Whatever comes from outside goes through
 * `readLook`: what makes no sense there is the plain person's, so nothing a page sends can be more than a silly hat.
 */
export const SLOTS = [
  'skin',
  'hair',
  'hairDye',
  'face',
  'hat',
  'hatDye',
  'top',
  'topDye',
  'trim',
  'legs',
  'legsDye',
  'shoes',
  'shoeDye',
  'back',
  'backDye',
  'suit',
  'suitDye',
] as const;
export type Slot = (typeof SLOTS)[number];
export type Look = Readonly<Record<Slot, number>>;

/** How many there are to choose from. */
export const SIZES: Readonly<Record<Slot, number>> = {
  skin: SKINS.length,
  hair: HAIRS.length,
  hairDye: HAIR_DYES.length,
  face: FACES.length,
  hat: HATS.length,
  hatDye: DYES.length,
  top: TOPS.length,
  topDye: DYES.length,
  trim: DYES.length,
  legs: LEGS.length,
  legsDye: DYES.length,
  shoes: SHOES.length,
  shoeDye: DYES.length,
  back: BACKS.length,
  backDye: DYES.length,
  suit: SUITS.length,
  suitDye: DYES.length,
};

const dye = (c: (typeof DYES)[number]): number => DYES.indexOf(c);

/** Who everybody is until they choose: a red cap, a shirt in their own colour, blue trousers, a yellow backpack. */
export const PLAIN: Look = {
  skin: SKINS.indexOf('#e2b08a'),
  hair: 1,
  hairDye: HAIR_DYES.indexOf('#5b3a24'),
  face: 0,
  hat: 1,
  hatDye: dye('#d8433b'),
  top: 0,
  topDye: 0,
  trim: dye('#f4f4f0'),
  legs: 0,
  legsDye: dye('#3d5a8a'),
  shoes: 0,
  shoeDye: 0,
  back: 1,
  backDye: 0,
  suit: 0,
  suitDye: 0,
};

/** The list as it is kept and sent. */
export const listOf = (look: Look): number[] => SLOTS.map((s) => look[s]);

/** A list from outside, as a look: anything in it that isn't in the wardrobe is the plain person's. */
export function readLook(v: unknown): Look {
  if (!Array.isArray(v) || v.length > 64) return PLAIN;
  const out: Record<Slot, number> = { ...PLAIN };
  SLOTS.forEach((s, i) => {
    const n: unknown = v[i];
    if (typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < SIZES[s]) out[s] = n;
  });
  return out;
}

export const sameLook = (a: Look, b: Look): boolean => a === b || SLOTS.every((s) => a[s] === b[s]);
export const isPlain = (look: Look): boolean => sameLook(look, PLAIN);

/** Has it a colour of its own? */
export const comesDyed = (thing: string): boolean => Object.hasOwn(COMES_IN, thing);

/** What one of its things is dyed: the colour chosen, else what it comes in, else the player's own. */
export function dyeOf(n: number, thing: string, mine: string): string {
  const c = DYES[n] ?? 'own';
  if (c !== 'own') return c;
  return comesDyed(thing) ? COMES_IN[thing as keyof typeof COMES_IN]! : mine;
}

/** Under a costume none of these is seen: choosing one takes it off. */
export const UNDER: ReadonlySet<Slot> = new Set<Slot>([
  'top',
  'topDye',
  'trim',
  'legs',
  'legsDye',
  'shoes',
  'shoeDye',
]);
/** Things that come in a colour of their own go back to it when they are put on. */
const OWN_DYE: Partial<Record<Slot, { dye: Slot; of: readonly (readonly [string, string])[] }>> = {
  hat: { dye: 'hatDye', of: HATS },
  top: { dye: 'topDye', of: TOPS },
  shoes: { dye: 'shoeDye', of: SHOES },
  back: { dye: 'backDye', of: BACKS },
  suit: { dye: 'suitDye', of: SUITS },
};

/** The hair's colour until they choose one, by their skin: brown, or black where brown would hardly be seen. */
const usualHair = (skin: number): number => (skin >= 6 && skin <= 11 ? 0 : PLAIN.hairDye);

/** The look with `n` in its slot `s`, and what goes with that. `before`: what a costume took off them. */
export function put(look: Look, s: Slot, n: number, before: Look | null = null): Look {
  const next: Record<Slot, number> = { ...look, [s]: n };
  if (UNDER.has(s)) next.suit = 0;
  if (s === 'skin' && look.hairDye === usualHair(look.skin)) next.hairDye = usualHair(n);
  // (One that has a colour of its own comes in it: the duck is yellow until they say otherwise.)
  const own = OWN_DYE[s];
  if (own && look[s] !== n && comesDyed(own.of[n]![0])) next[own.dye] = 0;
  if (s === 'suit' && n && !look.suit) next.hat = next.back = 0;
  if (s === 'suit' && !n && before)
    Object.assign(next, {
      hat: before.hat,
      hatDye: before.hatDye,
      back: before.back,
      backDye: before.backDye,
    });
  return next;
}

/** The colour one remembers them by: their hat, or their costume. The car that drops out of the sky for them is this. */
export function accentOf(look: Look, mine: string): string {
  const suit = SUITS[look.suit]![0];
  if (suit !== 'none') return dyeOf(look.suitDye, suit, mine);
  const hat = HATS[look.hat]![0];
  return hat === 'none' ? dyeOf(look.topDye, TOPS[look.top]![0], mine) : dyeOf(look.hatDye, hat, mine);
}

/** Somebody else altogether. `roll` gives 0 to 1; skin and what grows on it mostly stay theirs. */
export function surprise(from: Look, roll: () => number = Math.random): Look {
  const any = (s: Slot, first = 0) => first + Math.floor(roll() * (SIZES[s] - first));
  /** A colour, or (often) as the thing comes. */
  const colour = (s: Slot) => (roll() < 0.45 ? 0 : any(s, 1));
  const suit = roll() < 0.28 ? any('suit', 1) : 0;
  const hat = roll() < (suit ? 0.4 : 0.85) ? any('hat', 1) : 0;
  const hair = roll() < 0.5 ? from.hair : any('hair');
  return {
    skin: from.skin,
    hair,
    hairDye: hair === from.hair && roll() < 0.6 ? from.hairDye : any('hairDye'),
    face: roll() < 0.45 ? 0 : any('face', 1),
    hat,
    hatDye: colour('hatDye'),
    top: any('top'),
    topDye: colour('topDye'),
    trim: any('trim', 1),
    legs: any('legs'),
    legsDye: any('legsDye', 1),
    shoes: any('shoes'),
    shoeDye: colour('shoeDye'),
    back: roll() < (suit ? 0.25 : 0.7) ? any('back', 1) : 0,
    backDye: colour('backDye'),
    suit,
    suitDye: suit && roll() < 0.35 ? any('suitDye', 1) : 0,
  };
}

// ---- the player's own, on this device

const KEY = 'citybloom.look';
let mine: Look | null = null;

/** What the player looks like. The same object until they change it. */
export function myLook(): Look {
  if (mine) return mine;
  try {
    mine = readLook(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    mine = PLAIN;
  }
  return mine;
}

/** Changed: kept at once. (In a private window it lasts as long as the page.) */
export function keepLook(look: Look): void {
  mine = readLook(listOf(look));
  try {
    localStorage.setItem(KEY, JSON.stringify(listOf(mine)));
  } catch {
    /* nowhere to keep it */
  }
}

/** Read it from the device again (another tab changed it, or a test did). */
export function forgetLook(): void {
  mine = null;
}
