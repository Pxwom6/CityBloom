/**
 * Quick match (M43) on screen: the Quick match screen from the main menu (host a match, or join one
 * by its code), and in a match city the lobby, the scoreboard along the top with the timer, the
 * countdowns, emotes (and chat, if the host allows it), a peek at a rival's city, and the results.
 */
import { lobbyHint, matchBarNote, rematchButton } from '../client/matchWords';
import { percentPoints } from '../data/percent';
import type { ComponentChildren, JSX } from 'preact';
import { useState } from 'preact/hooks';
import { useGame, useGameUpdates, formatMoney } from './hooks';
import { SendLink } from './SendLink';
import { Avatar } from './Avatar';
import { CodeField, useYou } from './Friends';
import { Choices, MenuScreen, More, PickCard, Section, Toggle } from './menus/kit';
import { useCardPictures, type CardKey } from './menus/cardPictures';
import { IconComputer, IconFriends, IconLink, IconSmile, IconStopwatch } from './menus/playIcons';
import { IconChat, IconHouse, IconMoney, IconTerrain, IconTrophy } from './icons';
import { chartWords, firstPlace, headline, howItEnded, places, scoreParts, sharesPlace } from './matchView';
import { relayUrl } from '../net/multiplayer';
import { MAX_CHAT, PLAYER_COLORS, formatInvite, inviteProblem, parseInvite } from '../../relay/protocol';
import {
  MATCH,
  MATCH_MODES,
  MATCH_MODE_INFO,
  MATCH_PRESETS,
  matchMoney,
  matchScoreShort,
  matchScoreText,
  type MatchMode,
  type MatchSettings,
} from '../data/match';
import { MAP_PRESETS } from '../data/world';
import { newMatchQuery } from '../client/matchBoot';
import { EMOTES, clockText, countdownShown } from '../client/matchClient';
import { IS_TEST_BUILD } from '../config';
import { formatInt } from '../sim/dmath';
import type { MatchResult, MatchResultRow } from '../../relay/match';
import { goTo } from '../client/goTo';

type Icon = (p: JSX.SVGAttributes<SVGSVGElement>) => JSX.Element;

const presetName = (id: string) => MAP_PRESETS.find((p) => p.id === id)?.name ?? id;
const colorOf = (i: number) => PLAYER_COLORS[i] ?? PLAYER_COLORS[0];
const MINUTES = IS_TEST_BUILD ? [MATCH.testMinutes, ...MATCH.minutes] : [...MATCH.minutes];
const minuteOptions = MINUTES.map((m) => ({ id: m as number, label: `${m} min` }));

const MODE_ICON: Record<MatchMode, Icon> = {
  race: IconStopwatch,
  rich: IconMoney,
  happy: IconSmile,
  mixed: IconTrophy,
};

/** "Race to 10,000 · 20 min · River Valley" */
export function matchTitle(s: MatchSettings): string {
  const mode = s.mode === 'race' ? `Race to ${formatInt(s.target)}` : MATCH_MODE_INFO[s.mode].name;
  return `${mode} · ${s.minutes} min · ${presetName(s.preset)}`;
}

/** The match's invite as a link a friend can open. */
export function matchLink(invite: string): string {
  return `${location.origin}${location.pathname}?match=${invite}`;
}

// ---- The Quick match screen ----------------------------------------------------------------------

/** What wins, in a few words for its card. */
const modeLine = (m: MatchMode, target: number): string =>
  ({
    race: `First to ${formatInt(target)} residents`,
    rich: 'The richest city',
    happy: 'The happiest city',
    mixed: 'People, smiles and money',
  })[m];

/** The whole rule, for the mode picked. */
const modeRule = (m: MatchMode, target: number): string =>
  m === 'race'
    ? `First to ${formatInt(target)} residents wins (or the biggest when time is up).`
    : m === 'happy'
      ? MATCH_MODE_INFO.happy.blurb.replace(
          'the minimum population',
          `${formatInt(MATCH.happyMinPop)} residents`,
        )
      : MATCH_MODE_INFO[m].blurb;

const PICTURES: readonly CardKey[] = [
  ...MATCH_MODES.map((m) => `toy:${m}` as const),
  ...MATCH_PRESETS.map((p) => `card:${p}` as const),
];

export function QuickMatchScreen() {
  const game = useGame();
  const you = useYou();
  const picture = useCardPictures(PICTURES);
  const [mode, setMode] = useState<MatchMode>('race');
  const [minutes, setMinutes] = useState<number>(20);
  const [target, setTarget] = useState<number>(MATCH.raceTarget);
  const [preset, setPreset] = useState<MatchSettings['preset']>('river');
  const [chat, setChat] = useState(false);
  const [code, setCode] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const online = !!relayUrl();
  const settings = { mode, minutes, target, preset, chat };
  const host = (kind: 'online' | 'p2p') => {
    you.keep();
    goTo(`${location.pathname}?${newMatchQuery(kind, settings)}`);
  };
  const join = () => {
    if (!you.ready || !code.trim()) return;
    const inv = parseInvite(code);
    const why = inviteProblem(inv);
    if (why) return setProblem(why.replace('a room', 'a match'));
    you.keep();
    goTo(`${location.pathname}?match=${formatInvite(inv!)}`);
  };
  return (
    <MenuScreen
      icon={IconStopwatch}
      tint="violet"
      title="Quick match"
      note="2 to 4 cities, one clock"
      testid="match-screen"
      size="l"
      class="match-screen"
      back={() => game.closeScreen()}
      aside={you.chip}
      foot={
        <>
          <span class="grow">
            {!you.ready
              ? 'Type your name first, at the top.'
              : online
                ? matchTitle({ ...settings, seed: '', minPop: MATCH.happyMinPop })
                : 'Online matches aren’t set up yet: host on this computer.'}
          </span>
          <button
            class="mbtn primary"
            data-testid="match-host-online"
            disabled={!online || !you.ready}
            title="An online match: friends join it by its code"
            onClick={() => host('online')}
          >
            <span>Host online</span>
          </button>
        </>
      }
    >
      {you.fields}
      <div class="match-join">
        <CodeField
          label="Got a code from a friend?"
          value={code}
          testid="match-code"
          placeholder="7KQ2MX"
          problem={problem}
          onInput={(v) => {
            setCode(v);
            setProblem(null);
          }}
          onEnter={join}
        >
          <button
            class="mbtn"
            data-testid="match-join"
            title="Or open the invite link a friend sent you"
            disabled={!you.ready || !code.trim()}
            onClick={join}
          >
            <span>Join</span>
          </button>
        </CodeField>
      </div>
      <Section title="What wins?" class="match-modes">
        <div class="mpicks" role="group" aria-label="What wins">
          {MATCH_MODES.map((m) => (
            <PickCard
              key={m}
              on={mode === m}
              title={MATCH_MODE_INFO[m].name}
              note={modeLine(m, target)}
              icon={MODE_ICON[m]}
              picture={picture(`toy:${m}`)}
              testid={`match-mode-${m}`}
              onPick={() => setMode(m)}
            />
          ))}
        </div>
        <p class="match-rule" data-testid="match-mode-blurb">
          {modeRule(mode, target)}
        </p>
      </Section>
      <div class="match-set">
        {mode === 'race' && (
          <Section title="First to">
            <Choices
              label="Residents to reach"
              value={target}
              testid="match-target"
              onChange={setTarget}
              options={MATCH.raceTargets.map((t) => ({ id: t as number, label: formatInt(t) }))}
            />
          </Section>
        )}
        <Section title="How long?">
          <Choices
            label="How long"
            value={minutes}
            testid="match-minutes"
            onChange={setMinutes}
            options={minuteOptions}
          />
        </Section>
        <Section title="Which land?" class="match-lands">
          <div class="mpicks" role="group" aria-label="Maps">
            {MATCH_PRESETS.map((p) => (
              <PickCard
                key={p}
                on={preset === p}
                title={presetName(p)}
                icon={IconTerrain}
                picture={picture(`card:${p}`)}
                testid={`match-preset-${p}`}
                onPick={() => setPreset(p)}
              />
            ))}
          </div>
        </Section>
        <Toggle
          icon={IconChat}
          label="Chat"
          hint="Off, players send only quick reactions"
          on={chat}
          set={setChat}
          testid="match-chat"
        />
        <More label="Another way to host" testid="match-more" open={!online}>
          <div class="friends-other">
            <button
              class="mbtn"
              data-testid="match-host-p2p"
              disabled={!you.ready}
              title="Your browser runs the match: friends connect straight to it, so they can see your internet (IP) address. If you leave, the match ends."
              onClick={() => host('p2p')}
            >
              <IconComputer />
              <span>Host on this computer</span>
            </button>
            <p>
              The match runs in this browser: friends connect straight to it, so they can see your internet
              (IP) address, and it ends if you leave.
            </p>
          </div>
        </More>
      </div>
    </MenuScreen>
  );
}

// ---- In a match city --------------------------------------------------------------------------

/** Everything a match city shows on top of the game. */
export function MatchHud() {
  const game = useGameUpdates(250);
  const m = game.match;
  if (!m.active || game.inMenu()) return null;
  const phase = m.phase;
  return (
    <>
      {(!phase || phase === 'lobby') && !m.kept && <MatchLobby />}
      {phase && phase !== 'lobby' && !m.kept && <MatchBar />}
      <MatchCountdown />
      {m.resultsOpen && <MatchResults />}
    </>
  );
}

/** A card over the match's city: the menus' lid (without a way back: its buttons are at its foot). */
function MatchCard(p: {
  icon: Icon;
  title: ComponentChildren;
  note?: ComponentChildren;
  testid?: string;
  class: string;
  foot: ComponentChildren;
  children: ComponentChildren;
}) {
  const Badge = p.icon;
  return (
    <div class={`mscreen match-card ${p.class}`} data-tint="violet" data-testid={p.testid}>
      <header class="mscreen-head">
        <span class="mscreen-badge" aria-hidden="true">
          <Badge />
        </span>
        <div class="mscreen-title">
          {p.title}
          {p.note && <p>{p.note}</p>}
        </div>
      </header>
      <div class="mscreen-body">{p.children}</div>
      <footer class="mscreen-foot">{p.foot}</footer>
    </div>
  );
}

function MatchLobby() {
  const game = useGame();
  const m = game.match;
  const s = m.settings;
  const region = m.region;
  const invite = m.invite;
  const [copied, setCopied] = useState(false);
  const [why, setWhy] = useState<string | null>(null);
  const players = m.info?.players ?? [];
  const here = region?.cities ?? [];
  const isHost = m.isHost;
  const auto = !!m.info?.auto;
  const hostName = here.find((c) => c.slot === region?.host)?.name ?? 'the host';
  const readyCount = here.filter((c) => c.online && players.find((p) => p.slot === c.slot)?.ready).length;
  const change = (patch: Partial<MatchSettings>) => s && m.setSettings({ ...s, ...patch });
  const hint = lobbyHint({ auto, isHost, hostName, me: m.slot, cities: m.cities });
  return (
    <MatchCard
      icon={IconStopwatch}
      title={<h2>Quick match</h2>}
      note={s && matchTitle(s)}
      testid="match-lobby"
      class="match-lobby"
      foot={
        <>
          <button class="mbtn quiet" data-testid="match-leave" onClick={() => game.leaveMatch()}>
            Leave
          </button>
          {/* (Why it can't start, or didn't, beside the button and never below the fold.) */}
          <span class={`grow match-hint ${why ? 'friends-problem' : ''}`} role={why ? 'alert' : undefined}>
            {why ?? (region && hint)}
          </span>
          {isHost && !auto && (
            <button
              class="mbtn primary"
              data-testid="match-start"
              disabled={readyCount < MATCH.minPlayers}
              onClick={() => {
                setWhy(m.start() ? null : 'Not connected just now: try again in a moment.');
                // (It's back by itself within seconds, so this doesn't stand there after it is.)
                setTimeout(() => setWhy(null), 5000);
              }}
            >
              Start the match
            </button>
          )}
        </>
      }
    >
      {!region ? (
        <p class="match-opening">{invite ? 'Joining the match…' : 'Opening the match…'}</p>
      ) : (
        <>
          {invite && (
            <div class={`match-ticket ${invite.length > 8 ? 'long' : ''}`}>
              <span>
                <small>Match code</small>
                <b data-testid="match-invite">{invite}</b>
              </span>
              <button
                class="mbtn"
                data-testid="match-copy"
                onClick={() => {
                  void navigator.clipboard?.writeText(matchLink(invite)).then(
                    () => setCopied(true),
                    () => setCopied(false),
                  );
                }}
              >
                <IconLink />
                <span>{copied ? 'Link copied' : 'Copy invite link'}</span>
              </button>
              <SendLink
                link={matchLink(invite)}
                text="Play me at Citybloom"
                testid="match-send"
                class="mbtn"
              />
            </div>
          )}
          <ul class="match-seats">
            {here.map((c) => {
              const ready = players.find((x) => x.slot === c.slot)?.ready;
              return (
                <li key={c.slot} data-testid={`match-player-${c.slot}`} class={c.online ? '' : 'away'}>
                  <Avatar name={c.name || c.mayor} color={c.color} />
                  <span class="who">
                    <strong>{c.name || 'A city'}</strong>
                    <small>
                      {c.mayor}
                      {c.slot === region.host ? ' · host' : ''}
                      {c.slot === m.slot ? ' · you' : ''}
                    </small>
                  </span>
                  <span class={`match-ready ${c.online && ready ? 'yes' : ''}`}>
                    {!c.online ? 'away' : ready ? 'ready' : 'founding…'}
                  </span>
                </li>
              );
            })}
            {!auto &&
              Array.from({ length: Math.max(0, MATCH.maxPlayers - here.length) }, (_, k) => {
                const left = MATCH.maxPlayers - here.length - k;
                return (
                  <li key={`free${k}`} class="free">
                    <span class="avatar" aria-hidden="true">
                      <IconFriends />
                    </span>
                    <span class="who">
                      {here.length + k < MATCH.minPlayers ? (
                        <small>Waiting for a friend</small>
                      ) : left === 1 ? (
                        <small>Room for one more</small>
                      ) : (
                        <>
                          {/* (An upright phone shows one empty seat for them all.) */}
                          <small class="each">Room for one more</small>
                          <small class="all">Room for {left} more</small>
                        </>
                      )}
                    </span>
                  </li>
                );
              })}
          </ul>
          {isHost && s && (
            <div class="match-change">
              <Choices
                label="What wins"
                value={s.mode}
                testid="lobby-mode"
                onChange={(mode) => change({ mode })}
                options={MATCH_MODES.map((x) => ({
                  id: x,
                  label: MATCH_MODE_INFO[x].name,
                  icon: MODE_ICON[x],
                }))}
              />
              <Choices
                label="How long"
                value={s.minutes}
                testid="lobby-minutes"
                onChange={(minutes) => change({ minutes })}
                options={minuteOptions}
              />
            </div>
          )}
        </>
      )}
    </MatchCard>
  );
}

/** The scoreboard along the top: the timer, each city's score, the reactions. */
function MatchBar() {
  const game = useGame();
  const m = game.match;
  const s = m.settings!;
  const [peek, setPeek] = useState<number | null>(null);
  const [picker, setPicker] = useState(false);
  const [line, setLine] = useState('');
  const now = performance.now();
  const rows = m.standings();
  const recent = m.said.filter((x) => now - x.at < 5000);
  const left = m.timeLeft(now);
  const phase = m.phase;
  const over = phase === 'final' || phase === 'over';
  // The last minute: the timer turns to a warning, and counts down big from ten (MatchCountdown).
  const last = !over && now >= m.startAt && left > 0 && left <= 60_000;
  return (
    <div class="match-bar panel" data-testid="match-bar">
      <div
        class={`match-clock ${last ? 'last' : ''}`}
        data-testid="match-timer"
        title={last ? 'The last minute of the match' : 'Time left in the match'}
        aria-live={last ? 'polite' : undefined}
      >
        {over ? 'Time!' : clockText(now < m.startAt ? m.endsAt - m.startAt : left)}
        {last && <small data-testid="match-last-minute">last minute</small>}
      </div>
      {matchBarNote(m.connected) && (
        <span class="match-sitout muted" data-testid="match-reconnecting" role="status">
          {matchBarNote(m.connected)}
        </span>
      )}
      {m.sittingOut && (
        <span class="match-sitout muted" data-testid="match-sitting-out">
          This round started without you
        </span>
      )}
      <ol class="match-chips">
        {rows.map((r, k) => {
          const said = recent.filter((x) => x.from === r.slot).at(-1);
          return (
            <li key={r.slot}>
              <button
                class={`match-chip ${r.me ? 'me' : ''} ${r.out ? 'out' : ''}`}
                data-testid={`match-chip-${r.slot}`}
                title={`${r.fig ? matchScoreText(s.mode, r.fig, s) : 'No score yet'}${r.me ? ' (your city)' : ` · peek at ${r.name}`}`}
                onClick={() => setPeek(peek === r.slot ? null : r.slot)}
              >
                <span class="match-rank">{r.out ? '–' : k + 1}</span>
                <Avatar name={r.name} color={r.color} />
                <span class="match-name">{r.name}</span>
                <b class="match-score">{r.out ? 'out' : r.fig ? matchScoreShort(s.mode, r.fig, s) : '…'}</b>
                {said && (
                  <span class="match-said" data-testid={`match-said-${r.slot}`}>
                    {said.e !== undefined ? EMOTES[said.e] : said.text}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
      <div class="match-react">
        <button
          class="btn small"
          data-testid="match-emote-btn"
          aria-expanded={picker}
          title="A quick reaction everyone sees"
          onClick={() => setPicker(!picker)}
        >
          {EMOTES[0]}
        </button>
        {picker && (
          <div class="match-emotes" role="menu">
            {EMOTES.map((e, i) => (
              <button
                key={e}
                class="btn small"
                role="menuitem"
                data-testid={`match-emote-${i}`}
                onClick={() => {
                  m.emote(i);
                  setPicker(false);
                }}
              >
                {e}
              </button>
            ))}
            {s.chat && (
              <form
                class="match-chat"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (line.trim() && m.chat(line.trim())) setLine('');
                }}
              >
                <input
                  type="text"
                  maxLength={MAX_CHAT}
                  value={line}
                  placeholder="Say something"
                  data-testid="match-chat-input"
                  onInput={(e) => setLine((e.target as HTMLInputElement).value)}
                />
              </form>
            )}
          </div>
        )}
      </div>
      {peek !== null && <MatchPeek slot={peek} onClose={() => setPeek(null)} />}
    </div>
  );
}

/** A peek at a city of the match: its picture (every minute or so) and its figures. */
function MatchPeek(props: { slot: number; onClose: () => void }) {
  const game = useGame();
  const m = game.match;
  const c = m.region?.cities.find((x) => x.slot === props.slot);
  const r = m.rows.get(props.slot);
  if (!c) return null;
  const visit = c.visitable && m.invite && c.slot !== m.slot;
  return (
    <div class="match-peek panel" data-testid="match-peek">
      <header>
        <b>{c.name}</b>
        <span class="muted">{c.mayor}</span>
      </header>
      {c.thumb ? (
        <img class="region-thumb" src={c.thumb} alt={`${c.name} from above`} />
      ) : (
        <p class="muted">No picture yet: one comes about every minute.</p>
      )}
      {r && (
        <dl class="match-figures">
          <dt>Residents</dt>
          <dd>{formatInt(r.population)}</dd>
          <dt>Money</dt>
          <dd>{formatMoney(matchMoney(r))}</dd>
          <dt>Approval</dt>
          <dd>{percentPoints(r.approval)}</dd>
        </dl>
      )}
      <div class="modal-actions">
        {visit && (
          <button
            class="btn small"
            data-testid="match-visit"
            title="Opens in a new tab: your city keeps running here"
            onClick={() => window.open(`${location.pathname}?visit=${m.invite}&city=${c.slot}`, '_blank')}
          >
            Look round
          </button>
        )}
        <button class="btn small" onClick={props.onClose}>
          Close
        </button>
      </div>
    </div>
  );
}

/** The big numbers: the start's countdown, and the last ten seconds (the timer warns for the whole last minute). */
function MatchCountdown() {
  const game = useGame();
  const c = countdownShown(game.match);
  // (What is read out has to be there before its words are, so the live part stands through the match.)
  return (
    <div class="match-count" aria-live="assertive">
      {c && (c.kind === 'start' || c.s <= 10) && (
        <div class={`match-countdown ${c.kind}`}>
          {/* (The number is new each second, so its little jump plays again.) */}
          <b key={c.s} data-testid="match-countdown">
            {c.s}
          </b>
          {c.kind === 'start' && <span>Get ready!</span>}
        </div>
      )}
    </div>
  );
}

/** Scraps of coloured paper falling past the winner's lid, beside the words; a few stay. (`--at`: where in
 * the strip the styles keep for them.) */
function Confetti() {
  return (
    <span class="match-confetti" aria-hidden="true">
      {Array.from({ length: 30 }, (_, i) => {
        const stays = i % 3 === 0;
        return (
          <i
            key={i}
            class={stays ? 'stays' : ''}
            style={{
              '--at': stays ? (((i / 3) * 13) % 37) / 37 : ((i * 37 + 9) % 100) / 100,
              background: PLAYER_COLORS[(i * 3) % 7],
              '--top': `${stays ? 12 + (((i / 3) * 19) % 62) : (i * 29) % 86}%`,
              '--turn': `${(i * 67) % 180}deg`,
              '--wait': `${(i % 9) * 70}ms`,
            }}
          />
        );
      })}
    </span>
  );
}

/** A city's score, its figure large ("12,450" residents). */
function RowScore({ text }: { text: string }) {
  const [figure, unit] = scoreParts(text);
  return (
    <strong class="match-row-score">
      {figure}
      {unit && <small> {unit}</small>}
    </strong>
  );
}

/** A city's other figures, the score's own left out. */
function RowFigures({ row, s }: { row: MatchResultRow; s: MatchSettings }) {
  const scoredOnResidents = s.mode === 'race' || (s.mode === 'happy' && row.population < s.minPop);
  return (
    <span class="match-row-more">
      {!scoredOnResidents && (
        <span title="Residents">
          <IconHouse />
          <span class="sr-only">Residents: </span>
          {formatInt(row.population)}
        </span>
      )}
      {s.mode !== 'rich' && (
        <span title="Money, with what its buildings are worth">
          <IconMoney />
          <span class="sr-only">Money: </span>
          {formatMoney(matchMoney(row))}
        </span>
      )}
      {(s.mode !== 'happy' || scoredOnResidents) && (
        <span title="Approval">
          <IconSmile />
          <span class="sr-only">Approval: </span>
          {percentPoints(row.approval)}
        </span>
      )}
    </span>
  );
}

/** The results: who won (or a draw), each city's place and numbers, and a small chart over the match. */
function MatchResults() {
  const game = useGameUpdates(500);
  const m = game.match;
  const r = m.info?.result;
  const [mode, setMode] = useState<MatchMode | null>(null);
  const [keeping, setKeeping] = useState<boolean | 'failed'>(false);
  const s = r?.settings ?? m.settings;
  const place = r ? places(r) : [];
  const cheer = !!r && firstPlace(r).some((x) => x.slot === m.slot);
  const canRematch = !!r && !m.cut && m.isHost;
  return (
    <div class="modal-backdrop match-over" data-testid="match-results">
      <MatchCard
        icon={IconTrophy}
        class={`match-results ${cheer ? 'won' : ''}`}
        title={
          <>
            <small class="match-kicker">{s ? matchTitle(s) : 'Quick match'}</small>
            <h2 data-testid="match-winner">{r ? headline(r, m.slot) : 'The match ended early'}</h2>
            {cheer && <Confetti />}
          </>
        }
        note={m.cut ?? (r ? howItEnded(r) : 'Time’s up.')}
        foot={
          <>
            {m.kept && (
              <button
                class="mbtn primary"
                data-testid="match-play-on"
                title="Leave the match and carry on with this city at your own speed"
                onClick={() => game.playOnAfterMatch()}
              >
                Play on
              </button>
            )}
            {m.canKeep && (
              <button
                class={`mbtn ${canRematch ? '' : 'primary'}`}
                data-testid="match-keep"
                disabled={keeping === true}
                onClick={() => {
                  setKeeping(true);
                  void game
                    .keepMatchCity()
                    .catch(() => null)
                    .then((label) => setKeeping(label ? false : 'failed'));
                }}
              >
                Keep this city
              </button>
            )}
            <button class="mbtn quiet" data-testid="match-menu" onClick={() => game.leaveMatch()}>
              Back to menu
            </button>
            {canRematch && s && (
              <span class="match-again">
                <select
                  data-testid="match-rematch-mode"
                  aria-label="Mode for the rematch"
                  value={mode ?? s.mode}
                  onChange={(e) => setMode((e.target as HTMLSelectElement).value as MatchMode)}
                >
                  {MATCH_MODES.map((x) => (
                    <option key={x} value={x}>
                      {MATCH_MODE_INFO[x].name}
                    </option>
                  ))}
                </select>
                <button
                  class={`mbtn ${m.kept ? '' : 'primary'}`}
                  data-testid="match-rematch"
                  title={rematchButton(m.slot, m.cities).title}
                  onClick={() => m.requestRematch(mode && mode !== s.mode ? { ...s, mode } : undefined)}
                >
                  {rematchButton(m.slot, m.cities).text}
                </button>
              </span>
            )}
            {r && !m.cut && !m.isHost && (
              <span class="grow" data-testid="match-wait-rematch">
                The host can start a rematch.
              </span>
            )}
          </>
        }
      >
        {m.kept && keeping !== 'failed' && (
          <p class="match-kept" data-testid="match-kept">
            Kept as “{m.kept}”: open it from Load city any time.
          </p>
        )}
        {keeping === 'failed' && (
          <p class="friends-problem" role="alert">
            {m.kept
              ? 'This browser couldn’t save the city. Play on, then save it from the menu.'
              : 'The city couldn’t be kept: try again.'}
          </p>
        )}
        {r && s ? (
          <>
            <ol class="match-rows">
              {r.rows.map((row, k) => (
                <li
                  key={row.slot}
                  data-testid={`match-row-${row.slot}`}
                  data-place={place[k] ?? undefined}
                  class={`${row.slot === m.slot ? 'me' : ''} ${row.out ? 'out' : ''}`}
                >
                  <b class="match-place">
                    {place[k] ?? '–'}
                    {sharesPlace(place, k) && <span class="sr-only"> (shared)</span>}
                  </b>
                  <Avatar name={row.name} color={row.color} />
                  <span class="match-row-name">
                    <strong>{row.name}</strong>
                    <small>
                      {row.mayor}
                      {row.slot === m.slot ? ' · you' : ''}
                      {row.out ? ' · left the match' : ''}
                    </small>
                  </span>
                  <RowScore text={matchScoreText(r.settings.mode, row, r.settings)} />
                  <RowFigures row={row} s={r.settings} />
                </li>
              ))}
            </ol>
            <MatchChart r={r} />
            <details class="match-hashes">
              <summary>Check</summary>
              <p>Every player’s results list the same number for each city.</p>
              <ul data-testid="match-hashes">
                {r.rows.map((row) => (
                  <li key={row.slot}>
                    {row.name}: <code>{row.hash ?? 'no last report'}</code>
                  </li>
                ))}
              </ul>
            </details>
          </>
        ) : (
          <MatchStandingsSoFar />
        )}
      </MatchCard>
    </div>
  );
}

/** When the match ended without a result (its host left): the scores as they stood. */
function MatchStandingsSoFar() {
  const game = useGame();
  const m = game.match;
  const s = m.settings;
  if (!s) return null;
  return (
    <ol class="match-rows">
      {m.standings().map((r, k) => (
        <li key={r.slot} class={r.me ? 'me' : ''}>
          <b class="match-place">{r.out ? '–' : k + 1}</b>
          <Avatar name={r.name} color={r.color} />
          <span class="match-row-name">
            <strong>{r.name}</strong>
            {r.me && <small>you</small>}
          </span>
          <RowScore text={r.fig ? matchScoreText(s.mode, r.fig, s) : 'no score yet'} />
        </li>
      ))}
    </ol>
  );
}

/** The chart: each city's value over the match (the mode's measure), its highest and lowest at the side. */
function MatchChart(props: { r: MatchResult }) {
  const { r } = props;
  const W = 300;
  const H = 96;
  const first = firstPlace(r);
  const words = chartWords(r, formatMoney);
  const series = r.rows.map((row) => ({ row, v: r.samples[row.slot] ?? [] }));
  const n = Math.max(2, ...series.map((x) => x.v.length));
  // Scaled to the values (money barely moves against a city's whole worth), a little room each side.
  const all = series.flatMap((x) => x.v);
  const min = all.length ? Math.min(...all) : 0;
  const max = all.length ? Math.max(...all) : 1;
  const flat = max === min;
  const y = (v: number) => (flat ? H / 2 : H - 4 - ((v - min) / (max - min)) * (H - 8));
  // Lines that end together lie over each other: the ones drawn last are first place, a little thicker.
  const drawn = [...series].reverse();
  return (
    <figure class="match-chart" data-testid="match-chart">
      <figcaption>{words.title}</figcaption>
      <div class="match-chart-area">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={`${words.title}, a line for each city${words.high ? `; the highest ${words.high}` : ''}${words.low ? `, the lowest ${words.low}` : ''}`}
        >
          <line x1="0" y1={H - 1} x2={W} y2={H - 1} class="match-axis" />
          {drawn.map(({ row, v }) => (
            <polyline
              key={row.slot}
              fill="none"
              stroke={colorOf(row.color)}
              stroke-width={first.includes(row) ? 3.5 : 2.25}
              stroke-linejoin="round"
              stroke-linecap="round"
              vector-effect="non-scaling-stroke"
              points={v.map((val, k) => `${((k / (n - 1)) * W).toFixed(1)},${y(val).toFixed(1)}`).join(' ')}
            />
          ))}
        </svg>
        <span class="match-chart-y" aria-hidden="true">
          <span>{words.high}</span>
          <span>{words.low}</span>
        </span>
      </div>
      <div class="match-chart-x" aria-hidden="true">
        <span>Start</span>
        <span>{words.end}</span>
      </div>
    </figure>
  );
}
