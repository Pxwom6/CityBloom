import type { ComponentChildren, JSX } from 'preact';
import type { AnimalId, ZooPart } from '../data/zoo';

/** The zoo's animals as faces, for their buttons and cards: a few round shapes each, on a 32 × 32 square. */

const INK = '#33291f';
const eyes = (x: number, y: number, r = 1.5) => (
  <g fill={INK}>
    <circle cx={16 - x} cy={y} r={r} />
    <circle cx={16 + x} cy={y} r={r} />
    <g fill="#fff">
      <circle cx={16 - x + r * 0.35} cy={y - r * 0.4} r={r * 0.36} />
      <circle cx={16 + x + r * 0.35} cy={y - r * 0.4} r={r * 0.36} />
    </g>
  </g>
);
const smile = (y: number, w = 2.4) => (
  <path
    d={`M${16 - w} ${y}q${w / 2} ${w * 0.6} ${w} 0q${w / 2} ${w * 0.6} ${w} 0`}
    fill="none"
    stroke={INK}
    stroke-width="1"
    stroke-linecap="round"
  />
);
const pair = (x: number, draw: (s: 1 | -1) => ComponentChildren) => (
  <>
    <g transform={`translate(${16 - x} 0)`}>{draw(-1)}</g>
    <g transform={`translate(${16 + x} 0)`}>{draw(1)}</g>
  </>
);

const FACES: Record<AnimalId, () => JSX.Element> = {
  penguin: () => (
    <>
      <ellipse cx="16" cy="16.5" rx="11.5" ry="12.5" fill="#2f3b52" />
      <path
        d="M16 9.5C12 6 6.5 9.5 7.6 16.5 8.5 23 12 26.5 16 26.5s7.5-3.5 8.4-10C25.5 9.5 20 6 16 9.5z"
        fill="#fff"
      />
      {eyes(4.2, 14.6, 1.7)}
      <path d="M12.8 18h6.4L16 22z" fill="#f59f1d" />
      <ellipse cx="9.8" cy="19" rx="1.7" ry="1.1" fill="#f7a8a0" />
      <ellipse cx="22.2" cy="19" rx="1.7" ry="1.1" fill="#f7a8a0" />
    </>
  ),
  kangaroo: () => (
    <>
      {pair(5.6, (s) => (
        <g transform={`rotate(${s * 12} 0 11)`}>
          <ellipse cx="0" cy="7.5" rx="3" ry="7" fill="#c4683a" />
          <ellipse cx="0" cy="8" rx="1.5" ry="4.8" fill="#f3c9a8" />
        </g>
      ))}
      <ellipse cx="16" cy="17.5" rx="8.5" ry="7.8" fill="#c4683a" />
      <ellipse cx="16" cy="23" rx="5.6" ry="6.3" fill="#f0c7a2" />
      {eyes(5, 16.5, 1.7)}
      <ellipse cx="16" cy="21.5" rx="2.4" ry="1.7" fill={INK} />
      {smile(25, 2)}
    </>
  ),
  turtle: () => (
    <>
      <path d="M5 19C5 9.5 10 5.5 16 5.5S27 9.5 27 19z" fill="#4f9a55" />
      <path d="M11 11.5l5-3 5 3v5.5l-5 2.5-5-2.5z" fill="#8fce74" />
      <path d="M5 19h22v1.8a1.7 1.7 0 0 1-1.7 1.7H6.7A1.7 1.7 0 0 1 5 20.8z" fill="#e9d9a0" />
      <circle cx="16" cy="22" r="6.8" fill="#a8d99a" />
      {eyes(3.1, 21, 1.5)}
      {smile(24.5, 2.2)}
    </>
  ),
  flamingo: () => (
    <>
      <path
        d="M22 30C28.5 24 21 20.5 18.5 17"
        fill="none"
        stroke="#f78fb0"
        stroke-width="5"
        stroke-linecap="round"
      />
      <circle cx="14.5" cy="12.5" r="8" fill="#f78fb0" />
      <path d="M8.5 11.5C3.5 12.5 2.5 17 4 21.5c3.5-.5 6.5-3 7-6.5z" fill="#fff3ea" />
      <path d="M3.3 17.5C2.9 19 3.3 20.5 4 21.5c2.2-.3 4.2-1.4 5.5-3.1z" fill={INK} />
      <circle cx="13.5" cy="11.2" r="1.9" fill={INK} />
      <circle cx="14.2" cy="10.5" r=".7" fill="#fff" />
      <path d="M19 6.5q3-3 5-1.5-1 3-4 3.5z" fill="#e8628f" />
    </>
  ),
  lion: () => (
    <>
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
        const a = (i / 10) * Math.PI * 2;
        return (
          <circle key={i} cx={16 + 9.2 * Math.cos(a)} cy={16.5 + 9.2 * Math.sin(a)} r="4.6" fill="#a9572b" />
        );
      })}
      {pair(6.5, () => (
        <circle cx="0" cy="9.5" r="2.8" fill="#f4bd55" />
      ))}
      <circle cx="16" cy="17" r="8.8" fill="#f4bd55" />
      <ellipse cx="16" cy="21" rx="5" ry="3.9" fill="#fff0d3" />
      {eyes(4, 15.5, 1.7)}
      <path d="M13.9 18.5h4.2L16 21z" fill="#7c3d22" />
      {smile(22, 2.2)}
    </>
  ),
  monkey: () => (
    <>
      {pair(10.5, () => (
        <>
          <circle cx="0" cy="16" r="4.2" fill="#7d5236" />
          <circle cx="0" cy="16" r="2.3" fill="#f0c7a2" />
        </>
      ))}
      <circle cx="16" cy="16" r="10.2" fill="#7d5236" />
      <path
        d="M16 11.5c-3-3-8-1.5-8 3 0 2 .8 3 1.8 3.8C9 22.5 12 25.5 16 25.5s7-3 6.2-7.2c1-.8 1.8-1.8 1.8-3.8 0-4.5-5-6-8-3z"
        fill="#f0c7a2"
      />
      {eyes(3.9, 14.8, 1.7)}
      <ellipse cx="16" cy="18.3" rx="1.5" ry="1" fill="#7d5236" />
      <path d="M12.5 20.8q3.5 3.5 7 0" fill="none" stroke={INK} stroke-width="1.1" stroke-linecap="round" />
    </>
  ),
  giraffe: () => (
    <>
      {pair(3.5, (s) => (
        <g transform={`rotate(${s * 8} 0 10)`}>
          <rect x="-1" y="3.5" width="2" height="6" fill="#e6a93c" />
          <circle cx="0" cy="3.6" r="2" fill="#7a4a2a" />
        </g>
      ))}
      {pair(9, (s) => (
        <ellipse cx="0" cy="12" rx="4" ry="2.3" fill="#e6a93c" transform={`rotate(${s * -18} 0 12)`} />
      ))}
      <path
        d="M9 13.5C9 9.5 12 8 16 8s7 1.5 7 5.5c0 3-1.5 5-1.5 8a5.5 5.5 0 0 1-11 0c0-3-1.5-5-1.5-8z"
        fill="#f5c65b"
      />
      <circle cx="16" cy="10.8" r="1.9" fill="#c67d32" />
      <ellipse cx="16" cy="23.3" rx="6" ry="5.2" fill="#fbe6bb" />
      {eyes(4.6, 15.2, 1.7)}
      <circle cx="13.9" cy="22" r=".8" fill="#7a4a2a" />
      <circle cx="18.1" cy="22" r=".8" fill="#7a4a2a" />
      {smile(24.8, 2.2)}
    </>
  ),
  echidna: () => (
    <>
      <path
        d="M16 2l2.5 4.5L23 4l.5 5 5-.5-2 4.7 4 2.8-4.5 2.5L28 23H4l2-4.5L1.5 16l4-2.8-2-4.7 5 .5L9 4l4.5 2.5z"
        fill="#6d4a30"
      />
      <path
        d="M16 6l2 3.5 3.5-1.5.5 4 4 .3-1.8 3.4 2.3 3.3H5.5l2.3-3.3L6 12.3l4-.3.5-4L14 9.5z"
        fill="#e6c388"
      />
      <circle cx="16" cy="19.5" r="8" fill="#a87a52" />
      {eyes(4, 18, 1.5)}
      <path d="M13.8 20.5h4.4L17 28.5a1 1 0 0 1-2 0z" fill="#5a3d28" />
    </>
  ),
  capybara: () => (
    <>
      {pair(7, () => (
        <ellipse cx="0" cy="9.5" rx="2.1" ry="2.4" fill="#8a5a36" />
      ))}
      <path
        d="M7.5 14c0-4.5 3.5-6.5 8.5-6.5s8.5 2 8.5 6.5c0 2-.5 3.5-.5 6 0 4.5-3 7-8 7s-8-2.5-8-7c0-2.5-.5-4-.5-6z"
        fill="#b57e4e"
      />
      <path d="M9.5 20.5c0-2.5 2.5-4 6.5-4s6.5 1.5 6.5 4-2 5.5-6.5 5.5-6.5-3-6.5-5.5z" fill="#8f6040" />
      <path
        d="M8.6 13.8q1.7-1.2 3.3 0M20.1 13.8q1.7-1.2 3.3 0"
        stroke={INK}
        stroke-width="1.3"
        fill="none"
        stroke-linecap="round"
      />
      <ellipse cx="13.7" cy="19" rx="1" ry=".8" fill={INK} />
      <ellipse cx="18.3" cy="19" rx="1" ry=".8" fill={INK} />
      {smile(22.5, 2)}
      <circle cx="16" cy="5" r="3.3" fill="#f7941d" />
      <path d="M16 2.2q1.5-1.7 3-1-.5 1.7-3 1z" fill="#4f9a55" />
    </>
  ),
  elephant: () => (
    <>
      {pair(9.5, () => (
        <>
          <ellipse cx="0" cy="14" rx="6" ry="7.5" fill="#8d9fb0" />
          <ellipse cx="0" cy="14.5" rx="3.9" ry="5.3" fill="#f3b9bd" />
        </>
      ))}
      <circle cx="16" cy="13.5" r="8.2" fill="#a3b4c3" />
      <path d="M13 17h6l-.4 8.5q0 2.5 2.9 1.8.8 2.6-2 2.9-5.7.5-5.9-4.4z" fill="#a3b4c3" />
      <path d="M13.5 21h5M13.7 23.7h4.7" stroke="#8d9fb0" stroke-width="1" />
      {eyes(4, 13, 1.6)}
      <path d="M11.8 18.5q-1.3 2.7.2 3.9l1.2-3z" fill="#fff" />
      <path d="M20.2 18.5q1.3 2.7-.2 3.9l-1.2-3z" fill="#fff" />
    </>
  ),
  koala: () => (
    <>
      {pair(9.3, () => (
        <>
          <circle cx="0" cy="10.5" r="5.7" fill="#9aa3ad" />
          <circle cx="0" cy="11" r="3.4" fill="#f6dfe0" />
        </>
      ))}
      <circle cx="16" cy="17.5" r="9.8" fill="#b3bbc4" />
      {eyes(5, 16, 1.6)}
      <ellipse cx="16" cy="19" rx="2.5" ry="4" fill={INK} />
      {smile(24, 1.8)}
    </>
  ),
  panda: () => (
    <>
      {pair(8.3, () => (
        <circle cx="0" cy="7.8" r="4.3" fill={INK} />
      ))}
      <circle cx="16" cy="17" r="11.2" fill="#fff" stroke="#e3ded6" stroke-width=".6" />
      {pair(4.8, (s) => (
        <ellipse cx="0" cy="16" rx="2.9" ry="3.7" fill={INK} transform={`rotate(${s * -22} 0 16)`} />
      ))}
      {pair(4.5, () => (
        <circle cx="0" cy="15.7" r="1.1" fill="#fff" />
      ))}
      <ellipse cx="16" cy="20.5" rx="2" ry="1.4" fill={INK} />
      {smile(23, 2.2)}
    </>
  ),
};

/** The other pieces: the gate, the keepers' carrot, an ice cream. */
const PARTS: Record<Exclude<ZooPart, 'pen'>, () => JSX.Element> = {
  gate: () => (
    <>
      <rect x="4" y="10" width="4.5" height="18" rx="1.2" fill="#5faa4f" />
      <rect x="23.5" y="10" width="4.5" height="18" rx="1.2" fill="#5faa4f" />
      <rect x="2.5" y="8" width="27" height="8" rx="2" fill="#e0483e" />
      <path
        d="M8 10h3.4L8.2 14h3.5"
        fill="none"
        stroke="#fff"
        stroke-width="1.5"
        stroke-linejoin="round"
        stroke-linecap="round"
      />
      <circle cx="16" cy="12" r="1.9" fill="none" stroke="#fff" stroke-width="1.5" />
      <circle cx="21.6" cy="12" r="1.9" fill="none" stroke="#fff" stroke-width="1.5" />
      <path d="M8.5 28V21a7.5 7.5 0 0 1 15 0v7z" fill="#ffe9b8" />
      <path d="M12 6.5l1-4 4 1.5-4 1.5" fill="#f5b52e" />
    </>
  ),
  keeper: () => (
    <>
      <path
        d="M17.5 12.5c3 3 1 8.5-9.5 15.5-1.3.8-2.5-.4-1.7-1.7C13 15.5 14.5 9.5 17.5 12.5z"
        fill="#f7862e"
      />
      <path d="M20 10.5q6 1.5 4 8.5L5.5 28.5l-.8-1.2L13.5 9z" fill="#f7862e" />
      <path
        d="M12 15l3 2.2M9.5 20l3 2M17 14.5l2.5 2"
        stroke="#d2621a"
        stroke-width="1.2"
        stroke-linecap="round"
      />
      <path
        d="M18.5 13.5C16 8 18 4.5 20 3c1.5 2.5 1 5 .5 7C22 6.5 25 5.5 28 6c-.5 3-3 5-5.5 6 2.5-.5 4.5 0 6 1.5-2.5 2-6.5 2.5-10 0z"
        fill="#4f9a55"
      />
    </>
  ),
  snacks: () => (
    <>
      <path d="M9.5 17h13L16.8 30a.9.9 0 0 1-1.6 0z" fill="#e3a65a" />
      <path d="M12 17l6.5 8M20 17l-6.5 8" stroke="#c07f36" stroke-width="1" />
      <circle cx="12" cy="13" r="5" fill="#f78fb0" />
      <circle cx="20" cy="13" r="5" fill="#fff0d3" />
      <circle cx="16" cy="7.5" r="5" fill="#8fd3c1" />
      <circle cx="17.5" cy="3" r="1.9" fill="#e0483e" />
    </>
  ),
};

/** One of the zoo's pieces as a picture. */
export function ZooFace({ of, size }: { of: AnimalId | Exclude<ZooPart, 'pen'>; size?: number }) {
  const Draw = of in FACES ? FACES[of as AnimalId] : PARTS[of as 'gate'];
  return (
    <svg
      class="zoo-face"
      viewBox="0 0 32 32"
      aria-hidden="true"
      {...(size ? { width: size, height: size } : {})}
    >
      <Draw />
    </svg>
  );
}
