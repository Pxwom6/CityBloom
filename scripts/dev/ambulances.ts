/**
 * Ambulance calls in a saved city: how many come, how many are answered in time, how long an
 * ambulance is away, and what the health advisor says. Run:
 *   npx tsx scripts/dev/ambulances.ts <save …> [--days 2] [--warm 1] [--per-case 0.15] [--max 0.00008] [--bays]
 * (`--per-case` and `--max` try other SERVICES.emergencyPerCase and emergencyPollutedMax; `--bays` adds an ambulance bay everywhere.)
 */
import { readFileSync } from 'node:fs';
import { SERVICES } from '../../src/data/civic';
import { ZONE_R } from '../../src/data/zones';
import { decodeSave } from '../../src/client/saves';
import { Sim } from '../../src/sim/sim';
import { advise } from '../../src/sim/systems/advisors';
import { emergencyChance } from '../../src/sim/systems/incidents';
import { BState } from '../../src/sim/world/buildings';
import { civicDef, civicOnline, civicVehicles } from '../../src/sim/world/civic';

const args = process.argv.slice(2);
const opt = (name: string) => {
  const i = args.indexOf(name);
  return i < 0 ? undefined : args.splice(i, 2)[1];
};
const days = Number(opt('--days') ?? 2);
/** Days to play before counting (a save brings its old backlog of calls). */
const warm = Number(opt('--warm') ?? 1);
const perCase = opt('--per-case');
if (perCase) (SERVICES as { emergencyPerCase: number }).emergencyPerCase = Number(perCase);
const max = opt('--max');
if (max) (SERVICES as { emergencyPollutedMax: number }).emergencyPollutedMax = Number(max);
const bays = args.includes('--bays');

for (const file of args.filter((a) => !a.startsWith('--'))) {
  const sim = Sim.fromSave(decodeSave(readFileSync(file)));
  const s = sim.state;
  const health = () => [...s.civics.values()].filter((c) => civicDef(c).service?.kind === 'health');
  if (bays)
    for (const c of health()) {
      s.treasury += 5_000;
      sim.dispatch({ type: 'addModule', civic: c.id, module: 'ambulanceBay' });
    }
  sim.advance(1440 * warm);
  sim.events.length = 0;
  const homes = () => [...s.buildings.values()].filter((b) => b.zone === ZONE_R && b.state === BState.Active);
  const expected = homes().reduce((n, b) => n + 24 * emergencyChance(sim, b), 0);
  const base = homes().reduce((n, b) => n + 24 * SERVICES.emergencyRate * b.pop, 0);
  const fleet = health()
    .filter(civicOnline)
    .reduce((n, c) => n + civicVehicles(c), 0);
  const from = s.totals.population;
  let saved = 0;
  let missed = 0;
  const waiting: number[] = [];
  const away: number[] = [];
  const out = new Map<number, number>();
  for (let t = 0; t < 1440 * days; t++) {
    sim.advance(1);
    for (const e of sim.events.splice(0)) {
      if (e.kind === 'patientSaved') saved++;
      if (e.kind === 'death') missed++;
    }
    if (t % 10 === 0) {
      const now = new Map<number, number>();
      for (const v of s.vehicles.values()) if (v.kind === 'ambulance') now.set(v.id, v.born);
      for (const [id, born] of out) if (!now.has(id)) away.push(s.tick - born);
      out.clear();
      for (const [id, born] of now) out.set(id, born);
    }
    if (t % 180 === 179)
      waiting.push([...s.incidents.values()].filter((i) => i.kind === 'emergency' && !i.responder).length);
  }
  away.sort((a, b) => a - b);
  console.log(
    `${file.split('/').pop()}: ${from} → ${s.totals.population} residents, ${fleet} ambulances; ` +
      `calls a day ${expected.toFixed(1)} expected (${base.toFixed(1)} base); ` +
      `answered ${saved}, missed ${missed} in ${days} days (${Math.round((100 * saved) / Math.max(1, saved + missed))} %); ` +
      `a trip takes ${away[Math.floor(away.length / 2)] ?? '-'} ticks (p90 ${away[Math.floor(away.length * 0.9)] ?? '-'}); ` +
      `waiting ${waiting.join(' ')}`,
  );
  for (const a of advise(sim).filter((x) => x.advisor === 'health'))
    console.log(`  [${a.severity}] ${a.title}. ${a.text}`);
}
