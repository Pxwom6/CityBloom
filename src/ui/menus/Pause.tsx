import { useNoticesClear } from './notices';
import { relayUrl } from '../../net/multiplayer';
import type { ComponentChildren, JSX } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { MAP_SIZE } from '../../data/world';
import { MONTH_NAMES, dateOf, formatDate } from '../../sim/time';
import { busiestCell } from '../../client/timelapseThin';
import { isPhone, type Game } from '../../game';
import type { CameraPose } from '../../render/camera';
import { formatNumber, useGame, useGameUpdates } from '../hooks';
import { IconBolt, IconBook, IconCity, IconFolder, IconInstall, IconPause, IconSpeed1 } from '../icons';
import { moreOf } from '../layout';
import { ImportInput } from './common';
import { keptWhile } from './keptWhile';
import { CardAsk } from './Saves';
import {
  IconBug,
  IconBulb,
  IconDoor,
  IconExport,
  IconLaptop,
  IconPeople,
  IconSave,
  IconSliders,
} from './SettingsIcons';

type Icon = (p: JSX.SVGAttributes<SVGSVGElement>) => JSX.Element;

/**
 * The pause menu (the menu refresh): a postcard of the city on top, then Resume, what's used most as big
 * buttons, friends, the rarer things quieter, and the way out last, which says the city is saved.
 */
export function PauseMenu() {
  const game = useGameUpdates(250);
  const file = useRef<HTMLInputElement>(null);
  const body = useRef<HTMLDivElement>(null);
  useNoticesClear();
  // Where the buttons don't all fit (big text on a phone) the last in sight fades, so the rest aren't a secret.
  useLayoutEffect(() => {
    const el = body.current;
    if (!el) return;
    const mark = () => {
      el.dataset.more = moreOf(el.scrollTop, el.clientHeight, el.scrollHeight);
    };
    mark();
    el.addEventListener('scroll', mark, { passive: true });
    const watch = new ResizeObserver(mark);
    watch.observe(el);
    for (const child of el.children) watch.observe(child);
    return () => {
      el.removeEventListener('scroll', mark);
      watch.disconnect();
    };
  }, []);
  // A quick match's clock doesn't stop for menus (M43), and its city is kept only from the results.
  const inMatch = game.match.active && !game.match.kept;
  // A shared city doesn't pause for menus: it runs at the room's speed (review, minor).
  const running = !!game.net || inMatch;
  // A neighbour's city seen read-only is never saved here (F5); nor a match city mid-match (M43).
  const keeps = !game.readOnly && !inMatch;
  return (
    <div class="mscreen mpause" data-testid="pause-menu" data-tint="blue">
      <Postcard
        game={game}
        title={running ? 'Menu' : 'Paused'}
        note={
          game.net
            ? 'The city keeps running for everyone'
            : inMatch
              ? 'The match’s clock keeps running'
              : undefined
        }
      />
      <nav class="mpause-main" aria-label="Menu">
        <div class="mpause-body" ref={body}>
          <div class="mpause-go">
            <button
              class="mbtn primary mpause-resume"
              data-testid="pause-resume"
              onClick={() => game.resume()}
            >
              <IconSpeed1 />
              <span>{running ? 'Back to the city' : 'Resume'}</span>
            </button>
            {/* The tutorial left for now (M42) carries on from the step it was on. */}
            {game.tutorialHere && game.settings.tutorialStep >= 0 && game.settings.tutorialAway && (
              <button
                class="mbtn"
                data-testid="pause-tutorial"
                onClick={() => {
                  game.continueTutorial();
                  game.resume();
                }}
              >
                <IconBook />
                <span>
                  Continue the tutorial <small>step {game.settings.tutorialStep + 1}</small>
                </span>
              </button>
            )}
          </div>
          <div class="mpause-tiles">
            {keeps && (
              <>
                <Tile
                  icon={IconSave}
                  label="Save city…"
                  testid="pause-save"
                  go={() => game.openScreen('save')}
                />
                <Tile
                  icon={IconBolt}
                  label={game.saving ? 'Saving…' : 'Quick save'}
                  testid="menu-save"
                  disabled={game.saving}
                  go={() => void game.saveTo('quick', 'Quick save')}
                />
              </>
            )}
            {!inMatch && (
              <Tile
                icon={IconFolder}
                label="Load city…"
                testid="pause-load"
                go={() => game.openScreen('load')}
              />
            )}
            <Tile
              icon={IconSliders}
              label="Settings"
              testid="pause-settings"
              go={() => game.openScreen('settings')}
            />
          </div>
          {!game.net && !game.readOnly && !game.region && <InviteButtons />}
          <div class="mpause-quiet">
            {keeps && (
              <Quiet
                icon={IconExport}
                label="Export to file"
                testid="pause-export"
                go={() => void game.exportCity()}
              />
            )}
            {!inMatch && (
              <Quiet
                icon={IconInstall}
                label="Import file"
                testid="pause-import"
                go={() => file.current?.click()}
              />
            )}
            <Quiet icon={IconBulb} label="Send an idea" testid="pause-submit" go={() => game.openSubmit()} />
            <Quiet
              icon={IconBug}
              label="Report a problem"
              testid="pause-report"
              go={() => game.openScreen('report')}
            />
          </div>
        </div>
        {/* Under the rest, which scrolls when it must: the way out is always in sight. */}
        <button class="mpause-quit" data-testid="pause-quit" onClick={() => void game.quitToMenu()}>
          <IconDoor />
          <span>
            <strong>{inMatch ? 'Leave the match' : 'Quit to main menu'}</strong>
            <small>
              {inMatch
                ? game.match.kind === 'p2p' && game.match.isHost
                  ? 'The match ends for everyone: it runs in this browser.'
                  : 'You’re out of the match; it goes on for the others.'
                : game.readOnly
                  ? 'You were only visiting: nothing is saved.'
                  : game.net?.host
                    ? 'The room closes for everyone: it runs in this browser. Your city is autosaved first.'
                    : game.net
                      ? 'You leave the room; the city carries on for the others. A copy is autosaved here first.'
                      : game.lessonTown
                        ? 'A practice town isn’t autosaved.'
                        : game.world.stats.bankrupt
                          ? 'A bankrupt city isn’t autosaved: its last save stays as it was.'
                          : 'Your city is autosaved first.'}
            </small>
          </span>
        </button>
      </nav>
      <ImportInput inputRef={file} />
    </div>
  );
}

interface ButtonProps {
  icon: Icon;
  label: ComponentChildren;
  testid: string;
  disabled?: boolean;
  go: () => void;
}
/** A big square button: its picture over its name. */
function Tile(p: ButtonProps) {
  return (
    <button class="mpause-tile" data-testid={p.testid} disabled={p.disabled} onClick={p.go}>
      <p.icon />
      <span>{p.label}</span>
    </button>
  );
}
function Quiet(p: ButtonProps) {
  return (
    <button class="mbtn quiet small" data-testid={p.testid} onClick={p.go}>
      <p.icon />
      <span>{p.label}</span>
    </button>
  );
}

/** Share the city being played (M30): online, or straight from this browser. */
export function InviteButtons() {
  const game = useGame();
  const online = !!relayUrl();
  // A weekly challenge still being played (M44): asked first, as its score is one player's.
  const [sure, setSure] = useState<'online' | 'p2p' | null>(null);
  const forBoard = !!game.challengeDef && game.world.stats.scenario?.status === 'playing';
  const host = async (kind: 'online' | 'p2p') => {
    if (forBoard && sure === null) return setSure(kind);
    game.closeScreen();
    if (await game.hostRoom(kind)) game.openPanel('room');
  };
  if (sure)
    return (
      <CardAsk
        ask="Played with friends, this try’s score can’t go on the week’s board."
        yes="Share it"
        yesTestid="pause-invite-yes"
        onYes={() => void host(sure)}
        asker={sure === 'p2p' && online ? 'pause-invite-p2p' : 'pause-invite'}
        no={() => setSure(null)}
      />
    );
  return (
    <div class="mpause-friends">
      <button
        class="mbtn"
        data-testid="pause-invite"
        title={
          online
            ? 'Share this city in an online room: friends join with its code or invite link'
            : 'Share this city from this browser: friends connect straight to you while you play'
        }
        onClick={() => void host(online ? 'online' : 'p2p')}
      >
        <IconPeople />
        <span>
          Invite friends
          <small>{online ? 'online room' : isPhone() ? 'from this phone' : 'from this computer'}</small>
        </span>
      </button>
      {online && (
        <button
          class="mbtn"
          data-testid="pause-invite-p2p"
          title="Friends connect straight to this browser, so they can see your internet (IP) address; an online room doesn't share it"
          onClick={() => void host('p2p')}
        >
          <IconLaptop />
          <span>
            {isPhone() ? 'Host on this phone' : 'Host on this computer'}
            <small>shares your IP address</small>
          </span>
        </button>
      )}
    </div>
  );
}

/** The postcard's picture, kept while the menu's own screens (Settings, Save) stand over it. */
const photo = keptWhile<HTMLCanvasElement>('pause');
const PHOTO = { width: 960, height: 400, hour: 15 };
/** Below this many frames a second, two more frames for a picture would hold the menu up. */
const PHOTO_FPS = 6;
/** How far before the town the camera is aimed, by its distance. */
const AIM_BEFORE = 0.16;

/** Where the photographer stands: before the busiest part of town, closer in a smaller one. */
function photoPose(game: Game): CameraPose {
  const w = game.world;
  const busy = busiestCell(w.buildings.values());
  const road = w.netState.nodes.get(w.highway.connect);
  const at = busy ?? { x: (road?.x ?? MAP_SIZE / 2) + 200, z: road?.z ?? MAP_SIZE / 2 };
  const distance = Math.min(620, 260 + Math.sqrt(w.buildings.size) * 9);
  // Aimed at the ground a little before the town, so it stands above the middle, clear of the words.
  const [yaw, near] = [0.55, distance * AIM_BEFORE];
  return { x: at.x + Math.sin(yaw) * near, z: at.z + Math.cos(yaw) * near, distance, yaw, tilt: -0.22 };
}

/** The top of the menu: "Greetings from" the city, over a photograph of it, with a stamp. */
function Postcard({ game, title, note }: { game: Game; title: string; note?: string | undefined }) {
  const st = game.world.stats;
  const date = dateOf(st.tick);
  const view = useRef<HTMLCanvasElement>(null);
  const [taken, setTaken] = useState(!!photo.get());
  useEffect(() => {
    const show = () => {
      const kept = photo.get();
      if (kept) view.current?.getContext('2d')?.drawImage(kept, 0, 0);
    };
    show();
    // Taken once the menu is up, so pausing is as quick as it was; a slow device keeps the drawn one.
    const timer =
      !photo.get() && game.fps >= PHOTO_FPS
        ? setTimeout(() => {
            const c = document.createElement('canvas');
            c.width = PHOTO.width;
            c.height = PHOTO.height;
            const ctx = c.getContext('2d');
            if (!ctx) return;
            try {
              game.renderer.captureView(photoPose(game), ctx, PHOTO.width, PHOTO.height, PHOTO.hour);
              // The player's own view again before anything is shown.
              game.renderer.frame(0);
            } catch {
              return;
            }
            photo.set(game, c);
            show();
            setTaken(true);
          }, 260)
        : undefined;
    return () => clearTimeout(timer);
  }, []);
  return (
    <header class={`postcard ${taken ? 'taken' : ''}`}>
      <canvas
        ref={view}
        class="postcard-photo"
        width={PHOTO.width}
        height={PHOTO.height}
        aria-hidden="true"
      />
      <h2>
        {title === 'Paused' && <IconPause />}
        {title}
      </h2>
      <span class="postcard-stamp" aria-hidden="true">
        <span>
          <IconCity />
        </span>
        <svg viewBox="0 0 64 64">
          <circle cx="32" cy="32" r="27" />
          <circle cx="32" cy="32" r="20" />
          <text x="32" y="31">
            {MONTH_NAMES[date.month]!.toUpperCase()}
          </text>
          <text x="32" y="42" class="year">
            YEAR {date.year}
          </text>
        </svg>
      </span>
      <div class="postcard-words">
        <span>Greetings from</span>
        <strong data-testid="pause-city" class={st.cityName.length > 20 ? 'long' : ''}>
          {st.cityName}
        </strong>
        <p>
          <span>{formatDate(date)}</span>
          <span>
            {st.population
              ? `${formatNumber(st.population)} ${st.population === 1 ? 'resident' : 'residents'}`
              : 'No residents yet'}
          </span>
        </p>
        {note && <p class="postcard-note">{note}</p>}
      </div>
    </header>
  );
}
