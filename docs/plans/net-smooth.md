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

## What is left

- Only roads, buildings, zones and the bulldozer (not of roads) are shown at once. Road upgrades, trams, stops, districts,
  terrain, the beach, moving a building and undo still wait for the line, with the outline as before.
- A road on its way lies over the trees and has no junction paint until the room answers.
- A city goes at the pace of its slowest machine. A phone that manages two thirds of the speed slows it for everybody.
