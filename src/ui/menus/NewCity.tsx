import { CLIMATES, PRESET_CLIMATE } from '../../data/climate';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { MAP_PRESETS, type MapPreset } from '../../data/world';
import { DIFFICULTY, type Difficulty } from '../../data/economy';
import { useGame } from '../hooks';
import { customSource, presetSource, type MapFacts } from '../../client/mapModel';
import {
  IconBook,
  IconCompass,
  IconDice,
  IconFolder,
  IconInfinity,
  IconSwords,
  IconTerrain,
  IconTornado,
  IconVote,
  IconWalk,
} from '../icons';
import { Choices, Field, MenuScreen, PickCard, Section, Toggle } from './kit';
import { MapFactsRow, MapStage, mapPicture } from './MapStage';
import { drawOwnMaps, ownMapPicture } from './mapPictures';
import { decodeMapFile, listMaps, newMapId, readMap, writeMap, type MapInfo } from '../../client/maps';
import { checkMap, type MapData } from '../../sim/terrain/customMap';
import { WAR_SCALES, WAR_SCALE_NAMES, type WarScale } from '../../data/war';
import { Segmented, randomName, randomSeed, useSlots } from './common';
import { goTo } from '../../client/goTo';
import { mapDoor, openFriendMap, strayMapCode } from '../../client/mapDoor';
import { keptWhile } from './keptWhile';
import { IconTicket } from './playIcons';

/** The land the four maps' cards show (the one picked is shown with the player's own code). */
const CARD_SEED = 'postcard';

/** What has been chosen, while a friend's map is looked for on the screen over this one. */
interface Chosen {
  name: string;
  preset: MapPreset;
  seed: string;
  difficulty: Difficulty;
  sandbox: boolean;
  disasters: boolean;
  elections: boolean;
  tutorial: boolean | null;
  walk: boolean;
  rivals: boolean;
  regionWar: boolean;
  regionScale: WarScale;
  mine: { id: string; map: MapData } | null;
}
const chosen = keptWhile<Chosen>('newGame');

export function NewGame() {
  const game = useGame();
  const [slots] = useSlots();
  const was = chosen.get();
  const [name, setName] = useState(() => was?.name ?? randomName());
  const [preset, setPreset] = useState<MapPreset>(was?.preset ?? 'river');
  const [seed, setSeed] = useState(() => was?.seed ?? randomSeed());
  const [difficulty, setDifficulty] = useState<Difficulty>(was?.difficulty ?? 'normal');
  const [sandbox, setSandbox] = useState(was?.sandbox ?? false);
  const [disasters, setDisasters] = useState(was?.disasters ?? game.settings.disasters);
  const [elections, setElections] = useState(was?.elections ?? game.settings.elections);
  const [tutorial, setTutorial] = useState<boolean | null>(was?.tutorial ?? null);
  // Going down into it as a person: on for every new city unless switched off; never remembered.
  const [walk, setWalk] = useState(was?.walk ?? true);
  // Rival neighbours (M34): off for every new city unless asked for; never remembered.
  const [rivals, setRivals] = useState(was?.rivals ?? false);
  // A new shared region's war rules (M34), when this city starts one.
  const [regionWar, setRegionWar] = useState(was?.regionWar ?? false);
  const [regionScale, setRegionScale] = useState<WarScale>(was?.regionScale ?? 'skirmish');
  // A map of the player's own (M24) instead of a generated one.
  const [maps, setMaps] = useState<MapInfo[]>([]);
  const [mine, setMine] = useState<{ id: string; map: MapData } | null>(was?.mine ?? null);
  const mapFile = useRef<HTMLInputElement>(null);
  const [facts, setFacts] = useState<MapFacts | null>(null);
  const [, drawn] = useState(0);
  // The tutorial is on by default for a first city.
  const tut = tutorial ?? slots?.length === 0;
  const refreshMaps = () =>
    void listMaps()
      .then((l) => setMaps(l.filter((m) => m.playable)))
      .catch(() => setMaps([]));
  useEffect(refreshMaps, []);
  // Their own maps have pictures too, as in the map editor.
  useEffect(
    () =>
      maps.length ? drawOwnMaps(maps, game.settings.quality !== 'low', () => drawn((n) => n + 1)) : undefined,
    [maps],
  );
  const code = seed.trim() || 'citybloom';
  const src = useMemo(
    () => (mine ? customSource(mine.id, mine.map) : presetSource(code, preset)),
    [code, preset, mine],
  );
  const picked = MAP_PRESETS.find((m) => m.id === preset)!;
  const cards = MAP_PRESETS.map((m) => ({ key: `card:${m.id}`, make: () => presetSource(CARD_SEED, m.id) }));
  const pickMap = (id: string) =>
    void readMap(id).then((map) => {
      if (map) setMine({ id, map });
    });
  // Back from a friend's map: it is the one picked.
  useEffect(() => {
    if (mapDoor.picked) pickMap(mapDoor.picked);
    mapDoor.picked = null;
  }, []);
  const friends = (code?: string) => {
    chosen.set(game, {
      // (Half a map's code isn't a land's.)
      ...{
        name,
        preset,
        seed: code ? randomSeed() : seed,
        difficulty,
        sandbox,
        disasters,
        elections,
        tutorial,
      },
      ...{ walk, rivals, regionWar, regionScale, mine },
    });
    openFriendMap(game, code);
  };
  const importMap = async (f: File) => {
    try {
      const map = decodeMapFile(new Uint8Array(await f.arrayBuffer()));
      const check = checkMap(map);
      const id = newMapId();
      await writeMap(id, map, check.ok);
      if (!check.ok) {
        game.toast(
          `“${map.name}” isn’t playable yet: ${check.problems[0]!.text} Open it in the map editor.`,
          'bad',
          7000,
        );
        return;
      }
      refreshMaps();
      setMine({ id, map });
    } catch (err) {
      game.toast(err instanceof Error ? err.message : 'That file could not be read', 'bad', 5000);
    }
  };
  const climate = mine ? mine.map.climate : PRESET_CLIMATE[preset];
  const start = () => {
    const q = new URLSearchParams({
      new: '1',
      name: name.trim() || randomName(),
      // (The land on show, whose code stands in for an empty box.)
      seed: code,
      preset,
      difficulty,
      sandbox: sandbox ? '1' : '0',
      disasters: disasters ? '1' : '0',
      elections: elections && !sandbox ? '1' : '0',
    });
    if (mine) q.set('map', mine.id);
    if (game.hostKind) q.set('host', game.hostKind);
    // Founded to bring into a shared region (M32).
    if (game.regionParam) for (const [k, v] of new URLSearchParams(game.regionParam)) q.set(k, v);
    if (tut && !sandbox) q.set('tutorial', '1');
    // Seen from above only: nobody goes down into this city as a person.
    if (!walk) q.set('walk', '0');
    // War (M34): rival neighbours for a city of its own; a region's war follows its host's rules.
    if (rivals && !game.regionParam) q.set('rivals', '1');
    if (regionWar && new URLSearchParams(game.regionParam ?? '').has('newregion')) {
      q.set('rwar', '1');
      q.set('rscale', regionScale);
    }
    game.updateSettings({ disasters, elections });
    goTo(`${location.pathname}?${q.toString()}`);
  };
  const region = game.regionParam ? new URLSearchParams(game.regionParam) : null;
  const sharing = game.hostKind
    ? game.hostKind === 'online'
      ? 'It opens in an online room for your friends.'
      : 'It opens shared from this browser for your friends.'
    : region?.has('newregion')
      ? 'It starts a shared region for your friends.'
      : region?.get('region')
        ? `It joins the region ${region.get('region')}.`
        : null;
  const town = name.trim() || 'the city';
  return (
    <MenuScreen
      icon={IconCompass}
      tint="blue"
      title="New city"
      note={sharing ? <span data-testid="new-sharing">{sharing}</span> : 'Pick your land, name your town.'}
      testid="new-game"
      size="l"
      class="newcity"
      back={() => game.closeScreen()}
      foot={
        <button class="mbtn primary" data-testid="new-start" onClick={start}>
          <span>{`Build ${town}`}</span>
        </button>
      }
    >
      <Section>
        <MapStage
          src={src}
          name={mine ? mine.map.name : picked.name}
          blurb={mine ? 'Your own map, from the map editor.' : picked.blurb}
          testid="map-preview"
          onFacts={setFacts}
          onShuffle={mine ? undefined : () => setSeed(randomSeed())}
          cards={cards}
          onPicture={() => drawn((n) => n + 1)}
        />
        <MapFactsRow facts={facts} climate={climate} />
        <p class="climate-note" data-testid="new-climate">
          <span class="phone-only">{mine ? 'Your own map, from the map editor.' : picked.blurb} </span>
          {CLIMATES[climate].name} climate: {CLIMATES[climate].blurb}
        </p>
        <div class="mrow">
          <h3>Pick your land</h3>
          <button class="mbtn quiet small" data-testid="newmap-file" onClick={() => mapFile.current?.click()}>
            <IconFolder />
            <span>Open a map…</span>
          </button>
          <button
            class="mbtn quiet small"
            data-testid="newmap-friend"
            title="Play a friend’s map: type the code they sent you"
            onClick={() => friends()}
          >
            <IconTicket />
            <span>A friend’s map</span>
          </button>
          <label class="mapcode" title="The same code gives the same map: send it to a mate">
            <span>{mine ? 'Map' : 'Map code'}</span>
            <input
              type="text"
              maxLength={24}
              value={mine ? mine.map.name : seed}
              disabled={!!mine}
              data-testid="new-seed"
              onInput={(e) => {
                const typed = (e.target as HTMLInputElement).value;
                // The code of a friend's map, typed where a land's goes.
                const map = strayMapCode(typed);
                if (map) return friends(map);
                setSeed(typed);
              }}
            />
          </label>
        </div>
        <div class="mpicks" role="group" aria-label="Maps">
          {MAP_PRESETS.map((m) => (
            <PickCard
              key={m.id}
              on={!mine && preset === m.id}
              title={m.name}
              picture={mapPicture(`card:${m.id}`)}
              testid={`preset-${m.id}`}
              onPick={() => {
                setMine(null);
                setPreset(m.id);
              }}
            />
          ))}
          {maps.map((m) => (
            <PickCard
              key={m.id}
              on={mine?.id === m.id}
              title={m.name}
              icon={IconTerrain}
              picture={ownMapPicture(m)}
              testid={`newmap-${m.id}`}
              onPick={() => pickMap(m.id)}
            />
          ))}
        </div>
        <input
          ref={mapFile}
          type="file"
          accept=".citymap"
          hidden
          data-testid="newmap-input"
          onChange={(e) => {
            const input = e.target as HTMLInputElement;
            const f = input.files?.[0];
            input.value = '';
            if (f) void importMap(f);
          }}
        />
      </Section>
      <div class="newcity-town">
        <Field label="Your town’s name">
          <input
            type="text"
            maxLength={40}
            autoComplete="off"
            value={name}
            data-testid="new-name"
            onInput={(e) => setName((e.target as HTMLInputElement).value)}
          />
          <button
            class="mbtn"
            title="Another name"
            aria-label="Another name"
            data-testid="new-name-dice"
            onClick={() => setName(randomName())}
          >
            <IconDice />
          </button>
        </Field>
        <Section title="How hard?">
          <Choices
            label="Difficulty"
            value={difficulty}
            testid="difficulty"
            onChange={setDifficulty}
            options={(['easy', 'normal', 'hard'] as Difficulty[]).map((d) => ({
              id: d,
              label: DIFFICULTY[d].name,
              note: `$${DIFFICULTY[d].funds.toLocaleString('en-US')}`,
            }))}
          />
          <small class="muted">
            {sandbox ? 'Money is no object in a sandbox.' : DIFFICULTY[difficulty].blurb}
          </small>
        </Section>
        <Section title="What can happen">
          <Toggle
            icon={IconTornado}
            label="Random disasters"
            hint="Rare quakes, tornadoes, floods and meteors"
            on={disasters}
            set={setDisasters}
            testid="new-disasters"
          />
          <Toggle
            icon={IconVote}
            label="Elections"
            hint="Every four years, won mostly on approval"
            on={elections && !sandbox}
            set={setElections}
            disabled={sandbox}
            testid="new-elections"
          />
          {region?.has('newregion') ? (
            <div class="new-region-war">
              <Toggle
                icon={IconSwords}
                label="War in the region"
                hint="Its cities raise forces and may fight; you can change it later"
                on={regionWar}
                set={setRegionWar}
                testid="new-region-war"
              />
              {regionWar && (
                <Segmented
                  value={regionScale}
                  options={WAR_SCALES}
                  label={(v) => WAR_SCALE_NAMES[v]}
                  testid="new-region-scale"
                  onChange={setRegionScale}
                />
              )}
              {regionWar && regionScale === 'total' && (
                <p class="muted" data-testid="new-region-total-note">
                  Total war brings the superweapons and the atom bomb with it; untick either in the Region
                  panel.
                </p>
              )}
            </div>
          ) : (
            <Toggle
              icon={IconSwords}
              label="Rival neighbours"
              hint={
                region
                  ? 'In a shared region, war follows its host’s rules'
                  : 'Towns nearby that arm, and in time fight'
              }
              on={rivals && !region}
              set={setRivals}
              disabled={!!region}
              testid="new-rivals"
              {...(region ? { title: 'In a shared region, war follows its host’s rules' } : {})}
            />
          )}
        </Section>
        <Section title="How you play">
          <Toggle
            icon={IconWalk}
            label="Step inside"
            hint="Be a person in your city: walk, drive, go indoors, ride the coasters"
            on={walk}
            set={setWalk}
            testid="new-walk"
          />
          <Toggle
            icon={IconBook}
            label="Tutorial"
            hint="Step by step to a working town"
            on={tut && !sandbox}
            set={setTutorial}
            disabled={sandbox}
            testid="new-tutorial"
          />
          <Toggle
            icon={IconInfinity}
            label="Sandbox"
            hint="Unlimited money, everything unlocked, no achievements"
            on={sandbox}
            set={setSandbox}
            testid="new-sandbox"
          />
        </Section>
      </div>
    </MenuScreen>
  );
}
