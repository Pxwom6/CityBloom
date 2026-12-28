import { ROAD_TYPES, isPlayerRoad } from '../data/roads';
import { touchScreen, touchWords } from './touchWords';
import { isOpen } from './opensAt';
import type { Game } from '../game';
import { CIVIC } from '../data/civic';
import { LAND_TERMS } from '../data/lands';
import { isMac } from './platform';
import { ROWS, ZONE_C, ZONE_I, ZONE_R } from '../data/zones';
import { LONG_COMMUTE, TRAM } from '../data/balance';
import { WEATHER } from '../data/climate';
import { RAIDS } from '../data/battle';
import { BEACH } from '../data/waterLife';
import { FESTIVALS } from '../data/festivals';
import { openAdvisor, openLoans } from './cityPart';
import { festivalsTold } from './festivalsTold';
import { takeToPark } from './roomForPark';
import { lifeReady } from '../data/cityLife';
import { STEP_TIPS, dressItUp, mateHere } from './stepTips';
import { BState } from '../sim/world/buildings';
import { mayWalk, onPhone, walkTarget } from './wayDown';
import type { MapPreset } from '../data/world';
import type { CameraPose } from '../render/camera';
import type { Screen } from '../game';

/**
 * The first-city tutorial and contextual tips (DESIGN.md §5, M42). Steps finish by themselves when the
 * player has done what they ask, so a player who knows what to do is never held up, and a tutorial
 * resumed after a reload skips what's already built. Some steps hold the game still while they're
 * read, fly the camera to where it matters, or stay beside a panel; first problems (a fire, a power
 * cut, a jam) get a short lesson of their own the moment they come.
 */
export interface TutorialStep {
  /** A stable name (screenshots, tests, the lessons already shown). */
  id: string;
  title: string;
  text: string;
  /**
   * The words on a touch screen where `text` speaks of a mouse or keys (phase 6 end: a phone's first
   * city was told to right-drag, scroll and press Esc). Shown by `wordsFor`.
   */
  touch?: string;
  /** The words on a phone's small card: a line or two (a tap on the card has the rest). */
  short?: string;
  /** Test id of the button to point at. */
  target?: string;
  /** The same where it depends on what is done already (a clinic once the fire station stands). */
  aim?: (g: Game) => string;
  /** On a phone, with the tool or its row out: which of the choices to point at (`aimOf` in Guide.tsx). */
  pick?: (g: Game) => string;
  /** It comes as its `panel` opens but isn't about it: a phone folds it to a line beside the panel. */
  aside?: true;
  /**
   * Other words (and another button) while something holds, the first that does: a road drawn that
   * reaches nothing, time already running where the card says how to start it (see `cardWords`).
   */
  instead?: {
    when: (g: Game) => boolean;
    text: string;
    touch?: string;
    short?: string;
    target?: string;
    /** What to do has changed: a card folded or read by now opens again to say so. */
    news?: true;
  }[];
  /** A place on the map to point at, once the tool is in hand (`MapPointer` in Guide.tsx). */
  spot?: (g: Game) => { x: number; z: number } | null;
  /** The step is done once this holds; steps without it wait for "Next". */
  done?: (g: Game) => boolean;
  /** Hold the game still while this is read; time runs again once the step is passed. */
  pause?: true;
  /** Where the camera flies when the step begins. */
  camera?: (g: Game) => Partial<CameraPose> | null;
  /** The card stays beside this panel while it's open (other panels hide it). */
  panel?: Game['panel'];
  /** The card shows over this screen (the pause menu, say) rather than hiding behind it. */
  screen?: Screen;
  /** A first-problem lesson: its moment (checked only once the city is running). */
  when?: (g: Game) => boolean;
}

function hasZone(g: Game, zone: number): boolean {
  for (const b of g.world.netState.blocks.values()) if (b.zone.includes(zone)) return true;
  return false;
}

/**
 * More people want homes, those that stand are finished and lived in, and there is no zoned ground by a road for another (the smallest wants a square
 * by the road and the one behind it).
 */
function homesFull(g: Game): boolean {
  if (!(g.world.stats.demand?.R > 0)) return false;
  let homes = 0;
  for (const b of g.world.buildings.values()) {
    if (b.zone !== ZONE_R) continue;
    if (b.state === BState.Rubble) continue;
    if (b.state !== BState.Active) return false;
    homes++;
  }
  if (!homes) return false;
  for (const { zone, valid, bld } of g.world.netState.blocks.values()) {
    const free = (i: number) => zone[i] === ZONE_R && !!valid[i] && !bld[i];
    for (let i = 0; i < zone.length; i += ROWS) if (free(i) && free(i + 1)) return false;
  }
  return true;
}

function hasCivic(g: Game, test: (def: string, category: string) => boolean): boolean {
  for (const c of g.world.civics.values()) if (test(c.def, CIVIC.get(c.def)?.category ?? '')) return true;
  return false;
}

/**
 * Has the player a road that reaches the highway? One that doesn't is no start: nobody can ever move in
 * along it (it ticked "Lay a road" off, and the cards went on through a town that stayed empty).
 */
function hasLinkedRoad(g: Game): boolean {
  const cut = g.world.roadIslands().of;
  for (const s of g.world.netState.segments.values())
    if (isPlayerRoad(s.type) && ROAD_TYPES[s.type].access && !cut.has(s.id)) return true;
  return false;
}

const pop = (g: Game) => g.world.stats.population;
/** Has the city ever had this many residents (or may it build everything)? */
const reached = (g: Game, residents: number): boolean =>
  g.world.stats.unlockAll || g.world.stats.peak >= residents;

/** The end of the highway, where a town starts. */
function highwayEnd(g: Game): { x: number; z: number } | null {
  const n = g.world.netState.nodes.get(g.world.highway.connect);
  return n ? { x: n.x, z: n.z } : null;
}

/**
 * The camera on it, with the land a town grows over beside it. A phone has it nearer the middle, clear of the open
 * card both ways up (upright it lay to the left of the glass, and the only loose end in sight was a railway's).
 */
function atHighwayEnd(g: Game): Partial<CameraPose> | null {
  const at = highwayEnd(g);
  if (!at) return null;
  return onPhone()
    ? { x: at.x + 60, z: at.z + 40, distance: 560, yaw: 0.6, tilt: 0.25 }
    : { x: at.x + 160, z: at.z, distance: 520, yaw: 0.6, tilt: 0.25 };
}

/** The middle of the town's buildings. */
function townMiddle(g: Game): Partial<CameraPose> | null {
  let x = 0;
  let z = 0;
  let n = 0;
  for (const b of g.world.buildings.values()) {
    x += b.x;
    z += b.z;
    n++;
  }
  return n ? { x: x / n, z: z / n, distance: 560 } : atHighwayEnd(g);
}

/** A building on fire. */
function burning(g: Game): { x: number; z: number } | null {
  for (const b of g.world.buildings.values()) if (b.flags & 128) return b;
  return null;
}

const SERVICE_MAPS = new Set(['fire', 'police', 'health', 'education']);

/** The first card's words, by the land there is (`TutorialStep.instead`): "This valley is" by default. */
const welcome = (land: string) => ({
  text:
    `${land} yours to build. Drag to move around, right-drag to turn, scroll to zoom. ` +
    'Settlers arrive along the highway.',
  touch:
    `${land} yours to build. Drag a finger to move around, pinch to zoom, twist two fingers to ` +
    'turn. Settlers arrive along the highway.',
  short: `${land} yours to build. Drag to move around, pinch to zoom, twist to turn.`,
});
/** The land a city stands on: a player's own map is just "this land", whatever it was made from. */
const onLand = (g: Game, preset: MapPreset | 'own'): boolean =>
  g.world.stats.map ? preset === 'own' : g.world.options.preset === preset;

/** A desert as it was made, with the old well by its highway (`WELL`): the player's own map of one too. */
const hasOldWell = (g: Game): boolean => g.world.gen.params.land?.kind === 'desert';

export const TUTORIAL: TutorialStep[] = [
  {
    id: 'welcome',
    title: 'Welcome, Mayor',
    ...welcome('This valley is'),
    instead: [
      { when: (g) => onLand(g, 'own'), ...welcome('This land is') },
      { when: (g) => onLand(g, 'islands'), ...welcome('These islands are') },
      { when: (g) => onLand(g, 'desert'), ...welcome('This desert is') },
      { when: (g) => onLand(g, 'coast'), ...welcome('This coast is') },
      { when: (g) => onLand(g, 'lakes'), ...welcome('This lakeland is') },
    ],
    camera: atHighwayEnd,
  },
  {
    id: 'road',
    title: 'Lay a road',
    text: 'Pick the road tool. Drag out from the end of the highway. Every road must join the highway.',
    touch:
      'Tap Roads and drag out from the end of the highway, then tap Build it. Every road must join the ' +
      'highway. Once built it is put down, so a finger moves the map: tap Street to draw another.',
    short: 'Tap Roads, then drag out from the end of the highway.',
    target: 'tool-road',
    spot: highwayEnd,
    camera: atHighwayEnd,
    instead: [
      {
        when: (g) => g.world.roadIslands().list.length > 0,
        text:
          'That road doesn’t reach the highway yet, so nobody can move in. Draw a road from the highway’s ' +
          'end to join it.',
        short: 'That road misses the highway. Draw one from the highway’s end to join it.',
        news: true,
      },
    ],
    done: hasLinkedRoad,
  },
  {
    id: 'homes',
    title: 'Zone homes',
    text: 'Open the zone tool and paint homes (green) along your road. Houses grow where people want to live.',
    short: 'Tap Zones and paint homes (green) along your road.',
    target: 'tool-zone',
    pick: () => 'zone-R',
    done: (g) => hasZone(g, ZONE_R),
  },
  {
    id: 'jobs',
    title: 'Jobs and shops',
    text: 'People need work. Zone shops (blue) near the homes, and industry (yellow) a little way off: it’s noisy.',
    short: 'Zone shops (blue) near the homes, and industry (yellow) a little way off.',
    target: 'tool-zone',
    instead: [
      {
        // (Its smoke is no trouble to a river; what it does to the ground is to a well.)
        when: hasOldWell,
        text:
          'People need work. Zone shops (blue) near the homes, and industry (yellow) a little way off. Keep it ' +
          'away from the patch of grass by the highway: that’s the old well, and industry fouls the ground.',
        short: 'Shops (blue) near the homes; industry (yellow) well away from the patch of grass.',
      },
    ],
    pick: (g) => (hasZone(g, ZONE_C) ? 'zone-I' : 'zone-C'),
    done: (g) => hasZone(g, ZONE_C) && hasZone(g, ZONE_I),
  },
  {
    id: 'power',
    title: 'Power',
    text: 'Every building needs power. Place a power plant beside a road. Wind is cheap and clean.',
    touch:
      'Every building needs power. Tap Build, then Power, and place a power plant beside a road. Wind is cheap ' +
      'and clean. Hold any button to read what it does and what it costs.',
    short: 'Build, Power, then wind turbines by a road. Hold a button to read about it.',
    target: 'tool-power',
    pick: () => 'place-wind',
    done: (g) => hasCivic(g, (_d, cat) => cat === 'power'),
  },
  {
    id: 'water',
    title: 'Water and sewage',
    text:
      'Place a water pump where the ground water is good (the tool shows it), well away from the industry. ' +
      'Then septic tanks for the sewage, away from the pump and the homes.',
    short: 'Build a water pump, clear of industry. Then septic tanks, away from pump and homes.',
    target: 'tool-water',
    pick: (g) =>
      hasCivic(g, (d) => d === 'pump' || d === 'riverpump')
        ? 'place-septic'
        : g.world.stats.weather.climate === 'arid' && g.world.gen.params.land?.kind !== 'desert'
          ? 'place-riverpump'
          : 'place-pump',
    instead: [
      {
        when: hasOldWell,
        text:
          'A desert keeps its water in two places: the old well by the highway, where the grass is, and the ' +
          'river. Place a pump on the grass (the tool shows what it gives). Then septic tanks for the ' +
          'sewage, away from homes.',
        short: 'Put a pump on the grass by the old well. Then septic tanks, away from the homes.',
      },
      {
        when: (g) => g.world.stats.weather.climate === 'arid',
        text:
          'There is little water under dry land. Place a river pump on a river’s bank, or two pumps where ' +
          'the tool shows most. Then septic tanks for the sewage, away from homes.',
        short: 'Put a river pump on a river’s bank. Then septic tanks, away from the homes.',
      },
    ],
    done: (g) =>
      hasCivic(g, (d) => d === 'pump' || d === 'riverpump') &&
      hasCivic(g, (d) => d === 'septic' || d === 'outflow' || d === 'treatment'),
  },
  {
    id: 'time',
    title: 'Let time run',
    text:
      'Press play (or the space bar). Speed up with 2 and 3. Watch the first families move in. Each day ' +
      'and night is a month.',
    touch:
      'Press play. The faster buttons beside it speed time up. Watch the first families move in. Each day ' +
      'and night is a month.',
    short: 'Press play and watch the first families move in.',
    target: 'speed-1',
    pick: () => 'zone-R',
    // (A press of the space bar would stop it.)
    instead: [
      {
        // (A first road is short: its homes filled at 35 residents, five short of what this step waits for, and the
        // card went on saying to watch.)
        when: homesFull,
        text:
          'All your homes are full, and more families would come. Zone more homes (green) along the road, or lay ' +
          'another street for them.',
        short: 'Your homes are full. Zone more (green), along another street if need be.',
        target: 'tool-zone',
        news: true,
      },
      {
        when: (g) => g.speed > 0,
        text:
          'Time is running. Speed it up with 2 and 3. Watch the first families move in. Each day and night ' +
          'is a month.',
        touch:
          'Time is running. The faster buttons speed it up. Watch the first families move in. Each day and ' +
          'night is a month.',
        short: 'Time is running. The faster buttons speed it up.',
        target: 'speed-3',
      },
    ],
    done: (g) => pop(g) >= 40,
  },
  {
    id: 'demand',
    title: 'What people want',
    text:
      'The bars show what people want: green R homes, blue C shops, yellow I factories. ' +
      'Zone more of the tall ones. Click them to see why.',
    short: 'Tall bars are what people want: green homes, blue shops, yellow industry.',
    target: 'rci',
    pause: true,
  },
  {
    id: 'grow150',
    title: 'Grow to 150',
    text: 'Zone more where the bars ask, along new roads. Keep homes near shops and away from industry.',
    short: 'Zone more where the bars ask. Tap Roads for another street to zone along.',
    target: 'tool-zone',
    camera: townMiddle,
    done: (g) => pop(g) >= 150,
  },
  {
    id: 'budget',
    title: 'Your budget',
    text: 'Money matters now. Click your money in the top bar to open the budget.',
    touch: 'Money matters now. Tap your money in the top bar to open the budget.',
    short: 'Tap your money in the top bar.',
    target: 'open-budget',
    pause: true,
    done: (g) => g.tutorialSaw.has('budget'),
  },
  {
    id: 'taxes',
    title: 'Taxes',
    text:
      'Taxes pay for everything. Each point brings in more, but above 9% people stay away. Keep income ' +
      'above costs: the net figure under your money.',
    short: 'Each point brings in more, but above 9% people stay away.',
    target: 'tax-R0',
    panel: 'budget',
    pause: true,
  },
  {
    id: 'services',
    title: 'Keep people safe',
    text:
      'A growing town needs services. Build a fire station, then a clinic or a police station, near ' +
      'the homes.',
    short: 'Build a fire station, then a clinic or a police station, near the homes.',
    target: 'tool-fire',
    aim: (g) => (hasCivic(g, (_d, cat) => cat === 'fire') ? 'tool-health' : 'tool-fire'),
    pick: (g) => (hasCivic(g, (_d, cat) => cat === 'fire') ? 'place-clinic' : 'place-firestation'),
    camera: townMiddle,
    done: (g) =>
      hasCivic(g, (_d, cat) => cat === 'fire') &&
      hasCivic(g, (_d, cat) => cat === 'health' || cat === 'police' || cat === 'education'),
  },
  {
    id: 'coverage',
    title: 'Who is covered',
    text: 'Open the data maps and pick Fire. Blue streets are covered; red ones need another station.',
    short: 'Tap Maps, then Fire. Blue streets are covered; red ones aren’t.',
    target: 'tool-maps',
    pick: () => 'map-fire',
    done: (g) => g.tutorialSaw.has('coverage'),
  },
  {
    id: 'advisors',
    title: 'Your advisors',
    text:
      'Your advisors say what’s wrong and what to do. Open them now; they’re the first place to look ' +
      'when something goes wrong.',
    short: 'Open your advisors: they say what’s wrong and what to do.',
    target: 'open-advisors',
    pause: true,
    done: (g) => g.tutorialSaw.has('advisors'),
  },
  {
    id: 'grow500',
    title: 'Grow to 500',
    text: 'Keep zoning where demand is high. Add a school once families arrive. Watch the advisors.',
    short: 'Keep zoning where demand is high, and add a school.',
    target: 'tool-zone',
    // It comes as the advisors open (their card's step done): beside them, not hidden until they close.
    panel: 'advisors',
    aside: true,
    done: (g) => pop(g) >= 500,
  },
  {
    id: 'save',
    title: 'Save your city',
    text: 'Open the menu (Esc) and choose Save city or Quick save. The game also saves by itself every few minutes.',
    touch:
      'Open the menu (the ☰ button) and choose Save city or Quick save. The game also saves by itself every ' +
      'few minutes.',
    short: 'Open the menu (☰) and choose Save city.',
    target: 'menu-button',
    pause: true,
    done: (g) => g.manualSaves > 0,
  },
  {
    id: 'grow1000',
    title: 'Grow to 1,000',
    text: 'Almost a real town. Keep power and water ahead of demand, and keep the books balanced.',
    short: 'Keep power and water ahead of demand.',
    camera: townMiddle,
    done: (g) => pop(g) >= 1000,
  },
  {
    id: 'finish',
    title: 'A thousand people!',
    text:
      'Well done, Mayor. Open a theme park now (Theme park, under Parks), and ride the helter-skelter the ' +
      'travelling fair left you. ' +
      'Bigger buildings unlock as you grow. Try Scenarios too, or Learn for short lessons (both under Play on ' +
      'the main menu).',
    touch:
      'Well done, Mayor. Open a theme park now (Theme park, under Build), and ride the helter-skelter the ' +
      'travelling fair left you. ' +
      'Bigger buildings unlock as you grow. Try Scenarios too, or Learn for short lessons (both under Play on ' +
      'the main menu).',
    instead: [
      {
        when: (g) => onLand(g, 'islands'),
        text:
          'Well done, Mayor. Now for the next island. Save up for a ferry pier (Transit) on each shore, or a ' +
          'bridge where the water is narrow. This one could do with a beach too (Parks).',
        short: 'Well done, Mayor. Next, the next island: a ferry pier on each shore, or a bridge.',
      },
      {
        when: (g) => onLand(g, 'desert'),
        text:
          'Well done, Mayor. Now for the oil. The data maps’ Ore and oil shows where it lies. Put an oil well ' +
          '(Trade, research and ports) on the darkest blue and it pays over $1,000 a month, for years.',
        short: 'Well done, Mayor. Next, the oil: put a well on the darkest blue of the oil map.',
      },
      {
        // ("Step inside" is off: they see the park from above, like the rest of this city.)
        when: (g) => !g.walks,
        text:
          'Well done, Mayor. Open a theme park now (Theme park, under Parks), for the helter-skelter the ' +
          'travelling fair left you. Bigger buildings unlock as you grow. Try Scenarios too, or Learn for short ' +
          'lessons (both under Play on the main menu).',
        touch:
          'Well done, Mayor. Open a theme park now (Theme park, under Build), for the helter-skelter the ' +
          'travelling fair left you. Bigger buildings unlock as you grow. Try Scenarios too, or Learn for short ' +
          'lessons (both under Play on the main menu).',
        short: 'Open a theme park now (under Build), for the slide the travelling fair left you.',
      },
    ],
    short: 'Open a theme park now (under Build), and ride the slide the travelling fair left you.',
    pause: true,
  },
];

/** Nothing on fire, dark or in hand: a moment for looking round. */
const quiet = (g: Game): boolean =>
  !burning(g) && g.tools.activeId === 'select' && !g.panel && !g.selected && g.world.stats.treasury > 0;

/** And no data map, menu or question over the map: the Walk button a card speaks of stands back for them. */
const walkable = (g: Game): boolean => quiet(g) && !g.overlay?.active && !g.popup && !g.question;

/** The advisor's word that a pump stands on polluted ground, with where it is. */
const badPump = (g: Game) =>
  g.advice.find((a) => a.advisor === 'utilities' && a.severity >= 2 && a.map === 'groundPollution');

/** The first problems, each taught once, the moment it comes (once the city is running). */
export const TUTORIAL_EVENTS: TutorialStep[] = [
  {
    id: 'firstFire',
    title: 'Fire!',
    text:
      'A building is on fire. Fire stations send engines to put fires out; without one nearby, fire ' +
      'spreads along the street. Build one close to the homes.',
    short: 'A building is burning. Put a fire station close to the homes.',
    target: 'tool-fire',
    pick: () => 'place-firestation',
    pause: true,
    camera: (g) => {
      const b = burning(g);
      return b ? { x: b.x, z: b.z, distance: 260 } : null;
    },
    when: (g) => !!burning(g),
    done: (g) => !burning(g),
  },
  {
    id: 'firstPowerCut',
    title: 'The lights are going out',
    text:
      'Some buildings have no power: the town uses more than your plants make. Build another plant. Homes ' +
      'without power for about two months start to empty.',
    short: 'The town uses more power than your plants make. Build another.',
    target: 'tool-power',
    pick: () => 'place-wind',
    pause: true,
    when: (g) => {
      const p = g.world.stats.utilities.power;
      return hasCivic(g, (_d, cat) => cat === 'power') && p.unserved >= 5 && p.demand > p.supply;
    },
    done: (g) => g.world.stats.utilities.power.unserved === 0,
  },
  {
    // (A first town's one road has the factories, the pump and the tanks on it: some months later there was a skull
    // over every home, people left, and nothing said why. It is slow to come, so time runs on.)
    id: 'firstBadWater',
    title: 'The tap water is dirty',
    text:
      'A water pump stands on polluted ground: that is what the skulls over the homes say. Build a new pump well ' +
      'away from industry and sewage, then clear the old one.',
    short: 'Build a new pump well away from industry and sewage, then clear the old one.',
    target: 'tool-water',
    pick: () => 'place-pump',
    camera: (g) => {
      const at = badPump(g)?.at;
      return at ? { x: at.x, z: at.z, distance: 420 } : null;
    },
    when: (g) => !!badPump(g),
    done: (g) => !badPump(g),
  },
  {
    id: 'firstJam',
    title: 'A traffic jam',
    text:
      'Cars are queueing. Give the town a second road out, upgrade busy streets to avenues, or open the ' +
      'data maps’ Traffic map to see where.',
    short: 'Cars are queueing. Give the town a second road out.',
    target: 'tool-road',
    pause: true,
    when: (g) => g.advice.some((a) => a.advisor === 'transport' && a.severity >= 2),
  },
  {
    // (The tip that says so, `mateWalk`, waits for the tutorial to end, and by then the friend had gone home.)
    id: 'firstMate',
    title: 'A friend is here',
    text:
      'A friend is playing in your city with you. Pick Walk in the toolbar and click a street: meet down there, ' +
      'race cars, or play hide and seek.',
    touch:
      'A friend is playing in your city with you. Tap the yellow Walk button: meet in the street, race cars, or ' +
      'play hide and seek.',
    short: 'Tap Walk and meet in the street: race, or play hide and seek.',
    target: 'tool-walk',
    aim: walkTarget,
    when: (g) => mateHere(g) && mayWalk(g) && walkable(g) && !g.settings.seenTips.includes('mateWalk'),
    done: (g) => !mateHere(g),
  },
  {
    // (Not a problem but a treat, and a lesson like these because the steps are kept by their numbers.)
    id: 'firstWalk',
    title: 'Go and say hello',
    text:
      'People live here now. Pick Walk in the toolbar and click a street: walk round your own town, hop in ' +
      'any car, and go in at any door.',
    touch:
      'People live here now. Tap the yellow Walk button: walk round your own town, hop in any car, and go in ' +
      'at any door.',
    short: 'People live here now. Tap Walk, and meet them in the street.',
    target: 'tool-walk',
    aim: walkTarget,
    when: (g) => pop(g) >= 40 && !g.settings.streetCard && mayWalk(g) && walkable(g),
    done: (g) => g.settings.streetCard,
  },
];

/**
 * A card's or tip's words for this screen: on a touch screen its own touch words where it has them,
 * else its words read for a finger (`touchWords`: "Pause (Escape) → Report a problem", "City history
 * (Y)", "Click it" read as "Pause → Report a problem", "City history", "Tap it").
 */
export function wordsFor(c: { text: string; touch?: string }, touch: boolean): string {
  if (!touch) return c.text;
  return c.touch ?? touchWords(c.text);
}

export { touchScreen };

/** What a card says and points at just now: its own words, or those it has for how things stand. */
export function cardWords(
  step: TutorialStep,
  g: Game,
): { text: string; touch?: string; short?: string; target?: string; news?: true } {
  const now = step.instead?.find((w) => w.when(g));
  const target = step.aim?.(g) ?? step.target;
  return now ? { target, ...now } : { ...step, target };
}

/** Every tutorial card's id (steps and first-problem lessons). */
export const TUTORIAL_IDS = [...TUTORIAL, ...TUTORIAL_EVENTS].map((s) => s.id);

/** Is this panel or data map one the tutorial watches for (it remembers having seen it)? */
export function tutorialSaw(
  panel: Game['panel'],
  overlay: string | null,
  screen: string | null = null,
): string[] {
  const out: string[] = [];
  if (panel) out.push(`panel:${panel}`);
  if (panel === 'budget' || panel === 'advisors') out.push(panel);
  if (overlay) out.push(`map:${overlay}`);
  if (overlay && SERVICE_MAPS.has(overlay)) out.push('coverage');
  if (screen) out.push(`screen:${screen}`);
  return out;
}

/** A tip shown once, the first time its situation comes up. */
export interface Tip {
  id: string;
  text: string;
  /** The words on a touch screen, where `text` speaks of a mouse or keys (see `TutorialStep.touch`). */
  touch?: string;
  when: (g: Game) => boolean;
  /**
   * A moment that won't wait (a raid coming, a live battle, a bomb in the air): its tip goes before any
   * general one still waiting its turn (phase 5 end: the Diplomacy tip came up as a bomb landed).
   */
  urgent?: true;
  /**
   * News and ideas, no trouble: it waits for empty hands, and for a while after the last tip has gone (the second hour,
   * played: at the tutorial's end six of them, each a second after the "Got it" before, beside "No more tips").
   */
  canWait?: true;
  /** The button or the row it is about, by test id: a ring round it, and an arrow (as a tutorial's card has). */
  target?: (g: Game) => string;
  /** It is about the card of what was tapped, and stands beside it (a phone's tips wait for that to go). */
  beside?: true;
  /** What it says has been done, or its moment is over: it goes by itself. */
  done?: (g: Game) => boolean;
  /** Its own button, in the place of "Got it": straight to what it is about. */
  go?: { label: string; run: (g: Game) => void };
}

/**
 * The city stands in a shared region (M32). A quick match's (M43) runs on one too, but its cities have
 * no neighbours, trade or war: what a region offers isn't there.
 */
const inSharedRegion = (g: Game): boolean => g.region?.state === 'in' && !g.match?.active;

/** The first winter: not to a player at war, nor where there are no seasons. */
const wintry = (g: Game): boolean =>
  g.world.stats.weather.seasons && g.world.stats.weather.season === 'winter' && !g.world.stats.war?.diplomacy;

export const TIPS: Tip[] = [
  {
    // (First of all that wait their turn: it is news, and the general ones have waited longer.)
    id: 'parkOpens',
    canWait: true,
    text:
      'A thousand people! The travelling fair has left you its old helter-skelter. Open a theme park for it ' +
      '(under Parks in the toolbar, $5,000), then ride it yourself.',
    touch:
      'A thousand people! The travelling fair has left you its old helter-skelter. Open a theme park for it ' +
      '(under Build, $5,000), then ride it yourself.',
    when: (g) => !!g.parkOpens?.now,
    done: (g) => g.tools.activeId === 'park',
    go: { label: 'Show me', run: takeToPark },
  },
  ...STEP_TIPS,
  {
    id: 'shared',
    canWait: true,
    text:
      'This city is shared: everyone builds on the same map and money. The room button by the city name ' +
      'shows who is here, the invite link and the chat; its Point button (or Shift+G over the map) shows ' +
      'the others a spot.',
    touch:
      'This city is shared: everyone builds on the same map and money. The room button by the city name ' +
      'shows who is here, the invite link and the chat; its Point button shows the others a spot.',
    // (Who joins has the card on how rooms work, which says the same.)
    when: (g) => !!g.net && g.net.session.state === 'playing' && g.net.session.isHost,
  },
  {
    // (Its own id: 'region' is the neighbours' tip below, and a tip seen hides the one sharing its id.)
    id: 'sharedRegion',
    text:
      'Your city is in a shared region: the other players’ cities now stand where neighbouring towns did. ' +
      'Open the Region panel (Shift+N) to trade with them, pay into Sunfield Commons, or visit their cities. ' +
      'If war is on, a military HQ (the toolbar’s Military button, from 2,000 residents) opens the war room.',
    when: inSharedRegion,
  },
  {
    id: 'sharedHost',
    canWait: true,
    text:
      'You are the host: from the room button you can lock the room, choose what each player may do ' +
      '(taxes, policies, bulldozing others’ work, big spending) and turn the chat off.',
    when: (g) => !!g.net?.session.isHost && g.net.session.players.length > 1,
  },
  {
    // War (M34): a city with rival neighbours, or in a region at war, once it may build an HQ.
    id: 'rivals',
    text:
      'Your city has rivals: the towns along the highway arm month by month (see their characters in the ' +
      'Region panel). The Military bar in the toolbar builds a military HQ first: it opens the war room ' +
      'and the other military buildings.',
    when: (g) =>
      !!g.world.stats.war &&
      (g.world.stats.unlockAll || g.world.stats.peak >= (CIVIC.get('militaryhq')?.unlockPopulation ?? 0)) &&
      !hasCivic(g, (d) => d === 'militaryhq'),
  },
  {
    id: 'warRoom',
    text:
      'Your military HQ opens the war room (Shift+M, or its button in the top bar): your forces, their ' +
      'upkeep and stores, readiness and research. Train units at a barracks, depot, airfield or naval ' +
      'yard: click one. They take staff from the workers nearest them, and power.',
    when: (g) => g.world.stats.war?.hq != null,
  },
  {
    id: 'raidComing',
    urgent: true,
    text:
      'A raid is on its way: the red countdown in the top bar says when it arrives. Your bunkers, guns and ' +
      'units fight on their own; residents near the targets go to the shelters. A radar gives earlier ' +
      'warning. When it comes, the battle bar follows the fighting.',
    when: (g) => g.world.stats.war?.incoming?.kind === 'raid' || !!g.world.stats.war?.battle,
  },
  {
    id: 'sendForce',
    text:
      'With units at home you can raid a rival: the war room’s Send tab picks the town, what to strike, ' +
      'the way there and the units; the Map tab shows the roads between the towns and forces on the move. ' +
      'Every raid is reported in the Reports tab, and you can watch it.',
    when: (g) => (g.world.stats.war?.units ?? 0) >= 3 && g.world.stats.war?.hq != null,
  },
  {
    // Diplomacy (M36): the first proposal, declaration or war.
    id: 'diplomacy',
    text:
      'Diplomacy is in the war room’s Diplomacy tab: proposals to answer (accept, counter or refuse), ' +
      'your wars and their scores, treaties in force, and each neighbour’s mood. A declared war opens after ' +
      'a warning; at a score of −60 a side gives up and the winner sets the terms. Break a pact and every ' +
      'neighbour hears of it.',
    when: (g) => {
      const d = g.world.stats.war?.diplomacy;
      return !!d && (d.wars.length > 0 || d.proposals.some((p) => p.from === 'them'));
    },
  },
  // Wars and treaties with friends (M39).
  {
    // A region at war where the host is the only one to turn it on, and nobody has yet.
    id: 'regionWarOff',
    text:
      'Your region is at peace. If you and your friends want to fight, you, as its host, can turn war on ' +
      'in the Region panel (Shift+N): every city then raises forces, and a war can be declared on a ' +
      'friend. The same switch turns it off again and ends every war in plain peace.',
    when: (g) =>
      inSharedRegion(g) &&
      !!g.region?.isHost &&
      !(g.region.view?.rules.war ?? false) &&
      (g.region.view?.cities.length ?? 0) > 1,
  },
  {
    id: 'friendsAtWar',
    text:
      'War is on in your region, and a friend’s city is in it. To go to war with them, open the war room ' +
      '(Shift+M), then the Diplomacy tab: your friends are listed under “Friends in the region”, each ' +
      'with a “Declare war…” button. They are told at once and the war opens two minutes later. A city with under ' +
      `${RAIDS.minPopulation.toLocaleString('en-US')} residents or less than a year old is protected as a ` +
      'newcomer: “Declare war…” stays greyed out, with the reason, until it has grown up (or for a day ' +
      'after it has raided you).',
    when: (g) => {
      const w = g.world.stats.war;
      const d = w?.diplomacy;
      return !!w && w.hq != null && !!d && d.friends.length > 0 && !d.wars.some((x) => x.friend);
    },
  },
  {
    id: 'friendWar',
    text:
      'You are at war with a friend’s city. It runs on the region’s time: the war opens two minutes after ' +
      'it is declared, then your forces can strike their city (the Send tab), and every battle between ' +
      'your cities moves the score. A side that falls to −60 gives up and the winner sets the terms.',
    when: (g) => !!g.world.stats.war?.diplomacy?.wars.some((w) => w.friend),
  },
  {
    // A battle between two players' cities whose players are both here: both give orders as it happens.
    id: 'liveBattle',
    urgent: true,
    text:
      'A live battle: the other player is here too, and you both command. Press O (or Command in the ' +
      'bar) for the battle map. Choose your units (click, drag a box round some, or All), then give an ' +
      'order: Focus (a building to strike if you attack, an attacker to hit if you defend), Guard a ' +
      'building, Hold position, Free to let them use their own judgement, or Withdraw. Each order is shown ' +
      'as “heard” when the region has passed it to both of you.',
    when: (g) => {
      const v = g.live?.view();
      return !!v && v.role !== 'watcher' && !v.over;
    },
  },
  {
    // The first battle with a friend is over, or the war is going badly: how to stop it.
    id: 'friendPeace',
    text:
      'Either of you can offer to end a war at any time: in the war room’s Diplomacy tab, press “Offer terms” next to ' +
      'it, add what you want (peace is there already; reparations or a pact if you like) and Send. Your ' +
      'friend answers when they are here, and the offer waits a day. If you are losing, ask for terms ' +
      'before the score reaches −60: then the winner sets them.',
    when: (g) =>
      !!g.world.stats.war?.diplomacy?.wars.some(
        (w) => w.friend && w.friend.state === 'open' && (w.battles > 0 || w.score <= -20),
      ),
  },
  {
    // Terms sent or received, or a pact in force: the sender above all needs to hear that they wait a day.
    id: 'friendTreaty',
    text:
      'A treaty with a friend waits for an answer for up to a day, even if the other player is away. Once ' +
      'signed, both cities apply it: reparations are paid at once, tribute every month on each city’s own ' +
      'clock, and pacts end by the region’s clock. Ending a pact early breaks your word and costs reputation.',
    when: (g) => {
      if (g.world.stats.war?.diplomacy?.pacts.some((p) => p.room !== null)) return true;
      const f = g.friends?.view();
      return !!f && (f.incoming.length > 0 || f.outgoing.length > 0);
    },
  },
  {
    id: 'friendVassal',
    text:
      'A city that falls in a total war becomes its conqueror’s vassal and pays a fifth of its taxes every ' +
      'month. A vassal goes to war only to rise against its overlord, and is free once it wins battles ' +
      'against it, or when the overlord agrees by treaty.',
    when: (g) => {
      const d = g.world.stats.war?.diplomacy;
      return !!d && (!!d.vassal?.friend || d.subjects.length > 0);
    },
  },
  // Weapon development and intelligence (M37).
  {
    id: 'research',
    text:
      'Your weapons lab researches in the war room’s Research tab: six branches of four tiers, each needing ' +
      'the one before. Queue up to four; a tier’s money is paid when the labs start it. Up to three labs ' +
      'work together, and a research park speeds them up.',
    when: (g) => hasCivic(g, (d) => d === 'militarylab'),
  },
  {
    id: 'trial',
    text:
      'A new unit is a prototype until it has been tried: a proving ground runs its trial (half its price, ' +
      'a few months). Boats need a naval yard for theirs. Once it passes, train it as any other.',
    when: (g) => (g.world.stats.war?.research?.prototypes.length ?? 0) > 0,
  },
  {
    id: 'spinoff',
    text:
      'Some research pays off at home too: spin-offs like better fire engines or prefab panels work for the ' +
      'whole city from the moment the research is done (see each tier’s chip).',
    when: (g) =>
      (g.world.stats.war?.research?.done ?? []).some((k) =>
        ['land1', 'air1', 'sea1', 'defence1', 'intel1', 'logistics1'].includes(k),
      ),
  },
  {
    id: 'intelligence',
    text:
      'Your spy agency sends agents from the war room’s Intelligence tab: to look round a rival, sabotage its ' +
      'power, its depot or (where a neighbour is racing) its atom bomb works, or steal its research. The odds ' +
      'are shown before they go; a caught spy is an incident that costs the city’s good name.',
    when: (g) => hasCivic(g, (d) => d === 'spyagency'),
  },
  {
    id: 'superweapon',
    text:
      'The fourth tier of each branch is a superweapon, worked on only while a research park is in service: ' +
      'a giant wind-up robot, a sky fortress, a clockwork whale, a dome shield, a blackout tower or an express ' +
      'gate. One of each, and they need time to wind up again after use.',
    when: (g) => {
      const r = g.world.stats.war?.research;
      return (
        !!r &&
        ['land3', 'air3', 'sea3', 'defence3', 'intel3', 'logistics3'].some((k) => r.done.includes(k as never))
      );
    },
  },
  {
    id: 'dome',
    text:
      'The dome shield charges for ten months, then rises over the city when a battle comes (or only for one ' +
      'that brings a superweapon: set its mode in its inspector) and soaks the blows until it pops.',
    when: (g) => !!g.world.stats.war?.supers?.dome,
  },
  {
    id: 'blackout',
    text:
      'Your city is blacked out: power plants falter, the radar is quiet and the maps are out until it ends. ' +
      'A charged dome shield holds four hours on its reserve.',
    when: (g) => !!g.world.stats.war?.supers?.blackout,
  },
  {
    id: 'incident',
    text:
      'A spy was caught: an incident. Your own caught abroad costs reputation and the neighbour’s goodwill; ' +
      'one of theirs caught here lets you declare war on them without losing face for a while.',
    when: (g) => (g.world.stats.war?.intel?.results ?? []).some((r) => /caught/.test(r.text)),
  },
  // Investments and the war economy (M38).
  {
    id: 'trade',
    text:
      'Money to spare? The war room’s Trade tab buys stakes in a neighbour’s industry, paying a dividend ' +
      'every month (frozen while you fight it). Allies borrow from you, buy munitions from your stores and ' +
      'units outright, and an ally fighting at your side can be paid to fight harder.',
    when: (g) => {
      const e = g.world.stats.war?.economy;
      return (
        !!e &&
        !!g.world.stats.war?.hq &&
        (g.world.stats.treasury > 250_000 || e.neighbours.some((n) => n.allied))
      );
    },
  },
  {
    id: 'weariness',
    text:
      'A long war wears your people down: war weariness costs approval, and past half, homes grow less ' +
      'happily. Losing a war or being raided tires them faster. Peace lets it fade, and a war ended well ' +
      'brings a few months of good cheer (the Diplomacy tab shows it).',
    when: (g) => (g.world.stats.war?.economy?.weariness.value ?? 0) >= 0.25,
  },
  {
    id: 'sanctioned',
    text:
      'A neighbour sanctions the city: no trade with it, and your stake there is frozen until it lifts them. ' +
      'Broken pacts, a war on its ally or a poor reputation bring sanctions; the Trade tab says why.',
    when: (g) => (g.world.stats.war?.economy?.neighbours ?? []).some((n) => n.sanctionedBy !== null),
  },
  // The atom bomb (M40).
  {
    // Someone other than the city has begun enriching fuel: a friend's report, or a computer neighbour racing.
    id: 'atomRace',
    text:
      'Someone has begun enriching fuel for an atom bomb. It takes years and a fortune, and every step is ' +
      'public: the war room’s Bomb tab shows how far each city has got. Your spies can slow a race (the ' +
      'Intelligence tab’s atom bomb works), and a charged dome shield stops one bomb.',
    when: (g) => {
      const war = g.world.stats.war;
      return (
        !!war?.atom &&
        (war.atom.rivals.some((r) => r.stage >= 2) ||
          g.world.stats.region.neighbours.some((n) => (n.player?.atom?.stage ?? 0) >= 2))
      );
    },
  },
  {
    id: 'atomReady',
    text:
      'Your atom bomb is ready in the silo. Holding it is a deterrent: neighbours think twice before they ' +
      'declare a total war on a city that has it. Using it is another matter, and the Bomb tab says what ' +
      'it costs before you ever press the button.',
    when: (g) => !!g.world.stats.war?.atom?.have,
  },
  {
    id: 'atomLaunch',
    text:
      'A launch is being prepared. The bomb leaves by itself when the bar is full, and until then you can ' +
      'call it off from the Bomb tab with half the money back. Once it has left there is no way back: your ' +
      'word counts for nothing, every neighbour turns on the city and a nuclear winter falls on every city.',
    when: (g) => !!g.world.stats.war?.atom?.launch,
  },
  {
    id: 'atomInbound',
    urgent: true,
    text:
      'An atom bomb is on its way. A charged dome shield stops it whole (if it is switched off, raise it ' +
      'from the card), and the shelters take in the people nearby. Pausing only holds the missile where it ' +
      'is. The Bomb tab in the war room has the rest.',
    when: (g) => g.world.stats.war?.incoming?.kind === 'bomb',
  },
  {
    id: 'atomFallout',
    text:
      'Fallout lies on the ground. Switch on the Fallout map to see it: red ground is closed to building ' +
      'for years, and people near it fall ill and leave. The Bomb tab hires clean-up crews, which halve the ' +
      'dose within 128 metres.',
    when: (g) => !!g.world.stats.war?.atom?.fallout,
  },
  {
    id: 'atomWinter',
    text:
      'A nuclear winter has begun: ash dims the sky for about six game years. Solar plants give less, ' +
      'heating costs more and even summer rain falls as snow. The badge by the date shows how far it has ' +
      'got; keep ploughs, power and heating ready.',
    when: (g) => g.world.stats.weather.winter > 0,
  },
  {
    id: 'noPower',
    text: 'Some buildings have no power (the lightning icon). Build a power plant beside a connected road.',
    when: (g) => g.world.stats.utilities.power.unserved > 3,
  },
  {
    id: 'noWater',
    text:
      'Some buildings have no water (the drop icon). Place a water pump, or one more, beside a connected ' +
      'road.',
    when: (g) => g.world.stats.utilities.water.unserved > 3 && g.world.stats.utilities.power.unserved === 0,
  },
  {
    id: 'noSewage',
    text:
      'Some buildings have nowhere for their sewage to go. Place septic tanks beside a connected road, away ' +
      'from homes and pumps; a sewage outflow or a treatment plant takes far more, later on.',
    when: (g) => {
      const u = g.world.stats.utilities;
      return u.sewage.unserved > 3 && u.water.unserved === 0 && u.power.unserved === 0;
    },
  },
  {
    // Before the lights go out, once: the advisors say it every time.
    id: 'nearLimit',
    text:
      'The town is outgrowing its power, water or sewage: one of them is nearly used up. The advisors say which. ' +
      'Build more of it before you zone more, or buildings go without.',
    when: (g) => {
      const { population, utilities: u } = g.world.stats;
      return (
        population >= 300 &&
        [u.power, u.water, u.sewage].some(
          (x) => x.supply > 0 && x.unserved === 0 && x.demand >= x.supply * 0.9,
        )
      );
    },
    go: { label: 'Show me', run: (g) => openAdvisor(g, 'utilities') },
  },
  {
    // A town that makes good money and has little of it yet: nobody waiting for a landfill had heard of the bank.
    id: 'loan',
    canWait: true,
    text:
      'Waiting for money to build what the town needs? The Budget panel’s Loans tab lends you some now, and you pay ' +
      'it back a little every month.',
    when: (g) => {
      const { population, treasury, netMonthly, loans, scenario } = g.world.stats;
      return (
        population >= 500 &&
        treasury < 9_000 &&
        netMonthly >= 1_500 &&
        !loans &&
        !scenario &&
        !g.match?.active &&
        !g.world.options?.sandbox &&
        !['landfill', 'police', 'primary'].every((def) => hasCivic(g, (d) => d === def))
      );
    },
    go: { label: 'Show me', run: openLoans },
  },
  {
    id: 'money',
    text:
      'The city spends more than it earns. Open the budget (M) to raise taxes a little, fund services ' +
      'less, or take a loan while the city grows.',
    when: (g) => g.world.stats.netMonthly < 0 && g.world.stats.population > 100,
  },
  {
    id: 'jobs',
    text: 'Many residents are out of work. Zone commercial or industrial land, and connect it by road.',
    when: (g) => g.world.stats.unemployed > 60 && g.world.stats.unemployed > g.world.stats.workers * 0.15,
  },
  {
    id: 'abandoned',
    text: 'A building was abandoned. Click it: the inspector says why (no power, no jobs, crime, pollution…).',
    touch: 'A building was abandoned. Tap it: the inspector says why (no power, no jobs, crime, pollution…).',
    when: (g) => g.world.stats.abandoned > 0,
  },
  {
    id: 'services',
    text:
      'The town is big enough to need a fire station, police and a clinic. Their data maps show which ' +
      'streets they reach.',
    when: (g) => g.world.stats.population > 400 && !hasCivic(g, (d) => d === 'firestation'),
  },
  {
    id: 'traffic',
    canWait: true,
    text:
      'Commutes are getting long. The traffic map (layers button) shows the busiest roads: add a parallel ' +
      'street, upgrade to an avenue, or start a bus line.',
    // avgCommute is in seconds (P15).
    when: (g) => g.world.stats.avgCommute > LONG_COMMUTE && g.world.stats.population > 500,
  },
  {
    id: 'junctions',
    canWait: true,
    text:
      'A junction is jammed at the rush hour (the traffic map shows junctions as discs). A roundabout ' +
      'passes far more traffic: pick Roundabout in the road tool, or click one of its roads. One-way ' +
      'streets (O while drawing) carry a quarter more.',
    touch:
      'A junction is jammed at the rush hour (the traffic map shows junctions as discs). A roundabout ' +
      'passes far more traffic: pick Roundabout in the road tool, or tap one of its roads. One-way ' +
      'streets carry a quarter more.',
    when: (g) => g.world.stats.population > 1_000 && g.world.worstJunctionVC() > 1.1,
  },
  {
    id: 'cityHighway',
    canWait: true,
    text:
      'City highways unlocked: four fast lanes with no junctions or zoning. They pass over the roads they ' +
      'cross and join them by one-way ramps; start one from the regional highway to take through traffic ' +
      'round the town.',
    when: (g) => isOpen(g.world, ROAD_TYPES.motorway.unlockPopulation) && g.world.stats.population > 0,
  },
  {
    id: 'rail',
    canWait: true,
    text:
      'Trams and trains unlocked. Lay tram track along busy streets (Roads → Tram track) and add a tram ' +
      'depot and tram stops; or build a railway (Roads → Railway) with two stations. The regional railway ' +
      'comes in at the west edge: link a rail freight terminal to it and industry ships by train.',
    when: (g) => isOpen(g.world, TRAM.unlockPopulation) && g.world.stats.population > 0,
  },
  // (City Life's lands: what each is known for comes before the general advice.)
  {
    // The desert, once there are pumps, or nobody has any water yet.
    id: 'desertWater',
    canWait: true,
    text:
      'There is little water under a desert, and less after a dry spell. A river pump on the ' +
      'river’s bank gives as much as several ground pumps, and minds no drought. Watch the forecast ' +
      'too: a storm over the mesas sends a flood down the dry riverbeds.',
    when: (g) =>
      g.world.stats.weather.climate === 'arid' &&
      g.world.stats.population > 60 &&
      !hasCivic(g, (d) => d === 'riverpump'),
  },
  {
    // On the islands, once there is a town to spread out from.
    id: 'nextIsland',
    canWait: true,
    text:
      'The next island is yours to settle. A bridge carries everything to it. A ferry carries people and vans: ' +
      'run a road down to each shore, and a pier (Transit) goes on at its end. Homes and shops grow over there ' +
      'while the boats have room, on power, water and services of the island’s own.',
    when: (g) =>
      onLand(g, 'islands') &&
      reached(g, LAND_TERMS.islands.ferrypier!.unlockPopulation!) &&
      !hasCivic(g, (d) => !!CIVIC.get(d)?.ferry) &&
      !g.challengeDef,
  },
  {
    // The desert's own trade, as soon as it opens there.
    id: 'desertOil',
    canWait: true,
    text:
      'There is oil under this desert, and the town is big enough to pump it. The data maps’ Ore and oil shows ' +
      'where: take an oil well (Trade, research and ports) to the darkest blue, by a road and away from pumps ' +
      'and homes. It says what it would pay, every month for years.',
    when: (g) =>
      onLand(g, 'desert') &&
      reached(g, LAND_TERMS.desert.oilwell!.unlockPopulation!) &&
      !hasCivic(g, (d) => !!CIVIC.get(d)?.resource) &&
      !g.challengeDef,
  },
  {
    id: 'region',
    canWait: true,
    text:
      'Your city has neighbours along the highway. Their people commute in to jobs you can’t fill, yours ' +
      'take jobs there, and they’ll buy or sell power, water and garbage processing: see the Region panel ' +
      '(Shift+N, top bar).',
    touch:
      'Your city has neighbours along the highway. Their people commute in to jobs you can’t fill, yours ' +
      'take jobs there, and they’ll buy or sell power, water and garbage processing: see the Region panel ' +
      '(top bar).',
    when: (g) => g.world.stats.population >= 1_500 && g.world.stats.region.neighbours.length > 0,
  },
  {
    id: 'terrain',
    text:
      'The terrain tools reshape the ground: raise, lower, level (to the height where the drag starts) or ' +
      'smooth. Level a hillside before building a street on it and far more of its lots can be built on. ' +
      'Roads and buildings hold the ground they stand on, and the earth moved is paid for.',
    when: (g) => g.tools.activeId === 'terrain',
  },
  {
    id: 'airport',
    canWait: true,
    text:
      'An airport brings visitors by the planeload and business for the shops, but its planes are loud along ' +
      'the runway’s line: check the noise map before you zone homes there.',
    when: (g) => hasCivic(g, (def) => def === 'airport'),
  },
  {
    id: 'snow',
    canWait: true,
    text:
      'Snow slows every car on the roads it lies on until it melts. A public works depot (in the Garbage ' +
      'and snow bar) sends ploughs out to clear the busiest roads first. Hover the date for the weather.',
    touch:
      'Snow slows every car on the roads it lies on until it melts. A public works depot (in the Garbage ' +
      'and snow bar) sends ploughs out to clear the busiest roads first. Press and hold the date for the ' +
      'weather.',
    when: (g) => g.world.stats.weather.roadsSnowy > 0.2 && !hasCivic(g, (def) => def === 'works'),
  },
  {
    id: 'winter',
    canWait: true,
    text:
      'Winter is coming: heating pushes up power demand, most of all in homes. The advisors say how much ' +
      'power midwinter will need; the date in the top bar shows the season and the temperature.',
    when: (g) =>
      g.world.stats.weather.seasons &&
      g.world.stats.weather.season === 'autumn' &&
      // (The islands stay warm.)
      g.world.stats.weather.climate !== 'tropical' &&
      g.world.stats.population > 300,
  },
  {
    id: 'heat',
    canWait: true,
    text:
      'A heatwave: homes and shops use more power for cooling and more water, and a long dry spell ' +
      'lowers what groundwater pumps can give.',
    // (In the mountains it is seldom hot enough for that.)
    when: (g) =>
      g.world.stats.weather.kind === 'heat' &&
      g.world.stats.weather.mean > WEATHER.coolAbove &&
      g.world.stats.population > 300,
  },
  {
    id: 'districts',
    canWait: true,
    text:
      'Parts of a city want different things. The district tool (I) paints named districts, and in the ' +
      'Districts panel each gets its own policies and figures: a heavy-traffic ban round the homes, a ' +
      'heritage district for the old centre.',
    when: (g) =>
      (g.world.stats.unlockAll ? Infinity : g.world.stats.peak) >= 5_000 && g.world.districts.size === 0,
  },
  {
    id: 'raillink',
    canWait: true,
    text:
      'This city has no link to the regional railway: its west edge was built up before rail arrived. ' +
      'Place a Regional rail link (Transit) on the west edge, at least 160 m from the highway, and lay ' +
      'railway from its end: freight trains and the neighbours’ commuters come in along it.',
    when: (g) =>
      g.world.stats.railLinkOffered && isOpen(g.world, TRAM.unlockPopulation) && g.world.stats.population > 0,
  },
  {
    id: 'railway',
    text:
      'Railways climb no more than 3.5% and curve no tighter than 100 m, so they need room. Draw one ' +
      'across the middle of a street, avenue or dirt road for a level crossing; over boulevards and ' +
      'highways it goes on a bridge. Stations face the track.',
    when: (g) => g.tools.activeId === 'road' && g.tools.road.type === 'rail',
  },
  {
    id: 'earthworks',
    text:
      'Roads are laid into hills: the ground is cut and filled so they climb no steeper than their type ' +
      'allows (streets 16%, boulevards 8%). The ghost turns amber near the limit and red where it is ' +
      'too steep; a longer, winding route is cheaper to grade.',
    when: (g) => g.tools.road.sawEarthworks,
  },
  {
    id: 'trackpad',
    text:
      `Trackpad: swipe with two fingers to pan, pinch to zoom, and hold ${isMac ? 'Option' : 'Alt'} while ` +
      'swiping to turn and tilt. Press ? for every shortcut.',
    when: (g) => g.renderer.controller.detected === 'trackpad',
  },
  {
    id: 'milestone',
    canWait: true,
    text: 'New buildings, policies and a bigger loan unlocked. The city panel (P) shows them and what comes next.',
    when: (g) => g.world.stats.milestone >= 1,
  },
  {
    id: 'history',
    canWait: true,
    text:
      'Two years in: the city history (Y) charts population, money, jobs, pollution, crime and commutes ' +
      'month by month, with milestones and disasters marked.',
    when: (g) => g.world.stats.tick >= 24 * 1440 && g.world.stats.population > 0,
  },
  {
    id: 'photo',
    canWait: true,
    text:
      'A town worth a picture: photo mode (K, or the camera button) hides the interface, brings the camera ' +
      'down to the street and saves a PNG, with its own light, lens and colours.',
    when: (g) => g.world.stats.milestone >= 2,
  },
  {
    id: 'projects',
    canWait: true,
    text:
      'Big projects unlocked (the crane button): a stadium, a solar tower and a convention centre. Each is ' +
      'built in stages over months, paid for as each stage starts, and gives the city a lasting perk.',
    when: (g) => g.world.stats.peak >= 20_000 && !g.world.options.sandbox,
  },
  // City Life.
  {
    // A street's worth of people, and nobody followed yet.
    id: 'people',
    canWait: true,
    text:
      'Everybody here has a name. Click a home, a car or somebody in the street to meet them, and press ' +
      'Follow: they keep a diary, and you are in it.',
    touch:
      'Everybody here has a name. Tap a home, a car or somebody in the street to meet them, and press ' +
      'Follow: they keep a diary, and you are in it.',
    when: (g) =>
      lifeReady('people') && !g.readOnly && g.world.stats.population >= 150 && !g.life.people.followed.length,
  },
  {
    // An issue is out and hasn't been opened (whoever has read one needs no telling).
    id: 'paper',
    canWait: true,
    text:
      'Your town has a newspaper. It comes out at the end of every month, and prints only what really ' +
      'happened, biscuits aside. The newspaper button in the top bar opens it; Share makes a picture of the page.',
    when: (g) => lifeReady('paper') && g.life.paper.unread,
  },
  {
    // Big enough to hold a festival, somewhere to hold it, and none chosen.
    id: 'festivals',
    canWait: true,
    text:
      'The town is big enough to celebrate. The City panel’s Festivals tab (P) has the year: choose one, ' +
      'small or big, and the park to hold it in. It comes round every year after that, and the neighbours ' +
      'come too.',
    when: (g) =>
      lifeReady('festivals') &&
      reached(g, Math.min(...FESTIVALS.map((f) => f.shows.small.unlockPopulation))) &&
      hasCivic(g, (d, cat) => cat === 'parks' && !CIVIC.get(d)?.leisure) &&
      !g.world.stats.festivals?.next &&
      // (The notice in the month before one says it too: once is enough.)
      (g.tip?.id === 'festivals' || !festivalsTold(g.city.id)),
  },
  {
    id: 'team',
    canWait: true,
    text:
      'Your stadium has a team. It plays six times a year, for the league and then for a cup, and the ' +
      'results are in the City panel’s Festivals tab (P). Back the team there and it plays better, and ' +
      'shares its gate money.',
    when: (g) =>
      lifeReady('festivals') &&
      !g.challengeDef &&
      [...g.world.civics.values()].some((c) => c.def === 'stadium' && c.stage === undefined),
  },
  {
    // One pier, and no line yet.
    id: 'ferry',
    canWait: true,
    text:
      'A ferry needs somewhere to go: build a second pier on the same water, and the boats start by ' +
      'themselves. They carry people and vans, so homes and shops grow on an island with no bridge. Give it ' +
      'power, water and a fire station of its own: those don’t come by boat, and nor do lorries.',
    when: (g) => hasCivic(g, (d) => !!CIVIC.get(d)?.ferry),
  },
  {
    id: 'beach',
    canWait: true,
    text:
      `Your beach is open. It fills up on dry days over ${BEACH.warm}°C, and people like to live near it. ` +
      'Keep sewage outflows, factories and landfills away from the sand: dirty water shuts it.',
    when: (g) => !!g.world.beach,
  },
  {
    // The timelapse (M45): once a city has a year or two behind it, where its video is made.
    id: 'timelapse',
    canWait: true,
    text:
      'Your city has been recording a timelapse as it grows. City history (Y) → Make timelapse turns it ' +
      'into a short video, with its name, the date and its milestones on it, to keep or send to friends.',
    when: (g) => {
      const t = g.timelapse.info();
      return g.mode === 'play' && !g.readOnly && !!t && Math.min(t.frames.wide, t.frames.orbit) >= 24;
    },
  },
  {
    // Paints: once there is a town to see one on.
    id: 'paints',
    canWait: true,
    text:
      'Your town can wear its own colours. City (P) → Paint has sets of them, from Seaside to Neon ' +
      'Night: try one on, and keep it if you like it. It’s free, and a district can have its own.',
    touch:
      'Your town can wear its own colours. City → Paint has sets of them, from Seaside to Neon ' +
      'Night: try one on, and keep it if you like it. It’s free, and a district can have its own.',
    when: (g) =>
      g.mode === 'play' &&
      !g.readOnly &&
      !g.challengeDef &&
      !g.world.paint &&
      g.world.stats.population >= 800,
  },
  {
    // Dressing up: a while after the colours, which it stands beside.
    id: 'dressUp',
    canWait: true,
    text:
      'Your town can dress up: lights in winter, pumpkins in October, bunting for a summer fête. City (P) → ' +
      'Paint → Dressing up. Choose By the season, and it changes by itself all year.',
    touch:
      'Your town can dress up: lights in winter, pumpkins in October, bunting for a summer fête. City → ' +
      'Paint → Dressing up. Choose By the season, and it changes by itself all year.',
    when: (g) =>
      g.mode === 'play' &&
      !g.readOnly &&
      !g.challengeDef &&
      !g.world.dress &&
      // (Or in a town's first winter, when there are lights to be had.)
      (g.world.stats.population >= 2000 || (g.world.stats.population >= 200 && wintry(g))),
    go: dressItUp,
  },
  {
    // The weekly challenge (M44): what the score is and where it goes, once the city is under way.
    id: 'challenge',
    text:
      'This is this week’s challenge: the same map, goals and twist for everyone. Your score grows with ' +
      'the goals (G shows it so far); when they’re met or time’s up, post it to the board. Try as often ' +
      'as you like: your best counts, and anyone can watch your run.',
    when: (g) => g.mode === 'play' && !g.readOnly && !!g.challengeDef && !g.scenarioBrief,
  },
  {
    // A challenge's board (M44): once a score is posted, the friends board.
    id: 'challengeFriends',
    canWait: true,
    text:
      'Want a board just for you and your friends? On the challenge screen, Friends → Make a group gives ' +
      'a code to share; scores you post from then on show on that group’s board too.',
    when: (g) => g.mode === 'play' && !!g.challengeDef && g.challengePost.reply?.ok === true,
  },
  {
    // Hearing about problems (M41): once a player has been at it a while, where to say something's wrong.
    id: 'reportProblem',
    canWait: true,
    text:
      'Something not working as it should? Pause (Escape) → Report a problem sends a short note, and a ' +
      'picture of the game if you like, to Citybloom’s maker. Crash reports go by themselves (never your ' +
      'name, cities or chat) unless you switch them off in Settings → Game.',
    when: (g) => g.mode === 'play' && !g.readOnly && !g.net && g.world.stats.tick > 2 * 24 * 60,
  },
];

/**
 * The tip to show (P15): one at a time, chosen only when nothing hides it, and dropped if it is
 * still waiting behind a panel when its moment passes, so it never contradicts the numbers. A tip
 * on screen stays until the player dismisses it. An urgent tip goes before the general ones. `soon`: the last one has
 * only just gone, and those that can wait do (`TIP_REST`).
 */
export function pickTip(
  g: Game,
  current: Tip | null,
  hidden: boolean,
  seen: ReadonlySet<string>,
  soon = false,
): Tip | null {
  if (current) return (hidden && !current.when(g)) || current.done?.(g) ? null : current;
  // (Nor on top of a friend's first card, on how rooms work.)
  if (hidden || g.roomIntro) return null;
  // (Nor over what has just been paid for, while it comes up.)
  if (g.justPaid) return null;
  // (Beside the town's present, with two buttons of its own, a tip's two more were a phone's whole screen: once that is
  // answered.)
  if (g.home?.offered) return TIPS.find((t) => t.urgent && !seen.has(t.id) && t.when(g)) ?? null;
  const later = soon || (g.tools?.activeId ?? 'select') !== 'select';
  const due = (t: Tip) => !(t.canWait && later) && !seen.has(t.id) && t.when(g);
  return TIPS.find((t) => t.urgent && due(t)) ?? TIPS.find(due) ?? null;
}
