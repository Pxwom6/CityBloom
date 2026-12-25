import { useEffect, useRef, useState } from 'preact/hooks';
import { PAINTS, isPaint, paintName, type PaintId } from '../data/paints';
import { dressName } from '../data/dress';
import { LANDS_WEEK } from '../data/challenges';
import { GRID_CELL, GRID_RES } from '../data/world';
import { cityPart, tookCityPart } from '../client/cityPart';
import { touchScreen } from '../client/touchWords';
import { freeMap, isPhone, type Game } from '../game';
import { DressChooser } from './Dressing';
import { useCardPictures, type CardKey } from './menus/cardPictures';
import { WearCards, type WearCard } from './WearCards';

/** What a place may wear: a paint, as it was built, or (a district) whatever the city does. */
type Choice = PaintId | 'built' | 'city';

const PICTURES: CardKey[] = ['paint:built', ...PAINTS.map((p): CardKey => `paint:${p.id}`)];

/** Why this city can't be painted here, in a player's words, or null. */
export function paintRefusal(game: Game): string | null {
  if (game.readOnly) return 'You are visiting: this city’s own mayor chooses its colours.';
  const def = game.challengeDef;
  if (def && def.week < LANDS_WEEK) return 'This week’s challenge keeps the colours it was built in.';
  return null;
}

/**
 * The paints (src/data/paints.ts) as cards, each an everyday street in it: a press tries one on the city behind, on
 * this page alone; pressed again, or with Keep, it is the city's (`setPaint`), and undone like anything else. For the
 * whole city (the City panel's Paint tab), or for one district (its own panel). Leaving takes a trial off again.
 */
export function PaintChooser({ game, district }: { game: Game; district?: number }) {
  const picture = useCardPictures(PICTURES);
  const work = game.renderer.buildings.paintwork;
  const w = game.world;
  const d = district === undefined ? undefined : w.districts.get(district);
  const now: Choice = district === undefined ? (w.paint ?? 'built') : (d?.paint ?? 'city');
  const [tried, setTried] = useState<Choice | null>(null);
  const no = paintRefusal(game);
  const place = d ? d.name : 'the city';

  const stop = () => {
    setTried(null);
    if (!work.keeping) work.trial = null;
  };
  // (Another district picked, the tab left or the panel closed: nothing stays on that wasn't kept.)
  useEffect(() => stop, [district]);
  // Undone, or a friend chose: what is on trial is measured against that from now on.
  useEffect(() => {
    if (tried === now) stop();
  }, [now]);

  const attempt = (c: Choice) => {
    if (c === now) return stop();
    setTried(c);
    work.keeping = false;
    work.trial = {
      paint: c === 'city' ? w.paint : c === 'built' ? null : c,
      ...(district === undefined ? {} : { district }),
    };
  };
  const keep = () => {
    if (!tried || no) return;
    const kept = work.trial;
    work.keeping = true;
    const drop = () => {
      if (work.trial !== kept) return;
      work.trial = null;
      work.keeping = false;
    };
    const paint = tried === 'city' ? null : tried;
    setTried(null);
    void game.act({ type: 'setPaint', paint, ...(district === undefined ? {} : { district }) }).then((r) => {
      // (The city says so within a frame or two, unless it was undone in the same breath.)
      if (r.ok) return void window.setTimeout(drop, 2000);
      drop();
      game.toast(r.reason, 'bad');
    });
  };
  const choices: Choice[] = [
    ...(d ? (['city'] as const) : []),
    'built',
    ...PAINTS.map((p) => p.id as PaintId),
  ];
  const nameOf = (c: Choice) => (c === 'city' ? 'As the city' : c === 'built' ? 'As built' : paintName(c));
  const wordsOf = (c: Choice) =>
    c === 'city'
      ? w.paint
        ? `${paintName(w.paint)}, as everywhere else`
        : 'Whatever the whole city wears'
      : c === 'built'
        ? 'Every colour the builders had'
        : PAINTS.find((p) => p.id === c)!.words;
  if (no) return <p class="muted">{no}</p>;
  return (
    <WearCards
      kind="paint"
      label={`Colours of ${place}`}
      cards={choices.map((c): WearCard<Choice> => {
        const src = picture(`paint:${c === 'city' ? (w.paint ?? 'built') : c}`);
        return {
          id: c,
          name: nameOf(c),
          words: wordsOf(c),
          picture: src ? <img src={src} alt="" draggable={false} /> : null,
          dark: (c === 'city' ? w.paint : c) === 'neon',
        };
      })}
      now={now}
      tried={tried}
      keepName={tried === 'city' ? 'Wear the city’s' : `Keep ${nameOf(tried ?? now)}`}
      attempt={attempt}
      stop={stop}
      keep={keep}
    >
      <span class="paints-what">
        {d
          ? `The colours of the homes, shops and works in ${place}.`
          : 'The colours of every home, shop, office and works.'}{' '}
      </span>
      {touchScreen() ? 'Tap' : 'Click'} one to see it on. Free, and you can undo it.
    </WearCards>
  );
}

/** Its colours, or what it is dressed up with: the two halves of what a place wears. */
export function Looks({ game, district }: { game: Game; district?: number }) {
  // (Or as it was asked for: a tip's "Show me" opens it on the dressing up.)
  const [half, setHalf] = useState<'paint' | 'dress'>(() => tookCityPart() ?? 'paint');
  useEffect(() => {
    if (cityPart()) setHalf(tookCityPart()!);
  });
  if (paintRefusal(game)) return <PaintChooser game={game} />;
  const where = district === undefined ? {} : { district };
  return (
    <>
      <div class="segmented wear-halves" role="group" aria-label="What to change">
        {(['paint', 'dress'] as const).map((h) => (
          <button
            key={h}
            type="button"
            class={half === h ? 'active' : ''}
            aria-pressed={half === h}
            data-testid={`wear-${h}`}
            onClick={() => setHalf(h)}
          >
            {h === 'paint' ? 'Colours' : 'Dressing up'}
          </button>
        ))}
      </div>
      {half === 'paint' ? <PaintChooser game={game} {...where} /> : <DressChooser game={game} {...where} />}
    </>
  );
}

/** The City panel's Paint tab. */
export function PaintTab({ game }: { game: Game }) {
  const own = [...game.world.districts.values()].filter((d) => d.paint || d.dress);
  const some = game.world.districts.size > 0;
  if (paintRefusal(game)) return <PaintChooser game={game} />;
  return (
    <>
      <Looks game={game} />
      <p class="muted paints-note">
        {own.length
          ? `${own.map((d) => d.name).join(', ')} ${own.length === 1 ? 'wears its' : 'wear their'} own. `
          : ''}
        A district can have colours of its own, and dress up its own way
        {some ? ': choose in the Districts panel' : ': mark one out on the map first'}. Landmarks, services
        and the buildings you made stay as they are.
      </p>
      {/* (With none yet, the tool that makes one, which brings the panel with it.) */}
      <button
        type="button"
        class="btn small paints-note"
        data-testid="paint-districts"
        onClick={() => (some ? game.openPanel('districts') : game.tools.use('district'))}
      >
        {some ? 'Districts' : 'Make a district'}
      </button>
    </>
  );
}

/** What a district wears, in its panel, and the way to its colours (`DistrictPaints`). */
export function DistrictPaint({ game, district }: { game: Game; district: number }) {
  const d = game.world.districts.get(district);
  if (!d || game.readOnly) return null;
  const wears = d.paint
    ? isPaint(d.paint)
      ? paintName(d.paint)
      : 'As built'
    : `As the city (${paintName(game.world.paint)})`;
  const up = d.dress ? dressName(d.dress) : game.world.dress ? dressName(game.world.dress) : null;
  return (
    <div class="district-paint">
      <span>
        <span class="muted">Colours</span>
        <strong data-testid="district-paint-now">{wears}</strong>
        {up ? <small data-testid="district-dress-now">{up}</small> : null}
      </span>
      <button
        type="button"
        class="btn small"
        data-testid="district-paint-open"
        onClick={() => {
          game.districts.painting = district;
          game.notify();
        }}
      >
        Paint it
      </button>
    </div>
  );
}

/** The middle of a district (m), or null for one with no ground of its own yet. */
function middleOf(game: Game, district: number): { x: number; z: number } | null {
  let [n, x, z] = [0, 0, 0];
  game.world.districtCells.forEach((d, k) => {
    if (d !== district) return;
    n++;
    x += (k % GRID_RES) + 0.5;
    z += Math.floor(k / GRID_RES) + 0.5;
  });
  return n ? { x: (x / n) * GRID_CELL, z: (z / n) * GRID_CELL } : null;
}

/**
 * The Districts panel while one of them is being painted: its colours and nothing else, so that the town shows (on a
 * phone most of all), with the district in sight and its tint off.
 */
export function DistrictPaints({ game, district }: { game: Game; district: number }) {
  const panel = useRef<HTMLElement>(null);
  const d = game.world.districts.get(district);
  const done = () => {
    game.districts.painting = 0;
    game.notify();
  };
  useEffect(() => {
    const at = middleOf(game, district);
    const c = game.renderer.controller;
    if (at && panel.current && !c.isDragging && !c.fingers) {
      const box = (s: string) => document.querySelector(`#ui ${s}`)?.getBoundingClientRect();
      const free = isPhone()
        ? freeMap(panel.current)
        : {
            left: panel.current.getBoundingClientRect().right,
            right: window.innerWidth,
            top: box('.topbar')?.bottom ?? 0,
            bottom: box('.toolbar-wrap')?.top ?? window.innerHeight,
          };
      c.moveSpot(at.x, at.z, { x: (free.left + free.right) / 2, y: (free.top + free.bottom) / 2 });
    }
    return () => {
      game.districts.painting = 0;
    };
  }, [district]);
  if (!d) return null;
  return (
    <aside class="advisors districts panel" data-testid="districts-panel" ref={panel}>
      <header>
        <button class="btn small" data-testid="district-paint-done" onClick={done}>
          Back
        </button>
        <h2>{d.name}</h2>
        <button class="btn icon" aria-label="Close" onClick={() => game.closePanel('districts')}>
          ×
        </button>
      </header>
      <div class="advisors-list">
        <Looks game={game} district={district} />
      </div>
    </aside>
  );
}
