import { mapGrid, type MapFacts, type MapSource } from '../client/mapModel';
import { MAP_SIZE, SHORE_HEIGHT, WATER_LEVEL } from '../data/world';

/** Colours of the flat map: water, beach, meadow to hilltop, forest. */
const WATER: [number, number, number] = [86, 150, 196];
const DEEP: [number, number, number] = [58, 118, 170];
const SAND: [number, number, number] = [222, 208, 164];
const LOW: [number, number, number] = [132, 178, 102];
const HIGH: [number, number, number] = [168, 160, 122];
const FOREST: [number, number, number] = [72, 128, 72];
/** The desert's (City Life): its floor, its mesas, and the green by its river. */
const DUST: [number, number, number] = [226, 190, 136];
const MESA: [number, number, number] = [178, 92, 60];
const OASIS: [number, number, number] = [146, 184, 92];

const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i]! - v) * t);

/**
 * A map drawn flat from above, for a page that can't draw its model (`render/mapDiorama.ts`): the same
 * ground, with the road in marked on the west edge. Returns what the land is like.
 */
export function drawFlatMap(canvas: HTMLCanvasElement, src: MapSource): MapFacts {
  const n = 128;
  const grid = mapGrid(src, n);
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext('2d');
  if (!ctx) return grid.facts;
  const step = MAP_SIZE / n;
  const h = grid.heights;
  const img = ctx.createImageData(n, n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const y = h[j * (n + 1) + i]!;
      let c: number[];
      if (y < WATER_LEVEL) c = mix(WATER, DEEP, Math.min(1, (WATER_LEVEL - y) / 6));
      else if (y < SHORE_HEIGHT + 0.8) c = SAND;
      else {
        if (src.climate === 'arid') {
          const green = src.ground?.(i * step, j * step)?.green ?? (y < 4.2 ? 1 : 0);
          c = mix(mix(DUST, MESA, Math.min(1, Math.max(0, y - 13) / 16)), OASIS, green);
        } else c = mix(LOW, HIGH, Math.min(1, y / 90));
        const f = grid.forest[j * n + i]!;
        if (f > 0.25) c = mix(c, FOREST, Math.min(1, (f - 0.25) * 2.5));
        // Light from the north-west.
        const shade = (h[j * (n + 1) + i + 1]! - y + h[(j + 1) * (n + 1) + i]! - y) / step;
        const k = Math.max(0.7, Math.min(1.25, 1 - shade * 1.6));
        c = c.map((v) => v * k);
      }
      const o = (j * n + i) * 4;
      img.data.set([c[0]!, c[1]!, c[2]!, 255], o);
    }
  }
  ctx.putImageData(img, 0, 0);
  // The highway comes in from the west (and the railway, on a custom map).
  const arrow = (z: number, colour: string) => {
    const cz = (z / MAP_SIZE) * n;
    ctx.fillStyle = colour;
    ctx.fillRect(0, cz - 1.5, n * 0.04, 3);
    ctx.beginPath();
    ctx.moveTo(n * 0.04, cz - 5);
    ctx.lineTo(n * 0.04 + 7, cz);
    ctx.lineTo(n * 0.04, cz + 5);
    ctx.fill();
  };
  arrow(src.highwayZ, '#4d5560');
  if (src.railZ !== null) arrow(src.railZ, '#8a6a45');
  return grid.facts;
}
