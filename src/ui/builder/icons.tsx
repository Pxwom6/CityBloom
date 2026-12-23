/** The builder's own line icons (as `src/ui/icons.tsx`: 24×24, the text's colour, decorative). */
import type { JSX } from 'preact';

type P = JSX.SVGAttributes<SVGSVGElement>;
const make = (d: string, more?: JSX.Element) => (p: P) => (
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
    {more}
  </svg>
);

export const IconTurn = make('M19.5 12a7.5 7.5 0 11-2.6-5.7M20 3.5v4h-4');
export const IconSize = make('M4 14v6h6M20 10V4h-6M4 20l6.5-6.5M20 4l-6.5 6.5');
export const IconPaint = make(
  'M4 5h13v5H4zM17 7.5h3V13h-8v3',
  <rect x="10.2" y="16" width="3.6" height="5" rx="1" />,
);
export const IconCopy = make('M5 15H4V4h11v1', <rect x="9" y="9" width="11" height="11" rx="2" />);
export const IconRepeat = make('M3 8h5v8H3zM10 8h5v8h-5zM17 8h4v8h-4z');
export const IconMirror = make('M12 3v18M9 7l-6 10h6zM15 7l6 10h-6z');
export const IconFloor = make('M4 20h16M4 14h16M6 14v6M18 14v6M12 11V3M8.5 6.5L12 3l3.5 3.5');
export const IconPlot = make('M12 4l9 5-9 5-9-5zM3 14l9 5 9-5');
/** Something to give: a parcel with a bow. */
export const IconGift = make(
  'M5 11v9h14v-9M12 7v13M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0',
  <rect x="3" y="7" width="18" height="4" rx="1" />,
);
export const IconMoon = make('M20 14.5A8.5 8.5 0 119.5 4a7 7 0 0010.5 10.5z');
export const IconWhole = make('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5M9 12h6M12 9v6');
export const IconMiddle = make('M12 3v4M12 17v4M3 12h4M17 12h4', <circle cx="12" cy="12" r="2.4" />);
export const IconMinus = make('M6 12h12');
export const IconPlus = make('M6 12h12M12 6v12');
export const IconUp = make('M6 15l6-6 6 6');
export const IconDown = make('M6 9l6 6 6-6');
export const IconLeft = make('M15 6l-6 6 6 6');
export const IconRight = make('M9 6l6 6-6 6');
export const IconPiece = make('M4 9h16v11H4zM7 9V6h3v3M14 9V6h3v3');
