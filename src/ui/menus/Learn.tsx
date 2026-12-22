import { useGame } from '../hooks';
import { LESSONS } from '../../client/lessons';

/**
 * Learn (M42): short lessons, each a few minutes on a small prepared town; a tick for the ones done.
 */
export function LearnScreen() {
  const game = useGame();
  const done = new Set(game.settings.lessonsDone);
  return (
    <div class="shell-card panel learn-screen" data-testid="learn-screen">
      <header>
        <h2>Learn</h2>
        <span class="muted">
          Short lessons, each on a small town made for it. Nothing here touches your own cities.
        </span>
      </header>
      <ul class="learn-list">
        {LESSONS.map((l) => (
          <li key={l.id} class={`learn-item ${done.has(l.id) ? 'done' : ''}`} data-testid={`lesson-${l.id}`}>
            <div class="learn-text">
              <b>
                {done.has(l.id) && (
                  <span class="learn-tick" aria-label="done">
                    ✓{' '}
                  </span>
                )}
                {l.title}
              </b>
              <small class="muted">
                {l.minutes} min · {l.blurb}
              </small>
              {l.optIn && <small class="learn-note">{l.optIn}</small>}
              {l.soon && <small class="learn-note">{l.soon}</small>}
            </div>
            <button
              class="btn"
              data-testid={`lesson-start-${l.id}`}
              disabled={!!l.soon}
              onClick={() => (location.href = `${location.pathname}?lesson=${l.id}`)}
            >
              {done.has(l.id) ? 'Again' : 'Start'}
            </button>
          </li>
        ))}
      </ul>
      <footer class="shell-actions">
        <button class="btn active" data-testid="shell-back" onClick={() => game.closeScreen()}>
          Back
        </button>
      </footer>
    </div>
  );
}
