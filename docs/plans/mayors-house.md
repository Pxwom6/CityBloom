# The mayor's house

Idea 2 at the end of `first-ride.md`. Between 2,000 and 5,000 residents a town has $110,000 to $330,000 lying about and
nothing to want. This is something to want: a house of the player's own, in the town they made, that is never finished.
Branch `mayors-house`, for the update after the dig. Save 37, protocol 18. Why each thing is as it is stands in *slanted*
letters.

## What a player does

1. **At 2,000 residents**: "The town has bought its mayor a house. It leans a bit." It is free, there is one, and it goes on any
   plot by a road.
2. **Go in.** Two rooms, one over the other: a front room with a shelf and a chair, and a bedroom with a bed and a window. There is hardly
   anything in them.
3. **Have something done to the house.** Each is bought with one press, is there at once, is seen from the map, and does something
   when one walks up to it.
4. **Furnish it by thumb.** Things from a tray, put where one likes, moved round, turned, sold again.
5. **The shelf fills by itself** with what has happened in the town.
6. **A friend rings the bell**, and brings a duck.

## What one buys

**The house.** *Each is one large, bright thing on the plot, in a place of its own: nobody has to find room for it, and two of them
together do something that neither does alone.*

| | Price | From the map | On foot | Inside | |
| --- | --- | --- | --- | --- | --- |
| **The slide** | $8,000 | red, from the bedroom window down into the garden; somebody small comes down it | one comes down it oneself | "the slide" at the bedroom window: a tap, and one is on it | first |
| **The duck pond** | $12,000 | a round blue pond with ducks on it | they come to whoever stands at the edge | the slide ends in it, with a splash, and the ducks have views on that | first |
| **Have it put straight** | $500, then twice as much each time | it leans the other way, in a cloud of dust | the same | nothing: in there everybody is as crooked as the house | first |
| The garage | $20,000 | a small one with a crooked door | the car they drive most stands in it, and starts here | – | later |
| The tree house | $15,000 | a tree with a house and a rope ladder | up the ladder | a room for two, no grown-ups | later |
| The cellar | $30,000 | two little lit windows at the grass | – | a third room: the dance floor's | later |
| The tower | $45,000 | a round one with a flag, taller than the street | – | a fourth room, with a telescope that shows the town | later |
| The golden bath | $60,000 | steam | – | it is a bath | later |

"Have it put straight" is the running joke, and it never ends: the builder swears it was straight on paper. *It is also where money goes when
there is nothing else left to buy: nobody needs it, and everybody presses it once.*

**The things.** $100 to $8,000 each, thirty-three in the first version, half of which do something when tapped (they are the rooms' own furniture and
toys, `docs/plans/inside.md`). Sold again for half. A room takes up to 24.

In all about $60,000 in the first version, if one wants one of everything, and $280,000 with the later ones. *The towns measured make $3,000 to $5,000 a month, a month is three
minutes at 1×: that is several evenings, with something new to be had every few minutes.*

**Nothing in the balance changes.** No upkeep, no jobs, no visitors, no coverage. The land round the garden is worth a very little more: less
than half of what a pocket park does. *A little cheer. A house that paid for itself would be a business.*

## Furnishing by thumb

The large part and the risk, so it was tried before anything else (below: "The trial").

- **The room is seen whole**, from a bit higher than usual; whoever is in it goes out of the way.
- **Drag a thing** and it comes up off the floor and goes with the thumb. On the floor under it lies its place: where it will stand. That is always
  somewhere it fits, the nearest to the thumb there is, so it can't be put down wrong.
- **Near a wall it turns its back to it** by itself and stands against it. *That is what one wants nine times in ten, and it is why there is hardly ever
  anything to turn.*
- **Tap a thing** and it is turned a quarter, with a hop.
- **Or tap where it goes:** what was last touched hops over to a spot of the floor that is tapped, a rug included. *Some thumbs would sooner point than pull, and
  it cost next to nothing.*
- **Whatever was last touched is still in hand:** a drag on the bare floor moves that. *Held in both hands a phone's far side is out of
  reach of a thumb; this way it never has to go there.*
- **The tray** is a column at the right, sideways, and a strip at the foot, upright: drag a thing out of it into the room, or tap it. Dragged back on to the tray, it is sold.
- **Sold by a slip of the thumb?** "Put it back" stands under the money, with what the thing fetched: one press, and it is where it stood, on if it was on, for exactly that
  much. As long as one arranges, for up to eight sales, the latest first; Ctrl+Z and U do the same.
- What there isn't the money or the room for is grey in the tray, and says which it is when it is touched.
- Everything stands on a grid too fine to notice (12.5 cm) and at right angles.
- Rugs lie under things. What hangs on a wall slides along the walls: later.

### The trial

One room, the real furniture, an 844 x 390 screen and one thumb (`scripts/dev/furnish.mjs`, which has a page of its own, without the game). A browser
moved the thumb, by touch: **nobody has held it yet.**

- What works: a thing comes up under the thumb, swings a little behind it and lands with a hop and a squash. The sofa dragged to a side wall turned its back
  to it by itself. The chair was moved by a drag on the bare floor at the other end of the room. Out of the tray, back on to it, a tap to turn: each does
  what one expects without a word of help. In no try was anything put where it didn't fit.
- What it costs: 7 draw calls and a third of a millisecond a frame. A new thing means the room is made again, 10 to 15 ms, 25 in a full one, which happens
  in the frame it lands. The pictures in the tray take under a second, once, and are taken one a frame.
- Upright the room is half as big, and a chair is 30 px: it can be done, it isn't nice. Sideways the smallest thing is 40 px and has 44 to be touched in.
- What I changed for it: a tray at the foot took a third of a sideways phone, so it is a column at the right; things were too often turned by hand, so walls do
  it; the shadow stayed behind on the floor when a thing was lifted.

**Is it fun?** The room is: with twelve things in it, it is a place one wants to see at night with the lamps on. The moving is quick and says yes to everything, which
is most of it. What nobody can tell from pictures is whether it feels like picking something up. That wants five minutes with a real thumb before
more is built on it. If it doesn't, the way back is short: tap a thing in the tray and it finds its own place, which works as well, and is the half that needs no hands.

## The keepsakes

A shelf in the front room which nobody can buy anything for. It is worked out from what the city remembers (`SimState.chronicle` and what stands in
it), so it needs no state, everybody in a shared city sees the same, and a city that is years old has a full shelf on the first day.

| | From | It says, when tapped |
| --- | --- | --- |
| The front page, framed | the thousandth resident | the date, and that the paper spelt your name wrong |
| The van's wheel | the fair's helter-skelter, once it stands | "The fair left you a wheel as well. They got home on three." |
| A jar | the first disaster the town came through | what is in it, by the kind: a bit of the tornado, still going round |
| A gnome | the dig's hall | he faced the other way last time |
| later: gold scissors for the first big project, the cup, the election's rosette, a match's medal, a photo from the coaster | | |

*First version: the front page, the wheel, the jar and the gnome.* Names that players wrote are never on them.

## A friend

In a shared city the house belongs to everybody who may build there; whoever may begin projects may buy for it and furnish it, everybody may go in.

- **The bell.** It hangs at the gate, and the button there says "Ring the bell"; so does the house's card, for whoever is up on the map. Everybody in the city hears it, wherever they
  are: "Ding-dong! Sam is at the mayor's door.", and one press takes them down there. *That is what a bell is for: it gets two people into one place.*
- **The duck.** The first time a friend rings they bring a duck, in their own colour, with a hat. It lives on the pond, and until there is one it sits
  on the doorstep and waits. *A guest book without a word in it: nobody has to read what somebody wrote.*
- Inside, all of the rooms' toys for two; friends see a thing move as it is put down.
- One's own bell can be rung as well. Nobody is in. One is out here.

A friend who looks in through a region sees a copy of the city: the house is there and can be walked into, but nobody hears the bell. Later.

## Rules of the city

| | |
| --- | --- |
| **State** | `Civic.home` on the house, and none anywhere else: what has been done to it, how often it was put straight, the things (which, where, which way: whole numbers), the ducks. A city without one hashes, saves and plays as before. |
| **Commands** | `placeBuilding` (free, one a city, from 2,000 residents), `homeDo` (the slide, the pond, put it straight), `homePut` (buy a thing or move one, or with `back` have one back that was just sold, for what it fetched), `homeSell`, `ringBell`, `slideDown` (changes nothing: it is how friends hear of it). The sim checks all of it: that the thing exists, fits, stands on nobody's toes and is paid for. |
| **Save** | 37. The migration adds nothing. `Civic.home` is checked on loading, thing by thing. |
| **Protocol** | 18: five commands and a building an older page doesn't know. |
| **Undo** | Takes back the house while nobody has bought anything for it. What is bought is sold, not undone. |
| **Moved** | Yes, with everything in it. |
| **Bulldozed** | It asks first. Half of what was spent comes back, as when a thing is sold; the next is free again, and empty. |
| **Challenges, matches, scenarios** | None in any of them while they are played, in any week, as the theme park and the dig. |
| **Sandbox** | Everything is free, and it leans just the same. |

## What it costs a phone

- Nothing to draw in a city without the house, and as good as nothing in the first download (4 KB, see below): the tray, the hands and the words are
  late parts, the rooms are files of their own, and the furniture is there already with the rooms.
- From the map one building more, under 2,500 triangles with everything on it.
- A room has 26,000 triangles at the most, as every room; the caps on things keep it there, and a test furnishes it with the dearest.

## Not in the first version

The rows marked "later" above; things on walls and on tables; colours to choose; a garden to furnish; the outside with the builder; a second house; the
bell through a region.

## The order

1. The trial: one room, a handful of things, one thumb.
2. The rules with their tests: state, commands, save 37, protocol 18.
3. The house, its plot, the slide and the pond, from the map and on foot; the two rooms; the shelf; the bell.
4. The tray with thirty things. Pictures. **Then stop and show them.**

## The first slice, as it stands

**What there is**: everything marked "first" above, thirty-three things in the tray, the shelf with its four keepsakes, the bell, the ducks. Pictures:
`docs/screenshots/mayors-house/`.

**Decided on the way**
- *It leans because the picture is pushed over, not the model* (`src/render/leaning.ts`): one house in four looks (as given, slide, pond, both), and it can lean either way.
- *Rooms that a friend changes are made anew while one stands in them*: whoever is in there keeps their place. What this player has just done is shown before the city has
  answered, so a thumb never waits for a network.
- *Out by the window*: on foot one goes down the slide oneself, with the camera behind; from the map somebody small does it, and the camera goes near enough to see it.
- *It is offered once on each device and city*, by a card with "Choose where" and "Later". After "Later" it is in the Build menu among the parks, and leaves it once it stands.
  Whoever has tips off gets a line instead of the card.
- *The present first, then the flag* of something under the hill (`the-dig.md`), for both begin at 2,000 residents. The present is what one gets for having come so far, costs nothing
  and is answered in a moment; the dig costs $5,000 a hole and goes on for months, so the present would have come into the middle of it. The flag waits as long as the card is
  there, while the house is in hand, and a month (three minutes at 1×) after "Later" or after the house stands; nor does it go up while somebody is in a room. A flag that stands
  already stays. With tips off there is only a line of each, and neither waits.
- *What is on stays on*, whoever moves it or anything else. (Until then the room was made anew with every toy as it is at first: at every purchase, move, turn and sale of
  either player, and at opening and closing the tray.) Each toy is found again by whose it is (`src/inside/carried.ts`), and goes on in the middle of what it was doing.
- *Whoever sits on a chair that is moved goes with it*, and gets up if it is sold. It is funnier than being stood beside it.
- *The tray's pictures are taken beforehand*, all on one sheet of 52 KB that comes with the tray's part. Drawn on the spot they cost ten frames, and a phone does it slowly.
  Something looks otherwise? A test says so, and `node scripts/dev/homepictures.mjs` takes them again.
- *A call, a second finger, the page put away:* what was in the air is where it was, and nothing was bought.
- *A friend's rider comes down the slide in their shirt's colour*, up to four one after the other. On foot they are to be seen already, so there is only the splash.
- *The house remembers its last eight sales* (`Home.sold`), so that putting a thing back is an order like any other and every friend's city agrees. *Not the game's Undo*: that
  copies the city at each step and refuses as soon as a friend has touched the same house. Who was moving a thing when it was sold doesn't buy it by that: it has to be said (`back`).
- *Cleared away with somebody in it*, they are outside, with a word.
- *Its chimney was put up in three goes* (`home_chimney`), each bit a little beside the one under it. It had the crooked cottage's (R001), by which that one is known, and
  `tests/kitTech.test.ts` keeps such a thing to one building.
- *A door for its own things*: nothing can be put where a door opens, or before the slide's mouth.
- *Nobody can make it look like something else* (a player's own model): the slide begins at its window.
- *The card says nothing of upkeep*, for there is none.

**Where it is**

| | |
| --- | --- |
| Rules | `src/sim/systems/home.ts`, figures `src/data/home.ts`, the things `homeThings.ts`, words `homeWords.ts` |
| Outside | recipes `src/models/recipes/mayorhouse*.ts` made by `src/home/house.ts`, the plot's places `src/home/plot.ts`, three pieces for the builder in `src/models/kit/shelves/home.ts`, prompts `docs/models/PROMPTS-8.md` |
| What moves | `src/render/homeShow.ts` and its late part `src/render/home/` (ducks, rider, splash, dust); the way down `src/home/ride.ts` |
| Rooms | `src/models/recipes/inside/town/mayorhouse*.ts`, `_home.ts`; `src/home/homeRoom.ts` is the room while somebody is in it |
| Furnishing | `src/home/arrange.ts` (the thumb), `settle.ts` (where a thing fits), `tray.webp` with `trayPlaces.ts` (its pictures; taken by `scripts/dev/homepictures.mjs`), `src/ui/home/Furnish.tsx`; a room that is made again round its people: `src/inside/carried.ts` |
| Friends | `ringBell` and `slideDown`: `src/sim/systems/home.ts`, heard in `src/client/home.ts` |
| The page | `src/client/home.ts` (`game.home`), cards `src/ui/home/HomeCard.tsx`, the bell in the street `src/street/home/part.ts`; late parts `src/late/home.ts`, `furnish.ts` |
| Tests | `tests/home.test.ts`, `tests/homeRooms.test.ts`, `tests/homeThumb.test.ts` (a clumsy finger, or two friends', on a real city that is slow to answer; `THUMB_ROUNDS=40` for more of it), `tests/homeTray.test.ts`, `tests/inside/refurnished.test.ts`, `tests/lockstep/homeSection.ts`, `e2e/mayors-house.spec.ts`, `e2e/mayors-furnish.spec.ts`; test API `getHome()` |
| By hand | `node scripts/dev/furnish.mjs <out> [--upright] [--full] [--up]` |

**What it costs a phone**: in the first download the small part that knows whether there is a house (`src/client/home.ts`, `homeShow.ts`, `plot.ts`)
and the list of things, 4 KB packed, and 3 KB in the city's worker; its own two parts are 13 KB, fetched where there is a house and when it is furnished. From the map
1,500 to 2,200 triangles for the house with its garden, and four draws for the ducks, their hats and the splash, none from over 420 m. A room is under 26,000 triangles with the
richest in it that it may have (a test does that).

**Weak points**
- Nobody has held the furnishing with a real thumb (see "The trial").
- The tray's first opening once lost 250 ms on the iMac, and 83 and 67 ms other times. **It doesn't look like the tray** (traced on 27 December, on a machine that others were using):
  of eleven first openings as it is ten lost no frame, and the longest piece of work after the tap was 13 ms. Gaps of 50 to 117 ms came six times in 52 looks: once as it is, and
  also with six tiles, without pictures, without shadows, and a second after the tap. In the one looked into thread by thread, a clean-up of memory in the city's worker took
  130 ms for 1.3 ms of work: other jobs had the machine, and the page waited for the browser's threads that were busy with it. Nothing was changed; drawing only the tiles in sight
  (`content-visibility`) made no difference. Of the 250 ms there is no trace, so that it was the same is a guess.
- Two friends who pull at one thing at the same moment: it stands where the later one put it, and the other sees it go there.
