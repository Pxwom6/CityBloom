/**
 * Vite plugin for the parts of the game that come later (`src/client/later.ts`): writes into the built game
 * which files each part in `src/late/` is made of (its own, those only it brings along, and their styles), so
 * that the page can fetch them as often as it takes before it imports them. A part's files are named by their
 * content and the game's own names each of them already, so its own name still changes whenever theirs do.
 */
import { basename, dirname, resolve } from 'node:path';
import type { Plugin } from 'vite';

/** The text in `later.ts` that the list takes the place of, as a string's insides. */
const PLACE = '__LATE_FILES__';
/** The same in `src/inside/rooms.ts`, for the rooms: a file each, too many for a list the menu has to fetch. */
const ROOMS_PLACE = '__ROOM_FILES__';
/** A room's own file (furniture several of them share has a name that begins with `_`), and what it is called. */
const ROOM = /[\\/]recipes[\\/]inside[\\/][^\\/]+[\\/]([^_\\/][^\\/]*)\.ts$/;
export const roomName = (id: string | null | undefined): string | null => ROOM.exec(id ?? '')?.[1] ?? null;

interface Chunk {
  type: 'chunk';
  fileName: string;
  code: string;
  isEntry: boolean;
  facadeModuleId: string | null;
  imports: string[];
  viteMetadata?: { importedCss?: Set<string> };
}

/** Which part of `src/late/` this is, if it is one. */
const partOf = ({ facadeModuleId: id }: Chunk): string | null =>
  id && basename(dirname(id)) === 'late' ? basename(id).replace(/\.tsx?$/, '') : null;

/**
 * The files of a part: its chunk, whatever it imports that the page hasn't got yet, and their styles. `after`: a part
 * that is there already.
 */
export function filesOfPart(chunks: ReadonlyMap<string, Chunk>, start: Chunk, after?: Chunk): string[] {
  const has = new Set<string>();
  const add = (into: Set<string>, c: Chunk) => {
    if (into.has(c.fileName)) return;
    into.add(c.fileName);
    for (const css of c.viteMetadata?.importedCss ?? []) into.add(css);
    for (const i of c.imports) {
      const next = chunks.get(i);
      if (next) add(into, next);
    }
  };
  for (const c of chunks.values()) if (c.isEntry && c.fileName.includes('main')) add(has, c);
  if (after) add(has, after);
  const all = new Set<string>();
  add(all, start);
  return [...all].filter((f) => !has.has(f)).sort();
}

/**
 * For the workers alone: the one that makes a city's buildings has the kit of `latePieces.ts`, some of whose shelves
 * come later, where everybody else has all of `pieces.ts`.
 */
export function fewerPieces(): Plugin {
  return {
    name: 'citybloom-fewer-pieces',
    enforce: 'pre',
    async resolveId(source, importer, options) {
      if (!/(^|\/)pieces$/.test(source) || !importer) return null;
      const to = await this.resolve(source, importer, { ...options, skipSelf: true });
      return to && /[\\/]models[\\/]kit[\\/]pieces\.ts$/.test(to.id)
        ? { ...to, id: to.id.replace(/pieces\.ts$/, 'latePieces.ts') }
        : null;
    },
  };
}

/** What is known of a module while the built files are made up (Rolldown's `ChunkingContext`). */
interface Modules {
  getModuleInfo(id: string): { importedIds: readonly string[] } | null;
}
const closures = new WeakMap<Modules, { game: Set<string>; owner: Set<string> }>();

/**
 * Which file a module goes in where that isn't left to the bundler, which cuts a file for every handful of parts that
 * share something.
 *
 * - `game`: what the page needs before it is a page, but for what the owner's page has too (three.js among it: files of
 *   their own that stay as they are from one version of the game to the next, so a returning player has them).
 * - `furniture`: what every room is furnished from, beside the rooms' own part, so that a room needs nothing of that.
 */
export function fileOf(id: string, modules: Modules): string | null {
  if (/[\\/](shelves[\\/]inside\w+|inside[\\/](furniture|maker|shapes|shell|figure|plan))\.ts$/.test(id))
    return 'furniture';
  if (!/\.[mc]?[jt]sx?$/.test(id) || /[\\/]src[\\/](owner[\\/])?main\.tsx?$/.test(id)) return null;
  let of = closures.get(modules);
  if (!of) {
    const all = (from: string) => {
      const has = new Set<string>([resolve(import.meta.dirname, '..', from)]);
      for (const m of has) for (const next of modules.getModuleInfo(m)?.importedIds ?? []) has.add(next);
      return has;
    };
    closures.set(modules, (of = { game: all('src/main.ts'), owner: all('src/owner/main.tsx') }));
  }
  return of.game.has(id) && !of.owner.has(id) ? 'game' : null;
}

export function late(): Plugin {
  return {
    name: 'citybloom-late',
    apply: 'build',
    enforce: 'post',
    generateBundle(_opts, bundle) {
      const chunks = new Map<string, Chunk>();
      for (const [name, c] of Object.entries(bundle)) if (c.type === 'chunk') chunks.set(name, c as never);
      const parts: Record<string, string[]> = {};
      for (const c of chunks.values()) {
        const part = partOf(c);
        if (part) parts[part] = filesOfPart(chunks, c);
      }
      const own = new Map([...chunks.values()].map((c) => [c.fileName, partOf(c)]));
      // One part never brings another: whoever wanted the small one would be fetching the big one.
      for (const [name, files] of Object.entries(parts))
        for (const f of files)
          if ((own.get(f) ?? name) !== name)
            this.error(`The part "${name}" brings in all of "${own.get(f)}": share what they share, no more`);
      const inside = [...chunks.values()].find((c) => partOf(c) === 'inside');
      const rooms: Record<string, string[]> = {};
      for (const c of chunks.values()) {
        const name = roomName(c.facadeModuleId);
        // (Without the folder and the ending, which are the same for all of them.)
        if (name) rooms[name] = filesOfPart(chunks, c, inside).map((f) => f.replace(/^assets\/|\.js$/g, ''));
      }
      const write = (place: string, list: Record<string, string[]>) => {
        let written = 0;
        for (const c of chunks.values())
          for (const quote of ['"', "'", '`'])
            if (c.code.includes(`${quote}${place}${quote}`)) {
              c.code = c.code.replaceAll(`${quote}${place}${quote}`, `'${JSON.stringify(list)}'`);
              written++;
            }
        if (Object.keys(list).length && !written) this.error(`${place} isn't in the built game`);
      };
      write(PLACE, parts);
      write(ROOMS_PLACE, rooms);
    },
  };
}
