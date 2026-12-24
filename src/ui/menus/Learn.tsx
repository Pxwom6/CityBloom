import { useGame } from '../hooks';
import { LESSONS, type Lesson } from '../../client/lessons';
import { IconBook, IconSwords, IconTick } from '../icons';
import { MenuScreen } from './kit';
import { LessonArt, hasLessonArt } from './lessonArt';
import { IconClock } from './scenarioIcons';
import { goTo } from '../../client/goTo';

/**
 * Learn (M42): short lessons, each a few minutes on a small prepared town; a tick for the ones done, and
 * the next one to take marked.
 */
export function LearnScreen() {
  const game = useGame();
  const done = new Set(game.settings.lessonsDone);
  const count = LESSONS.filter((l) => done.has(l.id)).length;
  // The next to take: the first one not done, in the list's order (war is for those who want it).
  const next =
    LESSONS.find((l) => !done.has(l.id) && !l.soon && !l.optIn) ??
    LESSONS.find((l) => !done.has(l.id) && !l.soon);
  const start = (l: Lesson) => goTo(`${location.pathname}?lesson=${l.id}`);
  return (
    <MenuScreen
      icon={IconBook}
      tint="green"
      title="Learn"
      note={
        <>
          A few minutes each<span class="learn-safe">, in a little town of its own. Yours are safe.</span>
        </>
      }
      testid="learn-screen"
      size="l"
      class="learn-lessons"
      back={() => game.closeScreen()}
      aside={
        <span
          class="learn-count"
          role="img"
          data-testid="learn-count"
          aria-label={`${count} of ${LESSONS.length} lessons done`}
        >
          <span class="learn-tick">
            <IconTick />
          </span>
          <b>{count}</b>
          <span>/ {LESSONS.length}</span>
        </span>
      }
      foot={
        next && (
          <button class="mbtn primary" data-testid="learn-next" onClick={() => start(next)}>
            <span>{count === 0 ? `Start with ${next.title}` : `Next: ${next.title}`}</span>
          </button>
        )
      }
    >
      <ul class="learn-cards">
        {LESSONS.map((l) => {
          const was = done.has(l.id);
          return (
            <li key={l.id} class={was ? 'done' : ''} data-testid={`lesson-${l.id}`}>
              <button
                class={`mpick learn-card ${l === next ? 'next' : ''}`}
                data-testid={`lesson-start-${l.id}`}
                disabled={!!l.soon}
                aria-label={`${was ? 'Again' : 'Start'}: ${l.title}, ${l.minutes} minutes${was ? ', done' : ''}`}
                aria-describedby={`lesson-about-${l.id}`}
                onClick={() => start(l)}
              >
                <span class="mpick-pic">
                  {hasLessonArt(l.id) ? <LessonArt id={l.id} /> : <IconBook />}
                  {l === next && <span class="learn-flag">{count === 0 ? 'Start here' : 'Next'}</span>}
                  {was && (
                    <span class="learn-tick">
                      <IconTick />
                    </span>
                  )}
                </span>
                <span class="mpick-text">
                  <strong>{l.title}</strong>
                  <small id={`lesson-about-${l.id}`}>
                    {l.blurb}
                    {l.optIn && (
                      <span class="learn-note">
                        <IconSwords />
                        {l.optIn}
                      </span>
                    )}
                    {l.soon && <span class="learn-note">{l.soon}</span>}
                  </small>
                  <span class="learn-foot">
                    <span class="learn-time">
                      <IconClock />
                      {l.minutes} min
                    </span>
                    {!l.soon && <span class="learn-go">{was ? 'Again' : 'Start'}</span>}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </MenuScreen>
  );
}
