/**
 * City Life's news from the sim in words (docs/plans/city-life.md): festivals, match days and the water.
 * Pure, and in one place, so the two features that announce things don't write in the same lines of the
 * game. Each says what facts its event carries (`SimEvent.info`).
 */
import { FESTIVAL, type FestivalId } from '../data/festivals';

export interface LifeNotice {
  /** What `Game.notice` folds repeats by. */
  key: string;
  text: string;
  tone: 'info' | 'ok' | 'bad';
  /** Also shown on screen, not only in the log. */
  toast: boolean;
  /** Where it happened, when that is no building of the event's (`id`). */
  at?: { x: number; z: number };
}

type Info = Record<string, number | string>;
const count = (v: number | string | undefined): string => Math.round(Number(v) || 0).toLocaleString('en-US');
const festival = (i: Info): string => FESTIVAL.get(i.festival as FestivalId)?.name ?? 'The festival';

const spot = (i: Info): { x: number; z: number } => ({ x: Number(i.x) || 0, z: Number(i.z) || 0 });

const NOTICES: Record<string, (i: Info) => Omit<LifeNotice, 'key'>> = {
  /** `festival`, `size`. The event's id is the park's. */
  festival: (i) => ({ text: `${festival(i)} has begun.`, tone: 'ok', toast: true }),
  /** `festival`, `visitors`, `cost`. */
  festivalOver: (i) => ({
    text: `${festival(i)} is over: ${count(i.visitors)} visitors came.`,
    tone: 'info',
    toast: false,
  }),
  /** `festival`, `why`: no money for it, or nowhere to hold it, said as the end of the sentence. */
  festivalOff: (i) => ({ text: `${festival(i)} was called off: ${i.why}.`, tone: 'bad', toast: true }),
  /** `them`, `home`, `away`, and `cup` (the round) in the cup. The event's id is the stadium's. */
  matchResult: (i) => {
    const home = Number(i.home) || 0;
    const away = Number(i.away) || 0;
    const how = home > away ? 'beat' : home < away ? 'lost to' : 'drew with';
    return {
      text: `Full time: the city ${how} ${i.them}, ${home}–${away}.`,
      tone: home > away ? 'ok' : 'info',
      toast: false,
    };
  },
  /** `title`: `league` or `cup`. */
  titleWon: (i) => ({ text: `The city’s team has won the ${i.title}!`, tone: 'ok', toast: true }),
  /** The event's id is the line's first pier. */
  ferryStarted: () => ({ text: 'The first ferry has sailed.', tone: 'ok', toast: true }),
  /** `x`, `z`: the sand it is worst at. */
  beachDirty: (i) => ({
    text: 'Dirty water has emptied the beach. Move sewage outflows and heavy industry away from the shore.',
    tone: 'bad',
    toast: true,
    at: spot(i),
  }),
  beachClean: (i) => ({
    text: 'The water is clean again, and the beach is open.',
    tone: 'ok',
    toast: true,
    at: spot(i),
  }),
  /** The desert's (feature 6): `hours` until the water comes, and where (`x`, `z`). */
  flashFlood: (i) => ({
    text: `Storm over the mesas: a flash flood will come down the dry riverbed in about ${count(i.hours)} hours.`,
    tone: 'bad',
    toast: true,
    at: spot(i),
  }),
};

/** An event of City Life's in words, or null for any other. */
export function lifeNotice(e: { kind: string; info?: Info }): LifeNotice | null {
  const say = Object.hasOwn(NOTICES, e.kind) ? NOTICES[e.kind] : undefined;
  if (!say) return null;
  const i = e.info ?? {};
  return { key: `life:${e.kind}:${i.festival ?? i.title ?? ''}`, ...say(i) };
}
