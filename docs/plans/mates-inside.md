# Step Inside: friends in the same room

Two friends who go through the same door meet behind it: each in their own clothes, walking, sitting, jumping and waving, and
what one of them sets going goes for both. It builds on `street-mates.md` (who is where, the messages, the names) and
`inside.md` (the rooms).

## Rules it keeps

- **Presence, not commands**, as in the street: nothing reaches the sim, the save or the hash.
- **Numbers only.** What a page says of a room is cleaned by the relay (`cleanRoom`, `cleanToys`, `relay/street.ts`), and a bad
  part is dropped. A receiving page puts whoever says they are in a wall back inside it, and knows only its own room's toys.
- **Nobody listening, nothing said.** Alone in the city: no word. A friend elsewhere: which room it is, said twice, and then
  silence however much one runs about in it.
- **The protocol number stays the joiner's 13**, and the save's 35: everything here is an optional field of `st`.
- **Nothing more in the first download.** The room's part comes with the first door, the friends' with the first friend.

## The messages

`st` as in the street, where `s` is the door out there and `doing` is `inside`, and besides:

| Field | What it is |
| --- | --- |
| `r` | building or civic (0/1), its number, which door; x y z cm in the room, the way they face, speed, what they do |
| `y` | what has been set going: threes of a toy's number, how often it was touched, on or off; 16 at most |
| `h` | how often they have waved in here |
| `c` | how often they have called "Come here!" (from the street too) |

`doing` has four new ones at its end: `sit`, `lie`, `dance`, and `away` (their page is out of sight).

**Who is told** (`StreetDesk`): going in, out or next door, a page put away or taken up, and a call go to everybody at once.
Everything else that is said in a room goes only to whoever is in it.

## Decisions, with why

- **Toys have no referee.** Each page keeps, for each toy, how often it was touched and whether it is on; the higher count
  holds, and of two with the same count the one that is on. So words may come twice, late or the wrong way round, and two who
  press at once have pressed once. (A referee would cost a journey there and back before one's own tap did anything.)
- **A toy's number is made of its name and its place**, not of its place in a list: a room furnished a little otherwise on
  another page still agrees on all that both have.
- **What has played once and is over isn't played for a latecomer**, what is on is on for them. (A room that rings all its bells as you come in
  is a fright.)
- **What goes by foot is told of as a tap is** (it used to go on each page for whoever was *seen* to step on it: a corner cut, a
  word lost or a late start made two pages see two different things, which a barbell for two shows at once). Keys that a friend
  runs over come several to a word: they are heard 50 ms apart, so a tune stays a tune.
- **Whoever comes in on the middle of something sees the rest of it**: a word also says, for what plays once, how long it has been
  going, as one more triple under a number no thing in the room has. An older page passes it over; no change of protocol.
- **Of two presses at almost the same moment, the first began it**, on every page.
- **They come in by the door and walk out by it**, at a run and in 1.7 s at the most: somebody who vanishes looks like a fault.
  A phone put away, or a dropped line, fades in dots instead: nobody went anywhere.
- **A phone that is away for a moment keeps its place** (faint, "away for a moment" in the list); whoever leaves the city is gone.
- **Sitting and lying down are new, for one player too**: a button by any free chair or bed, or a tap on it. Friends in a room
  sit down together before they do anything else. Of two on one chair the lower number keeps it.
- **Friends make room for each other** as in the street, but never into a chair or a wall.
- **A tap on a friend waves to them**: it is what one tries first.
- **Friends' names go over the townspeople's**, in their colours, and one over the other where two stand close.
- **From the street**: over the door "Sam, in the chocolate works"; the list says the same with "Go in"; the door's own button
  says "Sam is in here"; and by the bells of a block the right one is lit. One tap goes down, to the door and in.
- **"Come here!" is a card, not a line of text**: who, where they are, and "On my way!", for 15 s, at most every 4 s, wherever the
  other player is (above, in the street, in another room). It is the one way to say "I'm in here" without typing.
- **Dancing is the silly thing.** A button when a friend is there. The floor lights up in squares round whoever dances; with
  two, the room goes dim, a mirror ball comes down, its spots go round the walls, there is a tune, and the townspeople who stand
  about join in; with every one more the light reaches further. Nobody switches it on: each page makes it of who is dancing, so
  it costs one word. *Hide and seek indoors* was the other idea: a doll's-house room shows everything, so there is nowhere to hide.
- **They dance in time.** The beat (squares, spots, ball, everybody's bounce, the tune) is taken from one clock, the room's: the
  relay says what time it is with every word from in a room (`at`, beside `r`; an older page ignores it), and each page keeps
  how far its own clock is out by the quickest word of the last minute and half the way there and back (`src/net/roomClock.ts`).
  *Not the city's ticks*, which every page has too: they stop when the city is paused, go two or three times as fast at a
  higher speed, slow down for a slow phone, and don't exist between a visitor and whose city it is; and each page runs them a
  few tenths of a second apart. Without a word from the room (an older one, or nobody else here) a page goes by the device's own
  time, which is the same on most phones to a few hundredths. The tune is played beat by beat, each handed to the loudspeaker
  a quarter of a second before it is due. A toy that plays when it is touched still does so when the touch is heard of: that is
  a sound a finger made, not something to keep time with.
- **A chair behind a toy**: a tap sits down when the finger is nearer the chair than the middle of the toy. On the toy itself, only
  at the chair's very middle (`lost-tap.md`: the see-saw's own end was the chair's).
- **Softened flashes** turn the beat off in the lights; less motion stops ball and spots.

## Network

`npx tsx scripts/dev/streetbudget.ts [minutes]` has a second table for rooms, through the page's own `RoomTeller` and the room's
own `StreetDesk`: somebody walks, sits, dances, jumps, and touches a toy every ten seconds.

| Where | Each sends | Rooms, an hour | All, an hour |
| --- | --- | --- | --- |
| 1, alone in the city | nothing | 0 | 10,800 |
| 2, each in a room of their own | two words | 4 | 14,400 |
| 2 in one room | 0.8 a second | 6,000 (0.4 MB) | 20,400 |
| 4 in one room | 0.8 a second | 11,600 (0.8 MB) | 33,200 |
| 8 in one room | 0.8 a second | 23,000 (1.7 MB) | 59,000 |

The street itself sends what it did (2 together: 14,100 an hour before and after), so two friends who go inside cost less than
half of what they cost on the pavement. The caps are the street's.

**The first download** is what it was: 1,608 KB before the menu, 2,252 KB with what is kept for offline play.

## In time

`matesinside.mjs … --only beat` has two pages dance for 45 s, each on a line of its own to the relay (so long there and back, in
order, with jitter) and with its own clock set wrong, and asks each when it plays which beat:

| Lines there and back (ms) | Clocks out by | The same beat, apart: middle, worst | Its notes at the loudspeaker |
| --- | --- | --- | --- |
| 10 and 10 | right | 1.5 ms, 7 ms | 1.5 ms |
| 10 and 90 | 0 and +0.7 s | 2.4 ms, 23 ms | 2.3 ms |
| 60 and 140 | −0.4 s and +3 s | 11.5 ms, 38 ms | 11.4 ms |

(The worst are of the first seconds, before a page has measured its line.)

## What a full room costs a phone

`npx tsx scripts/dev/roomfriends.ts`: a page at the phone's quality, 844 x 390, in the Mansard store with three townspeople, and
made-up friends in all sorts of clothes walking round and round in it. A room holds eight players, so seven friends are the most.
The processor is slowed four times. *Work* is all that the page's own thread does, a frame.

| Friends | Work, before | Work, now | Triangles, both passes | Scripts' memory | The card's memory |
| --- | --- | --- | --- | --- | --- |
| none | 1.7 ms | 1.5 ms | 94,000 | 27.1 MB | 37.7 MB |
| 2 | – | – | 118,000 | +1 MB | +0.5 MB |
| 4 | – | – | 142,000 | +2 MB | +1.1 MB |
| 7, walking | 3.0 ms | 2.3 ms | 174,000 | +2.5 MB | +1.9 MB |
| 7, dancing | 2.3 ms | 2.4 ms | 175,000 | +2.6 MB | +2 MB |

(With two and four the work is about what it is with seven. Before and now: the middle of three runs of each, turn about, on a Mac with other work on, which moves a run by a third. On a
quieter one it was 1.4 ms alone and 1.9 with seven.) Sixty frames a second throughout. It was the names over their heads that
cost, not the friends: each time one moves the browser goes over its page again, for two friends as for seven. So a name's place
and its looks are two elements now, a style is set only when it changes, and names move at half the frames; and everybody's
joints are worked out without leaving anything for the page to clear up (`src/inside/stance.ts`). The names' own share went from
0.65 ms a frame to 0.26. **A full room still costs about half as much again as an empty one**, under a millisecond of the
sixteen a frame has.

## Weak spots, and what could come next

- **Nobody has tried it on two real iPhones.** Playwright's phones (Chromium and WebKit) did all of it by touch.
- **The tune's timing is measured in browsers on one Mac**, as each page hands it to its loudspeaker: what an iPhone's own sound
  adds to that (and headphones without a wire, a good deal) is not known. A line that is much slower one way than the other puts
  a page out by half the difference.
- **A visitor's copy of the city is as old as their visit**: in a building that has been rebuilt since, they are "indoors" to
  whoever's city it is, and the two don't meet.

## Where it is

| File | What |
| --- | --- |
| `relay/street.ts` | the words' cleaning, and who is told |
| `src/inside/company.ts` | the friends in a room: in, about, out, faded, and whose toys go |
| `src/inside/roomTeller.ts`, `toybox.ts` | what is said of a room and when; the toys' counts |
| `src/inside/disco.ts` | the dance floor and the mirror ball |
| `src/net/roomClock.ts` | what time it is in the room, for the beat |
| `src/street/mates/mates.ts` | where friends are, calls, going in after one, a page put away |
| `src/ui/inside/stage.ts` | the room's frame: friends, seats, waves, dancing |
| `src/ui/street/MatesInRoom.tsx` | the button and panel in a room |
| `src/street/placeName.ts`, `inThe.ts` | what a place is called, alone and in a sentence |

Pictures: `scripts/dev/matesinside.mjs` (its head says how). Tests: `relay/tests/streetRooms.test.ts`,
`tests/inside/company.test.ts`, `tests/inThe.test.ts`, `e2e/mates-inside.spec.ts` (Chromium and WebKit: a shared city, and a visit).
