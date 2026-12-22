import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  bestOnDevice,
  CHALLENGE_PAGE,
  checkBoard,
  groupCode,
  handChallenge,
  loadGroups,
  newGroupCode,
  saveGroups,
  timeLeftWords,
  type BoardRow,
  type BoardView,
  type ChallengeNow,
} from '../client/challenge';
import { presetSource } from '../client/mapModel';
import { listSlots, type SlotInfo } from '../client/saves';
import { loadProfile, saveProfile } from '../client/profile';
import {
  challengeMaxScore,
  challengeWords,
  SCORE,
  TWIST_INFO,
  type ChallengeDef,
  type ChallengeTwist,
} from '../data/challenges';
import type { GoalMeasure } from '../data/scenarios';
import { MAP_PRESETS } from '../data/world';
import { isPhone } from '../game';
import { monthsText } from './Scenario';
import { useGame, useGameUpdates } from './hooks';
import {
  IconAlert,
  IconBolt,
  IconBus,
  IconCamera,
  IconCloud,
  IconCompass,
  IconHouse,
  IconLand,
  IconMoney,
  IconRoad,
  IconShield,
  IconSun,
  IconTornado,
  IconTrain,
  IconTrophy,
} from './icons';
import {
  IconAdd,
  IconCase,
  IconClock,
  IconCopy,
  IconCrown,
  IconPeople,
  IconPlay,
  IconSmile,
} from './menus/challengeIcons';
import { Empty, Field, MenuScreen, More, Tabs } from './menus/kit';
import { MapStage } from './menus/MapStage';

/**
 * The weekly challenge (M44): its entry on the main menu, its screen (the challenge, Play, the board:
 * this week, friends and last week, with Watch beside each kept run), the score in a challenge city and
 * its end card (Post score, Try again), and the bar while watching someone's run.
 */

const fmt = (n: number) => n.toLocaleString('en-US');

/** The week as players count it (the first challenge is week 1). */
export const weekName = (week: number) => `Week ${week + 1}`;

/** Milliseconds left in the week by the board's clock, kept fresh every second. */
function useTimeLeft(now: ChallengeNow | null): number | null {
  const [, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);
  return now ? now.end - (Date.now() + now.offset) : null;
}

let refreshedAt = -Infinity;
/** Answers missed in a row: each makes the wait before asking again longer. */
let missed = 0;

/**
 * This week's challenge, asked of the board when the screen opens and again once the week is over (the
 * new challenge arrives with Monday, Adelaide time).
 */
function useChallengeNow(): { now: ChallengeNow | null; left: number | null } {
  const game = useGameUpdates(500);
  const now = game.challengeNow;
  const left = useTimeLeft(now);
  const ask = () => {
    refreshedAt = performance.now();
    void game.refreshChallenge();
  };
  useEffect(() => {
    if (performance.now() - refreshedAt >= 2000) ask();
  }, []);
  // Opened offline, it asks once the connection is back.
  useEffect(() => {
    addEventListener('online', ask);
    return () => removeEventListener('online', ask);
  }, []);
  // No answer (a slow connection, a page busy past the request's time): the generator's challenge is
  // shown meanwhile, and the board asked again after 10 s, 20 s, 40 s, at most every two minutes.
  useEffect(() => {
    if (now?.online) missed = 0;
    if (!now || now.online || !game.challenges.online || navigator.onLine === false) return;
    const t = setTimeout(ask, Math.min(120_000, 10_000 * 2 ** missed++));
    return () => clearTimeout(t);
  }, [now]);
  // Once the week is over, asked again every few seconds until the board has the new one.
  const over = left !== null && left <= 0;
  useEffect(() => {
    if (over && performance.now() - refreshedAt > 4000) ask();
  }, [over ? Math.floor(performance.now() / 5000) : -1]);
  return { now, left };
}

/**
 * The main menu's card for the week (Menu tidy): the challenge's name, the time left and the top
 * score, under the main buttons rather than one of them. Clicking it opens the challenge.
 */
export function ChallengeMenuCard() {
  const game = useGame();
  const { now, left } = useChallengeNow();
  const going = left !== null && left > 0;
  return (
    <button
      class="menu-card"
      data-testid="main-challenge"
      title="The same challenge for everyone this week: play it as often as you like, your best score counts"
      onClick={() => game.openScreen('challenge')}
    >
      <IconTrophy class="menu-card-icon" />
      <span class="menu-card-text" data-testid="main-challenge-line">
        {now ? (
          <>
            <b>This week:</b> {now.def.name}
            {` · ${going ? `${timeLeftWords(left!)} left` : 'a new one is coming'}`}
            {now.top ? ` · top score ${fmt(now.top.score)}` : ''}
          </>
        ) : (
          <>
            <b>Weekly challenge:</b> a new one every Monday
          </>
        )}
      </span>
      <span class="menu-card-go" aria-hidden="true">
        ›
      </span>
    </button>
  );
}

/** A goal in big and small: "1,500" over "residents", "52 %" "or more" over "approval" (null: only its label). */
export function goalParts(label: string): { big: string; tail: string; small: string } | null {
  const number = String.raw`(\$?-?[\d.,]+(?: ?%)?)( or (?:more|less))?`;
  const first = new RegExp(`^${number} (.+)$`).exec(label);
  if (first) return { big: first[1]!, tail: first[2]?.trim() ?? '', small: first[3]! };
  const last = new RegExp(`^(\\D+?) ${number}$`).exec(label);
  if (last) return { big: last[2]!, tail: last[3]?.trim() ?? '', small: last[1]!.toLowerCase() };
  return null;
}

/** The time left as one big number: what a poster has room for (null once the week is over). */
export function leftParts(ms: number | null): { n: string; unit: string } | null {
  if (ms === null || ms <= 0) return null;
  const unit = (n: number, w: string) => ({ n: String(n), unit: `${w}${n === 1 ? '' : 's'} left` });
  const m = Math.floor(ms / 60_000);
  if (m >= 1440) return unit(Math.floor(m / 1440), 'day');
  if (m >= 60) return unit(Math.floor(m / 60), 'hour');
  return m > 0 ? unit(m, 'minute') : { n: '<1', unit: 'minute left' };
}

const MEASURE_ICON: Partial<Record<GoalMeasure, typeof IconTrophy>> = {
  population: IconPeople,
  approval: IconSmile,
  jobs: IconCase,
  unemployment: IconCase,
  pollution: IconCloud,
  crime: IconShield,
  traffic: IconRoad,
  visitors: IconCamera,
  abandoned: IconHouse,
  powered: IconBolt,
  riders: IconBus,
};

const TWIST_ICON: Record<ChallengeTwist, typeof IconTrophy> = {
  none: IconSun,
  budget: IconMoney,
  noHighway: IconRoad,
  disaster: IconTornado,
  railOnly: IconTrain,
  smallMap: IconCompass,
};

function Fact(p: { icon: typeof IconTrophy; big: string; tail?: string; small?: string; label?: string }) {
  const Pic = p.icon;
  return (
    <li class={`cfact ${p.small ? '' : 'words'}`} aria-label={p.label}>
      <Pic />
      <span>
        <strong>
          {p.small ? <b>{p.big}</b> : p.big}
          {p.tail && ' '}
          {p.tail && <i>{p.tail}</i>}
        </strong>
        {p.small && <small>{p.small}</small>}
      </span>
    </li>
  );
}

/** What a challenge asks, big: its goals, the time and the money, and its twist. (The poster, and the brief when it begins.) */
export function ChallengeFacts({ def, score = true }: { def: ChallengeDef; score?: boolean }) {
  const Twist = TWIST_ICON[def.twist];
  const map = MAP_PRESETS.find((p) => p.id === def.preset)?.name ?? def.preset;
  return (
    <div class="cfacts">
      <h3>{def.goals.length > 1 ? 'Goals' : 'Goal'}</h3>
      <ul class={`cfact-row goals n${def.goals.length}`} data-testid="challenge-goals">
        {def.goals.map((g) => {
          const parts = goalParts(challengeWords(g.label));
          return (
            <Fact
              key={g.label}
              icon={MEASURE_ICON[g.measure] ?? IconMoney}
              big={parts?.big ?? challengeWords(g.label)}
              tail={parts?.tail ?? ''}
              small={parts?.small ?? ''}
              label={challengeWords(g.label)}
            />
          );
        })}
      </ul>
      <p class="ctwist" data-testid="challenge-twist">
        <Twist />
        <span>
          <strong>{TWIST_INFO[def.twist].name}</strong> {TWIST_INFO[def.twist].line}
        </span>
      </p>
      <ul class="cfact-row terms" aria-label="What you have">
        <Fact icon={IconClock} big={monthsText(def.months)} small="time limit" />
        <Fact icon={IconMoney} big={`$${fmt(def.funds)}`} small="to start with" />
        <Fact icon={IconLand} big={map} small="the map" />
      </ul>
      {score && <ScoreRules def={def} />}
    </div>
  );
}

/** How the score adds up, under a heading that opens. */
function ScoreRules({ def }: { def: ChallengeDef }) {
  const rows: [string, string][] = [
    [fmt(SCORE.goals), 'for how close you get to the goals'],
    [fmt(SCORE.win), 'for meeting them all'],
    [fmt(SCORE.perMonthLeft), 'for every month left over'],
    [fmt(def.extra.cap), `at most: ${def.extra.label}`],
  ];
  return (
    <More label="How the score works" testid="challenge-score-rules">
      <ul class="cscore">
        {rows.map(([n, what], i) => (
          <li key={what}>
            <b>{i ? `+${n}` : n}</b>
            <span>{what}</span>
          </li>
        ))}
        <li class="most">
          <b>{fmt(challengeMaxScore(def))}</b>
          <span>is the most anyone can score</span>
        </li>
      </ul>
    </More>
  );
}

/**
 * The poster stays in sight while a long board scrolls past it. One taller than the room it has scrolls
 * along until its foot shows, and stays there.
 */
function usePosterStays() {
  const poster = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = poster.current;
    const body = el?.closest('.mscreen-body');
    if (!el || !body) return;
    const fit = () => {
      const c = getComputedStyle(body);
      const room = body.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom);
      el.style.top = `${Math.min(0, Math.floor(room - el.offsetHeight))}px`;
    };
    const seen = new ResizeObserver(fit);
    seen.observe(el);
    seen.observe(body);
    return () => seen.disconnect();
  }, []);
  return poster;
}

/** The week as a poster: its map as a model with the sun behind it, its name, the days left, what it asks. */
function ChallengePoster({ now, left }: { now: ChallengeNow; left: number | null }) {
  const stays = usePosterStays();
  const def = now.def;
  const src = useMemo(() => presetSource(def.seed, def.preset), [def.seed, def.preset]);
  const map = MAP_PRESETS.find((p) => p.id === def.preset)!;
  const time = leftParts(left);
  return (
    <div class={`cposter ${def.pinned ? 'pinned' : ''}`} data-testid="challenge-detail" ref={stays}>
      <div class="cposter-art">
        <div class="cposter-name">
          <h3 data-testid="challenge-name">{def.name}</h3>
          {!(def.pinned && def.brief.includes(def.blurb)) && <p>{def.blurb}</p>}
          {def.pinned && <span class="cposter-pin">Hand-picked this week</span>}
        </div>
        <MapStage src={src} name={map.name} blurb={map.blurb} testid="challenge-map" />
        <div class={`cposter-left ${time ? '' : 'over'}`} aria-hidden="true">
          <strong>{time?.n ?? 'New'}</strong>
          <span>{time?.unit ?? 'one coming'}</span>
        </div>
      </div>
      {/* The generator's brief says again what the tiles show; one the owner wrote has more to say. */}
      {def.pinned && <p class="cposter-brief">{challengeWords(def.brief)}</p>}
      <ChallengeFacts def={def} />
      {now.last && (
        <p class="clast" data-testid="challenge-last">
          <IconCrown />
          <span>
            Last week’s winner: <b>{now.last.name}</b> with {fmt(now.last.score)}
          </span>
        </p>
      )}
    </div>
  );
}

type Tab = 'week' | 'friends' | 'last';
/** Rows shown before "Show all". */
const FIRST_ROWS = 10;

/** One place on the board: the first three on a podium, the rest in a list. */
function BoardPlace(p: { r: BoardRow; ok: boolean; you: boolean }) {
  const { r, ok, you } = p;
  // On the podium a long word is a size smaller, and cut with an ellipsis rather than in two.
  const long = r.name.split(/\s+/).some((w) => w.length > 11);
  const place = r.rank <= 3 ? `cplace p${r.rank} ${long ? 'long' : ''}` : 'crow';
  return (
    <li class={`${place} ${you ? 'you' : ''}`} data-testid="board-row">
      <span class="crank">
        {r.rank === 1 && <IconCrown />}
        <b>{r.rank}</b>
      </span>
      <span class="cname" title={r.name}>
        {r.name}
        {you && <em>you</em>}
      </span>
      <span class="cpoints">
        {fmt(r.score)}
        <span
          class="challenge-check"
          title={ok ? 'Replayed by players and found right' : 'Not checked by a replay yet'}
        >
          {ok ? '✓' : ''}
        </span>
      </span>
      {r.run ? (
        <button
          class="mbtn small"
          data-testid={`board-watch-${r.id}`}
          aria-label={`Watch ${r.name}’s run`}
          onClick={() => (location.href = `${location.pathname}?challengeRun=${r.id}`)}
        >
          <IconPlay />
          <span>Watch</span>
        </button>
      ) : (
        <span class="cnorun" />
      )}
    </li>
  );
}

/** Places nobody has taken yet, so a young board is still a podium. */
function OpenPlaces({ from, ask = true }: { from: number; ask?: boolean }) {
  return (
    <>
      {[1, 2, 3]
        .filter((n) => n >= from)
        .map((n) => (
          <li key={`open-${n}`} class={`cplace open p${n}`} aria-hidden="true">
            <span class="crank">
              <b>{n}</b>
            </span>
            <span class="cname">{ask && n === from ? 'You?' : ''}</span>
          </li>
        ))}
    </>
  );
}

/** The board: this week's, a group's, last week's; the top runs this browser hasn't checked get checked. */
function ChallengeBoard({ now }: { now: ChallengeNow }) {
  const game = useGame();
  const [tab, setTab] = useState<Tab>('week');
  const [groups, setGroups] = useState(loadGroups);
  const [group, setGroup] = useState<string | null>(() => loadGroups()[0] ?? null);
  const [view, setView] = useState<BoardView | null | 'error'>(null);
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [made, setMade] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const [why, setWhy] = useState<string | null>(null);
  const [asked, setAsked] = useState(0);
  const [all, setAll] = useState(false);
  const week = tab === 'last' ? now.week - 1 : now.week;
  const g = tab === 'friends' ? group : null;
  useEffect(() => {
    setAll(false);
    if (!now.online || (tab === 'friends' && !group)) {
      setView(null);
      return;
    }
    let live = true;
    setView(null);
    void (async () => {
      let v: BoardView;
      try {
        v = await game.challenges.board(week, g);
      } catch {
        if (live) setView('error');
        return;
      }
      if (!live) return;
      setView(v);
      // Checking runs is how the board stays honest: replay the top few nobody here has checked.
      const max = isPhone() ? CHALLENGE_PAGE.verifyPhone : CHALLENGE_PAGE.verifyMax;
      const found = await checkBoard(game.challenges, v.rows, max, (id, ok) => {
        if (live) setChecked((c) => ({ ...c, [id]: ok }));
      });
      if (live && found.some((f) => !f.ok)) {
        // A run that didn't replay is off the board now.
        const again = await game.challenges.board(week, g).catch(() => null);
        if (again && live) setView(again);
      }
    })();
    return () => {
      live = false;
    };
  }, [tab, group, now.week, now.online, asked]);

  const keep = (next: string[]) => {
    saveGroups(next);
    setGroups(next);
    setGroup(next.includes(group ?? '') ? group : (next[0] ?? null));
  };
  const make = () => {
    if (groups.length >= CHALLENGE_PAGE.groups) {
      setWhy(`At most ${CHALLENGE_PAGE.groups} groups`);
      return;
    }
    const code = newGroupCode();
    keep([...groups, code]);
    setGroup(code);
    setMade(code);
    setWhy(null);
  };
  const join = () => {
    const r = groupCode(typed);
    if ('why' in r) return setWhy(r.why);
    if (groups.includes(r.code)) return setGroup(r.code);
    if (groups.length >= CHALLENGE_PAGE.groups) return setWhy(`At most ${CHALLENGE_PAGE.groups} groups`);
    keep([...groups, r.code]);
    setGroup(r.code);
    setTyped('');
    setWhy(null);
  };
  const copy = (code: string) =>
    void navigator.clipboard.writeText(code).then(
      () => game.toast(`Copied ${code}: send it to your friends`, 'ok', 2500),
      () => game.toast(`This browser wouldn’t copy it: the code is ${code}`, 'bad', 5000),
    );
  // This player's own row: their name with their best score on this device (the board never says whose is whose).
  const mine = { name: loadProfile().name.trim(), score: bestOnDevice(week) };
  const yours = (r: BoardRow) => !!mine.name && r.name === mine.name && r.score === mine.score;

  const joinOrMake = (
    <div class="cgroup-actions">
      <div class="cgroup-join">
        <input
          type="text"
          inputMode="text"
          autoCapitalize="characters"
          data-testid="group-code"
          placeholder="A friend’s group code"
          aria-label="A friend’s group code"
          maxLength={9}
          value={typed}
          onInput={(e) => setTyped((e.target as HTMLInputElement).value)}
          onKeyDown={(e) => e.key === 'Enter' && join()}
        />
        <button class="mbtn" data-testid="group-join" onClick={join}>
          Join
        </button>
      </div>
      <button class="mbtn" data-testid="group-make" onClick={make}>
        <IconAdd />
        <span>Make a group</span>
      </button>
      {why && (
        <p class="neg" role="alert">
          {why}
        </p>
      )}
    </div>
  );

  const rows = view && view !== 'error' ? view.rows : [];
  const shown = all ? rows : rows.slice(0, FIRST_ROWS);
  return (
    <section class="cboard" data-testid="challenge-board" aria-label="The board">
      <Tabs
        label="Whose scores"
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'week', label: 'This week', testid: 'board-tab-week' },
          { id: 'friends', label: 'Friends', testid: 'board-tab-friends' },
          { id: 'last', label: 'Last week', testid: 'board-tab-last' },
        ]}
      />
      {tab === 'friends' && (
        <div class="cgroups" data-testid="challenge-groups">
          {groups.length > 0 ? (
            <>
              <div class="cgroup-list" role="group" aria-label="Your groups">
                {groups.map((c) => (
                  <button
                    key={c}
                    class={`cgroup ${c === group ? 'active' : ''}`}
                    aria-pressed={c === group}
                    data-testid={`group-${c}`}
                    onClick={() => setGroup(c)}
                  >
                    {c}
                  </button>
                ))}
                {group && (
                  <span class="cgroup-tools">
                    <button class="mbtn quiet small" data-testid="group-copy" onClick={() => copy(group)}>
                      <IconCopy />
                      <span>Copy code</span>
                    </button>
                    <button
                      class="mbtn quiet small"
                      data-testid="group-leave"
                      aria-label={`Leave ${group}`}
                      onClick={() => keep(groups.filter((c) => c !== group))}
                    >
                      <span>Leave</span>
                    </button>
                  </span>
                )}
              </div>
              {made && made === group && (
                <p class="cmade" data-testid="group-made">
                  Give your friends the code <strong>{made}</strong>. Scores you post from now on show on this
                  board.
                </p>
              )}
            </>
          ) : (
            <Empty icon={IconPeople} title="A board just for your mates">
              Make a group and share its code, or type in a friend’s.
            </Empty>
          )}
          {groups.length > 0 ? (
            <More key="more" label="Add another group" testid="group-more">
              {joinOrMake}
            </More>
          ) : (
            joinOrMake
          )}
        </div>
      )}
      {!now.online ? (
        <div data-testid="board-offline">
          <Empty icon={IconCloud} title="The board isn’t available right now">
            You can still play: your best score is kept on this device.
          </Empty>
        </div>
      ) : tab === 'friends' && !group ? null : view === 'error' ? (
        <div class="cagain" data-testid="board-error">
          <Empty icon={IconCloud} title="The board couldn’t be reached" />
          <button class="mbtn" data-testid="board-again" onClick={() => setAsked((n) => n + 1)}>
            Try again
          </button>
        </div>
      ) : view === null ? (
        <ol class="crows waiting" role="status" aria-label="Loading the board…">
          <OpenPlaces from={1} />
        </ol>
      ) : rows.length === 0 ? (
        tab === 'last' ? (
          <div data-testid="board-empty">
            <Empty icon={IconTrophy} title="Nobody posted a score last week" />
          </div>
        ) : (
          <div class="cfirst" data-testid="board-empty">
            <ol class="crows" aria-hidden="true">
              <OpenPlaces from={1} />
            </ol>
            <strong>No scores yet: be the first.</strong>
          </div>
        )
      ) : (
        <>
          <ol class="crows" data-testid="board-rows">
            {shown.map((r) => (
              <BoardPlace key={r.id} r={r} ok={r.checked || !!checked[r.id]} you={yours(r)} />
            ))}
            {rows.length < 3 && (
              <OpenPlaces from={rows.length + 1} ask={tab !== 'last' && !rows.some(yours)} />
            )}
          </ol>
          {rows.length > shown.length && (
            <button class="mbtn quiet" data-testid="board-all" onClick={() => setAll(true)}>
              Show all {rows.length}
            </button>
          )}
          {view.total > rows.length && shown.length === rows.length && (
            <p class="muted">
              Top {rows.length} of {fmt(view.total)}.
            </p>
          )}
        </>
      )}
    </section>
  );
}

/** The challenge screen off the main menu: this week's poster, and the board beside it. */
export function ChallengeScreen() {
  const game = useGame();
  const { now, left } = useChallengeNow();
  const [slot, setSlot] = useState<SlotInfo | null>(null);
  useEffect(() => {
    void listSlots()
      .then((s) => setSlot(s.find((x) => x.slot === 'challenge') ?? null))
      .catch(() => setSlot(null));
  }, []);
  const def = now?.def;
  const best = now ? bestOnDevice(now.week) : null;
  const top = now?.top;
  const resume = slot?.challenge && now && slot.challenge.week === now.week && !slot.challenge.done;
  return (
    <MenuScreen
      icon={IconTrophy}
      tint="orange"
      size="l"
      class="cscreen"
      title="This week’s challenge"
      note={
        <span data-testid="challenge-week">
          {now
            ? `${weekName(now.week)} · ${left !== null && left > 0 ? `${timeLeftWords(left)} left` : 'a new challenge is coming'}`
            : 'Asking the board…'}
        </span>
      }
      testid="challenge-screen"
      back={() => game.closeScreen()}
      foot={
        <>
          <p class="grow cbest" data-testid="challenge-best">
            {now && <b>{best !== null ? `Your best: ${fmt(best)}` : 'You haven’t played it yet.'}</b>}
            {top && (best === null || top.score > best) && (
              <span>
                {' '}
                To beat: {fmt(top.score)} by {top.name}
              </span>
            )}
          </p>
          {resume && (
            <button
              class="mbtn"
              data-testid="challenge-continue"
              onClick={() => (location.href = `${location.pathname}?load=challenge`)}
            >
              <span>Continue your try</span>
            </button>
          )}
          <button
            class="mbtn primary"
            data-testid="challenge-play"
            disabled={!def}
            onClick={() => {
              if (!def || !now) return;
              handChallenge(def);
              location.href = `${location.pathname}?challenge=${now.week}`;
            }}
          >
            <IconPlay />
            <span>{best !== null ? 'Try again' : 'Play'}</span>
          </button>
        </>
      }
    >
      {def && now ? (
        <>
          <ChallengePoster now={now} left={left} />
          <ChallengeBoard now={now} />
        </>
      ) : (
        <>
          <div class="cposter waiting" aria-hidden="true">
            <div class="cposter-art" />
          </div>
          <ol class="crows waiting" aria-hidden="true">
            <OpenPlaces from={1} />
          </ol>
        </>
      )}
    </MenuScreen>
  );
}

const ENDED: Record<string, string> = {
  time: 'Time’s up.',
  bankrupt: 'The town went bankrupt.',
  election: 'The voters chose someone else.',
};

/** A challenge city's end: the score, posting it, trying again. */
export function ChallengeEnd() {
  const game = useGameUpdates(250);
  const end = game.scenarioEnd;
  const def = game.challengeDef;
  const sc = game.world.stats.scenario;
  const [name, setName] = useState(() => loadProfile().name);
  if (!end || !def || !sc) return null;
  const score = sc.challenge?.score ?? 0;
  const best = bestOnDevice(def.week);
  const post = game.challengePost;
  const reply = post.reply;
  return (
    <div class="modal-backdrop cendback" data-testid="challenge-end">
      <div
        class={`mscreen mscreen-s cend ${end.won ? 'won' : 'lost'}`}
        data-tint={end.won ? 'orange' : 'slate'}
        role="dialog"
        aria-labelledby="challenge-end-title"
      >
        <header class="cend-lid">
          <span class="mscreen-badge" aria-hidden="true">
            <IconTrophy />
          </span>
          <p>This week’s challenge · {weekName(def.week)}</p>
          <h2 id="challenge-end-title">
            {end.won ? 'Challenge complete!' : (ENDED[end.reason] ?? 'The challenge is over.')}
          </h2>
        </header>
        <div class="mscreen-body">
          <p class="cend-score" data-testid="challenge-score">
            <strong>{fmt(score)}</strong>
            <small> points</small>
          </p>
          <p class="cend-line">
            {end.won ? `Every goal met in ${monthsText(end.months)}.` : 'Every goal’s progress still counts.'}
            {best !== null && ` Your best this week on this device: ${fmt(best)}.`}
          </p>
          {game.challenges.online ? (
            <div class="cend-post">
              <Field label="Name on the board">
                <input
                  type="text"
                  data-testid="challenge-name-input"
                  maxLength={20}
                  value={name}
                  onInput={(e) => setName((e.target as HTMLInputElement).value)}
                />
              </Field>
              <button
                class="mbtn primary"
                data-testid="challenge-post"
                disabled={post.busy || !name.trim() || reply?.ok === true}
                onClick={() => {
                  const p = loadProfile();
                  saveProfile({ ...p, name: name.trim() });
                  void game.postChallenge(name.trim());
                }}
              >
                <span>{post.busy ? 'Posting…' : reply?.ok ? 'Posted' : 'Post score'}</span>
              </button>
              {reply && (
                <p
                  class={`cend-reply ${reply.ok ? 'ok' : 'bad'}`}
                  role="status"
                  data-testid="challenge-post-result"
                >
                  {reply.ok ? <IconTrophy /> : <IconAlert />}
                  <span>
                    {reply.ok
                      ? reply.best
                        ? `On the board: ${ordinal(reply.rank)} this week.`
                        : `Your best this week is still higher: ${ordinal(reply.rank)} on the board.`
                      : reply.why}
                  </span>
                </p>
              )}
            </div>
          ) : (
            <p class="cend-line">The board isn’t available right now; your best is kept on this device.</p>
          )}
        </div>
        <footer class="mscreen-foot">
          <button
            class={`mbtn ${reply?.ok ? 'primary' : ''}`}
            data-testid="challenge-see-board"
            onClick={() => (location.href = `${location.pathname}?screen=challenge`)}
          >
            <span>See the board</span>
          </button>
          <button
            class="mbtn"
            data-testid="challenge-retry"
            onClick={() => {
              handChallenge(def);
              location.href = `${location.pathname}?challenge=${def.week}`;
            }}
          >
            <span>Try again</span>
          </button>
          <button
            class="mbtn quiet"
            data-testid="scenario-keep"
            onClick={() => {
              game.scenarioEnd = null;
              game.notify();
            }}
          >
            <span>Keep playing</span>
          </button>
        </footer>
      </div>
    </div>
  );
}

export function ordinal(n: number): string {
  const t = n % 100;
  if (t >= 11 && t <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
}

/** Watching someone's run: whose, how far, skip to the end, and whether it came to the same city. */
export function RunViewerBar() {
  const game = useGameUpdates(300);
  const w = game.watchingRun;
  if (!w) return null;
  const done = Math.min(1, game.world.stats.tick / Math.max(1, w.end));
  return (
    <div class="crun" data-testid="run-viewer">
      <span class="crun-badge" aria-hidden="true">
        <IconTrophy />
      </span>
      <div class="crun-who">
        <span>
          Watching <strong>{w.name}</strong>’s run · {fmt(w.score)} points · {weekName(w.week)}
        </span>
        {w.result ? (
          <span class={`crun-result ${w.result.ok ? 'ok' : 'bad'}`} role="status" data-testid="run-result">
            {w.result.ok
              ? 'It replayed to the same city: this score stands.'
              : 'It didn’t replay to the same city: the board has been told.'}
          </span>
        ) : (
          <div class="crun-bar" aria-hidden="true">
            <span style={{ width: `${Math.round(done * 100)}%` }} />
          </div>
        )}
      </div>
      <div class="crun-buttons">
        {!w.result && (
          <button class="mbtn small" data-testid="run-rush" onClick={() => game.rushRun(!w.rush)}>
            <span>{w.rush ? 'Watch it play' : 'Skip to the end'}</span>
          </button>
        )}
        <button
          class="mbtn small"
          data-testid="run-back"
          onClick={() => (location.href = `${location.pathname}?screen=challenge`)}
        >
          <span>Back to the board</span>
        </button>
      </div>
    </div>
  );
}
