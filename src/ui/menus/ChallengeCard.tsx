import { useEffect, useState } from 'preact/hooks';
import { timeLeftWords, type ChallengeNow } from '../../client/challenge';
import { useGame, useGameUpdates } from '../hooks';
import { IconTrophy } from '../icons';

const fmt = (n: number) => n.toLocaleString('en-US');

/** The week as players count it (the first challenge is week 1). */
export const weekName = (week: number) => `Week ${week + 1}`;

/** Milliseconds left in the week by the board's clock, kept fresh every second. */
function useTimeLeft(now: ChallengeNow | null): number | null {
  const [, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);
  return now ? now.end - (Date.now() + now.offset) : null;
}

let refreshedAt = -Infinity;
/** Answers missed in a row: each makes the wait before asking again longer. */
let missed = 0;

/**
 * This week's challenge, asked of the board when the screen opens and again once the week is over (the
 * new challenge arrives with Monday, Adelaide time).
 */
export function useChallengeNow(): { now: ChallengeNow | null; left: number | null } {
  const game = useGameUpdates(500);
  const now = game.challengeNow;
  const left = useTimeLeft(now);
  const ask = () => {
    refreshedAt = performance.now();
    void game.refreshChallenge();
  };
  useEffect(() => {
    if (performance.now() - refreshedAt >= 2000) ask();
  }, []);
  // Opened offline, it asks once the connection is back.
  useEffect(() => {
    addEventListener('online', ask);
    return () => removeEventListener('online', ask);
  }, []);
  // No answer (a slow connection, a page busy past the request's time): the generator's challenge is
  // shown meanwhile, and the board asked again after 10 s, 20 s, 40 s, at most every two minutes.
  useEffect(() => {
    if (now?.online) missed = 0;
    if (!now || now.online || !game.challenges.online || navigator.onLine === false) return;
    const t = setTimeout(ask, Math.min(120_000, 10_000 * 2 ** missed++));
    return () => clearTimeout(t);
  }, [now]);
  // Once the week is over, asked again every few seconds until the board has the new one.
  const over = left !== null && left <= 0;
  useEffect(() => {
    if (over && performance.now() - refreshedAt > 4000) ask();
  }, [over ? Math.floor(performance.now() / 5000) : -1]);
  return { now, left };
}

/**
 * The main menu's card for the week (Menu tidy): the challenge's name, the time left and the top
 * score, under the main buttons rather than one of them. Clicking it opens the challenge.
 */
export function ChallengeMenuCard() {
  const game = useGame();
  const { now, left } = useChallengeNow();
  const going = left !== null && left > 0;
  return (
    <button
      class="mm-week"
      data-testid="main-challenge"
      title="The same challenge for everyone this week: play it as often as you like, your best score counts"
      onClick={() => game.openScreen('challenge')}
    >
      <span class="mm-week-art" aria-hidden="true">
        <IconTrophy />
      </span>
      <span class="mm-week-text" data-testid="main-challenge-line">
        <small>{now ? 'This week’s challenge' : 'Weekly challenge'}</small>
        <strong>{now ? now.def.name : 'A new one every Monday'}</strong>
        {now && (
          <small>
            {going ? `${timeLeftWords(left!)} left` : 'a new one is coming'}
            {now.top ? ` · top score ${fmt(now.top.score)}` : ''}
          </small>
        )}
      </span>
    </button>
  );
}
