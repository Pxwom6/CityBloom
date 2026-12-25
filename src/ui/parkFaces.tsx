import type { JSX } from 'preact';
import type { CoasterLookId, ParkKind } from '../data/park';

/** The park's things as little pictures, for their cards: a few plain shapes each, on a square of 32 × 32. */

const INK = '#33291f';
const RED = '#ef5350';
const GOLD = '#ffc93c';
const TEAL = '#35b8a6';
const BLUE = '#4d9de0';
const PINK = '#f77fa7';
const CREAM = '#fff4de';
const GRASS = '#7cc36a';

const eye = (x: number, y: number, r = 1.2) => (
  <>
    <circle cx={x} cy={y} r={r} fill={INK} />
    <circle cx={x + r * 0.3} cy={y - r * 0.35} r={r * 0.35} fill="#fff" />
  </>
);
const ground = <path d="M2 28.5h28" stroke={GRASS} stroke-width="3" stroke-linecap="round" />;
const line = { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } as const;

/** A stall: legs, a counter and a striped roof, with its own thing on top. */
const stall = (a: string, on: JSX.Element) => (
  <>
    <path d="M7 14v14M25 14v14" stroke="#b98d5c" stroke-width="2" />
    <rect x="5.5" y="20" width="21" height="8" rx="1.5" fill={CREAM} />
    <rect x="5.5" y="20" width="21" height="2.6" rx="1.2" fill={a} />
    <path
      d="M5 11h22l2 5.2a2.6 2.6 0 0 1-5.2 0 2.6 2.6 0 0 1-5.2 0 2.6 2.6 0 0 1-5.2 0 2.6 2.6 0 0 1-5.2 0 2.6 2.6 0 0 1-5.2 0z"
      fill={a}
    />
    <path
      d="M9.6 11h4.2l-.4 5.2a2.6 2.6 0 0 1-5.2 0zM18.2 11h4.2l1.4 5.2a2.6 2.6 0 0 1-5.2 0z"
      fill="#fff"
      opacity=".85"
    />
    {on}
  </>
);
/** A coaster: its track over the grass, and a train on it. */
const track = (rail: string, legs: string, d: string, train: JSX.Element, extra?: JSX.Element) => (
  <>
    {ground}
    {extra}
    <path d={d} {...line} stroke={legs} stroke-width="4.2" opacity=".28" />
    <path d={d} {...line} stroke={rail} stroke-width="2.4" />
    {train}
  </>
);

/** A stretch of track as a trick makes it, with its train of thought beside it. */
const bit = (d: string, more?: string) => (
  <>
    <path d={d} {...line} stroke={INK} stroke-width="5.4" opacity=".16" transform="translate(0 1)" />
    <path d={d} {...line} stroke={PINK} stroke-width="4" />
    <path d={d} {...line} stroke="#fff" stroke-width="1" stroke-dasharray="1.4 2.4" />
    {more && <path d={more} {...line} stroke={BLUE} stroke-width="2.4" />}
  </>
);

const FACES: Record<ParkKind | `coaster:${CoasterLookId}` | ParkSign, () => JSX.Element> = {
  carousel: () => (
    <>
      <ellipse cx="16" cy="27" rx="13" ry="3" fill="#d9a066" />
      <path d="M8 13v13M24 13v13M16 13v13" stroke={GOLD} stroke-width="1.8" />
      <path d="M3 13.5L16 4l13 9.5z" fill={RED} />
      <path d="M12 13.5L16 4l4 9.5zM3 13.5L16 4 7.6 13.5zM29 13.5L16 4l8.4 9.5z" fill={CREAM} />
      <circle cx="16" cy="3.8" r="1.7" fill={GOLD} />
      <path
        d="M8.5 21c0-3 2-4.5 4.5-4.2 1-1.8 3.4-1.5 3.7.3.2 1.2-.6 2-1.5 2.2.5 2.7-1.2 4.2-3.3 4.2-2 0-3.4-1-3.4-2.5z"
        fill={GOLD}
      />
      <path d="M16.6 17.2l2.2.6-2 1z" fill="#f28c28" />
      {eye(14.8, 17, 0.7)}
    </>
  ),
  slide: () => (
    <>
      {ground}
      <path d="M12 28l1.6-18h4.8L20 28z" fill={CREAM} />
      <path d="M11 10l5-7 5 7z" fill={BLUE} />
      <path d="M13.5 11c9 .5 9.5 5 2.5 6s-9 5 0 6.5 11 3 12 4.5" {...line} stroke={RED} stroke-width="3" />
      <path d="M13.5 11c9 .5 9.5 5 2.5 6s-9 5 0 6.5 11 3 12 4.5" {...line} stroke={GOLD} stroke-width="1" />
      <circle cx="16" cy="3" r="1.3" fill={GOLD} />
    </>
  ),
  teacups: () => (
    <>
      <ellipse cx="16" cy="26.5" rx="14" ry="3.5" fill="#d6c3f0" />
      <path d="M5 13h18c0 8-3 12-9 12S5 21 5 13z" fill={PINK} />
      <path d="M23 15c5-1.5 6 6-1.5 6.5" {...line} stroke={PINK} stroke-width="2.4" />
      <ellipse cx="14" cy="13" rx="9" ry="2.6" fill="#fff" />
      <circle cx="11" cy="10" r="3" fill="#f0c49c" />
      <circle cx="17.5" cy="10" r="3" fill="#a9714b" />
      <path d="M8.2 9.5c0-4 5.6-4 5.6 0zM14.7 9.5c0-4 5.6-4 5.6 0z" fill={INK} opacity=".75" />
      <circle cx="10" cy="19" r="1.3" fill="#fff" />
      <circle cx="14" cy="21" r="1.3" fill="#fff" />
      <circle cx="18" cy="19" r="1.3" fill="#fff" />
    </>
  ),
  dodgems: () => (
    <>
      <path d="M24.5 5v13" stroke="#8a93a3" stroke-width="1.4" />
      <path d="M21.5 5h6" stroke={GOLD} stroke-width="2" stroke-linecap="round" />
      <rect x="3" y="20" width="26" height="6.5" rx="3.2" fill="#3b4252" />
      <path d="M5 21c0-6 3-8 8-8h2l2 4h7c3 0 4 2 4 4z" fill={BLUE} />
      <circle cx="13.5" cy="9.5" r="3.6" fill="#f0c49c" />
      <path d="M10 8.6c0-4.6 7-4.6 7 0z" fill={RED} />
      <path d="M17 16.5l2.5-3" stroke={INK} stroke-width="1.5" stroke-linecap="round" />
      <circle cx="26" cy="20" r="1.5" fill={GOLD} />
    </>
  ),
  haunted: () => (
    <>
      {ground}
      <path d="M6 28l1-14 4-1 1-6 4-4 4.5 4 .5 7 5 1-1 13z" fill="#7d6bb0" />
      <path d="M9.5 7.5L16 2l6.5 6.2zM4.5 15l4-3.5 3.5 2.7zM21 14l4-2.5 3 4z" fill="#54467f" />
      <path d="M12.5 28v-6a3.5 3.5 0 0 1 7 0v6z" fill={INK} />
      <rect x="14" y="9" width="4" height="4" rx="1" fill={GOLD} />
      <path d="M21.5 25v-6.5a4 4 0 0 1 8 0V25l-2-1.3-2 1.3-2-1.3z" fill="#fff" />
      {eye(24, 18.5, 0.9)}
      {eye(27, 18.5, 0.9)}
      <ellipse cx="25.5" cy="21" rx=".9" ry="1.1" fill={INK} />
    </>
  ),
  ship: () => (
    <>
      {ground}
      <path d="M5 28L16 5l11 23" {...line} stroke={BLUE} stroke-width="2.4" />
      <g transform="rotate(-20 16 5)">
        <path d="M16 5L9 19M16 5l7 14" stroke="#8a93a3" stroke-width="1.2" />
        <path d="M4 17c2 7 6 8 12 8s10-1 12-8l-4 2H8z" fill="#c4683a" />
        <path d="M6 20.5c2 3 5 4.5 10 4.5s8-1.5 10-4.5z" fill={GOLD} />
        <circle cx="12" cy="17.5" r="1.9" fill="#f0c49c" />
        <circle cx="16" cy="17.5" r="1.9" fill="#a9714b" />
        <circle cx="20" cy="17.5" r="1.9" fill="#f0c49c" />
      </g>
      <circle cx="16" cy="5" r="2" fill={GOLD} />
    </>
  ),
  wheel: () => (
    <>
      {ground}
      <path d="M10 28l6-13 6 13" {...line} stroke="#5e9e56" stroke-width="2.2" />
      <circle cx="16" cy="14.5" r="10" fill="none" stroke={GOLD} stroke-width="2" />
      <path d="M16 4.5v20M6 14.5h20M9 7.5l14 14M23 7.5l-14 14" stroke={GOLD} stroke-width="1" />
      <circle cx="16" cy="14.5" r="3.7" fill="#8a5a33" />
      <circle cx="16" cy="14.5" r="1.6" fill={GOLD} />
      {[
        [16, 4.5, RED],
        [26, 14.5, BLUE],
        [16, 24.5, TEAL],
        [6, 14.5, PINK],
        [23, 7.5, CREAM],
        [23, 21.5, RED],
        [9, 21.5, BLUE],
        [9, 7.5, TEAL],
      ].map(([x, y, c]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r="2.3" fill={c as string} />
      ))}
    </>
  ),
  tower: () => (
    <>
      {ground}
      <rect x="13.5" y="4" width="5" height="24" fill={CREAM} />
      <path d="M13.5 8l5-3M13.5 13l5-3M13.5 18l5-3M13.5 23l5-3M13.5 28l5-3" stroke={RED} stroke-width="1.7" />
      <path d="M11 4.5L16 1l5 3.5z" fill={RED} />
      <rect x="7" y="11" width="18" height="4.5" rx="2" fill={BLUE} />
      <circle cx="9.5" cy="10" r="2" fill="#f0c49c" />
      <circle cx="22.5" cy="10" r="2" fill="#a9714b" />
      <path
        d="M8 8.5l-1.5-3M11 8.3l.5-3M21 8.3l-.5-3M24 8.5l1.5-3"
        {...line}
        stroke="#f0c49c"
        stroke-width="1.3"
      />
      <path
        d="M5 17v5M27 17v5M3.5 20.5L5 22.5l1.5-2M25.5 20.5l1.5 2 1.5-2"
        {...line}
        stroke="#8a93a3"
        stroke-width="1.3"
      />
    </>
  ),
  popcorn: () =>
    stall(
      RED,
      <g fill="#fff3b8" stroke="#e5b93b" stroke-width=".6">
        <circle cx="13" cy="8" r="2.6" />
        <circle cx="16.5" cy="5.8" r="2.8" />
        <circle cx="19.6" cy="8.2" r="2.5" />
        <circle cx="16.3" cy="9" r="2.4" />
      </g>,
    ),
  icecream: () =>
    stall(
      PINK,
      <>
        <path d="M13 7.5h6L16 13z" fill="#d9a066" />
        <circle cx="14.3" cy="6" r="2.5" fill="#fff" />
        <circle cx="17.8" cy="6" r="2.5" fill="#b98adf" />
        <circle cx="16" cy="3.6" r="2.5" fill="#ff9db8" />
      </>,
    ),
  balloons: () =>
    stall(
      TEAL,
      <>
        <path d="M12 5.5l4 6M16 4l0 7.5M20.5 5.5l-4.5 6" stroke={INK} stroke-width=".6" />
        <circle cx="11.3" cy="4.7" r="3" fill={RED} />
        <circle cx="20.9" cy="4.7" r="3" fill={BLUE} />
        <circle cx="16" cy="3.2" r="3" fill={GOLD} />
      </>,
    ),
  bench: () => (
    <>
      {ground}
      <path d="M25 27V9" stroke="#4a5568" stroke-width="1.8" />
      <circle cx="25" cy="7.5" r="3.2" fill={GOLD} />
      <path d="M4 16h15M4 19.5h15" stroke="#c4824a" stroke-width="2.2" stroke-linecap="round" />
      <path d="M6 20v7M17 20v7M6 13v4M17 13v4" stroke="#4a5568" stroke-width="1.7" stroke-linecap="round" />
    </>
  ),
  queue: () => (
    <>
      {ground}
      <path d="M5 14v14M16 14v14M27 14v14" stroke={GOLD} stroke-width="2.2" stroke-linecap="round" />
      <path d="M5 16q5.5 5 11 0 5.5 5 11 0" {...line} stroke={RED} stroke-width="2.2" />
      <circle cx="10.5" cy="10" r="2.4" fill="#f0c49c" />
      <circle cx="21.5" cy="10" r="2.4" fill="#a9714b" />
      <path d="M7.5 17c0-5 6-5 6 0zM18.5 17c0-5 6-5 6 0z" fill={BLUE} />
    </>
  ),
  'coaster:caterpillar': () =>
    track(
      PINK,
      '#e0607f',
      'M2 25c4-1 5-11 10-11s4 10 9 10 5-4 9-5',
      <>
        <circle cx="5.5" cy="17.5" r="3" fill="#a5d95a" />
        <circle cx="9.3" cy="13" r="3.2" fill="#8bcf4a" />
        <circle cx="14.5" cy="11" r="4" fill="#a5d95a" />
        <path d="M13 7.5l-1.2-3M16.5 7.5l1.5-2.7" {...line} stroke={INK} stroke-width="1" />
        <circle cx="11.8" cy="4.2" r="1" fill={RED} />
        <circle cx="18" cy="4.6" r="1" fill={RED} />
        {eye(13.6, 10.5, 0.9)}
        {eye(16.5, 10.8, 0.9)}
        <path d="M13.5 13q1.5 1.3 3 .2" {...line} stroke={INK} stroke-width=".8" />
      </>,
    ),
  'coaster:dipper': () =>
    track(
      '#c9493c',
      '#a9784a',
      'M2 26c4 0 5-18 10-18s4 17 9 17 4-9 9-9',
      <g transform="rotate(38 17 14)">
        <rect x="9" y="8.5" width="7" height="4.6" rx="1.4" fill={RED} />
        <rect x="17" y="8.5" width="7" height="4.6" rx="1.4" fill={RED} />
        <path d="M9 9.5h7M17 9.5h7" stroke={GOLD} stroke-width="1.2" />
        <circle cx="12.5" cy="7" r="1.8" fill="#f0c49c" />
        <circle cx="20.5" cy="7" r="1.8" fill="#a9714b" />
      </g>,
      <path d="M7 27V17M12 27V9M17 27V18M26 27v-9M7 22l5-6M12 21l5 5" stroke="#d9b48a" stroke-width="1.1" />,
    ),
  'coaster:noodle': () =>
    track(
      GOLD,
      BLUE,
      'M2 25c7 1 17 1 18-8 .5-5-2.5-8-6-8s-6.5 3-6 7c.7 7 12 9.5 22 9',
      <g transform="rotate(-4 14 9)">
        <rect x="10" y="9" width="8" height="4.6" rx="2.2" fill={PINK} />
        <circle cx="12.5" cy="14.5" r="1.7" fill="#f0c49c" />
        <circle cx="16" cy="14.5" r="1.7" fill="#a9714b" />
      </g>,
      <path d="M26 27v-3M4 27v-2" stroke={BLUE} stroke-width="1.6" />,
    ),
  gate: () => (
    <>
      {ground}
      <rect x="4" y="9" width="5" height="19" rx="1" fill={CREAM} />
      <rect x="23" y="9" width="5" height="19" rx="1" fill={CREAM} />
      <path d="M4 14h5M4 19h5M4 24h5M23 14h5M23 19h5M23 24h5" stroke={RED} stroke-width="2.2" />
      <path d="M2.5 12C6 3 26 3 29.5 12l-3 1.5C23 8 9 8 5.5 13.5z" fill={BLUE} />
      <path d="M16 4.6l1.2 2.5 2.7.3-2 1.9.6 2.7-2.5-1.4-2.5 1.4.6-2.7-2-1.9 2.7-.3z" fill={GOLD} />
    </>
  ),
  ticket: () => (
    <g transform="rotate(-14 16 16)">
      <path d="M3 9.5h26v4a2.7 2.7 0 0 0 0 5.4v4H3v-4a2.7 2.7 0 0 0 0-5.4z" fill={GOLD} />
      <path d="M22 10v13" stroke="#b9801a" stroke-width="1.2" stroke-dasharray="1.8 1.6" />
      <path d="M12.5 11.7l1.4 2.8 3.1.4-2.3 2.1.6 3.1-2.8-1.5-2.8 1.5.6-3.1L8 14.9l3.1-.4z" fill={RED} />
    </g>
  ),
  path: () => (
    <>
      <rect x="2" y="3" width="28" height="26" rx="5" fill={GRASS} />
      <path d="M10 29c0-9 12-7 12-14 0-5-5-5-6-12" {...line} stroke={CREAM} stroke-width="8.5" />
      <path d="M10 29c0-9 12-7 12-14 0-5-5-5-6-12" {...line} stroke="#eec48e" stroke-width="6" />
    </>
  ),
  field: () => (
    <>
      <path d="M3 13l13-7 13 7-13 14z" fill={GRASS} />
      <path d="M3 13l13-7 13 7" {...line} stroke="#fff" stroke-width="2" />
      <path d="M3 9.5v6M9.5 6v6M16 2.5v6M22.5 6v6M29 9.5v6" {...line} stroke="#fff" stroke-width="2" />
      <path d="M16 13v7M12.5 16.5h7" {...line} stroke="#fff" stroke-width="2.4" />
    </>
  ),
  draw: () => (
    <>
      <path
        d="M5 20c-4-9 6-16 14-13 9 3 8 14 0 17-4 1.6-8 .6-9.500-1"
        {...line}
        stroke={INK}
        stroke-width="4.6"
        opacity=".18"
      />
      <path
        d="M5 20c-4-9 6-16 14-13 9 3 8 14 0 17-4 1.6-8 .6-9.500-1"
        {...line}
        stroke="#fff"
        stroke-width="3.6"
      />
      <path
        d="M5 20c-4-9 6-16 14-13 9 3 8 14 0 17-4 1.6-8 .6-9.500-1"
        {...line}
        stroke={PINK}
        stroke-width="1.8"
        stroke-dasharray="3 2.400"
      />
      <g transform="rotate(38 10 22)">
        <path d="M7.500 9h5v11l-2.500 4.500L7.500 20z" fill={GOLD} />
        <path d="M7.500 20h5l-2.500 4.500z" fill="#f3d3a6" />
        <path d="M9.200 23h1.600L10 24.500z" fill={INK} />
        <rect x="7.500" y="6" width="5" height="3.400" rx="1.200" fill={RED} />
      </g>
    </>
  ),
  hill: () => bit('M2 24c6 0 7-14 14-14s8 14 14 14'),
  drop: () => bit('M2 7c9 0 9 1 11 9s4 9 17 9', 'M24 9v9M20.500 14.500l3.500 4 3.500-4'),
  loop: () => bit('M2 25h13c8 0 10-4 10-9a9 9 0 0 0-18 0c0 5 2 9 10 9h13'),
  corkscrew: () => bit('M2 17c4-9 9-9 10 0s6 9 8 0 6-9 10 0'),
  brakes: () => bit('M2 21h28', 'M8 14v10M13 14v10M18 14v10M23 14v10'),
  dot: () => (
    <>
      {bit('M2 24C9 24 9 9 16 9s7 15 14 15')}
      <circle cx="16" cy="9" r="6" fill="#fff" stroke={INK} stroke-width="1" />
      <circle cx="16" cy="9" r="3.6" fill={RED} />
    </>
  ),
  smooth: () => bit('M2 20c10-1 18-1 28 0'),
  rubber: () => (
    <g transform="rotate(-32 16 17)">
      <rect x="4" y="11" width="24" height="11" rx="3" fill={PINK} />
      <path d="M17 11h8a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3h-8z" fill={BLUE} />
    </g>
  ),
};
export type ParkSign =
  | 'gate'
  | 'ticket'
  | 'path'
  | 'field'
  | 'rubber'
  | 'draw'
  | 'hill'
  | 'drop'
  | 'loop'
  | 'corkscrew'
  | 'brakes'
  | 'smooth'
  | 'dot';
export type ParkFaceId = keyof typeof FACES;

export function ParkFace({ of, size }: { of: ParkFaceId; size?: number }) {
  return (
    <svg
      class="park-face"
      viewBox="0 0 32 32"
      aria-hidden="true"
      {...(size ? { style: { width: `${size}px`, height: `${size}px` } } : {})}
    >
      {FACES[of]()}
    </svg>
  );
}

/** How the price goes down with people: 1 a grin, 0 a frown. */
export function PriceFace({ glad, size = 44 }: { glad: number; size?: number }) {
  const g = Math.max(0, Math.min(1, glad));
  const bend = (g - 0.42) * 11;
  return (
    <svg
      class="park-face"
      viewBox="0 0 32 32"
      aria-hidden="true"
      style={{ width: `${size}px`, height: `${size}px` }}
    >
      <circle cx="16" cy="16" r="13.5" fill={g > 0.7 ? '#ffd84d' : g > 0.35 ? '#ffc04d' : '#ff9a62'} />
      {eye(11.3, 13.2, 1.8)}
      {eye(20.7, 13.2, 1.8)}
      {g < 0.35 && <path d="M8.5 9.5l4 1.5M23.5 9.5l-4 1.5" {...line} stroke={INK} stroke-width="1.4" />}
      <path
        d={`M10 ${20.5 - bend * 0.18}Q16 ${20.5 + bend} 22 ${20.5 - bend * 0.18}`}
        {...line}
        stroke={INK}
        stroke-width="1.9"
      />
    </svg>
  );
}
