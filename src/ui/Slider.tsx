import { useEffect, useRef, useState } from 'preact/hooks';
import { touchScreen } from '../client/touchWords';

/** How long − or + is held before it repeats, and how often then (ms). */
export const HOLD = { after: 400, every: 90 };
/** How long a slider shows what the finger set while the game hasn't answered (ms). */
const OWN_MS = 1500;

/** One step up or down from `value`, on the slider's own steps and inside its ends. */
export function stepped(value: number, dir: 1 | -1, min: number, max: number, step: number): number {
  const k = Math.round((value - min) / step) + dir;
  // (Through a fixed number of places: steps of 0.25 or 0.05 must not drift.)
  return Math.min(max, Math.max(min, Number((min + k * step).toFixed(4))));
}

export interface SliderProps {
  value: number;
  min: number;
  max: number;
  step: number;
  /** What it sets, for a screen reader and for the names of − and +. */
  label: string;
  testid?: string;
  title?: string;
  disabled?: boolean;
  valueText?: string;
  onInput: (v: number) => void;
  /** On letting go (or each press of an arrow key, − or +). */
  onChange?: (v: number) => void;
}

/** Where a press of − or + takes a slider, or null: it is at its end, or switched off (its buttons too). */
export function pressed(
  p: { min: number; max: number; step: number; disabled?: boolean },
  value: number,
  dir: 1 | -1,
): number | null {
  const v = p.disabled ? value : stepped(value, dir, p.min, p.max, p.step);
  return v === value ? null : v;
}

/**
 * Every slider that sets a number. With a mouse it is the browser's own; on a touch screen it is as wide as
 * its row, its thumb is a finger's size, and − and + beside it move it by exactly one step, over and over
 * while held (a tax could not be set to the point on the owner's phone).
 */
export function Slider(p: SliderProps) {
  const touch = touchScreen();
  /** What was set here and the game hasn't answered yet: − and + count on from it. */
  const [own, setOwn] = useState<number | null>(null);
  const live = useRef(p.value);
  const late = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shown = own ?? p.value;
  live.current = shown;
  useEffect(() => {
    if (own !== null && own === p.value) setOwn(null);
  }, [own, p.value]);
  useEffect(
    () => () => {
      if (late.current) clearTimeout(late.current);
    },
    [],
  );
  const set = (v: number) => {
    live.current = v;
    setOwn(v);
    if (late.current) clearTimeout(late.current);
    late.current = setTimeout(() => setOwn(null), OWN_MS);
    p.onInput(v);
  };
  const range = (
    <input
      type="range"
      min={p.min}
      max={p.max}
      step={p.step}
      value={shown}
      disabled={p.disabled}
      aria-label={p.label}
      aria-valuetext={p.valueText}
      title={p.title}
      data-testid={p.testid}
      style={{ '--at': (shown - p.min) / (p.max - p.min || 1) }}
      onInput={(e) => set(Number((e.target as HTMLInputElement).value))}
      onChange={p.onChange && ((e) => p.onChange!(Number((e.target as HTMLInputElement).value)))}
    />
  );
  if (!touch) return range;
  const by = (dir: 1 | -1) => () => {
    const v = pressed(p, live.current, dir);
    if (v === null) return false;
    set(v);
    p.onChange?.(v);
    return true;
  };
  return (
    <span class="slider">
      <StepButton
        name={`Less: ${p.label}`}
        testid={p.testid && `${p.testid}-less`}
        off={!!p.disabled || shown <= p.min}
        go={by(-1)}
      >
        −
      </StepButton>
      {range}
      <StepButton
        name={`More: ${p.label}`}
        testid={p.testid && `${p.testid}-more`}
        off={!!p.disabled || shown >= p.max}
        go={by(1)}
      >
        +
      </StepButton>
    </span>
  );
}

/** A brush's size (or its strength) among a tool's options: its name, the slider, the figure. */
export function Brush(p: {
  name?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  figure?: string;
  testid?: string;
  onInput: (v: number) => void;
}) {
  const name = p.name ?? 'Brush';
  const figure = p.figure ?? `${p.value} m`;
  return (
    <div class="brush">
      {name}
      <Slider
        label={name}
        min={p.min}
        max={p.max}
        step={p.step}
        value={p.value}
        valueText={figure}
        {...(p.testid ? { testid: p.testid } : {})}
        onInput={p.onInput}
      />
      <span class="brush-figure">{figure}</span>
    </div>
  );
}

/**
 * How many of something: a box to type in, and on a touch screen − and + beside it (sending a force asked for the
 * keyboard, which covers a phone held sideways, to say "four squads").
 */
export function Count(p: {
  value: number;
  max: number;
  /** What is counted, for a screen reader and for the names of − and +. */
  label: string;
  testid: string;
  onInput: (v: number) => void;
}) {
  const live = useRef(p.value);
  live.current = p.value;
  const set = (v: number) => {
    live.current = Math.max(0, Math.min(p.max, Math.floor(v) || 0));
    p.onInput(live.current);
  };
  const box = (
    <input
      type="number"
      min={0}
      max={p.max}
      value={p.value}
      aria-label={p.label}
      data-testid={p.testid}
      onInput={(e) => set(Number((e.target as HTMLInputElement).value))}
    />
  );
  if (!touchScreen()) return box;
  const by = (dir: 1 | -1) => () => {
    const v = pressed({ min: 0, max: p.max, step: 1 }, live.current, dir);
    if (v === null) return false;
    set(v);
    return true;
  };
  return (
    <span class="count">
      <StepButton name={`Fewer: ${p.label}`} testid={`${p.testid}-less`} off={p.value <= 0} go={by(-1)}>
        −
      </StepButton>
      {box}
      <StepButton name={`More: ${p.label}`} testid={`${p.testid}-more`} off={p.value >= p.max} go={by(1)}>
        +
      </StepButton>
    </span>
  );
}

/** − or +: a tap is one step, and a finger kept on it goes on stepping. */
function StepButton(p: {
  name: string;
  testid: string | undefined;
  off: boolean;
  go: () => boolean;
  children: string;
}) {
  const go = useRef(p.go);
  go.current = p.go;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** It has repeated under this press: the click as the finger lifts is no further step. */
  const ran = useRef(false);
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);
  const again = () => {
    ran.current = true;
    timer.current = go.current() ? setTimeout(again, HOLD.every) : null;
  };
  return (
    <button
      type="button"
      class="btn step-btn"
      // (touch.ts: held, it steps on; it has no tooltip to show.)
      data-hold=""
      data-testid={p.testid}
      aria-label={p.name}
      // Not `disabled` under the finger: a button that goes dead mid-press swallows the release.
      aria-disabled={p.off}
      onPointerDown={() => {
        stop();
        ran.current = false;
        timer.current = setTimeout(again, HOLD.after);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onPointerLeave={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        stop();
        if (!ran.current) go.current();
        ran.current = false;
      }}
    >
      {p.children}
    </button>
  );
}
