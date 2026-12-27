import { encodeSave } from '../src/client/saves';
import { HOME } from '../src/data/home';
import type { Command } from '../src/sim/commands';
import type { Sim } from '../src/sim/sim';
import { homeIn } from '../src/sim/systems/home';
import { TICKS_PER_MONTH } from '../src/sim/time';
import { buildTown, connectPoint, newSim, road } from '../tests/helpers';
import { homeSite } from '../tests/homeTown';

/**
 * A town with homes and shops, as many residents once as give their mayor a house, and money in hand
 * (docs/plans/mayors-house.md); `built`: the house stands, with this done to it and put into it; `lived`: enough has
 * happened here for a fuller shelf.
 */
export function mayorTown(money = 60_000, built?: (id: number) => Command[], lived = false): Buffer {
  const sim = newSim({ seed: 'house', disasters: false, cityName: 'Wonkyton' });
  const go = (cmd: Command): void => {
    const r = sim.dispatch(cmd);
    if (!r.ok) throw new Error(`${cmd.type}: ${r.reason}`);
  };
  go({ type: 'cheat', cheat: 'unlockAll' });
  go({ type: 'setWeather', seasons: false, intensity: 0 });
  go({ type: 'cheat', cheat: 'addMoney', amount: 900_000 });
  buildTown(sim, { length: 520, streets: 3 });
  const c = connectPoint(sim);
  road(sim, [
    { x: c.x + 60, z: c.z },
    { x: c.x + 60, z: c.z - 420 },
  ]);
  sim.advance(TICKS_PER_MONTH);
  if (built) house(sim, go, built);
  go({ type: 'cheat', cheat: 'addMoney', amount: money - sim.state.treasury });
  if (lived) {
    const { state: s } = sim;
    s.fair = 'gone';
    s.progress.peak = Math.max(s.progress.peak, HOME.from);
    s.chronicle.events.push({ tick: s.tick, kind: 'disaster', ref: 'tornado' });
    homeIn(s)?.home!.ducks.push(2, 3, 5);
  }
  return Buffer.from(encodeSave(sim.save()));
}

function house(sim: Sim, go: (cmd: Command) => void, built: (id: number) => Command[]): void {
  go(homeSite(sim));
  for (const cmd of built(homeIn(sim.state)!.id)) go(cmd);
}
