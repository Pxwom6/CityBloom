import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS } from '../src/data/achievements';
import { CIVIC } from '../src/data/civic';
import { CITY_LIFE, LIFE_FEATURES } from '../src/data/cityLife';
import { CLIMATES, OFFERED_CLIMATES, PRESET_CLIMATE, SEASONS } from '../src/data/climate';
import { LEDGER_LABELS } from '../src/data/economy';
import { FESTIVALS, FESTIVAL_IDS } from '../src/data/festivals';
import { MASTHEADS, STORIES, fillTemplate } from '../src/data/paper';
import { AVOID, DIARY, FAMILY_NAMES, FIRST_NAMES } from '../src/data/people';
import { MILESTONES } from '../src/data/progression';
import { LOOKS, STICKERS, STICKER_FACTS, STICKER_PAGES } from '../src/data/stickers';
import { BEACH, WATER_DEFS } from '../src/data/waterLife';
import { ALL_PRESETS, MAP_PRESETS } from '../src/data/world';
import { cleanFollowed, diaryText, personOf, residentsOf } from '../src/client/people';
import { masthead, rankNews, writeIssue, writeStory } from '../src/client/paper';
import { cleanStickers, newlyWon, stickerProgress } from '../src/client/stickers';
import { lifeNotice } from '../src/client/lifeNotices';
import { HOURS_PER_DAY, TICKS_PER_MONTH, TICKS_PER_YEAR } from '../src/sim/time';

/** City Life's foundation (docs/plans/city-life-parts.md): the data's own rules, and the page's homes. */

const UNLOCKS = new Set(MILESTONES.map((m) => m.population));

describe('City Life’s flags', () => {
  it('hide what isn’t ready: the lands, their climate and the shore’s buildings', () => {
    expect(LIFE_FEATURES).toEqual(['people', 'paper', 'festivals', 'water', 'stickers', 'lands']);
    const old = ['river', 'coast', 'lakes', 'highlands'];
    expect(MAP_PRESETS.map((p) => p.id)).toEqual(CITY_LIFE.lands ? [...old, 'islands', 'desert'] : old);
    expect(ALL_PRESETS.map((p) => p.id)).toEqual([...old, 'islands', 'desert']);
    for (const c of ['arid', 'tropical'] as const) expect(OFFERED_CLIMATES.includes(c)).toBe(CITY_LIFE.lands);
    for (const d of WATER_DEFS) expect(CIVIC.has(d.id), d.id).toBe(CITY_LIFE.water);
  });

  it('the panels have a button each only once they are ready', async () => {
    const { LIFE_PANELS, lifePanels } = await import('../src/ui/Life');
    expect(LIFE_PANELS.map((p) => p.id)).toEqual(['people', 'paper', 'stickers']);
    expect(lifePanels().map((p) => p.id)).toEqual(
      LIFE_PANELS.filter((p) => CITY_LIFE[p.feature]).map((p) => p.id),
    );
  });

  it('the panels’ colours are dark enough for white words', () => {
    const css = readFileSync('src/ui/styles/life.css', 'utf8');
    const tints = [...css.matchAll(/--tint(?:-deep)?: (#[0-9a-f]{6});/g)].map((m) => m[1]!);
    expect(tints).toHaveLength(12);
    const lum = (hex: string) => {
      const [r, g, b] = [1, 3, 5]
        .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    for (const t of tints) expect(1.05 / (lum(t) + 0.05), t).toBeGreaterThanOrEqual(4.5);
  });
});

describe('festivals’ data', () => {
  it('each opens and closes within its month’s day, at sizes a city can reach', () => {
    expect(new Set(FESTIVAL_IDS).size).toBe(FESTIVALS.length);
    for (const f of FESTIVALS) {
      expect(f.hour + f.hours, f.id).toBeLessThanOrEqual(HOURS_PER_DAY);
      expect(f.looks.length, f.id).toBeGreaterThan(0);
      for (const show of [f.shows.small, f.shows.big]) expect(UNLOCKS.has(show.unlockPopulation)).toBe(true);
      expect(f.shows.big.cost).toBeGreaterThan(f.shows.small.cost);
      expect(f.shows.big.visitors).toBeGreaterThan(f.shows.small.visitors);
    }
  });

  it('City Life’s money has its lines in the budget', () => {
    for (const k of ['festivals', 'matchTakings', 'prizeMoney', 'beaches', 'moorings'])
      expect(LEDGER_LABELS[k], k).toBeTruthy();
  });
});

describe('the water’s data', () => {
  it('the shore’s buildings unlock at milestones and stand at the water', () => {
    expect(UNLOCKS.has(BEACH.unlockPopulation)).toBe(true);
    for (const d of WATER_DEFS) {
      expect(UNLOCKS.has(d.unlockPopulation), d.id).toBe(true);
      expect(d.waterfront, d.id).toBe('pier');
      expect(!!d.ferry || !!d.leisure, d.id).toBe(true);
    }
  });
});

describe('the arid climate', () => {
  it('is hot and dry, and only the desert’s', () => {
    expect(PRESET_CLIMATE.desert).toBe('arid');
    expect(Object.values(PRESET_CLIMATE).filter((c) => c === 'arid')).toHaveLength(1);
    const { temps, weights } = CLIMATES.arid;
    expect(temps).toHaveLength(12);
    expect(Math.max(...temps)).toBeGreaterThan(Math.max(...CLIMATES.continental.temps));
    for (const s of SEASONS) expect(weights[s].rain).toBeLessThan(CLIMATES.continental.weights[s].rain / 2);
  });
});

describe('the tropical climate', () => {
  it('is warm in every month, and only the islands’', () => {
    expect(PRESET_CLIMATE.islands).toBe('tropical');
    expect(Object.values(PRESET_CLIMATE).filter((c) => c === 'tropical')).toHaveLength(1);
    const { temps, swing, weights } = CLIMATES.tropical;
    expect(temps).toHaveLength(12);
    expect(Math.min(...temps) - swing).toBeGreaterThan(14);
    // Rain in every season, most in the warm half of the year.
    for (const s of SEASONS) expect(weights[s].rain).toBeGreaterThan(1);
    expect(weights.autumn.rain + weights.autumn.storm).toBeGreaterThan(weights.winter.rain * 2);
  });
});

describe('residents', () => {
  const home = { id: 812, born: 5_000, pop: 40 };

  it('names are single, listed once, and no avoided pair is ever made', () => {
    expect(new Set(FIRST_NAMES).size).toBe(FIRST_NAMES.length);
    expect(new Set(FAMILY_NAMES).size).toBe(FAMILY_NAMES.length);
    for (const pair of AVOID) {
      const first = FIRST_NAMES.find((n) => pair.startsWith(`${n} `));
      expect(first && FAMILY_NAMES.includes(pair.slice(first.length + 1)), pair).toBeTruthy();
    }
    let seen = 0;
    for (let id = 1; id < 400; id++)
      for (const p of residentsOf('names', { id, born: 0, pop: 30 }, 0)) {
        seen++;
        expect(AVOID.has(`${p.first} ${p.family}`)).toBe(false);
      }
    expect(seen).toBe(399 * 30);
  });

  it('a home’s people are the same every time, whoever else lives there, and another building’s are others', () => {
    const now = residentsOf('town', home, 20_000);
    expect(now).toHaveLength(40);
    expect(residentsOf('town', home, 20_000)).toEqual(now);
    // Fewer living there: the same people in the slots that are left.
    expect(residentsOf('town', { ...home, pop: 11 }, 20_000)).toEqual(now.slice(0, 11));
    const names = (list: typeof now) => list.map((p) => `${p.first} ${p.family}`).join();
    expect(names(residentsOf('town', { ...home, born: 6_000 }, 20_000))).not.toBe(names(now));
    expect(names(residentsOf('elsewhere', home, 20_000))).not.toBe(names(now));
  });

  it('a household shares a family name and holds its own slots', () => {
    for (const p of residentsOf('town', home, 20_000)) {
      expect(p.household).toContain(p.id.slot);
      for (const slot of p.household) {
        const other = personOf('town', { ...p.id, slot }, 20_000);
        expect(other.family).toBe(p.family);
        expect(other.household).toEqual(p.household);
      }
    }
  });

  it('everyone grows a year older once a year, in the month of their birthday', () => {
    for (let slot = 0; slot < 12; slot++) {
      const id = { home: 3, born: 0, slot };
      const at = (m: number) => personOf('town', id, m * TICKS_PER_MONTH);
      const start = at(0).age;
      for (let m = 1; m <= 36; m++) {
        const older = at(m).age - at(m - 1).age;
        // Month 0 is March (calendar month 2).
        expect(older, `slot ${slot}, month ${m}`).toBe((m + 2) % 12 === at(0).birthday ? 1 : 0);
      }
      expect(personOf('town', id, 10 * TICKS_PER_YEAR).age).toBe(start + 10);
    }
  });

  it('the residents a save says are followed are checked on opening', () => {
    const good = {
      id: { home: 4, born: 10, slot: 2 },
      since: 900,
      diary: [{ tick: 900, kind: 'met', line: 0, facts: { street: 'Mill Lane' } }],
    };
    const list = cleanFollowed([
      good,
      good,
      { id: { home: -1, born: 0, slot: 0 }, since: 0 },
      { id: { home: 5, born: 0, slot: 0 }, since: 0, diary: [{ tick: 1, kind: 'teleported', line: 0 }] },
      'nobody',
    ]);
    expect(list).toEqual([good, { id: { home: 5, born: 0, slot: 0 }, since: 0, diary: [] }]);
    expect(diaryText(list[0]!.diary[0]!)).toMatch(/^Met the mayor on Mill Lane\. /);
    // (A fact gone from an edited save: no words rather than a hole.)
    expect(diaryText({ tick: 1, kind: 'met', line: 0, facts: {} })).toBeNull();
    for (const raw of [null, {}, 'x', 7]) expect(cleanFollowed(raw)).toEqual([]);
    const many = Array.from({ length: 9 }, (_, k) => ({ ...good, id: { home: k + 1, born: 0, slot: 0 } }));
    expect(cleanFollowed(many)).toHaveLength(6);
  });

  it('every diary line uses words, not holes', () => {
    for (const [kind, lines] of Object.entries(DIARY)) expect(lines.length, kind).toBeGreaterThan(0);
  });
});

describe('the newspaper', () => {
  it('every template needs exactly the facts it prints, and prints none without them', () => {
    expect(new Set(STORIES.map((t) => t.id)).size).toBe(STORIES.length);
    for (const t of STORIES) {
      const used = new Set([...`${t.headline} ${t.body}`.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!));
      expect([...used].sort(), t.id).toEqual([...t.needs].sort());
      const facts = Object.fromEntries(t.needs.map((k) => [k, `<${k}>`]));
      const words = fillTemplate(t, facts)!;
      expect(`${words.headline}${words.body}`).not.toMatch(/[{}]/);
      for (const k of t.needs)
        expect(fillTemplate(t, { ...facts, [k]: '' }), `${t.id} without ${k}`).toBeNull();
    }
  });

  it('leads with the heaviest news it has words for, and a quiet month still has a paper', () => {
    const about = { town: 'Ashford', population: 6_000, no: 3, month: 12, tick: 17_000 };
    const quiet = { kind: 'quiet' as const, weight: 1, facts: { town: 'Ashford' } };
    const grown = {
      kind: 'milestone' as const,
      weight: 60,
      facts: { town: 'Ashford', rank: 'large town', residents: '5,000' },
      at: { x: 5, z: 6 },
    };
    // (Nothing can be said of this one yet: no template of its kind.)
    const wordless = { kind: 'sticker' as const, weight: 99, facts: {} };
    expect(rankNews([quiet, grown, wordless]).map((n) => n.weight)).toEqual([99, 60, 1]);
    const issue = writeIssue(about, [quiet, wordless, grown])!;
    expect(issue.lead).toMatchObject({ headline: 'Ashford is now a large town', at: { x: 5, z: 6 } });
    expect(issue.stories.map((s) => s.kind)).toEqual(['quiet']);
    expect(issue).toMatchObject({ name: 'The Ashford Courier', style: 'broadsheet', no: 3 });
    expect(writeIssue(about, [wordless])).toBeNull();
    expect(writeStory(quiet, 7)?.headline).toBe('Nothing happens in Ashford');
    expect(masthead('Ashford', 0)).toEqual({ name: 'The Ashford Newsletter', style: 'newsletter' });
    expect(MASTHEADS[0]!.population).toBe(0);
  });
});

describe('the sticker book', () => {
  it('has the 14 old achievements under their own ids, and a page for every sticker', () => {
    expect(ACHIEVEMENTS).toHaveLength(14);
    for (const a of ACHIEVEMENTS)
      expect(STICKERS.find((s) => s.id === a.id)?.check).toEqual({ by: 'achievement', id: a.id });
    expect(new Set(STICKERS.map((s) => s.id)).size).toBe(STICKERS.length);
    const pages = new Set(STICKER_PAGES.map((p) => p.id));
    for (const s of STICKERS) {
      expect(pages.has(s.page), s.id).toBe(true);
      if (s.check.by === 'city') expect(STICKER_FACTS).toContain(s.check.fact);
      if (s.check.by === 'achievement') continue;
      expect(s.check.goal, s.id).toBeGreaterThan(0);
    }
    for (const l of LOOKS)
      expect(
        STICKERS.some((s) => s.id === l.sticker),
        l.id,
      ).toBe(true);
  });

  it('counts each kind of sticker from where it says, and wins it once', () => {
    const facts = { parks: 7, visitors: 0, stops: 0 };
    const world = { achievements: { village: 900 }, facts, counts: { photos: 2 } };
    const of = (id: string) =>
      stickerProgress(
        STICKERS.find((s) => s.id === id)!,
        world,
      );
    expect(of('village')).toEqual({ have: 1, goal: 1 });
    expect(of('greenThumb')).toEqual({ have: 7, goal: 10 });
    expect(of('sayCheese')).toEqual({ have: 1, goal: 1 });
    const record = cleanStickers({ won: { village: 5 } });
    expect(newlyWon(record, world).map((s) => s.id)).toEqual(['sayCheese']);
  });

  it('a stored book is checked: unknown stickers, looks not earned and odd counts go', () => {
    expect(
      cleanStickers({
        won: { village: 5, teleporter: 6, lightsOn: 'yes' },
        counts: { photos: 3, lessons: -2 },
        looks: { lamp: 'lamp-lantern', roof: 'gold' },
      }),
    ).toEqual({ won: { village: 5 }, counts: { photos: 3 }, looks: {} });
    expect(cleanStickers({ won: { lightsOn: 9 }, looks: { lamp: 'lamp-lantern' } }).looks).toEqual({
      lamp: 'lamp-lantern',
    });
    for (const raw of [null, 'x', []]) expect(cleanStickers(raw)).toEqual({ won: {}, counts: {}, looks: {} });
  });
});

describe('City Life’s news', () => {
  it('has words for each event it names, and none for the others', () => {
    const say = (kind: string, info: Record<string, number | string> = {}) =>
      lifeNotice({ kind, info })?.text;
    expect(say('festival', { festival: 'harvest', size: 'big' })).toBe('Harvest market has begun.');
    expect(say('festivalOver', { festival: 'lights', visitors: 1234 })).toBe(
      'Winter lights is over: 1,234 visitors came.',
    );
    expect(say('festivalOff', { festival: 'townday', why: 'there is no park to hold it in' })).toBe(
      'Town Day was called off: there is no park to hold it in.',
    );
    expect(say('matchResult', { them: 'Marrowdene', home: 2, away: 1 })).toBe(
      'Full time: the city beat Marrowdene, 2–1.',
    );
    expect(say('matchResult', { them: 'Marrowdene', home: 0, away: 0 })).toMatch(/drew with/);
    expect(say('titleWon', { title: 'cup' })).toBe('The city’s team has won the cup!');
    for (const kind of ['ferryStarted', 'beachDirty', 'beachClean']) expect(say(kind), kind).toBeTruthy();
    for (const kind of ['matchDay', 'fire', 'constructor', 'toString'])
      expect(lifeNotice({ kind })).toBeNull();
  });
});
