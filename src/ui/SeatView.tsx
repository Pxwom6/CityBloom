import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { typingIn } from '../client/keys';
import { SAYS, type ParkSeat } from '../seat/seat';
import { useGameUpdates } from './hooks';
import { loneFinger } from './touch';

/** Radians the head turns for each px a thumb or a mouse goes. */
const NECK = { touch: 0.0062, mouse: 0.0042 };
/** A press shorter than this keeps the hands up until the next one; a longer one, only as long as it lasts (ms). */
const TAP = 300;

const coarse = () => matchMedia('(pointer: coarse)').matches;

const line = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': 2.4,
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
  'aria-hidden': true,
} as const;
/** Somebody with both arms in the air, or with both hands on the bar. */
const IconHands = ({ up }: { up: boolean }) => (
  <svg {...line}>
    <circle cx="12" cy="8" r="2.9" />
    {up ? (
      <path d="M12 12v6M12 13.2 6.4 9.4 5 3.6M12 13.2l5.6-3.8L19 3.6" />
    ) : (
      <path d="M12 12v6M12 13l-5 1.6 1.4 3.4M12 13l5 1.6-1.4 3.4M5 18.2h14" />
    )}
    <path d="M7 21.4h10" />
  </svg>
);
/** A carrot. */
const IconCarrot = () => (
  <svg {...line}>
    <path d="M15.2 8.8c2.3 2.3.7 5-1.6 6.6L4 20.6l5-9.8c1.5-2.5 4-4.1 6.2-2Z" />
    <path d="M15.6 8.4 15 3.8M16.2 7.8l3.6-3.4M15.9 8.600l4.500.6M10.2 11.6l2 1.8M7.6 15.6l1.5 1.3" />
  </svg>
);
/** A wheel, and which way to turn it. */
const IconWheel = () => (
  <svg {...line}>
    <circle cx="12" cy="13" r="5.2" />
    <circle cx="12" cy="13" r="1.2" />
    <path d="M12 7.800v4M7.500 15.600l3.400-2M16.500 15.600l-3.400-2M3.200 11.500A9 9 0 0 1 17.600 5.800M18.400 2.200l-.6 3.900-3.900-.5" />
  </svg>
);
/** A ghost that says so. */
const IconGhost = () => (
  <svg {...line}>
    <path d="M5 20.500V11a7 7 0 0 1 14 0v9.500l-2.400-1.900-2.300 1.900-2.300-1.900-2.300 1.900-2.300-1.900Z" />
    <path d="M9.500 9.800v.9M14.500 9.800v.9" />
    <circle cx="12" cy="14.200" r="1.4" />
  </svg>
);
/** A mat with its front rolled up, and which way it goes. */
const IconMat = () => (
  <svg {...line}>
    <path d="M3 18.500h13.500a3.200 3.200 0 1 0-3.200-3.200" />
    <path d="M4.500 11.500 8 14.800M4.500 11.500l.3 4M4.500 11.500l4-.300" transform="rotate(180 7 12)" />
    <path d="M6 4.500c4.500-.8 8.500.800 10.500 4.200" />
  </svg>
);
/** A pile of hats, and a hand on top of it. */
const IconHats = () => (
  <svg {...line}>
    <path d="M3.500 20.500h17M7 20.500c0-3 1.500-4.500 5-4.500s5 1.500 5 4.500" />
    <path d="M6.500 13.500h11M9 13.500V9.800h6v3.700" />
    <path d="M4.500 8.500c1.500-3.500 4-5 7.500-5s6 1.500 7.500 5M9.300 3.800l-.6 2.600M12 3.500v2.800M14.700 3.800l.6 2.600" />
  </svg>
);
const ICONS = { carrot: IconCarrot, wheel: IconWheel, ghost: IconGhost, mat: IconMat, hats: IconHats };
/** An eye with a horizon that stays level. */
const IconSteady = () => (
  <svg {...line}>
    <path d="M2.500 12S6 5.800 12 5.800 21.500 12 21.500 12 18 18.200 12 18.200 2.500 12 2.500 12Z" />
    <circle cx="12" cy="12" r="2.8" />
  </svg>
);
const IconOut = () => (
  <svg {...line}>
    <path d="M10 4H5v16h5M9.5 12H20M16 7.5l4.5 4.5L16 16.5" />
  </svg>
);

/** In the seat of a ride (src/seat): the view, a way out, and a button for both hands. */
export function SeatView() {
  const game = useGameUpdates(100);
  const s = game.seat;
  const [touch, setTouch] = useState(coarse);
  if (!s) return null;
  const { phase } = s;
  // (One thing said at a time: a friend who comes has the say before a hint.)
  const hints = phase === 'on' && s.rounds < 2 && !says(s);
  // (How it is driven has to be said before it goes, and not to one who is alone in it only.)
  const { steers } = s.on;
  const first = steers ? 3.4 : 6;
  const count = phase === 'on' ? s.on.counts?.(s.t) : null;
  return (
    <div
      class="seat-view"
      data-testid="seat"
      data-phase={phase}
      data-hand={game.settings.leftHanded ? 'left' : 'right'}
      data-touch={touch ? '' : undefined}
    >
      {steers ? <Thumb seat={s} touched={setTouch} /> : <Neck seat={s} touched={setTouch} />}
      <Keys seat={s} />
      {performance.now() - s.flash < 700 && (
        <div class={`seat-flash ${game.renderer.calm.soft ? 'soft' : ''}`} key={s.flash} />
      )}
      {phase !== 'out' && phase !== 'home' && (
        <button class="seat-btn seat-out" data-testid="seat-out" onClick={() => s.leave()}>
          <IconOut />
          <span>Get off</span>
          {!touch && <kbd>Esc</kbd>}
        </button>
      )}
      {phase === 'on' && <Gauge seat={s} />}
      {phase === 'sit' && <p class="seat-name">{s.name}</p>}
      {count && (
        <p class="seat-name seat-count" key={count} data-testid="seat-count">
          {count}
        </p>
      )}
      <Waits seat={s} />
      <Said seat={s} />
      {s.riding && !s.on.rests?.(s.t) && <HandsUp seat={s} touch={touch} />}
      {s.riding && s.on.steady !== undefined && <Steady seat={s} />}
      {s.riding && s.rounds < 2 && s.t < first && (steers || !s.mates.length) && (
        <p class="seat-hint">{(touch ? LOOKS.touch : LOOKS.keys)[steers ? 1 : 0]}</p>
      )}
      {s.on.hint && hints && s.t >= first && s.t < s.on.hint.till && (
        <p class="seat-hint" data-testid="seat-hint">
          {s.on.hint.text}
        </p>
      )}
      {phase === 'home' && <Home seat={s} touch={touch} />}
    </div>
  );
}

const LOOKS = {
  touch: ['Slide a finger to look round', 'Slide your thumb the way you want to go'],
  keys: ['Drag to look round', 'Drive with the arrow keys or W A S D'],
} as const;

/** On a ride that spins: whoever has had enough of it sits still, on this ride and all to come. (Or their system says so.) */
function Steady({ seat: s }: { seat: ParkSeat }) {
  const { game } = s;
  const { steadySeat: on } = game.settings;
  s.on.steady = on || s.calm;
  if (s.calm) return null;
  return (
    <button
      type="button"
      class="seat-btn seat-steady"
      data-testid="seat-steady"
      aria-label="Steady view"
      aria-pressed={on}
      onClick={() => {
        game.updateSettings({ steadySeat: !on });
        game.drawNow();
      }}
    >
      <IconSteady />
      <span>{on ? 'Steady' : 'Dizzy?'}</span>
    </button>
  );
}

/** "Sam", "Sam and Kit", "Sam, Kit and Ada". */
const names = (all: readonly string[]): string =>
  all.length < 2 ? (all[0] ?? '') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`;

/** The train stands there for a friend: till when, for whom, and "Go!" for whoever won't wait. */
function Waits({ seat: s }: { seat: ParkSeat }) {
  const ms = s.leavesIn;
  const { here } = s.game.mates;
  if (ms === null || !here || !here.aboard.others || (ms < 1400 && !s.mates.length)) return null;
  const left = Math.max(1, Math.ceil(ms / 1000));
  const { waitsFor: who } = s;
  const beside = s.mates.map((o) => here.name(o.id));
  const line = who.length
    ? `Waiting for ${names(who)}`
    : beside.length
      ? `With ${names(beside)}`
      : 'Room for a friend';
  return (
    <div class="seat-waits" data-testid="seat-waits" role="status">
      <p>
        {line} <b data-testid="seat-left">{left}</b>
      </p>
      {ms > 1400 && (
        <button type="button" class="seat-btn seat-go" data-testid="seat-go" onClick={() => s.go()}>
          Go!
        </button>
      )}
    </div>
  );
}

const says = ({ said }: ParkSeat) => !!said && performance.now() - said.at <= SAYS;

/** A friend hopped in, or got off. */
function Said({ seat }: { seat: ParkSeat }) {
  const { said, phase } = seat;
  if (!said || phase === 'home' || !says(seat)) return null;
  return (
    <p class="seat-said" key={said.at} data-testid="seat-said" role="status">
      {said.text}
    </p>
  );
}

/** How fast it goes, or how high it is, a few times a second: it is the ride's, not the interface's, to redraw. */
function Gauge({ seat: s }: { seat: ParkSeat }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const id = setInterval(() => {
      if (ref.current) ref.current.textContent = `${s.on.gauge(s.t, s)[0]}`;
    }, 120);
    return () => clearInterval(id);
  }, [s]);
  const [n, unit] = s.on.gauge(s.t, s);
  return (
    <p class="seat-speed" data-testid="seat-speed">
      <b ref={ref}>{n}</b> {unit}
    </p>
  );
}

/** The whole view turns their head. */
function Neck({ seat: s, touched }: { seat: ParkSeat; touched: (t: boolean) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let on: { id: number; x: number; y: number } | null = null;
    const down = (e: PointerEvent) => {
      touched(e.pointerType !== 'mouse');
      if (on && !loneFinger(e)) return;
      on = { id: e.pointerId, x: e.clientX, y: e.clientY };
      hold(el, e.pointerId);
      s.holdLook(true);
    };
    const move = (e: PointerEvent) => {
      if (on?.id !== e.pointerId) return;
      const k = e.pointerType === 'mouse' ? NECK.mouse : NECK.touch;
      // (As down in the street: to the right is to the right.)
      s.look((e.clientX - on.x) * k, -(e.clientY - on.y) * k * 0.8);
      [on.x, on.y] = [e.clientX, e.clientY];
    };
    const up = (e: PointerEvent) => {
      if (on?.id !== e.pointerId) return;
      on = null;
      s.holdLook(false);
    };
    const still = (e: Event) => e.preventDefault();
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', still, { passive: false });
    el.addEventListener('contextmenu', still);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('wheel', still);
      el.removeEventListener('contextmenu', still);
      s.holdLook(false);
    };
  }, [s]);
  return <div class="seat-neck" ref={ref} data-testid="seat-neck" />;
}

/** Px a thumb goes before it says anything, and as far as the ring reaches: further out it comes along. */
const THUMB = { dead: 9, reach: 46 };

/** The whole view is the wheel: a ring comes up where the thumb goes down, and one pushes the way one wants to go. */
function Thumb({ seat: s, touched }: { seat: ParkSeat; touched: (t: boolean) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const [el, o] = [ref.current, ring.current];
    if (!el || !o) return;
    let on: { id: number; x: number; y: number } | null = null;
    const show = (dx: number, dy: number) => {
      const at = el.getBoundingClientRect();
      o.style.transform = `translate(${on!.x - at.left}px, ${on!.y - at.top}px)`;
      (o.firstElementChild as HTMLElement).style.transform = `translate(${dx}px, ${dy}px)`;
    };
    const down = (e: PointerEvent) => {
      touched(e.pointerType !== 'mouse');
      if (on && !loneFinger(e)) return;
      on = { id: e.pointerId, x: e.clientX, y: e.clientY };
      hold(el, e.pointerId);
      o.toggleAttribute('data-on', true);
      show(0, 0);
    };
    const move = (e: PointerEvent) => {
      if (on?.id !== e.pointerId) return;
      let [dx, dy] = [e.clientX - on.x, e.clientY - on.y];
      const far = Math.hypot(dx, dy);
      if (far > THUMB.reach) {
        const k = THUMB.reach / far;
        [on.x, on.y] = [on.x + dx * (1 - k), on.y + dy * (1 - k)];
        [dx, dy] = [dx * k, dy * k];
      }
      if (far > THUMB.dead) s.thumb = { x: dx, y: -dy };
      show(dx, dy);
    };
    const up = (e: PointerEvent) => {
      if (on?.id !== e.pointerId) return;
      on = s.thumb = null;
      o.toggleAttribute('data-on', false);
    };
    const still = (e: Event) => e.preventDefault();
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', still, { passive: false });
    el.addEventListener('contextmenu', still);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('wheel', still);
      el.removeEventListener('contextmenu', still);
      s.thumb = null;
    };
  }, [s]);
  return (
    <div class="seat-neck seat-wheel" ref={ref} data-testid="seat-wheel">
      <div class="seat-ring" ref={ring} aria-hidden="true">
        <i />
      </div>
    </div>
  );
}

function hold(el: HTMLElement, id: number): void {
  try {
    el.setPointerCapture(id);
  } catch {
    // (A pointer the browser no longer knows: the press counts all the same.)
  }
}

/** A press or a hold that puts both hands up: whichever of the two feels right is right. */
function useHands(s: ParkSeat) {
  const since = useRef(-Infinity);
  return {
    down: () => {
      since.current = s.handsUp ? -Infinity : performance.now();
      s.setHands(!s.handsUp);
    },
    up: () => {
      if (s.handsUp && performance.now() - since.current > TAP) s.setHands(false);
    },
  };
}

function HandsUp({ seat: s, touch }: { seat: ParkSeat; touch: boolean }) {
  const hands = useHands(s);
  const last = useRef(-Infinity);
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!s.on.now) return;
    const id = setInterval(() => ref.current?.toggleAttribute('data-now', s.phase === 'on' && s.on.now!(s)), 50); // prettier-ignore
    return () => clearInterval(id);
  }, [s]);
  const Icon = s.on.icon ? ICONS[s.on.icon] : null;
  return (
    <button
      type="button"
      ref={ref}
      class={`seat-btn seat-hands ${s.handsUp ? 'up' : ''}`}
      data-testid="seat-hands"
      aria-pressed={s.handsUp}
      onPointerDown={(e) => {
        last.current = performance.now();
        hold(e.currentTarget, e.pointerId);
        hands.down();
      }}
      onPointerUp={() => {
        // (Its click comes after it, however long it was held.)
        last.current = performance.now();
        hands.up();
      }}
      onPointerCancel={hands.up}
      // (Enter on it, or a reader's own press: no finger went down first.)
      onClick={() => performance.now() - last.current > 900 && s.setHands(!s.handsUp)}
    >
      {Icon ? <Icon /> : <IconHands up={s.handsUp} />}
      <span>{s.on.does[s.handsUp ? 1 : 0]}</span>
      {!touch && <kbd>Space</kbd>}
    </button>
  );
}

const TURN: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
  ArrowUp: [0, 1],
  KeyW: [0, 1],
  ArrowDown: [0, -1],
  KeyS: [0, -1],
};

function Keys({ seat: s }: { seat: ParkSeat }) {
  const hands = useHands(s);
  useLayoutEffect(() => {
    const on = new Set<string>();
    let frame = 0;
    let was = 0;
    /** The arrow keys together, as a thumb would push. */
    const steer = () => {
      const [x, y] = [0, 1].map((i) => [...on].reduce((sum, k) => sum + TURN[k]![i]!, 0)) as [number, number];
      s.thumb = x || y ? { x, y } : null;
    };
    const turn = (now: number) => {
      const dt = Math.min(0.05, (now - was) / 1000);
      was = now;
      for (const k of on) s.look(TURN[k]![0] * dt * 2.2, TURN[k]![1] * dt * 1.4);
      frame = on.size ? requestAnimationFrame(turn) : 0;
    };
    const down = (e: KeyboardEvent) => {
      if (typingIn(e) || e.metaKey || e.ctrlKey || e.altKey || s.game.screen) return;
      if (e.code === 'Escape') {
        e.preventDefault();
        s.leave();
      } else if (e.code === 'Space' && s.riding) {
        e.preventDefault();
        if (!e.repeat) hands.down();
      } else if (TURN[e.code]) {
        e.preventDefault();
        on.add(e.code);
        if (s.on.steers) return steer();
        s.holdLook(true);
        if (!frame) {
          was = performance.now();
          frame = requestAnimationFrame(turn);
        }
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') hands.up();
      if (!on.delete(e.code)) return;
      if (s.on.steers) steer();
      else if (!on.size) s.holdLook(false);
    };
    const away = () => {
      on.clear();
      if (s.on.steers) steer();
      s.holdLook(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', away);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', away);
    };
  }, [s]);
  return null;
}

/** Back in the station: the photo from the way down, once more, or out. */
function Home({ seat: s, touch }: { seat: ParkSeat; touch: boolean }) {
  const { photo, calls } = s;
  const { fact, said } = s.on.words(s.brave);
  return (
    <div class="seat-home" data-testid="seat-home" role="dialog" aria-label={s.name}>
      {photo && (
        <img
          src={photo.url}
          width={photo.w}
          height={photo.h}
          alt={`You: ${photo.line}`}
          data-testid="seat-photo"
        />
      )}
      <div class="seat-words">
        <h2>{s.name}</h2>
        {calls ? (
          <p class="seat-calls" data-testid="seat-calls" role="status">
            {names(calls.names)} {calls.names.length > 1 ? 'want' : 'wants'} to go again!{' '}
            <b>{Math.max(1, Math.ceil(calls.ms / 1000))}</b>
          </p>
        ) : (
          <p>
            <b>{fact}.</b> {said}
          </p>
        )}
        <button class="seat-btn seat-again" data-testid="seat-again" onClick={() => s.again()}>
          {s.mates.length
            ? `Again with ${names(s.mates.map((o) => s.game.mates.here!.name(o.id)))}!`
            : 'Again!'}
        </button>
        {photo && (
          <button class="seat-btn" data-testid="seat-keep" onClick={() => void s.keep()}>
            Keep the photo
          </button>
        )}
        <button class="seat-btn" data-testid="seat-off" onClick={() => s.leave()}>
          <IconOut />
          <span>Get off</span>
          {!touch && <kbd>Esc</kbd>}
        </button>
      </div>
    </div>
  );
}
