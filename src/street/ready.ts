import type { Material, Object3D } from 'three';
import type { GameRenderer } from '../render/renderer';
import { oneOfEach, Shaders, standIn, wearing, type Drawn } from '../render/shaders';

const made = new WeakMap<GameRenderer, Shaders>();

const shaders = (r: GameRenderer): Shaders => {
  let s = made.get(r);
  if (!s) made.set(r, (s = new Shaders(r.renderer, r.scene, r.camera)));
  return s;
};

/**
 * Have the graphics chip make what the street is drawn with while the camera is on its way: the city as it is seen from
 * down there, whose lamps throw shadows if `shade` says so, and `own`, what is only there for somebody in the street.
 */
export function warm(r: GameRenderer, shade: boolean, own: readonly Object3D[]): Promise<void> {
  const list: Drawn[] = [];
  // (Whatever minds no lamps is drawn with what it has.)
  r.scene.traverseVisible((o: Drawn) => {
    if (/Lambert|Phong/.test((o.material as Material | undefined)?.type ?? '')) list.push(o);
  });
  for (const root of own) root.traverse((o) => list.push(o));
  // Close up trees and street furniture throw shadows, and buildings are drawn as fine as they come.
  const close: Drawn[] = [];
  for (const { group } of [r.trees, r.streetProps]) group.traverse((o) => close.push(o));
  for (const o of oneOfEach(close)) list.push(standIn(o, { castShadow: true }));
  const block = r.buildings.chunks.group.children.find((o: Drawn) => o.geometry) as Drawn | undefined;
  const { colour, depth, turning } = r.buildings.lodMaterials;
  if (block)
    for (const [i, m] of colour.entries()) {
      list.push(wearing(block, m, depth[i]));
      if (turning) list.push(wearing(block, turning.colour[i]!, turning.depth[i]));
    }
  return shaders(r).make(oneOfEach(list), r.post.into, () => {
    const was = r.shadowsOn;
    if (was === shade) return () => undefined;
    r.setShadows(shade);
    return () => r.setShadows(was);
  });
}

/** What the street was drawn with is kept for the next time (it is a few dozen small programs). */
export const keepWarm = (r: GameRenderer): void => shaders(r).keep();
