import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Chronicle } from '../sim/systems/chronicle';
import { dateOf, monthLabel } from '../sim/time';
import { plural } from '../sim/words';
import { prefersReducedMotion } from '../client/settings';
import { fileName, shareOrDownload } from '../client/shareFile';
import type { FrameRecord } from '../client/timelapseStore';
import type { TimelapseView } from '../client/timelapseThin';
import { TIMELAPSE } from '../client/timelapseThin';
import {
  captionAt,
  makeTimelapseVideo,
  overlayText,
  videoSupport,
  type TimelapseOverlays,
  type TimelapseVideo,
  type VideoSupport,
} from '../client/timelapseVideo';
import { isPhone } from '../game';
import { eventLabel } from './History';
import { useGame, useGameUpdates } from './hooks';
import { IconAlert, IconCity, IconInstall, IconLand, IconTrophy } from './icons';
import { IconCalendar, IconFilm, IconMusic, IconPeople, IconPicture, IconSign } from './menus/challengeIcons';
import { Choices, MenuScreen, Section, Toggle } from './menus/kit';

/**
 * The timelapse in City history (M45): what has been recorded (and since when: a city older than its
 * recording says so plainly), and Make timelapse: a length, a view, overlays and music with the frames
 * themselves playing as a preview, then the video to watch, share or download, and its first and last
 * frames as pictures.
 */

const mb = (n: number) => `${(n / 1e6).toFixed(n < 1e7 ? 1 : 0)} MB`;

/** The section at the top of City history. */
export function TimelapseSection() {
  const game = useGameUpdates(1000);
  const info = game.timelapse.info();
  const on = game.settings.timelapse;
  if (!info) return null;
  const frames = info.frames.wide + info.frames.orbit;
  const since = monthLabel(dateOf(info.startTick).totalMonths);
  return (
    <section class="tlsection" data-testid="timelapse-section">
      <span class="tlsection-icon" aria-hidden="true">
        <IconFilm />
      </span>
      <div class="tlsection-text">
        <strong>Timelapse</strong>
        <small data-testid="timelapse-recorded">
          {frames > 0
            ? `${plural(frames, 'frame')} since ${since} · ${mb(info.bytes)}`
            : on
              ? 'The first frames come as the city plays.'
              : 'Nothing recorded yet.'}
        </small>
      </div>
      <button
        class="mbtn primary small"
        data-testid="timelapse-open"
        disabled={Math.min(info.frames.wide, info.frames.orbit) < 2}
        onClick={() => {
          game.timelapseCard = true;
          game.notify();
        }}
      >
        <span>Make timelapse</span>
      </button>
      {info.late && (
        <p class="note" data-testid="timelapse-late">
          This city is older than its timelapse: recording began in {since}, when this version of the game
          first opened it, so its video starts there.
        </p>
      )}
      {!on && (
        <p class="note" data-testid="timelapse-off">
          Recording is off (Settings → Game → Record a timelapse).
        </p>
      )}
    </section>
  );
}

const VIEWS: { id: TimelapseView; label: string; icon: typeof IconCity }[] = [
  { id: 'wide', label: 'Whole map', icon: IconLand },
  { id: 'orbit', label: 'Busiest area', icon: IconCity },
];

const LENGTH_NOTES: Record<number, string> = { 15: 'quick clip', 30: 'just right', 60: 'every street' };

const ON_VIDEO: { key: keyof TimelapseOverlays; label: string; icon: typeof IconCity }[] = [
  { key: 'name', label: 'The city’s name', icon: IconSign },
  { key: 'date', label: 'The date', icon: IconCalendar },
  { key: 'population', label: 'Population', icon: IconPeople },
  { key: 'events', label: 'Milestones and disasters', icon: IconTrophy },
];

type TimedEvent = { tick: number; label: string };

/** The city's milestones and disasters, as captions. */
async function captions(game: ReturnType<typeof useGame>): Promise<TimedEvent[]> {
  const chronicle = await game.client.query<Chronicle>({ type: 'chronicle' });
  return chronicle.events
    .filter((e) => e.kind === 'milestone' || e.kind === 'disaster')
    .map((e) => ({ tick: e.tick, label: eventLabel(e) }));
}

/** How the preview turns its pages: frames at most, and the time each stays (ms). */
const FLIP = { frames: 16, phone: 8, ms: 260, hold: 6 } as const;
/** Pictures on the strip under it. */
const STRIP = 5;

/**
 * The recorded frames of a view as a flip-book, with what will be written on the video over them: some
 * frames, evenly spread, and the last one held (it alone with reduced motion).
 */
function Flipbook(p: {
  view: TimelapseView;
  overlays: TimelapseOverlays;
  events: TimedEvent[];
  city: string;
  still: boolean;
  /** Over the picture (the progress while a video is made). */
  children?: ComponentChildren;
}) {
  const game = useGame();
  const [pages, setPages] = useState<{ url: string; f: FrameRecord }[]>([]);
  const [at, setAt] = useState(0);
  useEffect(() => {
    let live = true;
    let urls: string[] = [];
    const key = game.timelapse.key;
    if (key)
      void game.timelapse
        .frames(p.view)
        .then((all) => {
          if (!live || !all.length) return;
          const n = Math.min(all.length, prefersReducedMotion() ? 1 : isPhone() ? FLIP.phone : FLIP.frames);
          const picked = Array.from(
            { length: n },
            (_, i) => all[n === 1 ? all.length - 1 : Math.round((i * (all.length - 1)) / (n - 1))]!,
          );
          const next = picked.map((f) => ({ url: URL.createObjectURL(f.blob), f }));
          urls = next.map((x) => x.url);
          setPages(next);
          setAt(n - 1);
        })
        .catch(() => undefined);
    return () => {
      live = false;
      for (const u of urls) URL.revokeObjectURL(u);
    };
  }, [p.view, game.timelapse.key]);
  const moving = pages.length > 1 && !p.still;
  useEffect(() => {
    if (!moving) return;
    const t = setInterval(() => setAt((n) => (n + 1) % (pages.length + FLIP.hold)), FLIP.ms);
    return () => clearInterval(t);
  }, [moving, pages]);
  const i = Math.min(at, pages.length - 1);
  const page = pages[i];
  const gap = page ? page.f.tick - (pages[i - 1]?.f.tick ?? page.f.tick) : 0;
  const t =
    page &&
    overlayText(
      p.overlays,
      p.city,
      page.f.tick,
      page.f.population,
      captionAt(p.events, page.f.tick, Math.max(gap, 1440)),
    );
  // Under it, a strip of the film: a few pages, the one showing marked.
  const strip = pages.length >= STRIP ? STRIP : 0;
  const from = (k: number) => Math.round((k * (pages.length - 1)) / (STRIP - 1));
  return (
    <>
      <div class="tlscreen">
        <div class="tlflip" data-testid="timelapse-preview" aria-hidden="true">
          {pages.map((x, k) => (
            <img key={x.url} src={x.url} alt="" draggable={false} class={k === i ? 'on' : ''} />
          ))}
          {t && (
            <>
              {(t.name || t.date) && (
                <span class="tlplate name">
                  {t.name && <b>{t.name}</b>}
                  {t.date && <i>{t.date}</i>}
                </span>
              )}
              {t.population && <span class="tlplate people">{t.population}</span>}
              {t.caption && <span class="tlplate caption">{t.caption}</span>}
            </>
          )}
        </div>
        {p.children}
      </div>
      {strip > 0 && (
        <div class="tlstrip" aria-hidden="true">
          {Array.from({ length: strip }, (_, k) => (
            <img
              key={k}
              src={pages[from(k)]!.url}
              alt=""
              draggable={false}
              class={from(k) <= i && (k === strip - 1 || from(k + 1) > i) ? 'on' : ''}
            />
          ))}
        </div>
      )}
    </>
  );
}

/** Tab goes round what is in `box` and nothing else. */
function keepTab(e: KeyboardEvent, box: HTMLElement): void {
  const stops = [...box.querySelectorAll<HTMLElement>('button, input, video')].filter(
    (x) => !x.matches(':disabled') && x.offsetParent,
  );
  const i = stops.indexOf(document.activeElement as HTMLElement);
  const inside = box.contains(document.activeElement);
  if (e.shiftKey ? i > 0 : inside && i < stops.length - 1) return;
  e.preventDefault();
  stops.at(e.shiftKey ? -1 : 0)?.focus();
}

/**
 * The card is a dialog: focus moves into it and goes back where it was afterwards, and the keys are its
 * own meanwhile (Space picks what is focused rather than pausing the city; Escape closes the card before
 * the panel under it).
 */
function useDialogKeys(box: { current: HTMLElement | null }, open: boolean): void {
  const game = useGame();
  useEffect(() => {
    const el = box.current;
    if (!open || !el) return;
    const from = document.activeElement as HTMLElement | null;
    el.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (game.screen) return;
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        game.closeTimelapse();
      } else if (e.key === 'Tab') keepTab(e, el);
      // Pressed with nothing in the card focused: not the city's either.
      else if (!el.contains(e.target as Node)) e.stopImmediatePropagation();
    };
    window.addEventListener('keydown', onKey, { capture: true });
    return () => {
      window.removeEventListener('keydown', onKey, { capture: true });
      from?.focus({ preventScroll: true });
    };
  }, [open]);
}

/** Make timelapse: the choices beside a preview, the progress, then the video in the preview's place. */
export function TimelapseCard() {
  const game = useGame();
  useGameUpdates(500);
  // (Straight from the game, not at the next redraw: Back and Escape act at once.)
  const [open, setOpen] = useState(game.timelapseCard);
  /** Its way out was pressed while the video is being made. */
  const [wait, setWait] = useState(false);
  useEffect(
    () =>
      game.subscribe(() => {
        setOpen(game.timelapseCard);
        setWait(game.timelapseWait);
      }),
    [game],
  );
  const [seconds, setSeconds] = useState<number>(30);
  const [view, setView] = useState<TimelapseView>('wide');
  const [overlays, setOverlays] = useState<TimelapseOverlays>({
    name: true,
    date: true,
    population: true,
    events: true,
  });
  const [music, setMusic] = useState(false);
  const [support, setSupport] = useState<VideoSupport | null>(null);
  const [events, setEvents] = useState<TimedEvent[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  const [video, setVideo] = useState<(TimelapseVideo & { url: string; poster: string; tag: string }) | null>(
    null,
  );
  const [why, setWhy] = useState<string | null>(null);
  const busy = progress !== null;
  const card = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  useDialogKeys(card, open);
  useEffect(() => {
    if (!open) {
      setVideo(null);
      setWhy(null);
      return;
    }
    if (!support) void videoSupport().then(setSupport);
    void captions(game).then(setEvents, () => undefined);
  }, [open]);
  useEffect(
    () => () => {
      if (!video) return;
      URL.revokeObjectURL(video.url);
      URL.revokeObjectURL(video.poster);
    },
    [video],
  );
  // The video, or its progress, is up at the top of a phone's page. The button pressed for it can't be
  // pressed meanwhile, so the card has the focus.
  useEffect(() => {
    if (busy || video) stage.current?.closest('.mscreen-body')?.scrollTo(0, 0);
    const at = document.activeElement;
    if (card.current && (!card.current.contains(at) || at!.matches(':disabled')))
      card.current.focus({ preventScroll: true });
  }, [busy, video]);
  if (!open) return null;
  const info = game.timelapse.info();
  const city = game.world.stats.cityName;
  const make = async () => {
    const key = game.timelapse.key;
    if (!key) return;
    setWhy(null);
    setVideo(null);
    setProgress(0);
    game.makingVideo = true;
    game.timelapseWait = false;
    try {
      const v = await makeTimelapseVideo({
        frames: await game.timelapse.frames(view),
        seconds,
        cityName: city,
        overlays,
        events: await captions(game),
        music,
        onProgress: (p) => setProgress(p),
      });
      setVideo({
        ...v,
        url: URL.createObjectURL(v.blob),
        poster: URL.createObjectURL(v.last),
        tag: `${seconds}s-${view}`,
      });
      game.life.stickers.count('videos');
    } catch (e) {
      setWhy(e instanceof Error ? e.message : String(e));
    } finally {
      game.makingVideo = false;
      game.pageAway.wait();
      setProgress(null);
      game.timelapseWait = false;
      setWait(false);
    }
  };
  const pct = Math.round((progress ?? 0) * 100);
  const cant =
    support && !support.video ? 'This browser can’t make videos. Chrome, Edge or Safari can.' : why;
  return (
    <div
      class="modal-backdrop tlback"
      data-testid="timelapse-card"
      ref={card}
      role="dialog"
      aria-modal="true"
      aria-label="Make a timelapse"
      tabIndex={-1}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <MenuScreen
        icon={IconFilm}
        tint="orange"
        size="l"
        class={`tlcard ${video ? 'made' : ''} ${busy ? 'busy' : ''}`}
        title="Make a timelapse"
        note={
          info
            ? `${city}, ${plural(info.frames[view], 'frame')} since ${monthLabel(dateOf(info.startTick).totalMonths)}`
            : city
        }
        testid="timelapse-screen"
        backTestid="timelapse-close"
        back={() => game.closeTimelapse()}
        foot={
          <>
            {cant && (
              <p class="grow swhy" role="alert" data-testid={why ? 'timelapse-error' : undefined}>
                <IconAlert />
                <span>{cant}</span>
              </p>
            )}
            {busy && wait && (
              <p class="grow sprivate" role="status" data-testid="timelapse-wait">
                The video is still being made: a moment more.
              </p>
            )}
            <button
              class={`mbtn ${video ? '' : 'primary'}`}
              data-testid="timelapse-make"
              disabled={busy || !support?.video || (info?.frames[view] ?? 0) < 2}
              onClick={() => void make()}
            >
              <IconFilm />
              <span>{busy ? 'Making it…' : video ? 'Make another' : `Make a ${seconds} second video`}</span>
            </button>
            {video && (
              <button
                class="mbtn primary"
                data-testid="timelapse-download"
                onClick={() =>
                  void shareOrDownload(
                    video.blob,
                    fileName(city, `timelapse-${video.tag}.${video.ext}`),
                    city,
                  )
                }
              >
                <IconInstall />
                <span>{isPhone() ? 'Share or save' : 'Share or save the video'}</span>
              </button>
            )}
          </>
        }
      >
        <div class="tlstage" ref={stage}>
          {video ? (
            <div class="tlresult" data-testid="timelapse-result">
              <video
                class="tlscreen"
                data-testid="timelapse-video"
                src={video.url}
                poster={video.poster}
                controls
                playsInline
                muted={!video.audio}
              />
              <div class="tlunder">
                <small>
                  {video.seconds} s · {mb(video.blob.size)} · {video.ext.toUpperCase()}
                  {video.audio ? ' with music' : ''}
                </small>
                <button
                  class="mbtn quiet small"
                  data-testid="timelapse-first"
                  onClick={() => void shareOrDownload(video.first, fileName(city, 'first.jpg'), city)}
                >
                  <IconPicture />
                  <span>First picture</span>
                </button>
                <button
                  class="mbtn quiet small"
                  data-testid="timelapse-last"
                  onClick={() => void shareOrDownload(video.last, fileName(city, 'last.jpg'), city)}
                >
                  <IconPicture />
                  <span>Last picture</span>
                </button>
              </div>
            </div>
          ) : (
            <Flipbook view={view} overlays={overlays} events={events} city={city} still={busy}>
              {busy && (
                <div class="tlprogress" role="status" data-testid="timelapse-progress">
                  <strong>{pct}%</strong>
                  <span class="tlbar" aria-hidden="true">
                    <span style={{ width: `${pct}%` }} />
                  </span>
                  <span>Making the video…</span>
                </div>
              )}
            </Flipbook>
          )}
        </div>
        <div class="tlchoices">
          <Section title="How long?">
            <Choices
              label="Length"
              value={seconds}
              testid="timelapse-length"
              disabled={busy}
              onChange={setSeconds}
              options={TIMELAPSE.lengths.map((s) => ({
                id: s as number,
                label: `${s} s`,
                note: LENGTH_NOTES[s],
              }))}
            />
          </Section>
          <Section title="Which view?">
            <Choices
              label="View"
              value={view}
              testid="timelapse-view"
              disabled={busy}
              onChange={setView}
              options={VIEWS}
            />
          </Section>
          <Section title="On the video">
            {ON_VIDEO.map((o) => (
              <Toggle
                key={o.key}
                icon={o.icon}
                label={o.label}
                on={overlays[o.key]}
                set={(v) => setOverlays({ ...overlays, [o.key]: v })}
                disabled={busy}
                testid={`timelapse-overlay-${o.key}`}
              />
            ))}
            <Toggle
              icon={IconMusic}
              label="Music"
              hint={support && !support.audio ? 'This browser can’t put sound in a video' : undefined}
              on={music && !!support?.audio}
              set={setMusic}
              disabled={busy || !support?.audio}
              testid="timelapse-music"
            />
          </Section>
        </div>
      </MenuScreen>
    </div>
  );
}
