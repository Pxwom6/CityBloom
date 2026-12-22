import type { JSX } from 'preact';
import type { GoalMeasure } from '../../data/scenarios';
import {
  IconBolt,
  IconBuild,
  IconCloud,
  IconCrane,
  IconDistrict,
  IconFactory,
  IconHouse,
  IconLeaf,
  IconMoney,
  IconMountain,
  IconRoad,
  IconRoundabout,
  IconShield,
  IconShip,
  IconShop,
  IconSnow,
  IconSwords,
  IconTrain,
  IconVote,
  IconWaves,
} from '../icons';
import type { ScenarioKind } from './scenarioCards';

/** The scenario and lesson screens' own pictures (the menu refresh), in the interface's line style. */

type P = JSX.SVGAttributes<SVGSVGElement>;
type Icon = (p: P) => JSX.Element;
const base = {
  'aria-hidden': 'true',
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': 2,
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
} as const;

/** A fat toy star; its colours are the stylesheet's. */
export const IconStar = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 2.9l2.75 5.75 6.3.83-4.62 4.37 1.17 6.25L12 17.05 6.4 20.1l1.17-6.25L2.95 9.48l6.3-.83z" />
  </svg>
);
export const IconClock = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </svg>
);
/** Not allowed. */
export const IconBan = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M6.2 6.2l11.6 11.6" />
  </svg>
);
export const IconBulb = (p: P) => (
  <svg {...base} {...p}>
    <path d="M9 17c0-2-3-3.5-3-7.5a6 6 0 0112 0c0 4-3 5.5-3 7.5zM9.5 20.5h5" />
  </svg>
);
const IconPeople: Icon = (p) => (
  <svg {...base} {...p}>
    <circle cx="9" cy="8" r="3.3" />
    <path d="M3 19.5c0-3.6 2.5-5.7 6-5.7s6 2.1 6 5.7M16 5a3 3 0 010 6M17.5 14.2c2.2.6 3.5 2.4 3.5 5.3" />
  </svg>
);
const IconSmile: Icon = (p) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M8.3 14c.9 1.4 2.2 2.1 3.7 2.1s2.8-.7 3.7-2.1" />
    <path d="M9 9.5h.01M15 9.5h.01" stroke-width="2.8" />
  </svg>
);
const IconCar: Icon = (p) => (
  <svg {...base} {...p}>
    <path d="M3 16.5v-4l2-1 2-4.5h9l3 4.5 2 1v4zM6.5 11.5h11" />
    <circle cx="7.5" cy="17" r="1.8" />
    <circle cx="16.5" cy="17" r="1.8" />
  </svg>
);
const IconLorry: Icon = (p) => (
  <svg {...base} {...p}>
    <path d="M2.5 6h11v10.5h-11zM13.5 10h4l3.5 3.5v3h-7.5" />
    <circle cx="7" cy="17.5" r="1.8" />
    <circle cx="17" cy="17.5" r="1.8" />
  </svg>
);
const IconWork: Icon = (p) => (
  <svg {...base} {...p}>
    <rect x="3" y="8" width="18" height="11.5" rx="2" />
    <path d="M9 8V5h6v3M3 13h18" />
  </svg>
);
const IconCase: Icon = (p) => (
  <svg {...base} {...p}>
    <rect x="6" y="7" width="12" height="13" rx="2.5" />
    <path d="M9.5 7V3.5h5V7M10 11v5M14 11v5" />
  </svg>
);
const IconFree: Icon = (p) => (
  <svg {...base} {...p}>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 017.7-1.5" />
  </svg>
);
const IconBall: Icon = (p) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8l3.8 2.8-1.5 4.4H9.7l-1.5-4.4zM12 8V3.5M15.8 10.8l4.5-1.3M14.3 15.2l2.7 3.9M9.7 15.2L7 19.1M8.2 10.8L3.7 9.5" />
  </svg>
);
/** A parasol on the sand. */
const IconBeach: Icon = (p) => (
  <svg {...base} {...p}>
    <path d="M4 12a8.5 8.5 0 0116.3-2.3zM12.2 11l2.3 8.5M3 20.5h18" />
  </svg>
);
const IconJam: Icon = (p) => (
  <svg {...base} {...p}>
    <rect x="7.5" y="2.5" width="9" height="19" rx="3.5" />
    <path d="M12 7h.01M12 12h.01M12 17h.01" stroke-width="3.2" />
  </svg>
);

/** What a goal counts. */
const GOAL_ICON: Record<GoalMeasure, Icon> = {
  population: IconPeople,
  approval: IconSmile,
  jobs: IconWork,
  unemployment: IconWork,
  treasury: IconMoney,
  income: IconMoney,
  spending: IconMoney,
  net: IconMoney,
  loans: IconMoney,
  pollution: IconCloud,
  crime: IconShield,
  traffic: IconCar,
  visitors: IconCase,
  abandoned: IconHouse,
  project: IconCrane,
  election: IconVote,
  trucks: IconLorry,
  riders: IconTrain,
  districtTraffic: IconLorry,
  powered: IconBolt,
  shipped: IconShip,
  standing: IconFactory,
  waves: IconShield,
  warWon: IconSwords,
  districtsLost: IconDistrict,
  liberated: IconFree,
};
export const goalIcon = (m: GoalMeasure): Icon => GOAL_ICON[m] ?? IconBuild;

/** Each shelf's picture, and each scenario's own badge. */
export const KIND_ICON: Record<ScenarioKind, Icon> = {
  build: IconBuild,
  money: IconMoney,
  traffic: IconRoad,
  rescue: IconBolt,
  war: IconSwords,
};
const BADGE: Record<string, Icon> = {
  cleanslate: IconLeaf,
  terraces: IconMountain,
  resort: IconBeach,
  brink: IconMoney,
  vote: IconVote,
  stadium: IconBall,
  gridlock: IconJam,
  crossroads: IconRoundabout,
  railhead: IconTrain,
  market: IconShop,
  winter: IconSnow,
  harbour: IconShip,
  smokestack: IconFactory,
  flood: IconWaves,
  holdline: IconShield,
  cleanwar: IconSwords,
  liberation: IconFree,
};
export const scenarioBadge = (id: string): Icon | undefined => BADGE[id];
