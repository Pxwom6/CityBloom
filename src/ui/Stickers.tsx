import type { JSX } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { isPhone, type Game } from '../game';
import { ACHIEVEMENTS } from '../data/achievements';
import { figureWords, stickerFigure } from '../client/stickers';
import {
  LOOKS,
  LOOK_KINDS,
  STICKER,
  STICKERS,
  STICKER_PAGES,
  type LookDef,
  type StickerDef,
  type StickerPage,
  type StickerPageId,
} from '../data/stickers';
import { useGameUpdates } from './hooks';
import {
  IconBack,
  IconCamera,
  IconChat,
  IconCity,
  IconDice,
  IconLeaf,
  IconLock,
  IconMoney,
  IconPaw,
  IconPeople,
  IconShield,
  IconShip,
  IconSun,
  IconTick,
  IconTornado,
  IconTrain,
  IconWalk,
} from './icons';
import { LifePanel } from './Life';
import { LookArt, StickerArt } from './stickerArt';

const PAGE_ICON: Record<StickerPageId, (p: JSX.SVGAttributes<SVGSVGElement>) => JSX.Element> = {
  building: IconCity,
  people: IconPeople,
  money: IconMoney,
  green: IconLeaf,
  travel: IconTrain,
  street: IconWalk,
  weather: IconSun,
  disasters: IconTornado,
  trade: IconShip,
  zoo: IconPaw,
  war: IconShield,
  friends: IconChat,
  making: IconCamera,
  silly: IconDice,
};
/** The last tab, past the pages: a paint roller. */
const LOOKS_COLOUR = '#4a4f63';
const IconRoller = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <rect x="4" y="3" width="13" height="6" rx="1.5" />
    <path d="M17 6h3v5l-8 2v3M12 16v5" />
  </svg>
);
/** How long a sticker takes to be stuck in (ms), the wait between two, and how long the note stays. */
const LAND_MS = 900;
const NEXT_MS = 180;
const NOTE_MS = 5600;

const onPage = (id: StickerPageId) => STICKERS.filter((s) => s.page === id);
const lookFor = (s: StickerDef) => LOOKS.filter((l) => l.sticker === s.id);
/** Each sticker sits a little crooked, the same way every time. */
const lean = (s: StickerDef) => ((STICKERS.indexOf(s) * 37) % 11) - 5;
const day = (at: number, year = false) =>
  new Date(at).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: year ? 'long' : 'short',
    ...(year ? { year: 'numeric' } : {}),
  });

/** The sticker book (City Life, feature 5), page by page, and the moment one is stuck in. */
export function StickersPanel() {
  const game = useGameUpdates(500);
  return (
    <>
      <StickerNote game={game} />
      {game.panel === 'stickers' && <Book game={game} />}
    </>
  );
}

function Book({ game }: { game: Game }) {
  const book = game.life.stickers;
  const [looks, setLooks] = useState(false);
  const [close, setClose] = useState<string | null>(null);
  // Open at the page with something new on it, unless this one has.
  useEffect(() => {
    book.refresh();
    const fresh = STICKERS.filter((s) => book.isFresh(s.id));
    if (fresh.length && !fresh.some((s) => s.page === book.page)) {
      book.page = fresh[0]!.page;
      game.drawNow();
    }
  }, []);
  // Escape puts a sticker back before it shuts the book.
  useLayoutEffect(() => {
    if (!close) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      setClose(null);
    };
    window.addEventListener('keydown', onKey, { capture: true });
    return () => window.removeEventListener('keydown', onKey, { capture: true });
  }, [close]);
  const won = STICKERS.filter((s) => book.record.won[s.id] !== undefined).length;
  const turn = (id: StickerPageId) => {
    book.page = id;
    setClose(null);
    setLooks(false);
    game.drawNow();
  };
  const go = (s: StickerDef) => {
    turn(s.page);
    setClose(s.id);
  };
  const looked = close ? STICKER.get(close) : undefined;
  return (
    <LifePanel
      game={game}
      id="stickers"
      aside={
        <span class="sticker-total" data-testid="sticker-total">
          <strong>{won}</strong> of {STICKERS.length}
        </span>
      }
    >
      <div class="sticker-book">
        <PageTabs game={game} looks={looks} turn={turn} toLooks={() => setLooks(true)} />
        {!book.playing && (
          <p class="sticker-sandbox" data-testid="sticker-sandbox">
            This is a sandbox city, so nothing new is won here. Your stickers and looks are all yours.
          </p>
        )}
        {looks ? (
          <Looks game={game} go={go} />
        ) : (
          <>
            <Page
              key={book.page}
              game={game}
              page={STICKER_PAGES.find((p) => p.id === book.page)!}
              turn={turn}
              look={setClose}
            >
              {looked && <CloseUp game={game} sticker={looked} done={() => setClose(null)} />}
            </Page>
            {/* (A sticker held up has the page to itself: this lay over its way back.) */}
            {!looked && <Nearly game={game} go={go} />}
          </>
        )}
      </div>
    </LifePanel>
  );
}

/** The pages' tabs, and past the last of them the looks. */
function PageTabs(p: { game: Game; looks: boolean; turn: (id: StickerPageId) => void; toLooks: () => void }) {
  const { game, looks, turn } = p;
  const book = game.life.stickers;
  const row = useRef<HTMLDivElement>(null);
  // (On a phone the row is longer than the screen: the open page's tab is always on show.)
  useEffect(() => {
    const el = row.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (el && row.current)
      row.current.scrollLeft = el.offsetLeft - (row.current.clientWidth - el.offsetWidth) / 2;
  }, [book.page, looks]);
  return (
    <div class="sticker-tabs" role="tablist" aria-label="Pages" ref={row}>
      {STICKER_PAGES.map((p) => {
        const list = onPage(p.id);
        const got = list.filter((s) => book.record.won[s.id] !== undefined).length;
        const fresh = list.some((s) => book.isFresh(s.id));
        const Icon = PAGE_ICON[p.id];
        return (
          <button
            key={p.id}
            role="tab"
            aria-selected={!looks && book.page === p.id}
            aria-label={`${p.name}, ${got} of ${list.length}${fresh ? ', something new' : ''}`}
            title={`${p.name}: ${got} of ${list.length}`}
            class={`${!looks && book.page === p.id ? 'active' : ''} ${got === list.length ? 'full' : ''}`}
            style={{ '--page': p.colour }}
            data-testid={`sticker-page-${p.id}`}
            onClick={() => turn(p.id)}
          >
            <Icon />
            {fresh && <i class="sticker-new" aria-hidden="true" />}
          </button>
        );
      })}
      <button
        role="tab"
        aria-selected={looks}
        aria-label="Looks"
        title="Looks: new paint for your town"
        class={`looks-tab ${looks ? 'active' : ''}`}
        style={{ '--page': LOOKS_COLOUR }}
        data-testid="sticker-looks-tab"
        onClick={p.toLooks}
      >
        <IconRoller />
      </button>
    </div>
  );
}

function Page(p: {
  game: Game;
  page: StickerPage;
  turn: (id: StickerPageId) => void;
  look: (id: string) => void;
  children?: preact.ComponentChildren;
}) {
  const { game, page } = p;
  const book = game.life.stickers;
  const list = onPage(page.id);
  const won = list.filter((s) => book.record.won[s.id] !== undefined);
  // Those not seen in the book yet are stuck in as the page opens, one after another.
  const landing = useRef<string[]>([]);
  for (const s of list) if (book.isFresh(s.id) && !landing.current.includes(s.id)) landing.current.push(s.id);
  const fresh = list.filter((s) => book.isFresh(s.id)).map((s) => s.id);
  useEffect(() => {
    if (!fresh.length) return;
    const t = setTimeout(() => book.looked(fresh), LAND_MS + NEXT_MS * fresh.length);
    return () => clearTimeout(t);
  }, [fresh.join()]);
  const k = STICKER_PAGES.indexOf(page);
  const step = (d: number) =>
    p.turn(STICKER_PAGES[(k + d + STICKER_PAGES.length) % STICKER_PAGES.length]!.id);
  // A finger along the page turns it, as a page is turned.
  const from = useRef<{ x: number; y: number } | null>(null);
  return (
    <section
      class={`sticker-page ${won.length === list.length ? 'full' : ''}`}
      style={{ '--page': page.colour }}
      data-page={page.id}
      data-testid="sticker-page"
      aria-label={page.name}
      onPointerDown={(e) => {
        from.current = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        const a = from.current;
        from.current = null;
        if (!a) return;
        const [dx, dy] = [e.clientX - a.x, e.clientY - a.y];
        if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) step(dx < 0 ? 1 : -1);
      }}
    >
      <header>
        <button
          class="sticker-turn back"
          aria-label="Page before"
          data-testid="sticker-before"
          onClick={() => step(-1)}
        >
          <IconBack />
        </button>
        <div>
          <h3>{page.name}</h3>
          <p>{page.line}</p>
        </div>
        <span class="sticker-score">
          {won.length === list.length ? 'Page full!' : `${won.length} of ${list.length}`}
        </span>
        <button
          class="sticker-turn"
          aria-label="Next page"
          data-testid="sticker-after"
          onClick={() => step(1)}
        >
          <IconBack />
        </button>
      </header>
      {p.children || (
        <ul class="sticker-grid">
          {list.map((s) => (
            <Cell
              key={s.id}
              game={game}
              sticker={s}
              landing={landing.current.indexOf(s.id)}
              onClick={() => p.look(s.id)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function Cell(p: { game: Game; sticker: StickerDef; landing: number; onClick: () => void }) {
  const { sticker: s } = p;
  const { record } = p.game.life.stickers;
  const at = record.won[s.id];
  const got = at !== undefined;
  const secret = !got && !!s.riddle;
  const f = got ? null : stickerFigure(s, p.game.life.stickers.world());
  const place = record.places?.[s.id];
  return (
    <li>
      <button
        class={`sticker-cell ${got ? 'won' : 'todo'}${p.landing >= 0 ? ' landing' : ''}`}
        data-testid={`sticker-${s.id}`}
        data-won={got}
        style={{ '--lean': `${lean(s)}deg`, '--wait': `${Math.max(0, p.landing) * NEXT_MS}ms` }}
        onClick={p.onClick}
      >
        <span class="sticker-place">
          {got && p.landing >= 0 && <StickerArt id={s.id} state="todo" class="under" />}
          <StickerArt id={s.id} state={got ? 'won' : secret ? 'secret' : 'todo'} shiny={s.shiny} />
        </span>
        <strong>{secret ? 'Secret' : s.name}</strong>
        <span class="sticker-how">
          {got ? `${place ? `${place}, ` : ''}${day(at)}` : secret ? s.riddle : s.blurb}
        </span>
        {f && f.have > 0 && <Figure sticker={s} f={f} />}
      </button>
    </li>
  );
}

function Figure({ sticker, f }: { sticker: StickerDef; f: { have: number; goal: number } }) {
  return (
    <span class="sticker-figure">
      <i aria-hidden="true">
        <b style={{ width: `${Math.max(4, (100 * f.have) / f.goal)}%` }} />
      </i>
      {figureWords(sticker, f)}
    </span>
  );
}

/** One sticker, held up to the light. */
function CloseUp(p: { game: Game; sticker: StickerDef; done: () => void }) {
  const { game, sticker: s } = p;
  const book = game.life.stickers;
  const at = book.record.won[s.id];
  const got = at !== undefined;
  const secret = !got && !!s.riddle;
  const f = got ? null : stickerFigure(s, book.world());
  const place = book.record.places?.[s.id];
  const back = useRef<HTMLButtonElement>(null);
  // On a phone the page's own top is off the sheet's first screen: this one starts at its top.
  useLayoutEffect(() => {
    back.current?.focus({ preventScroll: true });
    if (isPhone()) back.current?.closest('.sticker-page')?.scrollIntoView({ block: 'start' });
  }, [s.id]);
  return (
    <div
      class="sticker-close"
      role="dialog"
      aria-label={secret ? 'A secret sticker' : s.name}
      data-testid="sticker-close"
    >
      <div class="sticker-big">
        <StickerArt id={s.id} state={got ? 'won' : secret ? 'secret' : 'todo'} shiny={s.shiny} />
      </div>
      <h4>{secret ? 'A secret' : s.name}</h4>
      <p>{secret ? s.riddle : s.blurb}</p>
      {got && (
        <p class="sticker-when">
          Stuck in on {day(at, true)}
          {place && (
            <>
              , in <strong>{place}</strong>
            </>
          )}
          .
        </p>
      )}
      {f && <Figure sticker={s} f={f} />}
      {lookFor(s).map((l) => {
        const worn = book.look(l.kind)?.id === l.id;
        const kind = LOOK_KINDS.find((k) => k.id === l.kind)!;
        return (
          <div class="sticker-gift" key={l.id}>
            <span class="look-pic">
              <LookArt id={l.id} />
            </span>
            <span>
              <small>{kind.name}</small>
              <strong>{l.name}</strong>
            </span>
            {got ? (
              <button
                class={`btn ${worn ? '' : 'active'}`}
                data-testid={`sticker-wear-${l.id}`}
                onClick={() => book.wear(l.kind, worn ? null : l.id)}
              >
                {worn ? 'Take off' : 'Wear it'}
              </button>
            ) : (
              <IconLock aria-label="Comes with the sticker" />
            )}
          </div>
        );
      })}
      <button class="btn" ref={back} data-testid="sticker-back" onClick={p.done}>
        Back to the page
      </button>
    </div>
  );
}

/** On the City panel's Achievements: where the rest of them are. */
export function BookLink({ game }: { game: Game }) {
  return (
    <button class="sticker-link" data-testid="achievements-book" onClick={() => game.openPanel('stickers')}>
      <span class="sticker-mini">
        <StickerArt id="lightsOn" />
      </span>
      <span>
        <strong>Your sticker book</strong>
        <small>These and {STICKERS.length - ACHIEVEMENTS.length} more, for all your cities</small>
      </span>
    </button>
  );
}

/** The one nearest to being won, wherever it is in the book. */
function Nearly({ game, go }: { game: Game; go: (s: StickerDef) => void }) {
  const book = game.life.stickers;
  if (!book.playing) return null;
  const w = book.world();
  let best: { s: StickerDef; f: { have: number; goal: number } } | null = null;
  for (const s of STICKERS) {
    if (book.record.won[s.id] !== undefined || s.page === book.page) continue;
    const f = stickerFigure(s, w);
    if (
      f &&
      f.have < f.goal &&
      f.have / f.goal >= 0.5 &&
      (!best || f.have / f.goal > best.f.have / best.f.goal)
    )
      best = { s, f };
  }
  if (!best) return null;
  const { s, f } = best;
  return (
    <button class="sticker-nearly" data-testid="sticker-nearly" onClick={() => go(s)}>
      <span class="sticker-mini">
        <StickerArt id={s.id} state="todo" />
      </span>
      <span>
        <small>Nearly there</small>
        <strong>{s.name}</strong>
      </span>
      <Figure sticker={s} f={f} />
    </button>
  );
}

/** What the stickers unlock for the player's own screen. */
function Looks({ game, go }: { game: Game; go: (s: StickerDef) => void }) {
  const book = game.life.stickers;
  return (
    <div class="sticker-looks" data-testid="sticker-looks" style={{ '--page': LOOKS_COLOUR }}>
      <header>
        <h3>Looks</h3>
        <p data-testid="looks-whose">
          {book.theirs
            ? `${book.theirs.name}’s paint is on here. Yours is for your own towns.`
            : 'New paint for your town. Friends who come by see it too.'}
        </p>
      </header>
      {LOOK_KINDS.map((k) => {
        const worn = book.look(k.id)?.id ?? null;
        const choice = (l: LookDef | null) => {
          const sticker = l && STICKER.get(l.sticker)!;
          const locked = !!sticker && book.record.won[sticker.id] === undefined;
          const name = l?.name ?? k.own;
          const how = locked ? (sticker.riddle ? 'A secret sticker' : sticker.name) : '';
          const on = !locked && worn === (l?.id ?? null);
          return (
            <button
              key={l?.id ?? 'own'}
              class={`look ${on ? 'on' : ''} ${locked ? 'locked' : ''}`}
              aria-pressed={locked ? undefined : on}
              aria-label={locked ? `${name}: comes with ${how}` : name}
              data-testid={`look-${l?.id ?? `${k.id}-own`}`}
              onClick={() => (locked ? go(sticker) : book.wear(k.id, l?.id ?? null))}
            >
              <span class="look-pic">
                <LookArt id={l?.id ?? `own-${k.id}`} />
                {on && (
                  <span class="look-tick">
                    <IconTick />
                  </span>
                )}
                {locked && (
                  <span class="look-lock">
                    <IconLock />
                  </span>
                )}
              </span>
              <strong>{name}</strong>
              {locked && <small>{how}</small>}
            </button>
          );
        };
        return (
          <section key={k.id} aria-label={k.name}>
            <h4>{k.name}</h4>
            <div class="look-row">
              {choice(null)}
              {LOOKS.filter((l) => l.kind === k.id).map(choice)}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/** Is the city itself on show, with nothing a player is in the middle of that a note would lie on? */
function calm(game: Game): boolean {
  if (game.mode !== 'play' || game.screen || game.modal || game.photo || game.timelapseCard) return false;
  // (On a visit it waits for home: it was won there, and here it lay over the banner that leads back.)
  if (game.readOnly) return false;
  // (Nor over a quick match's results, which are what everybody is looking at.)
  if (game.match.resultsOpen) return false;
  // A milestone's banner and a battle have the top of the screen to themselves.
  if (game.celebration || game.world.battle || game.panel === 'battleMap') return false;
  if (!isPhone()) return true;
  // A phone has one free spot, above the bar, and only while nothing else has a use for it.
  return (
    !game.panel &&
    !game.popup &&
    !game.selected &&
    !game.overlay.active &&
    game.tools.activeId === 'select' &&
    !document.querySelector('#ui .toolbar-wrap.sheet-open, #ui .tool-question, #ui .under-bar .guide')
  );
}

/**
 * The moment a sticker is won: it peels off its backing and is stuck in, once, in a corner of the screen,
 * and nothing waits for it. Several at once (a book opened on an old city) make one note. Won while the
 * player is in a menu, or taking photos, it waits until they are back in the city; with the book open, the
 * book itself shows it.
 */
function StickerNote({ game }: { game: Game }) {
  const book = game.life.stickers;
  const [list, setList] = useState<StickerDef[]>([]);
  const ready = calm(game);
  const waiting = book.record.untold?.length ?? 0;
  const open = game.panel === 'stickers';
  useEffect(() => {
    if (!waiting || list.length || !(ready || open)) return;
    const told = book.tell();
    if (open) return;
    setList(told);
    game.audio?.play('pop');
    setTimeout(() => game.audio?.play('good'), LAND_MS);
  }, [waiting, ready, open, list.length]);
  useEffect(() => {
    if (!list.length) return;
    const t = setTimeout(() => setList([]), NOTE_MS);
    return () => clearTimeout(t);
  }, [list]);
  // Something else needs the room (or the book is open now): the note has said its piece.
  useEffect(() => {
    if (list.length && (!ready || open)) setList([]);
  }, [ready, open]);
  const first = list[0];
  const page = first && STICKER_PAGES.find((p) => p.id === first.page)!;
  return (
    <div class="sticker-note-place" role="status">
      {first && (
        <button
          class="sticker-note"
          data-testid="sticker-note"
          style={{ '--page': page!.colour, '--lean': `${lean(first)}deg` }}
          onClick={() => {
            setList([]);
            book.page = first.page;
            game.openPanel('stickers');
          }}
        >
          <span class="sticker-stage" aria-hidden="true">
            <span class="sticker-leaf" />
            <StickerArt id={first.id} state="todo" class="under" />
            <span class="sticker-backing" />
            <span class="sticker-flight">
              <StickerArt id={first.id} shiny={first.shiny} />
            </span>
          </span>
          <span class="sticker-words">
            <small>{list.length > 1 ? 'New stickers' : 'New sticker'}</small>
            <strong>{list.length > 1 ? `${list.length} for your book` : first.name}</strong>
            <span>
              {list.length > 1
                ? `${list
                    .slice(0, 2)
                    .map((s) => s.name)
                    .join(', ')}${list.length > 2 ? ' and more' : ''}`
                : first.blurb}
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
