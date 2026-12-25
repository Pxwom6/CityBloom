import type { Game } from '../game';
import { CIVIC } from '../data/civic';
import { PARK } from '../data/park';
import { PARK_PART } from '../render/parkShow';
import { openWardrobe } from '../ui/look/open';
import { PANELS } from '../ui/parts';
import type { Jobs } from '../street/jobs/jobs';
import { IS_TEST_BUILD } from '../config';
import { NEWS } from './settings';
import { doorNear, mayWalk, underFire, walkDown } from './wayDown';

/**
 * What's new (docs/plans/first-steps.md): told once to a player who had the game before the update, in a city of their
 * own, at a quiet moment. A few pictures from the game itself (`public/news`, made by `scripts/dev/newsshots.mjs`), each
 * with a button that goes straight there.
 */
export interface NewsCard {
  id: string;
  title: string;
  words: string;
  go: string;
  /** Why not yet, in a few words; null: go. */
  not?: (g: Game) => string | null;
  /** With the screen closed, and the city on show. */
  run: (g: Game) => void;
}

/** Why a city that hasn't had so many people yet can't build it; null: it can. */
const fromSo = (g: Game, from: number): string | null => {
  const { peak, unlockAll } = g.world.stats;
  return unlockAll || peak >= from ? null : `From ${from.toLocaleString('en-US')} residents`;
};

export const NEWS_CARDS: readonly NewsCard[] = [
  {
    id: 'walk',
    title: 'Walk around your city',
    words: 'Go down into the street. Hop in any car and drive.',
    go: 'Go down',
    run: (g) => void walkDown(g),
  },
  {
    id: 'inside',
    title: 'Go in at any door',
    words: 'Every home and shop has rooms to play in, alone or with friends.',
    go: 'Go inside',
    run: (g) => {
      const door = doorNear(g);
      if (door) g.goInside({ door });
    },
  },
  {
    id: 'jobs',
    title: 'Do a job',
    words: 'Drive a taxi, take pizzas round, put out a fire, catch a robber.',
    go: 'Pick a job',
    run: (g) =>
      void walkDown(g).then((down) => {
        const jobs = g.street?.parts.find((p) => (p as Partial<Jobs>).name === 'jobs') as Jobs | undefined;
        if (down) jobs?.toggleList(true);
      }),
  },
  {
    id: 'look',
    title: 'Dress yourself up',
    words: 'Hair, hats, a dinosaur suit. Friends see you like that too.',
    go: 'Dress up',
    run: (g) => void openWardrobe(g),
  },
  {
    id: 'zoo',
    title: 'Build a zoo',
    words: 'Lions, penguins, a train round it. Then go down and visit.',
    go: 'Build it',
    not: (g) => fromSo(g, CIVIC.get('zoogate')?.unlockPopulation ?? 0),
    run: (g) => void PANELS.load().then(() => g.tools.place.browse('zoo')),
  },
  {
    id: 'park',
    title: 'Open a theme park',
    words: 'Draw your own rollercoaster, then ride it with a friend beside you.',
    go: 'Build it',
    not: (g) => fromSo(g, PARK.unlockPopulation),
    run: (g) => {
      void PARK_PART.load();
      g.tools.use('park');
    },
  },
];

/** The browser tests' cities aren't covered by it unless one asks. */
const asked = (): boolean => {
  if (!IS_TEST_BUILD) return true;
  try {
    return localStorage.getItem('citybloom.news') === 'on';
  } catch {
    return false;
  }
};

/** Nobody lives here yet: they are at the very start of a city, with their hands full (residents). */
const SETTLED = 40;

/** Is there news for them, and is now the time? A city of their own, nothing wrong with it, and nothing else on show. */
export function newsDue(g: Game): boolean {
  if (g.settings.news === NEWS || !asked()) return false;
  const st = g.world.stats;
  const own =
    mayWalk(g) && !g.net && !g.lessonTown && !g.challengeDef && !g.viewing && !st.scenario && !g.match.active;
  if (!own || st.population < SETTLED) return false;
  const busy =
    !g.canGoDown ||
    !!g.panel ||
    !!g.selected ||
    !!g.popup ||
    !!g.question ||
    !!g.cover ||
    g.tools.row !== 'select' ||
    !!g.tutorialCard();
  if (busy) return false;
  const wrong = st.bankrupt || st.treasury < 0 || underFire(g) || g.toasts.some((t) => t.tone === 'bad');
  return !wrong;
}
