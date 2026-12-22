/**
 * What the page knows of the city's festivals and its water, for the test API (`getFestivals`,
 * `getWaterLife`): the sim's answers beside what this page draws of them.
 */
import type { Game } from '../game';
import { lifeReady } from '../data/cityLife';
import type { FestivalsReport, FestivalsSummary } from '../sim/systems/festivals';
import type { WaterReport } from '../sim/systems/waterLeisure';
import type { FestivalStats } from '../render/festivals';
import type { WaterLifeStats } from '../render/waterLife';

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

export interface WaterView {
  ready: boolean;
  report: WaterReport;
  /** Beach cells in the page's mirror (the sim's are `report.beach`). */
  beach: number;
  drawn: WaterLifeStats;
}

export async function waterView(game: Game): Promise<WaterView> {
  return {
    ready: lifeReady('water'),
    report: await game.client.query<WaterReport>({ type: 'water' }),
    beach: game.world.beach?.reduce((n, v) => n + v, 0) ?? 0,
    drawn: { ...game.renderer.life.water.stats },
  };
}
