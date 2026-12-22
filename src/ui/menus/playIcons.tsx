/** Icons of the multiplayer screens (as `../icons.tsx`: 24×24, drawn here, decorative). */
import type { JSX } from 'preact';

type P = JSX.SVGAttributes<SVGSVGElement>;
const base = {
  'aria-hidden': 'true',
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': 2,
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
} as const;

/** Two people: playing with friends. */
export const IconFriends = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="9" cy="8.5" r="3.5" />
    <path d="M2.5 20c0-4 2.8-6.5 6.5-6.5s6.5 2.5 6.5 6.5M15.5 5.3a3.5 3.5 0 010 6.4M18 14.2c2.2.9 3.5 3 3.5 5.8" />
  </svg>
);
/** A ticket torn off at one end: a code to join with. */
export const IconTicket = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 7h18v3.2a2 2 0 000 3.6V17H3v-3.2a2 2 0 000-3.6zM14.5 7.5v1.2M14.5 11.4v1.2M14.5 15.3v1.2" />
  </svg>
);
export const IconPencil = (p: P) => (
  <svg {...base} {...p}>
    <path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19zM13.5 7l3.5 3.5" />
  </svg>
);
/** A stopwatch: a match against the clock. */
export const IconStopwatch = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="13.5" r="7.5" />
    <path d="M12 13.5V9.5M9.5 3h5M18.5 6.5l1.5 1.5" />
  </svg>
);
/** A laptop: this computer. */
export const IconComputer = (p: P) => (
  <svg {...base} {...p}>
    <path d="M5 5h14v10H5zM2.5 19h19" />
  </svg>
);
export const IconLink = (p: P) => (
  <svg {...base} {...p}>
    <path d="M10 14a4 4 0 005.7 0l3.1-3.1a4 4 0 00-5.7-5.7L12 6.3M14 10a4 4 0 00-5.7 0l-3.1 3.1a4 4 0 005.7 5.7L12 17.7" />
  </svg>
);
/** A face that's pleased. */
export const IconSmile = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M8 14c1 1.7 2.4 2.5 4 2.5s3-.8 4-2.5M9 9.5h.01M15 9.5h.01" />
  </svg>
);
