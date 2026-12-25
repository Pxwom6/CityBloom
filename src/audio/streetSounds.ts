import { AROUND, type Around, type AroundName } from './streetAmbience';
import { Kit } from './streetKit';
import { TRIM } from './streetLevels';
import { LOOPS, type EngineName, type LoopName, type LoopSound, type Running } from './streetLoops';
import { ONCE, type Once, type OnceName } from './streetOnce';

export type { AroundName, EngineName, LoopName, OnceName };

/** Where the street's sounds go: through the game's own sliders (`AudioEngine.bus`). */
export interface Bus {
  ctx: AudioContext;
  /** Effects. */
  out: AudioNode;
  /** Ambience. */
  amb?: AudioNode;
}

/** Somewhere in the city (m). It may move: it is looked at again as long as the sound goes on. */
export interface Spot {
  x: number;
  z: number;
}

export interface PlayOptions {
  /** Where it is; left out, it is the player's own and heard as it is. */
  at?: Spot;
  /** Louder or quieter than it is (1). */
  gain?: number;
  /** Higher and quicker, or lower and slower, than it is (1). */
  pitch?: number;
  /** How hard, how fast, how full: 0 to 1. */
  how?: number;
  /** Not at once, but so many seconds from now. */
  after?: number;
}

export interface LoopState {
  at?: Spot;
  gain?: number;
  pitch?: number;
  /** What it follows (docs/plans/street-sounds.md: metres a second for whatever moves, 0 to 1 for the rest). */
  n?: number;
  /** An engine's pedal, 0 to 1. */
  load?: number;
}

/** A sound that goes on. It is heard while there is room for it; set it and forget it. */
export interface Loop {
  set(to: LoopState): void;
  stop(): void;
  /** Is it being made now? */
  readonly heard: boolean;
}

/**
 * How many sounds are made at once, whatever happens in the street: `voices` (of which `loops` may go on and `around` may
 * be of the ambience's now-and-thens), and as many as `beds` of what never stops.
 */
export const MOST = { voices: 16, loops: 7, around: 5, beds: 4 };

/** Seconds between one look at everything that is going on and the next, and how far ahead things are made. */
const LOOK = 0.045;
const AHEAD = 0.2;
/** Quieter than this isn't made at all. */
const FAINT = 0.03;
/** The ambience has no place, but it gives way to whatever is nearer than this (m). */
const BACKGROUND = 45;

const decibels = (d: number): number => Math.pow(10, d / 20);

/** How loud something is `away` metres off when it is half as loud at `near`: 1 at the ear, nothing far away. */
export function fall(away: number, near: number): number {
  const far = near * 7;
  if (away >= far) return 0;
  const edge = Math.min(1, (far - away) / (far * 0.25));
  return edge / (1 + Math.pow(away / near, 1.7));
}

interface Voice {
  name: string;
  out: GainNode;
  pan: StereoPannerNode | null;
  /** How far off: 0 is the player's own. */
  away: number;
  /** When it is over by itself, and when it began. */
  end: number;
  since: number;
  sources: AudioScheduledSourceNode[];
  at?: Spot;
  near: number;
  /** Its loudness before how far off it is. */
  gain: number;
  kind: 'once' | 'loop' | 'around';
  running?: Running;
}

interface Going {
  name: LoopName;
  sound: LoopSound;
  state: { at?: Spot; gain: number; pitch: number; n: number; load: number };
  voice: Voice | null;
  /** Since when there has been nothing to hear of it. */
  still: number;
}

interface Layer {
  name: AroundName;
  sound: Around;
  amount: number;
  /** The amount once walls are thought of. */
  here: number;
  at?: Spot;
  next: number;
  bed: { voice: Voice; idle: number } | null;
}

/**
 * The street's sounds, by name. `play` for what is over in a moment, `loop` for what goes on, `ambience` for what is round
 * about. Whoever holds it says where the player is (`listen`) and gives it a moment every frame (`tick`).
 */
export class StreetSounds {
  /** 0 out in the street, 1 shut in a room: the street is hardly heard, and rain is on the roof. */
  indoors = 0;
  /** How often each was made (tests and tools read this). */
  readonly played: Partial<Record<string, number>> = {};
  private readonly voices: Voice[] = [];
  private readonly loops: Going[] = [];
  private readonly layers = new Map<AroundName, Layer>();
  private readonly last = new Map<string, number>();
  private ear = { x: 0, z: 0, c: 1, s: 0 };
  private mix: { ctx: AudioContext; fx: GainNode; amb: GainNode } | null = null;
  private looked = -1;
  private over = false;

  constructor(
    private readonly bus: () => Bus | null,
    /** Dice, 0 to 1 (a test's fall the same every time). */
    private readonly roll: () => number = Math.random,
  ) {}

  /** Where the player is, and which way they look: (cos, sin) of `yaw` is (x, z). */
  listen(x: number, z: number, yaw: number): void {
    this.ear = { x, z, c: Math.cos(yaw), s: Math.sin(yaw) };
  }

  /** Make it, now. False: it can't be heard (too far, no room for it, the sound is off). */
  play(name: OnceName, o: PlayOptions = {}): boolean {
    const m = this.ready();
    if (!m) return false;
    const sound: Once = ONCE[name];
    const now = m.ctx.currentTime;
    const gap = sound.gap ?? 0.03;
    if (now - (this.last.get(name) ?? -9) < gap) return false;
    const v = this.voice(m, name, 'once', sound, { at: o.at, gain: o.gain ?? 1 });
    if (!v) return false;
    this.last.set(name, now);
    const nth = (this.played[name] = (this.played[name] ?? 0) + 1);
    const k = new Kit(
      m.ctx,
      v.out,
      now + 0.006 + (o.after ?? 0),
      this.roll,
      o.pitch ?? 1,
      clamp(o.how ?? 0),
      nth,
    );
    sound.make(k);
    v.sources = k.sources;
    v.end = k.end;
    return true;
  }

  /** Something that goes on until it is stopped. */
  loop(name: LoopName, o: LoopState = {}): Loop {
    const sound: LoopSound = LOOPS[name];
    const g: Going = {
      name,
      sound,
      state: { at: o.at, gain: o.gain ?? 1, pitch: o.pitch ?? 1, n: o.n ?? sound.n0, load: o.load ?? 0 },
      voice: null,
      still: 0,
    };
    if (!this.over) this.loops.push(g);
    return {
      set: (to) => {
        for (const [k, v] of Object.entries(to)) if (v !== undefined) Object.assign(g.state, { [k]: v });
      },
      stop: () => {
        const i = this.loops.indexOf(g);
        if (i >= 0) this.loops.splice(i, 1);
        if (g.voice) this.cut(g.voice, 0.05);
        g.voice = null;
      },
      get heard() {
        return !!g.voice;
      },
    };
  }

  /** What is round about, 0 (none) to 1: it gets there in a second, and stays until told otherwise. */
  ambience(kind: AroundName, amount: number, at?: Spot): void {
    const a = clamp(amount);
    let l = this.layers.get(kind);
    if (!l) {
      if (!a || this.over) return;
      this.layers.set(
        kind,
        (l = { name: kind, sound: AROUND[kind], amount: 0, here: 0, next: 0, bed: null }),
      );
    }
    // (One that starts doesn't start with a crowd of everything it has.)
    if (!l.amount && a && this.mix) l.next = this.mix.ctx.currentTime + this.roll() * 0.8;
    l.amount = a;
    l.at = at;
  }

  /** What is being made now: how many voices and beds, and their names. */
  get now(): { voices: number; beds: number; names: string[] } {
    const beds = [...this.layers.values()].filter((l) => l.bed);
    return {
      voices: this.voices.length,
      beds: beds.length,
      names: [...this.voices.map((v) => v.name), ...beds.map((l) => l.name)],
    };
  }

  /** Every frame. */
  tick(): void {
    const m = this.ready();
    if (!m) return;
    const now = m.ctx.currentTime;
    if (now - this.looked < LOOK && now >= this.looked) return;
    this.looked = now;
    for (let i = this.voices.length - 1; i >= 0; i--) {
      const v = this.voices[i]!;
      if (now > v.end + 0.05) {
        v.out.disconnect();
        this.voices.splice(i, 1);
      } else if (v.at) this.place(v, m.ctx, 0.05);
    }
    this.fading = this.fading.filter((f) => {
      if (now > f.until) f.out.disconnect();
      return now <= f.until;
    });
    this.goOn(m, now);
    this.roundAbout(m, now);
  }

  /** They are on their way up: everything fades, and nothing more is made. */
  rest(seconds = 0.5): void {
    this.over = true;
    const m = this.mix;
    if (m) for (const g of [m.fx, m.amb]) g.gain.setTargetAtTime(0, m.ctx.currentTime, seconds / 4);
  }

  /** Everything is stopped and let go of. */
  dispose(): void {
    this.rest(0.12);
    const m = this.mix;
    this.mix = null;
    this.loops.length = 0;
    this.layers.clear();
    const all = this.voices.splice(0);
    if (!m) return;
    const quiet = m.ctx.currentTime + 0.15;
    for (const v of [...all, ...this.beds.splice(0)]) for (const s of v.sources) stop(s, quiet);
    // (By the page's clock, not the sound's: that one may have been stopped.)
    setTimeout(() => {
      m.fx.disconnect();
      m.amb.disconnect();
    }, 250);
  }

  private readonly beds: Voice[] = [];
  /** Voices sent away, for the moment they take to fade. */
  private fading: { out: GainNode; until: number }[] = [];

  /** The way out, if there is anything to hear; when there isn't, nothing is kept going behind a mute. */
  private ready(): { ctx: AudioContext; fx: GainNode; amb: GainNode } | null {
    if (this.over) return null;
    const b = this.bus();
    if (!b) {
      if (this.voices.length || this.beds.length) this.drop();
      return null;
    }
    if (this.mix?.ctx !== b.ctx) {
      const make = (to: AudioNode) => {
        const g = b.ctx.createGain();
        g.connect(to);
        return g;
      };
      this.mix = { ctx: b.ctx, fx: make(b.out), amb: make(b.amb ?? b.out) };
      this.looked = -1;
    }
    return this.mix;
  }

  private drop(): void {
    for (const v of [...this.voices.splice(0), ...this.beds.splice(0)]) {
      for (const s of v.sources) stop(s, 0);
      v.out.disconnect();
    }
    for (const g of this.loops) g.voice = null;
    for (const l of this.layers.values()) l.bed = null;
  }

  private away(at: Spot | undefined): number {
    return at ? Math.hypot(at.x - this.ear.x, at.z - this.ear.z) : 0;
  }

  /** A voice for it, if it can be heard and there is room: one farther off makes way. */
  private voice(
    m: { ctx: AudioContext; fx: GainNode; amb: GainNode },
    name: keyof typeof TRIM,
    kind: Voice['kind'],
    sound: { near: number },
    o: { at?: Spot; gain: number; away?: number; side?: number },
  ): Voice | null {
    const away = o.away ?? this.away(o.at);
    if ((o.at ? fall(this.away(o.at), sound.near) : 1) * o.gain < FAINT) return null;
    if (!this.room(away, kind)) return null;
    const { ctx } = m;
    const out = ctx.createGain();
    out.gain.value = 0;
    // (A browser without one hears it in the middle.)
    const pan = (o.at || o.side) && ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const to = kind === 'around' ? m.amb : m.fx;
    if (pan) out.connect(pan).connect(to);
    else out.connect(to);
    const v: Voice = {
      ...{ name, out, pan, away, end: Infinity, since: ctx.currentTime, sources: [] },
      ...{ at: o.at, near: sound.near, gain: o.gain * decibels(TRIM[name]), kind },
    };
    if (pan && o.side) pan.pan.value = o.side;
    this.place(v, ctx, 0);
    this.voices.push(v);
    return v;
  }

  /** How loud it is from here, and on which side. */
  private place(v: Voice, ctx: AudioContext, soon: number): void {
    let g = v.gain;
    if (v.at) {
      const dx = v.at.x - this.ear.x;
      const dz = v.at.z - this.ear.z;
      const away = Math.hypot(dx, dz);
      if (v.kind !== 'around') v.away = away;
      g *= fall(away, v.near);
      // (What is at their feet is in the middle; and never all in one ear.)
      const side =
        away < 0.01 ? 0 : ((dz * this.ear.c - dx * this.ear.s) / away) * Math.min(1, away / 5) * 0.75;
      if (v.pan) {
        if (soon) v.pan.pan.setTargetAtTime(side, ctx.currentTime, soon);
        else v.pan.pan.value = side;
      }
    }
    if (soon) v.out.gain.setTargetAtTime(g, ctx.currentTime, soon);
    else v.out.gain.value = g;
  }

  private room(away: number, kind: Voice['kind']): boolean {
    const mine = kind === 'once' ? this.voices : this.voices.filter((v) => v.kind === kind);
    const most = kind === 'once' ? MOST.voices : kind === 'loop' ? MOST.loops : MOST.around;
    const full = this.voices.length >= MOST.voices;
    if (!full && mine.length < most) return true;
    // (The ambience waits its turn: it never sends another of its own away, nor anything else.)
    if (kind === 'around') return false;
    let worst: Voice | null = null;
    for (const v of full ? this.voices : mine)
      if (
        !worst ||
        v.away > worst.away ||
        (v.away === worst.away &&
          (v.kind === 'loop' ? 1 : 0) * 1e9 + v.since < (worst.kind === 'loop' ? 1 : 0) * 1e9 + worst.since)
      )
        worst = v;
    if (!worst) return true;
    if (worst.away < away || (worst.away === away && worst.kind === 'loop')) return false;
    this.cut(worst, 0.012);
    return true;
  }

  /** Away with it, quickly but without a click. */
  private cut(v: Voice, soon: number): void {
    const i = this.voices.indexOf(v);
    if (i >= 0) this.voices.splice(i, 1);
    for (const g of this.loops) if (g.voice === v) g.voice = null;
    const ctx = this.mix?.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    v.out.gain.setTargetAtTime(0, t, soon);
    for (const s of v.sources) stop(s, t + soon * 6);
    this.fading.push({ out: v.out, until: t + soon * 7 });
  }

  /** What goes on: the nearest are heard, each follows what it was told. */
  private goOn(m: { ctx: AudioContext; fx: GainNode; amb: GainNode }, now: number): void {
    const { loops } = this;
    const from = (g: Going) => this.away(g.state.at);
    const list = [...loops].sort((a, b) => from(a) - from(b));
    let heard = 0;
    for (const g of list) {
      const { sound, state } = g;
      const away = from(g);
      const loud = state.gain * (sound.outside ? 1 - 0.85 * this.indoors : 1);
      const silent = !!sound.silentAt0 && Math.abs(state.n) < 0.01;
      if (!silent) g.still = now;
      const wanted =
        heard < MOST.loops && (state.at ? fall(away, sound.near) : 1) * loud >= FAINT && now - g.still < 0.4;
      if (!wanted) {
        if (g.voice) this.cut(g.voice, 0.06);
        continue;
      }
      heard++;
      if (!g.voice) {
        if (silent) continue;
        const v = this.voice(m, g.name, 'loop', sound, { at: state.at, gain: loud });
        if (!v) continue;
        this.played[g.name] = (this.played[g.name] ?? 0) + 1;
        const to = v.out.gain.value;
        v.out.gain.value = 0;
        v.out.gain.setTargetAtTime(to, now, 0.05);
        v.running = sound.start({ ctx: m.ctx, out: v.out, r: this.roll });
        v.sources = v.running.sources;
        g.voice = v;
      }
      const v = g.voice;
      v.at = state.at;
      v.gain = loud * decibels(TRIM[g.name]);
      this.place(v, m.ctx, 0.05);
      v.running!.set(state.n, state.load, state.pitch);
      v.running!.tick?.(now + AHEAD);
    }
  }

  /** What is round about: its beds glide to their amounts, and its now-and-thens come when they are due. */
  private roundAbout(m: { ctx: AudioContext; fx: GainNode; amb: GainNode }, now: number): void {
    const amounts = new Map<Layer, number>();
    const rain = this.layers.get('rain');
    if (rain?.amount && this.indoors > 0 && !this.layers.has('rainRoof')) this.ambience('rainRoof', 0.001);
    for (const l of this.layers.values()) {
      // (A place's own amount goes with how far off it is; what is made there is made as loud as it is there.)
      let a = l.amount * (l.sound.outside ? 1 - (l.name === 'rain' ? 1 : 0.85) * this.indoors : 1);
      if (l.name === 'rainRoof') a = Math.max(a, (rain?.amount ?? 0) * this.indoors);
      l.here = a;
      if (l.at) a *= fall(this.away(l.at), l.sound.near);
      amounts.set(l, a < 0.015 ? 0 : a);
    }
    // The loudest few have beds.
    const first = [...amounts].filter(([l, a]) => l.sound.bed && a).sort((a, b) => b[1] - a[1]);
    const may = new Set(first.slice(0, MOST.beds).map(([l]) => l));
    for (const [l, a] of amounts) {
      if (l.bed) {
        l.bed.voice.running!.set(may.has(l) ? a : 0, 0, 1);
        if (may.has(l)) l.bed.idle = now;
        else if (now - l.bed.idle > 1.6 || may.size >= MOST.beds) {
          this.beds.splice(this.beds.indexOf(l.bed.voice), 1);
          this.cut(l.bed.voice, 0.08);
          l.bed = null;
        }
      }
      if (!a) {
        if (!l.amount && !l.bed) this.layers.delete(l.name);
        continue;
      }
      if (!l.sound.now || now + AHEAD < l.next) continue;
      const at = Math.max(now + 0.01, l.next);
      const side = l.at ? 0 : (this.roll() * 2 - 1) * l.sound.wide;
      const v = this.voice(m, l.name, 'around', l.sound, {
        ...{ at: l.at, gain: 0.35 + 0.65 * l.here, away: BACKGROUND, side },
      });
      if (!v) {
        l.next = at + 0.3;
        continue;
      }
      const k = new Kit(m.ctx, v.out, at, this.roll);
      const wait = l.sound.now(k, a);
      this.played[l.name] = (this.played[l.name] ?? 0) + 1;
      v.sources = k.sources;
      v.end = k.end;
      l.next = at + wait;
    }
    for (const l of may) if (!l.bed && this.beds.length < MOST.beds) this.lay(m, l, amounts.get(l)!, now);
  }

  private lay(m: { ctx: AudioContext; amb: GainNode }, l: Layer, a: number, now: number): void {
    const out = m.ctx.createGain();
    out.gain.value = decibels(TRIM[l.name]);
    out.connect(m.amb);
    const running = l.sound.bed!({ ctx: m.ctx, out, r: this.roll });
    running.set(a, 0, 1);
    const voice: Voice = {
      ...{ name: l.name, out, pan: null, away: BACKGROUND, end: Infinity, since: now, near: l.sound.near },
      ...{ gain: 1, kind: 'around', sources: running.sources, running },
    };
    this.beds.push(voice);
    l.bed = { voice, idle: now };
  }
}

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/** Stop it then; one that was over long ago doesn't mind. */
function stop(s: AudioScheduledSourceNode, at: number): void {
  try {
    s.stop(at);
  } catch {
    /* (Never started: nothing to stop.) */
  }
}
