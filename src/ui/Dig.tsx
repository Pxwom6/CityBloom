import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { PIT_STATES } from '../data/dig';
import { FLAG_WORDS, pitWords } from '../data/digWords';
import { FIND_WORDS } from '../data/digs/all';
import type { Game } from '../game';
import { standBy } from '../render/dig/where';
import type { CivicData } from '../sim/protocol';
import type { Command } from '../sim/commands';
import { dugOut, digPrice, piecesIn } from '../sim/systems/dig';
import { clearAway } from './Inspector';
import { formatMoney, intoSight, useGameUpdates, useOneOrder } from './hooks';
import { IconDoor, IconSpade } from './icons';

/**
 * The card of something under the hill (docs/plans/the-dig.md): the flag's, with what the first hole costs, and the
 * pit's, with what has come out so far, the next bite of money, and the way down to it. (The hall is a building like
 * any other.)
 */
export function DigCard({ id }: { id?: number }) {
  const game = useGameUpdates(250);
  const pit = id === undefined ? null : (game.world.civics.get(id) ?? null);
  if (pit?.dig) return <PitCard game={game} c={pit} />;
  const { spot } = game.dig;
  if (!spot) return null;
  const { cost: _, on, ...at } = spot;
  return (
    <Card game={game} title={FLAG_WORDS.title} at={spot} text={FLAG_WORDS.text}>
      <Order
        game={game}
        id="begin"
        label="Dig"
        cost={spot.cost}
        cmd={{ type: 'placeBuilding', def: 'dig', ...at }}
      />
      {on && (
        <p class="sub" data-testid="dig-where">
          {FLAG_WORDS.on[on]}
        </p>
      )}
    </Card>
  );
}

function PitCard({ game, c }: { game: Game; c: CivicData }) {
  const d = c.dig!;
  const words = pitWords(d.find, d.state);
  const out = dugOut(d);
  const n = piecesIn(d);
  const free = Array.from({ length: n }, (_, k) => (d.free & (1 << k)) !== 0);
  const cost = digPrice(d);
  const wet = c.flooded || c.damage > 0;
  return (
    <Card game={game} title={words.title} at={c} text={out ? words.done : words.digging} pit={c.id}>
      <div class="dig-states" role="img" aria-label={`Part ${d.state} of ${PIT_STATES + 1}`}>
        {Array.from({ length: PIT_STATES + 1 }, (_, k) => (
          <i
            key={k}
            data-on={k + 1 < d.state || (k + 1 === d.state && out) ? '' : undefined}
            data-now={k + 1 === d.state ? '' : undefined}
          />
        ))}
      </div>
      {wet ? (
        <div class="warn">
          {c.flooded ? 'It is full of water. They wait until it is dry.' : 'It fell in. They are mending it.'}
        </div>
      ) : (
        !out &&
        d.state <= PIT_STATES && (
          <p class="dig-count" data-testid="dig-count">
            {free.filter(Boolean).length} of {n} out
          </p>
        )
      )}
      {out && cost !== null && !wet && (
        <Order
          game={game}
          id="on"
          label={d.state < PIT_STATES ? 'Dig on' : FIND_WORDS[d.find].hall}
          cost={cost}
          cmd={{ type: 'digOn', civic: c.id }}
        />
      )}
      {game.walks && !wet && (
        <button
          class="btn way-btn dig-down"
          data-testid="dig-down"
          onClick={() => void game.goDown(standBy(c))}
        >
          <IconDoor />
          <span>{out || d.state > PIT_STATES ? 'Go down' : FIND_WORDS[d.find].down}</span>
        </button>
      )}
    </Card>
  );
}

function Card(p: {
  game: Game;
  title: string;
  at: { x: number; z: number };
  text: string;
  pit?: number;
  children: ComponentChildren;
}) {
  const { game } = p;
  return (
    <aside class="inspector panel dig-card" data-testid="dig-card">
      <header>
        <div>
          <h2 data-testid="inspector-name">{p.title}</h2>
          <div class="sub address">{game.names.address(p.at.x, p.at.z)}</div>
        </div>
        <button class="btn icon" aria-label="Close" onClick={() => game.select(null)}>
          ×
        </button>
      </header>
      <p class="dig-text">{p.text}</p>
      {p.children}
      {p.pit !== undefined && !game.readOnly && <FillIn game={game} id={p.pit} />}
    </aside>
  );
}

/** Nobody buys a hole: so it asks. */
function FillIn({ game, id }: { game: Game; id: number }) {
  const [asking, setAsking] = useState(false);
  if (!asking)
    return (
      <button class="btn small dig-fill" data-testid="dig-fill" onClick={() => setAsking(true)}>
        Fill the hole in
      </button>
    );
  return (
    <footer
      class="confirm"
      ref={intoSight}
      data-testid="dig-fill-confirm"
      role="alertdialog"
      aria-label="Fill the hole in?"
    >
      <p>Fill it in? Nobody buys a hole, so no money comes back. What is down there stays down there.</p>
      <div class="actions">
        <button class="btn" data-testid="dig-fill-no" onClick={() => setAsking(false)}>
          Keep digging
        </button>
        <button
          class="btn danger"
          data-testid="dig-fill-yes"
          onClick={() => clearAway(game, { kind: 'civic', id })}
        >
          Fill it in
        </button>
      </div>
    </footer>
  );
}

/** The next bite of money. */
function Order({
  game,
  id,
  label,
  cost,
  cmd,
}: {
  game: Game;
  id: string;
  label: string;
  cost: number;
  cmd: Command;
}) {
  const order = useOneOrder();
  const { treasury } = game.world.stats;
  const { sandbox } = game.world.options;
  const short = !sandbox && treasury < cost;
  return (
    <>
      <button
        class="btn primary dig-order"
        data-testid={`dig-${id}`}
        disabled={order.busy || short || game.readOnly}
        onClick={() =>
          order.send(async () => {
            const r = await game.order(cmd);
            if (!r.ok) return;
            game.audio?.play('place');
            const made = r.created?.[0];
            if (made !== undefined) game.select({ kind: 'civic', id: made });
          })
        }
      >
        <IconSpade />
        {label}
        <b>{sandbox ? 'free' : formatMoney(cost)}</b>
      </button>
      {short && <p class="sub">The city has {formatMoney(treasury)}. It waits: it costs nothing to keep.</p>}
    </>
  );
}
