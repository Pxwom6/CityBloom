import { expect, describe, it } from 'vitest';
import type { Command, CommandResult } from '../../src/sim/commands';
import type { SharedRules } from '../../src/sim/rules';
import { ok, rivals, setTreasury, treaty, warCity } from './economyHelpers';

const said = (r: CommandResult) => (r.ok ? 'done' : r.reason);

describe('a treaty with money in it', () => {
  it('says what it costs, and a guest signs none past the spending limit, nor offers one', () => {
    const sim = warCity();
    const n = rivals(sim)[0]!;
    setTreasury(sim, 500_000);
    const terms = [{ k: 'reparations', payer: 'us', amount: 9000 } as const];
    ok(sim, { type: 'cheat', cheat: 'proposal', neighbour: n.id, terms: [...terms] });
    const { id } = sim.state.war!.diplomacy!.proposals.find((p) => p.from === 'them')!;
    const yes: Command = { type: 'answerProposal', proposal: id, accept: true };
    sim.shared = true;
    sim.rules = { host: 1, perms: { 2: ['treaties'] }, spendLimit: 5000, roles: true } as SharedRules;
    expect(said(sim.dispatch(yes, 2))).toMatch(/Spending over \$5,000/);
    const offer: Command = { type: 'propose', neighbour: n.id, terms: [...terms] };
    expect(said(sim.dispatch(offer, 2))).toMatch(/Spending over \$5,000/);
    expect(sim.preview(yes)).toMatchObject({ ok: true, cost: 9000 });
    expect(sim.preview({ ...yes, accept: false })).toMatchObject({ ok: true, cost: 0 });
    const had = sim.state.treasury;
    expect(sim.dispatch(yes, 1)).toMatchObject({ ok: true, cost: 9000 });
    expect(had - sim.state.treasury).toBe(9000);
  });

  it('paid to the city, it is that much money in', () => {
    const sim = warCity();
    const n = rivals(sim)[0]!;
    const had = sim.state.treasury;
    treaty(sim, n.id, [{ k: 'reparations', payer: 'them', amount: 700 }]);
    expect(sim.state.treasury - had).toBe(700);
  });
});
