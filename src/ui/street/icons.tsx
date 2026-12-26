import type { JSX } from 'preact';

type P = JSX.SVGAttributes<SVGSVGElement>;
const base = {
  'aria-hidden': 'true',
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': 2.2,
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
} as const;

/** Up out of the street: roofs, and an arrow over them. */
export const IconUp = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 12V3M8 6.5 12 2.5l4 4M3 21v-6l4-3 4 3v6M13 21v-4h8v4M3 21h18" />
  </svg>
);
export const IconJump = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="13" cy="4.6" r="2.1" />
    <path d="M12.5 8.5 10 13l4 2.5-2 4.5M12.5 8.5l4.5 1 2-2.5M12.5 8.5 8 9l-1.5 3M10 13l-4 1.5M4 21.5h5M14 21.5h6" />
  </svg>
);
export const IconGo = (p: P) => (
  <svg {...base} {...p}>
    <path d="M6 14l6-6 6 6M6 20l6-6 6 6" stroke-width="2.8" />
  </svg>
);
export const IconBrake = (p: P) => (
  <svg {...base} {...p}>
    <path d="M6 8l6 6 6-6M7 19h10" stroke-width="2.8" />
  </svg>
);
export const IconHorn = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3 10v4h3l8 4.5v-13L6 10zM17.5 9.5a4 4 0 0 1 0 5M20 7a8 8 0 0 1 0 10" />
  </svg>
);
/** The one a passenger brings along: a rubber bulb behind a little trumpet. */
export const IconSqueeze = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="6.2" cy="17.4" r="4.4" fill="currentColor" stroke="none" />
    <path d="M9 14.4l3-3" stroke-width="3.4" />
    <path
      d="M10.6 10.2l3 3.1c2.6-.9 5.3-.5 8 1.3L9.4 2.2c1.8 2.7 2.1 5.4 1.2 8z"
      fill="currentColor"
      stroke-width="1.4"
    />
  </svg>
);
export const IconWave = (p: P) => (
  <svg {...base} {...p}>
    <path d="M8 13V6.2a1.4 1.4 0 0 1 2.8 0V11M10.8 11V4.4a1.4 1.4 0 0 1 2.8 0V11M13.6 11V5.6a1.4 1.4 0 0 1 2.8 0V13M8 12.5 6.2 10.6a1.5 1.5 0 0 0-2.2 2l4 6.2a5 5 0 0 0 4.2 2.2h.8a4.4 4.4 0 0 0 4.4-4.4V9a1.2 1.2 0 0 1 2.4 0" />
  </svg>
);
export const IconSnap = (p: P) => (
  <svg {...base} {...p}>
    <path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z" />
    <circle cx="12" cy="13" r="3.4" />
  </svg>
);
export const IconDance = (p: P) => (
  <svg {...base} {...p}>
    <path d="M9.5 18.5V6.2L19 4v12.3" />
    <circle cx="7" cy="18.5" r="2.5" />
    <circle cx="16.5" cy="16.3" r="2.5" />
    <path d="M3 5.5v3M1.5 7h3" />
  </svg>
);
