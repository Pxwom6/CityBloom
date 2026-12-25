import { useEffect, useRef, useState } from 'preact/hooks';
import { isOpen, opensAt } from '../client/opensAt';
import { CIVIC } from '../data/civic';
import { defOn } from '../data/lands';
import { ANIMAL, ANIMALS, ZOO, ZOO_NAMES, zooId, type AnimalId } from '../data/zoo';
import type { Game } from '../game';
import type { ZooDetails } from '../sim/systems/zoo';
import { zooGate } from '../tools/zooPlace';
import { civicTip } from './choice';
import { formatMoney, useGameUpdates } from './hooks';
import { IconLock } from './icons';
import { ToolButton } from './Toolbar';
import { ZooFace } from './zooFaces';

/**
 * The zoo's pieces of the interface (docs/plans/zoo.md): the row its pieces are chosen from, and what an
 * enclosure, the gate, the keeper's house and the snack stall say when they are clicked.
 */

/** What the city has of a zoo, from what the page knows. */
function useZoo(game: Game) {
  const have = new Map<string, number>();
  for (const c of game.world.civics.values())
    if (CIVIC.get(c.def)?.zoo) have.set(c.def, (have.get(c.def) ?? 0) + 1);
  return have;
}

/** Pick a piece up; an animal before there is a gate brings the gate first. */
function take(game: Game, def: string): void {
  const { tools } = game;
  if (def !== 'zoogate' && !zooGate(game.world)) {
    tools.place.setDef('zoogate');
    tools.use('place');
    game.toast('First the gate: put it beside a road, with room behind', 'info', 6000);
    return;
  }
  const put = tools.activeId === 'place' && tools.place.holds(def);
  tools.choose('place', put, () => tools.place.setDef(def));
  if (tools.activeId === 'place' && def !== 'zoogate' && game.pointerType === 'touch')
    void tools.place.offer();
}

/** The row: the gate, the animals by when they come, the keeper and the snacks. */
export function ZooOptions() {
  const game = useGameUpdates(200);
  const { tools, world } = game;
  const st = world.stats;
  const have = useZoo(game);
  const gate = have.has('zoogate');
  const zoo = st.zoo;
  const pens = ANIMALS.reduce((n, a) => n + (have.get(zooId(a)) ?? 0), 0);
  const button = (id: string, face: AnimalId | 'gate' | 'keeper' | 'snacks', lines: string[] = []) => {
    const d = defOn(world.land, CIVIC.get(id)!);
    const locked = !isOpen(world, d.unlockPopulation);
    const n = have.get(id) ?? 0;
    const done = id === 'zoogate' && gate;
    return (
      <ToolButton
        key={id}
        id={`place-${id}`}
        class={`zoo-card ${id === 'zoogate' && !gate && !locked ? 'zoo-first' : ''}`}
        active={tools.activeId === 'place' && tools.place.holds(id)}
        disabled={locked || done}
        onClick={() => take(game, id)}
        tip={civicTip(world, d, locked, done ? ['Your zoo has its gate. Now it needs animals!'] : lines)}
      >
        <span class="zoo-pic">
          <ZooFace of={face} />
          {locked && <IconLock class="zoo-lock" />}
          {n > 0 && <i class="zoo-have">{id === 'zoogate' ? '✓' : n}</i>}
        </span>
        <span class="zoo-word">
          {locked ? opensAt(world, d.unlockPopulation).toLocaleString('en-US') : shortName(id)}
        </span>
      </ToolButton>
    );
  };
  const waiting = zoo?.waiting ?? 0;
  return (
    <div class="subbar panel zoo-row" data-testid="zoo-options">
      {button('zoogate', 'gate')}
      <span class="sep" />
      {ANIMALS.map((a) => button(zooId(a), a))}
      <span class="sep" />
      {button('zookeeper', 'keeper', [
        `Looks after ${ZOO.houseKeeps} enclosures. The gate’s own keeper does the first ${ZOO.gateKeeps}.`,
      ])}
      {button('zoosnacks', 'snacks', [`One for every ${ZOO.stallServes} enclosures keeps everybody fed.`])}
      <span class="subbar-note zoo-note" data-testid="zoo-note">
        {!gate
          ? 'Start with the gate'
          : waiting > 0
            ? `${waiting} waiting for a keeper`
            : pens === 0
              ? 'Pick an animal'
              : `${zoo?.kinds ?? 0} of ${ANIMALS.length} kinds`}
      </span>
    </div>
  );
}
const SHORT: Record<string, string> = { zoogate: 'Gate', zookeeper: 'Keeper', zoosnacks: 'Snacks' };
/** A name that fits under a picture. */
export function shortName(id: string): string {
  const a = CIVIC.get(id)?.zoo?.animal;
  if (!a) return SHORT[id] ?? id;
  const { one, many } = ANIMAL.get(a)!;
  return one[0]!.toUpperCase() + one.slice(1) + (many > 1 ? 's' : '');
}

const WHY: Record<NonNullable<ZooDetails['why']>, string> = {
  gate: 'It isn’t joined to a gate, so nobody can walk to it.',
  road: 'The gate has no road to it, so nobody can come in.',
  keeper: 'Waiting for a keeper: build another keeper’s house and it opens.',
  mending: 'Being mended. The animals are staying with the keeper.',
};

/** What a piece of the zoo says when it is clicked. */
export function ZooSection({ civicId, z, refund }: { civicId: number; z: ZooDetails; refund: number }) {
  const game = useGameUpdates(500);
  const [open, setOpen] = useState<'who' | 'name' | null>(null);
  // What was opened is brought into sight: on a phone the sheet is short, and its list would open under the edge.
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) list.current?.scrollIntoView({ block: 'nearest' });
  }, [open]);
  const mine = (cmd: { animal?: AnimalId; name?: string }) => {
    setOpen(null);
    void game.dispatch({ type: 'zooPen', civic: civicId, ...cmd }).then((r) => {
      if (!r.ok) return game.toast(r.reason ?? 'That didn’t work', 'bad', 5000);
      game.audio?.play('place');
      if (cmd.animal)
        game.toast(`Say hello to the ${ANIMAL.get(cmd.animal)!.name.toLowerCase()}`, 'ok', 3000);
    });
  };
  const def = game.world.civics.get(civicId)?.def;
  const info = z.animal && ANIMAL.get(z.animal)!;
  return (
    <section class="zoo-section" data-testid="zoo-section">
      {z.why && (
        <div class="warn" data-testid="zoo-why">
          {WHY[z.why]}
        </div>
      )}
      {info && def && (
        <>
          <div class="zoo-star">
            <ZooFace of={info.id} size={52} />
            <div>
              <strong data-testid="zoo-star">{z.star}</strong>
              <span class="sub">
                {info.many > 1 ? `the ${info.one} everybody asks for` : `the ${info.one}`}
              </span>
            </div>
            <button
              class={`btn small ${open === 'name' ? 'active' : ''}`}
              data-testid="zoo-rename"
              onClick={() => setOpen(open === 'name' ? null : 'name')}
            >
              New name
            </button>
          </div>
          {open === 'name' && (
            <div class="zoo-names" data-testid="zoo-names" ref={list}>
              {ZOO_NAMES.map((n) => (
                <button
                  key={n}
                  class={`btn small ${n === z.star ? 'active' : ''}`}
                  data-testid={`zoo-name-${n.replace(/ /g, '-')}`}
                  onClick={() => mine({ name: n })}
                >
                  {n}
                </button>
              ))}
            </div>
          )}
          <p class="zoo-sign">{info.sign}</p>
          <button
            class={`btn ${open === 'who' ? 'active' : ''}`}
            data-testid="zoo-swap"
            onClick={() => setOpen(open === 'who' ? null : 'who')}
          >
            Somebody else can live here
          </button>
          {open === 'who' && (
            <div class="zoo-who" data-testid="zoo-who" ref={list}>
              {ANIMALS.filter((a) => a !== info.id).map((a) => {
                const d = CIVIC.get(zooId(a))!;
                const locked = !isOpen(game.world, d.unlockPopulation);
                return (
                  <button
                    key={a}
                    class="btn zoo-pick"
                    disabled={locked}
                    data-testid={`zoo-swap-${a}`}
                    onClick={() => mine({ animal: a })}
                  >
                    <ZooFace of={a} size={30} />
                    <span>{shortName(zooId(a))}</span>
                    <small>
                      {locked
                        ? `at ${opensAt(game.world, d.unlockPopulation).toLocaleString('en-US')}`
                        : priceWords(d.cost - refund)}
                    </small>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
      <ZooKinds kinds={z.kinds} />
      <dl>
        <dt>Zoo visitors</dt>
        <dd data-testid="zoo-guests">
          {z.guests.toLocaleString('en-US')} a day
          {z.fine > z.guests ? ` · ${z.fine.toLocaleString('en-US')} in fine weather` : ''}
        </dd>
        <dt>Tickets and snacks</dt>
        <dd data-testid="zoo-tickets">{formatMoney(z.tickets)}/month</dd>
        <dt>Keepers</dt>
        <dd data-testid="zoo-keepers" class={z.waiting > 0 ? 'neg' : ''}>
          {z.waiting > 0 ? `${z.waiting} waiting for one` : `enough for ${z.keeps}, looking after ${z.pens}`}
        </dd>
        <dt>Snack stalls</dt>
        <dd data-testid="zoo-stalls">
          {z.stalls} {z.stalls < z.stallsWanted ? `(${z.stallsWanted} would be better)` : ''}
        </dd>
      </dl>
    </section>
  );
}

/** What moving somebody else in costs, or gives back. */
const priceWords = (n: number): string =>
  n > 0 ? formatMoney(n) : n < 0 ? `${formatMoney(-n)} back` : 'free';

/** The animals the zoo has, and the ones still to come. */
function ZooKinds({ kinds }: { kinds: readonly AnimalId[] }) {
  return (
    <div
      class="zoo-kinds"
      data-testid="zoo-kinds"
      title={`${kinds.length} of ${ANIMALS.length} kinds of animal`}
    >
      <div>
        {ANIMALS.map((a) => (
          <span key={a} class={kinds.includes(a) ? '' : 'zoo-missing'}>
            <ZooFace of={a} size={22} />
          </span>
        ))}
      </div>
      <span class="sub">
        {kinds.length === ANIMALS.length
          ? 'Every kind there is. People come from miles away.'
          : `${kinds.length} of ${ANIMALS.length} kinds: more kinds, more visitors`}
      </span>
    </div>
  );
}
