import {
  BackSide,
  DoubleSide,
  FrontSide,
  MeshDepthMaterial,
  Object3D,
  WebGLRenderTarget,
  type BufferGeometry,
  type Camera,
  type Material,
  type Scene,
  type Side,
  type Texture,
  type WebGLRenderer,
} from 'three';
import type { GameRenderer } from './renderer';

/**
 * Shaders made before they are needed. three.js makes one when something is first drawn with it and holds the page still
 * until the graphics chip has it: on the way down into the street, where everything throws shadows, that was forty of
 * them in a row, half a second and more. Here they are asked for ahead, a few a frame, and the chip makes them while the
 * city goes on being drawn.
 */

/** How long a frame may go on asking (ms), and how long the chip is waited for at the most. */
const SLICE = 8;
const LONGEST = 1_500;

export type Drawn = Object3D & {
  isMesh?: boolean;
  isPoints?: boolean;
  isLine?: boolean;
  isSprite?: boolean;
  isInstancedMesh?: boolean;
  instanceColor?: unknown;
  geometry?: BufferGeometry;
  material?: Material | Material[];
  customDepthMaterial?: Material;
};

/**
 * `o` as it would be with these of its own (three only reads it): a copy of what is written on it, never something that
 * inherits from it. A thing that is another's prototype has a shape of its own to the browser from then on, and the loops
 * that go through every thing in the scene, every frame, were a tenth slower for it all the while in the street.
 */
export const standIn = (o: Drawn, own: Partial<Drawn>): Drawn =>
  Object.assign(Object.create(Object.getPrototypeOf(o) as object) as Drawn, o, own);

/** `o` as it would be in another material. */
export const wearing = (o: Drawn, material: Material, depth?: Material): Drawn =>
  standIn(o, { material, customDepthMaterial: depth });

/** One of each kind of thing in here that has a shader of its own: a city is hundreds of blocks in a few materials. */
export function oneOfEach(list: Iterable<Drawn>): Drawn[] {
  const kinds = new Map<string, Drawn>();
  for (const o of list) {
    if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material) continue;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      const { color, tangent } = o.geometry?.attributes ?? {};
      const kind = [m.uuid, !!o.isInstancedMesh, !!o.instanceColor, color?.itemSize, !!tangent].join();
      if (!kinds.has(kind)) kinds.set(kind, o.material === m ? o : wearing(o, m, o.customDepthMaterial));
    }
  }
  return [...kinds.values()];
}

/** The side a shadow is thrown from, as three has it. */
const OTHER: Record<Side, Side> = { [FrontSide]: BackSide, [BackSide]: FrontSide, [DoubleSide]: DoubleSide };

/** Some things of a scene, for three to go through as if they were all there is. */
class Things extends Object3D {
  constructor(private readonly list: readonly Object3D[]) {
    super();
  }
  override traverse(fn: (o: Object3D) => void): void {
    this.list.forEach(fn);
  }
  /** (Asked for its lamps: those are the scene's.) */
  override traverseVisible(): void {}
}

/** three's programs, with what its types leave out. */
type Program = NonNullable<WebGLRenderer['info']['programs']>[number] & {
  type?: string;
  isReady?: () => boolean;
};

const frame = () =>
  new Promise<void>((done) => {
    // (A page out of sight draws no frames.)
    const timer = setTimeout(done, 100);
    requestAnimationFrame(() => {
      clearTimeout(timer);
      done();
    });
  });

export class Shaders {
  /** What everything but the buildings throws its shadow with. */
  private readonly shades = new Map<string, Material>();
  /** Shadows are drawn into something that isn't the picture: three only asks which. */
  private readonly aside = new WebGLRenderTarget(1, 1);
  private readonly kept = new WeakSet<object>();

  constructor(
    private readonly renderer: WebGLRenderer,
    private readonly scene: Scene,
    private readonly camera: Camera,
  ) {}

  /**
   * Have the shaders made that these are drawn with, into `target`, and those of the shadows they throw. `as` puts the
   * scene's lamps as they will be then, and gives back what puts them as they are: both in one turn, so no frame is ever
   * drawn like that.
   */
  async make(list: readonly Drawn[], target: WebGLRenderTarget | null, as: () => () => void): Promise<void> {
    const shades = oneOfEach(list.filter((o) => o.castShadow).flatMap((o) => this.shade(o)));
    const jobs = [...shades.map((o) => ({ o, shade: true })), ...list.map((o) => ({ o, shade: false }))];
    while (jobs.length) {
      const back = as();
      const was = this.renderer.getRenderTarget();
      const { fog } = this.scene;
      const end = performance.now() + SLICE;
      do {
        const { o, shade } = jobs.shift()!;
        this.renderer.setRenderTarget(shade ? this.aside : target);
        this.scene.fog = shade ? null : fog;
        this.renderer.compile(new Things([o]), this.camera, this.scene);
      } while (jobs.length && performance.now() < end);
      this.scene.fog = fog;
      this.renderer.setRenderTarget(was);
      back();
      await frame();
    }
    const until = performance.now() + LONGEST;
    while (performance.now() < until && this.programs().some((p) => p.isReady?.() === false)) await frame();
  }

  /** What stands in for `o` as the shadows are drawn. */
  private shade(o: Drawn): Drawn[] {
    return (Array.isArray(o.material) ? o.material : [o.material!]).map((m) => {
      const side = m.shadowSide ?? OTHER[m.side];
      const own = o.customDepthMaterial;
      if (own) {
        own.side = side;
        return wearing(o, own);
      }
      const map = (m as { map?: Texture | null }).map ?? null;
      const kind = `${side} ${map?.uuid}`;
      let shade = this.shades.get(kind);
      if (!shade) this.shades.set(kind, (shade = new MeshDepthMaterial({ side, map })));
      return wearing(o, shade);
    });
  }

  private programs(): Program[] {
    return (this.renderer.info.programs ?? []) as Program[];
  }

  /**
   * What is on the chip now stays, even when nothing is drawn with it any more: whoever has been down in the street goes
   * again, in the same clothes. (What a material wrote itself three takes for new every time, so that goes.)
   */
  keep(): void {
    for (const p of this.programs()) {
      if (this.kept.has(p) || /^(Raw)?ShaderMaterial$/.test(p.type ?? '')) continue;
      this.kept.add(p);
      p.usedTimes++;
    }
  }
}

const MADE = new WeakMap<GameRenderer, Shaders>();
/**
 * The one there is for a renderer, whoever asks: what it draws aside into is on the chip for good, so one for every ride
 * would leave two small things there each time.
 */
export function shadersOf(r: GameRenderer): Shaders {
  let s = MADE.get(r);
  if (!s) MADE.set(r, (s = new Shaders(r.renderer, r.scene, r.camera)));
  return s;
}
