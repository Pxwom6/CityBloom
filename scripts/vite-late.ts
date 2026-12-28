/**
 * Vite plugin for the parts of the game that come later (`src/client/later.ts`): writes into the built game
 * which files each part in `src/late/` is made of (its own, those only it brings along, and their styles), so
 * that the page can fetch them as often as it takes before it imports them. The list is written in once every file has
 * its name, the one it is in too: so that that one's changes whenever theirs may, what the game was built from is put
 * in it beforehand (`builtFrom`).
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import type { Plugin } from 'vite';

/** The text in `later.ts` that the list takes the place of, as a string's insides. */
const PLACE = '__LATE_FILES__';
/** The same in `src/inside/rooms.ts`, for the rooms: a file each, too many for a list the menu has to fetch. */
const ROOMS_PLACE = '__ROOM_FILES__';
/** Either of them as a string of its own in a file. */
const PLACES = new RegExp(`(["'\`])(${PLACE}|${ROOMS_PLACE})\\1`, 'g');

/**
 * What a build is made from, in a few letters: `said` (its number and the like), and every file in `paths`, folders with
 * all there is in them. (Of a big file only its size: a building's model brings its own name with it.)
 *
 * The file with the list in it once kept its name from one version to the next while what it lists got new ones, and a
 * browser that had it from before took it for the new one, asked for files that were gone, and never opened a city again.
 */
export function builtFrom(root: string, paths: readonly string[], said: string): string {
  const sum = createHash('sha256').update(said);
  const add = (at: string) => {
    const is = statSync(join(root, at), { throwIfNoEntry: false });
    if (is?.isDirectory()) for (const f of readdirSync(join(root, at)).sort()) add(`${at}/${f}`);
    else if (is) sum.update(`${at} ${is.size} `).update(is.size < 1e6 ? readFileSync(join(root, at)) : '');
  };
  paths.forEach(add);
  return sum.digest('hex').slice(0, 12);
}

/** A file's code with the places in it marked by that, or null where it has none. */
export const marked = (code: string, from: string): string | null =>
  code.search(PLACES) < 0 ? null : code.replace(PLACES, `$1$2 ${from}$1`);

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
  modules?: Record<string, { renderedLength: number }>;
}

/** Which part of `src/late/` this is, if it is one. */
const partOf = ({ facadeModuleId: id }: Chunk): string | null =>
  id && basename(dirname(id)) === 'late' ? basename(id).replace(/\.tsx?$/, '') : null;

/** A chunk's file, and all it can't run without: what it imports, and the styles. */
function withImports(
  chunks: ReadonlyMap<string, Chunk>,
  start: Chunk,
  into = new Set<string>(),
): Set<string> {
  if (into.has(start.fileName)) return into;
  into.add(start.fileName);
  for (const css of start.viteMetadata?.importedCss ?? []) into.add(css);
  for (const i of start.imports) {
    const next = chunks.get(i);
    if (next) withImports(chunks, next, into);
  }
  return into;
}

/**
 * The files of a part: its chunk, whatever it imports that the page hasn't got yet, and their styles. `after`: a part
 * that is there already.
 */
export function filesOfPart(chunks: ReadonlyMap<string, Chunk>, start: Chunk, after?: Chunk): string[] {
  const has = new Set<string>();
  for (const c of chunks.values()) if (c.isEntry && c.fileName.includes('main')) withImports(chunks, c, has);
  if (after) withImports(chunks, after, has);
  return [...withImports(chunks, start)].filter((f) => !has.has(f)).sort();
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

/**
 * And for a worker with files that come later (that one is the only one): what it is made of is a file of its own beside
 * its first, which only starts it. The bundler puts what the late files share with the first one *in* the first one, and
 * an iPhone doesn't know a worker's own file when something it runs asks for it: it runs it a second time, and the new
 * one, which has been given nothing, takes the page's messages from then on. Every shelf of the kit that came cost Safari
 * its worker, eight of them behind a new player's first city.
 */
export function besideWorker(id: string, modules: Modules): string | null {
  const first = resolve(import.meta.dirname, '../src/client/designWorker.ts');
  return id !== first && modules.getModuleInfo(first) && !LATE_SHELF.test(id) ? 'kit' : null;
}
/** The shelves that come later (`latePieces.ts`): files of their own. */
const LATE_SHELF = /[\\/]kit[\\/]shelves[\\/](transport|war|zoo|dig[A-Za-z]*|home)\.ts$/;

/** A worker's files that ask for the one it was started with. */
export function asksForFirst(chunks: Iterable<Pick<Chunk, 'fileName' | 'isEntry' | 'imports'>>): string[] {
  const all = [...chunks];
  const first = new Set(all.filter((c) => c.isEntry).map((c) => c.fileName));
  return all.filter((c) => c.imports.some((i) => first.has(i))).map((c) => c.fileName);
}

/** For the workers: a build stops where one of their late files asks for the file the worker was started with. */
export function workersOnce(): Plugin {
  return {
    name: 'citybloom-workers-once',
    apply: 'build',
    enforce: 'post',
    generateBundle(_opts, bundle) {
      const chunks = Object.values(bundle).flatMap((c) =>
        c.type === 'chunk' ? [c as unknown as Chunk] : [],
      );
      const again = asksForFirst(chunks);
      if (again.length)
        this.error(
          `${again.join(', ')}: asks for the worker's own file, which Safari then runs twice (besideWorker)`,
        );
    },
  };
}

/**
 * The city's rules and figures, but for the few files that act when they are loaded (who drives a plough, a fire engine,
 * a garbage truck; the list of a town's buildings put together; the paper's stories): one the page wants nothing of is
 * left out of it whole. The bundler can't tell by itself that a list made at the top of a file (`DEPTS.map(…)`) is
 * nothing to anybody else, and keeps the file for it. tests/firstDownload.test.ts looks that there are no more of them.
 */
export const QUIET =
  /[\\/]src[\\/](sim[\\/](?!(serialize|worker|systems[\\/](ploughs|incidents|garbage))\.ts$)|data[\\/](?!(civic|paperStories)\.ts$))/;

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
 * - `parkPrices`, `dressNames`: what a park's things are and cost, and what a town can be dressed up as: said by parts
 *   that have nothing else to do with either, so not to be taken for the parts of those names (`EXTRAS` in vite-pwa.ts).
 * - `parkSums`: how a theme park's rides and tracks are reckoned, for the parts that show, build and ride them. The
 *   city's rules reach it and the page reaches those, so it would be in `game`, where nothing calls it (`NOT_FIRST`).
 */
export function fileOf(id: string, modules: Modules): string | null {
  if (/[\\/]sim[\\/](park[\\/](plan|ring|track|crowd|repair)|systems[\\/]themePark)\.ts$/.test(id))
    return 'parkSums';
  if (/[\\/]data[\\/]park\.ts$/.test(id)) return 'parkPrices';
  if (/[\\/]data[\\/]dress\.ts$/.test(id)) return 'dressNames';
  if (/[\\/]sim[\\/](commandCheck|save)\.ts$/.test(id)) return null;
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

/**
 * What the page must never have before it is a page, whatever imports it: the sums of the theme park's rides, the check
 * of what a friend's page orders (whoever hosts the room does that), and the parts that come later. Their code, that is:
 * a file that is only named by one the page needs is nothing in the built game.
 */
const NOT_FIRST =
  /[\\/]src[\\/](sim[\\/](sim|commandCheck|save|runReplay|park[\\/](plan|ring|track|crowd|repair|parkUndo))\.ts|data[\\/]park\.ts|(street|inside|seat|builder|models[\\/](kit[\\/]shelves|recipes|park))[\\/])/;

/** All of the kit's pieces, 240 KB: a part wanted a small sum from beside them, and fetched the lot, three times now. */
const KIT = /[\\/]models[\\/]kit[\\/](pieces|shelves[\\/](?!inside)\w+)\.ts$/;

/** What the page's files have of that. */
export function tooEarly(chunks: ReadonlyMap<string, Chunk>): string[] {
  const page = [...chunks.values()].find((c) => c.isEntry && c.fileName.includes('main'));
  return [...(page ? withImports(chunks, page) : [])].flatMap((f) =>
    Object.entries(chunks.get(f)?.modules ?? {})
      .filter(([id, m]) => m.renderedLength && NOT_FIRST.test(id))
      .map(([id]) => id),
  );
}

export function late(): Plugin {
  let from = '';
  return {
    name: 'citybloom-late',
    apply: 'build',
    enforce: 'post',
    configResolved({ root, base, mode, define, env }) {
      const made = ['src', 'assets', 'scripts', 'vite.config.ts', 'package-lock.json'];
      from = builtFrom(root, made, JSON.stringify([base, mode, define, env]));
    },
    transform(code) {
      const with_ = marked(code, from);
      return with_ === null ? null : { code: with_, map: null };
    },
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
      const early = tooEarly(chunks);
      if (early.length)
        this.error(`${early.join(', ')}: in the first download, where nothing needs it (see src/late)`);
      // The kit's pieces are for the builder alone: whoever builds with them. (The workers have files of their own.)
      for (const [name, files] of Object.entries(parts))
        for (const f of name === 'builder' ? [] : files)
          for (const [id, m] of Object.entries(chunks.get(f)?.modules ?? {}))
            if (m.renderedLength && KIT.test(id))
              this.error(`The part "${name}" brings in the kit (${id}, in ${f}): what does it want of it?`);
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
            if (c.code.includes(`${quote}${place} ${from}${quote}`)) {
              c.code = c.code.replaceAll(`${quote}${place} ${from}${quote}`, `'${JSON.stringify(list)}'`);
              written++;
            }
        if (Object.keys(list).length && !written) this.error(`${place} isn't in the built game`);
      };
      write(PLACE, parts);
      write(ROOMS_PLACE, rooms);
    },
  };
}
