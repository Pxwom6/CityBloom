import { useEffect } from 'preact/hooks';
import { typingIn } from '../../client/keys';
import { STALL_WORDS } from '../../data/highStall';
import { useGameUpdates } from '../../ui/hooks';
import { IconUp } from '../../ui/street/icons';
import type { StreetHost } from '../parts';
import { nameOf } from './play';
import { Serving } from './stall';

/** Behind the counter: what the customer says, and the four things there are, each under a thumb. */
export function StallView({ street }: { street: StreetHost }) {
  useGameUpdates(100);
  const s = street.lens instanceof Serving ? street.lens : null;
  useEffect(() => {
    if (!s) return;
    const press = (e: KeyboardEvent) => {
      const k = Number(e.key) - 1;
      if (e.repeat || typingIn(e) || !(k >= 0 && k < 4)) return;
      e.preventDefault();
      s.press(k);
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [s]);
  if (!s) return null;
  const words = s.said ?? s.asked;
  const points = s.role === 'ears';
  return (
    <div class="stall-view" data-testid="stall" data-role={s.role} data-phase={s.phase}>
      <button class="street-up" data-testid="stall-leave" onClick={() => s.leave()}>
        <IconUp />
        <span>{STALL_WORDS.leave}</span>
      </button>
      <div class="stall-sold" data-testid="stall-sold" data-n={s.sold} aria-label={`${s.sold} sold`}>
        {s.sold}
      </div>
      <div class="stall-top">
        {words && (
          <div class="stall-said" data-testid="stall-said" role="status" key={`${s.n}${words}`}>
            {words}
          </div>
        )}
        {s.hint && s.mate && (
          <div class="stall-hint" data-testid="stall-hint">
            {s.hint}
          </div>
        )}
      </div>
      <div
        class="stall-goods"
        role="group"
        aria-label={points && s.mate ? STALL_WORDS.ears(nameOf(street, s.mate.id)) : STALL_WORDS.things}
      >
        {s.goods.map((g, k) => (
          <button
            key={g.name}
            class="stall-good"
            data-testid={`stall-good-${k}`}
            data-pointed={s.pointed === k ? '' : undefined}
            data-wrong={s.wrong === k ? '' : undefined}
            data-points={points ? '' : undefined}
            // (Under the finger as it comes down: a queue is no place to wait for it to lift.)
            onPointerDown={(e) => {
              if (e.button > 0) return;
              e.preventDefault();
              s.press(k);
            }}
            // (And for whoever has no finger on it.)
            onClick={(e) => e.detail === 0 && s.press(k)}
          >
            <i style={{ background: g.colour }} />
            {g.name}
          </button>
        ))}
      </div>
    </div>
  );
}
