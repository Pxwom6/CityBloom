import { clearAlive, takeAlive } from './client/alive';
import { installInputKind, installPageGestures, installTouch } from './ui/touch';
import { installBackGuard } from './client/backGuard';
import { render, h } from 'preact';
import './ui/styles/main.css';
import './ui/styles/menus.css';
import './ui/styles/menus/start.css';
import './ui/styles/menus/mapshare.css';
import './ui/styles/menus/scenarios.css';
import './ui/styles/menus/friends.css';
import './ui/styles/menus/settings.css';
import './ui/styles/menus/challenge.css';
import './ui/styles/menus/main.css';
import { BUILD_ID, GAME_TITLE, IS_TEST_BUILD } from './config';
import { SimClient } from './client/simClient';
import { ClientWorld } from './client/world';
import { GameRenderer } from './render/renderer';
import { Game, localFlag } from './game';
import { App } from './ui/App';
import { MAP_PRESETS, MAP_SIZE, type MapPreset } from './data/world';
import { SCENARIO } from './data/scenarios';
import { cleanLooks } from './data/looks';
import { decodeSave, fromNewer, latestOf, openSave, readSlot } from './client/saves';
import { goTo } from './client/goTo';
import { loadBattle, loadTown } from './client/battles';
import { BATTLE_V4 } from './sim/battle/types';
import { newMapId, readMap, writeMap } from './client/maps';
import { MapEditor } from './client/editor';
import { isZoo } from './sim/world/zooPlan';
import { openFriendMap } from './client/mapDoor';
import { mapFromGenerator, type MapData } from './sim/terrain/customMap';
import { AudioEngine } from './audio/engine';
import { loadSettings } from './client/settings';
import { designs, loadModels, whenModelsCome } from './client/models';
import { likelyWorn, Looks, worn } from './render/buildingLooks';
import { justUpdated } from './client/pwa';
import { AppInstall } from './client/install';
import type { Difficulty, GameOptions } from './sim/state';
import type { SaveFile } from './sim/save';
import type { Snapshot } from './sim/protocol';
import { Multiplayer } from './net/multiplayer';
import type { SimDriver } from './net/driver';
import { loadProfile, regionRejoin, storedProfile } from './client/profile';
import { askName } from './ui/JoinPrompt';
import { PANELS, SCREENS, WAR } from './ui/parts';
import { DRESSING, dressedUp } from './render/dress';
import { FESTIVALS, FestivalShow } from './render/festivalShow';
import { SILLY_PICTURE, SillyShow } from './render/sillyShow';
import { PARK_PART, ParkShow } from './render/parkShow';
import { WAR_PICTURE } from './render/warScene';
import { WORDS } from './client/paperType';
import { menuSubFromHistory } from './ui/Shell';
import { NotDownloaded, bootProblem } from './client/bootProblem';
import { Later } from './client/later';
import { wearKeptLooks } from './client/looksWorn';
import { notOpened } from './client/notOpened';
import { townPose } from './client/townPose';
import type { CameraPose, CameraPresetName } from './render/camera';
import { cityInMatch, planMatch, type MatchPlan } from './client/matchBoot';
import { cityInRoom, isAutosave, openedCity } from './client/autosave';
import { onNow } from './client/lifeNotices';
import { relayUrl, signalling } from './net/multiplayer';
import { runFrames } from './client/frameLoop';
import { webSocketLink, type Link } from './net/link';
import { VisitLine } from './net/streetLine';
import { p2pConnect } from './net/p2p';
import { fetchCitySave } from './net/regionLink';
import { codeKind, formatInvite, inviteProblem, parseInvite, type Invite } from '../relay/protocol';
import { WAR_SCALES, foundingRules, type WarScale } from './data/war';
import { fetchWhole } from './client/fetchWhole';
import { takeChip } from './render/chip';
import { pageReporter } from './client/reportHost';
import { relayHttpBase, reportProblem, workerError, REPORTS_NOTICE } from './client/reports';
import { ChallengeClient, markChecked, takeChallenge, wasChecked, type FetchedRun } from './client/challenge';
import { challengeOptions, CHALLENGE_TOWN } from './data/challenges';
import { placeOwn } from './ui/ownBuildings';

/** The map behind the main menu, if the demo town can't be opened. */
const BACKDROP: Partial<GameOptions> = { seed: 'citybloom', preset: 'river' };

/** A city's page beyond the menu's: its interface and City Life's three (`src/late/town.ts`). */
const TOWN = new Later('town', () => import('./late/town'));
/** How long a city's page waits for it before the loading screen says that it didn't come (ms). */
const TOWN_DEADLINE = 60_000;
/** And for the parts a city can be opened without, if it must be (ms). */
const PART_DEADLINE = 10_000;
/** The rest is fetched this long after a city is on show (ms), one part after another. */
const REST_AFTER = 1_200;

/** Everything a city may want later, in the order it is likely to: nobody should ever wait for any of it. */
async function bringTheRest(): Promise<void> {
  await new Promise((done) => setTimeout(done, REST_AFTER));
  for (const part of [PANELS, SCREENS, FESTIVALS, SILLY_PICTURE, WORDS]) await part.load();
}

/**
 * Listening from the start: Chrome and Edge offer to install the game (beforeinstallprompt) once the
 * page has loaded, which can be before the game has finished booting.
 */
installInputKind();

const install = new AppInstall(window);

/**
 * Hearing about problems (M41): listening from the start too, so an error while booting is heard. It
 * sends nothing when the player has turned "Send crash reports" off.
 */
const reports = pageReporter();

/**
 * A save shipped with the game as a static file: the small town growing behind the main menu (made
 * by the balance tool's careful player on the backdrop map, see CLAUDE.md), or a scenario's
 * starting city (M18).
 */
async function shippedSave(path: string): Promise<SaveFile | null> {
  try {
    return decodeSave(await fetchWhole(`${import.meta.env.BASE_URL}${path}`));
  } catch {
    return null;
  }
}

/**
 * New-game options from the URL (the new-game screen reloads the page with them; tests and dev
 * links use `?seed=…&preset=…&paused=1` directly).
 */
function optionsFrom(params: URLSearchParams): Partial<GameOptions> {
  const preset = params.get('preset') as MapPreset | null;
  const difficulty = params.get('difficulty') as Difficulty | null;
  const o: Partial<GameOptions> = {
    seed: params.get('seed') || 'citybloom',
    preset: preset && MAP_PRESETS.some((p) => p.id === preset) ? preset : 'river',
  };
  if (difficulty && ['easy', 'normal', 'hard'].includes(difficulty)) o.difficulty = difficulty;
  if (params.has('sandbox')) o.sandbox = params.get('sandbox') === '1';
  o.disasters = params.has('disasters') ? params.get('disasters') === '1' : loadSettings().disasters;
  o.elections = params.has('elections') ? params.get('elections') === '1' : loadSettings().elections;
  const name = params.get('name')?.trim();
  if (name) o.cityName = name.slice(0, 40);
  // Rival neighbours (M34): war on for this city. Off unless asked for.
  if (params.get('rivals') === '1') o.rivals = true;
  // Nobody goes down into this one as a person. They may, unless it is switched off.
  if (params.get('walk') === '0') o.walk = false;
  return o;
}

/** The main menu's view: low over the demo town, or across the valley on the bare map. */
function menuPose(world: ClientWorld) {
  let x = 0;
  let z = 0;
  let n = 0;
  for (const b of world.buildings.values()) {
    x += b.x;
    z += b.z;
    n++;
  }
  if (!n) return { x: MAP_SIZE * 0.44, z: MAP_SIZE * 0.54, distance: 1300, yaw: 2.2, tilt: -0.25 };
  return { x: x / n, z: z / n, distance: 650, yaw: 2.2, tilt: -0.2 };
}

/** The boot screen's line while the game gets ready (F12: say what an invite link is waiting for). */
function bootStatus(text: string): void {
  const line = document.getElementById('boot-status');
  if (line) line.textContent = text;
}

/**
 * How far along the boot screen's bus is (index.html): 1 the game's own code is here, 2 its city is, 3 the
 * city is open in the sim, 4 its models are and the scene is next. Never back.
 */
function bootStep(step: number): void {
  const boot = document.getElementById('boot');
  if (boot && Number(boot.dataset.step) < step) boot.dataset.step = String(step);
}

/** Let the boot screen draw before the page is busy for a while (a hidden page, which draws nothing, goes on). */
const bootDrawn = () =>
  new Promise<void>((done) => {
    setTimeout(done, 80);
    requestAnimationFrame(() => setTimeout(done, 0));
  });

/** An invite link's friend is asked for a name on the boot screen, in place of the bus and the tips. */
async function askOnBoot(what: string): Promise<void> {
  const boot = document.getElementById('boot');
  const slot = document.getElementById('boot-ask');
  if (!boot || !slot) return;
  boot.classList.add('asking');
  await askName(slot, what, loadProfile());
  boot.classList.remove('asking');
}

/** How long a join may take to bring the room's city, all told (ms). */
const JOIN_DEADLINE = 120_000;

/** Join a room and wait for its city; rejects with a message the player can read. */
async function joinRoom(invite: Invite, client: SimClient): Promise<{ mp: Multiplayer; snap: Snapshot }> {
  let first: ((s: Snapshot) => void) | null = null;
  const loaded = new Promise<Snapshot>((r) => (first = r));
  // The first snapshot is the city this page opens with.
  const driver: SimDriver = {
    share: (p, s) => client.share(p, s),
    stamped: (e, a) => client.stamped(e, a),
    unshare: () => client.unshare(),
    save: () => client.save(),
    onShared: (l) => client.onShared(l),
    get tick() {
      return client.tick;
    },
    loadShared: async (snapshot, player, resync) => {
      const s = await client.loadShared(snapshot, player, resync);
      first?.(s);
      first = null;
      return s;
    },
  };
  const p2p = codeKind(invite.code) === 'p2p';
  bootStatus(p2p ? 'Looking for the host’s computer…' : `Connecting to room ${invite.code}…`);
  const mp = await Multiplayer.join(invite, driver, loadProfile(), () =>
    bootStatus('Connecting to the host…'),
  );
  // Once the room has said hello, its city is on its way.
  const prev = mp.session.onChange;
  mp.session.onChange = () => {
    if (mp.session.state === 'joining') bootStatus('Loading the city…');
    prev?.();
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    client.onDead(reject);
    timer = setTimeout(
      () => reject(new Error('The room didn’t send its city in time: try the invite link again.')),
      JOIN_DEADLINE,
    );
  });
  try {
    await Promise.race([mp.session.start(), deadline]);
    return { mp, snap: await Promise.race([loaded, deadline]) };
  } catch (err) {
    mp.leave();
    throw err;
  } finally {
    clearTimeout(timer);
    mp.session.onChange = prev;
  }
}

async function boot(): Promise<void> {
  // The owner area (phase 6) is a page of its own; `#/owner` on the game's address leads there.
  if (location.hash === '#/owner') {
    location.replace(`${import.meta.env.BASE_URL}owner.html`);
    return;
  }
  document.title = GAME_TITLE;
  bootStep(1);
  const params = new URLSearchParams(location.search);
  // The hand-made building models download while the city is made, opened or fetched from a room.
  // (Test builds may have the kit's buildings made as slowly as a phone would.)
  if (IS_TEST_BUILD) designs.slow = Number(localFlag('citybloom.designSlow')) || 1;
  const models = loadModels();
  // Without a city to open, show the main menu over a backdrop map. An invite carries a room's code
  // and, for a room in a player's browser, its key (F2).
  const joinInvite = params.get('join') ? parseInvite(params.get('join')!) : null;
  // Looking round a neighbour's city in a shared region (M32), read-only.
  const visitInvite = params.get('visit') ? parseInvite(params.get('visit')!) : null;
  let visited: SaveFile | null = null;
  let visitError: string | null = params.has('visit') ? inviteProblem(visitInvite) : null;
  let toRegion: (() => Promise<Link>) | null = null;
  if (visitInvite && !visitError) {
    bootStatus('Fetching the city from the region…');
    const url = relayUrl();
    const { code, key } = visitInvite;
    const connect =
      codeKind(code) === 'online'
        ? () =>
            url
              ? webSocketLink(`${url}/region/${code}`)
              : Promise.reject(new Error('Online regions aren’t set up'))
        : () => p2pConnect(code, key!, signalling());
    toRegion = connect;
    visited = await fetchCitySave(connect, Number(params.get('city') ?? 0), loadProfile().name).catch(
      (err: unknown) => {
        visitError = `That city couldn’t be fetched from the region (${err instanceof Error ? err.message : String(err)}).`;
        return null;
      },
    );
  }
  // A quick match (M43): the settings (from the Quick match screen, or read from the match's region)
  // and the city to found on its seed.
  let matchPlan: MatchPlan | null = null;
  let matchError: string | null = null;
  if (params.has('match')) {
    if (!storedProfile() && params.get('match') !== 'new') await askOnBoot('Join a quick match');
    const url = relayUrl();
    matchPlan = await planMatch(
      params,
      IS_TEST_BUILD,
      loadProfile().name,
      ({ code, key }) =>
        codeKind(code) === 'online'
          ? () =>
              url
                ? webSocketLink(`${url}/region/${code}`)
                : Promise.reject(new Error('Online matches aren’t set up'))
          : () => p2pConnect(code, key!, signalling()),
      bootStatus,
    ).catch((err: unknown) => {
      matchError = `That match couldn’t be opened: ${err instanceof Error ? err.message : String(err)}`;
      return null;
    });
  }
  // Watching a battle fought in a neighbour's town (M35): its record and the town it was fought in.
  const battleId = params.get('battle');
  const battleRecord = battleId ? await loadBattle(battleId).catch(() => null) : null;
  const battleTown = battleRecord?.townKey ? await loadTown(battleRecord.townKey).catch(() => null) : null;
  // The weekly challenge (M44): a fresh city on the week's challenge (handed over by the challenge
  // screen, or the generator's), or a run from the board to watch.
  const challengeParam = params.get('challenge');
  const challengeNo = challengeParam === null ? NaN : Number(challengeParam);
  const challengePlay = Number.isInteger(challengeNo) && challengeNo >= 0 ? takeChallenge(challengeNo) : null;
  let watched: FetchedRun | null = null;
  let watchError: string | null = null;
  if (params.has('challengeRun')) {
    bootStatus('Fetching the run…');
    watched = await new ChallengeClient(relayHttpBase(relayUrl()))
      .fetchRun(Number(params.get('challengeRun')))
      .catch((err: unknown) => {
        watchError = `That run can’t be watched: ${err instanceof Error ? err.message : String(err)}`;
        return null;
      });
  }
  const menu = ![
    'paused',
    'seed',
    'preset',
    'load',
    'new',
    'scenario',
    'editor',
    'join',
    'visit',
    'battle',
    'lesson',
    'workshop',
    'match',
    'challenge',
    'challengeRun',
    // (A design's room, for whoever makes them: test builds only.)
    ...(IS_TEST_BUILD ? ['room'] : []),
  ].some((k) => params.has(k));
  // The rest of a city's page comes while its city is made or fetched.
  if (!menu) void TOWN.load();
  const client = new SimClient();
  client.testMode = IS_TEST_BUILD;
  // Errors in the sim worker (M41): its message and stack, as one text.
  client.onError = (m) => {
    console.error(`[sim] ${m}`);
    reportProblem('worker', workerError(m));
  };
  // An invite link (M30): into the room, whose city comes as a snapshot.
  let joined: { mp: Multiplayer; snap: Snapshot } | null = null;
  let joinError: string | null = params.has('join')
    ? inviteProblem(joinInvite)
    : (visitError ?? matchError ?? watchError);
  if (joinInvite && !joinError) {
    // A friend arriving for the first time picks the name the others will see (F12).
    if (!storedProfile()) await askOnBoot(`Join room ${joinInvite.code}`);
    const result = await joinRoom(joinInvite, client).catch((err: unknown) => {
      joinError = err instanceof Error ? err.message : String(err);
      return null;
    });
    joined = result;
  }
  // The map editor (M24): a new map from the generator (or flat), or one of the player's maps.
  const editorParam = params.get('editor');
  let editing: { id: string; map: MapData } | null = null;
  if (editorParam) {
    const saved = editorParam === 'new' ? null : await readMap(editorParam).catch(() => null);
    if (saved) editing = { id: editorParam, map: saved };
    else if (editorParam === 'new') {
      const o = optionsFrom(params);
      const name = params.get('name')?.trim().slice(0, 40) || 'New map';
      editing = {
        id: newMapId(),
        map: mapFromGenerator(o.seed!, o.preset!, name, params.get('flat') === '1'),
      };
      await writeMap(editing.id, editing.map, false).catch(() => undefined);
    }
  }
  // A new city on one of the player's maps.
  const cityMap =
    params.has('new') && params.get('map') ? await readMap(params.get('map')!).catch(() => null) : null;
  const loadSlot = params.get('load');
  // A scenario (M18) opens its starting city, shipped as a save beside the game.
  const scenario = SCENARIO.get(params.get('scenario') ?? '');
  // One of Learn's lessons (M42): its prepared town, shipped beside the game too.
  // (The lessons come with a city's page.)
  const lessons =
    params.has('lesson') || params.get('workshop') === '1'
      ? (await TOWN.within(TOWN_DEADLINE))?.LESSON
      : undefined;
  const lesson = lessons?.get(params.get('lesson') ?? '');
  // Create → My buildings (Menu tidy): the Workshop lesson's small town, without the lesson, never saved.
  const workshopTown = params.get('workshop') === '1' ? lessons?.get('buildings') : undefined;
  const found = visited
    ? visited
    : battleTown
      ? battleTown
      : loadSlot
        ? await readSlot(loadSlot).catch((err: unknown) => {
            reportProblem('load', err, { message: 'A saved city couldn’t be read' });
            return null;
          })
        : scenario
          ? await shippedSave(`scenarios/${scenario.save}`)
          : lesson?.save
            ? await shippedSave(`lessons/${lesson.save}`)
            : workshopTown?.save
              ? await shippedSave(`lessons/${workshopTown.save}`)
              : menu
                ? await shippedSave('demo.citybloom')
                : null;
  bootStep(2);
  // The kit's buildings this city is likely to wear are made while the sim opens it.
  if (found) void models.then(() => designs.expect(likelyWorn(found.state)));
  const opened =
    found &&
    (await client.load(found, IS_TEST_BUILD).catch((err: unknown) => {
      reportProblem('load', err, { message: 'A saved city wouldn’t open' });
      return null;
    }));
  // A battle this browser doesn't keep (or whose town won't open): back to the city it came from,
  // never a fresh city in its place (which would autosave over the player's).
  if (battleId && !(battleRecord && battleTown && opened)) {
    const back = params.get('back');
    if (back) await openSave(back, '&noreplay=1');
    else goTo(location.pathname);
    return;
  }
  // What the address asks for that didn't come, or wouldn't open: the main menu says so, never an empty
  // city in its place.
  const missing = notOpened(params, {
    opened: !!opened,
    arrived: !!found,
    newer: !!found && fromNewer(found),
    map: !!cityMap,
    editMap: !!editing,
  });
  joinError ??= missing?.text ?? null;
  // A player's save that opened (not the menu's demo town).
  const save = !menu && opened ? found : null;
  // Back in a quick match: the city as this page last had it.
  const matchCity = matchPlan && (await cityInMatch(matchPlan));
  const backInMatch = matchCity && (await client.load(matchCity, IS_TEST_BUILD).catch(() => null));
  const snap = joined
    ? joined.snap
    : matchPlan
      ? backInMatch || (await client.init(matchPlan.options, IS_TEST_BUILD))
      : challengePlay || watched
        ? await client.init(
            challengeOptions(challengePlay ?? watched!.run.def, CHALLENGE_TOWN),
            IS_TEST_BUILD,
          )
        : editing
          ? await client.init(
              {
                editor: true,
                seed: editing.map.seed,
                preset: editing.map.preset,
                cityName: editing.map.name,
                sandbox: true,
                disasters: false,
                elections: false,
                region: false,
              },
              IS_TEST_BUILD,
              editing.map,
            )
          : opened ||
            (await client.init(menu || joinError ? BACKDROP : optionsFrom(params), IS_TEST_BUILD, cityMap));
  bootStatus('Building the scene…');
  bootStep(3);
  const world = new ClientWorld(snap, client.beyond);
  client.beyond = null;
  await models;
  // Every building's look is chosen now, and what it wears is here before any of it is on show.
  const looks = new Looks(world);
  const wearing = designs.bring(worn(world, looks));
  const atMenu = menu || !!joinError;
  const town = atMenu ? null : await TOWN.within(TOWN_DEADLINE);
  if (!atMenu && !town) throw new NotDownloaded('The city’s page');
  // What this one shows from its first moment comes with it: a war's room, a scenario's goals, a match's
  // lobby. (Anything still on its way after that is drawn as it arrives; the editor is nothing without its bars.)
  const now = [
    ...(!atMenu && (world.stats.war || battleRecord) ? [WAR, WAR_PICTURE] : []),
    ...(!atMenu && (joined || matchPlan || watched || challengePlay || world.stats.scenario || scenario)
      ? [SCREENS]
      : []),
    ...(!atMenu && FestivalShow.on(world) ? [FESTIVALS] : []),
    ...(!atMenu && dressedUp(world) ? [DRESSING] : []),
    ...(!atMenu && SillyShow.on(world) ? [SILLY_PICTURE] : []),
    ...(!atMenu && ParkShow.on(world) ? [PARK_PART] : []),
    ...(editing ? [PANELS] : []),
  ];
  for (const part of now) void part.load();
  const came = await Promise.all(now.map((part) => part.within(editing ? TOWN_DEADLINE : PART_DEADLINE)));
  if (editing && !came.at(-1)) throw new NotDownloaded('The map editor');
  bootStep(4);
  await bootDrawn();
  const canvas = document.getElementById('scene') as HTMLCanvasElement;
  const renderer = new GameRenderer(await takeChip(canvas), world, looks);
  // (The workers made what the city wears while the page was at its land and its roads.)
  const free = performance.now();
  await wearing;
  designs.waited = performance.now() - free;
  renderer.raise();
  whenModelsCome((all) => renderer.modelsCame(all));
  const game = new Game(client, world, renderer, install);
  // (The zoo's enclosures are made, and their part of the kit fetched, for a city that has a piece of one or is about to.)
  const zoo = () => [...world.civics.values()].some((c) => isZoo(c.def)) && designs.wantZoo();
  zoo();
  world.onCivics(zoo);
  game.subscribe(() => isZoo(game.tools.place.def) && designs.wantZoo());
  if (town) game.bringTown(town);
  else wearKeptLooks();
  game.warPicture();
  renderer.askForShaders();
  reports.attach(game);
  game.reporter = reports.reporter;
  game.audio = new AudioEngine(game.settings);
  // A new city's first view: the whole map, which a phone held upright can't show the width of. There it is the
  // end the highway comes in at, where the first road goes (it opened on the middle, with no road in sight).
  const newTown = (): CameraPresetName | Partial<CameraPose> => {
    const hw = world.netState.nodes.get(world.highway.connect);
    if (!hw || innerWidth >= innerHeight * 0.8) return 'overview';
    return { x: hw.x + 420, z: hw.z + 120, distance: 2400, yaw: 0.28, tilt: 0 };
  };
  // Where a city that has a town opens.
  const inTown = () => townPose(world.buildings.values(), innerWidth / innerHeight);
  if (editing) {
    game.mode = 'editor';
    game.editor = new MapEditor(game, editing.id);
    game.setSpeed(0);
    game.tools.use('map');
    game.setCamera('overview', true);
    // A reload carries on editing this map.
    history.replaceState(null, '', `${location.pathname}?editor=${encodeURIComponent(editing.id)}`);
  } else if (battleRecord && battleTown && opened) {
    // The battle again, in the town's own sim: its fires and rubble, then its repairs.
    game.readOnly = true;
    game.viewing = { record: battleRecord, back: params.get('back') };
    const shown = await client.command({
      type: 'battleResolve',
      input: battleRecord.input,
      mode: 'watch',
      // A live battle (version 4: players gave orders in it) is shown as it was fought, in whatever
      // town it has now (M39 step 7).
      ...(battleRecord.input.v >= BATTLE_V4 ? { asFought: true } : {}),
    });
    if (!shown.ok) {
      // Nothing to show here after all (another version's battle, say): say why, and go back.
      game.toast(`That battle can’t be shown: ${shown.reason}.`, 'info', 6000);
      setTimeout(() => game.backToCity(), 3000);
    }
    // It plays once the town is drawn (a big one takes a while on a slow device), not before.
    game.setSpeed(0);
    game.viewerStart = 3;
    game.setCamera('overview', true);
    history.replaceState(null, '', location.pathname);
  } else if (visited) {
    game.readOnly = true;
    // Down in its street the visitor may meet whose it is, or another visitor (Step Inside).
    if (toRegion) game.mates.use(new VisitLine(toRegion, Number(params.get('city') ?? 0), loadProfile()));
    // A friend's city brings the models its buildings wear (M46), checked as any are.
    if (visited.meta.models) void game.buildings.adopt(visited.meta.models);
    // And the paint its player has put on it.
    game.life.stickers.dressAs({ name: world.stats.cityName, looks: cleanLooks(visited.meta.life?.looks) });
    game.setSpeed(0);
    game.setCamera(inTown(), true);
  } else if (joined) {
    game.attachNet(joined.mp);
    // Its autosaves keep out of the player's own slot.
    const { mine } = joined.mp;
    if (joinInvite) game.city = cityInRoom(joinInvite.code, mine);
    game.setCamera(inTown(), true);
    // A friend's city records on this machine under the room's code; nothing is sent (M45).
    const film = joinInvite && `room-${joinInvite.code}`;
    if (film && !mine) void game.timelapse.begin(film, false);
    // Whom this player follows here, from their own copy of the friend's city: coming back, or a phone
    // reloading the page, had them start again with nobody. (In a room of their own, from their city's
    // autosave, and its timelapse goes on.)
    void (mine ? latestOf(game.city.id) : readSlot(`auto-${game.city.id}`))
      .catch(() => null)
      .then((own) => {
        if (film && mine) void game.timelapse.begin(own?.meta.timelapse ?? film, false);
        game.life.begin(own?.meta ?? null);
      });
    // (With what they have walked in on, and the way there.)
    const on = onNow(world.stats.festivals, world.stats.tick);
    const spot = on && world.civics.get(on.civic);
    game.toast(
      `You joined ${world.stats.cityName}.${on ? ` ${on.text}` : ''}`,
      'ok',
      on ? 9000 : 5000,
      spot ? { x: spot.x, z: spot.z } : undefined,
    );
    history.replaceState(null, '', location.pathname);
  } else if (matchPlan) {
    // A quick match (M43): the city waits on the match's clock. Once it's in, the address leads back to
    // it (`Game.keepMatchPlace`), so a reload is the same player in the same match.
    const plan = matchPlan;
    game.match.begin({ invite: plan.invite ?? '', kind: plan.kind, round: plan.round, city: plan.city });
    game.setCamera(backInMatch ? inTown() : newTown(), true);
    history.replaceState(null, '', location.pathname);
    void (async () => {
      const ok = plan.host
        ? await game.hostMatch(
            plan.kind,
            plan.settings,
            plan.rejoin && plan.invite ? { invite: plan.invite, ...plan.rejoin, hub: plan.hub } : undefined,
          )
        : await game.joinMatch(plan.invite!, plan.rejoin ?? null);
      if (!ok) setTimeout(() => location.replace(location.pathname), 4000);
      else if (plan.rejoin && game.match.phase === 'playing' && !game.match.sittingOut)
        game.toast(
          backInMatch
            ? 'You’re back in the match, with your city as you left it.'
            : 'You’re back in the match. Your city couldn’t be kept, so it starts again from an empty map.',
          'info',
          9000,
        );
    })();
    // Closing or reloading the page mid-match loses time, and the match if it isn't come back to: the browser asks first.
    window.addEventListener('beforeunload', (e) => {
      if (!game.match.asksBeforeLeaving) return;
      e.preventDefault();
      e.returnValue = '';
    });
    window.addEventListener('pagehide', () => game.keepMatchHub());
  } else if (watched) {
    // Watching a weekly challenge run (M44): the city founded from the challenge takes the run's
    // commands at their ticks; at its end the worker says whether it came to the same city.
    const w = watched;
    game.readOnly = true;
    game.watchingRun = {
      id: w.id,
      name: w.name,
      week: w.run.week,
      score: w.run.score,
      end: w.run.end,
      rush: false,
      result: null,
    };
    client.onRunDone = (r) => {
      if (!game.watchingRun) return;
      game.watchingRun.result = { ok: r.ok, score: r.score };
      game.watchingRun.rush = false;
      game.setSpeed(0);
      // Watching is checking: the board hears (once from this browser) whether it replayed.
      if (!wasChecked(w.id)) {
        markChecked(w.id);
        void game.challenges.verdict(w.id, r.ok);
      }
      game.notify();
    };
    client.watchRun({ entries: w.run.entries, end: w.run.end, hash: w.run.hash, score: w.run.score });
    // Framed on where the town grows: from the highway's end, inland.
    const hw = world.netState.nodes.get(world.highway.connect);
    game.setCamera(hw ? { x: hw.x + 300, z: hw.z, distance: 1100, yaw: 0.28, tilt: 0 } : 'overview', true);
    game.setSpeed(1);
    history.replaceState(null, '', location.pathname);
  } else if (atMenu) {
    game.mode = 'menu';
    game.openScreen('main');
    // Where the player was on the main menu (Menu tidy): the sub-menu this step of history was in
    // (a reload, or Back from a city opened from it), or the one a screen in the address sits in.
    game.menuSub = menuSubFromHistory();
    const screen = params.get('screen');
    if (screen === 'scenarios' || screen === 'learn') game.menuSub ??= 'play';
    if (screen === 'scenarios') game.openScreen('scenarios');
    if (screen === 'learn') game.openScreen('learn');
    if (screen === 'challenge') game.openScreen('challenge');
    if (screen === 'builder') {
      game.menuSub ??= 'create';
      game.openBuilder();
    }
    // A friend's building (`buildLink`): on its plot to be looked at. Nothing is kept until the player says so.
    const code = params.get('build');
    if (code) {
      game.menuSub ??= 'create';
      game.openBuilder({ code: code.slice(0, 32_000) });
      history.replaceState(null, '', location.pathname);
    }
    // A region's invite link: the friends screen, to choose the city to bring (M32).
    const invited = params.get('region') ? parseInvite(params.get('region')!) : null;
    if (invited && !inviteProblem(invited)) {
      game.pendingRegion = formatInvite(invited);
      game.menuSub ??= 'multiplayer';
      game.openScreen('friends');
      history.replaceState(null, '', location.pathname);
    }
    // A link to a friend's map: the land it is for, checked, then to play or keep.
    if (params.has('mapcode')) {
      game.menuSub ??= 'create';
      openFriendMap(game, params.get('mapcode')!);
      history.replaceState(null, '', location.pathname);
    }
    if (missing) {
      game.menuSub ??= missing.sub;
      if (missing.screen) game.openScreen(missing.screen);
    }
    if (joinError) {
      game.toast(joinError, 'bad', 9000);
      history.replaceState(null, '', location.pathname + (missing?.query ?? ''));
    }
    // The demo town carries on growing behind the menu (quietly: no notices in menu mode).
    game.setSpeed(opened ? 1 : 0);
    game.setCamera(menuPose(world), true);
  } else {
    // A loaded city opens paused, so the player can get their bearings; a new one starts running.
    game.setSpeed(params.get('paused') === '1' || save ? 0 : 1);
    game.openedStill = !!save && params.get('paused') !== '1';
    game.setCamera(save ? inTown() : newTown(), true);
    if (save && loadSlot) game.openedFrom(loadSlot);
    if (save && loadSlot) game.city = openedCity(loadSlot, save.meta);
    if (save && params.get('tab') === '1')
      game.toast(
        `You played ${world.stats.cityName} on in another tab: this is how you left it there.`,
        'info',
        7000,
      );
    // An autosave set aside goes back to being the autosave as it's played.
    if (loadSlot && isAutosave(loadSlot)) game.slot = null;
    // A finished weekly challenge whose score is still to be posted (the challenge screen's button).
    if (save && params.get('post') === '1') game.openChallengeEnd();
    if (scenario && save) {
      const r = await game.dispatch({ type: 'startScenario', id: scenario.id });
      if (r.ok) game.scenarioBrief = true;
    }
    if (params.get('tutorial') === '1') {
      game.startTutorial();
      // Time waits for the card that starts it (not in a city opened to share with friends).
      if (!save && !params.get('host')) game.tutorial.openStill();
    }
    // A lesson's town opens paused where the lesson starts; it isn't one of the player's saves.
    if (lesson && save) {
      game.slot = null;
      game.startLesson(lesson.id);
    }
    // My buildings from the main menu (Menu tidy): a small town to make and try buildings in, kept out
    // of the saves like a lesson's; My buildings opens on the builder and the player's shelf, or where a 3D file is brought in.
    if (workshopTown && save) {
      game.slot = null;
      game.lessonTown = true;
      // From the builder: the building just made is in hand, to be put down.
      const place = params.get('place');
      void Promise.all([game.buildings.ready, game.works.ready]).then(() => {
        const made = place ? game.buildings.get(place) : undefined;
        if (made) return placeOwn(game, made);
        game.buildingsTab = params.get('tab') === 'file' ? 'workshop' : 'mine';
        game.openPanel('buildings');
      });
      game.toast(
        'A small town to make and try your buildings in. It isn’t saved; your buildings are kept for all your cities.',
        'info',
        9000,
      );
    }
    // The city's timelapse (M45): a new city's from its founding; a saved one under the key its save
    // keeps, or (saved before timelapses, or on another device) from now. Never a lesson's town.
    if (!lesson && !workshopTown) void game.timelapse.begin(save?.meta.timelapse ?? null, !save);
    // City Life: the residents its save says are followed, the paper's issues, the sticker book.
    if (!lesson && !workshopTown) game.life.begin(save?.meta ?? null);
    else if (lesson?.life) game.life.begin(null, true);
    // The players' own models the city's buildings wear (M46), checked and kept as a friend's would be.
    if (save?.meta.models) void game.buildings.adopt(save.meta.models);
    // A new city takes the player's seasons and weather settings (M22); saves and scenarios keep theirs.
    if (!save && !scenario && !challengePlay) {
      const { seasons, weather } = game.settings;
      if (!seasons || weather !== 2) void game.dispatch({ type: 'setWeather', seasons, intensity: weather });
    }
    // A reload goes back to the main menu (Continue picks up the latest save) rather than
    // re-creating this city from scratch.
    // A weekly challenge's city (M44) opens on its brief, paused until the player begins.
    if (challengePlay) {
      game.scenarioBrief = true;
      game.setSpeed(0);
    }
    if (params.has('new') || params.has('load') || scenario || lesson || workshopTown || challengePlay)
      history.replaceState(null, '', location.pathname);
    // Back from a battle this browser doesn't keep (M35).
    if (params.get('noreplay') === '1')
      game.toast('That battle’s replay isn’t kept in this browser.', 'info', 6000);
    // Founded or opened to share with friends (the lobby's Host buttons, M30).
    const host = params.get('host');
    if (host === 'online' || host === 'p2p') void game.hostRoom(host);
    // Shared regions (M32): start one with this city, join one, or rejoin the one it stands in.
    const newRegion = params.get('newregion');
    const regionCode = params.get('region');
    // The region a loaded city's own save names, if this browser holds its secret (F6).
    const meta = loadSlot && save ? save.meta.region : undefined;
    let mine = meta && regionRejoin(meta, null);
    if (mine) game.boundRegion = meta!;
    // A region that ran in this browser closed when the page did (F10): say so rather than look for it.
    if (mine && meta?.hosted && codeKind(parseInvite(mine.invite)?.code ?? '') === 'p2p') {
      game.toast(
        `Your region ${mine.invite} ran in this browser and closed when you left it. Start a new one from the Region panel (Shift+N).`,
        'info',
        9000,
      );
      game.boundRegion = null;
      mine = null;
    }
    // Hosting wins: a city opened to share in a room isn't also brought into its region (both at once
    // would run its region's news outside the room's order).
    if (host === 'online' || host === 'p2p') {
      if (mine) game.toast('This city stays out of its region while it’s shared in a room.', 'info', 6000);
    } else if (newRegion === 'online' || newRegion === 'p2p')
      void game.startRegion(
        newRegion,
        params.get('rname')?.trim().slice(0, 40) || `${world.stats.cityName} and friends`,
        // War in the region (M34), as its host chose on the new-city screen.
        // Total war ticks the superweapons and the atom bomb with it, as the Region panel does (M40).
        params.get('rwar') === '1'
          ? foundingRules(
              (WAR_SCALES as readonly string[]).includes(params.get('rscale') ?? '')
                ? (params.get('rscale') as WarScale)
                : 'skirmish',
            )
          : undefined,
      );
    else if (regionCode) void game.joinRegion(regionCode, regionRejoin(meta, regionCode)?.rejoin ?? null);
    else if (mine) void game.joinRegion(mine.invite, mine.rejoin);
    // A loaded city that won't stand in a region now (M37): the region's fair-clock cap it saved, and
    // what it knew of friends there by their places, no longer apply (quietly nothing without war).
    // Money it gave that region's great work and never heard about is its own again.
    else if (loadSlot && save) {
      void game.dispatch({ type: 'warClock', cap: null, left: true });
      void game.dispatch({ type: 'giftsBack' });
    }
  }
  // A first launch picks graphics to suit the device from its first few seconds: on the main menu, and
  // in a room, a visit or a match's lobby an invite link opened straight into (F12).
  if (!game.settings.graphicsChecked && (game.mode === 'menu' || joined || visited || matchPlan))
    game.startGraphicsCheck();
  // A page that opened straight into a city (an invite link, a saved city) says once what crash reports
  // send, as the main menu does; until it has, nothing goes by itself. (Test builds only when asked,
  // so the e2e suite's cities aren't covered by it.)
  if (
    game.mode !== 'menu' &&
    !game.settings.reportsNotice &&
    (!IS_TEST_BUILD || params.get('reportsNotice') === '1')
  ) {
    game.toast(REPORTS_NOTICE, 'info', 12_000);
    game.updateSettings({ reportsNotice: true });
  }
  render(h(App, { game, Town: town?.TownApp ?? null }), document.getElementById('ui')!);
  // Long presses show titles, and phone sheets close by dragging (M49).
  installTouch(document.getElementById('ui')!);
  // The browser's pinch, double tap and edge swipes stay off the game (phones).
  installPageGestures(document.getElementById('scene')!);
  // Back in a city (a phone's back swipe) steps out of what's open rather than leaving the page.
  game.backGuard = installBackGuard(
    () => game.mode === 'play' && !game.readOnly,
    () => game.back(),
  );
  // The tests' way in. (`IS_TEST_BUILD`, in the words the build can read: a player's has none of it.)
  if (import.meta.env.DEV || import.meta.env.MODE === 'test') {
    const api = await import('./client/testApi');
    api.installTestApi(game);
    api.roomFromAddress(game, params);
  }
  // Built pages keep a copy of the game for offline play and offer new versions (not the dev server).
  if (import.meta.env.PROD) game.updates.start(`${import.meta.env.BASE_URL}sw.js`, import.meta.env.BASE_URL);
  if (justUpdated())
    game.toast(
      `Citybloom is up to date (build ${BUILD_ID}). Your cities are where you left them.`,
      'ok',
      6000,
    );
  // Ask the browser to keep the saves once there's a city or a map to keep (not on the main menu,
  // where Firefox would put a question to a first-time visitor). The installed app asks at once, and
  // so does this page right after installing: browsers agree to installed apps more readily.
  if (game.mode !== 'menu' || install.installed) void game.keeper.ask();
  install.onInstalled = () => {
    game.toast('Citybloom is installed: open it from its icon. Your saved cities are there too.', 'ok', 8000);
    void game.keeper.ask(true);
  };

  // A page closed while a city was showing (M49: a phone closing it for memory, most likely) is
  // reported once, now; then the marker is kept again while a city is on screen, and taken away when
  // the page is hidden or closed properly.
  // (A test build reports it only when a spec asks, so specs that close pages don't report each other.)
  const died = takeAlive();
  if (died && (!IS_TEST_BUILD || localStorage.getItem('citybloom.aliveReports') === 'on'))
    reportProblem('error', new Error('The page closed while a city was showing'), {
      message: `The page closed while a city of ${died.population} residents was showing (graphics: ${died.quality}); the browser may have closed it for memory`,
    });
  // Out of sight, a city played alone waits, saved as it stands; what's shared goes on (`pageAway.ts`).
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'hidden') return game.pageAway.show();
    clearAlive();
    game.pageAway.hide();
  });
  if (document.visibilityState === 'hidden') game.pageAway.hide(true);
  window.addEventListener('pagehide', clearAlive);
  // Anything the player does counts as moving the scene (M49: a still one draws fewer frames).
  const touched = () => (game.lastInputAt = performance.now());
  for (const type of ['pointerdown', 'pointermove', 'wheel', 'keydown'] as const)
    window.addEventListener(type, touched, { passive: true, capture: true });
  // A hidden page draws nothing: the browser stops animation frames (and the audio engine suspends).
  game.screenFit.watch();
  runFrames({
    next: (f) => void requestAnimationFrame(f),
    draw: (now) => {
      // (An iPhone turned on its side may never say so, or say so too soon.)
      game.screenFit.frame(now);
      // The frame cap, the battery saver and still scenes skip frames (M49).
      if (!game.frameDue(now)) return false;
      game.frame(now);
      return true;
    },
    failed: (yes) => (game.undrawn = yes),
  });
  document.getElementById('boot')?.classList.add('hidden');
  if (!atMenu) void bringTheRest();
  // The kit's buildings this city doesn't wear are made behind it, but not while a first launch times its frames.
  const behind = () => void (game.graphicsCheck ? setTimeout(behind, 500) : designs.rest());
  setTimeout(behind, REST_AFTER);
}

/** The game can't start: the loading screen says why, with a button to try again (both in index.html). */
function bootFailed(err: unknown): void {
  const boot = document.getElementById('boot');
  if (!boot || boot.classList.contains('hidden')) return;
  boot.classList.remove('asking');
  boot.classList.add('failed');
  bootStatus(bootProblem(err));
}

boot().catch((err: unknown) => {
  bootFailed(err);
  // On to the crash reports and the console, as before.
  throw err;
});
