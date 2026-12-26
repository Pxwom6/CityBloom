import type { First } from '../../street/firsts';

/**
 * The first time down in the street (docs/plans/first-steps.md): no card to press away, but a word where each hand goes,
 * over the real place, which goes as soon as that hand has done it (`Firsts`). Fingers go through all of it to the street.
 */
export function FirstWords(p: { now: readonly First[]; touch: boolean; left: boolean; swap: () => void }) {
  const { now, touch } = p;
  const is = (f: First) => now.includes(f);
  if (!now.length) return null;
  const thumbs = is('walk') || is('look');
  if (!touch)
    return (
      <div class="street-first" data-testid={thumbs ? 'street-card' : 'street-first'} role="status">
        <p class="street-word keys">
          {is('walk') ? (
            <>
              <kbd>W</kbd>
              <kbd>A</kbd>
              <kbd>S</kbd>
              <kbd>D</kbd> walk. Drag to look round.
            </>
          ) : is('go') ? (
            <>
              <kbd>W</kbd> goes, <kbd>A</kbd> <kbd>D</kbd> steer.
            </>
          ) : is('way') ? (
            WAY
          ) : (
            'Drag to look round.'
          )}
        </p>
      </div>
    );
  return (
    <div
      class="street-first"
      data-testid={thumbs ? 'street-card' : 'street-first'}
      data-hand={p.left ? 'left' : 'right'}
      role="status"
    >
      {(is('walk') || is('go')) && (
        <div class={`street-mark ${is('walk') ? 'walk' : 'steer'}`}>
          <span class="street-word">{is('walk') ? 'Push to walk' : 'Steer'}</span>
          <i class="ring" aria-hidden="true">
            <i />
          </i>
        </div>
      )}
      {is('look') && (
        <div class="street-mark turn">
          <span class="street-word">Drag to look round</span>
          <i class="slide" aria-hidden="true">
            <i />
          </i>
        </div>
      )}
      {is('go') && (
        <div class="street-mark go">
          <span class="street-word">Hold to go</span>
        </div>
      )}
      {is('way') && !is('go') && <p class="street-word way">{WAY}</p>}
      {is('walk') && (
        <button type="button" class="street-swap" data-testid="street-swap" onClick={p.swap}>
          Walk with the other thumb
        </button>
      )}
    </div>
  );
}

const WAY = 'Follow the yellow arrows';
