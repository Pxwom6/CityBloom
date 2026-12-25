import { render, type JSX } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Game } from '../../game';
import {
  dyeOf,
  keepLook,
  listOf,
  myLook,
  put,
  sameLook,
  surprise,
  UNDER,
  type Look,
  type Slot,
} from '../../look/look';
import {
  BACKS,
  DYE_NAMES,
  DYES,
  FACES,
  HAIR_DYES,
  HAIR_NAMES,
  HAIRS,
  HATS,
  LEGS,
  SHOES,
  SKINS,
  SUITS,
  TOPS,
  TRIMMED,
} from '../../look/wardrobe';
import { Dressing, type Shot } from './dressing';
import {
  IconBackpack,
  IconDice,
  IconFace,
  IconHair,
  IconHat,
  IconLegs,
  IconMask,
  IconShoe,
  IconTick,
  IconTop,
  IconUndo,
} from './icons';

/**
 * The wardrobe: shelves down one side, the player turning round in the middle, what is on the shelf at the other.
 * Everything is there from the start and put on at a tap, kept on the device at once. No words to type anywhere.
 */

type Shelf = 'you' | 'hair' | 'hats' | 'tops' | 'legs' | 'shoes' | 'back' | 'suits';

interface ShelfDef {
  id: Shelf;
  name: string;
  icon: (p: JSX.SVGAttributes<SVGSVGElement>) => JSX.Element;
  slot: Slot;
  things: readonly (readonly [string, string])[];
  dye: Slot | null;
  shot: Shot;
  /** The side of them to look at (degrees from the front). */
  side: number;
}

const SHELVES: readonly ShelfDef[] = [
  { id: 'you', name: 'You', icon: IconFace, slot: 'face', things: FACES, dye: null, shot: 'head', side: 14 },
  {
    id: 'hair',
    name: 'Hair',
    icon: IconHair,
    slot: 'hair',
    things: HAIRS,
    dye: 'hairDye',
    shot: 'head',
    side: 24,
  },
  {
    id: 'hats',
    name: 'Hats',
    icon: IconHat,
    slot: 'hat',
    things: HATS,
    dye: 'hatDye',
    shot: 'head',
    side: 24,
  },
  {
    id: 'tops',
    name: 'Tops',
    icon: IconTop,
    slot: 'top',
    things: TOPS,
    dye: 'topDye',
    shot: 'top',
    side: 20,
  },
  {
    id: 'legs',
    name: 'Legs',
    icon: IconLegs,
    slot: 'legs',
    things: LEGS,
    dye: 'legsDye',
    shot: 'legs',
    side: 24,
  },
  {
    id: 'shoes',
    name: 'Shoes',
    icon: IconShoe,
    slot: 'shoes',
    things: SHOES,
    dye: 'shoeDye',
    shot: 'shoes',
    side: 40,
  },
  {
    id: 'back',
    name: 'Back',
    icon: IconBackpack,
    slot: 'back',
    things: BACKS,
    dye: 'backDye',
    shot: 'back',
    side: 152,
  },
  {
    id: 'suits',
    name: 'Costumes',
    icon: IconMask,
    slot: 'suit',
    things: SUITS,
    dye: 'suitDye',
    shot: 'suit',
    side: 24,
  },
];

/** Over everything, in the interface's own corner of the page; `done` once it has gone. */
/** `mine`: the player's own colour (#rrggbb), which what has none of its own takes. */
export function open(game: Game, mine: string, done?: () => void): void {
  const host = document.createElement('div');
  host.className = 'wr-host';
  document.getElementById('ui')!.append(host);
  const back = document.activeElement as HTMLElement | null;
  const { renderer } = game;
  // (Nothing of the city is seen from in here, and the graphics chip is the figure's.)
  const rested = !renderer || renderer.resting;
  const { street } = game;
  street?.controls.release();
  back?.blur?.();
  if (!rested) renderer.rest(true);
  const keys = (e: KeyboardEvent) => {
    // Nobody else hears a key while this is over them: not the street's legs, nor a tool.
    e.stopPropagation();
    if (e.type === 'keydown' && e.code === 'Escape') {
      e.preventDefault();
      shut();
    }
  };
  const shut = () => {
    if (game.cover !== shut) return;
    game.cover = null;
    window.removeEventListener('keydown', keys, true);
    window.removeEventListener('keyup', keys, true);
    render(null, host);
    host.remove();
    if (!rested) {
      if (game.street) game.street.rested();
      else renderer.rest(false);
    }
    // (Not in the street: there the space bar jumps, it doesn't press a button.)
    if (!game.street) back?.focus?.({ preventScroll: true });
    game.drawNow();
    done?.();
  };
  game.cover = shut;
  window.addEventListener('keydown', keys, true);
  window.addEventListener('keyup', keys, true);
  render(<Wardrobe game={game} mine={mine} shut={shut} />, host);
}

const lastShelf: { id: Shelf } = { id: 'hats' };

/** How they are shown while they stand at a shelf: hair is chosen with nothing over it (what they have on stays theirs). */
const shownAt = (id: Shelf, look: Look): Look =>
  id === 'hair' && (look.hat || look.suit) ? { ...look, hat: 0, suit: 0 } : look;

function Wardrobe({ game, mine, shut }: { game: Game; mine: string; shut: () => void }) {
  const [look, setLook] = useState(myLook);
  const [id, setId] = useState<Shelf>(lastShelf.id);
  const [trim, setTrim] = useState(false);
  const [was, setWas] = useState<Look[]>([]);
  /** What they had on when they got into a costume. */
  const before = useRef<Look | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [dressing, setDressing] = useState<Dressing | null>(null);
  const [blind, setBlind] = useState(false);
  const shelf = SHELVES.find((s) => s.id === id)!;

  useLayoutEffect(() => {
    root.current!.focus({ preventScroll: true });
    let d: Dressing;
    try {
      d = new Dressing(canvas.current!, game.lessMotion);
    } catch (e) {
      // (No picture to be had: the shelves still have their names.)
      console.warn('The wardrobe has no picture', e);
      setBlind(true);
      return;
    }
    const frame = canvas.current!.parentElement!;
    const fit = () => d.resize(frame.clientWidth, frame.clientHeight);
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(frame);
    d.wear(shownAt(id, look), mine);
    d.face(shelf.side);
    d.hello();
    setDressing(d);
    return () => {
      watch.disconnect();
      d.dispose();
    };
  }, []);

  const change = (next: Look, seen = shelf.side) => {
    if (sameLook(next, look)) return;
    setWas([...was.slice(-29), look]);
    if (next.suit && !look.suit) before.current = look;
    wear(next, seen);
  };
  const wear = (next: Look, seen: number) => {
    keepLook(next);
    const kept = myLook();
    setLook(kept);
    dressing?.wear(shownAt(id, kept), mine);
    dressing?.face(seen);
  };
  const undo = () => {
    const last = was[was.length - 1];
    if (!last) return;
    setWas(was.slice(0, -1));
    wear(last, 14);
  };
  const go = (s: ShelfDef) => {
    lastShelf.id = s.id;
    setId(s.id);
    setTrim(false);
    dressing?.wear(shownAt(s.id, look), mine);
    dressing?.face(s.side);
  };

  const things = shelf.things;
  // (On the shelves under it, a costume is off: they are seen as they would be.)
  const bare = UNDER.has(shelf.slot) && look.suit ? { ...look, suit: 0 } : shownAt(id, look);
  const two = shelf.id === 'tops' && TRIMMED.has(TOPS[look.top]![0]);
  const dye = shelf.dye && (two && trim ? 'trim' : shelf.dye);
  const thing = things[look[shelf.slot]]![0];
  const dyed = !!dye && thing !== 'none';

  return (
    <div
      class="wr"
      ref={root}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Your look"
      data-testid="wardrobe"
      data-shelf={id}
      data-ready={dressing && !blind ? '' : undefined}
    >
      <nav class="wr-rail" aria-label="Shelves">
        {SHELVES.map((s) => (
          <button
            key={s.id}
            aria-pressed={s.id === id}
            data-testid={`wardrobe-${s.id}`}
            onClick={() => go(s)}
          >
            <s.icon />
            <span>{s.name}</span>
          </button>
        ))}
      </nav>

      <div class="wr-stage">
        <Turned dressing={dressing}>
          <canvas
            ref={canvas}
            role="img"
            aria-label="You, as the others see you"
            data-testid="wardrobe-figure"
          />
        </Turned>
        <div class="wr-play">
          <button class="wr-dice" data-testid="wardrobe-dice" onClick={() => change(surprise(look), 14)}>
            <IconDice />
            <span>Surprise me</span>
          </button>
          <button
            class="wr-undo"
            data-testid="wardrobe-undo"
            aria-label="Undo"
            title="Undo"
            disabled={!was.length}
            onClick={undo}
          >
            <IconUndo />
          </button>
        </div>
      </div>

      <section class="wr-side" aria-label={shelf.name}>
        <header>
          <h2>{shelf.name}</h2>
          {two && (
            <div class="wr-two" role="group" aria-label="Which colour">
              {[false, true].map((t) => (
                <button
                  key={`${t}`}
                  aria-pressed={trim === t}
                  data-testid={t ? 'wardrobe-trim' : 'wardrobe-cloth'}
                  onClick={() => setTrim(t)}
                >
                  <i style={{ background: dyeOf(look[t ? 'trim' : 'topDye'], t ? '' : thing, mine) }} />
                  {t ? 'Pattern' : 'Cloth'}
                </button>
              ))}
            </div>
          )}
          <button class="wr-done" data-testid="wardrobe-done" onClick={shut}>
            <IconTick />
            <span>Done</span>
          </button>
        </header>
        {shelf.id === 'you' && (
          <Swatches
            slot="skin"
            wrap
            colours={SKINS}
            names={SKINS.map((_, n) => `Skin ${n + 1} of ${SKINS.length}`)}
            value={look.skin}
            pick={(n) => change({ ...look, skin: n })}
          />
        )}
        {dye && (
          <Swatches
            key={dye}
            slot={dye}
            off={!dyed}
            colours={
              dye === 'hairDye' ? HAIR_DYES : DYES.map((_, n) => dyeOf(n, dye === 'trim' ? '' : thing, mine))
            }
            names={dye === 'hairDye' ? HAIR_NAMES : DYE_NAMES}
            own={dye !== 'hairDye'}
            value={look[dye]}
            pick={(n) => change({ ...look, [dye]: n, ...(UNDER.has(dye) ? { suit: 0 } : {}) })}
          />
        )}
        <Cards
          key={shelf.id}
          shelf={shelf}
          look={bare}
          on={UNDER.has(shelf.slot) && look.suit ? -1 : look[shelf.slot]}
          mine={mine}
          dressing={dressing}
          pick={(n) => change(put(look, shelf.slot, n, before.current))}
        />
      </section>
    </div>
  );
}

/** Turned round by a finger, or by the arrow keys. */
function Turned({ dressing, children }: { dressing: Dressing | null; children: JSX.Element }) {
  const at = useRef<{ id: number; x: number } | null>(null);
  return (
    <div
      class="wr-turn"
      onPointerDown={(e) => {
        at.current = { id: e.pointerId, x: e.clientX };
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // (A pointer the page made up: it counts all the same.)
        }
      }}
      onPointerMove={(e) => {
        if (at.current?.id !== e.pointerId) return;
        dressing?.turn((e.clientX - at.current.x) * 0.012);
        at.current.x = e.clientX;
      }}
      onPointerUp={() => (at.current = null)}
      onPointerCancel={() => (at.current = null)}
    >
      {children}
    </div>
  );
}

function Swatches(p: {
  slot: Slot;
  colours: readonly string[];
  names: readonly string[];
  value: number;
  pick: (n: number) => void;
  /** The first is the thing's own colour, or theirs. */
  own?: boolean;
  wrap?: boolean;
  off?: boolean;
}) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = row.current?.querySelector<HTMLElement>('[aria-pressed=true]');
    if (el && !p.wrap)
      row.current!.scrollLeft = el.offsetLeft - row.current!.clientWidth / 2 + el.offsetWidth / 2;
  }, []);
  return (
    <div
      class="wr-dyes"
      ref={row}
      role="group"
      aria-label="Colour"
      data-wrap={p.wrap || undefined}
      data-off={p.off || undefined}
    >
      {p.colours.map((c, n) => (
        <button
          key={n}
          disabled={p.off}
          aria-pressed={n === p.value}
          aria-label={p.names[n]}
          title={p.names[n]}
          data-testid={`dye-${p.slot}-${n}`}
          data-own={(p.own && !n) || undefined}
          onClick={() => p.pick(n)}
        >
          <i style={{ background: c }} />
        </button>
      ))}
    </div>
  );
}

function Cards(p: {
  shelf: ShelfDef;
  look: Look;
  on: number;
  mine: string;
  dressing: Dressing | null;
  pick: (n: number) => void;
}) {
  const { shelf, look, mine, dressing } = p;
  const list = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!dressing) return;
    const px = Math.min(2, window.devicePixelRatio || 1);
    dressing.order(
      shelf.things.map((_, n) => {
        const into = list.current!.children[n]!.querySelector('canvas')!;
        const [w, h] = [Math.round(into.clientWidth * px), Math.round(into.clientHeight * px)];
        if (into.width !== w || into.height !== h) Object.assign(into, { width: w, height: h });
        const on = n === look[shelf.slot] ? look : put(look, shelf.slot, n);
        // (What is on the back is seen best without a pumpkin over it.)
        const worn = shelf.shot === 'back' ? { ...on, hat: 0 } : on;
        return {
          key: `${shelf.shot}/${w}/${mine}/${seenIn(shelf.shot, worn).join()}`,
          look: worn,
          mine,
          shot: shelf.shot,
          into,
        };
      }),
    );
  }, [dressing, shelf, look, mine]);
  // What they have on is in sight.
  useEffect(() => {
    const el = list.current?.querySelector<HTMLElement>('[aria-pressed=true]');
    if (el) list.current!.scrollTop = el.offsetTop - list.current!.clientHeight / 2 + el.offsetHeight / 2;
  }, []);
  return (
    <div class="wr-cards" ref={list} data-testid="wardrobe-cards">
      {shelf.things.map(([id, name], n) => (
        <button
          key={id}
          aria-pressed={n === p.on}
          data-testid={`look-${shelf.slot}-${id}`}
          onClick={() => p.pick(n)}
        >
          <canvas />
          <span>{name}</span>
        </button>
      ))}
    </div>
  );
}

/** What of a look is in such a picture: a card whose picture would be the same isn't drawn again. */
function seenIn(shot: Shot, look: Look): number[] {
  const l =
    shot === 'head'
      ? {
          ...look,
          top: 0,
          topDye: 0,
          trim: 0,
          legs: 0,
          legsDye: 0,
          shoes: 0,
          shoeDye: 0,
          back: 0,
          backDye: 0,
        }
      : look;
  return listOf(l);
}
