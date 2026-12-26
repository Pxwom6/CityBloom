import type { PerspectiveCamera } from 'three';
import type { Built } from './recipe';
import type { Rect } from './view';

/** How a room is looked at, without a screen to look with: where the camera stands, and what of the canvas is where. */

const FOV = 27;

/** Which way it is turned, how steeply it looks down, how much nearer than the whole room it is, and at what. */
export interface Look {
  yaw: number;
  tilt: number;
  near: number;
  at: Readonly<{ x: number; y: number; z: number }>;
}

/** Sets the camera so that the whole room fits the free part of a canvas `w` by `h`. */
export function aimEye(
  c: PerspectiveCamera,
  room: Pick<Built, 'walls' | 'h'>,
  look: Look,
  w: number,
  h: number,
  free: Rect,
): void {
  c.aspect = w / h;
  // The angle is that of the part of the screen nothing covers.
  c.fov = (2 * Math.atan(Math.tan((FOV * Math.PI) / 360) * (h / free.h)) * 180) / Math.PI;
  const [cy, sy, ct, st] = [Math.cos(look.yaw), Math.sin(look.yaw), Math.cos(look.tilt), Math.sin(look.tilt)];
  // How far off the whole room fits: its corners, up to the walls' tops.
  const t = Math.tan((FOV * Math.PI) / 360);
  let far = 6;
  for (const { a } of room.walls)
    for (const y of [-0.25, room.h]) {
      const [x, z] = a;
      const right = -x * cy + z * sy;
      const back = x * sy + z * cy;
      const depth = back * ct - (y - 0.7) * st;
      const up = back * st + (y - 0.7) * ct;
      far = Math.max(
        far,
        Math.abs(up) / (t * 0.95) - depth,
        Math.abs(right) / (t * 0.95 * (free.w / free.h)) - depth,
      );
    }
  far /= look.near;
  c.position.set(look.at.x - sy * ct * far, look.at.y + st * far, look.at.z - cy * ct * far);
  c.lookAt(look.at.x, look.at.y, look.at.z);
  c.near = Math.max(0.3, far - 18);
  c.far = far + 40;
  c.setViewOffset(w, h, -(free.x + free.w / 2 - w / 2), -(free.y + free.h / 2 - h / 2), w, h);
  c.updateProjectionMatrix();
  c.updateMatrixWorld();
}

/** The part of the canvas that each box is in (left, top, right, bottom), from its eight corners, three numbers each. */
export function framesOf(corners: Float32Array, c: PerspectiveCamera, w: number, h: number): Float32Array {
  const m = c.projectionMatrix.clone().multiply(c.matrixWorldInverse).elements;
  const out = new Float32Array(corners.length / 6);
  for (let i = 0, o = 0; i < corners.length; o += 4) {
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const end = i + 24; i < end; i += 3) {
      const [x, y, z] = [corners[i]!, corners[i + 1]!, corners[i + 2]!];
      const k = 1 / (m[3]! * x + m[7]! * y + m[11]! * z + m[15]!);
      const sx = (((m[0]! * x + m[4]! * y + m[8]! * z + m[12]!) * k + 1) / 2) * w;
      const sy = ((1 - (m[1]! * x + m[5]! * y + m[9]! * z + m[13]!) * k) / 2) * h;
      if (sx < x0) x0 = sx;
      if (sx > x1) x1 = sx;
      if (sy < y0) y0 = sy;
      if (sy > y1) y1 = sy;
    }
    out[o] = x0;
    out[o + 1] = y0;
    out[o + 2] = x1;
    out[o + 3] = y1;
  }
  return out;
}
