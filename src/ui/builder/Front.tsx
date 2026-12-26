import { useEffect, useState } from 'preact/hooks';
import { blankPlot, STARTS } from '../../builder/starts';
import { surprise } from '../../builder/surprise';
import type { Work } from '../../client/works';
import type { CustomTarget } from '../../models/customCheck';
import { useOwnPress } from '../hooks';
import { IconBack, IconDice, IconTrash } from '../icons';
import { Coach } from './Coach';
import { PasteCode } from './Code';
import { IconCopy, IconGift } from './icons';
import { PLOTS } from './Panels';
import type { Studio } from './studio';
import { startPictures } from './startPictures';

let lastSeed = Math.floor(Math.random() * 1e9);
/** The next surprise's number: one after another, so its kind is another each time (`surprise`). */
export const newSeed = () => (lastSeed = (lastSeed + 1) % 1e9);

/** The builder's front page: carry on with one of your own, or begin another. */
export function Front({ studio, leave }: { studio: Studio; leave: () => void }) {
  const { game } = studio;
  const [deleting, setDeleting] = useState<string | null>(null);
  const [pictures, setPictures] = useState<ReadonlyMap<string, string>>(startPictures.here);
  const [, again] = useState(0);
  useEffect(() => {
    let on = true;
    void game.works.again().then(() => on && again((n) => n + 1));
    void startPictures.make().then((p) => on && setPictures(p));
    return () => {
      on = false;
    };
  }, []);
  const ownPress = useOwnPress(deleting);
  const works = game.works.list();
  const copy = async (w: Work) => {
    await game.works.keep({ ...w, id: game.works.newId(), name: w.name, at: Date.now() });
    again((n) => n + 1);
  };
  const remove = async (w: Work) => {
    setDeleting(null);
    await game.works.remove(w.id);
    const made = w.made ?? w.hash;
    if (made && !game.works.list().some((o) => o.made === made || o.hash === made))
      await game.buildings.remove(made, game.looksInCity().includes(made));
    again((n) => n + 1);
  };
  return (
    <div class="bld-front" data-testid="builder-front">
      <header>
        <button class="bld-round" aria-label="Back" data-testid="builder-close" onClick={leave}>
          <IconBack />
        </button>
        <h2>Build your own</h2>
      </header>
      {studio.lesson && <Coach />}
      <div class="bld-front-body" onClickCapture={ownPress}>
        {works.length > 0 && (
          <section>
            <h3>Yours</h3>
            <div class="bld-cards" data-testid="builder-works">
              {works.map((w) => (
                <div class="bld-card bld-work" key={w.id}>
                  <button data-testid={`builder-work-${w.id}`} onClick={() => studio.carryOn(w)}>
                    {w.picture ? <img src={w.picture} alt="" /> : <span class="bld-nopic" />}
                    <b>{w.name}</b>
                  </button>
                  <div>
                    {deleting === w.id ? (
                      <button
                        class="bld-delete"
                        data-testid="builder-delete-yes"
                        // (It stands where the bin was: a double tap on that only asks.)
                        onClick={(e) => !game.presses.again(e.timeStamp) && void remove(w)}
                      >
                        Delete it
                      </button>
                    ) : (
                      <>
                        <button aria-label={`Copy ${w.name}`} title="Copy" onClick={() => void copy(w)}>
                          <IconCopy />
                        </button>
                        <button
                          aria-label={`Delete ${w.name}`}
                          title="Delete"
                          data-testid={`builder-delete-${w.id}`}
                          onClick={() => setDeleting(w.id)}
                        >
                          <IconTrash />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
        <section>
          <h3>{works.length ? 'Something new' : 'Start with'}</h3>
          <div class="bld-cards">
            <div class="bld-card bld-empty" role="group" aria-label="Empty plot">
              <div>
                {PLOTS.map((p) => (
                  <button
                    key={p.size}
                    aria-label={`Empty plot, ${p.name.toLowerCase()}`}
                    data-testid={`builder-empty-${p.size}`}
                    onClick={() => {
                      const target: CustomTarget = { kind: 'landmark', size: p.size };
                      studio.begin(blankPlot(p.size * 8, p.size * 8), 'My building', target);
                    }}
                  >
                    <i style={{ '--n': p.size }} aria-hidden="true" />
                    {p.note}
                  </button>
                ))}
              </div>
              <b>Empty plot</b>
            </div>
            <button
              class="bld-card bld-surprise"
              data-testid="builder-surprise-new"
              onClick={() => {
                const it = surprise(newSeed());
                studio.begin(it, it.name, null);
                studio.keepAsIs();
              }}
            >
              <span>
                <IconDice />
              </span>
              <b>Surprise me</b>
            </button>
            <button
              class="bld-card bld-friend"
              data-testid="builder-code"
              onClick={() => {
                studio.code = true;
                studio.notify();
              }}
            >
              <span>
                <IconGift />
              </span>
              <b>A friend’s code</b>
            </button>
            {STARTS.map((s) => (
              <button
                key={s.id}
                class="bld-card"
                data-testid={`builder-start-${s.id}`}
                onClick={() => studio.begin(s.recipe, s.name, null)}
              >
                {pictures.has(s.id) ? <img src={pictures.get(s.id)} alt="" /> : <span class="bld-nopic" />}
                <b>{s.name}</b>
              </button>
            ))}
          </div>
        </section>
      </div>
      {studio.code && (
        <PasteCode
          studio={studio}
          done={() => {
            studio.code = false;
            studio.notify();
          }}
        />
      )}
    </div>
  );
}
