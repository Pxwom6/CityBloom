import { createContext } from 'preact';
import { useContext, useEffect, useReducer } from 'preact/hooks';
import type { Game } from '../game';
import { Redraws } from './redraws';

export const GameContext = createContext<Game | null>(null);

export function useGame(): Game {
  const g = useContext(GameContext);
  if (!g) throw new Error('GameContext missing');
  return g;
}

/** Re-render when the game notifies: at once when it answers the player, else at most every `throttleMs`. */
export function useGameUpdates(throttleMs = 150): Game {
  const game = useGame();
  const [, force] = useReducer((x: number) => x + 1, 0);
  useEffect(() => {
    const redraws = new Redraws(throttleMs, () => force(0));
    const unsub = game.subscribe(() => redraws.ask());
    return () => {
      unsub();
      redraws.stop();
    };
  }, [game, throttleMs]);
  return game;
}

export function formatMoney(v: number): string {
  const sign = v < 0 ? '−' : '';
  return `${sign}$${Math.abs(Math.round(v)).toLocaleString('en-US')}`;
}

export function formatNumber(v: number): string {
  return Math.round(v).toLocaleString('en-US');
}
