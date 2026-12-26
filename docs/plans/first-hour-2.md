# The first hour, with Step Inside in it

Played on 26 December 2026 by touch alone, as somebody who has never seen the game: from the main menu through the
tutorial to 500 residents, down into the street, into a home and a shop, a taxi job, a ride in a park, back up, and a
friend's visit. Once on an iPhone held sideways, once upright. In *slanted* letters, why each was settled as it was.
Pictures, before and after: `docs/screenshots/first-hour-2/first.jpg` (upright), `sideways.jpg`. Tests:
`e2e/first-hour-phone.spec.ts` (all ten fail on the build before), `tests/{firstRoad,badgeWords,serveRoot}.test.ts` and
more in `tutorial`, `news`, `placeTool`, `roadTool`, `fastHands`, `gameRooms`.

## Do they find out that they can walk?

Now, yes: at 40 residents the tutorial says "Go and say hello: tap Walk", and the yellow button is there. Before, that
card came while the button was hidden, for every phone player who followed the tutorial. Rides came later
than any first hour (a theme park opened at 5,000 residents), and nobody was told that walking can be switched off; both,
and a line on the main menu, are under "Done afterwards".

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

## Done afterwards (the same evening): what was left

Pictures, before and after: `docs/screenshots/first-hour-2/left.jpg` (the menu, the park, the switch) and `small.jpg` (the
five small ones). Tests: `tests/{walkSwitch,unanswered,adviceOrder,sendLink}.test.ts`, `tests/park/{park,risk}.test.ts`,
`e2e/{walk-switch,first-hour-words,park-small}.spec.ts`; in the browser each was seen failing on the page before.

| What was left | Now |
| --- | --- |
| Nothing before 40 residents said that you can walk in your city. | The Play card says it to somebody new: "Build a town, then walk its streets". *It is the one line everybody new reads, and it needs no room of its own.* |
| A theme park at 5,000 residents: no ride in a first hour. | At 1,000, the tutorial's last step, whose card says so. The zoo stays at 2,000. |
| "Step inside" could be switched only when a city was founded. | In the city's own Settings (Game, "In the street"), by a command of its own, `setWalk`. The host's alone in a shared city; undo doesn't touch it. Whoever is down there is brought out of the room or off the ride and up, and reads "Ada switched “Step inside” off for this city, so you’re back up above it". *Settings, beside Random disasters: that is where a city's own rules already are.* |
| "All good" stood first in the advisors' list. | Whoever has something that needs doing, by how badly; an open list keeps its order, so that no button moves from under a finger. |
| Red words about crime and ambulances in a town with no police or clinic. | It is told what is missing, not in red; under 150 residents only in the list of notices. Where there is a station the red words stay. *A village that can't pay for one has done nothing wrong.* |
| "Copy link" on a phone. | "Send…" beside it opens the phone's own share sheet: for a room, a region and a match. |
| "Swap hands", and the street's coins. | "Walk with the other thumb"; "Coins are your score, not the city's money", under the jobs. |
| The power plants' prices only when held. | On the buttons, of every building chosen from a row. *Water and parks are chosen by price too; the row is no higher for it.* |

**Can a park ruin a town of a thousand?** Not by its keep: the gate and its field cost $120 to $190 a month, and a careful
mayor's town of 1,000 makes $2,200 to $5,400 (six towns, three difficulties). A small one with three rides and three
stalls costs $440 to $690 a month and takes about as much. But its price can be all the town has: such mayors had $2,700
to $19,600 in hand. So a gate that can't be paid for says what it costs, and no longer "Not here"; and before it is
bought there is a question where the city loses money and would run dry within a year (in red), or where no ride could
follow for three months: nobody comes to a park without one.

**What changed under the hood.** Online protocol 15 (`setWalk`, and the park's 1,000); `STREET_PROTOCOL` stays 13, saves
stay at 35: `GameOptions.walk` was there already, only ever `false` or absent. Weekly challenges are as they were in every
week: there has never been a theme park in one, whatever its size, and `setWalk` is refused while one is played, because
its run is played again by every page. The advisors' words and their order are no part of a city's state.

**Tried on the finished code.** Every unit file (523) on this Mac; the iMac's own go at the suite ended in a crash of the
test program after a third of it, and had by then found two slips of these changes, mended since (`setWalk` was missing
from the cross-browser script, "Try Scenarios" from the last card). The same city in Chromium, WebKit and Node. 233
neighbouring browser tests on the iMac, 230 passed: two asked for a park still shut in a town of 1,331 and ask for the new
rule now; in the third a finger's first road brought no question, once, with the iMac at its busiest. It has not come
again in 24 goes there, nor in a browser slowed twenty times (it is explained below). In WebKit 112, of which 88 passed, 8 are
not for it and 16 failed: those two; five that need Chromium's own tools; one that passed twice when tried again; and eight that
fail the same way on the page before these changes (the week's card with a clock of the test's, the picture on Continue,
rows pushed along by a finger, a slider's arrow keys).

## The road that got no question

The tutorial's camera flies to its mark as a card is closed, and a finger that began the first road within the first half
second drew on a map that slid away under it: the road came out a fifth as long ($192 for $1,060), or began outside the
city, where "Can't build that road: outside the city limits" goes by in five seconds and nothing asks anything. The end
of the highway had to be hit to about seven pixels as well. The iMac's test did all this quickly, and once too quickly.

| Order | Before | Now |
| --- | --- | --- |
| A finger down while the view still flies to the mark. | No question, or one for another road. | The map holds still while a finger draws; the flight goes on after a tap, not after a stroke. *A drawing has to stay where it is drawn.* |
| A finger down 10 to 30 px beside the highway's end. | "Roads join the regional highway only where it ends", or a road that joins nothing. | The end is taken from 28 px, by touch, while no road leaves from it. *Every other loose end had that reach.* |
| The start tapped, the end slid to. | The price goes along with the finger, and nothing comes of it. | It ends where the finger lifts, and asks. |
| Drawn again because the city was slow, and the question comes under that finger. | The finger says no to a card nobody has read. | A question under 0.7 s old isn't answered by a press on the map; and while an answer is on its way another press changes nothing. |
| The tutorial's next card, with its own flight, in the middle of a stroke. | The view leaves with the road half drawn. | The next card waits for the hand and the question. |

**Orders that never lost it:** the city's answers and the page's frames held back by turns over every stretch between
press, first move, last move, lift and the late answer (256 orders); a lesson's card, a nudge of the camera, a change of
the screen's size, the page hidden, or the clock running at each of those points (75); the browser slowed 8 and 20 times;
a finger that waits before it moves. **By design:** a second finger takes the road back, as two fingers move the map.

Tests: `e2e/road-question.spec.ts` (both fail on the page before), `tests/cameraTouch.test.ts`, `tests/roadTool.test.ts`,
`tests/tutorial.test.ts`.

## Left

1. The line on the main menu is for somebody with no city yet; whoever has one reads the news instead.
2. A city's own Settings are three presses from the city; the host's room panel doesn't mention the switch.
3. The news and the tutorial tell of the theme park; a city past its tutorial isn't told when it reaches 1,000, because
   the milestones are at 800 and 2,000.
