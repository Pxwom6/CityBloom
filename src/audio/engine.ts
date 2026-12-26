import type { Settings } from '../client/settings';
import { AmbientBed } from './ambient';
import { ambientMix, type AmbientMix, type AmbientScene } from './mix';
import { SOUNDS, type SoundName } from './sounds';

/** Shortest gap between two plays of the same sound (s); sirens are rarer. */
const MIN_GAP: Partial<Record<SoundName, number>> = {
  siren: 6,
  alert: 1.5,
  error: 0.15,
  quake: 3,
  boom: 1,
  firework: 0.22,
  fireworkCrackle: 0.6,
  matchCheer: 1.5,
  squeak: 0.28,
  gobble: 0.5,
  splash: 1,
};

/**
 * What may start sound. A mouse's press does; a finger's doesn't, only its lifting (in Safari, a context
 * made as the finger comes down stays silent), so every one of them is listened to, for good: an iPhone
 * stops the sound by itself for a call, the lock screen or another app, and only a press brings it back.
 */
const STARTS = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'] as const;

/** The time of `ctx` whose sound comes out of the loudspeaker at `at` (page clock, ms), as far as the browser says. */
function heardAt(ctx: AudioContext, at: number): number {
  const plain = ctx.currentTime + (at - performance.now()) / 1000;
  const { contextTime: c, performanceTime: p } = ctx.getOutputTimestamp?.() ?? {};
  const told = c && p ? c + (at - p) / 1000 : plain;
  // (What is heard now was made a little while ago, longer with headphones without a wire. Anything else is nonsense.)
  return told > plain + 0.02 || told < plain - 0.4 ? plain : told;
}

/**
 * Procedural audio: effects on demand and an ambient bed that follows the view. The browser only
 * allows audio after a user gesture, so the context is created on the first press or key.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfx: GainNode | null = null;
  private amb: GainNode | null = null;
  private bed: AmbientBed | null = null;
  private last = new Map<string, number>();
  /** Sounds actually scheduled, by name (tests and the debug panel read this). */
  readonly played: Partial<Record<string, number>> = {};

  constructor(private settings: Settings) {
    for (const type of STARTS)
      window.addEventListener(
        type,
        (e) => {
          if (type === 'pointerdown' && (e as PointerEvent).pointerType !== 'mouse') return;
          this.start();
        },
        { capture: true, passive: true },
      );
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      // (Safari refuses either while something else has the sound: the next press tries again.)
      if (document.hidden) void this.ctx.suspend().catch(() => undefined);
      else void this.ctx.resume().catch(() => undefined);
    });
    // Every button in the interface ticks softly.
    document.addEventListener(
      'click',
      (e) => {
        const el = e.target as HTMLElement | null;
        if (el?.closest?.('#ui button, #ui .clickable')) this.play('click');
      },
      true,
    );
  }

  /** Create the audio graph, or wake it (idempotent); must run inside a user gesture. */
  start(): void {
    if (this.ctx) {
      // (Not running: 'suspended', or Safari's own 'interrupted'.)
      if (this.ctx.state !== 'running' && !document.hidden) void this.ctx.resume().catch(() => undefined);
      return;
    }
    const AC = window.AudioContext as typeof AudioContext | undefined;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 6;
    this.master = ctx.createGain();
    this.sfx = ctx.createGain();
    this.amb = ctx.createGain();
    this.sfx.connect(this.master);
    this.amb.connect(this.master);
    this.master.connect(comp).connect(ctx.destination);
    this.bed = new AmbientBed(ctx, this.amb);
    this.apply(this.settings);
  }

  get running(): boolean {
    return this.ctx?.state === 'running';
  }

  private hushed: SoundName | null = null;
  /**
   * This sound was heard as the player acted (a shared city, `ahead.ts`): whoever is about to play it now that
   * the answer has come needn't.
   */
  heard(name: SoundName): void {
    this.hushed = name;
    setTimeout(() => (this.hushed = null));
  }

  /** Apply volume settings (squared, so the sliders feel even). */
  apply(s: Settings): void {
    this.settings = s;
    if (!this.ctx || !this.master || !this.sfx || !this.amb) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(s.muted ? 0 : s.masterVolume ** 2, t, 0.05);
    this.sfx.gain.setTargetAtTime(s.effectsVolume ** 2, t, 0.05);
    this.amb.gain.setTargetAtTime(s.ambientVolume ** 2, t, 0.05);
  }

  play(name: SoundName): void {
    if (this.hushed === name) {
      this.hushed = null;
      return;
    }
    const ctx = this.ctx;
    if (!ctx || !this.sfx || ctx.state !== 'running' || this.settings.muted) return;
    const now = ctx.currentTime;
    const gap = MIN_GAP[name] ?? 0.05;
    if (now - (this.last.get(name) ?? -1e9) < gap) return;
    this.last.set(name, now);
    SOUNDS[name](ctx, this.sfx, now + 0.01, Math.random());
    this.played[name] = (this.played[name] ?? 0) + 1;
  }

  /** The ways out of the effects and of the ambience, for sounds made elsewhere (the street's); null while there is nothing to hear. */
  bus(): { ctx: AudioContext; out: AudioNode; amb: AudioNode } | null {
    const { ctx, sfx, amb } = this;
    return ctx && sfx && amb && ctx.state === 'running' && !this.settings.muted
      ? { ctx, out: sfx, amb }
      : null;
  }

  /**
   * A sound kept with whatever makes it (a room's toys), not among the game's own. `at`: when it is to be heard (page
   * clock, ms), for what is played in time; without it, now.
   */
  playThis(
    name: string,
    make: (ctx: BaseAudioContext, out: AudioNode, t: number, v: number) => number,
    at?: number,
  ): boolean {
    const ctx = this.ctx;
    if (!ctx || !this.sfx || ctx.state !== 'running' || this.settings.muted) return false;
    const now = ctx.currentTime;
    if (now - (this.last.get(name) ?? -1e9) < 0.05) return false;
    this.last.set(name, now);
    make(
      ctx,
      this.sfx,
      at === undefined ? now + 0.01 : Math.max(now + 0.005, heardAt(ctx, at)),
      Math.random(),
    );
    this.played[name] = (this.played[name] ?? 0) + 1;
    return true;
  }

  /** Down in the street its own sounds take some of what is round about: given it all, this says what is left. */
  share: ((mix: AmbientMix) => AmbientMix) | null = null;

  /** Follow the view; call a few times a second. */
  update(scene: AmbientScene): void {
    if (!this.bed || !this.running) return;
    const mix = ambientMix(scene);
    this.bed.setMix(this.share ? this.share(mix) : mix);
    this.bed.tick();
  }

  /** Current ambient levels and scheduled event counts (for tests and the debug panel). */
  get ambient(): { mix: AmbientMix; events: AmbientBed['events'] } | null {
    return this.bed ? { mix: this.bed.levels, events: this.bed.events } : null;
  }
}
