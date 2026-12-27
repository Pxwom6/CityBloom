/**
 * The mayor's house across browsers (docs/plans/mayors-house.md): given, had things done to it, furnished by many hands,
 * things moved, turned and sold, friends at the bell and on the slide, and a save that plays on to the same city.
 */
import { HOME_KINDS, HOME_ROOMS } from '../../src/data/homeThings';
import type { Command, CommandResult } from '../../src/sim/commands';
import { checkInvariants } from '../../src/sim/invariants';
import { Sim } from '../../src/sim/sim';
import { checksum } from '../../src/sim/sync';
import { homeIn, homeShelf } from '../../src/sim/systems/home';
import { TICKS_PER_HOUR } from '../../src/sim/time';
import { buildTown } from '../helpers';
import { homeSite } from '../homeTown';

export function runHomeSection(note: (cmd: Command, r: CommandResult) => CommandResult): string[] {
  const out: string[] = [];
  const sim = Sim.create({ seed: 'home-xb', preset: 'river' });
  sim.testMode = true;
  const go = (cmd: Command) => note(cmd, sim.dispatch(cmd));
  go({ type: 'cheat', cheat: 'unlockAll' });
  go({ type: 'cheat', cheat: 'addMoney', amount: 400_000 });
  buildTown(sim, { length: 520, streets: 3 });
  sim.advance(24 * TICKS_PER_HOUR);
  const site = homeSite(sim);
  out.push(JSON.stringify(site));
  go(site);
  const house = () => homeIn(sim.state)!;
  const say = () => out.push(`${sim.state.tick} ${JSON.stringify(house().home)} ${checksum(sim)}`);
  say();
  const civic = house().id;
  for (const work of ['straight', 'slide', 'pond', 'straight', 'slide'] as const)
    go({ type: 'homeDo', civic, work });
  say();
  // Everything in the shop, put wherever a small sum says: some fit there, some don't, and in the end the room is full.
  let k = 7;
  const next = (n: number) => (k = (k * 1103 + 12345) % 65536) % n;
  for (let i = 0; i < 160; i++) {
    const room = next(2);
    const at = { room, x: next(HOME_ROOMS[room]!.w), z: next(HOME_ROOMS[room]!.d), turn: next(4) };
    const { things } = house().home!;
    const t = things[next(Math.max(1, things.length))];
    const what = next(10);
    const { sold } = house().home!;
    if (what > 8 && t) go({ type: 'homeSell', civic, n: t.n });
    else if (what === 0 && sold.length)
      go({ type: 'homePut', civic, n: sold[next(sold.length)]!.n, back: true, ...at });
    else if (what > 5 && t) go({ type: 'homePut', civic, n: t.n, ...at });
    else go({ type: 'homePut', civic, kind: HOME_KINDS[next(HOME_KINDS.length)]!.id, ...at });
    if (i % 40 === 39) {
      sim.advance(3 * TICKS_PER_HOUR);
      say();
    }
  }
  for (const by of [2, 3, 2, 9]) {
    const bell = { type: 'ringBell', civic } as const;
    note(bell, sim.dispatch(bell, by));
    const slide = { type: 'slideDown', civic, foot: by === 3 } as const;
    note(slide, sim.dispatch(slide, by));
  }
  out.push(JSON.stringify(homeShelf(sim.state)));
  checkInvariants(sim);
  const back = Sim.fromSave(JSON.parse(JSON.stringify(sim.save('Home', true))) as ReturnType<Sim['save']>);
  for (const s of [back, sim]) s.advance(30 * TICKS_PER_HOUR);
  say();
  out.push(`${back.hash()} ${sim.hash()}`);
  return out;
}
