import { seasonOf, type ClimateId, type Season } from '../../data/climate';
import { dateOf } from '../../sim/time';

/**
 * A saved city's picture for its card (the menu refresh): a toy town on a tray, drawn from what the
 * save's listing already knows. The name lays its streets out and picks its roofs, so every save of a
 * town is plainly the same town; its residents say how much of it is built and how tall; its date gives
 * the season and the light, and its climate what grows there. A drawing, not a photograph: nothing is read from the save itself.
 *
 * An SVG as text (no page, no canvas), so a list of fifty saves costs fifty small images.
 */
export interface CityLook {
  cityName: string;
  population: number;
  tick: number;
  climate?: ClimateId;
}

type RGB = readonly [number, number, number];

const W = 320;
const H = 200;
/** How much further a picture reaches at each side: more sky, the same town. */
const REACH = { card: 42, wide: 112 };
/** A card's own shape, or the wide one of a card across the screen. */
export type Shape = keyof typeof REACH;
/** Lots and streets a side, and a cell's half-width and half-height on the picture. */
const N = 8;
const A = 16.6;
const B = 7.7;
const CX = W / 2;
const TOP = 54;
/** A storey's height. */
const FLOOR = 5;

/** Steady numbers from 0 to 1 for a word: the same ones each time. */
function dice(word: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < word.length; i++) h = Math.imul(h ^ word.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hex = (h: string): RGB => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
];
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const css = (c: RGB) =>
  `#${c
    .map((v) =>
      Math.round(clamp(v, 0, 255))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
const mix = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

export type Light = 'night' | 'dawn' | 'day' | 'dusk';

/** What the light is like at an hour of the game's day. */
export function lightAt(hour: number): Light {
  if (hour < 5 || hour >= 21) return 'night';
  if (hour < 7) return 'dawn';
  return hour < 18 ? 'day' : 'dusk';
}

const LIGHT: Record<Light, { sky: [string, string]; tint: RGB; lit: number; shadow: number }> = {
  day: { sky: ['#bfe0f5', '#eef6ec'], tint: [1, 1, 1], lit: 0, shadow: 0.2 },
  dawn: { sky: ['#a9c8ea', '#ffe3cb'], tint: [1, 0.93, 0.88], lit: 0.3, shadow: 0.16 },
  dusk: { sky: ['#7f86c4', '#ffc08a'], tint: [0.94, 0.78, 0.74], lit: 0.65, shadow: 0.2 },
  night: { sky: ['#16213f', '#3a4d7c'], tint: [0.42, 0.5, 0.74], lit: 0.85, shadow: 0.22 },
};
const GROUND: Record<Season, { grass: string; lawn: string; leaves: string[]; pine: string }> = {
  spring: { grass: '#8cc75f', lawn: '#9bd270', leaves: ['#6cb04c', '#f3b6cf', '#7fc057'], pine: '#3f8a52' },
  summer: { grass: '#7fb94f', lawn: '#90c65f', leaves: ['#4f9440', '#5fa348', '#48893d'], pine: '#37774a' },
  autumn: { grass: '#a9b257', lawn: '#b7bd66', leaves: ['#d98a35', '#c8652f', '#e0ab3f'], pine: '#4b7a49' },
  winter: { grass: '#e6edf1', lawn: '#f1f5f7', leaves: ['#a8a59d', '#b8b3a8', '#9d9c97'], pine: '#5b8a72' },
};
/** The two lands without a winter (City Life): the same ground all year, and trees of their own. */
const WARM: Partial<Record<ClimateId, { ground: (typeof GROUND)[Season]; tree: 'cactus' | 'palm' }>> = {
  arid: {
    ground: {
      grass: '#e6c48e',
      lawn: '#c3c178',
      leaves: ['#8f9c52', '#a5a75e', '#7e9049'],
      pine: '#5c9150',
    },
    tree: 'cactus',
  },
  tropical: {
    ground: {
      grass: '#7cc257',
      lawn: '#8ecd64',
      leaves: ['#3f9d4a', '#55b052', '#2f8a45'],
      pine: '#38994c',
    },
    tree: 'palm',
  },
};
const ROOFS = ['#d1603d', '#c9493f', '#4c7fa8', '#3f8f88', '#d99a35', '#8a6bb0', '#7a5a48', '#5f7d4f'];
const WALLS = ['#fbf3e4', '#f6e6cf', '#eef0ec', '#f3dcc9', '#dfe9ee'];
const BLOCKS = ['#e3c9a4', '#d99f7c', '#c7d3da', '#e9dcc3', '#b9c7a8', '#d7b8b0'];
const TOWERS = ['#5b87ad', '#7fa9c4', '#4d6f93', '#a9bfcc', '#c9ad84', '#6b9a9c'];
const GLASS: RGB = hex('#5b7f9c');
const LAMP: RGB = hex('#ffd873');
const SNOW: RGB = hex('#fbfdff');

type P2 = readonly [number, number];

/** How built-up a town of so many people is: lots taken (0 to 1), and how far its middle has grown up. */
export function townSize(population: number): { built: number; tall: number } {
  if (!(population > 0)) return { built: 0, tall: 0 };
  const l = Math.log10(population);
  return { built: clamp((l - 0.6) / 3.8, 0.06, 0.92), tall: clamp((l - 2.4) / 2.7) };
}

function draw(s: CityLook, shape: Shape = 'card'): string {
  const pad = REACH[shape];
  const name = s.cityName.trim().toLowerCase() || 'citybloom';
  const roll = dice(name);
  const date = dateOf(s.tick);
  const season = seasonOf(date.month);
  const lightName = lightAt(date.hour);
  const light = LIGHT[lightName];
  const warm = s.climate && WARM[s.climate];
  const land = warm ? warm.ground : GROUND[season];
  const winter = season === 'winter' && !warm;
  const { built, tall } = townSize(s.population);

  const col = (c: string | RGB, k = 1): string => {
    const v = typeof c === 'string' ? hex(c) : c;
    return css([v[0] * k * light.tint[0], v[1] * k * light.tint[1], v[2] * k * light.tint[2]]);
  };
  /** A point of the town (cells, and height in picture units) on the picture. */
  const at = (x: number, y: number, z = 0): P2 => [CX + (x - y) * A, TOP + (x + y) * B - z];
  const num = (v: number) => String(Math.round(v * 10) / 10);
  const path = (...ps: P2[]) => `M${ps.map((p) => `${num(p[0])} ${num(p[1])}`).join('L')}z`;
  const out: string[] = [];
  const fill = (d: string, c: string, more = '') => out.push(`<path d="${d}" fill="${c}"${more}/>`);

  // ——— The plan: two streets each way (their places come from the name), the avenue from the west ———
  const plans: readonly (readonly number[])[] = [
    [2, 5],
    [1, 5],
    [2, 6],
    [1, 4],
  ];
  const cols = plans[Math.floor(roll() * plans.length)]!;
  const rows = plans[Math.floor(roll() * plans.length)]!;
  const avenue = rows[roll() < 0.5 ? 0 : 1]!;
  const middle = cols[roll() < 0.5 ? 0 : 1]!;
  const roofs = [0, 1, 2].map(() => ROOFS[Math.floor(roll() * ROOFS.length)]!);
  const isRoad = (x: number, y: number) => cols.includes(x) || rows.includes(y);

  /** The lots in the order the town takes them: outwards from the crossroads, a little unevenly. */
  const lots: { x: number; y: number; far: number; r: number; r2: number; r3: number }[] = [];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      if (isRoad(x, y)) continue;
      const far = Math.hypot(x - middle, (y - avenue) * 1.1) + roll() * 1.5;
      lots.push({ x, y, far, r: roll(), r2: roll(), r3: roll() });
    }
  lots.sort((a, b) => a.far - b.far);
  const taken = Math.round(built * lots.length);
  const spires = 1 + Math.floor(roll() * 3);
  const parkAt = 4 + Math.floor(roll() * 3);

  // ——— The sky ———
  const [skyTop, skyFoot] = light.sky;
  out.push(
    `<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="${skyTop}"/><stop offset="1" stop-color="${skyFoot}"/></linearGradient>` +
      `<radialGradient id="e"><stop offset=".55" stop-color="#10202e" stop-opacity=".2"/><stop offset="1" stop-color="#10202e" stop-opacity="0"/></radialGradient>` +
      `<clipPath id="g"><path d="${path(at(0, 0), at(N, 0), at(N, N), at(0, N))}"/></clipPath></defs>` +
      `<rect x="${-pad}" width="${W + pad * 2}" height="${H}" fill="url(#s)"/>`,
  );
  if (lightName === 'night') {
    for (let i = 0; i < 26; i++)
      out.push(
        `<circle cx="${num(roll() * (W + pad * 2) - pad)}" cy="${num(roll() * 95)}" r="${num(0.5 + roll() * 0.6)}" fill="#fff" opacity="${num(0.4 + roll() * 0.5)}"/>`,
      );
    out.push(
      `<circle cx="${262 + pad / 2}" cy="32" r="12" fill="#fdf3cf"/><circle cx="${257 + pad / 2}" cy="29" r="10.5" fill="#1d2a4c"/>`,
    );
  } else {
    if (lightName !== 'day')
      out.push(
        `<circle cx="${lightName === 'dawn' ? 52 : 268}" cy="58" r="15" fill="#fff3d2" opacity=".85"/>`,
      );
    const puff = lightName === 'dusk' ? '#ffe2d2' : '#ffffff';
    const cloud = (x: number, y: number, k: number) =>
      out.push(
        `<g transform="translate(${num(x)} ${num(y)}) scale(${k})" fill="${puff}" opacity=".9"><circle r="7"/><circle cx="8" cy="1.5" r="5"/><circle cx="-8" cy="1.8" r="4.6"/><rect x="-12" y="1" width="25" height="5.6" rx="2.8"/></g>`,
      );
    cloud(34 - pad * 0.6 + roll() * 26, 32 + roll() * 12, 1);
    cloud(258 + pad * 0.6 + roll() * 28, 24 + roll() * 14, 0.8);
  }

  // ——— The block of land on its tray ———
  const foot = 11;
  const lip = 0.32;
  out.push(
    `<ellipse cx="${CX}" cy="${num(TOP + N * B + 24)}" rx="${num(N * A * 1.06)}" ry="${num(N * B * 0.86)}" fill="url(#e)"/>`,
  );
  const tray = (z: number, k: string, f: number) =>
    fill(
      path(at(-lip, -lip, z), at(N + lip, -lip, z), at(N + lip, N + lip, z), at(-lip, N + lip, z)),
      col(k, f),
    );
  tray(-foot - 4, '#a9713f', 0.86);
  tray(-foot, '#c98f58', 1);
  const cut = (z0: number, z1: number, c: string) => {
    fill(path(at(0, N, z0), at(N, N, z0), at(N, N, z1), at(0, N, z1)), col(c, 0.98));
    fill(path(at(N, 0, z0), at(N, N, z0), at(N, N, z1), at(N, 0, z1)), col(c, 0.78));
  };
  cut(0, -foot, '#8c8279');
  cut(0, -8, '#a9794d');
  cut(0, -4.2, warm ? '#cf9c63' : '#6d4f36');
  fill(path(at(0, 0), at(N, 0), at(N, N), at(0, N)), col(land.grass));

  // ——— The ground of each lot, then the streets ———
  /** How grown-up a taken lot is: 0 a cottage, 1 a tower. */
  const grown = (i: number) => {
    const l = lots[i]!;
    // The lots nearest the eye stay lower, so they don't hide the town behind them.
    const near = clamp((l.x + l.y - 8) / 6);
    return clamp(tall * 1.22 - (i / lots.length) * 0.8 - near * 0.3 + (l.r - 0.5) * 0.16);
  };
  type Kind = 'house' | 'shop' | 'flats' | 'tower' | 'works' | 'park' | 'spire' | 'wild';
  const kind = new Map<string, { i: number; kind: Kind; g: number }>();
  lots.forEach((l, i) => {
    const g = grown(i);
    let k: Kind = 'wild';
    if (i < taken) {
      if (i === parkAt && s.population >= 200) k = 'park';
      else if (i === spires && s.population >= 400) k = 'spire';
      else if (l.r2 < 0.16 && i > lots.length * 0.45 && s.population >= 800) k = 'works';
      else if (g < 0.16) k = l.r3 < 0.2 && s.population >= 120 ? 'shop' : 'house';
      else if (g < 0.62) k = 'flats';
      else k = 'tower';
    }
    kind.set(`${l.x},${l.y}`, { i, kind: k, g });
  });
  let lawns = '';
  let paved = '';
  for (const l of lots) {
    const k = kind.get(`${l.x},${l.y}`)!.kind;
    if (k === 'wild') continue;
    const d = path(
      at(l.x + 0.05, l.y + 0.05),
      at(l.x + 0.95, l.y + 0.05),
      at(l.x + 0.95, l.y + 0.95),
      at(l.x + 0.05, l.y + 0.95),
    );
    if (k === 'house' || k === 'park' || k === 'spire') lawns += d;
    else paved += d;
  }
  if (lawns) fill(lawns, col(land.lawn));
  if (paved) fill(paved, col('#d5d0c4'));
  // Streets reach as far as the houses do; the avenue always comes in from the edge.
  const reach = (axis: 'x' | 'y', line: number): [number, number] | null => {
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < taken; i++) {
      const l = lots[i]!;
      const across = axis === 'x' ? l.y : l.x;
      const along = axis === 'x' ? l.x : l.y;
      if (Math.abs(across - line) > 1) continue;
      lo = Math.min(lo, along);
      hi = Math.max(hi, along + 1);
    }
    return hi > lo ? [lo, hi] : null;
  };
  let tar = '';
  let lines = '';
  const street = (axis: 'x' | 'y', line: number, from: number, to: number) => {
    const p = (a: number, b: number) => (axis === 'x' ? at(a, b) : at(b, a));
    tar += path(p(from, line + 0.17), p(to, line + 0.17), p(to, line + 0.83), p(from, line + 0.83));
    for (let a = from + 0.2; a < to - 0.3; a += 0.62)
      lines += path(p(a, line + 0.47), p(a + 0.3, line + 0.47), p(a + 0.3, line + 0.53), p(a, line + 0.53));
  };
  for (const y of rows) {
    const r = reach('x', y);
    if (y === avenue) street('x', y, 0, Math.max(middle + 1, r?.[1] ?? 0));
    else if (r && built > 0.3) street('x', y, Math.min(r[0], middle), Math.max(r[1], middle + 1));
  }
  for (const x of cols) {
    const r = reach('y', x);
    if (r && (x === middle || built > 0.3))
      street('y', x, Math.min(r[0], avenue), Math.max(r[1], avenue + 1));
  }
  fill(tar, col('#6f7780'));
  fill(lines, col('#f3efe2'), ' opacity=".85"');

  // ——— What stands on it, from the back forwards ———
  let shade = '';
  const parts: { deep: number; make: () => void }[] = [];
  const shadow = (x: number, y: number, w: number, d: number, h: number) => {
    const k = h * 0.022;
    shade += path(
      at(x, y + d),
      at(x, y),
      at(x + k, y - k),
      at(x + w + k, y - k),
      at(x + w + k, y + d - k),
      at(x + w, y + d),
    );
  };
  const roofTop = (c: string) => (winter ? col(SNOW, 0.98) : col(c, 1.08));
  /** A box: its left side in the light, its right side in shade, and its top. */
  const box = (x: number, y: number, w: number, d: number, z: number, h: number, c: string, top = c) => {
    fill(
      path(at(x, y + d, z), at(x + w, y + d, z), at(x + w, y + d, z + h), at(x, y + d, z + h)),
      col(c, 0.98),
    );
    fill(
      path(at(x + w, y, z), at(x + w, y + d, z), at(x + w, y + d, z + h), at(x + w, y, z + h)),
      col(c, 0.76),
    );
    fill(
      path(at(x, y, z + h), at(x + w, y, z + h), at(x + w, y + d, z + h), at(x, y + d, z + h)),
      roofTop(top),
    );
  };
  /** Windows over a box's two sides, some alight after dark. */
  const windows = (
    x: number,
    y: number,
    w: number,
    d: number,
    z: number,
    h: number,
    across: number,
    r: number,
  ) => {
    const floors = Math.max(1, Math.round(h / FLOOR));
    const dark: string[] = [];
    const lit: string[] = [];
    let n = Math.floor(r * 997);
    for (let f = 0; f < floors; f++)
      for (let c = 0; c < across; c++) {
        const z0 = z + (h * (f + 0.28)) / floors;
        const z1 = z + (h * (f + 0.78)) / floors;
        const a = (c + 0.2) / across;
        const b = (c + 0.8) / across;
        for (const side of [0, 1]) {
          const p = (t: number, zz: number) =>
            side === 0 ? at(x + w * t, y + d, zz) : at(x + w, y + d * (1 - t), zz);
          n = (n * 73 + 41) % 1009;
          (n / 1009 < light.lit ? lit : dark).push(path(p(a, z0), p(b, z0), p(b, z1), p(a, z1)));
        }
      }
    if (dark.length) fill(dark.join(''), col(GLASS, 0.95), ' opacity=".8"');
    if (lit.length) fill(lit.join(''), css(LAMP));
  };
  const tree = (x: number, y: number, k: number, r: number) => {
    const [px, py] = at(x, y);
    shade += path(
      at(x, y + 0.09),
      at(x, y - 0.09),
      at(x + 0.3 * k, y - 0.3 * k),
      at(x + 0.34 * k, y - 0.14 * k),
    );
    parts.push({
      deep: x + y,
      make: () => {
        /** A line as thick as a stalk, round at its ends. */
        const stalk = (d: string, c: string, wide: number) =>
          out.push(
            `<path d="${d}" fill="none" stroke="${c}" stroke-width="${num(wide)}" stroke-linecap="round"/>`,
          );
        if (warm?.tree === 'cactus' && r < 0.7) {
          const h = 11 * k;
          stalk(
            `M${num(px)} ${num(py - 1)}v${num(-h)}M${num(px)} ${num(py - h * 0.4)}h${num(-3 * k)}v${num(-h * 0.3)}M${num(px)} ${num(py - h * 0.55)}h${num(3 * k)}v${num(-h * 0.26)}`,
            col(land.pine),
            2.3 * k,
          );
        } else if (warm?.tree === 'palm' && r < 0.8) {
          const [tx, ty] = [px + 1.4 * k, py - 11 * k];
          stalk(
            `M${num(px)} ${num(py)}Q${num(px - 0.6 * k)} ${num(py - 6 * k)} ${num(tx)} ${num(ty)}`,
            col('#8a6542'),
            1.5 * k,
          );
          for (const [i, [a, b]] of [
            [-6.4, 2.6],
            [6.4, 2.6],
            [-4.6, -2],
            [4.6, -2],
            [0.4, 4.4],
          ].entries())
            stalk(
              `M${num(tx)} ${num(ty)}Q${num(tx + a! * 0.6 * k)} ${num(ty + (b! - 3.4) * k)} ${num(tx + a! * k)} ${num(ty + b! * k)}`,
              col(land.pine, i % 2 ? 0.88 : 1.08),
              1.9 * k,
            );
        } else if (r < 0.42) {
          const w = 4.2 * k;
          const h = 13 * k;
          const cone = (z: number, ww: number, hh: number, c: string) => {
            fill(
              `M${num(px - ww)} ${num(py - z)}L${num(px)} ${num(py - z - hh)}L${num(px + ww)} ${num(py - z)}z`,
              c,
            );
            fill(
              `M${num(px + ww * 0.1)} ${num(py - z)}L${num(px)} ${num(py - z - hh)}L${num(px + ww)} ${num(py - z)}z`,
              '#0b2b22',
              ' opacity=".16"',
            );
          };
          fill(`M${num(px - 0.7)} ${num(py)}h1.4v-3h-1.4z`, col('#7a5537'));
          cone(2, w, h * 0.62, col(land.pine));
          cone(h * 0.42, w * 0.74, h * 0.58, winter ? col(SNOW, 0.96) : col(land.pine, 1.12));
        } else {
          const c = land.leaves[Math.floor(r * 97) % land.leaves.length]!;
          fill(`M${num(px - 0.7)} ${num(py)}h1.4v-5h-1.4z`, col('#7a5537'));
          const q = 4.1 * k;
          out.push(
            `<circle cx="${num(px)}" cy="${num(py - 5 * k - 1.4)}" r="${num(q)}" fill="${col(c, 0.86)}"/>` +
              `<circle cx="${num(px - q * 0.24)}" cy="${num(py - 5 * k - 2.3)}" r="${num(q * 0.72)}" fill="${winter ? col(SNOW, 0.95) : col(c, 1.1)}"/>`,
          );
        }
      },
    });
  };
  const house = (
    x: number,
    y: number,
    w: number,
    d: number,
    h: number,
    wall: string,
    roof: string,
    r: number,
  ) => {
    shadow(x, y, w, d, h + 4);
    parts.push({
      deep: x + y + (w + d) / 2,
      make: () => {
        box(x, y, w, d, 0, h, wall);
        windows(x, y, w, d, 0.6, h - 1, 2, r);
        // A pitched roof along x: the far slope, the gable end, the near slope.
        const e = 0.05;
        const rise = 6.2;
        const yc = y + d / 2;
        const c = winter ? css(mix(hex(roof), SNOW, 0.8)) : roof;
        fill(
          path(
            at(x - e, y - e, h - 0.4),
            at(x + w + e, y - e, h - 0.4),
            at(x + w + e, yc, h + rise),
            at(x - e, yc, h + rise),
          ),
          col(c, 0.84),
        );
        fill(path(at(x + w, y, h), at(x + w, y + d, h), at(x + w, yc, h + rise - 0.8)), col(wall, 0.76));
        fill(
          path(
            at(x - e, y + d + e, h - 0.6),
            at(x + w + e, y + d + e, h - 0.6),
            at(x + w + e, yc, h + rise),
            at(x - e, yc, h + rise),
          ),
          col(c, 1.04),
        );
      },
    });
  };
  for (const l of lots) {
    const { kind: k, g } = kind.get(`${l.x},${l.y}`)!;
    const { x, y, r, r2, r3 } = l;
    const pick = <T>(a: readonly T[], v: number): T => a[Math.min(a.length - 1, Math.floor(v * a.length))]!;
    const deep = x + y + 1;
    if (k === 'wild') {
      const many = r < 0.3 ? 0 : r < 0.62 ? 1 : r < 0.84 ? 2 : 3;
      const spots: P2[] = [
        [0.3 + r2 * 0.3, 0.62],
        [0.7, 0.25 + r3 * 0.2],
        [0.22, 0.22],
      ];
      for (let i = 0; i < many; i++)
        tree(
          x + spots[i]![0],
          y + spots[i]![1],
          0.8 + ((r * 7 + i * 0.37) % 1) * 0.45,
          (r2 * 5 + i * 0.31) % 1,
        );
    } else if (k === 'house') {
      const wall = pick(WALLS, r2);
      const roof = roofs[Math.floor(r * 3)]!;
      if (r3 < 0.62) {
        house(x + 0.2, y + 0.16, 0.62, 0.52, 5.6 + (r > 0.5 ? 1.6 : 0), wall, roof, r2);
        if (r2 > 0.4) tree(x + 0.16, y + 0.84, 0.72, r2);
      } else {
        // Two small ones on a lot.
        house(x + 0.1, y + 0.12, 0.42, 0.42, 5, wall, roof, r2);
        house(x + 0.5, y + 0.48, 0.42, 0.42, 5.4, pick(WALLS, r3), roofs[Math.floor(r2 * 3)]!, r3);
      }
    } else if (k === 'shop') {
      const c = pick(BLOCKS, r2);
      shadow(x + 0.14, y + 0.14, 0.72, 0.66, 8);
      parts.push({
        deep,
        make: () => {
          box(x + 0.14, y + 0.14, 0.72, 0.66, 0, 8, c, '#c9c2b2');
          windows(x + 0.14, y + 0.14, 0.72, 0.66, 0.4, 5, 3, r3);
          // Its awning, in the town's roof colour.
          const y1 = y + 0.8;
          fill(
            path(
              at(x + 0.12, y1, 6.6),
              at(x + 0.88, y1, 6.6),
              at(x + 0.88, y1 + 0.16, 4.8),
              at(x + 0.12, y1 + 0.16, 4.8),
            ),
            col(roofs[0]!, 1.05),
          );
        },
      });
    } else if (k === 'flats') {
      const h = Math.round(2 + ((g - 0.16) / 0.46) * 4.5) * FLOOR;
      const c = pick(BLOCKS, r2);
      const w = 0.66 + r3 * 0.12;
      const o = (1 - w) / 2;
      shadow(x + o, y + o, w, w, h);
      parts.push({
        deep,
        make: () => {
          box(x + o, y + o, w, w, 0, h, c, '#d8d2c4');
          windows(x + o, y + o, w, w, 0.8, h - 1.4, 3, r);
          if (r3 > 0.5) box(x + 0.4, y + 0.4, 0.2, 0.2, h, 3, '#b8b4aa');
        },
      });
    } else if (k === 'tower') {
      const h = Math.round(7 + ((g - 0.62) / 0.38) * 6 + r3 * 1.6) * FLOOR;
      const c = pick(TOWERS, r2);
      const w = 0.6;
      const o = (1 - w) / 2;
      shadow(x + o, y + o, w, w, h * 0.6);
      parts.push({
        deep,
        make: () => {
          const low = r < 0.55 ? h * 0.74 : h;
          box(x + o - 0.08, y + o - 0.08, w + 0.16, w + 0.16, 0, FLOOR * 1.4, '#cfc8ba');
          box(x + o, y + o, w, w, FLOOR * 1.4, low - FLOOR * 1.4, c, '#c4ccd0');
          windows(x + o, y + o, w, w, FLOOR * 1.6, low - FLOOR * 2, 3, r);
          if (low < h) {
            box(x + o + 0.1, y + o + 0.1, w - 0.2, w - 0.2, low, h - low, c, '#c4ccd0');
            windows(x + o + 0.1, y + o + 0.1, w - 0.2, w - 0.2, low + 0.6, h - low - 1.4, 2, r2);
          }
          const [mx, my] = at(x + 0.5, y + 0.5, h);
          if (r2 > 0.45) {
            fill(`M${num(mx - 0.5)} ${num(my)}h1v-9h-1z`, col('#8d959c'));
            if (light.lit > 0.5)
              out.push(`<circle cx="${num(mx)}" cy="${num(my - 9)}" r="1.3" fill="#ff5d48"/>`);
          }
        },
      });
    } else if (k === 'works') {
      shadow(x + 0.1, y + 0.18, 0.8, 0.64, 9);
      parts.push({
        deep,
        make: () => {
          // The chimney stands behind the hall.
          box(x + 0.16, y + 0.12, 0.13, 0.13, 0, 20, '#b8674a', '#7d4a38');
          box(x + 0.1, y + 0.22, 0.8, 0.62, 0, 6.5, '#d8b56b', '#a9adaf');
          for (let i = 0; i < 3; i++) {
            const a = x + 0.1 + (i * 0.8) / 3;
            const b = a + 0.8 / 3;
            fill(
              path(at(a, y + 0.84, 6.5), at(b, y + 0.84, 6.5), at(a, y + 0.84, 10.6)),
              col('#d8b56b', 0.98),
            );
            fill(
              path(at(a, y + 0.84, 10.6), at(b, y + 0.84, 6.5), at(b, y + 0.22, 6.5), at(a, y + 0.22, 10.6)),
              roofTop('#8e979d'),
            );
          }
          windows(x + 0.1, y + 0.22, 0.8, 0.62, 0.8, 4, 4, r);
          const [cx, cy] = at(x + 0.22, y + 0.18, 22);
          out.push(
            `<g fill="#fff" opacity=".6"><circle cx="${num(cx + 2)}" cy="${num(cy - 3)}" r="2.4"/><circle cx="${num(cx + 6)}" cy="${num(cy - 7)}" r="3.3"/></g>`,
          );
        },
      });
    } else if (k === 'park') {
      const [px, py] = at(x + 0.5, y + 0.5);
      parts.push({
        deep: x + y + 0.4,
        make: () =>
          out.push(
            `<ellipse cx="${num(px)}" cy="${num(py)}" rx="7.4" ry="3.5" fill="${col('#e9dcb8')}"/><ellipse cx="${num(px)}" cy="${num(py)}" rx="5.6" ry="2.5" fill="${winter ? col('#dcebf3') : col('#6db7dc')}"/>`,
          ),
      });
      for (const [i, [a, b]] of (
        [
          [0.14, 0.2],
          [0.82, 0.16],
          [0.18, 0.84],
          [0.86, 0.82],
        ] as const
      ).entries())
        tree(x + a, y + b, 0.85, (r + i * 0.29) % 1);
    } else {
      // The old church: its hall, and a tower with a spire over the roofs around it.
      const c = '#f4ead6';
      house(x + 0.34, y + 0.24, 0.56, 0.46, 8, c, roofs[1]!, r);
      shadow(x + 0.1, y + 0.3, 0.26, 0.26, 24);
      parts.push({
        deep: x + y + 1.02,
        make: () => {
          const [bx, by, w] = [x + 0.08, y + 0.32, 0.28];
          box(bx, by, w, w, 0, 19, c);
          windows(bx, by, w, w, 9, 8, 1, r2);
          const tip = at(bx + w / 2, by + w / 2, 33);
          const roof = winter ? css(mix(hex(roofs[1]!), SNOW, 0.7)) : roofs[1]!;
          fill(
            path(at(bx - 0.02, by + w + 0.02, 19), at(bx + w + 0.02, by + w + 0.02, 19), tip),
            col(roof, 1.04),
          );
          fill(
            path(at(bx + w + 0.02, by - 0.02, 19), at(bx + w + 0.02, by + w + 0.02, 19), tip),
            col(roof, 0.8),
          );
        },
      });
    }
  }
  // Cars on the avenue once there are people to drive them.
  if (s.population >= 60) {
    const cars = Math.min(5, 1 + Math.floor(Math.log10(s.population)));
    const colours = ['#e2503f', '#f4c542', '#f7f7f2', '#3f86c9', '#57a868'];
    for (let i = 0; i < cars; i++) {
      const x = 0.5 + ((i * 1.37 + roll() * 0.7) % (middle + 0.8));
      const lane = i % 2 ? 0.27 : 0.6;
      parts.push({
        deep: x + avenue + 0.5,
        make: () => {
          box(x, avenue + lane, 0.27, 0.14, 0.4, 1.9, colours[i % colours.length]!);
          box(x + 0.06, avenue + lane + 0.01, 0.14, 0.12, 2.3, 1.4, '#cfe0ea');
        },
      });
    }
  }
  // Just founded: the flag at the end of the road, as on the new-city screen's model.
  if (!taken) {
    const [fx, fy] = at(middle + 0.9, avenue + 0.5);
    parts.push({
      deep: middle + avenue + 1.4,
      make: () => {
        fill(`M${num(fx - 0.8)} ${num(fy)}h1.6v-26h-1.6z`, col('#fffaf0'));
        fill(`M${num(fx + 0.8)} ${num(fy - 26)}h15l-3.6 4.6 3.6 4.6h-15z`, col('#ff5a3c'));
        out.push(`<circle cx="${num(fx)}" cy="${num(fy - 27)}" r="1.7" fill="${col('#ffc83d')}"/>`);
      },
    });
  }
  if (shade) fill(shade, '#0c1b26', ` opacity="${light.shadow}" clip-path="url(#g)"`);
  parts.sort((a, b) => a.deep - b.deep);
  for (const p of parts) p.make();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} 0 ${W + pad * 2} ${H}">${out.join('')}</svg>`;
}

const made = new Map<string, string>();

/** The picture as an image's address, made once for each look. */
export function cityPicture(s: CityLook, shape: Shape = 'card'): string {
  const key = `${shape}|${s.cityName}|${s.population}|${s.tick}|${s.climate ?? ''}`;
  let url = made.get(key);
  if (!url) {
    url = `data:image/svg+xml,${encodeURIComponent(draw(s, shape))}`;
    if (made.size > 200) made.clear();
    made.set(key, url);
  }
  return url;
}

/** The picture's own drawing (tests). */
export const cityDrawing = draw;
