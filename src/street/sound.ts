import type {
  AroundName,
  Loop,
  LoopName,
  LoopState,
  OnceName,
  PlayOptions,
  Spot,
} from '../audio/streetSounds';
import { StreetSounds, type Bus } from '../audio/streetSounds';
import type { ToyCar } from './car';
import { isGarageKind, VEHICLES, type Voice } from './garage';
import type { StreetEvent } from './street';

export type { Bus };

/** What is underfoot, or under the wheels. */
export type Under = 'stone' | 'grass' | 'sand' | 'snow' | 'wood' | 'water';

const STEPS: Record<Under, OnceName> = {
  stone: 'stepStone',
  grass: 'stepGrass',
  sand: 'stepSand',
  snow: 'stepSnow',
  wood: 'stepWood',
  water: 'stepWater',
};

/** What else there is to drive sounds like, by the first of these its name has in it; anything else is a car. */
const VOICES: readonly (readonly [RegExp, NonNullable<Voice['engine']>, Voice['horn']])[] = [
  [/taxi/, 'engineTaxi', 'hornTaxi'],
  [/fire/, 'engineFire', 'hornFire'],
  [/bus|coach/, 'engineBus', 'hornBus'],
  [/tram/, 'engineTram', 'hornTram'],
  [/boat|ferry|dinghy|launch/, 'engineBoat', 'hornBoat'],
  [/scoot|moped|motorbike/, 'engineScooter', 'hornScooter'],
  [/van|truck|lorry|ambulance|ice/, 'engineVan', 'hornVan'],
];

/** The engine (a rowing boat has none) and the horn of whatever somebody drives. */
export function voiceOf(model: string): Voice {
  if (isGarageKind(model)) return VEHICLES[model].voice;
  const v = VOICES.find(([is]) => is.test(model.toLowerCase()));
  return v ? { engine: v[1], horn: v[2], pitch: 1 } : { engine: 'engineCar', horn: 'hornCar', pitch: 1 };
}

/**
 * How hard a car's engine pulls (0 to 1) with the pedal so far down. Left to follow its lane a car keeps behind whoever is
 * in front, pedal or no pedal: it pulls as hard as it has room to, and one that stands in a queue only ticks over.
 */
export function pull(b: Pick<ToyCar, 'v' | 'led' | 'guide'>, go: number): number {
  if (go <= 0.1) return 0;
  const top = b.led && b.guide ? b.guide.top : Infinity;
  return Math.max(0, Math.min(1, 0.3 + (top - b.v) / 3, top / 3));
}

/** What happens to the player, told from the names of sounds (some are both: `jump`, `bump`). */
const EVENTS: Record<StreetEvent, true> = {
  step: true,
  jump: true,
  land: true,
  hop: true,
  hopped: true,
  door: true,
  bump: true,
  horn: true,
  answer: true,
  wave: true,
  call: true,
  photo: true,
  down: true,
  up: true,
  knock: true,
};

/**
 * The street's sounds as the street has them. `play` takes what happened to the player (`StreetEvent`, as `street.ts`
 * tells it) or any sound by its name (docs/plans/street-sounds.md); `motor` is what they drive; `loop` and `ambience` are
 * `StreetSounds`' own.
 */
export class StreetSound {
  readonly all: StreetSounds;
  private engine: Loop | null = null;
  private model = 'sedan';
  private driving: string | null = null;
  /** They are in the air on their way into a car: the next door is its shutting. */
  private hopping = false;

  constructor(bus: () => Bus | null) {
    this.all = new StreetSounds(bus);
  }

  /** What happened to the player: how hard, or how many; and what is underfoot. */
  play(what: StreetEvent, how?: number, under?: Under): void;
  /** A sound by its name. */
  play(name: OnceName, o?: PlayOptions): void;
  play(what: StreetEvent | OnceName, how: number | PlayOptions = 0, under: Under = 'stone'): void {
    if (typeof how === 'object') this.all.play(what as OnceName, how);
    else if (what in EVENTS) this.event(what as StreetEvent, how, under);
    else this.all.play(what as OnceName);
  }

  loop(name: LoopName, o?: LoopState): Loop {
    return this.all.loop(name, o);
  }

  ambience(kind: AroundName, amount: number, at?: Spot): void {
    this.all.ambience(kind, amount, at);
  }

  /** 0 out in the street, 1 shut in a room. */
  set indoors(share: number) {
    this.all.indoors = Math.max(0, Math.min(1, share));
  }

  get indoors(): number {
    return this.all.indoors;
  }

  /**
   * The motor of what they are in, its speed (m/s) and how hard it pulls (0 to 1, `pull`; or just whether the pedal is
   * down); null when they are on foot.
   */
  motor(speed: number | null, load: number | boolean, model = this.model): void {
    if (speed === null) {
      this.engine?.stop();
      this.engine = this.driving = null;
      return;
    }
    if (this.driving !== model) {
      this.engine?.stop();
      const { engine } = voiceOf(model);
      this.engine = engine && this.all.loop(engine);
      this.driving = this.model = model;
    }
    this.engine?.set({ n: Math.abs(speed), load: Number(load) });
  }

  /** The horn of one of these, the player's own or (`at`) somebody else's. */
  horn(model: string, at?: Spot, gain = 1): void {
    const { horn, pitch } = voiceOf(model);
    this.all.play(horn, { at, pitch, gain });
  }

  /** They are in a room: so the street is hardly heard, and what the room itself sounds like (none: they are out again). */
  room(hum: readonly (readonly [AroundName, number])[] | null): void {
    for (const [kind] of this.hum) this.all.ambience(kind, 0);
    this.hum = hum ?? [];
    this.indoors = hum ? 1 : 0;
    for (const [kind, much] of this.hum) this.all.ambience(kind, much);
  }
  private hum: readonly (readonly [AroundName, number])[] = [];

  private event(what: StreetEvent, how: number, under: Under): void {
    const { all } = this;
    switch (what) {
      case 'step': {
        // (2.6 m/s is a walk, 5.6 a run.)
        const quick = Math.max(0, Math.min(1, (how - 2.6) / 3));
        all.play(STEPS[under], { how: quick, gain: 0.62 + 0.38 * quick });
        break;
      }
      case 'jump':
        all.play('jump');
        break;
      case 'land':
        all.play('land', { how: how / 8, gain: 0.6 + Math.min(0.4, how / 14) });
        all.play(STEPS[under], { how: 1 });
        break;
      case 'hop':
        this.hopping = true;
        all.play('carOpen');
        all.play('jump', { after: 0.09, gain: 0.7 });
        break;
      case 'door':
        if (!this.hopping) all.play('carOpen');
        all.play('carShut', { after: this.hopping ? 0 : 0.24 });
        this.hopping = false;
        break;
      case 'knock':
        for (const [k, after] of [0, 0.17].entries())
          all.play('stepWood', { how: 1, pitch: 1.5 - k * 0.15, after });
        break;
      case 'bump':
        all.play('bump', { how: how / 14, gain: 0.55 + Math.min(0.45, how / 24) });
        break;
      case 'horn':
        this.horn(this.model);
        break;
      case 'hopped':
        for (let k = 0; k < Math.min(3, how); k++)
          all.play('hup', { pitch: 0.85 + 0.45 * Math.random(), gain: 0.8, after: k * 0.14 });
        break;
      case 'wave':
        all.play('wave');
        // Those who wave back say so too.
        for (let k = 0; k < Math.min(2, how); k++)
          all.play('wave', { pitch: 0.75 + 0.6 * Math.random(), gain: 0.55, after: 0.65 + k * 0.38 });
        break;
      case 'call':
        all.play('carDrop');
        break;
      case 'photo':
        all.play('camera');
        break;
      case 'up':
        all.rest();
        break;
      case 'answer':
      case 'down':
        // (`ear.ts` knows where the car that answers is.)
        break;
    }
  }

  dispose(): void {
    this.motor(null, 0);
    this.all.dispose();
  }
}
