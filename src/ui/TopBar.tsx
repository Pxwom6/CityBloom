import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { dateOf, formatDate, formatMonth, type Speed } from '../sim/time';
import { formatMoney, formatMoneyShort, formatNumber, useGameUpdates } from './hooks';
import { WEATHER_ICON, weatherBrief, weatherLines, weatherName, winterBadgeText } from './weather';
import { IconPause, IconSpeed1, IconSpeed2, IconSpeed3 } from './icons';
import { Rci } from './Rci';
import { SystemMenu } from './SystemMenu';
import { AdvisorsButton } from './Advisors';
import { CityButton } from './CityPanel';
import { HistoryButton, RegionButton } from './barButtons';
import { LifeButtons, panelsIn } from './Life';
import { NotificationsButton } from './Notifications';
import { nameCut, topbarFolds, topbarRows, type TopbarFold } from './layout';
import { isPhone, uiRem, type Game } from '../game';
import { percent } from '../data/percent';
import { SCREENS, WAR, atWar, piece } from './parts';

const WarRoomButton = piece(WAR, (w) => w.WarRoomButton, atWar);
const RaidChip = piece(WAR, (w) => w.RaidChip, atWar);
const GoalsButton = piece(
  SCREENS,
  (s) => s.GoalsButton,
  (g) => !!g.world.stats.scenario,
);
const RoomChip = piece(
  SCREENS,
  (s) => s.RoomChip,
  (g) => !!g.net,
);

const SPEEDS: { s: Speed; label: string; Icon: typeof IconPause; key: string }[] = [
  { s: 0, label: 'Pause', Icon: IconPause, key: 'Space' },
  { s: 1, label: 'Normal speed', Icon: IconSpeed1, key: '1' },
  { s: 2, label: 'Fast', Icon: IconSpeed2, key: '2' },
  { s: 3, label: 'Fastest', Icon: IconSpeed3, key: '3' },
];

/** The names of City Life's buttons, for the More button's: ", people, newspaper, sticker book". */
const lifeWords = (game: Game): string =>
  panelsIn(game)
    .map((p) => `, ${p.title.toLowerCase()}`)
    .join('');

export function TopBar() {
  const game = useGameUpdates(200);
  const matchLocked = game.match.active && !game.match.kept;
  const st = game.world.stats;
  const date = dateOf(Math.floor(game.world.displayTick));
  const WeatherIcon = WEATHER_ICON[st.weather.kind];
  const winter = winterBadgeText(st.weather);
  const weatherSays = weatherLines(st.weather, game.world.displayTick, game.randomDisasters);
  // Which pop-up is open is the game's to know (`Game.popup`), so Escape and a phone's Back close it.
  const weatherOpen = game.popup === 'weather';
  // On a narrow window the bar folds its lesser buttons into this menu (`#ui[data-bars='compact']`).
  const moreOpen = game.popup === 'more';
  const closeMore = () => game.popup === 'more' && game.openPopup(null);
  const moreRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!moreOpen) return;
    const away = (e: PointerEvent) => {
      if (!moreRef.current?.contains(e.target as Node)) closeMore();
    };
    window.addEventListener('pointerdown', away);
    return () => window.removeEventListener('pointerdown', away);
  }, [moreOpen]);
  // A phone held upright (and a tablet in a room) wraps the bar onto more rows (F11); the panels
  // below it are placed by its height, however many rows a long city name takes.
  // A phone held sideways keeps one row, without the city's name (M49): it has width, not height.
  const rows = topbarRows(uiRem(), !!game.net) && !(isPhone() && window.innerWidth > window.innerHeight);
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = bar.current;
    const ui = document.getElementById('ui');
    if (!rows || !el || !ui) return;
    const fit = () => ui.style.setProperty('--topbar-height', `${el.offsetHeight}px`);
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => {
      watch.disconnect();
      ui.style.removeProperty('--topbar-height');
    };
  }, [rows]);
  // Too much to show on one bar (a raid's or a bomb's chip, a nuclear winter's badge beside a war city's
  // buttons): it folds its lesser buttons into the More menu, as a narrow window's does, and the badge
  // takes its short form (phase 5 checks); still too much, it is pinched as well (`topbarFolds`). Measured
  // after each drawing and on a resize; `saved` is what each step of folding gave back, so it unfolds only
  // once everything would fit again.
  const [fold, setFold] = useState<TopbarFold>(0);
  const saved = useRef([0, 0, 0, 0]);
  const before = useRef(0);
  const [, resized] = useState(0);
  useEffect(() => {
    const on = () => resized((n) => n + 1);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  useLayoutEffect(() => {
    const el = bar.current;
    if (!el || rows) {
      if (fold) setFold(0);
      return;
    }
    const room = parseFloat(getComputedStyle(el).maxWidth) || window.innerWidth - 24;
    // (What spills into the bar's right-hand padding isn't in its `scrollWidth`: on a phone the menu button
    // stood on the bar's rounded end.)
    const last = el.lastElementChild as HTMLElement;
    const spill = isPhone()
      ? last.offsetLeft + last.offsetWidth + parseFloat(getComputedStyle(el).paddingRight)
      : 0;
    // (Nor is what the city's name has given up: "Stone…", in a war city's bar full of buttons.)
    const city = isPhone() ? null : el.querySelector<HTMLElement>('.city');
    const cut = city
      ? nameCut(city.clientWidth, city.scrollWidth, parseFloat(getComputedStyle(city).fontSize))
      : 0;
    const content = Math.max(el.scrollWidth, Math.ceil(spill)) + cut;
    // Just folded a step: what it gave back is the width before less the width now.
    if (fold && before.current) saved.current[fold] = Math.max(0, before.current - content);
    before.current = 0;
    const next = topbarFolds(fold, content, room, saved.current[fold]!, isPhone() ? 3 : 2);
    if (next > fold) before.current = content;
    if (next !== fold) setFold(next);
  });
  // A phone's bar has no room for "$999,999,999" and "+$1,254,732/mo": the millions are rounded there.
  const phone = isPhone();
  // Folded once in a window that isn't narrow, there is room still for what may need the player: the advisors, the
  // notices and the war room stay on the bar, and the rest go in the menu (City Life brought three more).
  const narrow = document.getElementById('ui')?.dataset.bars === 'compact';
  const some = fold === 1 && !narrow;
  const urgent = (
    <>
      <AdvisorsButton />
      <NotificationsButton />
      <WarRoomButton />
    </>
  );
  // (In a shared city, less what this player has just spent and the room is still to hear of.)
  const purse = st.treasury - game.ahead.spent;
  const treasury = phone ? formatMoneyShort(purse) : formatMoney(purse);
  const net = phone ? formatMoneyShort(st.netMonthly, 1_000_000) : formatMoney(st.netMonthly);
  return (
    <div
      ref={bar}
      class={`topbar panel ${st.scenario ? 'scenario' : ''} ${rows ? 'rows' : ''} ${fold ? 'fold' : ''} ${some ? 'some' : ''} ${fold >= 2 ? 'pinch' : ''} ${fold === 3 ? 'squeeze' : ''}`}
      data-testid="topbar"
      data-fold={fold || undefined}
    >
      {st.scenario ? (
        <GoalsButton />
      ) : (
        <span class="city" title={st.cityName}>
          {st.cityName}
        </span>
      )}
      <RoomChip />
      <span class="divider" />
      <button
        class="stat stat-btn"
        data-testid="open-budget"
        title="Open the budget (M)"
        onClick={() => game.openPanel('budget')}
      >
        <span class="label">Treasury</span>
        <span class={`value ${purse < 0 ? 'negative' : ''}`} data-testid="treasury">
          {treasury}
        </span>
        <span class={`sub ${st.netMonthly < 0 ? 'negative' : 'positive'}`} data-testid="net-income">
          {st.netMonthly >= 0 ? '+' : ''}
          {net}/mo
        </span>
      </button>
      <div class="stat stat-pop">
        <span class="label">
          <span class="label-long">Population</span>
          <span class="label-short">Pop.</span>
        </span>
        <span class="value" data-testid="population">
          {formatNumber(st.population)}
        </span>
      </div>
      <div class="stat stat-jobs">
        <span class="label">Jobs</span>
        <span class="value" data-testid="jobs">
          {formatNumber(st.jobsFilled)} / {formatNumber(st.jobs)}
        </span>
      </div>
      <div class="stat stat-approval" title="City approval: how happy residents are overall">
        <span class="label">Approval</span>
        <span class="value" data-testid="approval">
          {st.population > 0 ? percent(st.approval) : '—'}
        </span>
      </div>
      <Rci />
      <span class="topbar-break" />
      <div class="topbar-more" ref={moreRef}>
        <button
          class="btn icon more-toggle"
          data-testid="open-more"
          aria-label="More"
          aria-haspopup="true"
          aria-expanded={moreOpen}
          title={`More: city, history, region${lifeWords(game)}${some ? '' : `, advisors, notifications${game.world.stats.war?.hq != null ? ', war room' : ''}`}`}
          onClick={() => game.togglePopup('more')}
        >
          ⋯
        </button>
        <div
          class={`topbar-panels panel ${moreOpen ? 'open' : ''}`}
          data-testid="topbar-panels"
          onClick={closeMore}
        >
          <CityButton />
          <HistoryButton />
          <RegionButton />
          <LifeButtons />
          {!some && urgent}
        </div>
      </div>
      {some && urgent}
      <RaidChip />
      {winter && (
        <button
          class="btn winter-badge"
          data-testid="winter-badge"
          aria-label={winter.long}
          title={weatherSays.join('\n')}
          onClick={() => game.togglePopup('weather')}
        >
          <span class="winter-long">{winter.long}</span>
          <span class="winter-short">{winter.short}</span>
        </button>
      )}
      <span class="divider" />
      <button
        class="stat stat-btn stat-date"
        data-testid="weather"
        aria-expanded={weatherOpen}
        title={weatherSays.join('\n')}
        onClick={() => game.togglePopup('weather')}
      >
        <span class="label weather-label">
          <WeatherIcon width={13} height={13} />
          {weatherBrief(st.weather)}
        </span>
        <span class="value date-long" data-testid="date">
          {formatDate(date)}
        </span>
        <span class="value date-short">{formatMonth(Math.floor(game.world.displayTick))}</span>
      </button>
      {weatherOpen && (
        <div class="weather-pop panel" data-testid="weather-panel" role="dialog" aria-label="Weather">
          <header>
            <strong>
              <WeatherIcon width={16} height={16} /> {weatherName(st.weather.kind, st.weather.strength)}
            </strong>
            <button class="btn icon" aria-label="Close" onClick={() => game.openPopup(null)}>
              ×
            </button>
          </header>
          {weatherSays.map((l) => (
            <p key={l}>{l}</p>
          ))}
        </div>
      )}
      <div class="speed" role="group" aria-label="Simulation speed">
        {SPEEDS.map(({ s, label, Icon, key }) => (
          <button
            key={s}
            class={`btn icon ${game.speed === s ? 'active' : ''}`}
            // A quick match runs at one speed for everyone (M43): the buttons show it, nothing more.
            title={matchLocked ? 'A quick match runs at one speed for everyone' : `${label} (${key})`}
            aria-label={label}
            data-testid={`speed-${s}`}
            disabled={matchLocked}
            onClick={() => game.setSpeed(s)}
          >
            <Icon />
          </button>
        ))}
      </div>
      <SystemMenu />
    </div>
  );
}
