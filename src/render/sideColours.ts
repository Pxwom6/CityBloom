/**
 * The two colours of a battle (the war polish): what each side's units wear and the dots beside its name,
 * always the same two and never near each other. The bar called the city blue while its tanks were the
 * player's orange, beside a neighbour's tanks in red; and watching one's own raid, both dots were blue.
 */

/** What a side wears instead when its own colour is too near the other's. */
const SPARE = [0x3a78c8, 0xc8323c, 0x7b3fa0, 0xf2a541];
const NEAR = 170;

/** How far apart two colours look (0 the same, about 765 black to white): a quick weighing by redness. */
export function colourDistance(a: number, b: number): number {
  const [ar, ag, ab] = [(a >> 16) & 255, (a >> 8) & 255, a & 255];
  const [br, bg, bb] = [(b >> 16) & 255, (b >> 8) & 255, b & 255];
  const r = (ar + br) / 2;
  return Math.sqrt(
    (2 + r / 256) * (ar - br) ** 2 + 4 * (ag - bg) ** 2 + (2 + (255 - r) / 256) * (ab - bb) ** 2,
  );
}

/**
 * The attacker's and the defender's colours. `ours` is the side of the city on this page (null: neither,
 * watching two others fight) and wears the player's colour `mine`; the other keeps its own unless it is
 * hard to tell from that.
 */
export function sideColours(
  ours: 0 | 1 | null,
  mine: number,
  sides: readonly { color: number }[],
): [number, number] {
  const out: [number, number] = [sides[0]?.color ?? 0xcc3333, sides[1]?.color ?? 0x3a78c8];
  if (ours !== null) out[ours] = mine;
  const keep = ours ?? 0;
  const other = keep ? 0 : 1;
  if (colourDistance(out[keep], out[other]) < NEAR)
    out[other] = SPARE.find((c) => colourDistance(c, out[keep]) >= NEAR) ?? SPARE[0]!;
  return out;
}

/**
 * Whose side the city on this page is on: the defender's at home; watching a record, the side of its name.
 * `was`: the name it was founded with, which a battle goes by even when the city has been renamed since.
 */
export function ourSide(
  record: { city: string; input: { attacker: { name: string }; defender: { name: string } } } | null,
  was?: string,
): 0 | 1 | null {
  if (!record) return 1;
  const ours = (name: string) => name === record.city || name === was;
  return ours(record.input.attacker.name) ? 0 : ours(record.input.defender.name) ? 1 : null;
}
