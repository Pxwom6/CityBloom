// Dev: every animal of the zoo on one page, with no city round it (scripts/dev/zoosheet.mjs photographs it).
// ?only=lion,panda   ?far=1 (the plainer ones)   ?t=2.5 (the moment)   ?cell=400
import {
  AmbientLight,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshLambertMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { ANIMALS, ANIMAL, type AnimalId } from '../../../src/data/zoo';
import { Herd, type Beast } from '../../../src/render/zooHerd';

const q = new URLSearchParams(location.search);
const only = q.get('only')?.split(',') as AnimalId[] | undefined;
const kinds = only ?? [...ANIMALS];
const cell = Number(q.get('cell') ?? 400);
const cols = Number(q.get('cols') ?? Math.min(4, kinds.length));
const rows = Math.ceil(kinds.length / cols);
const time = Number(q.get('t') ?? 2.5);
const far = q.get('far') === '1';

const gl = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
gl.setPixelRatio(2);
gl.setSize(cell * cols, cell * rows);
gl.shadowMap.enabled = true;
gl.shadowMap.type = PCFShadowMap;
gl.setScissorTest(true);
document.body.append(gl.domElement);

const beast = (o: Partial<Beast>): Beast => ({
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  pitch: 0,
  roll: 0,
  size: 1,
  step: 0,
  stride: 0,
  own: 0.3,
  extra: 0,
  head: 0,
  lie: 0,
  special: 0,
  shut: 0,
  ...o,
});
/** Each kind doing a thing or two: walking, drinking, asleep. */
const SHOW: Record<AnimalId, Partial<Beast>[]> = {
  elephant: [
    { x: -1.6, z: -0.6, step: 0.9, stride: 0.35, special: 0.85 },
    { x: 2.3, z: 1.4, size: 0.5, yaw: 0.2, own: 0.7, special: -0.1, step: 2, stride: 0.4 },
  ],
  giraffe: [
    { x: -1.4, z: -0.2, step: 1.1, stride: 0.3 },
    { x: 2, z: 0.4, size: 0.55, yaw: 0.3, own: 0.6, head: -0.1 },
  ],
  penguin: [
    { x: -0.2, z: 0 },
    { x: -1.5, z: 0.5, yaw: -0.2, own: 0.6, special: 0.5, roll: 0.12 },
    { x: 1, z: -0.4, size: 0.6, own: 0.1, yaw: 0.3 },
  ],
  lion: [
    { x: -1.6, z: -1.1, extra: 1, step: 0.8, stride: 0.35 },
    { x: 0.4, z: 1.8, yaw: 0.1, own: 0.7, lie: 1, shut: 1, head: 0.25 },
    { x: 2.7, z: -1.2, size: 0.45, own: 0.1, yaw: 0.3 },
  ],
  monkey: [
    { x: -0.9, z: -0.1, special: 0.95 },
    { x: 0.9, z: 0.1, yaw: 0.2, own: 0.7, size: 0.75 },
  ],
  flamingo: [
    { x: -0.1, z: -0.9, special: 1 },
    { x: -1.4, z: 0.9, yaw: 0.1, own: 0.7, head: 1.7 },
    { x: 1.5, z: 0, yaw: 0.2, own: 0.2, step: 1, stride: 0.4 },
  ],
  turtle: [
    { x: -0.9, z: -0.5, step: 1, stride: 0.4 },
    { x: 1.1, z: 0.8, yaw: 0.3, own: 0.7, size: 0.55 },
  ],
  panda: [
    { x: -1.3, y: 0.1, z: -0.6, pitch: 0.95, head: 0.95, extra: 1 },
    { x: 1.7, z: 0.6, yaw: 0.2, own: 0.7, size: 0.55, step: 1, stride: 0.35 },
  ],
  kangaroo: [
    { x: -0.7, z: -0.3, extra: 1 },
    { x: 1.5, y: 0.7, z: 0.4, yaw: 0.2, own: 0.7, size: 0.7, pitch: -0.3, stride: 0.5, step: 1.4 },
  ],
  echidna: [
    { x: -0.7, z: -0.3, step: 1, stride: 0.4 },
    { x: 1, z: 0.7, yaw: 0.3, own: 0.7, size: 0.5 },
  ],
  koala: [
    { x: -0.7, z: -0.1 },
    { x: 0.8, z: 0.2, yaw: 0.3, own: 0.7, size: 0.6, shut: 1, head: 0.25 },
  ],
  capybara: [
    { x: -1.1, z: -0.8, extra: 1, shut: 0.55 },
    { x: 0.8, z: 1.1, yaw: 0.2, own: 0.7, lie: 1, shut: 1, size: 0.8 },
  ],
};
/** How tall a view each needs (m). */
const TALL: Record<AnimalId, number> = {
  elephant: 6,
  giraffe: 7.4,
  penguin: 3.6,
  lion: 6.2,
  monkey: 3.1,
  flamingo: 4,
  turtle: 3,
  panda: 4.4,
  kangaroo: 4.2,
  echidna: 2.8,
  koala: 2.9,
  capybara: 4,
};
const GROUND: Partial<Record<AnimalId, string>> = {
  penguin: '#dff0f7',
  kangaroo: '#d98a55',
  flamingo: '#a6dfe4',
  turtle: '#f0dca4',
  lion: '#e6d08a',
  giraffe: '#d8d27c',
};

kinds.forEach((id, i) => {
  const scene = new Scene();
  scene.background = new Color('#bfe3f2');
  const ground = new Mesh(
    new PlaneGeometry(80, 80),
    new MeshLambertMaterial({ color: GROUND[id] ?? '#a8d173' }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  const sun = new DirectionalLight('#fff2d8', 2.6);
  sun.position.set(6, 14, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
  sun.shadow.normalBias = 0.03;
  const herd = new Herd();
  herd.begin();
  for (const o of SHOW[id]) herd.add(id, far, beast(o));
  herd.end(time);
  scene.add(
    ground,
    sun,
    new HemisphereLight('#dff1ff', '#9fb87a', 1.4),
    new AmbientLight('#ffffff', 0.35),
    herd.group,
  );
  herd.group.rotation.y = -0.42;
  const tall = TALL[id];
  const cam = new PerspectiveCamera(26, 1, 0.1, 200);
  const d = tall * 3.1;
  cam.position.set(d * 0.3, tall * 0.4 + d * 0.3, d * 0.95);
  cam.lookAt(new Vector3(0, tall * 0.33, 0));
  const x = (i % cols) * cell;
  const y = (rows - 1 - Math.floor(i / cols)) * cell;
  gl.setViewport(x, y, cell, cell);
  gl.setScissor(x, y, cell, cell);
  gl.render(scene, cam);
  const tag = document.createElement('b');
  tag.textContent = ANIMAL.get(id)!.name;
  tag.style.left = `${x + cell / 2}px`;
  tag.style.top = `${Math.floor(i / cols) * cell + cell - 44}px`;
  document.body.append(tag);
  const { triangles } = herd.cost;
  console.log(`${id}: ${Math.round(triangles / SHOW[id].length)} triangles`);
});
document.title = 'ready';
