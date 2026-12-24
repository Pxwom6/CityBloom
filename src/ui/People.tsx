import type { JSX } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Vector3 } from 'three';
import type { Game } from '../game';
import { FACE, FOLLOW } from '../data/people';
import { festivalWords } from '../data/festivals';
import { isResidents, stageOf, type Mind } from '../client/peopleLife';
import { diaryText, type DiaryEntry, type Followed, type Person, type Sighting } from '../client/people';
import { fullName, personKey, samePerson, type PersonId } from '../client/peopleWho';
import { lifeReady } from '../data/cityLife';
import type { HomeFacts } from '../sim/systems/homeFacts';
import type { TripSample } from '../sim/systems/traffic';
import { dateOf, monthLabel } from '../sim/time';
import { useGame, useGameUpdates } from './hooks';
import { IconBack, IconPeople } from './icons';
import { LifePanel } from './Life';
import { Empty } from './menus/kit';

/**
 * Residents with names (City Life, feature 1): who a walker or a driver is and who lives in a home, in the
 * inspector (`TripPerson`, `HomePeople`), and the People panel with the diaries of those the player follows.
 * Who they are is worked out in `src/client/people.ts`; this only draws them.
 */

/* ——— Faces ——— */

const DARK = '#2a1c17';

/** The hair behind the head. */
function hairBehind(cut: (typeof FACE.cut)[number], fill: string): JSX.Element | null {
  if (cut === 'long')
    return <path d="M14 34c0-14 7-22 18-22s18 8 18 22v14c-3 3-7 3-9 2V32H23v18c-2 1-6 1-9-2z" fill={fill} />;
  if (cut === 'bun') return <circle cx="32" cy="10" r="7" fill={fill} />;
  if (cut === 'plaits')
    return (
      <g fill={fill}>
        <circle cx="14" cy="36" r="4.5" />
        <circle cx="13" cy="43" r="4" />
        <circle cx="13" cy="49" r="3.2" />
        <circle cx="50" cy="36" r="4.5" />
        <circle cx="51" cy="43" r="4" />
        <circle cx="51" cy="49" r="3.2" />
      </g>
    );
  if (cut === 'curls')
    return (
      <g fill={fill}>
        {[
          [18, 24],
          [16, 31],
          [23, 17],
          [32, 14],
          [41, 17],
          [46, 24],
          [48, 31],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="6.5" />
        ))}
      </g>
    );
  return null;
}

/** The hair over the forehead. */
function hairInFront(cut: (typeof FACE.cut)[number], fill: string): JSX.Element {
  switch (cut) {
    case 'bald':
      return <path d="M17 34c-2-2-2-6 0-8v8zM47 34c2-2 2-6 0-8v8z" fill={fill} />;
    case 'fringe':
      return (
        <path
          d="M16.5 33C15 19 22 13 32 13s17 6 15.5 20c-1-3-2-5-2-6-6 1-21 1-27 0 0 1-1 3-2 6z"
          fill={fill}
        />
      );
    case 'curls':
      return (
        <g fill={fill}>
          <circle cx="24" cy="20" r="5" />
          <circle cx="32" cy="18.5" r="5" />
          <circle cx="40" cy="20" r="5" />
        </g>
      );
    case 'long':
    case 'bun':
    case 'plaits':
      return (
        <path
          d="M16.5 32C15 19 22 12.5 32 12.5S49 19 47.5 32c-1.5-6-7-9.5-15.5-10.5-8.5 1-14 4.5-15.5 10.5z"
          fill={fill}
        />
      );
    default:
      return (
        <path
          d="M16.5 31C15 18 22 12.5 32 12.5S49 18 47.5 31c-1-4-2.5-6.5-4-8-7 1.5-14 .5-19-1.5-4 2-7 5-8 9.5z"
          fill={fill}
        />
      );
  }
}

function hatOn(hat: (typeof FACE.hat)[number], fill: string): JSX.Element | null {
  const shade = 'rgba(0,0,0,.18)';
  if (hat === 'cap')
    return (
      <g>
        <path d="M16 24c0-9 7-14 16-14s16 5 16 14z" fill={fill} />
        <path d="M15 24h36c5 0 7 1.5 7 3H15z" fill={fill} />
        <path d="M15 24h36c5 0 7 1.5 7 3H15z" fill={shade} />
      </g>
    );
  if (hat === 'beanie')
    return (
      <g>
        <circle cx="32" cy="7.5" r="3.5" fill="#fffdf8" />
        <path d="M16 23c0-9 7-14 16-14s16 5 16 14z" fill={fill} />
        <rect x="14.5" y="21" width="35" height="6" rx="3" fill={fill} />
        <rect x="14.5" y="21" width="35" height="6" rx="3" fill={shade} />
      </g>
    );
  if (hat === 'sunhat')
    return (
      <g>
        <ellipse cx="32" cy="23" rx="24" ry="5" fill="#e9cf8d" />
        <path d="M19 22c0-9 6-13 13-13s13 4 13 13c-6 2-20 2-26 0z" fill="#f1dca4" />
        <path d="M19 19.5c7 2 19 2 26 0l.2 3c-7 2-19 2-26.4 0z" fill={fill} />
      </g>
    );
  return null;
}

/** The colours behind a face: soft, and one to a person. */
const BACKS = ['#cfe6f2', '#f6e3b4', '#d5ead0', '#f6d5d6', '#ddd8f0', '#f3dcc4'];

/** Somebody's face: a toy's, drawn from who they are, a little older each year (and only then drawn again). */
export function PersonFace({ person, mood = 1 }: { person: Person; mood?: Mind['mood'] }) {
  return useMemo(() => drawFace(person, mood), [personKey(person.id), person.age, mood]);
}

function drawFace(p: Person, mood: Mind['mood']): JSX.Element {
  const stage = stageOf(p.age);
  const skin = FACE.skin[p.face.skin]!;
  const hair = FACE.hair[p.face.hair]!;
  const cut = FACE.cut[p.face.cut]!;
  const hat = FACE.hat[p.face.hat]!;
  const shirt = FACE.shirt[p.face.shirt]!;
  const small = stage === 'tiny' || stage === 'child';
  const back = BACKS[(p.id.slot * 5 + p.face.shirt * 3 + p.face.skin) % BACKS.length]!;
  // Children are rounder, lower in the picture, and have more eye to them.
  const eye = small ? 3.7 : 3.1;
  return (
    <svg class="person-face" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect width="64" height="64" fill={back} />
      <g transform={small ? 'translate(4.5 10) scale(.86)' : undefined}>
        <path d="M7 70c0-13 10-18 25-18s25 5 25 18z" fill={shirt} />
        <path d="M27 44h10v8c0 3-10 3-10 0z" fill={skin} />
        <path d="M27 48c3 2 7 2 10 0v2c-3 2-7 2-10 0z" fill="rgba(60,25,15,.18)" />
        {hairBehind(cut, hair)}
        <circle cx="16.5" cy="34" r="3.6" fill={skin} />
        <circle cx="47.5" cy="34" r="3.6" fill={skin} />
        <rect x="17" y="15" width="30" height="33.5" rx="14" fill={skin} />
        <circle cx="22.5" cy="39" r="3" fill="#e2604f" opacity=".22" />
        <circle cx="41.5" cy="39" r="3" fill="#e2604f" opacity=".22" />
        {hairInFront(cut, hair)}
        <g class="person-eyes">
          <ellipse cx="25.5" cy="33" rx={eye} ry={eye + 0.4} fill="#fff" />
          <ellipse cx="38.5" cy="33" rx={eye} ry={eye + 0.4} fill="#fff" />
          <circle cx="26" cy="33.3" r={eye * 0.66} fill={DARK} />
          <circle cx="38" cy="33.3" r={eye * 0.66} fill={DARK} />
          <circle cx="26.8" cy="32.4" r=".7" fill="#fff" />
          <circle cx="38.8" cy="32.4" r=".7" fill="#fff" />
        </g>
        {!small && (
          <path
            d={mood < 0 ? 'M22.5 28.6h5.5M36 26.8q3-1.8 6 .2' : 'M22 28.5q3-2 6-.6M42 28.5q-3-2-6-.6'}
            stroke={p.face.hair === FACE.hair.length - 1 ? '#8d8d92' : DARK}
            stroke-width="1.4"
            stroke-linecap="round"
            fill="none"
          />
        )}
        {p.face.glasses && stage !== 'tiny' && (
          <g fill="rgba(255,255,255,.22)" stroke="#39424e" stroke-width="1.5">
            <circle cx="25.5" cy="33" r="5.6" />
            <circle cx="38.5" cy="33" r="5.6" />
            <path d="M31.1 32.3q.9-.8 1.8 0" fill="none" />
          </g>
        )}
        <path
          d="M30.7 37.3q1.3 1.1 2.6 0"
          stroke="rgba(50,20,12,.45)"
          stroke-width="1.3"
          stroke-linecap="round"
          fill="none"
        />
        {mood > 0 ? (
          <path
            d="M26.5 41q5.5 2 11 0q-1 5-5.5 5t-5.5-5z"
            fill="#fff"
            stroke={DARK}
            stroke-width="1.1"
            stroke-linejoin="round"
          />
        ) : (
          <path
            d={mood < 0 ? 'M28.3 43.4l7.4-1' : 'M28 42.8q4 1.7 8 0'}
            stroke={DARK}
            stroke-width="1.6"
            stroke-linecap="round"
            fill="none"
          />
        )}
        {stage === 'old' && (
          <path
            d="M20.5 37.5l-1.3 1M43.5 37.5l1.3 1M24.5 42q-1.2 1.5-.6 3M39.5 42q1.2 1.5.6 3"
            stroke="rgba(50,20,12,.35)"
            stroke-width="1"
            stroke-linecap="round"
            fill="none"
          />
        )}
        {hatOn(hat, shirt)}
      </g>
    </svg>
  );
}

/* ——— Small drawings of the panel's own ——— */

const line = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': 2,
  'aria-hidden': true,
} as const;
const IconPin = () => (
  <svg {...line} stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 21.5c4.5-5 7-8.5 7-12a7 7 0 10-14 0c0 3.5 2.5 7 7 12z" />
    <circle cx="12" cy="9.5" r="2.5" />
  </svg>
);
const IconDiary = () => (
  <svg {...line} stroke-linecap="round" stroke-linejoin="round">
    <path d="M6 3h11a2 2 0 012 2v14a2 2 0 01-2 2H6zM6 3v18M3.5 7.5H6M3.5 12H6M3.5 16.5H6M10 8h5M10 12h5" />
  </svg>
);
const IconHeart = () => (
  <svg {...line} stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0112 7.5 4.2 4.2 0 0119.5 10c0 5.4-7.5 10-7.5 10z" />
  </svg>
);

/* ——— Somebody met: in the inspector ——— */

const ageWords = (p: Person): string => (p.age < 1 ? 'Not yet 1' : String(p.age));

/** Two to five people in words: "Kofi, Ada and Sam". */
const names = (list: readonly Person[]): string =>
  list.length < 2
    ? (list[0]?.first ?? '')
    : `${list
        .slice(0, -1)
        .map((p) => p.first)
        .join(', ')} and ${list.at(-1)!.first}`;

/** Follow them, or, once followed, their diary. */
function FollowButton({ game, person: p }: { game: Game; person: Person }) {
  const people = game.life.people;
  if (people.follows(p.id))
    return (
      <button class="people-btn" data-testid="person-diary" onClick={() => people.show(p.id)}>
        <IconDiary />
        <span>Read {p.first}’s diary</span>
      </button>
    );
  if (people.full)
    return (
      <button class="people-btn" data-testid="person-full" onClick={() => people.show(null)}>
        <IconPeople />
        <span>You follow {FOLLOW.most} already</span>
      </button>
    );
  return (
    <button
      class="people-btn primary"
      data-testid="person-follow"
      title={`Keep ${p.first}’s diary in the People panel`}
      onClick={() => {
        if (people.follow(p.id)) game.audio?.play('place');
      }}
    >
      <IconHeart />
      <span>Follow {p.first}</span>
    </button>
  );
}

/** Somebody: their face, who they are, what they do, what is on their mind. */
function PersonCard(p: {
  game: Game;
  person: Person;
  facts: HomeFacts | null;
  doing?: string;
  bound?: string;
  /** Met out in the street: where they live is news. */
  met?: boolean;
}) {
  const { game, person, facts } = p;
  const people = game.life.people;
  const d = facts && people.doing(person, facts);
  const mind = facts && people.mind(person, facts);
  const where = d && people.where(d);
  const household = facts ? people.household(person, facts).slice(1) : [];
  return (
    <div class="person-card" data-testid="person-card" data-person={personKey(person.id)}>
      <div class="person-top">
        <PersonFace person={person} mood={mind?.mood ?? 1} />
        <div>
          <strong class="person-name" data-testid="person-name">
            {fullName(person)}
          </strong>
          <span class="person-role" data-testid="person-role">
            {ageWords(person)} · {d ? people.role(d) : p.doing}
          </span>
          {where && <span class="person-where">{where}</span>}
        </div>
      </div>
      {mind && (
        <p class="person-says" data-testid="person-mind">
          {mind.text}
        </p>
      )}
      {p.bound && <p class="person-bound">{p.bound}</p>}
      {(household.length > 0 || p.met) && (
        <p class="person-with">
          Lives{p.met && facts ? ` on ${people.street(facts)}` : ''}
          {household.length > 0 ? ` with ${names(household)}` : ''}.
        </p>
      )}
      {facts && people.live && <FollowButton game={game} person={person} />}
    </div>
  );
}

/** What somebody walked or drove here for: the match, or the festival by its name. */
function outFor(game: Game, trip: TripSample): string {
  if (game.world.civics.get(trip.to)?.def === 'stadium') return 'the match';
  const now = game.world.stats.festivals?.now;
  return now?.civic === trip.to ? festivalWords(now.id) : 'a day out';
}

/** A lorry's driver, or somebody from out of town, by why they are here (an `event`: `outFor`). */
const STRANGERS: Partial<Record<TripSample['purpose'], string>> = {
  freight: 'Lorry driver',
  export: 'Lorry driver',
  import: 'Lorry driver',
  incommute: 'Works here, lives in the next town',
  regionshop: 'Over from the next town to shop',
  visit: 'On a day out',
};

/**
 * Who a clicked walker or car is (their inspector's one line of City Life). `back`: on the way home. Without a
 * trip they have arrived: whoever was last looked at, if this was they, so nobody is gone mid-sentence.
 */
export function TripPerson(p: {
  kind: 'walker' | 'car';
  id: number;
  trip?: TripSample;
  back?: boolean;
  who?: PersonId | number;
}) {
  const game = useGame();
  if (!lifeReady('people') || game.readOnly) return null;
  const people = game.life.people;
  if (p.trip) people.lastTrip = { kind: p.kind, id: p.id, trip: p.trip, back: !!p.back, who: p.who };
  const seen = people.lastTrip;
  if (!seen || seen.kind !== p.kind || seen.id !== p.id) return null;
  const { trip, back } = seen;
  const who = people.onTrip(trip, p.kind === 'car', undefined, seen.who);
  if (!who) return null;
  const { person, facts } = who;
  let bound: string | undefined;
  if (trip.purpose === 'shop' && p.trip) {
    const shop = people.place(trip.to);
    const errand = people.errand(trip);
    bound = back
      ? `On the way home with ${errand}.`
      : `${shop ? `Off to the ${shop}` : 'Off to the shops'} for ${errand}.`;
  }
  const lives = isResidents(game.world, trip);
  if (trip.purpose === 'event' && lives && p.trip)
    bound = `${back ? 'Home from' : 'Off to'} ${outFor(game, trip)}${back ? '.' : ', and walking fast.'}`;
  return (
    <PersonCard
      key={personKey(person.id)}
      game={game}
      person={person}
      facts={lives ? facts : null}
      doing={trip.purpose === 'event' ? `Here for ${outFor(game, trip)}` : STRANGERS[trip.purpose]}
      bound={bound}
      met={lives}
    />
  );
}

/** Faces to a row of a home's. */
const ROW = 5;

/** Who lives in a home (its inspector's one line of City Life): their faces, and whoever is tapped. */
export function HomePeople({ id }: { id: number }) {
  const game = useGame();
  const [from, setFrom] = useState(0);
  const people = game.life.people;
  const [who, setWho] = useState<string | null>(null);
  useEffect(() => {
    setFrom(0);
    setWho(null);
  }, [id]);
  // Just introduced to one of them: they come to the door. (The last home's inspector is still up for a moment
  // after another is picked, and nobody there has been sent for.)
  useEffect(() => {
    const here = people.introduced;
    if (here?.home !== id) return;
    setFrom(here.slot - (here.slot % ROW));
    setWho(personKey(here));
    people.introduced = null;
  }, [id, people.introduced]);
  if (!lifeReady('people') || game.readOnly) return null;
  const facts = people.home(id);
  if (!facts?.lived) return null;
  const at = from < facts.pop ? from : 0;
  const row = people.residents(facts, at, ROW);
  const picked = row.find((p) => personKey(p.id) === who);
  return (
    <section class="home-people" data-testid="home-people">
      <h3>Who lives here</h3>
      <div class="people-row">
        {row.map((p) => {
          const key = personKey(p.id);
          return (
            <button
              key={key}
              class={`people-chip ${key === who ? 'active' : ''}`}
              data-testid="home-person"
              aria-pressed={key === who}
              aria-label={`${fullName(p)}, ${p.age}${people.follows(p.id) ? ', followed' : ''}`}
              onClick={() => setWho(key === who ? null : key)}
            >
              <span class="people-chip-face">
                <PersonFace person={p} mood={people.mind(p, facts).mood} />
                {people.follows(p.id) && <IconHeart />}
              </span>
              <span>{p.first}</span>
            </button>
          );
        })}
        {facts.pop > ROW && (
          <button
            class="people-chip people-more"
            data-testid="home-people-more"
            aria-label="Meet more of the people here"
            onClick={() => {
              setFrom(at + ROW < facts.pop ? at + ROW : 0);
              setWho(null);
            }}
          >
            <span class="people-chip-face">›</span>
            <span>{at + ROW < facts.pop ? `+${facts.pop - at - ROW}` : 'Again'}</span>
          </button>
        )}
      </div>
      {picked && <PersonCard key={who} game={game} person={picked} facts={facts} />}
    </section>
  );
}

/* ——— The People panel ——— */

export function PeoplePanel() {
  const game = useGameUpdates(500);
  const people = game.life.people;
  const f = people.showing ? people.followed.find((x) => personKey(x.id) === people.showing) : undefined;
  return (
    <>
      <NameTags />
      <LifePanel
        game={game}
        id="people"
        aside={
          people.followed.length ? (
            <span class="people-count" data-testid="people-count">
              {people.followed.length} of {FOLLOW.most}
            </span>
          ) : undefined
        }
      >
        {f ? <Diary key={people.showing} game={game} f={f} /> : <Everybody game={game} />}
      </LifePanel>
    </>
  );
}

/** Be introduced to somebody: their door, and who it is. */
function IntroduceButton({ game, first }: { game: Game; first: boolean }) {
  const [none, setNone] = useState(false);
  return (
    <>
      <button
        class={`people-btn ${first ? 'primary' : ''}`}
        data-testid="people-introduce"
        onClick={() => void game.life.people.introduce().then((p) => setNone(!p))}
      >
        <IconPeople />
        <span>{first ? 'Introduce me to someone' : 'Meet somebody new'}</span>
      </button>
      {none && <p class="people-none">Nobody has moved in yet. Zone some homes, and put the kettle on.</p>}
    </>
  );
}

function Everybody({ game }: { game: Game }) {
  const people = game.life.people;
  if (!people.live)
    return (
      <div class="people-empty">
        <Empty icon={IconPeople} title="Everybody’s busy">
          The people of a city of your own keep diaries. Here you can only say hello.
        </Empty>
      </div>
    );
  if (!people.followed.length)
    return (
      <div class="people-empty">
        <Empty icon={IconPeople} title="Who lives here, then?">
          Pick anybody in the street, or a home, to meet them. Follow up to {FOLLOW.most}, and read what they
          write about your city.
        </Empty>
        <IntroduceButton game={game} first />
      </div>
    );
  return (
    <>
      <ul class="people-list">
        {people.followed.map((f) => (
          <li key={personKey(f.id)}>
            <FollowedCard game={game} f={f} />
          </li>
        ))}
      </ul>
      {!people.full && <IntroduceButton game={game} first={false} />}
    </>
  );
}

/** One of the followed: a face, what they do, and the last thing they wrote. */
function FollowedCard({ game, f }: { game: Game; f: Followed }) {
  const people = game.life.people;
  const p = people.person(f.id);
  const facts = f.gone ? null : people.factsOf(f);
  const d = facts && people.doing(p, facts);
  const last = f.diary.findLast((e) => diaryText(e));
  const fresh = people.unread(f);
  return (
    <div class={`people-card ${f.gone ? 'gone' : ''}`} data-testid="people-card">
      <button class="people-open" data-testid="people-open" onClick={() => people.show(f.id)}>
        <PersonFace person={p} mood={facts ? people.mind(p, facts).mood : 1} />
        <span class="people-text">
          <strong>
            {fullName(p)}
            {fresh && <em>New</em>}
          </strong>
          <span class="person-role">
            {f.gone
              ? `Moved away from ${f.gone.from}`
              : `${ageWords(p)} · ${d ? people.role(d) : (f.at?.street ?? '')}`}
          </span>
          {last && <span class="people-last">{diaryText(last)}</span>}
        </span>
      </button>
      {!f.gone && (
        <button
          class="people-find"
          data-testid="people-find"
          aria-label={`Find ${p.first}`}
          title={`Find ${p.first}`}
          onClick={() => people.find(f)}
        >
          <IconPin />
        </button>
      )}
    </div>
  );
}

/** A diary, newest first, a month to a heading. */
function Entries({ list }: { list: readonly DiaryEntry[] }) {
  const months: { k: number; said: { key: number; text: string }[] }[] = [];
  list.forEach((e, key) => {
    const text = diaryText(e);
    if (!text) return;
    const k = dateOf(e.tick).totalMonths;
    if (months[0]?.k !== k) months.unshift({ k, said: [] });
    months[0]!.said.unshift({ key, text });
  });
  return (
    <ol class="diary" data-testid="diary">
      {months.map((m) => (
        <li key={m.k}>
          <h4>{monthLabel(m.k)}</h4>
          {m.said.map((s) => (
            <p key={s.key} data-testid="diary-entry">
              {s.text}
            </p>
          ))}
        </li>
      ))}
    </ol>
  );
}

/** One of the followed, in full. */
function Diary({ game, f }: { game: Game; f: Followed }) {
  const people = game.life.people;
  const [asking, setAsking] = useState(false);
  const p = people.person(f.id);
  const facts = f.gone ? null : people.factsOf(f);
  const d = facts && people.doing(p, facts);
  const where = d && people.where(d);
  const mind = facts && people.mind(p, facts);
  const household = facts ? people.household(p, facts).slice(1) : [];
  return (
    <div class="people-diary" data-testid="people-diary">
      <button class="people-back" data-testid="people-back" onClick={() => people.show(null)}>
        <IconBack />
        <span>Everybody</span>
      </button>
      <div class="person-top">
        <PersonFace person={p} mood={mind?.mood ?? 1} />
        <div>
          <strong class="person-name" data-testid="person-name">
            {fullName(p)}
          </strong>
          <span class="person-role">
            {f.gone ? 'Moved away' : `${ageWords(p)}${d ? ` · ${people.role(d)}` : ''}`}
          </span>
          {where && <span class="person-where">{where}</span>}
          <span class="person-where">
            {f.gone ? `Once of ${f.gone.from}` : `Lives on ${f.at?.street ?? 'a street in town'}`}
          </span>
        </div>
      </div>
      {mind && <p class="person-says">{mind.text}</p>}
      {household.length > 0 && <p class="person-with">Lives with {names(household)}.</p>}
      {f.gone ? (
        <Neighbour game={game} f={f} />
      ) : asking ? (
        <div
          class="people-ask"
          role="alertdialog"
          aria-label={`Stop following ${p.first}`}
          data-testid="people-ask"
        >
          <p>Stop following {p.first}? Their diary goes too.</p>
          <button class="people-btn" data-testid="people-keep" onClick={() => setAsking(false)}>
            Keep following
          </button>
          <button class="people-btn" data-testid="people-unfollow-yes" onClick={() => people.unfollow(f.id)}>
            Stop following
          </button>
        </div>
      ) : (
        <div class="people-actions">
          <button class="people-btn primary" data-testid="diary-find" onClick={() => people.find(f)}>
            <IconPin />
            <span>Find {p.first}</span>
          </button>
          <button class="people-btn quiet" data-testid="people-unfollow" onClick={() => setAsking(true)}>
            Stop following
          </button>
        </div>
      )}
      <h3>Diary</h3>
      <Entries list={f.diary} />
    </div>
  );
}

/** They have moved away: somebody from round the corner to follow instead, or their diary put away. */
function Neighbour({ game, f }: { game: Game; f: Followed }) {
  const people = game.life.people;
  const [next, setNext] = useState<{ person: Person; facts: HomeFacts } | null>(null);
  useEffect(() => {
    let live = true;
    void people.neighbour(f).then((n) => live && setNext(n));
    return () => {
      live = false;
    };
  }, [people, f]);
  const d = next && people.doing(next.person, next.facts);
  return (
    <div class="people-next" data-testid="people-next">
      {next && d && (
        <>
          <PersonFace person={next.person} />
          <p>
            <strong>{fullName(next.person)}</strong> lives round the corner. {next.person.age},{' '}
            {people.role(d).toLowerCase()}, and says hello.
          </p>
          <button
            class="people-btn primary"
            data-testid="people-instead"
            onClick={() => {
              people.unfollow(f.id);
              if (people.follow(next.person.id)) people.show(next.person.id);
            }}
          >
            <IconHeart />
            <span>Follow {next.person.first} instead</span>
          </button>
        </>
      )}
      <button class="people-btn quiet" data-testid="people-away" onClick={() => people.unfollow(f.id)}>
        Put the diary away
      </button>
    </div>
  );
}

/* ——— Names over the heads of those the player knows, out in the street ——— */

/** How often who is out is looked at again (ms), and how high above the ground a name stands (m). */
const LOOK_MS = 300;
const OVER = { walker: 2.6, car: 3.2 };
/** From higher up than this (m) nobody could be told apart. */
const TAGS_BELOW = 420;

/**
 * A small name over whoever the player follows, when they are out in the street, and over the walker or
 * driver being looked at. Who is out is worked out a few times a second; where they are, each frame.
 */
function NameTags() {
  const game = useGame();
  const [out, setOut] = useState<Sighting[]>([]);
  const tags = useRef(new Map<string, HTMLElement>());
  const people = game.life.people;
  useEffect(() => {
    if (!lifeReady('people')) return;
    let frame = 0;
    let looked = -Infinity;
    let seen: Sighting[] = [];
    const v = new Vector3();
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const r = game.renderer;
      if (now - looked >= LOOK_MS) {
        looked = now;
        const sel = game.selected;
        const picked = sel?.kind === 'walker' || sel?.kind === 'car' ? { kind: sel.kind, id: sel.id } : null;
        const show =
          (picked || people.followed.length) &&
          !game.photo &&
          !game.readOnly &&
          game.mode === 'play' &&
          r.controller.current.distance < TAGS_BELOW;
        const next = show ? people.sightings(picked) : [];
        const same =
          next.length === seen.length &&
          next.every((s, k) => s.kind === seen[k]!.kind && s.id === seen[k]!.id);
        seen = next;
        if (!same) setOut(next);
      }
      if (!seen.length) return;
      const box = r.canvas.getBoundingClientRect();
      for (const s of seen) {
        const el = tags.current.get(`${s.kind}${s.id}`);
        const o = s.kind === 'car' ? r.traffic.car(s.id) : r.pedestrians.walker(s.id);
        if (!el) continue;
        if (!o) {
          el.style.visibility = 'hidden';
          continue;
        }
        v.set(o.x, o.y + OVER[s.kind], o.z).project(r.camera);
        const x = box.left + ((v.x + 1) / 2) * box.width;
        const y = box.top + ((1 - v.y) / 2) * box.height;
        el.style.visibility = v.z > 1 ? 'hidden' : 'visible';
        el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
      }
    };
    frame = requestAnimationFrame(loop);
    // A name is the first thing anybody clicks, and it isn't the map's: the select tool asks here first.
    people.tagAt = (x, y) => {
      const on = seen.find((s) => {
        const el = tags.current.get(`${s.kind}${s.id}`);
        if (!el || el.style.visibility === 'hidden') return false;
        const b = el.getBoundingClientRect();
        return x >= b.left - 4 && x <= b.right + 4 && y >= b.top - 4 && y <= b.bottom + 4;
      });
      return on ? { kind: on.kind, id: on.id } : null;
    };
    return () => {
      cancelAnimationFrame(frame);
      people.tagAt = () => null;
    };
  }, [game, people]);
  if (!out.length) return null;
  return (
    <div class="people-tags" aria-hidden="true" data-testid="people-tags">
      {out.map((s) => (
        <span
          key={`${s.kind}${s.id}`}
          class={`people-tag ${people.followed.some((f) => samePerson(f.id, s.person.id)) ? 'known' : ''}`}
          ref={(el: HTMLElement | null) => {
            if (el) tags.current.set(`${s.kind}${s.id}`, el);
            else tags.current.delete(`${s.kind}${s.id}`);
          }}
        >
          {s.person.first}
        </span>
      ))}
    </div>
  );
}
