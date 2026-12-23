import { useState } from 'preact/hooks';
import { useGameUpdates } from './hooks';

/** How long ago, in words short enough for a button. */
export function agoWords(ms: number): string {
  const m = Math.round(ms / 60_000);
  if (m < 1) return 'a moment ago';
  if (m < 60) return m === 1 ? '1 minute ago' : `${m} minutes ago`;
  const h = Math.round(m / 60);
  return h === 1 ? '1 hour ago' : `${h} hours ago`;
}

/**
 * The city can't go on (`CityHealth`): what happened, and the ways out. Kept to what is true: a save of the city
 * as it stands is offered while its worker answers, and the last save where there is one.
 */
export function StoppedCard() {
  const game = useGameUpdates(300);
  const [busy, setBusy] = useState(false);
  const trouble = game.health.trouble;
  if (!trouble || game.screen) return null;
  const mine = game.keepsSaves;
  const back = mine ? game.lastSave : null;
  const keep = mine && trouble === 'stopped';
  const act = (go: () => Promise<unknown>) => () => {
    setBusy(true);
    void go().finally(() => setBusy(false));
  };
  return (
    <div class="modal-backdrop" data-testid="stopped">
      <div class="modal panel" role="alertdialog" aria-labelledby="stopped-title">
        <h2 id="stopped-title">
          {trouble === 'stopped' ? 'The city has stopped' : 'The city isn’t answering'}
        </h2>
        <p>
          {trouble === 'stopped'
            ? 'Something went wrong in the game, and time can’t go on here.'
            : 'The part of the game that runs it has gone quiet. It may only be busy: this goes away if it answers.'}
          {keep && ' Opening the city again may put it right, from just where it is now.'}
          {!keep && back && ' You can go back to its last save.'}
        </p>
        <div class="modal-actions stopped-actions">
          <button
            class={`btn ${keep || back ? '' : 'active'}`}
            data-testid="stopped-menu"
            disabled={busy}
            onClick={act(() => (game.editor ? game.editor.leave() : game.quitToMenu()))}
          >
            Main menu
          </button>
          {back && (
            <button
              class={`btn ${keep ? '' : 'active'}`}
              data-testid="stopped-back"
              disabled={busy}
              onClick={act(() => game.openLastSave())}
            >
              As it was {agoWords(performance.now() - back.at)}
            </button>
          )}
          {keep && (
            <button
              class="btn active"
              data-testid="stopped-reopen"
              disabled={busy}
              onClick={act(() => game.saveAndReopen())}
            >
              {busy ? 'Saving…' : 'Save and open again'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
