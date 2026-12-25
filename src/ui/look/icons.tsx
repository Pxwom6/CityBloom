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

export const IconFace = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M9 10v.6M15 10v.6M8.6 14.2a4.4 4.4 0 0 0 6.8 0" />
  </svg>
);
export const IconHair = (p: P) => (
  <svg {...base} {...p}>
    <path d="M5.5 14V10a6.5 6.5 0 0 1 13 0v4M5.5 14c-1.4 1.6-1.6 4-.6 6h3.4v-7.5M18.5 14c1.4 1.6 1.6 4 .6 6h-3.4v-7.5M8.3 11.5c3 .3 5.7-.8 7.2-3" />
  </svg>
);
export const IconHat = (p: P) => (
  <svg {...base} {...p}>
    <path d="M7.5 16V6.5c0-1.1 9-1.1 9 0V16M7.5 12.5h9M3 16.5c2.6 1.9 15.4 1.9 18 0" />
  </svg>
);
export const IconTop = (p: P) => (
  <svg {...base} {...p}>
    <path d="M9 4.5 4 7l1.6 4.5 2.4-.8V20h8v-9.3l2.4.8L20 7l-5-2.5a3 3 0 0 1-6 0z" />
  </svg>
);
export const IconLegs = (p: P) => (
  <svg {...base} {...p}>
    <path d="M7 4h10l1.5 16H14l-2-9.5L10 20H5.5zM6.8 7.5h10.4" />
  </svg>
);
export const IconShoe = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3.5 8v7.5h17c.6-2.6-1.2-3.9-4-4.5L12 7.5c-1.6 2-4.5 2.5-8.5.5zM3.5 18.5h17M11 11l1.4-1.5M13.7 12.3l1.2-1.4" />
  </svg>
);
export const IconBackpack = (p: P) => (
  <svg {...base} {...p}>
    <path d="M6 20V10a6 6 0 0 1 12 0v10zM9.5 4.5a2.5 2.5 0 0 1 5 0M9 20v-5.5h6V20M9.5 10h5" />
  </svg>
);
export const IconMask = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 3.5 14.2 8.3l5.3.6-3.9 3.6 1 5.2L12 15.1l-4.6 2.6 1-5.2-3.9-3.6 5.3-.6zM5 21h14" />
  </svg>
);

// (As in `../icons`, drawn here again: the wardrobe comes by itself, without the city's whole set.)
export const IconTick = (p: P) => (
  <svg {...base} {...p}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);
export const IconUndo = (p: P) => (
  <svg {...base} {...p}>
    <path d="M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3" />
  </svg>
);
export const IconDice = (p: P) => (
  <svg {...base} {...p}>
    <rect x="4" y="4" width="16" height="16" rx="4" />
    <path d="M9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01" stroke-width="2.6" />
  </svg>
);
