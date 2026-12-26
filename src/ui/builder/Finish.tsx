import { useEffect, useRef, useState } from 'preact/hooks';
import { CUSTOM, fitsTarget, targetOfDef, targetsFor, type CustomTarget } from '../../models/customCheck';
import { goTo } from '../../client/goTo';
import type { StoredModel } from '../../client/myBuildings';
import { IconBack, IconCity, IconTick } from '../icons';
import { customOff, placeOwn } from '../ownBuildings';
import { SendCode } from './Code';
import { targetWords } from './Panels';
import type { Studio } from './studio';

/** Done: its name, its picture, and into the city with it. It is kept already; this makes it ready to be placed. */
export function Finish({ studio, leave }: { studio: Studio; leave: () => void }) {
  const { game } = studio;
  const [model, setModel] = useState<StoredModel | null | 'making'>('making');
  const [name, setName] = useState(studio.work?.name ?? '');
  const w = studio.work;
  useEffect(() => {
    let on = true;
    void studio.keepNow().then(async () => {
      const m = await studio.makeModel();
      if (on) setModel(m);
    });
    return () => {
      on = false;
    };
  }, [w?.text]);
  /** On its way into the city: a second press changes nothing. */
  const going = useRef(false);
  if (!w) return null;
  const inCity = game.mode === 'play';
  const m = model === 'making' ? null : model;
  const full = studio.session!.meter.full > 1;
  const off = customOff(game);
  const looks = m ? targetsFor(m).filter((t) => t.kind === 'look') : [];
  const ready = async () => {
    if (going.current) return null;
    going.current = true;
    const m = await studio.makeModel();
    going.current = !!m;
    return m;
  };
  const place = async (as: CustomTarget) => {
    const m = await ready();
    if (!m) return;
    leave();
    game.resume();
    placeOwn(game, m, as);
  };
  const civic = studio.civic === null ? undefined : game.world.civics.get(studio.civic);
  const wear = async () => {
    if (!civic) return;
    const m = await ready();
    if (!m) return;
    leave();
    game.resume();
    const r = await game.dispatch({ type: 'setLook', civic: civic.id, look: m.hash });
    if (!r.ok) game.toast(r.reason, 'bad');
  };
  const fitsCivic = m && civic && fitsTarget(m, targetOfDef(civic.def));
  return (
    <div class="bld-finish" data-testid="builder-finish" role="dialog" aria-label="Your building">
      <div class="bld-finish-card">
        <header>
          <button
            class="bld-round"
            aria-label="Back to building"
            data-testid="builder-finish-back"
            onClick={() => {
              studio.finishing = false;
              studio.notify();
            }}
          >
            <IconBack />
          </button>
          <h2>Your building</h2>
        </header>
        {w.picture && <img src={w.picture} alt="Your building" />}
        <label>
          <span>Name</span>
          <input
            type="text"
            maxLength={CUSTOM.nameChars}
            value={name}
            data-testid="builder-name"
            onKeyDown={(e) => {
              if (e.key !== 'Escape') e.stopPropagation();
              if (e.key === 'Enter') e.currentTarget.blur();
            }}
            onInput={(e) => {
              setName(e.currentTarget.value);
              studio.rename(e.currentTarget.value);
            }}
          />
        </label>
        {game.works.unkept ? (
          <p class="bld-warn" data-testid="builder-unkept">
            This device has no room to keep it. Send it to a friend, or copy its code and save that.
          </p>
        ) : (
          <p class="bld-kept" data-testid="builder-kept">
            <IconTick /> Kept in My buildings, for all your cities.
          </p>
        )}
        {model === null && (
          <p class="bld-warn">
            {full
              ? 'It is too full for its plot: take a piece or two away.'
              : studio.session!.empty
                ? 'It has nothing on it yet.'
                : 'It couldn’t be got ready for a city just now. Go back to it, then press Done again.'}
          </p>
        )}
        <div class="bld-finish-ways">
          {inCity ? (
            <>
              {fitsCivic && (
                <button class="bld-go" data-testid="builder-wear" disabled={off} onClick={() => void wear()}>
                  Put it on the building you picked
                </button>
              )}
              <button
                class={fitsCivic ? 'bld-other' : 'bld-go'}
                data-testid="builder-place"
                disabled={!m || off}
                onClick={() => void place(w.target)}
              >
                <IconCity />
                {model === 'making' ? 'Getting it ready…' : 'Place it'}
              </button>
              {looks.length > 0 && (
                <label class="bld-look">
                  <span>Or as the look of a new</span>
                  <select
                    data-testid="builder-place-as"
                    value=""
                    onChange={(e) => {
                      const def = e.currentTarget.value;
                      if (def) void place({ kind: 'look', def });
                    }}
                  >
                    <option value="">pick a building…</option>
                    {looks.map((t) => (
                      <option key={t.kind === 'look' ? t.def : ''} value={t.kind === 'look' ? t.def : ''}>
                        {targetWords(t)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </>
          ) : (
            <button
              class="bld-go"
              data-testid="builder-try"
              disabled={!m}
              onClick={() => {
                void studio
                  .keepNow()
                  .then(() => studio.makeModel())
                  .then((made) => {
                    if (made) goTo(`${location.pathname}?workshop=1&place=${made.hash}`);
                  });
              }}
            >
              <IconCity />
              {model === 'making' ? 'Getting it ready…' : 'Try it in a small town'}
            </button>
          )}
          <SendCode studio={studio} ready={!!m} />
          <button class="bld-other" data-testid="builder-another" onClick={() => void studio.leave()}>
            Build another
          </button>
        </div>
      </div>
    </div>
  );
}
