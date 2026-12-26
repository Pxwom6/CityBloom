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
  Vector3,
  WebGLRenderer,
} from 'three';
import { USUAL } from '../../../src/models/kit/colours';
import { PARK_PIECES } from '../../../src/models/kit/parkPieces';
import { Maker } from '../../../src/models/kit/piece';
import { readSettings } from '../../../src/models/kit/recipe';
import * as bed from '../../../src/models/park/bed';
import { FAIR } from '../../../src/models/park/colours';
import { Crayon } from '../../../src/models/park/crayon';
import { henShape } from '../../../src/models/park/hen';
import * as helter from '../../../src/models/park/helter';
import * as climb from '../../../src/seat/rides/climb';
import { courseOf } from '../../../src/seat/rides/race';
import { guest } from '../../../src/seat/guests';
import { seated } from '../../../src/seat/sit';
import { Bed } from '../../../src/seat/rides/bed';
import { inside, speedAt, wayAt } from '../../../src/seat/rides/bedway';
import { haze, House } from '../../../src/seat/rides/house';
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
  tower: () => cityPiece('park_slide'),
  mat: () => helter.matShape(0),
  mat2: () => helter.matShape(2),
  cat: helter.catShape,
  hen: henShape,
  crown: helter.crownShape,
  cushion: () => helter.cushionShape('poppy'),
  stairs: () => helter.stairsShape(climb.theChute, climb.high, climb.STAIRS),
  course: () => helter.courseShape(courseOf(0).patches, climb.theChute),
};
/** Something of the city's own park, in the park's colours. */
function cityPiece(id: string) {
  const p = PARK_PIECES.get(id)!;
  const m = new Maker(true);
  p.build(readSettings(p, {}), m);
  const c = new Crayon();
  for (const { role, tris } of m.parts) c.part(FAIR[role] ?? USUAL[role]!, (t) => tris.forEach((v) => t.push(v)), role === 'light'); // prettier-ignore
  return c.done();
}

export interface Shown {
  what: string[];
  far: number;
  /** Round (radians from +x) and up. */
  round: number;
  up: number;
  look?: number;
  fov?: number;
  /** From here to there, whatever `far` and `round` say. */
  from?: [number, number, number];
  to?: [number, number, number];
}
/** From a seat of the haunted house's bed, so many seconds into the round; or from anywhere, looking at something. */
export interface Within {
  t: number;
  /** (4 to 7: the second bed, by itself.) */
  seat?: number;
  /** Turned so far to the right, and up (radians). */
  turn?: number;
  nod?: number;
  from?: [number, number, number];
  to?: [number, number, number];
  fov?: number;
  /** The picture whoever lives there takes of itself. */
  selfie?: boolean;
  boo?: [place: number, ago: number, kind: 'hat' | 'moustache' | 'kiss' | 'party'];
}
Object.assign(window, {
  inside(list: Within[], cols: number, w: number, h: number) {
    renderer.setSize(cols * w, Math.ceil(list.length / cols) * h);
    renderer.setScissorTest(true);
    renderer.toneMappingExposure = 1;
    const scene = new Scene();
    scene.fog = haze();
    scene.background = scene.fog.color;
    const house = new House();
    const g = new Group();
    const b = new Bed(g, new ToyPaint(1), new ToyPaint(1));
    scene.add(house.group, g);
    const people = [0, 1, 2, 3].map((k) => {
      const o = guest(5, k, false);
      return seated(o.look, o.shirt);
    });
    g.add(...people.map((p) => p.group));
    const [at, look, m] = [new Vector3(), new Vector3(), new Matrix4()];
    list.forEach((o, i) => {
      const { t } = o;
      const seat = (o.seat ?? 0) % 4;
      const s = wayAt(t) - ((o.seat ?? 0) > 3 ? 3.7 : 0);
      const boo = o.boo ? { place: o.boo[0], ago: o.boo[1], kind: o.boo[2] } : null;
      b.place({ ...{ at: inside(s), s, v: speedAt(t), time: t, ducks: 0, sleeps: 0, boo, wound: 1, stirs: 1 }, taken: [true, true, true, true], pulls: [0, 0, 0, 0], calm: false }); // prettier-ignore
      b.sits(seat, m);
      house.bedLamp.position.set(0, 1.95, 0).applyMatrix4(b.body);
      const cam = new PerspectiveCamera(o.fov ?? 64, w / h, 0.05, 60);
      at.set(-0.06, 0.66, 0).applyMatrix4(m);
      house.frame(t, s, t, 1, at, false, o.selfie);
      const lens = new Vector3(...(o.from ?? [0, 0, 0]));
      people.forEach((p, k) => {
        b.sits(k, m);
        const to = lens.clone().applyMatrix4(m.clone().invert());
        const round = o.selfie ? Math.max(-1.25, Math.min(1.25, Math.atan2(to.z, to.x))) : 0;
        const up = o.selfie ? Math.min(0.5, Math.atan2(to.y - 0.66, Math.hypot(to.x, to.z))) : 0;
        for (const leg of ['legL', 'legR'] as const) p.joint(leg, 1.42);
        for (const [arm, q] of [['armL', 1], ['armR', -1]] as const) p.joint(arm, o.selfie ? 2.8 : 0.92, q * (o.selfie ? 0.36 : 0.05)); // prettier-ignore
        p.joint('head', up, 0, -round);
        p.lean(-0.12);
        p.moved({ speed: 1, air: false, sit: true, time: 1 });
        p.group.matrix.copy(m).multiply(new Matrix4().makeTranslation(0, -0.74, 0));
        p.group.matrixWorldNeedsUpdate = true;
        p.group.visible = !!o.from || k !== seat;
      });
      b.sits(seat, m);
      if (o.from) cam.position.set(...o.from);
      else cam.position.copy(at);
      if (o.to) cam.lookAt(...o.to);
      else {
        const n = o.nod ?? -0.12;
        look.set(Math.cos(n) * Math.cos(o.turn ?? 0), Math.sin(n), Math.cos(n) * Math.sin(o.turn ?? 0));
        cam.lookAt(look.transformDirection(m).add(at));
      }
      const [x, y] = [(i % cols) * w, (Math.ceil(list.length / cols) - 1 - Math.floor(i / cols)) * h];
      renderer.setViewport(x, y, w, h);
      renderer.setScissor(x, y, w, h);
      renderer.render(scene, cam);
      if (!i)
        console.log(
          `inside: ${renderer.info.render.calls} calls, ${renderer.info.render.triangles} triangles`,
        );
    });
  },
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
      const cam = new PerspectiveCamera(o.fov ?? 35, w / h, 0.05, 100);
      cam.position.set(
        Math.cos(o.round) * Math.cos(o.up) * o.far,
        (o.look ?? 0) + Math.sin(o.up) * o.far,
        Math.sin(o.round) * Math.cos(o.up) * o.far,
      );
      cam.lookAt(0, o.look ?? 0, 0);
      if (o.from) cam.position.set(...o.from);
      if (o.to) cam.lookAt(...o.to);
      const [x, y] = [(i % cols) * w, (Math.ceil(list.length / cols) - 1 - Math.floor(i / cols)) * h];
      renderer.setViewport(x, y, w, h);
      renderer.setScissor(x, y, w, h);
      renderer.render(scene, cam);
    });
  },
});
