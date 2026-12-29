/** Finding what is new (docs/plans/first-steps.md): whom What's new is for and when, the way down, and the tips about it. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { NEWS_CARDS, newsDue } from '../src/client/news';
import { NEWS, loadSettings, parseSettings, saveSettings } from '../src/client/settings';
import { STEP_TIPS } from '../src/client/stepTips';
import { TIPS, TUTORIAL, TUTORIAL_EVENTS, pickTip } from '../src/client/tutorial';
import { doorNear, spotDown, walkButton } from '../src/client/wayDown';
import { cityPart, openCityPart, tookCityPart } from '../src/client/cityPart';
import { EXTRAS } from '../scripts/vite-pwa';
import { BState } from '../src/sim/world/buildings';
import type { Game } from '../src/game';
import type { CityStats } from '../src/sim/protocol';
import { newSim } from './helpers';

const kept = new Map<string, string>();
beforeEach(() => {
  kept.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
  });
  kept.set('citybloom.news', 'on');
});
afterEach(() => vi.unstubAllGlobals());

const base = newSim().stats();
const homes = (...at: [number, number, string?, number?][]) =>
  new Map(
    at.map(([x, z, def = 'R001', state = BState.Active], k) => [k + 1, { id: k + 1, x, z, def, state }]),
  );
type Over = { [k: string]: unknown; stats?: Partial<CityStats>; settings?: object; goal?: object };
/** A city of the player's own, standing on its map with nothing open: as far as any of this looks at it. */
function game(over: Over = {}): Game {
  const { stats, settings, goal, ...rest } = over;
  return {
    ...{ mode: 'play', readOnly: false, street: null, net: null, canGoDown: true, lessonTown: false },
    walks: true,
    ...{ challengeDef: null, viewing: null, match: { active: false, kept: false }, toasts: [] },
    ...{ panel: null, selected: null, popup: null, question: null, cover: null, screen: null },
    ...{ tools: { row: 'select', activeId: 'select' }, overlay: { active: null }, advice: [] },
    settings: { ...parseSettings({}), streetCard: false, ...settings },
    world: {
      stats: { ...base, population: 900, treasury: 5_000, ...stats },
      buildings: homes([100, 100], [400, 100, 'C001']),
      civics: new Map(),
      netState: { segments: new Map(), blocks: new Map() },
      worstJunctionVC: () => 0,
    },
    renderer: { controller: { goal: { x: 100, z: 100, distance: 700, ...goal } } },
    tutorialCard: () => null,
    ...rest,
  } as unknown as Game;
}

describe('What’s new', () => {
  it('is for whoever had the game before: somebody new has nothing kept, and is told nothing', () => {
    expect(loadSettings().news).toBe(NEWS);
    // Their settings, kept with the first thing they change, say so from then on.
    saveSettings({ ...loadSettings(), tips: false });
    expect(loadSettings().news).toBe(NEWS);
    // Settings from before there was any news.
    kept.set('citybloom.settings', JSON.stringify({ master: 0.5, seenTips: ['money'] }));
    expect(loadSettings().news).toBe('');
    expect(parseSettings({ news: 7 }).news).toBe('');
  });

  it('comes in a city of their own at a quiet moment, and once', () => {
    expect(newsDue(game())).toBe(true);
    expect(newsDue(game({ settings: { news: NEWS } }))).toBe(false);
    const never: [string, Over][] = [
      ['a friend’s city', { net: {} }],
      ['a visit', { readOnly: true }],
      ['a match', { match: { active: true, kept: false } }],
      ['a lesson', { lessonTown: true }],
      ['a challenge', { challengeDef: {} }],
      ['a scenario', { stats: { scenario: {} as CityStats['scenario'] } }],
      ['a place nobody lives in yet', { stats: { population: 12 } }],
      ['the menu', { mode: 'menu' }],
    ];
    const notNow: [string, Over][] = [
      ['a panel open', { panel: 'budget' }],
      ['a screen open', { canGoDown: false }],
      ['something tapped', { selected: { kind: 'building', id: 1 } }],
      ['a tool in hand', { tools: { row: 'road', activeId: 'road' } }],
      ['a question asked', { question: {} }],
      ['the tutorial talking', { tutorialCard: () => ({}) }],
      ['no money', { stats: { treasury: -10 } }],
      ['bankrupt', { stats: { bankrupt: true } }],
      ['a raid coming', { stats: { war: { incoming: { kind: 'raid' } } as unknown as CityStats['war'] } }],
      ['a battle', { stats: { war: { battle: {} } as unknown as CityStats['war'] } }],
      ['a bomb coming', { stats: { war: { atom: { inbound: {} } } as unknown as CityStats['war'] } }],
      ['bad news just told', { toasts: [{ id: 1, text: 'Fire!', tone: 'bad' }] }],
    ];
    for (const [what, over] of [...never, ...notNow]) expect(newsDue(game(over)), what).toBe(false);
  });

  it('has at most six cards of a few words, each with its picture, which the first download is spared', () => {
    expect(NEWS_CARDS.length).toBeGreaterThanOrEqual(3);
    expect(NEWS_CARDS.length).toBeLessThanOrEqual(6);
    for (const c of NEWS_CARDS) {
      expect(`${c.title} ${c.words}`.split(/\s+/).length, c.id).toBeLessThanOrEqual(18);
      expect(c.go.length, c.id).toBeLessThanOrEqual(12);
      const file = `public/news/${c.id}.jpg`;
      expect(existsSync(file), file).toBe(true);
      expect(statSync(file).size, file).toBeLessThan(60_000);
      // A JPEG, as big as it says in the screen.
      expect([...readFileSync(file).subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff]);
      expect(EXTRAS.some((re) => re.test(`news/${c.id}.jpg`))).toBe(true);
    }
  });

  it('says from how many residents there is a zoo or a theme park, and lets a bigger city build one', () => {
    for (const id of ['zoo', 'park']) {
      const card = NEWS_CARDS.find((c) => c.id === id)!;
      expect(card.not!(game({ stats: { peak: 900 } }))).toMatch(/^From [\d,]+ residents$/);
      expect(card.not!(game({ stats: { peak: 50_000 } }))).toBeNull();
      expect(card.not!(game({ stats: { peak: 0, unlockAll: true } }))).toBeNull();
    }
  });
});

describe('the way down', () => {
  it('has its button while nothing is in hand or open, and somebody lives there', () => {
    expect(walkButton(game())).toBe(true);
    // By touch each thing built is put down and its row of choices stays, on through most of a first hour: the
    // tutorial said "Tap Walk", and there was no such button on the phone.
    expect(walkButton(game({ tools: { row: 'place', activeId: 'select' } }))).toBe(true);
    for (const over of [
      { panel: 'budget' },
      { selected: {} },
      { popup: 'more' },
      { question: {} },
      { overlay: { active: 'power' } },
      { tools: { row: 'zone', activeId: 'zone' } },
      { canGoDown: false },
      // (Founded without it: nobody goes down into this one.)
      { walks: false },
      { readOnly: true },
      { street: {} },
      { match: { active: true, kept: false } },
      { stats: { population: 0 } },
    ] as Over[])
      expect(walkButton(game(over)), JSON.stringify(over)).toBe(false);
    // (Under attack the corner is the battle's, or the bomb's card's.)
    for (const war of [{ incoming: {} }, { battle: {} }, { atom: { inbound: {} } }])
      expect(walkButton(game({ stats: { war: war as unknown as CityStats['war'] } }))).toBe(false);
    // (A match's city kept afterwards is the player's own.)
    expect(walkButton(game({ match: { active: true, kept: true } }))).toBe(true);
  });

  it('goes where the player looks, or to the nearest front door from out in the fields', () => {
    expect(spotDown(game({ goal: { x: 130, z: 90 } }))).toEqual({ x: 130, z: 90 });
    expect(spotDown(game({ goal: { x: 2_000, z: 90 } }))).toEqual({ x: 400, z: 100 });
  });

  it('“Go inside” is a shop near by rather than the house next door', () => {
    const among = (...at: Parameters<typeof homes>) => {
      const g = game();
      return doorNear({ ...g, world: { ...g.world, buildings: homes(...at) } } as unknown as Game);
    };
    expect(among([100, 100], [260, 100, 'C001'])).toEqual({ building: 2 });
    expect(among([100, 100], [900, 100, 'C001'])).toEqual({ building: 1 });
    expect(among([100, 100, 'R001', BState.Rubble])).toBeNull();
  });
});

describe('its tips and the tutorial’s card', () => {
  const others = new Set(TIPS.map((t) => t.id).filter((id) => !STEP_TIPS.some((t) => t.id === id)));
  const due = (g: Game) => pickTip(g, null, false, others)?.id ?? null;

  it('come at the moment they are about', () => {
    expect(due(game())).toBeNull();
    expect(due(game({ goal: { distance: 250 } }))).toBe('stepDown');
    // Its button is there to be tapped, then: laying out a theme park brings the view as low.
    expect(due(game({ goal: { distance: 250 }, tools: { row: 'park', activeId: 'park' } }))).toBeNull();
    // Somebody who has walked already needs no telling.
    expect(due(game({ goal: { distance: 250 }, settings: { streetCard: true } }))).toBeNull();
    expect(due(game({ selected: { kind: 'building', id: 1 } }))).toBe('goInside');
    expect(due(game({ selected: { kind: 'road', id: 1 } }))).toBeNull();
    const net = (online: boolean) => ({
      session: {
        you: 1,
        players: [
          { id: 1, online: true },
          { id: 2, online },
        ],
      },
    });
    expect(due(game({ net: net(true) }))).toBe('mateWalk');
    // (Not on top of the card on how rooms work, which a phone then pushed off its screen: once that is read.)
    expect(due(game({ net: net(true), roomIntro: true }))).toBeNull();
    expect(due(game({ net: net(false) }))).toBeNull();
  });

  it('wait while the mayor’s house has a phone to itself, and no longer: not until it is answered', () => {
    const g = game({ goal: { distance: 250 }, home: { offered: true } });
    expect(pickTip(g, null, false, others, false, true)).toBeNull();
    expect(pickTip(g, null, false, others, false, false)?.id).toBe('stepDown');
  });

  it('go by themselves once it is done: the building let go of, the street walked', () => {
    const inside = STEP_TIPS.find((t) => t.id === 'goInside')!;
    expect(pickTip(game({ selected: { kind: 'building', id: 1 } }), inside, false, others)).toBe(inside);
    expect(pickTip(game(), inside, false, others)).toBeNull();
    const gone = game({ selected: { kind: 'building', id: 1 }, screen: 'inside' });
    expect(pickTip(gone, inside, true, others)).toBeNull();
    const down = STEP_TIPS.find((t) => t.id === 'stepDown')!;
    expect(pickTip(game({ settings: { streetCard: true } }), down, false, others)).toBeNull();
  });

  it('dressing up comes with a small town’s first winter, and its button opens it', () => {
    const dress = TIPS.find((t) => t.id === 'dressUp')!;
    const at = (population: number, season: string) =>
      dress.when(
        game({ stats: { population, weather: { ...base.weather, seasons: true, season } as never } }),
      );
    expect(at(300, 'winter')).toBe(true);
    expect(at(300, 'summer')).toBe(false);
    expect(at(100, 'winter')).toBe(false);
    expect(at(2_500, 'summer')).toBe(true);
    const opened: string[] = [];
    openCityPart({ panel: null, openPanel: (p: string) => opened.push(p) } as unknown as Game, 'dress');
    expect(opened).toEqual(['city']);
    expect(cityPart()).toBe('dress');
    expect(tookCityPart()).toBe('dress');
    expect(cityPart()).toBeNull();
  });

  it('the tutorial sends people down once somebody lives there, and moves none of its numbered steps', () => {
    const walk = TUTORIAL_EVENTS.find((e) => e.id === 'firstWalk')!;
    expect(walk.when!(game({ stats: { population: 30 } }))).toBe(false);
    expect(walk.when!(game({ stats: { population: 60 } }))).toBe(true);
    expect(walk.when!(game({ settings: { streetCard: true } }))).toBe(false);
    expect(walk.when!(game({ selected: {} }))).toBe(false);
    // With the row of the last thing built still open, and never while the button it speaks of stands back.
    expect(walk.when!(game({ tools: { row: 'place', activeId: 'select' } }))).toBe(true);
    for (const over of [{ overlay: { active: 'power' } }, { popup: 'build' }, { question: {} }] as Over[])
      expect(walk.when!(game(over)), JSON.stringify(over)).toBe(false);
    expect(TUTORIAL.some((s) => s.id === 'firstWalk')).toBe(false);
  });

  it('and tells a host in the middle of it that a friend is here to meet: the tip that says so waits for its end', () => {
    const mate = TUTORIAL_EVENTS.find((e) => e.id === 'firstMate')!;
    const room = (p: object) => ({
      session: {
        you: 1,
        players: [
          { id: 1, online: true },
          { id: 2, ...p },
        ],
      },
    });
    expect(mate.when!(game({ net: room({ online: true }) }))).toBe(true);
    expect(mate.when!(game())).toBe(false);
    expect(mate.when!(game({ net: room({ online: true, joining: true }) }))).toBe(false);
    expect(mate.when!(game({ net: room({ online: true }), walks: false }))).toBe(false);
    expect(mate.when!(game({ net: room({ online: true }), settings: { seenTips: ['mateWalk'] } }))).toBe(
      false,
    );
    expect(mate.done!(game({ net: room({ online: true }) }))).toBe(false);
    expect(mate.done!(game({ net: room({ online: false }) })), 'gone again').toBe(true);
  });
});
