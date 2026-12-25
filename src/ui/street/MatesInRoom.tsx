import { useEffect, useReducer, useState } from 'preact/hooks';
import { player } from '../../../relay/streetGame';
import { MATCH } from '../../data/match';
import type { Mates } from '../../street/mates/mates';
import { useGameUpdates } from '../hooks';
import type { RoomStage } from '../inside/stage';
import { CallCard, Dot, Friends2, Invitation, SAYS, whereWords } from './Mates';

type P = { mates: Mates; stage: RoomStage };

/**
 * Friends, in a room (docs/plans/mates-inside.md): the button that says how many there are, and under it who is where, what
 * to send them, and "Come here!". A friend's own call, or their asking for a game, comes up in its place.
 */
export function MatesInRoom({ mates: m, stage }: P) {
  const game = useGameUpdates(250);
  const [open, setOpen] = useState(false);
  const [, tick] = useReducer((n: number) => n + 1, 0);
  // (Behind a room the city is hardly drawn, and with it nothing else would be told that time goes by.)
  useEffect(() => {
    const t = setInterval(() => tick(0), 500);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.code !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setOpen(false);
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [open]);
  const people = m.people();
  const { game: g } = m;
  if (!people.length) return null;
  const asks = g?.phase === 'gather' && !m.dismissed && !!game.street;
  return (
    <>
      <button
        type="button"
        class="ins-chip"
        data-testid="inside-mates"
        aria-expanded={open}
        aria-label={`Friends: ${people.length}`}
        onClick={() => setOpen(!open)}
      >
        <Friends2 />
        <span>{people.length}</span>
      </button>
      <div class="ins-mates" data-testid="inside-mates-over">
        {open ? (
          <div class="mates-panel panel" data-testid="inside-mates-panel">
            <ul class="mates-people">
              {people.map((p) => (
                <li key={p.id}>
                  <Dot mates={m} id={p.id} />
                  <span class="mates-who">
                    {p.name}
                    <small>{whereWords(m, p)}</small>
                  </span>
                  {p.down && !p.with && !p.hidden && (
                    <button
                      type="button"
                      class="btn"
                      data-testid={`inside-go-${p.id}`}
                      onClick={() => {
                        setOpen(false);
                        void m.goTo(p.id);
                      }}
                    >
                      {p.room ? 'Go in' : 'Go to'}
                    </button>
                  )}
                </li>
              ))}
            </ul>
            <div class="mates-emotes" role="group" aria-label="Say">
              {MATCH.emotes.map((e, k) => (
                <button
                  type="button"
                  class="btn"
                  key={e}
                  data-testid={`inside-emote-${k}`}
                  aria-label={SAYS[k]}
                  onClick={() => {
                    m.cheer(k);
                    setOpen(false);
                  }}
                >
                  {e}
                </button>
              ))}
            </div>
            {people.some((p) => !p.with) && (
              <button
                type="button"
                class="btn active mates-call"
                data-testid="inside-call"
                onClick={() => {
                  m.callAll();
                  setOpen(false);
                  stage.notify();
                }}
              >
                Come here!
              </button>
            )}
          </div>
        ) : asks && !player(g, m.line.you) ? (
          <Invitation mates={m} g={g} />
        ) : (
          <CallCard mates={m} />
        )}
      </div>
    </>
  );
}
