/**
 * The light in a room at an hour, in a season and a weather: what comes in at the windows, what the room has of its
 * own, what lies outside. Numbers only, so a test can ask whether it is dark at midnight; `view.ts` draws with them.
 */
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type Weather = 'clear' | 'cloudy' | 'rain' | 'snow' | 'fog';

export interface When {
  /** 0 to 24. */
  hour: number;
  season: Season;
  weather: Weather;
  /** 0 to 1: snow lying on the ground outside. */
  snow?: number;
  /** How high up it is: 0 at the pavement, 1 far above the roofs. */
  high?: number;
}

export type RGB = [number, number, number];

export interface Light {
  /** 0 by day, 1 by night. */
  night: number;
  /** The light that is everywhere: from above, and from below. */
  up: RGB;
  down: RGB;
  /** The soft light from over the player's shoulder that throws the furniture's shadows. */
  key: RGB;
  /** What comes in at the windows, and which way it falls (towards the room, down). */
  sun: RGB;
  /** How far round the room the sun has gone: −1 on the left, 0 behind the back wall, 1 on the right. */
  round: number;
  /** How steeply it falls: the height it loses for each metre across. */
  steep: number;
  /** Behind the room: at the top, and at the bottom. */
  back: [RGB, RGB];
  /** Outside: the sky overhead and at the roofs, the ground's light. */
  sky: [RGB, RGB];
  ground: number;
  /** Lamps are on by themselves. */
  lamps: boolean;
}

const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => a[i]! + (b[i]! - a[i]!) * t) as RGB;
const hex = (h: number): RGB => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const scale = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];

/** When the sun is up, by season: the hours it rises and sets. */
const DAY: Record<Season, [number, number]> = {
  spring: [6.2, 18.8],
  summer: [5.2, 20.4],
  autumn: [6.6, 18.2],
  winter: [7.6, 16.8],
};

export function lightAt(w: When): Light {
  const [rise, set] = DAY[w.season];
  const day = smooth(rise - 0.7, rise + 0.9, w.hour) * (1 - smooth(set - 0.9, set + 0.7, w.hour));
  const night = 1 - day;
  /** Near sunrise and sunset. */
  const low = day * (1 - smooth(0.6, 3, w.hour - rise)) + day * (1 - smooth(0.6, 3, set - w.hour));
  const gold = Math.min(1, low);
  const dull = w.weather === 'clear' ? 0 : w.weather === 'cloudy' ? 0.62 : w.weather === 'fog' ? 0.85 : 0.8;
  const t = Math.min(1, Math.max(0, (w.hour - rise) / (set - rise)));

  const noon: RGB = [1, 0.95, 0.84];
  const amber: RGB = [1, 0.66, 0.36];
  const moon: RGB = [0.42, 0.56, 1];
  const sun = scale(mix(noon, amber, gold), 2.5 * day * (1 - dull * 0.86));
  const moonlight = scale(moon, 0.34 * night * (1 - dull * 0.7));

  const dayUp = mix(mix(hex(0xfff8ee), hex(0xffe2c4), gold), hex(0xdfe6ee), dull * 0.7);
  const up = mix(scale(dayUp, 0.92), hex(0x3f4c8c), night * 0.96);
  const down = mix(scale(mix(hex(0xf0ddc4), hex(0xf0c39a), gold), 0.74), hex(0x2b2a50), night * 0.96);
  const key = mix(
    scale(mix([1, 0.965, 0.9], [1, 0.83, 0.64], gold), 1.0 - dull * 0.3),
    [0.22, 0.27, 0.5],
    night,
  );

  /** The quarter of an hour between the two, which is neither a paler day nor a brighter night. */
  const dusk = 4 * night * day * 0.8 * (1 - dull * 0.6);

  const dayBack: [RGB, RGB] = [
    mix(hex(0xcfe6f2), hex(0xf6c9a4), gold),
    mix(hex(0xf7eedd), hex(0xf9dcc0), gold),
  ];
  const nightBack: [RGB, RGB] = [hex(0x171a38), hex(0x2c2c55)];
  const greyBack: [RGB, RGB] = [hex(0xc3ced8), hex(0xe4e4df)];
  const back: [RGB, RGB] = [
    mix(mix(mix(dayBack[0], greyBack[0], dull * 0.7), nightBack[0], night), hex(0x5f5f9e), dusk),
    mix(mix(mix(dayBack[1], greyBack[1], dull * 0.7), nightBack[1], night), hex(0xe3a596), dusk),
  ];
  const daySky: [RGB, RGB] = [hex(0x6db7ee), mix(hex(0xd3ecfa), hex(0xffbf86), gold)];
  const greySky: [RGB, RGB] = [hex(0x9fb0bf), hex(0xd3dade)];
  const sky: [RGB, RGB] = [
    mix(mix(mix(daySky[0], greySky[0], dull), hex(0x10163a), night), hex(0x4c589f), dusk),
    mix(mix(mix(daySky[1], greySky[1], dull), hex(0x2f3a73), night), hex(0xf0a78e), dusk),
  ];
  return {
    night,
    up,
    down,
    key,
    sun: [sun[0] + moonlight[0], sun[1] + moonlight[1], sun[2] + moonlight[2]],
    round: night > 0.5 ? -0.35 : (t - 0.5) * 1.5,
    steep: 0.62 + 0.55 * (1 - gold) * day + 0.35 * night,
    back,
    sky,
    ground: 0.25 + 0.75 * day,
    lamps: night > 0.4 || (dull > 0.7 && day < 0.98) || w.weather === 'fog',
  };
}
