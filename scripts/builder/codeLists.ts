import { TILES } from '../../src/builder/catalogue';
import { COLOURS, USUAL } from '../../src/models/kit/colours';
import { PIECES } from '../../src/models/kit/pieces';
import type { Setting } from '../../src/models/kit/recipe';
import { ROLES } from '../../src/models/roles';

/**
 * What a building's code is written by (src/builder/code.ts), as it was when each thing joined the lists: the fixture
 * the kit is held to. A piece's settings and their choices go by their order, and against their defaults.
 */
export interface CodeLists {
  colours: string[];
  /** Each role with what it is painted in a recipe that doesn't say. */
  roles: [role: string, usual: string][];
  pieces: [id: string, settings: [key: string, kind: string, def: Setting, of?: readonly string[]][]][];
}

export const LISTS_FILE = 'tests/fixtures/builder/code-lists.json';
export const LIST_MODULE = 'src/builder/codeList.ts';

export function settingsList(id: string): CodeLists['pieces'][number][1] {
  return Object.entries(PIECES.get(id)!.params).map(([key, p]) =>
    p.kind === 'pick' ? [key, p.kind, p.def, p.of] : [key, p.kind, p.def],
  );
}

/** What the kit has put before something a code counts by its place, or taken away: new ones go after the last. */
export function moved(had: CodeLists): string[] {
  const out: string[] = [];
  for (const [id, settings] of had.pieces) {
    if (!PIECES.has(id)) {
      out.push(`${id} is gone`);
      continue;
    }
    const now = settingsList(id);
    settings.forEach(([key, kind, , of], i) => {
      const [k, is, , choices] = now[i] ?? [];
      if (k !== key || is !== kind)
        out.push(`${id}: ${key} (${kind}) was setting ${i + 1}, and ${k} (${is}) is`);
      else
        of?.forEach((c, n) => {
          if (choices?.[n] !== c) out.push(`${id}.${key}: ${c} was choice ${n + 1}, and ${choices?.[n]} is`);
        });
    });
  }
  return out;
}

/** The lists with everything new put at their ends. */
export function grown(had: CodeLists): CodeLists {
  const pieces = new Map(had.pieces);
  // (The tray's pieces first: they are the ones people use, and the first 128 are the cheapest to write.)
  for (const id of [...TILES.map((t) => t.p), ...PIECES.keys()])
    if (!pieces.has(id)) pieces.set(id, settingsList(id));
  for (const [id, was] of pieces) {
    const seen = new Map(was.map((s) => [s[0], s]));
    const now = settingsList(id).map((s) => {
      const old = seen.get(s[0]);
      // What it was by default when it joined stands; new choices join it.
      return old ? ([old[0], old[1], old[2], ...(s[3] ? [s[3]] : [])] as typeof s) : s;
    });
    pieces.set(id, now);
  }
  const roles = new Map(had.roles);
  for (const role of ROLES) if (!roles.has(role)) roles.set(role, USUAL[role]);
  return {
    colours: [...new Set([...had.colours, ...Object.keys(COLOURS)])],
    roles: [...roles],
    pieces: [...pieces],
  };
}

/** What the game itself needs of them: the order of things, and every default that has moved. */
export function moduleOf(l: CodeLists): string {
  const were: Record<string, Record<string, Setting>> = {};
  for (const [id, settings] of l.pieces)
    for (const [key, , def] of settings) {
      const now = PIECES.get(id)?.params[key]?.def;
      if (now !== undefined && now !== def) (were[id] ??= {})[key] = def;
    }
  const q = (s: readonly string[]) => s.join(' ');
  return `import type { Role } from '../models/roles';
import type { Colour } from '../models/kit/colours';
import type { Setting } from '../models/kit/recipe';

// Written by \`npx tsx scripts/builder/golden.ts\`: don't change a line of it by hand, or take one out. A building's
// code (code.ts) says "piece 12, colour 4": these lists only ever grow, at their ends.

const list = <T extends string>(s: string) => s.trim().split(/\\s+/) as T[];

export const CODE_PIECES: readonly string[] = list(\`${q(l.pieces.map(([id]) => id))}\`);

export const CODE_COLOURS: readonly Colour[] = list<Colour>(\`${q(l.colours)}\`);

/** Each role, with the colour a code means when it says nothing of it. */
export const CODE_ROLES = list(\`${q(l.roles.map((r) => r.join(':')))}\`).map(
  (s) => s.split(':') as [Role, Colour],
);

/** Settings that were something else by default when they joined the list. */
export const WERE: Readonly<Record<string, Readonly<Record<string, Setting>>>> = ${JSON.stringify(were)};
`;
}
