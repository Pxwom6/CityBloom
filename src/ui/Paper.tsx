import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { paperStyle, type PrintedIssue, type Story } from '../client/paper';
import { FROM_MEMORY, makePaperPicture } from '../client/paperShare';
import { MONTHS } from '../client/monthLog';
import { fileName, shareOrDownload } from '../client/shareFile';
import { lifeReady } from '../data/cityLife';
import { PLAYER_COLORS } from '../../relay/protocol';
import { calendarMonth, calendarYear, monthLabel } from '../sim/time';
import { isPhone, type Game } from '../game';
import { useGameUpdates } from './hooks';
import { IconPaper } from './icons';
import { LifePanel } from './Life';
import { Empty } from './menus/kit';
import { WEATHER_ICON } from './weather';

/**
 * The newsstand (City Life, feature 2): the latest issue as a front page, and the ones before it as covers
 * to pick from; and the small notice that one is out. An issue is written by `src/client/paper.ts`; the
 * page as a picture to share is drawn by `src/client/paperShare.ts` in the same clothes.
 */

/** "March, Year 2". */
const longDate = (month: number): string => `${MONTHS[calendarMonth(month)]}, Year ${calendarYear(month)}`;

/** The address of an issue's picture while something on the page shows it. */
function usePicture(issue: PrintedIssue): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!issue.picture) return setUrl(null);
    const u = URL.createObjectURL(issue.picture);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [issue.picture]);
  return url;
}

/** What stands where a picture would have, when none could be taken. */
function NoPicture() {
  return (
    <div class="paper-nopicture">
      <svg viewBox="0 0 120 72" aria-hidden="true">
        <path d={FROM_MEMORY.path} />
      </svg>
      <span>{FROM_MEMORY.words}</span>
    </div>
  );
}

function Picture(p: { issue: PrintedIssue }) {
  const url = usePicture(p.issue);
  return (
    <figure class="paper-picture">
      <div class="paper-print">
        {url ? <img src={url} alt={`Picture: ${p.issue.caption ?? p.issue.town}`} /> : <NoPicture />}
      </div>
      {p.issue.caption && p.issue.picture && <figcaption>{p.issue.caption}</figcaption>}
    </figure>
  );
}

const StoryPiece = (p: { story: Story }) => (
  <section class="paper-story">
    <h4>{p.story.headline}</h4>
    <p>{p.story.body}</p>
  </section>
);

const Box = (p: { title: string; class?: string; children: ComponentChildren }) => (
  <section class={`paper-box ${p.class ?? ''}`}>
    <h4>{p.title}</h4>
    {p.children}
  </section>
);

/** The front page itself. */
export function FrontPage(p: { issue: PrintedIssue }) {
  const { issue } = p;
  const look = paperStyle(issue.style);
  const w = issue.weather;
  const Sky = w && WEATHER_ICON[w.kind];
  return (
    <article
      class={`paper-page ${issue.style} ${issue.solemn ? 'solemn' : ''}`}
      data-testid="paper-page"
      data-issue={issue.no}
      aria-label={`${issue.name}, ${longDate(issue.month)}`}
    >
      <div class="paper-ears">
        <span>No. {issue.no}</span>
        <span class="paper-motto">{look.motto}</span>
        <span>{look.price}</span>
      </div>
      {/* (The name's own length sets its size, so the longest town still has it on one line.) */}
      <h2
        class={`paper-name ${issue.name.length > 26 ? 'long' : ''}`}
        style={`--letters: ${issue.name.length}`}
      >
        {issue.name}
      </h2>
      <div class="paper-date">
        <span>{longDate(issue.month)}</span>
        <span>{issue.population.toLocaleString('en-US')} readers, more or less</span>
      </div>
      <h3 class="paper-headline">{issue.lead.headline}</h3>
      <Picture issue={issue} />
      <div class="paper-lead">
        <p>{issue.lead.body}</p>
        {issue.quote && <p>{issue.quote}</p>}
      </div>
      {issue.stories.length > 0 && (
        <div class="paper-stories" data-n={issue.stories.length}>
          {issue.stories.map((s) => (
            <StoryPiece key={s.template} story={s} />
          ))}
        </div>
      )}
      {(w || issue.letters.length > 0 || issue.ads.length > 0) && (
        <div class="paper-foot">
          {w && Sky && (
            <Box title="Weather" class="paper-weather">
              <p class="paper-sky">
                <Sky />
                <span>
                  <strong>{w.high}°</strong>
                  {w.low < w.high && ` / ${w.low}°`}
                </span>
              </p>
              <p>
                {w.words} {w.next}
              </p>
            </Box>
          )}
          {issue.letters.length > 0 && (
            <Box title="Letters" class="paper-letters">
              {issue.letters.map((l) => (
                <blockquote key={l.text}>
                  <p>{l.text}</p>
                  <cite>{l.from}</cite>
                </blockquote>
              ))}
            </Box>
          )}
          {issue.ads.length > 0 && (
            <Box title="Small ads" class="paper-ads">
              {issue.ads.map((a) => (
                <p key={a}>{a}</p>
              ))}
            </Box>
          )}
        </div>
      )}
      {issue.figures.length > 0 && (
        <dl class="paper-figures">
          {issue.figures.map((f) => (
            <div key={f.label}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {issue.correction && (
        <p class="paper-correction">
          <strong>Correction.</strong> {issue.correction}
        </p>
      )}
    </article>
  );
}

/** An issue on the stand: its picture, its month and its headline. */
function Cover(p: { game: Game; issue: PrintedIssue; on: boolean }) {
  const url = usePicture(p.issue);
  const { issue } = p;
  return (
    <button
      class={`paper-cover ${issue.style} ${p.on ? 'on' : ''}`}
      data-testid={`paper-cover-${issue.no}`}
      aria-current={p.on ? 'true' : undefined}
      onClick={() => p.game.life.paper.open(issue.no)}
    >
      <span class="paper-cover-picture" style={url ? `background-image: url(${url})` : ''} />
      <small>{monthLabel(issue.month)}</small>
      <strong>{issue.lead.headline}</strong>
    </button>
  );
}

const HELD =
  'The month’s issue is written, but the type to set it in didn’t download. It comes out once you’re back online.';

/** The newsstand: the latest issue and the ones before. */
export function PaperPanel() {
  const game = useGameUpdates(500);
  const { paper } = game.life;
  const open = game.panel === 'paper';
  const top = useRef<HTMLDivElement>(null);
  const [sharing, setSharing] = useState(false);
  const shown = paper.shown();
  // Opened on the latest, whichever was read last time; the notice has done its work.
  useEffect(() => {
    if (!open) return;
    paper.seen();
    return () => {
      paper.reading = null;
    };
  }, [open]);
  const no = shown?.issue.no;
  useEffect(() => {
    top.current?.closest('.life-body')?.scrollTo(0, 0);
    top.current?.closest('aside.panel')?.scrollTo(0, 0);
    if (open) paper.seen();
  }, [no, open]);
  if (!open) return null;
  if (!shown)
    return (
      <LifePanel game={game} id="paper">
        <Empty icon={IconPaper} title="The first issue is at the printer’s">
          {paper.held
            ? HELD
            : game.world.stats.population > 0
              ? 'It comes out as the month ends, with whatever you get up to before then.'
              : 'It comes out at the end of the first month that anybody lives here to read it.'}
        </Empty>
      </LifePanel>
    );
  const { issue, at } = shown;
  const turn = (by: number) => {
    const next = paper.issues[at + by];
    if (next) paper.open(next.no);
  };
  const share = async () => {
    setSharing(true);
    try {
      const png = await makePaperPicture(issue);
      const name = fileName(issue.town, `paper-${issue.no}.png`);
      await shareOrDownload(png, name, `${issue.name}: ${issue.lead.headline}`);
    } catch {
      game.toast('This browser couldn’t make a picture of the page.', 'bad');
    } finally {
      setSharing(false);
    }
  };
  return (
    <LifePanel game={game} id="paper">
      <div class="paper-bar" ref={top}>
        <button
          class="btn icon"
          data-testid="paper-older"
          aria-label="The issue before"
          title="The issue before"
          disabled={at >= paper.issues.length - 1}
          onClick={() => turn(1)}
        >
          ‹
        </button>
        <span class="paper-which" aria-live="polite" data-testid="paper-which">
          {at === 0 ? (
            <>
              Latest<span class="paper-which-more"> issue</span>
            </>
          ) : (
            `${at} back`
          )}
        </span>
        <button
          class="btn icon"
          data-testid="paper-newer"
          aria-label="The issue after"
          title="The issue after"
          disabled={at === 0}
          onClick={() => turn(-1)}
        >
          ›
        </button>
        <span class="paper-space" />
        {issue.lead.at && (
          <button
            class="btn"
            data-testid="paper-where"
            title="Fly to where the front page’s picture was taken"
            onClick={() => game.flyTo(issue.lead.at!)}
          >
            Show me
          </button>
        )}
        <button
          class="btn active"
          data-testid="paper-share"
          disabled={sharing}
          aria-busy={sharing}
          title="A picture of this page, to send or keep"
          onClick={() => void share()}
        >
          Share
        </button>
      </div>
      {issue.shared && <Shared game={game} />}
      <FrontPage issue={issue} />
      {paper.held && (
        <p class="paper-held" role="status" data-testid="paper-held">
          {HELD}
        </p>
      )}
      {paper.issues.length > 1 && (
        <section class="paper-stand" data-testid="paper-stand">
          <h3>On the stand</h3>
          <div class="paper-covers">
            {paper.issues.map((i) => (
              <Cover key={i.no} game={game} issue={i} on={i.no === issue.no} />
            ))}
          </div>
        </section>
      )}
    </LifePanel>
  );
}

/** In a shared city: whose town's paper it is, and that everybody has the same one. */
function Shared({ game }: { game: Game }) {
  const s = game.net?.session;
  const host = s?.players.find((p) => p.host);
  if (!s || !host) return null;
  return (
    <p class="paper-shared" data-testid="paper-shared">
      <span class="player-dot" style={{ background: PLAYER_COLORS[host.color] }} aria-hidden="true" />
      {s.isHost ? 'Your town’s paper.' : `${host.name}’s town paper.`} Everybody here has this issue.
    </p>
  );
}

/** How long the notice stays (ms), and how long it must have been up not to come back after a panel. */
const NOTICE_MS = 14_000;
const SEEN_MS = 4_000;
/** Before a finger already on its way to the map can land on the notice (ms), as the guide's cards wait. */
const ARRIVE_MS = 800;

/**
 * An issue is out: a small folded paper in the corner where a tip would stand, for a while. Never over a
 * lesson, a tip, a panel or a screen (it waits for them), and at most one a month. Seen or not, the newspaper's
 * button wears a dot until the issue is opened (`LifeButtons`).
 */
export function PaperNotice() {
  // (A constant of the build: no hook below comes and goes with it.)
  return lifeReady('paper') ? <Notice /> : null;
}

function Notice() {
  const game = useGameUpdates(500);
  const { paper } = game.life;
  const issue = paper.issues[0];
  const clear =
    game.mode === 'play' &&
    !game.screen &&
    !game.modal &&
    !game.panel &&
    !game.photo &&
    !game.timelapseCard &&
    game.celebration === null &&
    !game.tip &&
    !game.tutorialCard();
  const on = clear && !!issue && paper.notice === issue.no;
  useEffect(() => {
    if (!on) return;
    const from = performance.now();
    const t = setTimeout(() => paper.dismiss(), NOTICE_MS);
    return () => {
      clearTimeout(t);
      if (performance.now() - from > SEEN_MS) paper.dismiss();
    };
  }, [on, issue?.no]);
  const [arriving, setArriving] = useState(false);
  useEffect(() => {
    if (!on || !isPhone()) return;
    setArriving(true);
    const t = setTimeout(() => setArriving(false), ARRIVE_MS);
    return () => clearTimeout(t);
  }, [on, issue?.no]);
  return (
    <>
      {on && issue && (
        <div
          class={`guide paper-notice panel ${issue.style} ${arriving ? 'arriving' : ''}`}
          data-testid="paper-notice"
          role="status"
        >
          <button class="paper-notice-open" data-testid="paper-notice-open" onClick={() => paper.open()}>
            <span class="paper-notice-fold" aria-hidden="true">
              <IconPaper />
            </span>
            <span class="paper-notice-text">
              <small>{issue.name}</small>
              <strong>{issue.lead.headline}</strong>
            </span>
          </button>
          <button
            class="btn icon paper-notice-close"
            data-testid="paper-notice-close"
            aria-label="Not now"
            onClick={() => paper.dismiss()}
          >
            ×
          </button>
        </div>
      )}
    </>
  );
}
