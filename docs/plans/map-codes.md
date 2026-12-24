# Maps shared with a code: plan

A player who made a map in the map editor gets a short code, sends it to a mate, and the mate plays on it.
Built on M24 (custom maps), M48 (the submissions desk, whose shape the relay's part follows) and the menus' kit.

## 1. The whole map in the text, or a short code the relay keeps it under?
Every map is one size (2,048 m a side: 257 x 257 heights, three layers of 128 x 128), so "how small" is a matter of
how much is drawn on it. Measured on 22 maps (every land as made, a little edited, much edited; flat; the Terraces
scenario's hand-made map), in bytes:

| Map | `.citymap` file | packed on its own | as what differs from its generated land |
| --- | --- | --- | --- |
| Flat meadow | 461 | 200 | 53,471 |
| Flat, a river, a hill and woods | 9,578 | 5,842 | 55,833 |
| A generated land, as made | 78,282 to 100,462 | 44,868 to 64,190 | 193 |
| The same, a little edited | 81,315 to 102,930 | 46,813 to 65,864 | 5,114 to 7,951 |
| The same, much edited | 91,588 to 107,316 | 53,468 to 68,457 | 39,804 to 49,227 |
| A map drawn elsewhere (Terraces) | 88,054 | 47,441 | 66,717 |

(Packed: each height less what its neighbours above and to the left lead one to expect, low and high bytes apart, then
deflate.) So a real map is **50 to 70 KB, 65,000 to 90,000 letters** as text. Even the best case, a lightly edited land
told as its differences, is 7,000 to 10,500 letters. A builder's code is a few hundred: that can be pasted. This can't
be typed at all, and a chat app cuts or folds it.

**Decision: a short code, `K7QM-2RXP`, that the relay keeps the map under.** A mate reads it out across a room or types
it on a phone. It fits in the free plan with a lot to spare (section 3). The map travels packed on its own, not as
differences: ten times the bytes for a lightly edited land, but nobody waits for 60 KB, and a map then never depends
on the generator staying as it is.

## 2. What travels, and what doesn't
`relay/mapWire.ts` (the head, the code) and `relay/mapGround.ts` (unpacking), which the relay and the pages share, and
`src/client/mapPack.ts` (the ground). A 60-byte head: a mark and version, the land and climate as numbers, where the
highway and railway come in, the sealed seed, a checksum; then the ground, deflated. It unpacks to exactly 181,250
bytes or it is thrown away.

- **No words.** The map's name stays with its maker; whoever gets it names it. One more thing is typed by a player: the
  seed (the "Map code" on the new-city screen), which the scenery past the map's edge, the wind and the ground water
  come from. It is **sealed**: the generator only ever uses it hashed, so what travels is the hash part way through
  (`sealSeed`, 32 bytes, `src/sim/rng.ts`), which gives the same land to the bit. Nobody reads it by
  looking, on the relay or in a save; it is a plain fast hash, though, so somebody who set a program to guessing could
  find a short word (never the map's name, which isn't sent at all). Without
  this a mate would get either the maker's words or a river that stops at the edge of the map.
- **Untrusted at every hop.** The relay takes a map's head (size, mark, land and climate it knows, entries on the map) with a
  map's ground under it, to the byte, and nothing after it: it is no place to keep files or words. The page asks the same
  again, then every height within the game's limits, `validMap` and `checkMap` in full; only then is anything drawn. A map
  that isn't playable is refused.
- **A small code can't grow into something huge**: it is unpacked 2 KB at a time and dropped as soon as it is too long (95 MB
  in 92 KB held the page for half a second before). **A long message can't hold the page up**: its first 2,000 letters are
  read, and one code of them, the game's own link first. **Words can't ride along**: bytes after the ground are refused, only a
  code is shown of a link (not what else somebody wrote in it), and whoever keeps a map and passes it on packs its land
  afresh. (A land is still 180 KB of its maker's choosing: they could draw a word in hills. That is what taking down is for.)
- Only a playable map can be shared, so nobody is sent one they can't play.

## 3. The relay's part, and the free plan's numbers
`relay/mapShelf.ts` (`MapShelf`, SQLite) over HTTP in `relay/mapShelfHttp.ts`, as `MapsObject` in the Worker (binding
`MAPS`, migration v5) and in the local relay.

- `POST /maps` `{ token, map }` → `{ code, until }`; `GET /maps/<CODE>` → `{ map, until }`; `GET /owner/maps`,
  `POST /owner/maps/<CODE>` `{ action: 'delete' }` behind `OWNER_KEY`.
- **A map lives 60 days** from the day it was shared, and the player sees the date: "This code works until 22
  February". Whoever keeps the map has it for good. Opening it doesn't lengthen its life: that would cost a row written at
  every look, and let anyone keep the shelf full. Sharing the same map again gives the same code, and once it has
  under 30 days left, another 60.
- The same land always has the same code (known by its hash), so pressing Share twice, or a mate passing it on, costs
  nothing.
- After its 60 days the ground is deleted; the code's own small row stays 60 more, to say "that code has run out"
  rather than "there is no such code".

| Limit | Ours | Why |
| --- | --- | --- |
| A map | 98,304 bytes (131,072 letters of base64) | 1.4 times the biggest measured; a bigger one is told to go as a file |
| New maps a day, a device | 8 | |
| New maps a day, an address | 20 | a school is one address |
| New maps a day, everyone | 100 | **the shelf can't fill**: 100 x 61 days is 6,100 maps at the very most |
| Looks, an address | 20, then one every 2 s | |
| Wrong codes, an address | 10, then one every 30 s | |

| Free plan, a day | Allowed | Ours at the day's cap | An ordinary day (10 maps, 50 looks) |
| --- | --- | --- | --- |
| Rows written | 100,000 | about 1,300 (stopped at 3,000) | about 130 |
| Rows read | 5,000,000 | about 15,000, the day's sweep most of it | a few hundred |
| Requests (Worker, and object) | 100,000 | 200 and one a look | 60 |
| Stored, all objects together | 5 GB | 0.8 GB if every map of 60 days were the biggest; 0.45 at the usual size | about 45 MB |

**Codes can't be guessed in bulk:** eight characters of 31 are 8.5 x 10^11 codes. With the shelf as full as it can be, the
whole free plan's 100,000 requests spent on guessing find one in about four years, and one address is held to
2,900 a day. And what it would find is a landscape, with nothing on it about who made it.

Nothing about a player is kept: the device's token and the address only as today's count, under a hash whose salt
is thrown away each day (as the submissions desk does).

The owner sees the list in the owner area's Maps tab, with a picture, and can take one down: its code stops and the
same map can never be shared again (its two small rows, without the ground, are kept for good). A map changed by one brush
stroke is another map, and would have to be taken down too.

## 4. The screens
- **Share this map** (`src/ui/MapCodes.tsx`, screen `shareMap`): from a map's card in Create → Map editor and from the editor's bar.
  The land turning, the code large, Copy, Send (the phone's share sheet) or Copy link, and until when it works.
- **Play a friend's map** (screen `friendMap`): from Create, the new-city screen and the map editor's front page; and from the
  link `?mapcode=K7QM-2RXP`. Any case; spaces, dashes and a whole pasted message forgiven; it looks as soon as the
  eighth character is in. The land turns on the stage, the player names it, then Play or Keep. From the new-city screen Play is
  "Use this map" and goes back there with the rest as it was.
- Offline, kept maps play as any other; the code screen says plainly that a new one needs the internet.
- "Map code" on the new-city screen (a generated land's seed) and Join with a code: a friend's map's code typed there is
  known by its shape and opens this screen.

## 5. Decisions
- **Play founds a city at once** with a made-up town name, as the editor's own Play does; from the new-city screen it
  returns there instead. One tap from a link to a town.
- **A code has no first letter of its own**: eight characters already tell it from a room's six.
- **No picture of the map on the relay, no count of plays**: neither is needed, and a count is a row written each look.
- **Sharing from a phone** works for maps kept there, though the editor itself needs a bigger screen.

## 6. For whoever works on this next
- **Code:** the wire `relay/mapWire.ts`, the shelf `relay/mapShelf.ts` + `mapShelfHttp.ts` (limits in `SHELF_LIMITS`), `MapsObject` in
  `relay/worker.ts`; the page's side `src/client/mapPack.ts` (pack, unpack, `landHash`), `mapCodes.ts` (asking the relay, the words for
  each no), `mapDoor.ts` (how a screen is opened with a map or a code); the screens `src/ui/MapCodes.tsx`, their looks
  `src/ui/styles/menus/mapshare.css`; the owner's tab `src/owner/OwnerMaps.tsx`.
- **Changing the packing** needs a new version number in the head: a map shared before keeps the old one for up to 60 days.
- **Tests:** `relay/tests/mapShelf.test.ts` (caps, floods, garbage, running out, a full shelf, the owner), `tests/mapPack.test.ts` (every land,
  damaged and hostile maps, the seal), `tests/mapCodes.test.ts` (the page's side against the shelf itself), `e2e/map-codes.spec.ts`
  (two players through the screens; its pictures go to `test-results/map-codes`). Test API `landHash()`: the land a page has, and
  the scenery past its edges.
- **Pictures:** `npm run build:test`, a relay (`npm run relay`), then `node scripts/dev/mapcodeshot.mjs <out>`: every screen on a laptop
  and on phones both ways up.
