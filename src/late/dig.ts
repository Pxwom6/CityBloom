/** Something under the hill: how it is drawn (`DigShow`), its card, and what is said of it (`DigClient`). */
import '../ui/styles/dig.css';
import { DONE_WORDS, OPEN_WORDS } from '../data/digWords';
import { FIND_IDS } from '../data/dig';

export { DigEffects } from '../render/dig/show';
export { DigCard } from '../ui/Dig';

/** The first anybody hears of it. (A place in the country has no address.) */
export const clonk = (street: string): string =>
  `Clonk! Somebody’s spade has hit something${street ? ` near ${street}` : ''}. It isn’t a pipe.`;

/** Somebody has built where the flag stood. */
export const further = (street: string): string =>
  `It goes on further than we thought: the flag stands${street ? ` near ${street}` : ' somewhere else'} now.`;

/** What has come out of the ground, in a sentence. */
export function told(kind: string, info: Record<string, unknown>): string | null {
  const find = FIND_IDS.find((f) => f === info.find);
  if (!find) return null;
  return kind === 'digOpen' ? OPEN_WORDS[find] : (DONE_WORDS[find][Number(info.state) - 1] ?? null);
}
