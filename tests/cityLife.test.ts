import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS } from '../src/data/achievements';
import { CIVIC } from '../src/data/civic';
import { CITY_LIFE, LIFE_FEATURES } from '../src/data/cityLife';
import { CLIMATES, OFFERED_CLIMATES, PRESET_CLIMATE, SEASONS } from '../src/data/climate';
import { LEDGER_LABELS } from '../src/data/economy';
import { FESTIVALS, FESTIVAL_IDS, clubOf } from '../src/data/festivals';
import { MASTHEADS, PAPER, fillTemplate, type StoryKind } from '../src/data/paper';
import { COMMON_FACTS, FACTS, STORIES } from '../src/data/paperStories';
import { ADS, CAPTIONS, CORRECTIONS, LETTERS, OUTLOOK, QUOTES, SKIES } from '../src/data/paperSmalls';
import { AVOID, DIARY, FAMILY_NAMES, FIRST_NAMES } from '../src/data/people';
import { MILESTONES } from '../src/data/progression';
import { LOOKS, STICKERS, STICKER_FACTS, STICKER_PAGES } from '../src/data/stickers';
import { BEACH, WATER_DEFS } from '../src/data/waterLife';
import { ALL_PRESETS, MAP_PRESETS } from '../src/data/world';
import { CityLife, type LifeMeta } from '../src/client/cityLife';
import { cleanFollowed, diaryText, personOf, residentsOf } from '../src/client/people';
import { masthead, type Issue } from '../src/client/paper';
import { composeIssue, rankNews, writeIssue, writeStory } from '../src/client/paperDesk';
import { MonthLog, gatherNews, knownOf } from '../src/client/paperNews';
import { drawPicture, evenLines, fitText, wrapText } from '../src/client/paperShare';
import { cleanIssue, overLimit } from '../src/client/paperStore';
import { StreetNames } from '../src/client/names';
import { ClientWorld } from '../src/client/world';
import { Player } from '../src/sim/ai/mayor';
import type { WaterReport } from '../src/sim/systems/waterLeisure';
import { Sim } from '../src/sim/sim';
import { cleanStickers, newlyWon, stickerProgress } from '../src/client/stickers';
import { lifeNotice, onNow } from '../src/client/lifeNotices';
import { HOURS_PER_DAY, TICKS_PER_MONTH, TICKS_PER_YEAR, dateOf } from '../src/sim/time';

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

  it('a fault in one of them is no reason for the city not to be saved', () => {
    class Part {
      begin(): void {}
    }
    const kinds = {
      People: class extends Part {
        save(): void {
          throw new Error('a diary gone wrong');
        }
      },
      Paper: class extends Part {
        save(meta: LifeMeta): void {
          meta.life = { ...meta.life, paper: 'the month in hand' };
        }
      },
      StickerBook: Part,
    };
    const life = new CityLife({ world: { stats: { tick: 0 } } } as never);
    life.bring(kinds as never);
    life.begin(null);
    const meta: LifeMeta = {};
    life.save(meta);
    expect(meta).toEqual({ life: { paper: 'the month in hand' } });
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
  /** Everything the paper could print, with what it is, for the rules that hold for all of it. */
  const printed: [string, string][] = [
    ...STORIES.map((t): [string, string] => [t.id, `${t.headline} ${t.body}`]),
    ...LETTERS.map((l, k): [string, string] => [`letter ${k}`, l.text]),
    ...ADS.map((x, k): [string, string] => [`ad ${k}`, x.text]),
    ...CORRECTIONS.map((c, k): [string, string] => [`correction ${k}`, c]),
    ...Object.values(QUOTES).flatMap((list) => list.map((q): [string, string] => ['quote', q])),
    ...Object.values(CAPTIONS).flatMap((list) => list.map((q): [string, string] => ['caption', q])),
    ...[...Object.values(SKIES), ...Object.values(OUTLOOK)].flatMap((l) =>
      l.map((q): [string, string] => ['weather', q]),
    ),
  ];

  it('every template needs exactly the facts it prints, and prints none without them', () => {
    expect(new Set(STORIES.map((t) => t.id)).size).toBe(STORIES.length);
    for (const t of STORIES) {
      const used = new Set([...`${t.headline} ${t.body}`.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!));
      expect([...used].sort(), t.id).toEqual([...t.needs].sort());
      const known: readonly string[] = [...COMMON_FACTS, ...(FACTS[t.kind] ?? [])];
      for (const k of t.needs) expect(known, `${t.id} asks for ${k}`).toContain(k);
      const facts = Object.fromEntries(t.needs.map((k) => [k, `<${k}>`]));
      const words = fillTemplate(t, facts)!;
      expect(`${words.headline}${words.body}`).not.toMatch(/[{}]/);
      for (const k of t.needs)
        expect(fillTemplate(t, { ...facts, [k]: '' }), `${t.id} without ${k}`).toBeNull();
    }
  });

  it('has three stories or more for each kind of news, and a dozen fronts for a quiet month', () => {
    const kinds = new Map<string, number>();
    for (const t of STORIES) kinds.set(t.kind, (kinds.get(t.kind) ?? 0) + 1);
    for (const [kind, n] of kinds) expect(n, kind).toBeGreaterThanOrEqual(3);
    expect(kinds.get('quiet')).toBeGreaterThanOrEqual(PAPER.rest);
    // What comes round every year has more, and each festival has its own.
    for (const k of ['festival', 'match'] as const) expect(kinds.get(k), k).toBeGreaterThanOrEqual(24);
    for (const id of FESTIVAL_IDS)
      expect(STORIES.filter((t) => t.when?.includes(id)).length, id).toBeGreaterThanOrEqual(3);
    for (const [kind, tag] of [
      ['match', 'won'],
      ['match', 'lost'],
      ['match', 'cup'],
      ['ferry', 'running'],
      ['beach', 'sunny'],
      ['season', 'tropical'],
      ['season', 'arid'],
    ] as const)
      expect(
        STORIES.filter((t) => t.kind === kind && t.when?.includes(tag)).length,
        `${kind} ${tag}`,
      ).toBeGreaterThanOrEqual(4);
    // One headline to a story: no two begin a page alike.
    expect(new Set(STORIES.map((t) => t.headline)).size).toBe(STORIES.length);
  });

  it('is never cruel: nobody is hurt in it, in a war or out of one', () => {
    const cruel =
      /\b(kill|dead|death|die[sd]?|dying|injur|wound|hurt|blood|casualt|corpse|grave|funeral|victim|stupid|idiot|fat|ugly|poor people)/i;
    for (const [id, text] of printed) expect(text, id).not.toMatch(cruel);
  });

  it('is printed properly: short enough, curly quotes, one space, a stop at the end', () => {
    for (const t of STORIES) {
      expect(t.headline.length, t.id).toBeLessThanOrEqual(62);
      expect(t.body.length, t.id).toBeLessThanOrEqual(260);
      expect(t.headline, t.id).not.toMatch(/\.$/);
      expect(t.body, t.id).toMatch(/([.?!]|[.?!]”|\{line\})$/);
    }
    for (const [id, text] of printed) expect(text, id).not.toMatch(/['"]| {2}|\s$/);
  });

  it('leads with the heaviest news it has words for, and a quiet month still has a paper', () => {
    const about = { town: 'Ashford', population: 6_000, no: 3, month: 12, tick: 17_000 };
    const common = {
      town: 'Ashford',
      street: 'Mill Lane',
      hood: 'Old Town',
      month: 'March',
      paper: 'Courier',
    };
    const quiet = { kind: 'quiet' as const, weight: 15, facts: common };
    const grown = {
      kind: 'milestone' as const,
      weight: 60,
      facts: { ...common, rank: 'large town', residents: '5,000' },
      at: { x: 5, z: 6 },
    };
    // (Nothing can be said of this one: it hasn't the facts any of its words want.)
    const wordless = { kind: 'sticker' as const, weight: 99, facts: {} };
    expect(rankNews([quiet, grown, wordless]).map((n) => n.weight)).toEqual([99, 60, 15]);
    const issue = writeIssue(about, [quiet, wordless, grown])!;
    expect(issue.lead).toMatchObject({ kind: 'milestone', at: { x: 5, z: 6 } });
    expect(issue.lead.headline + issue.lead.body).toMatch(/Ashford.*large town|large town.*Ashford/s);
    expect(issue.stories.map((s) => s.kind)).toEqual(['quiet']);
    // Beside real news, no story says that nothing happened.
    expect(STORIES.find((t) => t.id === issue.stories[0]!.template)?.when ?? []).not.toContain('lead');
    expect(issue).toMatchObject({ name: 'The Ashford Courier', style: 'broadsheet', no: 3 });
    expect(writeIssue(about, [wordless])).toBeNull();
    expect(masthead('Ashford', 0)).toEqual({ name: 'The Ashford Newsletter', style: 'newsletter' });
    expect(masthead('the Rocks', 0).name).toBe('The Rocks Newsletter');
    expect(MASTHEADS[0]!.population).toBe(0);
  });

  it('no two issues of a year lead with the same story, whatever keeps happening', () => {
    const common = {
      town: 'Ashford',
      street: 'Mill Lane',
      hood: 'Old Town',
      month: 'March',
      paper: 'Courier',
    };
    const same = { ...common, residents: '900', people: '900 people', kind: 'village' };
    const before: Issue[] = [];
    for (let m = 0; m < 48; m++) {
      const issue = writeIssue(
        { town: 'Ashford', population: 900, no: m + 1, month: m, tick: m * 1440, seed: 7, before },
        [
          { kind: 'quiet', weight: 15, facts: same },
          // A fire that burns a building down, every single month.
          { kind: 'fire', weight: 40, facts: { ...same, Lost: 'One building' }, tags: ['lost'] },
        ],
      )!;
      const year = before.slice(0, PAPER.rest - 1).map((i) => i.lead.template);
      expect(year, `month ${m}`).not.toContain(issue.lead.template);
      before.unshift(issue);
      before.length = Math.min(before.length, PAPER.issues);
    }
  });

  it('a stored issue is checked: another version’s, or anything else', () => {
    const issue = writeIssue({ town: 'Ashford', population: 10, no: 1, month: 0, tick: 1_020 }, [
      { kind: 'quiet', weight: 15, facts: { town: 'Ashford', month: 'March', people: '10 people' } },
    ])!;
    expect(cleanIssue(structuredClone(issue))).toEqual(issue);
    for (const raw of [
      null,
      7,
      'x',
      [],
      {},
      { ...issue, lead: null },
      { ...issue, no: -1 },
      { ...issue, name: 3 },
    ])
      expect(cleanIssue(raw)).toBeNull();
    expect(
      cleanIssue({
        ...issue,
        style: 'tabloid',
        stories: [{ headline: 'x' }, 7, issue.lead],
        letters: ['no', { text: 'Dear', from: 5 }],
        ads: [4, 'Jigsaw, 999 pieces.'],
        weather: { kind: 'frogs', high: 1 },
        picture: 'data:image/png,',
      }),
    ).toMatchObject({
      style: 'newsletter',
      stories: [issue.lead],
      letters: [],
      ads: ['Jigsaw, 999 pieces.'],
    });
  });

  it('past the device’s limit the cities printed least lately give up their papers, never this one', () => {
    const cities = [
      { id: 'here', lastAt: 1 },
      { id: 'new', lastAt: 30 },
      { id: 'old', lastAt: 10 },
      { id: 'older', lastAt: 5 },
    ];
    const issues = cities.flatMap((c) => [
      { city: c.id, bytes: 60 },
      { city: c.id, bytes: 40 },
    ]);
    expect(overLimit(cities, issues, 400, 'here')).toEqual([]);
    expect(overLimit(cities, issues, 399, 'here')).toEqual(['older']);
    expect(overLimit(cities, issues, 250, 'here')).toEqual(['older', 'old']);
    expect(overLimit(cities, issues, 0, 'here')).toEqual(['older', 'old', 'new']);
  });

  it('takes the colour out of a solemn picture, with a filter or without (Safari’s canvas has none)', () => {
    const laid = (filters: boolean, solemn: boolean) => {
      const seen: { mode: string; fill: string; filter: string; what: string }[] = [];
      const own: Record<string, unknown> = { globalCompositeOperation: 'source-over', fillStyle: '' };
      if (filters) own.filter = 'none';
      const note = (what: string) => () =>
        seen.push({
          what,
          mode: String(own.globalCompositeOperation),
          fill: String(own.fillStyle),
          filter: filters ? String(own.filter) : 'none',
        });
      own.drawImage = note('picture');
      own.fillRect = note('fill');
      own.save = own.restore = () => undefined;
      drawPicture(
        own as unknown as CanvasRenderingContext2D,
        { width: 50, height: 30 } as HTMLImageElement,
        0,
        0,
        100,
        60,
        false,
        solemn,
        { soft: '#555', body: 'serif' },
      );
      return seen.slice(seen.findIndex((s) => s.what === 'picture'));
    };
    expect(laid(true, true)[0]!.filter).toContain('grayscale(1)');
    expect(laid(true, true).some((s) => s.mode === 'saturation')).toBe(false);
    expect(laid(false, true)[1]).toMatchObject({ what: 'fill', mode: 'saturation', fill: '#808080' });
    // The warm wash goes on as usual after it, and an everyday picture keeps its colours.
    expect(laid(false, true)[2]).toMatchObject({ what: 'fill', mode: 'source-over' });
    expect(laid(false, false).some((s) => s.mode === 'saturation')).toBe(false);
  });

  it('the page to share: words wrap, a long name fits, a headline breaks evenly', () => {
    const ten = (s: string) => s.length * 10;
    expect(wrapText('one two three four', 90, ten)).toEqual(['one two', 'three', 'four']);
    expect(wrapText('Llanfairpwllgwyngyll', 100, ten)).toEqual(['Llanfairpw', 'llgwyngyll']);
    expect(evenLines(['Marlow Bridge needs a', 'bigger sign'], ten)).toEqual([
      'Marlow Bridge',
      'needs a bigger sign',
    ]);
    const { name } = masthead('Upper Little Wobblingford', 9_000);
    const { size, lines } = fitText(
      name,
      984,
      1,
      [124, 100, 76, 56, 50, 44, 38],
      (z) => (s) => s.length * z * 0.52,
    );
    expect(lines).toEqual([name]);
    expect(size).toBeGreaterThanOrEqual(50);
  });
});

describe('a town’s papers', () => {
  /** A careful mayor's town as this page would see it, a paper written at each month's close. */
  async function play(months: number, during?: (sim: Sim, month: number) => void) {
    const sim = new Player('careful', { seed: 'balance', cityName: 'ashford', rivals: true });
    const world = new ClientWorld(sim.sim.snapshot());
    const names = new StreetNames(world);
    const known = knownOf(world);
    let log = new MonthLog(world.stats, known);
    let k = dateOf(sim.sim.tick).totalMonths;
    const issues: Issue[] = [];
    const facts: { population: number; streets: Set<string>; treasury: number }[] = [];
    while (issues.length < months) {
      sim.play();
      for (let i = 0; i < 18; i++) {
        sim.sim.advance(20);
        const diff = sim.sim.collectFrame();
        world.applyFrame(diff);
        log.frame(diff, world);
        const now = dateOf(diff.tick).totalMonths;
        if (now === k) continue;
        during?.(sim.sim, now);
        const closed = log;
        log = new MonthLog(world.stats, known);
        const made = await composeIssue(
          { world, names, ask: (q) => Promise.resolve(sim.sim.query(q) as never), seed: 11 },
          closed,
          known,
          { month: k, tick: diff.tick, no: issues.length + 1, before: issues, people: [] },
        );
        k = now;
        if (!made) continue;
        log.taxes = made.taxes;
        issues.unshift(made.issue);
        facts.push({
          population: world.stats.population,
          treasury: world.stats.treasury,
          streets: new Set([...world.netState.segments.values()].map((s) => s.name ?? '')),
        });
      }
    }
    return { issues: issues.reverse(), facts };
  }

  it('a year of them is whole, true to the city, and never tells one story twice at the top', async () => {
    const { issues, facts } = await play(14);
    const residents = /^\D*([\d,]+)/;
    expect(issues.map((i) => i.no)).toEqual(issues.map((_, k) => k + 1));
    expect(issues[0]!.lead.kind).toBe('first');
    expect(
      issues.some((i) => i.lead.kind === 'anniversary' || i.stories.some((s) => s.kind === 'anniversary')),
    ).toBe(true);
    expect(new Set(issues.slice(0, 12).map((i) => i.lead.template)).size).toBe(12);
    issues.forEach((i, n) => {
      const all = JSON.stringify(i);
      expect(all, `no. ${i.no}`).not.toMatch(/[{]\w+[}]|undefined|NaN|null/);
      expect(all.length, `no. ${i.no}`).toBeLessThan(10_000);
      expect(i.name).toBe('The Ashford Newsletter');
      expect(i.stories.length, `no. ${i.no}`).toBeGreaterThanOrEqual(2);
      expect(i.ads).toHaveLength(3);
      expect(i.letters.length).toBeGreaterThan(0);
      expect(i.weather!.high).toBeGreaterThanOrEqual(i.weather!.low);
      // The numbers are the city's own.
      expect(residents.exec(i.figures[0]!.value)![1]).toBe(facts[n]!.population.toLocaleString('en-US'));
      expect(i.figures.at(-1)!.value).toBe(`$${facts[n]!.treasury.toLocaleString('en-US')}`);
      // Everybody who writes in lives on a street that is there.
      for (const l of i.letters) {
        const street = l.from.split(', ').at(-1)!;
        expect(facts[n]!.streets, l.from).toContain(street);
      }
    });
    // No letter twice in a year, nor an ad while the stand still has the one before.
    const letters = issues.slice(0, 11).flatMap((i) => i.letters.map((l) => l.key));
    expect(new Set(letters).size).toBe(letters.length);
    const ads = issues.flatMap((i) => i.ads);
    expect(new Set(ads).size).toBe(ads.length);
    // Nor next month's weather in the same words as last month's (three Septembers looked for one glove).
    issues
      .slice(1)
      .forEach((i, k) => expect(i.weather!.next, `no. ${i.no}`).not.toBe(issues[k]!.weather!.next));
  }, 60_000);

  it('every event it knows has words, in peace, in war and after the bomb', async () => {
    const sim = Sim.create({ seed: 'paper', cityName: 'Ashford', rivals: true });
    const world = new ClientWorld(sim.snapshot());
    const known = knownOf(world);
    const n = world.stats.region.neighbours[0]!;
    const told = (kind: string, info: Record<string, string | number>, id: number = n.id) => {
      const log = new MonthLog(world.stats, known);
      log.frame({ tick: sim.tick + 60, stats: world.stats, events: [{ kind, id, info }] }, world);
      return gatherNews({
        log,
        known,
        world,
        names: { street: () => 'Mill Lane', neighbourhood: () => 'Old Town' },
        month: 5,
        tick: sim.tick,
        no: 6,
        before: { style: 'newsletter', population: 0 },
        budget: null,
        people: [{ name: 'Meera Novak', line: 'Meera has a new job.', gone: false }],
      });
    };
    const cases: [string, Record<string, string | number>, StoryKind, number?][] = [
      ...['earthquake', 'tornado', 'flood', 'meteor'].flatMap((kind): typeof cases => [
        ['disasterOver', { kind, destroyed: 0, damaged: 0, roads: 0, x: 90, z: 1000 }, 'disaster'],
        ['disasterOver', { kind, destroyed: 0, damaged: 4, roads: 1, x: 90, z: 1000 }, 'disaster'],
        ['disasterOver', { kind, destroyed: 7, damaged: 4, roads: 1, x: 90, z: 1000 }, 'disaster'],
      ]),
      ['milestone', {}, 'milestone', 2],
      ['campaign', {}, 'election'],
      ['electionWon', { share: 0.61 }, 'election'],
      ['electionLost', { share: 0.44 }, 'election'],
      ['launch', {}, 'launch'],
      ['moneyNegative', {}, 'money'],
      ['loanRepaid', {}, 'money'],
      ['battleEnded', { from: n.name, outcome: 'repelled' }, 'war'],
      ['battleEnded', { from: n.name, outcome: 'raided', collapsed: 3 }, 'war'],
      ['expeditionReport', { to: n.name, outcome: 'raided' }, 'war'],
      ['expeditionReport', { to: n.name, outcome: 'repelled' }, 'war'],
      [
        'diplomacy',
        { what: 'declaredOn', text: `${n.name} declares war on the city: “We are bored”.` },
        'war',
      ],
      ['diplomacy', { what: 'signed', text: `A treaty signed with ${n.name}: peace` }, 'war'],
      ['diplomacy', { what: 'neutral', text: 'The city declares itself neutral' }, 'war'],
      ['bombLanded', { from: n.name, x: 90, z: 1000 }, 'atom'],
      ['bombStopped', { from: n.name }, 'atom'],
      ['bombFired', { to: n.name }, 'atom'],
      ['bombReady', {}, 'atom'],
      ['nuclearWinter', { depth: 1 }, 'atom'],
      ['rivalBomb', { name: n.name, stage: 5, text: `${n.name} has finished an atom bomb.` }, 'atom'],
    ];
    for (const [kind, info, about, id] of cases) {
      const news = told(kind, info, id);
      const item = news.find((x) => x.kind === about)!;
      const where = `${kind} ${JSON.stringify(info)}`;
      expect(item, where).toBeTruthy();
      // (On an empty map there is no street to name: a story that wants one gets it here.)
      const facts = { ...item.facts, street: 'Mill Lane', hood: 'Old Town' };
      for (const leads of [true, false])
        for (let turn = 0; turn < 8; turn++) {
          const s = writeStory({ ...item, facts }, turn, undefined, leads);
          expect(s, where).toBeTruthy();
          expect(`${s!.headline} ${s!.body}`, where).not.toMatch(/undefined|NaN|\.\.|bored/);
        }
      expect(news.find((x) => x.kind === 'person')?.facts.line).toBe('Meera has a new job.');
    }
    // A page with the bomb on it carries nothing else.
    const worst = writeIssue(
      { town: 'Ashford', population: 9_000, no: 6, month: 5, tick: 0 },
      told('bombLanded', { from: n.name, x: 90, z: 1000 }),
    )!;
    expect(worst).toMatchObject({ solemn: true, stories: [], lead: { kind: 'atom' } });
  });

  /** A month's news, and its front page, from a few events and what the city says of itself. */
  function month(
    events: { kind: string; id: number; info?: Record<string, string | number>; tick?: number }[],
    more: Partial<Parameters<typeof gatherNews>[0]> & {
      preset?: 'islands' | 'desert' | 'river';
      goals?: number[][];
    } = {},
  ) {
    const sim = Sim.create({ seed: 'paper', cityName: 'Ashford', preset: more.preset ?? 'river' });
    const world = new ClientWorld(sim.snapshot());
    const known = knownOf(world);
    known.civics.set(77, { def: 'stadium', x: 500, z: 600 });
    const log = new MonthLog(world.stats, known);
    if (more.goals)
      log.goals = { civic: 77, home: more.goals[0], away: more.goals[1] } as unknown as MonthLog['goals'];
    for (const e of events)
      log.frame({ tick: e.tick ?? sim.tick + 60, stats: world.stats, events: [e] }, world);
    const news = gatherNews({
      log,
      known,
      world,
      names: { street: () => 'Mill Lane', neighbourhood: () => 'Old Town' },
      month: 24,
      tick: sim.tick,
      no: 6,
      before: { style: 'newsletter', population: 0 },
      budget: null,
      people: [],
      ...more,
    }).map((n) => ({ ...n, facts: { ...n.facts, street: 'Mill Lane', hood: 'Old Town' } }));
    const of = (kind: StoryKind) => news.filter((n) => n.kind === kind);
    const lead = writeIssue({ town: 'Ashford', population: 900, no: 6, month: 24, tick: 0 }, news)!.lead;
    /** Every way each of them may be told, at the top of the page and below it. */
    const said = (kind: StoryKind) =>
      of(kind).flatMap((n) =>
        [true, false].flatMap((top) =>
          Array.from({ length: 12 }, (_, turn) => {
            const w = writeStory(n, turn, undefined, top);
            return w ? `${w.headline} | ${w.body}` : '';
          }),
        ),
      );
    return { news, of, lead, said };
  }
  const US = { us: 'Ashford', them: 'Norton', crowd: 9_120 };

  it('the crab comes back only after it has moved out, and once', () => {
    const id = (headline: string) => STORIES.find((t) => t.headline === headline)!.id;
    const [out, back] = [id('Crab moves out'), id('Crab back')];
    const item = (tag: string) =>
      ({
        kind: 'beach',
        weight: 40,
        tags: [tag],
        facts: { street: 'Mill Lane', hood: 'Old Town', high: 24 },
      }) as never;
    /** The stories a clean beach may get, after issues that had these (newest first). */
    const clean = (...before: string[]) => {
      const used = { any: new Map(before.map((t, k) => [t, k + 1])), led: new Map<string, number>() };
      return new Set(
        Array.from({ length: 24 }, (_, turn) => writeStory(item('clean'), turn, used)?.template),
      );
    };
    expect(clean()).not.toContain(back);
    expect(clean('beach-1')).not.toContain(back);
    // It has gone: then it is the story there is to tell.
    expect(clean(out)).toEqual(new Set([back]));
    expect(clean('beach-1', out)).toEqual(new Set([back]));
    // Home already, and out again since.
    expect(clean(back, out)).not.toContain(back);
    const moves = Array.from({ length: 24 }, (_, turn) => writeStory(item('dirty'), turn)?.template);
    expect(moves).toContain(out);
  });

  it('each festival has its own words, told of what it was: in the rain, cut short, or never held', () => {
    for (const id of FESTIVAL_IDS) {
      const { of, said, lead } = month([
        { kind: 'festival', id: 77, info: { festival: id, size: 'big', visitors: 940 } },
      ]);
      expect(of('festival')).toHaveLength(1);
      expect(lead.kind, id).toBe('festival');
      for (const t of said('festival')) {
        expect(t, id).not.toBe('');
        expect(t, id).not.toMatch(/undefined|[{}]|the the|the Blossom|the Town Day|A New Year/);
      }
    }
    const cut = month([
      { kind: 'festival', id: 77, info: { festival: 'harvest', size: 'big', visitors: 900 } },
      { kind: 'festivalOff', id: 77, info: { festival: 'harvest', why: 'its park is under water' } },
    ]);
    expect(cut.of('festival')).toHaveLength(1);
    for (const t of cut.said('festival')) expect(t).toMatch(/its park is under water/);
    const off = month([
      { kind: 'festivalOff', id: 0, info: { festival: 'lights', why: 'there isn’t the money for it' } },
    ]);
    for (const t of off.said('festival')) expect(t).toMatch(/there isn’t the money for it/);
    expect(off.said('festival').join()).toMatch(/No Winter lights this year/);
    // The city's own birthday is told once, by its party.
    const party = month([
      { kind: 'festival', id: 77, info: { festival: 'townday', size: 'small', visitors: 150 } },
    ]);
    expect(party.of('anniversary')).toEqual([]);
    expect(party.said('festival').join()).toMatch(/Ashford is two years old/);
    expect(month([]).of('anniversary')).toHaveLength(1);
  });

  it('a match is told by its clubs’ names, as it went, and a cup won is the front page', () => {
    const at = (info: Record<string, string | number>, more = {}) =>
      month([{ kind: 'matchResult', id: 77, info: { ...US, ...info } }], more);
    const [us, them] = ['Ashford', 'Norton'].map((t) => clubOf(t).name) as [string, string];
    const won = at({ home: 3, away: 1 });
    expect(won.of('match')[0]).toMatchObject({ facts: { us, them, score: '3–1' }, at: { x: 500, z: 600 } });
    // (Lost: the winners' goals are said first.)
    expect(at({ home: 0, away: 2 }).of('match')[0]).toMatchObject({
      tags: ['lost'],
      facts: { score: '2–0' },
    });
    expect(at({ home: 0, away: 0 }).said('match').join()).toMatch(/without a goal|not score/);
    expect(at({ home: 5, away: 0 }).said('match')[0]).toMatch(new RegExp(`${us} 5, ${them} 0`));
    // A winner in the 88th minute (the break is in the goals' own clock), and one from behind.
    const late = at({ home: 2, away: 1 }, { goals: [[20, 103], [30]] });
    expect(late.said('match')[0]).toMatch(/in the 88th minute/);
    const behind = at({ home: 3, away: 1 }, { goals: [[20, 40, 70], [5]] });
    expect(behind.said('match')[0]).toMatch(/were behind, and then they were not/);
    // Another match's goals say nothing of this one.
    expect(at({ home: 2, away: 0 }, { goals: [[20, 103], [30]] }).of('match')[0]!.tags).toEqual(['won']);

    const cup = month([
      { kind: 'milestone', id: 2 },
      { kind: 'matchResult', id: 77, info: { ...US, home: 1, away: 1, cup: 'cup', pens: '5–4' } },
      { kind: 'titleWon', id: 77, info: { title: 'cup', us: 'Ashford' } },
    ]);
    expect(cup.lead.kind).toBe('match');
    expect(cup.lead.body).toMatch(/5–4/);
    for (const [info, words] of [
      [{ home: 0, away: 1, cup: 'cup' }, /lost the cup|carried past us|Cabinet/],
      [{ home: 2, away: 1, cup: 'plate' }, /third/],
      [{ home: 0, away: 1, cup: 'plate' }, /fourth/],
      [{ home: 2, away: 1, cup: 'spoon' }, /second from bottom/],
      [{ home: 0, away: 1, cup: 'spoon' }, /last/],
    ] as const)
      expect(at(info).said('match').join(), JSON.stringify(info)).toMatch(words);
    const league = month([
      { kind: 'matchResult', id: 77, info: { ...US, home: 2, away: 1 } },
      { kind: 'titleWon', id: 77, info: { title: 'league', us: 'Ashford' } },
    ]);
    expect(league.lead.headline + league.lead.body).toMatch(/Champions|champions|win the league/);
    const broke = month([
      { kind: 'festivalOff', id: 77, info: { festival: 'club', why: 'there isn’t the money for it' } },
    ]);
    expect(broke.of('festival')).toEqual([]);
    expect(broke.said('match')[0]).toMatch(/bring own oranges.*there isn’t the money for it/);
  });

  it('the ferry, the beach and the desert’s river have their stories, and the mayor’s stickers', () => {
    const foul = { beach: 20, open: 0, foul: true, riders: 0 } as WaterReport;
    const fine = { beach: 20, open: 20, foul: false, riders: 420 } as WaterReport;
    expect(month([{ kind: 'ferryStarted', id: 77 }]).lead.kind).toBe('ferry');
    expect(month([], { water: fine }).said('ferry').join()).toMatch(/420/);
    const spot = { x: 500, z: 600 };
    expect(month([{ kind: 'beachDirty', id: 0, info: spot }], { water: foul }).of('beach')[0]).toMatchObject({
      tags: ['dirty'],
      at: spot,
    });
    // Shut and open again by the time the paper comes out: it is open.
    const both = [
      { kind: 'beachDirty', id: 0, info: spot },
      { kind: 'beachClean', id: 0, info: spot },
    ];
    expect(month(both, { water: fine }).of('beach')[0]!.tags).toEqual(['clean']);

    const flash = { kind: 'flashFlood', id: 0, info: { hours: 6, ...spot }, tick: 600 };
    const over = (destroyed: number) => ({
      kind: 'disasterOver',
      id: 1,
      info: { kind: 'flood', destroyed, damaged: 0, roads: 0, ...spot },
      tick: 1_200,
    });
    const soon = month([flash], { preset: 'desert' });
    expect(soon.of('weather')[0]!.tags).toEqual(['flashsoon']);
    const came = month([flash, over(0)], { preset: 'desert' });
    expect(came.of('weather')[0]!.tags).toEqual(['flash']);
    // Told once: as the river's visit when nothing broke, as a disaster when something did.
    expect(came.of('disaster')).toEqual([]);
    const broke = month([flash, over(3)], { preset: 'desert' });
    expect([broke.of('weather').length, broke.of('disaster').length]).toEqual([0, 1]);
    // On a map without a dry riverbed it is a flood like any other.
    const shore = month([{ ...flash, info: { ...flash.info, shore: 1 } }, over(0)], { preset: 'river' });
    expect(shore.of('weather').flatMap((s) => s.tags ?? [])).not.toContain('flash');
    expect(shore.of('disaster')).toHaveLength(1);

    const one = month([], { stickers: [{ name: 'Payday' }] });
    expect(one.said('sticker').every((t) => t.includes('“Payday”'))).toBe(true);
    const many = month([], { stickers: [{ name: 'Payday' }, { name: 'All aboard', shiny: true }] });
    expect(many.said('sticker').join()).toMatch(/Two (new )?stickers.*“All aboard”/);
    expect(month([]).of('sticker')).toEqual([]);
  });

  it('the new lands’ seasons have no frost and no fallen leaves', () => {
    for (const [preset, tag] of [
      ['islands', 'tropical'],
      ['desert', 'arid'],
    ] as const) {
      const { of, said } = month([], { preset });
      expect(of('season')[0]!.tags![0]).toBe(tag);
      for (const t of said('season')) expect(t).not.toMatch(/snow|frost|glove|leaves|lawnmower/i);
    }
    expect(month([], { preset: 'river' }).of('season')[0]!.tags).toEqual(['spring']);
  });

  it('a month’s own log: ruins cleared are nobody’s order, and a building is remembered after it goes', () => {
    const sim = Sim.create({ seed: 'paper', cityName: 'Ashford' });
    const world = new ClientWorld(sim.snapshot());
    const known = knownOf(world);
    known.civics.set(77, { def: 'clinic', x: 5, z: 6 });
    const log = new MonthLog(world.stats, known);
    const at = (events: { kind: string; id: number }[], more = {}) =>
      log.frame({ tick: sim.tick + 10, stats: world.stats, events, ...more }, world);
    at([{ kind: 'destroyed', id: 5 }]);
    at([
      { kind: 'demolished', id: 5 },
      { kind: 'demolished', id: 6 },
    ]);
    expect(log.count('demolished')).toBe(1);
    at([{ kind: 'civicRemoved', id: 77 }], { civics: { upserts: [], removed: [77] } });
    expect(log.of('civicRemoved')[0]).toMatchObject({ def: 'clinic', at: { x: 5, z: 6 } });
    expect(known.civics.has(77)).toBe(false);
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
    expect(say('festival', { festival: 'harvest', size: 'big' })).toBe('The Harvest market has begun.');
    expect(say('festivalOver', { festival: 'lights', visitors: 1234 })).toBe(
      'The Winter lights are over: 1,234 visitors came.',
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

  it('a friend who comes in is told what is on', () => {
    const match = { name: 'Norwell', civic: 7, kickOff: 1000, until: 1105, crowd: 10, home: [], away: [] };
    const now = {
      id: 'midsummer' as const,
      size: 'big' as const,
      civic: 9,
      x: 0,
      z: 0,
      from: 900,
      until: 1400,
      visitors: 3,
    };
    expect(onNow(null, 1000)).toBeNull();
    expect(onNow({ now, match: { ...match, final: 'cup' } }, 1050)).toEqual({
      text: 'The cup final is being played!',
      civic: 7,
    });
    expect(onNow({ match }, 1050)?.text).toBe('There’s a match on at the stadium.');
    // Not before the kick-off, nor after the whistle: then there's the fair, if there is one.
    expect(onNow({ match }, 999)).toBeNull();
    expect(onNow({ now, match }, 1105)).toEqual({
      text: 'The Midsummer street fair is on.',
      civic: 9,
    });
  });
});
