let last = 0;

/**
 * A number for a brush stroke, new for every stroke of every tool: the sim makes one undo step of the edits that
 * share one, so two brushes counting for themselves had one Undo take back a beach and the zoning before it.
 * (Kept here, not told apart in the sim: a weekly challenge's recorded undos must go on meaning what they did.)
 */
export const nextStroke = (): number => ++last;
