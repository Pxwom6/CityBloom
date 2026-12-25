import { useEffect, useState } from 'preact/hooks';
import { MAX_SPEND_LIMIT } from '../../relay/protocol';

/**
 * The host's box for the most a player may spend at once (M31). The panel is drawn again several times a second,
 * so what's typed is kept here until the room has it: the room's own figure would be written over it.
 */
export function SpendLimit({
  limit,
  set,
}: {
  limit: number | null;
  /** Null: no limit. */
  set: (limit: number | null) => void;
}) {
  const [typed, setTyped] = useState<string | null>(null);
  useEffect(() => setTyped(null), [limit]);
  return (
    <input
      type="number"
      min={0}
      max={MAX_SPEND_LIMIT}
      step={1000}
      placeholder="none"
      value={typed ?? limit ?? ''}
      data-testid="room-spend-limit"
      onInput={(e) => setTyped((e.target as HTMLInputElement).value)}
      // Enter, the box's arrows, or leaving it.
      onChange={(e) => {
        const v = (e.target as HTMLInputElement).value.trim();
        const next = v === '' ? null : Math.min(MAX_SPEND_LIMIT, Math.max(0, Math.round(Number(v))));
        if (next === limit) setTyped(null);
        else set(next);
      }}
    />
  );
}
