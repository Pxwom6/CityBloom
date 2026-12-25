import { useLayoutEffect, useRef } from 'preact/hooks';
import { markMore } from './layout';

/**
 * A panel's tabs. On a phone they are one row that scrolls where they don't all fit (the war room's many; any
 * panel's with the interface made bigger), so the open one is brought into view and the row's ends say which way
 * there are more (`markMore`).
 */
export function TabRow<T extends string>(p: {
  tabs: readonly { id: T; name: string }[];
  tab: T;
  setTab: (t: T) => void;
  /** What each one's test id begins with. */
  testid: string;
}) {
  const nav = useRef<HTMLElement>(null);
  useLayoutEffect(() => (nav.current ? markMore(nav.current) : undefined), [p.tabs.length]);
  useLayoutEffect(() => {
    const row = nav.current;
    const open = row?.querySelector<HTMLElement>('.tab.active');
    if (!row || !open) return;
    const r = row.getBoundingClientRect();
    const t = open.getBoundingClientRect();
    row.scrollLeft += t.left + t.width / 2 - (r.left + r.width / 2);
  }, [p.tab]);
  return (
    <nav class="tabs" role="tablist" ref={nav}>
      {p.tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={p.tab === t.id}
          class={`tab ${p.tab === t.id ? 'active' : ''}`}
          data-testid={`${p.testid}-${t.id}`}
          onClick={() => p.setTab(t.id)}
        >
          {t.name}
        </button>
      ))}
    </nav>
  );
}
