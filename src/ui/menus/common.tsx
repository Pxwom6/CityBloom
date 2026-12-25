import { isIOS } from '../../client/platform';
import { deviceMemory, tooBigFor } from '../../client/memoryBudget';
import { currentDevice } from '../../client/graphicsCheck';
import { type Game } from '../../game';
import { weekName } from './ChallengeCard';
import { useEffect, useState } from 'preact/hooks';
import { dateOf, formatDate } from '../../sim/time';
import {
  cityNameOf,
  fromNewer,
  saveAccept,
  importSaveFile,
  listSlots,
  newSlotId,
  writeSlot,
  type SlotInfo,
} from '../../client/saves';
import { useGame } from '../hooks';
import { reportProblem } from '../../client/reports';
import { goTo } from '../../client/goTo';

const NAME_A = ['Ash', 'Bram', 'Clover', 'Elm', 'Fern', 'Glen', 'Hazel', 'Juniper', 'Kestrel', 'Linden'];

const NAME_B = ['Marsh', 'Oak', 'Pine', 'Rowan', 'Sorrel', 'Thistle', 'Willow', 'Yarrow', 'Alder', 'Birch'];

const NAME_END = ['ford', 'brook', 'field', 'vale', 'bury', 'haven', 'wick', 'ton', 'mere', 'dale'];

export function randomName(): string {
  const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]!;
  return `${pick(Math.random() < 0.5 ? NAME_A : NAME_B)}${pick(NAME_END)}`;
}

export function randomSeed(): string {
  return Math.floor(Math.random() * 36 ** 6)
    .toString(36)
    .padStart(6, '0');
}

export function ago(iso: string): string {
  const s = (Date.now() - Date.parse(iso)) / 1000;
  if (!Number.isFinite(s)) return '';
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86_400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString();
}

const goToSlot = (slot: string) => goTo(`${location.pathname}?load=${encodeURIComponent(slot)}`);

/**
 * A city too big for this phone (M49), waiting for the player to say whether to open it anyway (the
 * BigCityCard). A module-level signal, so any screen's Load or Continue can ask.
 */
let bigCity: { slot: string; name: string; population: number } | null = null;

const bigCityListeners = new Set<() => void>();

function askBigCity(v: typeof bigCity): void {
  bigCity = v;
  for (const f of bigCityListeners) f();
}

/** Open a saved city, asking first if it's too big for this phone or tablet (M49). */
export const openSlot = (slot: string, info?: { cityName: string; population: number }) => {
  if (info && tooBigFor(info.population, currentDevice(), deviceMemory())) {
    askBigCity({ slot, name: info.cityName, population: info.population });
    return;
  }
  goToSlot(slot);
};

/** "This city is big for this phone": open it anyway, or not now (M49). */
export function BigCityCard() {
  const [, redraw] = useState(0);
  useEffect(() => {
    const f = () => redraw((n) => n + 1);
    bigCityListeners.add(f);
    return () => void bigCityListeners.delete(f);
  }, []);
  const b = bigCity;
  if (!b) return null;
  return (
    <div class="modal-backdrop" data-testid="big-city-card">
      <div class="modal panel">
        <h2>A big city for this {currentDevice() === 'tablet' ? 'tablet' : 'phone'}</h2>
        <p>
          {b.name} has {b.population.toLocaleString('en-US')} residents. Phones close a page that uses too
          much memory, and a city this size may run slowly or close. Your saves are safe either way.
        </p>
        <div class="modal-actions">
          <button class="btn" data-testid="big-city-cancel" onClick={() => askBigCity(null)}>
            Not now
          </button>
          <button
            class="btn active"
            data-testid="big-city-open"
            onClick={() => {
              askBigCity(null);
              goToSlot(b.slot);
            }}
          >
            Open it anyway
          </button>
        </div>
      </div>
    </div>
  );
}

/** Saved cities, newest first (null while loading). */
export function useSlots(): [SlotInfo[] | null, () => void] {
  const [slots, setSlots] = useState<SlotInfo[] | null>(null);
  const refresh = () =>
    void listSlots()
      .then(setSlots)
      .catch(() => setSlots([]));
  useEffect(refresh, []);
  return [slots, refresh];
}

export function SlotLine({ s, city = true }: { s: SlotInfo; city?: boolean }) {
  return (
    <span class="slot-meta">
      {/* A weekly challenge city (M44) says so, and whether its challenge is over. */}
      {s.challenge && (
        <span class="slot-tag" data-testid="slot-challenge">
          {`Challenge · ${weekName(s.challenge.week)}${s.challenge.done ? ', finished' : ''} · `}
        </span>
      )}
      {city && `${s.cityName} · `}
      {s.population.toLocaleString('en-US')} residents · {formatDate(dateOf(s.tick))} · {ago(s.savedAt)}
    </span>
  );
}

/** A picker for one of a few values. */
export function Segmented<T extends string | number>(props: {
  value: T;
  options: readonly T[];
  label: (v: T) => string;
  testid: string;
  onChange: (v: T) => void;
  disabled?: boolean;
}) {
  return (
    <div class="segmented" role="radiogroup">
      {props.options.map((o) => (
        <button
          key={String(o)}
          role="radio"
          aria-checked={props.value === o}
          class={props.value === o ? 'active' : ''}
          disabled={props.disabled}
          data-testid={`${props.testid}-${o}`}
          onClick={() => props.onChange(o)}
        >
          {props.label(o)}
        </button>
      ))}
    </div>
  );
}

/** A first city with the first-city tutorial, on the new-city screen's defaults (Menu tidy). */
export function startTutorialCity(game: Game): void {
  const q = new URLSearchParams({
    new: '1',
    name: randomName(),
    seed: randomSeed(),
    preset: 'river',
    difficulty: 'normal',
    sandbox: '0',
    disasters: game.settings.disasters ? '1' : '0',
    elections: game.settings.elections ? '1' : '0',
    tutorial: '1',
  });
  goTo(`${location.pathname}?${q.toString()}`);
}

/** Hidden file input: imports a save into its own slot and opens it. */

export function ImportInput({ inputRef }: { inputRef: { current: HTMLInputElement | null } }) {
  const game = useGame();
  return (
    <input
      ref={inputRef}
      type="file"
      accept={saveAccept(isIOS())}
      style={{ display: 'none' }}
      data-testid="import-file"
      onChange={async (e) => {
        const input = e.target as HTMLInputElement;
        const f = input.files?.[0];
        if (!f) return;
        // (The same file chosen again, once there is room for it, say, is a choice too.)
        input.value = '';
        let read = false;
        try {
          const s = await importSaveFile(f);
          // (Kept, it was the main menu's Continue, and couldn't open.)
          if (fromNewer(s)) {
            game.toast(
              'That city was saved by a newer version of the game. Reload the page to update, then bring it in again.',
              'bad',
              9000,
            );
            return;
          }
          read = true;
          const slot = newSlotId();
          openSlot(slot, await writeSlot(slot, s, `${cityNameOf(s.meta)} (imported)`));
        } catch (err) {
          reportProblem('load', err, { message: 'An imported file wouldn’t open' });
          game.toast(
            read
              ? 'That city couldn’t be kept: this browser may be out of room for saves.'
              : 'That file isn’t a Citybloom city.',
            'bad',
            6000,
          );
        }
      }}
    />
  );
}

export function Check(props: {
  on: boolean;
  testid: string;
  label: string;
  hint?: string;
  set: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label class="check">
      <input
        type="checkbox"
        checked={props.on}
        disabled={props.disabled}
        data-testid={props.testid}
        onChange={(e) => props.set((e.target as HTMLInputElement).checked)}
      />
      <span>
        {props.label} {props.hint && <small class="muted">{props.hint}</small>}
      </span>
    </label>
  );
}
