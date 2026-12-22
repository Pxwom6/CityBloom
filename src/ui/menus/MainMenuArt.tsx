import type { JSX } from 'preact';

/**
 * The main menu's pictures (the menu refresh), drawn here: a toy for each of its three big buttons, the
 * town on Continue's card for a city whose own picture this device hasn't, and a few icons the menu alone
 * uses. The houses are the loading screen's (`#bt-…` in index.html), so they are drawn once.
 */

type P = JSX.SVGAttributes<SVGSVGElement>;

const line = {
  'aria-hidden': 'true',
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': 2,
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
} as const;

export const IconSettings = (p: P) => (
  <svg {...line} {...p}>
    <path d="M4 7h8M18 7h2M4 17h2M12 17h8" />
    <circle cx="15" cy="7" r="2.8" />
    <circle cx="9" cy="17" r="2.8" />
  </svg>
);
export const IconFriends = (p: P) => (
  <svg {...line} {...p}>
    <circle cx="9" cy="8" r="3.4" />
    <path d="M2.8 20a6.2 6.2 0 0 1 12.4 0M15.5 5.2a3.2 3.2 0 0 1 0 5.9M18 14.8a6 6 0 0 1 3.2 5.2" />
  </svg>
);
export const IconStopwatch = (p: P) => (
  <svg {...line} {...p}>
    <circle cx="12" cy="13.5" r="7.5" />
    <path d="M12 13.5l3-3M9.5 2.5h5M12 2.5V6" />
  </svg>
);

/** One of the loading screen's buildings, standing on `y`. */
type Kind = 'house' | 'shop' | 'flats' | 'tower' | 'tree';
const SIZE: Record<Kind, [number, number]> = {
  house: [50, 48],
  shop: [56, 44],
  flats: [42, 86],
  tower: [44, 118],
  tree: [24, 36],
};
function Toy(p: { kind: Kind; x: number; y: number; k?: number; fill?: string }) {
  const [w, h] = SIZE[p.kind];
  const k = p.k ?? 1;
  return <use href={`#bt-${p.kind}`} x={p.x} y={p.y - h * k} width={w * k} height={h * k} fill={p.fill} />;
}

/** Play: a little town on its hill. */
export function PlayArt() {
  return (
    <svg viewBox="0 0 120 72" preserveAspectRatio="xMidYMax meet">
      <ellipse cx="60" cy="84" rx="92" ry="26" fill="#8ed06b" />
      <Toy kind="tree" x={8} y={64} k={0.62} />
      <Toy kind="tower" x={57} y={62} k={0.5} fill="#ffc531" />
      <Toy kind="flats" x={78} y={63} k={0.5} fill="#fffdf8" />
      <Toy kind="house" x={24} y={63} k={0.72} fill="#ef5b43" />
      <Toy kind="tree" x={99} y={65} k={0.62} />
    </svg>
  );
}

/** A toy person: a peg with a face. */
function Peg(p: { x: number; y: number; k?: number; fill: string }) {
  return (
    <g transform={`translate(${p.x} ${p.y}) scale(${p.k ?? 1})`}>
      <path d="M-13 0v-13a13 13 0 0 1 26 0V0z" fill={p.fill} />
      <circle cy="-33" r="12" fill="#ffdcb8" />
      <path d="M-12-34a12 12 0 0 1 24 0q-12-5-24 0z" fill="#17324a" />
      <circle cx="-4" cy="-31" r="1.6" fill="#17324a" />
      <circle cx="4" cy="-31" r="1.6" fill="#17324a" />
      <path d="M-3.5-27q3.5 3 7 0" fill="none" stroke="#17324a" stroke-width="1.6" stroke-linecap="round" />
    </g>
  );
}

/** Multiplayer: three toy people side by side. */
export function FriendsArt() {
  return (
    <svg viewBox="0 0 120 72" preserveAspectRatio="xMidYMax meet">
      <ellipse cx="60" cy="84" rx="92" ry="26" fill="#a58cf0" />
      <Peg x={29} y={66} k={0.95} fill="#5fd3c2" />
      <Peg x={91} y={66} k={0.95} fill="#ff8558" />
      <Peg x={60} y={70} k={1.25} fill="#ffc531" />
    </svg>
  );
}

/** Create: building blocks, half stacked. */
export function CreateArt() {
  return (
    <svg viewBox="0 0 120 72" preserveAspectRatio="xMidYMax meet">
      <ellipse cx="60" cy="84" rx="92" ry="26" fill="#ffb469" />
      <g stroke-linejoin="round" stroke-width="3">
        <path d="M27 40h27v27H27z" fill="#ffc531" stroke="#ffc531" />
        <path d="M27 40h27v9H27z" fill="#ffdc7d" />
        <path d="M59 40h30v27H81a7 7 0 0 0-14 0h-8z" fill="#3f9fe0" stroke="#3f9fe0" />
        <path d="M59 40h30v7H59z" fill="#7cc2ee" />
        <path d="M37 35L58 12l21 23z" fill="#ef5b43" stroke="#ef5b43" />
      </g>
      <g transform="rotate(14 101 52)">
        <path d="M96 32h11v29H96z" fill="#5bb374" />
        <path d="M96 61h11l-5.5 9z" fill="#ffe7c4" />
        <path d="M99.8 67.2h3.4l-1.7 2.8z" fill="#17324a" />
        <path d="M96 27.5q0-3 3-3h5q3 0 3 3V32H96z" fill="#fffdf8" />
      </g>
    </svg>
  );
}

/** Small numbers from a city's name, the same each time. */
function* dice(name: string): Generator<number, never> {
  let h = 7;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  for (;;) {
    h = (h * 1103515245 + 12345) >>> 0;
    yield (h >>> 8) / 2 ** 24;
  }
}

const FILLS = ['#ef5b43', '#ffc531', '#4f9bd6', '#7a5bd0', '#fffdf8', '#5fb98a', '#ef7f5a'];

/** A town the size of a city, for one with no picture of its own here: taller as it grows. */
export function TownPicture(p: { name: string; population: number }) {
  const next = dice(p.name);
  const roll = () => next.next().value;
  // 0 a few houses, 1 flats among them, 2 a town of towers.
  const size = Math.min(2, Math.max(0, Math.log10(Math.max(1, p.population)) / 1.6 - 1));
  const row: JSX.Element[] = [];
  for (let layer = 0; layer < 2; layer++) {
    const back = layer === 0;
    for (let x = back ? -14 : -6; x < 440;) {
      const r = roll();
      const kind: Kind =
        r < 0.22
          ? 'tree'
          : r < 0.22 + size * 0.24
            ? 'tower'
            : r < 0.3 + size * 0.36
              ? 'flats'
              : r < 0.85
                ? 'house'
                : 'shop';
      const k = (back ? 0.62 : 0.85) * (0.9 + roll() * 0.2);
      row.push(
        <g opacity={back ? 0.55 : 1}>
          <Toy kind={kind} x={x} y={back ? 92 : 106} k={k} fill={FILLS[Math.floor(roll() * FILLS.length)]!} />
        </g>,
      );
      x += SIZE[kind][0] * k + 2 + roll() * (22 - size * 9);
    }
  }
  return (
    <svg viewBox="0 0 432 176" preserveAspectRatio="xMidYMid slice">
      <path d="M0 0h432v176H0z" fill="#9fd6f2" />
      <circle cx="366" cy="34" r="15" fill="#fff3c4" />
      <path d="M0 78Q90 44 200 72T432 60V176H0z" fill="#a7d3a6" />
      <path d="M0 92Q160 78 300 92T432 90V176H0z" fill="#8ec583" />
      {row}
    </svg>
  );
}
