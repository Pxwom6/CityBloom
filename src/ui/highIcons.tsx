import type { JSX } from 'preact';
import { IconLantern } from './icons';

/** The High Street's five steps in pictures: they come with its card (`src/late/high.ts`). */
type P = JSX.SVGAttributes<SVGSVGElement>;
const icon = (d: string) => (p: P) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    {...p}
  >
    <path d={d} />
  </svg>
);
const IconFountain = icon(
  'M3 17h18l-2 4H5zM12 17V8M12 8c0-3 5-4 6 1M12 8c0-3-5-4-6 1M9 13.500c0-1.500 1-2 1-3M15 13.500c0-1.500-1-2-1-3',
);
const IconStall = icon(
  'M5 3h14l2 6H3zM3 9c0 3 4.500 3 4.500 0 0 3 4.500 3 4.500 0 0 3 4.500 3 4.500 0 0 3 4.500 3 4.500 0M5 12v9M19 12v9M5 16h14',
);
const IconNote = icon(
  'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM9 9l11-2',
);
const IconClock = icon('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.500 2');

export const STEP_ICONS = [IconLantern, IconFountain, IconStall, IconNote, IconClock] as const;
