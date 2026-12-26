import { render } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { typingIn } from '../../client/keys';
import { Chase } from '../../street/jobs/chase';
import { Delivery } from '../../street/jobs/delivery';
import { Fire } from '../../street/jobs/fire';
import { ICONS, TINT, type IconName } from '../../street/jobs/icons';
import type { EndCard, Jobs } from '../../street/jobs/jobs';
import { Taxi } from '../../street/jobs/taxi';
import { JOBS, type Job, type JobKind } from '../../street/jobs/types';
import { NAMES } from '../../street/jobs/words';

/** How often what is over the view is looked at (ms): the city's own clock may stand still, so it keeps its own. */
const EVERY = 100;
/** As wide as the friends' chip gets (px). */
const CHIP = 72;

/**
 * What the street's jobs show over the view (`src/street/jobs`): the Jobs button and its list, the line while one is
 * on, the hose's sight, and the card at the end. It draws into a layer of its own over the whole view, because the
 * place a part is given is a narrow one.
 */
export function JobView({ jobs }: { jobs: Jobs }) {
  const here = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const view = here.current!.closest<HTMLElement>('.street-view')!;
    const layer = document.createElement('div');
    layer.className = 'jobs-layer';
    view.append(layer);
    const up = view.querySelector<HTMLElement>('.street-up');
    const measure = () => {
      if (!up) return;
      const past = (o: HTMLElement) => o.offsetLeft + o.offsetWidth + 8;
      layer.style.setProperty('--after-city', `${past(up)}px`);
      // The friends' chip (`Mates.tsx`) comes after both; with no room before the buttons on the right, below them.
      const open = layer.querySelector<HTMLElement>('.jobs-open');
      const at = open ? past(open) : past(up);
      const small = view.querySelector<HTMLElement>('.street-small')?.getBoundingClientRect();
      const room = !small || small.top > 60 || at + CHIP < small.left - view.getBoundingClientRect().left;
      const { style } = view.parentElement!;
      style.setProperty('--mates-left', `${room ? at : up.offsetLeft}px`);
      style.setProperty('--mates-down', room ? '0px' : '56px');
    };
    const wide = new ResizeObserver(measure);
    if (up) wide.observe(up);
    wide.observe(view);
    let was = '';
    const draw = () => {
      const now = shows(jobs);
      if (now === was) return;
      was = now;
      // (The street's sign and its words keep clear of the line.)
      if (jobs.job) view.dataset.job = jobs.card ? 'card' : 'on';
      else delete view.dataset.job;
      render(<Layer jobs={jobs} redraw={draw} />, layer);
      const open = layer.querySelector('.jobs-open');
      if (open) wide.observe(open);
      measure();
    };
    draw();
    const t = setInterval(draw, EVERY);
    return () => {
      clearInterval(t);
      wide.disconnect();
      view.removeAttribute('data-job');
      render(null, layer);
      layer.remove();
    };
  }, [jobs]);
  return <span ref={here} hidden />;
}

/** Everything the layer reads, as one string: nothing is drawn again until some of it has changed. */
function shows(j: Jobs): string {
  const { job, card, hud } = j;
  return [
    ...[j.guest, j.listOpen, card && j.clock >= card.at ? card.at : '', j.purse.coins, job?.kind, job?.line],
    ...[metres(hud.far), hud.arrow?.toFixed(1), job?.left?.toFixed(1), job?.coins],
    ...[
      job instanceof Taxi ? `${job.aboard} ${job.smile.toFixed(1)}` : '',
      job instanceof Fire && job.spraying,
    ],
  ].join('|');
}

const metres = (m: number | null): string =>
  m === null ? '' : m >= 950 ? `${(m / 1000).toFixed(1)} km` : `${Math.max(0, Math.round(m / 10) * 10)} m`;

function Pic({ of: icon }: { of: IconName }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {ICONS[icon].map((s, k) => (
        <path
          key={k}
          d={s.d}
          fill={s.fill ?? 'none'}
          stroke={s.line}
          stroke-width={s.wide}
          stroke-linecap="round"
        />
      ))}
    </svg>
  );
}

function Stars({ n, of = 3 }: { n: number; of?: number }) {
  return (
    <span class="jobs-stars" role="img" aria-label={`${n} of ${of} stars`}>
      {Array.from({ length: of }, (_, k) => (
        <svg key={k} viewBox="0 0 24 24" data-lit={k < n ? '' : undefined} aria-hidden="true">
          <path d="M12 1.9 15.1 8.6l7.3.9-5.4 5 1.4 7.2L12 18.1l-6.4 3.6L7 14.5l-5.4-5 7.3-.9z" />
        </svg>
      ))}
    </span>
  );
}

function Layer({ jobs, redraw }: { jobs: Jobs; redraw: () => void }) {
  const { job, card, listOpen, purse } = jobs;
  const shown = card && jobs.clock >= card.at ? card : null;
  // The keys of what is open come before the street's own (Escape would go up to the city); there with the button.
  useLayoutEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (typingIn(e) || e.metaKey || e.ctrlKey || e.altKey || e.repeat || jobs.host.game.screen) return;
      const open = jobs.card && jobs.clock >= jobs.card.at;
      const pick = jobs.listOpen ? JOBS[Number(/^Digit([1-4])$/.exec(e.code)?.[1] ?? 0) - 1] : undefined;
      if (open && (e.code === 'Escape' || e.code === 'Enter')) jobs.dismiss();
      else if (open && e.code === 'KeyG') jobs.again();
      else if (jobs.listOpen && e.code === 'Escape') jobs.toggleList(false);
      else if (pick && !jobs.able(pick)) jobs.start(pick);
      else if (e.code === 'KeyJ' && !jobs.job) jobs.toggleList();
      else if (e.code === 'KeyX' && jobs.job && !jobs.card) jobs.giveUp();
      else return;
      e.preventDefault();
      e.stopImmediatePropagation();
      redraw();
    };
    window.addEventListener('keydown', down, true);
    return () => window.removeEventListener('keydown', down, true);
  }, [jobs, redraw]);
  const act = (f: () => void) => () => {
    f();
    redraw();
  };
  return (
    <>
      {(!job || shown) && !jobs.guest && (
        <button
          type="button"
          class="jobs-open"
          data-testid="jobs-open"
          data-new={Object.keys(purse.goes).length ? undefined : ''}
          aria-expanded={listOpen}
          onClick={act(() => jobs.toggleList())}
        >
          {!purse.coins && <Pic of="coin" />}
          <span>Jobs</span>
          {purse.coins > 0 && (
            <span class="jobs-purse" aria-label={`${purse.coins} coins`}>
              <Pic of="coin" />
              {purse.coins.toLocaleString('en-GB')}
            </span>
          )}
          <kbd>J</kbd>
        </button>
      )}
      {listOpen && <List jobs={jobs} act={act} />}
      {job && !card && <Line jobs={jobs} job={job} stop={jobs.shared ? null : act(() => jobs.giveUp())} />}
      {job instanceof Fire && job.spraying && !card && <div class="jobs-sight" aria-hidden="true" />}
      {shown && (
        <End
          card={shown}
          again={jobs.guest ? null : act(() => jobs.again())}
          done={act(() => jobs.dismiss())}
        />
      )}
    </>
  );
}

function List({ jobs, act }: { jobs: Jobs; act: (f: () => void) => () => void }) {
  // (Asked once as it opens: it goes over the town's buildings.)
  const [able] = useState(() => new Map(JOBS.map((k) => [k, jobs.able(k)])));
  return (
    <div class="jobs-list panel" role="dialog" aria-label="Jobs" data-testid="jobs-list">
      <ul>
        {JOBS.map((k: JobKind) => {
          const not = able.get(k);
          const best = jobs.purse.best[k];
          return (
            <li key={k}>
              <button
                type="button"
                data-testid={`jobs-${k}`}
                style={{ '--tint': TINT[k] }}
                disabled={!!not}
                onClick={act(() => jobs.start(k))}
              >
                <span class="jobs-pic">
                  <Pic of={k} />
                </span>
                <span class="jobs-what">
                  <b>{NAMES[k].name}</b>
                  <small>{not ?? NAMES[k].blurb}</small>
                </span>
                {best && (
                  <span class="jobs-best">
                    <Stars n={best.stars} />
                    <small>Best {best.coins}</small>
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <p class="jobs-coins" data-testid="jobs-coins">
        <Pic of="coin" />
        Coins are your score, not the city’s money.
      </p>
    </div>
  );
}

/** What to do now, which way and how far, how long is left, and a way out of it (none of a friend's: they hop out). */
function Line({ jobs, job, stop }: { jobs: Jobs; job: Job; stop: (() => void) | null }) {
  const { arrow, far } = jobs.hud;
  const { left } = job;
  const share = left === null ? null : left / job.of;
  const short = left !== null && (job.strict ? left < 10 : left < 6);
  // (Turned the short way round, never back through a whole circle.)
  const turned = useRef(0);
  if (arrow !== null) {
    const gone = arrow - turned.current;
    turned.current += Math.atan2(Math.sin(gone), Math.cos(gone));
  }
  return (
    <div class="jobs-line" data-testid="jobs-line" data-kind={job.kind} style={{ '--tint': TINT[job.kind] }}>
      <span class="jobs-pic">
        {job instanceof Taxi && job.aboard ? (
          <Face smile={job.smile} />
        ) : (
          <Pic of={job instanceof Delivery ? job.goods : job.kind} />
        )}
      </span>
      <span class="jobs-now">
        <b role="status">{job.line}</b>
        <span class="jobs-way">
          {arrow !== null && (
            <>
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                style={{ transform: `rotate(${turned.current}rad)` }}
              >
                <path d="M12 2.5 19.5 20 12 16 4.5 20z" />
              </svg>
              <span class="jobs-far">{metres(far)}</span>
            </>
          )}
          {share !== null && (
            <span class="jobs-bar" data-short={short ? '' : undefined}>
              <i style={{ transform: `scaleX(${share.toFixed(3)})` }} />
            </span>
          )}
          {left !== null && job.strict && <span class="jobs-secs">{Math.ceil(left)}</span>}
          {job instanceof Chase && job.coins > 0 && (
            <span class="jobs-got">
              <Pic of="coin" />
              {job.coins}
            </span>
          )}
        </span>
      </span>
      {stop && (
        <button
          type="button"
          class="jobs-stop"
          data-testid="jobs-stop"
          aria-label="Stop this job"
          onClick={stop}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      )}
    </div>
  );
}

/** How the passenger feels about it: from a grin to rather green. */
function Face({ smile }: { smile: number }) {
  const bend = 13.8 + smile * 6.4;
  return (
    <svg
      viewBox="0 0 24 24"
      role="img"
      aria-label={smile > 0.7 ? 'Happy' : smile > 0.35 ? 'All right' : 'Queasy'}
    >
      <circle cx="12" cy="12" r="10" fill={smile > 0.7 ? '#ffd257' : smile > 0.35 ? '#f2e08a' : '#a9cf8f'} />
      <circle cx="8.4" cy="9.8" r="1.5" fill="#24303c" />
      <circle cx="15.6" cy="9.8" r="1.5" fill="#24303c" />
      <path
        d={`M7.5 15.4Q12 ${bend} 16.5 15.4`}
        fill="none"
        stroke="#24303c"
        stroke-width="1.8"
        stroke-linecap="round"
      />
    </svg>
  );
}

function End({ card, again, done }: { card: EndCard; again: (() => void) | null; done: () => void }) {
  const { result: r } = card;
  return (
    <div
      class="jobs-end panel"
      role="dialog"
      aria-label={r.title}
      data-testid="jobs-end"
      data-won={r.won ? '' : undefined}
      style={{ '--tint': TINT[r.kind] }}
    >
      <div class="jobs-end-head">
        <span class="jobs-pic">
          <Pic of={r.kind} />
        </span>
        <h2>{r.title}</h2>
        {r.won && <Stars n={r.stars} />}
      </div>
      <p>“{r.words}”</p>
      <dl>
        {r.lines.map((l) => (
          <div key={l.label}>
            <dt>{l.label}</dt>
            <dd>{l.coins}</dd>
          </div>
        ))}
        <div class="jobs-sum">
          <dt>
            {card.record ? 'New best!' : card.best > r.coins ? `Best is ${card.best}` : 'Your best yet'}
          </dt>
          <dd data-testid="jobs-earned">
            <Pic of="coin" />
            {r.coins}
          </dd>
        </div>
      </dl>
      <div class="jobs-end-foot">
        <button type="button" class="btn" data-testid="jobs-done" onClick={done}>
          Done <kbd>Enter</kbd>
        </button>
        {again && (
          <button type="button" class="btn active" data-testid="jobs-again" onClick={again}>
            Again <kbd>G</kbd>
          </button>
        )}
      </div>
    </div>
  );
}
