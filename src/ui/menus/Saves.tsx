import { useRef, useState } from 'preact/hooks';
import { deleteSlot, exportSave, newSlotId, readSlot, type SlotInfo } from '../../client/saves';
import { useGame } from '../hooks';
import { ImportInput, SlotLine, openSlot, useSlots } from './common';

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
  return (
    <div class="shell-card panel slots-screen" data-testid="save-screen">
      <header>
        <h2>Save city</h2>
      </header>
      <div class="save-new">
        <input
          type="text"
          maxLength={40}
          value={label}
          data-testid="save-name"
          aria-label="Save name"
          onInput={(e) => setLabel((e.target as HTMLInputElement).value)}
          onKeyDown={(e) => e.key === 'Enter' && void save(newSlotId(), label)}
        />
        <button
          class="btn active"
          data-testid="save-new"
          disabled={game.saving}
          onClick={() => void save(newSlotId(), label)}
        >
          Save as new
        </button>
      </div>
      <SlotList
        slots={slots?.filter((s) => s.slot !== 'auto') ?? null}
        empty="No saves yet."
        actions={(s) =>
          confirm === s.slot ? (
            <>
              <span class="muted">Replace it?</span>
              <button
                class="btn active"
                data-testid={`overwrite-yes-${s.slot}`}
                onClick={() => void save(s.slot, s.label)}
              >
                Overwrite
              </button>
              <button class="btn" onClick={() => setConfirm(null)}>
                Cancel
              </button>
            </>
          ) : (
            <button class="btn" data-testid={`overwrite-${s.slot}`} onClick={() => setConfirm(s.slot)}>
              Overwrite
            </button>
          )
        }
      />
      <footer class="shell-actions">
        <button class="btn" data-testid="shell-back" onClick={() => game.closeScreen()}>
          Back
        </button>
      </footer>
    </div>
  );
}

function SlotList(props: {
  slots: SlotInfo[] | null;
  empty: string;
  actions: (s: SlotInfo) => preact.ComponentChildren;
}) {
  if (props.slots === null) return <div class="slot-list muted">Loading…</div>;
  if (!props.slots.length) return <div class="slot-list empty muted">{props.empty}</div>;
  return (
    <ul class="slot-list" data-testid="slot-list">
      {props.slots.map((s) => (
        <li key={s.slot} class="slot" data-testid={`slot-${s.slot}`}>
          <div class="slot-text">
            <strong>{s.label}</strong>
            <SlotLine s={s} city={s.label !== s.cityName} />
          </div>
          <div class="slot-actions">{props.actions(s)}</div>
        </li>
      ))}
    </ul>
  );
}

export function LoadScreen() {
  const game = useGame();
  const [slots, refresh] = useSlots();
  const [confirm, setConfirm] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  return (
    <div class="shell-card panel slots-screen" data-testid="load-screen">
      <header>
        <h2>Load city</h2>
        {game.mode === 'play' && (
          <span class="muted">The city you're playing closes: save it first to keep it.</span>
        )}
      </header>
      <SlotList
        slots={slots}
        empty="No saved cities yet. Start a new one, or import a .citybloom file."
        actions={(s) =>
          confirm === s.slot ? (
            <>
              <span class="muted">Delete it?</span>
              <button
                class="btn danger"
                data-testid={`delete-yes-${s.slot}`}
                onClick={async () => {
                  await deleteSlot(s.slot);
                  setConfirm(null);
                  refresh();
                }}
              >
                Delete
              </button>
              <button class="btn" onClick={() => setConfirm(null)}>
                Cancel
              </button>
            </>
          ) : (
            <>
              <button class="btn active" data-testid={`load-${s.slot}`} onClick={() => openSlot(s.slot, s)}>
                Load
              </button>
              <button
                class="btn"
                data-testid={`export-${s.slot}`}
                title="Download as a .citybloom file"
                onClick={async () => {
                  const save = await readSlot(s.slot);
                  if (save && (await exportSave(save)) !== 'cancelled') game.backedUp();
                }}
              >
                Export
              </button>
              <button class="btn" data-testid={`delete-${s.slot}`} onClick={() => setConfirm(s.slot)}>
                Delete
              </button>
            </>
          )
        }
      />
      <p class="settings-note" data-testid="saves-note">
        Cities are saved in this browser. To keep a copy elsewhere or play one on another device, Export it,
        then Import it there.
      </p>
      <footer class="shell-actions">
        <button class="btn" data-testid="shell-back" onClick={() => game.closeScreen()}>
          Back
        </button>
        <button class="btn" data-testid="load-import" onClick={() => file.current?.click()}>
          Import from file…
        </button>
      </footer>
      <ImportInput inputRef={file} />
    </div>
  );
}
