# A first ride for a town of a thousand

The tutorial ends at 1,000 residents with a treat, a theme park, and in the played second hour the first ride came at
minute 33 or never (`first-hour-2.md`): $12,000 for the gate and $12,000 for the cheapest ride, where such a town has
$2,500 to $4,000 in hand. Seven of the eight rides can be ridden by now, so the first one a town can pay for is worth
having. (The eighth is the dodgems.) In *slanted* letters, why each was settled as it was.

## The travelling fair

When a city opens its first theme park, the travelling fair moves on, and leaves two things behind:

- **its old pitch:** the first gate, with its field, costs $5,000 and not $12,000;
- **its old helter-skelter:** the first one costs nothing, nor do its path and level ground.

> The travelling fair left its old helter-skelter behind. It wouldn't go back in the van, so it's yours: put it up!

**Why the gate too.** The proposal was the ride alone. Played on four towns it is the gate that a small town waits for:
with the ride for nothing, the first ride still came two and a half to four months after the thousandth resident for a
mayor who saves every dollar, and ten to thirteen for one who goes on building. With the pitch as well it is one month,
two at the most, for both. *$5,000 is a price a town of a thousand notices, and can pay with its next month's money. For
nothing at all it would be no decision.*

| Where it shows | |
| --- | --- |
| The tutorial's last card, and the tip that tells a city past it | "Open a theme park now, and ride the helter-skelter the travelling fair left you."; the tip says $5,000 as well. |
| The gate's row, before it is built | "Your park here? The gate and a field for $5,000, with a free helter-skelter." |
| As the gate stands, to everybody in the city | The line above. "Now it wants a ride" is for later parks. |
| The Rides row | The slide comes first, with "Free" on its button; every other card has its price there now, coasters and stalls too, in a row as high as it was. |
| In hand | "From the travelling fair. Drag it where you like. Then ride it yourself.", and "Build for free". |

**The gate's question** (`parkRisk.ts`) no longer warns a first park that "nobody comes without a ride, and the cheapest
costs $12,000": there is one. A town that loses money hears that all the same.

## Once, and for whom

| | |
| --- | --- |
| **Bulldozed** | Nothing comes back for it, and the next costs $12,000. Half of the $5,000 comes back for a gate, as for any. |
| **The park closed before it was put up** | It waits for the next gate, which is on the old pitch still. *They never had it.* |
| **Undo and redo** | Undo brings it back and redo takes it again. In a shared city Ada's redo is refused if Sam has put it up meanwhile. *Else there would be two.* |
| **Two friends press "Free" at once** | The second is told "A friend has put the fair's present up already" and pays nothing. *Whoever was shown "Free" never pays.* |
| **A mouse** | Puts it down after one. *A mouse goes on with another of the same, and the second click would have cost $12,000.* |
| **An older save** | Without a park: the present comes with its first gate. With one: none, nor for its second park. |
| **Sandbox** | None, and no word of it. *Money is no matter there.* |
| **Challenges, quick matches, scenarios** | No theme park in any of them while they are played (`parkForbids`), so nothing changed there, in any week. A match's city that is kept, and a scenario's that is played on after it is won or lost, is an ordinary city and gets it. No scenario, lesson or challenge town has a park in it. |

**Under the hood.** `SimState.fair`, `'here'` from the first gate on and `'gone'` once the ride stands; a city that never
opened a park has no such key, and hashes, saves and plays as before. `ParkThing.gift` on the ride and the gate, so that a
loaded save doesn't price them anew. Both are checked on loading; the save's version stays 35. **Protocol 16**, the
number two in one car has as well: a page on 15 would come to another treasury. `STREET_PROTOCOL` stays 13.

**Looked at and left:** a cheaper gate for everybody (a rich city's second park is no treat); the ride put in the hand by
itself once the gate stands (it covers the field just as one wants to look at it); a fair that comes and goes by itself
for a few days (a festival by another name, and nothing to keep).

## Two friends side by side

Whoever goes down second comes out beside the first, if the first is on foot out there, awake and not hiding in a game.
From the Walk button that holds for friends within 400 m of what one looks at; from the card that says "Go down and meet
in the street" for the whole city. *In a big city a player who looks at the far end means to walk there.* A friend in a
car, behind a door or on a ride is left alone, and one comes out where one looks, with their name and distance as before.

## Measured

`npx tsx scripts/dev/firstride.ts [seed:preset …]` lays a town out street by street as mine was in that hour, looks after
it four times a month, saves it at 1,000 residents and plays it on several ways. A game month is three minutes at 1× and
one at the fastest speed. From the thousandth resident to the first ride:

| Town | At 1,000 | Saves for it: as it was | the ride alone | now | Goes on building: as it was | the ride alone | now |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `phone`, river | $2,513, +$3,759 a month | 5.1 months, 15 min | 2.3, 7 | **1.1, 3** | 15.1 months, 45 min | 10.6, 32 | **1.1, 3** |
| `alder`, coast | $3,820, +$3,497 | 5.3, 16 | 2.6, 8 | **1.1, 3** | 11.1, 33 | 9.6, 29 | **1.1, 3** |
| `port`, lakes | $3,758, +$3,491 | 7.1, 21 | 4.1, 12 | **2.3, 7** | 16.1, 48 | 13.1, 39 | **2.3, 7** |
| `maple`, highlands | $3,807, +$3,532 | 6.4, 19 | 2.9, 9 | **0.9, 3** | 12.4, 37 | 11.4, 34 | **0.9, 3** |

**Not broke for it.** The day the ride stands they have $1,900 to $2,500 left and make $3,300 to $4,600 a month. In the
year after they are never under $1,321, take no loan, and end it with 3,533 to 4,430 residents; the same towns without a
park, 3,833 to 4,329. The park is no business: with a helter-skelter alone eleven people a day come, and it costs a small
town about $180 a month.

The played town is not one of these: it had its thousand at minute 14 with $3,949 and $3,260 a month, and would have had
its gate and its ride within the first month.

## Checked, and what is weakest

Seen on the owner's phone's shape both ways up, in Chromium and in Safari's engine (`e2e/first-ride.spec.ts`,
`e2e/park-small.spec.ts`): `docs/screenshots/first-ride/first.jpg`. The same town in Chromium, WebKit and Node
(`runParkTown` puts the present up, takes it back, puts it up again and pays for the next).

- With one ride and no stall the park is a treat and no more: eleven guests a day, and the second ride is $12,000 to
  $25,000 away. The next months are as they were.
- The price of the first gate is a taste: $5,000 is what makes it one month and not three.
- Whoever goes down beside a friend on a bridge or a steep hill is set by them and not on a pavement; tried as arithmetic
  (`tests/besideMate.test.ts`), never by two players.

## From 2,000 to 5,000: three ideas

Nothing new to play with opens there but the zoo, and the money piles up: the towns above that go on building have
$110,000 to $330,000 lying about within a year. An idea for this stretch should want money in several bites, be worth
walking down to, and be different in a friend's city.

**1. Something under the hill.** One morning a road crew's spade goes clonk, and there is a little flag on the map:
"Something is down there. Dig?" The mayor pays for the dig in four or five bites of $5,000 to $20,000, one or two months
apart, and after each a bit more of it is out of the ground: a tail, a row of ribs, a very large foot. Nobody knows what it
will be until near the end, not even the paper, which guesses wrong each time: a dinosaur, a tram from 1911 with the
lunch still in it, a pirate ship a long way from the sea, a giant's teapot. The player can go down into the pit with a
brush and find the next piece themselves, and friends can dig together. At the end it stands in a glass hall where it was
found, people come to see it, and it has a door like every other. Each city has one, by its own dice, so friends' cities
have different ones. There already: rooms, street jobs, the paper, visitors; new are the pit in its five states and the
finds. It is the one I would make first: it is a surprise, it has a next time, and it is funny.

**2. The mayor's house.** At 2,000 residents the town gives its mayor a plot, anywhere by a road, and a small, slightly
crooked house. From then on it is where spare money goes: a second floor, a tower, a duck pond, a garage with the car they
drive most, a slide from the bedroom window into the garden, each a purchase of a few thousand up to $50,000 that is seen
from above and can be walked into the moment it is built. Inside they hang up what they have done: the paper's front page
from the day the town had its thousand, the medal from a match, a photo from the big coaster. Friends who visit ring the
bell. There already: the snap-together builder for the outside, rooms and their furniture for the inside, skins, the
garage. New are furnishing by hand, which is the large part and has to work by thumb, and the shelf of keepsakes. It costs
the city nothing and gives it nothing but a little cheer; the point is that it is theirs.

**3. The High Street.** The player picks one street of the town, and it becomes its High Street, in five steps they pay
for one at a time ($8,000 to $40,000): lanterns and bunting; cafe tables and a fountain where the road was, with cars sent
round the back; a Saturday market; buskers, who play better the more people there are; and a big silly clock with something
that comes out of it at noon. Shops along it sell more and grow taller, and it is where a festival, a market and a match
crowd go. On foot it is the busiest place there is, with a stall or two where one can lend a hand. It answers a question a
town of this size has, what its middle is, and it is the first big thing that doesn't stand on a plot of its own. There
already: shopfronts, street props, stalls, festivals and crowds. New are a street closed to cars, which traffic, buses and
fire engines must learn to go round, and which is the risk in it.
