import { relayUrl } from '../../net/multiplayer';
import { useRef } from 'preact/hooks';
import { dateOf, formatDate } from '../../sim/time';
import { exportSave } from '../../client/saves';
import { useGame } from '../hooks';
import { ImportInput } from './common';

export function PauseMenu() {
  const game = useGame();
  const file = useRef<HTMLInputElement>(null);
  const st = game.world.stats;
  // A quick match's clock doesn't stop for menus (M43), and its city is kept only from the results.
  const inMatch = game.match.active && !game.match.kept;
  const running = !!game.net || inMatch;
  return (
    <div class="shell-card panel pause-menu" data-testid="pause-menu">
      <header>
        {/* A shared city doesn't pause for menus: it runs at the room's speed (review, minor). */}
        <h2>{running ? 'Menu' : 'Paused'}</h2>
        <span class="muted">
          {st.cityName} · {formatDate(dateOf(st.tick))}
          {game.net && ' · the city keeps running for everyone'}
          {inMatch && ' · the match’s clock keeps running'}
        </span>
      </header>
      <nav class="shell-nav compact">
        <button class="shell-btn primary" data-testid="pause-resume" onClick={() => game.resume()}>
          <span>{running ? 'Back to the city' : 'Resume'}</span>
        </button>
        {/* The tutorial left for now (M42) carries on from the step it was on. */}
        {game.settings.tutorialStep >= 0 && game.settings.tutorialAway && (
          <button
            class="shell-btn"
            data-testid="pause-tutorial"
            onClick={() => {
              game.continueTutorial();
              game.resume();
            }}
          >
            <span>Continue the tutorial</span>
            <small>step {game.settings.tutorialStep + 1}</small>
          </button>
        )}
        {/* A neighbour's city seen read-only is never saved here (F5); nor a match city mid-match (M43). */}
        {!game.readOnly && !inMatch && (
          <>
            <button class="shell-btn" data-testid="pause-save" onClick={() => game.openScreen('save')}>
              <span>Save city…</span>
            </button>
            <button
              class="shell-btn"
              data-testid="menu-save"
              disabled={game.saving}
              onClick={() => void game.saveTo('quick', 'Quick save')}
            >
              <span>Quick save</span>
            </button>
          </>
        )}
        {!inMatch && (
          <button class="shell-btn" data-testid="pause-load" onClick={() => game.openScreen('load')}>
            <span>Load city…</span>
          </button>
        )}
        <button class="shell-btn" data-testid="pause-settings" onClick={() => game.openScreen('settings')}>
          <span>Settings</span>
        </button>
        <button class="shell-btn quiet" data-testid="pause-submit" onClick={() => game.openSubmit()}>
          <span>Send an idea</span>
        </button>
        <button class="shell-btn quiet" data-testid="pause-report" onClick={() => game.openScreen('report')}>
          <span>Report a problem</span>
        </button>
        {!game.net && !game.readOnly && !game.region && <InviteButtons />}
        <div class="shell-row">
          {!game.readOnly && !inMatch && (
            <button
              class="shell-btn"
              data-testid="pause-export"
              onClick={async () => {
                if ((await exportSave(await game.client.save())) !== 'cancelled') game.backedUp();
              }}
            >
              <span>Export to file</span>
            </button>
          )}
          {!inMatch && (
            <button class="shell-btn" data-testid="pause-import" onClick={() => file.current?.click()}>
              <span>Import file</span>
            </button>
          )}
        </div>
        <button class="shell-btn quiet" data-testid="pause-quit" onClick={() => void game.quitToMenu()}>
          <span>{inMatch ? 'Leave the match' : 'Quit to main menu'}</span>
          <small>
            {inMatch
              ? game.match.kind === 'p2p' && game.match.isHost
                ? 'The match ends for everyone: it runs in this browser.'
                : 'You’re out of the match; it goes on for the others.'
              : game.readOnly
                ? 'You were only visiting: nothing is saved.'
                : game.net?.host
                  ? 'The room closes for everyone: it runs in this browser. Your city is autosaved first.'
                  : game.net
                    ? 'You leave the room; the city carries on for the others. A copy is autosaved here first.'
                    : 'Your city is autosaved first.'}
          </small>
        </button>
      </nav>
      <ImportInput inputRef={file} />
    </div>
  );
}

/** Share the city being played (M30): online, or straight from this browser. */
function InviteButtons() {
  const game = useGame();
  const online = !!relayUrl();
  const host = async (kind: 'online' | 'p2p') => {
    game.closeScreen();
    if (await game.hostRoom(kind)) game.openPanel('room');
  };
  return (
    <div class="shell-row">
      <button
        class="shell-btn"
        data-testid="pause-invite"
        title={
          online
            ? 'Share this city in an online room: friends join with its code or invite link'
            : 'Share this city from this browser: friends connect straight to you while you play'
        }
        onClick={() => void host(online ? 'online' : 'p2p')}
      >
        <span>Invite friends</span>
        <small>{online ? 'an online room' : 'from this computer'}</small>
      </button>
      {online && (
        <button
          class="shell-btn"
          data-testid="pause-invite-p2p"
          title="Friends connect straight to this browser, so they can see your internet (IP) address; an online room doesn't share it"
          onClick={() => void host('p2p')}
        >
          <span>Host on this computer</span>
        </button>
      )}
    </div>
  );
}
