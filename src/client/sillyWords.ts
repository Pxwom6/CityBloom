/**
 * The flying saucer and the giant duck in words (docs/plans/silly-disasters.md): the card while one is about, the
 * notices, and the report when it has gone. Pure, so that `tests/silly*.test.ts` can read every line of it.
 */
import { SILLY, duckFull, isSilly, type SillyKind } from '../data/silly';
import { CIVIC } from '../data/civic';
import type { DisasterData } from '../sim/protocol';
import type { Visit } from '../sim/systems/silly';
import { TICKS_PER_HOUR } from '../sim/time';
import { nameInSentence } from '../ui/warWords';

type Info = Record<string, number | string>;
const formatMoney = (v: number): string => `$${Math.round(v).toLocaleString('en-US')}`;
const n = (v: unknown): number => Number(v) || 0;
const count = (k: number, one: string, many = `${one}s`): string =>
  `${k.toLocaleString('en-US')} ${k === 1 ? one : many}`;
/** "a, b and c" */
const list = (parts: readonly string[]): string =>
  parts.length < 2 ? (parts[0] ?? '') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)!}`;

/** How long until it is here, as people say it. */
export function untilWords(ticks: number): string {
  const hours = Math.round(ticks / TICKS_PER_HOUR);
  return hours < 1 ? 'within the hour' : `in about ${count(hours, 'hour')}`;
}

export interface SillyNow {
  kind: SillyKind;
  /** On its way, or here. */
  coming: boolean;
  title: string;
  text: string;
  /** Where it is, or will be. */
  at: { x: number; z: number };
  /** What the mayor can still do about it. */
  bread: boolean;
  lights: 'on' | 'out' | null;
}

/** What the card says now, or null with none about. */
export function sillyNow(
  d: DisasterData,
  tick: number,
  place: (id: number) => string | null,
  lightsCost: number,
): SillyNow | null {
  const { silly } = d;
  const here = d.active.find((a) => a.visit && isSilly(a.kind));
  const c = silly?.coming;
  const out = silly?.dark !== undefined;
  if (here?.visit) {
    const v = here.visit;
    const at = { x: v.way[0]!, z: v.way[1]! };
    if (here.kind === 'ufo')
      return {
        kind: 'ufo',
        coming: false,
        title: 'Flying saucer',
        text: saucerDoes(v, out, place),
        at,
        bread: false,
        // (In the field it has done with the town.)
        lights: out ? 'out' : v.act === 'press' || v.act === 'leave' ? null : 'on',
      };
    return {
      kind: 'duck',
      coming: false,
      title: 'Giant duck',
      text: duckDoes(v),
      at,
      bread:
        v.act !== 'settle' &&
        v.act !== 'up' &&
        !duckFull(here, tick) &&
        (silly?.bread?.length ?? 0) < SILLY.bread.most,
      lights: null,
    };
  }
  if (!c) return null;
  const when = untilWords(c.at - tick);
  if (c.kind === 'ufo')
    return {
      kind: 'ufo',
      coming: true,
      title: 'Lights in the sky',
      text: out
        ? `A flying saucer will be here ${when}. The town is dark, and there’ll be nothing for it to see.`
        : `A flying saucer will be here ${when}. It only stays where there’s something to look at: put the lights out (${formatMoney(lightsCost)} an hour) and it soon goes.`,
      at: { x: c.x, z: c.z },
      bread: false,
      lights: out ? 'out' : 'on',
    };
  const breads = silly?.bread?.length ?? 0;
  return {
    kind: 'duck',
    coming: true,
    title: c.wet ? 'Something big and yellow in the water' : 'Something big and yellow in the sky',
    text: breads
      ? `The giant duck will be here ${when}. It will smell the bread, and go there first.`
      : `A giant duck will be here ${when}, and hungry. Put out bread where it can do no harm, and it will go there first.`,
    at: { x: c.x, z: c.z },
    bread: breads < SILLY.bread.most,
    lights: null,
  };
}

/** The saucer, act by act. */
function saucerDoes(v: Visit, dark: boolean, place: (id: number) => string | null): string {
  const l = v.now;
  switch (v.act) {
    case 'arrive':
      return 'It’s coming down over the rooftops.';
    case 'look':
      return dark ? 'It’s looking for the town in the dark.' : 'It’s looking the town over.';
    case 'press':
      return 'It’s drawing something in a field.';
    case 'leave':
      return 'It’s off home.';
    case 'drop':
      return l?.what === 'house'
        ? 'It’s putting the house back. Wasn’t it another colour?'
        : l?.what === 'car'
          ? 'It’s putting the car back. Nearly in the right place.'
          : 'It’s putting the shed back, more or less.';
    case 'beam': {
      if (l?.what === 'trees') return 'It’s taking a few trees.';
      if (l?.what === 'civic') return `It’s borrowing the dish off ${place(l.id) ?? 'a roof'}.`;
      if (l?.what === 'car') return 'It’s taking a parked car.';
      if (l?.what === 'shed') return 'It’s taking a garden shed.';
      return l?.what === 'gone'
        ? 'It’s taking a house, and by the look of it for good. The family waves.'
        : 'It’s taking a house. The family waves.';
    }
    default:
      return l?.down
        ? 'It’s looking for where that came from.'
        : dark
          ? 'It has seen nothing it likes.'
          : 'It has seen something it likes.';
  }
}

function duckDoes(v: Visit): string {
  switch (v.act) {
    case 'rise':
      return 'Up it comes.';
    case 'fall':
      return 'Down it comes. Mind your heads!';
    case 'eat':
      return v.bread ? 'It has found the bread.' : 'It’s having its breakfast.';
    case 'settle':
      return 'It’s going for a swim.';
    case 'up':
      return 'Up, up and away.';
    default:
      if (v.bread) return 'It has smelt the bread, and it’s going straight there.';
      return v.meals
        ? 'It’s full, and waddling back to the water.'
        : 'It’s waddling into town for its breakfast.';
  }
}

export interface SillyNotice {
  key: string;
  text: string;
  tone: 'info' | 'ok' | 'bad';
  at?: { x: number; z: number };
  toast: boolean;
}

/** The first news of one, the moment it is here, and what it does to a building. */
export function sillyNotice(
  e: { kind: string; id: number; info?: Info },
  active: DisasterData['active'],
  address: (x: number, z: number) => string,
): SillyNotice | null {
  const i = e.info ?? {};
  if (e.kind === 'sillyComing') {
    const at = { x: n(i.x), z: n(i.z) };
    const text =
      i.what === 'ufo'
        ? 'Strange lights have been seen in the sky: a flying saucer is on its way.'
        : i.water
          ? `A giant duck is swimming this way: it will come ashore near ${address(at.x, at.z)}.`
          : `A giant duck is on its way down: it will land near ${address(at.x, at.z)}.`;
    // (The card on screen says it.)
    return { key: 'sillyComing', text, tone: 'info', at, toast: false };
  }
  if (e.kind === 'disaster') {
    const d = active.find((a) => a.id === e.id);
    if (!d || !isSilly(d.kind)) return null;
    const near = address(d.x, d.z);
    return {
      key: `disaster:${d.id}`,
      text:
        d.kind === 'ufo'
          ? 'A flying saucer is over the town!'
          : d.visit?.chute
            ? `A giant duck is landing near ${near}!`
            : `A giant duck has come out of the water near ${near}!`,
      tone: 'info',
      at: { x: d.x, z: d.z },
      toast: false,
    };
  }
  if (e.kind === 'squashed')
    return {
      key: 'squashed',
      text: `The duck trod on a ${i.house ? 'house' : 'building'}. Everybody had stepped outside to look.`,
      tone: 'bad',
      toast: false,
    };
  if (e.kind === 'beamed')
    return {
      key: 'beamed',
      text: 'The saucer took a house. The family is staying with friends.',
      tone: 'bad',
      toast: false,
    };
  return null;
}

/** What it left behind, when it has gone; null for any other disaster. */
export function sillyReport(info: Info): Omit<SillyNotice, 'key'> | null {
  const kind = String(info.kind);
  if (!isSilly(kind)) return null;
  const at = { x: n(info.x), z: n(info.z) };
  const roads = n(info.roads);
  const lost = n(info.destroyed);
  const services = n(info.damaged) - n(info.painted);
  const parts: string[] = [];
  if (kind === 'ufo') {
    if (!n(info.taken))
      return {
        text: 'The flying saucer found nothing to look at and went home. It left a small crop circle.',
        tone: 'ok',
        at,
        toast: true,
      };
    if (lost) parts.push(`${count(lost, 'house')} gone for good`);
    if (n(info.painted))
      parts.push(`${n(info.painted) === 1 ? 'one' : n(info.painted)} back in another colour`);
    if (services > 0) parts.push(`${count(services, 'service building')} shut for a few hours`);
    const circle = n(info.circle) ? ' Visitors are coming to see the crop circle.' : '';
    return {
      text: `The flying saucer has gone: ${parts.length ? list(parts) : 'nothing missing that anybody will miss'}.${circle}`,
      tone: 'info',
      at,
      toast: true,
    };
  }
  if (lost) parts.push(`${count(lost, 'building')} squashed`);
  if (services > 0) parts.push(`${count(services, 'service building')} trodden on`);
  if (roads) parts.push(`${count(roads, 'road')} closed for a few hours`);
  const left = n(info.chute)
    ? ' It left an egg, and people are coming to see it.'
    : ' It’s having a swim, and people are coming to see it.';
  return {
    text: parts.length
      ? `The giant duck is full: ${list(parts)}.${left}`
      : `The giant duck is full, and nothing was squashed.${left}`,
    tone: parts.length ? 'info' : 'ok',
    at,
    toast: true,
  };
}

/** A service building's name inside a sentence: "the fire station". */
export function dishOf(def: string | undefined): string | null {
  const name = def && CIVIC.get(def)?.name;
  return name ? `the ${nameInSentence(name)}` : null;
}
