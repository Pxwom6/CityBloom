import type { JSX } from 'preact';

/**
 * Line icons the weekly challenge, Send it in and Make a timelapse draw with that `icons.tsx` doesn't
 * have (same 24 × 24 grid and stroke), kept here while the menu screens are redone side by side.
 */
type P = JSX.SVGAttributes<SVGSVGElement>;

const line =
  (...paths: string[]) =>
  (p: P) => (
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
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );

export const IconClock = line('M12 3a9 9 0 100 18 9 9 0 000-18z', 'M12 7.5V12l3 2');
export const IconPeople = line(
  'M9 11a3.2 3.2 0 100-6.4A3.2 3.2 0 009 11zM3 19.5c0-3.4 2.6-5.6 6-5.6s6 2.2 6 5.6',
  'M15.5 4.9a3.2 3.2 0 010 5.9M17.5 14.4c2.1.7 3.5 2.6 3.5 5.1',
);
export const IconSmile = line(
  'M12 3a9 9 0 100 18 9 9 0 000-18z',
  'M8.3 14c.8 1.4 2.1 2.2 3.7 2.2s2.9-.8 3.7-2.2M9 9.5h.01M15 9.5h.01',
);
export const IconCase = line('M4 8h16v11H4zM9 8V5h6v3M4 13h16');
export const IconPlay = line('M8 5.5v13l10.5-6.5z');
export const IconCrown = line('M4 18h16M4.5 15L3.5 7l5 3.6L12 5l3.5 5.6 5-3.6-1 8z');
export const IconCopy = line('M9 9h10v11H9z', 'M5 15V4h10');
export const IconAdd = line('M12 5v14M5 12h14');
export const IconBulb = line('M9 17.5h6M10 21h4', 'M9 17.5c0-2.3-3-3.6-3-7.3a6 6 0 0112 0c0 3.7-3 5-3 7.3');
export const IconSpark = line('M12 3l2.3 6.2L20.5 11l-6.2 2.3L12 20l-2.3-6.7L3.5 11l6.2-1.8z');
export const IconWrench = line(
  'M14.5 6.5a4.5 4.5 0 015.7-1.2l-3 3 .5 2 2 .5 3-3a4.5 4.5 0 01-6.2 5.3L9 20.5a2.1 2.1 0 01-3-3l7.3-7.4a4.5 4.5 0 011.2-3.6z',
);
export const IconFlagPole = line('M6 21V4M6 5c4-2 7 2 12 0v8c-5 2-8-2-12 0');
export const IconAsk = line('M8.5 9a3.5 3.5 0 116 2.4c-1.2 1.1-2.5 1.6-2.5 3.3M12 18.5v.01');
export const IconSend = line('M21 3L10 14M21 3l-6.5 18L10 14 3 9.5z');
export const IconEye = line(
  'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z',
  'M12 9.2a2.8 2.8 0 100 5.6 2.8 2.8 0 000-5.6z',
);
export const IconCross = line('M6.5 6.5l11 11M17.5 6.5l-11 11');
export const IconMusic = line(
  'M9 18V6l11-2v12',
  'M9 18a2.8 2.8 0 11-5.6 0A2.8 2.8 0 019 18zM20 16a2.8 2.8 0 11-5.6 0A2.8 2.8 0 0120 16z',
);
export const IconSign = line('M4 6h16v8H4zM12 14v7M8 10h8');
export const IconCalendar = line('M4 6h16v14H4zM4 10.5h16M8 3.5V7M16 3.5V7');
export const IconFilm = line(
  'M3 5h18v14H3zM7.5 5v14M16.5 5v14M3 9.7h4.5M3 14.3h4.5M16.5 9.7H21M16.5 14.3H21',
);
export const IconPicture = line('M3.5 5h17v14h-17zM3.5 16l4.7-4.7 4 4 2.8-2.8 5.5 5.5', 'M15.5 9.2h.01');
