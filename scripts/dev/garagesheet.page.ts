/** The page `garagesheet.mjs` opens: the garage's vehicles on a bit of road, a cell for every view, day or night. */
import {
  Color,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { OwnCar, VIEWS } from '../../src/street/cars';
import { Figure } from '../../src/street/people';
import {
  GARAGE_KINDS,
  isGarageKind,
  partsFor,
  VEHICLES,
  wholeOf,
  type GarageKind,
} from '../../src/street/garage';
import { fleetMaterial, glowAt, noGlow, windowMaterial } from '../../src/street/garageLook';
import { carParts, type CarModel } from '../../src/street/toys';

type View = 'front' | 'side' | 'left' | 'back' | 'chase' | 'seat' | 'top';
interface Ask {
  kinds: CarModel[];
  views: View[];
  night?: boolean;
  /** `own`: in parts with the player at the wheel; `near`, `far`: in one piece, as the street's many. */
  as?: 'own' | 'near' | 'far';
  cell: [number, number];
  scale?: number;
  call?: boolean;
}

const canvas = document.getElementById('c') as HTMLCanvasElement;
const gl = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
gl.toneMapping = NeutralToneMapping;
gl.shadowMap.enabled = true;
gl.setScissorTest(true);

function stage(night: boolean) {
  const s = new Scene();
  const sky = new Color(night ? '#1d2748' : '#a9d3ee');
  s.background = sky;
  s.fog = new Fog(sky, 60, 220);
  s.add(
    new HemisphereLight(night ? '#6f8ae0' : '#d6ebff', night ? '#2c3560' : '#8c7d5c', night ? 0.84 : 1.1),
  );
  const sun = new DirectionalLight(night ? '#9fb4ff' : '#fff1d6', night ? 0.35 : 2.6);
  sun.position.set(14, 26, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 80 });
  s.add(sun);
  const slab = (w: number, d: number, x: number, z: number, y: number, c: string) => {
    const m = new Mesh(new PlaneGeometry(w, d).rotateX(-Math.PI / 2), new MeshLambertMaterial({ color: c }));
    m.position.set(x, y, z);
    m.receiveShadow = true;
    s.add(m);
  };
  slab(400, 400, 0, 0, -0.06, '#8fc062');
  slab(400, 9, 0, 0, 0, '#6a6e75');
  slab(400, 3, 0, 6, 0.02, '#cfc8ba');
  slab(400, 3, 0, -6, 0.02, '#cfc8ba');
  for (let k = -20; k < 20; k++) slab(2, 0.14, k * 5, -4.2 + 8.4 * 0, 0.01, '#e9e6de');
  return s;
}
const scenes = { day: stage(false), night: stage(true) };

function eye(view: View, kind: CarModel, half: number, tall: number, aspect: number): PerspectiveCamera {
  const c = new PerspectiveCamera(view === 'seat' ? 62 : 40, aspect, 0.05, 600);
  const far = Math.max(half * 1.62, tall * 1.45) * (1.6 / Math.min(1.75, aspect)) + 0.9;
  const mid = tall * 0.47;
  const at = (x: number, y: number, z: number) => {
    c.position.set(x, y, z);
    c.lookAt(0, mid, 0);
  };
  if (view === 'front') at(far * 1.02, tall * 0.85 + 0.6, far * 0.72);
  else if (view === 'side') at(0, tall * 0.62 + 0.4, far * 1.22);
  else if (view === 'left') at(0.01, tall * 0.62 + 0.4, -far * 1.22);
  else if (view === 'back') at(-far * 1.02, tall * 0.85 + 0.6, far * 0.72);
  else if (view === 'top') at(-0.2, far * 1.7, 0.01);
  else if (view === 'chase') {
    const v = isGarageKind(kind) ? VEHICLES[kind].view : (VIEWS[kind] ?? { back: 6.4, up: 1.75 });
    const pitch = -0.17;
    c.fov = 54;
    c.position.set(-Math.cos(pitch) * v.back, v.up - Math.sin(pitch) * v.back, 0);
    c.lookAt(c.position.x + Math.cos(pitch), c.position.y + Math.sin(pitch), 0);
  } else if (isGarageKind(kind)) {
    const { seat, facing } = partsFor(kind);
    const s = Math.cos(facing);
    c.position.set(seat[0] + 0.14 * s, seat[1] + 1.56, seat[2]);
    c.lookAt(c.position.x + 5 * s, c.position.y - 0.75, c.position.z);
  }
  c.updateProjectionMatrix();
  return c;
}

function made(
  kind: CarModel,
  as: NonNullable<Ask['as']>,
  night: boolean,
  call: boolean,
  hidden: boolean,
): Group {
  const g = new Group();
  if (as === 'own' || !isGarageKind(kind)) {
    const colour = isGarageKind(kind) ? VEHICLES[kind].colour : '#2f5d9e';
    const car = new OwnCar(kind, colour);
    const who = new Figure({ cap: '#d8433b', shirt: '#2f7fd0' });
    if (!hidden) car.seat(who);
    if (call) car.honk();
    car.body.wheel = 0.6;
    const lights = { night: night ? 1 : 0, add: () => undefined };
    car.light(lights as never, false);
    car.show(0.3, false);
    g.add(car.group);
    return g;
  }
  const glow = noGlow();
  glowAt(glow.value, night ? 1 : 0, false, call ? 0.1 : null, false);
  const w = wholeOf(kind, as);
  const solid = new InstancedMesh(w.solid, fleetMaterial(glow), 1);
  w.solid.setAttribute(
    'aRun',
    new InstancedBufferAttribute(new Float32Array([0.35, -0.4, call ? 1 : 0, 0]), 4),
  );
  solid.setMatrixAt(0, new Matrix4());
  solid.setColorAt(0, new Color(VEHICLES[kind].colour));
  solid.castShadow = true;
  g.add(solid);
  if (w.glass) {
    const pane = new InstancedMesh(w.glass, windowMaterial(glow), 1);
    pane.setMatrixAt(0, new Matrix4());
    pane.renderOrder = 4;
    g.add(pane);
  }
  return g;
}

function sizeOf(kind: CarModel): { half: number; tall: number } {
  if (isGarageKind(kind)) return partsFor(kind);
  const { body, half } = carParts(kind);
  body.computeBoundingBox();
  return { half, tall: body.boundingBox!.max.y };
}

function sheet(ask: Ask): { width: number; height: number } {
  const { kinds, views, night = false, as = 'own', cell, scale = 1, call = false } = ask;
  const [w, h] = cell;
  gl.setPixelRatio(scale);
  gl.setSize(views.length * w, kinds.length * h);
  const scene = night ? scenes.night : scenes.day;
  kinds.forEach((kind, row) =>
    views.forEach((view, col) => {
      const one = made(kind, as, night, call, view === 'seat');
      const size = sizeOf(kind);
      const water = isGarageKind(kind) && VEHICLES[kind].on === 'water';
      const sea = new Mesh(
        new PlaneGeometry(300, 300).rotateX(-Math.PI / 2),
        new MeshLambertMaterial({ color: '#3f9fc4' }),
      );
      if (water) {
        sea.position.y = 0.06;
        scene.add(sea);
      }
      scene.add(one);
      const y = (kinds.length - 1 - row) * h;
      gl.setViewport(col * w, y, w - 2, h - 2);
      gl.setScissor(col * w, y, w - 2, h - 2);
      const cam = eye(view, kind, size.half, size.tall, (w - 2) / (h - 2));
      if (water && view !== 'seat') cam.position.add(new Vector3(0, 0.6, 0));
      gl.render(scene, cam);
      scene.remove(one, sea);
    }),
  );
  return { width: views.length * w, height: kinds.length * h };
}

declare global {
  interface Window {
    garage: { sheet: typeof sheet; kinds: readonly GarageKind[] };
  }
}
window.garage = { sheet, kinds: GARAGE_KINDS };
