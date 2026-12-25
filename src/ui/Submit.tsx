/**
 * Send it in (M48): an idea (a kind, a title, a few words, a picture of the game if they like) or a
 * building of the player's own (from My buildings), with an optional name to be credited as. Before it
 * goes the player sees exactly what will be sent, and that only the game's maker sees it unless it's
 * picked. Then their submissions with the status of each, and the ideas and buildings accepted so far.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { AcceptedRow, IdeaKind, MineRow, SubmissionStatus } from '../../relay/submissions';
import { IDEA_KINDS, SUBMIT_LIMITS } from '../../relay/submissions';
import type { StoredModel } from '../client/myBuildings';
import { IDEA_KIND_WORDS, STATUS_WORDS } from '../client/submissions';
import type { Game } from '../game';
import { targetId, targetLabel } from '../models/customCheck';
import { assets } from '../render/assets/registry';
import { ModelPreview } from '../render/modelPreview';
import { useGameUpdates } from './hooks';
import { IconAlert, IconCamera, IconChat, IconCloud, IconHouse, IconShield, IconTick } from './icons';
import {
  IconAsk,
  IconBulb,
  IconCross,
  IconEye,
  IconFlagPole,
  IconSend,
  IconSpark,
  IconWrench,
} from './menus/challengeIcons';
import { Choices, Empty, Field, MenuScreen, Section, Tabs, Toggle } from './menus/kit';
import { goTo } from '../client/goTo';

type Tab = 'send' | 'mine' | 'accepted';

const WHEN = (t: number) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

/** Each kind of idea: its picture, a short name for its button, and a nudge in the empty fields. */
const IDEAS: Record<IdeaKind, { icon: typeof IconChat; name: string; title: string; ask: string }> = {
  building: {
    icon: IconHouse,
    name: 'Building',
    title: 'A lighthouse on the headland',
    ask: 'What does it look like, and what does it do for the town?',
  },
  feature: {
    icon: IconSpark,
    name: 'Feature',
    title: 'Roof gardens on tram depots',
    ask: 'What would you do with it, and what would it change?',
  },
  fix: {
    icon: IconWrench,
    name: 'Fix',
    title: 'Buses drive past the last stop',
    ask: 'What goes wrong, and what should happen instead?',
  },
  scenario: {
    icon: IconFlagPole,
    name: 'Scenario',
    title: 'An island town where everything comes by boat',
    ask: 'Where is it, what goes wrong, and how do you win?',
  },
  other: {
    icon: IconAsk,
    name: 'Other',
    title: 'Your idea in a few words',
    ask: 'Anything at all.',
  },
};

const STATUS_ICON: Record<SubmissionStatus, typeof IconChat> = {
  sent: IconSend,
  seen: IconEye,
  accepted: IconTick,
  declined: IconCross,
};

/** What is being written, kept while the player looks at the other tabs. */
interface Draft {
  kind: 'idea' | 'building';
  about: IdeaKind;
  title: string;
  text: string;
  withShot: boolean;
  shot: string | null;
  model: string;
  line: string;
  credit: string;
}

const newDraft = (first: string): Draft => ({
  kind: 'idea',
  about: 'feature',
  title: '',
  text: '',
  withShot: false,
  shot: null,
  model: first,
  line: '',
  credit: '',
});

/** What was being written when the screen was left: it is there again until it is sent. */
let unsent: Draft | null = null;

export function SubmitScreen() {
  const game = useGameUpdates(500);
  // (Files: a building from the builder has none to send yet.)
  const mine = game.buildings.list().filter((m) => m.kit === undefined);
  const first = mine[0]?.hash ?? '';
  const [tab, setTab] = useState<Tab>(game.submitDraft.tab);
  const [draft, setDraft] = useState<Draft>(() => {
    const { building } = game.submitDraft;
    // (The building it was about may be gone since.)
    const kept = unsent && {
      ...unsent,
      model: mine.some((x) => x.hash === unsent!.model) ? unsent.model : first,
    };
    const d = kept ?? newDraft(first);
    return building ? { ...d, kind: 'building', model: building } : d;
  });
  const now = useRef(draft);
  now.current = draft;
  useEffect(
    () => () => {
      const d = now.current;
      unsent = d.title || d.text || d.line || d.credit ? d : null;
    },
    [],
  );
  const [review, setReview] = useState(false);
  const [sending, setSending] = useState(false);
  const [why, setWhy] = useState<string | null>(null);
  const change = (d: Partial<Draft>) => setDraft((was) => ({ ...was, ...d }));
  const m = mine.find((x) => x.hash === (draft.model || first));
  const idea = draft.kind === 'idea';
  const ready = idea ? draft.title.trim().length > 0 && draft.text.trim().length > 0 : !!m;
  // Another tab, or what will be sent, is read from its top.
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => top.current?.parentElement?.scrollTo(0, 0), [tab, review]);
  const send = async () => {
    setSending(true);
    setWhy(null);
    const { about, title, text, withShot, shot, line, credit } = draft;
    const r = idea
      ? await game.submissions.sendIdea({ about, title, text, shot: withShot ? shot : null, credit })
      : await game.submissions.sendBuilding(m!, line, credit);
    setSending(false);
    if (!r.ok) {
      setWhy(r.why);
      return;
    }
    game.toast('Sent: thank you! Its status is under What I sent', 'ok', 4000);
    // (The screen may have been left while it was on its way.)
    unsent = null;
    setDraft(newDraft(first));
    setReview(false);
    setTab('mine');
  };
  const foot =
    tab !== 'send' || (!idea && !m) ? undefined : review ? (
      <>
        {why && (
          <p class="grow swhy" role="alert" data-testid="submit-why">
            <IconAlert />
            <span>{why}</span>
          </p>
        )}
        <button class="mbtn" data-testid="submit-edit" onClick={() => setReview(false)}>
          <span>Change it</span>
        </button>
        <button
          class="mbtn primary"
          data-testid="submit-send"
          disabled={sending || !game.submissions.online}
          onClick={() => void send()}
        >
          <IconSend />
          <span>{sending ? 'Sending…' : 'Send it'}</span>
        </button>
      </>
    ) : (
      <>
        <p class="grow sprivate">
          {ready
            ? 'Only the game’s maker sees it, unless it’s picked.'
            : 'Give it a title and a few words first.'}
        </p>
        <button
          class="mbtn primary"
          data-testid="submit-review"
          disabled={!ready}
          onClick={() => {
            setWhy(null);
            setReview(true);
          }}
        >
          <span>See what will be sent</span>
        </button>
      </>
    );
  return (
    <MenuScreen
      icon={IconChat}
      tint="green"
      class="sscreen"
      title="Send it in"
      note="Got an idea? It could end up in the game."
      testid="submit-screen"
      backTestid="submit-close"
      back={() => game.closeScreen()}
      foot={foot}
    >
      <div ref={top}>
        <Tabs
          label="Send it in"
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'send', label: 'Send', testid: 'submit-tab-send' },
            { id: 'mine', label: 'What I sent', testid: 'submit-tab-mine' },
            { id: 'accepted', label: 'Accepted ideas', testid: 'submit-tab-accepted' },
          ]}
        />
      </div>
      {!game.submissions.online && (
        <p class="soffline" data-testid="submit-offline">
          <IconCloud />
          <span>Sending needs the internet: this copy of the game can’t reach its server.</span>
        </p>
      )}
      {tab === 'send' &&
        (review ? (
          <Preview draft={draft} model={m} />
        ) : (
          <SendForm game={game} draft={draft} change={change} mine={mine} model={m} />
        ))}
      {tab === 'mine' && <MineTab onSend={() => setTab('send')} />}
      {tab === 'accepted' && <AcceptedTab onSend={() => setTab('send')} />}
    </MenuScreen>
  );
}

function SendForm(p: {
  game: Game;
  draft: Draft;
  change: (d: Partial<Draft>) => void;
  mine: StoredModel[];
  model: StoredModel | undefined;
}) {
  const { game, draft, change, mine, model } = p;
  const idea = IDEAS[draft.about];
  // A picture of the game (the 3D view, never the interface), taken once when asked for.
  const picture = (on: boolean) => {
    const shot = draft.shot ?? (on ? game.reportShot() : null);
    if (on && !shot) game.toast('This device couldn’t take a picture', 'bad');
    change({ withShot: on, shot });
  };
  const credit = (
    <Field label="Your name, if it’s picked" hint="Leave it empty to stay a mystery.">
      <input
        type="text"
        maxLength={SUBMIT_LIMITS.nameChars}
        value={draft.credit}
        data-testid="submit-credit"
        onKeyDown={(e) => e.stopPropagation()}
        onInput={(e) => change({ credit: e.currentTarget.value })}
      />
    </Field>
  );
  return (
    <div class="sform" data-testid="submit-form">
      <Choices
        label="What to send"
        value={draft.kind}
        testid="submit-kind"
        onChange={(kind) => change({ kind })}
        options={[
          { id: 'idea', label: 'An idea', icon: IconBulb },
          { id: 'building', label: 'A building', icon: IconHouse },
        ]}
      />
      {draft.kind === 'idea' ? (
        <>
          <Section title="What kind of idea?" class="skinds" testid="submit-about">
            <Choices
              label="What kind of idea"
              value={draft.about}
              testid="submit-about"
              onChange={(about) => change({ about })}
              options={IDEA_KINDS.map((k) => ({ id: k, label: IDEAS[k].name, icon: IDEAS[k].icon }))}
            />
          </Section>
          <div class="scols">
            <div class="scol">
              <Field label="A short title">
                <input
                  type="text"
                  maxLength={SUBMIT_LIMITS.titleChars}
                  value={draft.title}
                  placeholder={idea.title}
                  data-testid="submit-title"
                  onKeyDown={(e) => e.stopPropagation()}
                  onInput={(e) => change({ title: e.currentTarget.value })}
                />
              </Field>
              <Field
                label="Tell us about it"
                hint={`${(SUBMIT_LIMITS.textChars - draft.text.length).toLocaleString('en-US')} characters left`}
              >
                <textarea
                  rows={5}
                  maxLength={SUBMIT_LIMITS.textChars}
                  value={draft.text}
                  placeholder={idea.ask}
                  data-testid="submit-text"
                  onKeyDown={(e) => e.stopPropagation()}
                  onInput={(e) => change({ text: e.currentTarget.value })}
                />
              </Field>
            </div>
            <div class="scol">
              <Toggle
                icon={IconCamera}
                label="Add a picture"
                hint="The game as it looks now, without the menus"
                on={draft.withShot}
                set={picture}
                testid="submit-shot"
              />
              {draft.withShot && draft.shot && (
                <img
                  class="sshot"
                  src={draft.shot}
                  data-testid="submit-shot-preview"
                  alt="The picture that would go with it"
                />
              )}
              {credit}
            </div>
          </div>
        </>
      ) : mine.length ? (
        <div class="scols">
          <div class="scol">
            <div class="mfield">
              <span id="submit-model-label">Which of your buildings?</span>
              <div
                class="smodels"
                role="radiogroup"
                aria-labelledby="submit-model-label"
                data-testid="submit-model"
              >
                {mine.map((x) => (
                  <button
                    key={x.hash}
                    role="radio"
                    aria-checked={x.hash === model?.hash}
                    class={x.hash === model?.hash ? 'active' : ''}
                    data-testid={`submit-model-${x.hash}`}
                    onClick={() => change({ model: x.hash })}
                  >
                    {x.name}
                  </button>
                ))}
              </div>
            </div>
            <Field label="A line about it">
              <input
                type="text"
                maxLength={SUBMIT_LIMITS.lineChars}
                value={draft.line}
                placeholder="What it is, and where you’d put it"
                data-testid="submit-line"
                onKeyDown={(e) => e.stopPropagation()}
                onInput={(e) => change({ line: e.currentTarget.value })}
              />
            </Field>
            {credit}
          </div>
          <div class="scol">
            {model && (
              <>
                <Turntable model={model} />
                <p class="schecked">
                  <IconTick />
                  <span>
                    {capital(targetLabel(model.target))}: it passed the game’s check when you added it.
                  </span>
                </p>
              </>
            )}
          </div>
        </div>
      ) : (
        <div class="scall" data-testid="submit-no-buildings">
          <Empty icon={IconHouse} title="No buildings of yours yet">
            Bring in a 3D file of one first: it’s checked there, then it can be sent. (Ones from the builder
            stay with you for now.)
          </Empty>
          <button
            class="mbtn primary"
            data-testid="submit-workshop"
            onClick={() => {
              if (game.mode === 'menu') goTo(`${location.pathname}?workshop=1&tab=file`);
              else {
                game.resume();
                game.openWorkshop();
              }
            }}
          >
            <span>Bring in a 3D file</span>
          </button>
        </div>
      )}
    </div>
  );
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** A building of the player's own turning on its patch of ground. */
function Turntable({ model }: { model: StoredModel }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<ModelPreview | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    try {
      view.current = new ModelPreview(canvas.current!);
      view.current.start();
    } catch {
      setFailed(true);
    }
    return () => {
      view.current?.dispose();
      view.current = null;
    };
  }, []);
  useEffect(() => {
    view.current?.show(assets.civicLook(targetId(model.target), 0, model.hash, model.baked));
  }, [model.hash]);
  return (
    <div class="sturn">
      {failed ? (
        <IconHouse />
      ) : (
        <canvas ref={canvas} role="img" aria-label={`${model.name}, turning round`} />
      )}
    </div>
  );
}

/** Exactly what will be sent, as a postcard: every part of it, and what isn't in it. */
function Preview({ draft, model }: { draft: Draft; model: StoredModel | undefined }) {
  const idea = draft.kind === 'idea';
  const Stamp = idea ? IDEAS[draft.about].icon : IconHouse;
  const shot = idea && draft.withShot ? draft.shot : null;
  return (
    <section class="spreview" data-testid="submit-preview">
      <h3>This is exactly what will be sent</h3>
      <div class="scard">
        <dl>
          <div>
            <dt>What</dt>
            <dd>{idea ? `An idea: ${IDEA_KIND_WORDS[draft.about].toLowerCase()}` : 'A building'}</dd>
          </div>
          {idea ? (
            <>
              <div class="title">
                <dt>Title</dt>
                <dd data-testid="submit-preview-title">{draft.title.trim()}</dd>
              </div>
              <div>
                <dt>About it</dt>
                <dd class="stext">{draft.text.trim()}</dd>
              </div>
            </>
          ) : (
            <>
              <div class="title">
                <dt>Model</dt>
                <dd data-testid="submit-preview-title">{model!.name}</dd>
              </div>
              <div>
                <dt>Its file</dt>
                <dd>
                  {capital(targetLabel(model!.target))}, {model!.size.w} × {model!.size.d} m,{' '}
                  {(model!.bytes.length / 1024).toFixed(0)} kB
                </dd>
              </div>
              <div>
                <dt>A line about it</dt>
                <dd>{draft.line.trim() || '(none)'}</dd>
              </div>
            </>
          )}
          <div>
            <dt>Credit me as</dt>
            <dd data-testid="submit-preview-credit">{draft.credit.trim() || '(no name)'}</dd>
          </div>
        </dl>
        <div class="sright">
          <span class="sstamp" aria-hidden="true">
            <Stamp />
          </span>
          {shot && <img class="sshot" src={shot} alt="The picture of the game that goes with it" />}
          {!idea && model && <Turntable model={model} />}
          {idea && !shot && <small>No picture of the game</small>}
        </div>
      </div>
      <ul class="spromise">
        <li data-testid="submit-who">
          <IconEye />
          <span>
            Only the game's maker will see it. If it's picked for the game, its {idea ? 'title' : 'name'} and
            your credit name show in Accepted ideas for everyone; otherwise nobody else ever sees it.
          </span>
        </li>
        <li>
          <IconShield />
          <span>
            Nothing else goes: no account, no email, nothing about you or your cities. A private code in this
            browser lets you see what happens to it.
          </span>
        </li>
      </ul>
    </section>
  );
}

/** Rows from the server, loaded when the tab opens (and again when asked). */
function useRows<T>(load: () => Promise<T[] | null>): [T[] | null | 'offline', () => void] {
  const [rows, setRows] = useState<T[] | null | 'offline'>(null);
  const [asked, setAsked] = useState(0);
  useEffect(() => {
    let live = true;
    setRows(null);
    void load().then((r) => live && setRows(r ?? 'offline'));
    return () => {
      live = false;
    };
  }, [asked]);
  return [rows, () => setAsked((n) => n + 1)];
}

/** A list from the server: looking, out of reach, empty, or its rows. */
function Rows<T>(p: {
  rows: T[] | null | 'offline';
  again: () => void;
  empty: ComponentChildren;
  children: (rows: T[]) => ComponentChildren;
}) {
  if (p.rows === null)
    return (
      <ul class="slist waiting" role="status" aria-label="Looking…">
        <li />
        <li />
        <li />
      </ul>
    );
  if (p.rows === 'offline')
    return (
      <div class="scall">
        <Empty icon={IconCloud} title="It can’t be reached just now" />
        <button class="mbtn" onClick={p.again}>
          <span>Try again</span>
        </button>
      </div>
    );
  return <>{p.rows.length ? p.children(p.rows) : p.empty}</>;
}

function MineTab(p: { onSend: () => void }) {
  const game = useGameUpdates(1000);
  const [rows, again] = useRows<MineRow>(() => game.submissions.mine());
  return (
    <Rows
      rows={rows}
      again={again}
      empty={
        <div class="scall" data-testid="submit-mine-empty">
          <Empty icon={IconSend} title="Nothing sent yet">
            Send something in and watch here for the answer.
          </Empty>
          <button class="mbtn primary" onClick={p.onSend}>
            <span>Send something</span>
          </button>
        </div>
      }
    >
      {(list) => (
        <ul class="slist" data-testid="submit-mine">
          {list.map((r) => {
            const Status = STATUS_ICON[r.status];
            const Kind = r.kind === 'idea' ? IconBulb : IconHouse;
            return (
              <li key={r.id} class={r.status} data-testid="submit-mine-row" data-status={r.status}>
                <span class="skind" aria-hidden="true">
                  <Kind />
                </span>
                <span class="swhat">
                  <strong>{r.title}</strong>
                  <small>
                    {r.kind === 'idea' ? 'Idea' : 'Building'}, sent {WHEN(r.at)}
                  </small>
                </span>
                <span class="sstatus" data-testid="submit-status">
                  <Status />
                  {STATUS_WORDS[r.status]}
                </span>
                {r.reply && (
                  <p class="sreply" data-testid="submit-reply">
                    <span>The game’s maker says</span>“{r.reply}”
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Rows>
  );
}

function AcceptedTab(p: { onSend: () => void }) {
  const game = useGameUpdates(1000);
  const [rows, again] = useRows<AcceptedRow>(() => game.submissions.accepted());
  return (
    <Rows
      rows={rows}
      again={again}
      empty={
        <div class="scall" data-testid="accepted-empty">
          <Empty icon={IconBulb} title="Nothing yet: be the first!">
            Ideas and buildings picked for the game show here, with the name of who sent them.
          </Empty>
          <button class="mbtn primary" onClick={p.onSend}>
            <span>Send something</span>
          </button>
        </div>
      }
    >
      {(list) => (
        <ul class="slist" data-testid="accepted-list">
          {list.map((r) => {
            const Kind = r.kind === 'idea' ? (IDEAS[r.about as IdeaKind]?.icon ?? IconBulb) : IconHouse;
            return (
              <li key={r.id} class="accepted" data-testid="accepted-row">
                <span class="skind" aria-hidden="true">
                  <Kind />
                </span>
                <span class="swhat">
                  <strong>{r.title}</strong>
                  <small>
                    {r.kind === 'idea' ? (IDEA_KIND_WORDS[r.about as IdeaKind] ?? 'An idea') : 'A building'},{' '}
                    {r.credit ? `from ${r.credit}` : 'from a player'}
                  </small>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Rows>
  );
}
