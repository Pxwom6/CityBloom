import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { typingIn } from '../../client/keys';
import type { Press } from '../../street/controls';
import type { Street } from '../../street/street';
import { useGameUpdates } from '../hooks';
import { tapsOfAnyFinger } from '../taps';
import { loneFinger } from '../touch';
import { IconTop } from '../look/icons';
import { openWardrobe } from '../look/open';
import { IconWheel } from '../icons';
import { FirstWords } from './StreetCard';
import { IconBrake, IconGo, IconHorn, IconJump, IconSnap, IconSqueeze, IconUp, IconWave } from './icons';

/** How far the thumb goes from where it landed to the stick's edge (px), and how far past it the stick comes along. */
const EDGE = 52;
const DRAG = 1.2;
/** Radians the view turns for each px a thumb or a mouse goes. */
const LOOK = { touch: 0.0058, mouse: 0.0034, locked: 0.0026 };
/** Less than this far and this long is a tap (px, ms). */
const TAP = { far: 9, long: 260 };

const coarse = () => matchMedia('(pointer: coarse)').matches;

/** Down in the street (src/street): the view takes every finger, and only what the player needs is over it. */
export function StreetView() {
  const game = useGameUpdates(120);
  const s = game.street;
  const [touch, setTouch] = useState(coarse);
  const root = useRef<HTMLDivElement>(null);
  // (The friends' buttons and cards are beside it, in the same place.)
  useLayoutEffect(() => {
    const over = root.current?.parentElement;
    return over ? tapsOfAnyFinger(over) : undefined;
  }, [!!s]);
  if (!s) return null;
  // At a door, and behind it, nothing of the street's is over the view.
  const bare = s.indoors.away;
  // The first time, their two thumbs before anything else: the rest comes once they have walked.
  const first = s.firsts.is('walk');
  return (
    <div
      class="street-view"
      ref={root}
      data-testid="street"
      data-phase={s.phase}
      data-touch={touch ? '' : undefined}
      data-hand={game.settings.leftHanded ? 'left' : 'right'}
      data-driving={s.car || s.guest ? '' : undefined}
    >
      <Pad street={s} touched={setTouch} />
      <Keys street={s} />
      {!bare && <StreetSign street={s} />}
      <Said street={s} />
      {s.phase === 'on' && !first && !bare && (
        <div class="street-parts">{s.parts.map((p, k) => p.View && <p.View key={k} street={s} />)}</div>
      )}
      {performance.now() - s.flash < 400 && <div class="street-flash" key={s.flash} />}
      {s.phase !== 'up' && !bare && (
        <button
          class="street-up"
          data-testid="street-up"
          aria-label="Back up to the city"
          onClick={() => s.leave()}
        >
          <IconUp />
          <span>City</span>
          {!touch && <kbd>Esc</kbd>}
        </button>
      )}
      {s.phase === 'on' && !first && !bare && <Buttons street={s} touch={touch} />}
      {s.phase !== 'up' && !bare && (
        <FirstWords
          now={s.firsts.now}
          touch={touch}
          left={game.settings.leftHanded}
          swap={() => game.updateSettings({ leftHanded: !game.settings.leftHanded })}
        />
      )}
    </div>
  );
}

/** The whole view: one thumb walks and steers from wherever it lands on its side, the other looks round. */
function Pad({ street: s, touched }: { street: Street; touched: (touch: boolean) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const { controls } = s;
    let stick: { id: number; x: number; y: number } | null = null;
    const looks = new Map<
      number,
      { x: number; y: number; x0: number; y0: number; t: number; mouse: boolean }
    >();
    const show = (x: number, y: number) => {
      ring.current!.style.transform = `translate(${stick!.x}px, ${stick!.y}px)`;
      knob.current!.style.transform = `translate(${x}px, ${y}px)`;
      ring.current!.dataset.on = '';
    };
    const push = (e: PointerEvent) => {
      const at = stick!;
      let dx = e.clientX - at.x;
      let dy = e.clientY - at.y;
      const far = Math.hypot(dx, dy);
      // A thumb that slides on takes the stick with it, so that turning back answers at once.
      if (far > EDGE * DRAG) {
        const k = 1 - (EDGE * DRAG) / far;
        at.x += dx * k;
        at.y += dy * k;
        dx = e.clientX - at.x;
        dy = e.clientY - at.y;
      }
      const now = Math.max(EDGE, Math.hypot(dx, dy));
      [dx, dy] = [(dx / now) * EDGE, (dy / now) * EDGE];
      controls.stick.x = dx / EDGE;
      controls.stick.y = -dy / EDGE;
      show(dx, dy);
    };
    const letGo = () => {
      if (!stick) return;
      stick = null;
      controls.stick.x = controls.stick.y = 0;
      controls.stick.held = false;
      delete ring.current?.dataset.on;
    };
    const down = (e: PointerEvent) => {
      const mouse = e.pointerType === 'mouse';
      // (A thumb set down while the street is still coming walks them off as soon as they stand in it.)
      if (s.phase === 'up' || (mouse && s.phase !== 'on')) return;
      touched(!mouse);
      if (loneFinger(e)) {
        letGo();
        looks.clear();
      }
      const r = el.getBoundingClientRect();
      const left = e.clientX - r.left < r.width * 0.46;
      const mine = s.game.settings.leftHanded ? !left : left;
      hold(el, e.pointerId);
      // (Beside a friend there is nothing to steer: both thumbs look round.)
      if (!mouse && mine && !stick && !s.guest) {
        stick = { id: e.pointerId, x: e.clientX, y: e.clientY };
        controls.stick.held = true;
        push(e);
      } else
        looks.set(e.pointerId, {
          ...{ x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), mouse },
        });
    };
    const move = (e: PointerEvent) => {
      if (stick?.id === e.pointerId) return push(e);
      const l = looks.get(e.pointerId);
      if (document.pointerLockElement === el) {
        controls.look(e.movementX * LOOK.locked, -e.movementY * LOOK.locked);
        return;
      }
      // A thumb that has rested there since before it counted.
      if (!l) return e.pointerType === 'mouse' ? undefined : down(e);
      const k = l.mouse ? LOOK.mouse : LOOK.touch;
      controls.look((e.clientX - l.x) * k, -(e.clientY - l.y) * k * 0.8);
      l.x = e.clientX;
      l.y = e.clientY;
    };
    const up = (e: PointerEvent) => {
      if (stick?.id === e.pointerId) return letGo();
      const l = looks.get(e.pointerId);
      looks.delete(e.pointerId);
      if (!l || e.type !== 'pointerup') return;
      const quick =
        performance.now() - l.t < TAP.long && Math.hypot(e.clientX - l.x0, e.clientY - l.y0) < TAP.far;
      if (!quick) return;
      const r = el.getBoundingClientRect();
      if (s.tap((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, r.width, r.height)) return;
      // A click that hits nothing: the mouse looks round without a button held, until Escape.
      if (l.mouse && document.pointerLockElement !== el) void askLock(el);
    };
    const wheel = (e: WheelEvent) => e.preventDefault();
    const menu = (e: Event) => e.preventDefault();
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false });
    el.addEventListener('contextmenu', menu);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('wheel', wheel);
      el.removeEventListener('contextmenu', menu);
      if (document.pointerLockElement === el) document.exitPointerLock();
      controls.release();
    };
  }, [s]);
  return (
    <div class="street-pad" ref={ref} data-testid="street-pad">
      <div class="street-stick" ref={ring}>
        <div class="street-knob" ref={knob} />
      </div>
    </div>
  );
}

/** A press stays the element's own wherever the finger slides; one that is over already is still a press. */
function hold(el: HTMLElement, id: number): void {
  try {
    el.setPointerCapture(id);
  } catch {
    // (The browser knows no such pointer any more, or it was made by a page: it counts all the same.)
  }
}

/** The mouse to itself (a browser may refuse, and then dragging looks round as before). */
async function askLock(el: HTMLElement): Promise<void> {
  try {
    await el.requestPointerLock();
  } catch {
    // (Refused: nothing is lost.)
  }
}

function Keys({ street: s }: { street: Street }) {
  useLayoutEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (typingIn(e) || e.metaKey || e.ctrlKey || e.altKey || s.game.screen) return;
      if (e.code === 'Escape') {
        e.preventDefault();
        s.leave();
      } else if (e.code === 'KeyC' && s.live) {
        if (!e.repeat) void openWardrobe(s.game);
      } else if (s.controls.key(e.code, true, e.repeat)) e.preventDefault();
    };
    const up = (e: KeyboardEvent) => void s.controls.key(e.code, false);
    const away = () => s.controls.release();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', away);
    document.addEventListener('visibilitychange', away);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', away);
      document.removeEventListener('visibilitychange', away);
    };
  }, [s]);
  return null;
}

/** A big round button that answers the moment it is touched, held for as long as the thumb is on it. */
function Big(p: {
  id: string;
  label: string;
  class?: string;
  hint?: string | null;
  press?: () => void;
  hold?: (on: boolean) => void;
  children: ComponentChildren;
}) {
  const last = useRef(-Infinity);
  // (Gone from under the thumb that holds it, as Go is once they are out of the car, it is let go of: nothing else
  // would ever say so, and the next car drove off by itself, or stood there with its brake on.)
  const holds = useRef(p.hold);
  holds.current = p.hold;
  useEffect(() => () => holds.current?.(false), []);
  const on = (e: PointerEvent) => {
    last.current = performance.now();
    e.preventDefault();
    e.stopPropagation();
    hold(e.currentTarget as HTMLElement, e.pointerId);
    (e.currentTarget as HTMLElement).dataset.on = '';
    p.press?.();
    p.hold?.(true);
  };
  const off = (e: PointerEvent) => {
    // (A click comes with the finger's going up: however long it was held, it was one press.)
    last.current = performance.now();
    delete (e.currentTarget as HTMLElement).dataset.on;
    p.hold?.(false);
  };
  return (
    <button
      type="button"
      data-now
      class={`street-big ${p.class ?? ''}`}
      data-testid={`street-${p.id}`}
      aria-label={p.label}
      onPointerDown={on}
      onPointerUp={off}
      onPointerCancel={off}
      onLostPointerCapture={off}
      // (Enter on it, or a reader's own press: no finger went down first.)
      onClick={() => performance.now() - last.current > 900 && p.press?.()}
    >
      {p.children}
      {p.hint && <kbd>{p.hint}</kbd>}
    </button>
  );
}

const ACTS = { in: 'Hop in', out: 'Hop out', call: 'Call a car' } as const;

function Buttons({ street: s, touch }: { street: Street; touch: boolean }) {
  const press = (p: Press) => () => s.controls.press(p);
  const { pedals } = s.controls;
  const key = (k: string) => (touch ? null : k);
  return (
    <>
      <div class="street-small">
        <button
          type="button"
          class="street-big small"
          data-testid="street-look"
          aria-label="Change how you look"
          onClick={() => void openWardrobe(s.game)}
        >
          <IconTop />
          {!touch && <kbd>C</kbd>}
        </button>
        <Big
          id="photo"
          class="small"
          label="Take a photo"
          hint={key('P')}
          press={press('photo')}
          hold={(on) => s.shutter(on)}
        >
          <IconSnap />
        </Big>
        {s.guest && !touch && (
          <Big id="horn" class="small" label="Honk" hint="H" press={press('horn')}>
            <IconSqueeze />
          </Big>
        )}
        {s.car ? (
          <Big id="horn" class="small" label="Horn" hint={key('H')} press={press('horn')}>
            <IconHorn />
          </Big>
        ) : (
          <Big id="wave" class="small" label="Wave" hint={key('V')} press={press('wave')}>
            <IconWave />
          </Big>
        )}
      </div>
      <div class="street-buttons">
        {s.offer && (
          <Big
            id="offer"
            class="act offer"
            label={[s.offer.label, s.offer.note].filter(Boolean).join(': ')}
            hint={key('G')}
            press={press('enter')}
          >
            <span>
              {s.offer.label}
              {s.offer.note && <small>{s.offer.note}</small>}
            </span>
          </Big>
        )}
        {s.act && (
          <Big id="act" class="act" label={ACTS[s.act]} hint={key('F')} press={press('act')}>
            <IconWheel />
            <span>{ACTS[s.act]}</span>
          </Big>
        )}
        {touch &&
          (s.car ? (
            <div class="street-pedals">
              {/* (The first time there is one button to find, and words beside it.) */}
              {!s.firsts.is('go') && (
                <Big id="brake" class="brake" label="Brake and reverse" hold={(on) => (pedals.brake = on)}>
                  <IconBrake />
                </Big>
              )}
              <Big id="go" class="go" label="Go" hold={(on) => (pedals.go = on)}>
                <IconGo />
              </Big>
            </div>
          ) : s.guest ? (
            <Big id="horn" class="go squeeze" label="Honk" press={press('horn')}>
              <IconSqueeze />
            </Big>
          ) : (
            <Big id="jump" class="go" label="Jump" press={press('jump')}>
              <IconJump />
            </Big>
          ))}
      </div>
    </>
  );
}

/** The street's name, as its sign says it, for a few seconds after they come into it. */
function StreetSign({ street: s }: { street: Street }) {
  const { sign } = s;
  const [, redraw] = useState(0);
  useEffect(() => {
    if (!sign) return;
    const t = setTimeout(() => redraw((n) => n + 1), 4200);
    return () => clearTimeout(t);
  }, [sign]);
  if (!sign || s.phase !== 'on' || performance.now() - sign.at > 4100) return null;
  return (
    <div class="street-sign" data-testid="street-sign" key={sign.name} role="status">
      {sign.name}
    </div>
  );
}

/** A few words from whatever goes on down here (`StreetHost.say`). */
function Said({ street: s }: { street: Street }) {
  if (!s.said || performance.now() - s.said.at > 2600) return null;
  return (
    <div class="street-said" data-testid="street-said" key={s.said.at} role="status">
      {s.said.words}
    </div>
  );
}
