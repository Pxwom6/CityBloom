import { createContext } from 'preact';
import { useContext, useEffect, useReducer, useRef } from 'preact/hooks';
import { OneOrder } from '../client/oneOrder';
import type { Game } from '../game';

export const GameContext = createContext<Game | null>(null);

export function useGame(): Game {
  const g = useContext(GameContext);
  if (!g) throw new Error('GameContext missing');
  return g;
}

/**
 * Re-render when the game notifies, at most every `throttleMs`; at once when what is on screen changed
 * (`Game.drawNow`: a panel closed, a tool came out), so no button outlives what it belongs to.
 */
export function useGameUpdates(throttleMs = 150): Game {
  const game = useGame();
  const [, force] = useReducer((x: number) => x + 1, 0);
  useEffect(() => {
    let last = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let view = game.viewChanges;
    const unsub = game.subscribe(() => {
      const now = performance.now();
      if (now - last >= throttleMs || view !== game.viewChanges) {
        if (timer) clearTimeout(timer);
        timer = null;
        view = game.viewChanges;
        last = now;
        force(0);
      } else if (!timer) {
        timer = setTimeout(() => {
          timer = null;
          view = game.viewChanges;
          last = performance.now();
          force(0);
        }, throttleMs);
      }
    });
    return () => {
      unsub();
      if (timer) clearTimeout(timer);
    };
  }, [game, throttleMs]);
  return game;
}

/**
 * For buttons that spend the city's money and stay on screen while the answer is out: `send` the order
 * from the click, and draw them `disabled` while it is `busy`, so a double click sends one
 * (`src/client/oneOrder.ts`).
 */
export function useOneOrder(): OneOrder {
  const game = useGame();
  const [, draw] = useReducer((x: number) => x + 1, 0);
  const ref = useRef<OneOrder | null>(null);
  ref.current ??= new OneOrder(
    () => draw(0),
    () => game.presses.again(),
  );
  return ref.current;
}

export function formatMoney(v: number): string {
  const sign = v < 0 ? '−' : '';
  return `${sign}$${Math.abs(Math.round(v)).toLocaleString('en-US')}`;
}

/**
 * Money for a narrow top bar (a phone's): in full below `from`, then in millions or billions to three
 * figures ("$21.8M"), so a rich city's treasury is never wider than a young one's.
 */
export function formatMoneyShort(v: number, from = 10_000_000): string {
  const a = Math.abs(Math.round(v));
  if (a < from) return formatMoney(v);
  const [n, unit] = a < 999_500_000 ? [a / 1e6, 'M'] : [a / 1e9, 'B'];
  return `${v < 0 ? '−' : ''}$${n.toFixed(n < 9.995 ? 2 : n < 99.95 ? 1 : 0)}${unit}`;
}

export function formatNumber(v: number): string {
  return Math.round(v).toLocaleString('en-US');
}
