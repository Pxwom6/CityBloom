/**
 * A saved city's own picture for the main menu's Continue card (the menu refresh): the latest frame of its
 * timelapse (M45), kept on this device. The save says which timelapse is its own, near its very start, so
 * only its first bytes are unpacked, however big the city is.
 */
import { Gunzip, strFromU8 } from 'fflate';
import { tx } from './saves';
import type { FrameRecord, TimelapseStore } from './timelapseStore';

/** A save's timelapse key sits in its details, before the city itself. */
const KEY = /"timelapse":"(tl-[a-z0-9]+)"/;
/** Compressed bytes read at a time, and at most (a save may carry models of the player's own first). */
const STEP = 8192;
const MOST = 2_000_000;

/** The timelapse key in a save's details, from the packed save (null: none, or not a save). */
export function timelapseKeyOf(data: Uint8Array): string | null {
  let text = '';
  let over = false;
  const read = (part: Uint8Array) => {
    text += strFromU8(part, true);
    over ||= text.includes('"state":', text.length - part.length - 8);
  };
  try {
    if (data[0] !== 0x1f || data[1] !== 0x8b) read(data.subarray(0, MOST));
    else {
      const unpack = new Gunzip(read);
      for (let at = 0; at < Math.min(data.length, MOST) && !over; at += STEP)
        unpack.push(data.subarray(at, at + STEP), at + STEP >= data.length);
    }
  } catch {
    return null;
  }
  return KEY.exec(text)?.[1] ?? null;
}

/** The frame that shows a city best as it was saved: the latest up to then, close to rather than from afar. */
export function pictureOf(close: FrameRecord[], wide: FrameRecord[], tick: number): FrameRecord | null {
  const last = (f: FrameRecord[]) => f.filter((x) => x.tick <= tick).at(-1);
  return last(close) ?? last(wide) ?? null;
}

/** The picture of the city in a slot (null: this device kept none, or its browser won't say). */
export async function slotPicture(store: TimelapseStore, slot: string, tick: number): Promise<Blob | null> {
  try {
    const rec = await tx<{ data?: Uint8Array } | undefined>(
      'readonly',
      (s) => s.get(slot) as IDBRequest<{ data?: Uint8Array } | undefined>,
    );
    const key = rec?.data && timelapseKeyOf(rec.data);
    if (!key) return null;
    return pictureOf(await store.frames(key, 'orbit'), await store.frames(key, 'wide'), tick)?.blob ?? null;
  } catch {
    return null;
  }
}
