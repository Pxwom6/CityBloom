import { INTENSITY_NAMES, type WeatherIntensity } from '../../data/climate';
import { useEffect, useState } from 'preact/hooks';
import {
  AUTOSAVE_CHOICES,
  DRAW_DISTANCES,
  POINTER_DEVICES,
  QUALITIES,
  FPS_CAPS,
  UI_SCALE,
  type Settings,
} from '../../client/settings';
import { useGameUpdates } from '../hooks';
import { Check, Segmented } from './common';

const VOLUMES: [keyof Settings, string][] = [
  ['masterVolume', 'Master'],
  ['effectsVolume', 'Effects'],
  ['ambientVolume', 'Ambience'],
];

export function SettingsScreen() {
  const game = useGameUpdates(100);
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
  return (
    <div class="shell-card panel settings-screen" data-testid="settings-screen">
      <header>
        <h2>Settings</h2>
      </header>
      <div class="settings-grid">
        <section>
          <h3>Graphics</h3>
          <p class="settings-note" data-testid="graphics-auto">
            {game.graphicsCheck
              ? 'Checking what this device can draw smoothly…'
              : s.autoGraphics
                ? `Picked for this device: ${s.autoGraphics[0]!.toUpperCase()}${s.autoGraphics.slice(1)}.`
                : 'Chosen by hand.'}{' '}
            <button
              class="btn small"
              data-testid="graphics-recheck"
              disabled={!!game.graphicsCheck}
              title="Time a few seconds of drawing and pick the quality this device can hold"
              onClick={() => game.startGraphicsCheck()}
            >
              Check again
            </button>
          </p>
          <div class="field">
            <span>Quality</span>
            <Segmented
              value={s.quality}
              options={QUALITIES}
              label={(q) => q[0]!.toUpperCase() + q.slice(1)}
              testid="quality"
              onChange={(quality) => set({ quality })}
            />
            <small class="muted">
              Resolution, shadow detail and crowd sizes. Phone is the lightest: fewer trees, cars and people.
            </small>
          </div>
          <div class="field">
            <span>Frame rate</span>
            <Segmented
              value={s.fpsCap}
              options={FPS_CAPS}
              label={(f) => (f === 0 ? 'Screen' : `${f} fps`)}
              testid="fps-cap"
              onChange={(fpsCap) => set({ fpsCap })}
            />
            <small class="muted">30 frames a second keeps a phone cooler and its battery longer.</small>
          </div>
          <Check
            on={s.batterySaver}
            testid="battery-saver"
            label="Battery saver"
            hint="at most 30 frames a second, a lower resolution, and fewer still when nothing moves"
            set={(batterySaver) => set({ batterySaver })}
          />
          <div class="field">
            <span>Draw distance</span>
            <Segmented
              value={s.drawDistance}
              options={DRAW_DISTANCES}
              label={(d) => d[0]!.toUpperCase() + d.slice(1)}
              testid="draw"
              onChange={(drawDistance) => set({ drawDistance })}
            />
          </div>
          <Check on={s.shadows} testid="set-shadows" label="Shadows" set={(shadows) => set({ shadows })} />
          <Check
            on={s.tiltShift}
            testid="tilt-shift"
            label="Tilt-shift blur"
            hint="when zoomed in"
            set={(tiltShift) => set({ tiltShift })}
          />
          <Check
            on={s.reduceFlashes}
            testid="reduce-flashes"
            label="Soften flashes"
            hint="the atom bomb fades in place of a white flash, and the screen doesn’t shake"
            set={(reduceFlashes) => set({ reduceFlashes })}
          />
        </section>
        <section>
          <h3>Interface</h3>
          <label class="field">
            <span>
              Interface size <strong>{Math.round(s.uiScale * 100)}%</strong>
            </span>
            <input
              type="range"
              min={UI_SCALE.min * 100}
              max={UI_SCALE.max * 100}
              step={10}
              value={Math.round(s.uiScale * 100)}
              data-testid="ui-scale"
              onInput={(e) => set({ uiScale: Number((e.target as HTMLInputElement).value) / 100 })}
            />
          </label>
          <div class="field">
            <span>Pointing device</span>
            <Segmented
              value={s.pointer}
              options={POINTER_DEVICES}
              label={(d) => (d === 'auto' ? 'Automatic' : d === 'mouse' ? 'Mouse' : 'Trackpad')}
              testid="pointer"
              onChange={(pointer) => set({ pointer })}
            />
            <small class="muted">
              Trackpad: swipe with two fingers to pan, pinch to zoom, hold Option (Alt) or Shift while swiping
              to turn and tilt. A mouse wheel zooms.
            </small>
          </div>
          <Check
            on={s.edgeScroll}
            testid="edge-scroll"
            label="Edge scrolling"
            hint="pan when the pointer touches the screen edge"
            set={(edgeScroll) => set({ edgeScroll })}
          />
          <Check on={s.tips} testid="set-tips" label="Tips for new mayors" set={(tips) => set({ tips })} />
          {s.seenTips.length > 0 && (
            <button
              class="btn small"
              data-testid="reset-tips"
              onClick={() => set({ seenTips: [], tips: true })}
            >
              Show all tips again
            </button>
          )}
        </section>
        <section data-testid="sound-settings">
          <h3>Sound</h3>
          {VOLUMES.map(([key, name]) => (
            <label key={key} class="volume-row">
              <span>{name}</span>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={Math.round((s[key] as number) * 100)}
                disabled={s.muted}
                data-testid={`vol-${key}`}
                onInput={(e) => set({ [key]: Number((e.target as HTMLInputElement).value) / 100 })}
              />
              <span class="val">{Math.round((s[key] as number) * 100)}</span>
            </label>
          ))}
          <Check on={s.muted} testid="mute" label="Mute all sound" set={(muted) => set({ muted })} />
        </section>
        <section>
          <h3>Game</h3>
          <Check
            on={game.mode === 'play' ? game.randomDisasters : s.disasters}
            testid="set-disasters"
            label="Random disasters"
            hint={game.mode === 'play' ? 'in this city, and new ones' : 'in new cities'}
            set={(disasters) => {
              set({ disasters });
              if (game.mode === 'play') game.setRandomDisasters(disasters);
            }}
          />
          <Check
            on={game.mode === 'play' ? game.world.stats.election !== null : s.elections}
            testid="set-elections"
            label="Elections"
            hint={
              game.mode === 'play'
                ? game.world.options.sandbox
                  ? 'never in sandbox cities; on for new ones'
                  : 'in this city, and new ones'
                : 'in new cities'
            }
            set={(elections) => {
              set({ elections });
              if (game.mode === 'play' && !game.world.options.sandbox)
                void game.dispatch({ type: 'setElections', on: elections });
            }}
          />
          {(() => {
            // Seasons and weather (M22): this city's (unless a scenario sets them), and new ones'.
            const w = { ...cityWeather, ...pending };
            const inCity = game.mode === 'play';
            const locked = inCity && game.world.stats.scenario?.status === 'playing';
            const apply = (patch: { seasons?: boolean; intensity?: WeatherIntensity }) => {
              set({
                ...(patch.seasons !== undefined ? { seasons: patch.seasons } : {}),
                ...(patch.intensity !== undefined ? { weather: patch.intensity } : {}),
              });
              if (inCity && !locked) {
                setPending((p) => ({ ...p, ...patch }));
                void game.dispatch({ type: 'setWeather', ...patch }).then((r) => {
                  if (!r.ok) setPending({});
                });
              }
            };
            const hint = locked
              ? 'this scenario sets its own'
              : inCity
                ? 'in this city, and new ones'
                : 'in new cities';
            return (
              <>
                <Check
                  on={inCity ? w.seasons : s.seasons}
                  testid="set-seasons"
                  label="Seasons"
                  hint={`${hint}: winter snow, summer heat`}
                  disabled={locked}
                  set={(seasons) => apply({ seasons })}
                />
                <div class="field" title={`Weather ${hint}`}>
                  <span>Weather</span>
                  <Segmented
                    value={(inCity ? w.intensity : s.weather) as WeatherIntensity}
                    options={[0, 1, 2, 3] as WeatherIntensity[]}
                    label={(i) => INTENSITY_NAMES[i]}
                    testid="weather-intensity"
                    disabled={locked}
                    onChange={(intensity) => apply({ intensity })}
                  />
                </div>
              </>
            );
          })()}
          <div class="field">
            <span>Autosave</span>
            <Segmented
              value={s.autosaveMinutes}
              options={AUTOSAVE_CHOICES}
              label={(m) => (m ? `${m} min` : 'Off')}
              testid="autosave"
              onChange={(autosaveMinutes) => set({ autosaveMinutes })}
            />
          </div>
          <Check
            on={s.crashReports}
            testid="set-crash-reports"
            label="Send crash reports"
            hint="the error, the game’s version, browser and graphics; never names, cities, chat or what you type"
            set={(crashReports) => set({ crashReports })}
          />
          <Check
            on={s.timelapse}
            testid="set-timelapse"
            label="Record a timelapse"
            hint="small pictures of each city as it grows, kept on this device, for a video in City history"
            set={(timelapse) => set({ timelapse })}
          />
          {game.mode === 'play' && game.settings.tutorialStep >= 0 && game.settings.tutorialAway && (
            <button
              class="btn small"
              data-testid="continue-tutorial"
              onClick={() => {
                game.continueTutorial();
                game.resume();
              }}
            >
              Continue the tutorial
            </button>
          )}
          {game.mode === 'play' && (
            <button
              class="btn small"
              data-testid="restart-tutorial"
              onClick={() => {
                game.startTutorial();
                game.resume();
              }}
            >
              {game.settings.tutorialStep >= 0 ? 'Start the tutorial again' : 'Start the tutorial'}
            </button>
          )}
        </section>
      </div>
      <footer class="shell-actions">
        <button class="btn active" data-testid="shell-back" onClick={() => game.closeScreen()}>
          Done
        </button>
      </footer>
    </div>
  );
}
