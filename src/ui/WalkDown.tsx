import type { Game } from '../game';
import { STREET } from '../client/streetPart';
import { walkButton, walkDown } from '../client/wayDown';
import { useGameUpdates, useOwnPress } from './hooks';

/**
 * A phone's way down into the street (docs/plans/first-steps.md): one round button in the corner the right thumb rests
 * in, where the street's own big button is once they are down there. It is there whenever nothing is in hand or open;
 * until they have been down once it gives a hop now and then.
 */
export function WalkDown() {
  const game = useGameUpdates(200);
  return walkButton(game) ? <WalkButton game={game} /> : null;
}

function WalkButton({ game }: { game: Game }) {
  // (It comes up as "Build it" goes, in the same corner: the second of two quick taps there isn't for this.)
  const own = useOwnPress(true);
  return (
    <button
      class="walk-down"
      data-testid="walk-down"
      data-new={game.settings.streetCard ? undefined : ''}
      aria-label="Walk about in your city"
      title="Walk about in your city"
      // (On its way from the moment the thumb is down.)
      onPointerDown={() => void STREET.load()}
      onClickCapture={own}
      onClick={() => void walkDown(game)}
    >
      <Toy />
      <span>Walk</span>
    </button>
  );
}

/** The little person the player is down there: a red cap, a blue shirt, and off they go. */
function Toy() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <path d="M17.500 27 13 36M22 27l4.500 8" stroke="#35557f" stroke-width="5" stroke-linecap="round" />
      <path
        d="m11.500 37.200 3.500.400M25.500 36.400l3.600-1"
        stroke="#fffdf8"
        stroke-width="3.200"
        stroke-linecap="round"
      />
      <path d="M14.500 18.500 10 25" stroke="#e2b08a" stroke-width="3.600" stroke-linecap="round" />
      <rect x="13.500" y="15" width="12.500" height="14" rx="5" fill="#2f86c9" />
      <path d="M25 18.500 30.500 23" stroke="#e2b08a" stroke-width="3.600" stroke-linecap="round" />
      <circle cx="20.500" cy="9.800" r="6.600" fill="#e2b08a" />
      <path
        d="M13.600 9.200a7 7 0 0 1 13.600-1.400l4.200.700c.900.200.800 1.500-.100 1.500l-17.200.300z"
        fill="#d8433b"
      />
      <circle cx="24.400" cy="11.800" r="1" fill="#24303c" />
    </svg>
  );
}
