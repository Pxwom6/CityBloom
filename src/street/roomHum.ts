import type { AroundName } from '../audio/streetSounds';

/** What a room is, for the ear: whose kind of place, its furniture (a name for each piece), how many are in, and when. */
export interface Behind {
  kind: 'R' | 'C' | 'I' | 'civic';
  pieces: readonly string[];
  people: number;
  hour: number;
}

/** What a room sounds like: the two most telling, each 0 to 1 (`StreetSounds.ambience`). */
export function humOf(r: Behind): [AroundName, number][] {
  const n = (...what: string[]) => r.pieces.filter((p) => what.includes(p)).length;
  const somebody = r.people > 0;
  const meal = (r.hour >= 7 && r.hour < 9) || (r.hour >= 17 && r.hour < 20);
  const all: [AroundName, number][] = [];
  if (n('in_rail', 'in_platform', 'in_carriage') && r.kind === 'civic') all.push(['station', 0.7]);
  if (n('in_arcade', 'in_pinball', 'in_claw') > (r.kind === 'R' ? 2 : 0)) all.push(['arcade', 0.7]);
  if (somebody && n('in_school_desk') > 1) all.push(['school', 0.7]);
  if (somebody && r.kind !== 'R' && n('in_coffee_machine')) all.push(['kitchen', 0.6]);
  // (At home somebody cooks at meal times.)
  if (somebody && r.kind === 'R' && meal && n('in_fridge')) all.push(['kitchen', 0.45]);
  if (somebody && n('in_desk', 'in_office_chair') > 2) all.push(['office', 0.6]);
  if (n('in_fireplace')) all.push(['fire', 0.8]);
  if (r.kind !== 'R' && r.people > 2) all.push(['chatter', Math.min(0.7, r.people / 10)]);
  return all.slice(0, 2);
}
