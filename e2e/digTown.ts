import { encodeSave } from '../src/client/saves';
import { TICKS_PER_MONTH } from '../src/sim/time';
import { buildTown, connectPoint, newSim, road } from '../tests/helpers';

/**
 * A town with homes and shops, as many residents once as a spade goes clonk at, and money in hand: the flag of something
 * under the hill stands beside its road (docs/plans/the-dig.md).
 */
export function digTown(money = 9_000): Buffer {
  const sim = newSim({ seed: 'clonk', disasters: false, cityName: 'Diggleby' });
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'setWeather', seasons: false, intensity: 0 });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 900_000 });
  buildTown(sim, { length: 520, streets: 3 });
  const c = connectPoint(sim);
  road(sim, [
    { x: c.x + 60, z: c.z },
    { x: c.x + 60, z: c.z - 420 },
  ]);
  sim.advance(TICKS_PER_MONTH);
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: money - sim.state.treasury });
  return Buffer.from(encodeSave(sim.save()));
}
