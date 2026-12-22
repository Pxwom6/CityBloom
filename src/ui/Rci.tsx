import { useEffect, useRef, useState } from 'preact/hooks';
import type { Factor } from '../sim/systems/demand';
import { useGameUpdates } from './hooks';

const ZONES = [
  { k: 'R', name: 'Residential', cls: 'r' },
  { k: 'C', name: 'Commercial', cls: 'c' },
  { k: 'I', name: 'Industrial', cls: 'i' },
] as const;

function pct(v: number): string {
  const n = Math.round(v * 100);
  return `${n > 0 ? '+' : ''}${n}`;
}

/** The bars in words, for a screen reader: "Demand: homes +82, shops −19, industry +25". */
export function demandWords(d: Record<'R' | 'C' | 'I', number>): string {
  const say = (v: number) => pct(v).replace('-', '−');
  return `Demand: homes ${say(d.R)}, shops ${say(d.C)}, industry ${say(d.I)}`;
}

/**
 * Three demand bars (−1..1 around a centre line). What pushes each up or down is on a card that a mouse
 * opens by standing on them, and a tap, a click or the keyboard opens and closes; it was the mouse's alone,
 * so a phone's player never learnt why nobody wanted shops.
 */
export function Rci() {
  const game = useGameUpdates(300);
  const [hover, setHover] = useState(false);
  const [pinned, setPinned] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!pinned) return;
    // A press anywhere else puts the card away, and so does Escape (before it leaves a tool or pauses).
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setPinned(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.code !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setPinned(false);
      setHover(false);
    };
    window.addEventListener('pointerdown', away, true);
    window.addEventListener('keydown', escape, true);
    return () => {
      window.removeEventListener('pointerdown', away, true);
      window.removeEventListener('keydown', escape, true);
    };
  }, [pinned]);
  const open = hover || pinned;
  const d = game.world.stats.demand;
  const f = game.world.stats.demandFactors;
  return (
    <div
      class="rci"
      data-testid="rci"
      ref={root}
      // (A finger's tap sends a mouse's enter and leave too: only a real mouse hovers.)
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(true)}
      onPointerLeave={() => setHover(false)}
    >
      <button
        class="rci-btn"
        data-testid="rci-button"
        aria-label={demandWords(d)}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setPinned(!pinned)}
      >
        {ZONES.map(({ k, cls }) => {
          const v = d[k];
          const h = Math.min(1, Math.abs(v)) * 50;
          return (
            <div class={`rci-col ${cls}`} key={k}>
              <div class="rci-track">
                <div class="rci-bar" style={{ height: `${h}%`, [v >= 0 ? 'bottom' : 'top']: '50%' }} />
              </div>
              <span>{k}</span>
            </div>
          );
        })}
      </button>
      {open && (
        <div class="rci-pop panel" data-testid="rci-card" role="group" aria-label="Zone demand">
          {ZONES.map(({ k, name, cls }) => (
            <div key={k} class="rci-section">
              <div class={`rci-head ${cls}`}>
                <strong>{name} demand</strong>
                <span>{pct(d[k])}</span>
              </div>
              {(f[k] as Factor[]).length === 0 && (
                <div class="rci-line muted">No strong pull either way.</div>
              )}
              {(f[k] as Factor[]).map((x) => (
                <div class="rci-line" key={x.label}>
                  <span>{x.label}</span>
                  <span class={x.value >= 0 ? 'pos' : 'neg'}>{pct(x.value)}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
