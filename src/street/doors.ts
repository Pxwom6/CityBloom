/**
 * Going indoors (docs/plans/inside.md): the one function the button by a door calls. The rooms are another part's; until
 * they are here nothing is open, and the button stays hidden (`DOORS_OPEN`).
 */
export const DOORS_OPEN = false;

/** `door` counts a building's doors from its left, as it faces the street. False: not open yet. */
export function goIn(buildingId: number, door: number): boolean {
  void buildingId;
  void door;
  return false;
}
