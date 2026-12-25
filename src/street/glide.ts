import { Vector3, type PerspectiveCamera } from 'three';
import { wrap } from './body';

const ease = (t: number) => t * t * t * (t * (6 * t - 15) + 10);

/** From the map's camera down to somebody's shoulder, or back up: along a curve that comes in from above and behind. */
export class Glide {
  private t = 0;
  private readonly from = new Vector3();
  private readonly looks: { yaw: number; pitch: number };
  private readonly fov: number;
  private readonly by = new Vector3();
  private readonly at = new Vector3();

  constructor(
    camera: PerspectiveCamera,
    /** Seconds it takes. */
    private readonly long: number,
    private readonly down: boolean,
  ) {
    this.from.copy(camera.position);
    this.looks = looksAlong(camera);
    this.fov = camera.fov;
  }

  /** The camera stands where it is going to: brought back along the way to where it is by now. True when it is there. */
  place(camera: PerspectiveCamera, dt: number): boolean {
    this.t = this.long > 0 ? Math.min(1, this.t + dt / this.long) : 1;
    if (this.t >= 1) return true;
    const k = ease(this.t);
    const to = this.at.copy(camera.position);
    // The curve's middle: over the low end of it, and on the high end's side, so roofs are gone over, not through.
    const low = this.down ? to : this.from;
    const high = this.down ? this.from : to;
    this.by.copy(low).lerp(high, 0.16);
    this.by.y = Math.max(low.y + 26, low.y + (high.y - low.y) * 0.4);
    const u = 1 - k;
    camera.position.set(
      u * u * this.from.x + 2 * u * k * this.by.x + k * k * to.x,
      u * u * this.from.y + 2 * u * k * this.by.y + k * k * to.y,
      u * u * this.from.z + 2 * u * k * this.by.z + k * k * to.z,
    );
    // Round and down, never leaning over: turned as one mix of two turns the horizon tipped on the way.
    const end = looksAlong(camera);
    const yaw = this.looks.yaw + wrap(end.yaw - this.looks.yaw) * k;
    const pitch = this.looks.pitch + (end.pitch - this.looks.pitch) * k;
    const { x, y, z } = camera.position;
    camera.lookAt(
      x + Math.cos(yaw) * Math.cos(pitch),
      y + Math.sin(pitch),
      z + Math.sin(yaw) * Math.cos(pitch),
    );
    camera.fov = this.fov + (camera.fov - this.fov) * k;
    return false;
  }
}

const D = new Vector3();
function looksAlong(camera: PerspectiveCamera): { yaw: number; pitch: number } {
  D.set(0, 0, -1).applyQuaternion(camera.quaternion);
  return { yaw: Math.atan2(D.z, D.x), pitch: Math.asin(Math.max(-1, Math.min(1, D.y))) };
}
