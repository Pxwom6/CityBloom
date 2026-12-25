# Light feet: what Step Inside costs a phone

The update brings walking and driving in your city, a room behind every door, jobs, friends in the street, a wardrobe, a
zoo, dressing up and sounds. This is what all of it costs the phone it is played on (an iPhone held sideways, a town of
20,000), against the game that is live, what was mended, and what was looked at and left.

*Live* is `main` at 3afd06ec (pull request 31); *before* is the update as it stood at 49bf62ae (`join-inside`); *after* is
this branch. All three machines were busy with other work throughout, so times are only ever compared in pairs, taken
turn about; sizes and memory don't mind.

## What is fetched

Gzipped, as Pages sends it (`scripts/dev/download.mjs`, a production build, no service worker):

| | Live | Before | After |
| --- | --- | --- | --- |
| Before the menu | 1,562 KB, 23 files | 1,608 KB, 35 files | **1,562 KB**, 36 files |
| Before a city is on show | 145 KB | 150 KB | 149 KB |
| Behind the city | 181 KB | 193 KB | 212 KB |
| Kept for offline play | 2,135 KB | 2,252 KB | 2,233 KB |
| The second visit | 0 | 0 | 0 |

What of it comes with the first use of each thing (`scripts/dev/partsizes.mjs`):

| | Before | After |
| --- | --- | --- |
| The street | 157 KB | 157 KB |
| The first door | 410 to 700 KB (the rooms' part 346, and a zone's rooms 69 to 352) | **135 KB** (126, and one room) |
| Every door after | 0 to 352 KB | 9 KB (13 at the most, less where the furniture is known) |
| The wardrobe | 5 KB (35 without the street) | the same |
| A zoo | 16 KB | 16 KB, and 8 KB of the kit |
| Dressing up | 18 KB | 18 KB |

- **The rooms** were five files, one a zone, and brought the whole outdoor kit with them (237 KB): partly for three small
  sums about settings, which are a file of their own now (`src/models/kit/settings.ts`), and partly for a helper of the
  bundler's that had ended up in there. Every room is a file of its own (`src/inside/rooms.ts`), fetched as somebody
  comes up to its door. The first try fetched the *builder* with the first door, for that same helper, and only the
  counting showed it: a build now stops where one late part brings in another (`late` in `scripts/vite-late.ts`), and
  `fileOf` there says what goes in which file where the bundler's own judgement won't do.
- **The kit** the game makes its buildings with came with the first download, all of it. Three shelves that no town begins
  with come with the first building that has something from them: the zoo's, the transport's (airports, depots), and the
  war's, which only what players build uses (`src/models/kit/latePieces.ts`). Only the worker of the built game has that
  smaller kit: the builder, the build and the tests have every piece, with the numbers it had.
- **The zoo's enclosures** were made on every phone behind the city, zoo or no zoo. They are made for a city that has a
  piece of one, or whose player picks one up.
