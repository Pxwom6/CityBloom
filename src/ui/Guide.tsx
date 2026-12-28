import { useEffect, useRef, useState } from 'preact/hooks';
import { useGame, useGameUpdates } from './hooks';
import { cardWords, touchScreen, wordsFor, type TutorialStep } from '../client/tutorial';
import { CIVIC_DEFS } from '../data/civic';
import { TIP_WORDS } from '../client/tipWords';
import { isPhone, type Game } from '../game';
import { arrowAt, bringIn, type ArrowWay } from './layout';
import { insets, wordsAround } from './onMap';

/** Pulse the button a tutorial step points at. */
export function useHighlight(testid: string | undefined) {
  useEffect(() => {
    if (!testid) return;
    // A data attribute rather than a class: Preact owns the class list and may rewrite it. Followed
    // as the layout changes (M49: on a phone the button is in a sheet until Build or More opens it).
    let el: Element | null = null;
    const mark = () => {
      const now = shownTarget(testid);
      if (now === el) return;
      el?.removeAttribute('data-guide');
      el = now;
      el?.setAttribute('data-guide', '');
    };
    mark();
    const timer = setInterval(mark, 300);
    return () => {
      clearInterval(timer);
      el?.removeAttribute('data-guide');
    };
  }, [testid]);
}

/** Controls that live on a panel's tab, and the tab that shows them. */
const IN_TAB: [RegExp, string][] = [
  [/^tax-/, 'budget-tab-taxes'],
  [/^funding-/, 'budget-tab-funding'],
  [/^loan-/, 'budget-tab-loans'],
];

/**
 * The button a step points at, or, on a phone (M49), the bar's button that opens the sheet it's in:
 * Build for a civic category, More for districts, terrain, disasters, photo mode and redo.
 */
export function shownTarget(testid: string): Element | null {
  const el = document.querySelector(`[data-testid="${testid}"]`);
  const r = el?.getBoundingClientRect();
  if (el && r && r.width && r.height) return el;
  // A control on a panel's tab that isn't showing: the tab (phase 6 end: the Taxes card pointed at the
  // R1 slider while the budget showed its Overview, so no arrow was drawn at all).
  const tab = IN_TAB.find(([re]) => re.test(testid))?.[1];
  const tabEl = tab ? document.querySelector(`[data-testid="${tab}"]`) : null;
  if (tabEl?.getBoundingClientRect().width) return tabEl;
  // A top-bar button folded into its More menu (a narrow window, a phone): the More button (phase 6
  // end: the Advisors card had no arrow on a phone).
  if (testid.startsWith('open-') && testid !== 'open-more') {
    const more = document.querySelector('[data-testid="open-more"]');
    if (more?.getBoundingClientRect().width) return more;
  }
  if (document.getElementById('ui')?.dataset.phone === undefined) return el;
  const MORE = ['tool-district', 'tool-terrain', 'tool-disasters', 'tool-walk', 'tool-photo', 'tool-redo'];
  const via = MORE.includes(testid) ? 'tool-more' : testid.startsWith('tool-') ? 'tool-build' : null;
  return via ? document.querySelector(`[data-testid="${via}"]`) : el;
}

const CATEGORIES = new Set<string>(CIVIC_DEFS.map((d) => d.category));

/**
 * What to point at now, for a card that points at `target`: on a phone the way there is several presses
 * (Build, Power, then the wind turbines), so each is pointed at in its turn, and nothing once the tool is in
 * hand, for the map is next. (The arrow went on pointing at Build with the coal plant in hand.)
 */
export function aimOf(game: Game, step: TutorialStep, target: string | undefined): string | undefined {
  if (!target || !isPhone()) return target;
  // A question has the screen to itself.
  if (game.question) return undefined;
  const { tools } = game;
  const pick = step.pick?.(game);
  if (target === 'tool-road')
    return tools.activeId === 'road' ? undefined : tools.row === 'road' ? 'road-street' : target;
  if (target === 'tool-zone' && tools.row === 'zone') {
    // (Put down again, with its row open: what it asks for is pointed at afresh.)
    if (tools.activeId !== 'zone') return pick ?? `zone-${tools.zone.zone}`;
    return pick && pick !== `zone-${tools.zone.zone}` ? pick : undefined;
  }
  if (target === 'tool-maps' && game.popup === 'maps') return pick;
  const category = target.replace(/^tool-/, '');
  if (category !== target && CATEGORIES.has(category) && tools.browsing(category as never))
    return tools.activeId === 'select' || (tools.activeId === 'place' && !tools.place.armed)
      ? pick
      : undefined;
  return target;
}

/** The arrow's classes: which side of the button it stands on. */
const SIDE: Record<ArrowWay, string> = { up: 'below', down: 'above', left: 'after', right: 'before' };

/**
 * An arrow at the button to press (M42), kept beside it as the layout moves (a panel opening, the
 * window resized); hidden when the button isn't on screen (folded into a menu on a narrow window), and where
 * it could only stand on another button or on words: the ring round the button says it there (`arrowAt`).
 */
function GuidePointer({ testid }: { testid: string }) {
  const [at, setAt] = useState<ReturnType<typeof arrowAt>>(null);
  useEffect(() => {
    let brought = false;
    const place = () => {
      const el = shownTarget(testid);
      // A phone's row of choices scrolls: what is pointed at comes into sight, once (the septic tanks stood past the
      // edge, a sliver of their ring all there was to see).
      const row = brought ? null : el?.closest<HTMLElement>('.subbar');
      if (row?.clientWidth) {
        brought = true;
        bringIn(row, el as HTMLElement);
      }
      const r = el?.getBoundingClientRect();
      if (!el || !r || !r.width || !r.height || r.bottom < 0 || r.top > window.innerHeight)
        return setAt(null);
      const own = insets();
      const free = {
        left: own.left,
        top: 0,
        right: window.innerWidth - own.right,
        bottom: window.innerHeight - own.bottom,
      };
      const next = arrowAt(r, wordsAround(el), free);
      setAt((was) =>
        was && next && was.x === next.x && was.y === next.y && was.way === next.way ? was : next,
      );
    };
    place();
    const timer = setInterval(place, 250);
    return () => clearInterval(timer);
  }, [testid]);
  if (!at) return null;
  return (
    <div
      class={`guide-pointer ${SIDE[at.way]}`}
      style={{ left: `${at.x}px`, top: `${at.y}px` }}
      data-testid="guide-pointer"
      aria-hidden="true"
    />
  );
}

/**
 * The same arrow on the map (`TutorialStep.spot`), for a step whose tool is in hand and waits to be used there: "the
 * end of the highway" was a word on a card that had folded by then. Not while a road is being drawn or asked about,
 * nor where something of the interface lies over the place.
 */
function MapPointer({ spot }: { spot: NonNullable<TutorialStep['spot']> }) {
  const game = useGame();
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    let frame = 0;
    let clear = false;
    let looked = -Infinity;
    const place = (now: number) => {
      frame = requestAnimationFrame(place);
      const s = game.tools.road.drawing || game.question ? null : spot(game);
      const p = s && game.renderer.controller.groundToScreen(s.x, s.z);
      if (p && now - looked > 200) {
        looked = now;
        clear = document.elementFromPoint(p.x, p.y - 4)?.tagName === 'CANVAS';
      }
      const next = p && clear ? { x: Math.round(p.x), y: Math.round(p.y) } : null;
      setAt((was) => (was?.x === next?.x && was?.y === next?.y ? was : next));
    };
    frame = requestAnimationFrame(place);
    return () => cancelAnimationFrame(frame);
  }, [game, spot]);
  if (!at) return null;
  return (
    <div
      class="guide-pointer above on-map"
      style={{ left: `${at.x}px`, top: `${at.y}px` }}
      data-testid="guide-spot"
      aria-hidden="true"
    />
  );
}

/** On a phone, a press on the map folds a card that has been up this long (ms): time to read it first. */
const READ_MS = 3_000;
/** How long a card that waits for the player to do something stays open on a phone, by its words (ms). */
const readingTime = (words: string) => 4_000 + words.split(/\s+/).length * 350;
/**
 * On a phone a card that comes by itself lets a finger through to the map this long (ms): it can unfold
 * just as the player taps to build, and the tap skipped a step nobody had read. One that has just folded by itself
 * doesn't open at a tap for as long.
 */
const ARRIVE_MS = 800;

/** A phone's small card: the step's short line, else its own words. */
const phoneWords = (w: { text: string; touch?: string; short?: string }) => w.short ?? wordsFor(w, true);

/** The first-city tutorial: one step at a time, each ticking itself off when done (M42). */
export function TutorialCard() {
  const game = useGameUpdates(300);
  const card = game.tutorialCard();
  const step = card?.step;
  const words = step && cardWords(step, game);
  const visible =
    !!step &&
    game.mode === 'play' &&
    (!game.screen || (!!step.screen && game.screen === step.screen)) &&
    (!game.panel ||
      (!!step.panel && game.panel === step.panel) ||
      // A lesson's last card shows whatever panel the lesson left open.
      (!!card?.lesson && card.index === card.total - 1));
  // (Press play, and the arrow has nothing more to say.)
  const target =
    !step || (words?.target === 'speed-1' && game.speed > 0) ? undefined : aimOf(game, step, words?.target);
  useHighlight(visible ? target : undefined);
  // On a phone (phase 6 end) the card covered half the map held upright, and sideways the Build sheet's
  // buttons: it folds to one line once the player acts on it (picks a tool, or opens one of the bar's
  // sheets) or taps Hide, and stays so until the next card or a tap. Tapped open to read again, it folds
  // at the next tool or sheet (it stayed, over half a sideways phone's map and the road to zone along).
  // It also folds by itself once it has been up long enough to read, when all it does is wait for the
  // player, and at a press on the map (the owner's phone: card, panel and tools hid most of the town).
  // `tool` and `sheet`: what was in hand, and whether a sheet was open, when the card came or was opened
  // (`at`, ms; `came`, 0 once the player opened or hid it). `unread`: folded before there was time to read
  // it (it came while the player was busy building); it unfolds once the tool is put away. `self`: when it folded
  // by itself, read (ms).
  const fold = useRef<{
    id: string | undefined;
    tool: string;
    sheet: boolean;
    folded: boolean;
    at: number;
    came: number;
    unread: boolean;
    self?: number;
    news?: true;
  }>({ id: undefined, tool: 'select', sheet: false, folded: false, at: 0, came: 0, unread: false });
  /** When a press last began on the card (ms). */
  const pressed = useRef(0);
  const act = () => {
    const f = fold.current;
    if (f.folded) return;
    f.folded = true;
    f.unread = !!f.came && performance.now() - f.came < READ_MS;
  };
  const [, redraw] = useState(0);
  // (The bar's sheets are the toolbar's own state: a phone looks for them a few times a second.)
  useEffect(() => {
    if (!isPhone()) return;
    const timer = setInterval(() => redraw((n) => n + 1), 300);
    // A card that comes with the right tool already in hand (Jobs and shops, after the homes): choosing
    // from the tool's options is acting on it, and so is a press on the map, or in the panel it stands
    // beside, once there was time to read it.
    const press = (e: PointerEvent) => {
      const el = e.target as Element | null;
      const read = performance.now() - fold.current.at > READ_MS;
      const using = el?.tagName === 'CANVAS' || !!el?.closest('aside.panel');
      if (!(using && read) && !el?.closest('.subbar')) return;
      act();
      redraw((n) => n + 1);
    };
    window.addEventListener('pointerdown', press, true);
    return () => {
      clearInterval(timer);
      window.removeEventListener('pointerdown', press, true);
    };
  }, []);
  // The same step with something new to do (the homes are full, the road drawn misses the highway) is as good as
  // another card. (Done, and it goes back to its first words: those have been read.)
  const news = words?.news;
  const again = !!news && !fold.current.news;
  fold.current.news = news;
  if (fold.current.id !== step?.id || again)
    fold.current = {
      news,
      id: step?.id,
      tool: game.tools.activeId,
      sheet: false,
      folded: false,
      at: performance.now(),
      came: performance.now(),
      unread: false,
    };
  if (!visible || !card || !words) return null;
  const k = card.index;
  const phone = isPhone();
  // A phone's card is a small one (a heading, a short line, its button) until the player opens it.
  const small = phone && !!fold.current.came;
  const kicker = card.lesson
    ? `${phone ? '' : 'Lesson · '}${card.lesson.title} · ${k + 1} of ${card.total}`
    : card.event
      ? phone
        ? 'Something to know'
        : 'Tutorial · something to know'
      : `${phone ? 'Step' : 'Tutorial · step'} ${k + 1} of ${card.total}`;
  // Acting on the card: a sheet open (Build, More, Maps: the Coverage card covered the Fire map's button), a
  // pop-up of the top bar's or something's own card, or a tool picked since it came.
  const sheet = phone && (!!game.popup || !!game.selected || (!!step.aside && !!game.panel));
  if (!sheet) fold.current.sheet = false;
  if (game.tools.activeId === 'select') fold.current.tool = 'select';
  const tool = game.tools.activeId !== 'select' && game.tools.activeId !== fold.current.tool;
  const acting = (sheet && !fold.current.sheet) || tool;
  // Once folded by acting it stays folded until tapped: closing the Build sheet on a building to place
  // unfolded it over the very spot the finger was going to (and its Skip tutorial).
  if (phone && acting) act();
  // Read by now, and all it does is wait: out of the way of the town.
  if (small && !fold.current.folded && !!step.done && !card.event && !game.panel) {
    const up = performance.now() - fold.current.came;
    if (up > readingTime(phoneWords(words))) {
      fold.current.folded = true;
      fold.current.self = performance.now();
    }
  }
  if (fold.current.unread && !sheet && game.tools.activeId === 'select') {
    const now = performance.now();
    fold.current = { ...fold.current, folded: false, unread: false, at: now, came: now };
  }
  const folded = phone && fold.current.folded;
  const arriving = phone && !!fold.current.came && performance.now() - fold.current.came < ARRIVE_MS;
  const setOpen = (open: boolean) => {
    const now = performance.now();
    fold.current = {
      news,
      id: step.id,
      tool: game.tools.activeId,
      sheet,
      folded: !open,
      at: now,
      came: 0,
      unread: false,
    };
    redraw((n) => n + 1);
  };
  // Beside the panel the step teaches, or (a lesson's last card) whatever panel the lesson left open:
  // over it, it covered the panel's tabs (phase 6 end: the Workshop lesson's "Lesson done").
  const beside =
    (!!step.panel && game.panel === step.panel) ||
    (!!card.lesson && card.index === card.total - 1 && !!game.panel);
  // What passes a card that isn't waiting for something to be done: on the folded line too, so that a card
  // folded by a press on the map never has to be opened again only to be put away.
  const last = !!card.lesson && k === card.total - 1;
  const pass = !last && (card.event || !step.done) && (
    <button class="btn active" data-testid="tutorial-next" onClick={() => game.tutorialNext()}>
      {card.event ? 'Got it' : k === card.total - 1 ? 'Finish' : 'Next'}
    </button>
  );
  const pointer =
    step.spot && game.tools.activeId === 'road' ? (
      <MapPointer spot={step.spot} />
    ) : (
      target && <GuidePointer testid={target} />
    );
  if (folded)
    return (
      <>
        {pointer}
        <div class="guide guide-folded panel" data-testid="tutorial" data-step={step.id} data-folded="">
          <button
            class="guide-open"
            aria-label={`${kicker}: ${step.title}. Show the card`}
            onClick={(e) => {
              // (A tap on Hide just as it folded by itself opened it again.)
              if (e.detail && e.timeStamp - (fold.current.self ?? -Infinity) < ARRIVE_MS) return;
              setOpen(true);
            }}
          >
            {!card.event && <span class="guide-kicker">{`${k + 1} of ${card.total}`}</span>}
            <strong>{step.title}</strong>
            <span class="guide-unfold" aria-hidden="true">
              ▾
            </span>
          </button>
          {pass}
        </div>
      </>
    );
  return (
    <>
      {pointer}
      <div
        class={`guide panel ${card.event ? 'guide-event' : ''} ${beside ? 'beside-panel' : ''} ${step.screen && game.screen === step.screen ? 'over-screen' : ''} ${arriving ? 'arriving' : ''} ${small ? 'guide-small' : ''}`}
        onPointerDownCapture={() => (pressed.current = performance.now())}
        onClickCapture={(e) => {
          // A press that began on the map before the card stood there: its click lands on what is under
          // the finger now, and skipped a step. (A key's click has no detail.)
          if (!phone || !e.detail || pressed.current > fold.current.came) return;
          e.preventDefault();
          e.stopPropagation();
        }}
        data-testid="tutorial"
        data-step={step.id}
        role="dialog"
        aria-label="Tutorial"
      >
        {phone && (
          <button
            class="guide-fold"
            data-testid="tutorial-fold"
            aria-label="Hide the card"
            onClick={() => setOpen(false)}
          >
            ▴
          </button>
        )}
        <div class="guide-kicker">{kicker}</div>
        <h3>{step.title}</h3>
        <p>{small ? phoneWords(words) : wordsFor(words, touchScreen())}</p>
        {!card.event && !small && (
          <div class="guide-progress" aria-hidden="true">
            {Array.from({ length: card.total }, (_, i) => (
              <span key={i} class={i < k ? 'done' : i === k ? 'now' : ''} />
            ))}
          </div>
        )}
        <div class="guide-actions">
          {card.lesson ? (
            k === card.total - 1 ? (
              <>
                <button class="btn" data-testid="lesson-keep" onClick={() => game.tutorialNext()}>
                  Keep playing
                </button>
                <button class="btn active" data-testid="lesson-learn" onClick={() => game.backToLearn()}>
                  Back to Learn
                </button>
              </>
            ) : (
              <>
                <span class="guide-leave">
                  <button class="btn quiet" data-testid="lesson-leave" onClick={() => game.endLesson()}>
                    Leave lesson
                  </button>
                </span>
                {step.done ? (
                  <>
                    {/* (A small card has no room for it: "Leave lesson" stuck out of its side.) */}
                    {!small && <span class="guide-waiting">Waiting for you…</span>}
                    <button class="btn" data-testid="tutorial-skip-step" onClick={() => game.tutorialNext()}>
                      Skip this step
                    </button>
                  </>
                ) : (
                  pass
                )}
              </>
            )
          ) : card.event ? (
            pass
          ) : (
            <>
              {/* (The small card leaves these to the whole one, but for the first: who knows the way can say so.) */}
              {(!small || k === 0) && (
                <span class="guide-leave">
                  {!small && (
                    <button
                      class="btn quiet"
                      data-testid="tutorial-leave"
                      onClick={() => game.leaveTutorial()}
                    >
                      Leave for now
                    </button>
                  )}
                  <button class="btn quiet" data-testid="tutorial-skip" onClick={() => game.endTutorial()}>
                    Skip tutorial
                  </button>
                </span>
              )}
              {step.done ? (
                <>
                  {!small && <span class="guide-waiting">Waiting for you…</span>}
                  <button
                    class={`btn ${small ? 'quiet' : ''}`}
                    data-testid="tutorial-skip-step"
                    onClick={() => game.tutorialNext()}
                  >
                    Skip this step
                  </button>
                </>
              ) : (
                pass
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}

/**
 * A contextual tip, shown once when its moment comes: what it is about, and what to do. On a phone it is a small
 * card, as the tutorial's is, with a line or two (`TIP_WORDS`); a tap on it has the whole tip.
 */
export function TipCard() {
  const game = useGameUpdates(300);
  const tip = game.tip;
  /** The tip opened to be read whole. */
  const [whole, setWhole] = useState<string | null>(null);
  // (Something open, or asking, has a phone's screen first: the tip waits.)
  const phone = isPhone();
  const shown =
    !!tip &&
    game.mode === 'play' &&
    !game.screen &&
    !game.panel &&
    // (Nor beside the card on how a friend's room works: both teach, and they stood in one place.)
    !(game.roomIntro && game.net) &&
    // (Nor over what has just been paid for.)
    !game.justPaid &&
    !(phone && ((game.selected && !tip.beside) || game.popup || game.question));
  const target = shown ? tip.target?.(game) : undefined;
  useHighlight(target);
  if (!tip || !shown) return null;
  const words = TIP_WORDS[tip.id];
  const small = phone && !!words && whole !== tip.id;
  const go = tip.go;
  const card = (
    <div
      class={`guide tip-card panel ${small ? 'guide-small' : ''}`}
      data-testid="tip"
      data-tip={tip.id}
      role="status"
    >
      {small && (
        <button
          class="guide-fold"
          data-testid="tip-more"
          aria-label="Read the whole tip"
          onClick={() => setWhole(tip.id)}
        >
          ▾
        </button>
      )}
      <div class="guide-kicker">Tip</div>
      {words && <h3>{words.title}</h3>}
      <p>{small ? words.short : wordsFor(tip, touchScreen())}</p>
      <div class="guide-actions">
        {/* (A small card with a button of its own keeps two: the whole one has all three.) */}
        {!(small && go) && (
          <button class="btn quiet" data-testid="tip-off" onClick={() => game.dismissTip(true)}>
            No more tips
          </button>
        )}
        <button class={`btn ${go ? '' : 'active'}`} data-testid="tip-ok" onClick={() => game.dismissTip()}>
          {go ? 'Not now' : 'Got it'}
        </button>
        {go && (
          <button
            class="btn active"
            data-testid="tip-go"
            onClick={() => {
              game.dismissTip();
              go.run(game);
            }}
          >
            {go.label}
          </button>
        )}
      </div>
    </div>
  );
  return (
    <>
      {target && <GuidePointer testid={target} />}
      {card}
    </>
  );
}
