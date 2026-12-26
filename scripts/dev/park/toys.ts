import {
  AmbientLight,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Matrix4,
  NeutralToneMapping,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three';
import * as bed from '../../../src/models/park/bed';
import { Toy, ToyPaint } from '../../../src/seat/rides/machine';

/** Dev (theme park): toys side by side without the game, for `toyshot.mjs`. */
const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.toneMapping = NeutralToneMapping;
document.body.append(renderer.domElement);

const shapes: Record<string, () => ReturnType<typeof bed.bedShape>> = {
  bed: bed.bedShape,
  leg: bed.legShape,
  foot: bed.oddFoot,
  box: bed.boxShape,
  ghost: bed.ghostShape,
  spring: bed.springShape,
  bobble: () => bed.bobbleShape('poppy'),
  hat: () => bed.ghostWears('hat'),
  moustache: () => bed.ghostWears('moustache'),
  kiss: () => bed.ghostWears('kiss'),
  party: () => bed.ghostWears('party'),
};

export interface Shown {
  what: string[];
  far: number;
  /** Round (radians from +x) and up. */
  round: number;
  up: number;
  look?: number;
}
Object.assign(window, {
  show(list: Shown[], cols: number, w: number, h: number) {
    renderer.setSize(cols * w, Math.ceil(list.length / cols) * h);
    renderer.setScissorTest(true);
    list.forEach((o, i) => {
      const scene = new Scene();
      scene.background = new Color('#6f5a86');
      scene.add(new HemisphereLight('#ffffff', '#776688', 1.6), new AmbientLight('#ffffff', 0.3));
      const sun = new DirectionalLight('#fff4dd', 2);
      sun.position.set(3, 5, 4);
      scene.add(sun);
      const paint = new ToyPaint();
      const g = new Group();
      for (const name of o.what) {
        const toy = new Toy(shapes[name]!(), paint, true);
        toy.at(new Matrix4());
        g.add(toy.group);
      }
      scene.add(g);
      const cam = new PerspectiveCamera(35, w / h, 0.05, 100);
      cam.position.set(
        Math.cos(o.round) * Math.cos(o.up) * o.far,
        (o.look ?? 0) + Math.sin(o.up) * o.far,
        Math.sin(o.round) * Math.cos(o.up) * o.far,
      );
      cam.lookAt(0, o.look ?? 0, 0);
      const [x, y] = [(i % cols) * w, (Math.ceil(list.length / cols) - 1 - Math.floor(i / cols)) * h];
      renderer.setViewport(x, y, w, h);
      renderer.setScissor(x, y, w, h);
      renderer.render(scene, cam);
    });
  },
});
