/**
 * Icons for Settings, the pause menu and Report a problem (the menu refresh), drawn as `icons.tsx` draws
 * its own: 24 x 24, lines in the text's colour.
 */
import type { JSX } from 'preact';

type P = JSX.SVGAttributes<SVGSVGElement>;
const icon = (d: string, extra?: JSX.Element) =>
  function Icon(p: P) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width={2}
        stroke-linecap="round"
        stroke-linejoin="round"
        {...p}
      >
        <path d={d} />
        {extra}
      </svg>
    );
  };

/** Two sliders: Settings. */
export const IconSliders = icon(
  'M4 7h8M18 7h2M4 17h2M12 17h8',
  <>
    <circle cx="15" cy="7" r="2.6" />
    <circle cx="9" cy="17" r="2.6" />
  </>,
);
/** A screen on its stand: Graphics. */
export const IconScreen = icon('M4 5h16v11H4zM12 16v4M8 20h8');
export const IconSpeaker = icon(
  'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 010 6M18.2 6.2a8 8 0 010 11.6',
);
export const IconSpeakerOff = icon('M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5');
/** A mouse with its wheel: Controls. */
export const IconMouse = icon('M12 3a6 6 0 016 6v6a6 6 0 01-12 0V9a6 6 0 016-6zM12 7v3.5');
/** A dial: the frame rate. */
export const IconGauge = icon('M4.5 18a9 9 0 1115 0M12 14l3.5-5M12 14h.01');
export const IconBattery = icon('M3 8h15v8H3zM21 11v2M6.5 11v2M9.5 11v2');
/** A block and the shadow it throws. */
export const IconShadow = icon(
  'M5 15V6h7v9zM12 9.5l7.5 5.5M5 15h14.5',
  <path d="M8 19h13" stroke-dasharray="2 3" />,
);
/** A lens' blades: the tilt-shift blur. */
export const IconLens = icon(
  'M12 3.2v7.6M19.6 7.6L13 11.4M19.6 16.4L13 12.6M12 20.8v-7.6M4.4 16.4L11 12.6M4.4 7.6L11 11.4',
  <circle cx="12" cy="12" r="9" />,
);
/** A flash behind an eyelid: softened flashes. */
export const IconEye = icon(
  'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z',
  <circle cx="12" cy="12" r="2.8" />,
);
/** A small letter beside a big one: the interface's size. */
export const IconTextSize = icon('M2.5 18l3-8 3 8M3.6 15.4h3.8M11.5 18l4.8-13 4.8 13M13.2 13.6h6.2');
/** A pointer pushing at the edge of the screen. */
export const IconEdge = icon('M20 4v16M4 12h11M11 8l4 4-4 4');
export const IconClock = icon('M12 7v5.2l3.4 2', <circle cx="12" cy="12" r="9" />);
export const IconFilm = icon('M4 5h16v14H4zM8 5v14M16 5v14M4 9.7h4M4 14.3h4M16 9.7h4M16 14.3h4');
export const IconBulb = icon(
  'M9 17.5c0-2.4-3.2-3.8-3.2-7.6a6.2 6.2 0 0112.4 0c0 3.8-3.2 5.2-3.2 7.6zM10 21h4',
);
/** A paper plane: sending a report. */
export const IconSend = icon('M3.5 11.5L20.5 4l-5 16.5-4-7zM11.5 13.5l4-4.5');
/** A ladybird: a problem in the game. */
export const IconBug = icon(
  'M12 9.5V20M8.5 7.5a3.5 3.5 0 017 0M6 14a6 6 0 0112 0 6 6 0 01-12 0zM9 5L7.5 3M15 5l1.5-2M6 12L3 10.5M6 16.5L3.5 18M18 12l3-1.5M18 16.5l2.5 1.5',
);
export const IconSave = icon(
  'M4 5.5A1.5 1.5 0 015.5 4H16l4 4v10.5a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 18.5zM8 4v4.5h6.5V4M7.5 20v-6.5h9V20',
);
export const IconPeople = icon(
  'M2.5 19.5c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M16 4.7a3.3 3.3 0 010 6.3M17.5 14.2c2.4.5 4 2.4 4 5.3',
  <circle cx="8.5" cy="7.8" r="3.3" />,
);
export const IconLaptop = icon('M5 5h14v10H5zM2.5 19h19');
/** An arrow up out of a tray: a city out to a file. */
export const IconExport = icon('M12 15V4M7 9l5-5 5 5M5 20h14');
/** A door left open: the way out. */
export const IconDoor = icon('M13 4H5v16h8M10 12h11M17.5 8.5L21 12l-3.5 3.5');
