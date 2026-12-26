import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks';
import { MATES } from '../../client/streetMates';
import type { Bell } from '../../inside/census';
import { useGame, useGameUpdates } from '../hooks';
import { tapsOfAnyFinger } from '../taps';
import { IconBack } from '../icons';
import { IconDance, IconJump, IconWave } from '../street/icons';
import { Hands, keep, kept } from './hands';
import { RoomStage } from './stage';

/**
 * Inside a building (docs/plans/inside.md): the room fills the screen, with as little over it as can be. The way
 * out is always there; a name hangs over everybody; what is in reach has a button. Whoever walked in from the street
 * finds the stick and the buttons where they were out there.
 */

/** Has this player walked, and looked round, before? */
const TOLD = 'citybloom.insideTold';
/** How long the room takes to fade in, and out into the street (ms); `inside.css` has the same. */
const FADE = 240;

const byTouch = (): boolean => matchMedia('(pointer: coarse)').matches;
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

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
  const [told, setTold] = useState(() => kept(TOLD) === '1');
  /** Asked for again, by the question mark: it stays until it is pressed once more. */
  const [asked, setAsked] = useState(false);
  const touch = useMemo(byTouch, []);

  const on = game.insideOn;
  const stage = useMemo(() => (on ? new RoomStage(game, on) : null), [on]);
  const leave = () => game.comeOut();

  useEffect(() => {
    if (!stage || !on) return;
    const el = root.current!;
    const taps = tapsOfAnyFinger(el);
    let [over_, resting] = [false, 0];
    stage.subscribe(() => draw(0));
    stage.onOut = leave;
    stage.attach(canvas.current!);
    const h = new Hands(canvas.current!, stage);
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
    let drawn = false;
    stage.onFrame = () => {
      follow(stage, over.current, bubble.current);
      if (stage.phase !== 'open') return void (drawn = false);
      if (drawn) return;
      drawn = true;
      // (The first of it is there: it comes up softly over the street, and then the city needn't be drawn.)
      el.style.setProperty('--ins-back', stage.tone);
      el.dataset.drawn = '';
      on.entered?.(stage.behind);
      resting ||= window.setTimeout(() => !over_ && game.renderer.rest(true), FADE + 60);
    };
    game.insideProbe = (finger) => stage.state(finger);
    game.insideLeave = async () => {
      if (over_) return;
      over_ = true;
      clearTimeout(resting);
      h.stop();
      // Their feet are on the pavement before the room has gone: the street is there under it as it fades.
      game.renderer.rest(false);
      stage.out();
      if (el.dataset.drawn === '') {
        await game.renderer.drawn(2);
        el.dataset.gone = '';
        if (!game.lessMotion) await wait(FADE);
      }
      if (game.insideOn === on && game.screen === 'inside') game.closeScreen();
    };
    void stage.enter();
    el.focus({ preventScroll: true });
    return () => {
      over_ = true;
      clearTimeout(resting);
      watch.disconnect();
      taps();
      h.stop();
      game.insideProbe = game.insideLeave = null;
      game.renderer.rest(false);
      stage.leave();
    };
  }, [stage]);

  // The words go once they have used something, or, for somebody who has never walked before, once they have.
  useEffect(() => {
    if (told || !stage) return;
    const t = setInterval(() => {
      const walked = !game.settings.streetCard && (stage.walker?.gone ?? 0) >= 2.5;
      if (!walked && !stage.said) return;
      keep(TOLD, '1');
      setTold(true);
    }, 400);
    return () => clearInterval(t);
  }, [told, stage]);

  if (!stage) return null;
  const { site, phase, said } = stage;
  const words = stage.handWords;
  const name = site ? stage.name : '';
  const side = game.settings.leftHanded ? 'right' : 'left';
  const swap = () => {
    game.updateSettings({ leftHanded: !game.settings.leftHanded });
    draw(0);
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
      data-foot={stage.onFoot || undefined}
      data-calm={game.lessMotion || undefined}
    >
      <div class="ins-back" />
      <div ref={canvas} class="ins-canvas" data-testid="inside-canvas" />
      <div class="ins-over" ref={over} aria-hidden="true">
        {phase === 'open' &&
          stage.people.map((p) => (
            <span key={p.key} class="ins-at" data-who={p.key}>
              <span class="ins-name">{p.guest.person.first}</span>
            </span>
          ))}
        {phase === 'open' && <Friends stage={stage} />}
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
        {phase === 'open' && <Mates stage={stage} />}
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
      {phase === 'open' && (!told || asked) && (
        <div class="ins-foot">
          <p class="ins-how" data-testid="inside-how">
            {touch ? (
              <>
                <span>
                  {/* (Whoever walked in from the street knows their thumbs: what is new is what is in here.) */}
                  {!game.settings.streetCard && 'Push the stick to walk. '}
                  <b>Tap anything!</b>
                </span>
                <button data-testid="inside-swap" onClick={swap}>
                  Walk with the other thumb
                </button>
              </>
            ) : (
              <span>
                <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> walk, <kbd>G</kbd> uses what’s near. Drag
                to look round, click anything.
              </span>
            )}
          </p>
        </div>
      )}
      {phase === 'open' && (
        <div class="ins-hands">
          {words && (
            <Press class="ins-act" id="inside-act" on={() => stage.controls.press('enter')}>
              <span>{words}</span>
              {!touch && <kbd>G</kbd>}
            </Press>
          )}
          <div class="ins-row">
            {!!stage.company?.others && (
              <>
                <Press
                  class={`ins-small${stage.dancing ? ' ins-on' : stage.asked ? ' ins-asked' : ''}`}
                  id="inside-dance"
                  label="Dance"
                  on={() => stage.dance()}
                >
                  <IconDance />
                </Press>
                <Press class="ins-small" id="inside-wave" label="Wave" on={() => stage.wave()}>
                  <IconWave />
                </Press>
              </>
            )}
            {touch && (
              <Press class="ins-jump" id="inside-jump" label="Jump" on={() => stage.controls.press('jump')}>
                <IconJump />
              </Press>
            )}
          </div>
        </div>
      )}
      {phase === 'coming' && (
        <p class="ins-wait" role="status">
          Knock, knock…
        </p>
      )}
      {phase === 'bells' && (
        <Bells bells={stage.bells} mates={(n) => stage.matesAt(n)} ring={(n) => void stage.enter(n)} />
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

/** Friends' names over their heads, in their colours, and what somebody has just sent over it. */
function Friends({ stage }: { stage: RoomStage }) {
  const { here } = useGame().mates;
  const c = stage.company;
  if (!c || !here) return null;
  const mine = c.emotes.get('you');
  return (
    <>
      {[...c.here.values()].map((f) => {
        const sent = c.emotes.get(f.key);
        return (
          <span
            key={f.key}
            class="ins-at"
            data-who={f.key}
            data-gone={f.state !== 'in' || f.away || undefined}
          >
            <span
              class="ins-name ins-mate"
              data-testid={`inside-mate-${f.of.id}`}
              style={{ '--player': here.colour(f.of.id) }}
            >
              {here.name(f.of.id)}
              {sent && (
                <i key={sent.at} class="ins-emote">
                  {sent.what}
                </i>
              )}
            </span>
          </span>
        );
      })}
      {mine && (
        <span key="you" class="ins-at" data-who="you">
          <span class="ins-name ins-you">
            <i key={mine.at} class="ins-emote">
              {mine.what}
            </i>
          </span>
        </span>
      )}
    </>
  );
}

/** The friends' button and panel in a room (a part of the game that comes with the first friend). */
function Mates({ stage }: { stage: RoomStage }) {
  const game = useGameUpdates(400);
  const { here } = game.mates;
  const part = MATES.here;
  return part && here ? <part.MatesInRoom mates={here} stage={stage} /> : null;
}

/** A button that answers as it is touched, whatever the other thumb is doing (a phone clicks with one finger only). */
function Press(p: {
  class: string;
  id: string;
  label?: string;
  on: () => void;
  children: ComponentChildren;
}) {
  const last = useRef(-Infinity);
  return (
    <button
      type="button"
      data-now
      class={p.class}
      data-testid={p.id}
      aria-label={p.label}
      onPointerDown={(e) => {
        e.preventDefault();
        last.current = performance.now();
        p.on();
      }}
      // (However long it was held, it was one press.)
      onPointerUp={() => (last.current = performance.now())}
      // (Enter on it, or a reader's own press: no finger went down first.)
      onClick={() => performance.now() - last.current > 900 && p.on()}
    >
      {p.children}
    </button>
  );
}

const isIn = (b: Bell): string =>
  !b.home ? 'Nobody in' : b.asleep ? 'In bed' : b.people === 1 ? 'In' : `${b.home} in`;

/** The bells by the front door of a block of flats: whose it is, and a light where somebody is in. */
function Bells({
  bells,
  mates,
  ring,
}: {
  bells: readonly Bell[];
  /** "Sam is in here", for a bell with a friend behind it. */
  mates: (n: number) => string | null;
  ring: (n: number) => void;
}) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus({ preventScroll: true }), []);
  const friends = bells.map((b) => mates(b.n));
  const met = friends.findIndex((w) => w);
  const at =
    met >= 0
      ? met
      : Math.max(
          0,
          bells.findIndex((b) => b.home && !b.asleep),
        );
  return (
    <section class="ins-bells" data-testid="inside-bells" aria-label="Whose bell?">
      <h2>Whose bell?</h2>
      <ul>
        {bells.map((b, k) => (
          <li key={b.n}>
            <button
              ref={k === at ? first : undefined}
              data-testid={`bell-${b.n}`}
              data-in={friends[k] ? 'mate' : b.home ? (b.asleep ? 'bed' : 'up') : undefined}
              onClick={() => ring(b.n)}
            >
              <i aria-hidden="true">{b.n + 1}</i>
              <span>
                <b>{b.family}</b>
                <small>{friends[k] ?? isIn(b)}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Names are moved no more often than this (ms), every other frame of sixty: it makes the browser look at its page again,
 * which costs more than moving everybody in the room does.
 */
const EVERY = 24;
let moved = 0;
/** How each name has been put on the page. */
const shown = new WeakMap<HTMLElement, { hidden: boolean; place?: string }>();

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
  const now = performance.now();
  if (over?.childElementCount && now - moved > EVERY) {
    moved = now;
    const put: [number, number][] = [];
    const tags = [...over.children] as HTMLElement[];
    const at = tags.map((el) => stage.over({ who: el.dataset.who! }));
    const talking = stage.said && 'who' in stage.said.over ? stage.said.over.who : null;
    // (Friends first, then whoever is nearer: the names of the townspeople give way.)
    const mates = tags.map((el) => (/^(mate|you)/.test(el.dataset.who!) ? 1 : 0));
    const mate = (i: number) => mates[i]!;
    const order = tags
      .map((_, i) => i)
      .sort((a, b) => mate(b) - mate(a) || (at[b]?.[1] ?? 0) - (at[a]?.[1] ?? 0));
    for (const i of order) {
      const [el, p] = [tags[i]!, at[i]];
      const you = el.dataset.who === 'you';
      // (Two friends side by side: one name over the other, rather than none.)
      const over = (q: [number, number]) =>
        put.some(([x, y]) => Math.abs(x - q[0]) < 58 && Math.abs(y - q[1]) < 23);
      if (p && mate(i) && !you) for (let n = 0; n < 4 && over(p); n++) p[1] -= 24;
      const hidden =
        !p ||
        el.dataset.gone !== undefined ||
        el.dataset.who === talking ||
        (said && p[0] > said.x0 - 18 && p[0] < said.x1 + 18 && p[1] > said.y0 && p[1] - 18 < said.y1) ||
        put.some(([x, y]) => Math.abs(x - p[0]) < 46 && Math.abs(y - p[1]) < 19);
      const was = shown.get(el);
      // (Styles are dear: one is set only when it is another. A name that isn't seen stays where it is.)
      if (was?.hidden !== hidden) (el.firstElementChild as HTMLElement).style.opacity = hidden ? '0' : '1';
      let place = was?.place;
      if (p && !hidden) {
        if (!you) put.push(p);
        place = `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px) translate(-50%, -100%)`;
        if (place !== was?.place) el.style.transform = place;
      }
      if (was) Object.assign(was, { hidden, place });
      else shown.set(el, { hidden, place });
    }
  }
}
