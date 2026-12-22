import type { Quality } from '../../client/settings';

/**
 * A small picture for each graphics quality (Settings): the same street corner with what that quality
 * draws more of, trees, traffic and people, then shadows and light. Drawn here as SVG, so nothing is
 * downloaded.
 */

const GROUND = 62;

interface Look {
  trees: [number, number, number][];
  cars: [number, string][];
  people: number[];
  shadows: number;
  windows: 'none' | 'plain' | 'lit';
  sun: boolean;
  hills: boolean;
}
const LOOKS: Record<Quality, Look> = {
  phone: {
    trees: [[14, 66, 1]],
    cars: [[96, '#d9483b']],
    people: [],
    shadows: 0,
    windows: 'none',
    sun: false,
    hills: false,
  },
  low: {
    trees: [
      [14, 66, 1],
      [92, 64, 0.8],
      [148, 66, 0.95],
    ],
    cars: [[96, '#d9483b']],
    people: [],
    shadows: 0,
    windows: 'plain',
    sun: false,
    hills: true,
  },
  medium: {
    trees: [
      [10, 65, 0.85],
      [22, 67, 1],
      [92, 64, 0.8],
      [148, 66, 0.95],
    ],
    cars: [
      [96, '#d9483b'],
      [38, '#f2b233'],
    ],
    people: [70],
    shadows: 0.2,
    windows: 'plain',
    sun: false,
    hills: true,
  },
  high: {
    trees: [
      [8, 64, 0.8],
      [19, 67, 1.05],
      [91, 64, 0.85],
      [141, 64, 0.8],
      [152, 67, 1.05],
    ],
    cars: [
      [100, '#d9483b'],
      [36, '#f2b233'],
      [138, '#3d8bfd'],
    ],
    people: [64, 72, 124],
    shadows: 0.32,
    windows: 'lit',
    sun: true,
    hills: true,
  },
};

/** A block seen a little from its right: its front, its darker side and its roof. */
function block(x: number, w: number, h: number, wall: string, roof: string, l: Look): string {
  const top = GROUND + 2 - h;
  const s = 7;
  let out = '';
  if (l.shadows)
    out += `<path d="M${x + w} ${GROUND + 2}h${s}l${h * 0.42} 7H${x + w * 0.4 + 5}z" fill="#1d3a22" opacity="${l.shadows}"/>`;
  out +=
    `<path d="M${x + w} ${top}l${s}-5v${h}l-${s} 5z" fill="${wall}"/>` +
    `<path d="M${x + w} ${top}l${s}-5v${h}l-${s} 5z" fill="#13202c" opacity=".24"/>` +
    `<path d="M${x} ${top}l${s}-5h${w}l-${s} 5z" fill="${roof}"/>` +
    `<path d="M${x} ${top}h${w}v${h}H${x}z" fill="${wall}"/>`;
  if (l.windows === 'none') return out;
  const cols = Math.max(2, Math.floor(w / 7));
  const gap = w / cols;
  for (let y = top + 4, r = 0; y < GROUND - 5; y += 7, r++)
    for (let c = 0; c < cols; c++) {
      const lit = l.windows === 'lit' && (r * 3 + c * 5 + x) % 4 === 0;
      out += `<path d="M${(x + gap * (c + 0.5) - 1.7).toFixed(1)} ${y}h3.4v3.8h-3.4z" fill="${lit ? '#ffd978' : '#42607a'}"/>`;
    }
  return out;
}

const tree = ([x, y, s]: [number, number, number], l: Look) =>
  (l.shadows
    ? `<ellipse cx="${x + 6 * s}" cy="${y + 1}" rx="${8 * s}" ry="${2.2 * s}" fill="#1d3a22" opacity="${l.shadows}"/>`
    : '') +
  `<path d="M${x - 1} ${y - 6 * s}h2v${6 * s}h-2z" fill="#7a5230"/>` +
  `<circle cx="${x}" cy="${y - 10 * s}" r="${6.4 * s}" fill="#3f8f45"/>` +
  (l.shadows ? `<circle cx="${x - 1.8 * s}" cy="${y - 11.8 * s}" r="${3.8 * s}" fill="#5fb055"/>` : '');

const car = ([x, colour]: [number, string], l: Look) =>
  (l.shadows
    ? `<ellipse cx="${x + 8}" cy="87.5" rx="10" ry="1.8" fill="#10161d" opacity="${l.shadows + 0.1}"/>`
    : '') +
  `<path d="M${x} 80.5h2l2.5-4h7l2.5 4h2v5.5h-16z" fill="${colour}"/>` +
  `<path d="M${x + 4} 80.5l1.3-2.5h5.4l1.3 2.5z" fill="#d8ecf8"/>` +
  `<circle cx="${x + 3.6}" cy="86.5" r="1.9" fill="#1f272f"/><circle cx="${x + 12.4}" cy="86.5" r="1.9" fill="#1f272f"/>`;

const person = (x: number, i: number) =>
  `<path d="M${x} 69.5v4.5" stroke="${['#c0392b', '#2f86c9', '#7a5bd0'][i % 3]}" stroke-width="2.2" stroke-linecap="round"/>` +
  `<circle cx="${x}" cy="67.3" r="1.4" fill="#e8b78f"/>`;

function draw(l: Look): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 96" preserveAspectRatio="xMidYMax slice">` +
    `<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="${l.sun ? '#8cc8ee' : '#bcdcf0'}"/>` +
    `<stop offset="1" stop-color="${l.sun ? '#fdf0cf' : '#e9f3f3'}"/></linearGradient>` +
    `<radialGradient id="g"><stop stop-color="#fff6cf"/><stop offset=".25" stop-color="#ffe89a" stop-opacity=".8"/>` +
    `<stop offset="1" stop-color="#ffe89a" stop-opacity="0"/></radialGradient></defs>` +
    `<path d="M0 0h160v96H0z" fill="url(#s)"/>` +
    (l.sun ? `<circle cx="128" cy="20" r="26" fill="url(#g)"/>` : '') +
    (l.hills ? `<path d="M0 58q22-16 46-7t44-3 38 1 32-6v20H0z" fill="#a9cfa0"/>` : '') +
    `<path d="M0 ${GROUND - 4}h160v40H0z" fill="${l.sun ? '#86bf56' : '#93c463'}"/>` +
    block(32, 22, 44, '#7fa3c4', '#a9c4da', l) +
    block(62, 20, 26, '#e0855c', '#a94f33', l) +
    block(102, 26, 34, '#f0dfbd', '#d2b683', l) +
    l.trees.map((t) => tree(t, l)).join('') +
    l.people.map(person).join('') +
    `<path d="M0 75.5h160v14H0z" fill="#58626d"/><path d="M0 74.3h160v1.6H0z" fill="#d9d5c8"/>` +
    `<path d="M4 82.5h160" stroke="#f3efe2" stroke-width="1.1" stroke-dasharray="7 7"/>` +
    l.cars.map((c) => car(c, l)).join('') +
    `</svg>`
  );
}

const made = new Map<Quality, string>();

/** The picture's address, for an `<img>`. */
export function qualityPicture(q: Quality): string {
  let url = made.get(q);
  if (!url) made.set(q, (url = `data:image/svg+xml,${encodeURIComponent(draw(LOOKS[q]))}`));
  return url;
}
