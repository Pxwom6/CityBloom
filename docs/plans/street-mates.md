# Step Inside, step 3: with mates

Friends who share a city see each other down in the street, wave, honk, race and play hide and seek. The brief is
`step-inside.md`. **The protocol goes to 12** (11 is the new buildings' branch, which ships first).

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

**Older pages.** A shared city has always taken only its own version and says kindly which page is to reload
(`versionWords`). A region still takes 5 to 12; a page before 12 is told nothing of the street and shown to nobody in it.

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
- **A dropped line** is waited for 20 s, then left out.

## Decisions, with why

- **Friends walk through each other**, and the traffic brakes for them. A friend who could block you could spoil the game.
- **The room thins, the sender predicts.** A page sends only when the others' guess of it is wrong (`teller.ts`), and the room
  passes on less to whoever is far away. Standing still costs nothing.
- **Shown 160 ms behind**, on the sender's clock: smooth on a line that delivers in lumps.
- **Friends above are toy balloons** in their colour, over the place they look at.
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

Measured by `npx tsx scripts/dev/streetbudget.ts`; the table goes here once the page sends.
