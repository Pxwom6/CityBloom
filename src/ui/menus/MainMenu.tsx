import { isPhone, type Game, type MenuSub } from '../../game';
import type { ComponentChild, ComponentChildren, JSX } from 'preact';
import { ChallengeMenuCard, weekName } from './ChallengeCard';
import { formatInvite, INVITE_INPUT_MAX, inviteProblem, parseInvite } from '../../../relay/protocol';
import {
  IconAlert,
  IconBook,
  IconBuild,
  IconChat,
  IconCity,
  IconCompass,
  IconCrane,
  IconFolder,
  IconInstall,
  IconSpeed1,
  IconTerrain,
  IconTrophy,
} from '../icons';
import { SCENARIOS } from '../../data/scenarios';
import { useEffect, useRef, useState } from 'preact/hooks';
import { BUILD_ID, GAME_TITLE, GAME_VERSION } from '../../config';
import { useGame, useGameUpdates } from '../hooks';
import { REPORTS_NOTICE } from '../../client/reports';
import { slotPicture } from '../../client/cityPicture';
import type { SlotInfo } from '../../client/saves';
import { lastRoom } from '../../client/lastRoom';
import { formatMonth } from '../../sim/time';
import { MenuScreen, type Tint } from './kit';
import {
  CreateArt,
  FriendsArt,
  IconFriends,
  IconSettings,
  IconStopwatch,
  PlayArt,
  TownPicture,
} from './MainMenuArt';
import { Segmented, ago, openSlot, startTutorialCity, useSlots } from './common';
import { IconTicket } from './playIcons';
import { goTo } from '../../client/goTo';
import { openFriendMap, strayMapCode } from '../../client/mapDoor';

/** Where each sub-menu sits in the browser's history, so a phone's back gesture closes it. */
const MENU_STATE = 'citybloomMenu';

/** The three places to go from the main menu, each with its colour (the same as its screens') and its toy. */
const PLACES: Record<
  MenuSub,
  { title: string; note: string; tint: Tint; art: () => JSX.Element; icon: (p: object) => JSX.Element }
> = {
  play: { title: 'Play', note: 'New or saved', tint: 'blue', art: PlayArt, icon: IconCompass },
  multiplayer: {
    title: 'Multiplayer',
    note: 'With friends',
    tint: 'violet',
    art: FriendsArt,
    icon: IconFriends,
  },
  create: { title: 'Create', note: 'Make your own', tint: 'orange', art: CreateArt, icon: IconCrane },
};

/** Open one of the main menu's sub-menus in place of its main buttons, with a step in history. */
function openSub(game: Game, sub: MenuSub): void {
  game.menuSub = sub;
  history.pushState({ [MENU_STATE]: sub }, '');
  game.notify();
}

/** Back from a sub-menu to the main buttons: through history when the sub-menu made a step there. */
function backFromSub(game: Game): void {
  if ((history.state as Record<string, unknown> | null)?.[MENU_STATE]) history.back();
  else {
    game.menuSub = null;
    game.notify();
  }
}

/**
 * The phone's back gesture (and the browser's Back) on the main menu: out of a screen opened from a
 * sub-menu (back to the sub-menu, which keeps its step), or out of the sub-menu.
 */
export function onMenuPop(game: Game): void {
  if (game.mode !== 'menu' || !game.menuSub) return;
  if (game.screens.length > 1) {
    game.stepOut();
    history.pushState({ [MENU_STATE]: game.menuSub }, '');
    return;
  }
  game.menuSub = menuSubFromHistory();
  game.notify();
}

/**
 * The sub-menu this page's history step was in (a reload, or Back from a city opened from it), so the
 * main menu opens where the player left it.
 */
export function menuSubFromHistory(): MenuSub | null {
  const at = (history.state as Record<string, unknown> | null)?.[MENU_STATE];
  return at === 'play' || at === 'multiplayer' || at === 'create' ? at : null;
}

/** What a code names: rooms, regions and matches have codes alike, so the player says which. */
type JoinKind = 'city' | 'region' | 'match';

const JOIN_KINDS: readonly JoinKind[] = ['city', 'region', 'match'];

const JOIN_LABEL: Record<JoinKind, string> = { city: 'City', region: 'Region', match: 'Match' };

const JOIN_HINT: Record<JoinKind, string> = {
  city: 'A city you build together',
  region: 'Bring a city of yours to their region',
  match: 'A quick match',
};

/**
 * Join with a code at the top of Multiplayer (Menu tidy), so joining a mate is one step: a shared
 * city or a match opens straight away (the name is asked on the way in, as an invite link does); a
 * region opens Play with friends with the code filled in, to choose the city to bring.
 */
function JoinWithCode() {
  const game = useGame();
  const [code, setCode] = useState('');
  const [kind, setKind] = useState<JoinKind>('city');
  const [problem, setProblem] = useState<string | null>(null);
  const join = () => {
    // A friend's map has a code too: it is what they meant, wherever they typed it.
    const map = strayMapCode(code);
    if (map) return openFriendMap(game, map);
    const inv = parseInvite(code);
    const why = inviteProblem(inv);
    if (why) return setProblem(kind === 'city' ? why : why.replace('a room', `a ${kind}`));
    const invite = formatInvite(inv!);
    if (kind === 'city') goTo(`${location.pathname}?join=${invite}`);
    else if (kind === 'match') goTo(`${location.pathname}?match=${invite}`);
    else {
      game.pendingRegion = invite;
      game.openScreen('friends');
    }
  };
  return (
    <div class="mm-join" data-testid="main-join-box">
      <label for="main-join-code">Join with a code</label>
      <div class="mm-join-row">
        <input
          id="main-join-code"
          type="text"
          inputMode="text"
          autoCapitalize="characters"
          autoComplete="off"
          spellcheck={false}
          maxLength={INVITE_INPUT_MAX}
          placeholder="7KQ2MX"
          value={code}
          data-testid="main-join-code"
          onInput={(e) => {
            setCode((e.target as HTMLInputElement).value.toUpperCase());
            setProblem(null);
          }}
          onKeyDown={(e) => e.key === 'Enter' && code.trim() && join()}
        />
        <button class="mbtn primary" data-testid="main-join" disabled={!code.trim()} onClick={join}>
          <span>Join</span>
        </button>
      </div>
      <Segmented
        value={kind}
        options={JOIN_KINDS}
        label={(k) => JOIN_LABEL[k]}
        testid="main-join-kind"
        onChange={(k) => {
          setKind(k);
          setProblem(null);
        }}
      />
      <small data-testid="main-join-hint">{JOIN_HINT[kind]}</small>
      {problem && (
        <p class="friends-problem" role="alert" data-testid="main-join-problem">
          {problem}
        </p>
      )}
    </div>
  );
}

/** Everything the arrow keys step through on the main menu, top to bottom. */
function menuStops(menu: HTMLElement): HTMLElement[] {
  return [...menu.querySelectorAll<HTMLElement>('button, input')].filter(
    (el) => !(el as HTMLButtonElement).disabled && el.offsetParent !== null,
  );
}

/** A line of a sub-menu's box: its picture, its name and a few words. */
function Way(p: {
  icon: (p: object) => JSX.Element;
  title: string;
  note?: ComponentChildren;
  testid: string;
  primary?: boolean;
  hint?: string;
  go: () => void;
}) {
  const Pic = p.icon;
  return (
    <button
      class={`mm-way ${p.primary ? 'primary' : ''}`}
      data-testid={p.testid}
      title={p.hint}
      onClick={p.go}
    >
      <span class="mm-way-icon" aria-hidden="true">
        <Pic />
      </span>
      <span class="mm-way-text">
        <strong>{p.title}</strong>
        {p.note && <small>{p.note}</small>}
      </span>
    </button>
  );
}

/** The latest city, as it was last seen: its own picture (from its timelapse, or drawn), name and age. */
function ContinueCard({ s }: { s: SlotInfo }) {
  const game = useGame();
  // null: none on this device, so one is drawn; undefined: not known yet.
  const [picture, setPicture] = useState<string | null>();
  useEffect(() => {
    let url: string | null = null;
    let gone = false;
    void slotPicture(game.timelapse.store, s.slot, s.tick).then((blob) => {
      if (gone) return;
      if (blob) url = URL.createObjectURL(blob);
      setPicture(url);
    });
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [s.slot, s.savedAt]);
  // What the player called the save, where that isn't the city's name; a weekly challenge's week.
  const said = s.challenge
    ? `Challenge, ${weekName(s.challenge.week).toLowerCase()}${s.challenge.done ? ' (finished)' : ''}`
    : s.label !== s.cityName && s.label;
  return (
    <button class="mm-continue" data-testid="main-continue" onClick={() => openSlot(s.slot, s)}>
      <span class={`mm-continue-pic ${picture ? '' : 'drawn'}`} aria-hidden="true">
        {picture ? (
          <img src={picture} alt="" draggable={false} />
        ) : (
          picture === null && <TownPicture name={s.cityName} population={s.population} />
        )}
      </span>
      <span class="mm-continue-text">
        <small class="mm-continue-say">
          <b>Continue</b> {said && <span data-testid={s.challenge && 'slot-challenge'}>{said}, </span>}
          {ago(s.savedAt)}
        </small>
        <strong>{s.cityName}</strong>
        <small>{`${s.population.toLocaleString('en-US')} residents · ${formatMonth(s.tick)}`}</small>
      </span>
      <span class="mm-continue-go" aria-hidden="true">
        <IconSpeed1 />
      </span>
    </button>
  );
}

/** One of the three big buttons: a toy in its place's colour, that opens the place's box. */
function Place({ to, wide }: { to: MenuSub; wide?: boolean }) {
  const game = useGame();
  const p = PLACES[to];
  const Art = p.art;
  return (
    <button
      class={`mm-place ${wide ? 'primary' : ''}`}
      data-tint={p.tint}
      data-testid={`main-${to}`}
      aria-haspopup="menu"
      onClick={() => openSub(game, to)}
    >
      <span class="mm-place-art" aria-hidden="true">
        <Art />
      </span>
      <span class="mm-place-text">
        <strong>{p.title}</strong>
        <small>{wide ? 'Build a town, then walk its streets' : p.note}</small>
      </span>
    </button>
  );
}

/**
 * The main menu (the menu refresh): the game's name, the latest city to go on with (its picture on it),
 * then Play, Multiplayer and Create as three toys, each opening a box in place of these buttons, with
 * Back; the week's challenge as a poster; Settings, Send an idea, Report a problem and Install in a
 * quiet bar at the foot, over the version.
 */
export function MainMenu() {
  const game = useGameUpdates(500);
  const [slots] = useSlots();
  const latest = slots?.[0];
  // The friends' city this browser was in, still there: Continue would open a copy of it to play alone.
  const [room] = useState(() => lastRoom());
  const fresh = slots !== null && slots.length === 0;
  const sub = game.menuSub;
  const [installing, setInstalling] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const lastSub = useRef<MenuSub | null>(sub);
  // Keyboard: the arrows step through the menu's buttons, Esc backs out of a sub-menu (before the
  // shell's own Escape, which on the main menu has nothing to close).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      menu.current?.removeAttribute('data-touch');
      if (game.screen !== 'main' || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.code === 'Escape' && game.menuSub) {
        e.preventDefault();
        backFromSub(game);
        return;
      }
      const step = {
        ArrowDown: 1,
        ArrowRight: 1,
        ArrowUp: -1,
        ArrowLeft: -1,
        Home: -Infinity,
        End: Infinity,
      }[e.key];
      if (step === undefined || !menu.current) return;
      const typing = (e.target as HTMLElement | null)?.tagName === 'INPUT';
      if (typing && !['ArrowDown', 'ArrowUp'].includes(e.key)) return;
      const stops = menuStops(menu.current);
      if (!stops.length) return;
      e.preventDefault();
      const at = stops.indexOf(document.activeElement as HTMLElement);
      const to =
        step === -Infinity
          ? 0
          : step === Infinity
            ? stops.length - 1
            : at < 0
              ? step > 0
                ? 0
                : stops.length - 1
              : (at + step + stops.length) % stops.length;
      stops[to]!.focus();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [game]);
  // Into a sub-menu: its first button takes the focus (not the code field, which would bring up a
  // phone's keyboard); back out: the button that opened it.
  useEffect(() => {
    const was = lastSub.current;
    lastSub.current = sub;
    if (was === sub || !menu.current) return;
    const target = sub
      ? menu.current.querySelector<HTMLElement>('.mm-ways button:not(:disabled)')
      : menu.current.querySelector<HTMLElement>(`[data-testid="main-${was}"]`);
    target?.focus({ preventScroll: true });
  }, [sub]);
  const box = sub && PLACES[sub];
  return (
    <div
      class={`mm ${fresh ? 'fresh' : ''}`}
      data-testid="main-menu"
      data-sub={sub ?? ''}
      ref={menu}
      // A finger needs no ring round what has the focus (Safari draws one when a box opens).
      onPointerDown={(e) => e.currentTarget.toggleAttribute('data-touch', e.pointerType === 'touch')}
    >
      <div class="mm-brand">
        <h1>
          <span class="mm-said">{GAME_TITLE}</span>
          {/* Drawn once, in index.html, for the loading screen and here. */}
          <svg class="mm-logo" aria-hidden="true">
            <use href="#cb-logo" />
          </svg>
        </h1>
        <p>Grow a living city from an empty valley.</p>
      </div>
      {box ? (
        <MenuScreen
          icon={box.icon}
          tint={box.tint}
          title={box.title}
          size="s"
          testid={`main-sub-${sub}`}
          back={() => backFromSub(game)}
          backTestid="main-back"
          class="mm-box"
        >
          {sub === 'multiplayer' && <JoinWithCode />}
          <nav class="mm-ways" aria-label={box.title}>
            {sub === 'play' && (
              <>
                <Way
                  icon={IconCompass}
                  title="New city"
                  note="Pick your land, name your town"
                  testid="main-new"
                  primary={fresh}
                  go={() => game.openScreen('newGame')}
                />
                <Way
                  icon={IconFolder}
                  title="Load city"
                  note={slots && (slots.length ? `${slots.length} saved` : 'None saved yet')}
                  testid="main-load"
                  go={() => game.openScreen('load')}
                />
                <Way
                  icon={IconTrophy}
                  title="Scenarios"
                  note={`${SCENARIOS.length} cities, each with goals to win`}
                  testid="main-scenarios"
                  go={() => game.openScreen('scenarios')}
                />
                <Way
                  icon={IconBook}
                  title="Learn"
                  note="Short lessons, a few minutes each"
                  testid="main-learn"
                  go={() => game.openScreen('learn')}
                />
              </>
            )}
            {sub === 'multiplayer' && (
              <>
                <Way
                  icon={IconFriends}
                  title="Play with friends"
                  note="One city together, or a region of your cities"
                  testid="main-friends"
                  hint="Build one city together, or each bring your own to a shared region: host, or join with a code"
                  go={() => game.openScreen('friends')}
                />
                <Way
                  icon={IconStopwatch}
                  title="Quick match"
                  note="Race friends in 15 to 30 minutes"
                  testid="main-match"
                  hint="Two to four of you, each with a small city on the same map, against the clock"
                  go={() => game.openScreen('match')}
                />
              </>
            )}
            {sub === 'create' && (
              <>
                <Way
                  icon={IconBuild}
                  title="Build your own"
                  note="A building from pieces, for all your cities"
                  testid="main-builder"
                  hint="Put a building of your own together from walls, roofs and windows, then place it in any city"
                  go={() => game.openBuilder()}
                />
                <Way
                  icon={IconCity}
                  title="My buildings"
                  note="Try them in a small town, or bring in a 3D file"
                  testid="main-buildings"
                  hint="The buildings you made, in a small town that isn’t saved, and the Workshop for 3D files"
                  go={() => goTo(`${location.pathname}?workshop=1`)}
                />
                <Way
                  icon={IconTerrain}
                  title="Map editor"
                  note={isPhone() ? 'Needs a tablet or a computer' : 'Make and share your own maps'}
                  testid="main-editor"
                  go={() => game.openScreen('maps')}
                />
                <Way
                  icon={IconTicket}
                  title="Play a friend’s map"
                  note="Type the code they sent you"
                  testid="main-friendmap"
                  go={() => openFriendMap(game)}
                />
              </>
            )}
          </nav>
        </MenuScreen>
      ) : (
        <nav class="mm-top" data-testid="main-top" aria-label="Main menu">
          {room && (
            <button
              class="mm-tutorial mm-room"
              data-testid="main-room"
              onClick={() => goTo(`${location.pathname}?join=${room.invite}`)}
            >
              <IconFriends />
              <span>
                {room.host ? `${room.host}’s room: ` : 'Your room: '}
                <b>Back to {room.city}</b>
              </span>
            </button>
          )}
          {latest && <ContinueCard s={latest} />}
          <Place to="play" wide={fresh} />
          {fresh && (
            <button class="mm-tutorial" data-testid="main-tutorial" onClick={() => startTutorialCity(game)}>
              <IconBook />
              <span>
                New here? <b>Start with the tutorial</b>
              </span>
            </button>
          )}
          <Place to="multiplayer" />
          <Place to="create" />
        </nav>
      )}
      <ReportsNotice then={fresh && !sub && game.install.apart ? <ApartNotice /> : null} />
      {!sub && <ChallengeMenuCard />}
      <footer class="mm-foot" data-testid="shell-foot">
        <InstallSteps open={installing} close={() => setInstalling(false)} />
        <div class="mm-dock">
          <div>
            <button data-testid="main-settings" onClick={() => game.openScreen('settings')}>
              <IconSettings />
              <span>Settings</span>
            </button>
            <button data-testid="main-submit" onClick={() => game.openSubmit()}>
              <IconChat />
              <span>Send an idea</span>
            </button>
            <button data-testid="main-report" onClick={() => game.openScreen('report')}>
              <IconAlert />
              <span>Report a problem</span>
            </button>
            <InstallButton open={installing} setOpen={setInstalling} />
          </div>
          <p class="mm-version">
            Version {GAME_VERSION} · build {BUILD_ID}
            {game.updates.offlineReady && ' · works offline'}
          </p>
        </div>
      </footer>
    </div>
  );
}

/**
 * The one sentence about crash reports (M41), shown the first time the main menu opens after the
 * update that brought them (and to every new player once): what is sent, and where the switch is. `then` has
 * its place once it is read.
 */
function ReportsNotice(p: { then: ComponentChild }) {
  const game = useGame();
  const [shown] = useState(() => !game.settings.reportsNotice);
  const [open, setOpen] = useState(shown);
  useEffect(() => {
    if (shown) game.updateSettings({ reportsNotice: true });
  }, []);
  if (!open) return <>{p.then}</>;
  return (
    <div class="mm-notice" data-testid="reports-notice">
      <p>{REPORTS_NOTICE}</p>
      <button data-testid="reports-notice-ok" onClick={() => setOpen(false)}>
        OK
      </button>
    </div>
  );
}

/**
 * In Safari's installed app with nothing saved: a player who made a city before installing sees a menu without
 * it, and thinks it gone. It goes for good with the first city here.
 */
function ApartNotice() {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <div class="mm-notice" data-testid="apart-notice">
      <p>
        <b>Made a city in Safari?</b> It’s safe, and still there: apps keep their own. Export it from Safari’s
        Load city, then Import it from this one.
      </p>
      <button data-testid="apart-notice-ok" onClick={() => setOpen(false)}>
        OK
      </button>
    </div>
  );
}

/** Safari's steps to install, which it can't offer from a page. */
const INSTALL_STEPS = {
  'mac-safari': 'In Safari’s menu bar, choose File → Add to Dock.',
  // (Safari's own bar has had Share behind its three dots since iOS 26, unless its owner chose another bar.)
  ios: 'Tap Share (it may be behind •••), then Add to Home Screen.',
} as const;

/**
 * Install the game as an app: the browser's own dialog in Chrome and Edge (whose installed app
 * shares the tab's saves), or the steps in Safari (whose app keeps its own, so cities move across
 * by file).
 */
function InstallButton(p: { open: boolean; setOpen: (v: boolean) => void }) {
  const game = useGame();
  const way = game.install.way;
  if (!way) return null;
  return (
    <button
      data-testid="main-install"
      title="Its own icon and window, like any other app"
      aria-expanded={way === 'prompt' ? undefined : p.open}
      onClick={() => (way === 'prompt' ? void game.install.prompt() : p.setOpen(!p.open))}
    >
      <IconInstall />
      <span>Install</span>
    </button>
  );
}

/**
 * Safari's steps, over the bar while its Install button is pressed. The next press anywhere puts them away: they stood
 * over the notice under them, and its OK was pressed in vain.
 */
function InstallSteps(p: { open: boolean; close: () => void }) {
  const way = useGame().install.way;
  const close = useRef(p.close);
  close.current = p.close;
  useEffect(() => {
    if (!p.open) return;
    const away = (e: PointerEvent) =>
      (e.target as Element | null)?.closest?.('[data-testid="main-install"]') || close.current();
    window.addEventListener('pointerdown', away, true);
    return () => window.removeEventListener('pointerdown', away, true);
  }, [p.open]);
  if (!way || way === 'prompt' || !p.open) return null;
  return (
    <p class="mm-install-note" data-testid="install-note" role="status">
      <b>{INSTALL_STEPS[way]}</b> Saved cities stay here: Export one, then Import it in the app.
    </p>
  );
}
