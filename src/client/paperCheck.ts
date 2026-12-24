/**
 * An issue of the town's paper from another player's page (City Life with friends), checked before anybody
 * reads it. In a shared city one page prints for everybody (`paperRoom.ts`), and nothing a player writes may be
 * shown to the others that way, so an issue counts only as far as the game itself could have printed it:
 *
 * - every story, letter, small ad, quote, caption and correction is one of the paper's own templates, word for
 *   word, but for what fills its gaps;
 * - every word in a gap is one the game knows: from its own lists (`ownWords`), or a name from the city as this
 *   page has it (its streets, districts and neighbours), or from the month's events as this page heard them;
 * - numbers are short, as the town's are, and there are no marks but a newspaper's: nothing as long as a telephone
 *   number gets through, no link, and no picture made of brackets.
 *
 * What doesn't pass is left out, and without a lead there is no issue: the page then prints its own.
 */
import { ACHIEVEMENTS } from '../data/achievements';
import { ZONED_DEFS } from '../data/buildings';
import { CIVIC } from '../data/civic';
import { CLUB_NAMES, FESTIVALS, FINAL_NAMES, LEAGUE, TITLE_NAMES, festivalWords } from '../data/festivals';
import { MASTHEADS, PAPER } from '../data/paper';
import { ADS, CAPTIONS, CORRECTIONS, LETTERS, OUTLOOK, QUOTES, SKIES, paperTexts } from '../data/paperSmalls';
import { STORIES } from '../data/paperStories';
import {
  DIARY,
  FAMILY_NAMES,
  FIRST_NAMES,
  MIND,
  MIND_ANY,
  MIND_BATTLE,
  MIND_PLACE,
  type Line,
} from '../data/people';
import { POLICIES } from '../data/policies';
import { MILESTONES } from '../data/progression';
import { STICKERS } from '../data/stickers';
import { STREET_STEMS, STREET_SUFFIX } from '../data/streetNames';
import { MAP_SIZE } from '../data/world';
import type { StreetNames } from './names';
import { NEWS_WORDS, type MonthLog } from './paperNews';
import { masthead, type Issue, type Letter, type Story } from './paper';
import { cleanIssue } from './paperStore';
import type { ClientWorld } from './world';

const splitWords = (text: string): string[] => text.toLowerCase().match(/\p{L}+/gu) ?? [];

let known: Set<string> | null = null;
/** Every word of the game's own the paper may put in a gap. Made once, the first time it is wanted. */
function ownWords(): Set<string> {
  if (known) return known;
  const out = new Set<string>();
  const add = (text: string) => splitWords(text).forEach((w) => out.add(w));
  paperTexts().forEach(add);
  for (const t of STORIES) [t.headline, t.body].forEach(add);
  const lines: Line[] = [
    ...Object.values(DIARY).flat(),
    ...MIND.flatMap((m) => m.lines),
    ...Object.values(MIND_PLACE).flat(),
    ...Object.values(MIND_ANY).flat(),
    ...MIND_BATTLE,
  ];
  for (const l of lines) add(typeof l === 'string' ? l : l.say);
  for (const d of ZONED_DEFS.values()) add(d.name);
  for (const d of CIVIC.values()) add(d.name);
  for (const list of [
    NEWS_WORDS,
    FIRST_NAMES,
    FAMILY_NAMES,
    STREET_STEMS,
    ...Object.values(STREET_SUFFIX),
    CLUB_NAMES,
    LEAGUE.others,
  ])
    list.forEach(add);
  for (const named of [POLICIES, MILESTONES, STICKERS, ACHIEVEMENTS, FESTIVALS])
    named.forEach((x) => add(x.name));
  for (const f of FESTIVALS) add(festivalWords(f.id));
  for (const names of [FINAL_NAMES, TITLE_NAMES]) Object.values(names).forEach(add);
  for (const m of MASTHEADS) [m.name, m.short].forEach(add);
  return (known = out);
}

/** The city's own names, as this page has them, and what this page heard happen this month. */
export function cityWords(
  world: ClientWorld,
  names: Pick<StreetNames, 'generatedNeighbourhood'>,
  logs: readonly Pick<MonthLog, 'happened'>[] = [],
): Set<string> {
  const out = new Set<string>();
  const add = (text: string) => splitWords(text).forEach((w) => out.add(w));
  add(world.stats.cityName);
  for (const s of world.netState.segments.values()) if (s.name) add(s.name);
  for (const d of world.districts.values()) add(d.name);
  for (const n of world.stats.region.neighbours) add(n.name);
  // (Every square of the map has a name, wherever the town has got to.)
  for (let x = 100; x < MAP_SIZE; x += 200)
    for (let z = 100; z < MAP_SIZE; z += 200) add(names.generatedNeighbourhood(x, z));
  for (const log of logs)
    for (const e of log.happened) for (const v of Object.values(e.info)) if (typeof v === 'string') add(v);
  return out;
}

/** The longest thing a gap holds: a line of somebody's diary. */
const GAP = 220;
/** Seven digits in a row, spaced or not (the town's own thousands have commas). */
const LONG_NUMBER = /(?:\d[ .-]?){7,}/;
/** The marks the paper uses beside letters and figures, and never a heap of them (nor a picture made of any). */
const MARKS = /^[\p{L}\d\s.,;:!?’‘“”'()–—−+$%°&…-]*$/u;
const HEAP = /[^\p{L}\d]{4,}/u;
/** Nothing in a gap leads anywhere. */
const LINK = /\p{L}\.\p{L}/u;

const patterns = new Map<string, RegExp>();
/** What fills a template's gaps in this text, or null if the text isn't made from it. */
function gapsOf(said: string, template: string): string[] | null {
  let p = patterns.get(template);
  if (!p) {
    const parts = template.split(/\{\w+\}/).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    p = new RegExp(`^${parts.join(`(.{1,${GAP}}?)`)}$`, 'su');
    patterns.set(template, p);
  }
  return p.exec(said)?.slice(1) ?? null;
}

export class PaperCheck {
  constructor(private readonly city: ReadonlySet<string>) {}

  /** Are these all words the game knows? */
  private plain(text: string): boolean {
    const own = ownWords();
    return (
      MARKS.test(text) &&
      !HEAP.test(text.replace(/\s+/g, '')) &&
      !LONG_NUMBER.test(text) &&
      !LINK.test(text) &&
      splitWords(text).every((w) => own.has(w) || this.city.has(w))
    );
  }

  private from(said: string, template: string): boolean {
    return gapsOf(said, template)?.every((g) => this.plain(g)) ?? false;
  }

  private story(s: Story): Story | null {
    const t = STORIES.find((x) => x.id === s.template && x.kind === s.kind);
    return t && this.from(s.headline, t.headline) && this.from(s.body, t.body) ? s : null;
  }

  private letter(l: Letter): boolean {
    const t = LETTERS[l.key];
    return !!t && this.from(l.text, t.text) && this.plain(l.from);
  }

  /** The issue with whatever isn't the paper's own left out; null when there is nothing to lead with. */
  issue(raw: unknown): Issue | null {
    const i = cleanIssue(raw);
    if (!i) return null;
    const lead = this.story(i.lead);
    if (!lead || !this.plain(i.town)) return null;
    const some = (list: readonly string[], said: string | undefined) =>
      said !== undefined && list.some((t) => this.from(said, t));
    const { weather: w } = i;
    return {
      no: i.no,
      month: i.month,
      tick: i.tick,
      ...masthead(i.town, i.population),
      town: i.town,
      population: i.population,
      lead,
      stories: i.stories.filter((s) => this.story(s)).slice(0, PAPER.stories),
      weight: i.weight,
      ...(i.solemn ? { solemn: true } : {}),
      ...(some([...QUOTES.any, ...QUOTES.good, ...QUOTES.bad], i.quote) ? { quote: i.quote! } : {}),
      ...(w && SKIES[w.kind].includes(w.words) && Object.values(OUTLOOK).some((l) => l.includes(w.next))
        ? { weather: w }
        : {}),
      letters: i.letters.filter((l) => this.letter(l)).slice(0, PAPER.letters),
      ads: i.ads
        .filter((a) =>
          some(
            ADS.map((x) => x.text),
            a,
          ),
        )
        .slice(0, PAPER.ads),
      ...(some(CORRECTIONS, i.correction) ? { correction: i.correction! } : {}),
      figures: i.figures.filter((f) => this.plain(f.label) && this.plain(f.value)).slice(0, 4),
      ...(i.caption && (this.plain(i.caption) || some([...CAPTIONS.day, ...CAPTIONS.night], i.caption))
        ? { caption: i.caption }
        : {}),
    };
  }
}
