/**
 * City Life across browsers: the `life` section of the determinism run, last of all, so every section
 * before it stays as it was. Each of the features the sim runs has a file and a town of its own here, and
 * adds what it learns to do to it (docs/plans/city-life-parts.md); every browser must give Node's lines.
 */
import type { Command, CommandResult } from '../../src/sim/commands';
import { runFestivalSection } from './festivalSection';
import { runLandsSection } from './landsSection';
import { runWaterSection } from './waterSection';

export type Note = (cmd: Command, r: CommandResult) => CommandResult;

export interface LifeResult {
  festivals: string[];
  water: string[];
  lands: string[];
}

export function runLifeSection(note: Note): LifeResult {
  return { festivals: runFestivalSection(note), water: runWaterSection(note), lands: runLandsSection() };
}
