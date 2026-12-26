import { SOFTEN_FLASHES_HINT } from '../../render/calm';
import { INTENSITY_NAMES, type WeatherIntensity } from '../../data/climate';
import type { ComponentChildren, JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import {
  AUTOSAVE_CHOICES,
  DRAW_DISTANCES,
  POINTER_DEVICES,
  QUALITIES,
  FPS_CAPS,
  UI_SCALE,
  type Quality,
  type Settings,
} from '../../client/settings';
import { walkSwitch } from '../../client/wayDown';
import { isPhone, type Game } from '../../game';
import { useGameUpdates } from '../hooks';
import { Slider } from '../Slider';
import {
  IconBolt,
  IconBook,
  IconCity,
  IconCloud,
  IconLeaf,
  IconMountain,
  IconTick,
  IconTornado,
  IconTree,
  IconVote,
  IconWalk,
} from '../icons';
import { MenuScreen, Section, Toggle } from './kit';
import { qualityPicture } from './qualityPictures';
import {
  IconBattery,
  IconBulb,
  IconClock,
  IconEdge,
  IconEye,
  IconFilm,
  IconGauge,
  IconLens,
  IconMouse,
  IconScreen,
  IconSend,
  IconShadow,
  IconSliders,
  IconSpeaker,
  IconSpeakerOff,
  IconTextSize,
} from './SettingsIcons';

type Icon = (p: JSX.SVGAttributes<SVGSVGElement>) => JSX.Element;
export type SettingsTab = 'graphics' | 'sound' | 'game' | 'controls';

const TABS: { id: SettingsTab; label: string; about: string; icon: Icon }[] = [
  { id: 'graphics', label: 'Graphics', about: 'Looks and speed', icon: IconScreen },
  { id: 'sound', label: 'Sound', about: 'How loud', icon: IconSpeaker },
  { id: 'game', label: 'Game', about: 'Cities, saves, help', icon: IconCity },
  { id: 'controls', label: 'Controls', about: 'Mouse, size, comfort', icon: IconMouse },
];

/** The tab Settings opens on, when something asked for one, and the setting (its test id) it's about. */
let wanted: { tab: SettingsTab; setting: string | undefined } | null = null;

/**
 * Open Settings at a tab, and at one setting there: for anything that says "in Settings" and can take the
 * player to it.
 */
export function openSettings(game: Game, tab: SettingsTab, setting?: string): void {
  wanted = { tab, setting };
  game.openScreen('settings');
}

export function SettingsScreen() {
  const game = useGameUpdates(100);
  const [tab, setTab] = useState<SettingsTab>(() => wanted?.tab ?? 'graphics');
  const tabs = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const control =
      wanted?.setting && panel.current?.querySelector<HTMLElement>(`[data-testid="${wanted.setting}"]`);
    wanted = null;
    if (!control) return;
    // On a phone it may be far down its tab: brought to the middle, ready for a key press.
    control.scrollIntoView({ block: 'center' });
    control.focus({ preventScroll: true });
  }, []);
  const open = (t: SettingsTab) => {
    setTab(t);
    if (panel.current) panel.current.scrollTop = 0;
  };
  // The arrows, Home and End move along the tabs, as in any row of tabs.
  const onKey = (e: KeyboardEvent) => {
    const at = TABS.findIndex((t) => t.id === tab);
    const to =
      e.key === 'ArrowRight' || e.key === 'ArrowDown'
        ? (at + 1) % TABS.length
        : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
          ? (at + TABS.length - 1) % TABS.length
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? TABS.length - 1
              : -1;
    if (to < 0) return;
    e.preventDefault();
    open(TABS[to]!.id);
    (tabs.current?.children[to] as HTMLElement | undefined)?.focus();
  };
  return (
    <MenuScreen
      icon={IconSliders}
      tint="slate"
      title="Settings"
      note="Changes apply at once, on this device."
      testid="settings-screen"
      class="msettings"
      back={() => game.closeScreen()}
    >
      <div class="mset-tabs" role="tablist" aria-label="Settings" ref={tabs} onKeyDown={onKey}>
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            id={`settings-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls="settings-panel"
            tabIndex={tab === t.id ? 0 : -1}
            class={tab === t.id ? 'active' : ''}
            data-testid={`settings-tab-${t.id}`}
            onClick={() => open(t.id)}
          >
            <t.icon />
            <span>
              <strong>{t.label}</strong>
              <small>{t.about}</small>
            </span>
          </button>
        ))}
      </div>
      <div
        class="mset-panel"
        id="settings-panel"
        role="tabpanel"
        aria-labelledby={`settings-tab-${tab}`}
        ref={panel}
      >
        {tab === 'graphics' && <Graphics game={game} />}
        {tab === 'sound' && <Sound game={game} />}
        {tab === 'game' && <GameTab game={game} />}
        {tab === 'controls' && <Controls game={game} />}
      </div>
    </MenuScreen>
  );
}

const capital = (s: string) => s[0]!.toUpperCase() + s.slice(1);

/** What each graphics quality is for. */
const QUALITY_FOR: Record<Quality, string> = {
  phone: 'Phones and tablets',
  low: 'Older computers',
  medium: 'Most laptops',
  high: 'Fast computers',
};

function Graphics({ game }: { game: Game }) {
  const s = game.settings;
  const set = (patch: Partial<Settings>) => game.updateSettings(patch);
  const checking = !!game.graphicsCheck;
  return (
    <>
      <Section>
        <div class="mset-head">
          <h3>Quality</h3>
          <span data-testid="graphics-auto" role="status">
            {checking
              ? 'Checking what this device can draw smoothly…'
              : s.autoGraphics
                ? `Picked for this device: ${capital(s.autoGraphics)}.`
                : 'Chosen by hand.'}
          </span>
          <button
            class="mbtn small"
            data-testid="graphics-recheck"
            disabled={checking}
            title="Time a few seconds of drawing and pick the quality this device can hold"
            onClick={() => game.startGraphicsCheck()}
          >
            <IconGauge />
            <span>Check again</span>
          </button>
        </div>
        <div class="mset-qualities" role="radiogroup" aria-label="Graphics quality">
          {QUALITIES.map((q) => (
            <button
              key={q}
              role="radio"
              aria-checked={s.quality === q}
              class={`mpick ${s.quality === q ? 'active' : ''}`}
              data-testid={`quality-${q}`}
              onClick={() => set({ quality: q })}
            >
              <span class="mpick-pic" aria-hidden="true">
                <img src={qualityPicture(q)} alt="" draggable={false} />
                {s.quality === q && (
                  <span class="mpick-tick">
                    <IconTick />
                  </span>
                )}
              </span>
              <span class="mpick-text">
                <strong>{capital(q)}</strong>
                <small>{QUALITY_FOR[q]}</small>
              </span>
            </button>
          ))}
        </div>
        <small>Higher is sharper, with finer shadows and more people and cars. Phone is the lightest.</small>
      </Section>
      <Section title="Smoothness">
        <div class="mset-group">
          <PickRow
            icon={IconGauge}
            label="Frame rate"
            hint={
              s.batterySaver
                ? 'Battery saver holds it at 30 or under'
                : '30 keeps a phone cooler and its battery longer'
            }
            value={s.fpsCap}
            options={FPS_CAPS}
            name={(f) => (f === 0 ? 'Full' : `${f} fps`)}
            testid="fps-cap"
            onChange={(fpsCap) => set({ fpsCap })}
          />
          <Toggle
            icon={IconBattery}
            on={s.batterySaver}
            testid="battery-saver"
            label="Battery saver"
            hint="30 frames a second at most, a lower resolution, fewer still when nothing moves"
            set={(batterySaver) => set({ batterySaver })}
          />
        </div>
      </Section>
      <Section title="The view">
        <div class="mset-group">
          <PickRow
            icon={IconMountain}
            label="Draw distance"
            hint="How far you see before the haze"
            value={s.drawDistance}
            options={DRAW_DISTANCES}
            name={capital}
            testid="draw"
            onChange={(drawDistance) => set({ drawDistance })}
          />
          <Toggle
            icon={IconShadow}
            on={s.shadows}
            testid="set-shadows"
            label="Shadows"
            hint="Buildings and trees throw them; off is faster"
            set={(shadows) => set({ shadows })}
          />
          <Toggle
            icon={IconLens}
            on={s.tiltShift}
            testid="tilt-shift"
            label="Tilt-shift blur"
            hint="Zoomed in, the city looks like a model on a table"
            set={(tiltShift) => set({ tiltShift })}
          />
        </div>
      </Section>
    </>
  );
}

const VOLUMES: {
  key: 'masterVolume' | 'effectsVolume' | 'ambientVolume';
  name: string;
  about: string;
  icon: Icon;
}[] = [
  { key: 'masterVolume', name: 'Master', about: 'Everything together', icon: IconSpeaker },
  { key: 'effectsVolume', name: 'Effects', about: 'Clicks, building, alarms', icon: IconBolt },
  { key: 'ambientVolume', name: 'Ambience', about: 'Traffic, wind, birds and rain', icon: IconTree },
];

function Sound({ game }: { game: Game }) {
  const s = game.settings;
  const set = (patch: Partial<Settings>) => game.updateSettings(patch);
  return (
    <Section title="Volume" testid="sound-settings">
      <div class="mset-group">
        {VOLUMES.map((v) => (
          <SliderRow
            key={v.key}
            icon={v.icon}
            label={v.name}
            hint={v.about}
            value={Math.round(s[v.key] * 100)}
            min={0}
            max={100}
            step={1}
            disabled={s.muted}
            testid={`vol-${v.key}`}
            onInput={(n) => set({ [v.key]: n / 100 })}
          />
        ))}
      </div>
      <div class="mset-group">
        <Toggle
          icon={IconSpeakerOff}
          on={s.muted}
          testid="mute"
          label="Mute all sound"
          hint={s.muted ? 'Quiet: the volumes above wait as you left them' : 'Everything off with one switch'}
          set={(muted) => set({ muted })}
        />
      </div>
    </Section>
  );
}

function GameTab({ game }: { game: Game }) {
  const s = game.settings;
  const set = (patch: Partial<Settings>) => game.updateSettings(patch);
  // This city's seasons and weather as just chosen, shown until the sim's stats agree (a click would
  // otherwise flick back for a moment while the change goes through the worker).
  const [pending, setPending] = useState<{ seasons?: boolean; intensity?: WeatherIntensity }>({});
  const cityWeather = game.world.stats.weather;
  useEffect(() => {
    if (
      (pending.seasons === undefined || pending.seasons === cityWeather.seasons) &&
      (pending.intensity === undefined || pending.intensity === cityWeather.intensity) &&
      (pending.seasons !== undefined || pending.intensity !== undefined)
    )
      setPending({});
  });
  const inCity = game.mode === 'play';
  const teaches = inCity && game.tutorialMay;
  const begun = teaches && game.tutorialHere && s.tutorialStep >= 0;
  // Seasons and weather (M22): this city's (unless a scenario sets them), and new ones'.
  const w = { ...cityWeather, ...pending };
  const locked = inCity && game.world.stats.scenario?.status === 'playing';
  const weather = (patch: { seasons?: boolean; intensity?: WeatherIntensity }) => {
    set({
      ...(patch.seasons !== undefined ? { seasons: patch.seasons } : {}),
      ...(patch.intensity !== undefined ? { weather: patch.intensity } : {}),
    });
    if (inCity && !locked) {
      setPending((p) => ({ ...p, ...patch }));
      void game.dispatch({ type: 'setWeather', ...patch }).then((r) => {
        if (r.ok) return;
        setPending({});
        game.toast(r.reason, 'bad');
      });
    }
  };
  const sandbox = inCity && game.world.options.sandbox;
  const walking = walkSwitch(game);
  return (
    <>
      <Section>
        <div class="mset-head">
          <h3>What can happen</h3>
          <span>{inCity ? 'In this city, and new ones' : 'In new cities'}</span>
        </div>
        <div class="mset-group">
          <Toggle
            icon={IconTornado}
            on={inCity ? game.randomDisasters : s.disasters}
            testid="set-disasters"
            label="Random disasters"
            hint="Rare quakes, tornadoes, floods and meteors"
            set={(disasters) => {
              set({ disasters });
              if (inCity) game.setRandomDisasters(disasters);
            }}
          />
          <Toggle
            icon={IconVote}
            on={inCity ? game.world.stats.election !== null : s.elections}
            testid="set-elections"
            label="Elections"
            hint={sandbox ? 'Never in sandbox cities; on for new ones' : 'Every four years'}
            set={(elections) => {
              set({ elections });
              if (inCity && !sandbox)
                void game.dispatch({ type: 'setElections', on: elections }).then((r) => {
                  if (!r.ok) game.toast(r.reason, 'bad');
                });
            }}
          />
          <Toggle
            icon={IconLeaf}
            on={inCity ? w.seasons : s.seasons}
            testid="set-seasons"
            label="Seasons"
            hint={locked ? 'Locked: this scenario sets its own' : 'Winter snow, summer heat'}
            disabled={locked}
            set={(seasons) => weather({ seasons })}
          />
          <PickRow
            icon={IconCloud}
            label="Weather"
            hint={locked ? 'Locked: this scenario sets its own' : 'How rough it gets'}
            value={(inCity ? w.intensity : s.weather) as WeatherIntensity}
            options={[0, 1, 2, 3] as WeatherIntensity[]}
            name={(i) => INTENSITY_NAMES[i]}
            testid="weather-intensity"
            disabled={locked}
            onChange={(intensity) => weather({ intensity })}
          />
        </div>
      </Section>
      {walking && (
        <Section>
          <div class="mset-head">
            <h3>In the street</h3>
            <span>In this city only</span>
          </div>
          <div class="mset-group">
            <Toggle
              icon={IconWalk}
              on={game.stepInside}
              testid="set-walk"
              label="Step inside"
              hint={
                walking === 'hosts'
                  ? 'Walk, drive and go indoors as a person. The host chooses'
                  : 'Walk, drive and go indoors as a person'
              }
              disabled={walking === 'hosts'}
              set={(on) => game.setStepInside(on)}
            />
          </div>
        </Section>
      )}
      <Section title="Saving and recording">
        <div class="mset-group">
          <PickRow
            icon={IconClock}
            label="Autosave"
            hint="While you play, in a slot of its own"
            value={s.autosaveMinutes}
            options={AUTOSAVE_CHOICES}
            name={(m) => (m ? `${m} min` : 'Off')}
            testid="autosave"
            onChange={(autosaveMinutes) => set({ autosaveMinutes })}
          />
          <Toggle
            icon={IconFilm}
            on={s.timelapse}
            testid="set-timelapse"
            label="Record a timelapse"
            hint="Pictures of each city as it grows, kept on this device; the video is in City history"
            set={(timelapse) => set({ timelapse })}
          />
        </div>
      </Section>
      <Section title="Help">
        <div class="mset-group">
          <Toggle
            icon={IconBulb}
            on={s.tips}
            testid="set-tips"
            label="Tips for new mayors"
            hint="A short card when something new comes up"
            set={(tips) => set({ tips })}
          />
          <Toggle
            icon={IconSend}
            on={s.crashReports}
            testid="set-crash-reports"
            label="Send crash reports"
            hint="The error, the game’s version, browser and graphics; never names, cities, chat or what you type"
            set={(crashReports) => set({ crashReports })}
          />
        </div>
        {(teaches || s.seenTips.length > 0) && (
          <div class="mset-actions">
            {begun && s.tutorialAway && (
              <button
                class="mbtn small"
                data-testid="continue-tutorial"
                onClick={() => {
                  game.continueTutorial();
                  game.resume();
                }}
              >
                <IconBook />
                <span>Continue the tutorial</span>
              </button>
            )}
            {teaches && (
              <button
                class="mbtn small"
                data-testid="restart-tutorial"
                onClick={() => {
                  game.startTutorial();
                  game.resume();
                }}
              >
                <IconBook />
                <span>{begun ? 'Start the tutorial again' : 'Start the tutorial'}</span>
              </button>
            )}
            {s.seenTips.length > 0 && (
              <button
                class="mbtn small"
                data-testid="reset-tips"
                onClick={() => set({ seenTips: [], tips: true })}
              >
                <IconBulb />
                <span>Show all tips again</span>
              </button>
            )}
          </div>
        )}
      </Section>
    </>
  );
}

/** What each move on a trackpad or a mouse does, and by touch on a phone. */
const MOVES: [string, string][] = [
  ['Two fingers swiped', 'move'],
  ['Pinch, or a mouse’s wheel', 'zoom'],
  ['Option (Alt) or Shift and swipe', 'turn and tilt'],
];
const TOUCH_MOVES: [string, string][] = [
  ['One finger', 'move'],
  ['Pinch', 'zoom'],
  ['Twist', 'turn'],
  ['Two fingers up or down', 'tilt'],
];
const moves = (list: [string, string][], label: string) => (
  <ul class="mset-moves" aria-label={label}>
    {list.map(([how, what]) => (
      <li key={what}>
        <span>{how}</span> <strong>{what}</strong>
      </li>
    ))}
  </ul>
);

function Controls({ game }: { game: Game }) {
  const s = game.settings;
  const set = (patch: Partial<Settings>) => game.updateSettings(patch);
  // The interface's size while the slider moves: it takes hold on letting go, or the slider would
  // change size under the pointer as it's dragged.
  const [size, setSize] = useState<number | null>(null);
  const percent = size ?? Math.round(s.uiScale * 100);
  return (
    <>
      <Section title="Easy on the eyes">
        <div class="mset-group">
          <SliderRow
            icon={IconTextSize}
            label="Interface size"
            hint={
              <span
                class="mset-sample"
                style={{ fontSize: `${(0.8125 * percent) / Math.round(s.uiScale * 100)}rem` }}
              >
                Words this big
              </span>
            }
            value={percent}
            min={UI_SCALE.min * 100}
            max={UI_SCALE.max * 100}
            step={10}
            testid="ui-scale"
            onInput={setSize}
            onChange={(n) => {
              setSize(null);
              set({ uiScale: n / 100 });
            }}
          />
          <Toggle
            icon={IconEye}
            on={s.reduceFlashes}
            testid="reduce-flashes"
            label="Soften flashes"
            hint={SOFTEN_FLASHES_HINT}
            set={(reduceFlashes) => set({ reduceFlashes })}
          />
        </div>
      </Section>
      {isPhone() && <Section title="By touch">{moves(TOUCH_MOVES, 'Moving the view by touch')}</Section>}
      <Section title="Mouse and trackpad">
        <div class="mset-group">
          <PickRow
            icon={IconMouse}
            label="Pointing device"
            hint="Automatic works it out by itself"
            value={s.pointer}
            options={POINTER_DEVICES}
            name={(d) => (d === 'auto' ? 'Automatic' : d === 'mouse' ? 'Mouse' : 'Trackpad')}
            testid="pointer"
            onChange={(pointer) => set({ pointer })}
          />
          <Toggle
            icon={IconEdge}
            on={s.edgeScroll}
            testid="edge-scroll"
            label="Edge scrolling"
            hint="The view moves when the pointer touches the screen’s edge"
            set={(edgeScroll) => set({ edgeScroll })}
          />
          <Toggle
            icon={IconWalk}
            on={s.leftHanded}
            testid="left-handed"
            label="Left-handed in the street"
            hint="Down in your city by touch: the right thumb walks and the buttons are on the left"
            set={(leftHanded) => set({ leftHanded })}
          />
        </div>
        {moves(MOVES, 'Moving the view')}
      </Section>
    </>
  );
}

/** The left of a row: its picture, its name and a line about it. */
function RowText(p: { icon: Icon; label: string; hint?: ComponentChildren }) {
  const Pic = p.icon;
  return (
    <>
      <span class="mtoggle-icon" aria-hidden="true">
        <Pic />
      </span>
      <span class="mtoggle-text">
        <strong>{p.label}</strong>
        {p.hint && <small>{p.hint}</small>}
      </span>
    </>
  );
}

/** A setting with one of a few values, side by side. */
function PickRow<T extends string | number>(p: {
  icon: Icon;
  label: string;
  hint?: ComponentChildren;
  value: T;
  options: readonly T[];
  name: (v: T) => string;
  testid: string;
  disabled?: boolean;
  onChange: (v: T) => void;
}) {
  return (
    <div class={`mset-row ${p.disabled ? 'off' : ''}`}>
      <RowText icon={p.icon} label={p.label} hint={p.hint} />
      <div class="segmented" role="radiogroup" aria-label={p.label}>
        {p.options.map((o) => (
          <button
            key={String(o)}
            role="radio"
            aria-checked={p.value === o}
            class={p.value === o ? 'active' : ''}
            disabled={p.disabled}
            data-testid={`${p.testid}-${o}`}
            onClick={() => p.onChange(o)}
          >
            {p.name(o)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** A setting on a slider, its value beside it. */
function SliderRow(p: {
  icon: Icon;
  label: string;
  hint?: ComponentChildren;
  value: number;
  min: number;
  max: number;
  step: number;
  testid: string;
  disabled?: boolean;
  onInput: (v: number) => void;
  /** On letting go (or each press of an arrow key). */
  onChange?: (v: number) => void;
}) {
  return (
    <div class={`mset-row mset-slide ${p.disabled ? 'off' : ''}`}>
      <RowText icon={p.icon} label={p.label} hint={p.hint} />
      <span class="mset-slider">
        <Slider
          label={p.label}
          min={p.min}
          max={p.max}
          step={p.step}
          value={p.value}
          disabled={!!p.disabled}
          valueText={`${p.value}%`}
          testid={p.testid}
          onInput={p.onInput}
          {...(p.onChange ? { onChange: p.onChange } : {})}
        />
        <output>{p.value}%</output>
      </span>
    </div>
  );
}
