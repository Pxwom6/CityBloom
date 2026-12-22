/**
 * "Report a problem" (M41), from the main menu and the pause menu: an optional short message and an
 * optional picture of the game (the 3D view only, never the interface or the rest of the screen). The
 * player sees exactly what will be sent before sending: the game's version, browser, graphics and
 * whether the city is shared, never names, cities or chat. Only the game's maker reads it.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useGame } from './hooks';
import { IconAlert, IconCamera, IconShield } from './icons';
import { IconBug, IconSend } from './menus/SettingsIcons';
import { openSettings } from './menus/Settings';
import { keptWhile } from './menus/keptWhile';
import { MenuScreen, More, Toggle } from './menus/kit';
import { REPORT_CAPS, type Report } from '../../relay/reports';

const SHARED = { no: 'No', room: 'Yes, in a room', region: 'Yes, in a shared region' } as const;
const WHERE = {
  boot: 'Starting up',
  menu: 'Main menu',
  city: 'In a city',
  editor: 'Map editor',
  visit: 'Visiting a city',
  battle: 'Watching a battle',
} as const;

/** The report's lines as the player reads them before sending. */
export function reportLines(r: Report): [string, string][] {
  return [
    ['Game version', r.env.build],
    ['Browser', `${r.env.browser} on ${r.env.os}`],
    ['Graphics', r.env.quality],
    ['Save version', String(r.env.save)],
    ['Shared city', SHARED[r.env.shared]],
    ['Where', WHERE[r.env.where]],
    ['Your message', r.note ?? '(none)'],
    ['Picture of the game', r.shot ? 'yes, the one above' : 'no'],
  ];
}

/** What was written, kept while Settings stands over this screen. */
const draft = keptWhile<{ note: string; withShot: boolean; shot: string | null }>('report');

export function ReportScreen() {
  const game = useGame();
  const [note, setNote] = useState(draft.get()?.note ?? '');
  const [withShot, setWithShot] = useState(draft.get()?.withShot ?? false);
  const [shot, setShot] = useState<string | null>(draft.get()?.shot ?? null);
  const [sending, setSending] = useState(false);
  // The picture is the view as it stands when the screen opens (the menu is drawn over it, not in it).
  useEffect(() => {
    if (!draft.get()) setShot(game.reportShot());
  }, []);
  const report = useMemo(
    () => game.reporter?.preview(note, withShot ? shot : null) ?? null,
    [note, withShot, shot, game.reporter],
  );
  const canSend = !!game.reporter && game.reporter.canSend;
  const send = async () => {
    if (!report || !game.reporter) return;
    setSending(true);
    const r = await game.reporter.send(report);
    setSending(false);
    if (r === 'off') {
      game.toast('Reports can’t be sent from this copy of the game: it has no online relay.', 'bad', 7000);
      return;
    }
    game.toast(
      r === 'sent'
        ? 'Thanks: your report is on its way.'
        : 'You seem to be offline: your report will be sent when you’re back.',
      'ok',
      6000,
    );
    game.closeScreen();
  };
  const empty = !note.trim() && !withShot;
  return (
    <MenuScreen
      icon={IconBug}
      tint="red"
      title="Report a problem"
      note="Only Citybloom’s maker reads it."
      testid="report-screen"
      size="s"
      class="mreport"
      back={() => game.closeScreen()}
      foot={
        <>
          {canSend && empty && <span class="grow">Write a message or add a picture first.</span>}
          <button class="mbtn quiet" data-testid="report-cancel" onClick={() => game.closeScreen()}>
            Cancel
          </button>
          <button
            class="mbtn primary"
            data-testid="report-send"
            disabled={!canSend || sending || !report || empty}
            title={empty ? 'Write a message or add a picture first' : undefined}
            onClick={() => void send()}
          >
            <IconSend />
            <span>{sending ? 'Sending…' : 'Send report'}</span>
          </button>
        </>
      }
    >
      {!canSend && (
        <p class="mreport-cant" data-testid="report-cant">
          <IconAlert />
          This copy of the game has no online relay, so reports can’t be sent from it.
        </p>
      )}
      <label class="mfield">
        <span>
          What went wrong? <small>(optional)</small>
        </span>
        <textarea
          data-testid="report-note"
          maxLength={REPORT_CAPS.note}
          rows={4}
          value={note}
          placeholder="What were you doing, and what happened?"
          onInput={(e) => setNote((e.target as HTMLTextAreaElement).value)}
        />
        <small class="mreport-count">
          <span>Please don’t write your name or anything about you.</span>
          <span>
            {note.length}/{REPORT_CAPS.note}
          </span>
        </small>
      </label>
      <div class={`mreport-shot ${withShot && shot ? 'on' : ''}`}>
        <Toggle
          icon={IconCamera}
          on={withShot}
          set={setWithShot}
          disabled={!shot}
          testid="report-shot"
          label="Add a picture of the game"
          hint="The city view only, not your screen"
        />
        {withShot && shot && (
          <img src={shot} alt="The picture that will be sent" data-testid="report-shot-preview" />
        )}
      </div>
      <More label="See what will be sent" testid="report-what">
        {report && <Lines report={report} />}
        <p class="mreport-only">
          <IconShield />
          <span>
            Nothing else: no names, no city names, no chat, no saves. Crash reports sent by themselves are
            switched on and off in{' '}
            <button
              data-testid="report-settings"
              onClick={() => {
                draft.set(game, { note, withShot, shot });
                openSettings(game, 'game', 'set-crash-reports');
              }}
            >
              Settings → Game
            </button>
            .
          </span>
        </p>
      </More>
    </MenuScreen>
  );
}

/** Exactly what will be sent, brought into view as it opens. */
function Lines({ report }: { report: Report }) {
  const list = useRef<HTMLDListElement>(null);
  useEffect(() => list.current?.scrollIntoView({ block: 'nearest' }), []);
  return (
    <dl class="mreport-lines" data-testid="report-lines" ref={list}>
      {reportLines(report).map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
