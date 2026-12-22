/**
 * The value axis of the small charts: where the ticks go and what they say. The labels are made
 * together, so equal steps read as equal steps, no two ticks say the same thing and none is too long.
 */
export type AxisKind = 'money' | 'count' | 'percent' | 'minutes';

/** The longest label a tick may have, in characters ("$994.5M"); a minus sign may stand before it. */
const LONGEST = 7;

/** Decimals a step (above 0) needs to be written out exactly (at most 6). */
function decimalsOf(step: number): number {
  let d = 0;
  const whole = (v: number) => Math.round(v) > 0 && Math.abs(v - Math.round(v)) < 1e-6 * v;
  while (d < 6 && !whole(step * 10 ** d)) d++;
  return d;
}

/** Amounts in one unit for the whole axis (from its largest tick), with the decimals the step needs. */
function inUnits(
  ticks: number[],
  step: number,
  sign: string,
  unitOf: (top: number) => readonly [number, string],
): string[] {
  const [unit, name] = unitOf(Math.max(...ticks.map(Math.abs)));
  const digits = decimalsOf(step / unit);
  return ticks.map((t) => {
    if (t === 0) return `${sign}0`;
    const n = (Math.abs(t) / unit).toLocaleString('en-US', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
    return `${t < 0 ? '−' : ''}${sign}${n}${name}`;
  });
}

const KINDS: Record<AxisKind, { minStep: number; labels: (ticks: number[], step: number) => string[] }> = {
  money: {
    minStep: 1,
    labels: (t, step) =>
      inUnits(t, step, '$', (top) =>
        top >= 1e9 ? [1e9, 'B'] : top >= 1e6 ? [1e6, 'M'] : top >= 1e3 ? [1e3, 'k'] : [1, ''],
      ),
  },
  count: {
    minStep: 1,
    labels: (t, step) => inUnits(t, step, '', (top) => (top >= 1e4 ? [1e3, 'k'] : [1, ''])),
  },
  percent: { minStep: 1, labels: (t) => t.map((v) => `${v}%`) },
  minutes: { minStep: 0.1, labels: (t, step) => t.map((v) => `${v.toFixed(decimalsOf(step))} min`) },
};

/** Ticks from below `min` to above `max` at a round step, and their labels. */
export function axisTicks(
  min: number,
  max: number,
  kind: AxisKind,
  count = 3,
): { ticks: number[]; labels: string[] } {
  const { minStep, labels } = KINDS[kind];
  if (min === max) max = min + 1;
  const want = Math.max(minStep, (max - min) / count);
  let mag = 10 ** Math.floor(Math.log10(want));
  for (;;) {
    for (const m of [1, 2, 2.5, 5]) {
      const step = m * mag;
      // (A percentage or a count has no halves.)
      if (step < want * (1 - 1e-9) || Math.abs(step / minStep - Math.round(step / minStep)) > 1e-6) continue;
      const first = Math.floor(min / step + 1e-9);
      const last = Math.max(first + 1, Math.ceil(max / step - 1e-9));
      const ticks: number[] = [];
      for (let k = first; k <= last; k++) ticks.push(Math.round(k * step * 1e6) / 1e6);
      const said = labels(ticks, step);
      // A step so fine that its labels won't fit gives way to a coarser one.
      if (step > 1e12 || said.every((l) => l.replace('−', '').length <= LONGEST))
        return { ticks, labels: said };
    }
    mag *= 10;
  }
}

/** Left margin a chart needs for its tick labels (9 px figures), at least `least`. */
export function axisMargin(labels: string[], least = 44): number {
  return Math.max(least, 9 + Math.ceil(5.8 * Math.max(...labels.map((l) => l.length))));
}
