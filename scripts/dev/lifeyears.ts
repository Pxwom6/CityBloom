// City Life read as a player would (docs/plans/city-life.md): a town with everything in it, a stadium, the whole
// festival calendar, a ferry, a beach and residents followed, played for some years with the page's own mirror of it;
// every paper printed as its month closes, and every diary at the end. Nothing is drawn: this is for the words.
//   npx tsx scripts/dev/lifeyears.ts [months=36] [--load city.citybloom] [--follow 4] [--upset] [--dirty month]
//     [--papers | --diaries] [--save out.citybloom] [--json out.json]
// --upset: a disaster of each kind, one every other month; --dirty: a sewage outflow by the beach, from that month for
// two; --save: the town as it was made ready, before its first month (for pictures and tests).
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeSave, encodeSave } from '../../src/client/saves';
import { MonthLog, knownOf } from '../../src/client/paperNews';
import { seedOf, type Issue } from '../../src/client/paper';
import { composeIssue } from '../../src/client/paperDesk';
import { diaryText } from '../../src/client/people';
import { STICKERS } from '../../src/data/stickers';
import { Sim } from '../../src/sim/sim';
import { stickerFacts } from '../../src/sim/systems/stickerFacts';
import { newlyWon } from '../../src/client/stickers';
import { TICKS_PER_HOUR, dateOf, monthLabel } from '../../src/sim/time';
import type { DisasterKind } from '../../src/sim/systems/disasters';
import { PeoplePage } from '../../tests/peoplePage';
import { finishTown } from '../lib/lifeTown';
import { printIssue } from '../lib/printIssue';

const args = process.argv.slice(2);
const has = (n: string) => {
  const i = args.indexOf(n);
  if (i >= 0) args.splice(i, 1);
  return i >= 0;
};
const flag = (n: string) => {
  const i = args.indexOf(n);
  return i >= 0 ? args.splice(i, 2)[1] : undefined;
};
const load = flag('--load') ?? 'Saves/Town20k.citybloom';
const follow = Number(flag('--follow') ?? 4);
const dirty = Number(flag('--dirty') ?? -1);
const save = flag('--save');
const json = flag('--json');
const upset = has('--upset');
const papers = !has('--diaries');
const diaries = !has('--papers') || !papers;
const months = Number(args[0] ?? 36);

const sim = Sim.fromSave(decodeSave(readFileSync(load)));
sim.testMode = true;
const town = finishTown(sim);
console.log(town.said.join('\n'));
if (save) writeFileSync(save, encodeSave(sim.save(new Date(0).toISOString())));

const page = new PeoplePage(sim);
const { world, game } = page;
const homes = page.homes(3);
for (let k = 0; k < follow; k++) {
  const id = homes[Math.floor(((k + 0.5) / follow) * homes.length)]!;
  await page
    .follow(id, (p) => (k % 4 === 1 ? p.age >= 6 && p.age < 12 : k % 4 === 3 ? p.age > 50 : p.age > 17))
    .catch(() => page.follow(id));
}

const known = knownOf(world);
let log = new MonthLog(world.stats, known);
const issues: Issue[] = [];
const all: Issue[] = [];
const book: Record<string, number> = {};
const KINDS: DisasterKind[] = ['earthquake', 'tornado', 'flood', 'meteor'];
let k = dateOf(sim.tick).totalMonths;
const first = k;
let outflow: number | null = null;
while (k < first + months) {
  const { hour } = dateOf(sim.tick);
  if (upset && (k - first) % 2 === 1 && hour === 13) {
    const b = [...world.buildings.values()][Math.floor(world.buildings.size / 2)];
    if (b)
      sim.dispatch({ type: 'disaster', kind: KINDS[((k - first - 1) / 2) % 4]!, at: { x: b.x, z: b.z } });
  }
  if (k - first === dirty && outflow === null && town.sand) outflow = town.foul();
  if (k - first === dirty + 2 && outflow) {
    sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: outflow } });
    outflow = 0;
  }
  sim.advance(TICKS_PER_HOUR);
  const diff = structuredClone(sim.collectFrame());
  world.applyFrame(diff);
  log.frame(diff, world);
  page.people.frame(diff);
  await new Promise((r) => setImmediate(r));
  const now = dateOf(diff.tick).totalMonths;
  if (now === k) continue;
  const closed = log;
  log = new MonthLog(world.stats, known);
  // (The stickers the city's figures would win, as the book would stick them in.)
  const stickers = newlyWon(
    { won: book, counts: {}, looks: {} },
    { achievements: world.stats.achievements, facts: stickerFacts(sim), counts: {} },
  );
  for (const s of stickers) book[s.id] = k;
  const people = page.people.followed.flatMap((f) => {
    const e = f.diary.filter((x) => dateOf(x.tick).totalMonths === k && x.kind !== 'met').at(-1);
    const line = e && diaryText(e);
    if (!line) return [];
    const p = page.people.person(f.id);
    return [{ name: `${p.first} ${p.family}`, line, gone: !!f.gone }];
  });
  const made = await composeIssue(
    { world, names: game.names, ask: (q) => Promise.resolve(sim.query(q) as never), seed: seedOf('life') },
    closed,
    known,
    { month: k, tick: diff.tick, no: (issues[0]?.no ?? 0) + 1, before: issues, people, stickers },
  );
  k = now;
  if (!made) continue;
  log.taxes = made.taxes;
  issues.unshift(made.issue);
  issues.length = Math.min(issues.length, 24);
  all.push(made.issue);
  if (papers) printIssue(made.issue);
}

if (diaries)
  for (const f of page.people.report().followed) {
    console.log(`\n═══ ${f.name}, ${f.age}, ${f.role} ═══`);
    for (const e of f.diary) console.log(`  ${monthLabel(dateOf(e.tick).totalMonths)}: ${diaryText(e)}`);
  }
const kinds = new Map<string, number>();
for (const i of all) for (const s of [i.lead, ...i.stories]) kinds.set(s.kind, (kinds.get(s.kind) ?? 0) + 1);
console.log(
  `\nstories: ${[...kinds]
    .sort((a, b) => b[1] - a[1])
    .map(([a, n]) => `${a} ${n}`)
    .join(', ')}`,
);
console.log(`leads: ${all.map((i) => i.lead.kind).join(' ')}`);
console.log(`stickers: ${Object.keys(book).length} of ${STICKERS.length}`);
if (json) writeFileSync(json, JSON.stringify(all, null, 1));
