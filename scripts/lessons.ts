// Learn's prepared towns (M42): a small town for each lesson, written to public/lessons/<id>.citybloom.
// Usage: npx tsx scripts/lessons.ts [id,id...]   (all when none given)
//        npx tsx scripts/lessons.ts --resave     (every town as it is, at this build's save version: what a
//                                                 new version whose migration changes nothing needs)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { decodeSave, encodeSave } from '../src/client/saves';
import { Sim } from '../src/sim/sim';
import { TICKS_PER_HOUR } from '../src/sim/time';
import { LESSONS } from '../src/client/lessons';
import { buildTown, connectPoint, placeAlong, road, serveTown } from '../tests/helpers';
import { toMorning } from './lib/scenarioCities';

/**
 * More pumps: three aren't enough where the ground gives little water. They stand on the homes' side, the
 * north: by the factories the ground is dirty, and the whole town would drink it.
 */
function morePumps(sim: Sim, n: number): void {
  const mid = (id: number) => sim.net.curve(id).pointAt(sim.net.curve(id).length / 2).z;
  const streets = [...sim.state.net.segments.values()].filter((s) => s.type === 'street');
  for (const seg of streets.sort((a, b) => mid(a.id) - mid(b.id) || a.id - b.id)) {
    while (n > 0) {
      try {
        placeAlong(sim, 'pump', seg.id);
        n--;
      } catch {
        break;
      }
    }
  }
  if (n > 0) throw new Error(`no room for ${n} more pumps`);
}

/** Let the fire station put out whatever burns: a lesson that isn't about fires opens without any. */
function fireless(sim: Sim): void {
  const burning = () => [...sim.state.buildings.values()].some((b) => b.fire);
  for (let day = 0; burning(); day++) {
    if (day > 20) throw new Error('something burns every morning');
    sim.advance(TICKS_PER_HOUR * 24);
  }
}

/** A small grid town, grown for `days` game days; with services or without, and any more pumps it needs. */
function town(
  seed: string,
  name: string,
  services: boolean,
  days: number,
  { pumps = 0, length = 560, streets = 5, first = (_: Sim): void => {} } = {},
): Sim {
  const sim = Sim.create({ seed, preset: 'river', cityName: name, disasters: false });
  sim.testMode = true;
  buildTown(sim, { length, streets });
  serveTown(sim, services);
  first(sim);
  morePumps(sim, pumps);
  sim.advance(TICKS_PER_HOUR * 24 * days);
  sim.testMode = false;
  return sim;
}

const RECIPES: Record<string, () => Sim> = {
  // Busy streets at rush hour: one avenue and its side streets.
  traffic: () => town('lessontraffic', 'Busyford', true, 8),
  // Spending more than it earns, with little in the bank.
  money: () => {
    const sim = town('lessonmoney', 'Thriftwick', true, 6);
    sim.testMode = true;
    for (const z of ['R', 'C', 'I'] as const)
      sim.dispatch({ type: 'setTax', zone: z, wealth: 'all', rate: 5 });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 4_000 - sim.state.treasury });
    sim.testMode = false;
    return sim;
  },
  // Power and water, and nothing else: homes start to leave.
  services: () => town('lessonservices', 'Bareton', false, 5),
  // A served town, disasters on.
  disasters: () => town('lessondisasters', 'Steadfield', true, 6, { pumps: 2 }),
  districts: () => town('lessondistricts', 'Quarterly', true, 6, { pumps: 2 }),
  // A July morning in a town with a plaza among its homes, where nobody has chosen anything to celebrate yet.
  citylife: () =>
    town('lessonlife', 'Merrydown', true, 16, {
      pumps: 3,
      length: 640,
      streets: 6,
      first: (sim) => {
        const c = connectPoint(sim);
        const off = (id: number) => {
          const p = sim.net.curve(id).pointAt(sim.net.curve(id).length / 2);
          return Math.hypot(p.x - (c.x + 300), p.z - (c.z - 80));
        };
        const streets = [...sim.state.net.segments.values()].filter((s) => s.type === 'street');
        streets.sort((a, b) => off(a.id) - off(b.id) || a.id - b.id);
        for (const [k, def] of ['plaza', 'park_small', 'clinic', 'clinic'].entries())
          placeAlong(sim, def, streets[k]!.id);
      },
    }),
  friends: () => town('lessonfriends', 'Twinbury', true, 6, { pumps: 2 }),
  // A small served town, and beyond it a road with nothing beside it yet: somewhere to stand what is built.
  buildings: () => {
    const sim = town('lessonbuildings', 'Maker’s Green', true, 5, { pumps: 2 });
    const c = connectPoint(sim);
    road(
      sim,
      [
        { x: c.x + 560, z: c.z },
        { x: c.x + 760, z: c.z },
      ],
      'avenue',
    );
    return sim;
  },
  // A town with rivals and a garrison (the HQ, barracks, bunkers, squads): Hold the Line's starting town.
  war: () => Sim.fromSave(decodeSave(readFileSync('public/scenarios/holdline.citybloom'))),
};

const resave = process.argv[2] === '--resave';
if (resave)
  for (const { save } of LESSONS) {
    if (!save) continue;
    const file = `public/lessons/${save}`;
    const was = decodeSave(readFileSync(file));
    const now = Sim.fromSave(was).save(was.meta.savedAt);
    const parts = (s: unknown) => JSON.stringify({ ...(s as object), version: 0 });
    if (parts(was.state) !== parts(now.state)) throw new Error(`${file}: more than its version would change`);
    writeFileSync(file, encodeSave({ ...now, meta: was.meta }));
    console.log(`${file}: v${was.version} to v${now.version}, nothing else changed`);
  }
const wanted = resave ? [] : (process.argv[2] ?? Object.keys(RECIPES).join(',')).split(',');
mkdirSync('public/lessons', { recursive: true });
for (const id of wanted) {
  const make = RECIPES[id];
  const lesson = LESSONS.find((l) => l.id === id);
  if (!make || !lesson?.save) throw new Error(`No recipe or lesson for ${id}`);
  const t0 = performance.now();
  const sim = make();
  toMorning(sim);
  if (id !== 'services' && id !== 'war') fireless(sim);
  // (Only now: while the town was made ready one could strike, and once a meteor flattened the landfill.)
  if (id === 'disasters') sim.state.options.disasters = true;
  const bytes = encodeSave(sim.save());
  writeFileSync(`public/lessons/${lesson.save}`, bytes);
  const st = sim.stats();
  console.log(
    `${id}: ${st.population} residents, $${st.treasury}, ${(bytes.length / 1024).toFixed(0)} KB, ${((performance.now() - t0) / 1000).toFixed(0)} s`,
  );
}
