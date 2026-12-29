import { useEffect, useState } from 'preact/hooks';
import { GAME, least, looks, player, playing, standings, type StreetGame } from '../../../relay/streetGame';
import { SEAT } from '../../client/seatPart';
import { MATCH } from '../../data/match';
import { metres, RACES, type Mates } from '../../street/mates/mates';
import { useGameUpdates } from '../hooks';

type P = { mates: Mates };

/** `MATCH.emotes`, for a reader. */
export const SAYS = ['Thumbs up', 'Clapping', 'Wow', 'Laughing', 'Hooray', 'Yikes'];

/** m:ss.t, as a stopwatch has it. */
const watch = (ms: number, tenths = true): string => {
  const t = Math.max(0, ms);
  const s = Math.floor(t / 1000);
  const rest = tenths ? `.${Math.floor((t % 1000) / 100)}` : '';
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}${rest}`;
};
const nth = (n: number): string => (n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`);

export const Friends2 = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2.2"
    stroke-linecap="round"
    aria-hidden="true"
  >
    <circle cx="9" cy="8" r="3.4" />
    <path d="M2.8 20v-1.4a5.2 5.2 0 0 1 5.2-5.2h2a5.2 5.2 0 0 1 5.2 5.2V20M16 4.9a3.4 3.4 0 0 1 0 6.2M18.4 13.8a5.2 5.2 0 0 1 2.9 4.7V20" />
  </svg>
);

export function Dot({ mates, id }: P & { id: number }) {
  return <span class="mates-dot" style={{ background: mates.colour(id) }} aria-hidden="true" />;
}

/** Under the street's sign: how the game goes, in a line. */
export function MatesLine({ mates: m }: P) {
  useGameUpdates(200);
  const { game: g, me } = m;
  if (!g || !me || (g.phase !== 'go' && g.phase !== 'ready')) return null;
  const left = g.until - m.now();
  const words = lineOf(m, g, left);
  if (!words) return null;
  const { warm, astray } = m.standing;
  return (
    <div class="mates-line" data-testid="mates-line" data-warn={astray !== null || undefined} role="status">
      {astray !== null ? (
        <span>Too far! Come back: {Math.ceil(astray / 1000)}</span>
      ) : (
        words.map((w, k) => <span key={k}>{w}</span>)
      )}
      {warm && astray === null && (
        <b class={`mates-warm ${warm}`}>{warm === 'hot' ? 'Hot!' : warm === 'warm' ? 'Warm' : 'Cold'}</b>
      )}
    </div>
  );
}

function lineOf(m: Mates, g: StreetGame, left: number): string[] | null {
  const me = m.me!;
  if (g.kind === 'race') {
    if (g.phase === 'ready') return null;
    if (me.state === 'done') return [`Home in ${watch(me.ms!)}`, `The others have ${watch(left, false)}`];
    return [`${metres(m.standing.left)} to go`, watch(m.now() - g.began)];
  }
  if (g.phase === 'ready')
    return me.id === g.seeker
      ? null
      : [`${m.name(g.seeker!)} is counting`, `Hide! ${Math.ceil(left / 1000)}`];
  const hidden = g.players.filter((p) => p.state === 'in' && p.id !== g.seeker).length;
  return [looks(g, me) ? `${hidden} still hiding` : 'Stay hidden', watch(left, false)];
}

/** Over the street: the friends' button and panel, and the cards of a game. */
export function MatesDown({ mates: m }: P) {
  const game = useGameUpdates(200);
  const s = game.street;
  if (!s || s.phase !== 'on') return null;
  const others = m.line.others();
  const g = m.game;
  const inGame = !!m.me && g?.phase !== 'over';
  if (!others.length && !g) return null;
  return (
    <div class="mates-over" data-testid="mates" data-hand={game.settings.leftHanded ? 'left' : 'right'}>
      <button
        type="button"
        class="mates-chip"
        data-testid="mates-chip"
        aria-expanded={m.open}
        aria-label={`Friends here: ${others.length}`}
        onClick={() => {
          m.open = !m.open;
          game.notify();
        }}
      >
        <Friends2 />
        <span>{others.length}</span>
      </button>
      {g && inGame && g.phase === 'ready' && <Counting mates={m} g={g} />}
      {m.open ? (
        <Panel mates={m} />
      ) : g && !m.dismissed && g.phase !== 'ready' && g.phase !== 'go' ? (
        <GameCard mates={m} g={g} />
      ) : (
        !inGame && (m.call ? <CallCard mates={m} /> : <RideCard mates={m} />)
      )}
    </div>
  );
}

/** 3, 2, 1 on the grid; and for whoever counts, their hands over their eyes. */
function Counting({ mates: m, g }: P & { g: StreetGame }) {
  const left = Math.max(0, Math.ceil((g.until - m.now()) / 1000));
  const mine = g.seeker === m.line.you;
  if (g.kind === 'hide' && !mine) return null;
  if (mine)
    return (
      <div class="mates-eyes" data-testid="mates-eyes" role="status">
        <p>No peeking!</p>
        <strong key={left}>{left}</strong>
        <p>The others are hiding. Then find them all.</p>
        <Stop mates={m} />
      </div>
    );
  return (
    <div class="mates-count" data-testid="mates-count" role="status">
      <strong key={left} data-n={left}>
        {left > 3 ? 'Ready…' : left}
      </strong>
    </div>
  );
}

/** Out of a game that is on: the others play on, if enough of them are left. */
const Stop = ({ mates: m }: P) => (
  <button
    type="button"
    class="btn"
    data-testid="mates-stop"
    onClick={() => {
      m.open = false;
      m.act('leave');
    }}
  >
    Stop playing
  </button>
);

const NAMES = { race: 'A race', hide: 'Hide and seek' } as const;

/** Somebody asks for a game, or it is over. */
function GameCard({ mates: m, g }: P & { g: StreetGame }) {
  if (g.phase === 'gather') return <Invitation mates={m} g={g} />;
  if (g.phase === 'over') return <Result mates={m} g={g} />;
  return null;
}

/** "Come here!" from a friend, and the way there. */
export function CallCard({ mates: m }: P) {
  const { call } = m;
  if (!call) return null;
  return (
    <div class="mates-card panel" data-testid="mates-called" role="status">
      <h3>
        <Dot mates={m} id={call.id} /> {m.name(call.id)}: Come here!
      </h3>
      <p>
        {m.name(call.id)} is {call.words}.
      </p>
      <div class="mates-acts">
        <button type="button" class="btn" data-testid="mates-call-no" onClick={() => m.answered()}>
          Not now
        </button>
        <button
          type="button"
          class="btn active"
          data-testid="mates-call-go"
          onClick={() => void m.goTo(call.id)}
        >
          On my way!
        </button>
      </div>
    </div>
  );
}

/** Where a friend is, in a few words. */
export function whereWords(m: Mates, p: ReturnType<Mates['people']>[number]): string {
  if (!p.down) return m.line.kind === 'region' || p.owner ? 'not in the street' : 'up above';
  if (p.hidden) return 'hiding!';
  if (p.asleep) return 'away for a moment';
  if (p.with) return 'in here with you';
  if (p.beside && p.rides) return p.rides;
  const far = p.away !== null && metres(p.away);
  return [p.room, p.rides, p.where, far].filter(Boolean).join(', ') || 'in the street';
}

export function Invitation({ mates: m, g }: P & { g: StreetGame }) {
  const all = playing(g);
  const mine = g.by === m.line.you;
  const joined = !!player(g, m.line.you);
  const left = Math.max(0, Math.ceil((g.until - m.now()) / 1000));
  const need = least(g.kind) - all.length;
  return (
    <div class="mates-card panel" data-testid="mates-invite" role="status">
      <h3>
        {mine
          ? `${NAMES[g.kind]}: who’s in?`
          : `${m.name(g.by)} wants ${g.kind === 'race' ? 'a race' : 'to play hide and seek'}`}
      </h3>
      <p>
        {g.kind === 'race'
          ? `${metres(g.len)} by road, any way you like. First under the arch wins.`
          : 'One counts, the rest hide close by. Tag them to find them.'}
      </p>
      <ul class="mates-in">
        {all.map((p) => (
          <li key={p.id}>
            <Dot mates={m} id={p.id} /> {m.name(p.id)}
          </li>
        ))}
      </ul>
      <div class="mates-acts">
        {joined ? (
          <button type="button" class="btn" data-testid="mates-leave" onClick={() => m.act('leave')}>
            {mine ? 'Call it off' : 'Not now'}
          </button>
        ) : (
          <button type="button" class="btn" data-testid="mates-no" onClick={() => m.dismiss()}>
            Not now
          </button>
        )}
        {!joined ? (
          <button type="button" class="btn active" data-testid="mates-join" onClick={() => m.act('join')}>
            I’m in! ({left})
          </button>
        ) : mine ? (
          <button
            type="button"
            class="btn active"
            data-testid="mates-start"
            disabled={need > 0}
            onClick={() => m.act('start')}
          >
            {need > 0 ? `Waiting for a friend (${left})` : `Start (${left})`}
          </button>
        ) : (
          <span class="mates-wait">Starts in {left}</span>
        )}
      </div>
    </div>
  );
}

function Result({ mates: m, g }: P & { g: StreetGame }) {
  const you = m.line.you;
  if (!player(g, you)) return null;
  const list = standings(g).filter((p) => p.state !== 'out');
  const first = list[0]!;
  const won = first.id === you;
  const nobody = g.kind === 'race' && first.state !== 'done';
  const all = g.kind === 'hide' && !list.some((p) => p.state === 'in' && p.id !== g.seeker);
  return (
    <div class="mates-card panel" data-testid="mates-result" data-first={first.id} role="status">
      <h3>
        {nobody
          ? 'Out of time'
          : all
            ? you === g.seeker
              ? 'You found them all!'
              : `${m.name(g.seeker!)} found everybody`
            : won
              ? 'You win!'
              : `${m.name(first.id)} wins!`}
      </h3>
      <ol class="mates-table">
        {list.map((p, k) => (
          <li key={p.id} data-you={p.id === you || undefined}>
            <span class="mates-nth">{p.id === g.seeker ? '' : nth(k + 1)}</span>
            <Dot mates={m} id={p.id} />
            <span class="mates-who">{m.name(p.id)}</span>
            <span class="mates-ms">
              {p.id === g.seeker
                ? 'counted'
                : g.kind === 'race'
                  ? p.state === 'done'
                    ? watch(p.ms!)
                    : 'not home'
                  : p.state === 'in'
                    ? 'never found'
                    : watch(p.ms!, false)}
            </span>
          </li>
        ))}
      </ol>
      <div class="mates-acts">
        <button type="button" class="btn" data-testid="mates-done" onClick={() => m.dismiss()}>
          Done
        </button>
        <button type="button" class="btn active" data-testid="mates-again" onClick={() => m.act('again')}>
          Again!
        </button>
      </div>
    </div>
  );
}

/** Who is here, what to play and what to say. */
function Panel({ mates: m }: P) {
  const game = useGameUpdates(300);
  const [why, setWhy] = useState<string | null>(null);
  const people = m.people();
  const shut = () => {
    m.open = false;
    game.notify();
  };
  useEffect(() => {
    // (Escape puts the panel away; the next one goes up.)
    const key = (e: KeyboardEvent) => {
      if (e.code !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      shut();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [m]);
  const ask = (kind: 'race' | 'hide', long = false) => setWhy(m.ask(kind, long));
  const busy = !!m.game && m.game.phase !== 'over';
  const playingNow = busy && !!m.me;
  return (
    <div class="mates-panel panel" data-testid="mates-panel">
      <header>
        <h3>Friends</h3>
        <button type="button" class="btn icon" aria-label="Close" data-testid="mates-close" onClick={shut}>
          ×
        </button>
      </header>
      <div class="mates-cols">
        <ul class="mates-people">
          {people.map((p) => (
            <li key={p.id}>
              <Dot mates={m} id={p.id} />
              <span class="mates-who">
                {p.name}
                <small>{whereWords(m, p)}</small>
              </span>
              {p.down && !p.hidden && !p.beside && (
                <button
                  type="button"
                  class="btn"
                  data-testid={`mates-go-${p.id}`}
                  onClick={() => void m.goTo(p.id)}
                >
                  {p.room ? 'Go in' : 'Go to'}
                </button>
              )}
            </li>
          ))}
          {!people.length && <li>Nobody else is here.</li>}
          {people.length > 0 && (
            <li>
              <button
                type="button"
                class="btn mates-call"
                data-testid="mates-call"
                onClick={() => {
                  m.callAll();
                  shut();
                }}
              >
                Come here!
              </button>
            </li>
          )}
        </ul>
        <div class="mates-do">
          <div class="mates-emotes" role="group" aria-label="Say">
            {MATCH.emotes.map((e, k) => (
              <button
                type="button"
                class="btn"
                key={e}
                data-testid={`mates-emote-${k}`}
                aria-label={SAYS[k]}
                onClick={() => {
                  m.cheer(k);
                  shut();
                }}
              >
                {e}
              </button>
            ))}
          </div>
          {playingNow ? (
            <div class="mates-games mates-stopping">
              <Stop mates={m} />
            </div>
          ) : (
            !busy && (
              <div class="mates-games" role="group" aria-label="Play">
                <button type="button" class="btn" data-testid="mates-race" onClick={() => ask('race')}>
                  Race<small>about {metres(RACES.short)}</small>
                </button>
                <button
                  type="button"
                  class="btn"
                  data-testid="mates-race-long"
                  onClick={() => ask('race', true)}
                >
                  Long race<small>about {metres(RACES.long)}</small>
                </button>
                <button type="button" class="btn" data-testid="mates-hide" onClick={() => ask('hide')}>
                  Hide and seek<small>{Math.round(GAME.seek / 60_000)} minutes</small>
                </button>
              </div>
            )
          )}
          {(why || (busy && !playingNow)) && (
            <p class="mates-why">{why ?? 'They are in the middle of a game. You can play the next one.'}</p>
          )}
        </div>
      </div>
    </div>
  );
}

/** A friend is on a coaster, in its station or on the way round: the next train waits for whoever says yes. */
function RideCard({ mates: m }: P) {
  const { ride } = m;
  if (!ride || !m.g.canGoDown) return null;
  // (By the station the button there says the same.)
  if (m.g.street?.offer?.label === `Ride with ${ride.name}`) return null;
  return (
    <div class="mates-card mates-ride panel" data-testid="mates-ride" role="status">
      <h3>
        <Dot mates={m} id={ride.id} /> {ride.name} is on {ride.where}
      </h3>
      <div class="mates-acts">
        <button type="button" class="btn" data-testid="mates-ride-no" onClick={() => m.passOn(ride.id)}>
          Not now
        </button>
        <button
          type="button"
          class="btn active"
          data-testid="mates-ride-go"
          onPointerEnter={() => void SEAT.load()}
          onClick={() => void m.g.rideCoaster(ride.coaster)}
        >
          Ride with {ride.name}
        </button>
      </div>
    </div>
  );
}

/** Up in the city: a friend asks for a game down there, or is looking round this player's city. */
export function MatesUp({ mates: m }: P) {
  const game = useGameUpdates(400);
  const [put, setPut] = useState(0);
  if (game.street || game.screen || !game.canGoDown) return null;
  const g = m.game;
  if (g?.phase === 'gather' && !m.dismissed && !player(g, m.line.you)) return <Invitation mates={m} g={g} />;
  if (m.call) return <CallCard mates={m} />;
  if (m.ride) return <RideCard mates={m} />;
  const guest = m.line.kind === 'region' && m.people().find((p) => p.down);
  if (!guest || put === guest.id) return null;
  return (
    <div class="mates-card panel" data-testid="mates-guest" role="status">
      <h3>{guest.name} is walking about in your city</h3>
      <div class="mates-acts">
        <button type="button" class="btn" onClick={() => setPut(guest.id)}>
          Not now
        </button>
        <button
          type="button"
          class="btn active"
          data-testid="mates-meet"
          onClick={() => void m.goTo(guest.id)}
        >
          Go and say hello
        </button>
      </div>
    </div>
  );
}
