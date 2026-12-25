import { useEffect, useState } from 'preact/hooks';
import { cityPart } from '../client/cityPart';
import { touchScreen } from '../client/touchWords';
import { ACHIEVEMENTS } from '../data/achievements';
import { ELECTIONS, PROMISES } from '../data/elections';
import { MILESTONES } from '../data/progression';
import { POLICIES, policyCost } from '../data/policies';
import { milestoneBlurb } from '../data/lands';
import { unlocksAt } from '../data/unlocks';
import { isOpen, opensAt } from '../client/opensAt';
import type { CityStats, ElectionSummary } from '../sim/protocol';
import { formatMonth, START_TICK_OFFSET, TICKS_PER_MONTH } from '../sim/time';
import { plural } from '../sim/words';
import { isPhone, type Game } from '../game';
import { sendOrSay, useGameUpdates } from './hooks';
import { IconCity, IconTrophy } from './icons';
import { percent } from '../data/percent';
import { lifeReady } from '../data/cityLife';
import { FestivalsTab, useFestivals } from './Festivals';
import { PANELS, piece } from './parts';

const BookLink = piece(PANELS, (p) => p.BookLink);
const PaintTab = piece(PANELS, (p) => p.PaintTab);

type Tab = 'progress' | 'paint' | 'policies' | 'festivals' | 'election' | 'achievements';
const TABS: { id: Tab; name: string }[] = [
  { id: 'progress', name: 'Progress' },
  { id: 'paint', name: 'Paint' },
  { id: 'policies', name: 'Policies' },
  { id: 'festivals', name: 'Festivals' },
  { id: 'election', name: 'Election' },
  // (Six in a line, on a phone too: the longest word gave way.)
  { id: 'achievements', name: 'Awards' },
];

const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;

/**
 * May this player name the city? Their own, or the one they host: never a friend's or a neighbour's, a
 * match's or a lesson's, nor a weekly challenge's (its run is played back for everybody).
 */
const mayRename = (game: Game): boolean =>
  !game.readOnly &&
  !game.lessonTown &&
  !game.challengeDef &&
  (!game.match.active || !!game.match.kept) &&
  (!game.net || game.net.session.isHost);

/** The city: milestones reached and next, policies in force, achievements. */
export function CityPanel() {
  const game = useGameUpdates(400);
  const [tab, setTab] = useState<Tab>('progress');
  useFestivals(game, () => setTab('festivals'));
  useEffect(() => {
    if (game.panel === 'city' && cityPart()) setTab('paint');
  });
  if (game.panel !== 'city') return null;
  const st = game.world.stats;
  const k = st.milestone;
  const now = MILESTONES[k]!;
  const next = MILESTONES[k + 1];
  const frac = next ? Math.min(1, (st.peak - now.population) / (next.population - now.population)) : 1;
  return (
    <aside class="advisors city panel" data-testid="city-panel">
      <header>
        <h2>{now.name}</h2>
        <button class="btn icon" aria-label="Close" onClick={() => game.closePanel('city')}>
          ×
        </button>
      </header>
      <nav class="tabs" role="tablist">
        {TABS.filter(
          (t) => (t.id !== 'election' || st.election) && (t.id !== 'festivals' || lifeReady('festivals')),
        ).map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            class={`tab ${tab === t.id ? 'active' : ''}`}
            data-testid={`city-tab-${t.id}`}
            onClick={() => setTab(t.id)}
          >
            {t.name}
          </button>
        ))}
      </nav>
      {/* (Each tab opens at its top: one kept how far down the last had been read.) */}
      <div class="advisors-list" key={tab}>
        {tab === 'progress' && (
          <>
            {mayRename(game) && (
              <label class="city-rename">
                <span>City’s name</span>
                <input
                  key={st.cityName}
                  type="text"
                  maxLength={40}
                  autoComplete="off"
                  defaultValue={st.cityName}
                  data-testid="city-rename"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                    e.stopPropagation();
                  }}
                  onBlur={(e) => {
                    const box = e.target as HTMLInputElement;
                    const name = box.value.trim();
                    if (!name) box.value = st.cityName;
                    else if (name !== st.cityName)
                      void game.dispatch({ type: 'renameCity', name }).then((r) => {
                        if (r.ok) return;
                        box.value = st.cityName;
                        game.toast(r.reason, 'bad');
                      });
                  }}
                />
              </label>
            )}
            <section class="milestone-card">
              <div class="milestone-now">{milestoneBlurb(k, game.world.land)}</div>
              {next ? (
                <>
                  <div class="milestone-bar" aria-label="Progress to the next milestone">
                    <span style={{ width: `${Math.round(frac * 100)}%` }} />
                  </div>
                  <div class="milestone-next">
                    Next: <strong>{next.name}</strong> at {next.population.toLocaleString('en-US')} residents
                  </div>
                  <ul class="unlock-list" data-testid="next-unlocks">
                    {unlocksAt(next.population, !!game.world.stats.war, game.world.land).map((u) => (
                      <li key={u}>{u}</li>
                    ))}
                  </ul>
                </>
              ) : (
                <div class="milestone-next">Every milestone reached.</div>
              )}
            </section>
            <section class="milestone-card">
              <h3>Tourism and trade</h3>
              <dl class="city-stats">
                <dt>Visitors a day</dt>
                <dd data-testid="city-visitors">{st.visitors.toLocaleString('en-US')}</dd>
              </dl>
              <p class="muted">
                Landmarks draw visitors (more with good approval and a tourism campaign); hotels keep them
                overnight, when they spend the most.
              </p>
            </section>
          </>
        )}
        {tab === 'paint' && <PaintTab game={game} />}
        {tab === 'festivals' && <FestivalsTab />}
        {tab === 'policies' && (
          <ul class="policy-list">
            {POLICIES.map((p) => {
              const on = st.policies.includes(p.id);
              const locked = !isOpen(game.world, p.unlockPopulation);
              if (p.scope === 'district') {
                // District-only policies (M21) are set in the Districts panel; say where they're on.
                const where = [...game.world.districts.values()]
                  .filter((d) => d.policies.includes(p.id))
                  .map((d) => d.name);
                return (
                  <li
                    key={p.id}
                    class={`policy ${where.length ? 'on' : ''} ${locked ? 'locked' : ''}`}
                    data-testid={`policy-${p.id}`}
                  >
                    <div class="policy-row">
                      <span class="policy-name">
                        {p.name}
                        <span class="badge">District</span>
                      </span>
                      <span class="policy-cost">Per district</span>
                    </div>
                    <div class="policy-effect">
                      {locked
                        ? `Unlocks at ${opensAt(game.world, p.unlockPopulation).toLocaleString('en-US')} residents. `
                        : ''}
                      {p.effect}{' '}
                      {where.length
                        ? `On in ${where.join(', ')}.`
                        : `Set it on a district in the Districts panel${touchScreen() ? '' : ' (I)'}.`}
                    </div>
                  </li>
                );
              }
              return (
                <li key={p.id} class={`policy ${on ? 'on' : ''} ${locked ? 'locked' : ''}`}>
                  <label>
                    <input
                      type="checkbox"
                      checked={on}
                      disabled={locked}
                      data-testid={`policy-${p.id}`}
                      onChange={(e) =>
                        void sendOrSay(game, {
                          type: 'setPolicy',
                          id: p.id,
                          on: (e.target as HTMLInputElement).checked,
                        })
                      }
                    />
                    <span class="policy-name">{p.name}</span>
                    <span class="policy-cost">
                      {p.costBase || p.costPerResident ? `${money(policyCost(p, st.population))}/mo` : 'Free'}
                    </span>
                  </label>
                  <div class="policy-effect">
                    {locked
                      ? `Unlocks at ${opensAt(game.world, p.unlockPopulation).toLocaleString('en-US')} residents. `
                      : ''}
                    {p.effect}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {tab === 'election' && st.election && <ElectionTab game={game} st={st} e={st.election} />}
        {tab === 'achievements' && lifeReady('stickers') && <BookLink game={game} />}
        {tab === 'achievements' && (
          <ul class="achievement-list" data-testid="achievements">
            {ACHIEVEMENTS.map((a) => {
              const got = st.achievements[a.id] !== undefined;
              return (
                <li key={a.id} class={`achievement ${got ? 'got' : ''}`}>
                  <IconTrophy width={20} height={20} />
                  <div>
                    <strong>{a.name}</strong>
                    <div class="muted">{a.blurb}</div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}

/** The next vote: when, how it looks, the campaign's promises, and the last result and its term. */
function ElectionTab({ game, st, e }: { game: Game; st: CityStats; e: ElectionSummary }) {
  const voteTick = e.nextMonth * TICKS_PER_MONTH - START_TICK_OFFSET;
  const months = Math.max(0, Math.ceil(e.monthsToVote - 1e-6));
  const winning = e.projected >= 0.5;
  const made = new Map(e.promises.map((p) => [p.id, p.kept]));
  const full = e.promises.length >= ELECTIONS.maxPromises;
  const opens = Math.max(0, months - ELECTIONS.campaign);
  return (
    <>
      <section class="milestone-card" data-testid="election-card">
        <h3>
          Next vote: {formatMonth(voteTick)} <span class="muted">(in {plural(months, 'month')})</span>
        </h3>
        <div class="vote-bar" aria-label="Projected vote share">
          <span class={winning ? 'win' : 'lose'} style={{ width: percent(e.projected) }} />
          <i aria-hidden="true" />
        </div>
        <div class="milestone-next" data-testid="election-projected">
          If the vote were today: <strong>{percent(e.projected)}</strong> —{' '}
          {winning ? 'you would win' : 'you would lose'}.
        </div>
        <p class="muted">
          Voters mostly follow approval (now {percent(st.approval)}; {percent(ELECTIONS.neutralApproval)} is
          an even race). Each promise kept adds {Math.round(ELECTIONS.kept * 100)} points on the day; each
          broken one costs {Math.round(-ELECTIONS.broken * 100)}.
        </p>
      </section>
      <section class="milestone-card">
        <h3>Promises</h3>
        <p class="muted">
          {e.campaign
            ? `The campaign is on: make up to ${ELECTIONS.maxPromises}. Each is judged against where the city stands when you make it.`
            : `Promises open ${ELECTIONS.campaign} months before the vote (in ${plural(opens, 'month')}).`}
        </p>
        <ul class="policy-list promise-list">
          {PROMISES.map((p) => {
            const on = made.has(p.id);
            const kept = made.get(p.id);
            return (
              <li key={p.id} class={`policy ${on ? 'on' : ''} ${!e.campaign ? 'locked' : ''}`}>
                <label>
                  <input
                    type="checkbox"
                    checked={on}
                    disabled={!e.campaign || (!on && full)}
                    data-testid={`promise-${p.id}`}
                    onChange={(ev) =>
                      void game
                        .dispatch({
                          type: 'promise',
                          promise: p.id,
                          on: (ev.target as HTMLInputElement).checked,
                        })
                        .then((r) => {
                          if (!r.ok) game.toast(r.reason, 'bad');
                        })
                    }
                  />
                  <span class="policy-name">{p.text}</span>
                  {on && (
                    <span
                      class={`promise-state ${kept ? 'kept' : 'not'}`}
                      data-testid={`promise-state-${p.id}`}
                    >
                      {kept ? '✓ On track' : '✗ Not yet'}
                    </span>
                  )}
                </label>
                <div class="policy-effect">{p.test}</div>
              </li>
            );
          })}
        </ul>
      </section>
      {(e.term || e.last) && (
        <section class="milestone-card" data-testid="election-last">
          <h3>Last election</h3>
          {e.last && (
            <p>
              {formatMonth(e.last.tick)}: {e.last.won ? 'won' : 'lost'} with {percent(e.last.share)}.
              {e.last.promises.length > 0 &&
                ` Promises: ${e.last.promises
                  .map(
                    (p) =>
                      `${PROMISES.find((d) => d.id === p.id)?.text ?? p.id} (${p.kept ? 'kept' : 'broken'})`,
                  )
                  .join(', ')}.`}
            </p>
          )}
          {e.term &&
            (e.term.won ? (
              <p class="muted">
                Goodwill until {formatMonth(e.term.until)}: approval +{Math.round(ELECTIONS.honeymoon * 100)}{' '}
                points.
              </p>
            ) : (
              <p class="note warn">
                The council blocks tax rises and new loans until {formatMonth(e.term.until)}.
              </p>
            ))}
        </section>
      )}
    </>
  );
}

/** Top-bar button for the city panel. */
export function CityButton() {
  const game = useGameUpdates(500);
  const got = Object.keys(game.world.stats.achievements).length;
  const e = game.world.stats.election;
  const vote = e?.campaign ? ` · Election in ${plural(Math.max(1, Math.ceil(e.monthsToVote)), 'month')}` : '';
  return (
    <button
      class={`btn icon city-btn ${game.panel === 'city' ? 'active' : ''} ${e?.campaign ? 'campaign' : ''}`}
      data-testid="open-city"
      title={`City: progress, policies, elections and achievements (P) · ${got} of ${ACHIEVEMENTS.length} achievements${vote}`}
      aria-label="City"
      data-name="City"
      onClick={() => game.openPanel('city')}
    >
      <IconCity />
    </button>
  );
}

/** How long a milestone's card stays once it is in sight (ms). */
const CELEBRATE_MS = 10_000;
/** The most it lists of what is new. */
const MOST_NEW = 8;
/**
 * What has the place first: a warning about money, a battle (its bar, or its map, which stands in for the bar
 * and is where the orders are given), a bomb on its way, and on a phone whatever is open.
 */
const BEFORE_IT =
  '.banner, .battle-bar, .battle-map, .atom-countdown, .cleanup-bar, .modal-backdrop, .fallen, .atom-after';

/**
 * A small card when the city reaches a milestone: its name, a line about it, what it unlocked, and a × to put it
 * away. It goes by itself, and waits its turn: never over a warning, the tutorial's card or the tools (on a
 * phone it stands in the column under the top bar with them, `UnderBar`).
 */
export function MilestoneBanner() {
  const game = useGameUpdates(250);
  const c = game.celebration;
  const busy =
    c !== null &&
    (!!document.querySelector(`#ui :is(${BEFORE_IT})`) ||
      !!game.screen ||
      (isPhone() && !!(game.panel || game.selected || game.popup || game.question)));
  useEffect(() => {
    if (c === null || busy) return;
    const timer = setTimeout(() => game.dismissCelebration(), CELEBRATE_MS);
    return () => clearTimeout(timer);
  }, [c, busy]);
  if (c === null || busy) return null;
  const m = MILESTONES[c]!;
  // (The City panel has the whole list; a town's twelve made a column as high as a phone held sideways.)
  const all = unlocksAt(m.population, !!game.world.stats.war, game.world.land);
  const some = all.length > MOST_NEW ? all.slice(0, MOST_NEW - 1) : all;
  return (
    <div
      class="milestone-banner panel"
      data-testid="milestone-banner"
      role="status"
      onClick={() => game.dismissCelebration()}
    >
      <div class="confetti" aria-hidden="true">
        {Array.from({ length: 18 }, (_, i) => (
          <span key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 6) * 0.15}s` }} />
        ))}
      </div>
      <button class="btn icon milestone-close" aria-label="Close" data-testid="milestone-close">
        ×
      </button>
      <div class="milestone-kicker">{m.population.toLocaleString('en-US')} residents</div>
      <h2>{m.name}!</h2>
      <p>{milestoneBlurb(c, game.world.land)}</p>
      <ul class="milestone-new" aria-label="Unlocked">
        {some.map((u) => (
          <li key={u}>{u}</li>
        ))}
        {some.length < all.length && <li>and {all.length - some.length} more</li>}
      </ul>
    </div>
  );
}
