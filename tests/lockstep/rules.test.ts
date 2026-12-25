import { describe, expect, it } from 'vitest';
import { Sim } from '../../src/sim/sim';
import { SAVE_VERSION, type SaveFile } from '../../src/sim/save';
import { decodeSave, encodeSave } from '../../src/client/saves';
import { CIVIC } from '../../src/data/civic';
import type { Command } from '../../src/sim/commands';
import { TICKS_PER_MONTH } from '../../src/sim/time';
import { may, permsOf, ROLES, roomRefusal, setPerms, type SharedRules } from '../../src/sim/rules';
import { newTown, placeAlong } from './scriptedTown';

describe('who built what, and who may do what (M31)', () => {
  it('a v24 save loads with nobody recorded as having built anything', () => {
    const sim = newTown();
    const save = JSON.parse(JSON.stringify(sim.save())) as SaveFile;
    const state = save.state as Record<string, unknown>;
    delete state.builtBy;
    state.version = 24;
    save.version = 24;
    const back = Sim.fromSave(decodeSave(encodeSave(save)));
    expect(back.state.version).toBe(SAVE_VERSION);
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(25);
    expect(back.state.builtBy.size).toBe(0);
  });

  it('a beach is work like any other: laid by anybody, taken up by whoever may bulldoze', () => {
    const sand = (on: boolean): Command => ({
      type: 'paintBeach',
      on,
      area: { kind: 'brush', points: [{ x: 100, z: 100 }], radius: 32 },
    });
    const rules: SharedRules = { perms: { 2: ['money'] }, host: 1, spendLimit: null, roles: true };
    expect(roomRefusal(rules, 2, sand(true))).toBeNull();
    expect(roomRefusal(rules, 2, sand(false))).toMatch(/hasn't let you take up the beach/);
    expect(roomRefusal(rules, 3, sand(false))).toBeNull();
    expect(roomRefusal(rules, 1, sand(false))).toBeNull();
    expect(roomRefusal(null, 2, sand(false))).toBeNull();
  });

  it('records the builder in a shared city and holds players to the host’s rules', () => {
    const sim = newTown(true);
    const n = sim.state.net.nodes.get(sim.state.highway.connect)!;
    const road = sim.dispatch(
      {
        type: 'buildRoad',
        road: 'avenue',
        points: [
          { x: n.x, z: n.z },
          { x: n.x + 300, z: n.z },
        ],
      },
      1,
    );
    expect(road.ok).toBe(true);
    const seg = (road.ok ? road.created! : []).find((id) => sim.state.net.segments.has(id))!;
    expect(sim.state.builtBy.get(seg)).toBe(1);
    sim.rules = { host: 1, perms: { 2: ['money'] }, spendLimit: 500 };
    // Player 2 may change taxes but not policies, may not bulldoze player 1's road, nor spend much.
    expect(sim.dispatch({ type: 'setTax', zone: 'R', wealth: 'all', rate: 0.1 }, 2).ok).toBe(true);
    expect(sim.dispatch({ type: 'setPolicy', id: 'recycling', on: true }, 2)).toMatchObject({
      ok: false,
      reason: "The host hasn't let you change policies",
    });
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id: seg } }, 2)).toMatchObject({
      ok: false,
      reason: "The host hasn't let you bulldoze what others built",
    });
    const street = sim.dispatch(
      {
        type: 'buildRoad',
        road: 'avenue',
        points: [
          { x: n.x + 50, z: n.z - 300 },
          { x: n.x + 450, z: n.z - 300 },
        ],
      },
      2,
    );
    expect(street).toMatchObject({ ok: false, reason: "Spending over $500 at once needs the host's say-so" });
    // The host may do anything; the room turns away what it can tell from the command alone.
    expect(sim.dispatch({ type: 'setPolicy', id: 'recycling', on: true }, 1).ok).toBe(true);
    expect(roomRefusal(sim.rules, 2, { type: 'takeLoan', amount: 1000 })).toBeNull();
    expect(roomRefusal(sim.rules, 2, { type: 'promise', promise: 'jobs', on: true })).toMatch(/policies/);
  });

  it('forgets who made what is gone again, as the month closes', () => {
    const sim = newTown();
    sim.shared = true;
    const n = sim.state.net.nodes.get(sim.state.highway.connect)!;
    const at = (z: number) => [
      { x: n.x, z: n.z + z },
      { x: n.x + 200, z: n.z + z },
    ];
    for (const z of [0, 120]) {
      const r = sim.dispatch({ type: 'buildRoad', road: 'street', points: at(z) }, 2);
      expect(r.ok).toBe(true);
    }
    const mine = [...sim.state.builtBy.keys()];
    const gone = mine.at(-1)!;
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id: gone } }, 1).ok).toBe(true);
    // Taken back within the month, it's still theirs.
    expect(sim.dispatch({ type: 'undo' }, 1).ok).toBe(true);
    expect(sim.state.builtBy.get(gone)).toBe(2);
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id: gone } }, 1).ok).toBe(true);
    sim.advance(1440);
    expect([...sim.state.builtBy.keys()]).toEqual(mine.filter((id) => id !== gone));
  });
});

describe('whose a road is, once another crosses it', () => {
  it('both halves of a player’s road are that player’s still', () => {
    const sim = Sim.create({ seed: 'citybloom', preset: 'river' });
    sim.testMode = true;
    sim.shared = true;
    const n = sim.state.net.nodes.get(sim.state.highway.connect)!;
    const lay = (by: number, ...points: { x: number; z: number }[]) => {
      const r = sim.dispatch({ type: 'buildRoad', road: 'street', points }, by);
      expect(r.ok, r.ok ? '' : r.reason).toBe(true);
    };
    lay(1, { x: n.x, z: n.z }, { x: n.x + 300, z: n.z });
    sim.rules = { host: 1, perms: { 2: ['money'] }, spendLimit: null };
    lay(2, { x: n.x + 150, z: n.z - 80 }, { x: n.x + 150, z: n.z + 80 });
    const halves = [...sim.state.net.segments.values()].filter(
      (g) => g.type === 'street' && Math.abs(sim.net.curve(g.id).pointAt(1).z - n.z) < 0.5 && g.cz === n.z,
    );
    expect(halves).toHaveLength(2);
    for (const { id } of halves)
      expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id } }, 2)).toMatchObject({
        ok: false,
        reason: "The host hasn't let you bulldoze what others built",
      });
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id: halves[0]!.id } }, 1).ok).toBe(
      true,
    );
  });
});

describe('a city its host had already built when the room opened', () => {
  /** The host's avenue, clinic and bus stop from before the room, and a guest who may not bulldoze the others' work. */
  const opened = () => {
    const sim = Sim.create({ seed: 'citybloom', preset: 'river', sandbox: true });
    sim.testMode = true;
    const n = sim.state.net.nodes.get(sim.state.highway.connect)!;
    const made = (cmd: Command, by = 0) => {
      const r = sim.dispatch(cmd, by);
      expect(r.ok, r.ok ? '' : r.reason).toBe(true);
      return r.ok ? (r.created ?? []) : [];
    };
    const road = (type: 'avenue' | 'street', x1: number, z1: number, x2: number, z2: number): Command => ({
      type: 'buildRoad',
      road: type,
      points: [
        { x: n.x + x1, z: n.z + z1 },
        { x: n.x + x2, z: n.z + z2 },
      ],
    });
    made(road('avenue', 0, 0, 400, 0));
    const avenue = [...sim.state.net.segments.values()].find((g) => g.type === 'avenue')!.id;
    const clinic = placeAlong(sim, (c) => sim.dispatch(c), 'clinic', [avenue])!;
    const [stop] = made({ type: 'placeStop', x: n.x + 200, z: n.z });
    sim.shared = true;
    sim.rules = { host: 1, perms: { 2: ['money'] }, spendLimit: null };
    const clear = (kind: 'segment' | 'civic' | 'stop' | 'building', id: number, by: number) =>
      sim.dispatch({ type: 'bulldoze', target: { kind, id } }, by);
    return { sim, made, road, avenue, clinic, stop: stop!, clear };
  };
  const NO = { ok: false, reason: "The host hasn't let you bulldoze what others built" };

  it('what stood there is the host’s: a guest who may not bulldoze others’ work leaves it standing', () => {
    const { avenue, clinic, stop, clear } = opened();
    expect(clear('stop', stop, 2)).toMatchObject(NO);
    expect(clear('civic', clinic, 2)).toMatchObject(NO);
    expect(clear('segment', avenue, 2)).toMatchObject(NO);
    expect(clear('stop', stop, 1).ok).toBe(true);
    expect(clear('civic', clinic, 1).ok).toBe(true);
    // One the host has let may.
    expect(clear('segment', avenue, 3).ok).toBe(true);
  });

  it('is said before anything is done: a page never shows the host’s school gone, only to put it back', () => {
    const { sim, clinic } = opened();
    const cmd: Command = { type: 'bulldoze', target: { kind: 'civic', id: clinic } };
    expect(sim.preview(cmd, 2)).toMatchObject(NO);
    expect(sim.preview(cmd, 3).ok).toBe(true);
    expect(sim.preview(cmd, 1).ok).toBe(true);
    // And what costs more than the host lets anyone spend at once.
    sim.rules = { ...sim.rules!, spendLimit: 1 };
    const n = sim.state.net.nodes.get(sim.state.highway.connect)!;
    const points = [
      { x: n.x, z: n.z + 200 },
      { x: n.x + 200, z: n.z + 200 },
    ];
    expect(sim.preview({ type: 'buildRoad', road: 'street', points }, 2)).toMatchObject({
      ok: false,
      reason: "Spending over $1 at once needs the host's say-so",
    });
    expect(sim.preview({ type: 'buildRoad', road: 'street', points }, 1).ok).toBe(true);
  });

  it('a road a guest’s road crosses stays the host’s, and the guest’s own is theirs to take up', () => {
    const { sim, made, road, clear } = opened();
    const mine = made(road('street', 100, -160, 100, 160), 2);
    const halves = [...sim.state.net.segments.values()].filter((g) => g.type === 'avenue');
    expect(halves.length).toBeGreaterThan(1);
    for (const { id } of halves) expect(clear('segment', id, 2)).toMatchObject(NO);
    // Still theirs in a copy of the city saved and shared again.
    const back = Sim.fromSave(JSON.parse(JSON.stringify(sim.save())) as SaveFile);
    back.shared = true;
    back.rules = sim.rules;
    for (const id of mine)
      expect(back.dispatch({ type: 'bulldoze', target: { kind: 'segment', id } }, 2).ok).toBe(true);
  });

  it('what an undo puts back is still whoever’s it was, a month later too', () => {
    const { sim, made, road, clear } = opened();
    const [own] = made(road('street', 100, -200, 260, -200), 2);
    // Taken up by its builder, and another's crossed: the host's, laid with the room open.
    const [hosts] = made(road('street', 100, 200, 260, 200), 1);
    expect(clear('segment', own!, 2).ok).toBe(true);
    made(road('street', 180, 120, 180, 280), 3);
    expect(sim.state.net.segments.has(hosts!)).toBe(false);
    sim.advance(2 * TICKS_PER_MONTH);
    for (const by of [2, 3]) expect(sim.dispatch({ type: 'undo' }, by).ok).toBe(true);
    expect(sim.state.builtBy.get(hosts!)).toBe(1);
    expect(clear('segment', hosts!, 2)).toMatchObject(NO);
    expect(clear('segment', own!, 2).ok).toBe(true);
  });

  it('a district a guest names gives them no say over a road with the same number', () => {
    const { sim, made, avenue, clear } = opened();
    for (let k = 0; !sim.state.districts.has(avenue) && k < 40; k++)
      made({ type: 'createDistrict', name: `Quarter ${k}` }, 2);
    expect(sim.state.districts.has(avenue)).toBe(true);
    expect(clear('segment', avenue, 2)).toMatchObject(NO);
  });

  it('not moved, cut back, closed one way or blown up either; widening a road is still building', () => {
    const { sim, made, road, avenue, clinic } = opened();
    const no = (cmd: Command, words: RegExp, by = 2) => {
      // (The host could.)
      expect(sim.preview(cmd, 1), cmd.type).toMatchObject({ ok: true });
      const r = sim.dispatch(cmd, by);
      expect(r.ok ? 'done' : r.reason, cmd.type).toMatch(words);
    };
    const c = sim.state.civics.get(clinic)!;
    const pose = { x: c.x + 60, z: c.z, angle: c.angle, side: c.side };
    no({ type: 'moveBuilding', id: clinic, ...pose }, /hasn't let you move what others built/);
    no({ type: 'upgradeRoad', seg: avenue, road: 'dirt' }, /hasn't let you cut back a road/);
    no({ type: 'setOneWay', seg: avenue, dir: 1 }, /hasn't let you change which way/);
    no({ type: 'disaster', kind: 'meteor', at: { x: c.x, z: c.z } }, /hasn't let you set off disasters/);
    made({ type: 'setTram', seg: avenue, on: true }, 1);
    no({ type: 'setTram', seg: avenue, on: false }, /hasn't let you take up/);
    made({ type: 'setTram', seg: avenue, on: false }, 1);
    const side = made(road('street', 320, 0, 320, 160), 1)[0]!;
    made({ type: 'upgradeRoad', seg: side, road: 'avenue' }, 2);
    // The host's roundabout stays; one of the guest's own is theirs, and so is their street.
    const street = made(road('street', 180, 0, 180, 160), 2)[0]!;
    const n = sim.state.net.segments.get(street)!;
    const ring = [n.a, n.b].find((id) => sim.net.segmentsAt(id).length > 2)!;
    made({ type: 'roundabout', node: ring }, 1);
    no({ type: 'removeRoundabout', node: ring }, /hasn't let you take up what others built/);
    made({ type: 'removeRoundabout', node: ring }, 1);
    made({ type: 'roundabout', node: ring }, 2);
    made({ type: 'removeRoundabout', node: ring }, 2);
    made({ type: 'upgradeRoad', seg: street, road: 'dirt' }, 2);
  });

  it('a home that grew by itself is nobody’s, as before', () => {
    const { sim, made, avenue, clear } = opened();
    made({ type: 'zone', zone: 'R', area: { kind: 'segment', id: avenue } }, 1);
    for (let k = 0; !sim.state.buildings.size && k < 20; k++) sim.advance(240);
    const [id] = sim.state.buildings.keys();
    expect(id).toBeDefined();
    expect(clear('building', id!, 2).ok).toBe(true);
  });
});

describe('the city’s money and its settings', () => {
  const rules: SharedRules = {
    host: 1,
    spendLimit: null,
    roles: true,
    perms: { 2: ['bulldoze', 'speed'], 3: ['money', 'policies'] },
  };

  it('deals with the neighbours are the city’s money, and what the whole city lives by goes with its policies', () => {
    const cmds: [Command, RegExp][] = [
      [
        { type: 'setDeal', neighbour: 1, resource: 'power', direction: 'buy', amount: 100 },
        /make deals with the neighbours/,
      ],
      [{ type: 'renameCity', name: 'Bo Town' }, /rename the city/],
      [{ type: 'setElections', on: false }, /turn elections on or off/],
      [{ type: 'setDisasters', on: false }, /turn disasters on or off/],
      [{ type: 'setWeather', seasons: false }, /change the seasons or the weather/],
      [{ type: 'removeDistrict', district: 1 }, /dissolve a district/],
    ];
    for (const [cmd, words] of cmds) {
      expect(roomRefusal(rules, 2, cmd), cmd.type).toMatch(words);
      expect(roomRefusal(rules, 3, cmd), cmd.type).toBeNull();
      expect(roomRefusal(rules, 1, cmd), cmd.type).toBeNull();
    }
  });

  it('a district with policies or colours of its own keeps its ground; a plain one is anybody’s to paint', () => {
    const sim = newTown(true);
    sim.rules = rules;
    const paint = (district: number, x: number, by: number) =>
      sim.dispatch(
        { type: 'paintDistrict', district, area: { kind: 'brush', points: [{ x, z: 0 }], radius: 40 } },
        by,
      );
    for (const name of ['Old Town', 'New Town'])
      expect(sim.dispatch({ type: 'createDistrict', name }, 1).ok).toBe(true);
    expect(paint(1, 0, 1).ok).toBe(true);
    expect(paint(2, 60, 2).ok).toBe(true);
    expect(paint(1, 0, 1).ok).toBe(true);
    const own = [
      { type: 'setDistrictPolicy', district: 1, policy: 'heritage', on: true },
      { type: 'setPaint', district: 1, paint: 'built' },
    ] satisfies Command[];
    const lift = [{ ...own[0]!, on: false } as Command, { ...own[1]!, paint: null } as Command];
    sim.state.unlockAll = true;
    own.forEach((cmd, k) => {
      expect(sim.dispatch(cmd, 1)).toMatchObject({ ok: true });
      // Rubbed out, painted over by another, or spread further.
      for (const [d, x] of [
        [0, 0],
        [2, 0],
        [1, 300],
      ] as const) {
        const r = paint(d, x, 2);
        expect(r.ok ? 'done' : r.reason, cmd.type).toMatch(
          /hasn't let you change where a district’s own rules hold/,
        );
      }
      expect(paint(2, 300, 2).ok).toBe(true);
      expect(paint(0, 300, 2).ok).toBe(true);
      expect(paint(1, 600, 3).ok).toBe(true);
      expect(paint(0, 600, 3).ok).toBe(true);
      expect(sim.dispatch(lift[k]!, 1)).toMatchObject({ ok: true });
    });
    expect(paint(0, 0, 2).ok).toBe(true);
  });
});

describe('the roles of war in a shared city (M39)', () => {
  const military = [...CIVIC.values()].find((d) => d.category === 'military')!;
  const cmds = {
    war: [
      { type: 'declareWar', neighbour: 1, scale: 'war', reason: 'x' },
      { type: 'sendForce', to: 1, units: [1], target: 'military', stance: 'balanced', route: 'road' },
      { type: 'spyMission', neighbour: 1, op: 'reveal' },
      // The atom bomb (M40): calling a launch off is waging war's; launching it is the host's alone (below).
      { type: 'cancelLaunch' },
    ],
    treaties: [
      { type: 'propose', neighbour: 1, terms: [{ k: 'peace' }] },
      { type: 'setNeutral', on: true },
      { type: 'setSanction', neighbour: 1, on: true },
    ],
    defence: [
      { type: 'trainUnit', base: 1, kind: 'infantry' },
      { type: 'queueResearch', tier: 'land1' },
      { type: 'setFunding', dept: 'defence', pct: 120 },
      { type: 'placeBuilding', def: military.id, x: 0, z: 0, angle: 0, side: 1 },
      // The atom bomb (M40): building it is defence spending.
      { type: 'buildBomb' },
      { type: 'cancelBomb' },
      // Clearing fallout is defence spending too (M40 step 4).
      { type: 'cleanFallout', x: 100, z: 100 },
    ],
  } as unknown as Record<'war' | 'treaties' | 'defence', Command[]>;

  it('the host decides who may wage war, make treaties and spend on defence', () => {
    const rules: SharedRules = {
      host: 1,
      spendLimit: null,
      roles: true,
      perms: { 2: ['money', 'war'], 3: ['treaties', 'defence'] },
    };
    for (const c of cmds.war) {
      expect(roomRefusal(rules, 2, c), c.type).toBeNull();
      expect(roomRefusal(rules, 3, c), c.type).toBe("The host hasn't let you wage war");
    }
    for (const c of cmds.treaties) {
      expect(roomRefusal(rules, 2, c), c.type).toBe("The host hasn't let you make or answer treaties");
      expect(roomRefusal(rules, 3, c), c.type).toBeNull();
    }
    for (const c of cmds.defence) {
      expect(roomRefusal(rules, 2, c), c.type).toBe("The host hasn't let you spend on defence");
      expect(roomRefusal(rules, 3, c), c.type).toBeNull();
    }
    // Other departments' funding is still money; the host may do everything.
    expect(roomRefusal(rules, 2, { type: 'setFunding', dept: 'health', pct: 120 })).toBeNull();
    expect(roomRefusal(rules, 3, { type: 'setFunding', dept: 'health', pct: 120 })).toMatch(/budget/);
    for (const c of Object.values(cmds).flat()) expect(roomRefusal(rules, 1, c)).toBeNull();
  });

  it('new players have every role; a list set before the roles existed reads as allowing them', () => {
    const fresh: SharedRules = { host: 1, spendLimit: null, perms: {} };
    for (const c of Object.values(cmds).flat()) expect(roomRefusal(fresh, 2, c), c.type).toBeNull();
    const old: SharedRules = { host: 1, spendLimit: null, perms: { 2: ['money'], 3: [] } };
    for (const p of ROLES) {
      expect(may(old, 2, p)).toBe(true);
      expect(may(old, 3, p)).toBe(true);
    }
    expect(may(old, 2, 'policies')).toBe(false);
  });

  it('the host setting anyone’s permissions keeps the roles older lists were read as allowing', () => {
    const rules: SharedRules = { host: 1, spendLimit: null, perms: { 2: ['money'], 3: ['speed'] } };
    // The host takes treaties away from player 3 only.
    setPerms(rules, 3, ['speed', 'war', 'defence']);
    expect(rules.roles).toBe(true);
    expect([...permsOf(rules, 2)].sort()).toEqual(['defence', 'money', 'treaties', 'war']);
    expect(may(rules, 3, 'treaties')).toBe(false);
    expect(may(rules, 3, 'war')).toBe(true);
    // From now on a list is read as it stands: none of the roles means none.
    setPerms(rules, 4, ['money']);
    for (const p of ROLES) expect(may(rules, 4, p)).toBe(false);
  });
});
