import { PerspectiveCamera, Vector3 } from 'three';
import { vi } from 'vitest';
import type { RoomSpot, StreetPlace } from '../../relay/street';
import { cleanStreet } from '../../relay/street';
import type { Game } from '../../src/game';
import type { Company, FriendHere, Party } from '../../src/inside/company';
import { Goings } from '../../src/inside/motion';
import type { Built } from '../../src/inside/recipe';
import { RoomView, type Rect, type Shown } from '../../src/inside/view';
import { RoomStage } from '../../src/ui/inside/stage';
import { PLAIN } from '../../src/look/look';

/**
 * A room under a finger without a browser: the stage itself (`src/ui/inside/stage.ts`), looked at with the real camera
 * and felt for with the real finger (`RoomView.pick`), but for the graphics chip. Two of them make a room with a friend.
 */

/** An iPhone held sideways: the canvas, and the part of it nothing lies over. */
export const SIDEWAYS = { w: 844, h: 390, free: { x: 59, y: 62, w: 726, h: 303 } as Rect };

/** The page's clock (ms), the same for everybody. */
let clock = 0;
export const time = () => clock;

/** What the stage expects of a browser. */
export function page(): void {
  clock = 10_000;
  vi.stubGlobal('performance', { now: () => clock, timeOrigin: 1_700_000_000_000 });
  vi.stubGlobal('document', { hidden: false });
  vi.stubGlobal('requestAnimationFrame', () => 0);
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined });
}

type Loose = Record<string, unknown>;
type Known = { -readonly [K in keyof FriendHere]: FriendHere[K] };

/** The rooms' view with nothing to draw on: where everything stands on the canvas is as it is in the game. */
function blindView(): RoomView {
  const v = Object.create(RoomView.prototype) as RoomView & Loose;
  const at = () => new Vector3(0, 0.7, 0);
  Object.assign(v, {
    ...{ camera: new PerspectiveCamera(27, 1, 0.5, 120), go: new Goings(), cast: [], folds: [], room: null },
    ...{ when: { hour: 12, season: 'summer', weather: 'clear' }, calm: false, started: -1, last: 0 },
    ...{
      yaw: 0.24,
      tilt: 0.62,
      near: 1,
      goal: { yaw: 0.24, tilt: 0.62, near: 1 },
      look: at(),
      lookGoal: at(),
    },
    ...{ width: SIDEWAYS.w, height: SIDEWAYS.h, free: SIDEWAYS.free },
    ...{ stats: { frames: 0, calls: 0, tris: 0, ms: 0 }, light: { back: [] } },
    show(room: Built) {
      Object.assign(v, { room, go: new Goings(room.toys, room.cues), folds: room.walls.map(() => 0) });
      Object.assign(v, { started: -1 });
      v.setPose({ yaw: room.yaw, tilt: 0.62, near: 1 });
    },
    setWhen: (when: unknown) => Object.assign(v, { when }),
    setPeople: (cast: Shown[]) => Object.assign(v, { cast }),
    resize: (width: number, height: number, free: Rect) => Object.assign(v, { width, height, free }),
    ...{ dancing: () => undefined, bytes: () => 0, held: () => null },
    // (As `draw` has it, up to where it draws.)
    draw(now: number) {
      const o = v as unknown as {
        [k in 'yaw' | 'tilt' | 'near' | 'last' | 'started']: number;
      } & { goal: { yaw: number; tilt: number; near: number }; look: Vector3; lookGoal: Vector3 } & {
        go: Goings;
        aim(): void;
        foldWalls(room: Built, dt: number, first: boolean): void;
      };
      const dt = o.last ? Math.min(0.1, (now - o.last) / 1000) : 1 / 60;
      const first = o.started < 0;
      if (first) o.started = now;
      o.last = now;
      const ease = first ? 1 : 1 - Math.exp(-dt * 9);
      for (const k of ['yaw', 'tilt', 'near'] as const) o[k] += (o.goal[k] - o[k]) * ease;
      o.look.lerp(o.lookGoal, first ? 1 : 1 - Math.exp(-dt * 5));
      o.aim();
      o.foldWalls(v.room!, dt, first);
      o.go.step(dt, first);
      v.stats.frames++;
    },
  });
  return v;
}

/** One player's page in a room. */
export class Glass {
  readonly friends = new Map<number, Known>();
  readonly stage: RoomStage;
  /** All that was said in the room, in order. */
  readonly lines: string[] = [];
  private company: Company | null = null;

  constructor(
    readonly world: Together,
    readonly id: number,
    design: string,
    building: number | null,
  ) {
    const party = (): Party => ({
      ...{ friends: this.friends, you: this.id, look: { cap: '#d8433b', car: null }, slow: false },
      ...{ others: world.pages.length - 1, door: { x: 0, y: 0, z: 0, heading: 0 }, time: () => clock },
      send: (m: StreetPlace) => world.say(this.id, m),
    });
    const here = {
      name: (id: number) => ['', 'Ada', 'Sam', 'Kit'][id] ?? 'Somebody',
      colour: () => '#2f7fd0',
      hereWords: () => null,
      indoors: (c: Company | null) => (this.company = c)?.meet(party()),
    };
    const settings = {
      fpsCap: 0,
      batterySaver: false,
      leftHanded: false,
      reduceFlashes: false,
      quality: 'phone',
    };
    const game = {
      ...{ settings, cover: false, street: null, audio: null, lessMotion: false },
      world: { buildings: new Map(), civics: new Map(), ground: { h: () => 0 } },
      mates: {
        line: building === null ? null : { color: this.id },
        here: building === null ? null : here,
        down() {},
      },
    } as unknown as Game;
    const it = { design, when: { hour: 11, season: 'summer', weather: 'clear' } } as const;
    this.stage = new RoomStage(
      game,
      building === null ? { pretend: it } : { door: { building }, n: 0, pretend: it },
    );
    this.stage.view = blindView();
    this.stage.subscribe(() => {
      const { said } = this.stage;
      if (said && said.text !== this.lines.at(-1)) this.lines.push(said.text);
    });
    this.stage.place(SIDEWAYS.w, SIDEWAYS.h, SIDEWAYS.free);
  }
  /** A frame of this page's. */
  frame(): void {
    (this.stage as unknown as { frame(now: number): void }).frame(clock);
  }
  hear(from: number, m: StreetPlace): void {
    const f = this.friends.get(from) ?? { id: from, shirt: '#2f7fd0', look: PLAIN, said: null };
    this.friends.set(from, f);
    f.said = { m: m as StreetPlace & { r: RoomSpot }, at: clock };
    this.company?.hear(f, m, clock);
  }
  tap(x: number, y: number): void {
    this.stage.tap(x, y, true);
  }
  get toys() {
    return this.stage.state().toys;
  }
}

/** Several of them; what one says the others hear `late` ms after. */
export class Together {
  readonly pages: Glass[] = [];
  private air: { at: number; to: Glass; from: number; m: StreetPlace }[] = [];
  constructor(public late = 60) {}

  async enter(design: string, id: number, building: number | null = 7): Promise<Glass> {
    const p = new Glass(this, id, design, building);
    this.pages.push(p);
    await p.stage.enter();
    return p;
  }
  say(from: number, m: StreetPlace): void {
    const clean = cleanStreet(JSON.parse(JSON.stringify(m)) as Loose) as StreetPlace;
    for (const to of this.pages)
      if (to.id !== from) this.air.push({ at: clock + this.late, to, from, m: clean });
  }
  run(ms: number, each: () => void = () => undefined): void {
    for (const end = clock + ms; clock < end;) {
      clock += 1000 / 60;
      this.air = this.air.filter((w) => w.at > clock || (w.to.hear(w.from, w.m), false));
      for (const p of this.pages) p.frame();
      each();
    }
  }
}
