import { iconFor, ICONS } from '../render/icons';

/**
 * What the badge over a building says, in words, for its card. Fire, a flood and a lost road have lines of their own
 * there (with who is coming, and what is shut), and a spanner is only ever over the city's own buildings.
 */
const WORDS: Partial<Record<(typeof ICONS)[number], string>> = {
  power: 'No power here. Build a power plant, or join this street to one.',
  water: 'No water here. Add a water pump on a road that reaches it.',
  closed: 'Closed: it went too long without power or water. It opens again once both are back.',
  sewage: 'Its sewage has nowhere to go. Build septic tanks or an outflow.',
  garbage: 'Garbage is piling up. Build a landfill, or give it more trucks.',
  polluted: 'The tap water is dirty. Move the pump away from industry and sewage.',
  sick: 'People here are sick. Build a clinic, or one closer by.',
  smog: 'The air is smoky. Keep industry and power plants downwind.',
};

/** The words for the badge a building with these flags wears; null for none, or one its card tells of anyway. */
export function badgeWords(flags: number): string | null {
  return WORDS[ICONS[iconFor(flags)]!] ?? null;
}
