import { QuickMatchScreen } from './Match';
import { ChallengeScreen } from './Challenge';
import { FriendsScreen } from './Friends';
import { ScenarioScreen } from './Scenario';
import { useEffect } from 'preact/hooks';
import { useGameUpdates } from './hooks';
import { MapsScreen } from './Maps';
import { ReportScreen } from './Report';
import { SubmitScreen } from './Submit';
import { BigCityCard, useSlots } from './menus/common';
import { LearnScreen } from './menus/Learn';
import { LoadScreen, SaveScreen } from './menus/Saves';
import { MainMenu, onMenuPop } from './menus/MainMenu';
import { NewGame } from './menus/NewCity';
import { PauseMenu } from './menus/Pause';
import { SettingsScreen } from './menus/Settings';

export { Segmented, Check } from './menus/common';
export { menuSubFromHistory } from './menus/MainMenu';

function FriendsScreenWithLatest() {
  const [slots] = useSlots();
  const latest = slots?.[0];
  return <FriendsScreen latestSlot={latest?.slot ?? null} latestName={latest?.cityName ?? null} />;
}

/** Main menu, new-game screen, pause menu, save/load screens and settings. */
export function Shell() {
  const game = useGameUpdates(100);
  const screen = game.screen;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Escape' || !game.screen || e.defaultPrevented) return;
      e.preventDefault();
      game.closeScreen();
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
      {screen === 'scenarios' && <ScenarioScreen />}
      {screen === 'pause' && <PauseMenu />}
      {screen === 'save' && <SaveScreen />}
      {screen === 'load' && <LoadScreen />}
      {screen === 'settings' && <SettingsScreen />}
      {screen === 'maps' && <MapsScreen />}
      {screen === 'friends' && <FriendsScreenWithLatest />}
      {screen === 'report' && <ReportScreen />}
      {screen === 'submit' && <SubmitScreen />}
      {screen === 'learn' && <LearnScreen />}
      {screen === 'match' && <QuickMatchScreen />}
      {screen === 'challenge' && <ChallengeScreen />}
      <BigCityCard />
    </div>
  );
}
