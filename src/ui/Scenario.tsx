import { percentPoints } from '../data/percent';
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { SCENARIO, SCENARIOS, type GoalMeasure, type ScenarioDef } from '../data/scenarios';
import { loadProgress, type ScenarioBest } from '../client/scenarioProgress';
import { prefersReducedMotion } from '../client/settings';
import { touchScreen, touchWords } from '../client/touchWords';
import type { ScenarioSummary } from '../sim/systems/scenario';
import { formatMoney, useGame, useGameUpdates } from './hooks';
import { ChallengeEnd, ChallengeFacts } from './Challenge';
import { weekName } from './menus/ChallengeCard';
import { IconBack, IconTick, IconTrophy } from './icons';
import { MenuScreen } from './menus/kit';
import {
  SCENARIO_KINDS,
  goalParts,
  goalStanding,
  kindOf,
  nextTown,
  rulesMet,
  type Win,
} from './menus/scenarioCards';
import {
  IconBan,
  IconBulb,
  IconClock,
  IconStar,
  KIND_ICON,
  goalIcon,
  scenarioBadge,
} from './menus/scenarioIcons';
import { uiRem, type Game } from '../game';
import { goTo } from '../client/goTo';

/** The scenario this city plays: a weekly challenge's own definition (M44), or one of the scenarios. */
function playedDef(game: Game, id: string): ScenarioDef | undefined {
  return game.challengeDef ?? SCENARIO.get(id);
}

/**
 * Scenarios (M18): the scenario screen off the main menu, the brief when one begins, the goals
 * panel and its top-bar button, and the win or lose screen. Their look is the menu refresh's
 * (docs/plans/menu-refresh.md), in styles/menus/scenarios.css.
 */

const base = import.meta.env.BASE_URL;
const pictureOf = (id: string) => `${base}scenarios/${id}.jpg`;

/** One to three stars, gold for those earned. */
export function Stars({ n, big = false }: { n: number; big?: boolean }) {
  return (
    <span class={`stars mstars ${big ? 'big' : ''}`} role="img" aria-label={`${n} of 3 stars`}>
      {[0, 1, 2].map((k) => (
        <IconStar key={k} class={k < n ? 'on' : ''} />
      ))}
    </span>
  );
}

export function monthsText(m: number): string {
  const n = Math.max(0, Math.round(m));
  if (n >= 24 && n % 12 === 0) return `${n / 12} years`;
  return `${n} month${n === 1 ? '' : 's'}`;
}

/** A goal's value as the panel shows it. */
export function goalValueText(measure: GoalMeasure, v: number): string {
  switch (measure) {
    case 'treasury':
    case 'income':
    case 'spending':
    case 'net':
      return formatMoney(v);
    case 'approval':
    case 'unemployment':
    case 'crime':
      return percentPoints(v);
    case 'pollution':
      return percentPoints(v, 1);
    case 'traffic':
      return `${v.toFixed(1)} min`;
    case 'project':
    case 'election':
      return v >= 1 ? 'Done' : 'Not yet';
    // The war scenarios (M39).
    case 'standing':
      return percentPoints(v);
    case 'waves':
      return `${Math.round(v)} fought off`;
    case 'warWon':
      return v >= 1 ? 'Won' : 'Not yet';
    case 'liberated':
      return v >= 1 ? 'Freed' : 'Not yet';
    case 'districtsLost':
      return v >= 1 ? `${Math.round(v)} occupied` : 'None';
    default:
      return Math.round(v).toLocaleString('en-US');
  }
}

/** What it takes to win: each goal as a picture, a figure and a few words. */
function GoalTiles({ def }: { def: ScenarioDef }) {
  return (
    <ul class="scen-goals" data-testid="scenario-goals">
      {def.goals.map((g) => {
        const { figure, words, hold } = goalParts(g);
        const Pic = goalIcon(g.measure);
        return (
          <li key={g.label}>
            <span class="scen-goal-pic" aria-hidden="true">
              <Pic />
            </span>
            {/* Read out as the sentence the goals panel uses; seen as a figure and what it counts. */}
            <span class="scen-read">{g.label}</span>
            <span class="scen-goal-text" aria-hidden="true">
              <strong class={/\d/.test(figure) ? '' : 'wordy'}>{figure}</strong>
              {words && <span>{words}</span>}
              {hold > 1 && <em>{hold} months in a row</em>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** What isn't allowed. */
function Limits({ def }: { def: ScenarioDef }) {
  if (def.limits.length === 0) return null;
  return (
    <ul class="scen-limits" data-testid="scenario-limits" aria-label="Limits">
      {def.limits.map((l) => (
        <li key={l.label}>
          <IconBan />
          {l.label}
        </li>
      ))}
    </ul>
  );
}

/**
 * What each star takes, a star to a row: they are won in any order, so no row counts the ones above it.
 * With a win, the rows it won are gold and ticked, and the others empty.
 */
function StarRows({ def, win }: { def: ScenarioDef; win?: Win }) {
  const met = win ? [true, ...rulesMet(def, win)] : [];
  const rows = ['Every goal met in time', def.stars[0].label, def.stars[1].label];
  return (
    <ul class="scen-stars">
      {rows.map((label, k) => {
        const got = met[k];
        return (
          <li key={label} class={got === undefined ? '' : got ? 'got' : 'missed'}>
            <span class="mstars" aria-hidden="true">
              <IconStar class={got ? 'on' : ''} />
            </span>
            <span class="scen-read">
              {got === undefined ? 'A star for: ' : got ? 'Star won: ' : 'Star not won: '}
            </span>
            <span>{label}</span>
            {got && (
              <span class="scen-tick" aria-hidden="true">
                <IconTick />
              </span>
            )}
          </li>
        );
      })}
      {/* A win from before the game kept which rules it met. */}
      {win && met[1] === undefined && <li class="scen-star-note">You won one of these last two.</li>}
    </ul>
  );
}

/** What a scenario asks, for its card and its brief: the goals, the time, the limits and the stars. */
function ScenarioFacts({ def, win }: { def: ScenarioDef; win?: Win }) {
  return (
    <>
      <div class="scen-row">
        <h3>Goals</h3>
        <span class="scen-time">
          <IconClock />
          {monthsText(def.months)} to win
        </span>
      </div>
      <GoalTiles def={def} />
      <Limits def={def} />
      <h3>A star for each</h3>
      <StarRows def={def} win={win} />
    </>
  );
}

/** Whether the picked scenario opens in the list itself: a phone or a tablet held upright, a thin window. */
function opensInList(): boolean {
  return uiRem() < (window.innerWidth <= window.innerHeight ? 62 : 36);
}

/** The scenario screen: every town on its shelf with the stars won there, and the one picked, big. */
export function ScenarioScreen() {
  const game = useGame();
  const [progress] = useState(loadProgress);
  const suggested = nextTown((s) => !!progress[s]);
  const [id, setId] = useState(() => {
    const pick = new URLSearchParams(location.search).get('pick');
    return pick && SCENARIO.has(pick) ? pick : suggested;
  });
  // In the list the picked one opens at a press: until then it's marked, with the others around it.
  const [open, setOpen] = useState(false);
  const [inList, setInList] = useState(opensInList);
  useEffect(() => {
    const f = () => setInList(opensInList());
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, []);
  const def = SCENARIO.get(id)!;
  const best = progress[def.id];
  const mine = SCENARIOS.filter((s) => progress[s.id]);
  const stars = mine.reduce((n, s) => n + progress[s.id]!.stars, 0);
  const opened = inList && open;

  // The picked card is brought into sight on opening the screen; opening one in the list, the page stays
  // under the finger (the one that closed above it took its room away) and then glides to it.
  const list = useRef<HTMLDivElement>(null);
  const from = useRef<number | null>(null);
  useLayoutEffect(() => {
    const card = list.current?.querySelector<HTMLElement>(`[data-scenario="${id}"]`);
    // What scrolls: the list itself beside the picked one, or the whole body with it inside.
    const box = inList ? list.current?.parentElement : list.current;
    if (!card || !box) return;
    const top = (el: Element = card) => el.getBoundingClientRect().top - box.getBoundingClientRect().top;
    // Where to stop: at its shelf's heading when that's right above it, else in the gap over the card, so
    // the top edge never cuts a heading in half.
    const head = card.closest('.scen-shelf')!.querySelector('h3')!;
    const first = top() - top(head) < head.offsetHeight + 24;
    const stop = () => (first ? top(head) - 12 : top() - 8);
    const was = from.current;
    from.current = null;
    if (was !== null) {
      if (!inList) return;
      box.scrollTop += top() - was;
      if (opened || top() < 0)
        box.scrollTo({
          top: box.scrollTop + stop(),
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        });
    } else if (top() + card.offsetHeight > box.clientHeight) {
      // Its whole shelf from the heading down, if the card is still in sight then.
      const shelf = top(head) - 12;
      box.scrollTop += top() + card.offsetHeight - shelf <= box.clientHeight ? shelf : stop();
    }
  }, [id, inList, opened]);
  const pick = (next: string, el: HTMLElement) => {
    // Beside the list there is nothing to close; in it a second press on the open one folds it away.
    if (next === id && !inList) return;
    const box = list.current?.parentElement;
    from.current = box ? el.getBoundingClientRect().top - box.getBoundingClientRect().top : null;
    setOpen(next !== id || !open);
    setId(next);
  };

  const facts = (
    <div class="scen-facts" key={def.id}>
      <p class="scen-lead">{def.blurb}</p>
      <ScenarioFacts def={def} win={best} />
      <h3 class="scen-story-head">The story</h3>
      <p class="scen-story">{def.brief}</p>
    </div>
  );
  return (
    <MenuScreen
      icon={IconTrophy}
      tint="blue"
      title="Scenarios"
      note={`${mine.length} of ${SCENARIOS.length} won on this device`}
      testid="scenario-screen"
      size="l"
      class={`scenario-screen ${inList ? 'in-list' : ''}`}
      back={() => game.closeScreen()}
      aside={
        <span
          class="scen-total"
          role="img"
          data-testid="scenario-stars"
          aria-label={`${stars} of ${SCENARIOS.length * 3} stars`}
        >
          <IconStar class="on" />
          <b>{stars}</b>
          <span>/ {SCENARIOS.length * 3}</span>
        </span>
      }
      foot={
        <button
          class="mbtn primary"
          data-testid="scenario-play"
          onClick={() => {
            goTo(`${location.pathname}?scenario=${encodeURIComponent(def.id)}`);
          }}
        >
          <span>Play {def.name}</span>
        </button>
      }
    >
      <div class="scen-list" ref={list} role="group" aria-label="Scenarios">
        {SCENARIO_KINDS.map((k) => {
          const Pic = KIND_ICON[k.id];
          return (
            <section key={k.id} class="scen-shelf" data-kind={k.id}>
              <h3>
                <Pic />
                {k.name}
              </h3>
              <ul>
                {SCENARIOS.filter((s) => kindOf(s.id) === k.id).map((s) => {
                  const on = s.id === id;
                  return (
                    <li key={s.id} data-scenario={s.id} class={on && opened ? 'open' : ''}>
                      <ScenarioCard
                        def={s}
                        best={progress[s.id]}
                        on={on}
                        big={on && opened}
                        opens={inList}
                        flag={
                          inList && s.id === suggested && !(on && opened)
                            ? mine.length
                              ? 'Next'
                              : 'Start here'
                            : undefined
                        }
                        onPick={pick}
                      />
                      {on && opened && (
                        <div role="region" aria-label={s.name} data-testid="scenario-detail">
                          {facts}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
      {!inList && (
        <div
          class="scen-detail"
          role="region"
          aria-label={def.name}
          tabIndex={0}
          data-testid="scenario-detail"
          data-kind={kindOf(def.id)}
          data-goals={def.goals.length}
          key={def.id}
        >
          <div class="scen-hero">
            <img
              data-testid="scenario-picture"
              src={pictureOf(def.id)}
              alt={`${def.name}: the starting city`}
              draggable={false}
            />
            <HeroText def={def} best={best} />
          </div>
          {facts}
        </div>
      )}
    </MenuScreen>
  );
}

/** The badge, name and best result over the picture of the one picked. */
function HeroText({ def, best }: { def: ScenarioDef; best: ScenarioBest | undefined }) {
  const Badge = scenarioBadge(def.id) ?? IconTrophy;
  return (
    <span class="scen-hero-text">
      <span class="scen-badge" aria-hidden="true">
        <Badge />
      </span>
      <span class="scen-hero-name">
        <strong role="heading" aria-level={3}>
          {def.name}
        </strong>
        {best && (
          <span data-testid="scenario-best">
            Best: <Stars n={best.stars} /> in {monthsText(best.months)}
          </span>
        )}
      </span>
    </span>
  );
}

/** One town on its shelf: its picture, its badge, its name and the stars won there. */
function ScenarioCard(p: {
  def: ScenarioDef;
  best: ScenarioBest | undefined;
  on: boolean;
  /** Opened in the list: the picture as wide as the screen, with the name on it. */
  big: boolean;
  /** Whether pressing it opens it in the list (else it's shown beside). */
  opens: boolean;
  /** The one to play next says so. */
  flag?: string;
  onPick: (id: string, el: HTMLElement) => void;
}) {
  const { def, best, on, big, flag } = p;
  const Badge = scenarioBadge(def.id) ?? IconTrophy;
  return (
    <button
      class={`mpick scen-card ${on ? 'active' : ''} ${big ? 'big' : ''}`}
      aria-pressed={on}
      aria-expanded={p.opens ? big : undefined}
      aria-label={`${def.name}, ${best ? `${best.stars} of 3 stars` : 'not won yet'}${flag ? `, ${flag.toLowerCase()}` : ''}`}
      data-testid={`scenario-${def.id}`}
      onClick={(e) => p.onPick(def.id, e.currentTarget as HTMLElement)}
    >
      <span class="mpick-pic">
        <img
          src={pictureOf(def.id)}
          alt=""
          loading="lazy"
          draggable={false}
          data-testid={big ? 'scenario-picture' : undefined}
        />
        {big ? (
          <HeroText def={def} best={best} />
        ) : (
          <span class="scen-badge" aria-hidden="true">
            <Badge />
          </span>
        )}
        {flag ? (
          <span class="scen-flag">{flag}</span>
        ) : (
          on &&
          !big && (
            <span class="mpick-tick" aria-hidden="true">
              <IconTick />
            </span>
          )
        )}
        {big && (
          <span class="scen-fold" aria-hidden="true">
            <IconBack />
          </span>
        )}
      </span>
      {!big && (
        <span class="mpick-text">
          <Stars n={best?.stars ?? 0} />
          <strong>{def.name}</strong>
        </span>
      )}
    </button>
  );
}

/** A card over the city (the brief, the end): a lid with the town's picture, a body, and its buttons. */
function CityCard(p: {
  testid: string;
  kicker: string;
  title: string;
  /** Whose picture the lid wears; without one it is the menus' own lid. */
  picture?: string;
  class?: string;
  foot: ComponentChildren;
  children: ComponentChildren;
}) {
  return (
    <div class="modal-backdrop scen-over" data-testid={p.testid}>
      <div
        class={`mscreen mscreen-s scen-citycard ${p.class ?? ''}`}
        data-tint="blue"
        data-kind={p.picture && kindOf(p.picture)}
      >
        {p.picture ? (
          <header class="scen-lid">
            <img src={pictureOf(p.picture)} alt="" draggable={false} />
            <div>
              <p class="scen-kicker">{p.kicker}</p>
              <h2>{p.title}</h2>
            </div>
          </header>
        ) : (
          <header class="mscreen-head">
            <span class="mscreen-badge" aria-hidden="true">
              <IconTrophy />
            </span>
            <div class="mscreen-title">
              <h2>{p.title}</h2>
              <p>{p.kicker}</p>
            </div>
          </header>
        )}
        <div class="mscreen-body">{p.children}</div>
        <footer class="mscreen-foot">{p.foot}</footer>
      </div>
    </div>
  );
}

/** The brief when a scenario begins: the situation, the goals, the limits and the time. */
export function ScenarioBrief() {
  const game = useGameUpdates(250);
  const sc = game.world.stats.scenario;
  const def = sc ? playedDef(game, sc.id) : undefined;
  const challenge = game.challengeDef;
  if (!game.scenarioBrief || !def) return null;
  return (
    <CityCard
      testid="scenario-brief"
      kicker={challenge ? `This week’s challenge · ${weekName(challenge.week)}` : 'Scenario'}
      title={def.name}
      picture={challenge ? undefined : def.id}
      foot={
        <button
          class="mbtn primary"
          data-testid="scenario-begin"
          onClick={() => {
            game.scenarioBrief = false;
            game.setSpeed(1);
            game.notify();
          }}
        >
          Begin
        </button>
      }
    >
      <div class="scen-facts">
        <p class="scen-lead">{def.brief}</p>
        {challenge ? <ChallengeFacts def={challenge} /> : <ScenarioFacts def={def} />}
        {def.hints.length > 0 && (
          <ul class="scen-hints" aria-label="Tips">
            {def.hints.map((h) => (
              <li key={h}>
                <IconBulb />
                <span>{touchScreen() ? touchWords(h) : h}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </CityCard>
  );
}

/** In a scenario, the city's name in the top bar opens the goals panel and says how it's going. */
export function GoalsButton() {
  const game = useGameUpdates(500);
  const st = game.world.stats;
  const sc = st.scenario;
  if (!sc) return null;
  const met = sc.goals.filter((g) => goalStanding(g, sc.status).done).length;
  const when =
    sc.status === 'won' ? 'won' : sc.status === 'lost' ? 'lost' : `${Math.ceil(sc.monthsLeft)} mo left`;
  return (
    <button
      class={`stat stat-btn goals-btn ${game.panel === 'goals' ? 'active' : ''} ${sc.status}`}
      data-testid="open-goals"
      title={game.challengeDef ? 'Challenge goals and score (G)' : 'Scenario goals (G)'}
      onClick={() => game.openPanel('goals')}
    >
      <span class="city">{st.cityName}</span>
      <span class="sub">
        <span class="goals-text">
          Goals {met}/{sc.goals.length} · {when}
        </span>
        {sc.status === 'won' && <Stars n={sc.stars} />}
      </span>
      {/* A phone held sideways has no room for the name and that line: a label and the count, as
          the bar's other figures are (main.css shows these two there, and hides the rest). */}
      <span class="label goals-label">Goals</span>
      <span class="value goals-count">
        {sc.status === 'won' ? 'Won' : sc.status === 'lost' ? 'Lost' : `${met}/${sc.goals.length}`}
      </span>
    </button>
  );
}

/**
 * Each goal against its target: how near its value is, what it stands at now and, once that's right, the
 * months it has held of those it must. Only a goal that has held long enough is ticked.
 */
function GoalRows({ sc, testid }: { sc: ScenarioSummary; testid?: string }) {
  return (
    <ul class="scen-progress">
      {sc.goals.map((g) => {
        const Pic = goalIcon(g.measure);
        const { done, held, along } = goalStanding(g, sc.status);
        return (
          <li key={g.label} class={done ? 'met' : ''} data-testid={testid}>
            <span class="scen-goal-pic" aria-hidden="true">
              {done ? <IconTick /> : <Pic />}
            </span>
            <span class="scen-progress-text">
              <strong>
                {g.label}
                {done ? (
                  <span class="scen-read"> (met)</span>
                ) : (
                  sc.status === 'lost' && <span class="scen-read"> (not met)</span>
                )}
              </strong>
              {g.met && !done ? (
                // The value is right: a block for each month it must hold, the one running now tinted.
                <span class="scen-bar months" aria-hidden="true">
                  {Array.from({ length: g.hold }, (_, k) => (
                    <span
                      key={k}
                      class={k < held ? 'on' : k === held && sc.status === 'playing' ? 'now' : ''}
                    />
                  ))}
                </span>
              ) : (
                <span class="scen-bar" aria-hidden="true">
                  {along > 0 && <span style={{ width: `${done ? 100 : Math.round(along * 100)}%` }} />}
                </span>
              )}
              <small>
                <span>Now {goalValueText(g.measure, g.value)}</span>
                {g.hold > 1 && (
                  <b>
                    held {held} of {g.hold} months
                  </b>
                )}
              </small>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** A won scenario's win, with which star rules it met when this device kept that. */
function winOf(sc: ScenarioSummary): Win {
  const best = loadProgress()[sc.id];
  const same = best?.stars === sc.stars && Math.abs(best.months - sc.monthsTaken) < 0.06;
  return { stars: sc.stars, months: sc.monthsTaken, rules: same ? best.rules : undefined };
}

/** The goals panel: each goal against its target, how long it has held, and the clock. */
export function GoalsPanel() {
  const game = useGameUpdates(400);
  const sc = game.world.stats.scenario;
  const def = sc ? playedDef(game, sc.id) : undefined;
  if (game.panel !== 'goals' || !sc || !def) return null;
  return (
    <aside class="advisors goals panel" data-testid="goals-panel">
      <header>
        <h2>{def.name}</h2>
        <button class="btn icon" aria-label="Close" onClick={() => game.closePanel('goals')}>
          ×
        </button>
      </header>
      <div class="advisors-list scen-look" data-kind={game.challengeDef ? undefined : kindOf(def.id)}>
        <div class={`scen-clock ${sc.status}`} data-testid="goals-time">
          {sc.status === 'won' ? <IconTrophy /> : <IconClock />}
          <span>
            <strong>
              {sc.status === 'playing'
                ? `${monthsText(sc.monthsLeft)} left`
                : sc.status === 'won'
                  ? `Won in ${monthsText(sc.monthsTaken)}`
                  : 'The scenario is over'}
            </strong>
            <small>
              {sc.status === 'playing' ? 'Meet every goal at once, as a month closes.' : 'The city plays on.'}
            </small>
          </span>
          {sc.status === 'won' && !sc.challenge && <Stars n={sc.stars} />}
        </div>
        {sc.challenge && (
          <p class="challenge-now" data-testid="goals-score">
            {sc.challenge.final ? 'Score' : 'Score so far'}:{' '}
            <strong>{sc.challenge.score.toLocaleString('en-US')}</strong>
          </p>
        )}
        {/* The end card came once, and the score is posted from it. */}
        {game.scoreToPost && (
          <button class="btn active" data-testid="goals-post" onClick={() => game.openChallengeEnd()}>
            Post score
          </button>
        )}
        <GoalRows sc={sc} testid="goal" />
        <Limits def={def} />
        {!sc.challenge && (
          <>
            <h3>A star for each</h3>
            <StarRows def={def} win={sc.status === 'won' ? winOf(sc) : undefined} />
          </>
        )}
      </div>
    </aside>
  );
}

const LOST: Record<string, string> = {
  time: 'Time ran out before every goal was met.',
  bankrupt: 'The city went bankrupt.',
  election: 'The voters chose someone else.',
};

/** The win or lose screen. */
export function ScenarioEnd() {
  const game = useGameUpdates(250);
  const end = game.scenarioEnd;
  const sc = game.world.stats.scenario;
  // A weekly challenge (M44) ends on a card of its own: the score, and posting it.
  if (game.challengeDef) return <ChallengeEnd />;
  const def = sc ? SCENARIO.get(sc.id) : undefined;
  if (!end || !def) return null;
  const progress = end.won ? loadProgress() : {};
  const next = SCENARIO.get(nextTown((s) => !!progress[s], def.id))!;
  const keep = (
    <button
      class="mbtn quiet"
      data-testid="scenario-keep"
      onClick={() => {
        game.scenarioEnd = null;
        game.notify();
      }}
    >
      Keep playing
    </button>
  );
  // The next step is the big button: on to another town after a win, another go after a loss.
  const retry = (
    <button
      class={`mbtn ${end.won ? '' : 'primary'}`}
      data-testid="scenario-retry"
      onClick={() => {
        goTo(`${location.pathname}?scenario=${encodeURIComponent(def.id)}`);
      }}
    >
      Try again
    </button>
  );
  const more = (
    <button
      class={`mbtn ${end.won ? 'primary' : ''}`}
      data-testid="scenario-more"
      onClick={() => {
        goTo(`${location.pathname}?screen=scenarios&pick=${encodeURIComponent(end.won ? next.id : def.id)}`);
      }}
    >
      <span>{end.won ? `Next: ${next.name}` : 'Scenarios'}</span>
    </button>
  );
  return (
    <CityCard
      testid="scenario-end"
      kicker={def.name}
      title={end.won ? 'Scenario won!' : 'Scenario lost'}
      picture={def.id}
      class={end.won ? 'won' : 'lost'}
      foot={
        end.won ? (
          <>
            {keep}
            {retry}
            {more}
          </>
        ) : (
          <>
            {keep}
            {more}
            {retry}
          </>
        )
      }
    >
      <div class="scen-facts">
        {end.won ? (
          <>
            <Stars n={end.stars} big />
            <p class="scen-lead">Won in {monthsText(end.months)}.</p>
            <StarRows def={def} win={end} />
          </>
        ) : (
          <>
            <p class="scen-lead">{LOST[end.reason] ?? 'The scenario is over.'}</p>
            {sc && <GoalRows sc={sc} />}
          </>
        )}
      </div>
    </CityCard>
  );
}
