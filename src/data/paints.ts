/**
 * Paints: a set of colours a player gives the whole city or one district (docs/plans/paints.md). Here is what
 * the sim, a save and the menus know of a set; what it looks like is `src/render/paints.ts`. A paint changes
 * colours and nothing else: no money, no rule, no model.
 *
 * An id is written in saves, so it is never used again for another set. A page that doesn't know one (a save from
 * a later version) leaves that place as it was built.
 */
export const PAINTS = [
  { id: 'seaside', name: 'Seaside', words: 'White, sand and sea blue' },
  { id: 'sweets', name: 'Sweet shop', words: 'Icing pink, mint and chocolate' },
  { id: 'rainbow', name: 'Rainbow', words: 'Every house another colour' },
  { id: 'autumn', name: 'Autumn', words: 'Pumpkin, gold and crimson' },
  { id: 'forest', name: 'Forest', words: 'Moss, bark and toadstool red' },
  { id: 'oldtown', name: 'Old Town', words: 'Honey stone under clay tiles' },
  { id: 'paper', name: 'Paper', words: 'White and grey, and one bright red' },
  { id: 'neon', name: 'Neon Night', words: 'Midnight blue, hot pink and cyan' },
] as const;

export type PaintId = (typeof PAINTS)[number]['id'];

const IDS: ReadonlySet<unknown> = new Set(PAINTS.map((p) => p.id));
/** Is it a set this version knows? */
export const isPaint = (id: unknown): id is PaintId => IDS.has(id);
export const paintName = (id: PaintId | null | undefined): string =>
  PAINTS.find((p) => p.id === id)?.name ?? 'As built';
