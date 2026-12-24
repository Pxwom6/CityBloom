import { useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks';
import { useGame } from '../hooks';
import { IconBack } from '../icons';
import { Hands, keep, kept } from './hands';
import { RoomStage } from './stage';

/**
 * Inside a building (docs/plans/inside.md): the room fills the screen, with as little over it as can be. The way
 * out is always there; a name hangs over everybody; what is in reach has a button.
 */

/** Has this player walked, and looked round, before? */
const TOLD = 'citybloom.insideTold';

const byTouch = (): boolean => matchMedia('(pointer: coarse)').matches;

export function RoomScreen() {
  const game = useGame();
  const [, draw] = useReducer((n: number) => n + 1, 0);
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const free = useRef<HTMLDivElement>(null);
  const over = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLSpanElement>(null);
  const stick = useRef<HTMLDivElement>(null);
  const hands = useRef<Hands | null>(null);
  const [told, setTold] = useState(() => kept(TOLD) === '1');
  /** Asked for again, by the question mark: it stays until it is pressed once more. */
  const [asked, setAsked] = useState(false);
  const [side, setSide] = useState<'left' | 'right'>('left');
  const touch = useMemo(byTouch, []);

  const on = game.insideOn;
  const stage = useMemo(() => (on ? new RoomStage(game, on) : null), [on]);
  const leave = () => game.comeOut();

  useEffect(() => {
    if (!stage) return;
    const el = root.current!;
    stage.subscribe(() => draw(0));
    stage.onOut = leave;
    stage.attach(canvas.current!);
    const h = (hands.current = new Hands(canvas.current!, stage));
    setSide(h.side);
    const fit = () => {
      const all = el.getBoundingClientRect();
      const f = free.current!.getBoundingClientRect();
      stage.bar = free.current!.previousElementSibling!.getBoundingClientRect().bottom - all.top;
      stage.place(all.width, all.height, {
        x: f.left - all.left,
        y: f.top - all.top,
        w: Math.max(80, f.width),
        h: Math.max(80, f.height),
      });
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    watch.observe(free.current!);
    h.onStick = () => {
      const s = h.stick;
      const base = stick.current;
      if (base) {
        base.toggleAttribute('data-held', !!s);
        base.style.transform = s
          ? `translate(${s.x - base.offsetLeft - 48}px, ${s.y - base.offsetTop - 48}px)`
          : '';
      }
      if (knob.current) knob.current.style.transform = s ? `translate(${s.dx}px, ${s.dy}px)` : '';
    };
    stage.onFrame = () => follow(stage, over.current, bubble.current);
    game.insideProbe = () => stage.state();
    void stage.enter();
    el.focus({ preventScroll: true });
    return () => {
      watch.disconnect();
      h.stop();
      hands.current = null;
      game.insideProbe = null;
      stage.leave();
    };
  }, [stage]);

  // The words on how to walk go once they have.
  useEffect(() => {
    if (told || !stage) return;
    const t = setInterval(() => {
      if ((stage.walker?.far ?? 0) < 2.5) return;
      keep(TOLD, '1');
      setTold(true);
    }, 400);
    return () => clearInterval(t);
  }, [told, stage]);

  if (!stage) return null;
  const { site, phase, said } = stage;
  const words = stage.handWords;
  const name = site ? (stage.own ? stage.opened!.recipe.name : site.name) : '';
  const swap = () => {
    const to = side === 'left' ? 'right' : 'left';
    hands.current?.setSide(to);
    setSide(to);
  };

  return (
    <div
      class="ins"
      ref={root}
      tabIndex={-1}
      role="dialog"
      aria-label={name || 'Inside'}
      data-testid="inside"
      data-phase={phase}
      data-side={side}
      data-touch={touch || undefined}
    >
      <div ref={canvas} class="ins-canvas" data-testid="inside-canvas" />
      <div class="ins-over" ref={over} aria-hidden="true">
        {phase === 'open' &&
          stage.people.map((p) => (
            <span key={p.key} class="ins-name" data-who={p.key}>
              {p.guest.person.first}
            </span>
          ))}
      </div>
      {said && (
        <div class="ins-said" ref={bubble} key={said.n} role="status" data-testid="inside-said">
          {said.title && <b>{said.title}</b>}
          <span>{said.text}</span>
        </div>
      )}

      <header class="ins-top">
        <button class="ins-out" data-testid="inside-out" onClick={leave}>
          <IconBack />
          <span>Out</span>
        </button>
        {site && phase === 'open' && (
          <div class="ins-plate">
            <h2 data-testid="inside-name">{name}</h2>
            <p data-testid="inside-under">{stage.underName}</p>
          </div>
        )}
        <div class="ins-gap" />
        {site && site.doors > 1 && phase === 'open' && (
          <button class="ins-next" data-testid="inside-next" onClick={() => void stage.enter(site.door + 1)}>
            <span>Next door</span>
            <small>
              {site.door + 1} of {site.doors}
            </small>
          </button>
        )}
        {phase === 'open' && (
          <button
            class="ins-help"
            data-testid="inside-help"
            aria-label="How to walk about"
            aria-expanded={asked || !told}
            onClick={() => {
              if (told) return setAsked(!asked);
              keep(TOLD, '1');
              setTold(true);
            }}
          >
            ?
          </button>
        )}
      </header>
      <div class="ins-free" ref={free} />

      {touch && phase === 'open' && (
        <div class="ins-stick" ref={stick} aria-hidden="true" data-testid="inside-stick">
          <span ref={knob} />
        </div>
      )}
      {phase === 'open' && (
        <div class="ins-foot">
          {(!told || asked) && (
            <p class="ins-how" data-testid="inside-how">
              {touch ? (
                <>
                  <span>
                    Drag {side === 'left' ? 'on the left' : 'on the right'} to walk, on the other side to look
                    round. Tap anything.
                  </span>
                  <button data-testid="inside-swap" onClick={swap}>
                    Other hand
                  </button>
                </>
              ) : (
                <span>
                  <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> or the arrows walk, <kbd>E</kbd> uses
                  what’s near. Drag to look round, click anything.
                </span>
              )}
            </p>
          )}
          {words && (
            <button class="ins-act" data-testid="inside-act" onClick={() => stage.act()}>
              {words}
              {!touch && <kbd>E</kbd>}
            </button>
          )}
        </div>
      )}
      {phase === 'coming' && (
        <p class="ins-wait" role="status">
          Knock, knock…
        </p>
      )}
      {(phase === 'shut' || phase === 'blind') && (
        <div class="ins-shut" data-testid="inside-shut">
          <p>{stage.why}</p>
          <button onClick={leave}>Back out</button>
        </div>
      )}
    </div>
  );
}

/** Names over heads and the line somebody says, moved each frame; of two names in one place, the nearer shows. */
function follow(stage: RoomStage, over: HTMLElement | null, bubble: HTMLElement | null): void {
  // What is said, over whoever says it, and kept on the screen…
  let said: { x0: number; x1: number; y0: number; y1: number } | null = null;
  const p = bubble && stage.said ? stage.over(stage.said.over) : null;
  if (bubble && p) {
    const { x, y, w, h } = stage.free;
    const half = bubble.offsetWidth / 2 + 4;
    const tall = bubble.offsetHeight;
    const left = Math.min(x + w - half, Math.max(x + half, p[0]));
    // (Under the buttons, where the room goes up between them.)
    const top = Math.min(y + h - 8, Math.max(Math.max(y, stage.bar) + tall + 4, p[1] - 4));
    bubble.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px) translate(-50%, -100%)`;
    bubble.style.setProperty(
      '--tail',
      `${Math.max(-half + 24, Math.min(half - 24, p[0] - left)).toFixed(1)}px`,
    );
    bubble.style.visibility = 'visible';
    said = { x0: left - half, x1: left + half, y0: top - tall, y1: top };
  }
  // …and the names it leaves room for.
  if (over) {
    const put: [number, number][] = [];
    const tags = [...over.children] as HTMLElement[];
    const at = tags.map((el) => stage.over({ who: el.dataset.who! }));
    const talking = stage.said && 'who' in stage.said.over ? stage.said.over.who : null;
    const order = tags.map((_, i) => i).sort((a, b) => (at[b]?.[1] ?? 0) - (at[a]?.[1] ?? 0));
    for (const i of order) {
      const [el, p] = [tags[i]!, at[i]];
      const hidden =
        !p ||
        el.dataset.who === talking ||
        (said && p[0] > said.x0 - 18 && p[0] < said.x1 + 18 && p[1] > said.y0 && p[1] - 18 < said.y1) ||
        put.some(([x, y]) => Math.abs(x - p[0]) < 46 && Math.abs(y - p[1]) < 19);
      el.style.opacity = hidden ? '0' : '1';
      if (!p) continue;
      el.style.transform = `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px) translate(-50%, -100%)`;
      if (!hidden) put.push(p);
    }
  }
}
