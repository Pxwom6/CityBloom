# Step Inside, step 3: with mates

Friends who share a city see each other down in the street, wave, honk, race and play hide and seek. The brief is
`step-inside.md`. **The protocol goes to 13** (11 is the new buildings, 12 the bug swarm's rules; both ship first).

## Rules it keeps

- **Presence, not commands.** Nothing goes into the sim, the save or the hash. A room whose players all stay above never
  makes a `StreetDesk`, hears nothing and pays nothing.
- **What a page receives is untrusted.** The room cleans every number (`relay/street.ts`), and the page draws only what it
  knows. No words of a player's own travel: names are the room's cleaned ones, emotes are the set ones (`MATCH.emotes`).
- **Nonsense is dropped, not punished.** A malformed street message is ignored; any other malformed message still ends the
  connection, as before. A fault in the street mustn't cost a friend the city.
- **No row is ever written** for the street, in a room or a region.

## The messages

| Message | From a page | To the others |
| --- | --- | --- |
| `st` | `s`: seven whole numbers (own clock ms, x y z cm, heading, speed, doing); `w` cap and car when news; `b` horn count | the same with `from` |
| `st up` | back above | the same with `from` |
| `sg` | a game: `make`, `join`, `leave`, `start`, `again`, `done {ms}`, `due` | the whole game as it stands, and the room's clock |
| `stin` | a visitor in a region: "I am in city n" | `stwho`: who is in that city's street |
| `cheer` | the set emotes, as in a shared city | in a region too |

A kind of car the page doesn't know is passed on and drawn as the plain hatchback, never refused: more kinds are coming.

**Older pages, told plainly.** A shared city has always taken only its own version: a page on 12 hears "This city is on a
newer version of Citybloom: reload to update, then come back with the same code. New in it: meet your friends down in the
street, race them and play hide and seek". A region still takes 5 to 13 and all of it goes on working for a page on 12. The
first time a friend walks in its city that page hears, once, "Sam is walking about in your city. Reload Citybloom to see them
there and go down to say hello: this page is from before that", and Sam hears "Ada is here too, but has to reload to see you".

## Who decides

The room is the referee and the rules are pure (`relay/streetGame.ts`, no clock and no dice of its own). It sends the whole
game each time it changes, so every page shows the same one, a newcomer needs one message, and a rejoiner catches up by
being told. Deadlines run on the room's timer, and a page whose own clock says something is due asks (`due`), so a room
without timers works too.

- **Race.** The page of whoever asks lays the course with the page's own copy of the roads (`course.ts`). First home wins, by
  each racer's own watch, because a slow line shouldn't lose a race; the room only believes a time from somebody it has seen
  near the finish, no quicker than anything can go, and no more than 2.5 s better than its own watch says.
- **Hide and seek.** One counts 25 s, the rest hide within 130 m. The room tags: 2.6 m apart, on foot, about the same height.
  Whoever is found helps to look. First found counts next time. Three minutes.
- **A dropped line** is waited for 20 s, then left out. On the page it belongs to the game goes on meanwhile: a hider stays
  where they hid, a racer's own watch stops as they come home. A visitor in a friend's city is given their number back.
  A line that was lost is tried again at once when its player is back on the page or on a network, in a region too (`whenBack`);
  a visitor's is given up after a minute of tries, and tried anew then, or when they next go down.
- **It begins for everybody who said yes**: out of a room, off a ride; and a racer who hears of it only after the off is put on
  the grid all the same.

## Decisions, with why

- **Friends walk through each other**, and the traffic brakes for them. A friend who could block you could spoil the game.
  Two in one place make room (`apart.ts`): each page moves its own player over, a car to its side only, too slowly to hold
  anybody up. Without it two racers whose cars both keep to the lane drive the whole race inside each other.
- **The room thins, the sender predicts.** A page sends only when the others' guess of it is wrong (`teller.ts`), and the room
  passes on less to whoever is far away. Standing still costs nothing.
- **Shown 160 ms behind**, on the sender's clock: smooth on a line that delivers in lumps.
- **Friends above are toy balloons** in their colour, over the place they look at.
- **An arrow to a friend out of the picture** stands at the side they are nearer by, in the upper half: below are the thumbs,
  in the middle the player. Two never lie on each other; if there is no room the farthest is left to the panel.
- **"Stop playing"** is in the panel, and on the counting screen, which covers the rest. The others play on if enough are left.
- **Emotes reuse `cheer`.** One set, one cap, already tested.
- **Hidden players aren't shown to whoever looks**: no name, no arrow. The room still sends their place, since it sends
  everyone's; a changed page could read it. Among mates that is a fair trade for one road of messages.

## A friend's city in a region

A visitor's page opens a connection of its own to the region room the first time they go down, says which city it is in,
and sees whoever else is there: other visitors and the player whose city it is. The region's own two messages a second stay
as they are; the street has its own allowance.

What it can't do: **the visited city is the last save the region keeps**, up to about ten minutes old, while its player walks
in the city as it is now. A street built since is missing for the visitor, who sees their friend on grass. Mending that
takes the visitor joining the city itself, as a player without permissions, which is a shared room and not a region.

## Network

`npx tsx scripts/dev/streetbudget.ts [minutes]`: players who walk (40 %), drive (40 %) and stand (20 %), through the page's
own `Teller` and the room's own `StreetDesk`. "All" adds what a shared city says anyway: `status` and `clock`, and `here` from
whoever is above.

| Down | How near | Each sends | Street, an hour | All, an hour | To each, an hour | Free hours a day |
| --- | --- | --- | --- | --- | --- | --- |
| 2 | together | 2.0 a second | 14,100 (0.7 MB) | 28,500 | 0.4 MB | 70 |
| 4 | together | 2.3 a second | 32,600 (1.6 MB) | 54,200 | 1.3 MB | 37 |
| 8 | together | 2.3 a second | 67,400 (3.3 MB) | 103,400 | 3.0 MB | 19 |
| 2 | 900 m apart | 0.9 a second | 6,100 (0.3 MB) | 20,500 | 0.2 MB | 98 |
| 4 | 900 m apart | 0.8 a second | 11,900 (0.6 MB) | 33,500 | 0.5 MB | 60 |
| 8 | 900 m apart | 0.8 a second | 24,000 (1.2 MB) | 60,000 | 1.3 MB | 33 |

- **The free plan**: 100,000 requests a day, twenty messages in to a request, messages out free. So eight friends together all
  hour cost 5,200 requests, about a quarter more than the same eight playing above (4,200: there `here` goes instead). No rows.
- **Time awake** (13,000 GB-s a day, 28 h of one room) is the same with or without the street in a shared city, which is awake
  while it is played. In a region it is new: a region sleeps between reports, and people walking there keep it awake.
- **Less when it needn't be more**: nobody else online, nothing; everybody's page away, once in 5 s; the nearest who looks over
  320 m off, once a second; within 320 m, 2.4 a second at most; standing still, nothing after the last word said twice.
- **Caps** (`STREET_LIMITS`): 7 a second a player (burst 16), 40 a second a room (burst 80), 2 asks of a game a second. After
  400,000 street messages in a UTC day, a fifth of the day's plan, the room asks everybody to keep to one a second.

## What it costs a page

- **The first download**: 1.7 KB packed (the door and the line to the room). The rest is the late part `mates` (39 KB, 15 KB
  packed, and its styles), fetched when a friend goes down or this player does in a shared city.
- **A frame** with 1, 3 and 7 friends driving round the player at an iPhone's size sideways (`matesshot.mjs --only crowd`):
  0.05, 0.06 and 0.07 ms of work on the owner's Mac, and 0, 16 and 45 draw calls (15,600 triangles) more than the 99 (677,000)
  of the street without them. Not measured on a phone.

## Looking and measuring

`node scripts/dev/matesshot.mjs <out> --only meet,cars,night,panel,race,hide,above,heights,crowd [--device
phone|laptop|upright] [--city save] [--seed n] [--port 4310] [--relay 8910]` (after `VITE_RELAY_URL=ws://127.0.0.1:8910 npx
vite build --mode test --outDir dist-mates`) plays two friends on two pages and takes both their pictures. `npx tsx
scripts/dev/streetspots.ts save …` says which saves have a street bridge or a hilly street, `scripts/dev/streetbudget.ts` is
the network's. Test API `__game.street.mates()`, `mate()`, `heights()`, `crowd(n)`, `short(m)`. Tests:
`relay/tests/{street,streetGame}.test.ts`, `tests/street{Mates,Line,Friend,Tags,Apart}.test.ts`, `e2e/street-mates.spec.ts`.
