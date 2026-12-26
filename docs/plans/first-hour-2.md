# The first hour, with Step Inside in it

Played on 26 December 2026 by touch alone, as somebody who has never seen the game: from the main menu through the
tutorial to 500 residents, down into the street, into a home and a shop, a taxi job, a ride in a park, back up, and a
friend's visit. Once on an iPhone held sideways, once upright. In *slanted* letters, why each was settled as it was.
Pictures, before and after: `docs/screenshots/first-hour-2/first.jpg` (upright), `sideways.jpg`. Tests:
`e2e/first-hour-phone.spec.ts` (all ten fail on the build before), `tests/{firstRoad,badgeWords,serveRoot}.test.ts` and
more in `tutorial`, `news`, `placeTool`, `roadTool`, `fastHands`, `gameRooms`.

## Do they find out that they can walk?

Now, yes: at 40 residents the tutorial says "Go and say hello: tap Walk", and the yellow button is there. Before, that
card came while the button was hidden, for every phone player who followed the tutorial. Rides they do not find in a first
hour (a theme park opens at 5,000 residents), and nobody is told that walking can be switched off. Both are under "Left".

## Found and mended

| What happened | Now |
| --- | --- |
| "Tap Walk, and meet them in the street", with no Walk button on the screen: it hid behind any open row of choices, and by touch a row stays open after everything built. | The button is there whenever nothing is in hand, above the row. *An open row is no tool in hand.* |
| A tap on a street low on an upright screen opened its sheet under the finger, and the same tap pressed the button there: a street became one-way unasked. | A press that began on the map presses nothing in the sheet it opened. |
| Upright, "drag out from the end of the highway" with that end off the screen; the only loose end in sight was a railway's. | The camera shows it, clear of the card, with an arrow on the spot. *A place needs pointing at as much as a button.* |
| The arrow at the septic tanks pointed past the edge of the row. | The row brings them into sight, once. *Then it is the player's to move.* |
| A short first road is full at 35 residents, and the step waits for 40: the card, folded by then, said to go on watching. | "Your homes are full. Zone more (green)", with the arrow on Zones; a folded card opens again when there is something new to do. *A newcomer's first road is short.* |
| A tap on anything locked (theme park, zoo, boulevard) did nothing. | It says what unlocks it, on the card a held finger already got. *One card, two ways to it.* |
| A new city founded without the tutorial opened with "Step 17 of 18" of the last one. | The tutorial belongs to the town it was begun in. |
| Industry, the tanks and the pump on the one first road: months later a skull over every home, people leaving, no word of why. | The water card says to keep the pump clear of both; the question before building says "the ground here is polluted"; and a lesson, "The tap water is dirty", shows the pump. *The game knew, and told only a mouse in the desert.* |
| A home's card said "Occupied"; what its badge meant was below the fold. | The first line under it says so, and what helps; ill from the tap water, it says that, and no longer "Everyone is well" beneath. |
| "Not enough money", with no price anywhere by touch. | "Not enough money: Wind turbines cost $3,500." |
| A road that joins nothing was offered with its price alone. | "This road doesn't join any other yet. It costs ..." |
| The host, in the tutorial, never heard that a friend had come: tips wait for its end. | "A friend is here" comes as one of its lessons. |
| The room card came to the host too, was longer than a sideways screen, and its button was below the edge. | A friend's only; short on a phone; the button is always on the screen; it says to meet in the street; tips wait until it is read (one landed on top and pushed the button away again). *As its own comment said it should be.* |
| "Wind turbines ... replaces"; no word on how a second road is begun. | Mended. |

Every one of these is something the player sees, in words or in which card comes when, except the press that fell
through to a sheet. No rule of the city changed. `src/sim/world/civic.ts` tells the preview of a pump that the ground is
polluted on every land, as it did in the desert: words for the hint, not part of the city's state.

**Not the game, but found on the way:** `e2e/serve.mjs`, asked to serve a build from "/", sent "/" to itself.
Playwright follows such a redirect at once and for ever while it waits for a server, and used up every port on the Mac
within a minute. It serves the page now.

## Left, for the owner

1. Nothing before 40 residents says that you can walk in your city. A line on the main menu would.
2. The theme park opens at 5,000 residents and the zoo at 2,000: no ride in a first hour outside a sandbox. A rule, so
   not touched.
3. Step Inside can be switched off only on the New city screen (third heading, two swipes down), which the tutorial from
   the main menu skips; a running city has no switch.
4. The advisors list "All good" first; what needs doing is below the fold on a phone.
5. "A crime went unanswered" and "An ambulance could not reach a patient" in red, where the city has no police or clinic
   yet.
6. "Copy link" on a phone, where the phone's own share sheet would do.
7. "Swap hands" in the street is unclear, and nothing says what street coins are for.
8. The power plants' buttons show no price until held.
