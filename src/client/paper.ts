/**
 * The town newspaper (City Life, feature 2; docs/plans/city-life-parts.md): at each month's close the page
 * ranks what happened (`paperNews.ts`) and writes an issue from the templates in `src/data/paperStories.ts`,
 * with a picture of the place, the weather, letters from residents and small ads. The last `PAPER.issues`
 * of each city stay on this device (`paperStore.ts`), under the city's own name for itself (`PageCity.id`),
 * so nothing of the paper is in the save, and nothing of it is sent to anyone.
 *
 * The words are chosen so a year of papers doesn't repeat itself: a template that was used in the last
 * `PAPER.rest` issues is passed over while there is another, and never leads twice in that time.
 */
import type { Game } from '../game';
import { lifeReady } from '../data/cityLife';
import {
  MASTHEADS,
  PAPER,
  fillTemplate,
  fillText,
  fits,
  type StoryKind,
  type StoryTemplate,
} from '../data/paper';
import { STORIES } from '../data/paperStories';
import {
  ADS,
  CAPTIONS,
  CORRECTIONS,
  LETTERS,
  OUTLOOK,
  QUOTES,
  SKIES,
  type LetterTemplate,
} from '../data/paperSmalls';
import { seasonOf, type WeatherKind } from '../data/climate';
import { FESTIVAL, rocketsLast } from '../data/festivals';
import { calendarMonth, dateOf } from '../sim/time';
import type { BudgetReport, BuildingDetails, CityStats, FrameDiff, Query } from '../sim/protocol';
import type { FestivalsReport } from '../sim/systems/festivals';
import type { SaveMeta } from '../sim/save';
import type { HomeFacts } from '../sim/systems/homeFacts';
import type { WaterReport } from '../sim/systems/waterLeisure';
import type { Thought } from '../sim/systems/thoughts';
import type { LifePart } from './cityLife';
import type { StreetNames } from './names';
import type { ClientWorld } from './world';
import {
  MonthLog,
  commonFacts,
  gatherNews,
  knownOf,
  mainWeather,
  outlook,
  placeWords,
  type Known,
  type MonthNews,
  type NewsItem,
  type Place,
} from './paperNews';
import { isWarm, lifeTags } from './paperLife';
import { capital } from './paperWords';
import { diaryText, residentsOf } from './people';
import { PaperStore, cleanIssue } from './paperStore';
import { photograph } from './paperPicture';
import { PaperRoom } from './paperRoom';

export type { NewsItem } from './paperNews';

export interface Story {
  kind: StoryKind;
  /** The template it was written from. */
  template: string;
  headline: string;
  body: string;
  at?: Place;
}

export interface Letter {
  /** Its place in `LETTERS`, so it isn't printed again soon. */
  key: number;
  text: string;
  /** "Meera Novak, Mill Lane". */
  from: string;
}

/** The weather box. */
export interface WeatherBox {
  kind: WeatherKind;
  high: number;
  low: number;
  words: string;
  next: string;
}

export interface Issue {
  /** 1 for the city's first. */
  no: number;
  /** The month it reports (months since the city was founded), and the tick it came out. */
  month: number;
  tick: number;
  name: string;
  style: 'newsletter' | 'broadsheet';
  /** The city's name and size as it came out. */
  town: string;
  population: number;
  lead: Story;
  stories: Story[];
  /** How heavy its lead was (`PAPER.notice`), and whether nothing funny goes with it. */
  weight: number;
  solemn?: boolean;
  /** What a resident said of the lead. */
  quote?: string;
  weather?: WeatherBox;
  letters: Letter[];
  ads: string[];
  correction?: string;
  /** The month in numbers. */
  figures: { label: string; value: string }[];
  /** Under the picture. */
  caption?: string;
}

/** An issue with its picture, as the page keeps it (`url` while it is on this page). */
export interface PrintedIssue extends Issue {
  picture?: Blob;
  /** The player has opened it. */
  opened?: true;
  /** In a shared city: everybody in the room had this one (`paperRoom.ts`). */
  shared?: true;
}

/** The month's news, heaviest first; items of one weight stay in the order they happened. */
export function rankNews(news: readonly NewsItem[]): NewsItem[] {
  return news
    .map((item, k) => ({ item, k }))
    .sort((a, b) => b.item.weight - a.item.weight || a.k - b.k)
    .map(({ item }) => item);
}

/** A whole number from a few others, the same every time (which words, which resident). */
export function pick(...parts: number[]): number {
  let h = 0x9e3779b9;
  for (const p of parts) {
    h = Math.imul(h ^ (p | 0), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    h ^= h >>> 16;
  }
  return h >>> 0;
}
export const seedOf = (text: string): number =>
  pick(...Array.from(text, (c) => c.charCodeAt(0)), text.length);

/** Which templates the last issues used, and which led: how many issues ago (1: the last). */
export interface Used {
  any: Map<string, number>;
  led: Map<string, number>;
}

export function usedIn(before: readonly Pick<Issue, 'lead' | 'stories'>[]): Used {
  const used: Used = { any: new Map(), led: new Map() };
  before.forEach((issue, i) => {
    if (!used.led.has(issue.lead.template)) used.led.set(issue.lead.template, i + 1);
    for (const s of [issue.lead, ...issue.stories])
      if (!used.any.has(s.template)) used.any.set(s.template, i + 1);
  });
  return used;
}

/**
 * A story from an item: in a template of its kind that suits it, the more particular the better, not used
 * of late. News that matters is told even if its words have been used (the longest ago first); a trifle
 * isn't. Null when there are no words for it.
 */
export function writeStory(
  item: NewsItem,
  turn: number,
  used: Used = { any: new Map(), led: new Map() },
  leads = false,
): Story | null {
  const tags = new Set([...(item.tags ?? []), ...(leads ? ['lead'] : [])]);
  const kin: { t: StoryTemplate; words: { headline: string; body: string }; close: number }[] = [];
  for (const t of STORIES) {
    if (t.kind !== item.kind || !fits(t.when, tags)) continue;
    if (leads && (used.led.get(t.id) ?? Infinity) < PAPER.rest) continue;
    const words = fillTemplate(t, item.facts);
    // (Fitting the news is what makes it particular, not where it stands on the page.)
    if (words)
      kin.push({ t, words, close: (t.when ?? []).filter((w) => w !== 'lead' && !w.startsWith('!')).length });
  }
  const story = (k: (typeof kin)[number]): Story => ({
    kind: item.kind,
    template: k.t.id,
    ...k.words,
    ...(item.at ? { at: { x: item.at.x, z: item.at.z } } : {}),
  });
  const ago = (k: (typeof kin)[number]) => used.any.get(k.t.id) ?? Infinity;
  const fresh = kin.filter((k) => ago(k) >= PAPER.rest);
  if (fresh.length) {
    const closest = Math.max(...fresh.map((k) => k.close));
    const near = fresh.filter((k) => k.close === closest);
    // The longest rested of those, or one of the never used.
    const rest = Math.max(...near.map(ago));
    const best = near.filter((k) => ago(k) === rest);
    return story(best[pick(turn, seedOf(item.kind)) % best.length]!);
  }
  if (!kin.length || (item.weight < PAPER.notice && item.kind !== 'quiet')) return null;
  return story(kin.reduce((a, b) => (ago(b) > ago(a) ? b : a)));
}

/** The paper's name in a town of this size, and how its page is set. */
export function masthead(town: string, population: number): { name: string; style: Issue['style'] } {
  const m = [...MASTHEADS].reverse().find((x) => population >= x.population) ?? MASTHEADS[0]!;
  // ("The The Rocks Courier" is one The too many.)
  return { name: m.name.replace('{town}', () => capital(town.replace(/^the\s+/i, ''))), style: m.style };
}

/** The page's furniture: what stands under the masthead, by the page's style. */
export const paperStyle = (style: Issue['style']): (typeof MASTHEADS)[number] =>
  MASTHEADS.find((m) => m.style === style) ?? MASTHEADS[0]!;

export interface About {
  town: string;
  population: number;
  no: number;
  month: number;
  tick: number;
  /** Which words, of those that would do (the city's own, so no two towns' papers run alike). */
  seed?: number;
  /** The issues before this one, newest first. */
  before?: readonly Issue[];
}

/** An issue from a month's news, or null when there is nothing it has words for. */
export function writeIssue(about: About, news: readonly NewsItem[]): Issue | null {
  const before = about.before ?? [];
  const used = usedIn(before);
  const seed = about.seed ?? 0;
  const last = before[0];
  // The same thing two months running is less news the second time, and what led lately leaves the top to
  // something else, unless it is big.
  const told = new Set(last ? [last.lead, ...last.stories].map((s) => s.kind) : []);
  const led3 = new Set(before.slice(0, 3).map((i) => i.lead.kind));
  const ranked = rankNews(
    news.map((n) => {
      const tired = n.weight >= 60 ? 1 : led3.has(n.kind) ? 0.55 : told.has(n.kind) ? 0.75 : 1;
      return tired === 1 ? n : { ...n, weight: n.weight * tired };
    }),
  );
  let lead: Story | null = null;
  let led: NewsItem | null = null;
  const stories: Story[] = [];
  const kinds = new Set<StoryKind>();
  const turnOf = (item: NewsItem) => pick(seed, about.month, ranked.indexOf(item));
  for (const item of ranked) {
    if (item.weight < PAPER.lead && item.kind !== 'quiet') continue;
    lead = writeStory(item, turnOf(item), used, true);
    if (!lead) continue;
    led = item;
    kinds.add(item.kind);
    break;
  }
  for (const item of ranked) {
    if (!lead || stories.length >= PAPER.stories || led?.solemn) break;
    // A kind once to a page (a new clinic and a new school are two stories, not one told twice).
    if (item === led || (kinds.has(item.kind) && item.kind !== 'opening')) continue;
    const s = writeStory(item, turnOf(item), used);
    if (!s || [lead, ...stories].some((x) => x.template === s.template)) continue;
    kinds.add(item.kind);
    stories.push(s);
  }
  if (!lead || !led) return null;
  return {
    no: about.no,
    month: about.month,
    tick: about.tick,
    ...masthead(about.town, about.population),
    town: about.town,
    population: about.population,
    lead,
    stories,
    weight: Math.round(led.weight),
    ...(led.solemn ? { solemn: true } : {}),
    letters: [],
    ads: [],
    figures: [],
  };
}

/** Somebody who may write to the paper: a resident as they are, or whoever runs a business. */
export interface Writer {
  name: string;
  /** Their age, when they are young enough to say so. */
  child?: number;
  street: string;
  hood: string;
  /** How they really feel: the mood factors of where they live or work. */
  factors: readonly { label: string; value: number }[];
  trade?: boolean;
}

/** What goes round the stories: weather, letters, small ads, a correction, the numbers, a quote. */
export function furnish(
  issue: Issue,
  m: MonthNews,
  before: readonly Issue[],
  writers: readonly Writer[],
  seed: number,
  mood: 'good' | 'bad' | undefined,
): void {
  // (Beside the worst news there is, nothing: not the weather either.)
  if (issue.solemn) return;
  const { log, world } = m;
  const s = world.stats;
  const roll = (what: number) => pick(seed, issue.month, what);
  const kind = mainWeather(log);
  const skies = rested(SKIES[kind === 'heat' && log.high < 26 ? 'clear' : kind], (w) =>
    before.findIndex((i) => i.weather?.words === w),
  );
  const to = outlook(s, issue.month);
  // (Nobody needs the other glove in a month that will be warm all the same.)
  const next = rested(OUTLOOK[to === 'colder' && log.low >= 14 ? 'cooler' : to], (w) =>
    before.findIndex((i) => i.weather?.next === w),
  );
  if (log.high > -Infinity)
    issue.weather = {
      kind,
      high: Math.round(log.high),
      low: Math.round(log.low),
      words: skies[roll(1) % skies.length]!,
      next: next[roll(2) % next.length]!,
    };
  issue.figures = figures(s, log);

  const home = issue.lead.at ?? undefined;
  const facts = commonFacts(m, home);
  const grown = writers.filter((w) => !w.child && !w.trade);
  if (grown.length) {
    const pool = rested([...QUOTES.any, ...(mood ? QUOTES[mood] : [])], (q) =>
      before.findIndex((i) => !!i.quote && madeFrom(i.quote, q)),
    );
    const w = grown[roll(3) % grown.length]!;
    issue.quote = fillText(pool[roll(4) % pool.length]!, { name: w.name, address: w.street }) ?? undefined;
  }
  const tags = lifeTags(m);
  issue.letters = chooseLetters(writers, before, roll, capital(s.cityName), tags);

  // What a small ad may take for granted: the season (a warm land has only the one), and the month's news.
  const warm = isWarm(s.weather.climate);
  const season = seasonOf(calendarMonth(issue.month));
  const so = new Set<string>([
    ...tags,
    ...(kind === 'rain' || kind === 'storm' ? ['wet'] : []),
    ...(warm ? (season === 'summer' ? ['summer'] : []) : [season]),
  ]);
  const printed = before.flatMap((i) => i.ads);
  const now = ADS.map((a) => ({
    a,
    text: fillText(a.text, facts),
    // (One of the season's or the month's own among them, when there is one left.)
    own: !!a.when && so.has(a.when),
  })).filter((x) => x.text && (!x.a.when || x.own) && !printed.some((ad) => madeFrom(ad, x.a.text)));
  const shuffled = now
    .map((x, k) => ({ x, r: roll(100 + k) }))
    .sort((a, b) => a.r - b.r)
    .map(({ x }) => x);
  const seasonal = shuffled.find((x) => x.own);
  const rest = shuffled.filter((x) => x !== seasonal && !x.own);
  issue.ads = [...(seasonal ? [seasonal] : []), ...rest].slice(0, PAPER.ads).map((x) => x.text!);

  // Every third issue or so owns up to something.
  if (before.length && roll(5) % 3 === 0) {
    const left = CORRECTIONS.filter((c) => !before.some((i) => i.correction && madeFrom(i.correction, c)));
    const said = left.length ? left[roll(6) % left.length]! : null;
    issue.correction = (said && fillText(said, { ...facts, last: before[0]!.lead.headline })) ?? undefined;
  }
}

/** Whether these words came from this template: they hold everything in it but what fills its gaps. */
const madeFrom = (said: string, template: string): boolean =>
  template.split(/\{\w+\}/).every((part) => said.includes(part));

/** Those of a list never used in the issues kept (`ago`: how many issues back, −1 for never), or the longest rested. */
function rested<T>(list: readonly T[], ago: (x: T) => number): T[] {
  const at = list.map((x) => ({ x, ago: ago(x) }));
  const never = at.filter((k) => k.ago < 0);
  if (never.length) return never.map((k) => k.x);
  const most = Math.max(...at.map((k) => k.ago));
  return at.filter((k) => k.ago === most).map((k) => k.x);
}

/** Two letters at most: one from somebody with something on their mind, and one from anybody. */
function chooseLetters(
  writers: readonly Writer[],
  before: readonly Issue[],
  roll: (what: number) => number,
  town: string,
  tags: ReadonlySet<string>,
): Letter[] {
  const used = new Set(before.flatMap((i) => i.letters.map((l) => l.key)));
  // (A complaint may be made again sooner than a letter about nothing: it is still so.)
  const lately = new Set(before.slice(0, PAPER.rest - 1).flatMap((i) => i.letters.map((l) => l.key)));
  const signed = (w: Writer) =>
    w.trade ? `The management, ${w.street}` : `${w.name}${w.child ? `, aged ${w.child}` : ''}, ${w.street}`;
  const may = (l: LetterTemplate, w: Writer) =>
    (l.by === 'child') === !!w.child && (l.by === 'trade') === !!w.trade;
  const out: Letter[] = [];
  const wrote = new Set<Writer>();
  const put = (key: number, w: Writer): boolean => {
    const text = fillText(LETTERS[key]!.text, { street: w.street, hood: w.hood, town });
    if (!text) return false;
    out.push({ key, text, from: signed(w) });
    wrote.add(w);
    return true;
  };
  for (const w of writers) {
    if (out.length) break;
    const strong = [...w.factors]
      .filter((f) => Math.abs(f.value) >= 0.02)
      .sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
    for (const f of strong) {
      const about = LETTERS.map((l, key) => ({ l, key })).filter(
        ({ l, key }) => l.about?.test(f.label) && may(l, w) && !lately.has(key),
      );
      const fresh = about.filter(({ key }) => !used.has(key));
      const from = fresh.length ? fresh : about;
      if (from.length && put(from[roll(20) % from.length]!.key, w)) break;
    }
  }
  // (About the month's news, where there is a letter about it; or else about nothing.)
  const idle = LETTERS.map((l, key) => ({ l, key })).filter(
    ({ l, key }) => !l.about && !used.has(key) && (!l.after || tags.has(l.after)),
  );
  const order = [...writers].filter((w) => !wrote.has(w) && !w.trade);
  for (let k = 0; k < order.length && out.length < PAPER.letters; k++) {
    const w = order[(roll(21) + k) % order.length]!;
    const any = idle.filter(({ l }) => may(l, w));
    const news = any.filter(({ l }) => l.after);
    const mine = news.length ? news : any;
    if (mine.length) put(mine[roll(22) % mine.length]!.key, w);
  }
  return out;
}

/** The month in numbers, all of them the city's own. */
function figures(s: CityStats, log: MonthLog): Issue['figures'] {
  const num = (v: number) => Math.round(v).toLocaleString('en-US');
  const grown = s.population - log.start.population;
  const minutes = Math.round(s.avgCommute / 60);
  return [
    {
      label: 'Residents',
      value: `${num(s.population)}${grown ? ` (${grown > 0 ? '+' : '−'}${num(Math.abs(grown))})` : ''}`,
    },
    // (Nobody has been asked yet in a town a few days old.)
    ...(s.approval > 0
      ? [{ label: 'Pleased with the mayor', value: `${Math.round(s.approval * 100)}%` }]
      : []),
    ...(minutes > 0 ? [{ label: 'Getting to work', value: `${minutes} min` }] : []),
    { label: 'In the treasury', value: `${s.treasury < 0 ? '−' : ''}$${num(Math.abs(s.treasury))}` },
  ];
}

/** Ask the sim (its answers come a frame or two later). */
export type Ask = <T>(q: Query) => Promise<T>;

/** What an issue is written from, but for the picture and the store: the page's, or a script's (`scripts/dev/paper.ts`). */
export interface Desk {
  world: ClientWorld;
  names: Pick<StreetNames, 'street' | 'neighbourhood'>;
  ask: Ask;
  seed: number;
  /** Told the time each piece of the page's own work took (ms), the sim's answers not counted. */
  spent?: (ms: number) => void;
}

/** Residents and businesses with something to say this month, with how they really feel. */
export async function writersNow(d: Desk): Promise<Writer[]> {
  const thoughts = await d.ask<Thought[]>({ type: 'thoughts', count: 8 });
  const out: Writer[] = [];
  let homes = 0;
  let trades = 0;
  let children = 0;
  const tick = d.world.stats.tick;
  for (const t of thoughts) {
    const { street, hood } = placeWords(d.world, d.names, t);
    if (!street) continue;
    const where = d.world.buildings.get(t.id);
    if (!where) continue;
    if (where.zone !== 1) {
      if (trades++) continue;
      const b = await d.ask<BuildingDetails | null>({ type: 'building', id: t.id });
      if (b) out.push({ name: '', street, hood, factors: b.factors, trade: true });
      continue;
    }
    if (homes >= 4) continue;
    homes++;
    const h = await d.ask<HomeFacts | null>({ type: 'home', id: t.id });
    if (!h?.lived) continue;
    const t0 = performance.now();
    const people = residentsOf(d.world.options.seed, h, tick, 40);
    const grown = people.filter((p) => p.age >= 18);
    const young = people.filter((p) => p.age >= 6 && p.age <= 9);
    const g = grown[pick(d.seed, tick, t.id) % Math.max(1, grown.length)];
    if (g) out.push({ name: `${g.first} ${g.family}`, street, hood, factors: h.factors });
    const y = young[0];
    if (y && !children++)
      out.push({ name: `${y.first} ${y.family}`, child: y.age, street, hood, factors: h.factors });
    d.spent?.(performance.now() - t0);
  }
  return out;
}

/**
 * Write the month's issue: the sim asked once, the news ranked, the page filled. Null while nobody lives
 * here (there is nobody to read it).
 */
export async function composeIssue(
  d: Desk,
  log: MonthLog,
  known: Known,
  about: {
    month: number;
    tick: number;
    no: number;
    before: readonly Issue[];
    people: MonthNews['people'];
    stickers?: MonthNews['stickers'];
  },
): Promise<{ issue: Issue; lead: NewsItem; taxes: number[] | null } | null> {
  if (d.world.stats.population <= 0) return null;
  // (The celebrations and the water are asked after only where there are any.)
  const { world } = d;
  const party = log.of('festival').length + log.of('matchResult').length > 0;
  const shore =
    !!world.beach || log.of('beachDirty').length > 0 || world.lines.some((l) => l.mode === 'ferry');
  const [budget, writers, festivals, water] = await Promise.all([
    d.ask<BudgetReport>({ type: 'budget' }).catch(() => null),
    writersNow(d).catch(() => [] as Writer[]),
    party ? d.ask<FestivalsReport>({ type: 'festivals' }).catch(() => null) : null,
    shore ? d.ask<WaterReport>({ type: 'water' }).catch(() => null) : null,
  ]);
  const t0 = performance.now();
  const s = d.world.stats;
  const last = about.before[0];
  const m: MonthNews = {
    log,
    known,
    world: d.world,
    names: d.names,
    month: about.month,
    tick: about.tick,
    no: about.no,
    before: last ? { style: last.style, population: last.population } : null,
    budget,
    people: about.people,
    festivals,
    water,
    stickers: about.stickers,
  };
  const news = gatherNews(m);
  const issue = writeIssue(
    {
      town: s.cityName,
      population: s.population,
      no: about.no,
      month: about.month,
      tick: about.tick,
      seed: d.seed,
      before: about.before,
    },
    news,
  );
  if (!issue) return null;
  const lead =
    news.find(
      (n) => n.kind === issue.lead.kind && n.at?.x === issue.lead.at?.x && n.at?.z === issue.lead.at?.z,
    ) ?? news[0]!;
  furnish(issue, m, about.before, writers, d.seed, lead.tone);
  if (issue.lead.at) {
    const { street, hood } = placeWords(d.world, d.names, issue.lead.at);
    const list = CAPTIONS[lead.night !== undefined ? 'night' : 'day'];
    const left = list.filter((c) => !about.before.slice(0, 5).some((i) => i.caption?.endsWith(c.slice(7))));
    const from = left.length ? left : list;
    const place = street ? `${street}, ${hood}` : hood;
    issue.caption = issue.solemn
      ? place
      : fillText(from[pick(d.seed, about.month, 9) % from.length]!, { place })!;
  }
  d.spent?.(performance.now() - t0);
  return {
    issue,
    lead,
    taxes: budget ? [...budget.taxes.R, ...budget.taxes.C, ...budget.taxes.I] : null,
  };
}

/** A festival or a final to take the picture of. */
interface Party {
  key: string;
  civic: number;
  span: number;
  /** Rockets are going up over it. */
  sky: boolean;
}

/**
 * The one on now, at its best: a festival in its second half (the rockets go up over the last hours of one that
 * has any, and the lamps are lit), a final once it has been under way for a while. Null for the rest of the time.
 */
export function partyNow(stats: CityStats, tick: number): Party | null {
  const f = stats.festivals;
  const { now, match } = f ?? {};
  if (now) {
    const { looks } = FESTIVAL.get(now.id)!;
    const sky = looks.includes('fireworks');
    const big = now.size === 'big';
    // (From the middle of the rockets: a town hurrying along has only a few seconds of them.)
    const from = sky ? now.until - rocketsLast(now.id, big) * 0.6 : (now.from + now.until) / 2;
    if (tick >= from && tick < now.until - 15)
      return { key: `${now.id}:${now.from}`, civic: now.civic, span: big ? 100 : 78, sky };
  }
  if (match?.final && tick >= match.kickOff + 20 && tick < match.until)
    return { key: `final:${match.kickOff}`, civic: match.civic, span: 165, sky: false };
  return null;
}

const samePlace = (a: Place, b?: Place): boolean => !!b && Math.hypot(a.x - b.x, a.z - b.z) < 1;

/** What the test API's `getPaper` tells. */
export interface PaperReport {
  ready: boolean;
  open: boolean;
  issues: Omit<PrintedIssue, 'picture'>[];
  /** Whether each issue has its picture, newest first, and its size (bytes). */
  pictures: number[];
  /** The issue whose notice is on screen, and whether one waits unread. */
  notice: number | null;
  unread: boolean;
  /** An issue is being written now. */
  writing: boolean;
  /** This month's festival or final has had its picture taken, for the page that will tell of it. */
  snapped: boolean;
  /** The last issue's cost on the main thread (ms), beside its picture's; and what went wrong, if anything. */
  ms: number;
  pictureMs: number;
  error: string | null;
}

/** The newspaper of the city on this page: `game.life.paper`. */
export class Paper implements LifePart {
  /** The issues kept, newest first. */
  issues: PrintedIssue[] = [];
  /** The issue open on the newsstand (its number; null: the latest). */
  reading: number | null = null;
  /** The issue whose small notice is up, or waits for a card in its place to go. */
  notice: number | null = null;
  /** An issue nobody has opened yet. */
  unread = false;
  readonly store: PaperStore;

  /** Issues are kept on the device (not a lesson's: its town is only practice). */
  private keeps = true;
  /** Issues out before the page's first: a lesson's town has had a paper all along, one a month. */
  private firstNo = 0;
  /** The month's festival or final, taken while it was on: by the month's close there's nobody there. */
  private snap: { key: string; at: Place; blob: Blob } | null = null;
  private snapping = '';
  private city = '';
  private log: MonthLog | null = null;
  /** Last month's, while the others' issue of it may still come. */
  private lastLog: MonthLog | null = null;
  private known: Known | null = null;
  /** One paper for everybody in a shared city. */
  private readonly room: PaperRoom;
  /** Which opening of a city this is (a slow issue doesn't come out after another city has opened). */
  private turn = 0;
  private writing = false;
  private press: Promise<void> = Promise.resolve();
  private ms = 0;
  private pictureMs = 0;
  private error: string | null = null;

  constructor(private readonly game: Game) {
    this.store = new PaperStore();
    this.room = new PaperRoom(game, this);
  }

  get logs(): MonthLog[] {
    return [this.log, this.lastLog].filter((l): l is MonthLog => !!l);
  }

  /** Back issues from another page's stand go on this one's. */
  shelve(issue: PrintedIssue): void {
    this.issues = [...this.issues, issue].sort((a, b) => b.month - a.month).slice(0, PAPER.issues);
    if (this.keeps && this.issues.includes(issue))
      void this.store.put(this.city, issue).catch((e: unknown) => this.failed(e));
    this.unread ||= this.game.panel !== 'paper' && this.issues[0] === issue;
    this.game.notify();
  }

  /** Another page in the room sends an issue, or asks for those since a month (`RoomSession`). */
  posted(from: number, data: string): void {
    if (this.log) this.room.take(from, data);
  }
  wanted(by: number, since: number): void {
    if (this.log) this.room.answer(by, since);
  }

  /** The player's city has opened: its papers so far, but for any from a later time than it is now. */
  begin(_meta: SaveMeta | null = null, practice = false): void {
    const { world, city } = this.game;
    this.turn++;
    this.keeps = !practice;
    this.firstNo = practice ? dateOf(world.stats.tick).totalMonths : 0;
    this.snap = null;
    this.snapping = '';
    this.issues = [];
    this.reading = null;
    this.dismiss();
    this.unread = false;
    this.city = city.id;
    this.known = knownOf(world);
    this.log = new MonthLog(world.stats, this.known);
    this.lastLog = null;
    const turn = this.turn;
    if (practice) return;
    void this.store
      .issues(this.city)
      .then((all) => {
        if (turn !== this.turn) return;
        const now = this.game.world.stats.tick;
        const kept = all.map(cleanIssue).filter((i): i is PrintedIssue => !!i && i.tick <= now);
        // (One may have come out while the store was opening.)
        this.issues = [...this.issues, ...kept.filter((k) => !this.issues.some((i) => i.month === k.month))]
          .sort((a, b) => b.month - a.month)
          .slice(0, PAPER.issues);
        this.game.notify();
      })
      .catch((e: unknown) => this.failed(e))
      .then(() => {
        if (turn === this.turn) this.room.ask();
      });
  }

  frame(diff: FrameDiff): void {
    this.log?.frame(diff, this.game.world);
    const party = partyNow(diff.stats, diff.tick);
    if (party && party.key !== this.snapping) void this.snapParty(party);
  }

  /** A festival in full swing, or a final being played: its picture, for the page that tells of it. */
  private async snapParty(p: Party): Promise<void> {
    this.snapping = p.key;
    const { game, turn } = this;
    const at = game.world.civics.get(p.civic);
    const shot = at && (await photograph(game, at, { span: p.span, now: true, sky: p.sky }, p.civic));
    if (turn !== this.turn) return;
    // (No good moment for it yet, the map in hand or the clock stopped: the next frame sends for it again.)
    if (!shot) this.snapping = '';
    if (!shot) return;
    // (It waited for the player to let go of the map, and everybody went home.)
    if (partyNow(game.world.stats, game.world.stats.tick)?.key !== p.key) return;
    this.snap = { key: p.key, at: { x: at.x, z: at.z }, blob: shot.blob };
  }

  month(k: number): void {
    const { log, known } = this;
    if (!log || !known) return;
    const { world } = this.game;
    // The new month's own page, from this frame on.
    const next = new MonthLog(world.stats, known);
    this.log = next;
    this.lastLog = log;
    this.room.closed(k);
    // (One at a time: a picture may still be waiting for its moment as a fast month ends.)
    this.press = this.press.then(async () => {
      next.taxes = await this.write(k, log, known);
    });
  }

  private async write(month: number, log: MonthLog, known: Known): Promise<number[] | null> {
    const { game } = this;
    const turn = this.turn;
    // A friend's city played on alone is another city now: its papers come along.
    if (game.city.id !== this.city && this.keeps) {
      this.city = game.city.id;
      for (const i of this.issues) void this.store.put(this.city, i).catch(() => undefined);
    }
    const tick = game.world.stats.tick;
    const before = this.issues.filter((i) => i.month < month);
    this.writing = true;
    try {
      const theirs = await this.room.issue(month);
      if (turn !== this.turn) return null;
      if (theirs) {
        await this.release({ ...theirs.issue, shared: true }, theirs, turn);
        return null;
      }
      let ms = 0;
      const made = await composeIssue(
        {
          world: game.world,
          names: game.names,
          ask: (q) => game.client.query(q),
          seed: seedOf(this.city),
          spent: (t) => (ms += t),
        },
        log,
        known,
        {
          month,
          tick,
          no: (before[0]?.no ?? this.firstNo) + 1,
          before,
          people: this.followedNews(month),
          stickers: this.keeps ? game.life.stickers.wonBetween(log.since, Date.now()) : [],
        },
      );
      this.ms = ms;
      if (!made || turn !== this.turn) return made?.taxes ?? null;
      const issue: PrintedIssue = made.issue;
      const { span, night } = made.lead;
      if (this.room.send(issue, { span, night })) issue.shared = true;
      await this.release(issue, made.lead, turn);
      return made.taxes;
    } catch (e) {
      this.failed(e);
      return null;
    } finally {
      if (turn === this.turn) this.writing = false;
      game.notify();
    }
  }

  /** An issue is written, here or on a friend's page: its picture taken, and out it goes. */
  private async release(
    issue: PrintedIssue,
    lead: { span?: number; night?: number },
    turn: number,
  ): Promise<void> {
    const { snap } = this;
    this.snap = null;
    if (snap && ['festival', 'match'].includes(issue.lead.kind) && samePlace(snap.at, issue.lead.at))
      issue.picture = snap.blob;
    else if (issue.lead.at) {
      const shot = await photograph(this.game, issue.lead.at, lead, pick(seedOf(this.city), issue.month));
      if (shot) {
        issue.picture = shot.blob;
        this.pictureMs = shot.ms;
      }
    }
    if (turn === this.turn) this.publish(issue);
  }

  /** What happened this month to the residents the player follows, from their diaries. */
  private followedNews(month: number): MonthNews['people'] {
    if (!lifeReady('people')) return [];
    const { people } = this.game.life;
    return people.followed.flatMap((f) => {
      // (The new month's first entries, a birthday say, are there already: they are for the next issue.)
      const e = f.diary.filter((x) => dateOf(x.tick).totalMonths === month && x.kind !== 'met').at(-1);
      const line = e && diaryText(e);
      if (!line) return [];
      const p = people.person(f.id);
      const b = this.game.world.buildings.get(f.id.home);
      return [
        { name: `${p.first} ${p.family}`, line, gone: !!f.gone, ...(b ? { at: { x: b.x, z: b.z } } : {}) },
      ];
    });
  }

  private publish(issue: PrintedIssue): void {
    // (Played again from an earlier save, this month's paper, and any after it, are of a time that never was.)
    this.issues = [issue, ...this.issues.filter((i) => i.month < issue.month)];
    const old = this.issues.slice(PAPER.issues);
    this.issues = this.issues.slice(0, PAPER.issues);
    this.unread = this.game.panel !== 'paper' || this.reading !== null;
    // (Last month's notice, if it is still up, is of last month's paper.)
    this.dismiss();
    if (this.keeps)
      void this.store
        .publish(
          this.city,
          issue.town,
          issue,
          old.map((i) => i.month),
        )
        .catch((e: unknown) => this.failed(e));
    if (this.game.panel === 'paper') return;
    if (issue.no === 1 || issue.weight >= PAPER.notice) this.notice = issue.no;
  }

  /** Take the small notice away (`PaperNotice` does so itself once it has been up for a while). */
  dismiss(): void {
    if (this.notice === null) return;
    this.notice = null;
    this.game.notify();
  }

  /** Open the newsstand at an issue (null: the latest). */
  open(no: number | null = null): void {
    this.reading = no === null || this.issues[0]?.no === no ? null : no;
    if (this.game.panel !== 'paper') this.game.openPanel('paper');
    this.seen();
    this.game.notify();
  }

  /** The issue on show has been looked at: the first time each is counts towards a sticker. */
  seen(): void {
    const on = this.shown()?.issue;
    if (on && !on.opened) {
      on.opened = true;
      if (this.keeps) {
        this.game.life.stickers.count('papers');
        void this.store.put(this.city, on).catch((e: unknown) => this.failed(e));
      }
    }
    if (this.reading !== null) return;
    this.unread = false;
    this.dismiss();
  }

  /** The issue on show, and its place in `issues` (0 the latest); null with none. */
  shown(): { issue: PrintedIssue; at: number } | null {
    const at = Math.max(
      0,
      this.issues.findIndex((i) => i.no === this.reading),
    );
    const issue = this.issues[at];
    return issue ? { issue, at } : null;
  }

  private failed(e: unknown): void {
    this.error = e instanceof Error ? e.message : String(e);
  }

  report(): PaperReport {
    return {
      ready: lifeReady('paper'),
      open: this.game.panel === 'paper',
      issues: this.issues.map(({ picture: _picture, ...issue }) => structuredClone(issue)),
      pictures: this.issues.map((i) => i.picture?.size ?? 0),
      notice: this.notice,
      unread: this.unread,
      writing: this.writing,
      snapped: !!this.snap,
      ms: this.ms,
      pictureMs: this.pictureMs,
      error: this.error,
    };
  }
}
