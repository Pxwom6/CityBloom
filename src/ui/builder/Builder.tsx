import { useEffect, useMemo, useReducer, useRef } from 'preact/hooks';
import type { JSX } from 'preact';
import { asItStands } from '../../builder/stands';
import { fromCode } from '../../builder/code';
import { cardWide, pictureIn, rowsIn, trayRoom, type Screen } from '../../builder/room';
import { fromText } from '../../builder/text';
import { surprise } from '../../builder/surprise';
import { letterKey } from '../../client/keys';
import { readDesignFile, unpackRecipes } from '../../models/kit/pack';
import { useGame, useOwnPress } from '../hooks';
import { IconBack, IconDice, IconMove, IconRedo, IconSun, IconTick, IconTrash, IconUndo } from '../icons';
import { Coach } from './Coach';
import { Looking } from './Code';
import { Fingers } from './fingers';
import { Finish } from './Finish';
import { Front, newSeed } from './Front';
import { Grip } from './Grip';
import {
  IconCopy,
  IconFloor,
  IconMinus,
  IconMirror,
  IconMoon,
  IconPaint,
  IconPlot,
  IconRepeat,
  IconSize,
  IconTurn,
  IconWhole,
} from './icons';
import { Panel } from './Panels';
import { Studio, type PanelId } from './studio';
import { Tray } from './Tray';

type Icon = (p: JSX.SVGAttributes<SVGSVGElement>) => JSX.Element;

/** The builder, over the whole screen: its front page, or a building on its plot with the tray of pieces. */
export function BuilderScreen() {
  const game = useGame();
  const [, draw] = useReducer((n: number) => n + 1, 0);
  const studio = useMemo(() => new Studio(game), [game]);
  useEffect(() => studio.subscribe(() => draw(0)), [studio]);
  useEffect(() => {
    const on = game.builderOn;
    game.builderOn = null;
    if (on && 'code' in on) {
      const got = fromCode(on.code);
      if ('recipe' in got) studio.look(got.recipe);
      else {
        studio.code = got.why;
        studio.notify();
      }
    } else if (on && 'target' in on) {
      const design = 'design' in on && unpackRecipes(readDesignFile(on.design.file))[on.design.i];
      const r = 'text' in on ? fromText(on.text) : design ? asItStands(design, on.design.copies) : null;
      if (r) studio.begin(r, on.name || r.name, on.target, on.civic ?? null);
    } else if (on)
      void game.works.ready.then(() => {
        const w = game.works.get(on.work);
        if (w) studio.carryOn(w, on.civic ?? null);
      });
    // (Learn's lesson goes on as it opens, and as it closes.)
    studio.notify();
    return () => {
      studio.dispose();
      if (studio.lesson) game.tutorial.check();
    };
  }, [studio]);
  // The page may go without a word: what is there is kept each time it is put away.
  useEffect(() => {
    const away = () => {
      if (document.visibilityState !== 'hidden') return void studio.catchUp();
      studio.letGo();
      void studio.keepNow();
    };
    const back = () => void studio.catchUp();
    document.addEventListener('visibilitychange', away);
    window.addEventListener('pagehide', away);
    // (Two windows side by side are both in sight.)
    window.addEventListener('focus', back);
    return () => {
      document.removeEventListener('visibilitychange', away);
      window.removeEventListener('pagehide', away);
      window.removeEventListener('focus', back);
    };
  }, [studio]);
  const leave = () => game.closeScreen();
  return (
    <div class="bld" data-testid="builder" data-night={!!studio.session && studio.night}>
      {studio.session ? <Desk studio={studio} leave={leave} /> : <Front studio={studio} leave={leave} />}
    </div>
  );
}

/** The interface's size, px (16 as designed). */
const remOf = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;

function Desk({ studio, leave }: { studio: Studio; leave: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const under = useRef<HTMLDivElement>(null);
  /** Lay it out again: the tray at this height, or where it stands by itself. */
  const lay = useRef<(tray?: number) => [low: number, high: number]>(() => [0, 0]);
  const s = studio.session!;

  useEffect(() => {
    const el = root.current!;
    studio.attach(canvas.current!);
    const fingers = new Fingers(canvas.current!, studio);
    const fit = () => {
      const all = el.getBoundingClientRect();
      const free = stage.current!.getBoundingClientRect();
      studio.place(all.width, all.height, {
        x: free.left - all.left,
        y: free.top - all.top,
        w: Math.max(80, free.width),
        h: Math.max(80, free.height),
      });
    };
    // Tall: the tray under the view. Wide: beside it.
    const shape = () => {
      const { width, height } = el.getBoundingClientRect();
      el.dataset.shape = width < height ? 'tall' : 'wide';
      // A small phone, or big words: the buttons stand closer together, with no room between them for a name.
      const rem = remOf();
      const tight = width < height ? width < 246 + 9 * rem : stage.current!.offsetWidth < 232 + 15 * rem;
      el.toggleAttribute('data-tight', tight);
      lay.current();
      fit();
    };
    lay.current = (tray) => {
      const { width: w, height: h } = el.getBoundingClientRect();
      const part = (q: string) => el.querySelector<HTMLElement>(q)?.offsetHeight ?? 0;
      const rem = remOf();
      const foot = parseFloat(getComputedStyle(under.current!).paddingBottom) || 0;
      const room: Screen = { w, h, top: part('.bld-top'), bar: part('.bld-bar'), foot, scale: rem / 16 };
      const { low, high } = trayRoom(room);
      const px = tray === undefined ? (studio.roomy ? high : low) : Math.min(high, Math.max(low, tray));
      el.style.setProperty('--under', `${px}px`);
      el.style.setProperty('--rows', String(rowsIn(px, room)));
      el.style.setProperty('--picture', `${pictureIn(px, room)}px`);
      el.style.setProperty('--card', `${cardWide(w, room.scale)}px`);
      return [low, high];
    };
    shape();
    // (The stage's own size says only where the view is: laying it all out for that would go round and round.)
    const watches = [new ResizeObserver(shape), new ResizeObserver(fit)] as const;
    watches[0].observe(el);
    watches[1].observe(stage.current!);
    studio.notify();
    return () => {
      for (const w of watches) w.disconnect();
      fingers.stop();
      studio.detach();
    };
  }, [studio]);

  // The bar comes with the first change that is the player's to make.
  useEffect(() => void lay.current(), [studio.looking]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return;
      const z = studio.session;
      if (!z) return;
      const done = () => {
        e.preventDefault();
        e.stopPropagation();
      };
      if (e.code === 'Escape') return (void studio.back(), done());
      if (studio.finishing || (studio.looking && !/^Arrow/.test(e.code))) return;
      const cmd = e.metaKey || e.ctrlKey;
      const letter = cmd ? letterKey(e) : null;
      if (letter === 'KeyZ') {
        if (e.shiftKey) z.redo();
        else z.undo();
        return done();
      }
      if (letter === 'KeyY') return (z.redo(), done());
      if (letter === 'KeyD') return (void z.copy(), done());
      if (cmd || e.altKey) return;
      const eye = studio.view?.eye() ?? [0, -1];
      const arrows: Record<string, [number, number]> = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, 1],
        ArrowDown: [0, -1],
      };
      const way = arrows[e.code];
      // (With a tab or a radio in focus the arrows are its own.)
      if (way && !/^(tab|radio)$/.test(t.getAttribute('role') ?? '')) {
        if (z.i >= 0) z.nudge(way[0], way[1], eye);
        else studio.view?.quarter(-way[0] * (Math.PI / 8));
        return done();
      }
      if (z.i < 0) return;
      if (e.code === 'Delete' || e.code === 'Backspace') return (void z.remove(), done());
      if (e.code === 'KeyR') return (void z.turn(), done());
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [studio]);

  const ownPress = useOwnPress(s);
  const { panel } = studio;
  // (The pieces come up where Keep it was, under a friend's building. The shelves, where the way back from a panel was,
  // are often what is wanted next, and quickly.)
  const ownUnder = useOwnPress(studio.looking);
  const pull = (up: boolean) => {
    studio.roomy = up;
    lay.current();
    studio.notify();
  };
  return (
    <div
      class="bld-desk"
      ref={root}
      data-shape="tall"
      data-hand={s.i >= 0}
      data-looking={studio.looking}
      onClickCapture={ownPress}
    >
      <canvas
        ref={canvas}
        class="bld-canvas"
        data-testid="builder-canvas"
        aria-label="Your building. Drag to turn it round."
      />
      <div class="bld-top">
        <button
          class="bld-round"
          aria-label="Back"
          data-testid="builder-back"
          onClick={() => void studio.leave()}
        >
          <IconBack />
        </button>
        {!studio.looking && (
          <>
            <button
              class="bld-round"
              aria-label="Undo"
              data-testid="builder-undo"
              disabled={!s.canUndo}
              onClick={s.undo}
            >
              <IconUndo />
            </button>
            <button
              class="bld-round"
              aria-label="Redo"
              data-testid="builder-redo"
              disabled={!s.canRedo}
              onClick={s.redo}
            >
              <IconRedo />
            </button>
          </>
        )}
        <span class="bld-gap">
          {s.i >= 0 && !s.carrying && (
            <button
              class="bld-chip"
              data-testid="builder-chip"
              aria-label={`Let go of the ${s.nameOf().toLowerCase()}`}
              onClick={() => s.select(-1)}
            >
              {s.nameOf()} <span aria-hidden="true">×</span>
            </button>
          )}
        </span>
        <button
          class="bld-round"
          aria-label="See all of it"
          title="See all of it"
          data-testid="builder-frame"
          onClick={() => studio.frame()}
        >
          <IconWhole />
        </button>
        <button
          class="bld-round"
          aria-label={studio.night ? 'By day' : 'By night'}
          title={studio.night ? 'By day' : 'By night'}
          aria-pressed={studio.night}
          data-testid="builder-night"
          onClick={() => studio.setNight(!studio.night)}
        >
          {studio.night ? <IconSun /> : <IconMoon />}
        </button>
        {!studio.looking && (
          <button
            class="bld-done"
            data-testid="builder-done"
            disabled={s.empty}
            onClick={() => studio.finish()}
          >
            <IconTick />
            Done
          </button>
        )}
      </div>
      <div class="bld-stage" ref={stage}>
        {studio.lesson && <Coach />}
        {studio.blind && <p class="bld-blind">This device can’t draw the builder.</p>}
        <Room studio={studio} />
        {studio.note && (
          <p class="bld-note" role="status" key={studio.note.n} data-testid="builder-note">
            {studio.note.text}
          </p>
        )}
        {s.empty && !studio.note && !s.carrying && !studio.lesson && (
          <p class="bld-note bld-hello" data-testid="builder-hello">
            Tap a wall block to begin
          </p>
        )}
      </div>
      {!studio.looking && <Bar studio={studio} />}
      {!studio.looking && (
        <Grip
          up={studio.roomy}
          height={() => under.current!.offsetHeight}
          lay={(px) => lay.current(px)}
          pull={pull}
        />
      )}
      <div class="bld-under" ref={under} onClickCapture={ownUnder}>
        {studio.looking ? (
          <Looking studio={studio} />
        ) : panel ? (
          <Panel key={panel} studio={studio} />
        ) : (
          <Tray studio={studio} />
        )}
      </div>
      {studio.finishing && <Finish studio={studio} leave={leave} />}
    </div>
  );
}

/** How much the plot can still take: a quiet bar, with words when it is nearly full. */
function Room({ studio }: { studio: Studio }) {
  const { full } = studio.session!.meter;
  if (full < 0.6) return null;
  const words = full > 1 ? 'Too full' : full > 0.94 ? 'Full' : full > 0.8 ? 'Nearly full' : '';
  return (
    <div
      class="bld-room"
      data-testid="builder-room"
      role="meter"
      aria-label="Room on the plot"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.min(100, Math.round(full * 100))}
      data-full={full > 0.94}
    >
      <i style={{ '--f': Math.min(1, full) }} />
      {words}
    </div>
  );
}

function BarButton(p: {
  icon: Icon;
  label: string;
  id: string;
  on?: boolean;
  bad?: boolean;
  disabled?: boolean;
  title?: string;
  go: () => void;
}) {
  const Pic = p.icon;
  return (
    <button
      class={p.bad ? 'bad' : ''}
      aria-pressed={p.on}
      disabled={p.disabled}
      title={p.title}
      data-testid={`builder-${p.id}`}
      onClick={p.go}
    >
      <Pic />
      <span>{p.label}</span>
    </button>
  );
}

/** What can be done: to the piece in hand, or to the whole building. */
function Bar({ studio }: { studio: Studio }) {
  const s = studio.session!;
  const panel = (id: PanelId) => ({ on: studio.panel === id, go: () => studio.open(id) });
  const ownPress = useOwnPress(s.i < 0);
  if (s.i < 0)
    return (
      <div
        class="bld-bar"
        role="toolbar"
        aria-label="The whole building"
        data-testid="builder-bar"
        onClickCapture={ownPress}
      >
        <BarButton icon={IconFloor} label="Add floor" id="floor" disabled={s.empty} go={() => s.floor(1)} />
        <BarButton
          icon={IconMinus}
          label="Floor off"
          id="floor-off"
          disabled={s.empty}
          go={() => s.floor(-1)}
        />
        <BarButton icon={IconPaint} label="Paint" id="paint" {...panel('paint')} />
        <BarButton icon={IconPlot} label="Plot" id="plot" {...panel('plot')} />
        <BarButton
          icon={IconDice}
          label="Surprise"
          id="surprise"
          title="Another building in place of this one (undo brings yours back)"
          go={() => {
            s.replace(surprise(newSeed(), s.kept));
            studio.frame();
            studio.play('pop');
          }}
        />
      </div>
    );
  return (
    <div
      class="bld-bar"
      role="toolbar"
      aria-label={s.nameOf()}
      data-testid="builder-bar"
      onClickCapture={ownPress}
    >
      <BarButton icon={IconSize} label="Size" id="size" {...panel('size')} />
      <BarButton icon={IconPaint} label="Colour" id="colour" {...panel('colour')} />
      <BarButton icon={IconTurn} label="Turn" id="turn" go={s.turn} />
      <BarButton icon={IconMove} label="Move" id="move" {...panel('move')} />
      <BarButton icon={IconCopy} label="Copy" id="copy" go={s.copy} />
      <BarButton icon={IconRepeat} label="More" id="repeat" {...panel('repeat')} />
      <BarButton icon={IconMirror} label="Mirror" id="mirror" go={s.mirror} />
      <BarButton
        icon={IconTrash}
        label="Delete"
        id="delete"
        bad
        go={() => {
          s.remove();
          studio.play('bulldoze');
        }}
      />
    </div>
  );
}
