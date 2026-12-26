import { WebGLRenderer } from 'three';
import { GraphicsTaken } from '../client/bootProblem';

/** So long is waited before each try (ms). */
export const TRIES = [0, 150, 500, 1500, 3000, 5000] as const;

const make = (canvas: HTMLCanvasElement) =>
  new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });

/**
 * three.js on the page's canvas. A browser short of memory may take the graphics away while three is still asking the
 * chip what it can do: it is answered with nothing, throws, and the city never opened (WebKit on a busy machine,
 * December 2026). A canvas they were taken from is no use for it any more, so a new one goes in its place, and it is
 * asked again. A browser that has no 3D at all is asked twice, and says so.
 */
export async function takeChip(
  canvas: HTMLCanvasElement,
  tries: readonly number[] = TRIES,
  maker = make,
): Promise<WebGLRenderer> {
  let none = 0;
  let why: unknown;
  for (const wait of tries) {
    if (wait) {
      await new Promise((done) => setTimeout(done, wait));
      const fresh = canvas.cloneNode() as HTMLCanvasElement;
      canvas.replaceWith(fresh);
      canvas = fresh;
    }
    try {
      const made = maker(canvas);
      if (!made.getContext().isContextLost()) return made;
      made.dispose();
    } catch (e) {
      why = e;
      const gl = canvas.getContext('webgl2');
      // (Something else is wrong with it; or there is none to be had.)
      if (gl ? !gl.isContextLost() : ++none > 1) throw e;
    }
  }
  throw new GraphicsTaken(why);
}
