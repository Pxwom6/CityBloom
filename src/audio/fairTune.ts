/**
 * The little organ at the foot of a slow ride: a waltz of the park's own, sixteen bars long, over and over. It is written
 * down here as notes and told by the ride's own time, so friends in one pot hear the same bar of it. Pure.
 */

/** Seconds a beat; three to a bar. */
const BEAT = 0.42;
/** Each bar's tune: note (MIDI) and how many beats it lasts. */
const TUNE: readonly (readonly [number, number][])[] = [
  [[71, 1], [74, 1], [79, 1]],
  [[78, 2], [76, 1]],
  [[74, 1], [71, 1], [74, 1]],
  [[72, 3]],
  [[69, 1], [72, 1], [78, 1]],
  [[76, 2], [74, 1]],
  [[72, 1], [69, 1], [72, 1]],
  [[71, 3]],
  [[71, 1], [74, 1], [79, 1]],
  [[83, 2], [81, 1]],
  [[79, 1], [76, 1], [72, 1]],
  [[81, 3]],
  [[79, 1], [78, 1], [76, 1]],
  [[74, 1], [72, 1], [69, 1]],
  [[71, 1], [69, 1], [66, 1]],
  [[67, 3]],
]; // prettier-ignore
/** What goes under each bar: the bass, and the two notes of its oom-pah-pah. */
const G = [43, 59, 62] as const;
const C = [48, 60, 64] as const;
const D = [50, 60, 66] as const;
const UNDER = [G, D, G, D, D, C, D, G, G, G, C, D, C, D, D, G] as const;

export interface FairNote {
  /** When (s into the tune), how long (s), how high (Hz), and what it is. */
  at: number;
  long: number;
  f: number;
  of: 'tune' | 'bass' | 'pah';
}
const hertz = (n: number): number => 440 * 2 ** ((n - 69) / 12);

/** As it is played in a haunted house: every B and E of it a little lower, which makes it sad in a funny way. */
const sadly = (n: number): number => (n % 12 === 11 || n % 12 === 4 ? n - 1 : n);

const written = (as: (n: number) => number): readonly FairNote[] =>
  TUNE.flatMap((bar, i): FairNote[] => {
    const out: FairNote[] = [];
    let b = i * 3;
    for (const [n, beats] of bar) {
      out.push({ at: b * BEAT, long: beats * BEAT, f: hertz(as(n)), of: 'tune' });
      b += beats;
    }
    const [bass, lo, hi] = UNDER[i]!;
    out.push({ at: i * 3 * BEAT, long: BEAT, f: hertz(as(bass)), of: 'bass' });
    for (const k of [1, 2])
      for (const n of [lo, hi])
        out.push({ at: (i * 3 + k) * BEAT, long: BEAT * 0.5, f: hertz(as(n)), of: 'pah' });
    return out;
  });
export const FAIR_NOTES = written((n) => n);
export const SAD_NOTES = written(sadly);
export const FAIR_LONG = TUNE.length * 3 * BEAT;

/** The notes that begin after `from` and up to `to` (seconds of the ride), and how long before `to` each of them does. */
export function notesIn(from: number, to: number, notes = FAIR_NOTES): { note: FairNote; late: number }[] {
  // (A leap is no tune.)
  if (!(to > from) || to - from > 1) return [];
  const at = to % FAIR_LONG;
  return notes.flatMap((note) => {
    const late = (at - note.at + FAIR_LONG) % FAIR_LONG;
    return late < to - from ? [{ note, late }] : [];
  });
}
