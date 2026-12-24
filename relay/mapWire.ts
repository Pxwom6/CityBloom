/**
 * A map shared with a code (docs/plans/map-codes.md): the code itself, and the head of a packed map. Read
 * alike by the relay, which sees that a map is one (`relay/mapGround.ts`), and by the pages, which check all of
 * it too (`src/client/mapPack.ts`). Nothing in it is text a player wrote: the map's name stays with its maker, and
 * the seed its scenery comes from travels sealed (`sealSeed`).
 *
 * The head, 60 bytes, little-endian: `CBM` and the version; the land and the climate as numbers; two spare
 * bytes, 0; where the highway and the railway come in (metres, -1 for no railway); the sealed seed (32
 * bytes); a checksum of the ground. The ground follows, deflated.
 */
import { CODE_ALPHABET, secureIndex } from './protocol';

export const MAP_WIRE = {
  version: 1,
  head: 60,
  /** The biggest map taken, packed: 1.4 times the most any map measured came to. */
  bytes: 98_304,
  /** The same as base64. */
  chars: 131_072,
  /** The smallest a real map can be (a flat meadow is about 200). */
  least: 90,
  /** The side of a map, metres. */
  side: 2048,
} as const;

/** A map's ground always unpacks to this many bytes: 257 x 257 heights of two, and three layers of 128 x 128. */
export const GROUND_BYTES = 181_250;

/** Lands and climates by number: only ever added to at the end, or a code already out opens as another land. */
export const WIRE_LANDS = ['river', 'coast', 'lakes', 'highlands', 'islands', 'desert'] as const;
export const WIRE_CLIMATES = ['temperate', 'maritime', 'continental', 'alpine', 'arid', 'tropical'] as const;

export interface MapHead {
  land: (typeof WIRE_LANDS)[number];
  climate: (typeof WIRE_CLIMATES)[number];
  highwayZ: number;
  railZ: number | null;
  /** The sealed seed's 32 bytes in hex. */
  seal: string;
  /** The ground's checksum. */
  sum: number;
}

const MARK = [0x43, 0x42, 0x4d, MAP_WIRE.version];

export function writeHead(h: MapHead): Uint8Array {
  const out = new Uint8Array(MAP_WIRE.head);
  const v = new DataView(out.buffer);
  out.set(MARK);
  out[4] = WIRE_LANDS.indexOf(h.land);
  out[5] = WIRE_CLIMATES.indexOf(h.climate);
  v.setFloat64(8, h.highwayZ, true);
  v.setFloat64(16, h.railZ ?? -1, true);
  for (let i = 0; i < 32; i++) out[24 + i] = parseInt(h.seal.slice(i * 2, i * 2 + 2), 16);
  v.setUint32(56, h.sum, true);
  return out;
}

/** A packed map's head, or null if this isn't one of ours (or is too small or too big to be). */
export function readHead(b: Uint8Array): MapHead | null {
  if (b.length < MAP_WIRE.least || b.length > MAP_WIRE.bytes) return null;
  if (MARK.some((m, i) => b[i] !== m) || b[6] !== 0 || b[7] !== 0) return null;
  const land = WIRE_LANDS[b[4]!];
  const climate = WIRE_CLIMATES[b[5]!];
  if (!land || !climate) return null;
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const highwayZ = v.getFloat64(8, true);
  const rail = v.getFloat64(16, true);
  const onMap = (z: number) => z >= 0 && z <= MAP_WIRE.side;
  if (!onMap(highwayZ) || !(rail === -1 || onMap(rail))) return null;
  let seal = '';
  for (let i = 24; i < 56; i++) seal += b[i]!.toString(16).padStart(2, '0');
  return { land, climate, highwayZ, railZ: rail === -1 ? null : rail, seal, sum: v.getUint32(56, true) };
}

/** The ground's checksum: FNV-1a over its bytes. */
export function sumOf(bytes: Uint8Array): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i++) h = Math.imul(h ^ bytes[i]!, 0x01000193);
  return h >>> 0;
}

export function toBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** Base64 to bytes, or null if it isn't (tidy base64 only: one map has one spelling). */
export function fromBase64(text: string): Uint8Array | null {
  if (text.length > MAP_WIRE.chars || text.length % 4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(text)) return null;
  try {
    const bin = atob(text);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

// ---- The code ------------------------------------------------------------------------------------

/** Eight characters of the rooms' alphabet (31, none of them alike): 8.5 x 10^11 codes. */
export const MAP_CODE_LENGTH = 8;

export function makeMapCode(): string {
  let s = '';
  for (let i = 0; i < MAP_CODE_LENGTH; i++) s += CODE_ALPHABET[secureIndex(CODE_ALPHABET.length)];
  return s;
}

/** As it is shown and sent: `K7QM-2RXP`. */
export const formatMapCode = (code: string): string => `${code.slice(0, 4)}-${code.slice(4)}`;

const ONE = `[${CODE_ALPHABET}]`;
/** The code as the relay's paths carry it. */
export const MAP_CODE = new RegExp(`^${ONE}{${MAP_CODE_LENGTH}}$`);
/** A code inside a message or a link: two fours with a dash, and nothing of the kind touching them. */
const IN_TEXT = new RegExp(`(?:^|[^A-Z0-9-])(${ONE}{4})-(${ONE}{4})(?![A-Z0-9-])`);

/** The game's own link, whatever else is in the message. */
const IN_LINK = new RegExp(`[?&]MAPCODE=(${ONE}{4})-?(${ONE}{4})(?![A-Z0-9-])`);
/** As much of what was pasted as is read: a message is a few lines, not a book. */
const MOST = 2_000;

const bare = (input: string): string => input.toUpperCase().replace(/[^A-Z0-9]/g, '');

/**
 * A map's code as a mate typed or pasted it: any case, with spaces, dashes or dots anywhere, or inside the
 * whole message or link it came in. One code is read of it: the link's, or else the first. Null if there isn't
 * one.
 */
export function parseMapCode(input: string): string | null {
  const text = input.slice(0, MOST).toUpperCase();
  const s = bare(text);
  if (MAP_CODE.test(s)) return s;
  const m = IN_LINK.exec(text) ?? IN_TEXT.exec(text);
  return m ? m[1]! + m[2]! : null;
}

/** What is wrong with a code as typed, in the player's words, or null. */
export function mapCodeProblem(input: string): string | null {
  if (parseMapCode(input)) return null;
  const s = bare(input.slice(0, MOST));
  if (!s) return 'Type the code your friend sent you.';
  if (s.length === MAP_CODE_LENGTH && /[01ILO]/.test(s))
    return 'A code never has 0, O, 1, I or L in it. Have another look at it.';
  if (s.length < MAP_CODE_LENGTH)
    return `That’s too short. A map’s code has eight letters and numbers, like ${formatMapCode('K7QM2RXP')}.`;
  return `That’s too long. A map’s code has eight letters and numbers, like ${formatMapCode('K7QM2RXP')}.`;
}
