/**
 * The armed forces on screen (M34): a military building's section in the inspector (staff, power,
 * its units and training, and Train buttons), and the war room panel (forces, the war economy,
 * readiness and research), opened from the military HQ, the top bar or Shift+M.
 */
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { ATOM } from '../data/atom';
import { CIVIC } from '../data/civic';
import { PERSONALITY, UNIT, UNIT_CLASSES, WAR, type UnitKind } from '../data/war';
import type { MilitaryDetails } from '../sim/protocol';
import type { WarSummary } from '../sim/systems/war';
import { plural } from '../sim/words';
import { formatMoney, formatNumber, useGameUpdates, useOneOrder } from './hooks';
import { Slider } from './Slider';
import { markMore } from './layout';
import { IconWarRoom } from './icons';
import { RegionMap, Reports, SendForce } from './Battle';
import { Diplomacy } from './Diplomacy';
import { domeStatus } from './warView';
import { Research, warHours } from './Research';
import { DOME, TIERS, type TierKey } from '../data/research';
import { Intelligence } from './Intel';
import { Trade } from './Trade';
import { Bomb } from './Atom';
import { bombTabShown } from './atomView';
import type { WarTab } from '../client/atomUi';
import { upkeepHere } from '../client/upkeep';
import { percent } from '../data/percent';

/** A small progress bar. */
function Bar({ value, tone }: { value: number; tone?: 'good' | 'warn' | 'bad' }) {
  return (
    <div class={`war-bar ${tone ?? ''}`}>
      <span style={{ width: `${Math.max(0, Math.min(100, value * 100))}%` }} />
    </div>
  );
}

const toneOf = (v: number) => (v >= 0.75 ? 'good' : v >= 0.4 ? 'warn' : 'bad');

/** What an idle military building doesn't do, before why (`MilitaryDetails.idle`). */
export function idleHead(
  m: Pick<MilitaryDetails, 'defends' | 'radar' | 'staffed' | 'powered' | 'idle'>,
): string {
  const crew = m.idle?.startsWith('Short of staff');
  const none = crew ? m.staffed === 0 : m.powered === 0;
  const what = m.defends
    ? none
      ? 'it won’t fight'
      : 'it can hardly fight'
    : m.radar > 0
      ? 'it sees nothing coming'
      : 'it does no work';
  return `${crew ? (none ? 'Not manned' : 'Hardly manned') : none ? 'No power' : 'Little power'}: ${what}.`;
}

/** How a defence stands: idle (its row greyed), or at a share of its strength (its crew and power). */
export function defenceShare(m: Pick<MilitaryDetails, 'jobs' | 'staffed' | 'powered'>): number {
  return m.jobs > 0 ? Math.min(1, m.staffed / m.jobs) * m.powered : m.powered;
}

/** A military building in the inspector (M34). */
export function MilitarySection({ civicId, m }: { civicId: number; m: MilitaryDetails }) {
  const game = useGameUpdates(300);
  const orders = game.world.ordersAt(civicId);
  const counts = new Map<UnitKind, number>();
  for (const u of m.units) counts.set(u.kind, (counts.get(u.kind) ?? 0) + 1);
  // One order at a time: a double click trains one unit, not two.
  const order = useOneOrder();
  const act = (cmd: Parameters<typeof game.dispatch>[0], done?: string) =>
    void order.send(() =>
      game.dispatch(cmd).then((r) => {
        if (r.ok) {
          game.audio?.play('place');
          if (done) game.toast(done, 'ok', 2500);
        } else game.toast(r.reason, 'bad');
      }),
    );
  return (
    <section class="military" data-testid="military">
      <dl>
        <dt>Staff</dt>
        <dd data-testid="military-staff">
          {formatNumber(m.staffed)} of {formatNumber(m.jobs)}
          {m.ownSide && !m.idle && !m.stalled ? ', all from this side of the water' : ''}
        </dd>
        <dt>Power</dt>
        <dd data-testid="military-power">
          {/* (MW, as the Region panel says: "units" here read as soldiers, beside "Keeps 0 of 12 units".) */}
          {formatNumber(m.power)} MW ({percent(m.powered)} served)
        </dd>
        {m.holds > 0 && (
          <>
            <dt>Keeps</dt>
            <dd data-testid="military-units">
              {m.units.length + m.training.length} of {m.holds} units
            </dd>
          </>
        )}
        {m.shelters > 0 && (
          <>
            <dt>Shelters</dt>
            <dd>{formatNumber(m.shelters)} residents in a raid</dd>
          </>
        )}
        {m.defends && (
          <>
            <dt class={m.idle ? 'war-idle' : ''}>Defends</dt>
            <dd class={m.idle ? 'war-idle' : ''} data-testid="military-defends">
              against {m.defends.against.join(' and ')} forces, {m.defends.range} m round about
              {!m.idle && defenceShare(m) < 0.995 ? `, at ${percent(defenceShare(m))} of its strength` : ''}
            </dd>
          </>
        )}
        {m.radar > 0 && (
          <>
            <dt class={m.idle ? 'war-idle' : ''}>Radar</dt>
            <dd class={m.idle ? 'war-idle' : ''}>sees forces coming {(m.radar / 1000).toFixed(0)} km out</dd>
          </>
        )}
        {(m.safety || m.noise > 0) && (
          <>
            <dt>Neighbours</dt>
            <dd data-testid="military-approval">
              {m.safety ? `Homes within ${m.safety.radius} m feel safer. ` : ''}
              {m.noise > 0 ? `Loud: homes within about ${m.noise} m mind the noise.` : ''}
            </dd>
          </>
        )}
      </dl>
      {m.idle && !m.stalled && (
        <p class="war-warn" data-testid="military-idle">
          {idleHead(m)} {m.idle}.
        </p>
      )}
      {m.stalled && (
        <p class="war-warn" data-testid="military-stalled">
          Training held up: {m.stalled}
        </p>
      )}
      {m.training.length > 0 && (
        <div class="war-training" data-testid="military-training">
          <h3>Training</h3>
          {m.training.map((t, i) => {
            const live = orders.find((o) => o.id === t.id);
            const done = live ? game.world.orderProgress(live) : t.done / t.hours;
            const name = UNIT.get(t.kind)?.name ?? t.kind;
            return (
              <div key={t.id} class="war-row" data-testid={`training-${t.id}`}>
                <span>
                  {name}
                  {i > 0 && <small class="muted"> (waiting)</small>}
                </span>
                <Bar value={done} tone={i === 0 && t.rate === 0 ? 'bad' : 'good'} />
                <button
                  class="btn small"
                  data-testid={`cancel-training-${t.id}`}
                  title="Call it off: the money for the training not yet done comes back"
                  onClick={() => act({ type: 'cancelTraining', order: t.id })}
                >
                  ×
                </button>
              </div>
            );
          })}
        </div>
      )}
      {m.units.length > 0 && (
        <div class="war-units" data-testid="military-unit-list">
          <h3>Units here</h3>
          {[...counts].map(([kind, n]) => {
            // (Units away with a force are kept here still, and can't be stood down till they are home.)
            const last = [...m.units].reverse().find((u) => u.kind === kind && !u.away);
            const away = m.units.filter((u) => u.kind === kind && u.away).length;
            return (
              <div key={kind} class="war-row">
                <span>
                  {n} × {n === 1 ? UNIT.get(kind)?.name : UNIT.get(kind)?.plural}
                  {away > 0 && <small class="muted"> ({away} away)</small>}
                </span>
                <button
                  class="btn small"
                  data-testid={`disband-${kind}`}
                  disabled={!last}
                  title={
                    last
                      ? 'Stand one down: it goes, and so does its upkeep'
                      : 'Away with a force: they stand down once they are home'
                  }
                  onClick={() => last && act({ type: 'disbandUnit', unit: last.id })}
                >
                  Stand one down
                </button>
              </div>
            );
          })}
        </div>
      )}
      {m.trains.length > 0 && !game.readOnly && (
        <div class="war-train" data-testid="military-train">
          <h3>Train</h3>
          {m.trains.map((t) => {
            const u = UNIT.get(t.kind)!;
            const total = t.cost + t.imports;
            return (
              <div key={t.kind} class="module-row">
                <div>
                  <strong>{u.name}</strong>
                  <div class="muted">
                    {warHours(t.hours)} · {formatMoney(upkeepHere(game.world, u.upkeep))}/month upkeep
                    {t.imports > 0 ? ` · ${formatMoney(t.imports)} of materials bought in` : ''}
                    {t.why ? `. ${t.why}.` : ''}
                  </div>
                </div>
                <button
                  class="btn small"
                  disabled={!!t.why || order.busy}
                  title={
                    t.why ??
                    `${u.blurb} Takes ${u.goods} goods, ${u.ore} ore and ${u.oil} oil from the stores.`
                  }
                  data-testid={`train-${t.kind}`}
                  onClick={() =>
                    act({ type: 'trainUnit', base: civicId, kind: t.kind }, `${u.name} in training`)
                  }
                >
                  {formatMoney(total)}
                </button>
              </div>
            );
          })}
        </div>
      )}
      <NewBuildings civicId={civicId} />
      {m.hq && (
        <button class="btn" data-testid="open-war-room" onClick={() => game.openWarRoom()}>
          <IconWarRoom /> Open the war room
        </button>
      )}
    </section>
  );
}

/**
 * M37's buildings in the inspector: a lab's research, a proving ground's trials, the spy agency's
 * agents, a shield generator's reach, and the superweapon buildings (the dome's charge and mode, the
 * tower's target, the gate's recharge). From the war summary; the sim decides every command.
 */
function NewBuildings({ civicId }: { civicId: number }) {
  const game = useGameUpdates(500);
  const [to, setTo] = useState<number | null>(null);
  const order = useOneOrder();
  const w = game.world.stats.war;
  const c = game.world.civics.get(civicId);
  if (!w || !c) return null;
  const mil = CIVIC.get(c.def)?.military;
  const tell = (cmd: Parameters<typeof game.dispatch>[0], done?: string) =>
    game.dispatch(cmd).then((r) => {
      if (r.ok) {
        game.audio?.play('place');
        if (done) game.toast(done, 'ok', 2500);
      } else game.toast(r.reason, 'bad');
    });
  const act = (...a: Parameters<typeof tell>) => void order.send(() => tell(...a));
  const r = w.research;
  if (mil?.lab)
    return (
      <p class="muted" data-testid="lab-research">
        {r?.queue[0]
          ? `Working on ${TIERS.find((t) => t.key === r.queue[0])!.name}: the labs make ${formatNumber(r.rate)} points an hour together.`
          : 'Idle: queue research in the war room’s Research tab.'}
      </p>
    );
  if (c.def === 'provingground') {
    const trial = r?.trials.find((t) => t.ground === civicId);
    const waiting = (r?.prototypes ?? []).filter((k) => !r!.trials.some((t) => t.kind === k));
    return (
      <div class="war-train" data-testid="ground-trials">
        <h3>Trials</h3>
        {trial ? (
          <div class="war-row" data-testid="ground-trial">
            <span>{UNIT.get(trial.kind)?.name}</span>
            <Bar value={trial.done / trial.hours} tone="good" />
            <span class="muted">{warHours(trial.hours - trial.done)} left</span>
            <button
              class="btn small"
              data-testid="ground-trial-stop"
              title="Call it off: the money for what’s not yet run comes back"
              onClick={() => act({ type: 'stopTrial', ground: civicId })}
            >
              ×
            </button>
          </div>
        ) : (
          <p class="muted">{waiting.length ? 'Prototypes waiting for a trial:' : 'No prototypes waiting.'}</p>
        )}
        {!trial &&
          waiting.map((k) => (
            <div key={k} class="module-row">
              <strong>{UNIT.get(k)?.name}</strong>
              <button
                class="btn small"
                data-testid={`ground-trial-${k}`}
                disabled={game.readOnly || order.busy}
                onClick={() =>
                  act({ type: 'startTrial', ground: civicId, kind: k }, `${UNIT.get(k)?.name} on trial`)
                }
              >
                Trial{r?.terms[k] ? ` ${formatMoney(r.terms[k]!.cost)}, ${warHours(r.terms[k]!.hours)}` : ''}
              </button>
            </div>
          ))}
      </div>
    );
  }
  if (mil?.agency && w.intel)
    return (
      <p class="muted" data-testid="agency-agents">
        {w.intel.free} of {w.intel.agents} agents free · counter-intelligence {formatNumber(w.intel.counter)}{' '}
        ‰
      </p>
    );
  if (mil?.shield) {
    let covered = 0;
    for (const b of game.world.buildings.values())
      if (Math.hypot(b.x - c.x, b.z - c.z) <= mil.shield.radius) covered++;
    return (
      <p class="muted" data-testid="shield-reach">
        In a battle, the {formatNumber(covered)} buildings within {mil.shield.radius} m stand{' '}
        {mil.shield.factor}× as strong (when it’s staffed and powered).
      </p>
    );
  }
  const s = w.supers;
  if (c.def === 'domeshield' && s?.dome) {
    const d = s.dome;
    return (
      <div class="war-train" data-testid="dome">
        <h3>Dome</h3>
        <div class="war-row">
          <span data-testid="dome-status">{domeStatus(d)}</span>
          <Bar value={d.charge} tone={d.charge >= 1 ? 'good' : 'warn'} />
        </div>
        <p class="muted">
          Holds about a hundred houses’ worth of hits in one battle, then charges for{' '}
          {warHours(DOME.chargeHours)}. It stops an atom bomb whole, then stays down for{' '}
          {warHours(ATOM.dome.down)} before it charges again.
        </p>
        <div class="segmented" role="radiogroup">
          {(['all', 'super', 'off'] as const).map((mode) => (
            <button
              key={mode}
              class={`btn small ${d.mode === mode ? 'active' : ''}`}
              aria-pressed={d.mode === mode}
              data-testid={`dome-mode-${mode}`}
              disabled={game.readOnly}
              onClick={() => void tell({ type: 'setDome', mode })}
            >
              {mode === 'all' ? 'Every battle' : mode === 'super' ? 'Superweapons only' : 'Keep it down'}
            </button>
          ))}
        </div>
      </div>
    );
  }
  if (c.def === 'blackouttower' && s?.tower) {
    const rivals = game.world.stats.region.neighbours.filter((n) => n.rival || n.player);
    const pick = rivals.find((n) => n.id === to) ?? rivals[0];
    const t = s.tower;
    return (
      <div class="war-train" data-testid="tower">
        <h3>Blackout</h3>
        <p class="muted">
          {t.charging
            ? `Charging at ${game.world.stats.region.neighbours.find((n) => n.id === t.charging!.to)?.name}: dark in ${warHours(t.charging.hours)}.`
            : t.wait > 0
              ? `Recharging: ${warHours(t.wait)}.`
              : 'Ready: its power, radar and maps go out for 12 hours.'}
        </p>
        {pick && (
          <div class="dip-actions">
            <select
              data-testid="blackout-to"
              value={pick.id}
              onChange={(e) => setTo(Number((e.target as HTMLSelectElement).value))}
            >
              {rivals.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name}
                </option>
              ))}
            </select>
            <button
              class="btn danger"
              data-testid="blackout-use"
              disabled={game.readOnly || t.wait > 0 || !!t.charging || order.busy}
              onClick={() =>
                act({ type: 'useBlackout', neighbour: pick.id }, `The tower charges at ${pick.name}`)
              }
            >
              Black out
            </button>
          </div>
        )}
      </div>
    );
  }
  if (c.def === 'expressgate' && s?.gate)
    return (
      <p class="muted" data-testid="gate">
        {s.gate.wait > 0
          ? `Recharging: ${warHours(s.gate.wait)}.`
          : 'Ready: tick “Through the express gate” in the war room’s Send tab, and a land or air force arrives in an hour.'}
      </p>
    );
  return null;
}

const TABS: { id: WarTab; name: string }[] = [
  { id: 'forces', name: 'Forces' },
  { id: 'send', name: 'Send' },
  { id: 'map', name: 'Map' },
  { id: 'research', name: 'Research' },
  { id: 'intel', name: 'Intelligence' },
  { id: 'diplomacy', name: 'Diplomacy' },
  { id: 'trade', name: 'Trade' },
  { id: 'atom', name: 'Bomb' },
  { id: 'economy', name: 'Upkeep' },
  { id: 'readiness', name: 'Readiness' },
  { id: 'reports', name: 'Reports' },
];

/** The war room (M34): the city's forces, what they cost, how ready they are, and research. */
export function WarRoomPanel() {
  const game = useGameUpdates(300);
  const w = game.world.stats.war;
  if (game.panel !== 'war' || !w) return null;
  // The Bomb tab (M40) is there while the bomb is allowed or something of it exists; a room opened on it
  // after the rules turned it off with nothing to show falls back to the forces.
  const bombTab = bombTabShown(w.atom, game.world.stats.region.neighbours, game.atomRegion.atoms.length);
  const tabs = TABS.filter((t) => t.id !== 'atom' || bombTab);
  const tab: WarTab = tabs.some((t) => t.id === game.warTab) ? game.warTab : 'forces';
  const setTab = (t: WarTab) => {
    game.warTab = t;
    game.notify();
  };
  return (
    <aside class="advisors war-room panel" data-testid="war-room" role="dialog" aria-label="War room">
      <header>
        <h2>War room</h2>
        <span class="war-head muted" data-testid="war-summary">
          {formatNumber(w.units)} unit{w.units === 1 ? '' : 's'} · readiness {percent(w.readiness)}
          {(w.economy?.weariness.value ?? 0) >= 0.01 && <> · weary {percent(w.economy!.weariness.value)}</>}
        </span>
        <button class="btn icon" aria-label="Close" onClick={() => game.closePanel('war')}>
          ×
        </button>
      </header>
      <WarTabs tabs={tabs} tab={tab} setTab={setTab} />
      {/* Keyed by tab: each tab opens at its top, not where the last one was scrolled to. */}
      <div key={tab} class="tab-body advisors-list" data-testid={`war-${tab}`}>
        {tab === 'forces' && <Forces w={w} />}
        {tab === 'economy' && <Economy w={w} />}
        {tab === 'readiness' && <Readiness w={w} />}
        {tab === 'reports' && <Reports reports={w.reports} />}
        {tab === 'send' && <SendForce />}
        {tab === 'map' && <RegionMap />}
        {tab === 'diplomacy' && <Diplomacy />}
        {tab === 'research' && <Research />}
        {tab === 'intel' && <Intelligence />}
        {tab === 'trade' && <Trade />}
        {tab === 'atom' && <Bomb />}
      </div>
    </aside>
  );
}

/**
 * The war room's tabs. On a phone they are one row that scrolls, so the open one is brought into view and
 * the row's ends say which way there are more (`markMore`).
 */
function WarTabs(p: { tabs: { id: WarTab; name: string }[]; tab: WarTab; setTab: (t: WarTab) => void }) {
  const nav = useRef<HTMLElement>(null);
  useLayoutEffect(() => (nav.current ? markMore(nav.current) : undefined), []);
  useLayoutEffect(() => {
    const row = nav.current;
    const open = row?.querySelector<HTMLElement>('.tab.active');
    if (!row || !open) return;
    const r = row.getBoundingClientRect();
    const t = open.getBoundingClientRect();
    row.scrollLeft += t.left + t.width / 2 - (r.left + r.width / 2);
  }, [p.tab]);
  return (
    <nav class="tabs" role="tablist" ref={nav}>
      {p.tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={p.tab === t.id}
          class={`tab ${p.tab === t.id ? 'active' : ''}`}
          data-testid={`war-tab-${t.id}`}
          onClick={() => p.setTab(t.id)}
        >
          {t.name}
        </button>
      ))}
    </nav>
  );
}

/** A superweapon's slot in the Forces tab (M37): where it stands, in a few words. */
function superState(
  w: WarSummary,
  world: ReturnType<typeof useGameUpdates>['world'],
  slot: SuperSlot,
): { text: string; tone: 'ready' | 'off' | '' } {
  const r = w.research;
  const done = r?.done.includes(slot.tier) ?? false;
  if (!(r?.supers ?? false) && done) return { text: 'Off by the region’s rules', tone: 'off' };
  if (!done) {
    const q = r?.queue.indexOf(slot.tier) ?? -1;
    return { text: q >= 0 ? `Researching${q > 0 ? ` (queued #${q + 1})` : ''}` : 'Research it', tone: 'off' };
  }
  if (slot.unit) {
    const k = slot.unit;
    const trial = r!.trials.find((t) => t.kind === k);
    if (trial) return { text: `On trial: ${warHours(trial.hours - trial.done)} left`, tone: '' };
    if (!r!.proven.includes(k)) return { text: 'Needs a trial at the proving ground', tone: '' };
    const u = world.forces?.units.find((x) => x.kind === k);
    const o = world.forces?.orders.find((x) => x.kind === k);
    if (o) return { text: `Training: ${percent(world.orderProgress(o))}`, tone: '' };
    if (!u) return { text: `Train it at the ${slot.base}`, tone: '' };
    if (u.away) return { text: 'Away with a force', tone: '' };
    if (u.ready) return { text: `Winding up: ${warHours(u.ready)}`, tone: '' };
    if (u.hp < 0.5) return { text: 'Being mended', tone: '' };
    return { text: 'Ready', tone: 'ready' };
  }
  const s = w.supers;
  const civic = [...world.civics.values()].find((c) => c.def === slot.civic);
  if (!civic) return { text: 'Build it (a project)', tone: '' };
  if (civic.stage !== undefined) return { text: `Building: stage ${civic.stage + 1} of 3`, tone: '' };
  if (slot.civic === 'domeshield') {
    const d = s?.dome;
    if (d?.raised) return { text: 'Raised over a battle', tone: 'ready' };
    if (!d || d.charge < 1) return { text: `Charging: ${percent(d?.charge ?? 0)}`, tone: '' };
    return {
      text: `Charged (${d.mode === 'all' ? 'every battle' : d.mode === 'super' ? 'superweapons only' : 'kept down'})`,
      tone: 'ready',
    };
  }
  const b = slot.civic === 'blackouttower' ? s?.tower : s?.gate;
  if (b && b.wait > 0) return { text: `Charging: ${warHours(b.wait)}`, tone: '' };
  return { text: 'Ready', tone: 'ready' };
}

interface SuperSlot {
  id: string;
  name: string;
  tier: TierKey;
  unit?: UnitKind;
  base?: string;
  civic?: string;
}

const SUPER_SLOTS: readonly SuperSlot[] = [
  { id: 'windupbot', name: 'Giant wind-up robot', tier: 'land4', unit: 'windupbot', base: 'vehicle depot' },
  { id: 'skyfortress', name: 'Sky fortress', tier: 'air4', unit: 'skyfortress', base: 'airfield' },
  { id: 'clockworkwhale', name: 'Clockwork whale', tier: 'sea4', unit: 'clockworkwhale', base: 'naval yard' },
  { id: 'domeshield', name: 'Dome shield', tier: 'defence4', civic: 'domeshield' },
  { id: 'blackouttower', name: 'Blackout tower', tier: 'intel4', civic: 'blackouttower' },
  { id: 'expressgate', name: 'Express gate', tier: 'logistics4', civic: 'expressgate' },
];

/** The superweapons strip (M37): six slots, from research to ready. */
function SupersStrip({ w }: { w: WarSummary }) {
  const game = useGameUpdates(500);
  if (!w.research || !game.world.civics.size) return null;
  return (
    <div class="supers-strip" data-testid="supers-strip">
      {SUPER_SLOTS.map((s) => {
        const st = superState(w, game.world, s);
        return (
          <div key={s.id} class={`supers-slot ${st.tone}`} data-testid={`super-${s.id}`}>
            <strong>{s.name}</strong>
            <span>{st.text}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Units a base keeps: an airfield's more after Swarm control (M37), as the sim's `holdsOf`. */
function holdsAt(w: WarSummary, def: string): number {
  const m = CIVIC.get(def)?.military;
  let n = m?.holds ?? 0;
  if (m?.runway)
    for (const t of TIERS)
      if (t.effects?.airfieldHolds && w.research?.done.includes(t.key)) n = t.effects.airfieldHolds;
  return n;
}

function Forces({ w }: { w: WarSummary }) {
  const game = useGameUpdates(300);
  const forces = game.world.forces;
  const bases = [...game.world.civics.values()].filter((c) => CIVIC.get(c.def)?.military?.trains);
  const rivals = game.world.stats.region.neighbours.filter((n) => n.rival);
  return (
    <>
      <SupersStrip w={w} />
      <p data-testid="war-strength">
        {w.units ? (
          <>
            {formatNumber(w.units)} unit{w.units === 1 ? '' : 's'}, fighting strength{' '}
            {formatNumber(w.strength)}
            {w.training ? `, ${w.training} in training` : ''}.
          </>
        ) : w.training ? (
          `${w.training} in training. `
        ) : (
          // (Not "yet": a city that lost its units in a raid has none either.)
          'No units: train them at a barracks, vehicle depot, airfield or naval yard (click one).'
        )}
      </p>
      <div class="war-groups" data-testid="war-groups">
        {UNIT_CLASSES.map((g) => (
          <div
            key={g.id}
            class={`war-group ${w.byGroup[g.id] ? '' : 'none'}`}
            data-testid={`war-group-${g.id}`}
          >
            <strong>{w.byGroup[g.id]}</strong>
            <span>{g.name}</span>
          </div>
        ))}
      </div>
      {bases.map((c) => {
        const def = CIVIC.get(c.def)!;
        const units = forces?.units.filter((u) => u.base === c.id) ?? [];
        const orders = forces?.orders.filter((o) => o.base === c.id) ?? [];
        return (
          <section key={c.id} class="war-base" data-testid={`war-base-${c.id}`}>
            <h4>
              <button class="link" onClick={() => game.select({ kind: 'civic', id: c.id })}>
                {def.name}
              </button>{' '}
              <small class="muted">
                {units.length + orders.length} of {holdsAt(w, c.def)}
              </small>
            </h4>
            {orders.slice(0, 1).map((o) => (
              <div key={o.id} class="war-row">
                <span>{UNIT.get(o.kind)?.name}</span>
                <Bar value={game.world.orderProgress(o)} tone={o.rate === 0 ? 'bad' : 'good'} />
              </div>
            ))}
            {orders.length > 1 && <p class="muted">{orders.length - 1} more waiting to train</p>}
          </section>
        );
      })}
      {rivals.length > 0 && (
        <section class="war-rivals" data-testid="war-rivals">
          <h4>Neighbours</h4>
          {rivals.map((n) => (
            <p key={n.id} class="war-row">
              <span>
                <strong>{n.name}</strong>{' '}
                <small class="muted">{PERSONALITY[n.rival!.personality].name}</small>
              </span>
              <span>
                forces {Math.round(n.rival!.forces)} · defences {Math.round(n.rival!.defences)}
              </span>
            </p>
          ))}
          <p class="muted">
            Forces and defences in the same terms as your fighting strength. Your neighbours arm month by
            month, each in its own way.
          </p>
        </section>
      )}
    </>
  );
}

function Economy({ w }: { w: WarSummary }) {
  const game = useGameUpdates(300);
  const peak = game.world.stats.unlockAll ? Infinity : game.world.stats.peak;
  const order = useOneOrder();
  const act = (cmd: Parameters<typeof game.dispatch>[0], done: string) =>
    order.send(() =>
      game.dispatch(cmd).then((r) => (r.ok ? game.toast(done, 'ok', 3000) : game.toast(r.reason, 'bad'))),
    );
  return (
    <>
      <dl class="war-dl">
        <dt>Units’ upkeep</dt>
        <dd data-testid="war-upkeep-forces">{formatMoney(w.upkeep.forces)}/month</dd>
        <dt>Military buildings</dt>
        <dd data-testid="war-upkeep-buildings">{formatMoney(w.upkeep.buildings)}/month</dd>
        <dt>Defence funding</dt>
        <dd>
          <Slider
            min={0}
            max={150}
            step={5}
            value={w.funding}
            label="Defence funding"
            testid="war-funding"
            title="Scales the defence budget: readiness and how fast units train"
            onInput={(pct) =>
              void game.dispatch({ type: 'setFunding', dept: 'defence', pct }).then((r) => {
                if (!r.ok) game.toast(r.reason, 'bad');
              })
            }
          />{' '}
          {w.funding}%
        </dd>
      </dl>
      <h4>Stores</h4>
      <p class="muted">
        Units are built from goods, ore and oil. The stores fill a day at a time from your industry, mines and
        wells (paid for: they aren’t sold); an arms factory adds its own and holds more. What a unit needs
        beyond the stores is bought from the region at a higher price.
      </p>
      <div class="war-stores" data-testid="war-stores">
        {(['goods', 'ore', 'oil', 'munitions'] as const).map((k) => (
          <div key={k} class="war-row">
            <span class="war-store-name">{k[0]!.toUpperCase() + k.slice(1)}</span>
            <Bar value={w.capacity[k] ? w.stock[k] / w.capacity[k] : 0} />
            <span class="muted">
              {formatNumber(w.stock[k])}/{formatNumber(w.capacity[k])} · +{formatNumber(w.supply[k])}/day
            </span>
          </div>
        ))}
      </div>
      <h4>War bonds</h4>
      <p class="muted">
        Borrow from your own residents: more than the bank lends, at less interest, but owing them weighs on
        approval ({w.bondMood < 0 ? `now ${Math.round(w.bondMood * 100)} points` : 'none owed now'}).
      </p>
      {w.bonds.map((b) => (
        <div key={b.id} class="war-row" data-testid={`bond-${b.id}`}>
          <span>
            {formatMoney(b.principal)} at {(b.annualRate * 100).toFixed(1)}%
          </span>
          <span class="muted">
            {formatMoney(b.balance)} owed · {formatMoney(b.payment)}/month · {plural(b.monthsLeft, 'month')}
          </span>
          <button
            class="btn small"
            disabled={order.busy}
            data-testid={`repay-bond-${b.id}`}
            onClick={() => act({ type: 'repayBond', id: b.id }, 'War bond repaid')}
          >
            Repay
          </button>
        </div>
      ))}
      <div class="region-share-row">
        {WAR.bonds.map((o) => {
          const locked = peak < o.unlockPopulation;
          return (
            <button
              key={o.amount}
              class="btn"
              disabled={locked || w.bonds.length >= WAR.maxBonds || game.readOnly || order.busy}
              data-testid={`issue-bond-${o.amount}`}
              title={
                locked
                  ? `Needs ${formatNumber(o.unlockPopulation)} residents`
                  : `${(o.annualRate * 100).toFixed(1)}% a year over ${o.months / 12} years`
              }
              onClick={() =>
                act({ type: 'issueBond', amount: o.amount }, `War bonds sold: ${formatMoney(o.amount)}`)
              }
            >
              Sell {formatMoney(o.amount)}
            </button>
          );
        })}
      </div>
      <button class="btn small" onClick={() => game.openPanel('budget')}>
        Open the budget
      </button>
    </>
  );
}

function Readiness({ w }: { w: WarSummary }) {
  const reasons: string[] = [];
  if (w.hq === null)
    reasons.push(`No military HQ: readiness can’t rise above ${percent(WAR.noHqReadiness)}.`);
  if (w.staff.jobs && w.staff.filled < w.staff.jobs)
    reasons.push(
      `${formatNumber(w.staff.jobs - w.staff.filled)} posts unfilled: the forces recruit the workers nearest their bases, and may take a quarter of the city’s workers.`,
    );
  if (w.power.need && w.power.served < w.power.need * 0.999) reasons.push('Short of power at some bases.');
  if (w.funding < 100) reasons.push(`Defence funding at ${w.funding}%.`);
  return (
    <>
      <p>
        Readiness <strong data-testid="war-readiness-value">{percent(w.readiness)}</strong>, heading for{' '}
        {percent(w.target)}.
      </p>
      <Bar value={w.readiness} tone={toneOf(w.readiness)} />
      <p class="muted">
        How ready the forces are to fight: it follows staff, power and defence funding, a day at a time. A
        proving ground’s exercises add to it.
      </p>
      <dl class="war-dl">
        <dt>Posts filled</dt>
        <dd>
          {formatNumber(w.staff.filled)} of {formatNumber(w.staff.jobs)}
        </dd>
        <dt>Power</dt>
        <dd>
          {formatNumber(w.power.served)} of {formatNumber(w.power.need)} MW
        </dd>
        <dt>Military buildings</dt>
        <dd>{w.bases}</dd>
      </dl>
      {reasons.length > 0 && (
        <ul class="war-reasons" data-testid="war-reasons">
          {reasons.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      )}
    </>
  );
}

/** The war room's button in the top bar (M34): once the city has a military HQ. */
export function WarRoomButton() {
  const game = useGameUpdates(500);
  if (game.world.stats.war?.hq == null) return null;
  return (
    <button
      class={`btn icon ${game.panel === 'war' ? 'active' : ''}`}
      data-testid="open-war"
      aria-label="War room"
      title="War room: forces, upkeep, readiness and research (Shift+M)"
      onClick={() => game.openPanel('war')}
    >
      <IconWarRoom />
    </button>
  );
}
