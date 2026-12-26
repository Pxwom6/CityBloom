/**
 * Playing with friends (M30): the lobby from the main menu (one city together, a region of cities side
 * by side, or joining with a code), the room button in the top bar and the room panel (code and invite
 * link, who's here, the host's controls, leaving).
 */
import type { ComponentChildren, JSX } from 'preact';
import { useRef, useState } from 'preact/hooks';
import { useGame, useGameUpdates } from './hooks';
import { loadProfile, saveProfile, storedProfile, type Profile } from '../client/profile';
import { prefersReducedMotion } from '../client/settings';
import { touchScreen } from '../client/touchWords';
import { walkSwitch } from '../client/wayDown';
import { inviteLink, relayUrl } from '../net/multiplayer';
import type { LineState } from '../net/session';
import {
  INVITE_INPUT_MAX,
  MAX_CHAT,
  MAX_NAME,
  PLAYER_COLORS,
  cleanName,
  formatInvite,
  inviteProblem,
  parseInvite,
  type PlayerInfo,
} from '../../relay/protocol';
import type { Game } from '../game';
import { MATCH } from '../data/match';
import { PERMISSIONS, permsOf, type Permission } from '../sim/rules';
import { Avatar, ColorPicker } from './Avatar';
import { SpendLimit } from './SpendLimit';
import { Choices, MenuScreen, More, PickCard, Section } from './menus/kit';
import { useCardPictures } from './menus/cardPictures';
import {
  IconBolt,
  IconCity,
  IconCloud,
  IconCompass,
  IconCrane,
  IconLock,
  IconRegion,
  IconSwords,
} from './icons';
import { IconComputer, IconFriends, IconPencil, IconTicket } from './menus/playIcons';
import { goTo } from '../client/goTo';
import { IconTop } from './look/icons';
import { SendLink } from './SendLink';
import { openWardrobe } from './look/open';

type Icon = (p: JSX.SVGAttributes<SVGSVGElement>) => JSX.Element;

// ---- The player's name and colour -----------------------------------------------------------------

/**
 * Who the player is to the others: a chip for the lid ("Ada", their colour, a pencil), and the fields it
 * opens. Open by itself the first time; after that this browser remembers them.
 */
export function useYou() {
  const game = useGame();
  const [profile, setProfile] = useState(loadProfile);
  const [open, setOpen] = useState(() => !storedProfile());
  const name = cleanName(profile.name);
  const change = (p: Profile) => {
    setProfile(p);
    const n = cleanName(p.name);
    if (n) saveProfile({ ...p, name: n });
  };
  return {
    ready: !!name,
    /** Kept before the page goes to a room, so the name it suggested is the one the others see. */
    keep: () => name && saveProfile({ ...profile, name }),
    chip: (
      <button
        class={`you-chip ${open ? 'open' : ''}`}
        aria-expanded={open}
        aria-label={`You are ${name ?? 'nobody yet'}: change your name and colour`}
        title="Your name and colour"
        data-testid="friends-you"
        // (With no name typed the fields stay: closed, they shut on the first letter of the next one.)
        onClick={() => setOpen(!open || !name)}
      >
        <Avatar name={profile.name} color={profile.color} />
        <span>{name ?? 'You'}</span>
        <IconPencil />
      </button>
    ),
    fields: (open || !name) && (
      <div class="you-fields" data-testid="friends-profile">
        <label class="mfield">
          <span>Your name</span>
          <input
            type="text"
            maxLength={MAX_NAME}
            value={profile.name}
            data-testid="friends-name"
            title="Shown to the others in the room, nothing else about you is"
            // (The suggested name goes as they type their own.)
            onClick={(e) => storedProfile() ?? e.currentTarget.setSelectionRange(0, profile.name.length)}
            onInput={(e) => change({ ...profile, name: (e.target as HTMLInputElement).value })}
          />
        </label>
        <div class="mfield">
          <span>Your colour</span>
          <ColorPicker
            color={profile.color}
            testid="friends-color"
            onPick={(color) => change({ ...profile, color })}
          />
        </div>
        <button class="mbtn you-look" data-testid="friends-look" onClick={() => void openWardrobe(game)}>
          <IconTop />
          Choose your look
        </button>
        <small>
          {name
            ? 'This is all the others see of you.'
            : 'Type a name first. Your name, colour and look are all the others see.'}
        </small>
      </div>
    ),
  };
}

/** A code to type in, large, with why it won't do under it. */
export function CodeField(props: {
  label: string;
  value: string;
  testid: string;
  placeholder: string;
  problem: string | null;
  onInput: (v: string) => void;
  onEnter: () => void;
  children?: ComponentChildren;
}) {
  return (
    <div class="codefield">
      <label class="mfield">
        <span>{props.label}</span>
        <span class="mfield-box">
          <input
            type="text"
            inputMode="text"
            autoCapitalize="characters"
            autoComplete="off"
            spellcheck={false}
            maxLength={INVITE_INPUT_MAX}
            placeholder={props.placeholder}
            value={props.value}
            data-testid={props.testid}
            aria-invalid={!!props.problem}
            onInput={(e) => props.onInput((e.target as HTMLInputElement).value.toUpperCase())}
            onKeyDown={(e) => e.key === 'Enter' && props.onEnter()}
          />
          {props.children}
        </span>
      </label>
      {props.problem && (
        <p class="friends-problem" role="alert">
          {props.problem}
        </p>
      )}
    </div>
  );
}

// ---- Play with friends ----------------------------------------------------------------------------

type Way = 'together' | 'region' | 'join';
const WAYS: { id: Way; title: string; note: string; icon: Icon }[] = [
  {
    id: 'together',
    title: 'Play one city together',
    note: 'Up to 8 of you, all building at once',
    icon: IconCity,
  },
  {
    id: 'region',
    title: 'Each our own city, side by side',
    note: 'Up to 4 neighbours, friendly or not',
    icon: IconRegion,
  },
  { id: 'join', title: 'Join a friend', note: 'They’ve sent you a code', icon: IconTicket },
];
const PICTURES = ['toy:together', 'toy:region', 'toy:join'] as const;

/** What was last picked, kept while the page is open: backing out of the new-city screen comes back to it. */
const last: { way: Way; fresh: boolean } = { way: 'together', fresh: false };

/** Where a hosted city comes from: a new one, or the latest save. */
function hostCity(game: Game, kind: 'online' | 'p2p', latest: string | null) {
  if (latest) goTo(`${location.pathname}?load=${encodeURIComponent(latest)}&host=${kind}`);
  else {
    // Shared or brought to a region, never both (F4).
    game.forgetFriendsChoice();
    game.hostKind = kind;
    game.openScreen('newGame');
  }
}

/** A city brought to a region (M32): `q` is `newregion=…` or `region=CODE`. */
function bringCity(game: Game, q: string, latest: string | null) {
  if (latest) goTo(`${location.pathname}?load=${encodeURIComponent(latest)}&${q}`);
  else {
    game.forgetFriendsChoice();
    game.regionParam = q;
    game.openScreen('newGame');
  }
}

function Facts(props: { list: readonly (readonly [Icon, string])[] }) {
  return (
    <ul class="friends-facts">
      {props.list.map(([Pic, text]) => (
        <li key={text}>
          <Pic />
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );
}

export function FriendsScreen(props: { latestSlot: string | null; latestName: string | null }) {
  const game = useGame();
  const you = useYou();
  const picture = useCardPictures(PICTURES);
  // A region's invite (its link, or its code from the main menu) opens on joining it, this once.
  const [invited] = useState(() => {
    const code = game.pendingRegion;
    game.pendingRegion = null;
    return code;
  });
  const [way, setWay] = useState<Way>(invited ? 'join' : last.way);
  const [joining, setJoining] = useState<'room' | 'region'>(invited ? 'region' : 'room');
  const [fresh, setFresh] = useState(last.fresh);
  const [code, setCode] = useState(invited ?? '');
  const panel = useRef<HTMLDivElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const online = !!relayUrl();
  const latest = fresh ? null : props.latestSlot;
  const city = (latest && props.latestName) || 'a new city';
  // (On the button a long name gives way: the city picked is in sight above it.)
  const it = city.length > 20 ? 'this city' : city;
  const pick = (w: Way) => {
    setWay((last.way = w));
    setProblem(null);
    // What it needs comes into sight: on a phone it opens under the fold, the code's box and all.
    const behavior = prefersReducedMotion() ? 'auto' : 'smooth';
    requestAnimationFrame(() => panel.current?.scrollIntoView({ block: 'nearest', behavior }));
  };
  const go = (f: () => void) => {
    you.keep();
    f();
  };
  const join = () => {
    if (!you.ready || !code.trim()) return;
    const inv = parseInvite(code);
    const why = inviteProblem(inv);
    if (why) return setProblem(joining === 'region' ? why.replace('a room', 'a region') : why);
    const invite = formatInvite(inv!);
    go(() => {
      if (joining === 'region') {
        // (Backing out of the new-city screen finds the code still here.)
        if (!latest) game.pendingRegion = invite;
        bringCity(game, `region=${invite}`, latest);
      } else goTo(`${location.pathname}?join=${invite}`);
    });
  };
  const which = props.latestSlot && (
    <Section title={way === 'together' ? 'Which city?' : 'Which city is yours?'} class="friends-which">
      <Choices
        label="Which city"
        value={fresh ? 'new' : 'mine'}
        testid="friends-host"
        onChange={(v) => setFresh((last.fresh = v === 'new'))}
        options={[
          { id: 'mine', label: props.latestName ?? 'Your latest', note: 'Your latest', icon: IconCity },
          { id: 'new', label: 'A new city', note: 'Pick its land next', icon: IconCompass },
        ]}
      />
    </Section>
  );
  const note = !you.ready
    ? 'Type your name first, at the top.'
    : way === 'together'
      ? online
        ? 'You get a code to send your friends.'
        : 'Online rooms aren’t set up yet: host on this computer.'
      : way === 'region'
        ? 'You get a code to send your friends.'
        : 'Sent a link instead? Just open it.';
  return (
    <MenuScreen
      icon={IconFriends}
      tint="violet"
      title="Play with friends"
      note="Just a name and a code"
      testid="friends-screen"
      class="friends-screen"
      back={() => game.closeScreen()}
      aside={you.chip}
      foot={
        <>
          <span class="grow">{note}</span>
          {way === 'together' ? (
            <button
              class="mbtn primary"
              data-testid="friends-host-online"
              disabled={!online || !you.ready}
              title="The city lives in an online room: friends can come and go, and it waits for you all between sessions"
              onClick={() => go(() => hostCity(game, 'online', latest))}
            >
              <span>{`Host ${it} online`}</span>
            </button>
          ) : way === 'region' ? (
            <button
              class="mbtn primary"
              data-testid="friends-region-start"
              disabled={!you.ready}
              onClick={() => go(() => bringCity(game, `newregion=${online ? 'online' : 'p2p'}`, latest))}
            >
              <span>{`Start a region with ${it}`}</span>
            </button>
          ) : (
            <button
              class="mbtn primary"
              data-testid={joining === 'region' ? 'friends-region-join' : 'friends-join'}
              disabled={!you.ready || !code.trim()}
              onClick={join}
            >
              <span>{joining === 'region' ? `Join with ${it}` : 'Join'}</span>
            </button>
          )}
        </>
      }
    >
      {you.fields}
      <div class="mpicks friends-ways" role="group" aria-label="How do you want to play?">
        {WAYS.map((w) => (
          <PickCard
            key={w.id}
            on={way === w.id}
            title={w.title}
            note={w.note}
            icon={w.icon}
            picture={picture(`toy:${w.id}`)}
            testid={`friends-way-${w.id}`}
            onPick={() => pick(w.id)}
          />
        ))}
      </div>
      {way === 'together' && (
        <div class="friends-panel" key="together" ref={panel}>
          {which}
          <Facts
            list={[
              [IconFriends, 'Everyone builds in the same city, live'],
              [IconCloud, 'It waits online for you between sessions'],
              [IconLock, 'You say who may spend, bulldoze and more'],
            ]}
          />
          <More label="Another way to host" testid="friends-more" open={!online}>
            <div class="friends-other">
              <button
                class="mbtn"
                data-testid="friends-host-p2p"
                disabled={!you.ready}
                title="Your browser is the room: friends connect straight to it while you play. The city stays in your saves."
                onClick={() => go(() => hostCity(game, 'p2p', latest))}
              >
                <IconComputer />
                <span>Host on this computer</span>
              </button>
              <p>
                Friends connect straight to this browser and play while you’re here. That way they can see
                your internet (IP) address; an online room doesn’t share it.
              </p>
            </div>
          </More>
        </div>
      )}
      {way === 'region' && (
        <div class="friends-panel" key="region" ref={panel}>
          {which}
          <Facts
            list={[
              [IconBolt, 'Trade power and water, share workers'],
              [IconCrane, 'Build one great work together'],
              [IconSwords, 'Raids, live battles and treaties, if the host turns war on'],
            ]}
          />
        </div>
      )}
      {way === 'join' && (
        <div class="friends-panel" key="join" ref={panel}>
          <Section title="What’s the code for?" class="friends-which">
            <Choices
              label="What the code is for"
              value={joining}
              testid="friends-joining"
              onChange={(v) => {
                setJoining(v);
                setProblem(null);
              }}
              options={[
                { id: 'room', label: 'Their city', note: 'Build in it too', icon: IconFriends },
                { id: 'region', label: 'Their region', note: 'Bring your own', icon: IconRegion },
              ]}
            />
          </Section>
          <CodeField
            label={joining === 'region' ? 'Region code' : 'Room code'}
            value={code}
            testid={joining === 'region' ? 'friends-region-code' : 'friends-code'}
            placeholder={joining === 'region' ? '4RT9KW' : '7KQ2MX'}
            problem={problem}
            onInput={(v) => {
              setCode(v);
              setProblem(null);
            }}
            onEnter={join}
          />
          {joining === 'region' && which}
        </div>
      )}
      <Troubleshooting />
    </MenuScreen>
  );
}

function stateLine(game: Game): string | null {
  const s = game.net?.session;
  if (!s) return null;
  if (s.state === 'reconnecting') return 'Reconnecting…';
  if (s.state === 'connecting') return 'Connecting…';
  if (s.state === 'joining') return 'Catching up…';
  if (s.waitingFor) return `Waiting for ${s.waitingFor}…`;
  if (s.late) return `Catching up (${s.late} s behind)…`;
  return null;
}

/** A player's connection in a word, with bars that say the same (three, one or none of them full). */
const LINES: Record<LineState, { word: string; full: number; say: string }> = {
  good: { word: 'good', full: 3, say: 'connection is good' },
  slow: {
    word: 'slow',
    full: 1,
    say: 'connection is slow: what they do takes a moment longer to reach everyone',
  },
  behind: {
    word: 'behind',
    full: 1,
    say: 'game is behind the others’ and catching up: the machine is busy, and what they do shows late there',
  },
  lost: { word: 'lost', full: 0, say: 'connection is lost: trying again' },
};
function LineSign({ line, mine, name }: { line: LineState; mine: boolean; name: string }) {
  const l = LINES[line];
  const say = mine ? l.say.replace('what they do', 'what you do') : l.say;
  return (
    <span
      class={`line-sign ${line}`}
      data-testid="line-sign"
      data-line={line}
      title={`${mine ? 'Your' : `${name}’s`} ${say}`}
    >
      <span class="bars" aria-hidden="true">
        {[1, 2, 3].map((k) => (
          <i key={k} class={k <= l.full ? 'on' : ''} />
        ))}
      </span>
      {l.word}
    </span>
  );
}

function Dot({ p }: { p: PlayerInfo }) {
  return (
    <span
      class={`player-dot ${p.online ? '' : 'away'}`}
      style={{ background: PLAYER_COLORS[p.color] }}
      title={`${p.name}${p.host ? ' (host)' : ''}${p.online ? '' : ' — away'}`}
    />
  );
}

/** The top bar's room button: the code, who's here and anything to wait for. */
export function RoomChip() {
  const game = useGameUpdates(300);
  const s = game.net?.session;
  if (!game.net || !s) return null;
  const line = stateLine(game);
  return (
    <button
      class={`room-chip ${game.panel === 'room' ? 'active' : ''} ${line ? 'busy' : ''}`}
      data-testid="room-chip"
      title={`Room ${game.net.code}: who's here, the invite link and the host's controls`}
      onClick={() => game.openPanel('room')}
    >
      <span class="room-code">{game.net.code}</span>
      {/* On two rows (a phone) the chip shrinks to a count of who's here (F11). */}
      <span class="room-count" aria-hidden="true">
        {s.players.filter((p) => p.online).length}
      </span>
      <span class="room-dots">
        {s.players
          .filter((p) => p.online)
          .map((p) => (
            <Dot key={p.id} p={p} />
          ))}
      </span>
      {line && (
        <span class="room-state" data-testid="room-state">
          {line}
        </span>
      )}
    </button>
  );
}

export function RoomPanel() {
  const game = useGameUpdates(300);
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(0);
  const mp = game.net;
  if (game.panel !== 'room' || !mp) return null;
  const s = mp.session;
  const room = s.room;
  const link = inviteLink(mp.invite);
  const copy = () => {
    void navigator.clipboard?.writeText(link).then(
      () => setCopied(true),
      () => setCopied(false),
    );
  };
  const line = stateLine(game);
  return (
    <aside class="advisors room-panel panel" data-testid="room-panel">
      <header>
        <h2>Room {mp.code}</h2>
        <button class="btn icon" aria-label="Close" onClick={() => game.closePanel('room')}>
          ×
        </button>
      </header>
      <div class="advisors-list">
        <button class="btn small" data-testid="room-intro-open" onClick={() => game.openRoomIntro()}>
          How rooms work
        </button>
        <p class="muted">
          {mp.kind === 'online'
            ? 'An online room: the city waits here between sessions, and friends can join any time with the code.'
            : 'This room runs in the host’s browser: friends can play while the host is here. Everyone connects straight to it, so the players can see each other’s internet (IP) addresses.'}
        </p>
        <div class="invite">
          <input
            readOnly
            value={link}
            data-testid="room-link"
            aria-label="Invite link"
            onFocus={(e) => (e.target as HTMLInputElement).select()}
          />
          <button class="btn" data-testid="room-copy" onClick={copy}>
            {copied ? 'Copied' : 'Copy link'}
          </button>
          <SendLink
            link={link}
            text={`Come and build ${game.world.stats.cityName} with me in Citybloom`}
            testid="room-send"
          />
        </div>
        {mp.key && (
          <p class="muted room-invite-code">
            Or the code to type: <strong data-testid="room-invite">{mp.invite}</strong>
          </p>
        )}
        {line && (
          <p class="room-line" data-testid="room-line">
            {line}
          </p>
        )}
        <ul class="room-players" data-testid="room-players">
          {s.players.map((p) => (
            <li key={p.id} class={p.online ? '' : 'away'} data-testid={`room-player-${p.id}`}>
              <Dot p={p} />
              <span class="name">
                {p.name}
                {p.id === s.you && ' (you)'}
              </span>
              <span class="muted">
                {p.host ? 'host' : ''}
                {!p.online ? ' away' : p.joining ? ' joining…' : room?.pacer === p.id ? ' keeps time' : ''}
              </span>
              {s.lineOf(p) && <LineSign line={s.lineOf(p)!} mine={p.id === s.you} name={p.name} />}
              {p.id !== s.you && p.online && game.mates.isDown(p.id) && (
                <button
                  class="btn small active"
                  data-testid={`room-meet-${p.id}`}
                  title={`${p.name} is down in the street: go down beside them`}
                  onClick={() => void game.mates.here?.goTo(p.id)}
                >
                  Go to
                </button>
              )}
              {p.id !== s.you && p.online && !game.mates.isDown(p.id) && (
                <button
                  class={`btn small ${game.following === p.id ? 'active' : ''}`}
                  data-testid={`room-follow-${p.id}`}
                  title={`Ride along with ${p.name}'s view (move the camera to stop)`}
                  onClick={() => game.follow(p.id)}
                >
                  {game.following === p.id ? 'Following' : 'Follow'}
                </button>
              )}
              {s.isHost && !p.host && (
                <button
                  class={`btn small ${open === p.id ? 'active' : ''}`}
                  data-testid={`room-perms-${p.id}`}
                  title={`What ${p.name} may do`}
                  onClick={() => setOpen(open === p.id ? 0 : p.id)}
                >
                  Allow…
                </button>
              )}
              {s.isHost && !p.host && open === p.id && room && (
                <PlayerRules
                  player={p}
                  perms={permsOf(room.rules, p.id)}
                  muted={room.muted.includes(p.id)}
                  onPerms={(perms) => s.setPermissions(p.id, perms)}
                  onMute={(m) => s.admin(m ? 'mute' : 'unmute', p.id)}
                  onKick={() => s.admin('kick', p.id)}
                />
              )}
            </li>
          ))}
        </ul>
        <div class="room-ping">
          <button
            class="btn"
            data-testid="room-ping"
            title="Point the others at a spot: tap the map after this (with a keyboard, Shift+G over the map)"
            onClick={() => game.armPing()}
          >
            Point the others at a spot
          </button>
          {!touchScreen() && <span class="muted">or Shift+G over the map</span>}
        </div>
        <Reactions game={game} />
        <Chat />
        <Troubleshooting />
        {s.isHost && room && (
          <div class="room-host">
            <label
              class="check"
              title="Nobody new can join while the room is locked (it locks by itself when you remove someone); players already in it can still come back"
            >
              <input
                type="checkbox"
                checked={room.locked}
                data-testid="room-lock"
                onChange={(e) => s.admin((e.target as HTMLInputElement).checked ? 'lock' : 'unlock')}
              />
              <span>Lock the room</span>
            </label>
            <label class="check">
              <input
                type="checkbox"
                checked={room.chat}
                data-testid="room-chat-toggle"
                onChange={(e) => s.admin((e.target as HTMLInputElement).checked ? 'chatOn' : 'chatOff')}
              />
              <span>Chat on</span>
            </label>
            <label
              class="field spend"
              title="Players without “Spend above the limit” can't spend more than this on one action"
            >
              <span>Spending limit</span>
              <SpendLimit limit={room.rules.spendLimit} set={(limit) => s.setSpendLimit(limit)} />
            </label>
            <label
              class="check"
              title="Buildings players made themselves (My buildings): off, nothing new may wear one and everyone sees the game's own"
            >
              <input
                type="checkbox"
                checked={room.rules.customBuildings !== false}
                data-testid="room-custom-toggle"
                onChange={(e) => s.setCustomBuildings((e.target as HTMLInputElement).checked)}
              />
              <span>Custom buildings</span>
            </label>
            {walkSwitch(game) === 'mine' && (
              <label
                class="check"
                title="Walking and driving in the streets, and going indoors: off, whoever is down there comes up (also in Settings, Game)"
              >
                <input
                  type="checkbox"
                  checked={game.stepInside}
                  data-testid="room-walk-toggle"
                  onChange={(e) => game.setStepInside((e.target as HTMLInputElement).checked)}
                />
                <span>Step inside</span>
              </label>
            )}
          </div>
        )}
        <button class="shell-btn quiet" data-testid="room-leave" onClick={() => game.leaveRoom()}>
          <span>Leave the room</span>
          <small>
            {mp.host
              ? 'The room closes for everyone: it runs in this browser.'
              : 'The city carries on for the others; you keep a copy to play alone.'}
          </small>
        </button>
      </div>
    </aside>
  );
}

/** The host's say over one player (M31): what they may do, muting and removing. */
function PlayerRules(props: {
  player: PlayerInfo;
  perms: readonly Permission[];
  muted: boolean;
  onPerms: (p: Permission[]) => void;
  onMute: (m: boolean) => void;
  onKick: () => void;
}) {
  const { player, perms } = props;
  return (
    <div class="player-rules" data-testid={`room-rules-${player.id}`}>
      {PERMISSIONS.map((p) => (
        <label key={p.id} class="check" title={p.blurb}>
          <input
            type="checkbox"
            checked={perms.includes(p.id)}
            data-testid={`perm-${player.id}-${p.id}`}
            onChange={(e) =>
              props.onPerms(
                (e.target as HTMLInputElement).checked ? [...perms, p.id] : perms.filter((x) => x !== p.id),
              )
            }
          />
          <span>{p.label}</span>
        </label>
      ))}
      <div class="player-rules-actions">
        <button
          class="btn small"
          data-testid={`room-mute-${player.id}`}
          onClick={() => props.onMute(!props.muted)}
        >
          {props.muted ? 'Unmute' : 'Mute in chat'}
        </button>
        <button
          class="btn small danger"
          data-testid={`room-kick-${player.id}`}
          title={`Remove ${player.name} from the room: it locks behind them so they can’t come back`}
          onClick={props.onKick}
        >
          Remove
        </button>
      </div>
    </div>
  );
}

/**
 * Quick reactions for the others in the room, the six a quick match has: under the players, and on the card of
 * a match being played, to cheer a goal. Nothing with nobody there to see one.
 */
export function Reactions({ game }: { game: Game }) {
  const s = game.net?.session;
  if (!s?.players.some((p) => p.id !== s.you && p.online)) return null;
  return (
    <div class="reactions" role="group" aria-label="Quick reactions for everybody here">
      {MATCH.emotes.map((e, i) => (
        <button
          key={e}
          class="btn small"
          data-testid={`cheer-${i}`}
          aria-label={`React with ${e}`}
          onClick={() => game.cheer(i)}
        >
          {e}
        </button>
      ))}
    </div>
  );
}

/** A short chat (M31): the last messages and a line to type in. */
function Chat() {
  const game = useGameUpdates(300);
  const [text, setText] = useState('');
  const mp = game.net;
  if (!mp) return null;
  const s = mp.session;
  const on = s.room?.chat !== false;
  const muted = !!s.room?.muted.includes(s.you);
  const send = () => {
    const t = text.trim();
    if (!t) return;
    // (Kept in the box when the line was down: it didn't go.)
    if (s.chat(t)) setText('');
  };
  return (
    <div class="chat" data-testid="chat">
      <ul class="chat-log" data-testid="chat-log">
        {game.chatLog.slice(-8).map((m, i) => (
          <li key={i}>
            <span class="who" style={{ color: PLAYER_COLORS[m.color] }}>
              {m.name}
            </span>{' '}
            {m.text}
          </li>
        ))}
      </ul>
      {on && !muted ? (
        <div class="chat-input">
          <input
            type="text"
            maxLength={MAX_CHAT}
            placeholder="Say something…"
            value={text}
            data-testid="chat-input"
            onInput={(e) => setText((e.target as HTMLInputElement).value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Enter') send();
            }}
          />
          <button class="btn" data-testid="chat-send" onClick={send}>
            Send
          </button>
        </div>
      ) : (
        <p class="muted">
          {muted ? 'The host has muted you in the chat.' : 'The host has turned the chat off.'}
        </p>
      )}
    </div>
  );
}

/** What to do when playing together goes wrong (M33): short, and only when asked for. */
export function Troubleshooting() {
  return (
    <details class="friends-help" data-testid="friends-help">
      <summary>Trouble connecting?</summary>
      <ul>
        <li>
          <strong>Can’t connect to the host’s computer?</strong> Some home, school and office networks block
          direct connections between browsers.{' '}
          {relayUrl()
            ? 'Ask the host to choose Host online instead: it goes through a server and works on any network.'
            : 'Try another network (a phone’s hotspot often works), or let a friend on a different network host.'}
        </li>
        <li>
          <strong>“The host’s game has closed”?</strong> A room on someone’s computer runs in their browser
          and closes when they leave; everyone keeps a copy of the city to play alone.
        </li>
        <li>
          <strong>Room full or locked?</strong> A room takes 8 players at a time (players who are away don’t
          count): try again when someone leaves. Removing a player locks the room, so nobody new gets in until
          the host unlocks it. A region keeps a place for each of its 4 cities, even while their mayors are
          away: start another region for more.
        </li>
        <li>
          <strong>Hosting on your computer?</strong> Everyone connects straight to your browser, so the
          players can see each other’s internet (IP) addresses. An online room doesn’t share them.
        </li>
        <li>
          <strong>“Fell out of step”?</strong> One game stopped agreeing with the others. The room sends it
          the city as it stands and it carries on a moment later; nothing is lost.
        </li>
        <li>
          <strong>“Waiting for …”?</strong> Someone has just come in and is being brought up to date; the city
          waits a moment for them.
        </li>
        <li>
          <strong>“Behind”?</strong> That player’s device can’t keep up just now. Nobody else is slowed down
          for it: their game catches up by itself, sooner if the city is paused or goes slower.
        </li>
      </ul>
    </details>
  );
}
