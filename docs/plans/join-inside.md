# Step Inside, joined: the door

The street (`docs/plans/step-inside.md`) and the rooms (`docs/plans/inside.md`) were made apart. This is what joins them
(branch `join-inside`), and why it is as it is.

## Through a door

- **The button by a door** says "Go in", and under it what is behind it (`Offer.note`): the design's own name ("Mansard
  flats"), because a street of twenty "Courtyard apartments" is no street. The room carries the same name.
- **Nobody can go in** (empty, flooded, being mended): the button says "Knock", and the street says why. A door never
  leads to an empty screen, and never to no answer.
- **The player walks the last steps by themselves** (under a second), so the camera and the room have the same moment to
  get ready, and it reads as going in rather than as a page changing.
- **Several homes behind one door**: the bells by the front door are looked at first, whose they are and who is in (lit,
  dark, or blue for in bed). A household is chosen by looking for a light, not by "3 of 18".
- **The change over** is one soft fade from the street to the room and back (0.24 s), never through a plain bright
  colour: what is round the room has the hour's own colour. None at all with less motion.
- **The same person, feet and hands** indoors and out: `Walker`, `Controls` and `OUTFIT` (`src/client/profile.ts`) are
  one. `RoomPlace` (`src/inside/roomPlace.ts`) tells the walker of a room what `CityPlace` tells it of the city. So G
  uses what is near, Q and E turn, the space bar jumps, and "Other hand" is the street's own left-handed setting.
- **A key held across the doorway goes on meaning the way they went** (`Carry`), or whoever walks down the picture and out
  of the door would turn round on the step and walk back in.
- **Out again**: by the door, the button, Escape or Back, they stand a step or two outside the door they went in by,
  their back to it. The camera looks over their shoulder, or, with the wall at its back, along the pavement: straight
  ahead it was in their hat. The door's place is remembered, not the building, which may be gone by then.
- **By car**: the button only shows on foot.
- **The street waits as it was left** while they are indoors (a job and its clock, a parked car): it is the player's own
  toy, and coming out to a job lost would teach them never to go in. The city outside goes on at its own pace.
- **Hide and seek**: nobody hides indoors, and a round or a race that begins calls whoever is indoors out into the
  street (`Indoors.drop`).

## What the others see

Whoever goes in vanishes at the door, and their name over it says "indoors". This is one more word in a number the
street already sent and the relay already checks and caps: `inside`, last of `DOINGS` in `relay/street.ts` (protocol
12, which hasn't been out before this). They don't meet each other inside the same room yet.

## The phone

- While a room is open the city isn't drawn and gives back what its picture is made in (`GameRenderer.rest`); it is drawn
  twice behind the room before that fades away again.
- What only the late parts share, the walker and the kit's pieces say, is a file the bundler names as it likes: a first
  visit doesn't fetch it (`extrasOf` in `scripts/vite-pwa.ts`).
