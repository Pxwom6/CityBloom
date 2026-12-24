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

From the press to the picture in two real pages (`netfeel.mjs`, the iMac's graphics card, milliseconds, median and worst of
a few tries each; there and back over the line; before is c3f6c25b):

| Line | What | Own screen, before | after | The mate's, before | after |
|---|---|---|---|---|---|
| 60 ms (wifi) | road | 529 (747) | 39 (112) | 445 (460) | 141 (187) |
| | zone | 461 (728) | 34 (39) | 412 (556) | 116 (191) |
| | building | 473 (580) | 35 (186) | 450 (531) | 172 (187) |
| | bulldoze | 407 (534) | 30 (39) | 378 (382) | 106 (113) |
| | pause | 108 | 12 | 97 | 92 |
| 150 ms (mobile) | road | 553 (600) | 30 (31) | 571 (594) | 231 (253) |
| | zone | 389 (461) | 48 (66) | 461 (531) | 224 (244) |
| | building | 624 (731) | 26 (28) | 661 (781) | 257 (270) |
| | bulldoze | 578 (679) | 32 (56) | 679 (712) | 213 (216) |
| | pause | 213 | 13 | 232 | 231 |
| 400 ms (bad mobile) | road | 933 (1254) | 33 (34) | 1043 (1046) | 572 (622) |
| | zone | 945 (1051) | 35 (41) | 895 (1247) | 646 (696) |
| | building | 962 (1161) | 29 (31) | 1063 (1182) | 526 (595) |
| | bulldoze | 704 (969) | 35 (37) | 951 (966) | 663 (668) |
| | pause | 480 | 14 | 577 | 577 |

The mate's can't be quicker than the line. A mate's cursor moved in 6 % of the frames, now in 83 to 98 %. The time on show stood
still in 13 to 20 % of the frames on the 400 ms line, now in none.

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
