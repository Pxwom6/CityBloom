import { useEffect, useState } from 'preact/hooks';
import { isDress, type DressId } from '../../data/dress';
import { isPaint, type PaintId } from '../../data/paints';
import type { MapPreset } from '../../data/world';
import { presetSource } from '../../client/mapModel';
import { MapDiorama } from '../../render/mapDiorama';
import { ToyBox, type ToySceneId } from '../../render/toyScenes';
import { mapPicture } from './MapStage';

/**
 * A card's picture: a toy scene (`toy:race`), a map as the new-city screen's cards show it (`card:river`), an
 * everyday street in a paint (`paint:seaside`), or a corner of one dressed up (`dress:winter`).
 */
export type CardKey =
  `toy:${ToySceneId}` | `card:${MapPreset}` | `paint:${PaintId | 'built'}` | `dress:${DressId | 'none'}`;

/** The land the maps' cards show, the new-city screen's. */
const CARD_SEED = 'postcard';
const [W, H] = [440, 275];

const kept = new Map<CardKey, string>();
/** A page without WebGL to spare: the cards keep their icons, and it isn't asked again. */
let none = false;

const have = (k: CardKey): string | null => kept.get(k) ?? (k.startsWith('card:') ? mapPicture(k) : null);

/**
 * The pictures of these cards, drawn one at a time once the screen is up (so it keeps answering) and kept
 * for as long as the page is open. Null for one that isn't drawn yet.
 */
export function useCardPictures(keys: readonly CardKey[]): (k: CardKey) => string | null {
  const [, redraw] = useState(0);
  const all = keys.join();
  useEffect(() => {
    let timer = 0;
    let toys: ToyBox | null = null;
    let maps: MapDiorama | null = null;
    const stop = () => {
      window.clearTimeout(timer);
      toys?.dispose();
      maps?.dispose();
      toys = maps = null;
    };
    const next = () => {
      const k = keys.find((x) => !have(x));
      if (!k || none) return stop();
      try {
        const id = k.slice(k.indexOf(':') + 1);
        if (k.startsWith('toy:')) {
          toys ??= new ToyBox();
          const drawn = toys.picture(id as ToySceneId, W, H);
          if (!drawn) return void (timer = window.setTimeout(next, 120));
          kept.set(k, drawn);
        } else if (k.startsWith('paint:')) {
          toys ??= new ToyBox();
          const drawn = toys.picture('street', 320, 200, isPaint(id) ? id : null);
          if (!drawn) return void (timer = window.setTimeout(next, 120));
          kept.set(k, drawn);
        } else if (k.startsWith('dress:')) {
          toys ??= new ToyBox();
          const drawn = toys.picture('corner', 320, 200, null, isDress(id) ? id : null);
          if (!drawn) return void (timer = window.setTimeout(next, 120));
          kept.set(k, drawn);
        } else {
          maps ??= new MapDiorama(document.createElement('canvas'), { detail: 112, still: true });
          kept.set(k, maps.picture(presetSource(CARD_SEED, id as MapPreset), 352, 220));
        }
      } catch {
        none = true;
        return stop();
      }
      redraw((n) => n + 1);
      timer = window.setTimeout(next, 40);
    };
    timer = window.setTimeout(next, 120);
    return stop;
  }, [all]);
  return have;
}
