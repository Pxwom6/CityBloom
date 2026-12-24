/**
 * Taxi rides driven by the tests' plain driver in a saved city, among its own traffic: how long each took against its
 * par, what it earned, and where the time went. What the jobs' clocks (src/street/jobs/rules.ts) are set by.
 * Usage: npx tsx scripts/dev/streetjobs.ts <save> [seed] [rides] [ride to watch second by second]
 *   `ROUNDS=1`: rounds of deliveries instead, thrown as soon as somebody is near enough.
 */
import { CityMap } from '../../src/street/jobs/cityMap';
import { fareNear, shopNear } from '../../src/street/jobs/choose';
import { Delivery } from '../../src/street/jobs/delivery';
import { RULES } from '../../src/street/jobs/rules';
import { Taxi } from '../../src/street/jobs/taxi';
import { Driver, DT } from '../../tests/streetDriver';
import { streetTown } from '../../tests/streetTown';

async function main() {
  const [file = 'Saves/Ashton.citybloom', a = '14', b = '12', c = '-1'] = process.argv.slice(2);
  const [seed, rides, watch] = [Number(a), Number(b), Number(c)];
  let s = seed;
  const roll = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  const town = await streetTown(file, seed);
  const map = new CityMap(town.world, town.flow.movers);
  const all = [...town.world.buildings.values()];
  const m = all.reduce((p, o) => ({ x: p.x + o.x / all.length, z: p.z + o.z / all.length }), { x: 0, z: 0 });
  for (let k = 0; k < 400; k++) town.step(1);
  const at = map.on(m.x, m.z, 400)!;
  const st = map.kerb(at.seg, at.s, 1);
  const d = new Driver(town, map, { x: st.x, z: st.z, heading: st.faces + Math.PI / 2 });
  const lately = new Set<number>();
  const shares: number[] = [];
  const f = (v: number, n = 0) => v.toFixed(n);
  if (process.env.ROUNDS) {
    for (let n = 0; n < rides; n++) {
      const shop = shopNear(map, d.car.x, d.car.z, lately, roll);
      const job = shop && Delivery.make(map, shop.stop, shop.goods, roll);
      if (!shop || !job) break;
      lately.add(shop.stop.id);
      for (let t = 0; t < 300 && !job.result; t += DT) {
        d.step(job.goals[0]!);
        job.step(d.me, DT);
        if (job.inReach(d.me)) job.throwTo(d.me);
        const { car } = d;
        if (n === watch && Math.round(t / DT) % 60 === 0)
          console.log(
            `  ${f(t)} s ${job.line} ${f(car.x, 1)},${f(car.z, 1)} v ${f(car.v, 1)} off ${f(d.follow?.off ?? 0, 1)} left ${f(d.follow?.left ?? 0)} clear ${f(d.clear(), 1)} ${d.me.held ? 'held' : ''}`,
          );
      }
      const used = job.of - (job.left ?? 0);
      shares.push(used / job.of);
      console.log(
        `${n}: ${job.all} of ${job.goods}, ${f(used)} s of ${f(job.of)}, ${job.result?.coins ?? 'no'} coins, ${job.result?.title}`,
      );
    }
    shares.sort((p, q) => p - q);
    console.log(`median ${f(shares[shares.length >> 1] ?? 0, 2)} of the clock`);
    return;
  }
  for (let n = 0; n < rides; n++) {
    const fare = fareNear(map, d.car.x, d.car.z, lately, roll);
    const job = fare && Taxi.make(map, fare, lately, roll);
    if (!fare || !job) break;
    lately.add(fare.id).add(job.to.id);
    let [took, bumps, still, held] = [0, 0, 0, 0];
    for (let t = 0; t < 240 && !job.result; t += DT) {
      d.step(job.goals[0]!);
      const { me, car } = d;
      if (me.bump > 1.5) {
        bumps++;
        if (n === watch)
          console.log(
            `  bump ${f(me.bump, 1)} at ${f(car.x, 1)},${f(car.z, 1)}, ${f(d.follow?.off ?? 0, 1)} m off`,
          );
      }
      job.step(me, DT);
      if (job.aboard) {
        took = job.of - job.left!;
        if (Math.abs(car.v) < 1) still += DT;
        if (Math.abs(car.v) < 1 && d.clear() < 8) held += DT;
      }
      if (n === watch && Math.round(t / DT) % 30 === 0)
        console.log(
          `  ${f(t)} s ${job.aboard ? 'riding' : 'coming'} ${f(car.x, 1)},${f(car.z, 1)} v ${f(car.v, 1)} off ${f(d.follow?.off ?? 0, 1)} left ${f(d.follow?.left ?? 0)} clear ${f(d.clear(), 1)}`,
        );
    }
    const par = job.of / RULES.taxi.slack;
    shares.push(took / par);
    console.log(
      `${n}: ${f(took)} s of ${f(par)}, ${job.result?.coins ?? 'no'} coins, ${bumps} bumps, stood ${f(still)} s (${f(held)} behind somebody)`,
    );
  }
  shares.sort((p, q) => p - q);
  console.log(
    `median ${f(shares[shares.length >> 1] ?? 0, 2)} of par, one in five over ${f(shares[Math.floor(shares.length * 0.8)] ?? 0, 2)}`,
  );
}
void main();
