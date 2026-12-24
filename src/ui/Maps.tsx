import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { MAP_PRESETS, type MapPreset } from '../data/world';
import {
  decodeMapFile,
  deleteMap,
  downloadMap,
  listMaps,
  newMapId,
  readMap,
  writeMap,
  type MapInfo,
} from '../client/maps';
import { presetSource, type MapFacts } from '../client/mapModel';
import { checkMap } from '../sim/terrain/customMap';
import { useGame } from './hooks';
import { IconFolder, IconTerrain, IconTick, IconTrash } from './icons';
import { Empty, Field, MenuScreen, PickCard, Section } from './menus/kit';
import { MapFactsRow, MapStage, mapPicture } from './menus/MapStage';
import { randomSeed } from './menus/common';
import { FLAT_PRESET, drawOwnMaps, editorSource, flatSource, ownMapPicture } from './menus/mapPictures';
import { CardAsk, IconExport, savedAgo, useFileDrop, useFocusAfterDelete } from './menus/Saves';
import { goTo } from '../client/goTo';
import { openFriendMap, openShareMap } from '../client/mapDoor';
import { IconTicket } from './menus/playIcons';

/** The land the cards show, as on the new-city screen (the one picked is shown with the player's code). */
const CARD_SEED = 'postcard';
type Base = MapPreset | 'flat';
const BASES: { id: Base; name: string; blurb: string }[] = [
  ...MAP_PRESETS,
  { id: 'flat', name: 'Flat meadow', blurb: 'A blank sheet: no hills, water or woods.' },
];

/**
 * The map editor's front door (M24), from the main menu: start a new map (from a generated one,
 * or flat ground), carry on with one of your maps, share one as a file, or open a file.
 */
export function MapsScreen() {
  const game = useGame();
  const [maps, setMaps] = useState<MapInfo[] | null>(null);
  const [name, setName] = useState('My map');
  const [base, setBase] = useState<Base>('river');
  const [seed, setSeed] = useState(randomSeed);
  const [facts, setFacts] = useState<MapFacts | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const deleting = useFocusAfterDelete(
    maps,
    (m) => m.id,
    (id) => `maps-delete-${id}`,
  );
  const [, drawn] = useState(0);
  const file = useRef<HTMLInputElement>(null);
  const refresh = () =>
    void listMaps()
      .then(setMaps)
      .catch(() => setMaps([]));
  useEffect(refresh, []);
  useEffect(
    () =>
      maps?.length
        ? drawOwnMaps(maps, game.settings.quality !== 'low', () => drawn((n) => n + 1))
        : undefined,
    [maps],
  );
  const code = seed.trim() || 'citybloom';
  const src = useMemo(() => (base === 'flat' ? flatSource(code) : editorSource(code, base)), [code, base]);
  const picked = BASES.find((b) => b.id === base)!;
  const cards = BASES.map(({ id }) => ({
    key: `card:${id}`,
    make: () => (id === 'flat' ? flatSource(CARD_SEED) : presetSource(CARD_SEED, id)),
  }));
  const open = (q: Record<string, string>) => {
    goTo(`${location.pathname}?${new URLSearchParams(q).toString()}`);
  };
  const start = () =>
    open({
      editor: 'new',
      name: name.trim() || 'My map',
      seed: seed.trim() || randomSeed(),
      preset: base === 'flat' ? FLAT_PRESET : base,
      ...(base === 'flat' ? { flat: '1' } : {}),
    });
  const importFile = async (f: File) => {
    try {
      const map = decodeMapFile(new Uint8Array(await f.arrayBuffer()));
      await writeMap(newMapId(), map, checkMap(map).ok);
      game.toast(`Opened “${map.name}”.`, 'ok');
      refresh();
    } catch (err) {
      game.toast(err instanceof Error ? err.message : 'That file could not be read', 'bad', 5000);
    }
  };
  const over = useFileDrop((files) => void importFile(files[0]!));
  return (
    <MenuScreen
      icon={IconTerrain}
      tint="orange"
      title="Map editor"
      note="Sculpt hills, rivers and sea."
      testid="maps-screen"
      size="l"
      class={`mapsnew ${maps?.length ? 'has-maps' : ''}`}
      back={() => game.closeScreen()}
      foot={
        <button class="mbtn primary" data-testid="maps-new" onClick={start}>
          <span>Start a new map</span>
        </button>
      }
    >
      <Section class="mapsnew-land">
        <MapStage
          src={src}
          name={picked.name}
          blurb={picked.blurb}
          testid="maps-preview"
          onFacts={setFacts}
          onShuffle={base === 'flat' ? undefined : () => setSeed(randomSeed())}
          cards={cards}
          onPicture={() => drawn((n) => n + 1)}
        />
        <MapFactsRow facts={facts} climate={src.climate} />
        <div class={`mrow ${base === 'flat' ? 'bare' : ''}`}>
          <h3>Start from</h3>
          {base !== 'flat' && (
            <label class="mapcode" title="The same code gives the same land: send it to a mate">
              <span>Map code</span>
              <input
                type="text"
                maxLength={24}
                value={seed}
                data-testid="maps-seed"
                onInput={(e) => setSeed((e.target as HTMLInputElement).value)}
              />
            </label>
          )}
        </div>
        <div class="mpicks" role="group" aria-label="Land to start from">
          {BASES.map((b) => (
            <PickCard
              key={b.id}
              on={base === b.id}
              title={b.name}
              picture={mapPicture(`card:${b.id}`)}
              testid={`maps-base-${b.id}`}
              onPick={() => setBase(b.id)}
            />
          ))}
        </div>
      </Section>
      <div class="mapsnew-side">
        <Field label="Your map’s name">
          <input
            type="text"
            maxLength={40}
            value={name}
            data-testid="maps-name"
            onInput={(e) => setName((e.target as HTMLInputElement).value)}
          />
        </Field>
        <Section class="mapsnew-mine">
          <div class="mrow">
            <h3>Your maps</h3>
            <button
              class="mbtn quiet small"
              data-testid="maps-friend"
              title="Play a friend’s map: type the code they sent you"
              onClick={() => openFriendMap(game)}
            >
              <IconTicket />
              <span>A friend’s code</span>
            </button>
            <button
              class={`mbtn quiet small ${over ? 'over' : ''}`}
              data-testid="maps-import"
              title="Open a .citymap file, or drop one anywhere here"
              onClick={() => file.current?.click()}
            >
              <IconFolder />
              <span>{over ? 'Let go to open it' : 'Open a map file…'}</span>
            </button>
          </div>
          {maps === null ? null : maps.length === 0 ? (
            <div data-testid="maps-empty">
              <Empty icon={IconTerrain} title="No maps of your own yet">
                Make one here, or open one from a mate. Playable maps turn up on the new-city screen too.
              </Empty>
            </div>
          ) : (
            <ul class="mapcards" data-testid="maps-list">
              {maps.map((m) => (
                <li key={m.id} class="slot savecard" data-testid={`maps-item-${m.id}`}>
                  <div
                    class={`savecard-pic ${confirm === m.id ? '' : 'press'}`}
                    aria-hidden="true"
                    onClick={() => confirm !== m.id && open({ editor: m.id })}
                  >
                    {ownMapPicture(m) ? (
                      <img src={ownMapPicture(m)!} alt="" draggable={false} />
                    ) : (
                      <IconTerrain />
                    )}
                  </div>
                  <div class="savecard-side">
                    <div class="savecard-text">
                      <strong title={m.name}>{m.name}</strong>
                      <span class="savecard-facts">
                        <span class={m.playable ? 'ready' : 'draft'}>
                          {m.playable && <IconTick />}
                          {m.playable ? 'Playable' : 'Draft'}
                        </span>
                        <span>{savedAgo(m.savedAt)}</span>
                      </span>
                    </div>
                    <div class="slot-actions savecard-act">
                      {confirm === m.id ? (
                        <CardAsk
                          ask="Delete it for good? Cities on it keep their own copy."
                          yes="Delete"
                          yesTestid={`maps-delete-yes-${m.id}`}
                          asker={`maps-delete-${m.id}`}
                          onYes={() => {
                            deleting(m);
                            setConfirm(null);
                            void deleteMap(m.id).then(refresh);
                          }}
                          no={() => setConfirm(null)}
                        />
                      ) : (
                        <>
                          <button
                            class="mbtn go"
                            data-testid={`maps-edit-${m.id}`}
                            aria-label={`Edit ${m.name}`}
                            onClick={() => open({ editor: m.id })}
                          >
                            Edit
                          </button>
                          <span class="savecard-tools">
                            <button
                              class="mbtn quiet"
                              data-testid={`maps-share-${m.id}`}
                              title="Share this map: a short code for a friend to type"
                              aria-label={`Share ${m.name}`}
                              onClick={() => openShareMap(game, m.id)}
                            >
                              <IconTicket />
                              <span>Share</span>
                            </button>
                            <button
                              class="mbtn quiet"
                              data-testid={`maps-export-${m.id}`}
                              title="Export: a copy as a .citymap file"
                              aria-label={`Export ${m.name}`}
                              onClick={() => void readMap(m.id).then((map) => map && downloadMap(map))}
                            >
                              <IconExport />
                              <span>Export</span>
                            </button>
                            <button
                              class="mbtn quiet"
                              data-testid={`maps-delete-${m.id}`}
                              title="Delete this map"
                              aria-label={`Delete ${m.name}`}
                              onClick={() => setConfirm(m.id)}
                            >
                              <IconTrash />
                              <span>Delete</span>
                            </button>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
      <input
        ref={file}
        type="file"
        accept=".citymap"
        hidden
        data-testid="maps-file"
        onChange={(e) => {
          const input = e.target as HTMLInputElement;
          const f = input.files?.[0];
          if (f) void importFile(f);
          // The same file can be picked again.
          input.value = '';
        }}
      />
    </MenuScreen>
  );
}
