/** What is said about one find (docs/plans/the-dig.md), by whom it matters to. One file a find beside this. */

/** A state of a pit, while they are at it and once they sit down. */
export interface StateWords {
  title: string;
  /** While pieces are still in the ground. */
  digging: string;
  /** All of them are out. */
  done: string;
}
/** A headline, and what stands under it. The paper is always first, and always wrong. */
export type Story = readonly [headline: string, body: string];

export interface FindWords {
  /** The pit's card: its four states, and the hall going up. */
  states: readonly [StateWords, StateWords, StateWords, StateWords, StateWords];
  /** Told as each state is all out, and as the hall opens. */
  done: readonly [string, string, string, string];
  open: string;
  /** On the card: what the last bite of money buys, and the way down while there is something to do down there. */
  hall: string;
  down: string;
  /** Down there: the button over the thumb, the line under it, and how it is done, said the first time. */
  doing: { label: string; note: string; how: string };
  /** Down there: a few words as each piece comes out, by state (where there are none: "It’s out!"). */
  pieces: readonly (readonly string[])[];
  /** The paper's, a state each, and as the hall opens: each carries on from the one before. */
  paper: readonly [Story, Story, Story, Story, Story];
}
