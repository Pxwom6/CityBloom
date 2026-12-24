import { useEffect, useState } from 'preact/hooks';
import { DRESSES, dressName, type DressChoice, type DressId } from '../data/dress';
import { touchScreen } from '../client/touchWords';
import type { Game } from '../game';
import { DRESSING, shinesAtNight } from '../render/dress';
import { useCardPictures, type CardKey } from './menus/cardPictures';
import { WearCards, type WearCard } from './WearCards';

/** What a place may be told: a set, by the season, nothing, or (a district) whatever the city does. */
type Choice = DressChoice | 'none' | 'city';

const PICTURES: CardKey[] = ['dress:none', ...DRESSES.map((d): CardKey => `dress:${d.id}`)];
/** The seasons' card: one street, a slice of it in each. */
const ROUND: DressId[] = ['blossom', 'fete', 'spooky', 'winter'];

/**
 * What a town is dressed up with (src/data/dress.ts), beside its colours and chosen the same way: tried on the city
 * behind, then kept (`setDress`). It goes on over any paint.
 */
export function DressChooser({ game, district }: { game: Game; district?: number }) {
  const picture = useCardPictures(PICTURES);
  const work = game.renderer.buildings.paintwork;
  const w = game.world;
  const d = district === undefined ? undefined : w.districts.get(district);
  const now: Choice = district === undefined ? (w.dress ?? 'none') : (d?.dress ?? 'city');
  const [tried, setTried] = useState<Choice | null>(null);
  const place = d ? d.name : 'the city';
  const where = district === undefined ? {} : { district };

  const stop = () => {
    setTried(null);
    if (!work.keepingDress) work.dressTrial = null;
  };
  useEffect(() => stop, [district]);
  useEffect(() => {
    if (tried === now) stop();
  }, [now]);
  // (Here before the first is tried.)
  useEffect(() => void DRESSING.load(), []);

  const attempt = (c: Choice) => {
    if (c === now) return stop();
    setTried(c);
    work.keepingDress = false;
    work.dressTrial = { dress: c === 'city' ? w.dress : c === 'none' ? null : c, ...where };
  };
  const keep = () => {
    if (!tried) return;
    const kept = work.dressTrial;
    work.keepingDress = true;
    const drop = () => {
      if (work.dressTrial !== kept) return;
      work.dressTrial = null;
      work.keepingDress = false;
    };
    const dress = tried === 'city' ? null : tried;
    setTried(null);
    void game.dispatch({ type: 'setDress', dress, ...where }).then((r) => {
      // (The city says so within a frame or two, unless it was undone in the same breath.)
      if (r.ok) return void window.setTimeout(drop, 2000);
      drop();
      game.toast(r.reason, 'bad');
    });
  };

  const image = (set: DressId | 'none') => {
    const src = picture(`dress:${set}`);
    return src ? <img src={src} alt="" draggable={false} /> : null;
  };
  const dark = (c: DressChoice | null) => !!c && c !== 'season' && shinesAtNight(c);
  const seasons = (
    <span class="dress-round">
      {ROUND.map((set, i) => (
        <span key={set} class={dark(set) ? 'dark' : ''} style={{ '--i': i }}>
          {image(set)}
        </span>
      ))}
    </span>
  );
  const of = (c: DressChoice | null) => (c === 'season' ? seasons : image(c ?? 'none'));
  const cards: WearCard<Choice>[] = [
    ...(d
      ? [
          {
            id: 'city' as const,
            name: 'As the city',
            words: w.dress ? `${dressName(w.dress)}, as everywhere else` : 'Whatever the whole city puts up',
            picture: of(w.dress),
            dark: dark(w.dress),
          },
        ]
      : []),
    { id: 'none', name: 'Nothing up', words: 'Everything back in its box', picture: of(null) },
    {
      id: 'season',
      name: dressName('season'),
      words: `It changes by itself, and for festivals. Now: ${dressName(work.season)}`,
      picture: seasons,
    },
    ...DRESSES.map((s) => ({ ...s, picture: of(s.id), dark: dark(s.id) })),
  ];
  return (
    <WearCards
      kind="dress"
      label={`What ${place} is dressed up with`}
      cards={cards}
      now={now}
      tried={tried}
      keepName={
        tried === 'city' ? 'Do as the city' : tried === 'none' ? 'Take it down' : `Keep ${dressName(tried)}`
      }
      attempt={attempt}
      stop={stop}
      keep={keep}
    >
      <span class="paints-what">
        {d
          ? `Something to put up on the homes, shops and works in ${place}.`
          : 'Something to put up on every home, shop, office and works.'}{' '}
      </span>
      {touchScreen() ? 'Tap' : 'Click'} one to see it on. It goes with any colours, and it’s free.
    </WearCards>
  );
}
