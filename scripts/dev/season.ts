/**
 * The stadium's season on paper: how often a team of each backing wins, and what a match costs the city
 * and brings it (`LEAGUE` in src/data/festivals.ts).
 *   npx tsx scripts/dev/season.ts
 */
import { LEAGUE, type ClubSize } from '../../src/data/festivals';
import { matchOdds } from '../../src/sim/systems/season';

const r = LEAGUE.rating;
const cities: [string, number, number][] = [
  ['a struggling 20,000', 0.45, 20_000],
  ['a happy 20,000', 0.7, 20_000],
  ['a happy 60,000', 0.7, 60_000],
  ['a happy 120,000', 0.75, 120_000],
];
const sizes: (ClubSize | undefined)[] = [undefined, 'small', 'big'];
for (const [name, approval, pop] of cities)
  for (const back of sizes) {
    const b = back && LEAGUE.backing[back];
    const mine =
      r.base + r.mood * approval + Math.min(r.fansMost, (r.fans * pop) / 10_000) + (b?.strength ?? 0);
    const o = [46, 52, 58, 64].map((t) => matchOdds(mine, t, false));
    const mean = (k: 'win' | 'draw' | 'loss') => (o.reduce((a, x) => a + x[k], 0) / o.length) * 100;
    const crowd = Math.min(LEAGUE.seats, LEAGUE.crowd.base + LEAGUE.crowd.share * pop * (0.5 + approval));
    const gate = Math.round(crowd * (b?.gate ?? 0));
    console.log(
      `${name.padEnd(20)} ${(back ?? 'none').padEnd(5)} rating ${mine.toFixed(0)}`,
      `win ${mean('win').toFixed(0)}% draw ${mean('draw').toFixed(0)}% loss ${mean('loss').toFixed(0)}%`,
      `| a match pays $${b?.cost ?? 0}, takes $${gate}`,
    );
  }
