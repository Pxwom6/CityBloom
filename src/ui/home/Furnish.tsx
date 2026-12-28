import { useEffect, useMemo, useReducer, useRef } from 'preact/hooks';
import { letterKey } from '../../client/keys';
import { modDown } from '../../client/platform';
import { fetches, HOME_KINDS, type HomeKind } from '../../data/homeThings';
import { Arranger, type ArrangeHost } from '../../home/arrange';
import sheet from '../../home/tray.webp?inline';
import { pictureAt, sheetOf } from '../../home/trayPlaces';
import type { Rect } from '../../inside/view';
import { useGame } from '../hooks';

/**
 * The screen a room is furnished on (docs/plans/mayors-house.md): the room's own picture, a tray of things beside it (at
 * its foot, where a phone is held upright), and nothing else. A thing is dragged out of the tray, or tapped.
 */

/** How far a finger goes across the tray before it has a thing by the ear and isn't leafing through (px). */
const OUT = 14;

export interface FurnishRoom extends ArrangeHost {
  /** Every frame, the arranger's own turn is before the picture's: whoever draws calls it. */
  arranger: Arranger | null;
  /** What there is to spend, or null where nothing is counted. */
  readonly money: number | null;
  /** Where on the screen the room may be, beside the tray. */
  fit(w: number, h: number, free: Rect): void;
  /** What was sold last, while it can still be had back for what it fetched. */
  readonly back: { name: string; price: number } | null;
  putBack(): void;
  end(): void;
}

const dollars = (n: number): string => `$${n.toLocaleString('en-US')}`;

export function Furnish({ room: host }: { room: FurnishRoom }) {
  const [, draw] = useReducer((n: number) => n + 1, 0);
  const pad = useRef<HTMLDivElement>(null);
  const tray = useRef<HTMLDivElement>(null);
  const done = useRef<HTMLButtonElement>(null);
  const arranger = useMemo(() => {
    const changed = () => draw(0);
    return new Arranger({ ...bound(host), changed });
  }, [host]);

  useEffect(() => {
    host.arranger = arranger;
    const el = pad.current!;
    const fit = () => {
      const [all, t] = [el.getBoundingClientRect(), tray.current!.getBoundingClientRect()];
      const d = done.current!.getBoundingClientRect();
      const upright = all.height > all.width;
      // (Held sideways the picture runs on under Done, which is over a corner of the lawn.)
      const [x, y] = upright ? [8, d.bottom - all.top + 6] : [d.left - all.left + 44, 8];
      const w = upright ? all.width - 16 : t.left - all.left - x - 8;
      host.fit(all.width, all.height, { x, y, w, h: (upright ? t.top - all.top : all.height) - y - 8 });
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    // (The phone is turned: the screen has its new shape a moment before the tray has gone from the side to the foot, and
    // the room was given what was left between the two, a stamp's worth.)
    watch.observe(tray.current!);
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
      // (The first finger on the glass: whatever the last one was doing, it is gone.)
      if (e.isPrimary) arranger.lost();
      arranger.press(e.pointerId, ...at(e), e.pointerType !== 'mouse');
    };
    // (Told of by the window: a thing dragged out of the tray began on a button there.)
    const move = (e: PointerEvent) =>
      arranger.moved(e.pointerId, ...at(e), !!arranger.carrying && overTray(e));
    const up = (e: PointerEvent) => arranger.released(e.pointerId, e.type === 'pointercancel');
    const hidden = () => document.hidden && arranger.lost();
    // (The keys that undo something on the map do it here as well.)
    const undo = (e: KeyboardEvent) => {
      if (e.shiftKey || e.altKey || e.repeat || !host.back) return;
      if (modDown(e) ? letterKey(e) !== 'KeyZ' : e.code !== 'KeyU') return;
      e.preventDefault();
      host.putBack();
    };
    window.addEventListener('keydown', undo);
    el.addEventListener('pointerdown', down);
    document.addEventListener('visibilitychange', hidden);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      document.removeEventListener('visibilitychange', hidden);
      window.removeEventListener('keydown', undo);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      watch.disconnect();
      arranger.stop();
      host.arranger = null;
    };
  }, [arranger]);

  const { carrying, over, hand, note } = arranger;
  const { money: have, back } = host;
  return (
    <div class="fur" data-testid="furnish">
      <style>{`.fur-tile i{${sheetOf(sheet)}}`}</style>
      <div class="fur-pad" ref={pad} data-testid="furnish-pad" />
      <div class="fur-top">
        {note ? (
          <p class="fur-hand" data-testid="furnish-note" role="status">
            <b>{note}</b>
          </p>
        ) : (
          hand &&
          !carrying && (
            <p class="fur-hand" data-testid="furnish-hand">
              <b>{hand.name}</b> Drag it, or tap where it goes. Tap it to turn it.
            </p>
          )
        )}
      </div>
      <button class="fur-done" data-testid="furnish-done" ref={done} onClick={() => host.end()}>
        Done
      </button>
      {have !== null && (
        <p class="fur-money" data-testid="furnish-money">
          {dollars(Math.floor(have))}
        </p>
      )}
      {back && !carrying && (
        <button class="fur-back" data-testid="furnish-back" onClick={() => host.putBack()}>
          <b>Put it back</b>
          <span>{back.price ? `${back.name}, ${dollars(back.price)}` : back.name}</span>
        </button>
      )}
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
                ? `Sell for ${dollars(fetches(carrying))}`
                : 'Throw it out'}
          </p>
        ) : null}
        <ul aria-hidden={!!carrying}>
          {HOME_KINDS.filter((k) => !k.old).map((k) => (
            <Tile key={k.id} kind={k} arranger={arranger} pad={pad} dear={!!host.whyNot(k)} />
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
  whyNot: (k) => h.whyNot(k),
  play: (s, n) => h.play(s, n),
});

function Tile(p: {
  kind: HomeKind;
  arranger: Arranger;
  pad: { current: HTMLDivElement | null };
  dear: boolean;
}) {
  const from = useRef<{ id: number; x: number; y: number } | null>(null);
  const took = useRef(false);
  const { presses } = useGame();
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
          // (Of what can't be had it says why. The second of two quick taps on it is no second one bought.)
          if (!took.current && !presses.again()) arranger.bring(kind, null);
        }}
      >
        <i style={pictureAt(kind.id)} />
        <b>{kind.name}</b>
        <span>{dollars(kind.cost)}</span>
      </button>
    </li>
  );
}
