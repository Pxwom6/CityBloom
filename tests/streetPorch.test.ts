import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  Vector3,
} from 'three';
import { describe, expect, it } from 'vitest';
import { CityPlace, type NearBuilding } from '../src/street/cityPlace';
import { lookOut } from '../src/street/lookOut';
import { Shoulder } from '../src/street/shoulder';
import { streetTown } from './streetTown';

/**
 * What somebody sees who has just come out of a door: the street, and themselves in it, not the roof and the beams of a
 * porch right before their eyes. Every design there is in these towns, on a phone held sideways.
 */
const FOV = (54 * Math.PI) / 360;
const ASPECT = 844 / 390;
/** Nearer the camera than this a thing fills the picture instead of being in it (m). */
const NEAR = 2;

/** How much of the picture is something of this building's nearer than `NEAR` (0 to 1), and can they be seen at all? */
function seen(b: NearBuilding, view: Shoulder, who: { x: number; y: number; z: number }) {
  const { pos } = b.model;
  const world = new Float32Array(pos.length);
  for (let k = 0; k < pos.length; k += 3) {
    const p = b.standing.out(pos[k]!, pos[k + 2]!);
    world.set([p.x, pos[k + 1]! + b.standing.at.y, p.z], k);
  }
  const shape = new BufferGeometry().setAttribute('position', new BufferAttribute(world, 3));
  const mesh = new Mesh(shape, new MeshBasicMaterial({ side: DoubleSide }));
  const eye = new Vector3(view.x, view.y, view.z);
  const { look, tip } = view;
  const on = new Vector3(Math.cos(look) * Math.cos(tip), Math.sin(tip), Math.sin(look) * Math.cos(tip));
  const right = new Vector3(-Math.sin(look), 0, Math.cos(look));
  const up = new Vector3().crossVectors(right, on);
  const ray = new Raycaster();
  let [near, all] = [0, 0];
  for (let v = -0.95; v < 1; v += 0.19)
    for (let u = -0.95; u < 1; u += 0.1) {
      const way = on
        .clone()
        .addScaledVector(right, u * Math.tan(FOV) * ASPECT)
        .addScaledVector(up, v * Math.tan(FOV))
        .normalize();
      ray.set(eye, way);
      ray.far = NEAR;
      all++;
      if (ray.intersectObject(mesh).length) near++;
    }
  // (Their hat, from where the camera is.)
  const to = new Vector3(who.x, who.y + 1.5, who.z).sub(eye);
  ray.far = to.length() - 0.3;
  ray.set(eye, to.normalize());
  return { near: near / all, hidden: ray.intersectObject(mesh).length > 0 };
}

describe('coming out of a door', () => {
  for (const file of ['Saves/Ashton.citybloom', 'Saves/Town20k.citybloom', 'public/demo.citybloom'])
    it(`${file}: the porch doesn’t fill the picture, whichever house it is`, async () => {
      const { world, city } = await streetTown(file);
      const place = new CityPlace(city);
      const rows: { what: string; near: number; hidden: boolean; far: number }[] = [];
      const done = new Set<string>();
      const took: number[] = [];
      for (const o of world.buildings.values()) {
        if (o.state !== 1) continue;
        const stood = city.stood('building', o.id);
        const key = `${stood?.design ?? o.def}`;
        if (done.has(key)) continue;
        place.look(o.x, o.z);
        const b = place.buildings.find((p) => p.kind === 'building' && p.id === o.id);
        if (!b) continue;
        done.add(key);
        for (const [n, door] of place.doors(b).entries()) {
          const view = new Shoulder();
          const t0 = performance.now();
          const who = lookOut(view, place, door);
          took.push(performance.now() - t0);
          if (!who) continue;
          for (let k = 0; k < 60; k++) view.follow(place.still, who, 1 / 60, 0, place.roof);
          rows.push({ what: `${key}/${n}`, ...seen(b, view, who), far: view.distance });
        }
      }
      rows.sort((p, q) => q.near - p.near);
      console.log(
        `${file}: ${rows.length} doors, ${rows.filter((r) => r.hidden).length} hide them, ${took.sort((p, q) => p - q)[took.length >> 1]!.toFixed(1)} ms as a rule, ${took.at(-1)!.toFixed(0)} at most\n` +
          rows
            .slice(0, 16)
            .map(
              (r) =>
                `${r.what} ${(r.near * 100).toFixed(0)}% ${r.hidden ? 'hidden' : ''} ${r.far.toFixed(1)} m`,
            )
            .join('\n'),
      );
      expect(rows.length).toBeGreaterThan(20);
      // (Before, 82 and 74 of a hundred on two designs, and five doors where they weren't to be seen at all.)
      expect(rows.filter((r) => r.hidden).map((r) => r.what)).toEqual([]);
      for (const r of rows) expect(r.near, r.what).toBeLessThan(0.25);
    }, 120_000);
});
