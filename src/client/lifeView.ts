/**
 * What the page knows of the city's festivals and its water, for the test API (`getFestivals`,
 * `getWaterLife`): the sim's answers beside what this page draws of them.
 */
import type { Game } from '../game';
import { lifeReady } from '../data/cityLife';
import type { FestivalsReport, FestivalsSummary } from '../sim/systems/festivals';
import { GRID_CELL, GRID_RES } from '../data/world';
import type { WaterReport } from '../sim/systems/waterLeisure';
import type { FestivalStats } from '../render/festivals';
import type { WaterLifeStats } from '../render/waterLife';
import type { ZooStats } from '../render/zoo';
import type { ZooState } from '../sim/systems/zoo';

export interface FestivalsView {
  ready: boolean;
  summary: FestivalsSummary | null;
  report: FestivalsReport;
  drawn: FestivalStats;
}

export async function festivalsView(game: Game): Promise<FestivalsView> {
  return {
    ready: lifeReady('festivals'),
    summary: game.world.stats.festivals,
    report: await game.client.query<FestivalsReport>({ type: 'festivals' }),
    drawn: { ...game.renderer.life.festivals.stats },
  };
}

/** The zoo as the city counts it, and what this page draws of it (`getZoo`). */
export interface ZooView {
  summary: ZooState | null;
  drawn: ZooStats;
}
export const zooView = (game: Game): ZooView => ({
  summary: game.world.stats.zoo,
  drawn: { ...game.renderer.life.zoo.stats },
});

export interface WaterView {
  ready: boolean;
  report: WaterReport;
  /** Beach cells in the page's mirror (the sim's are `report.beach`). */
  beach: number;
  drawn: WaterLifeStats;
  /** Each boat on the ferry lines as drawn last frame, by its line's first pier. */
  ferries: { line: number; x: number; z: number; heading: number; speed: number }[];
  /** The middle cell of the beach (m), or null without one. */
  sand: { x: number; z: number } | null;
}

export async function waterView(game: Game): Promise<WaterView> {
  const cells: number[] = [];
  game.world.beach?.forEach((v, k) => v && cells.push(k));
  const mid = cells[cells.length >> 1];
  return {
    ready: lifeReady('water'),
    report: await game.client.query<WaterReport>({ type: 'water' }),
    beach: cells.length,
    drawn: { ...game.renderer.life.water.stats },
    ferries: game.renderer.life.water.ferries.map(({ line, x, z, heading, speed }) => ({
      line,
      x,
      z,
      heading,
      speed,
    })),
    sand:
      mid === undefined
        ? null
        : { x: ((mid % GRID_RES) + 0.5) * GRID_CELL, z: (Math.floor(mid / GRID_RES) + 0.5) * GRID_CELL },
  };
}
