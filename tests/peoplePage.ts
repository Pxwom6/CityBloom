import { ClientWorld } from '../src/client/world';
import { StreetNames } from '../src/client/names';
import { People, type Person } from '../src/client/people';
import type { Game } from '../src/game';
import type { SaveMeta } from '../src/sim/save';
import type { HomeFacts } from '../src/sim/systems/homeFacts';
import type { Sim } from '../src/sim/sim';
import { BState } from '../src/sim/world/buildings';
import { TICKS_PER_HOUR } from '../src/sim/time';

/** A page's people without the page (City Life, feature 1): the world as its frames tell it, and `People`. */
export class PeoplePage {
  readonly world: ClientWorld;
  readonly people: People;
  readonly game: Game;
  /** What the player was told. */
  readonly notices: string[] = [];

  constructor(
    readonly sim: Sim,
    meta: SaveMeta | null = null,
  ) {
    this.world = new ClientWorld(structuredClone(sim.snapshot()));
    const { world } = this;
    this.game = {
      world,
      names: new StreetNames(world),
      panel: null,
      notify: () => {},
      notice: (_kind: string, text: string) => this.notices.push(text),
      drawNow: () => {},
      openPanel: () => {},
      renderer: { pedestrians: { walkers: [] }, traffic: { cars: [] } },
      client: { query: (q: never) => Promise.resolve(structuredClone(sim.query(q))) },
    } as unknown as Game;
    this.people = new People(this.game);
    this.people.begin(meta);
  }

  /** One frame of the sim to the page, and the answers to what it asked. */
  async frame(): Promise<void> {
    const diff = structuredClone(this.sim.collectFrame());
    this.world.applyFrame(diff);
    this.people.frame(diff);
    await Promise.resolve();
    await new Promise((r) => setImmediate(r));
  }

  /** Play on, a frame an hour. */
  async play(hours: number): Promise<void> {
    for (let h = 0; h < hours; h++) {
      this.sim.advance(TICKS_PER_HOUR);
      await this.frame();
    }
  }

  /** The homes with people in them, by id. */
  homes(least = 1): number[] {
    return [...this.sim.state.buildings.values()]
      .filter((b) => b.zone === 1 && b.state === BState.Active && b.pop >= least)
      .map((b) => b.id)
      .sort((a, b) => a - b);
  }

  /** A home's facts, as the page has them once it has asked. */
  async facts(id: number): Promise<HomeFacts> {
    this.people.home(id);
    await new Promise((r) => setImmediate(r));
    const f = this.people.home(id);
    if (!f) throw new Error(`no home ${id}`);
    return f;
  }

  /** Follow the first of a home's people that will do. */
  async follow(id: number, fit: (p: Person) => boolean = () => true): Promise<Person> {
    const p = this.people.residents(await this.facts(id)).find((x) => fit(x) && !this.people.follows(x.id));
    if (!p) throw new Error(`nobody to follow in ${id}`);
    if (!this.people.follow(p.id)) throw new Error('would not follow');
    return p;
  }

  lines(k = 0): string[] {
    return this.people.report().followed[k]!.lines;
  }
}
