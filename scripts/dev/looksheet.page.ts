/** The page of `looksheet.mjs`: people out of the wardrobe side by side, drawn as the street draws them. */
import {
  AmbientLight,
  Color,
  DirectionalLight,
  HemisphereLight,
  NeutralToneMapping,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three';
import { limbs, type Limbs, type Stance } from '../../src/street/limbs';
import { PLAIN, type Look } from '../../src/look/look';
import { Person } from '../../src/look/person';

export interface Cell {
  look: Partial<Look>;
  mine?: string;
  /** Degrees they are turned from facing the camera. */
  turn?: number;
  only?: 'all' | 'head';
  name?: string;
  stance?: Partial<Stance>;
}

const S = 230;

function sheet(cells: Cell[], cols: number, o: { size?: number; night?: boolean } = {}): string {
  const size = o.size ?? S;
  const r = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1);
  r.setSize(size, size * 1.25);
  r.toneMapping = NeutralToneMapping;
  const scene = new Scene();
  scene.background = new Color(o.night ? '#27304d' : '#cfe4ee');
  const sun = new DirectionalLight('#fff3dc', o.night ? 0.3 : 2.4);
  sun.position.set(3, 5, 2.5);
  scene.add(
    sun,
    new HemisphereLight('#dcecff', '#a8a08c', o.night ? 0.6 : 1.6),
    new AmbientLight('#ffffff', 0.2),
  );
  const cam = new PerspectiveCamera(24, 0.8, 0.1, 50);
  const out = document.createElement('canvas');
  const rows = Math.ceil(cells.length / cols);
  out.width = cols * size;
  out.height = rows * size * 1.25;
  const ctx = out.getContext('2d')!;
  const l = {} as Limbs;
  cells.forEach((c, i) => {
    const p = new Person({ ...PLAIN, ...c.look }, c.mine ?? '#2e86de', c.only);
    const head = c.only === 'head';
    const st: Stance = { gone: 0, speed: 0, wave: -1, time: 1, ...c.stance };
    limbs(st, l);
    p.lean(l.lean);
    p.joint('legL', l.legR);
    p.joint('legR', l.legL);
    p.joint('armL', l.armR, l.out);
    p.joint('armR', l.armL);
    for (let k = 1; k < 20; k++) p.moved({ speed: st.speed, air: !!st.air, time: k * 0.07 });
    p.group.rotation.y = ((c.turn ?? 25) * Math.PI) / 180;
    scene.add(p.group);
    const mid = head ? 1.62 : Math.max(0.95, p.top / 2);
    const far = head ? 3.1 : Math.max(5.1, p.top * 2.62);
    cam.position.set(far, mid + (head ? 0.1 : 0.35), 0);
    cam.lookAt(0, mid, 0);
    r.render(scene, cam);
    ctx.drawImage(r.domElement, (i % cols) * size, Math.floor(i / cols) * size * 1.25);
    ctx.fillStyle = o.night ? '#fff' : '#22303c';
    ctx.font = '13px sans-serif';
    ctx.fillText(
      `${c.name ?? ''} ${p.triangles}`,
      (i % cols) * size + 6,
      Math.floor(i / cols) * size * 1.25 + 15,
    );
    p.dispose();
  });
  r.dispose();
  r.forceContextLoss();
  return out.toDataURL('image/jpeg', 0.9);
}
Object.assign(window, { sheet });
