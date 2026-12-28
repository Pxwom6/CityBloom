import { useEffect, useState } from 'preact/hooks';
import { HIGH, highShare } from '../data/highStreet';
import { HIGH_WORDS, STEP_WORDS } from '../data/highWords';
import { percent } from '../data/percent';
import type { Game } from '../game';
import type { HighChoices } from '../sim/systems/highStreet';
import { plural } from '../sim/words';
import { formatMoney, intoSight, useAsked, useGameUpdates, useOneOrder } from './hooks';
import { STEP_ICONS } from './highIcons';
import { IconLantern } from './icons';
import { asSentence } from './warWords';

/**
 * The High Street on a road's card (docs/plans/high-street.md): of a street that would do, what it costs; of one that
 * won't, why, with those that would lit up on the map; and of the town's own, its five steps and the next one's price.
 */
export function HighSection({ seg }: { seg: number }) {
  const game = useGameUpdates(400);
  const { highStreet } = game.world.stats;
  if (highStreet) return <Own game={game} step={highStreet} />;
  return game.high.looking ? <Pick key={seg} game={game} seg={seg} /> : <Ask game={game} />;
}

/** (Not on every road's card, all day long: only for whoever asks.) */
function Ask({ game }: { game: Game }) {
  return (
    <button
      class="btn small high-ask"
      data-testid="high-ask"
      onClick={() => {
        game.high.looking = true;
        game.notify();
      }}
    >
      <IconLantern /> Our High Street?
    </button>
  );
}

function Pick({ game, seg }: { game: Game; seg: number }) {
  const { world, high } = game;
  const r = useAsked<HighChoices>(game, { type: 'highStreets', seg }, null, { again: world.roadsVersion });
  useEffect(() => {
    high.light(r);
  }, [r, high]);
  useEffect(() => () => high.light(null), [high]);
  if (!r) return <section class="high" data-testid="high-section" aria-busy="true" />;
  const { here, others } = r;
  const no = !here || 'no' in here;
  return (
    <section class="high" data-testid="high-section">
      <h3>{HIGH_WORDS.title}</h3>
      {here && !('no' in here) ? (
        <>
          <p>{HIGH_WORDS.pick}</p>
          <p class="sub" data-testid="high-facts">
            {plural(here.shops, 'shop')} · {Math.round(here.long)} m, the yellow stretch
          </p>
          {here.nowhere && (
            <p class="sub" data-testid="high-nowhere">
              {HIGH_WORDS.nowhere}
            </p>
          )}
          <Step game={game} step={1} seg={seg} />
        </>
      ) : (
        here && (
          <div class="warn" data-testid="high-no">
            {asSentence(here.no)}
            {here.narrow !== undefined && here.narrow !== seg && (
              <button class="btn small" data-testid="high-narrow" onClick={() => high.goTo(here.narrow!)}>
                Show me
              </button>
            )}
          </div>
        )
      )}
      {no &&
        (others.length ? (
          <>
            <p class="high-others">
              <i /> {HIGH_WORDS.others}
            </p>
            <div class="high-list">
              {others.slice(0, 3).map((o) => (
                <button key={o.seg} class="btn" data-testid={`high-to-${o.seg}`} onClick={() => high.go(o)}>
                  <strong>{o.name || 'A street'}</strong>
                  <span>{plural(o.shops, 'shop')}</span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <p class="muted">{HIGH_WORDS.none}</p>
        ))}
    </section>
  );
}

function Own({ game, step }: { game: Game; step: number }) {
  const back = [...game.world.netState.segments.values()].some(
    (s) => s.high === 2 && !game.world.closedToCars().has(s.id),
  );
  const next = STEP_WORDS[step];
  const share = highShare(step, step >= HIGH.closed && !back);
  return (
    <section class="high" data-testid="high-section">
      <div class="high-steps" role="img" aria-label={`${step} of ${STEP_WORDS.length} steps`}>
        {STEP_ICONS.map((Icon, k) => (
          <i key={k} data-on={k < step ? '' : undefined} data-next={k === step ? '' : undefined}>
            <Icon />
          </i>
        ))}
      </div>
      {back && (
        <div class="warn" data-testid="high-open">
          {HIGH_WORDS.open}
        </div>
      )}
      <p class="sub" data-testid="high-brings">
        {HIGH_WORDS.brings(Math.round(HIGH.gain.visitors * share), percent(HIGH.gain.shops * share))}
      </p>
      {next ? (
        <>
          <h3>{next.name}</h3>
          <p>{next.text}</p>
          <Step game={game} step={step + 1} />
        </>
      ) : (
        <p>{HIGH_WORDS.all}</p>
      )}
      {!game.readOnly && <GiveBack game={game} step={step} />}
    </section>
  );
}

/** The next step's price, and paying it. */
function Step({ game, step, seg }: { game: Game; step: number; seg?: number }) {
  const order = useOneOrder();
  const cost = HIGH.costs[step - 1]!;
  const { treasury } = game.world.stats;
  const { sandbox } = game.world.options;
  const short = !sandbox && treasury < cost;
  return (
    <>
      <button
        class="btn primary high-order"
        data-testid="high-order"
        disabled={order.busy || short || game.readOnly}
        onClick={() =>
          order.send(async () => {
            game.high.paying(step);
            const r = await game.order({ type: 'highStreet', step, ...(seg === undefined ? {} : { seg }) });
            if (r.ok) game.audio?.play('place');
            else game.high.paying(0);
          })
        }
      >
        {STEP_WORDS[step - 1]!.order}
        <b>{sandbox ? 'free' : formatMoney(cost)}</b>
      </button>
      {short && <p class="sub">The city has {formatMoney(treasury)}.</p>}
    </>
  );
}

/** A step has come up before the player's eyes: what it is, a picture of it to show somebody, and what comes next. */
export function HighCard() {
  const game = useGameUpdates(400);
  const { high } = game;
  const { moment } = high;
  if (!moment || game.inMenu() || game.street || game.seat || game.photo) return null;
  const { step, name } = moment;
  const Icon = STEP_ICONS[step - 1]!;
  return (
    <div class="battle-bar high-card panel" data-testid="high-card" data-step={step}>
      <p role="status">
        <Icon width={26} height={26} />
        <strong>{STEP_WORDS[step - 1]!.done(name)}</strong>
      </p>
      <div class="battle-actions">
        <button class="btn primary" data-testid="high-picture" onClick={() => high.seen('picture')}>
          Take a picture
        </button>
        {STEP_WORDS[step] ? (
          <button class="btn" data-testid="high-next" onClick={() => high.seen('card')}>
            What’s next?
          </button>
        ) : (
          <button class="btn" data-testid="high-next" onClick={() => high.seen(null)}>
            Good
          </button>
        )}
      </div>
    </div>
  );
}

/** It asks: a quarter of what was paid comes back, and the rest is gone. */
function GiveBack({ game, step }: { game: Game; step: number }) {
  const [asking, setAsking] = useState(false);
  const order = useOneOrder();
  if (!asking)
    return (
      <button class="btn small high-back" data-testid="high-back" onClick={() => setAsking(true)}>
        Give it back to the cars
      </button>
    );
  const paid = HIGH.costs.slice(0, step).reduce((a, b) => a + b, 0);
  return (
    <footer
      class="confirm"
      ref={intoSight}
      data-testid="high-back-confirm"
      role="alertdialog"
      aria-label="Give it back?"
    >
      <p>
        Everything on it goes, and the cars come back.
        {game.world.options.sandbox
          ? ''
          : ` You get ${formatMoney(paid * HIGH.back)} of ${formatMoney(paid)}.`}
      </p>
      <div class="actions">
        <button class="btn" data-testid="high-back-no" onClick={() => setAsking(false)}>
          Keep it
        </button>
        <button
          class="btn danger"
          data-testid="high-back-yes"
          disabled={order.busy}
          onClick={() =>
            order.send(async () => {
              const r = await game.order({ type: 'highStreet', step: 0 });
              if (r.ok) game.audio?.play('bulldoze');
            })
          }
        >
          Give it back
        </button>
      </div>
    </footer>
  );
}
