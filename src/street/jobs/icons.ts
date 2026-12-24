import type { JobKind } from './types';
import type { Goods } from './words';

/**
 * The jobs' pictures: flat, chunky shapes in a box of 24, drawn by the page as SVG and on the bubbles over people's
 * heads as paths, from the same lines.
 */
export interface Shape {
  d: string;
  fill?: string;
  /** Lines instead: their colour and width. */
  line?: string;
  wide?: number;
}
const INK = '#24303c';
const disc = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

export type IconName = JobKind | Goods | 'coin' | 'flag' | 'hand';

export const ICONS: Record<IconName, readonly Shape[]> = {
  taxi: [
    { d: 'M9 3.6h6v3H9z', fill: INK },
    { d: 'M7.4 6.4h9.2l2.3 4.8H5.1z', fill: '#8fcdec' },
    { d: 'M2.5 11.5c0-1 .7-1.7 1.7-1.7h15.6c1 0 1.7.7 1.7 1.7v5.7H2.5z', fill: '#ffc629' },
    {
      d: 'M4.5 12.2h2v1.5h-2zM8.5 12.2h2v1.5h-2zM12.5 12.2h2v1.5h-2zM16.5 12.2h2v1.5h-2zM6.5 13.7h2v1.5h-2zM10.5 13.7h2v1.5h-2zM14.5 13.7h2v1.5h-2z',
      fill: INK,
    },
    { d: disc(7, 17.8, 2.4), fill: INK },
    { d: disc(17, 17.8, 2.4), fill: INK },
    { d: disc(7, 17.8, 0.9), fill: '#fff' },
    { d: disc(17, 17.8, 0.9), fill: '#fff' },
  ],
  delivery: [
    { d: 'M3.5 8 12 3.5 20.5 8v9L12 21.5 3.5 17z', fill: '#d99a52' },
    { d: 'M3.5 8 12 12.5 20.5 8 12 3.5z', fill: '#f0be7c' },
    { d: 'M7.6 5.8 16 10.3v3.4l2-1V9.2L9.7 4.7z', fill: '#fff6df' },
    { d: 'M12 12.5v9', line: '#a86f30', wide: 1.2 },
  ],
  fire: [
    {
      d: 'M12 1.8c1.2 4.2 6.9 6.2 6.9 12.3A6.9 6.9 0 0 1 12 21.8a6.9 6.9 0 0 1-6.9-7.7c0-3 1.7-4.6 2.6-6.7.8 1 1.2 1.8 1.5 2.9C11 8.3 12.3 5.6 12 1.8z',
      fill: '#f2592b',
    },
    {
      d: 'M12.2 10.5c.7 2.5 3.3 3 3.3 6a3.5 3.5 0 0 1-7 0c0-2 1.3-2.5 1.7-4 .8.4 1.1.9 1.2 1.7.6-1 .9-2.2.8-3.7z',
      fill: '#ffd04d',
    },
  ],
  chase: [
    { d: disc(12, 13.4, 7.6), fill: '#f0c39b' },
    { d: 'M4.3 11.2a7.7 7.7 0 0 1 15.4 0z', fill: '#3a4150' },
    { d: 'M3.9 10h16.2v2.3H3.9z', fill: '#59627a' },
    { d: 'M4.6 12.3h14.8v4a10 10 0 0 1-14.8 0z', fill: INK },
    { d: disc(9, 14.3, 1.5), fill: '#fff' },
    { d: disc(15, 14.3, 1.5), fill: '#fff' },
    { d: disc(9.4, 14.3, 0.7), fill: INK },
    { d: disc(15.4, 14.3, 0.7), fill: INK },
    { d: 'M9.3 18.6c1.6 1.1 3.8 1.1 5.4 0', line: '#a5402c', wide: 1.3 },
  ],
  pizza: [
    { d: 'M2.8 6.3C8.5 3 15.5 3 21.2 6.3L12 21.8z', fill: '#ffd76a' },
    { d: 'M2 6.8C8.2 2.2 15.8 2.2 22 6.8l-1.3 2.2c-5.4-3.7-12-3.7-17.4 0z', fill: '#c9813c' },
    { d: disc(9.3, 11, 1.7), fill: '#d8433b' },
    { d: disc(14.6, 10.7, 1.6), fill: '#d8433b' },
    { d: disc(12.2, 15.5, 1.5), fill: '#d8433b' },
  ],
  ice: [
    { d: 'M7 12h10l-5 10z', fill: '#d99a52' },
    { d: disc(8.6, 9.6, 3.6), fill: '#ff9fc0' },
    { d: disc(15.4, 9.6, 3.6), fill: '#fff1cf' },
    { d: disc(12, 6, 3.7), fill: '#8fdcc2' },
    { d: disc(12, 2.7, 1.2), fill: '#d8433b' },
  ],
  parcel: [
    { d: 'M3.5 8 12 3.5 20.5 8v9L12 21.5 3.5 17z', fill: '#6fb1e4' },
    { d: 'M3.5 8 12 12.5 20.5 8 12 3.5z', fill: '#a4d2f2' },
    { d: 'M7.6 5.8 16 10.3v8.9l2-1.1V9.2L9.7 4.7z', fill: '#e2574c' },
  ],
  cake: [
    { d: 'M4 12h16v8.5H4z', fill: '#f7d9a8' },
    { d: 'M4 14.8h16v2H4z', fill: '#d8433b' },
    {
      d: 'M3.5 10.5h17v3c-1.4 1.7-2.8 1.7-4.2 0-1.4 1.7-2.9 1.7-4.3 0-1.4 1.7-2.9 1.7-4.3 0-1.4 1.7-2.8 1.7-4.2 0z',
      fill: '#ff9fc0',
    },
    { d: 'M11.2 5.5h1.6v5h-1.6z', fill: '#6fb1e4' },
    { d: 'M12 2.2c1.6 1.9 1.3 3.3 0 3.3s-1.6-1.4 0-3.3z', fill: '#ffb000' },
  ],
  coin: [
    { d: disc(12, 12, 9.6), fill: '#d9951a' },
    { d: disc(12, 12, 7.8), fill: '#ffd257' },
    { d: 'M12 6.5l1.7 3.5 3.8.5-2.8 2.7.7 3.8L12 15.2 8.6 17l.7-3.8-2.8-2.7 3.8-.5z', fill: '#c47f0c' },
  ],
  flag: [
    { d: 'M5 3h2v18.5H5z', fill: INK },
    { d: 'M7 4h13l-3.2 4.2L20 12.5H7z', fill: '#58b86c' },
  ],
  hand: [
    {
      d: 'M8 21c-3-2.5-4.7-5.7-5.3-8-.3-1.3 1.3-1.9 2-.8L6.5 15V5.5c0-1.5 2.2-1.5 2.2 0V11h.8V3.5c0-1.5 2.3-1.5 2.3 0V11h.8V4.5c0-1.5 2.2-1.5 2.2 0V12h.8V7.5c0-1.4 2.1-1.4 2.1 0V15c0 3-1.7 6-4 6z',
      fill: '#f0c39b',
    },
  ],
};

/** Each job's own colour: its arrows, its ring, its card. */
export const TINT: Record<JobKind, string> = {
  taxi: '#ffc629',
  delivery: '#ff8a5c',
  fire: '#ff5a3c',
  chase: '#59b7f0',
};
