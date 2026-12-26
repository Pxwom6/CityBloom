/**
 * Writing the town newspaper (City Life, feature 2): the month's news ranked and told in the templates of
 * `src/data/paperStories.ts`, with the weather, letters from residents, small ads and the rest round it. All
 * the paper's words are behind this file, so it comes later than a city's page (`src/late/words.ts`): the
 * first issue is a month off. What keeps the month and prints the issue is `paper.ts`.
 *
 * The words are chosen so a year of papers doesn't repeat itself: a template that was used in the last
 * `PAPER.rest` issues is passed over while there is another, and never leads twice in that time.
 */
import { seasonOf } from '../data/climate';
import { PAPER, fillTemplate, fillText, fits, type StoryKind, type StoryTemplate } from '../data/paper';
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
import { STORIES } from '../data/paperStories';
import type { BudgetReport, BuildingDetails, CityStats, Query } from '../sim/protocol';
import type { FestivalsReport } from '../sim/systems/festivals';
import type { HomeFacts } from '../sim/systems/homeFacts';
import type { Thought } from '../sim/systems/thoughts';
import type { WaterReport } from '../sim/systems/waterLeisure';
import { calendarMonth } from '../sim/time';
import type { StreetNames } from './names';
import { masthead, pick, seedOf, type Issue, type Letter, type Story } from './paper';
import { isWarm, lifeTags } from './paperLife';
import {
  commonFacts,
  gatherNews,
  mainWeather,
  outlook,
  placeWords,
  type Known,
  type MonthLog,
  type MonthNews,
  type NewsItem,
} from './paperNews';
import { capital } from './paperWords';
import { residentsOf } from './people';
import type { ClientWorld } from './world';

/** The month's news, heaviest first; items of one weight stay in the order they happened. */
export function rankNews(news: readonly NewsItem[]): NewsItem[] {
  return news
    .map((item, k) => ({ item, k }))
    .sort((a, b) => b.item.weight - a.item.weight || a.k - b.k)
    .map(({ item }) => item);
}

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
    // (The crab can't come back before it has gone, nor twice.)
    const before = t.follows === undefined ? 0 : (used.any.get(t.follows) ?? Infinity);
    if (before >= (used.any.get(t.id) ?? Infinity) || before === Infinity) continue;
    const words = fillTemplate(t, item.facts);
    // (Fitting the news is what makes it particular, not where it stands on the page.)
    if (words)
      kin.push({
        t,
        words,
        close: (t.when ?? []).filter((w) => w !== 'lead' && !w.startsWith('!')).length + (t.follows ? 1 : 0),
      });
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
    before: last
      ? {
          style: last.style,
          population: last.population,
          broadsheet: about.before.some((i) => i.style === 'broadsheet'),
        }
      : null,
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
