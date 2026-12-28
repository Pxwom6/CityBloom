import { HOME, HOME_WORKS, straightCost, type HomeWork } from '../../data/home';
import { WORDS } from '../../data/homeWords';
import type { Game } from '../../game';
import type { CivicData } from '../../sim/protocol';
import type { Command } from '../../sim/commands';
import { formatMoney, useGameUpdates, useOneOrder } from '../hooks';
import { IconBell, IconHouse } from '../icons';

/**
 * The mayor's house in its card (docs/plans/mayors-house.md): what can be done to it, each with its price. The rest of the
 * card is any public building's.
 */
export function HomeSection({ c }: { c: CivicData }) {
  const game = useGameUpdates(250);
  const home = game.world.civics.get(c.id)?.home;
  if (!home) return null;
  const { did, straight } = home;
  const text = WORDS.straightText;
  return (
    <section class="home-works" data-testid="home-works" data-did={did.join(' ')} data-straight={straight}>
      {HOME_WORKS.map((w: HomeWork) => {
        const { label, text } = WORDS.work[w];
        return (
          <Work
            key={w}
            game={game}
            id={w}
            label={label}
            text={did.includes(w) ? '' : text}
            cost={did.includes(w) ? null : HOME.costs[w]}
            cmd={{ type: 'homeDo', civic: c.id, work: w }}
          />
        );
      })}
      {did.length === HOME_WORKS.length && <p class="sub">{WORDS.both}</p>}
      <Work
        game={game}
        id="straight"
        label={WORDS.straight}
        text={text[Math.min(straight, text.length - 1)]!}
        cost={straightCost(straight)}
        cmd={{ type: 'homeDo', civic: c.id, work: 'straight' }}
      />
      {!!game.net && (
        <button
          class="btn home-ring"
          data-testid="home-ring"
          onClick={() => void game.order({ type: 'ringBell', civic: c.id })}
        >
          <IconBell />
          {WORDS.ring}
        </button>
      )}
    </section>
  );
}

function Work(p: { game: Game; id: string; label: string; text: string; cost: number | null; cmd: Command }) {
  const order = useOneOrder();
  const { game, cost } = p;
  const { sandbox } = game.world.options;
  const { treasury } = game.world.stats;
  const short = cost !== null && !sandbox && treasury < cost;
  return (
    <div class="home-work" data-done={cost === null || undefined}>
      <div>
        <b>{p.label}</b>
        {p.text && <span>{p.text}</span>}
      </div>
      {cost === null ? (
        <span class="home-done" data-testid={`home-has-${p.id}`}>
          Yours
        </span>
      ) : (
        <button
          class="btn primary"
          data-testid={`home-${p.id}`}
          disabled={order.busy || short || game.readOnly}
          title={short ? `The city has ${formatMoney(treasury)}` : undefined}
          onClick={() =>
            order.send(async () => {
              game.home.paying(p.id);
              const r = await game.order(p.cmd);
              if (!r.ok) return game.home.paying(null);
              game.audio?.play(p.id === 'straight' ? 'poof' : 'place');
            })
          }
        >
          {sandbox ? 'free' : formatMoney(cost)}
        </button>
      )}
    </div>
  );
}

/** What comes up by itself: the town's present, and somebody at the door. */
export function HomeCards() {
  const game = useGameUpdates(400);
  const { home } = game;
  if (game.inMenu() || game.street || game.seat || game.photo || game.panel === 'battleMap') return null;
  const { caller } = home;
  if (caller)
    return (
      <div class="battle-bar home-card panel" data-testid="home-bell">
        <div class="home-card-head" role="status">
          <IconBell width={26} height={26} />
          <p>
            <strong>{WORDS.rang}</strong> {caller.name} is at the mayor’s door{caller.duck && ', with a duck'}
            .
          </p>
        </div>
        <div class="battle-actions">
          {game.walks && (
            <button class="btn primary" data-testid="home-answer" onClick={() => home.answer(true)}>
              {WORDS.down}
            </button>
          )}
          <button class="btn" data-testid="home-let-ring" onClick={() => home.answer(false)}>
            Let them ring
          </button>
        </div>
      </div>
    );
  if (home.moment)
    return (
      <div class="battle-bar home-card panel" data-testid="home-new">
        <div class="home-card-head" role="status">
          <IconHouse width={26} height={26} />
          <p>
            <strong>{home.moment}.</strong>
          </p>
        </div>
        <div class="battle-actions">
          <button class="btn primary" data-testid="home-picture" onClick={() => home.looked('picture')}>
            Take a picture
          </button>
          <button class="btn" data-testid="home-next" onClick={() => home.looked('card')}>
            What’s next?
          </button>
        </div>
      </div>
    );
  // (Whoever joins a friend is told first how a room works: on a phone the two cards were the whole screen.)
  if (!home.offered || (game.roomIntro && game.net)) return null;
  return (
    <div class="battle-bar home-card panel" data-testid="home-gift">
      <div class="home-card-head" role="status">
        <IconHouse width={26} height={26} />
        <p>
          <strong>{WORDS.gift}</strong> {WORDS.giftText}
        </p>
      </div>
      <div class="battle-actions">
        <button class="btn primary" data-testid="home-choose" onClick={() => home.choosePlot()}>
          {WORDS.choose}
        </button>
        <button class="btn" data-testid="home-later" onClick={() => home.done()}>
          {WORDS.later}
        </button>
      </div>
    </div>
  );
}
