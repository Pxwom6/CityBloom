import type { StreetPlace } from '../../relay/street';
import { cleanStreet } from '../../relay/street';
import { PLAIN } from '../../src/look/look';
import { Company, type FriendHere, type Party } from '../../src/inside/company';
import { steppedOn } from '../../src/inside/hand';
import { gather } from '../../src/inside/gather';
import { Goings } from '../../src/inside/motion';
import { pretend } from '../../src/inside/pretend';
import { openSite, type Opened } from '../../src/inside/site';
import type { Pose } from '../../src/street/mates/track';

/** Friends in one room without a page: each has a room of their own, and hears what the others say 60 ms later. */
export const rooms = gather(
  import.meta.glob<Record<string, unknown>>('../../src/models/recipes/inside/*/*.ts', { eager: true }),
);
export const open = (design: string) =>
  openSite(
    pretend({ design, seed: 3, when: { hour: 11, season: 'summer', weather: 'clear' } }),
    rooms.get(design) ?? null,
  );
export const LOOK = { cap: '#d8433b', car: null };
export const DOOR = { x: 10, y: 1, z: 20, heading: 0 };
export const pose = (p: Partial<Pose> = {}): Pose => ({
  ...{ x: 0, y: 0, z: 0, heading: 0, speed: 0, doing: 'stand' },
  ...p,
});

/** Several players in the same room, each with a page of their own; what one says the others hear 60 ms later. */
export class House {
  now = 10_000;
  readonly pages: Page[] = [];
  /** Words in flight. */
  private air: { at: number; to: Page; from: number; m: StreetPlace }[] = [];
  /** Words that never arrive. */
  lose: (n: number) => boolean = () => false;
  sent = 0;

  constructor(readonly design = 'C001') {}
  add(id: number): Page {
    const p = new Page(this, id);
    this.pages.push(p);
    return p;
  }
  say(from: number, m: StreetPlace): void {
    // (As a real one goes: written, read again, and cleaned.)
    const clean = cleanStreet(JSON.parse(JSON.stringify(m)) as Record<string, unknown>) as StreetPlace;
    this.sent++;
    if (this.lose(this.sent)) return;
    for (const to of this.pages) if (to.id !== from) this.air.push({ at: this.now + 60, to, from, m: clean });
  }
  run(seconds: number, each: (t: number) => void = () => {}): void {
    const [dt, end] = [1 / 60, this.now + seconds * 1000];
    for (; this.now < end; this.now += dt * 1000) {
      each(this.now);
      this.air = this.air.filter((w) => w.at > this.now || (w.to.hear(w.from, w.m), false));
      for (const p of this.pages) {
        if (!p.company) continue;
        p.walk();
        p.company.frame(this.now, dt, p.me);
        p.go.step(dt);
      }
    }
  }
}
export type Known = { -readonly [K in keyof FriendHere]: FriendHere[K] };
export class Page {
  readonly friends = new Map<number, Known>();
  company: Company | null = null;
  me = pose();
  /** Toys as they went off here for somebody else, what was heard, and the room's toys as they go on this page. */
  readonly toys: [number, boolean][] = [];
  go!: Goings;
  /** What they stand on. */
  private readonly on = new Set<number>();
  private stands: Opened['built']['toys'] = [];
  readonly heard: string[] = [];

  constructor(
    private readonly house: House,
    readonly id: number,
  ) {}
  hear(from: number, m: StreetPlace): void {
    const f = this.friends.get(from) ?? { id: from, shirt: '#2f7fd0', look: PLAIN, said: null };
    this.friends.set(from, f);
    f.said = { m, at: this.house.now };
    this.company?.hear(f, m, this.house.now);
  }
  enter(room: readonly [0 | 1, number, number] = [0, 7, 0]): Company {
    const { house } = this;
    const opened = open(house.design);
    const { start } = opened.ground;
    this.me = pose({ x: start.x, z: start.z });
    this.stands = opened.built.toys;
    this.on.clear();
    this.go = new Goings(opened.built.toys, opened.built.cues);
    const c = new Company(
      room,
      opened,
      {
        toy: (i, on, ago) => {
          this.toys.push([i, on]);
          this.go.set(i, on, ago);
        },
        heard: (what) => this.heard.push(what),
      },
      false,
      house.now,
    );
    const others = () => house.pages.length - 1;
    const party: Party = {
      friends: this.friends,
      you: this.id,
      get others() {
        return others();
      },
      ...{ look: LOOK, door: DOOR, slow: false, time: () => house.now },
      send: (m) => house.say(this.id, m),
    };
    c.meet(party);
    return (this.company = c);
  }
  /** What is underfoot goes, as it does for the player. */
  walk(): void {
    for (const i of steppedOn(this.stands, this.on, this.me)) this.use(i);
  }
  /** This player sets one going, by hand or by foot. */
  use(i: number): void {
    this.company!.touched(i, this.go.press(i), this.house.now);
  }
  leave(): void {
    this.company = null;
    this.house.say(this.id, { t: 'st', s: [Math.round(this.house.now), 1000, 0, 2000, 0, 0, 0] });
  }
  see(id: number) {
    return this.company!.here.get(id);
  }
}
