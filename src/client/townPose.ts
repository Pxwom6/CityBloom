import type { CameraPose } from '../render/camera';

/** The window the scenarios' previews are framed for (width over height). */
const WIDE = 1.6;
/** The furthest back a town is looked at from (m): in a window that wide, and in any (the whole map's view). */
const FAR = 1400;
const FURTHEST = 2750;

/**
 * A town, framed as a scenario's preview is: the middle of its buildings, most of them in view. A
 * narrower window (an upright phone) sees less from side to side, so it stands further back. An opened
 * city used to show the middle of the map, where there is mostly grass until a city is big (December
 * 2026). With nothing built, it still does.
 */
export function townPose(
  buildings: Iterable<{ x: number; z: number }>,
  aspect: number,
): Partial<CameraPose> | 'overview' {
  const xs: number[] = [];
  const zs: number[] = [];
  for (const b of buildings) {
    xs.push(b.x);
    zs.push(b.z);
  }
  if (!xs.length) return 'overview';
  xs.sort((a, b) => a - b);
  zs.sort((a, b) => a - b);
  const q = (a: number[], f: number) => a[Math.floor((a.length - 1) * f)]!;
  const span = Math.max(q(xs, 0.9) - q(xs, 0.1), q(zs, 0.9) - q(zs, 0.1));
  const narrow = Math.max(1, WIDE / aspect);
  return {
    x: (q(xs, 0.1) + q(xs, 0.9)) / 2,
    z: (q(zs, 0.1) + q(zs, 0.9)) / 2,
    distance: Math.min(FURTHEST, FAR * narrow, Math.max(260, span * 0.85 * narrow)),
    yaw: 0.55,
    tilt: 0.2,
  };
}
