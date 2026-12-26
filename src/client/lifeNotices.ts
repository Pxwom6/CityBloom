/**
 * City Life's news from the sim in words (docs/plans/city-life.md): festivals, match days and the water.
 * Pure, and in one place, so the two features that announce things don't write in the same lines of the
 * game. Each says what facts its event carries (`SimEvent.info`).
 */
import {
  FESTIVAL,
  FINAL_NAMES,
  clubOf,
  festivalPlural,
  festivalWords,
  type FestivalId,
  type FinalKind,
} from '../data/festivals';
import type { FestivalsSummary } from '../sim/systems/festivals';
import { nameInSentence } from '../ui/warWords';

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

/** Told to everybody in the city, once in its life (docs/plans/first-ride.md). */
export const FAIR_LINE =
  'The travelling fair left its old helter-skelter behind. It wouldn’t go back in the van, so it’s yours: put it up!';

type Info = Record<string, number | string>;
const count = (v: number | string | undefined): string => Math.round(Number(v) || 0).toLocaleString('en-US');
/** "The Harvest market has", "The Winter lights have": a festival at the start of its line, with its verb. */
const festival = (i: Info, one: string, many: string): string => {
  const id = i.festival as FestivalId;
  if (!FESTIVAL.has(id)) return `The festival ${one}`;
  const name = festivalWords(id);
  return `${name[0]!.toUpperCase()}${name.slice(1)} ${festivalPlural(id) ? many : one}`;
};
/** The city's side by its name, and the visitors' (`info.us` and `info.them` are their towns). */
const side = (town: unknown, plain: string): string => (town ? clubOf(String(town)).name : plain);

const spot = (i: Info): { x: number; z: number } => ({ x: Number(i.x) || 0, z: Number(i.z) || 0 });

const NOTICES: Record<string, (i: Info) => Omit<LifeNotice, 'key'>> = {
  /** `festival`, `size`, `visitors`. The event's id is the park's. */
  festival: (i) => ({ text: `${festival(i, 'has', 'have')} begun.`, tone: 'ok', toast: true }),
  /** `festival`, `size`, `visitors`, `cost`. */
  festivalOver: (i) => ({
    text: `${festival(i, 'is', 'are')} over: ${count(i.visitors)} visitors came.`,
    tone: 'info',
    toast: false,
  }),
  /**
   * `festival`, `why`: no money for it, or nowhere to hold it, said as the end of the sentence. For the
   * city's backing of its team `festival` is `club`.
   */
  festivalOff: (i) => ({
    text:
      i.festival === 'club'
        ? `The city couldn’t back its team today: ${i.why}.`
        : `${festival(i, 'was', 'were')} called off: ${i.why}.`,
    tone: 'bad',
    toast: true,
  }),
  /** The theme park's first guests. `x`, `z`. */
  parkOpened: (i) => ({
    text: 'The theme park is open! The first guest ran all the way from the gate and has forgotten what for.',
    tone: 'ok',
    toast: true,
    at: spot(i),
  }),
  /** The city's first gate stands, and the travelling fair has left a ride behind. The event's id is the gate's. */
  fairLeft: () => ({ text: FAIR_LINE, tone: 'ok', toast: true }),
  /**
   * `us`, `them` (the two towns), `home`, `away`, `crowd`; `cup` on finals day (`cup`, `plate` or `spoon`:
   * which one it was for) and `pens` ("5–4") if it took penalties. The event's id is the stadium's.
   */
  matchResult: (i) => {
    const home = Number(i.home) || 0;
    const away = Number(i.away) || 0;
    const [p, q] = String(i.pens ?? '')
      .split('–')
      .map(Number);
    const by = home - away || (p || 0) - (q || 0);
    const how = by > 0 ? 'beat' : by < 0 ? 'lost to' : 'drew with';
    const what = i.cup ? `${FINAL_NAMES[i.cup as FinalKind] ?? 'Final'}` : 'Full time';
    return {
      text: `${what}: ${side(i.us, 'the city')} ${how} ${i.us ? side(i.them, '') : i.them}, ${home}–${away}${i.pens ? ` (${i.pens} on penalties)` : ''}.`,
      tone: by > 0 ? 'ok' : 'info',
      toast: true,
    };
  },
  /** `title`: `league`, `cup`, `plate` or `spoon`; `us`, the city. */
  titleWon: (i) => ({
    text:
      i.title === 'spoon'
        ? 'The city’s team has kept off the bottom, and left the wooden spoon to somebody else.'
        : `The city’s team has won the ${i.title}!`,
    tone: 'ok',
    toast: true,
  }),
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
  /** The zoo. The event's id is its gate. */
  zooOpened: () => ({
    text: 'The zoo is open! There is already a queue, and somebody has dropped an ice cream.',
    tone: 'ok',
    toast: true,
  }),
  zooFull: () => ({
    text: 'All twelve animals live at your zoo now. The keepers have hung up bunting.',
    tone: 'ok',
    toast: true,
  }),
  /** The desert's (feature 6): `hours` until the water comes, and where (`x`, `z`). */
  flashFlood: (i) => ({
    text: i.shore
      ? `A big storm: a flash flood will cover the low ground by the water in about ${count(i.hours)} hours.`
      : `Storm over the mesas: a flash flood will come down the dry riverbed in about ${count(i.hours)} hours.`,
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

/**
 * What is on in the city at this moment, for a friend who has just come in and heard none of it begin: a match being
 * played, or a festival. `civic` is where. Null when nothing is.
 */
export function onNow(
  f: Partial<Pick<FestivalsSummary, 'now' | 'match'>> | null | undefined,
  tick: number,
): { text: string; civic: number } | null {
  const { match, now } = f ?? {};
  if (match && tick >= match.kickOff && tick < match.until)
    return {
      text: match.final
        ? `The ${nameInSentence(FINAL_NAMES[match.final])} is being played!`
        : 'There’s a match on at the stadium.',
      civic: match.civic,
    };
  if (now) return { text: `${festival({ festival: now.id }, 'is', 'are')} on.`, civic: now.civic };
  return null;
}
