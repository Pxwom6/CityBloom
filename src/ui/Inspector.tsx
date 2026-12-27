import { touchScreen } from '../client/touchWords';
import { HomePeople, TripPerson } from './People';
import { snowFactor } from '../data/climate';
import { ROAD_TYPES, isRail } from '../data/roads';
import { CIVIC, SERVICES } from '../data/civic';
import { PANELS, WAR, piece } from './parts';
import { DIG_PART } from '../render/digShow';
import { HOME_PART } from '../home/parts';
import { HIGH_PART } from '../render/highShow';
import { STROLLS } from '../data/highStreet';
import { PARK_PART } from '../render/parkShow';
import { TRAM, TRANSIT } from '../data/balance';
import { compass } from '../tools/roadTool';
import type { BulldozeTarget, Command } from '../sim/commands';
import { useEffect, useState } from 'preact/hooks';
import { MODULE, modulesFor } from '../data/modules';
import { DENSITY_NAMES, INDUSTRY_TIER_NAMES, WEALTH_NAMES, ZONED_DEFS } from '../data/buildings';
import type { BuildingDetails, CivicDetails } from '../sim/protocol';
import { StadiumSeason, guestWords } from './Festivals';
import { nameInSentence } from './warWords';
import { formatNumber, useAsked, useGame, useGameUpdates, useOneOrder } from './hooks';
import type { Game } from '../game';
import { PLAYER_COLORS } from '../../relay/protocol';
import { badgeWords } from '../client/badgeWords';
import { noDoor } from '../client/entry';
import { garbageVerdict } from '../client/garbageVerdict';
import { modKey } from '../client/platform';
import { tripWords } from '../client/tripWords';
import { upkeepHere } from '../client/upkeep';
import { isOpen, opensAt } from '../client/opensAt';
import { whyEmpty } from '../client/whyEmpty';
import type { Curve } from '../sim/geom';
import { calendarSpan } from '../sim/time';
import { moveFee } from '../sim/world/civic';
import { plural } from '../sim/words';
import { mineOf } from '../client/ownWork';
import { IconBuild, IconBulldozer, IconDoor, IconMove, IconWalk, IconWheel } from './icons';
import { percent } from '../data/percent';
import { FERRY } from '../data/waterLife';
import { BeachInspector, ShoreFigures } from './WaterLife';
import type { TransitMode } from '../sim/systems/transit';

const MilitarySection = piece(WAR, (w) => w.MilitarySection);
const LookChooser = piece(PANELS, (p) => p.LookChooser);
const ParkCard = piece(PARK_PART, (p) => p.ParkCard);
const ZooSection = piece(PANELS, (p) => p.ZooSection);
const DigCard = piece(DIG_PART, (p) => p.DigCard);
const HomeSection = piece(HOME_PART, (p) => p.HomeSection);
const HighSection = piece(HIGH_PART, (p) => p.HighSection);

/** Does a ferry pier (City Life) face a road that can't reach the highway, by its boats or any other way? */
function pierCutOff(game: Game, id: number): boolean {
  const road = game.world.roadBy(id);
  return road !== null && game.world.roadIslands().of.has(road);
}

/** A road only a ferry joins to the highway (City Life): how it stands with the boats, in a line. */
function BoatsTo({ seg }: { seg: number }) {
  const game = useGameUpdates(1000);
  const boats = game.world.boatsTo(seg);
  if (!boats) return null;
  const storm = game.world.stats.weather.kind === 'storm';
  const [text, bad] = storm
    ? ['The boats are staying in port until the storm has passed.', true]
    : !boats.sails
      ? ['No boat is running now, so nobody can cross.', true]
      : !boats.people
        ? ['The boats are full: no more homes come here until there is room.', true]
        : !boats.vans
          ? ['The boats have no room for more vans: no more shops or works open here.', true]
          : ['People and vans come and go by ferry. Lorries, power, water and fire engines don’t.', false];
  return (
    <div class={bad ? 'warn' : 'muted by-ferry'} data-testid="road-by-ferry">
      {text}
    </div>
  );
}

type Crossing = NonNullable<NonNullable<CivicDetails['transit']>['crossing']>;
/** Is every seat taken by those with no other way over, or the van deck full (as the sim has it: `boatState`)? */
const ferryFull = (c: Crossing) => c.people >= c.room.people * FERRY.full;
const vansFull = (c: Crossing) => c.vans >= c.room.vans * FERRY.full;

/** What a ferry means to the place across the water that has nothing else, under its pier's name. */
function CrossingNote({ c }: { c: Crossing }) {
  const full = ferryFull(c);
  const vans = vansFull(c);
  return (
    <div class={full || vans ? 'warn' : 'muted by-ferry'} data-testid="ferry-only">
      {full
        ? 'Every seat is taken, so no more homes come over the water. Another pier on either shore means more boats; shops and work over there, fewer trips; a bridge, no limit at all.'
        : vans
          ? 'The van deck is full, so no more shops or works open over the water. Build another pier on either shore, or a bridge.'
          : 'This ferry is the only way over: homes and shops grow across the water while it has room.'}
    </div>
  );
}

/** A line's words by what runs on it: the inspector's rows. */
const LINE_WORDS: Record<TransitMode, { stops: string; fleet: string; trip: string }> = {
  bus: { stops: 'Stops served', fleet: 'Buses', trip: 'Round trip' },
  tram: { stops: 'Stops served', fleet: 'Trams', trip: 'Round trip' },
  train: { stops: 'Stations on the line', fleet: 'Trains', trip: 'There and back' },
  ferry: { stops: 'Piers on the line', fleet: 'Boats', trip: 'There and back' },
};

const ZONE_NAMES = ['', 'Residential', 'Commercial', 'Industrial'];
const EDU_NAMES = ['Little schooling', 'Primary school', 'High school', 'University'];
const STATE_NAMES = ['Under construction', 'Occupied', 'Abandoned', 'Rubble'];

function Mood({ value }: { value: number }) {
  const tone = value >= 0.65 ? 'good' : value >= 0.4 ? 'ok' : 'bad';
  return (
    <div class="mood">
      <div class="mood-track">
        <div class={`mood-fill ${tone}`} style={{ width: `${Math.round(value * 100)}%` }} />
      </div>
      <span>{Math.round(value * 100)}%</span>
    </div>
  );
}

/**
 * Demolish the inspected building. Bulldozing can't be undone, so the first click asks: the
 * confirmation names the building and what the city gets back.
 */
function BulldozeButton(props: {
  name: string;
  refund: number;
  onConfirm: () => void;
  /** Civic buildings can be moved instead (M14). */
  onMove?: () => void;
  moveFee?: number;
}) {
  const [asking, setAsking] = useState(false);
  const refund = props.refund > 0 ? `refund $${props.refund.toLocaleString('en-US')}` : 'no refund';
  if (!asking)
    return (
      <footer>
        {props.onMove && (
          <button
            class="btn"
            data-testid="move-civic"
            onClick={props.onMove}
            title={`Pick it up and put it down beside another road, keeping its add-ons ($${(props.moveFee ?? 0).toLocaleString('en-US')} plus any levelling)`}
          >
            <IconMove />
            <span>Move (${(props.moveFee ?? 0).toLocaleString('en-US')})</span>
          </button>
        )}
        <button class="btn danger" data-testid="bulldoze" onClick={() => setAsking(true)}>
          <IconBulldozer />
          <span>Bulldoze ({refund})</span>
        </button>
      </footer>
    );
  return (
    <footer class="confirm" data-testid="bulldoze-confirm" role="alertdialog" aria-label="Confirm bulldozing">
      <p>
        Bulldoze the {nameInSentence(props.name)}?{' '}
        {props.refund > 0 ? `The city gets $${props.refund.toLocaleString('en-US')} back. ` : ''}
        {touchScreen() ? 'Undo' : `Undo (${modKey('Z')})`} brings it back.
      </p>
      <div class="actions">
        <button
          class="btn"
          data-testid="bulldoze-cancel"
          onClick={() => setAsking(false)}
          autoFocus={!touchScreen()}
        >
          Keep it
        </button>
        <button class="btn danger" data-testid="bulldoze-yes" onClick={props.onConfirm}>
          <IconBulldozer />
          <span>Bulldoze</span>
        </button>
      </div>
    </footer>
  );
}

/** Bulldoze what the card is about. The card goes at once, and a refusal says why. */
export function clearAway(game: Game, target: BulldozeTarget): void {
  game.select(null);
  void game.order({ type: 'bulldoze', target }).then((r) => {
    if (r.ok) game.audio?.play('bulldoze');
  });
}

/** Details of the selected building: who lives or works there, its mood and why. */
export function Inspector() {
  const game = useGameUpdates(200);
  const shown = game.selected && `${game.selected.kind}:${game.selected.id}`;
  // Once the sheet is up, and the finger off the map, a phone's view moves what was tapped out from under it.
  useEffect(() => {
    if (!shown) return;
    // (The next one opens at its top: the card is the same, and kept how far down the last had been read.)
    const card = document.querySelector('#ui aside.inspector');
    if (card) card.scrollTop = 0;
    let frame = 0;
    const look = () => {
      frame = requestAnimationFrame(() => game.clearOfSheet() || look());
    };
    look();
    return () => cancelAnimationFrame(frame);
  }, [shown]);
  if (game.selected?.kind === 'dig') return <DigCard />;
  if (game.selected?.kind === 'civic' && game.world.civics.get(game.selected.id)?.def === 'dig')
    return <DigCard id={game.selected.id} />;
  if (game.selected?.kind === 'civic') return <CivicInspector id={game.selected.id} />;
  if (game.selected?.kind === 'car') return <CarInspector id={game.selected.id} />;
  if (game.selected?.kind === 'walker') return <CarInspector id={game.selected.id} walker />;
  if (game.selected?.kind === 'road') return <RoadInspector id={game.selected.id} />;
  if (game.selected?.kind === 'stop') return <StopInspector id={game.selected.id} />;
  if (game.selected?.kind === 'beach') return <BeachInspector />;
  if (game.selected?.kind === 'park') return <ParkCard id={game.selected.id} />;
  return game.selected && <BuildingInspector id={game.selected.id} />;
}

/** A bus or tram stop (M20): the line that calls there, how often, and how many use it. */
function StopInspector({ id }: { id: number }) {
  const game = useGameUpdates(400);
  const w = game.world;
  const stop = w.stops.get(id);
  const close = (
    <button class="btn icon" aria-label="Close" onClick={() => game.select(null)}>
      ×
    </button>
  );
  if (!stop)
    return (
      <aside class="inspector panel" data-testid="inspector">
        <header>
          <div>
            <h2>Stop removed</h2>
          </div>
          {close}
        </header>
      </aside>
    );
  const tram = !!stop.tram;
  const mode = tram ? 'tram' : 'bus';
  const line = w.lines.find((l) => l.mode === mode && l.stops.includes(id));
  const depot = line ? w.civics.get(line.depot) : undefined;
  const vehicles = tram ? 'trams' : 'buses';
  const closed = w.disasters.damaged.includes(stop.seg) || w.disasters.flooded.includes(stop.seg);
  return (
    <aside class="inspector panel" data-testid="inspector">
      <header>
        <div>
          <h2>{tram ? 'Tram stop' : 'Bus stop'}</h2>
          <div class="sub address">{game.names.street(stop.seg)}</div>
          <div class="sub">
            {tram
              ? `People walk up to ${Math.round(TRANSIT.walkRadius * TRAM.walkFactor)} m to catch a tram here.`
              : `People walk up to ${TRANSIT.walkRadius} m to catch a bus here.`}
          </div>
        </div>
        {close}
      </header>
      {!line && (
        <div class="warn" data-testid="stop-unserved">
          {closed
            ? `No ${vehicles} call here until its street is mended and dry.`
            : tram
              ? 'No trams call here: it needs a tram depot on connected track, with a way back along it, and at least one more tram stop.'
              : 'No buses call here: it needs a bus depot whose buses can reach it and get back again, and at least one more stop.'}
        </div>
      )}
      {line && (
        <dl data-testid="stop-line">
          <dt>Line</dt>
          <dd>
            {line.stops.length} stops from the {tram ? 'tram' : 'bus'} depot
            {depot ? ` at ${game.names.address(depot.x, depot.z)}` : ''}
          </dd>
          <dt>{tram ? 'Trams' : 'Buses'}</dt>
          <dd>
            {line.buses} · every {Math.max(1, Math.round(line.headway / 60))} min
          </dd>
          <dt>Here</dt>
          <dd data-testid="stop-use">
            {(w.stopUse.get(id) ?? 0).toLocaleString('en-US')} getting on or off a day
          </dd>
          <dt>On the line</dt>
          <dd class={line.load < 0.95 ? 'neg' : ''}>
            {line.riders.toLocaleString('en-US')} trips/day{line.load < 0.95 ? ` (${vehicles} full)` : ''}
          </dd>
        </dl>
      )}
      <BulldozeButton
        name={tram ? 'tram stop' : 'bus stop'}
        refund={Math.round(TRANSIT.stopCost * 0.25)}
        key={id}
        onConfirm={() => clearAway(game, { kind: 'stop', id })}
      />
    </aside>
  );
}

/**
 * A railway (M20): the trains along it, the line's riders, and its level crossings.
 */
function RailInspector({ id }: { id: number }) {
  const game = useGameUpdates(400);
  const w = game.world;
  const seg = w.netState.segments.get(id)!;
  const rt = ROAD_TYPES[seg.type];
  const curve = w.net.curve(id);
  const lines = w.lines.filter((l) => l.mode === 'train' && l.legs.some((x) => x.seg === id));
  // The most frequent line along it sets how often a train comes by each way.
  const every = lines.length ? Math.min(...lines.map((l) => l.headway)) : 0;
  const riders = lines.reduce((n, l) => n + l.riders, 0);
  const freight = w.freight.filter((f) => f.legs.some((x) => x.seg === id));
  const freightTrains = freight.reduce((n, f) => n + Math.max(1, Math.round(f.trucks / 40)), 0);
  const crossings = [seg.a, seg.b].filter((n) => w.junctionKind(n) === 'crossing').length;
  const regional = seg.type === 'mainline';
  return (
    <aside class="inspector panel" data-testid="inspector">
      <header>
        <div>
          <h2>{regional ? 'Regional railway' : game.names.street(id)}</h2>
          <div class="sub">
            {regional
              ? 'The link to the regional railway. Lay track from here to bring trains into town.'
              : `${rt.name} · two tracks`}
          </div>
        </div>
        <button class="btn icon" aria-label="Close" onClick={() => game.select(null)}>
          ×
        </button>
      </header>
      <dl data-testid="rail-traffic">
        <dt>Passenger trains</dt>
        <dd>
          {lines.length
            ? `Every ${Math.max(1, Math.round(every / 60))} min each way`
            : 'None: stations on connected track start a line'}
        </dd>
        {lines.length > 0 && (
          <>
            <dt>Riders</dt>
            <dd>{riders.toLocaleString('en-US')} trips/day on the line</dd>
          </>
        )}
        <dt>Freight trains</dt>
        <dd>
          {freight.length
            ? `about ${freightTrains * 2} a day (in and out)`
            : 'None: a rail freight terminal on track linked to the regional railway loads them'}
        </dd>
        <dt>Length</dt>
        <dd>
          {Math.round(curve.length)} m · up to {rt.speed} km/h
        </dd>
        {crossings > 0 && (
          <>
            <dt>Level crossings</dt>
            <dd>{crossings} at its ends: cars wait a little as trains pass</dd>
          </>
        )}
      </dl>
    </aside>
  );
}

/** Freight trains for so many truckloads a day (about forty a train, M20). */
function trainsText(trucks: number): string {
  const n = Math.max(1, Math.round(trucks / 40));
  return `about ${n} train${n === 1 ? '' : 's'}`;
}

/** The planes or ships a port has in a day, on its card: none while nobody comes, or nothing is loaded. */
export function portCalls(port: { kind: string; visitors: number; loads: number }): string {
  if (port.kind === 'airport')
    return port.visitors > 0
      ? `${Math.max(1, Math.round(port.visitors / 90))} a day · loud along the runway (noise map)`
      : 'None';
  return port.loads > 0 ? ` · ${plural(Math.max(1, Math.round(port.loads / 120)), 'ship')} a day` : '';
}

/** How full a road or junction is at the rush hour, in words. */
function loadText(vc: number): string {
  const pct = `${Math.round(vc * 100)}% of capacity`;
  if (vc < 0.6) return `Flowing freely (${pct})`;
  if (vc < 0.9) return `Busy (${pct})`;
  if (vc < 1.2) return `Congested (${pct})`;
  return `Jammed (${pct})`;
}

/**
 * A road (M19): its traffic, which way it runs (switchable), and the junctions at its ends, where a
 * roundabout can go in or come out.
 */
/** The spot of a road nearest the middle of the view. */
function nearView(game: Game, curve: Curve): { x: number; z: number } {
  const { x, z } = game.renderer.controller.goal;
  const at = curve.project({ x, z });
  return { x: at.x, z: at.z };
}

function RoadInspector({ id }: { id: number }) {
  const game = useGameUpdates(400);
  // Track and roundabouts: the button becomes its opposite in the same place, so one order at a time.
  const order = useOneOrder();
  const w = game.world;
  const seg = w.netState.segments.get(id);
  if (!seg)
    return (
      <aside class="inspector panel" data-testid="inspector">
        <header>
          <div>
            <h2>Road removed</h2>
          </div>
          <button class="btn icon" aria-label="Close" onClick={() => game.select(null)}>
            ×
          </button>
        </header>
      </aside>
    );
  const rt = ROAD_TYPES[seg.type];
  const curve = w.net.curve(id);
  const a = w.net.node(seg.a);
  const b = w.net.node(seg.b);
  const heading = (d: number) => compass((b.x - a.x) * d, (b.z - a.z) * d);
  const act = (cmd: Command, done: string) =>
    game.act(cmd).then((r) => {
      if (r.ok) {
        game.audio?.play('place');
        game.toast(done, 'ok', 2000);
      } else game.toast(r.reason, 'bad');
    });
  const ways: [0 | 1 | -1, string][] = rt.oneWay
    ? [
        [1, `One-way ${heading(1)}`],
        [-1, `One-way ${heading(-1)}`],
      ]
    : [
        [0, 'Two-way'],
        [1, `One-way ${heading(1)}`],
        [-1, `One-way ${heading(-1)}`],
      ];
  const ends = [seg.a, seg.b].map((n) => {
    const node = w.netState.nodes.get(n)!;
    const kind = w.junctionKind(n);
    return { n, node, kind, arms: w.net.segmentsAt(n).length, vc: w.junctionVC(n, 1) };
  });
  if (isRail(seg.type)) return <RailInspector id={id} />;
  // Trams along it (M20).
  const tramLine = w.lines.find((l) => l.mode === 'tram' && l.legs.some((x) => x.seg === id));
  // Cut off from the highway (P1), with however many other roads share its fate.
  const islands = w.roadIslands();
  const island = rt.access ? islands.of.get(id) : undefined;
  const others = island !== undefined ? islands.list[island]!.segs.length - 1 : 0;
  // The High Street: its own card, or whether this one could be it.
  const high =
    !!seg.high || (!w.stats.highStreet && STROLLS.has(seg.type) && game.high.open && !game.readOnly);
  const closed = w.closedToCars().has(id);
  return (
    <aside class="inspector panel" data-testid="inspector">
      <header>
        <div>
          <h2>{game.names.street(id)}</h2>
          <div class="sub">
            {seg.high ? 'High Street' : rt.name}
            {closed ? ' · no cars' : ''}
            {seg.oneway && !closed ? ` · one-way ${heading(seg.oneway)}` : ''}
          </div>
          <BuiltBy id={id} />
        </div>
        <button class="btn icon" aria-label="Close" onClick={() => game.select(null)}>
          ×
        </button>
      </header>
      {island !== undefined && (
        <div class="warn" data-testid="road-island">
          Not connected to the highway
          {others ? ` (nor ${others === 1 ? 'the road' : `the ${others} roads`} joined to it)` : ''}: nothing
          grows here, and nobody can drive to or from town. Join one of its ends to a road that is, or, over
          the water, build a ferry pier here and another by such a road.
        </div>
      )}
      <BoatsTo seg={id} />
      {high && <HighSection seg={id} />}
      {rt.access && !isRail(seg.type) && game.canGoDown && (
        <footer class="step-inside">
          <button
            class="btn way-btn"
            data-testid="walk-here"
            onClick={() => void game.goDown(nearView(game, curve))}
          >
            <IconWalk /> Walk here
          </button>
        </footer>
      )}
      <dl data-testid="road-traffic">
        {!closed && (
          <>
            <dt>Traffic</dt>
            <dd>{Math.round(w.traffic.get(id) ?? 0).toLocaleString('en-US')} cars a day</dd>
            <dt>Rush hour</dt>
            <dd class={w.segVC(id, 1) >= 1 ? 'neg' : ''}>{loadText(w.segVC(id, 1))}</dd>
            <dt>Carries</dt>
            <dd>{Math.round(w.segCapacity(id)).toLocaleString('en-US')} cars an hour</dd>
          </>
        )}
        <dt>Length</dt>
        <dd>
          {Math.round(curve.length)} m{closed ? '' : ` · ${rt.speed} km/h`}
        </dd>
        {(seg.snow ?? 0) >= 0.05 && (
          <>
            <dt>Snow</dt>
            <dd class="neg" data-testid="road-snow">
              {percent(seg.snow!)} · traffic {snowFactor(seg.snow).toFixed(1)}× slower
              <div class="muted">
                {[...w.civics.values()].some((c) => c.def === 'works')
                  ? 'Ploughs clear roads within about 3 km of a public works depot, busiest first.'
                  : 'No public works depot: it lies until it melts.'}
              </div>
            </dd>
          </>
        )}
      </dl>
      {rt.buildable && seg.high !== 2 && (
        <section class="road-way" data-testid="road-oneway">
          <h3>Direction</h3>
          <div class="seg-buttons" role="group" aria-label="Direction">
            {ways.map(([dir, label]) => (
              <button
                key={dir}
                class={`btn small ${(seg.oneway ?? 0) === dir ? 'active' : ''}`}
                aria-pressed={(seg.oneway ?? 0) === dir}
                data-testid={`oneway-${dir}`}
                onClick={() =>
                  (seg.oneway ?? 0) !== dir &&
                  void act(
                    { type: 'setOneWay', seg: id, dir },
                    dir ? `Now ${label.toLowerCase()}` : 'Now two-way',
                  )
                }
              >
                {label}
              </button>
            ))}
          </div>
          <p class="muted">
            {rt.oneWay
              ? 'Ramps always run one way.'
              : 'One-way roads carry a quarter more; trips that need the other way go round. Free to change.'}
          </p>
        </section>
      )}
      {rt.access && (
        <section class="road-ends" data-testid="road-junctions">
          <h3>Junctions</h3>
          {ends.map((e, i) => (
            <div key={e.n} class="module-row">
              <div>
                <strong>
                  {i === 0 ? 'Start' : 'End'} (
                  {compass(e.node.x - (a.x + b.x) / 2, e.node.z - (a.z + b.z) / 2)}):{' '}
                  {e.kind === 'roundabout'
                    ? 'roundabout'
                    : e.kind === 'crossing'
                      ? 'level crossing'
                      : e.kind === 'plain'
                        ? `junction of ${e.arms} roads`
                        : e.arms === 1
                          ? 'dead end'
                          : 'bend'}
                </strong>
                {e.kind !== 'none' && <div class={`muted ${e.vc >= 1 ? 'neg' : ''}`}>{loadText(e.vc)}</div>}
              </div>
              {e.kind === 'roundabout' ? (
                <button
                  class="btn small"
                  data-testid="remove-roundabout"
                  disabled={order.busy}
                  onClick={() =>
                    order.send(() => act({ type: 'removeRoundabout', node: e.n }, 'Roundabout removed'))
                  }
                >
                  Remove
                </button>
              ) : e.arms >= 2 && e.kind !== 'crossing' ? (
                <button
                  class="btn small"
                  data-testid="add-roundabout"
                  title="A roundabout passes far more traffic than a plain junction"
                  disabled={order.busy}
                  onClick={() => order.send(() => act({ type: 'roundabout', node: e.n }, 'Roundabout built'))}
                >
                  Roundabout
                </button>
              ) : null}
            </div>
          ))}
        </section>
      )}
      {rt.tram && !seg.high && (
        <section class="road-tram" data-testid="road-tram">
          <h3>Tram track</h3>
          <div class="module-row">
            <div>
              <strong>{seg.tram ? 'Tram track laid' : 'No tram track'}</strong>
              <div class="muted">
                {tramLine
                  ? `Trams every ${Math.max(1, Math.round(tramLine.headway / 60))} min · ${tramLine.riders.toLocaleString('en-US')} trips/day on the line`
                  : seg.tram
                    ? 'No trams run here yet: a tram depot and tram stops on the track start a line.'
                    : `$${Math.round(curve.length * TRAM.trackCost).toLocaleString('en-US')} to lay along this road`}
              </div>
            </div>
            <button
              class="btn small"
              data-testid={seg.tram ? 'tram-remove' : 'tram-lay'}
              disabled={order.busy}
              onClick={() =>
                order.send(() =>
                  act(
                    { type: 'setTram', seg: id, on: !seg.tram },
                    seg.tram ? 'Tram track taken up' : 'Tram track laid',
                  ),
                )
              }
            >
              {seg.tram ? 'Take up' : 'Lay track'}
            </button>
          </div>
        </section>
      )}
      {!rt.access && seg.type !== 'highway' && (
        <p class="muted">
          {seg.type === 'motorway'
            ? 'No zoning or junctions: roads cross over or under it, and ramps join it.'
            : 'Joins the city highway to the roads beside it.'}
        </p>
      )}
    </aside>
  );
}

function Supply({ label, v }: { label: string; v: number }) {
  return (
    <>
      <dt>{label}</dt>
      <dd class={v < 0.999 ? 'neg' : ''}>
        {v >= 0.999 ? 'Yes' : v <= 0 ? 'None' : `${Math.round(v * 100)}%`}
      </dd>
    </>
  );
}

const VEHICLE_NAMES: Record<string, string> = {
  fire: 'Fire engines',
  police: 'Patrol cars',
  health: 'Ambulances',
};

const SERVICE_ROWS = [
  ['fire', 'Fire'],
  ['police', 'Police'],
  ['health', 'Health care'],
  ['education', 'Education'],
  ['park', 'Parks'],
] as const;

function Coverage({ label, v }: { label: string; v: number }) {
  const tone = v >= 0.65 ? 'good' : v >= 0.3 ? 'ok' : 'bad';
  return (
    <li class="cov">
      <span>{label}</span>
      <div class="mood-track">
        <div class={`mood-fill ${tone}`} style={{ width: `${Math.round(v * 100)}%` }} />
      </div>
      <span>{Math.round(v * 100)}%</span>
    </li>
  );
}

/** What would help most: the biggest negative mood factors, as suggestions. */
const NEEDS: [RegExp, string][] = [
  [/no power|power shortage/i, 'Power: build or expand a power plant within reach'],
  [/no water|water shortage/i, 'Water: add a pump connected by road'],
  [/sewage/i, 'Sewage: build an outflow or treatment plant'],
  [/polluted tap water/i, 'Clean water: move pumps away from pollution'],
  [/garbage/i, 'Garbage collection: a landfill with free trucks nearby'],
  [/no fire station/i, 'A fire station within reach'],
  [/no police/i, 'A police station within reach'],
  [/no health care/i, 'A clinic or hospital within reach'],
  [/primary school/i, 'A primary school with free places within reach'],
  [/high school/i, 'A high school with free places within reach'],
  [/university/i, 'A university with free places within reach'],
  [/crime/i, 'Police patrols to bring crime down'],
  [/without jobs/i, 'Jobs: zone commercial or industry'],
  [/long commute/i, 'Jobs closer to home, or faster roads'],
  [/few shops/i, 'Shops nearby: zone commercial'],
  [/too few customers/i, 'More homes nearby to shop here'],
  [/not enough workers/i, 'More homes within commuting distance'],
  [/taxes are high/i, 'Lower taxes'],
  [/highway/i, 'A road link to the highway'],
  [/neighbourhood/i, 'Parks and services to raise land value'],
  [/polluted air/i, 'Cleaner air: move heavy industry and plants downwind, plant parks'],
  [/sick residents/i, 'A clinic or hospital with free beds nearby'],
];

function needsOf(factors: BuildingDetails['factors']): string[] {
  const out: string[] = [];
  for (const f of [...factors].sort((a, b) => a.value - b.value)) {
    if (f.value > -0.02) break;
    const hit = NEEDS.find(([re]) => re.test(f.label));
    if (hit && !out.includes(hit[1])) out.push(hit[1]);
    if (out.length >= 3) break;
  }
  return out;
}

/** A clicked car or walker: where it's going and why (a real trip from the sim's assignment). */
function CarInspector({ id, walker = false }: { id: number; walker?: boolean }) {
  const game = useGameUpdates(300);
  const car = walker ? game.renderer.pedestrians.walker(id) : game.renderer.traffic.car(id);
  const name = (bid: number) => {
    if (!bid) return 'Regional highway';
    const b = game.world.buildings.get(bid);
    if (b) return ZONED_DEFS.get(b.def)?.name ?? 'Building';
    // Rail freight (M20): trucks to and from a terminal.
    const c = game.world.civics.get(bid);
    if (c) return CIVIC.get(c.def)?.name ?? 'City building';
    return 'A building, since gone';
  };
  if (!car)
    return (
      <aside class="inspector panel" data-testid="inspector">
        <header>
          <div>
            <h2>Arrived</h2>
            <div class="sub">{walker ? 'They reached their' : 'This vehicle reached its'} destination.</div>
          </div>
          <button class="btn icon" aria-label="Close" onClick={() => game.select(null)}>
            ×
          </button>
        </header>
        <TripPerson kind={walker ? 'walker' : 'car'} id={id} />
      </aside>
    );
  const end = walker ? undefined : game.world.civics.get(car.trip.to)?.def;
  const forward = 'homeward' in car ? !car.homeward : car.legs[0] === car.trip.legs[0];
  const [title, what] =
    car.trip.purpose === 'event'
      ? guestWords(game, car.trip, walker, !forward)
      : tripWords(car.trip.purpose, {
          walker,
          back: !forward,
          // (Goods cross on the ferry in vans, City Life.)
          by:
            !walker && car.trip.ferry
              ? 'van'
              : end === 'seaport'
                ? 'sea'
                : end === 'railfreight'
                  ? 'rail'
                  : null,
        });
  // (Over the water by ferry, City Life: this is the drive or the walk at one end of it.)
  const pier = car.trip.ferry && (forward === (car.trip.ferry === 'to') ? 'to' : 'off');
  const afloat = pier === 'to' ? ', and catching the ferry' : pier === 'off' ? ', off the ferry' : '';
  const [from, to] = forward ? [car.trip.from, car.trip.to] : [car.trip.to, car.trip.from];
  const leg = car.legs[car.leg];
  const seg = leg ? game.world.netState.segments.get(leg.seg) : undefined;
  const vc = leg ? game.world.segVC(leg.seg, 1) : 0;
  const length = car.legs.reduce((s, l) => s + Math.abs(l.s1 - l.s0), 0);
  return (
    <aside class="inspector panel" data-testid="inspector">
      <header>
        <div>
          <h2>{title}</h2>
          <div class="sub">
            {what}
            {afloat}
          </div>
        </div>
        <button class="btn icon" aria-label="Close" onClick={() => game.select(null)}>
          ×
        </button>
      </header>
      <TripPerson kind={walker ? 'walker' : 'car'} id={id} trip={car.trip} back={!forward} who={car.who} />
      <dl data-testid="car-trip">
        <dt>From</dt>
        <dd>{name(from)}</dd>
        <dt>To</dt>
        <dd>{name(to)}</dd>
        <dt>Route</dt>
        <dd>{(length / 1000).toFixed(1)} km</dd>
        <dt>On</dt>
        <dd>{seg ? game.names.street(seg.id) : '—'}</dd>
        {walker ? (
          <>
            <dt>On foot</dt>
            <dd>About {Math.max(1, Math.round(length / 1.4 / 60))} min</dd>
          </>
        ) : (
          <>
            <dt>Traffic here</dt>
            <dd class={vc > 1 ? 'neg' : ''}>
              {vc > 1 ? 'Jammed at rush hour' : vc > 0.7 ? 'Busy' : 'Flowing'}
            </dd>
          </>
        )}
      </dl>
      {!walker && game.canGoDown && (
        <footer class="step-inside">
          <button
            class="btn way-btn"
            data-testid="drive-car"
            onClick={() => void game.goDown({ x: car.x, z: car.z, car: id })}
          >
            <IconWheel /> Drive
          </button>
        </footer>
      )}
    </aside>
  );
}

/** In a shared city: who built it (M31). */
function BuiltBy({ id }: { id: number }) {
  const game = useGame();
  const by = useAsked<number | null>(game, game.net ? { type: 'builtBy', id } : null, null);
  const p = by ? game.net?.session.players.find((x) => x.id === by) : null;
  if (!p) return null;
  return (
    <div class="sub built-by" data-testid="built-by">
      <span class="player-dot" style={{ background: PLAYER_COLORS[p.color] }} /> Built by {p.name}
    </div>
  );
}

/** A building wearing a player's own model (M46) goes by the model's name, when it's drawn. */
function ownName(game: Game, id: number): string | null {
  const c = game.world.civics.get(id);
  return c?.look && game.customModel(c.look, c.def) ? (game.buildings.get(c.look)?.name ?? null) : null;
}

/** Open a building of the city's in the builder: a copy of the player's own, to change as they like. */
function MakeItMine({ what }: { what: { building: number } | { civic: number } }) {
  const game = useGame();
  const it = mineOf(game, what);
  if (!it) return null;
  return (
    <div class="inspector-mine">
      <button
        class="btn"
        data-testid="inspector-mine"
        title={
          'work' in it ? 'Change it in the builder' : 'Open a copy in the builder, to change as you like'
        }
        onClick={() => game.openBuilder(it)}
      >
        <IconBuild />
        <span>{'work' in it ? 'Change it' : 'Make it mine'}</span>
      </button>
    </div>
  );
}

/** Inside: every building has a door, and somebody behind it. (A zoo's enclosures have none.) */
function GoInside({ what }: { what: { building: number } | { civic: number } }) {
  const game = useGame();
  if (!game.walks || noDoor(game, what)) return null;
  return (
    <div class="inspector-mine inspector-inside">
      <button
        class="btn way-btn door"
        data-testid="inspector-inside"
        title="Go in and have a look round"
        onClick={() => game.goInside({ door: what })}
      >
        <IconDoor />
        <span>Go inside</span>
      </button>
    </div>
  );
}

function CivicInspector({ id }: { id: number }) {
  const game = useGameUpdates(200);
  const d = useAsked<CivicDetails | null>(game, { type: 'civic', id }, 700, {
    failed: () => game.noAnswer('selected'),
  });
  if (!d) return null;
  const house = game.world.civics.get(d.id);
  const mayors = !!house?.home;
  const UNIT: Record<string, string> = { power: 'Power', water: 'Water', sewage: 'Sewage handled' };
  return (
    <aside class="inspector panel" data-testid="inspector">
      <header>
        <div>
          <h2 data-testid="inspector-name">{ownName(game, d.id) ?? d.name}</h2>
          {ownName(game, d.id) && <div class="sub">{d.name}</div>}
          <div class="sub address">
            {(() => {
              const c = game.world.civics.get(d.id);
              return c ? game.names.address(c.x, c.z) : '';
            })()}
          </div>
          <div class="sub">{d.blurb}</div>
          <BuiltBy id={d.id} />
        </div>
        <button class="btn icon" aria-label="Close" onClick={() => game.select(null)}>
          ×
        </button>
      </header>
      <GoInside what={{ civic: d.id }} />
      {house?.home && <HomeSection c={house} />}
      {!d.access && !(d.zoo && d.zoo.part !== 'gate') && (
        <div class="warn">
          {d.transit?.mode === 'train'
            ? 'Not facing a railway: no trains can call.'
            : "Not facing a road: it can't reach anyone."}
        </div>
      )}
      {(() => {
        const c = game.world.civics.get(d.id);
        if (c?.flooded)
          return (
            <div class="warn" data-testid="inspector-damage">
              Under flood water: out of action until it drains.
            </div>
          );
        if (c && c.damage > 0)
          return (
            <div class="warn" data-testid="inspector-damage">
              {d.produces.some((p) => p.utility === 'power')
                ? 'Hit in a raid: it gives half its power while it’s repaired'
                : 'Damaged: out of action while it’s repaired'}{' '}
              ({calendarSpan(c.damage)} left).
            </div>
          );
        return null;
      })()}
      {d.project && <ProjectProgress p={d.project} />}
      {d.def === 'stadium' && <StadiumSeason />}
      {d.transit?.why && (
        <div class="warn" data-testid="transit-why">
          {d.transit.why}
        </div>
      )}
      {d.transit?.mode === 'ferry' && !d.transit.why && pierCutOff(game, d.id) && (
        <div class="warn" data-testid="pier-cut-off">
          None of the piers its boats call at has a road to the highway, so nothing grows here and there is
          nobody to carry. Build one that has.
        </div>
      )}
      {d.transit?.crossing && <CrossingNote c={d.transit.crossing} />}
      {d.railFreight && !d.railFreight.linked && (
        <div class="warn" data-testid="freight-unlinked">
          Its railway isn't linked to the regional railway: lay track from the rail link at the map's west
          edge.
        </div>
      )}
      {d.polluted && (
        <div class="warn">
          The ground here is polluted, so this pump's water is too. Move it away from outflows, landfills and
          heavy industry.
        </div>
      )}
      <dl>
        {d.produces.map((p) => (
          <>
            <dt key={p.utility}>{UNIT[p.utility] ?? p.utility}</dt>
            <dd>{p.output.toLocaleString('en-US')} units</dd>
          </>
        ))}
        {d.garbage && (
          <>
            <dt>Trucks out</dt>
            <dd data-testid="garbage-trucks">
              {d.garbage.out} of {d.garbage.trucks}
            </dd>
            <dt>Collected</dt>
            <dd
              data-testid="garbage-collected"
              class={
                d.garbage.collectedAllLastDay < d.garbage.producedPerDay * 0.95 && d.garbage.piles > 0
                  ? 'neg'
                  : ''
              }
            >
              {d.garbage.collectedLastDay.toLocaleString('en-US')} a day
              {d.garbage.collectedAllLastDay > d.garbage.collectedLastDay &&
                ` (${d.garbage.collectedAllLastDay.toLocaleString('en-US')} all sites)`}
            </dd>
            <dt>City makes</dt>
            <dd data-testid="garbage-produced">{d.garbage.producedPerDay.toLocaleString('en-US')} a day</dd>
            <dt>On the streets</dt>
            <dd data-testid="garbage-backlog" class={d.garbage.piles > 0 ? 'neg' : ''}>
              {d.garbage.backlog.toLocaleString('en-US')}
              {d.garbage.piles > 0 ? `, piles at ${d.garbage.piles}` : ''}
            </dd>
            <dt>Rounds</dt>
            <dd data-testid="garbage-rounds">
              {d.garbage.roundHours
                ? `${d.garbage.roundHours} h, ${d.garbage.stopsPerRound} ${d.garbage.stopsPerRound === 1 ? 'stop' : 'stops'}, ${d.garbage.loadPerRound} of ${d.garbage.truckCapacity} a load`
                : '—'}
            </dd>
            {d.garbage.storage > 0 && (
              <>
                <dt>Landfill used</dt>
                <dd class={Math.round((d.garbage.stored / d.garbage.storage) * 100) >= 100 ? 'neg' : ''}>
                  {Math.round((d.garbage.stored / d.garbage.storage) * 100)}%
                </dd>
              </>
            )}
            {d.garbage.process > 0 && (
              <>
                <dt>Processed today</dt>
                <dd>
                  {d.garbage.processedToday} / {d.garbage.process}
                </dd>
              </>
            )}
          </>
        )}
      </dl>
      {d.garbage && <GarbageTrucks civicId={d.id} g={d.garbage} />}
      {d.plough && (
        <dl data-testid="plough-details">
          <dt>Ploughs out</dt>
          <dd>
            {d.plough.out} of {d.plough.ploughs}
          </dd>
          <dt>Reach</dt>
          <dd>about {(d.plough.reach / 1000).toFixed(0)} km of road</dd>
          <dt>Cleared</dt>
          <dd>
            {(d.plough.today / 1000).toFixed(1)} km today, {(d.plough.yesterday / 1000).toFixed(1)} km
            yesterday
          </dd>
        </dl>
      )}
      <dl>
        {d.service && (
          <>
            {d.service.vehicles > 0 && (
              <>
                <dt>{VEHICLE_NAMES[d.service.kind] ?? 'Vehicles'} out</dt>
                <dd data-testid="civic-vehicles">
                  {d.service.out} / {d.service.vehicles}
                </dd>
              </>
            )}
            {d.service.seats > 0 && (
              <>
                <dt>{d.service.kind === 'health' ? 'Beds filled' : 'Seats filled'}</dt>
                <dd
                  class={(d.service.used ?? 0) >= d.service.seats ? 'neg' : ''}
                  title={d.service.used === null ? 'Counted once time runs' : undefined}
                  data-testid="civic-used"
                >
                  {d.service.used?.toLocaleString('en-US') ?? '—'} / {d.service.seats.toLocaleString('en-US')}
                </dd>
              </>
            )}
            <dt>Buildings covered</dt>
            <dd data-testid="civic-reach">{d.service.reach.toLocaleString('en-US')}</dd>
          </>
        )}
        {d.transit && (
          <>
            <dt>{LINE_WORDS[d.transit.mode].stops}</dt>
            <dd data-testid="depot-stops">{d.transit.stops}</dd>
            <dt>{LINE_WORDS[d.transit.mode].fleet}</dt>
            <dd data-testid="depot-vehicles">
              {d.transit.buses}
              {d.transit.headwayMinutes ? ` · every ${d.transit.headwayMinutes} min` : ''}
            </dd>
            <dt>{LINE_WORDS[d.transit.mode].trip}</dt>
            <dd>{d.transit.loopMinutes ? `${d.transit.loopMinutes} min` : '—'}</dd>
            <dt>Riders</dt>
            <dd
              data-testid="depot-riders"
              class={(d.transit.crossing ? ferryFull(d.transit.crossing) : d.transit.full) ? 'neg' : ''}
            >
              {d.transit.riders.toLocaleString('en-US')} trips/day
              {d.transit.crossing
                ? `, room for ${formatNumber(d.transit.crossing.room.people)}`
                : d.transit.full
                  ? ` (${LINE_WORDS[d.transit.mode].fleet.toLowerCase()} full)`
                  : ''}
            </dd>
            {d.transit.capacity > 0 && (
              <>
                <dt>Carries</dt>
                <dd>{d.transit.capacity.toLocaleString('en-US')} passengers an hour</dd>
              </>
            )}
            {d.transit.crossing && (
              <>
                <dt>Vans</dt>
                <dd data-testid="ferry-vans" class={vansFull(d.transit.crossing) ? 'neg' : ''}>
                  {formatNumber(d.transit.crossing.vans)} a day, room for{' '}
                  {formatNumber(d.transit.crossing.room.vans)}
                </dd>
              </>
            )}
            {(d.transit.mode === 'train' || d.transit.mode === 'ferry') && (
              <>
                <dt>Here</dt>
                <dd data-testid="station-use">
                  {d.transit.here.toLocaleString('en-US')} getting on or off a day
                </dd>
              </>
            )}
          </>
        )}
        {d.leisure && <ShoreFigures l={d.leisure} />}
        {d.railLink && (
          <>
            <dt>Track</dt>
            <dd data-testid="raillink-joined">
              {d.railLink.joined
                ? 'Joined to the city’s railways'
                : 'Nothing joined yet: lay railway from its end (the road tool’s Railway type)'}
            </dd>
            <dt>Freight trains</dt>
            <dd>
              {d.railLink.freight > 0
                ? `${d.railLink.freight.toLocaleString('en-US')} truckloads/day · ${trainsText(d.railLink.freight)}`
                : 'None yet: a rail freight terminal on joined track loads them'}
            </dd>
            <dt>By train</dt>
            <dd data-testid="raillink-riders">
              {d.railLink.riders > 0
                ? `${d.railLink.riders.toLocaleString('en-US')} commuters and shoppers from the neighbours a day`
                : 'No one yet: stations on joined track bring the neighbours’ commuters'}
            </dd>
          </>
        )}
        {d.railFreight && (
          <>
            <dt>Onto trains</dt>
            <dd data-testid="freight-trucks">
              {d.railFreight.trucks.toLocaleString('en-US')} truckloads/day
              {d.railFreight.trucks > 0 ? ` · ${trainsText(d.railFreight.trucks)}` : ''}
            </dd>
          </>
        )}
        {d.port && (
          <>
            <dt>{d.port.kind === 'airport' ? 'Flying in' : 'By sea'}</dt>
            <dd data-testid="port-visitors">{formatNumber(d.port.visitors)} visitors a day</dd>
            {d.port.kind === 'seaport' && (
              <>
                <dt>Onto ships</dt>
                <dd data-testid="port-loads">
                  {formatNumber(d.port.loads)} truckloads/day off the highway
                  {portCalls(d.port)}
                </dd>
              </>
            )}
            {d.port.kind === 'airport' && (
              <>
                <dt>Flights</dt>
                <dd>{portCalls(d.port)}</dd>
              </>
            )}
          </>
        )}
        {d.special?.kind === 'resource' && (
          <>
            <dt>Output</dt>
            <dd data-testid="civic-output">{d.special.perDay} units/day</dd>
            <dt>Deposit left</dt>
            <dd>{d.special.left}%</dd>
          </>
        )}
        {d.special?.kind === 'tourism' && (
          <>
            {d.special.draw > 0 && (
              <>
                <dt>Draws</dt>
                <dd>{d.special.draw.toLocaleString('en-US')} visitors/day</dd>
              </>
            )}
            {d.special.rooms > 0 && (
              <>
                <dt>Rooms</dt>
                <dd>{d.special.rooms.toLocaleString('en-US')}</dd>
              </>
            )}
            <dt>City visitors</dt>
            <dd>{game.world.stats.visitors.toLocaleString('en-US')}/day</dd>
          </>
        )}
        {!mayors && (
          <>
            <dt>Upkeep</dt>
            <dd>
              ${d.upkeep.toLocaleString('en-US')}/month ({d.funding}% funding)
            </dd>
          </>
        )}
      </dl>
      {d.military && <MilitarySection civicId={d.id} m={d.military} />}
      {d.zoo && <ZooSection civicId={d.id} z={d.zoo} refund={d.refund} />}
      <LookChooser civicId={d.id} def={d.def} />
      {!mayors && <MakeItMine what={{ civic: d.id }} />}
      <ModuleList civicId={d.id} def={d.def} />
      {/* The regional rail link stays put: it belongs to the regional railway (Phase 2 review). */}
      {!d.railLink && (
        <BulldozeButton
          key={d.id}
          name={d.name}
          refund={d.refund}
          moveFee={moveFee(d.def, game.world.land)}
          onMove={() => game.tools.startMove(d.id, d.def)}
          onConfirm={() => clearAway(game, { kind: 'civic', id: d.id })}
        />
      )}
    </aside>
  );
}

/** Extra trucks for a garbage facility, bought one at a time up to a limit. */
function GarbageTrucks({ civicId, g }: { civicId: number; g: NonNullable<CivicDetails['garbage']> }) {
  const game = useGameUpdates(300);
  const m = MODULE.get('garbageTruck')!;
  // A purchase shows at once (P18): the count comes from the client's mirror, which a command's own
  // frame updates before its reply, not from the details polled every 700 ms (and held back far
  // longer when timers are throttled); the button waits while one is on its way.
  const [busy, setBusy] = useState(false);
  const bought = game.world.civics.get(civicId)?.modules.filter((x) => x === m.id).length ?? g.extraTrucks;
  const full = bought >= g.maxExtraTrucks;
  return (
    <section class="trucks" data-testid="garbage-verdict">
      <p class="muted">{garbageVerdict({ ...g, extraTrucks: bought })}</p>
      <div class="module-row">
        <div>
          <strong>Extra trucks</strong>
          <div class="muted" data-testid="garbage-extra">
            {bought} of {g.maxExtraTrucks} bought. Each carries {g.truckCapacity} and costs +$
            {upkeepHere(game.world, m.upkeep).toLocaleString('en-US')}/month.
          </div>
        </div>
        <button
          class="btn small"
          data-testid="buy-truck"
          disabled={full || busy}
          onClick={() => {
            setBusy(true);
            void game
              .dispatch({ type: 'addModule', civic: civicId, module: m.id })
              .then((r) => {
                if (r.ok) game.audio?.play('place');
                else game.toast(r.reason, 'bad');
              })
              .finally(() => setBusy(false));
          }}
        >
          {full ? 'All bought' : `Buy a truck $${m.cost.toLocaleString('en-US')}`}
        </button>
      </div>
    </section>
  );
}

/** Add-on modules for a service building: what's installed and what can be added. */
function ModuleList({ civicId, def }: { civicId: number; def: string }) {
  const game = useGameUpdates(300);
  // Extra garbage trucks are bought in the garbage section, next to the figures that call for them.
  const list = modulesFor(def).filter((m) => !m.trucks);
  if (!list.length) return null;
  const installed = game.world.civics.get(civicId)?.modules ?? [];
  return (
    <section class="modules" data-testid="modules">
      <h3>Modules</h3>
      {list.map((m) => {
        const has = installed.includes(m.id);
        const locked = !isOpen(game.world, m.unlockPopulation);
        return (
          <div key={m.id} class="module-row">
            <div>
              <strong>{m.name}</strong>
              <div class="muted">
                {m.blurb} +${upkeepHere(game.world, m.upkeep).toLocaleString('en-US')}/month.
                {locked
                  ? ` Unlocks at ${opensAt(game.world, m.unlockPopulation).toLocaleString('en-US')} residents.`
                  : ''}
              </div>
            </div>
            {has ? (
              <span class="module-done">Added</span>
            ) : (
              <button
                class="btn small"
                disabled={locked}
                data-testid={`add-module-${m.id}`}
                onClick={() =>
                  void game.dispatch({ type: 'addModule', civic: civicId, module: m.id }).then((r) => {
                    if (r.ok) game.audio?.play('place');
                    else game.toast(r.reason, 'bad');
                  })
                }
              >
                Add ${m.cost.toLocaleString('en-US')}
              </button>
            )}
          </div>
        );
      })}
    </section>
  );
}

/** The mood factors, each with what it adds or takes. */
function Factors({ list }: { list: BuildingDetails['factors'] }) {
  return (
    <ul class="factors" data-testid="inspector-factors">
      {list.map((f) => (
        <li key={f.label} class={f.value > 0.004 ? 'pos' : f.value < -0.004 ? 'neg' : 'neutral'}>
          <span>{f.label}</span>
          <span>
            {f.value > 0 ? '+' : ''}
            {Math.round(f.value * 100)}%
          </span>
        </li>
      ))}
    </ul>
  );
}

/** What would help most, from what is wrong. */
function Needs({ list }: { list: BuildingDetails['factors'] }) {
  const needs = needsOf(list);
  if (!needs.length) return null;
  return (
    <div class="needs" data-testid="inspector-needs">
      <h4>Would help</h4>
      <ul>
        {needs.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Why an abandoned building stands empty (the notice, the tip and the advisor all send the player here to
 * see why, and it said nothing), what would bring people back, and what becomes of it if nobody comes.
 */
function EmptyBuilding({ d }: { d: BuildingDetails }) {
  const game = useGame();
  const e = whyEmpty(d, game.world.stats.utilities);
  return (
    <section data-testid="inspector-why-empty">
      <h3>Why it stands empty</h3>
      {e.better ? (
        <p>{e.better}</p>
      ) : (
        <>
          <Factors list={e.why} />
          <Needs list={e.open} />
          <p class="sub">{e.ruin}</p>
        </>
      )}
    </section>
  );
}

function BuildingInspector({ id }: { id: number }) {
  const game = useGameUpdates(200);
  const d = useAsked<BuildingDetails | null>(game, { type: 'building', id }, 600, {
    failed: () => game.noAnswer('selected'),
  });
  if (!d) return null;
  const kind =
    d.zone === 3
      ? `${DENSITY_NAMES[d.density]} industry · ${INDUSTRY_TIER_NAMES[d.wealth]}`
      : `${DENSITY_NAMES[d.density]} ${ZONE_NAMES[d.zone]!.toLowerCase()} · ${WEALTH_NAMES[d.wealth]}`;
  const people = d.isResidential ? 'Residents' : 'Workers';
  // What the badge over it means, first thing: it stood below the fold, among what lifts and lowers the mood.
  const flags = game.world.buildings.get(d.id)?.flags ?? 0;
  const badge = badgeWords(flags);
  return (
    <aside class="inspector panel" data-testid="inspector">
      <header>
        <div>
          <h2>{d.name}</h2>
          <div class="sub">
            {kind} · Level {d.level}
          </div>
          <div class="sub address" data-testid="inspector-address">
            {(() => {
              const b = game.world.buildings.get(d.id);
              return b ? game.names.address(b.x, b.z) : '';
            })()}
          </div>
        </div>
        <button class="btn icon" aria-label="Close" onClick={() => game.select(null)}>
          ×
        </button>
      </header>
      <div class={`status s${d.state}`}>
        {STATE_NAMES[d.state]}
        {d.state === 0 ? ` · ${Math.round(d.progress * 100)}%` : ''}
      </div>
      {badge && (
        <div class="warn" data-testid="inspector-badge">
          {badge}
        </div>
      )}
      {d.state === 1 && <GoInside what={{ building: d.id }} />}
      {!d.connected && (
        <div class="warn" data-testid="inspector-cut-off">
          {d.byBoat
            ? 'Its lorries can’t go by ferry: heavy industry needs a bridge, or a seaport on this shore.'
            : 'No road link to the highway: nobody can reach this building.'}
        </div>
      )}
      {d.fire > 0 && (
        <div class="warn fire" data-testid="inspector-fire">
          On fire ({Math.round(d.fire * 100)}%).{' '}
          {d.engine
            ? 'Fire engines are on their way.'
            : d.noCrews
              ? 'The fire budget is too low to crew an engine.'
              : d.coverage.fire > 0
                ? 'No fire engine is free to come yet.'
                : 'No fire station can reach it quickly.'}
        </div>
      )}
      {d.state === 3 && (
        <div class="warn">
          In ruins. The rubble is cleared within about {calendarSpan(SERVICES.rubbleClearHours)}.
        </div>
      )}
      {(game.world.buildings.get(d.id)?.flags ?? 0) & 1024 ? (
        <div class="warn" data-testid="inspector-flooded">
          Flooded.{' '}
          {d.zone === 1 ? 'The residents are sitting it out upstairs.' : 'Closed until the water drains.'}
        </div>
      ) : null}
      {d.isResidential && <HomePeople id={d.id} />}
      <dl>
        <dt>{people}</dt>
        <dd data-testid="inspector-pop">
          {formatNumber(d.pop)} / {formatNumber(d.cap)}
        </dd>
        {d.isResidential && (
          <>
            <dt>Employed</dt>
            <dd>
              {formatNumber(d.employed)}
              {d.toRegion > 0 && (
                <span class="muted" data-testid="inspector-out-of-town">
                  {' '}
                  ({formatNumber(d.toRegion)} in a neighbouring town)
                </span>
              )}
            </dd>
            <dt>Commute</dt>
            <dd>{d.employed > 0 ? `${Math.max(1, Math.round(d.commute / 60))} min` : '—'}</dd>
            <dt>Shopping nearby</dt>
            <dd>{Math.round(d.shop * 100)}%</dd>
          </>
        )}
        {!d.isResidential && d.fromRegion > 0 && (
          <>
            <dt>From out of town</dt>
            <dd data-testid="inspector-from-region">
              {formatNumber(d.fromRegion)} of the workers commute in from the neighbours
            </dd>
          </>
        )}
        {d.zone === 2 && (
          <>
            <dt>Customers</dt>
            <dd>{Math.round(d.shop * 100)}% of capacity</dd>
          </>
        )}
        {d.state === 1 && d.isResidential && (
          <>
            <dt>Health</dt>
            <dd class={d.sick > 0 && d.treated < 0.5 ? 'neg' : ''} data-testid="inspector-health">
              {/* (Fewer than one, by the sim's count, and its badge is out all the same.) */}
              {d.sick === 0
                ? flags & 256
                  ? 'Somebody is ill'
                  : 'Everyone is well'
                : `${d.sick} sick · ${Math.round(d.treated * 100)}% in care`}
            </dd>
            <dt>Education level</dt>
            <dd>{EDU_NAMES[Math.min(3, Math.floor(d.edu + 0.25))]}</dd>
          </>
        )}
        {d.state === 1 && d.zone !== 3 && (
          <>
            <dt>Air</dt>
            <dd class={d.air > 0.2 ? 'neg' : ''}>
              {d.air < 0.05 ? 'Clean' : d.air < 0.2 ? 'Hazy' : 'Smoggy'}
            </dd>
          </>
        )}
        {d.state === 1 && (
          <>
            <Supply label="Power" v={d.power} />
            <Supply label="Water" v={d.water} />
            <Supply label="Sewage" v={d.sewage} />
            <dt>Garbage waiting</dt>
            <dd class={d.garbage >= 20 ? 'neg' : ''}>{plural(d.garbage, 'unit')}</dd>
          </>
        )}
      </dl>
      {d.closed && (
        <div class="warn">Closed: no power or water for too long. It reopens once both are back.</div>
      )}
      {d.state === 2 && <EmptyBuilding d={d} />}
      {d.state !== 2 && d.factors.length > 0 && (
        <section>
          <h3>Mood</h3>
          <Mood value={d.happiness} />
          <Factors list={d.factors} />
          <Needs list={d.factors} />
          {d.leaving !== null && (
            <div class="warn">
              Unhappy: {d.isResidential ? 'residents will move out' : 'the business will close'} in about{' '}
              {calendarSpan(d.leaving)} if nothing changes.
            </div>
          )}
        </section>
      )}
      {d.state === 1 && (
        <section>
          <h3>Services</h3>
          <ul class="coverage" data-testid="inspector-coverage">
            {SERVICE_ROWS.filter(([k]) => d.isResidential || (k !== 'education' && k !== 'health')).map(
              ([k, label]) => (
                <Coverage key={k} label={label} v={d.coverage[k]} />
              ),
            )}
          </ul>
          <div class="sub">Crime nearby: {d.crime < 0.05 ? 'low' : d.crime < 0.3 ? 'some' : 'high'}</div>
        </section>
      )}
      <MakeItMine what={{ building: d.id }} />
      <BulldozeButton
        key={d.id}
        name={d.name}
        refund={0}
        onConfirm={() => clearAway(game, { kind: 'building', id: d.id })}
      />
    </aside>
  );
}

/** A big project's stages, how far along it is, what it's waiting for, and its perk (M17). */
function ProjectProgress({ p }: { p: NonNullable<CivicDetails['project']> }) {
  const open = p.stage >= p.stages.length;
  const cur = p.stages[Math.min(p.stage, p.stages.length - 1)]!;
  const next = p.stages[p.stage + 1];
  return (
    <section class="project-progress" data-testid="project-progress">
      <ol class="project-stages">
        {p.stages.map((st, k) => (
          <li key={k} class={k < p.stage ? 'done' : k === p.stage ? 'now' : ''}>
            <span>{st.name}</span>
            <small>
              {st.months} mo · ${st.cost.toLocaleString('en-US')}
            </small>
          </li>
        ))}
      </ol>
      {open ? (
        <p class="project-status ok" data-testid="project-status">
          Open{p.nextEvent ? ` · ${p.nextEvent}` : ''}
        </p>
      ) : p.waiting && next ? (
        <p class="project-status warn" data-testid="project-status">
          Waiting for ${next.cost.toLocaleString('en-US')} to start the {next.name.toLowerCase()}. The site
          carries on as soon as the treasury can pay.
        </p>
      ) : (
        <>
          <div class="milestone-bar" aria-label="Progress on this stage">
            <span style={{ width: `${Math.round((p.months / cur.months) * 100)}%` }} />
          </div>
          <p class="project-status" data-testid="project-status">
            {cur.name}: {p.months} of {cur.months} months · opens in about {p.monthsLeft} month
            {p.monthsLeft === 1 ? '' : 's'}
          </p>
        </>
      )}
      <p class="project-perk">
        <strong>{open ? 'Perk' : 'When it opens'}:</strong> {p.perk}
      </p>
    </section>
  );
}
