import type { ComponentChildren } from 'preact';
import { useEffect, useReducer } from 'preact/hooks';
import type { Later } from '../client/later';

/** Something on screen waits for a part of the game (`Later`): asked for `now`, and drawn again when it comes. */
export function useLater<T>(part: Later<T>, now = true): T | null {
  const [, draw] = useReducer((n: number) => n + 1, 0);
  const { here } = part;
  useEffect(() => {
    // (It may have come between drawing this and now.)
    if (part.here) {
      if (!here) draw(0);
      return;
    }
    const stop = part.watch(() => draw(0));
    if (now) void part.load();
    return stop;
  }, [part, now]);
  return here;
}

/** What stands in for it meanwhile: nothing for a moment (it is nearly always here by then), then a few words. */
export function OnItsWay({ part, children }: { part: Later<unknown>; children?: ComponentChildren }) {
  return (
    <p class="on-its-way" role="status" data-testid={`waiting-${part.name}`}>
      {part.failed ? (
        <>
          This page of the game didn’t download. Check your connection: it comes by itself once you’re back
          online.
        </>
      ) : (
        (children ?? 'One moment…')
      )}
    </p>
  );
}
