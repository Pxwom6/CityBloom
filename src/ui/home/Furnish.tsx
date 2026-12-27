import { useEffect, useMemo, useReducer, useRef } from 'preact/hooks';
import { HOME_KINDS, type HomeKind } from '../../data/homeThings';
import { Arranger, type ArrangeHost } from '../../home/arrange';

/**
 * The screen a room is furnished on (docs/plans/mayors-house.md): the room's own picture, a tray of things beside it (at
 * its foot, where a phone is held upright), and nothing else. A thing is dragged out of the tray, or tapped.
 */

/** How far a finger goes across the tray before it has a thing by the ear and isn't leafing through (px). */
const OUT = 14;

export interface FurnishProps {
  host: ArrangeHost;
  /** Every frame, the arranger's own turn is before the picture's: whoever draws calls it. */
  onArranger(a: Arranger | null): void;
  money(): number | null;
  picture(kind: string): string | undefined;
  done(): void;
}

const dollars = (n: number): string => `$${n.toLocaleString('en-US')}`;

export function Furnish({ host, onArranger, money, picture, done }: FurnishProps) {
  const [, draw] = useReducer((n: number) => n + 1, 0);
  const pad = useRef<HTMLDivElement>(null);
  const tray = useRef<HTMLDivElement>(null);
  const arranger = useMemo(() => {
    const changed = () => draw(0);
    return new Arranger({ ...bound(host), changed });
  }, [host]);

  useEffect(() => {
    onArranger(arranger);
    const el = pad.current!;
    const at = (e: PointerEvent): [number, number] => {
      const r = el.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const overTray = (e: PointerEvent) => {
      const r = tray.current!.getBoundingClientRect();
      return e.clientX > r.left - 6 && e.clientX < r.right && e.clientY > r.top - 6 && e.clientY < r.bottom;
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button) return;
      el.setPointerCapture(e.pointerId);
      arranger.press(e.pointerId, ...at(e), e.pointerType !== 'mouse');
    };
    // (Told of by the window: a thing dragged out of the tray began on a button there.)
    const move = (e: PointerEvent) =>
      arranger.moved(e.pointerId, ...at(e), !!arranger.carrying && overTray(e));
    const up = (e: PointerEvent) => arranger.released(e.pointerId, e.type === 'pointercancel');
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      onArranger(null);
      arranger.stop();
    };
  }, [arranger]);

  const { carrying, over, hand } = arranger;
  const have = money();
  return (
    <div class="fur" data-testid="furnish">
      <div class="fur-pad" ref={pad} data-testid="furnish-pad" />
      <div class="fur-top">
        {hand && !carrying && (
          <p class="fur-hand" data-testid="furnish-hand">
            <b>{hand.name}</b> Tap to turn it, drag to move it.
          </p>
        )}
      </div>
      <button class="fur-done" data-testid="furnish-done" onClick={done}>
        Done
      </button>
      <div
        class="fur-tray"
        ref={tray}
        data-testid="furnish-tray"
        data-sell={carrying ? '' : undefined}
        data-over={over || undefined}
      >
        {carrying ? (
          <p class="fur-sell" data-testid="furnish-sell">
            {arranger.isNew
              ? 'Put it back'
              : carrying.cost
                ? `Sell for ${dollars(carrying.cost / 2)}`
                : 'Throw it out'}
          </p>
        ) : null}
        <ul aria-hidden={!!carrying}>
          {HOME_KINDS.filter((k) => !k.old).map((k) => (
            <Tile
              key={k.id}
              kind={k}
              arranger={arranger}
              pad={pad}
              picture={picture(k.id)}
              dear={have !== null && have < k.cost}
            />
          ))}
        </ul>
      </div>
    </div>
  );
}

/** (A host is a thing with methods: spread, it would lose them.) */
const bound = (h: ArrangeHost): Omit<ArrangeHost, 'changed'> => ({
  view: h.view,
  room: h.room,
  things: () => h.things(),
  remake: (m) => h.remake(m),
  moverOf: (n) => h.moverOf(n),
  move: (n, to) => h.move(n, to),
  buy: (k, at) => h.buy(k, at),
  sell: (n) => h.sell(n),
  play: (s, n) => h.play(s, n),
});

function Tile(p: {
  kind: HomeKind;
  arranger: Arranger;
  pad: { current: HTMLDivElement | null };
  picture?: string;
  dear: boolean;
}) {
  const from = useRef<{ id: number; x: number; y: number } | null>(null);
  const took = useRef(false);
  const { kind, arranger, dear } = p;
  return (
    <li>
      <button
        class="fur-tile"
        data-testid={`furnish-${kind.id}`}
        data-dear={dear || undefined}
        onPointerDown={(e) => {
          took.current = false;
          if (from.current && !e.isPrimary) return;
          from.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          const f = from.current;
          if (!f || f.id !== e.pointerId || dear) return;
          const [dx, dy] = [e.clientX - f.x, e.clientY - f.y];
          // (Along the tray is leafing through it; out of it, towards the room, takes the thing.)
          const list = (e.currentTarget as HTMLElement).closest('ul')!;
          const tall = list.scrollHeight - list.clientHeight > list.scrollWidth - list.clientWidth;
          const [out, along] = tall ? [Math.abs(dx), Math.abs(dy)] : [-dy, Math.abs(dx)];
          if (out < OUT || along > out * 1.4) return;
          from.current = null;
          took.current = true;
          const r = p.pad.current!.getBoundingClientRect();
          (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
          arranger.bring(kind, { id: e.pointerId, x: e.clientX - r.left, y: e.clientY - r.top });
        }}
        onPointerUp={() => (from.current = null)}
        onPointerCancel={() => (from.current = null)}
        onClick={() => {
          if (took.current || dear) return;
          arranger.bring(kind, null);
        }}
      >
        {p.picture ? <img src={p.picture} alt="" draggable={false} /> : <i />}
        <b>{kind.name}</b>
        <span>{dollars(kind.cost)}</span>
      </button>
    </li>
  );
}
