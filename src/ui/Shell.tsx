import type { ComponentType } from 'preact';
import { useEffect } from 'preact/hooks';
import type { Screen } from '../game';
import { latestToShare } from '../client/autosave';
import { useGame, useGameUpdates } from './hooks';
import { IconBook, IconBuild, IconChat, IconHouse, IconTerrain, IconTrophy, IconWalk } from './icons';
import { OnItsWay, useLater } from './Later';
import { BigCityCard, useSlots } from './menus/common';
import { LoadScreen, SaveScreen } from './menus/Saves';
import { MainMenu, onMenuPop } from './menus/MainMenu';
import { NewGame } from './menus/NewCity';
import { MenuScreen, type Tint } from './menus/kit';
import { IconFriends, IconStopwatch, IconTicket } from './menus/playIcons';
import { SettingsScreen } from './menus/Settings';
import { IconBug } from './menus/SettingsIcons';
import { BUILDER, INSIDE, SCREENS } from './parts';

export { Segmented, Check } from './menus/common';
export { menuSubFromHistory } from './menus/MainMenu';

type Screens = typeof import('../late/screens');

/** Those screens, each with the lid it has while it is on its way: its own colour, picture and name. */
const LATER_SCREENS: Partial<
  Record<
    Screen,
    { title: string; tint: Tint; size?: 's' | 'l'; icon: typeof IconBook; of: (s: Screens) => ComponentType }
  >
> = {
  scenarios: { title: 'Scenarios', tint: 'blue', size: 'l', icon: IconTrophy, of: (s) => s.ScenarioScreen },
  maps: { title: 'Map editor', tint: 'orange', size: 'l', icon: IconTerrain, of: (s) => s.MapsScreen },
  shareMap: {
    title: 'Share this map',
    tint: 'orange',
    size: 'l',
    icon: IconTicket,
    of: (s) => s.ShareMapScreen,
  },
  friendMap: {
    title: 'Play a friend’s map',
    tint: 'orange',
    size: 'l',
    icon: IconTicket,
    of: (s) => s.FriendMapScreen,
  },
  friends: { title: 'Play with friends', tint: 'violet', icon: IconFriends, of: friendsWithLatest },
  report: { title: 'Report a problem', tint: 'red', size: 's', icon: IconBug, of: (s) => s.ReportScreen },
  submit: { title: 'Send it in', tint: 'green', icon: IconChat, of: (s) => s.SubmitScreen },
  learn: { title: 'Learn', tint: 'green', size: 'l', icon: IconBook, of: (s) => s.LearnScreen },
  news: { title: 'What’s new', tint: 'orange', size: 'l', icon: IconWalk, of: (s) => s.NewsScreen },
  match: {
    title: 'Quick match',
    tint: 'violet',
    size: 'l',
    icon: IconStopwatch,
    of: (s) => s.QuickMatchScreen,
  },
  challenge: {
    title: 'This week’s challenge',
    tint: 'orange',
    size: 'l',
    icon: IconTrophy,
    of: (s) => s.ChallengeScreen,
  },
};

let friends: ComponentType | null = null;
function friendsWithLatest({ FriendsScreen }: Screens): ComponentType {
  // (Made once: another function each time would be another screen, and what was typed in it lost.)
  friends ??= function FriendsScreenWithLatest() {
    const [slots] = useSlots();
    const latest = slots && latestToShare(slots);
    return <FriendsScreen latestSlot={latest?.slot ?? null} latestName={latest?.cityName ?? null} />;
  };
  return friends;
}

function LaterScreen({ screen }: { screen: Screen }) {
  const game = useGame();
  const here = useLater(SCREENS);
  const s = LATER_SCREENS[screen]!;
  if (here) {
    const Page = s.of(here);
    return <Page />;
  }
  return (
    <MenuScreen
      icon={s.icon}
      tint={s.tint}
      title={s.title}
      size={s.size ?? 'm'}
      testid={`${screen}-waiting`}
      back={() => game.closeScreen()}
    >
      <OnItsWay part={SCREENS} />
    </MenuScreen>
  );
}

/** The builder fills the screen: a building needs the room, on a phone above all. */
function BuilderHere() {
  const game = useGame();
  const here = useLater(BUILDER);
  if (here) return <here.BuilderScreen />;
  return (
    <MenuScreen
      icon={IconBuild}
      tint="orange"
      title="Builder"
      testid="builder-waiting"
      back={() => game.closeScreen()}
    >
      <OnItsWay part={BUILDER} />
    </MenuScreen>
  );
}

/** Inside a building: the room fills the screen. */
function InsideHere() {
  const game = useGame();
  const here = useLater(INSIDE);
  if (here) return <here.RoomScreen />;
  return (
    <MenuScreen
      icon={IconHouse}
      tint="orange"
      title="Knock, knock…"
      testid="inside-waiting"
      back={() => game.closeScreen()}
    >
      <OnItsWay part={INSIDE} />
    </MenuScreen>
  );
}

/** Main menu, new-game screen, pause menu (a city's: `Pause`), save/load screens and settings. */
export function Shell({ Pause }: { Pause?: ComponentType }) {
  const game = useGameUpdates(100);
  const screen = game.screen;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Escape' || !game.screen || e.defaultPrevented) return;
      e.preventDefault();
      // (Held down, Escape opened the pause menu and shut it again.)
      if (!e.repeat) game.stepOut();
    };
    // The phone's back gesture steps out of the main menu's sub-menus (Menu tidy).
    const onPop = () => onMenuPop(game);
    window.addEventListener('keydown', onKey);
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('popstate', onPop);
    };
  }, [game]);
  if (!screen) return null;
  return (
    <div class={`shell ${game.mode}`} data-testid="shell">
      {screen === 'main' && <MainMenu />}
      {screen === 'newGame' && <NewGame />}
      {screen === 'pause' && Pause && <Pause />}
      {screen === 'save' && <SaveScreen />}
      {screen === 'load' && <LoadScreen />}
      {screen === 'settings' && <SettingsScreen />}
      {LATER_SCREENS[screen] && <LaterScreen key={screen} screen={screen} />}
      {screen === 'builder' && <BuilderHere />}
      {screen === 'inside' && <InsideHere />}
      <BigCityCard />
    </div>
  );
}
