import { percent } from '../../data/percent';
import { useEffect, useRef } from 'preact/hooks';
import type { MapFacts, MapSource } from '../../client/mapModel';
import { prefersReducedMotion } from '../../client/settings';
import { MapDiorama } from '../../render/mapDiorama';
import { useGame } from '../hooks';
import { IconDice, IconLand, IconSnow, IconSun, IconTree, IconWaves } from '../icons';
import { drawFlatMap } from '../mapPreview';
import { CLIMATES, type ClimateId } from '../../data/climate';
import { isPhone } from '../../game';

/** Pictures of maps for their cards, kept for as long as the page is open. */
const pictures = new Map<string, string>();
export const mapPicture = (key: string): string | null => pictures.get(key) ?? null;

/**
 * The map picked, as a model on its table to turn round (`render/mapDiorama.ts`), with its name over it
 * and a button for another. `cards` are the maps whose cards want a picture: this view draws them too,
 * one at a time once its own map is up. A page without WebGL to spare gets the map drawn flat.
 */
export function MapStage(p: {
  src: MapSource;
  name: string;
  blurb: string;
  testid: string;
  onFacts?: (f: MapFacts) => void;
  onShuffle?: (() => void) | undefined;
  cards?: { key: string; make: () => MapSource }[];
  onPicture?: () => void;
}) {
  const game = useGame();
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<MapDiorama | null>(null);
  const latest = useRef(p);
  latest.current = p;
  useEffect(() => {
    const low = game.settings.quality === 'low';
    try {
      view.current = new MapDiorama(canvas.current!, {
        detail: low || isPhone() ? 112 : 160,
        shadows: !low,
        still: low || prefersReducedMotion(),
      });
      view.current.start();
    } catch {
      view.current = null;
    }
    // The cards' pictures, a map at a time so the page keeps answering.
    let timer = 0;
    const next = () => {
      const q = latest.current;
      const card = q.cards?.find((c) => !pictures.has(c.key));
      if (!card || !view.current) return;
      pictures.set(card.key, view.current.picture(card.make(), 352, 220));
      q.onPicture?.();
      timer = window.setTimeout(next, 60);
    };
    timer = window.setTimeout(next, 250);
    const drawAgain = new ResizeObserver(() => view.current?.resized());
    drawAgain.observe(canvas.current!);
    return () => {
      window.clearTimeout(timer);
      drawAgain.disconnect();
      view.current?.dispose();
      view.current = null;
    };
  }, []);
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const facts = view.current ? view.current.show(p.src) : drawFlatMap(c, p.src);
    p.onFacts?.(facts);
  }, [p.src.key]);
  return (
    <div class="mapstage">
      <canvas
        ref={canvas}
        tabIndex={0}
        role="img"
        aria-label={`${p.name}, a model of the land. ${p.blurb} The left and right arrow keys turn it.`}
        data-testid={p.testid}
      />
      <div class="mapstage-name">
        <strong>{p.name}</strong>
        <span>{p.blurb}</span>
      </div>
      {p.onShuffle && (
        <button class="mbtn small" title="Another map" data-testid="map-shuffle" onClick={p.onShuffle}>
          <IconDice />
          <span>Shuffle</span>
        </button>
      )}
    </div>
  );
}

/** What the land is like, in a row of chips. */
export function MapFactsRow({ facts, climate }: { facts: MapFacts | null; climate: ClimateId }) {
  if (!facts) return null;
  const Sky = climate === 'alpine' || climate === 'continental' ? IconSnow : IconSun;
  return (
    <ul class="mapfacts" data-testid="map-facts">
      <li>
        <IconLand /> {percent(facts.flat)} easy to build on
      </li>
      <li>
        <IconWaves /> {percent(facts.water)} water
      </li>
      <li>
        <IconTree /> {percent(facts.forest)} woods
      </li>
      <li>
        <Sky /> {CLIMATES[climate].name}
      </li>
    </ul>
  );
}
