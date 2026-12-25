/**
 * A Web Audio context that makes no sound and takes nothing on trust: whatever a browser would refuse, or play as a
 * click, it throws at. Its clock is the test's to move.
 */
export class FakeAudio {
  currentTime = 0;
  sampleRate = 8000;
  state = 'running';
  readonly nodes: FakeNode[] = [];
  readonly destination = this.node('destination');

  node(kind: string, params: Record<string, number> = {}): FakeNode {
    const n = new FakeNode(this, kind);
    for (const [k, v] of Object.entries(params))
      (n as unknown as Record<string, FakeParam>)[k] = new FakeParam(this, v);
    this.nodes.push(n);
    return n;
  }

  createGain = () => this.node('gain', { gain: 1 });
  createStereoPanner = () => this.node('pan', { pan: 0 });
  createBiquadFilter = () => this.node('filter', { frequency: 350, Q: 1, gain: 0 });
  createOscillator = () => this.node('osc', { frequency: 440, detune: 0 });
  createBufferSource = () => this.node('noise', { playbackRate: 1 });
  createPeriodicWave = () => ({});
  createBuffer = (_: number, n: number) => ({ getChannelData: () => new Float32Array(n) });

  /** Sources that have been started and aren't over. */
  get sounding(): FakeNode[] {
    return this.nodes.filter((n) => n.started !== null && n.stopped > this.currentTime);
  }

  as(): AudioContext {
    return this as unknown as AudioContext;
  }
}

export class FakeParam {
  readonly told: [what: string, value: number, at: number][] = [];
  private last = 0;
  constructor(
    private readonly ctx: FakeAudio,
    private v: number,
  ) {}
  get value(): number {
    return this.v;
  }
  set value(v: number) {
    if (!Number.isFinite(v)) throw new Error(`a value of ${v}`);
    this.v = v;
  }
  private tell(what: string, v: number, at: number): this {
    if (!Number.isFinite(v) || !Number.isFinite(at) || at < 0) throw new Error(`${what} ${v} at ${at}`);
    if (what === 'exponential' && v <= 0) throw new Error(`an exponential ramp to ${v}`);
    if (what !== 'target' && at < this.last - 1e-9) throw new Error(`${what} at ${at}, before ${this.last}`);
    if (what !== 'target') this.last = at;
    if (what === 'exponential' && this.told.length && this.told.at(-1)![1] <= 0)
      throw new Error('an exponential ramp from nothing');
    this.told.push([what, v, at]);
    this.v = v;
    return this;
  }
  setValueAtTime = (v: number, at: number) => this.tell('set', v, at);
  linearRampToValueAtTime = (v: number, at: number) => this.tell('linear', v, at);
  exponentialRampToValueAtTime = (v: number, at: number) => this.tell('exponential', v, at);
  setTargetAtTime = (v: number, at: number, soon: number) => {
    if (!(soon > 0)) throw new Error(`a target in ${soon} s`);
    return this.tell('target', v, Math.max(at, this.ctx.currentTime));
  };
}

export class FakeNode {
  readonly to = new Set<unknown>();
  started: number | null = null;
  stopped = Infinity;
  declare gain: FakeParam;
  declare pan: FakeParam;
  declare frequency: FakeParam;
  constructor(
    private readonly ctx: FakeAudio,
    readonly kind: string,
  ) {}
  setPeriodicWave(): void {}
  connect<T>(to: T): T {
    this.to.add(to);
    return to;
  }
  disconnect(): void {
    this.to.clear();
  }
  start(at = 0): void {
    if (this.started !== null) throw new Error('started twice');
    this.started = Math.max(at, this.ctx.currentTime);
  }
  stop(at = 0): void {
    if (this.started === null) throw new Error('stopped before it was started');
    this.stopped = Math.max(at, this.ctx.currentTime);
  }
}
