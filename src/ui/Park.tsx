import { useEffect, useState } from 'preact/hooks';
import {
  COASTER_FIRST,
  coasterName,
  COASTER_LAST,
  COASTER_LOOK_IDS,
  FUNFAIR,
  PARK,
  PARK_INFO,
  PARK_NAMES,
  READY_COASTERS,
  type CoasterLookId,
  type ParkKind,
} from '../data/park';
import { offer, type Own } from '../client/parkSketch';
import { rideName, roundOf } from '../seat/ridable';
import { SEAT } from '../client/seatPart';
import { touchScreen } from '../client/touchWords';
import type { Game } from '../game';
import { comers, funOf, gladToPay } from '../sim/park/crowd';
import { STAND_IN } from '../sim/ahead';
import { coasterOf, gateOf, infoOf, nameOf, rectOf, frameOf, type ParkThing } from '../sim/park/plan';
import { TRICKS, type Mood, type Trick } from '../sim/park/ring';
import { thrillWord } from '../sim/park/track';
import type { ParkReport } from '../sim/systems/themePark';
import { nameOfWish, priceOfWish, type ParkHands, type ParkTab, type Wish } from '../tools/parkHands';
import { POOR, gateNo, tooDear } from '../tools/parkRisk';
import { useAsked, useGame, useGameUpdates, useOneOrder } from './hooks';
import { IconEraser } from './icons';
import { bringIn } from './layout';
import { ParkFace, PriceFace, type ParkFaceId } from './parkFaces';
import { Slider } from './Slider';

/**
 * The theme park's pieces of the interface (docs/plans/theme-park.md): the row its things are chosen from, with the three
 * buttons for what is in hand, and the cards of the park itself and of each thing in it.
 */

const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;

const TABS: readonly { id: ParkTab; word: string; face: ParkFaceId }[] = [
  { id: 'coasters', word: 'Coasters', face: 'coaster:noodle' },
  { id: 'rides', word: 'Rides', face: 'carousel' },
  { id: 'stalls', word: 'Stalls', face: 'icecream' },
  { id: 'path', word: 'Paths', face: 'path' },
  { id: 'field', word: 'Field', face: 'field' },
];

/** What a tab has to pick from; the travelling fair's present (`hands.free`) before anything. */
function wishes(tab: ParkTab, hands: ParkHands): { wish: Wish; face: ParkFaceId; cost: number }[] {
  if (tab === 'coasters')
    return READY_COASTERS.map((r) => ({
      wish: { kind: 'coaster', ready: r.id },
      face: `coaster:${r.id}` as const,
      cost: priceOfWish({ kind: 'coaster', ready: r.id }),
    }));
  return (
    PARK_INFO.filter((i) => (tab === 'rides' ? i.what === 'ride' : i.what !== 'ride'))
      // (Those the player can get on first: a phone shows five of the eight, and "ride in it yourself" is what they heard.)
      .sort((a, b) => first(b.id, hands) - first(a.id, hands))
      .map((i) => ({ wish: { kind: i.id }, face: i.id, cost: hands.free({ kind: i.id }) ? 0 : i.cost }))
  );
}
const first = (kind: ParkKind, hands: ParkHands): number =>
  hands.free({ kind }) ? 2 : Number(canRide(kind));
/** One of the rides the player can sit in, and not only watch. */
const canRide = (kind: ParkThing['kind']): boolean => kind !== 'coaster' && roundOf({ kind }) !== null;

/** The row: the park's card, five tabs and what the open one has; or, with something in hand, what to do with it. */
export function ParkOptions() {
  const game = useGameUpdates(120);
  const hands = game.tools.park.hands;
  // On a phone held upright the first ride lies past the end of the row: the fair's present is brought into sight.
  const present = !!hands?.free({ kind: FUNFAIR.ride }) && hands.tab === 'rides' && !hands.hand;
  useEffect(() => {
    const card = present && document.querySelector<HTMLElement>(`[data-testid=park-${FUNFAIR.ride}]`);
    const row = card && card.closest<HTMLElement>('.subbar');
    if (row) bringIn(row, card);
  }, [present]);
  if (!hands) return null;
  if (!game.world.park) return <GateRow hands={hands} />;
  if (hands.sketch) return <SketchRow hands={hands} />;
  if (hands.hand?.own) return <OwnRow hands={hands} own={hands.hand.own} />;
  if (hands.hand) return <HandRow hands={hands} game={game} />;
  const { tab } = hands;
  const gate = gateOf(game.world.park)!;
  const n = game.world.stats.park;
  const have = new Map<string, number>();
  for (const t of game.world.park.things.values()) {
    const k = t.kind === 'coaster' ? `coaster:${t.look}` : t.kind;
    have.set(k, (have.get(k) ?? 0) + 1);
  }
  // The newest there is of what can be ridden: what was just built is what one wants to try.
  const newest = [...game.world.park.things.values()]
    .filter((t) => (tab === 'rides' ? canRide(t.kind) : t.kind === 'coaster') && t.id < STAND_IN)
    .reduce<ParkThing | null>((a, t) => (a && a.id > t.id ? a : t), null);
  return (
    <div class="subbar panel park-row" data-testid="park-options">
      <button
        class="park-card park-me"
        data-testid="park-me"
        aria-label={`${PARK_NAMES[gate.name ?? 0]}: price and guests`}
        onClick={() => game.select({ kind: 'park', id: gate.id })}
      >
        <ParkFace of="ticket" />
        <span>{gate.open === false ? 'Shut' : `${(n?.guests ?? 0).toLocaleString('en-US')} a day`}</span>
      </button>
      <span class="sep" />
      {TABS.map((t) => (
        <button
          key={t.id}
          class={`park-card park-tab ${t.id === tab ? 'on' : ''}`}
          data-testid={`park-tab-${t.id}`}
          aria-pressed={t.id === tab}
          onClick={() => hands.setTab(t.id)}
        >
          <ParkFace of={t.face} />
          <span>{t.word}</span>
        </button>
      ))}
      <span class="sep" />
      {tab === 'path' || tab === 'field' ? (
        <>
          <button
            class={`park-card ${hands.on ? 'on' : ''}`}
            data-testid="park-lay"
            aria-pressed={hands.on}
            onClick={() => hands.setOn(true)}
          >
            <ParkFace of={tab === 'path' ? 'path' : 'field'} />
            <span>{tab === 'path' ? 'Lay' : 'Bigger'}</span>
          </button>
          <button
            class={`park-card ${hands.on ? '' : 'on'}`}
            data-testid="park-take"
            aria-pressed={!hands.on}
            onClick={() => hands.setOn(false)}
          >
            <ParkFace of="rubber" />
            <span>{tab === 'path' ? 'Take up' : 'Smaller'}</span>
          </button>
          <span class="subbar-note" data-testid="park-note">
            {tab === 'path'
              ? hands.on
                ? `Draw with a finger · ${money(PARK.path)} a square`
                : 'Draw over a path'
              : hands.on
                ? `Paint out from the fence · ${money(PARK.square)} a square`
                : 'Paint over the field'}
          </span>
        </>
      ) : (
        [
          (tab === 'coasters' || tab === 'rides') && newest && game.walks && (
            <button
              key="ride"
              class="park-card park-ride-now"
              data-testid="park-ride-now"
              aria-label={`Ride ${rideName(newest, true)}`}
              onPointerEnter={() => void SEAT.load()}
              onClick={() => void game.rideCoaster(newest.id)}
            >
              <ParkFace
                of={
                  newest.kind === 'coaster'
                    ? `coaster:${newest.look ?? 'noodle'}`
                    : (newest.kind as ParkFaceId)
                }
              />
              <span>Ride it!</span>
            </button>
          ),
          tab === 'coasters' && (
            <button
              key="draw"
              class="park-card park-wide park-draw"
              data-testid="park-draw"
              onClick={() => hands.draw()}
            >
              <ParkFace of="draw" />
              <span>Draw your own</span>
            </button>
          ),
          ...wishes(tab, hands).map(({ wish, face, cost }) => (
            <button
              key={face}
              class={`park-card ${wish.kind === 'coaster' ? 'park-wide' : ''}`}
              data-testid={`park-${wish.kind === 'coaster' ? wish.ready : wish.kind}`}
              aria-label={nameOfWish(wish)}
              title={`${nameOfWish(wish)} · ${cost ? money(cost) : 'free'}${wish.kind === 'coaster' ? '' : `. ${infoOf({ kind: wish.kind })!.blurb}`}`} // prettier-ignore
              onClick={() => void hands.pick(wish)}
            >
              <ParkFace of={face} />
              {!!have.get(face) && <i class="park-have">{have.get(face)}</i>}
              <span>{wish.kind === 'coaster' ? nameOfWish(wish) : SHORT[wish.kind]}</span>
              <span class={`park-price ${cost ? '' : 'free'}`}>{cost ? money(cost) : 'Free'}</span>
            </button>
          )),
        ]
      )}
    </div>
  );
}
const SHORT: Record<string, string> = {
  carousel: 'Carousel',
  slide: 'Slide',
  teacups: 'Teacups',
  dodgems: 'Dodgems',
  haunted: 'Ghosts',
  ship: 'Ship',
  wheel: 'Wheel',
  tower: 'Tower',
  popcorn: 'Popcorn',
  icecream: 'Ices',
  balloons: 'Balloons',
  bench: 'Bench',
  queue: 'Rails',
};

/** Before there is a park: where its gate would go. */
function GateRow({ hands }: { hands: ParkHands }) {
  const order = useOneOrder();
  const g = hands.gate;
  const { treasury } = useGame().world.stats;
  const no = g && !g.ok ? gateNo(g.why, treasury, g.cost) : null;
  return (
    <div class="subbar panel park-row park-hand" data-testid="park-options">
      <ParkFace of="gate" size={40} />
      <p class="park-say" data-testid="park-say">
        {!g ? (
          <>
            <b>A theme park</b> starts with its gate. Tap beside a road.
          </>
        ) : g.ok ? (
          <>
            <b>Your park here?</b> The gate and a field for {money(g.cost)}
            {g.present && ', with a free helter-skelter'}.{' '}
            {g.homes
              ? `${g.homes} building${g.homes > 1 ? 's' : ''} would have to go.`
              : 'Or tap another road.'}
          </>
        ) : (
          <>
            <b>{no!.yet ? 'Not yet.' : 'Not here.'}</b> {no!.why}.
          </>
        )}
      </p>
      <button
        class="btn active park-go"
        data-testid="park-gate"
        disabled={!g?.ok || order.busy}
        onClick={() => order.send(() => hands.buildGate())}
      >
        Build it
      </button>
    </div>
  );
}

const MOOD_WORDS: readonly [Mood, string][] = [
  ['gentle', 'Gentle'],
  ['classic', 'Classic'],
  ['wild', 'Wild'],
];
function Moods({ hands, on }: { hands: ParkHands; on: Mood }) {
  return (
    <span class="park-moods" role="group" aria-label="What kind of coaster">
      {MOOD_WORDS.map(([m, word]) => (
        <button
          key={m}
          class={`btn ${m === on ? 'active' : ''}`}
          data-testid={`park-mood-${m}`}
          aria-pressed={m === on}
          onClick={() => hands.setMood(m)}
        >
          {word}
        </button>
      ))}
    </span>
  );
}

/** The chalk is out: the next line drawn on the map is a coaster. */
function SketchRow({ hands }: { hands: ParkHands }) {
  const { mood, say } = hands.sketch!;
  return (
    <div class="subbar panel park-row park-hand" data-testid="park-options">
      <button
        class="btn park-no"
        data-testid="park-no"
        aria-label="Put it back"
        onClick={() => hands.letGo()}
      >
        ×
      </button>
      <ParkFace of="draw" size={40} />
      <p class="park-say" data-testid="park-say">
        {say ?? (
          <>
            <b>Draw your coaster:</b> round, and back to where you began.
          </>
        )}
      </p>
      <Moods hands={hands} on={mood} />
    </div>
  );
}

const TRICK_WORDS: Record<Trick, string> = {
  hill: 'Hill',
  drop: 'Drop',
  loop: 'Loop',
  corkscrew: 'Twist',
  brakes: 'Brakes',
  smooth: 'Smooth',
};

/** A coaster of one's own: how good it is, the moods for the same line, and the button that builds it. */
function OwnRow({ hands, own }: { hands: ParkHands; own: Own }) {
  const order = useOneOrder();
  const { said } = hands;
  const { score, facts } = own.coaster.thrill;
  if (own.run !== null) {
    const run = own.run;
    const none = TRICKS.every((t) => !offer(own, run, t).own);
    return (
      <div class="subbar panel park-row" data-testid="park-options">
        <button
          class="btn park-no"
          data-testid="park-run-done"
          aria-label="Done"
          onClick={() => hands.pickRun(null)}
        >
          ✓
        </button>
        {none && (
          <p class="park-say" data-testid="park-say">
            <b>No room for a trick here.</b> Tap another stretch, or pull its dots apart.
          </p>
        )}
        <button class="park-card park-trick" data-testid="park-trick-dot" onClick={() => hands.moreDots()}>
          <ParkFace of="dot" />
          <span>New dot</span>
        </button>
        {(none ? [] : TRICKS).map((t) => {
          const o = offer(own, run, t);
          return (
            <button
              key={t}
              class={`park-card park-trick ${o.own ? '' : 'off'}`}
              data-testid={`park-trick-${t}`}
              title={o.say || undefined}
              aria-disabled={!o.own}
              onClick={() => hands.trick(t)}
            >
              <ParkFace of={t} />
              <span>{TRICK_WORDS[t]}</span>
              {o.own && Math.abs(o.more) >= 0.05 && (
                <i class={`park-have ${o.more < 0 ? 'less' : ''}`}>
                  {o.more > 0 ? '+' : '−'}
                  {Math.abs(o.more).toFixed(1)}
                </i>
              )}
            </button>
          );
        })}
      </div>
    );
  }
  const wants = hands.wants;
  const standing = hands.hand!.rev !== undefined;
  const drop = `${Math.round(facts.drop)} m drop`;
  // (A small ring has no room for what makes a wild one wild.)
  const tip =
    own.line && own.mood === 'wild' && score < 5.5 ? 'draw it bigger for more' : 'pull a dot, tap the track';
  return (
    <div class="subbar panel park-row park-hand park-own" data-testid="park-options">
      <button
        class="btn park-no"
        data-testid="park-no"
        aria-label="Put it back"
        onClick={() => hands.letGo()}
      >
        ×
      </button>
      <span class="park-score" data-testid="park-score" title="How exciting it is, out of ten">
        <b>{own.coaster.say ? '?' : score.toFixed(1)}</b>
        {own.coaster.say ? 'not yet' : thrillWord(score)}
      </span>
      <button
        class="park-say park-name"
        data-testid="park-own-name"
        title="Another name"
        onClick={() => hands.rename()}
      >
        <b>{coasterName(own.called)}</b>
        <span data-testid="park-say">
          {said && !said.ok && !wants.length
            ? said.why === POOR && said.cost
              ? `It ${tooDear(said.cost, hands.treasury)}.`
              : `${said.why}.`
            : `${drop} · ${tip}`}
        </span>
      </button>
      {own.line && <Moods hands={hands} on={own.mood} />}
      {!standing && (
        <button class="btn park-turn" data-testid="park-again" onClick={() => hands.draw()}>
          <ParkFace of="draw" size={24} />
          <span>Again</span>
        </button>
      )}
      {wants.length ? (
        <button
          class="btn active park-go"
          data-testid="park-room"
          disabled={order.busy}
          onClick={() => order.send(() => hands.makeWay())}
        >
          Bigger park {money(wants.length * PARK.square)}
        </button>
      ) : (
        <button
          class="btn active park-go"
          data-testid="park-build"
          disabled={!said?.ok || order.busy}
          onClick={() => order.send(() => hands.build())}
        >
          {standing ? 'Change it' : 'Build'}{' '}
          {said?.ok ? (said.cost < 0 ? `+${money(-said.cost)}` : money(said.cost)) : ''}
        </button>
      )}
    </div>
  );
}

/** How what is in hand is moved: by a finger, or by the mouse it follows. */
const WHERE = () => (touchScreen() ? 'Drag it where you like.' : 'Click where you like it.');

/** With something in hand: put it back, turn it, build it. */
function HandRow({ hands, game }: { hands: ParkHands; game: Game }) {
  const order = useOneOrder();
  const { said } = hands;
  const hand = hands.hand!;
  const moving = hand.moving !== null;
  const t = moving ? game.world.park!.things.get(hand.moving!) : null;
  const name = hand.wish ? nameOfWish(hand.wish) : t ? called(t) : '';
  const same = said?.why === 'It is already here';
  const face: ParkFaceId = hand.what.kind === 'coaster' ? `coaster:${hand.what.look ?? 'noodle'}` : (hand.what.kind as ParkFaceId); // prettier-ignore
  return (
    <div class="subbar panel park-row park-hand" data-testid="park-options">
      <button
        class="btn park-no"
        data-testid="park-no"
        aria-label="Put it back"
        onClick={() => hands.letGo()}
      >
        ×
      </button>
      <ParkFace of={face} size={40} />
      <p class="park-say" data-testid="park-say">
        <b>{name}</b>{' '}
        {!said || same
          ? WHERE()
          : said.ok
            ? !said.joined
              ? 'No path can get here, so guests won’t either.'
              : said.cut.length
                ? `It would cut off ${theOne(game.world.park!.things.get(said.cut[0]!)!)}.`
                : `${said.gift ? 'From the travelling fair. ' : ''}${WHERE()}${!moving && game.walks && canRide(hand.what.kind) ? ' Then ride it yourself.' : ''}`
            : said.why === POOR && said.cost
              ? `${tooDear(said.cost, game.world.stats.treasury)}.`
              : `${said.why}.`}
      </p>
      <button class="btn park-turn" data-testid="park-turn" aria-label="Turn it" onClick={() => hands.turn()}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M19 12a7 7 0 1 1-2.2-5.1" />
          <path d="M19.5 3v4.5H15" />
        </svg>
        <span>Turn</span>
      </button>
      <button
        class="btn active park-go"
        data-testid="park-build"
        disabled={(!said?.ok && !same) || order.busy}
        onClick={() => (same ? hands.letGo() : order.send(() => hands.build()))}
      >
        {moving
          ? said?.ok && said.cost > 0
            ? `Put here ${money(said.cost)}`
            : 'Put here'
          : said?.ok
            ? `Build ${said.gift ? 'for free' : money(said.cost)}`
            : 'Build'}
      </button>
    </div>
  );
}

/** With a friend, if one is on it: the next train waits for whoever says yes. */
const rideWords = (game: Game, id: number): string => {
  const who = game.mates.here?.rider(id);
  return who ? `Ride with ${who}` : 'Ride it!';
};

const called = (t: ParkThing): string => (t.kind === 'coaster' ? coasterName(t.called ?? [0, 0]) : nameOf(t));
/** … in a sentence. */
const theOne = (t: ParkThing): string =>
  t.kind === 'coaster' ? called(t) : `the ${called(t).toLowerCase()}`;

// ---------------------------------------------------------------- cards

/** Something in the park, or the park itself, when it is tapped. */
export function ParkCard({ id }: { id: number }) {
  const game = useGameUpdates(250);
  const report = useAsked<ParkReport>(game, { type: 'park' }, 1000, { again: game.world.parkVersion });
  const { park } = game.world;
  const t = park?.things.get(id);
  // What is picked has its place marked, wherever it is moved to.
  useEffect(() => {
    const f = frameOf(park);
    if (t && f && t.kind !== 'coaster') game.renderer.ghost.showSelection(rectOf(f, t));
    return () => game.renderer.ghost.showSelection(null);
  }, [id, game.world.parkVersion]);
  useEffect(() => {
    if (!t) game.select(null);
  }, [!t]);
  if (!t) return null;
  const name = t.kind === 'gate' ? PARK_NAMES[t.name ?? 0]! : called(t);
  return (
    <aside class="inspector panel park-sheet" data-testid="inspector">
      <header>
        <div>
          <h2 data-testid="park-name">{name}</h2>
        </div>
        <button class="btn icon" aria-label="Close" onClick={() => game.select(null)}>
          ×
        </button>
      </header>
      {t.kind === 'gate' ? (
        <ParkItself game={game} gate={t} report={report} />
      ) : (
        <ThingCard game={game} t={t} report={report} />
      )}
    </aside>
  );
}

const WHY: Record<NonNullable<ParkReport['why']>, string> = {
  shut: 'The gate is shut. Open it and they come back.',
  road: 'No road gets to the gate, so nobody can come in.',
  rides: 'There is nothing to ride yet. Put something in it!',
};

/** The park's own card: who comes, what they pay, and what they think of that. */
function ParkItself({ game, gate, report }: { game: Game; gate: ParkThing; report: ParkReport | null }) {
  const things = [...(game.world.park?.things.values() ?? [])];
  const joined = new Set(report?.things.filter((x) => x.joined).map((x) => x.id));
  const open = things.filter((t) => t.kind !== 'gate' && joined.has(t.id));
  // The price under the finger, before the city has it.
  const [own, setOwn] = useState<number | null>(null);
  const price = own ?? gate.price ?? 0;
  const fun = funOf(open);
  const o = { population: report?.population ?? 0, sky: 1, care: report?.care ?? 1 };
  const would = comers(open, { ...o, price });
  const glad = gladToPay(price, fun);
  const set = (cmd: { price?: number; open?: boolean; name?: number }) =>
    void game.dispatch({ type: 'setPark', ...cmd }).then((r) => {
      if (!r.ok) game.toast(r.reason, 'bad', 3000);
    });
  const shut = gate.open === false;
  const lone = report?.things.filter((x) => !x.joined) ?? [];
  const takes = would.tickets + would.stalls;
  return (
    <div class="park-body">
      {report?.why && (
        <div class="warn" data-testid="park-why">
          {WHY[report.why]}
        </div>
      )}
      <div class="park-crowd" data-testid="park-crowd">
        <PriceFace glad={shut || !open.length ? 0.4 : glad} />
        <div>
          <strong data-testid="park-guests">{(report?.now.guests ?? 0).toLocaleString('en-US')}</strong>{' '}
          guests a day
          <span class="sub">
            {shut
              ? 'Nobody, while it is shut'
              : glad > 0.95
                ? '“That’s a bargain!”'
                : glad > 0.75
                  ? '“Worth every dollar.”'
                  : glad > 0.45
                    ? '“Bit dear, that.”'
                    : '“How much?!”'}
          </span>
        </div>
      </div>
      <h3>
        Ticket <b data-testid="park-price">{price ? money(price) : 'Free'}</b>
      </h3>
      <Slider
        label="Ticket price"
        testid="park-price-slider"
        min={PARK.price.least}
        max={PARK.price.most}
        step={1}
        value={price}
        valueText={money(price)}
        onInput={setOwn}
        onChange={(v) => {
          set({ price: v });
          setTimeout(() => setOwn(null), 600);
        }}
      />
      <dl>
        <dt>On a fine day</dt>
        <dd data-testid="park-would">{would.guests.toLocaleString('en-US')} guests</dd>
        <dt>They bring</dt>
        <dd data-testid="park-takes">{money(takes)} a month</dd>
        <dt>It costs</dt>
        <dd>{money(report?.upkeep ?? 0)} a month</dd>
        <dt>From out of town</dt>
        <dd>{(report?.tourists ?? 0).toLocaleString('en-US')} a day</dd>
      </dl>
      {lone.length > 0 && (
        <div class="warn" data-testid="park-lone">
          No path goes to{' '}
          {lone.length === 1 ? theOne(game.world.park!.things.get(lone[0]!.id)!) : `${lone.length} of them`}.
          Draw one with Paths.
        </div>
      )}
      <footer class="park-feet">
        <button
          class={`btn ${shut ? 'active' : ''}`}
          data-testid="park-open"
          onClick={() => set({ open: shut })}
        >
          {shut ? 'Open the gate' : 'Shut the gate'}
        </button>
        <button
          class="btn"
          data-testid="park-rename"
          onClick={() => set({ name: ((gate.name ?? 0) + 1) % PARK_NAMES.length })}
        >
          Another name
        </button>
        <TakeAway game={game} t={gate} report={report} />
      </footer>
    </div>
  );
}

const WAIT = (m: number) => (m <= 1 ? 'No queue' : m < 60 ? `About ${m} minutes` : 'An hour, at least');

/** A ride, a stall or a coaster. */
function ThingCard({ game, t, report }: { game: Game; t: ParkThing; report: ParkReport | null }) {
  const info = infoOf(t);
  const r = report?.things.find((x) => x.id === t.id);
  const ride = t.kind === 'coaster' || info?.what === 'ride';
  return (
    <div class="park-body">
      <div class="park-crowd">
        <ParkFace
          of={t.kind === 'coaster' ? `coaster:${t.look ?? 'noodle'}` : (t.kind as ParkFaceId)}
          size={52}
        />
        <p class="park-blurb">{info ? info.blurb : <CoasterWords t={t} />}</p>
      </div>
      {r && !r.joined && (
        <div class="warn" data-testid="park-lone">
          No path goes to it, so nobody can. Draw one with Paths, or move it nearer.
        </div>
      )}
      {t.kind === 'coaster' && <CoasterFacts t={t} />}
      {roundOf(t) !== null && game.walks && (
        <button
          class="btn active park-ride"
          data-testid="park-ride"
          onPointerEnter={() => void SEAT.load()}
          onClick={() => void game.rideCoaster(t.id)}
        >
          {rideWords(game, t.id)}
        </button>
      )}
      <dl>
        {ride && (
          <>
            <dt>The queue</dt>
            <dd data-testid="park-queue">{r ? WAIT(r.minutes) : '…'}</dd>
          </>
        )}
        <dt>It costs</dt>
        <dd>{money(t.kind === 'coaster' ? (t.upkeep ?? 0) : info!.upkeep)} a month</dd>
      </dl>
      {t.kind === 'coaster' && <CoasterDress game={game} t={t} />}
      <footer class="park-feet">
        {t.kind === 'coaster' && (
          <button class="btn" data-testid="park-bend" onClick={() => game.tools.park.hands?.bend(t.id)}>
            Bend it
          </button>
        )}
        <button
          class={`btn ${roundOf(t) === null ? 'active' : ''}`}
          data-testid="park-move"
          onClick={() => game.tools.park.hands?.move(t.id)}
        >
          Move it
        </button>
        <TakeAway game={game} t={t} report={report} />
      </footer>
    </div>
  );
}

const MOOD: Record<ReturnType<typeof thrillWord>, string> = {
  gentle: 'Gentle. Your nan would go on it.',
  fun: 'Fun! Everybody wants another go.',
  exciting: 'Exciting. Hats off, please.',
  wild: 'Wild! Hold on to your lunch.',
};
const CoasterWords = ({ t }: { t: ParkThing }) => <>{MOOD[thrillWord((t.score ?? 0) / 10)]}</>;

/** What a coaster is proud of. */
function CoasterFacts({ t }: { t: ParkThing }) {
  const { thrill } = coasterOf(t.ring!);
  const f = thrill.facts;
  const facts: [string, string][] = [
    [((t.score ?? 0) / 10).toFixed(1), 'out of 10'],
    [`${f.speed}`, 'km/h'],
    [`${f.drop} m`, 'drop'],
    [f.over ? `${f.over}×` : `${f.length} m`, f.over ? 'upside down' : 'long'],
  ];
  return (
    <div class="park-facts" data-testid="park-facts">
      {facts.map(([n, w]) => (
        <span key={w}>
          <b>{n}</b>
          {w}
        </span>
      ))}
    </div>
  );
}

/** Its name and its colours: picked, never typed. */
function CoasterDress({ game, t }: { game: Game; t: ParkThing }) {
  const change = (wish: { look?: CoasterLookId; called?: [number, number] }) =>
    void game.act({ type: 'setCoaster', id: t.id, rev: t.rev ?? 0, ...wish }).then((r) => {
      if (!r.ok) game.toast(r.reason, 'bad', 3500);
      else game.audio?.play('place');
    });
  const [a, b] = t.called ?? [0, 0];
  return (
    <div class="park-dress">
      <button
        class="btn"
        data-testid="coaster-name"
        // (Every name there is comes round before any comes again.)
        onClick={() => change({ called: [(a + 5) % COASTER_FIRST.length, (b + (a + 5 >= COASTER_FIRST.length ? 1 : 7)) % COASTER_LAST.length] })} // prettier-ignore
      >
        Another name
      </button>
      {COASTER_LOOK_IDS.map((l) => (
        <button
          key={l}
          class={`btn park-look ${t.look === l ? 'active' : ''}`}
          data-testid={`coaster-look-${l}`}
          aria-label={`Colours and train of ${READY_COASTERS.find((r) => r.id === l)!.name}`}
          aria-pressed={t.look === l}
          onClick={() => t.look !== l && change({ look: l })}
        >
          <ParkFace of={`coaster:${l}`} size={30} />
        </button>
      ))}
    </div>
  );
}

/** Taking away asks once, on the button itself. */
function TakeAway({ game, t, report }: { game: Game; t: ParkThing; report: ParkReport | null }) {
  const order = useOneOrder();
  const [sure, setSure] = useState(false);
  useEffect(() => {
    if (!sure) return;
    const id = setTimeout(() => setSure(false), 4000);
    return () => clearTimeout(id);
  }, [sure]);
  const gate = t.kind === 'gate';
  const back = report?.things.find((x) => x.id === t.id)?.refund;
  return (
    <button
      class={`btn park-bin ${sure ? 'danger' : ''}`}
      data-testid="park-remove"
      disabled={order.busy}
      onClick={() => {
        if (!sure) return setSure(true);
        void order.send(async () => {
          const r = await game.act({ type: 'removeRide', id: t.id });
          game.audio?.play(r.ok ? 'bulldoze' : 'error');
          if (!r.ok) return game.toast(r.reason, 'bad', 3500);
          game.toast(
            gate
              ? 'The park is gone. Undo brings it back'
              : r.cost
                ? `Gone · ${money(-r.cost)} back`
                : 'Gone. The fair won’t bring another',
            'ok',
            3000,
          );
          game.select(null);
        });
      }}
    >
      <IconEraser />
      <span>
        {sure
          ? gate
            ? 'Really? All of it?'
            : 'Really?'
          : gate
            ? 'Close it for good'
            : back
              ? `Take away · ${money(back)} back`
              : 'Take away'}
      </span>
    </button>
  );
}
