import { PLAYER_COLORS } from '../../relay/protocol';

/** A player's colour with their initial on it. */
export function Avatar(props: { name: string; color: number; class?: string }) {
  return (
    <span
      class={`avatar ${props.class ?? ''}`}
      style={{ background: PLAYER_COLORS[props.color] ?? PLAYER_COLORS[0] }}
      aria-hidden="true"
    >
      {[...props.name.trim()][0]?.toUpperCase() ?? '?'}
    </span>
  );
}

/** The colours to pick from, each a full press for a finger. */
export function ColorPicker(props: { color: number; testid?: string; onPick: (i: number) => void }) {
  return (
    <div class="you-colors" role="radiogroup" aria-label="Your colour">
      {PLAYER_COLORS.map((c, i) => (
        <button
          key={c}
          type="button"
          class={props.color === i ? 'on' : ''}
          style={{ '--c': c }}
          role="radio"
          aria-checked={props.color === i}
          aria-label={`Colour ${i + 1}`}
          data-testid={props.testid && `${props.testid}-${i}`}
          onClick={() => props.onPick(i)}
        />
      ))}
    </div>
  );
}
