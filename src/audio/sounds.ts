import { burst, tone } from './synth';

export type SoundName =
  | 'click'
  | 'build'
  | 'place'
  | 'zone'
  | 'bulldoze'
  | 'error'
  | 'alert'
  | 'good'
  | 'siren'
  | 'quake'
  | 'whoosh'
  | 'boom'
  | 'fanfare'
  | 'thunder'
  | 'earth'
  | 'raid'
  | 'pop'
  | 'superRobot'
  | 'superFortress'
  | 'superWhale'
  | 'powerDown'
  | 'gate'
  | 'atomWarn'
  | 'atomTick'
  | 'atomBlast'
  | 'atomWind'
  | 'atomStopped'
  | 'firework'
  | 'fireworkCrackle'
  | 'fairBand'
  | 'matchCrowd'
  | 'matchCheer'
  | 'matchGroan'
  | 'matchWhistle'
  | 'saucer'
  | 'beam'
  | 'saucerAway'
  | 'poof'
  | 'squeak'
  | 'gobble'
  | 'splash'
  | 'doorbell';

/**
 * Sound-effect recipes, all synthesised. `v` (0–1) varies pitch a little so repeats don't grate.
 * Each returns the time the sound ends.
 */
export const SOUNDS: Record<
  SoundName,
  (ctx: BaseAudioContext, out: AudioNode, t: number, v: number) => number
> = {
  /** A soft tick for UI buttons. */
  click: (ctx, out, t, v) => {
    burst(ctx, out, t, { f0: 3800, q: 2, gain: 0.05, dur: 0.02 });
    return tone(ctx, out, t, { type: 'triangle', f0: 1500 + v * 200, f1: 1000, gain: 0.09, dur: 0.05 });
  },

  /** Laying a road: a thump, a gravel crunch and a settling clack. */
  build: (ctx, out, t, v) => {
    tone(ctx, out, t, { f0: 120 + v * 20, f1: 50, gain: 0.5, dur: 0.16 });
    burst(ctx, out, t + 0.01, {
      colour: 'brown',
      filter: 'lowpass',
      f0: 1400,
      f1: 300,
      gain: 0.35,
      dur: 0.22,
    });
    burst(ctx, out, t + 0.02, { f0: 1100 + v * 300, q: 0.8, gain: 0.12, dur: 0.18 });
    return burst(ctx, out, t + 0.09, { f0: 2400, q: 4, gain: 0.08, dur: 0.05 });
  },

  /** Placing a building: a solid clunk and a two-note chime. */
  place: (ctx, out, t, v) => {
    tone(ctx, out, t, { f0: 95 + v * 10, f1: 45, gain: 0.55, dur: 0.2 });
    burst(ctx, out, t, { colour: 'brown', filter: 'lowpass', f0: 900, f1: 200, gain: 0.3, dur: 0.25 });
    tone(ctx, out, t + 0.06, { type: 'triangle', f0: 523.25, gain: 0.08, dur: 0.25 });
    return tone(ctx, out, t + 0.14, { type: 'triangle', f0: 783.99, gain: 0.07, dur: 0.35 });
  },

  /** Painting a zone: a brushed swish with a soft chime. */
  zone: (ctx, out, t, v) => {
    burst(ctx, out, t, { f0: 1800, f1: 5200, q: 1.2, gain: 0.2, attack: 0.03, dur: 0.16 });
    return tone(ctx, out, t + 0.03, {
      f0: 660 + v * 40,
      f1: 700 + v * 40,
      gain: 0.11,
      attack: 0.02,
      dur: 0.22,
    });
  },

  /** Moving earth (M24): a soft scrape of soil and a low, rounded push. */
  earth: (ctx, out, t, v) => {
    burst(ctx, out, t, {
      colour: 'brown',
      filter: 'lowpass',
      f0: 500 + v * 120,
      f1: 180,
      gain: 0.32,
      attack: 0.04,
      dur: 0.32,
    });
    tone(ctx, out, t + 0.02, { f0: 58 + v * 6, f1: 44, gain: 0.3, attack: 0.03, dur: 0.24 });
    return burst(ctx, out, t + 0.08, { f0: 1500 + v * 400, q: 0.9, gain: 0.05, attack: 0.02, dur: 0.14 });
  },

  /** Bulldozing: rumble, crunches and a low thud. */
  bulldoze: (ctx, out, t, v) => {
    burst(ctx, out, t, { colour: 'brown', filter: 'lowpass', f0: 700, f1: 120, gain: 0.55, dur: 0.55 });
    tone(ctx, out, t, { f0: 70, f1: 38, gain: 0.45, dur: 0.3 });
    let end = t;
    for (const [dt, f] of [
      [0.04, 900],
      [0.14, 650],
      [0.27, 1200],
    ] as const)
      end = burst(ctx, out, t + dt + v * 0.02, { f0: f, q: 1.5, gain: 0.22, dur: 0.07 });
    return Math.max(end, t + 0.55);
  },

  /** Not allowed: two short, dull buzzes. */
  error: (ctx, out, t) => {
    tone(ctx, out, t, { type: 'square', f0: 170, gain: 0.07, dur: 0.07, lp: 900 });
    tone(ctx, out, t, { type: 'square', f0: 178, gain: 0.05, dur: 0.07, lp: 900 });
    return tone(ctx, out, t + 0.11, { type: 'square', f0: 150, gain: 0.07, dur: 0.1, lp: 800 });
  },

  /** Something needs attention: a descending two-tone chime. */
  alert: (ctx, out, t) => {
    tone(ctx, out, t, { f0: 880, gain: 0.14, dur: 0.22 });
    tone(ctx, out, t, { type: 'triangle', f0: 1760, gain: 0.03, dur: 0.12 });
    tone(ctx, out, t + 0.2, { f0: 659.25, gain: 0.14, dur: 0.35 });
    return tone(ctx, out, t + 0.2, { type: 'triangle', f0: 1318.5, gain: 0.03, dur: 0.18 });
  },

  /** The bell at the mayor's gate: ding, and a dong a third lower. */
  doorbell: (ctx, out, t) => {
    const strike = (at: number, f: number, long: number) => {
      tone(ctx, out, at, { type: 'triangle', f0: f, gain: 0.13, dur: long });
      tone(ctx, out, at, { f0: f * 2.76, gain: 0.035, dur: long * 0.4 });
      return tone(ctx, out, at, { f0: f * 2, gain: 0.05, dur: long * 0.7 });
    };
    strike(t, 659.25, 0.7);
    return strike(t + 0.42, 523.25, 1.1);
  },

  /** Good news: a rising three-note arpeggio. */
  good: (ctx, out, t) => {
    tone(ctx, out, t, { type: 'triangle', f0: 523.25, gain: 0.1, dur: 0.18 });
    tone(ctx, out, t + 0.09, { type: 'triangle', f0: 659.25, gain: 0.1, dur: 0.18 });
    return tone(ctx, out, t + 0.18, { type: 'triangle', f0: 783.99, gain: 0.1, dur: 0.35 });
  },

  /** Earthquake: a deep, swelling rumble with cracks and falling debris. */
  quake: (ctx, out, t, v) => {
    burst(ctx, out, t, {
      colour: 'brown',
      filter: 'lowpass',
      f0: 180,
      f1: 90,
      gain: 0.7,
      attack: 0.5,
      dur: 2.6,
    });
    tone(ctx, out, t, { f0: 42 + v * 6, f1: 30, gain: 0.35, attack: 0.4, dur: 2.4 });
    let end = t + 3;
    for (let k = 0; k < 6; k++)
      end = Math.max(
        end,
        burst(ctx, out, t + 0.4 + k * 0.37 + v * 0.1, { f0: 700 + k * 180, q: 2, gain: 0.12, dur: 0.08 }),
      );
    return end;
  },

  /** A meteor tearing through the air, dropping in pitch. */
  whoosh: (ctx, out, t) =>
    burst(ctx, out, t, { colour: 'pink', f0: 2600, f1: 260, q: 1.4, gain: 0.3, attack: 0.9, dur: 1.6 }),

  /** Impact: a hard crack and a long low boom. */
  boom: (ctx, out, t, v) => {
    burst(ctx, out, t, { f0: 2400, f1: 600, q: 0.7, gain: 0.45, dur: 0.12 });
    burst(ctx, out, t, { colour: 'brown', filter: 'lowpass', f0: 900, f1: 60, gain: 0.8, dur: 2.2 });
    return tone(ctx, out, t, { f0: 70 + v * 10, f1: 28, gain: 0.55, dur: 1.8 });
  },

  /** Thunder (M22): a crack for a near strike, then a long rolling rumble that fades out. */
  thunder: (ctx, out, t, v) => {
    const near = v < 0.35;
    if (near) burst(ctx, out, t, { f0: 1800, f1: 400, q: 0.6, gain: 0.35, dur: 0.18 });
    const start = t + (near ? 0.05 : 0.2 + v * 0.6);
    burst(ctx, out, start, {
      colour: 'brown',
      filter: 'lowpass',
      f0: near ? 700 : 380,
      f1: 70,
      gain: near ? 0.75 : 0.5,
      attack: 0.15 + v * 0.4,
      dur: 2.8 + v * 1.4,
    });
    return tone(ctx, out, start, { f0: 55 + v * 12, f1: 32, gain: 0.3, attack: 0.3, dur: 2.6 });
  },

  /** A milestone: a bright rising fanfare ending on a chord. */
  fanfare: (ctx, out, t) => {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, k) => tone(ctx, out, t + k * 0.12, { type: 'triangle', f0: f, gain: 0.09, dur: 0.22 }));
    let end = t;
    for (const f of [523.25, 659.25, 783.99])
      end = tone(ctx, out, t + 0.5, { type: 'triangle', f0: f, gain: 0.07, attack: 0.02, dur: 1.1 });
    return end;
  },

  /** A distant emergency wail: two rising-and-falling sweeps. */
  siren: (ctx, out, t, v) => {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    const base = 620 + v * 60;
    const f = osc.frequency;
    f.setValueAtTime(base, t);
    for (let k = 0; k < 2; k++) {
      f.linearRampToValueAtTime(base * 1.6, t + k * 1.1 + 0.55);
      f.linearRampToValueAtTime(base, t + k * 1.1 + 1.1);
    }
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.08, t + 0.3);
    g.gain.setValueAtTime(0.08, t + 1.8);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    osc.connect(lp).connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 2.25);
    return t + 2.2;
  },

  /**
   * A raid warning (M35): a hand-cranked siren winding slowly up, holding, and winding down, two
   * voices a little apart, softened so it carries without grating.
   */
  raid: (ctx, out, t, v) => {
    const base = 210 + v * 20;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.09, t + 0.8);
    g.gain.setValueAtTime(0.09, t + 3.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 4.4);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1400;
    lp.connect(g).connect(out);
    for (const [type, detune] of [
      ['square', 0],
      ['triangle', 1.006],
    ] as const) {
      const osc = ctx.createOscillator();
      osc.type = type;
      const f = osc.frequency;
      f.setValueAtTime(base * (detune || 1), t);
      f.exponentialRampToValueAtTime(base * 2.6 * (detune || 1), t + 1.6);
      f.setValueAtTime(base * 2.6 * (detune || 1), t + 2.8);
      f.exponentialRampToValueAtTime(base * 1.2 * (detune || 1), t + 4.4);
      const vg = ctx.createGain();
      vg.gain.value = type === 'square' ? 0.35 : 0.65;
      osc.connect(vg).connect(lp);
      osc.start(t);
      osc.stop(t + 4.45);
    }
    return t + 4.4;
  },

  /** M37: a giant wind-up robot on its way: a music box's tick-tock and a little tune. */
  superRobot: (ctx, out, t, v) => {
    let end = t;
    for (let k = 0; k < 8; k++)
      end = tone(ctx, out, t + k * 0.25, {
        type: 'triangle',
        f0: k % 2 ? 1320 : 1760 + v * 40,
        gain: 0.06,
        dur: 0.05,
      });
    for (const [k, f] of [523.25, 659.25, 783.99, 659.25].entries())
      end = tone(ctx, out, t + 0.1 + k * 0.5, { f0: f * 2, gain: 0.05, dur: 0.45 });
    return end;
  },

  /** M37: a sky fortress: a deep drone hum swelling and passing. */
  superFortress: (ctx, out, t, v) => {
    tone(ctx, out, t, { type: 'sawtooth', f0: 55 + v * 4, gain: 0.12, attack: 1.2, dur: 3.2, lp: 260 });
    return tone(ctx, out, t, {
      type: 'sawtooth',
      f0: 82.4 + v * 5,
      gain: 0.08,
      attack: 1.4,
      dur: 3.2,
      lp: 300,
    });
  },

  /** M37: a clockwork whale: a foghorn, and its song. */
  superWhale: (ctx, out, t, v) => {
    tone(ctx, out, t, { type: 'square', f0: 110 + v * 6, gain: 0.12, attack: 0.15, dur: 1.6, lp: 420 });
    tone(ctx, out, t + 1.7, { f0: 420, f1: 720, gain: 0.08, attack: 0.3, dur: 0.9 });
    return tone(ctx, out, t + 2.6, { f0: 720, f1: 350, gain: 0.08, dur: 1.1 });
  },

  /** M37: a blackout: everything winding down with a whine, and a dull click. */
  powerDown: (ctx, out, t, v) => {
    tone(ctx, out, t, { f0: 900 + v * 60, f1: 50, gain: 0.12, dur: 1.8 });
    return burst(ctx, out, t + 1.75, { colour: 'brown', filter: 'lowpass', f0: 500, gain: 0.2, dur: 0.12 });
  },

  /** M37: the express gate opening: a rising whoosh with a shimmer. */
  gate: (ctx, out, t, v) => {
    burst(ctx, out, t, { colour: 'pink', f0: 300, f1: 3200, q: 1.2, gain: 0.22, attack: 0.9, dur: 1.4 });
    for (let k = 0; k < 4; k++)
      tone(ctx, out, t + 0.3 + k * 0.15, {
        type: 'triangle',
        f0: 1568 + k * 220 + v * 30,
        gain: 0.04,
        dur: 0.3,
      });
    return t + 1.4;
  },

  /** A toy gun's pop in a battle (M35): a short cork-like knock and a little hiss. */
  pop: (ctx, out, t, v) => {
    burst(ctx, out, t, { colour: 'brown', filter: 'lowpass', f0: 900 + v * 300, gain: 0.12, dur: 0.12 });
    return tone(ctx, out, t, { type: 'triangle', f0: 240 + v * 60, f1: 90, gain: 0.14, dur: 0.09 });
  },

  /**
   * M40: an atom bomb in the air: a two-tone civil-defence siren, high and low, played every six
   * seconds of play while it flies. Softer than the raid siren's wind-up so it can repeat.
   */
  atomWarn: (ctx, out, t, v) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.075, t + 0.12);
    g.gain.setValueAtTime(0.075, t + 2.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.5);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1700;
    lp.connect(g).connect(out);
    const hi = 588 + v * 12;
    const lo = 440 + v * 9;
    for (const [type, gain, mul] of [
      ['square', 0.3, 1],
      ['triangle', 0.7, 1.004],
    ] as const) {
      const osc = ctx.createOscillator();
      osc.type = type;
      // Hee-haw: four halves of 0.6 s, each tone gliding a little into the next.
      osc.frequency.setValueAtTime(hi * mul, t);
      for (let k = 1; k < 4; k++) {
        osc.frequency.setValueAtTime((k % 2 ? hi : lo) * mul, t + k * 0.6);
        osc.frequency.linearRampToValueAtTime((k % 2 ? lo : hi) * mul, t + k * 0.6 + 0.04);
      }
      const vg = ctx.createGain();
      vg.gain.value = gain;
      osc.connect(vg).connect(lp);
      osc.start(t);
      osc.stop(t + 2.55);
    }
    return t + 2.5;
  },

  /** M40: the countdown's last ten seconds: a dry clock tick, a little lower on the even seconds. */
  atomTick: (ctx, out, t, v) => {
    burst(ctx, out, t, { f0: 3200, q: 4, gain: 0.07, dur: 0.025 });
    return tone(ctx, out, t, { type: 'triangle', f0: 1380 + v * 120, f1: 1100, gain: 0.11, dur: 0.05 });
  },

  /**
   * M40: the atom bomb landing: a sharp crack, then a very low boom that rolls on (a toy's thunder, not
   * a war film's): the deepest and longest boom in the game, kept under the clipping line.
   */
  atomBlast: (ctx, out, t, v) => {
    burst(ctx, out, t, { f0: 2600, f1: 500, q: 0.6, gain: 0.32, dur: 0.16 });
    burst(ctx, out, t + 0.02, {
      colour: 'brown',
      filter: 'lowpass',
      f0: 1100,
      f1: 45,
      gain: 0.62,
      attack: 0.05,
      dur: 4.2,
    });
    tone(ctx, out, t, { f0: 52 + v * 6, f1: 22, gain: 0.42, attack: 0.04, dur: 3.6 });
    return tone(ctx, out, t + 0.25, {
      type: 'triangle',
      f0: 34,
      f1: 24,
      gain: 0.18,
      attack: 0.6,
      dur: 3.2,
      lp: 120,
    });
  },

  /** M40: after the blast, the wind rushing back in towards the cloud: a long rising and falling hiss. */
  atomWind: (ctx, out, t, v) => {
    burst(ctx, out, t, {
      colour: 'pink',
      f0: 320,
      f1: 1500 + v * 200,
      q: 0.8,
      gain: 0.26,
      attack: 1.4,
      dur: 4.6,
    });
    return burst(ctx, out, t + 0.3, {
      colour: 'brown',
      filter: 'lowpass',
      f0: 600,
      f1: 160,
      gain: 0.22,
      attack: 1.6,
      dur: 4.8,
    });
  },

  /**
   * M40: the dome shield stopping an atom bomb: a muffled thump high overhead, and the dome ringing
   * like a struck glass bell as it goes down (far softer than a landing).
   */
  atomStopped: (ctx, out, t, v) => {
    burst(ctx, out, t, { colour: 'brown', filter: 'lowpass', f0: 700, f1: 90, gain: 0.34, dur: 1.4 });
    tone(ctx, out, t, { f0: 64 + v * 6, f1: 40, gain: 0.22, attack: 0.02, dur: 1.2 });
    let end = t;
    for (const [k, f] of [1318.5, 1567.98, 1975.53].entries())
      end = tone(ctx, out, t + 0.08 + k * 0.05, {
        type: 'triangle',
        f0: f + v * 20,
        f1: f * 0.72,
        gain: 0.045,
        attack: 0.01,
        dur: 1.9,
      });
    return end;
  },

  /** City Life: a rocket bursting high over the park: a dull thump, and the air after it. */
  firework: (ctx, out, t, v) => {
    burst(ctx, out, t, { f0: 1500 + v * 500, q: 0.7, gain: 0.1, dur: 0.07 });
    tone(ctx, out, t, { f0: 105 + v * 35, f1: 42, gain: 0.3, dur: 0.34 });
    return burst(ctx, out, t + 0.02, {
      colour: 'brown',
      filter: 'lowpass',
      f0: 900,
      f1: 120,
      gain: 0.3,
      dur: 0.85 + v * 0.3,
    });
  },

  /** City Life: a shell that crackles out: a softer thump, then a handful of sparks one after another. */
  fireworkCrackle: (ctx, out, t, v) => {
    tone(ctx, out, t, { f0: 95 + v * 25, f1: 45, gain: 0.24, dur: 0.3 });
    burst(ctx, out, t, { colour: 'brown', filter: 'lowpass', f0: 700, f1: 120, gain: 0.22, dur: 0.6 });
    let end = t;
    for (let k = 0; k < 14; k++) {
      const at = t + 0.45 + k * 0.07 + ((k * 0.618 + v) % 1) * 0.06;
      end = burst(ctx, out, at, {
        f0: 3200 + ((k * 971) % 1900),
        q: 3,
        gain: 0.055 * (1 - k / 18),
        dur: 0.03,
      });
    }
    return end;
  },

  /**
   * City Life: the band at a festival, two bars of a tune of the game's own on a squeeze-box and a bass
   * drum (one of the four songs they know; `v` says which way round it is played).
   */
  fairBand: (ctx, out, t, v) => {
    const beat = 0.29;
    const tunes = [
      [0, 4, 7, 4, 9, 7, 4, 2, 0, 4, 7, 12, 11, 7, 7, -1],
      [7, 7, 9, 7, 4, 0, 2, 4, 5, 5, 7, 5, 2, -1, 0, -1],
      [12, 11, 9, 7, 9, 7, 5, 4, 5, 4, 2, 0, 2, 4, 0, -1],
      [0, 0, 7, 7, 9, 9, 7, -1, 5, 5, 4, 4, 2, 2, 0, -1],
    ];
    const tune = tunes[Math.min(3, Math.floor(v * 4))]!;
    const note = (semis: number, base = 392) => base * 2 ** (semis / 12);
    let end = t;
    for (const [i, n] of tune.entries()) {
      const at = t + i * beat;
      if (n >= 0) {
        for (const [d, g] of [
          [1, 0.034],
          [1.006, 0.028],
        ] as const)
          end = tone(ctx, out, at, {
            type: 'square',
            f0: note(n) * d,
            gain: g,
            attack: 0.02,
            dur: beat * 1.05,
            lp: 1500,
          });
      }
      if (i % 4 === 0) tone(ctx, out, at, { f0: 92, f1: 48, gain: 0.16, dur: 0.16 });
      if (i % 4 === 2) {
        burst(ctx, out, at, { f0: 5200, q: 1, gain: 0.03, dur: 0.05 });
        tone(ctx, out, at, { type: 'triangle', f0: note(i % 8 === 2 ? 0 : 5, 196), gain: 0.06, dur: 0.2 });
      }
    }
    return end;
  },

  /** City Life: a full ground between goals: the murmur of it, swelling and falling away. */
  matchCrowd: (ctx, out, t, v) => {
    burst(ctx, out, t, {
      colour: 'pink',
      f0: 480 + v * 120,
      f1: 620,
      q: 0.7,
      gain: 0.17,
      attack: 1.6,
      dur: 5.4,
    });
    return burst(ctx, out, t + 0.4, { colour: 'pink', f0: 950, q: 1.4, gain: 0.035, attack: 1.9, dur: 4.8 });
  },

  /** City Life: the city's team has scored: the whole ground at once. */
  matchCheer: (ctx, out, t, v) => {
    burst(ctx, out, t, {
      colour: 'pink',
      f0: 620,
      f1: 1150 + v * 150,
      q: 0.6,
      gain: 0.75,
      attack: 0.12,
      dur: 3.1,
    });
    burst(ctx, out, t + 0.05, {
      colour: 'pink',
      f0: 1700,
      f1: 1300,
      q: 1.1,
      gain: 0.3,
      attack: 0.2,
      dur: 2.4,
    });
    let end = t;
    for (let k = 0; k < 5; k++)
      end = tone(ctx, out, t + 0.1 + k * 0.13, {
        type: 'triangle',
        f0: 540 + ((k * 197 + v * 90) % 260),
        f1: 700 + ((k * 131) % 180),
        gain: 0.022,
        attack: 0.12,
        dur: 0.9,
        lp: 1800,
      });
    return end + 1;
  },

  /** City Life: the visitors have: a long breath out. */
  matchGroan: (ctx, out, t, v) => {
    tone(ctx, out, t, {
      type: 'triangle',
      f0: 250 + v * 20,
      f1: 150,
      gain: 0.05,
      attack: 0.12,
      dur: 1.3,
      lp: 700,
    });
    return burst(ctx, out, t, {
      colour: 'pink',
      f0: 560,
      f1: 260,
      q: 0.8,
      gain: 0.4,
      attack: 0.15,
      dur: 1.7,
    });
  },

  /** City Life: the referee's whistle, with its pea. */
  matchWhistle: (ctx, out, t, v) => {
    let end = t;
    for (let k = 0; k < 9; k++)
      end = tone(ctx, out, t + k * 0.045, {
        f0: (k % 2 ? 2350 : 2520) + v * 60,
        gain: 0.05,
        attack: 0.008,
        dur: 0.07,
      });
    burst(ctx, out, t, { f0: 2450, q: 8, gain: 0.05, dur: 0.42 });
    return end;
  },

  /** The flying saucer's hum, a breath of it: a wobbling whistle over two low notes a shade apart. */
  saucer: (ctx, out, t, v) => {
    tone(ctx, out, t, { type: 'triangle', f0: 98, f1: 104, gain: 0.07, attack: 0.35, dur: 1.2, lp: 420 });
    tone(ctx, out, t, { type: 'triangle', f0: 101.5, f1: 98, gain: 0.06, attack: 0.35, dur: 1.2, lp: 420 });
    const base = [392, 440, 494, 523][Math.min(3, Math.floor(v * 4))]!;
    let end = t;
    for (let k = 0; k < 6; k++)
      end = tone(ctx, out, t + k * 0.19, {
        f0: base * (k % 2 ? 1.09 : 0.94),
        f1: base * (k % 2 ? 0.94 : 1.09),
        gain: 0.032,
        attack: 0.08,
        dur: 0.24,
      });
    return Math.max(end, t + 1.55);
  },

  /** Its beam: a ladder of little notes going up, with a shimmer round them. */
  beam: (ctx, out, t, v) => {
    burst(ctx, out, t, { f0: 900, f1: 4200, q: 3, gain: 0.05, attack: 0.3, dur: 1.5 });
    let end = t;
    for (let k = 0; k < 14; k++) {
      const f0 = 330 * 2 ** ([0, 4, 7, 11][k % 4]! / 12 + Math.floor(k / 4) * 0.5 + v * 0.1);
      end = tone(ctx, out, t + k * 0.1, { f0, f1: f0 * 1.05, gain: 0.05, attack: 0.02, dur: 0.22 });
    }
    return end;
  },

  /** Off it goes: a gulp, and a whistle that is soon out of hearing. */
  saucerAway: (ctx, out, t, v) => {
    tone(ctx, out, t, { f0: 420 + v * 40, f1: 160, gain: 0.1, dur: 0.3 });
    burst(ctx, out, t + 0.25, {
      colour: 'pink',
      f0: 300,
      f1: 3800,
      q: 1,
      gain: 0.16,
      attack: 0.25,
      dur: 1.1,
    });
    return tone(ctx, out, t + 0.25, { f0: 240, f1: 2900, gain: 0.09, attack: 0.12, dur: 1.2 });
  },

  /** Something is suddenly there: a cork and a puff of air. */
  poof: (ctx, out, t, v) => {
    tone(ctx, out, t, { f0: 260 + v * 60, f1: 720, gain: 0.12, dur: 0.1 });
    burst(ctx, out, t + 0.05, { colour: 'pink', filter: 'lowpass', f0: 2600, f1: 300, gain: 0.2, dur: 0.4 });
    return tone(ctx, out, t + 0.12, { f0: 1050 + v * 200, f1: 1600, gain: 0.03, dur: 0.25 });
  },

  /** A giant duck's step: a soft thud, and the squeak of rubber pressed and let go. */
  squeak: (ctx, out, t, v) => {
    tone(ctx, out, t, { f0: 82, f1: 44, gain: 0.26, dur: 0.26 });
    burst(ctx, out, t, { colour: 'brown', filter: 'lowpass', f0: 420, f1: 110, gain: 0.2, dur: 0.22 });
    const f = 610 + v * 170;
    tone(ctx, out, t + 0.04, {
      type: 'square',
      f0: f,
      f1: f * 1.75,
      gain: 0.034,
      attack: 0.02,
      dur: 0.12,
      lp: 3000,
    });
    tone(ctx, out, t + 0.04, { f0: f * 2, f1: f * 3.4, gain: 0.04, attack: 0.02, dur: 0.12 });
    burst(ctx, out, t + 0.17, { f0: 2600, f1: 1500, q: 2, gain: 0.05, dur: 0.1 });
    return tone(ctx, out, t + 0.2, {
      type: 'square',
      f0: f * 1.5,
      f1: f * 0.72,
      gain: 0.026,
      attack: 0.015,
      dur: 0.17,
      lp: 2600,
    });
  },

  /** It has found the bread: four quick mouthfuls. */
  gobble: (ctx, out, t, v) => {
    let end = t;
    for (let k = 0; k < 5; k++) {
      const at = t + k * 0.13;
      burst(ctx, out, at, { f0: 1100 + ((k * 0.37 + v) % 1) * 500, f1: 500, q: 2.5, gain: 0.16, dur: 0.07 });
      end = tone(ctx, out, at + 0.02, {
        type: 'triangle',
        f0: 300 + (k % 2) * 60 + v * 40,
        f1: 210,
        gain: 0.09,
        dur: 0.08,
      });
    }
    return end;
  },

  /** Something as big as a block of flats, in or out of the water. */
  splash: (ctx, out, t, v) => {
    burst(ctx, out, t, {
      colour: 'pink',
      filter: 'lowpass',
      f0: 3600,
      f1: 260,
      gain: 0.5,
      attack: 0.03,
      dur: 1.5,
    });
    burst(ctx, out, t + 0.12, { f0: 2400, f1: 900, q: 0.7, gain: 0.14, attack: 0.08, dur: 1.3 });
    let end = t;
    for (let k = 0; k < 7; k++)
      end = tone(ctx, out, t + 0.5 + k * 0.12 + ((k * 0.618 + v) % 1) * 0.08, {
        f0: 520 + ((k * 293) % 480),
        f1: 900 + ((k * 211) % 500),
        gain: 0.035 * (1 - k / 9),
        dur: 0.07,
      });
    return end;
  },
};

export const SOUND_NAMES = Object.keys(SOUNDS) as SoundName[];
