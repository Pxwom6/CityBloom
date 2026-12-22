import { useEffect, useState } from 'preact/hooks';
import { upkeepHere } from '../client/upkeep';
import { BEACH } from '../data/waterLife';
import type { Game } from '../game';
import type { CivicDetails } from '../sim/protocol';
import type { WaterReport } from '../sim/systems/waterLeisure';
import { formatMoney, useGameUpdates } from './hooks';
import { IconBeach, IconEraser, IconLock } from './icons';
import { ToolButton } from './Toolbar';

/**
 * Life on the water's own pieces of the interface (City Life, feature 4): the beach brush's button and
 * options, the beach's card, and what the marina and the fishing pier add to theirs.
 */

/** What the city has on its water, asked of the sim once a second while something shows it. */
function useWater(game: Game): WaterReport | null {
  const [water, set] = useState<WaterReport | null>(null);
  useEffect(() => {
    let gone = false;
    const ask = () =>
      void game.client.query<WaterReport>({ type: 'water' }).then((r) => {
        if (!gone) set(r);
      });
    ask();
    const every = setInterval(ask, 1000);
    return () => {
      gone = true;
      clearInterval(every);
    };
  }, [game]);
  return water;
}

/** How the beach is now, in a few words. */
function busy(w: WaterReport): string {
  if (w.foul) return 'Empty: the water is dirty';
  if (!w.open) return 'Built over';
  if (w.crowd <= 0) return 'Empty';
  if (w.crowd < 0.06) return 'Nearly empty';
  if (w.crowd < 0.25) return 'A few people';
  if (w.crowd < 0.6) return 'Busy';
  return w.crowd < 0.9 ? 'Very busy' : 'Packed';
}

/** The beach brush, on the Parks row. */
export function BeachButton() {
  const game = useGameUpdates(500);
  const st = game.world.stats;
  const locked = !st.unlockAll && st.peak < BEACH.unlockPopulation;
  return (
    <ToolButton
      id="tool-beach"
      active={false}
      disabled={locked}
      onClick={() => game.tools.use('beach')}
      tip={{
        title: 'Beach',
        lines: [
          `$${BEACH.cost} for each 16 m of sand · $${upkeepHere(game.world, BEACH.upkeep)}/month to keep clean`,
          'Paint it along a shore. It fills on warm days and empties in the rain, brings visitors, and lifts the homes and land near it. Dirty water closes it.',
          ...(locked ? [`Unlocks at ${BEACH.unlockPopulation.toLocaleString('en-US')} residents`] : []),
        ],
      }}
    >
      {locked ? <IconLock /> : <IconBeach class="shore-icon" />}
      <span class="tool-label">Beach</span>
    </ToolButton>
  );
}

/** The brush's options: lay sand or take it up, how wide, and what the city's beach comes to. */
export function BeachOptions() {
  const game = useGameUpdates(200);
  const t = game.tools.beach;
  const water = useWater(game);
  return (
    <div class="subbar panel" data-testid="beach-options">
      <ToolButton
        id="beach-paint"
        active={t.mode === 'paint'}
        onClick={() => t.setMode('paint')}
        tip={{
          title: 'Lay sand',
          lines: [
            'Drag along the shore: the ground marked in gold can be beach.',
            `$${BEACH.cost} for each 16 m of it.`,
          ],
          key: 'Tab',
        }}
      >
        <IconBeach />
        <span class="tool-label">Lay sand</span>
      </ToolButton>
      <ToolButton
        id="beach-take"
        active={t.mode === 'take'}
        onClick={() => t.setMode('take')}
        tip={{
          title: 'Take it up',
          lines: ['Drag over a beach to give the shore back. Nothing is paid back.'],
          key: 'Tab',
        }}
      >
        <IconEraser />
        <span class="tool-label">Take up</span>
      </ToolButton>
      <span class="sep" />
      <label class="brush">
        Brush
        <input
          type="range"
          data-testid="beach-brush"
          min={BEACH.brush.min}
          max={BEACH.brush.max}
          step={8}
          value={t.radius}
          onInput={(e) => t.setRadius(Number((e.target as HTMLInputElement).value))}
        />
        <span>{t.radius} m</span>
      </label>
      <span class="subbar-note" data-testid="beach-note">
        {water?.beach
          ? `${(water.beach * 16).toLocaleString('en-US')} m of beach · ${formatMoney(water.upkeep)}/month`
          : `$${BEACH.cost} for each 16 m`}
      </span>
      <button
        class="btn small shore-done"
        data-testid="beach-done"
        onClick={() => game.tools.place.browse('parks')}
      >
        Done
      </button>
    </div>
  );
}

/** The beach, clicked on: how full it is, who it brings and what it costs. */
export function BeachInspector() {
  const game = useGameUpdates(500);
  const w = useWater(game);
  const gone = !game.world.beach;
  return (
    <aside class="inspector panel" data-testid="inspector">
      <header>
        <div>
          <h2>{gone ? 'Beach taken up' : 'The beach'}</h2>
          {!gone && (
            <div class="sub">Fills on warm days, empties in the rain. Homes nearby are happier for it.</div>
          )}
        </div>
        <button class="btn icon" aria-label="Close" onClick={() => game.select(null)}>
          ×
        </button>
      </header>
      {w && !gone && (
        <>
          {w.foul && (
            <div class="warn" data-testid="beach-foul">
              Dirty water has emptied it. Move sewage outflows and heavy industry away from the shore, and it
              opens again.
            </div>
          )}
          {!w.foul && w.dirty > 0 && (
            <div class="warn">
              {w.dirty * 16} m of it is closed: the water there is dirty. Look for a sewage outflow or
              industry close by.
            </div>
          )}
          <div class="shore-crowd" data-testid="beach-crowd">
            <span>{busy(w)}</span>
            <div class="mood-track" aria-hidden="true">
              <div class="mood-fill shore-fill" style={{ width: `${Math.round(w.crowd * 100)}%` }} />
            </div>
          </div>
          <dl>
            <dt>Sand</dt>
            <dd data-testid="beach-sand">
              {(w.beach * 16).toLocaleString('en-US')} m
              {w.beach - w.open - w.dirty > 0 ? ` (${(w.beach - w.open - w.dirty) * 16} m built over)` : ''}
            </dd>
            <dt>Visitors</dt>
            <dd data-testid="beach-visitors">{w.visitors.toLocaleString('en-US')} a day, at this rate</dd>
            <dt>Upkeep</dt>
            <dd>{formatMoney(w.upkeep)}/month</dd>
          </dl>
          <footer>
            <button
              class="btn"
              data-testid="beach-more"
              onClick={() => {
                game.select(null);
                game.tools.use('beach');
              }}
            >
              <IconBeach />
              <span>Lay more sand</span>
            </button>
          </footer>
        </>
      )}
    </aside>
  );
}

/** What the marina and the fishing pier add to their cards. */
export function ShoreFigures({ l }: { l: NonNullable<CivicDetails['leisure']> }) {
  return (
    <>
      <dt>Visitors</dt>
      <dd data-testid="shore-visitors">
        {l.visitors.toLocaleString('en-US')} a day now · {l.most.toLocaleString('en-US')} in fine weather
      </dd>
      {l.kind === 'marina' ? (
        <>
          <dt>Moorings</dt>
          <dd data-testid="shore-moorings">{formatMoney(l.moorings)}/month from the boats</dd>
        </>
      ) : (
        <>
          <dt>Caught today</dt>
          <dd>Nothing yet</dd>
        </>
      )}
    </>
  );
}
