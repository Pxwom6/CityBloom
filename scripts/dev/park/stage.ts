// Dev (theme park): the page's half of the park's pictures. Served by Vite's dev server and brought into a running
// game by `scripts/dev/parkshot.mjs`, it shares the game's own modules: the park's rides are made as the player's
// device would make them and stand on the page as sites nobody built, lit, turned and seen from afar as any building.
import type { BakedModel } from '../../../src/models/baked';
import '../../../src/models/kit/parkPieces';
import { makeDesign } from '../../../src/models/kit/design';
import { readRecipe, type Recipe } from '../../../src/models/kit/recipe';
import { handmade } from '../../../src/render/assets/handmade';
import { GameRenderer } from '../../../src/render/renderer';

const files = import.meta.glob('../../../src/models/recipes/park/*.ts', { eager: true, import: 'default' });
const recipes = Object.values(files).filter(
  (r): r is Recipe => !!r && typeof r === 'object' && 'pieces' in r,
);

/** The game's renderer, caught as it draws its next frame. */
export function renderer(): Promise<GameRenderer> {
  return new Promise((done) => {
    const proto = GameRenderer.prototype;
    const frame = proto.frame;
    proto.frame = function (this: GameRenderer, dt: number) {
      proto.frame = frame;
      done(this);
      frame.call(this, dt);
    };
  });
}

const made = new Map<string, BakedModel>();
/** Every ride, made and known to the game by its name. */
export function rides(): {
  id: string;
  name: string;
  w: number;
  d: number;
  near: number;
  far: number;
  sky: number;
}[] {
  for (const r of recipes) {
    const { recipe, notes } = readRecipe(JSON.parse(JSON.stringify(r)));
    if (!recipe || notes.length) throw new Error(`${r.id}: ${notes.join('; ')}`);
    if (!made.has(r.id)) made.set(r.id, makeDesign(recipe, { kind: 'civic', def: r.id, design: 1 }));
  }
  handmade.setWar([...made.values()], []);
  return recipes.map((r) => {
    const m = made.get(r.id)!;
    return {
      id: r.id,
      name: r.name,
      w: r.w,
      d: r.d,
      near: m.counts.near,
      far: m.counts.far,
      sky: m.counts.sky,
    };
  });
}
