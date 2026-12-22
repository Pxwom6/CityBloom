import type { ComponentChildren, JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { deleteSlot, exportSave, newSlotId, readSlot, type SlotInfo } from '../../client/saves';
import { seasonOf, type Season } from '../../data/climate';
import { dateOf, formatDate, formatMonth } from '../../sim/time';
import { weekName } from '../Challenge';
import { useGame } from '../hooks';
import {
  IconFolder,
  IconHouse,
  IconInstall,
  IconLeaf,
  IconSnow,
  IconSun,
  IconTrash,
  IconTree,
  IconTrophy,
} from '../icons';
import { cityPicture, type CityLook } from './cityPicture';
import { ImportInput, openSlot, useSlots } from './common';
import { Empty, Field, MenuScreen, Section } from './kit';

/** When something was saved, as people say it. */
export function savedAgo(iso: string, now = Date.now()): string {
  const s = (now - Date.parse(iso)) / 1000;
  if (!Number.isFinite(s)) return '';
  if (s < 90) return 'just now';
  if (s < 3570) return `${Math.round(s / 60)} min ago`;
  if (s < 86_400) return `${Math.max(1, Math.floor(s / 3600))} h ago`;
  if (s < 172_800) return 'yesterday';
  if (s < 604_800) return `${Math.floor(s / 86_400)} days ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Out of the box: a city or a map to a file of its own. */
export const IconExport = (p: JSX.SVGAttributes<SVGSVGElement>) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    {...p}
  >
    <path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 14v4a2 2 0 002 2h10a2 2 0 002-2v-4" />
  </svg>
);

const SEASON_ICON: Record<Season, typeof IconSun> = {
  spring: IconLeaf,
  summer: IconSun,
  autumn: IconTree,
  winter: IconSnow,
};

/** How many live there, and the date in the city. */
function CityFacts({ s }: { s: CityLook }) {
  const date = dateOf(s.tick);
  const Sky = SEASON_ICON[seasonOf(date.month)];
  return (
    <span class="savecard-facts">
      <span>
        <IconHouse />
        {s.population === 1 ? '1 resident' : `${s.population.toLocaleString('en-US')} residents`}
      </span>
      <span title={formatDate(date)}>
        <Sky />
        {formatMonth(s.tick)}
      </span>
    </span>
  );
}

/**
 * A saved city: its picture (`cityPicture.ts`: the same name is always the same town, as big as the save
 * says), what it's called, how it was doing, and what can be done with it. The first of a list is `big`.
 */
function SaveCard(p: { s: SlotInfo; big?: boolean; onPicture?: () => void; children: ComponentChildren }) {
  const { s } = p;
  // The game's own saves go by the city's name, and say on the picture what they are.
  const own = s.slot === 'auto' || s.slot === 'quick' || (s.slot === 'challenge' && !!s.challenge);
  const title = own ? s.cityName : s.label;
  return (
    <li class={`slot savecard ${p.big ? 'big' : ''}`} data-testid={`slot-${s.slot}`}>
      <div class={`savecard-pic ${p.onPicture ? 'press' : ''}`} aria-hidden="true" onClick={p.onPicture}>
        <img src={cityPicture(s, p.big ? 'wide' : 'card')} alt="" draggable={false} />
      </div>
      <div class="savecard-text">
        {(s.challenge || own) && (
          <span class="savecard-tags">
            {/* A weekly challenge city (M44) says so, and whether its challenge is over. */}
            {s.challenge && (
              <span class="slot-tag trophy" data-testid="slot-challenge">
                <IconTrophy />
                {`Challenge · ${weekName(s.challenge.week)}`}
              </span>
            )}
            {s.challenge?.done && <span class="slot-tag">Finished</span>}
            {(s.slot === 'auto' || s.slot === 'quick') && <span class="slot-tag">{s.label}</span>}
          </span>
        )}
        <strong title={title}>{title}</strong>
        {!title.includes(s.cityName) && <span class="savecard-city">{s.cityName}</span>}
        <CityFacts s={s} />
        <small>Saved {savedAgo(s.savedAt)}</small>
      </div>
      <div class="slot-actions savecard-act">{p.children}</div>
    </li>
  );
}

/**
 * "Are you sure?", in place of a card's buttons. The way back has the keyboard, and gives it back to the
 * button that asked (`asker`, its test id) when it's taken.
 */
export function CardAsk(p: {
  ask: string;
  yes: string;
  yesTestid: string;
  onYes: () => void;
  no: () => void;
  asker: string;
}) {
  const no = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    no.current?.focus({ preventScroll: true });
    no.current?.closest('li')?.scrollIntoView({ block: 'nearest' });
  }, []);
  return (
    <div class="savecard-ask" role="group" aria-label={p.ask}>
      <span>{p.ask}</span>
      <button class="mbtn danger" data-testid={p.yesTestid} onClick={p.onYes}>
        {p.yes}
      </button>
      <button
        class="mbtn"
        ref={no}
        onClick={() => {
          const card = no.current?.closest('li');
          p.no();
          requestAnimationFrame(() =>
            card?.querySelector<HTMLElement>(`[data-testid="${p.asker}"]`)?.focus({ preventScroll: true }),
          );
        }}
      >
        Cancel
      </button>
    </div>
  );
}

/** The saves as cards, newest first; grey cards while they're being read. */
function SaveCards(p: { slots: SlotInfo[] | null; children: (s: SlotInfo, i: number) => ComponentChildren }) {
  if (p.slots === null)
    return (
      <div class="savecards waiting" aria-busy="true" aria-label="Loading your cities">
        <span class="big" />
        <span />
        <span />
        <span />
      </div>
    );
  return (
    <ul class="savecards" data-testid="slot-list">
      {p.slots.map(p.children)}
    </ul>
  );
}

/** Files dragged over the page while a screen is up, and dropped anywhere on it. Says when one is over it. */
export function useFileDrop(take: (files: FileList) => void): boolean {
  const [over, setOver] = useState(false);
  const latest = useRef(take);
  latest.current = take;
  useEffect(() => {
    const files = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files');
    const onOver = (e: DragEvent) => {
      if (!files(e)) return;
      e.preventDefault();
      setOver(true);
    };
    const onLeave = (e: DragEvent) => {
      if (!e.relatedTarget) setOver(false);
    };
    const onDrop = (e: DragEvent) => {
      if (!files(e)) return;
      e.preventDefault();
      setOver(false);
      if (e.dataTransfer!.files.length) latest.current(e.dataTransfer!.files);
    };
    window.addEventListener('dragover', onOver);
    window.addEventListener('dragleave', onLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragover', onOver);
      window.removeEventListener('dragleave', onLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, []);
  return over;
}

export function SaveScreen() {
  const game = useGame();
  const [slots, refresh] = useSlots();
  const [label, setLabel] = useState(game.world.stats.cityName);
  const [confirm, setConfirm] = useState<string | null>(null);
  const save = async (slot: string, name: string) => {
    if (await game.saveTo(slot, name)) {
      refresh();
      game.closeScreen();
    }
  };
  const { cityName, population, tick } = game.world.stats;
  const now = { cityName, population, tick };
  const others = slots?.filter((s) => s.slot !== 'auto') ?? null;
  return (
    <MenuScreen
      icon={IconInstall}
      tint="blue"
      title="Save city"
      testid="save-screen"
      size="l"
      class="saves"
      back={() => game.closeScreen()}
      foot={
        <button
          class="mbtn primary"
          data-testid="save-new"
          disabled={game.saving}
          onClick={() => void save(newSlotId(), label)}
        >
          <span>{game.saving ? 'Saving…' : 'Save as new'}</span>
        </button>
      }
    >
      <div class="savenow">
        <div class="savecard-pic" aria-hidden="true">
          <img src={cityPicture(now, 'wide')} alt="" draggable={false} />
        </div>
        <div class="savenow-text">
          <Field label="Name this save">
            <input
              type="text"
              maxLength={40}
              value={label}
              data-testid="save-name"
              onInput={(e) => setLabel((e.target as HTMLInputElement).value)}
              onKeyDown={(e) => e.key === 'Enter' && void save(newSlotId(), label)}
            />
          </Field>
          <CityFacts s={now} />
        </div>
      </div>
      {(others === null || others.length > 0) && (
        <Section title="Or save over an old one">
          <SaveCards slots={others}>
            {(s) => (
              <SaveCard key={s.slot} s={s}>
                {confirm === s.slot ? (
                  <CardAsk
                    ask="Replace it?"
                    yes="Overwrite"
                    yesTestid={`overwrite-yes-${s.slot}`}
                    onYes={() => void save(s.slot, s.label)}
                    asker={`overwrite-${s.slot}`}
                    no={() => setConfirm(null)}
                  />
                ) : (
                  <button
                    class="mbtn go"
                    data-testid={`overwrite-${s.slot}`}
                    aria-label={`Overwrite ${s.label}`}
                    onClick={() => setConfirm(s.slot)}
                  >
                    Overwrite
                  </button>
                )}
              </SaveCard>
            )}
          </SaveCards>
        </Section>
      )}
    </MenuScreen>
  );
}

/** A meadow with a flag in it, where the first city will be. */
const FirstCity = () => (
  <img
    src={cityPicture({ cityName: 'Citybloom', population: 0, tick: 0 }, 'wide')}
    alt=""
    draggable={false}
  />
);

export function LoadScreen() {
  const game = useGame();
  const [slots, refresh] = useSlots();
  const [confirm, setConfirm] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  // A dropped file goes in by the same door as a chosen one.
  const over = useFileDrop((files) => {
    if (!file.current) return;
    file.current.files = files;
    file.current.dispatchEvent(new Event('change', { bubbles: true }));
  });
  const playing = game.mode === 'play';
  return (
    <MenuScreen
      icon={IconFolder}
      tint="blue"
      title="Load city"
      {...(playing ? { note: 'The city you’re playing closes: save it first to keep it.' } : {})}
      testid="load-screen"
      size="l"
      class="saves"
      back={() => game.closeScreen()}
      foot={
        <div class={`dropin ${over ? 'over' : ''}`}>
          <span class="dropin-icon" aria-hidden="true">
            <IconFolder />
          </span>
          <span class="dropin-text">
            <strong>{over ? 'Let go to open it' : 'Drop a .citybloom file here to open it'}</strong>
            <small data-testid="saves-note">
              Cities are saved in this browser. Export one to keep a copy or play it on another device.
            </small>
          </span>
          <button class="mbtn" data-testid="load-import" onClick={() => file.current?.click()}>
            <span>Import a file…</span>
          </button>
        </div>
      }
    >
      {slots?.length === 0 ? (
        <Empty icon={FirstCity} title="Your first city starts here">
          {playing
            ? 'Save this one and it turns up here.'
            : 'It saves itself as you play, and waits for you here.'}
          {!playing && (
            <button class="mbtn primary" data-testid="load-first" onClick={() => game.openScreen('newGame')}>
              Start a city
            </button>
          )}
        </Empty>
      ) : (
        <SaveCards slots={slots}>
          {(s, i) => (
            <SaveCard key={s.slot} s={s} big={i === 0} onPicture={() => openSlot(s.slot, s)}>
              {confirm === s.slot ? (
                <CardAsk
                  ask="Delete it for good?"
                  yes="Delete"
                  yesTestid={`delete-yes-${s.slot}`}
                  asker={`delete-${s.slot}`}
                  onYes={async () => {
                    await deleteSlot(s.slot);
                    setConfirm(null);
                    refresh();
                  }}
                  no={() => setConfirm(null)}
                />
              ) : (
                <>
                  <button
                    class={`mbtn go ${i === 0 ? 'primary' : ''}`}
                    data-testid={`load-${s.slot}`}
                    aria-label={`Load ${s.label === s.cityName ? s.label : `${s.label}, ${s.cityName}`}`}
                    onClick={() => openSlot(s.slot, s)}
                  >
                    Load
                  </button>
                  <button
                    class="mbtn quiet"
                    data-testid={`export-${s.slot}`}
                    title="Export: a copy as a .citybloom file"
                    aria-label={`Export ${s.label}`}
                    onClick={async () => {
                      const save = await readSlot(s.slot);
                      if (save && (await exportSave(save)) !== 'cancelled') game.backedUp();
                    }}
                  >
                    <IconExport />
                    <span>Export</span>
                  </button>
                  <button
                    class="mbtn quiet"
                    data-testid={`delete-${s.slot}`}
                    title="Delete this save"
                    aria-label={`Delete ${s.label}`}
                    onClick={() => setConfirm(s.slot)}
                  >
                    <IconTrash />
                    <span>Delete</span>
                  </button>
                </>
              )}
            </SaveCard>
          )}
        </SaveCards>
      )}
      <ImportInput inputRef={file} />
    </MenuScreen>
  );
}
