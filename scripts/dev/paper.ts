// The town newspaper, read as a reader would (City Life, feature 2): a careful mayor's city (or a saved one)
// played for some months with the page's own mirror of it, and every issue printed as text, one after the
// other. Nothing is drawn: this is for the words, whether they are true, and whether a year repeats itself.
// Usage: npx tsx scripts/dev/paper.ts [months=24] [--seed s] [--load city.citybloom] [--rivals] [--upset]
//   [--from month] [--json file] (--upset: a disaster of each kind, one every other month)
import { readFileSync, writeFileSync } from 'node:fs';
import { Player } from '../lib/mayor';
import { Sim } from '../../src/sim/sim';
import { decodeSave } from '../../src/sim/saveBytes';
import { ClientWorld } from '../../src/client/world';
import { StreetNames } from '../../src/client/names';
import { MonthLog, knownOf } from '../../src/client/paperNews';
import { composeIssue, seedOf, type Issue } from '../../src/client/paper';
import { monthLabel, dateOf } from '../../src/sim/time';
import type { DisasterKind } from '../../src/sim/systems/disasters';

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
const seed = flag('--seed') ?? 'balance';
const load = flag('--load');
const json = flag('--json');
const from = Number(flag('--from') ?? 0);
const rivals = has('--rivals');
const upset = has('--upset');
const months = Number(args[0] ?? 24);

const player = load ? null : new Player('careful', { seed, cityName: 'Ashford', rivals });
const sim = player?.sim ?? Sim.fromSave(decodeSave(new Uint8Array(readFileSync(load!))));
const world = new ClientWorld(sim.snapshot());
const names = new StreetNames(world);
const known = knownOf(world);
let log = new MonthLog(world.stats, known);
const issues: Issue[] = [];
const all: Issue[] = [];
let k = dateOf(sim.tick).totalMonths;
const first = k;
let ms = 0;
const KINDS: DisasterKind[] = ['earthquake', 'tornado', 'flood', 'meteor'];

while (k < first + months) {
  player?.play();
  if (upset && k % 2 === 1 && dateOf(sim.tick).hour === 13) {
    const b = [...world.buildings.values()][Math.floor(world.buildings.size / 2)];
    if (b) sim.dispatch({ type: 'disaster', kind: KINDS[((k - 1) / 2) % 4]!, at: { x: b.x, z: b.z } });
  }
  for (let i = 0; i < 18; i++) {
    sim.advance(20);
    const diff = sim.collectFrame();
    world.applyFrame(diff);
    log.frame(diff, world);
    const now = dateOf(diff.tick).totalMonths;
    if (now === k) continue;
    k = now;
    const closed = log;
    log = new MonthLog(world.stats, known);
    const t0 = performance.now();
    const made = await composeIssue(
      {
        world,
        names,
        ask: (q) => Promise.resolve(sim.query(q) as never),
        seed: seedOf(`city-${seed}`),
      },
      closed,
      known,
      { month: k - 1, tick: diff.tick, no: (issues[0]?.no ?? 0) + 1, before: issues, people: [] },
    );
    ms = Math.max(ms, performance.now() - t0);
    if (!made) continue;
    log.taxes = made.taxes;
    issues.unshift(made.issue);
    issues.length = Math.min(issues.length, 24);
    all.push(made.issue);
    if (k - 1 >= from) print(made.issue);
  }
}

function print(i: Issue): void {
  const w = i.weather;
  console.log(
    [
      '',
      `═══ ${i.name} ═══ No. ${i.no}, ${monthLabel(i.month)} (${i.weight})`,
      `# ${i.lead.headline}`,
      `  ${i.lead.body}`,
      ...(i.quote ? [`  ${i.quote}`] : []),
      ...(i.caption ? [`  [${i.caption}]`] : []),
      ...i.stories.map((s) => `- ${s.headline}\n    ${s.body}`),
      ...i.letters.map((l) => `  ✉ ${l.text} — ${l.from}`),
      `  ¶ ${i.ads.join(' | ')}`,
      ...(i.correction ? [`  ✗ ${i.correction}`] : []),
      `  ☁ ${w ? `${w.high}° / ${w.low}°. ${w.words} ${w.next}` : ''}`,
      `  # ${i.figures.map((f) => `${f.label} ${f.value}`).join(' · ')}`,
    ].join('\n'),
  );
}

const leads = new Map<string, number[]>();
for (const i of all) leads.set(i.lead.template, [...(leads.get(i.lead.template) ?? []), i.no]);
let twice = 0;
for (const [, nos] of leads) for (let j = 1; j < nos.length; j++) if (nos[j]! - nos[j - 1]! < 12) twice++;
const used = new Map<string, number>();
for (const i of all)
  for (const s of [i.lead, ...i.stories]) used.set(s.template, (used.get(s.template) ?? 0) + 1);
const top = [...used].sort((a, b) => b[1] - a[1]).slice(0, 12);
console.log(
  `\n${all.length} issues; ${twice} leads told twice within a year; ${used.size} templates used; most: ${top.map(([id, n]) => `${id}×${n}`).join(', ')}`,
);
console.log(
  `stories a page: ${(all.reduce((n, i) => n + i.stories.length, 0) / all.length).toFixed(1)}; letters ${(all.reduce((n, i) => n + i.letters.length, 0) / all.length).toFixed(1)}; the slowest to write ${ms.toFixed(1)} ms (the sim's answers with it); the longest ${Math.max(...all.map((i) => JSON.stringify(i).length))} characters`,
);
if (json) writeFileSync(json, JSON.stringify(all, null, 1));
