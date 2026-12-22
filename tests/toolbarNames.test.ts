import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LESSONS } from '../src/client/lessons';
import { TIPS, TUTORIAL } from '../src/client/tutorial';
import { SCENARIOS } from '../src/data/scenarios';
import { categories } from '../src/ui/Toolbar';

/**
 * What a lesson, a tip, an advisor or a scenario calls a toolbar button is what the button is called:
 * the traffic lesson said "Open Transit" beside a button named "Buses".
 */
describe('the toolbar’s names', () => {
  const names = new Set(categories(true).map(([, , name]) => name));

  /** The buttons a text sends the player to: "Open Transit, …" and "Regional rail link (Transit)". */
  const sentTo = (text: string) =>
    [...text.matchAll(/Open ([A-Z][a-z]+)[,.]|\(([A-Z][a-z]+(?: [a-z]+)*)\)/g)]
      .map((m) => (m[1] ?? m[2])!)
      .filter((n) => !/^Esc(ape)?$/.test(n));

  it('are the names lessons, tips, advice and scenarios use', () => {
    const texts = [
      ...LESSONS.flatMap((l) => l.steps.map((s) => s.text)),
      ...TUTORIAL.map((s) => s.text),
      ...TIPS.map((t) => t.text),
      ...SCENARIOS.map((s) => JSON.stringify(s)),
      // The advisors' lines are built as they speak, so their source is read.
      ...readFileSync('src/sim/systems/advisors.ts', 'utf8')
        .split('\n')
        .filter((l) => /^\s*(text|title): /.test(l)),
    ];
    const sent = texts.flatMap(sentTo);
    expect(sent).toContain('Transit');
    expect(sent).toContain('Garbage and snow');
    for (const n of sent) expect(names, n).toContain(n);
  });

  it('the transit button says it is for trams and trains too', () => {
    const [, , , blurb] = categories(false).find(([c]) => c === 'transit')!;
    for (const w of [/bus/i, /tram/i, /train/i]) expect(blurb).toMatch(w);
  });
});
