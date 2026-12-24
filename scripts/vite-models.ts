// Build-time model pipeline (phase 3): every GLB in assets/models is checked and the good ones
// converted into one packed file the game fetches at start, so the game ships without a glTF
// loader. The file is an asset named by its content; `virtual:citybloom-models` is its URL.
// The war models (phase 5, assets/models/war) go in a file of their own behind
// `virtual:citybloom-war-models`, fetched only in a city with war on: a peaceful city never loads it.
// The kit's buildings (src/models/recipes) go out as their recipes, in a third small file behind
// `virtual:citybloom-designs`: the player's device makes the models itself (src/client/designs.ts), and the
// models file holds only what has no recipe. The war buildings with one (src/models/recipes/war) go out ready
// made, in the war models file. To compare with:
//   MODELS_NEXT=0         the models of before the kit, in assets/models and assets/models/war
//   MODELS_NEXT=standins  every building comes from a recipe: one without gets a stand-in, to measure with
//   MODELS_MESHES=1       the kit's buildings go in the models file ready made
// In dev the files are built on request and the page reloads when a model is added or changed.
import { createHash } from 'node:crypto';
import { basename, dirname, resolve, sep } from 'node:path';
import { runnerImport, type Plugin, type ResolvedConfig } from 'vite';
import { encodeModels } from '../src/models/codec';
import { doorsOf } from '../src/models/kit/doors';
import { RECIPES_DIR, readRecipes } from './kit/recipes';
import { standIns } from './kit/standins';
import { WAR_RECIPES_DIR, buildWarDesigns, readWarRecipes } from './kit/war';
import { buildDesigns, readSkylines } from './lib/designPipeline';
import {
  MODELS_DIR,
  PROMPTS_DIR,
  PROMPTS_NAME,
  WAR_MODELS_DIR,
  buildModels,
  buildWarModels,
  readBudgets,
} from './lib/modelPipeline';

const ID = 'virtual:citybloom-models';
const RESOLVED = '\0' + ID;
const KIT_ID = 'virtual:citybloom-designs';
const KIT_RESOLVED = '\0' + KIT_ID;
const WAR_ID = 'virtual:citybloom-war-models';
const WAR_RESOLVED = '\0' + WAR_ID;
/** Every design's doors, and what it is called, for the street view alone (src/street/doors.ts): it goes in that late part's own file. */
const DOORS_ID = 'virtual:citybloom-doors';
const DOORS_RESOLVED = '\0' + DOORS_ID;

interface Built {
  bytes: Uint8Array;
  hash: string;
}

/** What the player fetches: the models with triangles, and the kit's recipes (empty while they are left out). */
interface Shipped {
  models: Built;
  designs: Built;
}

export function models(): Plugin {
  let config: ResolvedConfig;
  let cache: Promise<Shipped> | null = null;
  let warCache: Promise<Built> | null = null;
  const hashOf = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex').slice(0, 10);

  const built = (bytes: Uint8Array): Built => ({ bytes, hash: hashOf(bytes) });

  /** The recipes one of scripts/kit's lists gathers, by file name. */
  const recipeFiles = async (list: string): Promise<Record<string, unknown>> => {
    const files = await runnerImport<{ default: Record<string, unknown> }>(
      resolve(config.root, 'scripts/kit', list),
      { root: config.root, logLevel: 'error' },
    );
    return Object.fromEntries(Object.entries(files.module.default).map(([f, r]) => [basename(f), r]));
  };

  const build = async (): Promise<Shipped> => {
    const t0 = performance.now();
    const { reports, models, bytes } = buildModels(config.root, MODELS_DIR);
    const next = process.env.MODELS_NEXT;
    const say = (what: string, n: number, of: number, size: number, note = '') =>
      config.logger.info(
        `${what}: ${n} of ${of}, ${(size / 1024).toFixed(0)} KB${note}, ${(performance.now() - t0).toFixed(0)} ms`,
      );
    const failed = (list: typeof reports) => {
      for (const r of list)
        if (!r.ok) config.logger.warn(`models: ${r.file} skipped (${r.errors.join('; ')})`);
    };
    if (next === '0') {
      failed(reports);
      say('models', models.length, reports.length, bytes.length);
      return { models: built(bytes), designs: built(new Uint8Array(0)) };
    }
    const { recipes, problems } = readRecipes(await recipeFiles('allRecipes.ts'));
    for (const p of problems) config.logger.warn(`models: ${p}`);
    const all = next === 'standins';
    const kit = buildDesigns(
      all ? standIns(recipes, models) : recipes,
      readBudgets(config.root),
      readSkylines(config.root),
      !all,
    );
    failed(kit.reports);
    for (const r of kit.reports)
      for (const w of r.ok ? r.warnings : []) config.logger.info(`models: ${r.file}: ${w}`);
    const made = new Set(kit.designs.map((d) => d.recipe.id));
    const rest = models.filter((m) => !made.has(m.id));
    failed(reports.filter((r) => !made.has(r.file.replace(/\.glb$/i, ''))));
    if (process.env.MODELS_MESHES === '1') {
      const whole = encodeModels([...rest, ...kit.designs.map((d) => d.made)]);
      say(
        'models',
        rest.length + made.size,
        reports.length,
        whole.length,
        `, ${made.size} of them the kit's`,
      );
      return { models: built(whole), designs: built(new Uint8Array(0)) };
    }
    const old = encodeModels(rest);
    say('models', rest.length, reports.length, old.length);
    say(`designs${all ? ' (stand-ins)' : ''}`, made.size, made.size + problems.length, kit.bytes.length);
    return { models: built(old), designs: built(kit.bytes) };
  };

  const buildDoors = async (): Promise<string> => {
    const kit = readRecipes(await recipeFiles('allRecipes.ts')).recipes;
    const war = readWarRecipes(await recipeFiles('allWarRecipes.ts')).recipes;
    const all = [...kit, ...war];
    const doors = Object.fromEntries(all.map((r) => [r.id, doorsOf(r)]));
    const names = Object.fromEntries(all.map((r) => [r.id, r.name]));
    // (One string is a third of the work of as many small arrays for the page to read.)
    const read = (v: unknown) => `JSON.parse(${JSON.stringify(JSON.stringify(v))})`;
    return `export default ${read(doors)};\nexport const NAMES = ${read(names)};`;
  };

  const buildWar = async (): Promise<Built> => {
    const t0 = performance.now();
    const next = process.env.MODELS_NEXT;
    const kit = next === '0' ? null : readWarRecipes(await recipeFiles('allWarRecipes.ts'));
    for (const p of kit?.problems ?? []) config.logger.warn(`war models: ${p}`);
    const made = kit ? buildWarDesigns(kit.recipes, config.root) : undefined;
    const b = buildWarModels(config.root, WAR_MODELS_DIR, made);
    for (const r of [...b.reports, ...b.unitReports])
      if (!r.ok) config.logger.warn(`war models: ${r.file} skipped (${r.errors.join('; ')})`);
    config.logger.info(
      `war models: ${b.models.length} of ${b.reports.length} buildings and ${b.units.length} of ${b.unitReports.length} units, ${(b.bytes.length / 1024).toFixed(0)} KB, ${(performance.now() - t0).toFixed(0)} ms`,
    );
    return built(b.bytes);
  };

  return {
    name: 'citybloom-models',
    configResolved(c) {
      config = c;
    },
    resolveId(id) {
      return {
        [ID]: RESOLVED,
        [KIT_ID]: KIT_RESOLVED,
        [WAR_ID]: WAR_RESOLVED,
        [DOORS_ID]: DOORS_RESOLVED,
      }[id];
    },
    async load(id) {
      if (id === DOORS_RESOLVED) return await buildDoors();
      if (id !== RESOLVED && id !== KIT_RESOLVED && id !== WAR_RESOLVED) return undefined;
      const b =
        id === WAR_RESOLVED
          ? await (warCache ??= buildWar())
          : (await (cache ??= build()))[id === RESOLVED ? 'models' : 'designs'];
      if (!b.bytes.length) return `export default '';`;
      const name = id === WAR_RESOLVED ? 'war-models' : id === RESOLVED ? 'models' : 'designs';
      if (config.command === 'serve')
        return `export default import.meta.env.BASE_URL + ${JSON.stringify(`__${name}.bin?v=${b.hash}`)};`;
      const fileName = `assets/${name}-${b.hash}.bin`;
      this.emitFile({ type: 'asset', fileName, source: b.bytes });
      return `export default import.meta.env.BASE_URL + ${JSON.stringify(fileName)};`;
    },
    configureServer(server) {
      const dir = resolve(config.root, MODELS_DIR);
      const warDir = resolve(config.root, WAR_MODELS_DIR);
      server.watcher.add(dir);
      server.watcher.add(RECIPES_DIR);
      server.watcher.add(WAR_RECIPES_DIR);
      server.middlewares.use((req, res, next) => {
        const what = /\/__(war-models|models|designs)\.bin/.exec(req.url ?? '')?.[1];
        if (!what) return next();
        const send = (b: Built) => {
          res.setHeader('Content-Type', 'application/octet-stream');
          res.setHeader('Cache-Control', 'no-store');
          res.end(Buffer.from(b.bytes));
        };
        if (what === 'war-models') return void (warCache ??= buildWar()).then(send, next);
        (cache ??= build()).then((s) => send(what === 'models' ? s.models : s.designs), next);
      });
      // What the check reads besides the models: the budgets (every batch of prompts), and the
      // lots and sites in the data.
      const prompts = resolve(config.root, PROMPTS_DIR);
      const data = resolve(config.root, 'src/data');
      for (const f of [prompts, data]) server.watcher.add(f);
      const reload = (id: string) => {
        const mod = server.moduleGraph.getModuleById(id);
        if (mod) server.moduleGraph.invalidateModule(mod);
      };
      // A model dropped into a folder (or changed, or removed), or a budget or a site size
      // changed: convert again and reload.
      const changed = (file: string) => {
        const glb = file.toLowerCase().endsWith('.glb');
        const warModel = glb && file.startsWith(warDir + sep);
        const model = (glb && !warModel && dirname(file) === dir) || dirname(file) === RECIPES_DIR;
        const prompt = dirname(file) === prompts && PROMPTS_NAME.test(basename(file));
        const both = prompt || file.startsWith(data + sep);
        const war = warModel || dirname(file) === WAR_RECIPES_DIR;
        if (!model && !war && !both) return;
        if (model || both) {
          cache = null;
          reload(RESOLVED);
          reload(KIT_RESOLVED);
          reload(DOORS_RESOLVED);
        }
        if (war || both) {
          warCache = null;
          reload(WAR_RESOLVED);
        }
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.on('add', changed);
      server.watcher.on('change', changed);
      server.watcher.on('unlink', changed);
    },
  };
}
