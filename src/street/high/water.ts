import { InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, SphereGeometry, Vector3 } from 'three';
import { DOWN_WORDS } from '../../data/highWords';
import { POOL } from '../../render/high/models';
import { BASIN } from '../../render/high/plan';
import type { Offer, StreetHost } from '../parts';
import { BODY } from '../toys';
import { away, did, HAND, nameOf, Turns, type Here, type Mate, type Play } from './play';
import { highSound, loud } from './sounds';

/** In the fountain, which is for that: one jumps in, sits there up to the middle, and splashes whoever is near. */
const { water: WORDS } = DOWN_WORDS;
/** How near its rim one jumps from (m), how far from the middle one sits, and how far a splash reaches. */
const NEAR = 1.3;
const SEAT = 1.14;
const REACH = 4.5;
/** So many drops at once, and in all. */
const DROPS = { jump: 26, kick: 14, most: 90 };

interface Drop {
  p: Vector3;
  v: Vector3;
  size: number;
  floor: number;
}

export class Water implements Play {
  private readonly mesh: InstancedMesh;
  private readonly drops: Drop[] = [];
  private inIt = false;
  private wet = 0;
  private readonly turns = new Turns();
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly s = new Vector3();

  constructor(private readonly street: StreetHost) {
    const mat = new MeshLambertMaterial({ color: '#bfe9f7', emissive: '#3f7f96' });
    this.mesh = new InstancedMesh(new SphereGeometry(1, 6, 4), mat, DROPS.most);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.name = 'high-splash';
    street.scene.add(this.mesh);
  }

  frame(dt: number, h: Here): void {
    const f = h.plan.fountain;
    this.wet -= dt;
    // (It goes down under the street with the next engine: they had better not.)
    if (this.inIt && (!f || h.fx.sunk > 0.02)) {
      this.street.settle(null);
      this.street.say(WORDS.out);
    }
    this.fall(dt);
  }

  offer(h: Here): Offer | null {
    const f = h.plan.fountain;
    if (!f || !h.fx.fountainUp || h.fx.sunk > 0) return null;
    if (this.inIt) return { ...WORDS.kick, away: 0, go: () => this.kick(h) };
    const off = away(h.me, f);
    if (this.street.stay || off > BASIN + NEAR || off < BASIN - 0.4) return null;
    return { ...WORDS.jump, away: off - BASIN, go: () => this.jump(h) };
  }

  private jump(h: Here): void {
    const f = h.plan.fountain;
    if (!f) return;
    // Where they come from, or the next place round where nobody sits.
    let a = Math.atan2(h.me.z - f.z, h.me.x - f.x);
    const at = () => ({ x: f.x + Math.cos(a) * SEAT, z: f.z + Math.sin(a) * SEAT });
    for (let k = 0; k < 6 && h.friends.some((m) => away(m, at()) < 0.7); k++) a += Math.PI / 3;
    const out = { x: f.x + Math.cos(a) * (BASIN + 0.7), z: f.z + Math.sin(a) * (BASIN + 0.7) };
    this.inIt = true;
    this.street.settle({
      ...at(),
      // (They sit on its floor with their back to the rim and their feet to the fish, and it is up to their middle.)
      ...{ y: f.y + 0.14 - BODY.hip, heading: a + Math.PI, sits: true, out },
      up: () => {
        this.inIt = false;
        highSound(this.street.sound(), 'kick');
      },
    });
    this.splash({ ...at(), y: f.y + POOL.water }, DROPS.jump, 1);
    highSound(this.street.sound(), 'splash');
    this.street.say(this.turns.next(WORDS.in));
    did(this.street, HAND.splash);
  }

  private kick(h: Here): void {
    const f = h.plan.fountain;
    if (this.wet > 0 || !f) return;
    this.wet = 0.35;
    // At the nearest friend, or up in the air.
    const to = h.friends
      .filter((m) => away(m, h.me) < REACH)
      .sort((a, b) => away(a, h.me) - away(b, h.me))[0];
    this.splash({ x: h.me.x, y: f.y + POOL.water, z: h.me.z }, DROPS.kick, 0.8, to);
    highSound(this.street.sound(), 'kick');
    did(this.street, HAND.kick);
  }

  heard(who: Mate, part: number, h: Here): void {
    const f = h.plan.fountain;
    if (!f || (part !== HAND.splash && part !== HAND.kick)) return;
    const gain = loud(away(who, h.me));
    const from = { x: who.x, y: f.y + POOL.water, z: who.z };
    const near = away(who, h.me) < REACH;
    if (part === HAND.splash) this.splash(from, DROPS.jump, 1);
    else this.splash(from, DROPS.kick, 0.8, near ? h.me : undefined);
    highSound(this.street.sound(), part === HAND.splash ? 'splash' : 'kick', { gain });
    if (part === HAND.kick && near && this.wet <= 0) {
      this.wet = 1.2;
      this.street.say(WORDS.got(nameOf(this.street, who.id)));
    }
  }

  /** Up and out all round, or (`to`) at somebody. */
  private splash(
    from: { x: number; y: number; z: number },
    n: number,
    how: number,
    to?: { x: number; z: number },
  ) {
    const way = to ? Math.atan2(to.z - from.z, to.x - from.x) : 0;
    const far = to ? away(from, to) : 0;
    for (let i = 0; i < n; i++) {
      if (this.drops.length >= DROPS.most) this.drops.shift();
      const a = to ? way + (Math.random() - 0.5) * 0.7 : Math.random() * Math.PI * 2;
      const up = (2.6 + Math.random() * 2.4) * how;
      // (As far as they are away, by the time it comes down again.)
      const out = to ? (far / (up / 4.9)) * (0.7 + Math.random() * 0.5) : (0.6 + Math.random() * 1.6) * how;
      this.drops.push({
        p: new Vector3(from.x, from.y + 0.1, from.z),
        v: new Vector3(Math.cos(a) * out, up, Math.sin(a) * out),
        size: 0.035 + Math.random() * 0.05,
        floor: from.y - POOL.water,
      });
    }
  }

  private fall(dt: number): void {
    const { drops, mesh } = this;
    if (!drops.length && !mesh.count) return;
    const t = Math.min(dt, 0.05);
    for (let k = drops.length - 1; k >= 0; k--) {
      const d = drops[k]!;
      d.v.y -= 9.8 * t;
      d.p.addScaledVector(d.v, t);
      if (d.p.y < d.floor) drops.splice(k, 1);
    }
    drops.forEach((d, i) => {
      const tall = 1 + Math.min(1, Math.abs(d.v.y) * 0.16);
      mesh.setMatrixAt(i, this.m.compose(d.p, this.q, this.s.set(d.size, d.size * tall, d.size)));
    });
    mesh.count = drops.length;
    mesh.instanceMatrix.needsUpdate = true;
  }

  anew(): void {
    if (this.inIt) this.street.settle(null);
    this.drops.length = 0;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    (this.mesh.material as MeshLambertMaterial).dispose();
    this.mesh.dispose();
  }
}
