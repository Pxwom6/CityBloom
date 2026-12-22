/** The camera's turn behind something heading this way (radians, x towards z). */
export const behind = (heading: number): number => Math.atan2(-Math.cos(heading), -Math.sin(heading));

/**
 * Which way the follow camera looks (photo mode, M16): behind what it follows, from how that has
 * been moving, smoothed. The turn is counted on from the last one the short way round, so heading
 * straight down the map (where an angle runs from half a turn to minus half a turn) is as steady as any
 * other way: read afresh each frame, it flipped between the two and the view whirled.
 */
export class FollowHeading {
  private dx = 0;
  private dz = 0;

  constructor(
    private x: number,
    private z: number,
    /** The camera's turn, radians; it may pass a whole turn, and carries on from there. */
    public yaw: number,
  ) {}

  /** What is followed is now at (x, z), `dt` seconds on. */
  move(x: number, z: number, dt: number): number {
    const k = 1 - Math.exp(-dt * 4);
    this.dx += (x - this.x - this.dx) * k;
    this.dz += (z - this.z - this.dz) * k;
    this.x = x;
    this.z = z;
    if (Math.hypot(this.dx, this.dz) > 1e-3) {
      const turn = Math.atan2(-this.dx, -this.dz) - this.yaw;
      this.yaw += Math.atan2(Math.sin(turn), Math.cos(turn));
    }
    return this.yaw;
  }
}
