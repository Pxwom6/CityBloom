# The zoo

A zoo the player lays out: a gate on a road, then enclosures set side by side behind and beside it, a keeper's house and
snack stalls. Friendly, green and well looked after. Part of the update after City Life; branch `zoo`.

## What a player does

1. Parks → **Zoo** (on a phone, Build → Zoo). The gate goes beside a road, as any building does.
2. Pick an animal. The enclosure snaps to the nearest free place beside the zoo, wherever it is tapped, so there is
   nothing to line up. By touch the place is offered at once: pick, "Build it", pick the next.
3. Press an enclosure: who lives there, the star's name (chosen from a list), how many come to see them, what is missing.

Every piece has a paved rim of its own, 2 m wide, inside its 32 × 32 m. Two side by side make a path 4 m wide, so a zoo has
its paths without anybody laying one, visitors have somewhere to walk, and so will a player who walks about in it later.

## The pieces

| Piece | Site | Opens at | What it does |
| --- | --- | --- | --- |
| Zoo gate | 32 × 16 | 2,000 | One a city. The zoo is what joins on to it. Has one keeper of its own: two enclosures. |
| Twelve enclosures | 32 × 32 | 2,000 to 20,000 | One kind each. All one size, so another kind can move in. |
| Keeper's house | 16 × 16 | 2,000 | Looks after four enclosures. |
| Snack stall | 16 × 16 | 2,000 | Visitors stay longer and spend more; one for four enclosures. |

Elephants, giraffes, penguins, lions, monkeys, flamingos, turtles, a panda, red kangaroos, an echidna; and two more a teenager
in Australia would miss: koalas and capybaras (in a hot bath, with an orange on somebody's head).

## Rules, and why

- **Each kind of animal is a building of its own** (`zoo_lion`), not one enclosure with a setting. Price, unlock, model, picture,
  undo, the move tool and a shared city's checks then need nothing new.
- **A piece needs no road.** It must touch the zoo (`joins`, `src/sim/world/zooPlan.ts`). What is no longer joined to the gate
  stays as it is, closed to visitors, and says so.
- **Nothing sad can happen.** Too few keepers, a power cut in the budget or no gate: an enclosure has a quiet day, with
  nobody at the fence. The animals are always fed. After a storm or a quake they are "indoors with their keeper" until the
  repairs are done. Taken away, they "move to a friend's zoo".
- **Names come from a list** (`ZOO_NAMES`): nobody can write anything another player reads.
- **More kinds beat more of the same**: each new kind makes the whole zoo draw better; a second pen of one kind counts a quarter.
- **Weekly challenges are played without it** (as City Life's buildings before week 56), so no recorded run or score moves.
