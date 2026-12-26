/**
 * Learn (M42): short lessons a player can open any time from the main menu, each two to four minutes
 * on a small prepared town (`public/lessons/<id>.citybloom`, made by `scripts/lessons.ts`). A lesson
 * is steps in the tutorial's own model (`TutorialStep`), run by the same runner and card; what a step
 * waits for is read against the town as the lesson found it (`LessonBase`).
 */
import type { ShelfId as BuilderShelf } from '../builder/catalogue';
import type { Game } from '../game';
import type { TutorialStep } from './tutorial';
import { placeView } from './clearView';
import { walkTarget } from './wayDown';
import type { Jobs } from '../street/jobs/jobs';
import { CIVIC } from '../data/civic';
import { isPlayerRoad } from '../data/roads';

/** The town as the lesson found it: what a step counts from. */
export interface LessonBase {
  roads: number;
  avenues: number;
  loans: number;
  districts: number;
  busLines: number;
  civics: Record<string, number>;
}

export interface Lesson {
  id: string;
  title: string;
  blurb: string;
  minutes: number;
  /** The prepared town's file in `public/lessons/` (null: comes with a later milestone). */
  save: string | null;
  /** Shown beside the lesson: war is for cities with rivals on. */
  optIn?: string;
  /** Not ready yet (the lesson's milestone hasn't come). */
  soon?: string;
  /** Its people keep diaries and its paper comes out (City Life), as in a city of the player's own; none of it is kept. */
  life?: true;
  steps: TutorialStep[];
}

export function lessonBase(g: Game): LessonBase {
  const segs = [...g.world.netState.segments.values()];
  const civics: Record<string, number> = {};
  for (const c of g.world.civics.values()) {
    const cat = CIVIC.get(c.def)?.category ?? '';
    civics[cat] = (civics[cat] ?? 0) + 1;
  }
  return {
    roads: segs.filter((s) => isPlayerRoad(s.type)).length,
    avenues: segs.filter((s) => s.type === 'avenue').length,
    loans: g.world.stats.loans,
    districts: g.world.districts.size,
    busLines: g.world.lines.filter((l) => l.mode === 'bus').length,
    civics,
  };
}

const base = (g: Game): LessonBase => g.tutorial.base ?? lessonBase(g);
const civicsNow = (g: Game, cat: string) =>
  [...g.world.civics.values()].filter((c) => CIVIC.get(c.def)?.category === cat).length;
const more = (g: Game, cat: string) => civicsNow(g, cat) > (base(g).civics[cat] ?? 0);
const saw = (g: Game, what: string) => g.tutorialSaw.has(what);

/** The town's middle, for a lesson's first look. */
function town(g: Game) {
  let x = 0;
  let z = 0;
  let n = 0;
  for (const b of g.world.buildings.values()) {
    x += b.x;
    z += b.z;
    n++;
  }
  return n ? { x: x / n, z: z / n, distance: 620, yaw: 0.6, tilt: 0.2 } : null;
}

/** Where a festival is held, or would be: the biggest park or plaza, the oldest of those (`festivalPlaces`). */
function plaza(g: Game) {
  const now = g.world.stats.festivals?.now;
  const area = (def: string) => {
    const d = CIVIC.get(def);
    return d?.category === 'parks' && !d.leisure ? d.w * d.d : 0;
  };
  const [best] = [...g.world.civics.values()]
    .filter((c) => (now ? c.id === now.civic : area(c.def) > 0))
    .sort((a, b) => area(b.def) - area(a.def) || a.id - b.id);
  // (Up its street: from anywhere, it was behind the tenements.)
  return best
    ? placeView(g.world, { x: best.x, z: best.z, civic: best.id }, 130, g.renderer.controller.goal.yaw)
    : town(g);
}

const finish = (what: string): TutorialStep => ({
  id: 'lessonDone',
  title: 'Lesson done',
  text: `That’s ${what}. Back to Learn for another lesson, or keep playing this town.`,
  pause: true,
});

/** A step taken down in the street: come back up, its card says how to go down again. */
const downThere = (step: TutorialStep, target: string | ((g: Game) => string)): TutorialStep => ({
  ...step,
  aim: (g) => (!g.street ? walkTarget() : typeof target === 'string' ? target : target(g)),
  instead: [
    {
      when: (g) => !g.street,
      text: 'This one is down in the street. Pick Walk in the toolbar, then click a street.',
      touch: 'This one is down in the street. Tap the yellow Walk button.',
      short: 'This one is down in the street. Tap Walk.',
    },
  ],
});
/** The street's jobs, while they are down there. */
const jobsOf = (g: Game) =>
  g.street?.parts.find((p) => (p as Partial<Jobs>).name === 'jobs') as Jobs | undefined;

/** The road with the most room beside it, for something new to stand by. */
function room(g: Game) {
  const built = [...g.world.buildings.values(), ...g.world.civics.values()];
  let best: { x: number; z: number; far: number } | null = null;
  for (const s of g.world.netState.segments.values()) {
    if (!isPlayerRoad(s.type)) continue;
    const at = g.world.net.curve(s.id).pointAt(g.world.net.curve(s.id).length / 2);
    const far = Math.min(...built.map((b) => Math.hypot(b.x - at.x, b.z - at.z)));
    if (!best || far > best.far) best = { x: at.x, z: at.z, far };
  }
  return best && { x: best.x, z: best.z, distance: 260, yaw: 0.3, tilt: 0.5 };
}

/** Something of the player's own stands in the city. */
const placed = (g: Game): boolean =>
  [...g.world.civics.values()].some((c) => !!c.look && g.buildings.get(c.look)?.mine);
/** Has the building in the builder this many pieces off these shelves? (Further on already: yes.) */
const has = (g: Game, shelf: BuilderShelf, n = 1): boolean =>
  placed(g) || (g.builderNow?.()?.shelves[shelf] ?? 0) >= n;
/** A step taken in the builder: it says so itself there, and in the city its card says how to go back. */
const inBuilder = (target: string): Pick<TutorialStep, 'target' | 'instead'> => ({
  target,
  instead: [
    {
      when: (g) => g.screen !== 'builder',
      text: 'Go on in the builder: open Tourism and landmarks, then Build your own.',
      target: 'tool-landmark',
    },
  ],
});

export const LESSONS: Lesson[] = [
  {
    id: 'traffic',
    title: 'Traffic and transit',
    blurb: 'Find the busy roads, give drivers another way, and take cars off the road with buses.',
    minutes: 3,
    save: 'traffic.citybloom',
    steps: [
      {
        id: 'trafficIntro',
        title: 'A busy town',
        text: 'Everyone drives to work at the same hours. Roads fill up, and slow trips make people unhappy.',
        camera: town,
        pause: true,
      },
      {
        id: 'trafficMap',
        title: 'Where are the jams?',
        text: 'Open the data maps and pick Traffic. Dark red roads are full; pale blue ones have room.',
        target: 'tool-maps',
        done: (g) => saw(g, 'map:traffic'),
      },
      {
        id: 'trafficRoad',
        title: 'Another way through',
        text:
          'Draw a new road that joins two streets, or upgrade a busy street: road tool, then Avenue, then ' +
          'Upgrade. More lanes, more cars.',
        target: 'tool-road',
        done: (g) => {
          const b = base(g);
          const segs = [...g.world.netState.segments.values()];
          return (
            segs.filter((s) => isPlayerRoad(s.type)).length > b.roads ||
            segs.filter((s) => s.type === 'avenue').length > b.avenues
          );
        },
      },
      {
        id: 'trafficBus',
        title: 'Buses',
        text:
          'One bus carries forty people. Open Transit, place a bus depot by a road, then bus stops on busy ' +
          'streets. A line runs between them.',
        target: 'tool-transit',
        done: (g) => g.world.lines.filter((l) => l.mode === 'bus').length > base(g).busLines,
      },
      {
        id: 'trafficWatch',
        title: 'Watch it work',
        text: 'Press play. At rush hour, look at the Traffic map again: fewer dark red roads, and people on the bus.',
        target: 'speed-1',
      },
      finish('traffic and transit'),
    ],
  },
  {
    id: 'money',
    title: 'Money and loans',
    blurb: 'Read the budget, set taxes, and borrow wisely when the money runs short.',
    minutes: 3,
    save: 'money.citybloom',
    steps: [
      {
        id: 'moneyIntro',
        title: 'Running out',
        text: 'This town spends more than it earns. Your money and the net figure under it are in the top bar.',
        target: 'treasury',
        camera: town,
        pause: true,
      },
      {
        id: 'moneyBudget',
        title: 'The budget',
        text: 'Click your money to open the budget. Income is on top, costs below.',
        touch: 'Tap your money to open the budget. Income is on top, costs below.',
        target: 'open-budget',
        done: (g) => saw(g, 'budget'),
      },
      {
        id: 'moneyTaxes',
        title: 'Taxes',
        text: 'Raise the homes’ tax a point or two. Each point brings in more; above 9% people start to stay away.',
        target: 'tax-R1',
        panel: 'budget',
      },
      {
        id: 'moneyLoan',
        title: 'A loan',
        text:
          'Short of money for something big? Take a loan from the Loans tab. You pay it back each month, with ' +
          'interest, so borrow only what you need.',
        target: 'budget-tab-loans',
        panel: 'budget',
        done: (g) => g.world.stats.loans > base(g).loans,
      },
      {
        id: 'moneyFunding',
        title: 'Cutting costs',
        text:
          'Funding sliders set how much each service gets. Below 100% it saves money, but the service works ' +
          'less well. Small cuts first.',
        target: 'budget-tab-funding',
        panel: 'budget',
      },
      finish('money and loans'),
    ],
  },
  {
    id: 'services',
    title: 'Happiness and services',
    blurb: 'See why people are unhappy, then cover the town with the services it needs.',
    minutes: 4,
    save: 'services.citybloom',
    steps: [
      {
        id: 'servicesIntro',
        title: 'An unhappy town',
        text: 'This town has power and water, but nothing else. Its people are starting to leave.',
        camera: town,
        pause: true,
      },
      {
        id: 'servicesAdvisors',
        title: 'Ask your advisors',
        text: 'Open the advisors: they say what’s wrong and what to build first.',
        target: 'open-advisors',
        done: (g) => saw(g, 'advisors'),
      },
      {
        id: 'servicesHappy',
        title: 'Who is unhappy?',
        text: 'Open the data maps and pick Happiness. Red homes are the unhappy ones.',
        target: 'tool-maps',
        done: (g) => saw(g, 'map:happiness'),
      },
      {
        id: 'servicesFire',
        title: 'A fire station',
        text: 'Build a fire station near the homes. Fires spread without one.',
        target: 'tool-fire',
        done: (g) => more(g, 'fire'),
      },
      {
        id: 'servicesClinic',
        title: 'A clinic or a school',
        text: 'Families want a clinic and a school nearby. Build one of them now.',
        target: 'tool-health',
        done: (g) => more(g, 'health') || more(g, 'education'),
      },
      {
        id: 'servicesCoverage',
        title: 'Coverage',
        text: 'Open the data maps and pick Fire or Health care. Blue streets are covered; red ones need another.',
        target: 'tool-maps',
        done: (g) => saw(g, 'coverage'),
      },
      finish('happiness and services'),
    ],
  },
  {
    id: 'disasters',
    title: 'Disasters',
    blurb: 'What fires, quakes, floods and storms do, and how a town recovers.',
    minutes: 3,
    save: 'disasters.citybloom',
    steps: [
      {
        id: 'disastersIntro',
        title: 'When things go wrong',
        text: 'Now and then a disaster strikes. Fire stations, clinics and police help the town through it.',
        camera: town,
        pause: true,
      },
      {
        id: 'disastersStart',
        title: 'Try one',
        text: 'Open the Disasters tool and set off a meteor or a quake on the edge of town. It’s only practice.',
        target: 'tool-disasters',
        done: (g) => saw(g, 'disaster'),
      },
      {
        id: 'disastersRespond',
        title: 'Help arrives',
        text: 'Press play. Fire engines and ambulances drive out from their stations. More stations, quicker help.',
        target: 'speed-1',
      },
      {
        id: 'disastersRebuild',
        title: 'Rebuilding',
        text:
          'Ruined buildings become rubble. It clears by itself and the lots grow again. Broken roads ' +
          'repair over a few hours.',
        pause: true,
      },
      {
        id: 'disastersSwitch',
        title: 'Your choice',
        text: 'Random disasters can be switched off in the Disasters tool or in Settings.',
        target: 'tool-disasters',
      },
      finish('disasters'),
    ],
  },
  {
    id: 'districts',
    title: 'Districts and policies',
    blurb: 'Name parts of town and give each its own rules.',
    minutes: 3,
    save: 'districts.citybloom',
    steps: [
      {
        id: 'districtsIntro',
        title: 'Parts of town',
        text: 'A district is a named part of town with rules of its own: quiet streets, a heritage centre, a works.',
        camera: town,
        pause: true,
      },
      {
        id: 'districtsPaint',
        title: 'Paint a district',
        text: 'Pick the District tool and paint over some homes. It takes the neighbourhood’s name.',
        target: 'tool-district',
        panel: 'districts',
        done: (g) => g.world.districts.size > base(g).districts,
      },
      {
        id: 'districtsPolicy',
        title: 'Give it a rule',
        text: 'In the Districts panel, pick your district and switch on a policy, such as no heavy traffic.',
        panel: 'districts',
        done: (g) => [...g.world.districts.values()].some((d) => d.policies.length > 0),
      },
      finish('districts and policies'),
    ],
  },
  {
    id: 'citylife',
    title: 'City life',
    blurb: 'Meet the people, throw them a party, and read about it in the paper.',
    minutes: 4,
    save: 'citylife.citybloom',
    life: true,
    steps: [
      {
        id: 'lifeIntro',
        title: 'Everybody is somebody',
        text:
          'Everyone in this town has a name, a home, a job and something to say about the mayor. That’s you. ' +
          'Time stands still while you say hello.',
        camera: town,
        pause: true,
      },
      {
        id: 'lifeMeet',
        title: 'Meet somebody',
        text:
          'Open People in the top bar and press Introduce me to someone. Then press Follow: they keep a diary, ' +
          'and don’t mind you reading it.',
        target: 'open-people',
        panel: 'people',
        done: (g) => g.life.people.followed.length > 0,
      },
      {
        id: 'lifeDiary',
        title: 'Dear diary',
        text:
          'That’s one friend made. Their diary fills up with what really happens to them: a new job, a power cut, ' +
          'a good match. You can follow six people at once.',
        panel: 'people',
      },
      {
        id: 'lifeFestival',
        title: 'Give them a party',
        text:
          'It’s July, and there could be a Midsummer street fair today. Open the City panel, then Festivals, and ' +
          'choose a size for it.',
        target: 'open-city',
        panel: 'city',
        done: (g) => {
          const f = g.world.stats.festivals;
          return f?.now?.id === 'midsummer' || f?.next?.id === 'midsummer';
        },
      },
      {
        id: 'lifeFair',
        title: 'Two o’clock',
        text:
          'Press play. The stalls open at two, in the plaza you see, and people walk over from their homes. ' +
          'Press 3 to hurry the morning along.',
        touch:
          'Press play. The stalls open at two, in the plaza you see, and people walk over from their homes. ' +
          'The fastest button hurries the morning along.',
        target: 'speed-1',
        panel: 'city',
        camera: plaza,
        done: (g) => !!g.world.stats.festivals?.now && g.world.stats.tick >= g.world.stats.festivals.now.from,
      },
      {
        id: 'lifeLook',
        title: 'There they all are',
        text:
          'Have a look round. A festival brings visitors and cheers up every home nearby, and it comes back each ' +
          'year. A park you like better can hold it next time.',
        camera: plaza,
      },
      {
        id: 'lifePaper',
        title: 'Read all about it',
        text:
          'The town’s newspaper comes out as the month ends, at midnight. Let time run until it does, then open ' +
          'it: the newspaper button in the top bar.',
        target: 'open-paper',
        panel: 'paper',
        done: (g) => g.life.paper.issues.some((i) => i.opened),
      },
      {
        id: 'lifeMore',
        title: 'And the rest',
        text:
          'A city of your own has more: beaches to paint, ferries, and a team for its stadium. The sticker ' +
          'book fills up as you go.',
        panel: 'paper',
        target: 'open-stickers',
      },
      finish('city life'),
    ],
  },
  {
    id: 'street',
    title: 'Down in the street',
    blurb: 'Walk about in your own town, go in at a door, drive a car and take a job.',
    minutes: 3,
    save: 'citylife.citybloom',
    steps: [
      {
        id: 'streetDown',
        title: 'Down you go',
        text:
          'You built it, so you may as well walk in it. Pick Walk in the toolbar, then click a street with ' +
          'houses along it.',
        touch: 'You built it, so you may as well walk in it. Tap the yellow Walk button.',
        short: 'You can walk in any town you build. Tap Walk.',
        aim: walkTarget,
        camera: (g) => ({ ...town(g), distance: 300 }),
        done: (g) => g.street?.phase === 'on',
      },
      downThere(
        {
          id: 'streetWalk',
          title: 'Stretch your legs',
          text: 'Walk with W, A, S and D, and drag to look round. Hold Shift to run, and Space jumps.',
          touch:
            'Put a thumb down and push it to walk. Drag on the other side to look round. The green button jumps.',
          short: 'Push one thumb to walk. Drag with the other to look round.',
          done: (g) => (g.street?.walker.gone ?? 0) >= 15,
        },
        '',
      ),
      downThere(
        {
          id: 'streetDoor',
          title: 'Anybody home?',
          text:
            'Every building has rooms, and most have people. Walk up to a front door and press G. The way out ' +
            'is the way you came in.',
          touch:
            'Every building has rooms, and most have people. Walk up to a front door and tap the blue button. ' +
            'The way out is the way you came in.',
          short: 'Walk up to a front door and tap the blue button.',
          done: (g) => g.tutorialSaw.has('screen:inside') && g.screen !== 'inside',
        },
        'street-offer',
      ),
      downThere(
        {
          id: 'streetDrive',
          title: 'Any car you like',
          text:
            'Stand by a car and press F to hop in, or press it anywhere to call one. W goes, S brakes, A and D ' +
            'steer. Get it up to speed.',
          touch:
            'Stand by a car and tap Hop in, or tap Call a car. Hold the green button to go, and steer with ' +
            'the other thumb.',
          short: 'Tap Call a car. Hold the green button to go.',
          done: (g) => !!g.street?.car && g.street.self.speed > 7,
        },
        // (Once they sit in it, the button that goes.)
        (g) => (g.street?.car ? 'street-go' : 'street-act'),
      ),
      downThere(
        {
          id: 'streetJob',
          title: 'Earn your lunch',
          text:
            'People need lifts, pizzas and a fire engine now and then. Press Jobs and pick one: the yellow ' +
            'arrows on the road show the way.',
          touch:
            'People need lifts, pizzas and a fire engine now and then. Tap Jobs and pick one: the yellow ' +
            'arrows on the road show the way.',
          short: 'Tap Jobs and pick one. Yellow arrows show the way.',
          done: (g) => !!jobsOf(g)?.job,
        },
        'jobs-open',
      ),
      {
        id: 'streetUp',
        title: 'Take your time',
        text: 'Finish the job, or don’t. When you have had enough, press City, and you are back above the roofs.',
        touch:
          'Finish the job, or don’t. When you have had enough, tap City, and you are back above the roofs.',
        short: 'Had enough? Tap City, and you are back above the roofs.',
        target: 'street-up',
        done: (g) => !g.street,
      },
      finish('the street'),
    ],
  },
  {
    id: 'friends',
    title: 'Playing with friends',
    blurb: 'Rooms, codes, building one city together, and shared regions.',
    minutes: 2,
    save: 'friends.citybloom',
    steps: [
      {
        id: 'friendsIntro',
        title: 'Two ways to play together',
        text: 'Build one city together in a room, or each bring your own city to a shared region.',
        camera: town,
        pause: true,
      },
      {
        id: 'friendsMenu',
        title: 'Inviting friends',
        text: 'Open the menu (Esc). Invite friends shares this city: online, or straight from this computer.',
        touch:
          'Open the menu (the ☰ button). Invite friends shares this city: online, or straight from this device.',
        target: 'menu-button',
        done: (g) => g.tutorialSaw.has('screen:pause'),
      },
      {
        id: 'friendsCodes',
        title: 'Codes and links',
        text:
          'An online room has a six-letter code, like 7KQ2MX. Send friends the code or the invite link; ' +
          'they join from Play with friends.',
        target: 'pause-invite',
        screen: 'pause',
      },
      {
        id: 'friendsRoles',
        title: 'Who can do what',
        text:
          'Everyone builds on the same map with the same money. The host decides who may change taxes, ' +
          'bulldoze others’ work and more.',
        screen: 'pause',
      },
      {
        id: 'friendsRegion',
        title: 'Shared regions',
        text:
          'Or start a region from the Region panel (Shift+N): up to four cities side by side, trading power ' +
          'and water and sharing commuters.',
        touch:
          'Or start a region from the Region panel: up to four cities side by side, trading power and water ' +
          'and sharing commuters.',
        // (The menu this lesson had opened may still be up: behind it, the lesson seemed to end at the roles.)
        screen: 'pause',
      },
      { ...finish('playing with friends'), screen: 'pause' },
    ],
  },
  {
    id: 'war',
    title: 'War',
    blurb: 'Rival neighbours, the war room, raids and defences.',
    minutes: 3,
    save: 'war.citybloom',
    optIn: 'Only for cities with Rival neighbours turned on.',
    steps: [
      {
        id: 'warIntro',
        title: 'Rival neighbours',
        text:
          'With Rival neighbours turned on, the towns along the highway arm and may raid you. Without it, there’s ' +
          'no war at all.',
        camera: town,
        pause: true,
      },
      {
        id: 'warRoom',
        title: 'The war room',
        text: 'This town has a military HQ. Open the war room (Shift+M, or its button in the top bar).',
        touch: 'This town has a military HQ. Open the war room with its button in the top bar.',
        target: 'open-war',
        done: (g) => saw(g, 'panel:war'),
      },
      {
        id: 'warTrain',
        title: 'Forces',
        text: 'The war room lists your forces. Click a barracks to train infantry: units take workers and power.',
        touch:
          'The war room lists your forces. Tap a barracks to train infantry: units take workers and power.',
        panel: 'war',
        pause: true,
      },
      {
        id: 'warRaid',
        title: 'Raids',
        text:
          'A raid comes with a countdown and a siren. Bunkers and anti-air guns fight on their own; rubble ' +
          'clears and regrows.',
        panel: 'war',
        pause: true,
      },
      finish('war'),
    ],
  },
  {
    id: 'buildings',
    title: 'Making your own buildings',
    blurb: 'Put a building together from walls, a roof and windows, paint it, and stand it in a town.',
    minutes: 4,
    save: 'buildings.citybloom',
    steps: [
      {
        id: 'buildOpen',
        title: 'Build your own',
        text:
          'Every building here is put together from pieces, and you can put together your own. ' +
          'Open Tourism and landmarks, then Build your own.',
        target: 'tool-landmark',
        pick: () => 'place-build',
        done: (g) => saw(g, 'screen:builder'),
      },
      {
        id: 'buildPlot',
        title: 'A plot',
        text: 'Start with an empty plot: pick 16 m.',
        ...inBuilder('builder-empty-2'),
        done: (g) => !!g.builderNow?.() || placed(g),
      },
      {
        id: 'buildWalls',
        title: 'Walls',
        text: 'Pick Wall block. It lands in the middle of the plot. Drag it to move it.',
        ...inBuilder('builder-tile-block'),
        done: (g) => has(g, 'walls'),
      },
      {
        id: 'buildRoof',
        title: 'A roof',
        text: 'Open Roofs and pick one. It makes itself as big as the walls.',
        ...inBuilder('builder-shelf-roofs'),
        done: (g) => has(g, 'roofs'),
      },
      {
        id: 'buildWindows',
        title: 'Windows and a door',
        text: 'Open Windows and pick a few. Each goes in the next free place on the wall. Doors work the same.',
        ...inBuilder('builder-shelf-windows'),
        done: (g) => has(g, 'windows', 2) || has(g, 'doors') || has(g, 'shops'),
      },
      {
        id: 'buildColour',
        title: 'Colour',
        text: 'Press any piece of your building, then Colour. Or press the grass, then Paint, for all of it.',
        ...inBuilder('builder-colour'),
        done: (g) => !!g.builderNow?.()?.painted || placed(g),
      },
      {
        id: 'buildPlace',
        title: 'Into the town',
        text: 'Press Done, give it a name, then Place it.',
        ...inBuilder('builder-done'),
        done: (g) => (g.screen !== 'builder' && g.tools.place.look !== null) || placed(g),
      },
      {
        id: 'buildStand',
        title: 'Beside a road',
        text: 'Now find it a place: anywhere beside a road. There is room along this one.',
        camera: room,
        done: placed,
      },
      {
        id: 'lessonDone',
        title: 'Lesson done',
        text:
          'That’s a building of your own. It is kept for all your cities, and Done has a code to send it to a friend. ' +
          'If you have a 3D file from Blender or another tool, My buildings can bring that in too.',
        pause: true,
      },
    ],
  },
];

export const LESSON = new Map(LESSONS.map((l) => [l.id, l]));
