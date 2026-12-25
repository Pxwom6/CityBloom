# A shared city that feels like one's own (branch `net-smooth`)

The owner, playing with mates: "it seems really delayed". Asked for on 24 December 2026.

## What was slow, measured

`npx tsx scripts/dev/netdelay.ts` plays two players without screens over a slowed line, each sim paced as the page's worker
paces it; `node scripts/dev/netfeel.mjs` presses real buttons in two real pages and times it to the frame that shows it.

1. **A game that fell behind stayed behind, for good.** The worker ran a shared city at exactly the room's speed and only
   hurried when it was more than 6 s (at 1x) behind. A phone put away for three seconds was three to five seconds late for
   the rest of the evening, and with it everything its player did and saw.
2. **The city ran up to 6 s ahead of the slowest machine** and then stopped and started with it. A phone that manages two
   thirds of the speed saw its own road after eight seconds.
3. **On a line of 400 ms the city ran at three quarters of its speed**, in jerks: the page keeping time took the room's
   answer to its last word but one for where the city stood, and lost the time between.
4. **On a good line** it was still half a second: the frontier moves twice a second, and nothing was drawn meanwhile but a
   faint outline.
5. Mates' cursors and outlines jumped four times a second.

## What was done

- `src/sim/sharedPace.ts` (the worker's pace): behind by more than 0.75 s, it runs quicker the further behind it is, over 2 s
  straight there; and it goes **straight to the tick of anything a player did**, at once when it arrives, not at the loop's
  next turn. Which ticks events belong to doesn't change, so lockstep is as it was.
- `src/net/session.ts`: the page keeping time counts from its own last word (`clockAt`), not from the echo; the lead is 4 s of
  play at every speed.
- `src/net/keepUp.ts`: each page says how much it has left to run (`status.back`, passed on in `ticks`); the city goes at the
  pace the slowest machine manages. A stop in the line or a long line slows nobody.
- `src/client/ahead.ts` with `src/render/aheadRoads.ts`: roads, buildings, zones and the bulldozer are **on show at once**, with
  their sound and the money gone, if this page's own sim says the city would take it (a preview, as the tools ask all the
  time). Only the page's mirror is touched, never the sim. The city's own next frame takes its place; refused, it is taken
  back with the reason. The outline in the player's colour comes back when the room takes over 0.7 s.
- `SimClient.justLooked`/`takeLooked`: what a tool has just been told of the very thing pressed is used instead of asking the
  sim again. On a slow phone that question alone took a quarter of a second.
- The road pen goes on at once from the end of a road on its way; by touch the tools are put down at once.
- Pause and speed answer at once on one's own page.
- `src/client/showTime.ts`: the time on show (cars, light) follows the city evenly instead of standing and starting. Shared
  cities only.
- `src/render/glide.ts`: mates' cursors, outlines and the view one follows glide between their pages' words.
- The players' list says how each connection is: good, slow or lost.
- A page back from a pocket, or back on a network, asks the room at once and gives a dead line 4 s (`BACK_MS`), where it was 20;
  if it was trying to get back in, it tries now, not when its last wait is up (`RoomSession.wake`).

## Small decisions

- **No second sim running ahead.** It would show growth and money exactly, but doubles the memory of a phone, and what a
  player waits for is what they just did.
- **Bulldozed roads stay red until the room answers**: taking a road away moves its junctions, and a wrong guess would show.
- **The frontier still moves twice a second**: what a player does no longer waits for it, so more words would only cost.
- **A road that would take buildings still asks first**, from an answer at most a second old; the picture ahead takes one up to
  five seconds old, for it is only a picture and is taken back if it was wrong.
- **One question every ten seconds** (`ping`, answered by the room in its sleep) measures the line.
- **Protocol stays 11.** `back` is optional both ways: an older room drops it, an older page ignores it.

## Numbers

From the press to the picture in two real pages (`netfeel.mjs`, the iMac's graphics card, 25 December, one after the other;
milliseconds, median and worst of four tries each; the line is there and back, with some jitter; before is c3f6c25b):

| Line | What | Own screen, before | after | The mate's, before | after |
|---|---|---|---|---|---|
| 60 ms (wifi) | road | 439 (502) | 27 (31) | 423 (494) | 116 (124) |
|  | zone | 405 (470) | 33 (71) | 452 (463) | 108 (115) |
|  | building | 272 (475) | 27 (71) | 272 (458) | 107 (177) |
|  | bulldoze | 402 (489) | 29 (35) | 346 (469) | 113 (115) |
|  | pause | 91 (92) | 11 (12) | 91 (92) | 110 (129) |
| 150 ms (mobile) | road | 527 (542) | 29 (30) | 523 (536) | 248 (251) |
|  | zone | 508 (721) | 33 (37) | 445 (764) | 195 (196) |
|  | building | 545 (546) | 27 (28) | 480 (591) | 231 (246) |
|  | bulldoze | 719 (732) | 29 (35) | 664 (666) | 216 (231) |
|  | pause | 193 (209) | 11 (17) | 217 (219) | 198 (236) |
| 400 ms (bad mobile) | road | 746 (980) | 32 (39) | 733 (971) | 604 (672) |
|  | zone | 713 (781) | 31 (34) | 799 (963) | 599 (745) |
|  | building | 932 (987) | 28 (28) | 964 (980) | 480 (534) |
|  | bulldoze | 713 (815) | 27 (29) | 650 (662) | 681 (706) |
|  | pause | 628 (744) | 8 (12) | 679 (742) | 620 (657) |

The same with the guest's page on a processor four times slower, as a phone's is:

| Line | What | Own screen, before | after | The mate's, before | after |
|---|---|---|---|---|---|
| 60 ms (wifi) | road | 245 (413) | 24 (35) | 163 (267) | 103 (123) |
|  | zone | 566 (716) | 121 (123) | 502 (589) | 98 (112) |
|  | building | 445 (479) | 34 (83) | 297 (375) | 107 (151) |
|  | bulldoze | 548 (595) | 26 (28) | 345 (535) | 103 (107) |
|  | pause | 122 (126) | 22 (25) | 112 (116) | 112 (145) |
| 150 ms (mobile) | road | 529 (587) | 24 (24) | 439 (490) | 238 (261) |
|  | zone | 828 (964) | 77 (103) | 773 (925) | 216 (265) |
|  | building | 626 (626) | 34 (35) | 501 (621) | 215 (225) |
|  | bulldoze | 527 (681) | 27 (29) | 515 (627) | 219 (226) |
|  | pause | 221 (254) | 22 (27) | 228 (248) | 195 (234) |
| 400 ms (bad mobile) | road | 748 (773) | 25 (25) | 840 (852) | 588 (639) |
|  | zone | 974 (1015) | 47 (68) | 853 (916) | 503 (564) |
|  | building | 1125 (1146) | 37 (68) | 1214 (1235) | 471 (616) |
|  | bulldoze | 914 (1019) | 25 (26) | 854 (1218) | 599 (605) |
|  | pause | 565 (670) | 26 (31) | 523 (548) | 588 (619) |

The mate's can't be quicker than the line, and is as quick as that now: a pause, which no city has to work out, takes them just as
long. A mate's cursor moved in 6 % of the frames and by up to 316 m at once; now in 79 to
99 %, by 19 m at most. The time on show stood still in 16 to 20 % of the frames on the 400 ms line, now in none.

What goes wrong in an evening (`netdelay.ts`, no screens, 1x; until a command stands in the player's own city):

| What | Line | before | after |
|---|---|---|---|
| after a stop of three seconds (a phone put away) | 60 ms | 4905 | 78 |
| | 150 ms | 3565 | 183 |
| | 400 ms | 641 (worst 2635) | 515 |
| a phone at two thirds of the speed | 60 ms | 8378 | 1500 to 1700 |
| | 150 ms | 7774 | 1750 to 2100 |
| | 400 ms | 4127 | 1900 to 2000 |
| the city's speed on the 400 ms line | | 73 % | 98 to 100 % |

(On the page itself the player's own work is on show at once all the same.) At the end of every one of the twelve runs the two
cities were the same to the bit.

Cost (`netbudget.ts`, four players at 3x): 184 messages a minute from the page keeping time and 64 from each other, before and
after; 1,126 requests and 160 rows written an hour, before and after. Each message is about a tenth longer. The question every ten seconds is
answered by the room in its sleep; it counts as six messages a minute for each player looking at the city, some 18 requests an
hour each at Cloudflare's twenty to one, and no rows.

## Versions side by side

The room and the pages stay on protocol 11. A new page in an older room, or beside an older page: `back` is missing, and that
page is waited for as before (the lead), never thought slow. An older page in a new room gets one number more in a list it reads
two of.

## To try with a mate

Two real phones on mobile data, building in the same street: whether what one builds is there at the press, how late the mate's
comes, and whether a phone put away for a minute is level again within a few seconds of coming back.

## Part two (branch `net-smooth-2`, 25 December 2026)

The three weakest things of part one, in the order they matter to a player.

### Everything shows at the press

Undo and redo, wider streets, one-way, trams, roundabouts, roads taken away with all that stands on them, stops, the ground,
the beach, districts, paint, moved buildings and one's own looks now show at the press as roads and buildings did; a new road
cuts its junction with its paint and clears its trees. If the room says no it goes back, and a line says why ("Not undone after all: …").

- `src/sim/foresee.ts`: the commands on their way are tried on **a piece of the city**: copies of what stands within 130 m of
  them, in a sim of their own that runs the game's own rules. So what is shown is what the city will do, not a second telling of it.
  The city itself is only read (held to it to the bit in `tests/foresee.test.ts`, with three evenings of play against a twin).
- `src/sim/aheadFrames.ts`: the worker lays what came of it over each frame it sends the page, and puts the city's own back where
  the two differ. The page draws what it is sent, as ever. Part one's quick sketch on the page (`src/client/ahead.ts`) still draws
  the first frame of a road or a house, and gives way.
- `Game.act(cmd)` is `dispatch` for a tool that only wants to know it is done: in a room that is once it is on show. A tool that
  needs the city's own answer (a number of a new district) still uses `dispatch`.
- A road on its way has no name on the map until the city gives it one.
- What is only on its way can't be spoken of (zoned by its number, made wider): "One moment: that is still on its way to the others".

Cost on a MacBook, a press (`npx tsx scripts/dev/foreseecost.ts <save>`): 2 to 9 ms in the 100k city, 25 at the worst; twice what it
costs the city itself and in the worker, so no frame waits for it.

### A slow machine is late on its own

The city used to go at the pace of its slowest machine. Now it goes on at its speed, and a game that can't keep up is late, with
everything ordered still to come to it in order: never out of step. Lockstep, checksums and settles are untouched.

- `src/net/keepUp.ts`: the city goes at the pace of the *best* machine in it, so it only slows where none can keep up.
- The worker gives a late city nearly all its time (45 of 50 ms, was 35) and tells the page of it every 150 ms, not 50.
- `relay/late.ts`, the room: a game more than 8 s late doesn't keep the time or save the city while there is one in front that is level
  (its host gets the clock back once it is); one that is a minute late and gaining nothing is sent the city as it stands, at most
  every two minutes. Nobody waits for that, and nothing is said of it: what it had pressed is in the copy.
- On a late machine the others' work is on show at once too (`AheadFrames.theirs`), as much of it as there is time for (40 ms), so
  building together works; only the city's time is behind.
- The players' list says **behind**, and that player's own room button how far.
- One coming in is still waited for, half a minute at most (M49), as before.

### Decided

- *A piece of the city, not a second city*: a phone keeps its memory, and the rules are the game's own.
- *A mate's undo waits on a late machine*: whose steps are whose is only known to the city that has come to them.
- *A minute late before a fresh copy*: every game stops for a moment while the city is saved, so it had better be worth it.
- *The one that keeps time is a level one, before the host*: a late one saves the city late too, and a friend coming in waits for that.
- *The protocol stays 11*: nothing new is said on the wire. An older page that keeps time still slows the city for a slow machine.

### Numbers

From the press to the picture, as above (`netfeel.mjs`, the iMac's graphics card, the player's page on a processor four times
slower; milliseconds, median and worst of up to six tries). Before is part one (637ded07).

| On the player's own screen | 60 ms (wifi), before | after | 150 ms (mobile), before | after | 400 ms (bad mobile), before | after |
|---|---|---|---|---|---|---|
| a street made wider | 167 (274) | 74 (129) | 303 (323) | 53 (109) | 675 (725) | 79 (83) |
| undo | 142 (209) | 60 (101) | 263 (294) | 55 (97) | 639 (842) | 46 (99) |
| a bus stop | 129 (146) | 41 (59) | 260 (260) | 41 (41) | not measured | not measured |
| the ground raised | 146 (190) | 70 (96) | 421 (540) | 70 (74) | 501 (one try) | 97 (one try) |
| a building moved | 149 (166) | 75 (288) | 245 (291) | 80 (250) | 624 (655) | 69 (149) |
| a road taken away | 135 (184) | 58 (292) | 213 (314) | 44 (208) | 715 (876) | 59 (66) |
| a new road | 25 (32) | 25 (36) | 23 (191) | 23 (48) | 23 (25) | 23 (25) |
| homes zoned | 58 (106) | 58 (128) | 68 (82) | 62 (135) | 77 (94) | 62 (88) |
| a building | 40 (80) | 35 (76) | 34 (70) | 33 (65) | 33 (36) | 32 (34) |

On a mate's screen nothing can be quicker than the line, and nothing changed: 85 to 109 ms before and 87 to 109 after on wifi, 183 to
236 and 203 to 266 on mobile, 507 to 619 and 478 to 628 on a bad line.

One machine that manages two thirds of the speed (`netdelay.ts`, no screens, a minute a run, 1x and 3x, all three lines):

| | before | after |
|---|---|---|
| the city's speed, for everybody | 66 to 67 % | 99 to 101 % |
| how late the slow machine's city is | 0.9 to 1.1 s | grows by a third of a second a second: 16 s after a minute |
| in four minutes and twenty seconds at 3x | | 25 s (median); sent the city afresh once, at about three minutes |

In every run the two cities were the same to the bit once both were at the same tick.

Messages (`netbudget.ts`, four players): 184 a minute from the page keeping time and 64 from each other; 1,125 requests and 160 rows
an hour, before and after. A fresh copy for a late machine is one saved city, at most every two minutes, and only while the day's
budget lasts.

## What is left

- A late machine's own city is late: its people, money and growth are some seconds behind the others', up to a minute and a half
  where it manages half the speed.
- What was just built can't be zoned by its number, made wider or moved until the room has answered (a line's length; on a late
  machine, until its city has come to it).
- Up to 24 things on their way are shown at once; more wait for the city.
