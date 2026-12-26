/**
 * What this version of the relay leaves in its store, for a later one's tests to open: a shared city two players have
 * built in and left, with orders since its last copy, and a region of two cities. Run it in a checkout of the version
 * before a change of what's kept or said (`git archive <commit>`, this file put into it):
 *
 *   npx tsx scripts/dev/oldroom.ts relay/tests/fixtures/stored-v<protocol>.json
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { PROTOCOL_VERSION } from '../../relay/protocol';
import { MemoryRegionStore, RegionRoom, type RegionConn } from '../../relay/region';
import { MemoryStore } from '../../relay/room';
import { FakeClock, loopTo, makeRoom, player, settle, stopAll, until } from '../../relay/tests/harness';
import type { Command } from '../../src/sim/commands';
import { Sim } from '../../src/sim/sim';

async function city() {
  const store = new MemoryStore();
  const room = makeRoom('STREET', store);
  const connect = loopTo(room);
  const sim = Sim.create({ seed: 'room', preset: 'river', cityName: 'Roomford' });
  const ada = player('Ada', connect, sim, { create: { cityName: 'Roomford' } });
  await ada.session.start();
  const n = sim.state.net.nodes.get(sim.state.highway.connect)!;
  const road = (dz: number): Command => ({
    type: 'buildRoad',
    road: 'street',
    points: [
      { x: n.x + 40, z: n.z + dz },
      { x: n.x + 240, z: n.z + dz },
    ],
  });
  const did = async (p: typeof ada, cmd: Command) => {
    const r = await p.session.command(cmd);
    if (!r.ok) throw new Error(`${cmd.type}: ${r.reason}`);
  };
  await did(ada, road(0));
  const ben = player('Ben', connect, null);
  await ben.session.start();
  await until(() => ben.session.state === 'playing');
  const { you } = ben.session;
  ada.session.admin('mute', you);
  // Ben came in on a copy; what follows is only orders.
  await did(ben, road(100));
  await did(ben, road(200));
  await did(ben, { type: 'undo' });
  await settle(ada, [ada, ben]);
  const { meta, events, snapshot } = store;
  const had = {
    hash: ada.driver.sim.hash(),
    tick: ada.driver.tick,
    you,
    secret: (ben.session as unknown as { secret: string }).secret,
  };
  const kept = JSON.parse(JSON.stringify({ meta, events, snapshot })) as object;
  stopAll([ada, ben]);
  return { ...kept, had };
}

function region() {
  const store = new MemoryRegionStore();
  const clock = new FakeClock();
  const room = new RegionRoom('7STREE', 'online', store, clock);
  const none = { power: 0, water: 0, garbage: 0 };
  const secrets: Record<string, string> = {};
  for (const [k, mayor] of ['Ada', 'Sam'].entries()) {
    const conn: RegionConn = {
      send: (m) => void (m.t === 'rwelcome' && (secrets[mayor] = m.secret)),
      close: (_c, why) => {
        throw new Error(`${mayor}: ${why}`);
      },
    };
    const say = (m: object) => room.message(conn, JSON.stringify(m));
    room.open(conn);
    const made = k ? {} : { create: { name: 'The Vale' } };
    say({ t: 'rhello', v: PROTOCOL_VERSION, mayor, color: k, city: `${mayor}ton`, ...made });
    const offers = { buy: none, sell: { ...none, power: 40 } };
    const figures = { population: 5000 + k, kind: 'suburb', workers: 10, jobs: 10, shoppers: 5 };
    const deals = [{ slot: 2 - k, resource: 'power', direction: k ? 'sell' : 'buy', amount: 20 }];
    say({ t: 'report', city: `${mayor}ton`, report: { ...figures, offers, deals, projectBuilt: false } });
    say({ t: 'contribute', amount: 1000 });
    clock.advance(400_000);
  }
  return { meta: JSON.parse(JSON.stringify(store.meta)) as object, secrets };
}

const out = process.argv[2];
if (!out) throw new Error('Where to?');
const kept = { protocol: PROTOCOL_VERSION, city: await city(), region: region() };
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(kept));
console.log(out, `${(JSON.stringify(kept).length / 1024).toFixed(0)} KB, protocol ${PROTOCOL_VERSION}`);
process.exit(0);
