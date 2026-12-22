import { Matrix4, Quaternion, Vector3 } from 'three';

const P = new Vector3();
const S = new Vector3();
const Q = new Quaternion();

/**
 * Where to draw a vehicle whose model faces +x: its place on the road, turned to its heading and
 * tipped with the slope, `lift` metres above the ground under the asphalt. `flip` turns it end for
 * end (the last car of a tram or train).
 */
export function pose(
  out: Matrix4,
  v: { x: number; y: number; z: number; heading: number; pitch: number; size?: number },
  lift: number,
  flip = false,
): Matrix4 {
  const h = -v.heading / 2;
  const p = v.pitch / 2;
  // Turned about the vertical, then tipped about its own side: (0, sin h, 0, cos h) x (0, 0, sin p, cos p).
  const sh = Math.sin(h);
  const ch = Math.cos(h);
  const sp = Math.sin(p);
  const cp = Math.cos(p);
  Q.set(sh * sp, sh * cp, ch * sp, ch * cp);
  if (flip) Q.multiply(FLIP);
  P.set(v.x, v.y + lift, v.z);
  S.setScalar(v.size ?? 1);
  return out.compose(P, Q, S);
}

const FLIP = new Quaternion(0, 1, 0, 0);
