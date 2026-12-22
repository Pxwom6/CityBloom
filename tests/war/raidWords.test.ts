import { describe, expect, it } from 'vitest';
import { DOME_NOTICES, buildingNotices } from '../../src/client/buildingNotices';
import type { BattleFrame } from '../../src/sim/battle/types';
import type { BattleReport } from '../../src/sim/systems/raids';
import { battleOverLine, forceReportNotice, raidOverNotice, reportHead } from '../../src/ui/raidWords';

/** What the city is told in and after a raid (the war polish, December 2026). */

const report = (over: Partial<BattleReport> = {}): BattleReport => ({
  id: 1,
  start: 0,
  end: 0,
  other: 'Elmcombe',
  ours: false,
  target: 'military',
  outcome: 'raided',
  collapsed: [],
  burning: [],
  civics: [{ id: 5, def: 'bunker', wrecked: true }],
  craters: 0,
  lost: {},
  theirLost: 2,
  theirTotal: 2,
  near: 0,
  sheltered: 0,
  homeless: 0,
  ...over,
});

describe('how a raid ended, in words', () => {
  it('a raid wiped out is never said to have left, and the notice, the report and the map agree on who won', () => {
    const n = raidOverNotice({
      from: 'Elmcombe',
      outcome: 'repelled',
      wiped: 1,
      broke: 'bunker',
      civics: 1,
      collapsed: 0,
      lost: 0,
      theirLost: 2,
    });
    expect(n).toEqual({
      text: "Elmcombe's raid was wiped out, but it wrecked a bunker: 2 of theirs knocked out. Crews are repairing the damage; the war room has the report.",
      tone: 'ok',
    });
    expect(reportHead(report({ outcome: 'repelled', wiped: true }))).toBe(
      "Elmcombe's raid was wiped out, but it wrecked a bunker",
    );
    expect(
      reportHead(
        report({
          outcome: 'repelled',
          wiped: true,
          civics: [
            { id: 5, def: 'antiair', wrecked: true },
            { id: 6, def: 'bunker', wrecked: false },
          ],
        }),
      ),
    ).toBe("Elmcombe's raid was wiped out, but it did some damage first");
    const frame: Pick<BattleFrame, 'outcome' | 'units' | 'sides' | 'targets'> = {
      outcome: 'raided',
      units: [1, 2].map((id) => ({
        id: -id,
        kind: 'tank',
        side: 0,
        x: 0,
        z: 0,
        y: 0,
        yaw: 0,
        aim: 0,
        hp: 0,
        state: 2,
      })),
      sides: [{ name: 'Elmcombe', color: 0, alive: 0, total: 2 }],
      targets: [0, 1, 1, 1, 1, 1].map((hp, id) => ({ id, x: 0, z: 0, hp })),
    };
    expect(battleOverLine(frame, null)).toBe(
      'the defenders held: every attacker was knocked out, for 1 of the 6 targets.',
    );
    expect(battleOverLine(null, 'repelled')).toBe('the defenders held.');
    // With half of what they came for down they did what they came to do, though none went home.
    expect(reportHead(report({ wiped: true }))).toBe(
      "Elmcombe's raiders hit military buildings, but none of them got home",
    );
    expect(
      raidOverNotice({ from: 'Elmcombe', outcome: 'raided', wiped: 1, civics: 3, theirLost: 2 }).text,
    ).toMatch(
      /^Elmcombe's raiders struck their target, but none of them got home: 3 city buildings to repair/,
    );
  });

  it('any other raid reads as it did, and one that broke nothing promises no repairs', () => {
    expect(raidOverNotice({ from: 'Elmcombe', outcome: 'raided', civics: 1, theirLost: 0 }).text).toBe(
      "Elmcombe's raiders struck their target and left: 1 city building to repair, none of theirs knocked out. Crews are repairing the damage; the war room has the report.",
    );
    expect(raidOverNotice({ from: 'Elmcombe', outcome: 'repelled', theirLost: 2 }).text).toBe(
      "Elmcombe's raid was beaten off: 2 of theirs knocked out. The war room has the report.",
    );
    expect(reportHead(report())).toBe("Elmcombe's raiders hit military buildings");
    expect(reportHead(report({ outcome: 'repelled' }))).toBe("Elmcombe's raid was beaten off");
    expect(reportHead(report({ outcome: 'withdrew' }))).toBe("Elmcombe's force pulled back");
  });

  it('the city’s own raid, wiped out, is no success', () => {
    const away = { destroyed: 1, damaged: 0, objectives: { aimed: 6, down: 1 } };
    expect(reportHead(report({ ours: true, outcome: 'repelled', wiped: true, away }))).toBe(
      'Our raid on Elmcombe was wiped out, but it knocked out 1 of their 6 targets',
    );
    expect(forceReportNotice({ to: 'Elmcombe', outcome: 'repelled', wiped: 1, lost: 6, down: 1 })).toEqual({
      text: 'Our raid on Elmcombe was wiped out, but it knocked out 1 of their targets first. The war room has the report.',
      tone: 'info',
    });
    expect(forceReportNotice({ to: 'Elmcombe', outcome: 'raided', lost: 1, down: 2 })).toEqual({
      text: 'Our raid on Elmcombe struck home: 2 of their targets knocked out, and 1 of our units was knocked out. The war room has the report.',
      tone: 'ok',
    });
  });
});

describe('buildings hit in a raid', () => {
  const names = new Map([
    [1, 'bunker'],
    [2, 'vehicle depot'],
    [3, 'coal power plant'],
    [4, 'clinic'],
    [5, 'fire station'],
  ]);
  const say = (events: Parameters<typeof buildingNotices>[0]) =>
    buildingNotices(events, (id) => names.get(id) ?? 'building');
  const hit = (id: number, limping = false) => ({
    kind: 'civicDamaged',
    id,
    ...(limping ? { info: { limping: 1 } } : {}),
  });

  it('are told one by one, each under its own name: the second is no repeat of the first', () => {
    const [a] = say([hit(1)]);
    const [b] = say([hit(2)]);
    expect(a!.text).toBe('The bunker was damaged and is offline for repairs.');
    expect(b!.text).toBe('The vehicle depot was damaged and is offline for repairs.');
    expect(a!.key).not.toBe(b!.key);
    expect(a!.toast).toBe(true);
    // The same building hit again is the same news.
    expect(say([hit(1)])[0]!.key).toBe(a!.key);
  });

  it('are named together when they were hit in the same moment', () => {
    expect(say([hit(1), hit(2), hit(4)]).map((n) => n.text)).toEqual([
      'The bunker, the vehicle depot and the clinic were damaged and are offline for repairs.',
    ]);
    expect(say([1, 2, 4, 5, 6].map((id) => hit(id)))[0]!.text).toBe(
      'The bunker, the vehicle depot, the clinic and 2 more were damaged and are offline for repairs.',
    );
    expect(say([hit(1), hit(1)])[0]!.text).toMatch(/^The bunker was/);
  });

  it('a power plant is not called offline: it still gives half its power', () => {
    expect(say([hit(3, true), hit(1)]).map((n) => n.text)).toEqual([
      'The bunker was damaged and is offline for repairs.',
      'The coal power plant was hit and gives half its power until it is repaired.',
    ]);
  });

  it('come back into service by name, in the log', () => {
    expect(
      say([
        { kind: 'civicRepaired', id: 1 },
        { kind: 'civicRepaired', id: 3 },
        { kind: 'fire', id: 9 },
      ]),
    ).toEqual([
      {
        key: 'civicRepaired:1,3',
        text: 'The bunker and the coal power plant are repaired and back in service.',
        tone: 'ok',
        at: 1,
        toast: false,
      },
    ]);
  });

  it('the dome popping is news of its own, not a repeat of its rising', () => {
    // (Each is a notice under the event's own name: `Game.notice` folds repeats of one name only.)
    expect(DOME_NOTICES.domePopped).toMatchObject({ tone: 'bad' });
    expect(new Set(Object.values(DOME_NOTICES).map((d) => d!.text)).size).toBe(4);
  });
});
