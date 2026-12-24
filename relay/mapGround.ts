/**
 * The ground of a map shared with a code, unpacked: the same for the relay, which keeps nothing else, and for
 * the pages, which trust the relay no more than anybody. A few bytes can be made to unpack into gigabytes, and
 * bytes can be put after the end of a packed thing where nothing reads them (words to pass on, say): neither
 * is taken.
 */
import { Inflate, inflateSync } from 'fflate';
import { GROUND_BYTES, MAP_WIRE, readHead, sumOf, type MapHead } from './mapWire';

/** Taken in this much at a time: at deflate's utmost, 1,032 to 1, no more than 2 MB is unpacked too many. */
const STEP = 2_048;

/** A packed map's head and its ground, or null unless it is a map's to the byte and nothing besides. */
export function openPacked(bytes: Uint8Array): { head: MapHead; ground: Uint8Array } | null {
  const head = readHead(bytes);
  if (!head) return null;
  const body = bytes.subarray(MAP_WIRE.head);
  const ground = new Uint8Array(GROUND_BYTES);
  let n = 0;
  try {
    const inflate = new Inflate((part) => {
      if (n + part.length > GROUND_BYTES) throw new Error('too long');
      ground.set(part, n);
      n += part.length;
    });
    for (let i = 0; i < body.length; i += STEP)
      inflate.push(body.subarray(i, i + STEP), i + STEP >= body.length);
  } catch {
    return null;
  }
  if (n !== GROUND_BYTES || sumOf(ground) !== head.sum) return null;
  // Nothing after its end: without its last byte it no longer unpacks. (All of it is known to be small by now.)
  try {
    inflateSync(body.subarray(0, -1), { out: new Uint8Array(GROUND_BYTES) });
    return null;
  } catch {
    return { head, ground };
  }
}
