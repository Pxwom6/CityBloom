import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { doesWhat } from '../data/choiceWords';
import type { CivicDef } from '../data/civic';
import { percent } from '../data/percent';
import { ROAD_TYPES, isRail, type RoadTypeId } from '../data/roads';
import { TRAM, TRANSIT } from '../data/balance';
import { upkeepHere } from '../client/upkeep';
import { opensAt } from '../client/opensAt';
import type { ClientWorld } from '../client/world';
import { touchWords } from '../client/touchWords';
import { plural } from '../sim/words';
import { insets } from './onMap';
import { heldTipAt } from './layout';

/**
 * What a button of the tools says about itself, shown by a mouse resting on it or a finger held on it: the same
 * words in the same order for both.
 */
export interface TipContent {
  title: string;
  key?: string;
  /** What it costs: to build, and a month. */
  price?: string;
  /** What it does, in a line. */
  does?: string;
  /** The one figure that matters (its power, its seats, how far it reaches). */
  figure?: string;
  /** What unlocks it, while it is locked. */
  unlock?: string;
  lines?: string[];
}

const money = (n: number) => `$${n.toLocaleString('en-US')}`;
const unlocks = (n: number) => `Unlocks at ${n.toLocaleString('en-US')} residents`;

/** The figure that matters for a building, where there is one. */
export function figureOf(d: CivicDef): string | undefined {
  const n = (v: number, one: string, many?: string) => plural(v, one, many);
  if (d.output?.power) return `${d.output.power.toLocaleString('en-US')} MW of power`;
  if (d.output?.water) return `${d.output.water.toLocaleString('en-US')} units of water`;
  if (d.output?.sewage) return `Takes ${d.output.sewage.toLocaleString('en-US')} units of sewage`;
  if (d.plough) return n(d.plough.ploughs, 'snow plough');
  if (d.garbage) return n(d.garbage.trucks, 'truck');
  if (d.transit) return `${n(d.transit.buses, 'bus', 'buses')} of ${d.transit.capacity}`;
  if (d.tram) return `${n(d.tram.trams, 'tram')} of ${d.tram.capacity}`;
  if (d.rail) return `Trains of ${d.rail.capacity}`;
  if (d.ferry) return `${n(d.ferry.boats, 'boat')} of ${d.ferry.capacity}`;
  if (d.railFreight) return `${d.railFreight.trucks.toLocaleString('en-US')} truckloads a day`;
  if (d.leisure) return `${d.leisure.visitors.toLocaleString('en-US')} visitors on a fine day`;
  if (d.resource) return `${d.resource.perDay.toLocaleString('en-US')} units a day on a rich spot`;
  const s = d.service;
  if (s) {
    const reach = `Reaches about ${(Math.round((s.range * 40) / 3.6 / 10) * 10).toLocaleString('en-US')} m`;
    const holds =
      s.capacity &&
      `${s.capacity.toLocaleString('en-US')} ${s.kind === 'health' ? 'patients' : s.kind === 'education' ? 'pupils' : 'places'}`;
    return holds ? `${holds} · ${reach.toLowerCase()}` : reach;
  }
  if (d.military) return `${d.military.jobs} staff · uses ${d.military.power} MW`;
  return undefined;
}

/** A building's card: what it costs here, what it does, its figure, what unlocks it. `lines`: what else it must say. */
export function civicTip(
  world: Pick<ClientWorld, 'options' | 'stats'>,
  d: CivicDef,
  locked: boolean,
  lines: string[] = [],
): TipContent {
  const stages = d.project?.stages;
  return {
    title: d.name,
    price:
      (stages
        ? `${money(stages.reduce((a, s) => a + s.cost, 0))} over ${stages.reduce((a, s) => a + s.months, 0)} months`
        : `${money(d.cost)} to build`) + ` · ${money(upkeepHere(world, d.upkeep))} a month`,
    does: doesWhat(d),
    figure: figureOf(d),
    ...(locked ? { unlock: unlocks(opensAt(world, d.unlockPopulation)) } : {}),
    lines,
  };
}

/** A road's (or a railway's). */
export function roadTip(
  world: Pick<ClientWorld, 'options' | 'stats'>,
  id: RoadTypeId,
  locked: boolean,
): TipContent {
  const r = ROAD_TYPES[id];
  return {
    title: r.name,
    price: `${money(r.costPerMetre)} a metre · ${money(upkeepHere(world, r.upkeepPerMetre * 100))} a month for 100 m`,
    does: doesWhat(r),
    figure: [
      isRail(id) ? 'Two tracks' : plural(r.lanes, 'lane'),
      `${r.speed} km/h`,
      `climbs up to ${percent(r.maxGrade, r.maxGrade < 0.05 ? 1 : 0)}`,
    ].join(' · '),
    ...(locked ? { unlock: unlocks(opensAt(world, r.unlockPopulation)) } : {}),
  };
}

/** A bus or tram stop's. */
export function stopTip(
  world: Pick<ClientWorld, 'options' | 'stats'>,
  tram: boolean,
  locked: boolean,
): TipContent {
  const walk = Math.round(TRANSIT.walkRadius * (tram ? TRAM.walkFactor : 1));
  return {
    title: tram ? 'Tram stop' : 'Bus stop',
    price: `${money(TRANSIT.stopCost)} each · ${money(upkeepHere(world, TRANSIT.stopUpkeep))} a month`,
    does: tram
      ? 'Stands on a road with tram track. Needs a tram depot on the track.'
      : 'Stands beside a road. Needs a bus depot: its buses go round every stop.',
    figure: `People walk up to ${walk} m to it`,
    ...(locked ? { unlock: unlocks(opensAt(world, TRAM.unlockPopulation)) } : {}),
  };
}

/** The words themselves, for the mouse's card and the finger's. */
export function TipBody({ tip, touch }: { tip: TipContent; touch?: boolean }) {
  const say = (s: string) => (touch ? touchWords(s) : s);
  return (
    <>
      <strong>{tip.title}</strong>
      {tip.key && !touch && <kbd>{tip.key}</kbd>}
      {tip.unlock && <span class="tip-unlock">{tip.unlock}</span>}
      {tip.price && <span class="tip-price">{tip.price}</span>}
      {tip.does && <span class="tip-line">{say(tip.does)}</span>}
      {tip.figure && <span class="tip-figure">{tip.figure}</span>}
      {tip.lines?.map((l) => (
        <span class="tip-line" key={l}>
          {say(l)}
        </span>
      ))}
    </>
  );
}

/** What a finger is held on now, or was until a moment ago. */
let held: { tip: TipContent; el: HTMLElement; up: boolean } | null = null;
let tell: (() => void) | null = null;

/** A finger has been held on a button: show its card. `up`: it has let go already, so the card's time runs from now. */
export function holdTip(el: HTMLElement, tip: TipContent, up = false): void {
  held = { tip, el, up };
  tell?.();
}

/** It was only a tap: its card goes. */
export function dropTip(): void {
  held = null;
  tell?.();
}

const reading = (t: TipContent) =>
  2_500 +
  300 *
    [t.title, t.price, t.does, t.figure, t.unlock, ...(t.lines ?? [])].filter(Boolean).join(' ').split(' ')
      .length;

/**
 * The card of the button a finger is held on: over the button, never on it or on the tools, whole on the
 * screen. It stays while the finger is down, then long enough to be read, or until the next touch.
 */
export function HeldTip() {
  const [now, setNow] = useState(held);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    tell = () => setNow(held);
    return () => {
      tell = null;
    };
  }, []);
  useEffect(() => {
    if (!now) return;
    let late: ReturnType<typeof setTimeout> | null = null;
    const close = () => {
      held = null;
      setNow(null);
    };
    const lifted = () => {
      if (!late) late = setTimeout(close, Math.min(10_000, reading(now.tip)));
    };
    window.addEventListener('pointerdown', close, true);
    window.addEventListener('pointerup', lifted, true);
    window.addEventListener('pointercancel', lifted, true);
    if (now.up) lifted();
    return () => {
      if (late) clearTimeout(late);
      window.removeEventListener('pointerdown', close, true);
      window.removeEventListener('pointerup', lifted, true);
      window.removeEventListener('pointercancel', lifted, true);
    };
  }, [now]);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !now) return;
    const b = now.el.getBoundingClientRect();
    const own = insets();
    const rail = document.querySelector('#ui[data-orient="landscape"] .phone-bar')?.getBoundingClientRect();
    const at = heldTipAt({ width: el.offsetWidth, height: el.offsetHeight }, b, {
      left: Math.max(8, own.left, rail ? rail.right + 8 : 0),
      top: Math.max(6, own.top),
      right: innerWidth - Math.max(8, own.right),
      bottom: innerHeight - Math.max(8, own.bottom),
    });
    el.style.left = `${at.x}px`;
    el.style.top = `${at.y}px`;
  }, [now]);
  if (!now) return null;
  return (
    <div class="tip held-tip" role="tooltip" data-testid="held-tip" ref={ref}>
      <TipBody tip={now.tip} touch />
    </div>
  );
}
