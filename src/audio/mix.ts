/** What the camera sees, summarised for the ambient bed. */
export interface AmbientScene {
  /** Camera distance to its target (m). */
  distance: number;
  /** Visible cars and trucks near the view centre. */
  cars: number;
  /** Buildings near the view centre, and how many of them are going up. */
  buildings: number;
  construction: number;
  /** Buildings on fire near the view centre, and the emergency vehicles heard there (`sirenHeard`). */
  fires: number;
  sirens: number;
  /** Mean tree density (0–1) near the view centre. */
  trees: number;
  /** 0 by day, 1 at night. */
  night: number;
  /** Nearest tornado (m, Infinity if none) and flood water in view (0–1). */
  tornado: number;
  flood: number;
  /** Simulation paused (traffic and building work stop). */
  paused: boolean;
  /** Weather (M22): rain falling (0–1, storms too), a storm's wind (0–1) and snow falling (0–1). */
  rain?: number;
  gale?: number;
  snow?: number;
}

/** Levels (0–1) for each ambient layer. */
export interface AmbientMix {
  traffic: number;
  wind: number;
  birds: number;
  crickets: number;
  construction: number;
  sirens: number;
  fire: number;
  storm: number;
  water: number;
  rain: number;
}

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/** Radius (m) around the view centre that the ambient bed listens to. */
export function listenRadius(distance: number): number {
  return clamp(distance * 0.55, 90, 700);
}

/** Ambulances and patrol cars are heard only this close (m) to the middle of the view. */
const ROUTINE_NEAR = 150;

/**
 * How much of a siren one vehicle on call adds, `away` metres from the middle of a view that listens
 * out to `radius`. A big city always has an ambulance or a patrol car out on a routine call, so those
 * count for little and only close by; a fire engine means a fire.
 */
export function sirenHeard(kind: string, away: number, radius: number): number {
  if (kind === 'fire') return away <= radius ? 1 : 0;
  if (kind === 'police' || kind === 'ambulance') return away <= Math.min(radius, ROUTINE_NEAR) ? 0.35 : 0;
  return 0;
}

/** Seconds from one wail to the next: 8 or so with several engines out, up to 18 with one far off (`r` 0–1). */
export function sirenGap(level: number, r: number): number {
  return (16 - 8 * clamp(level)) * (0.9 + 0.2 * r);
}

/** A wail's loudness (0–1) at a siren level: a far-off one is a hint of a siren, not half of one. */
export function sirenLoudness(level: number): number {
  return 0.25 + 0.75 * clamp(level);
}

/**
 * The ambient bed follows the view: close to a busy street you hear traffic and building work,
 * over woods you hear birds (crickets at night), and high above everything it's mostly wind.
 */
export function ambientMix(s: AmbientScene): AmbientMix {
  // 1 at street level, falling towards the overview.
  const close = clamp(1 - (s.distance - 80) / 1100, 0.08, 1);
  const urban = clamp(s.buildings / 40);
  const nature = clamp(s.trees * 1.6) * (1 - 0.7 * urban) * (0.4 + 0.6 * close);
  const running = s.paused ? 0 : 1;
  const night = clamp(s.night);
  const rain = clamp(s.rain ?? 0);
  const gale = clamp(s.gale ?? 0);
  const snow = clamp(s.snow ?? 0);
  return {
    // Snow muffles the streets; birds keep quiet in the rain; storms and snow bring wind.
    traffic: running * close * clamp(s.cars / 30) * (1 - 0.35 * night) * (1 - 0.35 * snow),
    wind: clamp(0.12 + 0.55 * (1 - close) + 0.2 * clamp(s.trees) + 0.55 * gale + 0.2 * snow),
    birds: nature * (1 - night) * (1 - 0.9 * rain) * (1 - 0.7 * snow),
    crickets: nature * night,
    construction: running * close * clamp(s.construction / 4) * (1 - 0.8 * night),
    sirens: running * clamp(s.sirens / 2) * (0.35 + 0.65 * close),
    fire: clamp(s.fires / 2) * close,
    // A tornado roars from well over a kilometre away; flood water rushes where it's in view.
    storm: clamp(1 - s.tornado / 1400),
    water: clamp(s.flood) * (0.4 + 0.6 * close),
    rain: rain * (0.45 + 0.55 * close),
  };
}
