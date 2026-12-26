import type { GameRenderer } from '../render/renderer';

/** The picture's own size, and the card it is stuck on (px). */
const PIC = { w: 960, h: 640 };
const CARD = { edge: 26, foot: 108 };

/** Two in one: where the paper is torn, from the top to the foot (parts of its width), and how wide the tear is (px). */
export const TORN = { top: 0.57, foot: 0.43, wide: 12 };

/**
 * One picture of the city from wherever the camera is put meanwhile, at its own shape, without a mark of the map's:
 * drawn before the frame the player sees, so it never shows on the way. `both`: two halves, side by side with a white
 * tear between them; it is told before each of them which one is next.
 */
export function takePicture(r: GameRenderer, both: ((nth: 0 | 1) => void) | null = null): HTMLCanvasElement {
  const { w, h } = PIC;
  const pic = document.createElement('canvas');
  [pic.width, pic.height] = [w, h];
  const ctx = pic.getContext('2d');
  const { camera, canvas } = r;
  const { aspect } = camera;
  const half = both ? TORN.top * w : w;
  camera.aspect = half / h;
  try {
    for (const nth of both ? ([0, 1] as const) : ([0] as const)) {
      both?.(nth);
      r.frame(0);
      if (!ctx) continue;
      ctx.save();
      const [x, a, b] = nth ? [w - half, w, w] : [0, 0, 0];
      ctx.beginPath();
      ctx.moveTo(both ? TORN.top * w : w, 0);
      ctx.lineTo(both ? TORN.foot * w : w, h);
      ctx.lineTo(a, h);
      ctx.lineTo(b, 0);
      if (both) ctx.clip();
      ctx.drawImage(canvas, 0, 0, canvas.width, canvas.height, x, 0, half, h);
      ctx.restore();
    }
    if (both && ctx) {
      ctx.strokeStyle = '#fffdf8';
      ctx.lineWidth = TORN.wide;
      ctx.beginPath();
      ctx.moveTo(TORN.top * w, -9);
      ctx.lineTo(TORN.foot * w, h + 9);
      ctx.stroke();
    }
  } finally {
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }
  return pic;
}

export interface PrintWords {
  name: string;
  line: string;
}

/** The picture on its card, with the coaster's name under it, as they sell them at the way out. */
export function printed(pic: HTMLCanvasElement, words: PrintWords, colour: string): HTMLCanvasElement {
  const { edge, foot } = CARD;
  const card = document.createElement('canvas');
  [card.width, card.height] = [pic.width + edge * 2, pic.height + edge + foot];
  const c = card.getContext('2d');
  if (!c) return pic;
  c.fillStyle = '#fffdf8';
  c.fillRect(0, 0, card.width, card.height);
  c.drawImage(pic, edge, edge);
  // A strip of tickets under the picture, in the player's own colour.
  c.fillStyle = colour;
  c.fillRect(edge, edge + pic.height - 8, pic.width, 8);
  const family =
    getComputedStyle(document.documentElement).getPropertyValue('--font-display') || 'sans-serif';
  const y = edge + pic.height + foot / 2 - 4;
  c.textBaseline = 'middle';
  c.fillStyle = '#24303c';
  let size = 46;
  const font = (px: number, bold: number) => `${bold} ${px}px ${family}`;
  c.font = font(30, 600);
  const right = c.measureText(words.line).width;
  for (; size > 24; size -= 2) {
    c.font = font(size, 800);
    if (c.measureText(words.name).width < pic.width - right - 40) break;
  }
  c.fillText(words.name, edge + 4, y);
  c.font = font(30, 600);
  c.fillStyle = '#596572';
  c.textAlign = 'right';
  c.fillText(words.line, card.width - edge - 4, y + 2);
  return card;
}

/** The card as a file: a photo is a tenth of the size as a JPEG. */
export const asFile = (card: HTMLCanvasElement): Promise<Blob | null> =>
  new Promise((done) => card.toBlob(done, 'image/jpeg', 0.92));
