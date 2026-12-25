// How the long ones (and any other of the garage's) get along with Go held and nobody steering, in real towns with
// their traffic: metres a minute, every stop of more than five seconds with what it stood behind, and every time it
// had to be lifted back on to its road.
// Usage: npx tsx scripts/dev/longdrive.ts [--kinds bus,fire,garbage,plough,ambulance] [--minutes 10] [--towns a.citybloom,b…] [--seed 9] [--quiet]
import { bodyFor } from '../../src/street/garageRide';
import { partsFor, type GarageKind } from '../../src/street/garage';
import { drives, TOWNS } from '../../tests/longDrive';
import { streetTown } from '../../tests/streetTown';

const flag = (name: string, d: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1]! : d;
};
const kinds = flag('kinds', 'bus,fire,garbage,plough,ambulance').split(',') as GarageKind[];
const minutes = Number(flag('minutes', '10'));
const quiet = process.argv.includes('--quiet');
for (const file of flag('towns', TOWNS.join()).split(',')) {
  const town = await streetTown(file);
  for (const kind of kinds) {
    const r = drives(town, bodyFor(kind, partsFor(kind)), Number(flag('seed', '9')), minutes);
    const alone = r.stops.filter((s) => !s.traffic);
    console.log(
      `${file.split('/').at(-1)!.slice(0, 12).padEnd(12)} ${kind.padEnd(9)} ${Math.round(r.metres / minutes)} m a minute, ` +
        `stops ${r.stops.length} (${alone.length} not for traffic), lifted ${r.lifts.length}, turned ${r.turns}`,
    );
    if (quiet) continue;
    for (const s of alone)
      console.log('   stop', s.at, `${s.long.toFixed(0)} s at ${s.x.toFixed(0)},${s.z.toFixed(0)}`, s.why);
    for (const l of r.lifts) console.log('   lift', l.at, `${l.x.toFixed(0)},${l.z.toFixed(0)}`, l.why);
  }
}
