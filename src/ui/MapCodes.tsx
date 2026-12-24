import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { formatMapCode, mapCodeProblem, parseMapCode } from '../../relay/mapWire';
import { copyText } from '../client/copyText';
import { goTo } from '../client/goTo';
import { LOOK_WORDS, MapCodeClient, SHARE_WORDS, mapLink, sameLand, type CodeNo } from '../client/mapCodes';
import { mapDoor } from '../client/mapDoor';
import { FRIENDS_MAP } from '../client/mapPack';
import { customSource, type MapFacts } from '../client/mapModel';
import { downloadMap, newMapId, readMap, writeMap, type MapInfo } from '../client/maps';
import { relayHttpBase } from '../client/reports';
import { relayUrl } from '../net/multiplayer';
import { checkMap, type MapData } from '../sim/terrain/customMap';
import { useGame } from './hooks';
import { IconTick } from './icons';
import { MapFactsRow, MapStage } from './menus/MapStage';
import { IconExport } from './menus/Saves';
import { IconCopy } from './menus/challengeIcons';
import { randomName, useSlots } from './menus/common';
import { Field, MenuScreen } from './menus/kit';
import { IconLink, IconTicket } from './menus/playIcons';

/**
 * Maps shared with a code (docs/plans/map-codes.md): Share this map, which gives one its code, and Play a
 * friend's map, which takes a code and shows the land it is for. A friend's map is never called what they
 * called it: whoever gets it names it.
 */
const client = new MapCodeClient(relayHttpBase(relayUrl()));

/** Until when a code works, as a day: the last whole one it has here. */
const day = (until: number): string =>
  new Date(until - 1).toLocaleDateString('en-AU', { day: 'numeric', month: 'long' });

/** The phone's own share sheet, where there is one. */
const canSend = (): boolean => typeof navigator !== 'undefined' && typeof navigator.share === 'function';

export function ShareMapScreen() {
  const game = useGame();
  const id = mapDoor.share;
  const [map, setMap] = useState<MapData | null>(null);
  const [facts, setFacts] = useState<MapFacts | null>(null);
  const [got, setGot] = useState<{ code: string; until: number } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);
  const [busy, setBusy] = useState(true);
  const here = useRef(true);
  const ask = async () => {
    setBusy(true);
    setProblem(null);
    const own = id ? await readMap(id).catch(() => null) : null;
    if (!here.current) return;
    setMap(own);
    const no = (why: string) => {
      setProblem(why);
      setBusy(false);
    };
    if (!own) return no('That map isn’t in this browser any more.');
    const check = checkMap(own);
    if (!check.ok) return no(`Nobody could play on this map yet. ${check.problems[0]!.text}`);
    // (The land is on the table before the page is busy packing it.)
    await new Promise((done) => setTimeout(done, 60));
    const r = await client.share(own);
    if (!here.current) return;
    if (!r.ok) return no(SHARE_WORDS[r.why]);
    setGot(r);
    setBusy(false);
  };
  useEffect(() => {
    void ask();
    return () => void (here.current = false);
  }, []);
  const src = useMemo(() => map && customSource(`share:${id}`, map), [map]);
  const code = got && formatMapCode(got.code);
  const copy = async (what: 'code' | 'link') => {
    const text = what === 'code' ? code! : mapLink(got!.code);
    if (await copyText(text)) setCopied(what);
    else game.toast(`This browser wouldn’t copy it. It is ${text}`, 'bad', 7000);
  };
  const send = () =>
    void navigator
      .share({ text: `Play on my Citybloom map! The code is ${code}`, url: mapLink(got!.code) })
      // (Closing the sheet is not a fault.)
      .catch((err: unknown) => {
        if (!(err instanceof DOMException && err.name === 'AbortError')) void copy('link');
      });
  const link = (
    <button
      class={`mbtn ${canSend() ? '' : 'primary'}`}
      data-testid="mapcode-copy-link"
      onClick={() => void copy('link')}
    >
      {copied === 'link' ? <IconTick /> : <IconLink />}
      <span>{copied === 'link' ? 'Copied' : 'Copy link'}</span>
    </button>
  );
  return (
    <MenuScreen
      icon={IconTicket}
      tint="orange"
      title="Share this map"
      note="Send the code to a friend."
      testid="share-map"
      size="l"
      class="mapshare"
      back={() => game.closeScreen()}
      foot={
        got ? (
          <>
            {canSend() && link}
            {canSend() ? (
              <button class="mbtn primary" data-testid="mapcode-send" onClick={send}>
                <IconExport />
                <span>Send it…</span>
              </button>
            ) : (
              link
            )}
          </>
        ) : (
          problem &&
          map && (
            <>
              <button class="mbtn" data-testid="mapcode-file" onClick={() => downloadMap(map)}>
                <IconExport />
                <span>Send as a file</span>
              </button>
              <button class="mbtn primary" data-testid="mapcode-again" onClick={() => void ask()}>
                <span>Try again</span>
              </button>
            </>
          )
        )
      }
    >
      <div class="mapshare-land">
        {src ? (
          <>
            <MapStage src={src} name={map!.name} blurb="" testid="mapcode-land" onFacts={setFacts} />
            <MapFactsRow facts={facts} climate={map!.climate} />
          </>
        ) : (
          <Mystery busy={busy} />
        )}
      </div>
      <div class="mapshare-side" aria-live="polite">
        {code ? (
          <>
            <h3>Your map’s code</h3>
            <div class="mapshare-code">
              <CodeTiles code={code} />
              <button
                class="mbtn"
                data-testid="mapcode-copy"
                aria-label={copied === 'code' ? 'Copied' : 'Copy the code'}
                onClick={() => void copy('code')}
              >
                {copied === 'code' ? <IconTick /> : <IconCopy />}
                <span>{copied === 'code' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <p>
              Your friend types it under <b>Play a friend’s map</b>, in Create or New city.
            </p>
            <p class="muted" data-testid="mapcode-until">
              It works until <b>{day(got!.until)}</b>. Friends who keep the map have it for good. They get the
              land as it is now, not its name.
            </p>
          </>
        ) : problem ? (
          <p class="mapshare-no" role="alert" data-testid="mapcode-problem">
            {problem}
          </p>
        ) : (
          <p class="muted" data-testid="mapcode-busy">
            Making a code…
          </p>
        )}
      </div>
    </MenuScreen>
  );
}

/** The code in big toy letters, a tile to a letter, read out letter by letter. */
function CodeTiles({ code }: { code: string }) {
  return (
    <p class="codetiles" data-testid="mapcode" data-code={code} role="img" aria-label={[...code].join(' ')}>
      {code.split('-').map((four) => (
        <span key={four} aria-hidden="true">
          {[...four].map((c, i) => (
            <b key={i}>{c}</b>
          ))}
        </span>
      ))}
    </p>
  );
}

export function FriendMapScreen() {
  const game = useGame();
  const [slots] = useSlots();
  // Opened over the new-city screen: the map goes back there with the rest of what was chosen.
  const [choosing] = useState(() => game.screens.includes('newGame'));
  // Of a link only a code is shown: the rest of it is whatever somebody wrote there.
  const [given] = useState(() => parseMapCode(mapDoor.code));
  const [typed, setTyped] = useState(() => (given ? formatMapCode(given) : ''));
  const [busy, setBusy] = useState(false);
  const [why, setWhy] = useState<string | null>(() =>
    mapDoor.code.trim() && !given
      ? 'There’s no map’s code in that link. Type the one your friend sent.'
      : null,
  );
  const [found, setFound] = useState<{ code: string; map: MapData } | null>(null);
  const [same, setSame] = useState<MapInfo | null>(null);
  const [kept, setKept] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [facts, setFacts] = useState<MapFacts | null>(null);
  // The code being looked for: an answer to an earlier one is dropped.
  const asked = useRef<string | null>(null);
  // Whether the land found is one they have already, and its being kept: each asked once, however fast the taps.
  const owned = useRef<Promise<MapInfo | null>>(Promise.resolve(null));
  const keeping = useRef<Promise<string | null> | null>(null);
  const look = async (input: string) => {
    const code = parseMapCode(input);
    if (!code) return setWhy(mapCodeProblem(input));
    if (asked.current === code) return;
    asked.current = code;
    setBusy(true);
    setWhy(null);
    setFound(null);
    setSame(null);
    setKept(null);
    const r = await client.find(code);
    if (asked.current !== code) return;
    setBusy(false);
    if (!r.ok) {
      asked.current = null;
      return setWhy(LOOK_WORDS[r.why satisfies CodeNo]);
    }
    keeping.current = null;
    owned.current = sameLand(r.map);
    setFound({ code, map: r.map });
    setTyped(formatMapCode(code));
    (document.activeElement as HTMLElement | null)?.blur();
    const own = await owned.current;
    if (asked.current === code) setSame(own);
  };
  const type = (text: string) => {
    setTyped(text);
    setWhy(null);
    // It looks by itself as the last letter goes in.
    if (parseMapCode(text)) void look(text);
    else if (asked.current) {
      asked.current = null;
      setBusy(false);
      setFound(null);
    }
  };
  useEffect(() => {
    mapDoor.code = '';
    if (given) void look(given);
    return () => void (asked.current = null);
  }, []);
  const src = useMemo(() => found && customSource(`friend:${found.code}`, found.map), [found]);
  /** The map among the player's own: the one they had, or this one kept now under their name for it. */
  const write = async (): Promise<string | null> => {
    const own = await owned.current;
    if (own) return own.id;
    const id = newMapId();
    try {
      await writeMap(id, { ...found!.map, name: name.trim() || FRIENDS_MAP }, true);
    } catch {
      keeping.current = null;
      game.toast('The map couldn’t be kept in this browser: its storage is full or turned off.', 'bad', 6000);
      return null;
    }
    setKept(id);
    return id;
  };
  const keep = () => (keeping.current ??= write());
  const play = async () => {
    const id = await keep();
    if (!id) return;
    if (choosing) {
      mapDoor.picked = id;
      return game.closeScreen();
    }
    const q = new URLSearchParams({ new: '1', map: id, name: randomName(), difficulty: 'normal' });
    // Somebody's first city begins with the tutorial, as it does from the new-city screen.
    if (slots?.length === 0) q.set('tutorial', '1');
    goTo(`${location.pathname}?${q.toString()}`);
  };
  return (
    <MenuScreen
      icon={IconTicket}
      tint="orange"
      title="Play a friend’s map"
      note="Type the code they sent you."
      testid="friend-map"
      size="l"
      class="mapshare"
      back={() => game.closeScreen()}
      foot={
        found && (
          <>
            {!same && (
              <button
                class="mbtn"
                data-testid="friendmap-keep"
                disabled={!!kept}
                onClick={() =>
                  void keep().then(
                    (id) => id && game.toast('Kept. It’s under New city, with your own maps.', 'ok'),
                  )
                }
              >
                {kept && <IconTick />}
                <span>{kept ? 'Kept' : 'Keep'}</span>
              </button>
            )}
            <button class="mbtn primary" data-testid="friendmap-play" onClick={() => void play()}>
              <span>{choosing ? 'Use this map' : 'Play'}</span>
            </button>
          </>
        )
      }
    >
      <div class="mapshare-land">
        {src ? (
          <>
            <MapStage
              src={src}
              name={same?.name ?? (name.trim() || FRIENDS_MAP)}
              blurb=""
              testid="friendmap-land"
              onFacts={setFacts}
            />
            <MapFactsRow facts={facts} climate={found!.map.climate} />
          </>
        ) : (
          <Mystery busy={busy} />
        )}
      </div>
      <div class="mapshare-side">
        <Field label="Your friend’s code">
          <input
            type="text"
            inputMode="text"
            autoCapitalize="characters"
            autoComplete="off"
            autocorrect="off"
            spellcheck={false}
            // (Room for a whole message with a code in it.)
            maxLength={300}
            placeholder="K7QM-2RXP"
            class="codefield"
            value={typed}
            data-testid="friendmap-code"
            aria-invalid={!!why}
            onInput={(e) => type((e.target as HTMLInputElement).value)}
            onKeyDown={(e) => e.key === 'Enter' && void look(typed)}
          />
          {!found && (
            <button
              class="mbtn primary"
              data-testid="friendmap-find"
              disabled={busy || !typed.trim()}
              onClick={() => void look(typed)}
            >
              <span>{busy ? 'Looking…' : 'Find it'}</span>
            </button>
          )}
        </Field>
        {why && (
          <p class="mapshare-no" role="alert" data-testid="friendmap-problem">
            {why}
          </p>
        )}
        {found &&
          (same ? (
            <p data-testid="friendmap-same">
              You have this land already: it’s your <b>{same.name}</b>.
            </p>
          ) : (
            <Field label="What will you call it?">
              <input
                type="text"
                maxLength={40}
                autoComplete="off"
                placeholder={FRIENDS_MAP}
                value={name}
                disabled={!!kept}
                data-testid="friendmap-name"
                onInput={(e) => setName((e.target as HTMLInputElement).value)}
              />
            </Field>
          ))}
        {!found && !why && (
          <p class="muted">Eight letters and numbers. Got a map as a file? Open it on the New city screen.</p>
        )}
      </div>
    </MenuScreen>
  );
}

/** Where the land will be: an island nobody has seen yet, hopping while it is looked for. */
function Mystery({ busy }: { busy: boolean }) {
  return (
    <div class={`mapstage mystery ${busy ? 'busy' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 240 170">
        <ellipse class="mystery-shade" cx="120" cy="146" rx="74" ry="10" />
        <g class="mystery-isle">
          <path fill="#8a5f3d" d="M42 98h156l-26 32a18 18 0 0 1-14 7H82a18 18 0 0 1-14-7z" />
          <path fill="#a97a50" d="M42 98h156l-9 11H51z" />
          <path
            fill="#6fb65a"
            d="M36 92c0-9 10-13 22-14 10-17 32-24 52-19 22-13 56-6 64 12 16 1 30 9 30 20 0 8-8 12-18 12H54c-10 0-18-4-18-11z"
          />
          <path fill="#86cc6d" d="M58 78c10-17 32-24 52-19 22-13 56-6 64 12-22-6-34 2-46 6-22-8-48-6-70 1z" />
          <g fill="#3f8a4b">
            <path d="M64 88l9-20 9 20zM178 92l8-18 8 18z" />
          </g>
          <g>
            <path
              fill="#fffdf8"
              stroke="#2d4356"
              stroke-width="3"
              d="M96 20h48a10 10 0 0 1 10 10v36a10 10 0 0 1-10 10H96a10 10 0 0 1-10-10V30a10 10 0 0 1 10-10z"
            />
            <path
              fill="none"
              stroke="#c05a12"
              stroke-width="8"
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M111 40c0-13 19-12 19-1 0 8-9 8-9 15"
            />
            <circle cx="121" cy="65" r="4.6" fill="#c05a12" />
            <path fill="none" stroke="#2d4356" stroke-width="5" stroke-linecap="round" d="M120 78v16" />
          </g>
        </g>
      </svg>
    </div>
  );
}
