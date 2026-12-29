import { PARK, PARK_INFO } from '../data/park';

const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
/** A ride to start with: without one there is nothing to come for. */
const RIDE = Math.min(...PARK_INFO.filter((i) => i.what === 'ride').map((i) => i.cost));
/** Money that runs out within so many months is worth a word before more of it is spent. */
const SOON = 12;
/** So many months' takings more, and the first ride can be had: nothing to wait for. */
const WAIT = 3;

/**
 * What a town ought to hear before it buys the gate: a park opens at a thousand residents, and there its price can be
 * all the town has. (Its keep is no danger: some $150 a month, where such a town makes thousands.) With the travelling
 * fair's `present` there is a ride already, and nothing to save up for. Null: nothing.
 */
export function gateRisk(
  city: { treasury: number; netMonthly: number; sandbox: boolean },
  cost: number,
  present = false,
): { words: string; bad: boolean } | null {
  if (city.sandbox) return null;
  const left = city.treasury - cost;
  const months = city.netMonthly < 0 ? Math.floor(left / -city.netMonthly) : Infinity;
  if (months < SOON) {
    const long = months < 1 ? 'less than a month' : `${months} month${months > 1 ? 's' : ''}`;
    const words = `The city loses ${money(-city.netMonthly)} a month. With ${money(left)} left, that lasts ${long}.`;
    return { words, bad: true };
  }
  if (present || left + WAIT * Math.max(0, city.netMonthly) >= RIDE) return null;
  const words = `That leaves ${money(left)}. Nobody comes to a park without a ride, and the cheapest costs ${money(RIDE)}.`;
  return { words, bad: false };
}

/** What the city says to whoever can't pay. */
export const POOR = 'Not enough money';

/** "… costs $18,040, and the city has $6,271": what there is to wait for, where it is the money that is missing. */
export const tooDear = (cost: number, treasury: number): string =>
  `costs ${money(cost)}, and the city has ${money(treasury)}`;

/** Why there can be no gate here; or not yet (`yet`), where it is the money that is missing and not the room. */
export function gateNo(
  reason: string,
  treasury: number,
  cost: number = PARK.cost,
): { yet: boolean; why: string } {
  return reason === POOR
    ? { yet: true, why: `The gate and a field cost ${money(cost)}, and the city has ${money(treasury)}` }
    : { yet: false, why: reason };
}
