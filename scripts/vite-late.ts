/**
 * Vite plugin for the parts of the game that come later (`src/client/later.ts`): writes into the built game
 * which files each part in `src/late/` is made of (its own, those only it brings along, and their styles), so
 * that the page can fetch them as often as it takes before it imports them. A part's files are named by their
 * content and the game's own names each of them already, so its own name still changes whenever theirs do.
 */
import { basename, dirname } from 'node:path';
import type { Plugin } from 'vite';

/** The text in `later.ts` that the list takes the place of, as a string's insides. */
const PLACE = '__LATE_FILES__';

interface Chunk {
  type: 'chunk';
  fileName: string;
  code: string;
  isEntry: boolean;
  facadeModuleId: string | null;
  imports: string[];
  viteMetadata?: { importedCss?: Set<string> };
}

/** The files of a part: its chunk, whatever it imports that the page hasn't got yet, and their styles. */
export function filesOfPart(chunks: ReadonlyMap<string, Chunk>, start: Chunk): string[] {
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
  const all = new Set<string>();
  add(all, start);
  return [...all].filter((f) => !has.has(f)).sort();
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
        const id = c.facadeModuleId;
        if (id && basename(dirname(id)) === 'late')
          parts[basename(id).replace(/\.tsx?$/, '')] = filesOfPart(chunks, c);
      }
      const list = JSON.stringify(parts);
      let written = 0;
      for (const c of chunks.values())
        for (const quote of ['"', "'", '`'])
          if (c.code.includes(`${quote}${PLACE}${quote}`)) {
            c.code = c.code.replaceAll(`${quote}${PLACE}${quote}`, `'${list}'`);
            written++;
          }
      if (Object.keys(parts).length && !written) this.error(`${PLACE} isn't in the built game`);
    },
  };
}
