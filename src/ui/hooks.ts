import { createContext } from 'preact';
import { useContext, useEffect, useReducer, useRef, useState } from 'preact/hooks';
import { Asker } from '../client/asker';
import { OneOrder } from '../client/oneOrder';
import type { Game } from '../game';
import type { Query } from '../sim/protocol';
import { Redraws, answersPress } from './redraws';

export const GameContext = createContext<Game | null>(null);

export function useGame(): Game {
  const g = useContext(GameContext);
  if (!g) throw new Error('GameContext missing');
  return g;
}

/**
 * Re-render when the game notifies, at most every `throttleMs`; at once when it answers a click or a
 * key, or when what is on screen changed (`Game.drawNow`: a panel closed, a tool came out), so no
 * button outlives what it belongs to.
 */
export function useGameUpdates(throttleMs = 150): Game {
  const game = useGame();
  const [, force] = useReducer((x: number) => x + 1, 0);
  useEffect(() => {
    let view = game.viewChanges;
    const redraws = new Redraws(throttleMs, () => {
      view = game.viewChanges;
      force(0);
    });
    const unsub = game.subscribe(() => redraws.ask(view !== game.viewChanges || answersPress()));
    return () => {
      unsub();
      redraws.stop();
    };
  }, [game, throttleMs]);
  return game;
}

/**
 * What the sim answers to `q`, asked again every `every` ms (null: once) while there is something to ask; null
 * until the first answer, and the last one stays while the next is on its way. It is asked at once when `again`
 * changes. When the first doesn't come, `failed` says what then (`Game.noAnswer`, for a panel that is nothing
 * without it); by default nothing is shown, and it is asked again later (`Asker`).
 */
export function useAsked<T>(
  game: Game,
  q: Query | null,
  every: number | null,
  o: { again?: unknown; failed?: () => void } = {},
): T | null {
  const [answer, set] = useState<{ v: T } | null>(null);
  const failed = useRef(o.failed);
  failed.current = o.failed;
  const none = useRef(true);
  none.current = !answer;
  useEffect(() => {
    if (!q) return;
    const asker = new Asker<T>(
      () => game.client.query<T>(q),
      every,
      (v) => set({ v }),
      (times) => times === 1 && none.current && failed.current?.(),
    );
    return () => asker.stop();
  }, [game, q && JSON.stringify(q), every, o.again]);
  return answer ? answer.v : null;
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

/**
 * What a first click brings out isn't for the second of a double click: a card of the builder's front page opened its
 * building and put on it the piece that came up under the finger. For the clicks (`onClickCapture`) on what is there
 * while `now` stays the same. (Not for a way back: two quick ones are two steps, and nothing is lost.)
 */
export function useOwnPress(now: unknown): (e: Event) => void {
  const game = useGame();
  const shown = useRef({ now, at: performance.now() });
  if (shown.current.now !== now) shown.current = { now, at: performance.now() };
  return (e) => {
    if (!game.presses.notFor(shown.current.at)) return;
    e.preventDefault();
    e.stopPropagation();
  };
}

/** As a `ref` of a question that comes up at the foot of a card: into sight, wherever a phone's sheet is scrolled to. */
export const intoSight = (el: HTMLElement | null): void => el?.scrollIntoView?.({ block: 'nearest' });

export function formatMoney(v: number): string {
  // (Rounded first: a small cost's first few cents of the month read as minus nothing.)
  const n = Math.round(v);
  return `${n < 0 ? '−' : ''}$${Math.abs(n).toLocaleString('en-US')}`;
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
  // (Adding nothing makes a minus nothing plain: "-0" is no number to show.)
  return (Math.round(v) + 0).toLocaleString('en-US');
}
