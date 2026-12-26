import { useRef } from 'preact/hooks';

/**
 * The tray's grip, on a screen held upright: a tap or a pull up gives the pieces and colours more room, and another
 * gives it back to the building.
 */
export function Grip(p: {
  up: boolean;
  height: () => number;
  /** The tray this high while it is held; what it can be, back. */
  lay: (px: number) => [low: number, high: number];
  pull: (up: boolean) => void;
}) {
  const held = useRef<{ id: number; y: number; from: number; y1: number; at: number; speed: number } | null>(
    null,
  );
  const pulled = useRef(false);
  /** This press has done its work as the finger lifted: the click that may follow it is no other. */
  const done = useRef(false);
  const end = (e: PointerEvent, off: boolean) => {
    const h = held.current;
    if (!h || h.id !== e.pointerId) return;
    held.current = null;
    done.current = pulled.current || !off;
    // A tap. (Not left to its click: Chrome makes none of a tap that comes while a throw's movement would still run.)
    if (!pulled.current) return void (off || p.pull(!p.up));
    const now = h.from + h.y - h.y1;
    const [low, high] = p.lay(now);
    // Where it was thrown, or whichever is nearer.
    const thrown = e.timeStamp - h.at < 80 && Math.abs(h.speed) > 0.35;
    p.pull(off ? p.up : thrown ? h.speed < 0 : now > (low + high) / 2);
  };
  return (
    <button
      class="bld-grip"
      aria-label={p.up ? 'More room for the building' : 'More room for the pieces'}
      aria-expanded={p.up}
      data-testid="builder-grip"
      onPointerDown={(e) => {
        if (e.button) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        pulled.current = done.current = false;
        held.current = {
          id: e.pointerId,
          y: e.clientY,
          from: p.height(),
          y1: e.clientY,
          at: e.timeStamp,
          speed: 0,
        };
      }}
      onPointerMove={(e) => {
        const h = held.current;
        if (!h || h.id !== e.pointerId) return;
        if (!pulled.current && Math.abs(e.clientY - h.y) < 6) return;
        pulled.current = true;
        h.speed = (e.clientY - h.y1) / Math.max(1, e.timeStamp - h.at);
        [h.y1, h.at] = [e.clientY, e.timeStamp];
        p.lay(h.from + h.y - e.clientY);
      }}
      onPointerUp={(e) => end(e, false)}
      onPointerCancel={(e) => end(e, true)}
      onClick={() => {
        // (From the keys, or a screen reader.)
        if (!done.current) p.pull(!p.up);
        done.current = false;
      }}
    >
      <i aria-hidden="true" />
    </button>
  );
}
