import { describe, expect, it } from 'vitest';
import { COMMAND_TYPES, type Command, type CommandType } from '../../src/sim/commands';
import { PAGE_ONLY, checkCommand } from '../../src/sim/commandCheck';
import { Sim } from '../../src/sim/sim';
import { buildTown } from '../helpers';

/**
 * F7: the room's check of another player's command, for every command type, and a fuzz of every
 * field with values a buggy or hostile game might send: the check never throws, and whatever it lets
 * through never throws or hangs a shared sim.
 */
const P = (x: number, z: number) => ({ x, z });

/** One well-formed command of every type (ids need not exist: a refusal is fine, a throw isn't). */
const SAMPLES: Record<CommandType, Command> = {
  cheat: { type: 'cheat', cheat: 'addMoney', amount: 5 },
  renameCity: { type: 'renameCity', name: 'Fuzzton' },
  buildRoad: { type: 'buildRoad', road: 'street', points: [P(300, 300), P(400, 300)], oneway: false },
  bulldoze: { type: 'bulldoze', target: { kind: 'segment', id: 3 } },
  placeStop: { type: 'placeStop', x: 300, z: 300, tram: false },
  upgradeRoad: { type: 'upgradeRoad', seg: 3, road: 'avenue' },
  setOneWay: { type: 'setOneWay', seg: 3, dir: 1 },
  setTram: { type: 'setTram', seg: 3, on: true, stroke: 2 },
  roundabout: { type: 'roundabout', at: P(300, 300), radius: 20 },
  removeRoundabout: { type: 'removeRoundabout', node: 4 },
  zone: {
    type: 'zone',
    zone: 'R',
    area: { kind: 'brush', points: [P(300, 280), P(400, 280)], radius: 24 },
    stroke: 1,
  },
  undo: { type: 'undo' },
  redo: { type: 'redo' },
  setTax: { type: 'setTax', zone: 'R', wealth: 'all', rate: 9 },
  setFunding: { type: 'setFunding', dept: 'fire', pct: 110 },
  takeLoan: { type: 'takeLoan', amount: 25_000 },
  promise: { type: 'promise', promise: 'crime', on: true },
  repayLoan: { type: 'repayLoan', id: 1 },
  placeBuilding: { type: 'placeBuilding', def: 'firestation', x: 300, z: 330, angle: 0, side: 1 },
  setLook: { type: 'setLook', civic: 7, look: '0123456789abcdef' },
  zooPen: { type: 'zooPen', civic: 7, animal: 'panda', name: 'Biscuit' },
  digOn: { type: 'digOn', civic: 7 },
  digBrush: { type: 'digBrush', civic: 7, piece: 3 },
  homeDo: { type: 'homeDo', civic: 7, work: 'pond' },
  homePut: { type: 'homePut', civic: 7, kind: 'sofa', room: 0, x: 4, z: 36, turn: 0 },
  homeSell: { type: 'homeSell', civic: 7, n: 3 },
  ringBell: { type: 'ringBell', civic: 7 },
  slideDown: { type: 'slideDown', civic: 7, foot: true },
  highStreet: { type: 'highStreet', step: 1, seg: 3 },
  setFestival: { type: 'setFestival', festival: 'harvest', size: 'small', at: 7 },
  setClub: { type: 'setClub', size: 'big' },
  paintBeach: {
    type: 'paintBeach',
    on: true,
    area: { kind: 'brush', points: [P(1500, 900), P(1500, 960)], radius: 32 },
    stroke: 4,
  },
  buildPark: { type: 'buildPark', x: 900, z: 880 },
  placeRide: {
    type: 'placeRide',
    kind: 'coaster',
    u: 4,
    v: 60,
    turn: 1,
    coaster: { ready: 'dipper', look: 'noodle', called: [2, 3] },
  },
  moveRide: { type: 'moveRide', id: 40, u: -12, v: 32, turn: 3 },
  removeRide: { type: 'removeRide', id: 40 },
  paintPark: { type: 'paintPark', on: true, squares: [14, 15, 46], stroke: 3 },
  paintPath: { type: 'paintPath', on: false, squares: [200, 328], stroke: 3 },
  setPark: { type: 'setPark', price: 12, open: false, name: 2 },
  setCoaster: { type: 'setCoaster', id: 41, rev: 2, look: 'dipper', called: [0, 1] },
  disaster: { type: 'disaster', kind: 'tornado', at: P(900, 900) },
  setDisasters: { type: 'setDisasters', on: false },
  setWalk: { type: 'setWalk', on: false },
  setWeather: { type: 'setWeather', seasons: true, intensity: 2 },
  setDeal: { type: 'setDeal', neighbour: 1, resource: 'power', direction: 'buy', amount: 5 },
  setElections: { type: 'setElections', on: true },
  startScenario: { type: 'startScenario', id: 'stadium' },
  setPolicy: { type: 'setPolicy', id: 'recycling', on: true },
  moveBuilding: { type: 'moveBuilding', id: 5, x: 320, z: 330, angle: 0.5, side: -1 },
  createDistrict: { type: 'createDistrict', name: 'Old Town' },
  paintDistrict: {
    type: 'paintDistrict',
    district: 1,
    area: { kind: 'brush', points: [P(300, 300)], radius: 48 },
  },
  renameDistrict: { type: 'renameDistrict', district: 1, name: 'New Town' },
  removeDistrict: { type: 'removeDistrict', district: 1 },
  setDistrictPolicy: { type: 'setDistrictPolicy', district: 1, policy: 'heritage', on: true },
  layBread: { type: 'layBread', at: P(500, 500) },
  lightsOut: { type: 'lightsOut', on: true },
  setPaint: { type: 'setPaint', paint: 'seaside', district: 1 },
  setDress: { type: 'setDress', dress: 'season', district: 1 },
  buildRailLink: { type: 'buildRailLink', z: 900 },
  terraform: { type: 'terraform', mode: 'level', points: [P(500, 500)], radius: 48, level: 12, stroke: 3 },
  editMap: { type: 'editMap', brush: 'raise', points: [P(500, 500)], radius: 64, strength: 1 },
  setMapEntry: { type: 'setMapEntry', entry: 'rail', z: null },
  setMapInfo: { type: 'setMapInfo', name: 'Somewhere', climate: 'alpine' },
  regionUpdate: {
    type: 'regionUpdate',
    update: { cities: [], contracts: [], project: null },
  },
  contributeProject: { type: 'contributeProject', amount: 1000 },
  settleGift: { type: 'settleGift', gift: '7KQ2MX.2.a1b2', counted: 500 },
  giftsBack: { type: 'giftsBack' },
  addModule: { type: 'addModule', civic: 5, module: 'engineBay' },
  trainUnit: { type: 'trainUnit', base: 5, kind: 'tank' },
  cancelTraining: { type: 'cancelTraining', order: 7 },
  disbandUnit: { type: 'disbandUnit', unit: 8 },
  issueBond: { type: 'issueBond', amount: 40_000 },
  repayBond: { type: 'repayBond', id: 9 },
  sendForce: {
    type: 'sendForce',
    units: [3, 4],
    to: 2,
    route: 'highway',
    target: 'military',
    stance: 'bold',
    gate: true,
  },
  recallForce: { type: 'recallForce', expedition: 6 },
  battleResolve: { type: 'battleResolve', input: {} as never, mode: 'watch' },
  battleLive: {
    type: 'battleLive',
    id: 'exp-1a2b3c4d-9',
    allow: 64,
    orders: [{ seq: 1, step: 32, side: 1, kind: 'hold' }],
  },
  battleSettling: { type: 'battleSettling', expedition: 6, on: true },
  helpSend: { type: 'helpSend', units: [3, 4], to: 2, battle: 'exp-1a2b3c4d-9', route: 'highway' },
  helpEnd: {
    type: 'helpEnd',
    expedition: 6,
    result: { outcome: 'repelled', units: [{ id: 3, hp: 0.5, out: false }] },
  },
  battleReport: {
    type: 'battleReport',
    expedition: 6,
    result: {
      outcome: 'raided',
      units: [],
      theirLost: 0,
      theirStrength: 0,
      defencesLost: 0,
      destroyed: 0,
      damaged: 0,
      objectives: { aimed: 1, down: 1 },
      hash: '0',
    },
  },
  declareWar: { type: 'declareWar', neighbour: 2, scale: 'war', reason: 'Our border' },
  propose: {
    type: 'propose',
    neighbour: 2,
    terms: [{ k: 'peace' }, { k: 'tribute', payer: 'them', amount: 1_000, months: 12 }],
  },
  answerProposal: { type: 'answerProposal', proposal: 4, accept: true },
  withdrawProposal: { type: 'withdrawProposal', proposal: 4 },
  endPact: { type: 'endPact', pact: 5 },
  buyBack: { type: 'buyBack', pact: 5 },
  setNeutral: { type: 'setNeutral', on: true },
  queueResearch: { type: 'queueResearch', key: 'land1' },
  unqueueResearch: { type: 'unqueueResearch', key: 'land1' },
  startTrial: { type: 'startTrial', ground: 6, kind: 'heavytank' },
  stopTrial: { type: 'stopTrial', ground: 6 },
  setDome: { type: 'setDome', mode: 'super' },
  useBlackout: { type: 'useBlackout', neighbour: 2, breakPact: true },
  spyMission: { type: 'spyMission', neighbour: 2, op: 'steal', branch: 'air', breakPact: true },
  // M37, between friends (page only).
  spySettling: { type: 'spySettling', mission: 9, on: true },
  missionResult: { type: 'missionResult', mission: 9, outcome: 'success', stole: 'air2' },
  opResolve: {
    type: 'opResolve',
    from: 2,
    id: 'op-1a2b3c4d-9',
    op: 'sabotage',
    outcome: 'success',
    target: 'power',
    late: false,
  },
  warClock: { type: 'warClock', cap: 120 },
  endMatch: { type: 'endMatch' },
  // M39, wars and treaties with friends (page only).
  friendWar: {
    type: 'friendWar',
    room: 3,
    slot: 2,
    by: 'them',
    scale: 'war',
    reason: 'Your border',
    state: 'open',
    score: -12.5,
    battles: 2,
    hold: 'them',
  },
  friendTreaty: {
    type: 'friendTreaty',
    id: 'p-2-ab12',
    slot: 2,
    side: 'b',
    terms: [{ k: 'peace' }, { k: 'reparations', payer: 'us', amount: 5_000 }, { k: 'vassal' }],
    imposed: true,
  },
  friendPacts: {
    type: 'friendPacts',
    me: 1,
    pacts: [{ room: 4, slot: 2, kind: 'nonAggression', months: 6 }],
    vassals: [{ vassal: 1, overlord: 2 }],
    wars: [3],
  },
  // M38: the war economy.
  buyStake: { type: 'buyStake', neighbour: 2, share: 10 },
  sellStake: { type: 'sellStake', neighbour: 2 },
  lendAlly: { type: 'lendAlly', neighbour: 2, amount: 150_000 },
  fundAlly: { type: 'fundAlly', neighbour: 2, perMonth: 40_000 },
  // M38 steps 4 and 5: arms trade and sanctions.
  setArmsDeal: { type: 'setArmsDeal', neighbour: 2, crates: 40 },
  sellUnit: { type: 'sellUnit', unit: 7, neighbour: 2 },
  setSanction: { type: 'setSanction', neighbour: 2, on: true },
  // M38 step 7: a neighbour's offer.
  answerOffer: { type: 'answerOffer', offer: 7, accept: true },
  // M40 step 2: the atom bomb.
  buildBomb: { type: 'buildBomb' },
  cancelBomb: { type: 'cancelBomb' },
  launchBomb: { type: 'launchBomb', to: 2 },
  cancelLaunch: { type: 'cancelLaunch' },
  // M40 step 4: clearing fallout.
  cleanFallout: { type: 'cleanFallout', x: 640, z: 700 },
  // M40 step 10: the atom bomb among friends (page only).
  friendFallout: { type: 'friendFallout', from: 2, total: 120.5, base: 40 },
  friendWinter: { type: 'friendWinter', id: '2-1' },
  atomFirst: { type: 'atomFirst' },
};

/** Values a field might carry instead of what it should. */
const WRONG: unknown[] = [
  null,
  'x',
  '',
  1e300,
  -1e300,
  1e9,
  -1,
  0.5,
  true,
  [],
  {},
  '__proto__',
  'toString',
  [null],
  { x: 1 },
];

/** Every path to a field in a command (`area.points.0.x` and so on), not the type itself. */
function paths(v: unknown, at: string[] = []): string[][] {
  if (!v || typeof v !== 'object') return at.length ? [at] : [];
  const out: string[][] = at.length ? [at] : [];
  for (const [k, x] of Object.entries(v))
    if (!(at.length === 0 && k === 'type')) out.push(...paths(x, [...at, k]));
  return out;
}

function withField(cmd: Command, path: string[], value: unknown | typeof DELETE): unknown {
  const c = structuredClone(cmd) as Record<string, unknown>;
  let o = c;
  for (const k of path.slice(0, -1)) o = o[k] as Record<string, unknown>;
  if (value === DELETE) delete o[path.at(-1)!];
  else o[path.at(-1)!] = value;
  return c;
}
const DELETE = Symbol('delete');

describe('F7: the check of another player’s command', () => {
  it('covers every command type and passes each well-formed one through unchanged', () => {
    expect(Object.keys(SAMPLES).sort()).toEqual([...COMMAND_TYPES].sort());
    for (const type of COMMAND_TYPES) {
      const r = checkCommand(SAMPLES[type]);
      if (PAGE_ONLY.has(type)) expect('problem' in r, type).toBe(true);
      else expect(r, type).toEqual({ cmd: SAMPLES[type] });
    }
  });

  it('never throws, and whatever it lets through never throws or hangs a shared city', () => {
    const sim = Sim.create({ seed: 'fuzz', preset: 'river', cityName: 'Fuzzton' });
    buildTown(sim, { zone: false });
    sim.shared = true;
    let tried = 0;
    let passed = 0;
    for (const type of COMMAND_TYPES) {
      for (const path of paths(SAMPLES[type]))
        for (const value of [...WRONG, DELETE]) {
          const raw = withField(SAMPLES[type], path, value);
          let r: ReturnType<typeof checkCommand> | undefined;
          expect(() => (r = checkCommand(raw)), `${type} ${path.join('.')}`).not.toThrow();
          tried++;
          if (!r || 'problem' in r) continue;
          const cmd = r.cmd;
          passed++;
          const t0 = performance.now();
          expect(() => sim.dispatch(cmd, 2), `${type} ${path.join('.')}=${String(value)}`).not.toThrow();
          expect(performance.now() - t0, `${type} ${path.join('.')}`).toBeLessThan(2000);
        }
      // And whole commands that aren't objects at all.
      for (const raw of [null, 5, 'zone', [], { type }])
        expect(() => checkCommand(raw), `${type} ${JSON.stringify(raw)}`).not.toThrow();
    }
    expect(tried).toBeGreaterThan(1000);
    expect(passed).toBeGreaterThan(50);
  }, 120_000);
});
