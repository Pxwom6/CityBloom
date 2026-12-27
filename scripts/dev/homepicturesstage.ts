/** The page `homepictures.mjs` takes the tray's pictures on. */
import { RoomView } from '../../src/inside/view';
import { TRAY } from '../../src/home/trayPlaces';
import { drawTray, traySum } from '../lib/homePictures';

const [w, h] = [TRAY.w * 6, TRAY.h * 6];
const canvas = document.querySelector('canvas')!;
Object.assign(canvas.style, { width: `${w}px`, height: `${h}px` });
const view = new RoomView(canvas, { pixelRatio: 1, shadows: true, shadowSize: 2048 });
view.resize(w, h, { x: 0, y: 0, w, h });
view.setWhen({ hour: 15, season: 'summer', weather: 'clear' });
Object.assign(window, {
  taken: { sheet: drawTray(view).toDataURL('image/webp', 0.86), sum: traySum() },
});
