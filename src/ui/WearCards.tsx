import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { bringIn } from './layout';

/** Room left round the card being tried (px). */
const GAP = 8;

/** One thing a place may wear. */
export interface WearCard<T extends string> {
  id: T;
  name: string;
  words: string;
  picture: ComponentChildren;
  /** Its picture is of a night. */
  dark?: boolean;
}

/**
 * Cards for what a place wears, its colours (`Paints.tsx`) or what it is dressed up with (`Dressing.tsx`): a press
 * tries one on the city behind, on this page alone; pressed again, or with Keep, it is the city's. The arrow keys go
 * from card to card and try each; Escape puts back what was there.
 */
export function WearCards<T extends string>(p: {
  /** What its test ids and its cards' `data-` begin with: `paint`, `dress`. */
  kind: string;
  label: string;
  cards: readonly WearCard<T>[];
  /** What is worn, and what is being tried on. */
  now: T;
  tried: T | null;
  keepName: string;
  attempt: (id: T) => void;
  stop: () => void;
  keep: () => void;
  children: ComponentChildren;
}) {
  const { kind, tried, now } = p;
  const shown = tried ?? now;
  const cards = useRef<HTMLDivElement>(null);
  const find = (id: T | null) => cards.current?.querySelector<HTMLElement>(`[data-${kind}="${id}"]`);

  // The card on trial, whole and clear of the buttons that have just come up.
  useEffect(() => {
    const row = cards.current;
    const card = find(tried);
    if (!row || !card) return;
    bringIn(row, card);
    const list = row.closest('.advisors-list');
    const foot = row.parentElement!.querySelector('.paint-foot');
    if (!list || !foot) return;
    const [at, top] = [card.getBoundingClientRect(), list.getBoundingClientRect().top + GAP];
    const under = Math.max(0, at.bottom + GAP - foot.getBoundingClientRect().top);
    list.scrollTop += Math.min(under, at.top - top);
  }, [tried]);

  const onKey = (e: KeyboardEvent) => {
    const at = p.cards.findIndex((c) => c.id === shown);
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (step) {
      e.preventDefault();
      e.stopPropagation();
      const next = p.cards[(at + step + p.cards.length) % p.cards.length]!.id;
      p.attempt(next);
      find(next)?.focus();
    } else if (e.key === 'Escape' && tried) {
      e.preventDefault();
      e.stopPropagation();
      p.stop();
    }
  };
  return (
    <section class="paints" data-testid={`${kind === 'paint' ? 'paints' : kind}`} onKeyDown={onKey}>
      <p class="muted paints-lead">{p.children}</p>
      <div class="paint-cards" role="radiogroup" aria-label={p.label} ref={cards}>
        {p.cards.map((c) => (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={c.id === shown}
            tabIndex={c.id === shown ? 0 : -1}
            class={`paint-card ${c.id === shown ? 'active' : ''}`}
            {...{ [`data-${kind}`]: c.id }}
            data-testid={`${kind}-${c.id}`}
            onClick={() => (tried === c.id ? p.keep() : p.attempt(c.id))}
          >
            <span class={`paint-picture ${c.dark ? 'dark' : ''}`}>
              {c.picture}
              {c.id === now ? <span class="paint-now">On now</span> : null}
            </span>
            <strong>{c.name}</strong>
            <small>{c.words}</small>
          </button>
        ))}
      </div>
      {tried ? (
        <div class="paint-foot" data-testid={`${kind}-foot`}>
          <button type="button" class="btn" data-testid={`${kind}-back`} onClick={p.stop}>
            Put it back
          </button>
          <button type="button" class="btn primary" data-testid={`${kind}-keep`} onClick={p.keep}>
            {p.keepName}
          </button>
        </div>
      ) : null}
    </section>
  );
}
