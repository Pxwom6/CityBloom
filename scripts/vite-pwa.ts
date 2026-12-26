/**
 * Vite plugin for the installable, offline app (M15). After a build it writes `sw.js` (from
 * src/pwa/sw.js) with the build's file list and a version hashed from their contents, so any change
 * to any file is a new version the service worker offers to switch to. It also adds the share
 * preview's absolute URLs to index.html when the site address is known (SITE_URL), and what an iPhone's Home
 * Screen wants of the page (homeScreen.ts).
 */
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, relative, resolve, sep } from 'node:path';
import type { HtmlTagDescriptor, Plugin, ResolvedConfig } from 'vite';
import { homeScreenHead, LAUNCH_SCREENS, launchFile, launchPicture } from './homeScreen';

/**
 * Built files the offline copy leaves out: source maps, the share image, the worker itself, and the
 * war models (phase 5), which only a city with war on fetches: a peaceful player never downloads them.
 */
// The owner area (phase 6) isn't part of the game played offline.
const SKIP = [
  /\.map$/,
  /^social\.jpg$/,
  /^sw\.js$/,
  /^assets\/war-models-[\w-]+\.bin$/,
  /^owner\.html$/,
  /^assets\/owner-[\w-]+\.(js|css)$/,
  // An iPhone fetches its launch picture itself, as the game is added to its Home Screen.
  /^icons\/launch-/,
];

/**
 * Files the offline copy keeps only once they're first used (M49: a phone's data): the scenarios'
 * starting cities, the lessons' towns and the Workshop's style sheet (M47), most of the download otherwise and most never opened;
 * and the two workers that are the whole city's rules once more, for those who need them: battles away from
 * home (a page at war keeps that one at once, `AppUpdates.keep`), and checking the weekly board's best runs.
 */
export const EXTRAS = [
  /^scenarios\//,
  /^lessons\//,
  /^workshop\//,
  // The pictures of what's new: for whoever had the game before it, once.
  /^news\//,
  /^assets\/(battleWorker|runCheckWorker)-[\w-]+\.js$/,
  // The builder, with every piece of the kit: somebody who never opens it never needs it.
  /^assets\/(late-)?builder-[\w-]+\.(js|css)$/,
  // The theme park and the worker that makes its models: a city without one never needs them.
  /^assets\/(late-park|park|parkWorker)-[\w-]+\.(js|css)$/,
  // The front seat of its coasters.
  /^assets\/(late-)?seat-[\w-]+\.(js|css)$/,
  // Down in the street, on foot and at the wheel, its sounds and the friends there: the same.
  /^assets\/(late-)?(street(Sounds|Check)?|mates)-[\w-]+\.(js|css)$/,
  // The rooms inside the buildings, and the furniture: from the first door somebody opens, a room at a time.
  /^assets\/((late-)?inside|room)-[\w-]+\.(js|css)$/,
  // The kit's tanks and radars: the game's own buildings use none of them, only what players build.
  /^assets\/war-[\w-]+\.js$/,
  // What buildings are dressed up with: only a town that is, or somebody choosing.
  /^assets\/(late-)?dress-[\w-]+\.js$/,
];

/** One of the bundle's files, and those it needs or may ask for. */
export interface BuiltFile {
  fileName: string;
  isEntry: boolean;
  imports: readonly string[];
  dynamicImports: readonly string[];
}

/**
 * The bundle's files that belong to the extras: those of that name, and whatever only they need. (What two of them
 * share, the street and the rooms behind its doors say, the bundler puts in a file of its own and names as it likes.)
 * Whatever its name, a file that one of the others can't run without is none: kept with them, or they fail offline.
 */
export function extrasOf(files: readonly BuiltFile[]): Set<string> {
  const by = new Map<string, string[]>();
  for (const f of files)
    for (const to of [...f.imports, ...f.dynamicImports]) by.set(to, [...(by.get(to) ?? []), f.fileName]);
  const needed = new Set<string>();
  for (;;) {
    const extra = new Set(
      files.map((f) => f.fileName).filter((f) => !needed.has(f) && EXTRAS.some((re) => re.test(f))),
    );
    for (let more = true; more;) {
      more = false;
      for (const f of files) {
        const users = by.get(f.fileName);
        if (f.isEntry || needed.has(f.fileName) || !users || extra.has(f.fileName)) continue;
        if (!users.every((u) => extra.has(u))) continue;
        extra.add(f.fileName);
        more = true;
      }
    }
    const short = files
      .filter((f) => !extra.has(f.fileName))
      .flatMap((f) => f.imports.filter((i) => extra.has(i)));
    if (!short.length) return extra;
    for (const f of short) needed.add(f);
  }
}

/**
 * Is this file of the build one of the extras? Of the bundle's own it is known what needs what, and only the rest (the
 * workers, the styles, the towns) go by their names alone: the game's `builder.ts`, which every building is drawn
 * with, was once taken for the builder's part and left out of the copy kept for offline play.
 */
export function extrasAmong(bundle: readonly BuiltFile[]): (file: string) => boolean {
  const known = new Set(bundle.map((f) => f.fileName));
  const extra = extrasOf(bundle);
  return (f) => (known.has(f) ? extra.has(f) : EXTRAS.some((re) => re.test(f)));
}

/** What a first visit downloads, gzipped as Pages sends it (bytes): every file but the extras. */
export function firstDownload(
  out: string,
  files: string[],
  extra = (f: string) => EXTRAS.some((re) => re.test(f)),
): number {
  let total = 0;
  for (const f of files) if (!extra(f)) total += gzipSync(readFileSync(join(out, f)), { level: 9 }).length;
  return total;
}

/**
 * The extras, each with the first sixteen hex digits of its SHA-256: most keep one name from version to version, so
 * the worker needs it to tell a copy kept from an earlier one that has changed since.
 */
export function extraSums(out: string, extras: string[]): Record<string, string> {
  const sum = (f: string) =>
    createHash('sha256')
      .update(readFileSync(join(out, f)))
      .digest('hex')
      .slice(0, 16);
  return Object.fromEntries(extras.map((f) => [f, sum(f)]));
}

/** "1.6 MB", for the boot screen. */
export function sizeText(bytes: number): string {
  return bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1e3))} KB`;
}

function walk(dir: string, root = dir): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path, root) : [relative(root, path).split(sep).join('/')];
  });
}

export interface PwaOptions {
  /** Absolute address the site is served from (with a trailing slash), for the share preview. */
  siteUrl?: string;
}

export function pwa(opts: PwaOptions = {}): Plugin {
  let config: ResolvedConfig;
  let extra: (file: string) => boolean = () => false;
  return {
    name: 'citybloom-pwa',
    apply: 'build',
    configResolved(c) {
      config = c;
    },
    transformIndexHtml(page, ctx) {
      const icon = resolve(config.publicDir, 'icons/apple-touch-icon.png');
      const html =
        basename(ctx.filename) === 'index.html'
          ? homeScreenHead(page, readFileSync(icon), config.base)
          : page;
      if (!opts.siteUrl) return html;
      const url = opts.siteUrl.endsWith('/') ? opts.siteUrl : `${opts.siteUrl}/`;
      const tags: HtmlTagDescriptor[] = [
        { tag: 'meta', attrs: { property: 'og:url', content: url }, injectTo: 'head' },
        { tag: 'meta', attrs: { property: 'og:image', content: `${url}social.jpg` }, injectTo: 'head' },
        { tag: 'meta', attrs: { name: 'twitter:image', content: `${url}social.jpg` }, injectTo: 'head' },
      ];
      return { html, tags };
    },
    generateBundle(_, bundle) {
      extra = extrasAmong(Object.values(bundle).filter((c) => c.type === 'chunk'));
    },
    closeBundle() {
      const out = resolve(config.root, config.build.outDir);
      // (The build failed: its own reason is the one to read, not that there are no files.)
      if (!existsSync(join(out, 'index.html'))) return;
      mkdirSync(join(out, 'icons'), { recursive: true });
      for (const [w, h, ratio] of LAUNCH_SCREENS)
        writeFileSync(join(out, launchFile(w, h, ratio)), launchPicture(w * ratio, h * ratio));
      const files = walk(out)
        .filter((f) => !SKIP.some((re) => re.test(f)))
        .sort();
      // The boot screen says what the first visit costs (M49), before the version is hashed.
      const bytes = firstDownload(out, files, extra);
      const index = join(out, 'index.html');
      writeFileSync(index, readFileSync(index, 'utf8').replaceAll('__FIRST_DOWNLOAD__', sizeText(bytes)));
      const hash = createHash('sha256');
      for (const f of files) hash.update(f).update(readFileSync(join(out, f)));
      const version = hash.digest('hex').slice(0, 12);
      const sw = readFileSync(resolve(config.root, 'src/pwa/sw.js'), 'utf8')
        .replace("'__VERSION__'", JSON.stringify(version))
        .replace('__FILES__', JSON.stringify(files.filter((f) => !extra(f))))
        .replace('__EXTRAS__', JSON.stringify(extraSums(out, files.filter(extra))));
      writeFileSync(join(out, 'sw.js'), sw);
      config.logger.info(
        `sw.js: version ${version}, ${files.length} files kept for offline play (a first visit ${sizeText(bytes)})`,
      );
    },
  };
}
