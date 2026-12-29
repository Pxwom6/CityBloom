/** Original line icons (24×24 viewBox, stroke = currentColor). */
import type { JSX } from 'preact';

type P = JSX.SVGAttributes<SVGSVGElement>;
/** Icons are decorative: buttons carry their own text or aria-label. */
const base = {
  'aria-hidden': 'true',
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': 2,
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
} as const;

export const IconPause = (p: P) => (
  <svg {...base} {...p}>
    <path d="M8 5v14M16 5v14" />
  </svg>
);
export const IconSpeed1 = (p: P) => (
  <svg {...base} {...p}>
    <path d="M9 6l7 6-7 6z" fill="currentColor" />
  </svg>
);
export const IconSpeed2 = (p: P) => (
  <svg {...base} {...p}>
    <path d="M5 6l6 6-6 6zM13 6l6 6-6 6z" fill="currentColor" />
  </svg>
);
export const IconSpeed3 = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 7l5 5-5 5zM10 7l5 5-5 5zM17 7l5 5-5 5z" fill="currentColor" stroke-width="1.5" />
  </svg>
);

export const IconPointer = (p: P) => (
  <svg {...base} {...p}>
    <path d="M5 3l14 8-6 1.5L10 19z" />
  </svg>
);
export const IconRoad = (p: P) => (
  <svg {...base} {...p}>
    <path d="M6 21L9 3M18 21L15 3M12 5v2M12 11v2M12 17v2" />
  </svg>
);
export const IconZone = (p: P) => (
  <svg {...base} {...p}>
    <rect x="3" y="3" width="8" height="8" rx="1" />
    <rect x="13" y="3" width="8" height="8" rx="1" />
    <rect x="3" y="13" width="8" height="8" rx="1" />
    <rect x="13" y="13" width="8" height="8" rx="1" />
  </svg>
);
export const IconHouse = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6" />
  </svg>
);
/** A door that stands open: go in. */
export const IconDoor = (p: P) => (
  <svg {...base} {...p}>
    <path d="M5 21V4.500A1.500 1.500 0 0 1 6.500 3h11A1.500 1.500 0 0 1 19 4.500V21M3 21h18M5 4l8 3v14.500M10 14v.500" />
  </svg>
);
export const IconSpade = (p: P) => (
  <svg {...base} {...p}>
    <path d="M9 3h6M12 3v10M7.500 13h9v3.500a4.500 4.500 0 0 1-9 0z" />
  </svg>
);
export const IconShop = (p: P) => (
  <svg {...base} {...p}>
    <path d="M4 9h16l-1.5-5h-13zM4 9c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3M5 12v8h14v-8M10 20v-5h4v5" />
  </svg>
);
export const IconFactory = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 20V10l5 3V10l5 3V10l5 3V4h3v16zM7 17h2M12 17h2M17 17h2" />
  </svg>
);
export const IconEraser = (p: P) => (
  <svg {...base} {...p}>
    <path d="M16 3l5 5-11 11H5l-3-3zM9 20h12M11 8l5 5" />
  </svg>
);
export const IconBulldozer = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 17h11M4 17a2 2 0 104 0M10 17a2 2 0 104 0M5 13V8h6l2 5M3 13h11M16 9l5 2v8h-4" />
  </svg>
);
export const IconStraight = (p: P) => (
  <svg {...base} {...p}>
    <path d="M4 20L20 4" />
    <circle cx="4" cy="20" r="1.5" fill="currentColor" />
    <circle cx="20" cy="4" r="1.5" fill="currentColor" />
  </svg>
);
export const IconCurve = (p: P) => (
  <svg {...base} {...p}>
    <path d="M4 20C4 10 10 4 20 4" />
    <circle cx="4" cy="20" r="1.5" fill="currentColor" />
    <circle cx="20" cy="4" r="1.5" fill="currentColor" />
  </svg>
);
export const IconFreeform = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 18c3-6 5 2 8-4s4-8 7-6 2 7 3 7" />
  </svg>
);
export const IconGrid = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
  </svg>
);
export const IconUndo = (p: P) => (
  <svg {...base} {...p}>
    <path d="M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3" />
  </svg>
);
export const IconRedo = (p: P) => (
  <svg {...base} {...p}>
    <path d="M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3" />
  </svg>
);
export const IconMove = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3" />
  </svg>
);
export const IconLock = (p: P) => (
  <svg {...base} {...p}>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 018 0v4" />
  </svg>
);
export const IconBolt = (p: P) => (
  <svg {...base} {...p}>
    <path d="M13 2L4 14h7l-1 8 9-12h-7z" />
  </svg>
);
export const IconDrop = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11z" />
  </svg>
);
export const IconTrash = (p: P) => (
  <svg {...base} {...p}>
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
  </svg>
);
export const IconLayers = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5M3 17l9 5 9-5" />
  </svg>
);
export const IconFlame = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 3c1 4 5 6 5 11a5 5 0 01-10 0c0-3 2-4 2-7 1.5 1 2.5 2.5 3 4 .5-3 0-5.5 0-8z" />
  </svg>
);
export const IconShield = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z" />
    <path d="M9.5 12l2 2 3.5-4" />
  </svg>
);
export const IconHealth = (p: P) => (
  <svg {...base} {...p}>
    <rect x="4" y="4" width="16" height="16" rx="4" />
    <path d="M12 8v8M8 12h8" />
  </svg>
);
export const IconBook = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 6l9-3 9 3-9 3z" />
    <path d="M7 8v5c0 1.5 2.5 3 5 3s5-1.5 5-3V8M21 6v6" />
  </svg>
);
export const IconTree = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 3l6 8h-3l4 6H5l4-6H6z" />
    <path d="M12 17v4" />
  </svg>
);
export const IconUpgrade = (p: P) => (
  <svg {...base} {...p}>
    <path d="M5 20V9M19 20V9M12 4l-4 4h8z" />
    <path d="M12 8v12" stroke-dasharray="2 2" />
  </svg>
);
export const IconBus = (p: P) => (
  <svg {...base} {...p}>
    <rect x="4" y="4" width="16" height="13" rx="2" />
    <path d="M4 11h16M8 20v-3M16 20v-3" />
    <circle cx="8" cy="14" r="0.6" fill="currentColor" />
    <circle cx="16" cy="14" r="0.6" fill="currentColor" />
  </svg>
);
export const IconMoney = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="12" r="8" />
    <path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.9 2.5 2-1 2-2.5 2c-1.2 0-2.2-.6-2.6-1.5M12 6.5v11" />
  </svg>
);
/** The advisors, where there is no room for the word: a bright idea. */
export const IconAdvisor = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 3a6 6 0 00-3.8 10.6c.8.7 1.1 1.4 1.1 2.4h5.4c0-1 .3-1.7 1.1-2.4A6 6 0 0012 3zM9.5 19h5M10.5 21.5h3" />
  </svg>
);
export const IconBell = (p: P) => (
  <svg {...base} {...p}>
    <path d="M6 16V11a6 6 0 0112 0v5l2 2H4zM10 20a2 2 0 004 0" />
  </svg>
);
export const IconChat = (p: P) => (
  <svg {...base} {...p}>
    <path d="M4 5h16v11H9l-5 4z" />
  </svg>
);
export const IconAlert = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 3l10 18H2zM12 10v5M12 18v.5" />
  </svg>
);
export const IconQuake = (p: P) => (
  <svg {...base} {...p}>
    <path d="M2 12h4l2-5 3 10 3-8 2 5 2-2h4" />
  </svg>
);
export const IconTornado = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 5h18M5 9h13M8 13h9M10 17h5M12 21h2" />
  </svg>
);
export const IconWaves = (p: P) => (
  <svg {...base} {...p}>
    <path d="M2 8c3-3 5 3 8 0s5 3 8 0 3-1 4 0M2 13c3-3 5 3 8 0s5 3 8 0 3-1 4 0M2 18c3-3 5 3 8 0s5 3 8 0 3-1 4 0" />
  </svg>
);
export const IconMeteor = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="15" cy="15" r="5" />
    <path d="M11 11L3 3M13 9L7 3M9 13L3 7" />
  </svg>
);
export const IconSaucer = (p: P) => (
  <svg {...base} {...p}>
    <path d="M7.5 9.5a4.5 4.5 0 019 0M2.5 12c0-1.6 4.3-2.7 9.5-2.7s9.5 1.1 9.5 2.7-4.3 2.7-9.5 2.7S2.5 13.6 2.5 12zM8 17l-2 4M12 17.5V21M16 17l2 4" />
  </svg>
);
export const IconDuck = (p: P) => (
  <svg {...base} {...p}>
    <path d="M13.5 10.5a4 4 0 10-6.8-2.6L3 9.3l3.6 1.6c.3 1-.8 1.7-1.5 2.6C3.400 15.700 5 20 10 20h4c4.500 0 7-3 7-8.500-2 1.500-4.800 1.200-7.500-1z" />
    <path d="M10.500 6.800v.1" />
  </svg>
);
export const IconLandmark = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 2l3 5v14H9V7zM9 12h6M5 21h14" />
  </svg>
);
export const IconCrate = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 8l9-4 9 4v9l-9 4-9-4zM3 8l9 4 9-4M12 12v9" />
  </svg>
);
export const IconTrophy = (p: P) => (
  <svg {...base} {...p}>
    <path d="M7 4h10v5a5 5 0 01-10 0zM7 6H4a3 3 0 003 4M17 6h3a3 3 0 01-3 4M12 14v4M8 21h8M9 18h6" />
  </svg>
);
/** A tower crane: big projects. */
export const IconCrane = (p: P) => (
  <svg {...base} {...p}>
    <path d="M6 21V4M6 4h14M6 4 3 7M6 8l4-4M16 4v5M14 9h4v3h-4zM3 21h8" />
  </svg>
);
/** A camera: photo mode. */
/** Somebody walking: down into the street. */
export const IconWalk = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="13" cy="4" r="2" />
    <path d="M12.5 8.5 11 14l3 3 1 5M11 14l-1.500 4L7 22M12.500 8.500 16 11l3 .5M12.500 8.500 9 10l-1.500 3.500" />
  </svg>
);
/** A steering wheel: take the wheel of a car. */
export const IconWheel = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="2.4" />
    <path d="M3.4 10.5 9.7 11.5M20.6 10.5l-6.300 1M12 14.400V21" />
  </svg>
);
export const IconCamera = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 8h4l2-3h6l2 3h4v11H3z" />
    <circle cx="12" cy="13" r="3.5" />
  </svg>
);
/** A line climbing over a timeline with a marker: the city history. */
export const IconHistory = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 3v18h18M6 16l4-5 3 3 6-7M17 7h2v2" />
  </svg>
);
export const IconCity = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 21V10l5-3v14M8 21V4l7 3v14M15 21v-9l6 2v7M2 21h20" />
  </svg>
);
export const IconOneWay = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 12h14M13 7l5 5-5 5" />
    <path d="M3 5h8M3 19h8" stroke-width="1.5" />
  </svg>
);
export const IconRoundabout = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="12" r="5" />
    <path d="M12 2v5M12 17v5M2 12h5M17 12h5" />
  </svg>
);
export const IconDrawOneWay = (p: P) => (
  <svg {...base} {...p}>
    <path d="M4 19c3-7 8-11 15-13" />
    <path d="M14 4.5l5 1.5-2 4.8" />
  </svg>
);
/** Tram track (M20): a tram under its wire. */
export const IconTram = (p: P) => (
  <svg {...base} {...p}>
    <path d="M5 3h14M12 3v3" />
    <rect x="6" y="6" width="12" height="11" rx="2" />
    <path d="M6 12h12M9 20l-1 1.5M15 20l1 1.5" />
    <circle cx="9" cy="15" r="0.6" fill="currentColor" />
    <circle cx="15" cy="15" r="0.6" fill="currentColor" />
  </svg>
);
/** Trains and stations (M20). */
export const IconTrain = (p: P) => (
  <svg {...base} {...p}>
    <rect x="6" y="3" width="12" height="14" rx="3" />
    <path d="M6 10h12M8 21l2-3M16 21l-2-3" />
    <circle cx="9.5" cy="13.5" r="0.6" fill="currentColor" />
    <circle cx="14.5" cy="13.5" r="0.6" fill="currentColor" />
  </svg>
);
/** Districts (M21): a map with a dashed boundary round part of it. */
export const IconDistrict = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" />
    <path d="M8 9.5h5.5v5H8z" stroke-dasharray="2 1.6" />
  </svg>
);

// Weather (M22).
export const IconSun = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);
const cloud = 'M7 17h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.5A3.3 3.3 0 0 0 7 17z';
export const IconCloud = (p: P) => (
  <svg {...base} {...p}>
    <path d={cloud} />
  </svg>
);
export const IconRain = (p: P) => (
  <svg {...base} {...p}>
    <path d="M7 14h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.5A3.3 3.3 0 0 0 7 14z" />
    <path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3" />
  </svg>
);
export const IconStorm = (p: P) => (
  <svg {...base} {...p}>
    <path d="M7 14h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.5A3.3 3.3 0 0 0 7 14z" />
    <path d="M12.5 13l-2 4h3l-2 4" />
  </svg>
);
export const IconSnow = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" />
    <path d="M10 4.5l2 1.5 2-1.5M10 19.5l2-1.5 2 1.5" />
  </svg>
);
export const IconFog = (p: P) => (
  <svg {...base} {...p}>
    <path d="M4 9h16M3 13h14M6 17h14M5 5h10" />
  </svg>
);
export const IconHeat = (p: P) => (
  <svg {...base} {...p}>
    <path d="M10 13.5V5a2 2 0 0 1 4 0v8.5a4 4 0 1 1-4 0z" />
    <path d="M12 9v6M19 5v2M21 9h-2" />
  </svg>
);
/** The region (M23): towns either side of a road. */
export const IconRegion = (p: P) => (
  <svg {...base} {...p}>
    <path d="M2 20h20M12 3v17M3 20v-6l3-2 3 2v6M15 20v-8l3-2 3 2v8" />
  </svg>
);
export const IconPlane = (p: P) => (
  <svg {...base} {...p}>
    <path d="M2 14l8-2 5-8h2l-2 8 5 1 2-2h1l-1 4 1 4h-1l-2-2-5 1 2 8h-2l-5-8-8-2z" />
  </svg>
);
export const IconShip = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 16l2 4h14l2-4H3zM6 16V9h12v7M9 9V5h6v4M2 21c2 1 4 1 6 0 2 1 4 1 6 0 2 1 4 1 6 0" />
  </svg>
);

/** Terraforming (M24): a hill with a spade's edge cut into it. */
export const IconTerrain = (p: P) => (
  <svg {...base} {...p}>
    <path d="M2 19l6-8 4 4 3-3 7 7z" />
    <path d="M15 4v5M13 6l2-2 2 2" />
  </svg>
);
export const IconRaise = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 19c3-5 6-7 9-7s6 2 9 7" />
    <path d="M12 3v6M9 6l3-3 3 3" />
  </svg>
);
export const IconLower = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 13c3 4 6 6 9 6s6-2 9-6" />
    <path d="M12 3v7M9 7l3 3 3-3" />
  </svg>
);
export const IconLevel = (p: P) => (
  <svg {...base} {...p}>
    <rect x="3" y="7" width="18" height="7" rx="2" />
    <circle cx="12" cy="10.5" r="1.4" />
    <path d="M3 19h18" />
  </svg>
);
export const IconSmooth = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 15l3-4 2 3 3-5 2 4 2-2 3 3 3-2" stroke-width="1.5" opacity="0.5" />
    <path d="M3 18c4-3 7-4 9-4s5 1 9 4" />
  </svg>
);

/** Map editor brushes (M24). */
export const IconWater = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
    <path d="M3 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
  </svg>
);
export const IconSea = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 8c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
    <path d="M3 13c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
    <path d="M3 18c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
  </svg>
);
export const IconLand = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 17c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0" opacity="0.5" />
    <path d="M5 13l4-5 3 3 3-2 4 4z" />
  </svg>
);
export const IconForest = (p: P) => (
  <svg {...base} {...p}>
    <path d="M8 3l-4 7h3l-3 5h8l-3-5h3z" />
    <path d="M8 15v5" />
    <path d="M17 7l-3 6h6z" />
    <path d="M17 13v7" />
  </svg>
);
export const IconClearForest = (p: P) => (
  <svg {...base} {...p}>
    <path d="M8 4l-4 8h8z" opacity="0.5" />
    <path d="M8 12v6" opacity="0.5" />
    <path d="M13 20l7-7M15 11l3-3 3 3-3 3" />
  </svg>
);
export const IconOre = (p: P) => (
  <svg {...base} {...p}>
    <path d="M4 16l4-7 5 2 4-4 3 6-5 5H7z" />
    <path d="M10 13l2 2M15 12l1 2" />
  </svg>
);
export const IconOil = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 3c3 4 6 8 6 11a6 6 0 01-12 0c0-3 3-7 6-11z" />
  </svg>
);
export const IconHighwayEntry = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 5v14M3 12h14M13 8l4 4-4 4" />
    <path d="M20 9v6" stroke-dasharray="1.5 2.5" />
  </svg>
);
export const IconRailEntry = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 5v14M3 10h15M3 14h15" />
    <path d="M7 8v8M11 8v8M15 8v8" />
  </svg>
);

/** Military (M34): a toy fort's tower with battlements (no insignia). */
export const IconMilitary = (p: P) => (
  <svg {...base} {...p}>
    <path d="M5 21V9h2V6h2v3h2V6h2v3h2V6h2v3h2v12" />
    <path d="M10 21v-4a2 2 0 0 1 4 0v4M4 21h16" />
  </svg>
);
/** The war room (M34): a campaign map with an arrow across it. */
export const IconWarRoom = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" />
    <path d="M7 14c2-3 5-4 9-4M14 8l2 2-2 2" />
  </svg>
);
/** Three dots: more tools (M49, the phone's bottom bar). */
export const IconMore = (p: P) => (
  <svg {...base} {...p}>
    <path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.2" />
  </svg>
);
/** A building with a plus: the phone's Build sheet (M49). */
export const IconBuild = (p: P) => (
  <svg {...base} {...p}>
    <path d="M4 21V9l6-4 6 4v4M4 21h9M8 21v-5h4v5M18 15v6M15 18h6" />
  </svg>
);
/** An arrow into a tray: install the game as an app (the main menu's quiet row). */
export const IconInstall = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
  </svg>
);
/** A chevron pointing back: the main menu's sub-menus. */
export const IconBack = (p: P) => (
  <svg {...base} {...p}>
    <path d="M15 5l-7 7 7 7" />
  </svg>
);

/** The menu refresh (docs/plans/menu-refresh.md). */
export const IconTick = (p: P) => (
  <svg {...base} {...p}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);
export const IconDice = (p: P) => (
  <svg {...base} {...p}>
    <rect x="4" y="4" width="16" height="16" rx="4" />
    <path d="M9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01" stroke-width="2.6" />
  </svg>
);
export const IconMountain = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 19l6-11 4 7 2.5-4L21 19z" />
    <path d="M7.4 11l1.6 1.4 1.7-1.3" />
  </svg>
);
export const IconInfinity = (p: P) => (
  <svg {...base} {...p}>
    <path d="M7 9a3 3 0 100 6c3 0 7-6 10-6a3 3 0 110 6c-3 0-7-6-10-6z" />
  </svg>
);
export const IconVote = (p: P) => (
  <svg {...base} {...p}>
    <path d="M4 13h16v7H4zM8 13l1-8h7l1 8" />
    <path d="M10.5 9l1.3 1.3L14.4 8" />
  </svg>
);
export const IconSwords = (p: P) => (
  <svg {...base} {...p}>
    <path d="M4 4l11 11M20 4L9 15M5 15l4 4M19 15l-4 4M4.5 19.5L7 17M19.5 19.5L17 17" />
  </svg>
);
export const IconCompass = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M15.5 8.5l-2 5-5 2 2-5z" />
  </svg>
);
export const IconFolder = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 7a2 2 0 012-2h4l2 2.5h8a2 2 0 012 2V17a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
  </svg>
);
export const IconLeaf = (p: P) => (
  <svg {...base} {...p}>
    <path d="M5 19c0-9 5-14 15-14 0 10-5 15-13 13M5 21c1-5 4-8 9-10" />
  </svg>
);

/** City Life (docs/plans/city-life.md): two neighbours, the paper, a peeling sticker, a rocket and bunting. */
export const IconPeople = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20c0-4 2.8-6.5 6.5-6.5s6.5 2.5 6.5 6.5" />
    <path d="M15.5 4.9a3.5 3.5 0 010 6.2M18 14.2c2.2.9 3.5 3 3.5 5.8" />
  </svg>
);
export const IconPaper = (p: P) => (
  <svg {...base} {...p}>
    <path d="M4 5h13v13a2 2 0 002 2H6a2 2 0 01-2-2zM17 9h3v9a2 2 0 01-2 2" />
    <path d="M7 8.5h7M7 12h3v4H7zM12.5 12H14M12.5 16H14" />
  </svg>
);
export const IconSticker = (p: P) => (
  <svg {...base} {...p}>
    <path d="M20 12.5A8 8 0 1111.5 4L20 12.5zM11.5 4c-.6 4.8 3.7 9.1 8.5 8.5" />
    <path d="M8.5 13.5c.6 1.5 1.8 2.3 3.4 2.4" />
  </svg>
);
export const IconFestival = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 21v-8M12 10V7M9.8 11L7.6 8.8M14.2 11l2.2-2.2M9 13.6l-3 .5M15 13.6l3 .5" />
    <path d="M3 3c3 2.4 6 3.2 9 3.2S18 5.4 21 3" />
  </svg>
);
export const IconFerry = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 13h18l-2.5 5h-13zM6 13V9h9l3 4M9 9V5.5h3V9" />
    <path d="M2 21.2c1.7 0 1.7-1 3.3-1s1.7 1 3.4 1 1.6-1 3.3-1 1.6 1 3.3 1 1.7-1 3.4-1 1.6 1 3.3 1" />
  </svg>
);
export const IconBeach = (p: P) => (
  <svg {...base} {...p}>
    <path d="M4 12.5A8 8 0 0118 7.2zM11 9.8L15.5 20M3 20h18" />
    <path d="M8.6 10.8C8.2 8 9 5.8 10.4 4.6" />
  </svg>
);
export const IconFair = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="10" r="7" />
    <path d="M12 3v14M5 10h14M7 5l10 10M17 5L7 15M8 21l4-8 4 8M5 21h14" />
  </svg>
);
export const IconLantern = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 2v3M8 5h8l2 4v7l-2 3H8l-2-3V9zM6 9h12M10 19v3h4v-3M12 11.500c1.500 1.600 1.500 3.500 0 4.500-1.500-1-1.500-2.900 0-4.500z" />
  </svg>
);
export const IconPaw = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 12.2c-3 0-5.4 2.7-5.4 5 0 1.7 1.3 2.6 2.7 2.6 1 0 1.7-.5 2.7-.5s1.7.5 2.7.5c1.4 0 2.7-.9 2.7-2.6 0-2.3-2.400-5-5.4-5z" />
    <ellipse cx="5" cy="11.2" rx="1.5" ry="2" />
    <ellipse cx="9.3" cy="6.7" rx="1.6" ry="2.2" />
    <ellipse cx="14.7" cy="6.7" rx="1.6" ry="2.2" />
    <ellipse cx="19" cy="11.2" rx="1.5" ry="2" />
  </svg>
);
export const IconMarina = (p: P) => (
  <svg {...base} {...p}>
    <path d="M11 3v13M11 4l7 10h-7M9 7l-4 7h4M3 17h18l-2.5 4h-13z" />
  </svg>
);
export const IconFish = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 12c3-4.5 9-6 13-1.5L21 7v10l-5-3.5C12 18 6 16.5 3 12zM8 11.5h.01" />
  </svg>
);
export const IconIsland = (p: P) => (
  <svg {...base} {...p}>
    <path d="M4 18c1.5-3 4.5-4 8-4s6.5 1 8 4M12 14c0-3 .4-5 1.5-7" />
    <path d="M13.5 7c-2-2.2-4.6-2.2-6.5-.4 2.4-.5 4.4-.2 6.5.4zM13.5 7c1.6-2 4-2.4 6-1-2.3 0-4 .2-6 1z" />
    <path d="M2 21h20" />
  </svg>
);
export const IconCactus = (p: P) => (
  <svg {...base} {...p}>
    <path d="M10 20V6a2 2 0 014 0v14M10 14H8a2.5 2.5 0 01-2.5-2.5V10M14 12h2a2.5 2.5 0 002.5-2.5V8M4 20h16" />
  </svg>
);
export const IconFlag = (p: P) => (
  <svg {...base} {...p}>
    <path d="M5 21V4c4-2 7 2 14 0v9c-7 2-10-2-14 0" />
  </svg>
);
