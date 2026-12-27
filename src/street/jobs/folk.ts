import { BufferGeometry, Color, Group, Mesh, MeshLambertMaterial, type Object3D } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FACE } from '../../data/people';
import { limbs, type Limbs, type Stance } from '../people';
import { BODY, painted, personParts, Toy } from '../toys';

/** Everybody the jobs bring along: whoever waves at the kerb, the shopkeeper, the crew, and the robber. */
export type Role = 'fare' | 'cook' | 'home' | 'crew' | 'robber';

/** How they hold themselves, over how anybody walks and stands. */
export type Mood = 'plain' | 'cheer' | 'sorry' | 'ride' | 'hail';

const INK = '#26282d';

function hat(role: Role, roll: () => number): Toy {
  const t = new Toy();
  if (role === 'cook')
    t.block([-0.2, 1.68, -0.19], [0.18, 1.8, 0.19], '#ffffff', 0.04)
      .ball(0.17, '#ffffff', [0.06, 1.88, 0.09])
      .ball(0.17, '#ffffff', [0.05, 1.88, -0.09])
      .ball(0.17, '#ffffff', [-0.1, 1.9, 0])
      .block([-0.155, 0.62, -0.17], [0.185, 1.14, 0.17], '#ffffff', 0.03);
  else if (role === 'crew')
    t.ball(0.265, '#ffd23c', [-0.01, 1.57, 0], (v) => {
      if (v.y < 0) v.y *= 0.12;
    })
      .block([-0.4, 1.545, -0.24], [0.34, 1.585, 0.24], '#ffd23c', 0.02)
      .block([0.18, 1.6, -0.07], [0.27, 1.74, 0.07], '#d8433b', 0.03)
      .block([-0.17, 0.86, -0.255], [0.17, 0.93, 0.255], '#ffd23c', 0.02);
  else if (role === 'robber') {
    // A woolly hat, a mask, and stripes.
    t.ball(0.262, '#3a4150', [-0.015, 1.56, 0], (v) => {
      if (v.y < 0) v.y *= 0.15;
    })
      .ball(0.06, '#59627a', [-0.03, 1.83, 0])
      .add(new Toy().ball(0.232, INK, [0, 0, 0]).build(), INK, [0.018, 1.525, 0], (v) => {
        v.y = Math.max(-0.055, Math.min(0.065, v.y));
      })
      .ball(0.052, '#ffffff', [0.222, 1.54, 0.082])
      .ball(0.052, '#ffffff', [0.222, 1.54, -0.082])
      .ball(0.026, INK, [0.262, 1.545, 0.07])
      .ball(0.026, INK, [0.262, 1.545, -0.094]);
    for (const y of [0.84, 1, 1.16])
      t.block([-0.162, y, -0.243], [0.162, y + 0.07, 0.243], INK, 0.03, [0.03, 0.03]);
  } else if (role === 'fare' && roll() < 0.6)
    // A little case beside them: they are going somewhere.
    t.block(
      [-0.2, 0.02, 0.36],
      [0.2, 0.42, 0.54],
      ['#8e5bb5', '#2f8f95', '#c94c4c'][Math.floor(roll() * 3)]!,
      0.05,
    ).block([-0.07, 0.42, 0.42], [0.07, 0.5, 0.48], INK, 0.02);
  return t;
}

const SHIRT: Partial<Record<Role, string>> = { cook: '#e07b39', crew: '#b8352c', robber: '#f4f4f0' };
const TROUSERS: Partial<Record<Role, string>> = { cook: '#4a4f58', crew: '#7d2620', robber: '#3a4150' };

const fresh = (): Limbs => ({ armL: 0, armR: 0, out: 0, outL: 0, legL: 0, legR: 0, bob: 0, lean: 0 });

/** One of them, in five pieces: a body and what swings from it. */
export class Someone {
  readonly group = new Group();
  private readonly body = new Group();
  private readonly made: BufferGeometry[] = [];
  private readonly parts: Record<'armL' | 'armR' | 'legL' | 'legR', Object3D>;
  private readonly pose = fresh();

  constructor(
    readonly role: Role,
    roll: () => number,
    material: MeshLambertMaterial,
  ) {
    const of = <T>(l: readonly T[]) => l[Math.floor(roll() * l.length)]!;
    const skin = of(FACE.skin);
    const p = personParts(TROUSERS[role] ?? of(['#3a4150', '#5a4632', '#2f5d73', '#6b4a63']), skin);
    const shirt = painted(p.shirt, new Color(SHIRT[role] ?? of(FACE.shirt)));
    const hair = painted(p.hair, new Color(role === 'robber' ? '#3a4150' : of(FACE.hair)));
    const extra = hat(role, roll).build();
    const whole = mergeGeometries([
      p.rest,
      shirt,
      hair,
      ...(extra.attributes.position!.count ? [extra] : []),
    ]);
    for (const g of [p.rest, p.shirt, p.hair, shirt, hair, extra]) g.dispose();
    this.made.push(whole, p.arm, p.leg);
    const mesh = (g: BufferGeometry, to: Group) => {
      const m = new Mesh(g, material);
      m.castShadow = true;
      to.add(m);
      return m;
    };
    mesh(whole, this.body);
    this.parts = {
      armL: mesh(p.arm, this.body),
      armR: mesh(p.arm, this.body),
      legL: mesh(p.leg, this.group),
      legR: mesh(p.leg, this.group),
    };
    this.parts.armL.position.set(0, BODY.shoulder, -BODY.arms);
    this.parts.armR.position.set(0, BODY.shoulder, BODY.arms);
    this.parts.legL.position.set(0, BODY.hip, -BODY.apart);
    this.parts.legR.position.set(0, BODY.hip, BODY.apart);
    this.group.add(this.body);
    this.group.name = `street-job-${role}`;
  }

  /** What they carry goes with their body. */
  carry(o: Object3D): void {
    this.body.add(o);
  }

  set(x: number, y: number, z: number, heading: number, s: Stance, mood: Mood = 'plain'): void {
    const l = limbs(s, this.pose);
    let up = l.bob;
    let bow = l.lean;
    if (mood === 'cheer') {
      l.armL = 2.7 + Math.sin(s.time * 16) * 0.2;
      l.armR = 2.7 - Math.sin(s.time * 16) * 0.2;
      l.out = 0.25;
      up += Math.abs(Math.sin(s.time * 8)) * 0.24;
    } else if (mood === 'sorry') {
      bow = 0.3 + Math.sin(s.time * 3) * 0.05;
      l.armL = l.armR = 0.35;
    } else if (mood === 'ride') {
      // Both hands on the bar, one foot pushing.
      l.armL = l.armR = 1.25;
      l.legL = 0.12;
      l.legR = Math.sin(s.gone * 1.5) * 0.8;
      bow = 0.2;
    } else if (mood === 'hail') {
      l.armR = 2.7;
      l.out = 0.25 + 0.45 * Math.sin(s.time * 9);
      up += Math.max(0, Math.sin(s.time * 4.5)) * 0.1;
    }
    this.group.position.set(x, y + up, z);
    this.group.rotation.y = -heading;
    this.body.rotation.z = -bow;
    this.parts.legL.rotation.z = l.legL;
    this.parts.legR.rotation.z = l.legR;
    this.parts.armL.rotation.set(mood === 'cheer' ? -l.out : 0, 0, l.armL);
    this.parts.armR.rotation.set(l.out, 0, l.armR);
  }

  dispose(): void {
    this.group.removeFromParent();
    for (const g of this.made) g.dispose();
  }
}

/** What they come with, in one piece each (forward is x). */
export function scooter(): BufferGeometry {
  return new Toy()
    .block([-0.55, 0.16, -0.12], [0.5, 0.23, 0.12], '#e2574c', 0.03)
    .wheel(0.15, 0.09, INK, [-0.62, 0.15, 0])
    .wheel(0.15, 0.09, INK, [0.66, 0.15, 0])
    .wheel(0.07, 0.1, '#ffd257', [-0.62, 0.15, 0])
    .wheel(0.07, 0.1, '#ffd257', [0.66, 0.15, 0])
    .rod(0.035, 1.05, '#cfd4d9', [0.6, 0.72, 0])
    .block([0.55, 1.18, -0.34], [0.63, 1.25, 0.34], INK, 0.03)
    .build();
}
export function sack(): BufferGeometry {
  return new Toy()
    .ball(0.36, '#c9a063', [-0.44, 1.05, 0], (v) => {
      v.y *= v.y > 0 ? 1.18 : 0.9;
      v.z *= 1.05;
    })
    .block([-0.52, 1.4, -0.09], [-0.36, 1.56, 0.09], '#b88d4f', 0.05)
    .block([-0.54, 1.42, -0.11], [-0.34, 1.46, 0.11], '#8e5b2f', 0.02)
    .wheel(0.17, 0.04, '#ffd257', [-0.52, 1.06, 0.36], 14)
    .wheel(0.17, 0.04, '#ffd257', [-0.52, 1.06, -0.36], 14)
    .build();
}
