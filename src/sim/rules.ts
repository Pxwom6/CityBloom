/**
 * Who may do what in a shared city (M31). The host sets each player's permissions; the room turns
 * away what it can tell from the command alone, and the sim checks the rest (whose work it is, what
 * it costs) the same way on every machine. The host may do everything; single player has no rules.
 */
import type { Command } from './commands';
import { CIVIC } from '../data/civic';
import { downPayment } from '../data/diplomacy';
import { ROAD_TYPES, type RoadTypeId } from '../data/roads';
import { formatInt } from './dmath';

export type Permission =
  'bulldoze' | 'money' | 'policies' | 'projects' | 'spend' | 'speed' | 'war' | 'treaties' | 'defence';

/**
 * The roles of a city at war (M39): who may wage war, who may make treaties and who may spend on
 * defence. Rules set before they existed name none of them, and read as allowing all three.
 */
export const ROLES: readonly Permission[] = ['war', 'treaties', 'defence'];

export const PERMISSIONS: readonly { id: Permission; label: string; blurb: string }[] = [
  {
    id: 'bulldoze',
    label: 'Bulldoze others’ work',
    blurb: 'take down, move or cut back what someone else laid, and set off disasters',
  },
  {
    id: 'money',
    label: 'Taxes, budget and loans',
    blurb: 'tax rates, department funding, loans, deals with the neighbours',
  },
  {
    id: 'policies',
    label: 'Policies',
    blurb: 'policies, paints, decorations, festivals, elections, the city’s name and weather',
  },
  { id: 'projects', label: 'Big projects', blurb: 'start a stadium, an expo and the like' },
  { id: 'spend', label: 'Spend above the limit', blurb: 'anything costing more than the limit at once' },
  { id: 'speed', label: 'Pause and speed', blurb: 'pause the city or change its speed' },
  { id: 'war', label: 'Wage war', blurb: 'declare war, send and recall forces, spies and superweapons' },
  {
    id: 'treaties',
    label: 'Treaties',
    blurb: 'propose and answer treaties, end pacts, neutrality, sanctions',
  },
  {
    id: 'defence',
    label: 'Defence spending',
    blurb: 'military buildings, training units, research and trials, defence funding',
  },
];

export interface SharedRules {
  /** Each player's permissions (the host's are ignored: they may do everything). */
  perms: Record<number, Permission[]>;
  host: number;
  /** The most a player without `spend` may spend on one action (null: no limit). */
  spendLimit: number | null;
  /**
   * Set once the host has set anyone's permissions on a page that knows the roles of war (M39):
   * from then on every list is read as it stands. Before, a list naming no role allows them all.
   */
  roles?: true;
  /** The host has turned players' own buildings off for the room (M46): absent, they're on. */
  customBuildings?: false;
}

/** What the room says when the host has turned custom buildings off (M46). */
export const NO_CUSTOM = 'The host has turned custom buildings off in this room';

/** New players' permissions: friends trust each other until the host says otherwise (DECISIONS). */
export const DEFAULT_PERMS: readonly Permission[] = [
  'bulldoze',
  'money',
  'policies',
  'projects',
  'spend',
  'speed',
  'war',
  'treaties',
  'defence',
];

const NEED: Partial<Record<Command['type'], Permission>> = {
  // (The mayor's house: everybody may go in and ring the bell; what is bought for it is a project.)
  homeDo: 'projects',
  homePut: 'projects',
  homeSell: 'projects',
  trainUnit: 'defence',
  cancelTraining: 'defence',
  disbandUnit: 'defence',
  setTax: 'money',
  setFunding: 'money',
  takeLoan: 'money',
  repayLoan: 'money',
  // (Signed for nothing and paid month by month, so the spending limit never sees a deal.)
  setDeal: 'money',
  issueBond: 'money',
  sendForce: 'war',
  helpSend: 'war',
  recallForce: 'war',
  // Diplomacy (M36), with the roles M39 brought: waging war is `war`, treaties and pacts `treaties`, building
  // up the forces `defence` (a list set before the roles existed reads as allowing all three, see `permsOf`).
  declareWar: 'war',
  setNeutral: 'treaties',
  queueResearch: 'defence',
  unqueueResearch: 'defence',
  startTrial: 'defence',
  stopTrial: 'defence',
  useBlackout: 'war',
  spyMission: 'war',
  setDome: 'defence',
  propose: 'treaties',
  answerProposal: 'treaties',
  withdrawProposal: 'treaties',
  endPact: 'treaties',
  buyBack: 'money',
  repayBond: 'money',
  // The war economy (M38): investing and lending are the city's money.
  buyStake: 'money',
  sellStake: 'money',
  lendAlly: 'money',
  fundAlly: 'money',
  // Arms trade (M38): selling munitions and units is the city's money; sanctions are diplomacy.
  setArmsDeal: 'money',
  sellUnit: 'money',
  setSanction: 'treaties',
  // An offer from a neighbour (M38) is a loan, an investment or an arms deal: the city's money.
  answerOffer: 'money',
  // The atom bomb (M40): building it is defence spending, launching it waging war (and, in a shared
  // city, the host's alone: `roomRefusal`).
  buildBomb: 'defence',
  cancelBomb: 'defence',
  launchBomb: 'war',
  cancelLaunch: 'war',
  // Clearing fallout (M40) is defence spending: relief crews are the army's.
  cleanFallout: 'defence',
  setPolicy: 'policies',
  setDistrictPolicy: 'policies',
  promise: 'policies',
  // Festivals (City Life) are the mayor's standing choice, as a policy is. (A beach is painted by anyone,
  // like a road or a park; what it costs still counts against the host's spending limit.)
  setFestival: 'policies',
  setClub: 'policies',
  // (Bread for a giant duck is anybody's to put out, against the host's spending limit; the whole town's lights are not.)
  lightsOut: 'policies',
  // The colours of the city or of a district (free) go with a district's other rules.
  setPaint: 'policies',
  // The theme park's price, and whether it is open: the city's money. (Its rides are built by anyone, as a road is.)
  setPark: 'money',
  setDress: 'policies',
  // A district takes its policies and its colours with it (undo takes back one a guest has just made).
  removeDistrict: 'policies',
  // What the whole city goes by.
  renameCity: 'policies',
  setElections: 'policies',
  setDisasters: 'policies',
  setWeather: 'policies',
  // A meteor does what a bulldozer does.
  disaster: 'bulldoze',
};

const WORDS: Record<Permission, string> = {
  bulldoze: 'bulldoze what others built',
  money: 'change taxes, the budget or loans',
  policies: 'change policies',
  projects: 'start big projects',
  spend: `spend that much at once`,
  speed: 'pause or change the speed',
  war: 'wage war',
  treaties: 'make or answer treaties',
  defence: 'spend on defence',
};

/** What a command is called where its permission's own words don't say it (City Life). */
const OWN_WORDS: Partial<Record<Command['type'], string>> = {
  setFestival: 'choose the festivals',
  setClub: 'back the team',
  lightsOut: 'put the town’s lights out',
  setPaint: 'paint the city',
  setPark: 'set the park’s prices',
  setDress: 'dress up the city',
  setDeal: 'make deals with the neighbours',
  removeDistrict: 'dissolve a district',
  renameCity: 'rename the city',
  setElections: 'turn elections on or off',
  setDisasters: 'turn disasters on or off',
  setWeather: 'change the seasons or the weather',
  disaster: 'set off disasters',
  // What others built (`takes`).
  moveBuilding: 'move what others built',
  removeRoundabout: 'take up what others built',
  setTram: 'take up what others built',
  setOneWay: 'change which way others’ roads run',
  upgradeRoad: 'cut back a road others built',
  zooPen: 'change the animals others chose',
  removeRide: 'take down what others built',
  moveRide: 'move what others built',
  setCoaster: 'change a coaster others built',
};

/**
 * A player's permissions as they stand: the defaults if the host never set them, and the roles of
 * war added to a list set before the roles existed (it names none of them).
 */
export function permsOf(rules: SharedRules, player: number): readonly Permission[] {
  const list = rules.perms[player];
  if (!list) return DEFAULT_PERMS;
  if (!rules.roles && !list.some((p) => ROLES.includes(p))) return [...list, ...ROLES];
  return list;
}

/**
 * The host sets a player's permissions (the room does this). A host on a page that knows the roles of
 * war sets lists in full, so lists set before the roles existed first get the roles they were read
 * as allowing: nobody loses one unasked.
 */
export function setPerms(rules: SharedRules, player: number, perms: Permission[]): void {
  if (!rules.roles) {
    for (const k of Object.keys(rules.perms)) rules.perms[Number(k)] = [...permsOf(rules, Number(k))];
    rules.roles = true;
  }
  rules.perms[player] = perms;
}

export function may(rules: SharedRules | null, player: number, p: Permission): boolean {
  if (!rules || !player || player === rules.host) return true;
  return permsOf(rules, player).includes(p);
}

/** What a command needs beyond `NEED`: defence funding is defence, and so is a military building. */
function needOf(cmd: Command): Permission | undefined {
  if (cmd.type === 'setFunding' && cmd.dept === 'defence') return 'defence';
  if (cmd.type === 'placeBuilding' && CIVIC.get(cmd.def)?.category === 'military') return 'defence';
  return NEED[cmd.type];
}

/** What the room says to a guest who tries to launch the bomb (the war room's launch card says it before the hold). */
export const HOST_ONLY_LAUNCH = 'Only the host can launch the atom bomb';

/** Whether anybody walks about in the city (`setWalk`): the host's, whatever their friends may do. */
export const HOST_ONLY_WALK = 'Only the host can switch “Step inside” for this city';

/** Why the room should turn this command away before ordering it, or null. */
export function roomRefusal(rules: SharedRules | null, player: number, cmd: Command): string | null {
  // A launch of the atom bomb (M40) cannot be undone and changes every player's city for years: the
  // host's alone, whatever roles the host has given.
  const guest = !!rules && !!player && player !== rules.host;
  if (cmd.type === 'launchBomb' && guest) return HOST_ONLY_LAUNCH;
  if (cmd.type === 'setWalk' && guest) return HOST_ONLY_WALK;
  // Players' own buildings (M46), when the host has turned them off: nothing new may wear one.
  if (
    rules?.customBuildings === false &&
    ((cmd.type === 'setLook' && cmd.look) || (cmd.type === 'placeBuilding' && cmd.look))
  )
    return NO_CUSTOM;
  const need = needOf(cmd);
  if (need && !may(rules, player, need))
    return `The host hasn't let you ${OWN_WORDS[cmd.type] ?? WORDS[need]}`;
  // Sand doesn't remember who laid it (City Life): who may not bulldoze the others' work leaves it all, and
  // takes their own up with undo.
  if (cmd.type === 'paintBeach' && !cmd.on && !may(rules, player, 'bulldoze'))
    return `The host hasn't let you take up the beach. Undo takes back your own`;
  // (Nor does a park's grass, or its paths.)
  if ((cmd.type === 'paintPark' || cmd.type === 'paintPath') && !cmd.on && !may(rules, player, 'bulldoze'))
    return `The host hasn't let you take up the park. Undo takes back your own`;
  const def = cmd.type === 'placeBuilding' ? CIVIC.get(cmd.def) : undefined;
  const big = cmd.type === 'digOn' || cmd.type === 'highStreet';
  if ((def?.project || def?.dig || def?.home || big) && !may(rules, player, 'projects'))
    return `The host hasn't let you ${WORDS.projects}`;
  return null;
}

/** What the sim knows of a command and the room doesn't. */
export interface Stakes {
  /** Who is on record as having built this road, roundabout, building or stop. */
  builder: (id: number) => number | undefined;
  /** What goes with it: all there is in the theme park, with its gate. Only itself where nothing is said. */
  within?: (id: number) => readonly number[];
  /** The road as it stands. */
  road: (seg: number) => RoadTypeId | undefined;
  /** Would this brush stroke change where a district's own policies or colours hold? */
  movesRules: () => boolean;
  cost: number;
}

/**
 * What somebody built that a command takes away, moves or cuts back: its id, or null. (Homes, shops and works are
 * nobody's: they grew by themselves. Widening a road, or laying track on it, is building.)
 */
function takes(cmd: Command, road: Stakes['road']): number | null {
  switch (cmd.type) {
    case 'bulldoze':
      return cmd.target.kind === 'building' ? null : cmd.target.id;
    case 'moveBuilding':
      return cmd.id;
    case 'removeRoundabout':
      return cmd.node;
    case 'setOneWay':
      return cmd.seg;
    case 'setTram':
      return cmd.on ? null : cmd.seg;
    // Another animal in an enclosure takes away the one that was there.
    case 'zooPen':
      return cmd.animal ? cmd.civic : null;
    // A ride moved is gone from where it was, and a coaster bent another way is another coaster.
    case 'removeRide':
    case 'moveRide':
    case 'setCoaster':
      return cmd.id;
    case 'upgradeRoad': {
      const was = road(cmd.seg);
      return was && ROAD_TYPES[cmd.road].costPerMetre < ROAD_TYPES[was].costPerMetre ? cmd.seg : null;
    }
    default:
      return null;
  }
}

/**
 * Why the sim turns this command away: the room's checks, plus whose work it would take, whether it
 * moves a district's own rules, and what it costs.
 */
export function simRefusal(
  rules: SharedRules | null,
  player: number,
  cmd: Command,
  stakes: Stakes,
): string | null {
  if (!rules || !player) return null;
  const r = roomRefusal(rules, player, cmd);
  if (r) return r;
  if (!may(rules, player, 'bulldoze')) {
    // What nobody is on record as having built was there when the room opened: the host's.
    const taken = takes(cmd, stakes.road);
    const all = taken === null ? [] : (stakes.within?.(taken) ?? [taken]);
    if (all.some((id) => stakes.builder(id) !== player))
      return `The host hasn't let you ${OWN_WORDS[cmd.type] ?? WORDS.bulldoze}`;
  }
  if (cmd.type === 'paintDistrict' && !may(rules, player, 'policies') && stakes.movesRules())
    return `The host hasn't let you change where a district’s own rules hold`;
  // (What a proposal offers to pay is paid when the other side says yes, and nobody is asked again then.)
  const cost = cmd.type === 'propose' ? Math.max(stakes.cost, downPayment(cmd.terms)) : stakes.cost;
  if (rules.spendLimit !== null && cost > rules.spendLimit && !may(rules, player, 'spend'))
    return `Spending over $${formatInt(rules.spendLimit)} at once needs the host's say-so`;
  return null;
}
