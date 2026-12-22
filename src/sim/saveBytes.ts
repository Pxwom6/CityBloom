import { gunzipSync, gzipSync, strFromU8, strToU8 } from 'fflate';
import type { PackedSave, SaveFile } from './save';

/**
 * A save as the bytes it is kept in (`.citybloom` files, the browser's slots, rooms' snapshots):
 * gzipped JSON. The page makes and reads them, and the worker makes the city's own (`packSave`).
 */
export function encodeSave(save: SaveFile): Uint8Array {
  return gzipSync(strToU8(JSON.stringify(save)), { level: 6 });
}

export function decodeSave(bytes: Uint8Array): SaveFile {
  const text = bytes[0] === 0x1f && bytes[1] === 0x8b ? strFromU8(gunzipSync(bytes)) : strFromU8(bytes);
  return JSON.parse(text) as SaveFile;
}

/** A save finished where the city is, for the page to put away: its bytes, and what the lists show of it. */
export function packSave(save: SaveFile): PackedSave {
  const { run: _run, models: _models, ...meta } = save.meta;
  return { meta, data: encodeSave(save) };
}
