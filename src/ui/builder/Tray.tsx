import { useEffect, useRef } from 'preact/hooks';
import { SHELVES, TILES, type ShelfId, type Tile } from '../../builder/catalogue';
import { markMore } from '../layout';
import type { Studio } from './studio';

/** A picture's size on a card (CSS px): drawn once for each shelf and paint, on the view's own canvas. */
const PICTURE = 72;

/**
 * The tray: shelves of pieces, each by its picture. A tap puts one where it makes sense; pulled out of the tray
 * (up, or sideways where the tray stands beside the view) it follows the finger on to the building.
 */
export function Tray({ studio }: { studio: Studio }) {
  const canvases = useRef(new Map<string, HTMLCanvasElement>());
  const tiles = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const s = studio.session!;
  const { shelf } = studio;
  const paint = JSON.stringify(s.recipe.paint ?? {});
  useEffect(() => {
    // After this frame: the cards are on show at once and their pictures follow.
    const t = setTimeout(() => studio.pictures(shelf, canvases.current, PICTURE), 0);
    return () => clearTimeout(t);
  }, [shelf, paint, studio.view, studio.backs]);
  useEffect(() => {
    const stops = [tabs.current, tiles.current].flatMap((el) => (el ? [markMore(el)] : []));
    return () => stops.forEach((stop) => stop());
  }, [shelf]);
  useEffect(() => {
    tiles.current?.scrollTo(0, 0);
    tabs.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [shelf]);
  const pick = (id: ShelfId) => {
    studio.shelf = id;
    studio.notify();
  };
  return (
    <div class="bld-tray" data-testid="builder-tray">
      <div class="bld-shelves" role="tablist" aria-label="Shelves" ref={tabs}>
        {SHELVES.map((x) => (
          <button
            key={x.id}
            role="tab"
            aria-selected={x.id === shelf}
            data-testid={`builder-shelf-${x.id}`}
            onClick={() => pick(x.id)}
          >
            {x.name}
          </button>
        ))}
      </div>
      <div
        class="bld-tiles"
        role="tabpanel"
        aria-label={SHELVES.find((x) => x.id === shelf)!.name}
        ref={tiles}
      >
        {TILES.filter((t) => t.shelf === shelf).map((t) => (
          <Card key={t.id} tile={t} studio={studio} canvases={canvases.current} />
        ))}
      </div>
    </div>
  );
}

function Card(props: { tile: Tile; studio: Studio; canvases: Map<string, HTMLCanvasElement> }) {
  const { tile, studio, canvases } = props;
  const pull = useRef<{ id: number; x: number; y: number; out: boolean } | null>(null);
  /** Pulled out with the finger, so the click that follows isn't a tap. */
  const pulled = useRef(0);
  // (Another finger may open another shelf or a panel meanwhile: this card goes, and its finger is heard no more.)
  useEffect(
    () => () => {
      if (pull.current?.out) studio.letGo();
    },
    [studio],
  );
  const inView = (x: number, y: number): [number, number, boolean] => {
    const c = studio.view?.canvas.getBoundingClientRect();
    if (!c) return [0, 0, false];
    const f = studio.free;
    const [px, py] = [x - c.left, y - c.top];
    // Over the tray again: it goes back in.
    const over = px >= f.x - 40 && px <= f.x + f.w + 8 && py >= f.y - 90 && py <= f.y + f.h + 8;
    return [px, py, over];
  };
  return (
    <button
      class="bld-tile"
      data-testid={`builder-tile-${tile.id}`}
      onPointerDown={(e) => {
        if (e.button) return;
        pull.current = { id: e.pointerId, x: e.clientX, y: e.clientY, out: false };
        // (A finger's events come here by themselves; the mouse's only when asked.)
        if (e.pointerType === 'mouse') e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const p = pull.current;
        if (!p || p.id !== e.pointerId) return;
        const [x, y] = inView(e.clientX, e.clientY);
        const touch = e.pointerType !== 'mouse';
        if (!p.out) {
          if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < (touch ? 12 : 6)) return;
          if (studio.liftTile(tile.id, x, y, touch)) p.out = true;
          else pull.current = null;
        } else studio.carryTo(x, y);
      }}
      onPointerUp={(e) => {
        const p = pull.current;
        pull.current = null;
        if (!p?.out) return;
        pulled.current = e.timeStamp;
        if (inView(e.clientX, e.clientY)[2]) studio.drop();
        else studio.cancel();
      }}
      onPointerCancel={() => {
        // (The browser took the finger to scroll the tray with.)
        if (pull.current?.out) studio.cancel();
        pull.current = null;
      }}
      onClick={(e) => {
        if (e.timeStamp - pulled.current < 400) return;
        studio.tap(tile.id);
      }}
    >
      <canvas
        aria-hidden="true"
        width={PICTURE}
        height={PICTURE}
        ref={(c) => {
          if (c) canvases.set(tile.id, c);
          else canvases.delete(tile.id);
        }}
      />
      <span>{tile.name}</span>
    </button>
  );
}
