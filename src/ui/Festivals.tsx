/**
 * The City panel's Festivals tab (City Life, feature 3): the year as a strip of six celebrations, each a
 * card with its size as three choices and where it is held; and below it the stadium's team, its next
 * match, the table and how far the city backs it. What the sim answers is the `festivals` query; what is
 * on this minute comes with every frame (`stats.festivals`). The stadium's inspector shows the team too.
 */
import type { JSX } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { CIVIC } from '../data/civic';
import {
  FESTIVAL,
  FESTIVALS,
  FINAL_NAMES,
  LEAGUE,
  TITLE_NAMES,
  clubOf,
  festivalWords,
  type Club,
  type FestivalId,
  type FestivalSize,
  type TitleKind,
} from '../data/festivals';
import { LANDS_WEEK } from '../data/challenges';
import { lifeReady } from '../data/cityLife';
import { percent } from '../data/percent';
import { MILESTONES } from '../data/progression';
import { SKY, placeView } from '../client/clearView';
import type { Game } from '../game';
import { buildingYaw } from '../render/buildings';
import { streetOf } from '../render/festivalPlan';
import { matchClock, scoreAt } from '../render/matchDay';
import type { FestivalNow, FestivalsReport, MatchSummary, SeasonReport } from '../sim/systems/festivals';
import { HOURS_PER_DAY, MONTH_NAMES, TICKS_PER_HOUR, calendarSpan, dateOf } from '../sim/time';
import { plural } from '../sim/words';
import { Reactions } from './Friends';
import { formatMoney, formatNumber, useGame, useGameUpdates } from './hooks';
import { IconFestival, IconFlag } from './icons';

type Svg = JSX.SVGAttributes<SVGSVGElement>;
const line = {
  viewBox: '0 0 24 24',
  width: 24,
  height: 24,
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': 2,
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
  'aria-hidden': true,
} as const;

/** Each festival's own picture: a rocket's burst, a flower, bunting, a pumpkin, a fir with its star, a cake. */
const PICTURE: Record<FestivalId, (p: Svg) => JSX.Element> = {
  newyear: (p) => (
    <svg {...line} {...p}>
      <path d="M12 8V3M12 21v-5M8 12H3M21 12h-5M9.2 9.2L5.6 5.6M14.8 9.2l3.6-3.6M9.2 14.8l-3.6 3.6M14.8 14.8l3.6 3.6" />
      <circle cx="12" cy="12" r="1" />
    </svg>
  ),
  blossom: (p) => (
    <svg {...line} {...p}>
      <circle cx="12" cy="12" r="2" />
      <path d="M12 10c-3-2-3-6 0-7 3 1 3 5 0 7zM14 11.4c1-3.5 4.7-4.6 6.6-2.2 0 3-3.6 4.4-6.6 2.2zM13.2 13.7c3.6-.2 6 2.9 4.300 5.500-2.900.9-5-2.200-4.300-5.500zM10.800 13.700c-3.600-.2-6 2.900-4.300 5.500 2.900.9 5-2.200 4.300-5.500zM10 11.400C9 7.900 5.300 6.800 3.400 9.200c0 3 3.600 4.400 6.600 2.200z" />
    </svg>
  ),
  midsummer: (p) => (
    <svg {...line} {...p}>
      <path d="M2.500 5c6 4 13 4 19 0M5.500 6.700L7 12l3-4.200M10.300 7.900L12 13l1.900-5.100M14.300 7.800L17 12l1.500-5.300" />
      <path d="M7 21v-4h10v4" />
    </svg>
  ),
  harvest: (p) => (
    <svg {...line} {...p}>
      <path d="M12 7c-1.500-1.200-4-1.200-5.700.2C3.500 9.500 3.500 16 6.300 18.600c1.700 1.500 4.200 1.500 5.700.4 1.500 1.100 4 1.100 5.700-.4 2.800-2.600 2.800-9.100 0-11.400C16 5.800 13.500 5.800 12 7z" />
      <path d="M12 7c-2.200 3-2.200 9 0 12 2.200-3 2.200-9 0-12zM12 7c0-2 .8-3.300 2.500-4" />
    </svg>
  ),
  lights: (p) => (
    <svg {...line} {...p}>
      <path d="M12 5l4 5h-2.200l3.700 4.500h-2.600L19 19H5l4.100-4.500H6.500L10.200 10H8zM12 19v2.500" />
      <path d="M12 1.800v3M10.500 3.300h3" />
    </svg>
  ),
  townday: (p) => (
    <svg {...line} {...p}>
      <path d="M4 21v-6.500A1.500 1.500 0 015.500 13h13a1.500 1.500 0 011.500 1.500V21zM2.500 21h19" />
      <path d="M4 17c1.300 1.300 2.700 1.300 4 0s2.700-1.300 4 0 2.700 1.300 4 0 2.700-1.300 4 0M8 13v-3M12 13v-3M16 13v-3" />
      <path d="M8 7.500V6M12 7.500V6M16 7.500V6" />
    </svg>
  ),
};

const SIZES: readonly { id: FestivalSize; label: string }[] = [
  { id: 'none', label: 'Not held' },
  { id: 'small', label: 'Small' },
  { id: 'big', label: 'Big' },
];
const BACKING: readonly { id: FestivalSize; label: string }[] = [
  { id: 'none', label: 'On its own' },
  { id: 'small', label: 'Help out' },
  { id: 'big', label: 'All in' },
];

/** Who asked for the tab: the City panel, wherever the button was. */
let asked = 0;
/** Open the City panel at its Festivals tab. */
export function openFestivals(game: Game): void {
  asked++;
  if (game.panel !== 'city') game.openPanel('city');
  game.notify();
}

/** Cities already told that there is a celebration to choose, by their own ids (this browser). */
const TOLD = 'citybloom.festivalsTold';

/**
 * For the City panel: `show` when somebody asked for this tab (`openFestivals`); and, once in a city's life
 * and only in the month before a celebration nobody has chosen, a quiet notice that there is one.
 */
export function useFestivals(game: Game, show: () => void): void {
  const [seen, setSeen] = useState(asked);
  const st = game.world.stats;
  const d = dateOf(st.tick);
  useEffect(() => {
    if (seen === asked) return;
    setSeen(asked);
    show();
  }, [asked]);
  useEffect(() => {
    if (!lifeReady('festivals') || game.inMenu() || game.readOnly || game.lessonTown || game.match.active)
      return;
    if (game.settings.tutorialStep >= 0 || st.festivals || st.peak < FESTIVAL_AT) return;
    // (Not in a weekly challenge from before them: nothing could be chosen.)
    if (st.scenario?.status === 'playing' && (st.scenario.challenge?.week ?? LANDS_WEEK) < LANDS_WEEK) return;
    const def = FESTIVALS.find((f) => (f.month === 'founding' ? 2 : f.month) === (d.month + 1) % 12);
    if (!def) return;
    const told = readTold();
    if (told.includes(game.city.id)) return;
    try {
      localStorage.setItem(TOLD, JSON.stringify([...told, game.city.id].slice(-60)));
    } catch {
      // Told once a visit, then.
    }
    game.notice(
      'festivals',
      `${def.name} would be next month, if the city held it. The City panel has a year of celebrations to choose from`,
      'info',
    );
  }, [d.totalMonths, st.peak >= FESTIVAL_AT]);
}
/** The smallest city that can hold one. */
const FESTIVAL_AT = Math.min(...FESTIVALS.map((f) => f.shows.small.unlockPopulation));

function readTold(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(TOLD) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** The sim's answer, asked again every couple of seconds and as soon as something is chosen. */
function useReport(game: Game, on = true): [FestivalsReport | null, () => void] {
  const [r, setR] = useState<FestivalsReport | null>(null);
  const [n, again] = useState(0);
  useEffect(() => {
    if (!on) return;
    let live = true;
    const load = () =>
      void game.client.query<FestivalsReport>({ type: 'festivals' }).then((x) => live && setR(x));
    load();
    const t = setInterval(load, 2000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, [game, on, n]);
  return [r, () => again((x) => x + 1)];
}

/** Go and look (`placeView`). */
function watch(game: Game, at: { x: number; z: number }, civic: number, distance: number, sky = false): void {
  game.flyTo(at);
  const { yaw } = game.renderer.controller.goal;
  game.setCamera(placeView(game.world, { ...at, civic }, distance, yaw, sky), false);
}

type Place = FestivalsReport['places'][number];

/** Names for a list, no two alike: with the part of town where that tells them apart, or else counted. */
export function tellApart(list: readonly { name: string; area: string }[]): string[] {
  const twice = (names: string[]) => names.map((n) => names.indexOf(n) !== names.lastIndexOf(n));
  const plain = list.map((x) => x.name);
  const longer = twice(plain).map((dup, k) => (dup ? `${plain[k]}, ${list[k]!.area}` : plain[k]!));
  return twice(longer).map((dup, k) =>
    dup ? `${longer[k]} (${longer.slice(0, k + 1).filter((n) => n === longer[k]).length})` : longer[k]!,
  );
}

/** "City park, Cooper Way", and the street that would close for it. */
function placeWords(game: Game, p: Place): { name: string; street: string | null } {
  const c = game.world.civics.get(p.id);
  const def = CIVIC.get(p.def)?.name ?? 'Park';
  const st = c && streetOf(game.world, c, buildingYaw(c), 30);
  const street = st ? game.names.street(st.seg) : null;
  return { name: `${def}, ${street ?? game.names.neighbourhood(p.x, p.z)}`, street };
}

/** One of three, side by side: how big, or how far the city backs its team. */
function Sizes(p: {
  value: FestivalSize;
  options: readonly { id: FestivalSize; label: string; note: string; off?: string | null }[];
  label: string;
  testid: string;
  disabled: boolean;
  onPick: (v: FestivalSize) => void;
}) {
  return (
    <div class="festival-sizes" role="radiogroup" aria-label={p.label}>
      {p.options.map((o) => (
        <button
          key={o.id}
          role="radio"
          aria-checked={p.value === o.id}
          class={p.value === o.id ? 'active' : ''}
          disabled={p.disabled || !!o.off}
          title={o.off ?? undefined}
          data-testid={`${p.testid}-${o.id}`}
          onClick={() => p.onPick(o.id)}
        >
          <strong>{o.label}</strong>
          <small>{o.off ?? o.note}</small>
        </button>
      ))}
    </div>
  );
}

export function FestivalsTab() {
  const game = useGameUpdates(500);
  const [r, again] = useReport(game);
  const [picked, pick] = useState<FestivalId | null>(null);
  if (!r) return null;
  const now = game.world.stats.festivals?.now ?? null;
  const today = game.world.stats.festivals?.match ?? null;
  // What is on, or else what comes next, until the player looks at another.
  const soonest = [...r.calendar].sort((a, b) => a.next - b.next)[0]!;
  const id = picked ?? now?.id ?? soonest.id;
  const year = r.calendar.reduce((sum, c) => sum + (c.size === 'none' ? 0 : c.cost[c.size]), 0);
  const say = (cmd: Parameters<typeof game.dispatch>[0]) =>
    void game.dispatch(cmd).then((x) => {
      if (!x.ok) game.toast(x.reason, 'bad');
      again();
    });
  return (
    <div class="festivals life-tinted" data-tint="plum" data-testid="festivals-tab">
      {now && <OnNow game={game} now={now} />}
      <Bunting />
      <div class="festival-year" role="tablist" aria-label="The year’s celebrations">
        {[...r.calendar]
          .sort((a, b) => a.month - b.month)
          .map((c) => {
            const Pic = PICTURE[c.id];
            const def = FESTIVAL.get(c.id)!;
            const on = now?.id === c.id;
            const held = c.size === 'none' ? 'not held' : c.size;
            return (
              <button
                key={c.id}
                role="tab"
                aria-selected={id === c.id}
                aria-label={`${def.name}, ${MONTH_NAMES[c.month]}: ${on ? 'on now' : held}`}
                title={def.name}
                class={`${id === c.id ? 'active' : ''} ${c.size} ${on ? 'on' : ''}`}
                data-fest={c.id}
                data-testid={`festival-${c.id}`}
                onClick={() => pick(c.id)}
              >
                <span class="festival-disc">
                  <Pic />
                </span>
                <span class="festival-month">{MONTH_NAMES[c.month]}</span>
                <span class="festival-dots" aria-hidden="true">
                  <i />
                  <i />
                </span>
              </button>
            );
          })}
      </div>
      <Card
        game={game}
        r={r}
        id={id}
        noPark={!r.places.length}
        onSize={(size) => say({ type: 'setFestival', festival: id, size })}
        onPlace={(at) => {
          const c = r.calendar.find((x) => x.id === id)!;
          say({ type: 'setFestival', festival: id, size: c.size, at });
        }}
      />
      <p class="festival-sum" data-testid="festivals-year-cost">
        {year ? (
          <>
            A year of these: <strong>{formatMoney(year)}</strong>
          </>
        ) : (
          'Choose a size and it is held every year until you change it.'
        )}
      </p>
      <h3 class="festival-heading">
        <IconFlag /> The stadium’s team
      </h3>
      {r.season || r.stadium !== null ? (
        <Team game={game} r={r} today={today} onBack={(size) => say({ type: 'setClub', size })} />
      ) : (
        <p class="festival-invite" data-testid="season-empty">
          {game.world.stats.unlockAll || game.world.stats.peak >= STADIUM_AT
            ? 'Build the city stadium and it has a team: a match every other month, a league and a cup.'
            : `The city stadium, at ${formatNumber(STADIUM_AT)} residents, comes with a team, a league and a cup.`}
        </p>
      )}
    </div>
  );
}
const STADIUM_AT = CIVIC.get('stadium')?.unlockPopulation ?? MILESTONES[0]!.population;

/** A string of flags over the year, in the six festivals' colours. */
function Bunting() {
  const flags = 18;
  const y = (x: number) => 2 + 6 * (1 - (2 * x - 1) ** 2);
  return (
    <svg class="festival-string" viewBox="0 0 360 26" aria-hidden="true">
      <path d="M0 2Q180 14 360 2" fill="none" stroke="currentColor" stroke-width="1.2" />
      {Array.from({ length: flags }, (_, i) => {
        const x = ((i + 0.5) / flags) * 360;
        const top = y((i + 0.5) / flags);
        return (
          <path
            key={i}
            d={`M${x - 6} ${top - 0.3}h12l-6 11z`}
            data-fest={FESTIVALS[i % 6]!.id}
            fill="var(--fest)"
          />
        );
      })}
    </svg>
  );
}

/** What is on this minute, and the way there. */
function OnNow({ game, now }: { game: Game; now: FestivalNow }) {
  const Pic = PICTURE[now.id];
  const end = dateOf(now.until).hour;
  // (New Year is its fireworks: whoever goes early finds the best place to stand.)
  const sky =
    FESTIVAL.get(now.id)!.looks.includes('fireworks') &&
    (now.id === 'newyear' || game.world.displayTick > now.until - 5 * TICKS_PER_HOUR);
  const big = now.size === 'big';
  const far = sky ? (big ? SKY.big : SKY.small) : big ? 130 : 95;
  return (
    <section class="festival-now" data-fest={now.id} data-testid="festival-now">
      <span class="festival-disc">
        <Pic />
      </span>
      <div>
        <strong>{FESTIVAL.get(now.id)!.name}</strong>
        <small>
          On now, until {end === 0 ? 'midnight' : `${String(end).padStart(2, '0')}:00`} ·{' '}
          {formatNumber(now.visitors)} visitors
        </small>
      </div>
      <button
        class="btn primary"
        data-testid="festival-watch"
        onClick={() => watch(game, now, now.civic, far, sky)}
      >
        Watch
      </button>
    </section>
  );
}

/**
 * How long until a celebration opens: hours on its eve, or else by the months on the calendar. (December's lights,
 * looked at in November, were "in 2 months": it is a day and sixteen hours, which rounds to two.)
 */
export function waitWords(now: number, opens: number): string {
  const left = (opens - now) / TICKS_PER_HOUR;
  if (left < 1) return 'any minute now';
  if (left < HOURS_PER_DAY) return `in ${calendarSpan(left)}`;
  const months = dateOf(opens).totalMonths - dateOf(now).totalMonths;
  return months <= 1 ? 'next month' : `in ${months} months`;
}

function Card(p: {
  game: Game;
  r: FestivalsReport;
  id: FestivalId;
  noPark: boolean;
  onSize: (v: FestivalSize) => void;
  onPlace: (at: number | null) => void;
}) {
  const { game, r } = p;
  const def = FESTIVAL.get(p.id)!;
  const c = r.calendar.find((x) => x.id === p.id)!;
  const chosen = r.places.find((x) => x.id === c.at);
  const place = chosen ?? r.places[0];
  // (Three "Pocket park, Orchid Parade" in a row, and no telling which was which.)
  const names = useMemo(() => {
    const list = r.places.slice(0, 60);
    const words = list.map((x) => placeWords(game, x));
    const apart = tellApart(
      list.map((x, k) => ({ name: words[k]!.name, area: game.names.neighbourhood(x.x, x.z) })),
    );
    return new Map(list.map((x, k) => [x.id, { ...words[k]!, name: apart[k]! }]));
  }, [r]);
  const words = place && (names.get(place.id) ?? placeWords(game, place));
  const size = c.size === 'none' ? null : c.size;
  const wait =
    game.world.stats.festivals?.now?.id === p.id ? 'on now' : waitWords(game.world.stats.tick, c.next);
  const people = place && size ? (size === 'big' ? place.wide : place.near) : 0;
  const hour = `${String(def.hour).padStart(2, '0')}:00`;
  return (
    <section
      class="festival-card"
      data-fest={p.id}
      data-testid="festival-card"
      role="tabpanel"
      aria-label={def.name}
    >
      <header>
        <h3>{def.name}</h3>
        <span class="festival-when">
          {MONTH_NAMES[c.month]}, {hour} · {wait}
        </span>
      </header>
      <p>{def.blurb}</p>
      <Sizes
        label={`How big is ${def.name}?`}
        testid="festival-size"
        value={c.size}
        disabled={game.readOnly || p.noPark || !!r.closed}
        onPick={p.onSize}
        options={SIZES.map((s) => ({
          ...s,
          note: s.id === 'none' ? 'Free' : formatMoney(c.cost[s.id]),
          off: s.id === 'none' || r.closed ? null : c.locked[s.id]?.replace('Unlocks at', 'At'),
        }))}
      />
      {r.closed ? (
        <p class="festival-invite" data-testid="festival-closed">
          {r.closed}.
        </p>
      ) : p.noPark ? (
        <p class="festival-invite" data-testid="festival-no-park">
          A festival needs a park or a plaza to be held in. Pocket parks are in the build menu, under Parks.
        </p>
      ) : (
        <>
          <div class="festival-place">
            <label>
              <span>Where</span>
              <select
                data-testid="festival-place"
                value={chosen ? String(chosen.id) : ''}
                disabled={game.readOnly || !size}
                onChange={(e) => {
                  const v = (e.target as HTMLSelectElement).value;
                  p.onPlace(v ? Number(v) : null);
                }}
              >
                <option value="">The biggest park</option>
                {r.places.slice(0, 60).map((x) => (
                  <option key={x.id} value={String(x.id)}>
                    {names.get(x.id)?.name}
                  </option>
                ))}
              </select>
            </label>
            {place && (
              <button
                class="btn"
                data-testid="festival-show"
                title="Look at the place"
                onClick={() => watch(game, place, place.id, 130)}
              >
                Show
              </button>
            )}
          </div>
          {size ? (
            <ul class="festival-facts" data-testid="festival-facts">
              <li>
                <strong>{formatNumber(c.visitors[size])}</strong> visitors, or near it
              </li>
              <li>
                <strong>{formatNumber(people)}</strong> residents near enough to enjoy it
              </li>
              {words?.street && (
                <li>
                  <strong>{words.street}</strong> closed to cars while it is on
                </li>
              )}
            </ul>
          ) : (
            <p class="festival-facts quiet">
              Small brings about {formatNumber(c.visitors.small)} visitors, big about{' '}
              {formatNumber(c.visitors.big)}.
            </p>
          )}
        </>
      )}
      {c.last && (
        <p class="festival-last" data-testid="festival-last">
          Last held {MONTH_NAMES[dateOf(c.last.tick).month]}, Year {dateOf(c.last.tick).year}:{' '}
          {formatNumber(c.last.visitors)} visitors
          {c.last.times > 1 ? `, ${c.last.times} times in all` : ''}.
        </p>
      )}
    </section>
  );
}

/** A club's shirt, for a table and a fixture. */
function Shirt({ club, size = 28 }: { club: Club; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" class="club-shirt">
      <path
        d="M8 3L2.500 6l2 5L7 10v11h10V10l2.500 1 2-5L16 3c-1 1.800-2.400 2.500-4 2.500S9 4.800 8 3z"
        fill={club.shirt}
        stroke="rgba(30,36,46,.55)"
        stroke-width="1.200"
        stroke-linejoin="round"
      />
      <path d="M7 14.500h10v2.600H7z" fill={club.trim} />
    </svg>
  );
}

const ORDINAL = ['1st', '2nd', '3rd', '4th', '5th', '6th'];

/** The match on today: who, the score as it stands, and the way there. */
function Today({ game, m }: { game: Game; m: MatchSummary }) {
  const us = clubOf(game.world.stats.cityName);
  const them = clubOf(m.name, us);
  const s = scoreAt(m, game.world.displayTick);
  const when =
    s.phase === 'before'
      ? `Kick-off ${dateOf(m.kickOff).hour}:00`
      : s.phase === 'break'
        ? 'Half time'
        : s.phase === 'over'
          ? s.pens
            ? `${s.pens[0]}–${s.pens[1]} on penalties`
            : 'Full time'
          : matchClock(s);
  const at = game.world.civics.get(m.civic);
  return (
    <div class="match-today" data-testid="match-today" data-phase={s.phase}>
      <div class="match-side">
        <Shirt club={us} size={40} />
        <span>{us.name}</span>
      </div>
      <div class="club-score">
        {m.final && <em>{FINAL_NAMES[m.final]}</em>}
        <strong data-testid="match-score">{s.phase === 'before' ? 'v' : `${s.home}–${s.away}`}</strong>
        <small>{when}</small>
      </div>
      <div class="match-side">
        <Shirt club={them} size={40} />
        <span>{them.name}</span>
      </div>
      {at && (
        <button class="btn primary" data-testid="match-watch" onClick={() => watch(game, at, m.civic, 175)}>
          Watch · {formatNumber(m.crowd)} {s.phase === 'before' ? 'on their way' : 'in the ground'}
        </button>
      )}
      <Reactions game={game} />
    </div>
  );
}

/** What comes next, and how it looks: the three chances as one bar, said in words too. */
function Next({ game, s }: { game: Game; s: SeasonReport }) {
  const us = clubOf(game.world.stats.cityName);
  const them = s.next.name ? clubOf(s.next.name, us) : null;
  const d = dateOf(s.next.at);
  const o = s.next.odds;
  return (
    <div class="match-next" data-testid="match-next">
      <div class="match-next-who">
        {them && <Shirt club={them} />}
        <span>
          <strong>{them ? them.name : s.next.final ? 'Finals day' : 'A new season'}</strong>
          <small>
            {s.next.final ? `${them ? 'Finals day, ' : 'Cup, plate or spoon, by place: '}` : ''}
            {MONTH_NAMES[d.month]}, {d.hour}:00
          </small>
        </span>
      </div>
      {o && (
        <div
          class="match-odds"
          role="img"
          aria-label={`The city’s chances: win ${percent(o.win)}, draw ${percent(o.draw)}, lose ${percent(o.loss)}`}
        >
          <span class="win" style={{ flexGrow: o.win }}>
            Win {percent(o.win)}
          </span>
          <span class="draw" style={{ flexGrow: o.draw }} />
          <span class="loss" style={{ flexGrow: o.loss }}>
            {percent(o.loss)}
          </span>
        </div>
      )}
    </div>
  );
}

function Table({ game, s }: { game: Game; s: SeasonReport }) {
  const us = clubOf(game.world.stats.cityName);
  return (
    <table class="league" data-testid="league-table">
      <caption>
        The league, Year {s.year}
        {s.honours.league !== undefined && (
          <span> · won by {s.honours.league === '' ? us.name : clubOf(s.honours.league, us).name}</span>
        )}
        {s.honours.cup !== undefined && (
          <span>, the cup by {s.honours.cup === '' ? us.name : clubOf(s.honours.cup, us).name}</span>
        )}
      </caption>
      <thead>
        <tr>
          <th scope="col" aria-label="Place" />
          <th scope="col">Club</th>
          <th scope="col" title="Played">
            P
          </th>
          <th scope="col" title="Won, drawn, lost">
            W-D-L
          </th>
          <th scope="col" title="Goal difference">
            GD
          </th>
          <th scope="col" title="Points">
            Pts
          </th>
        </tr>
      </thead>
      <tbody>
        {s.table.map((t, i) => {
          const club = t.team === 0 ? us : clubOf(t.name, us);
          const gd = t.scored - t.conceded;
          return (
            <tr key={t.team} class={t.team === 0 ? 'ours' : ''}>
              <td>{i + 1}</td>
              <th scope="row">
                <Shirt club={club} size={18} />
                <span>{club.name}</span>
              </th>
              <td>{t.played}</td>
              <td>
                {t.won}-{t.drawn}-{t.lost}
              </td>
              <td>{gd > 0 ? `+${gd}` : gd < 0 ? `−${-gd}` : 0}</td>
              <td>
                <strong>{t.points}</strong>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function Results({ s }: { s: SeasonReport }) {
  const list = s.results.slice(-4).reverse();
  if (!list.length) return null;
  return (
    <ol class="club-results" data-testid="match-results" aria-label="Latest results">
      {list.map((m) => {
        const by = m.home - m.away || (m.pens ? m.pens[0] - m.pens[1] : 0);
        const how = by > 0 ? 'win' : by < 0 ? 'loss' : 'draw';
        return (
          <li key={`${m.tick}:${m.team}`} class={how}>
            <b title={{ win: 'Won', draw: 'Drawn', loss: 'Lost' }[how]}>
              {{ win: 'W', draw: 'D', loss: 'L' }[how]}
            </b>
            <span>
              {m.home}–{m.away}
              {m.pens ? ` (${m.pens[0]}–${m.pens[1]} pens)` : ''} {m.name}
              {m.gone ? ', away' : ''}
            </span>
            <small>{m.final ? FINAL_NAMES[m.final] : MONTH_NAMES[dateOf(m.tick).month]}</small>
          </li>
        );
      })}
    </ol>
  );
}

function Cabinet({ s }: { s: SeasonReport }) {
  const won = (['league', 'cup', 'plate'] as TitleKind[]).filter((k) => s.titles[k]);
  if (!won.length) return null;
  return (
    <p class="club-cabinet" data-testid="club-cabinet">
      In the cabinet:{' '}
      {won.map((k) => `the ${TITLE_NAMES[k]}${s.titles[k] > 1 ? ` (${s.titles[k]} times)` : ''}`).join(', ')}.
    </p>
  );
}

function Team({
  game,
  r,
  today,
  onBack,
}: {
  game: Game;
  r: FestivalsReport;
  today: MatchSummary | null;
  onBack: (v: FestivalSize) => void;
}) {
  const s = r.season;
  const us = clubOf(game.world.stats.cityName);
  const place = s ? s.table.findIndex((t) => t.team === 0) : -1;
  const back = r.club === 'none' ? null : LEAGUE.backing[r.club];
  return (
    <section class="club" data-testid="club">
      <header>
        <Shirt club={us} size={34} />
        <div>
          <strong>{us.name}</strong>
          <small>
            {!s
              ? 'Its first season starts on the next match day'
              : s.table[place]!.played
                ? `${ORDINAL[place]} of ${s.table.length}, ${plural(s.table[place]!.points, 'point')}`
                : 'The season’s first match'}
          </small>
        </div>
      </header>
      {today ? <Today game={game} m={today} /> : s && <Next game={game} s={s} />}
      <Sizes
        label="How far does the city back its team?"
        testid="club-back"
        value={r.club}
        disabled={game.readOnly || r.stadium === null}
        onPick={onBack}
        options={BACKING.map((b) => ({
          ...b,
          note: b.id === 'none' ? 'Free' : `${formatMoney(LEAGUE.backing[b.id].cost)} a match`,
        }))}
      />
      <p class="festival-facts quiet" data-testid="club-facts">
        {back
          ? `A stronger side, $${back.gate.toFixed(2)} from every seat and the prize money. A win lifts approval for a day; so does a defeat lower it.`
          : 'Back it and the side gets stronger, the city shares the gate, and wins and defeats are felt in approval.'}
      </p>
      {s && (
        <>
          {s.round > 0 && <Table game={game} s={s} />}
          <Results s={s} />
          <Cabinet s={s} />
        </>
      )}
    </section>
  );
}

/** Who somebody on their way to a festival or a match is, and what they are up to (the inspector's two lines). */
export function guestWords(
  game: Game,
  trip: { to: number },
  walker: boolean,
  home: boolean,
): [title: string, what: string] {
  const st = game.world.stats.festivals;
  const how = walker ? 'Walking' : 'Driving';
  if (game.world.civics.get(trip.to)?.def === 'stadium')
    return [
      walker ? `${clubOf(game.world.stats.cityName).name} supporter` : 'Match-day fan',
      home
        ? `${how} home from the match`
        : walker
          ? 'Walking to the match'
          : 'Driving in from the region for the match at the stadium',
    ];
  const now = st?.now;
  const name = now?.civic === trip.to ? festivalWords(now.id) : 'a day out';
  return [
    walker ? 'Festival-goer' : 'Visitor',
    home ? `${how} home from ${name}` : walker ? `Walking to ${name}` : `Driving in for ${name}`,
  ];
}

/** In the stadium's inspector: today's match or the next one, and the way to the table. */
export function StadiumSeason() {
  const game = useGame();
  const ready = lifeReady('festivals');
  useGameUpdates(500);
  const [r] = useReport(game, ready);
  if (!ready || !r) return null;
  const today = game.world.stats.festivals?.match ?? null;
  return (
    <section class="stadium-season life-tinted" data-tint="plum" data-testid="stadium-season">
      {today ? <Today game={game} m={today} /> : r.season && <Next game={game} s={r.season} />}
      <button class="btn" data-testid="stadium-team" onClick={() => openFestivals(game)}>
        <IconFestival width={16} height={16} /> The team, the table and its backing
      </button>
    </section>
  );
}
