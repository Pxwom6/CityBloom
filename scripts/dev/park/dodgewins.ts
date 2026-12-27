import { Bump, CARS, DODGE } from '../../../src/seat/rides/bump';
import { BEATS, OwnWheel } from '../../../src/seat/rides/wheels';
import { Player } from '../../../tests/park/thumbs';

/**
 * Dev (the dodgems): how often somebody wins a round, and with how many hats, by how well they play: how long they take to
 * think again (s), and whether they hold on to their hats. `npx tsx scripts/dev/park/dodgewins.ts [rounds] [players]`
 */
const rounds = Number(process.argv[2] ?? 60);
const players = Number(process.argv[3] ?? 1);
for (const [every, holds] of [
  [0.2, true],
  [0.35, true],
  [0.35, false],
  [0.7, false],
  [1.4, false],
] as const) {
  let [wins, hats, guests, hen, bumped] = [0, 0, 0, 0, 0];
  for (let seed = 0; seed < rounds; seed++) {
    const b = new Bump();
    const all = Array.from({ length: players }, (_, i) => new Player(seed * 31 + i + 900, every, holds));
    const wheels = new Map(all.map((_, i) => [i, [new OwnWheel()]] as const));
    for (let k = 0; k <= DODGE.seconds * 10; k++) {
      const t = k / 10;
      const beat = Math.floor((t - DODGE.go) * 10 + 1e-6);
      if (beat >= 0 && beat < BEATS)
        all.forEach((p, i) => (wheels.get(i)![0] as OwnWheel).push(beat, p.push(b, i, t)));
      b.to(t, wheels);
    }
    if (b.tallest() < players) wins++;
    for (let i = 0; i < CARS; i++) {
      if (i < players) hats += b.count(i) / players;
      else if (i === CARS - 1) hen += b.count(i);
      else guests += b.count(i) / (CARS - 1 - players);
    }
    bumped += b.done.filter((o) => o.of === 0 && o.what === 'hat').length;
  }
  const f = (n: number) => (n / rounds).toFixed(1);
  console.log(
    `thinks every ${every} s${holds ? ', holds on' : ''}: a player wins ${Math.round((100 * wins) / rounds)} % with ${f(hats)} hats; a guest has ${f(guests)}, the hen ${f(hen)}; a hat lost ${f(bumped)} times`,
  );
}
