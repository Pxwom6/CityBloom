/**
 * The first-city tutorial (M42): steps tick themselves off, a card pauses once and gives time back,
 * the camera flies once per card, first problems interrupt once each, and the tutorial can be left,
 * continued, skipped a step at a time and ended. A stand-in game holds just what the runner reads.
 */
import { describe, expect, it } from 'vitest';
import { TIP_WORDS } from '../src/client/tipWords';
import { TIPS, TUTORIAL, TUTORIAL_EVENTS, TUTORIAL_IDS, cardWords, wordsFor } from '../src/client/tutorial';
import { LESSON, LESSONS } from '../src/client/lessons';
import { ParkOpens } from '../src/client/roomForPark';
import { TutorialRunner } from '../src/client/tutorialRunner';
import { Game } from '../src/game';
import { newCity, roomCity } from '../src/client/autosave';
import { ZONE_C, ZONE_I, ZONE_R } from '../src/data/zones';

interface Fake {
  settings: { tutorialStep: number; tutorialAway: boolean; tutorialSeen: string[] };
  speed: number;
  net: null;
  /** The city open is the player's own (not a lesson's town or a visit). */
  tutorialHere: boolean;
  panel: string | null;
  overlay: { active: string | null };
  camera: unknown[];
  advice: { advisor: string; severity: number }[];
  manualSaves: number;
  tutorialSaw: Set<string>;
  world: {
    options: Record<string, never>;
    stats: {
      population: number;
      peak: number;
      utilities: { power: { supply: number; demand: number; unserved: number } };
    };
    netState: {
      segments: Map<number, { id: number; type: string }>;
      blocks: Map<number, { zone: number[] }>;
      nodes: Map<number, { x: number; z: number }>;
    };
    highway: { connect: number };
    civics: Map<number, { def: string }>;
    buildings: Map<number, { x: number; z: number; flags: number }>;
    disasters: { active: object[] };
    /** The roads that can't reach the highway (P1), as `ClientWorld.roadIslands` gives them. */
    roadIslands: () => { list: { segs: number[] }[]; of: Map<number, number> };
  };
}

function setup() {
  /** Roads the player drew away from the highway. */
  const cut = new Set<number>();
  const f: Fake = {
    settings: { tutorialStep: -1, tutorialAway: false, tutorialSeen: [] },
    speed: 1,
    net: null,
    tutorialHere: true,
    panel: null,
    overlay: { active: null },
    camera: [],
    advice: [],
    manualSaves: 0,
    tutorialSaw: new Set(),
    world: {
      stats: { population: 0, peak: 0, utilities: { power: { supply: 0, demand: 0, unserved: 0 } } },
      options: {},
      netState: { segments: new Map(), blocks: new Map(), nodes: new Map([[1, { x: 0, z: 0 }]]) },
      highway: { connect: 1 },
      civics: new Map(),
      buildings: new Map(),
      disasters: { active: [] },
      roadIslands: () => ({
        list: cut.size ? [{ segs: [...cut] }] : [],
        of: new Map([...cut].map((id) => [id, 0])),
      }),
    },
  };
  const game = {
    ...f,
    get settings() {
      return f.settings;
    },
    get speed() {
      return f.speed;
    },
    get tutorialHere() {
      return f.tutorialHere;
    },
    get panel() {
      return f.panel;
    },
    // (As the game's own: opening the panel that is open closes it, and null closes whatever is.)
    openPanel: (p: string | null) => void (f.panel = f.panel === p ? null : p),
    get advice() {
      return f.advice;
    },
    get manualSaves() {
      return f.manualSaves;
    },
    updateSettings: (p: Partial<Fake['settings']>) => Object.assign(f.settings, p),
    // (No menu here: time has the speed it goes at.)
    get pace() {
      return f.speed;
    },
    setPace: (s: number) => (f.speed = s),
    setCamera: (p: unknown) => f.camera.push(p),
    notify: () => undefined,
    audio: null,
  };
  const runner = new TutorialRunner(game as unknown as Game);
  Object.defineProperty(game, 'tutorialSaw', { get: () => runner.saw });
  const at = () => runner.card()?.step.id ?? null;
  const build = {
    road: () => {
      cut.clear();
      f.world.netState.segments.set(9, { id: 9, type: 'street' });
    },
    /** A street off on its own, joined to nothing. */
    loneRoad: () => {
      f.world.netState.segments.set(8, { id: 8, type: 'street' });
      cut.add(8);
    },
    zones: () => f.world.netState.blocks.set(1, { zone: [ZONE_R, ZONE_C, ZONE_I] }),
    civic: (def: string) => f.world.civics.set(f.world.civics.size + 1, { def }),
  };
  return { f, runner, at, build, game: game as unknown as Game };
}

/** The game itself, as far as time and the menus go, over the stand-in's city; time runs at 2. */
function real() {
  const { f, game } = setup();
  const g = Object.create(Game.prototype) as Game;
  const own = Object.getOwnPropertyDescriptors(game) as PropertyDescriptorMap;
  for (const k of ['speed', 'pace', 'setPace', 'notify', 'tutorialHere', 'tutorialSaw']) delete own[k];
  Object.defineProperties(g, own);
  Object.assign(g, {
    mode: 'play',
    screens: [],
    speed: 2,
    speedBeforeMenu: null,
    listeners: new Set(),
    city: newCity(),
    match: { active: false },
    lessonTown: false,
    readOnly: false,
    health: { again: () => undefined },
    pageAway: { waits: false },
    parkOpens: new ParkOpens(),
    client: { setSpeed: () => undefined },
    tools: { use: () => undefined },
    select: () => undefined,
    renderer: { controller: {} },
  });
  const runner = (g.tutorial = new TutorialRunner(g));
  return { f, g, runner };
}

describe('a finger drawing, or a road’s price to answer', () => {
  it('has the next card and its view wait until that is done', () => {
    const { f, runner, game } = setup();
    runner.start();
    runner.check();
    runner.next();
    const views = f.camera.length;
    // The road the step waits for is there; a second one is being drawn, or asked about.
    f.world.netState.segments.set(9, { id: 9, type: 'street' });
    const full = game as unknown as { handsFull: boolean };
    full.handsFull = true;
    runner.check();
    expect(runner.card()?.step.id).toBe('road');
    expect(f.camera.length).toBe(views);
    full.handsFull = false;
    runner.check();
    expect(runner.card()?.step.id).not.toBe('road');
  });
});

describe('the first-city tutorial', () => {
  it('has short steps with unique names, ending at a thousand residents', () => {
    expect(new Set(TUTORIAL_IDS).size).toBe(TUTORIAL_IDS.length);
    expect(TUTORIAL.length).toBeGreaterThanOrEqual(15);
    expect(TUTORIAL.some((t) => t.id === 'grow1000')).toBe(true);
    const cards = [...TUTORIAL, ...TUTORIAL_EVENTS].flatMap((t) => [
      t,
      ...(t.instead ?? []).map((w) => ({ id: `${t.id} (other words)`, text: w.text })),
    ]);
    for (const t of cards) {
      // Short sentences: none over 25 words, three sentences at most... four for the longest.
      const sentences = t.text.split(/(?<=[.!?:])\s+/);
      expect(sentences.length, t.id).toBeLessThanOrEqual(4);
      for (const x of sentences) expect(x.split(/\s+/).length, `${t.id}: ${x}`).toBeLessThanOrEqual(25);
    }
  });

  it('ticks off what the player has already done, so a builder is never held up', () => {
    const { f, runner, at, build } = setup();
    runner.start();
    runner.check();
    expect(at()).toBe('welcome');
    runner.next();
    expect(at()).toBe('road');
    // Everything up to water built before the card was read: straight to "Let time run".
    build.road();
    build.zones();
    build.civic('wind');
    build.civic('pump');
    build.civic('septic');
    runner.check();
    expect(at()).toBe('time');
    f.world.stats.population = 60;
    runner.check();
    expect(at()).toBe('demand');
  });

  it('waits for a road that reaches the highway, and says so while the only one drawn does not', () => {
    const { runner, at, build, game } = setup();
    const step = () => runner.card()!.step;
    runner.start();
    runner.next();
    expect(at()).toBe('road');
    expect(cardWords(step(), game).text).toMatch(/^Pick the road tool/);
    build.loneRoad();
    runner.check();
    expect(at()).toBe('road');
    expect(cardWords(step(), game).text).toMatch(/doesn’t reach the highway yet/);
    // Joined up: on to the homes.
    build.road();
    runner.check();
    expect(at()).toBe('homes');
  });

  it('asks for more homes when a short first road is full, instead of going on saying to watch', () => {
    const { f, runner, at, build, game } = setup();
    const words = () => cardWords(runner.card()!.step, game);
    runner.start();
    runner.next();
    build.road();
    build.zones();
    build.civic('wind');
    build.civic('pump');
    build.civic('septic');
    runner.check();
    expect(at()).toBe('time');
    // One plot four squares deep, zoned for homes: a house goes up on it.
    const plot = { zone: [1, 1, 1, 1], valid: [1, 1, 1, 1], bld: [0, 0, 0, 0] };
    f.world.netState.blocks.clear();
    f.world.netState.blocks.set(9, plot as never);
    expect(words().text).toMatch(/^Time is running/);
    const home = { x: 0, z: 0, flags: 0, zone: 1, state: 0 };
    f.world.buildings.set(1, home);
    plot.bld = [1, 1, 0, 0];
    expect(words().text, 'still being built').toMatch(/^Time is running/);
    home.state = 1;
    expect(words().text, 'nobody more would come').toMatch(/^Time is running/);
    Object.assign(f.world.stats, { demand: { R: 0.6, C: 0, I: 0.2 } });
    expect(words()).toMatchObject({ target: 'tool-zone', news: true });
    expect(words().short).toMatch(/Your homes are full/);
    // (Left empty for want of power or water, it isn't more homes the town needs.)
    home.state = 2;
    expect(words().text).toMatch(/^Time is running/);
    home.state = 1;
    // More of it zoned, and there is something to wait for again.
    f.world.netState.blocks.set(10, { ...plot, bld: [0, 0, 0, 0] } as never);
    expect(words().text).toMatch(/^Time is running/);
  });

  it('opens a new city still, and time starts at the card that says how to start it', () => {
    const { f, runner, at, build, game } = setup();
    const words = () => cardWords(runner.card()!.step, game);
    runner.start();
    runner.openStill();
    runner.check();
    expect(f.speed).toBe(0);
    runner.next();
    build.road();
    build.zones();
    build.civic('wind');
    build.civic('pump');
    build.civic('septic');
    runner.check();
    expect(at()).toBe('time');
    // Nobody has moved in and the clock stands: "press play (or the space bar)" is what to do.
    expect(f.speed).toBe(0);
    expect(words().text).toMatch(/^Press play \(or the space bar\)/);
    // The space bar, as `App.tsx` answers it.
    f.speed = f.speed === 0 ? 1 : 0;
    runner.check();
    expect(f.speed).toBe(1);
    // Running now: no word of a key that would stop it.
    expect(words().text).toMatch(/^Time is running/);
    expect(words().text).not.toMatch(/space bar/);
    expect(wordsFor(words(), true)).not.toMatch(/Press play/);
    // Each day and night moves the date on a month: said once, here.
    for (const w of [words(), runner.card()!.step]) expect(w.text).toMatch(/day and night is a month/);
  });

  it('sets a new city going if its tutorial is left, skipped or passes the card, but only once', () => {
    for (const how of ['leave', 'end', 'skip'] as const) {
      const { f, runner, at } = setup();
      runner.start();
      runner.openStill();
      runner.check();
      if (how === 'skip') {
        f.settings.tutorialStep = TUTORIAL.findIndex((t) => t.id === 'time');
        runner.check();
        expect(f.speed).toBe(0);
        runner.next();
        // The demand card holds the game still while it's read, then gives the time back.
        expect(at()).toBe('demand');
        expect(f.speed).toBe(0);
        runner.next();
      } else runner[how]();
      expect(f.speed, how).toBe(1);
      f.speed = 0;
      runner.check();
      expect(f.speed, `${how}: stopped again by the player`).toBe(0);
    }
    // The player had time going before that: the tutorial leaves it to them.
    const { f, runner } = setup();
    runner.start();
    runner.openStill();
    f.speed = 2;
    runner.check();
    f.speed = 0;
    runner.end();
    expect(f.speed).toBe(0);
  });

  it('closes the panel a card taught once it is passed, so the next card shows', () => {
    const { f, runner, at } = setup();
    runner.start();
    f.settings.tutorialStep = TUTORIAL.findIndex((t) => t.id === 'budget');
    f.panel = 'budget';
    runner.check();
    // The next card is about the same panel: it stays open.
    expect(at()).toBe('taxes');
    expect(f.panel).toBe('budget');
    runner.next();
    expect(at()).toBe('services');
    expect(f.panel).toBeNull();
    // A panel of the player's own is left alone.
    f.settings.tutorialStep = TUTORIAL.findIndex((t) => t.id === 'taxes');
    f.panel = 'city';
    runner.next();
    expect(f.panel).toBe('city');
    // The advisors open and tick their card off at once: the next card stands beside them.
    f.settings.tutorialStep = TUTORIAL.findIndex((t) => t.id === 'advisors');
    f.panel = 'advisors';
    runner.check();
    expect(at()).toBe('grow500');
    expect(f.panel).toBe('advisors');
    expect(runner.card()!.step.panel).toBe('advisors');
  });

  it('a first problem waits for a panel to be closed: beside one its card isn’t on show, nor was the next step’s', () => {
    const { f, runner, at } = setup();
    runner.start();
    f.settings.tutorialStep = TUTORIAL.findIndex((t) => t.id === 'budget');
    f.speed = 2;
    f.panel = 'budget';
    f.world.disasters.active.push({ kind: 'fire' });
    f.advice.push({ advisor: 'transport', severity: 3 });
    runner.check();
    expect(at()).toBe('taxes');
    expect(runner.card()!.event).toBe(false);
    f.panel = null;
    runner.check();
    expect(runner.card()!.event).toBe(true);
  });

  it('a first problem steps aside for the panel the tutorial had asked for, opened just as it came, and is back after it', () => {
    const { f, runner, at } = setup();
    runner.start();
    f.settings.tutorialStep = TUTORIAL.findIndex((t) => t.id === 'budget');
    f.speed = 2;
    f.world.disasters.active.push({ kind: 'fire' });
    f.advice.push({ advisor: 'transport', severity: 3 });
    runner.check();
    const lesson = runner.card()!;
    expect(lesson.event).toBe(true);
    expect(f.speed).toBe(0);
    // The finger was on its way to the money already. The panel hides the lesson: the tutorial goes on beside it.
    f.panel = 'budget';
    expect(runner.card()!.event).toBe(false);
    runner.check();
    expect(at()).toBe('taxes');
    expect(runner.card()!.step.panel).toBe('budget');
    // Next passes the card on show, not the lesson nobody can see.
    runner.next();
    expect(at()).not.toBe('taxes');
    f.panel = null;
    runner.check();
    expect(runner.card()).toEqual(lesson);
    expect(f.speed).toBe(0);
    // Beside a panel of the player's own choosing time stands still, as the lesson had it.
    f.panel = 'history';
    runner.check();
    expect(f.speed).toBe(0);
    f.panel = null;
    runner.next();
    expect(runner.card()!.event).toBe(false);
    expect(f.speed).toBe(2);
  });

  it('holds the game still while a card is read, once, and gives time back when it is passed', () => {
    const { f, runner, at } = setup();
    runner.start();
    f.settings.tutorialStep = TUTORIAL.findIndex((t) => t.id === 'demand');
    f.speed = 2;
    runner.check();
    expect(at()).toBe('demand');
    expect(f.speed).toBe(0);
    // The player sets time going again while reading: the card doesn't stop it a second time.
    f.speed = 1;
    runner.check();
    expect(f.speed).toBe(1);
    f.speed = 0;
    runner.next();
    expect(at()).toBe('grow150');
    expect(f.speed).toBe(2);
  });

  it('a card passed in the menu leaves the city stopped until the menu closes, then gives its time back', () => {
    // The Save card as it says to do it: open the menu, save there, resume.
    const { f, g, runner } = real();
    f.settings.tutorialStep = TUTORIAL.findIndex((t) => t.id === 'save');
    runner.check();
    expect(g.speed).toBe(0);
    g.openScreen('pause');
    f.manualSaves = 1;
    runner.check();
    expect(runner.card()?.step.id).toBe('grow1000');
    expect(g.speed, 'under the menu').toBe(0);
    g.resume();
    expect(g.speed, 'after Resume').toBe(2);
    // And a card that holds the game still while it is read does so when it comes up under the menu
    // ("Continue the tutorial"): the menu's closing doesn't start time over it.
    runner.leave();
    f.settings.tutorialStep = TUTORIAL.findIndex((t) => t.id === 'demand');
    g.openScreen('pause');
    runner.resume();
    g.resume();
    expect(g.speed, 'the demand card is up').toBe(0);
    runner.next();
    expect(g.speed).toBe(2);
  });

  it('flies the camera once per card', () => {
    const { f, runner } = setup();
    runner.start();
    runner.check();
    runner.check();
    expect(f.camera).toHaveLength(1);
    runner.next();
    expect(f.camera).toHaveLength(2);
  });

  it('counts the advisors opened and closed between two checks (phase 6 end)', () => {
    const { f, runner, at } = setup();
    runner.start();
    f.settings.tutorialStep = TUTORIAL.findIndex((t) => t.id === 'advisors');
    runner.check();
    expect(at()).toBe('advisors');
    // Opened (the game notes it as the panel opens) and closed again before the next check.
    f.panel = 'advisors';
    runner.noteSeen();
    f.panel = null;
    runner.check();
    expect(at()).toBe('grow500');
  });

  it('puts the coverage map away once the player has moved on, but not one they chose since', () => {
    const at = (id: string) => TUTORIAL.findIndex((t) => t.id === id);
    for (const [since, left] of [
      ['fire', null],
      ['traffic', 'traffic'],
    ] as const) {
      const { f, runner } = setup();
      const o = f.overlay as { active: string | null; set?: (m: string | null) => void };
      o.set = (m) => void (o.active = m);
      f.settings.tutorialStep = at('coverage');
      o.active = 'fire';
      runner.check();
      // The next card is up and the map is still there to look at.
      expect(f.settings.tutorialStep).toBe(at('advisors'));
      expect(o.active).toBe('fire');
      o.active = since;
      f.panel = 'advisors';
      runner.check();
      expect(f.settings.tutorialStep).toBeGreaterThan(at('advisors'));
      expect(o.active).toBe(left);
    }
  });

  it('names the colours the coverage map really has, and points at the tax that pays', () => {
    // (Every service map runs from red, not covered, to blue, well covered: src/client/overlay.ts.)
    expect(TUTORIAL.find((t) => t.id === 'coverage')!.text).toMatch(/Blue streets are covered; red/);
    // A first town's homes are all in the low band: the other two raise nothing yet.
    expect(TUTORIAL.find((t) => t.id === 'taxes')!.target).toBe('tax-R0');
  });

  it('waits for the budget and a coverage map to be opened, and stays beside the budget for taxes', () => {
    const { f, runner, at } = setup();
    runner.start();
    f.settings.tutorialStep = TUTORIAL.findIndex((t) => t.id === 'budget');
    runner.check();
    expect(at()).toBe('budget');
    f.panel = 'budget';
    runner.check();
    expect(at()).toBe('taxes');
    expect(runner.card()!.step.panel).toBe('budget');
    f.settings.tutorialStep = TUTORIAL.findIndex((t) => t.id === 'coverage');
    runner.check();
    expect(at()).toBe('coverage');
    f.overlay.active = 'fire';
    runner.check();
    expect(at()).toBe('advisors');
  });

  it('teaches each first problem once, when it comes, ahead of the step it interrupts', () => {
    const { f, runner, at, build } = setup();
    runner.start();
    // Before the city runs, a fire waits.
    f.world.buildings.set(1, { x: 50, z: 60, flags: 128 });
    runner.check();
    expect(at()).toBe('welcome');
    f.settings.tutorialStep = TUTORIAL.findIndex((t) => t.id === 'grow150');
    runner.check();
    expect(at()).toBe('firstFire');
    expect(f.camera.at(-1)).toMatchObject({ x: 50, z: 60 });
    // Put out: the lesson goes by itself, and doesn't come back for the next fire.
    f.world.buildings.set(1, { x: 50, z: 60, flags: 0 });
    runner.check();
    expect(at()).toBe('grow150');
    f.world.buildings.set(2, { x: 1, z: 1, flags: 128 });
    runner.check();
    expect(at()).toBe('grow150');
    // A power cut, then a jam, each once; "Got it" puts a lesson away.
    build.civic('wind');
    f.world.stats.utilities.power = { supply: 10, demand: 20, unserved: 8 };
    runner.check();
    expect(at()).toBe('firstPowerCut');
    runner.next();
    f.advice = [{ advisor: 'transport', severity: 2 }];
    runner.check();
    expect(at()).toBe('firstJam');
    runner.next();
    runner.check();
    expect(at()).toBe('grow150');
    expect(f.settings.tutorialSeen).toEqual(['firstFire', 'firstPowerCut', 'firstJam']);
  });

  it('says that the tap water is dirty and shows the pump, and that a friend is here to meet', () => {
    const { f, runner, at } = setup();
    runner.start();
    f.settings.tutorialStep = TUTORIAL.findIndex((t) => t.id === 'grow150');
    // The town empties, a skull over every home, and nothing said a word.
    const pump = { x: 320, z: 40 };
    const dirty = { advisor: 'utilities', severity: 2, map: 'groundPollution', at: pump };
    f.advice = [dirty];
    runner.check();
    expect(at()).toBe('firstBadWater');
    expect(f.camera.at(-1)).toMatchObject(pump);
    f.advice = [{ advisor: 'utilities', severity: 2 }];
    runner.check();
    expect(at(), 'gone with the pump').toBe('grow150');
    f.advice = [dirty];
    runner.check();
    expect(at(), 'and told once').toBe('grow150');
  });

  it('waits at its step while a lesson’s town or a visit is open, whatever stands there', () => {
    const { f, runner, at, build } = setup();
    runner.start();
    f.settings.tutorialStep = TUTORIAL.findIndex((t) => t.id === 'homes');
    runner.check();
    // Another page now: Learn's town has everything, and a fire.
    f.tutorialHere = false;
    build.zones();
    for (const def of ['wind', 'pump', 'septic']) build.civic(def);
    f.world.stats.population = 60;
    f.world.buildings.set(1, { x: 5, z: 5, flags: 128 });
    runner.lesson = { id: 'x', title: '', steps: [{ id: 'last', title: '', text: '' }] } as never;
    runner.check();
    expect(at()).toBe('last');
    // The lesson done and its town played on, and its button pressed twice.
    Object.assign(f.settings, { lessonsDone: [] });
    runner.next();
    runner.next();
    runner.check();
    expect(at()).toBeNull();
    expect(f.settings.tutorialSeen).toEqual([]);
    f.tutorialHere = true;
    expect(at()).toBe('homes');
  });

  it('is at home in a city of the player’s own, not a friend’s, nor where a lesson, a scenario or a match has its own', () => {
    const { g, f } = real();
    const here = (city: object) => (Object.assign(Object.create(g), city) as Game).tutorialHere;
    expect(here({})).toBe(true);
    expect(here({ lessonTown: true })).toBe(false);
    expect(here({ readOnly: true })).toBe(false);
    // A friend's town, joined, is as far on as they have built it (whoever opened their own to friends has it still).
    expect(here({ city: roomCity('7KQ2MX') })).toBe(false);
    expect(here({ match: { active: true } })).toBe(false);
    expect(here({ world: { stats: { ...f.world.stats, scenario: { id: 'market' } } } })).toBe(false);
  });

  it('belongs to the town it was begun in: a second city has no card of it, and may have its own', () => {
    const { g, f } = real();
    const own = (id: string) => ({ id, start: 0, opened: null, wrote: null });
    const page = (id: string) => Object.assign(Object.create(g), { city: own(id) }) as Game;
    const first = page('c1');
    new TutorialRunner(first).start();
    f.settings.tutorialStep = 16;
    expect(first.tutorialHere).toBe(true);
    // A sandbox founded beside it, with the tutorial switched off, opened with "Step 17 of 18: Grow to 1,000".
    const second = page('c2');
    expect(second.tutorialHere).toBe(false);
    expect(second.tutorialMay, 'started from Settings, it can be').toBe(true);
    new TutorialRunner(second).start();
    expect([second.tutorialHere, first.tutorialHere]).toEqual([true, false]);
    // (One begun before the game knew whose it was goes on wherever they play.)
    (f.settings as { tutorialCity?: string }).tutorialCity = '';
    expect([second.tutorialHere, first.tutorialHere]).toEqual([true, true]);
  });

  it('while it waits, the tips it would hold back come: a scenario’s or a match’s own among them', () => {
    const { g, f } = real();
    f.settings.tutorialStep = 2;
    const asked: string[] = [];
    Object.assign(f.settings, { tips: true, seenTips: [] });
    Object.assign(g, { tip: null, pickTip: () => (asked.push('tip'), null), home: { alone: () => false } });
    const look = () => (g as unknown as { checkGuidance(): void }).checkGuidance();
    look();
    expect(asked).toEqual([]);
    Object.assign(g, { match: { active: true } });
    look();
    expect(asked).toEqual(['tip']);
  });

  it('waits while the player is taking a photo: nothing stops the city or moves the camera unseen', () => {
    const { f, g } = real();
    const look = () => (g as unknown as { checkGuidance(): void }).checkGuidance();
    f.settings.tutorialStep = TUTORIAL.findIndex((t) => t.id === 'grow150');
    look();
    const views = f.camera.length;
    g.photo = {} as Game['photo'];
    f.world.buildings.set(1, { x: 50, z: 60, flags: 128 });
    look();
    expect([g.speed, f.camera.length]).toEqual([2, views]);
    // Back in the city, the card comes: a building is burning.
    g.photo = null;
    look();
    expect(g.tutorialCard()?.step.id).toBe('firstFire');
    expect([g.speed, f.camera.length]).toEqual([0, views + 1]);
  });

  it('explains a fire that comes while the first families are still arriving (phase 6 end)', () => {
    const { f, runner, at } = setup();
    runner.start();
    f.settings.tutorialStep = TUTORIAL.findIndex((t) => t.id === 'water');
    f.world.buildings.set(1, { x: 50, z: 60, flags: 128 });
    runner.check();
    // Still building: the fire waits.
    expect(at()).toBe('water');
    // Time runs: the card waits for 40 residents, and the fire is explained.
    f.settings.tutorialStep = TUTORIAL.findIndex((t) => t.id === 'time');
    runner.check();
    expect(at()).toBe('firstFire');
  });

  it('can be left and continued at the same step, skipped a step at a time, and ended', () => {
    const { f, runner, at } = setup();
    runner.start();
    f.settings.tutorialStep = TUTORIAL.findIndex((t) => t.id === 'services');
    runner.check();
    runner.leave();
    expect(at()).toBeNull();
    expect(f.settings.tutorialStep).toBe(TUTORIAL.findIndex((t) => t.id === 'services'));
    runner.resume();
    expect(at()).toBe('services');
    runner.next();
    expect(at()).toBe('coverage');
    runner.end();
    expect(at()).toBeNull();
    expect(f.settings.tutorialStep).toBe(-1);
  });

  it('finishes at a thousand residents, after a save', () => {
    const { f, runner, at } = setup();
    runner.start();
    f.settings.tutorialStep = TUTORIAL.findIndex((t) => t.id === 'save');
    runner.check();
    expect(at()).toBe('save');
    f.manualSaves = 1;
    runner.check();
    expect(at()).toBe('grow1000');
    f.world.stats.population = 1000;
    runner.check();
    expect(at()).toBe('finish');
    runner.next();
    expect(f.settings.tutorialStep).toBe(-1);
  });
});

describe('what the cards and tips say (the first hour)', () => {
  it('counts a wait in the calendar’s months, not days', () => {
    const cut = TUTORIAL_EVENTS.find((t) => t.id === 'firstPowerCut')!;
    expect(cut.text).toMatch(/without power for about two months start to empty/);
    for (const t of [...TUTORIAL, ...TUTORIAL_EVENTS]) expect(t.text, t.id).not.toMatch(/\bdays\b/);
  });

  it('the no-water tip names a pump and nothing that fouls the water; sewage has a tip of its own', () => {
    const tip = (id: string) => TIPS.find((t) => t.id === id)!;
    expect(tip('noWater').text).toMatch(/water pump/);
    expect(tip('noWater').text).not.toMatch(/sewage|outflow/i);
    expect(tip('noSewage').text).toMatch(/septic tanks/i);
    expect(tip('noSewage').text.search(/septic/i)).toBeLessThan(tip('noSewage').text.search(/outflow/i));
    const short = (water: number, sewage: number) =>
      ({
        world: {
          stats: {
            utilities: { power: { unserved: 0 }, water: { unserved: water }, sewage: { unserved: sewage } },
          },
        },
      }) as unknown as Game;
    expect(tip('noWater').when(short(5, 0))).toBe(true);
    expect(tip('noSewage').when(short(5, 0))).toBe(false);
    expect(tip('noSewage').when(short(0, 5))).toBe(true);
    expect(tip('noSewage').when(short(5, 5))).toBe(false);
  });
});

describe('a lesson and the panels it uses', () => {
  it('a panel a card stood beside is put away for the next card, unless that stays beside it or is the last', () => {
    const { f, runner, at, game } = setup();
    const card = (id: string, more: object = {}) => ({ id, title: id, text: id, ...more });
    let met = false;
    const steps = [
      card('meet', { panel: 'people', done: () => met }),
      card('diary', { panel: 'people' }),
      card('party', { panel: 'city' }),
      card('last'),
    ];
    runner.lesson = { id: 'x', title: '', blurb: '', minutes: 2, save: null, steps } as never;
    f.panel = 'people';
    runner.check();
    expect([at(), f.panel]).toEqual(['meet', 'people']);
    // Done by itself, and the next is about the same panel: it stays.
    met = true;
    runner.check();
    expect([at(), f.panel]).toEqual(['diary', 'people']);
    // (Left open it hid the next card, and the lesson seemed to be over.)
    runner.next();
    expect([at(), f.panel]).toEqual(['party', null]);
    f.panel = 'city';
    runner.next();
    expect([at(), f.panel]).toEqual(['last', 'city']);
    // A panel the player opened of their own accord is left alone.
    expect(game).toBeTruthy();
  });

  it('an earthquake over between two checks has been tried, as the lesson on disasters asks', () => {
    const { f, runner, at } = setup();
    runner.lesson = LESSON.get('disasters')!;
    runner.lessonStep = runner.lesson.steps.findIndex((s) => s.id === 'disastersStart');
    runner.check();
    expect(at()).toBe('disastersStart');
    f.world.disasters.active = [{ kind: 'earthquake' }];
    // The news of it, as `Game.notify` passes it on.
    runner.noteSeen();
    f.world.disasters.active = [];
    runner.check();
    expect(at()).toBe('disastersRespond');
  });

  it('the first card says what land the city is on, and the desert is told where its water is', () => {
    const on = (preset: string, climate: string, map: object | null = null) =>
      ({
        world: {
          options: { preset },
          gen: { params: { land: preset === 'desert' ? { kind: 'desert' } : undefined } },
          stats: { map, weather: { climate } },
        },
      }) as unknown as Game;
    const step = (id: string) => TUTORIAL.find((t) => t.id === id)!;
    const first = (g: Game) => cardWords(step('welcome'), g).text.split(' yours')[0];
    expect(first(on('river', 'continental'))).toBe('This valley is');
    expect(first(on('highlands', 'alpine'))).toBe('This valley is');
    expect(first(on('islands', 'tropical'))).toBe('These islands are');
    expect(first(on('desert', 'arid'))).toBe('This desert is');
    expect(first(on('coast', 'maritime'))).toBe('This coast is');
    // A map the player made is only "this land", whatever it began as.
    expect(first(on('desert', 'arid', { name: 'Mine' }))).toBe('This land is');
    expect(cardWords(step('water'), on('river', 'continental')).text).toMatch(/ground water is good/);
    // The desert has a well by the highway (`WELL`); a dry map of the player's own has only what they gave it.
    expect(cardWords(step('water'), on('desert', 'arid')).text).toMatch(/old well by the highway/);
    expect(cardWords(step('water'), on('river', 'arid', { name: 'Mine' })).text).toMatch(/river pump/);
  });

  it('the last card offers the theme park, and a ride in it only where players may go down into the city', () => {
    const finish = TUTORIAL.find((t) => t.id === 'finish')!;
    const on = (walks: boolean) =>
      ({
        walks,
        world: {
          options: { preset: 'river' },
          gen: { params: {} },
          stats: { map: null, weather: { climate: 'continental' } },
        },
      }) as unknown as Game;
    for (const walks of [true, false]) {
      const w = cardWords(finish, on(walks));
      for (const words of [wordsFor(w, false), wordsFor(w, true), w.short!]) {
        expect(words).toMatch(/theme park now/);
        expect(words).toMatch(/the travelling fair (has )?left you/);
        expect(/\bride\b/.test(words), words).toBe(walks);
      }
    }
  });
});

describe('the words on a touch screen (phase 6 end)', () => {
  // A mouse's or a keyboard's words: a phone's first city was told to right-drag, scroll and press Esc.
  const MOUSE =
    /\b(click|clicks|clicking|right-drag|scroll|hover|space bar|Esc|Escape|Shift\+\w)\b|\([A-Z0-9]\)/i;
  const everything = [
    ...TUTORIAL.map((t) => ({ where: `tutorial ${t.id}`, ...t })),
    ...TUTORIAL.flatMap((t) =>
      (t.instead ?? []).map((w, k) => ({ where: `tutorial ${t.id}, other words ${k + 1}`, ...w })),
    ),
    ...TUTORIAL_EVENTS.map((t) => ({ where: `lesson ${t.id}`, ...t })),
    ...LESSONS.flatMap((l) => l.steps.map((t) => ({ where: `${l.id} ${t.id}`, ...t }))),
    ...TIPS.map((t) => ({ where: `tip ${t.id}`, ...t })),
  ];

  it('every card, lesson and tip reads without a mouse or keys on a touch screen', () => {
    for (const c of everything) expect(wordsFor(c, true), c.where).not.toMatch(MOUSE);
  });

  it('leaves out the keys and makes clicks taps where a card has no touch words of its own', () => {
    const t = (text: string) => wordsFor({ text }, true);
    expect(t('Pause (Escape) → Report a problem sends a note.')).toBe(
      'Pause → Report a problem sends a note.',
    );
    expect(t('City history (Y) → Make timelapse.')).toBe('City history → Make timelapse.');
    expect(t('Open the war room (Shift+M, or its button in the top bar).')).toBe(
      'Open the war room (its button in the top bar).',
    );
    expect(t('Click a barracks; or click one.')).toBe('Tap a barracks; or tap one.');
    expect(wordsFor({ text: 'Click it (Y).' }, false)).toBe('Click it (Y).');
  });

  it('touch words never speak of a mouse or keys, and keep the cards short', () => {
    for (const c of everything) {
      if (!c.touch) continue;
      expect(c.touch, c.where).not.toMatch(MOUSE);
      const sentences = c.touch.split(/(?<=[.!?:])\s+/);
      expect(sentences.length, c.where).toBeLessThanOrEqual(4);
      for (const x of sentences) expect(x.split(/\s+/).length, `${c.where}: ${x}`).toBeLessThanOrEqual(25);
    }
  });

  it('every card has a short line for a phone, and none of them speaks of a mouse', () => {
    for (const step of [...TUTORIAL, ...TUTORIAL_EVENTS])
      for (const w of [step, ...(step.instead ?? [])]) {
        expect(w.short, step.id).toBeTruthy();
        expect(w.short, step.id).not.toMatch(MOUSE);
        expect(w.short!.length, `${step.id}: ${w.short}`).toBeLessThanOrEqual(85);
      }
  });

  it('says to a finger how the second road is begun: once built, the first was put down', () => {
    expect(TUTORIAL.find((s) => s.id === 'grow150')!.short).toMatch(/Tap Roads for another street/);
  });

  it('every tip has a heading of a few words and a short line for a phone', () => {
    for (const t of TIPS) {
      const w = TIP_WORDS[t.id];
      expect(w, t.id).toBeTruthy();
      expect(w!.title.length, `${t.id}: ${w!.title}`).toBeLessThanOrEqual(24);
      expect(w!.short.length, `${t.id}: ${w!.short}`).toBeLessThanOrEqual(90);
      if (t.id !== 'trackpad') expect(`${w!.title} ${w!.short}`, t.id).not.toMatch(MOUSE);
    }
    const ids = new Set(TIPS.map((t) => t.id));
    expect(Object.keys(TIP_WORDS).filter((id) => !ids.has(id))).toEqual([]);
  });

  it('a card shows its touch words on a touch screen and its own words otherwise', () => {
    const welcome = TUTORIAL.find((t) => t.id === 'welcome')!;
    expect(wordsFor(welcome, false)).toContain('right-drag');
    expect(wordsFor(welcome, true)).toContain('pinch to zoom');
    const homes = TUTORIAL.find((t) => t.id === 'homes')!;
    expect(wordsFor(homes, true)).toBe(homes.text);
  });
});
