import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { isPhone, type Game } from '../game';
import { Apart } from './Apart';
import { DebugPanel } from './DebugPanel';
import { GameContext, useGame } from './hooks';
import { TopBar } from './TopBar';
import { HeldTip } from './choice';
import { MapLegend, RadiationTip, ToolHintLabel, ToolQuestionCard, Toolbar } from './Toolbar';
import { Inspector } from './Inspector';
import { ToastLayer } from './App';
import { formatMoney, useGameUpdates } from './hooks';
import { BudgetPanel } from './Budget';
import { AdvisorsPanel } from './Advisors';
import { NotificationsPanel } from './Notifications';
import { ThoughtsFeed } from './Thoughts';
import { CityPanel, MilestoneBanner } from './CityPanel';
import { PauseMenu } from './menus/Pause';
import { StoppedCard } from './Stopped';
import { Shell } from './Shell';
import { TipCard, TutorialCard } from './Guide';
import { RoomIntroCard } from './RoomIntro';
import { ShortcutSheet } from './ShortcutSheet';
import { SillyCard } from './Silly';
import { PhotoMode } from './PhotoMode';
import { LifePanels } from './Life';
import { PaperNotice } from './Paper';
import { typingIn } from '../client/keys';
import { calendarSpan } from '../sim/time';
import { plural } from '../sim/words';
import { lifeReady } from '../data/cityLife';
import { OnItsWay, useLater } from './Later';
import { PANELS, SCREENS, WAR, atWar, piece } from './parts';
import { goTo } from '../client/goTo';
import { SEAT } from '../client/seatPart';
import { STREET } from '../client/streetPart';
import { MATES } from '../client/streetMates';
import { WalkDown } from './WalkDown';
import { newsDue } from '../client/news';

const RoomPanel = piece(
  SCREENS,
  (s) => s.RoomPanel,
  (g) => !!g.net,
);
const MatchHud = piece(
  SCREENS,
  (s) => s.MatchHud,
  (g) => g.match.active,
);
const RunViewerBar = piece(
  SCREENS,
  (s) => s.RunViewerBar,
  (g) => !!g.watchingRun,
);
const inScenario = (g: Game) => !!g.world.stats.scenario || !!g.challengeDef;
const GoalsPanel = piece(SCREENS, (s) => s.GoalsPanel, inScenario);
const ScenarioBrief = piece(SCREENS, (s) => s.ScenarioBrief, inScenario);
const ScenarioEnd = piece(SCREENS, (s) => s.ScenarioEnd, inScenario);
const WarRoomPanel = piece(WAR, (w) => w.WarRoomPanel, atWar);
const FallenCard = piece(WAR, (w) => w.FallenCard, atWar);
const BattleMapPanel = piece(WAR, (w) => w.BattleMapPanel, atWar);
const BattleBar = piece(WAR, (w) => w.BattleBar, atWar);
const LiveBar = piece(WAR, (w) => w.LiveBar, atWar);
const ViewerBar = piece(WAR, (w) => w.ViewerBar, atWar);
const AtomCountdown = piece(WAR, (w) => w.AtomCountdown, atWar);
const AtomAftermath = piece(WAR, (w) => w.AtomAftermath, atWar);
const CleanupBar = piece(
  WAR,
  (w) => w.CleanupBar,
  (g) => g.tools.activeId === 'cleanup',
);
const EditorApp = piece(PANELS, (p) => p.EditorApp);

function Shortcuts({ game }: { game: Game }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (typingIn(e)) return;
      // A menu, or a card over the city (a scenario's brief), has the keys to itself.
      if (game.screen || game.modal) return;
      // The active tool has first claim on a key (its listener runs first and marks what it
      // handled): with the road tool open, G toggles grid snap, not the scenario's goals.
      if (e.defaultPrevented) return;
      if (e.code === 'Backquote') game.toggleDebug();
      else if (e.code === 'Space') {
        e.preventDefault();
        game.setSpeed(game.speed === 0 ? 1 : 0);
      } else if (e.code === 'Digit1') game.setSpeed(1);
      else if (e.code === 'Digit2') game.setSpeed(2);
      else if (e.code === 'Digit3') game.setSpeed(3);
      // The war room (M34): Shift+M, before M's budget (which ignores Shift).
      else if (e.code === 'KeyM' && e.shiftKey && !e.ctrlKey && !e.metaKey) {
        if (game.world.stats.war?.hq != null) game.openPanel('war');
        else if (game.world.stats.war) game.toast('Build a military HQ to open the war room', 'info', 3000);
      } else if (e.code === 'KeyM' && !e.ctrlKey && !e.metaKey) game.openPanel('budget');
      else if (e.code === 'KeyJ' && !e.ctrlKey && !e.metaKey) game.openPanel('advisors');
      else if (e.code === 'KeyN' && e.shiftKey && !e.ctrlKey && !e.metaKey) game.openPanel('region');
      // The battle map (M39), with a live battle to command or watch; O is also the road tool's one-way
      // toggle, which has first claim on it.
      else if (e.code === 'KeyO' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey)
        game.toggleBattleMap();
      else if (e.code === 'KeyN' && !e.ctrlKey && !e.metaKey) game.openPanel('notifications');
      else if (e.code === 'KeyP' && !e.ctrlKey && !e.metaKey) game.openPanel('city');
      else if (e.code === 'KeyY' && !e.ctrlKey && !e.metaKey) game.openPanel('history');
      else if (e.code === 'KeyG' && !e.ctrlKey && !e.metaKey && !e.shiftKey && game.world.stats.scenario)
        game.openPanel('goals');
      else if (e.code === 'KeyL' && !e.ctrlKey && !e.metaKey)
        game.overlay.set(game.overlay.active ? null : 'power');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [game]);
  return null;
}

/** Whether something of the game is so, re-rendering only when that changes (the rest of the app updates itself). */
function useWhether(game: Game, is: (g: Game) => boolean): boolean {
  const [on, setOn] = useState(is(game));
  useEffect(() => game.subscribe(() => setOn(is(game))), [game]);
  return on;
}

/** A lesson that goes on down in the street (Learn's "Down in the street"): its card, under the buttons at the top. */
function StreetLesson() {
  const game = useGameUpdates(300);
  const s = game.street;
  if (!game.tutorial?.lesson || !s || s.phase !== 'on' || s.indoors.away) return null;
  return (
    <div class="street-lesson">
      <TutorialCard />
    </div>
  );
}

/** What's new, once, at a quiet moment: twice in a row nothing else going on (`src/client/news.ts`). */
function TellNews() {
  const game = useGame();
  useEffect(() => {
    let calm = 0;
    const timer = setInterval(() => {
      calm = newsDue(game) ? calm + 1 : 0;
      if (calm > 1) game.openScreen('news');
    }, 1_000);
    return () => clearInterval(timer);
  }, [game]);
  return null;
}

/** Everything on a city's page (and the map editor's): `src/late/town.ts`, which the menu doesn't wait for. */
export function TownApp({ game }: { game: Game }) {
  const photo = useWhether(game, (g) => !!g.photo);
  const street = useWhether(game, (g) => !!g.street);
  const seat = useWhether(game, (g) => !!g.seat);
  // The map editor (M24) has its own bars; on a phone it says plainly it needs a bigger screen (M49).
  if (game.mode === 'editor')
    return (
      <GameContext.Provider value={game}>
        <Apart>
          {isPhone() ? <PhoneEditorNotice /> : <EditorApp />}
          <StoppedCard />
          <ToastLayer />
        </Apart>
      </GameContext.Provider>
    );
  // On a coaster there is only the ride (src/seat), wherever they got on.
  if (seat && SEAT.here)
    return (
      <GameContext.Provider value={game}>
        <Apart>
          <SEAT.here.SeatView />
          <Shell />
          <StoppedCard />
        </Apart>
      </GameContext.Provider>
    );
  // Down in the street there is only the street (src/ui/street).
  if (street && STREET.here)
    return (
      <GameContext.Provider value={game}>
        <Apart>
          <STREET.here.StreetView />
          <Friends down />
          <StreetLesson />
          {/* (A room, from one of its doors.) */}
          <Shell />
          <StoppedCard />
        </Apart>
      </GameContext.Provider>
    );
  // Photo mode shows only its own panel (M16).
  if (photo)
    return (
      <GameContext.Provider value={game}>
        <Apart>
          <PhotoMode />
          <StoppedCard />
        </Apart>
      </GameContext.Provider>
    );
  return (
    <GameContext.Provider value={game}>
      <Apart>
        <Shortcuts game={game} />
        <TopBar />
        <DebugPanel />
        {/* Watching a battle (M35), the viewer bar takes the visit banner's place. */}
        {game.readOnly ? !game.viewing && !game.watchingRun && <VisitBanner /> : <Toolbar />}
        <RunViewerBar />
        {isPhone() && <WalkDown />}
        <TellNews />
        <ToolHintLabel />
        <ToolQuestionCard />
        <HeldTip />
        <Inspector />
        <MapLegend />
        <RadiationTip />
        <BudgetPanel />
        <AdvisorsPanel />
        <NotificationsPanel />
        <CityPanel />
        <GoalsPanel />
        <LaterPanels />
        <LifePanels />
        <WarRoomPanel />
        <FallenCard />
        <BattleMapPanel />
        <UnderBar
          cards={
            <Apart>
              <BattleBar />
              <LiveBar />
              <AtomCountdown />
              <SillyCard />
              <CleanupBar />
              <Friends />
              <MoneyBanner />
              <BackupCard />
              {isPhone() && <MilestoneBanner />}
            </Apart>
          }
          lesson={
            <Apart>
              <TutorialCard />
              <TipCard />
              <RoomIntroCard />
              <PaperNotice />
            </Apart>
          }
          notices={<ToastLayer />}
        />
        <AtomAftermath />
        <ViewerBar />
        <RoomPanel />
        <MatchHud />
        {!isPhone() && <MilestoneBanner />}
        <ThoughtsFeed />
        <Bankrupt />
        <StoppedCard />
        <ShortcutSheet />
        <ScenarioBrief />
        <ScenarioEnd />
        <Shell Pause={PauseMenu} />
      </Apart>
    </GameContext.Provider>
  );
}

/** The panels that come after the city is open, and what each is called while it is on its way. */
const LATER_PANELS: Record<string, string> = {
  districts: 'Districts',
  history: 'City history',
  buildings: 'My buildings',
  region: 'Region',
  stickers: 'Sticker book',
};

function LaterPanels() {
  const game = useGameUpdates(300);
  const wanted = LATER_PANELS[game.panel ?? ''];
  // (`main.ts` brings them once the city is on show; a panel opened before that asks for them now.)
  const p = useLater(PANELS, !!wanted);
  if (p)
    return (
      <Apart>
        <p.TimelapseCard />
        <p.HistoryPanel />
        <p.DistrictsPanel />
        <p.MyBuildingsPanel />
        {lifeReady('stickers') && <p.StickersPanel />}
        <p.RegionPanel />
      </Apart>
    );
  if (!wanted) return null;
  return (
    <aside class="advisors panel" data-testid="panel-waiting">
      <header>
        <h2>{wanted}</h2>
        <button class="btn icon" aria-label="Close" onClick={() => game.closePanel(game.panel!)}>
          ×
        </button>
      </header>
      <div class="advisors-list">
        <OnItsWay part={PANELS} />
      </div>
    </aside>
  );
}

/**
 * What comes up over the map by itself: the cards (a battle, a bomb on its way, money, a backup), what
 * teaches, and the notices. On a phone they are one column under the top bar, so none lands on another or on
 * the tools (`.under-bar` in main.css says where things may stand); elsewhere each has its own spot.
 */
function UnderBar(p: { cards: ComponentChildren; lesson: ComponentChildren; notices: ComponentChildren }) {
  useGameUpdates(500);
  if (!isPhone())
    return (
      <>
        {p.cards}
        {p.lesson}
        {p.notices}
      </>
    );
  return (
    <div class="under-bar">
      <div class="cards">{p.cards}</div>
      <div class="lesson">{p.lesson}</div>
      {p.notices}
    </div>
  );
}

/**
 * The map editor on a phone (M49): painting ground, water and forest by hand at map scale needs a
 * bigger screen, so it says so rather than showing its bars squeezed.
 */
function PhoneEditorNotice() {
  return (
    <div class="modal-backdrop" data-testid="editor-phone">
      <div class="modal panel">
        <h2>The map editor needs a bigger screen</h2>
        <p>
          Painting land, water and forest across a whole map takes a tablet or a computer. Make your map
          there, and your cities on it play on a phone too.
        </p>
        <div class="modal-actions">
          <button class="btn active" data-testid="editor-phone-back" onClick={() => goTo(location.pathname)}>
            Back to the main menu
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * An iPhone's suggestion to export a backup (M49): Safari may clear a site's saved cities after a
 * few weeks unused, and a file in Files is safe from that.
 */
function BackupCard() {
  const game = useGameUpdates(1000);
  if (!game.backupNudge || game.screen) return null;
  return (
    <div class="backup-card panel" data-testid="backup-card" role="status">
      <p>
        Safari may clear saved cities if Citybloom isn’t opened for a few weeks. Keep a copy of{' '}
        <strong>{game.world.stats.cityName}</strong> in Files?
      </p>
      <div class="actions">
        <button class="btn" data-testid="backup-later" onClick={() => game.backedUp()}>
          Not now
        </button>
        <button class="btn active" data-testid="backup-export" onClick={() => void game.exportCity()}>
          Export a copy
        </button>
      </div>
    </div>
  );
}

/**
 * Friends in the street (Step Inside): `down` there, their button and the games; from above, one who wants a game or is
 * looking round this city. (What draws it comes when somebody first goes down, which may be after the player has.)
 */
function Friends({ down }: { down?: boolean }) {
  const game = useGameUpdates(500);
  const part = useLater(MATES, false);
  const { here } = game.mates;
  if (!part || !here) return null;
  return down ? <part.MatesDown mates={here} /> : <part.MatesUp mates={here} />;
}

/** The end of a city that ran out of money. */
function Bankrupt() {
  const game = useGameUpdates(300);
  const st = game.world.stats;
  if (!st.bankrupt) return null;
  return (
    <div class="modal-backdrop" data-testid="bankrupt">
      <div class="modal panel">
        <h2>The city is bankrupt</h2>
        <p>
          {st.cityName} ran out of money and couldn't recover in time. The regional authority has taken over
          its finances.
        </p>
        <div class="modal-actions">
          {game.scoreToPost && (
            <button class="btn" data-testid="bankrupt-post" onClick={() => game.openChallengeEnd()}>
              Post score
            </button>
          )}
          <button class="btn" data-testid="bankrupt-load" onClick={() => game.openScreen('load')}>
            Load a saved city
          </button>
          <button class="btn active" data-testid="bankrupt-menu" onClick={() => goTo(location.pathname)}>
            Main menu
          </button>
        </div>
      </div>
    </div>
  );
}

/** Escalating money warnings. */
function MoneyBanner() {
  const game = useGameUpdates(300);
  const st = game.world.stats;
  // (Nor on a visit: it is somebody else's money.)
  if (st.bankrupt || game.readOnly) return null;
  if (st.treasury < 0) {
    const left = Math.max(0, 48 - st.negativeHours);
    return (
      <div class="banner bad" data-testid="money-warning" role="alert">
        The treasury is empty <span class="amount">({formatMoney(st.treasury)})</span>. Raise taxes, cut
        funding or take a loan: bankruptcy in about {calendarSpan(left)}.
      </div>
    );
  }
  if (st.netMonthly < 0 && st.treasury < -st.netMonthly * 3) {
    const months = Math.floor(st.treasury / -st.netMonthly);
    return (
      <div class="banner warn" data-testid="money-warning" role="status">
        Money is running low: at <span class="amount">{formatMoney(st.netMonthly)}</span> a month, the
        treasury lasts {months < 1 ? 'less than a month' : `about ${plural(months, 'month')}`}.
      </div>
    );
  }
  return null;
}

/** Looking round a neighbour's city (M32): read-only, with the way back. */
function VisitBanner() {
  const game = useGameUpdates(1000);
  return (
    <div class="visit-banner panel" data-testid="visit-banner">
      <span>
        Visiting <strong>{game.world.stats.cityName}</strong> as it was last saved: look round, nothing can be
        changed.
      </span>
      {game.walks && (
        <button
          class="btn active"
          data-testid="visit-walk"
          onClick={() => {
            const { x, z } = game.renderer.controller.goal;
            void game.goDown({ x, z });
          }}
        >
          Walk about
        </button>
      )}
      <button class="btn" onClick={() => (history.length > 1 ? history.back() : window.close())}>
        Back to my city
      </button>
    </div>
  );
}
