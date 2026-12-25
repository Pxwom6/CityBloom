import {
  AmbientLight,
  CircleGeometry,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three';
import type { Look } from '../../look/look';
import { Person } from '../../look/person';
import { limbs, WAVE, type Limbs } from '../../street/limbs';

/** What a card's picture shows of them. */
export type Shot = 'head' | 'top' | 'legs' | 'shoes' | 'back' | 'suit';

/** A picture for a card: whose, and where it goes when it is drawn. */
export interface Order {
  key: string;
  look: Look;
  mine: string;
  shot: Shot;
  into: HTMLCanvasElement;
}

const RAD = Math.PI / 180;
/** Seconds a whole turn takes, and how long they stay as they were turned to before it goes on. */
const ROUND = 11;
const HOLD = 2.6;
/** The narrow angle everything is seen at. */
const FOV = 20;
const KEPT = 110;

/**
 * The figure in the middle of the wardrobe, turning round, and the little pictures on its cards: one small picture of
 * its own (WebGL), the cards' drawn in a corner of it a few at a time and copied out before the figure is drawn over it.
 */
export class Dressing {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FOV, 1, 0.1, 40);
  private readonly shade: Mesh;
  private person: Person | null = null;
  private readonly pose = {} as Limbs;
  /** The way they face (radians; 0: at whoever looks), and the way they are being turned to. */
  private yaw = 0.42;
  private to: number | null = null;
  private held = 0;
  private hop = -1;
  private wave = -1;
  private time = 0;
  private last = 0;
  private raf = 0;
  private size = { w: 1, h: 1 };
  private orders: Order[] = [];
  private readonly done = new Map<string, HTMLCanvasElement>();
  /** Pictures drawn so far (tests wait for them). */
  pictures = 0;

  constructor(
    readonly canvas: HTMLCanvasElement,
    private readonly calm: boolean,
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.toneMapping = NeutralToneMapping;
    const sun = new DirectionalLight('#fff6e6', 2.25);
    sun.position.set(3, 5, 2.6);
    this.scene.add(sun, new HemisphereLight('#f4f7ff', '#ddd0ba', 2.15), new AmbientLight('#ffffff', 0.35));
    // (A soft patch under their feet: nothing here throws a shadow.)
    this.shade = new Mesh(
      new CircleGeometry(0.44, 32).rotateX(-Math.PI / 2),
      new MeshBasicMaterial({ color: '#5a4a36', transparent: true, opacity: 0.16, depthWrite: false }),
    );
    this.scene.add(this.shade);
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }

  wear(look: Look, mine: string): void {
    const was = this.person;
    if (was && was.look === look && was.mine === mine) return;
    this.person = new Person(look, mine);
    was?.dispose();
    if (was && !this.calm) this.hop = 0;
  }
  hello(): void {
    if (!this.calm) this.wave = 0;
  }

  /** Turned by a finger (radians). */
  turn(by: number): void {
    this.yaw += by;
    this.to = null;
    this.held = HOLD;
  }
  /** Turned to be seen from the side that matters (degrees). */
  face(deg: number): void {
    const to = deg * RAD;
    // (The short way round.)
    const off = Math.atan2(Math.sin(to - this.yaw), Math.cos(to - this.yaw));
    if (this.calm) this.yaw = to;
    else this.to = this.yaw + off;
    this.held = HOLD;
  }

  resize(w: number, h: number): void {
    if (w < 8 || h < 8) return;
    this.size = { w, h };
    this.renderer.setSize(w, h, false);
  }

  /** The cards on show: those whose picture is there already get it at once. */
  order(list: Order[]): void {
    this.orders = list.filter((o) => {
      const had = this.done.get(o.key);
      if (had) copy(had, o.into);
      return !had;
    });
  }
  get waiting(): number {
    return this.orders.length;
  }

  private frame(now: number): void {
    this.raf = requestAnimationFrame((t) => this.frame(t));
    if (document.hidden) return;
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60;
    this.last = now;
    // (A few milliseconds of them, so the figure goes on turning.)
    const until = performance.now() + 7;
    let any = false;
    while (this.orders.length && (!any || performance.now() < until)) {
      this.picture(this.orders.shift()!);
      any = true;
    }
    this.show(dt);
  }

  private show(dt: number): void {
    const { person: p, camera, renderer, size } = this;
    if (!p) return;
    this.time += dt;
    if (this.to !== null) {
      this.yaw += (this.to - this.yaw) * (1 - Math.exp(-dt / 0.14));
      if (Math.abs(this.to - this.yaw) < 0.01) this.to = null;
    } else if ((this.held -= dt) < 0 && !this.calm) this.yaw += (dt * Math.PI * 2) / ROUND;
    if (this.hop >= 0 && (this.hop += dt / 0.34) > 1) this.hop = -1;
    if (this.wave >= 0 && (this.wave += dt) > WAVE) this.wave = -1;
    const up = this.hop < 0 ? 0 : Math.sin(this.hop * Math.PI) * 0.13;
    const time = this.calm ? 0 : this.time;
    const l = limbs({ gone: 0, speed: 0, wave: this.wave, time }, this.pose);
    p.lean(l.lean);
    p.joint('legL', l.legR + up * 1.6);
    p.joint('legR', l.legL - up * 1.2);
    p.joint('armL', l.armR, l.out + up * 2.4);
    p.joint('armR', l.armL, -up * 2.4);
    p.moved({ speed: 0, air: false, time });
    p.group.position.y = l.bob + up;
    p.group.rotation.y = this.yaw;
    // The whole of them, and a little of a tall hat's room, whatever they have on.
    const high = Math.max(2.12, p.top + 0.16);
    const aspect = size.w / size.h;
    camera.aspect = aspect;
    const tall = Math.max(high, 1.5 / aspect);
    const far = tall / 2 / Math.tan((FOV / 2) * RAD);
    const mid = tall / 2 - 0.06;
    camera.position.set(far, mid + 0.42, 0);
    camera.lookAt(0, mid, 0);
    camera.updateProjectionMatrix();
    this.shade.visible = true;
    this.scene.add(p.group);
    renderer.setViewport(0, 0, size.w, size.h);
    renderer.setScissorTest(false);
    renderer.render(this.scene, camera);
    p.group.removeFromParent();
  }

  /** A card's picture: drawn in a corner of the figure's own, and copied out of it. */
  private picture(o: Order): void {
    const { camera, renderer, canvas } = this;
    const px = renderer.getPixelRatio();
    const [w, h] = [o.into.width / px, o.into.height / px];
    if (!w || !h || w > this.size.w || h > this.size.h) return;
    const p = new Person(o.look, o.mine, o.shot === 'head' ? 'head' : 'all');
    const { turn, from, to, up } = framed(o.shot, p);
    const l = limbs({ gone: 0, speed: 0, wave: -1, time: 0 }, this.pose);
    p.joint('armL', l.armR);
    p.moved({ speed: 0, air: false, time: 0 });
    p.group.rotation.y = turn * RAD;
    camera.aspect = w / h;
    const far = (to - from) / 2 / Math.tan((FOV / 2) * RAD);
    const mid = (from + to) / 2;
    camera.position.set(far, mid + up * far, 0);
    camera.lookAt(0, mid, 0);
    camera.updateProjectionMatrix();
    this.shade.visible = o.shot !== 'head';
    this.scene.add(p.group);
    renderer.setViewport(0, 0, w, h);
    renderer.setScissor(0, 0, w, h);
    renderer.setScissorTest(true);
    renderer.render(this.scene, camera);
    p.dispose();
    const kept = document.createElement('canvas');
    kept.width = o.into.width;
    kept.height = o.into.height;
    // (Its corner at the foot of the picture on the left.)
    kept
      .getContext('2d')!
      .drawImage(
        canvas,
        0,
        canvas.height - kept.height,
        kept.width,
        kept.height,
        0,
        0,
        kept.width,
        kept.height,
      );
    if (this.done.size >= KEPT) this.done.delete(this.done.keys().next().value!);
    this.done.set(o.key, kept);
    copy(kept, o.into);
    this.pictures++;
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.person?.dispose();
    this.done.clear();
    this.shade.geometry.dispose();
    (this.shade.material as MeshBasicMaterial).dispose();
    this.renderer.dispose();
    // (A phone has only so many of these to give.)
    this.renderer.forceContextLoss();
  }
}

function copy(from: HTMLCanvasElement, to: HTMLCanvasElement): void {
  const c = to.getContext('2d');
  if (!c) return;
  c.clearRect(0, 0, to.width, to.height);
  c.drawImage(from, 0, 0, to.width, to.height);
}

/** From which height to which (m) and from which side (degrees) a thing is seen best. */
function framed(shot: Shot, p: Person): { turn: number; from: number; to: number; up: number } {
  switch (shot) {
    case 'head':
      return { turn: 26, from: 1.2, to: Math.max(1.84, p.crown + 0.05), up: 0.05 };
    case 'top':
      return { turn: 20, from: 0.55, to: 1.44, up: 0.06 };
    case 'legs':
      return { turn: 24, from: -0.03, to: 0.98, up: 0.1 };
    case 'shoes':
      return { turn: 42, from: -0.05, to: 0.42, up: 0.26 };
    case 'back':
      return { turn: 158, from: 0.45, to: Math.max(1.85, p.top + 0.06), up: 0.08 };
    case 'suit':
      return { turn: 24, from: -0.05, to: Math.max(1.95, p.crown + 0.08), up: 0.08 };
  }
}
