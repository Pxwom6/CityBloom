import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { percent, percentPoints } from '../src/data/percent';
import { challengeFor, challengeWords, TWIST_INFO } from '../src/data/challenges';
import { fnv1a } from '../src/sim/hash';
import { changedTo, makeItHint } from '../src/tools/roadTool';

/**
 * The game's words are written one way: "69%" with nothing before the sign, British English, and one
 * name for each thing. Read from the source, so a sentence nobody opened in a test is held to it too.
 */

/**
 * The menu screens are being redrawn beside this change; each comes off the list once its percentages
 * use `percent` (src/data/percent.ts).
 */
const REDRAWN = ['menus/MapStage.tsx', 'Match.tsx', 'Scenario.tsx', 'Timelapse.tsx'].map((f) =>
  join('src/ui', f),
);

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((f) =>
    f.isDirectory() ? files(join(dir, f.name)) : /\.tsx?$/.test(f.name) ? [join(dir, f.name)] : [],
  );

/** Every piece of text in a file (strings, templates with `{…}` for their values, JSX), with its line. */
function texts(file: string): { at: string; text: string }[] {
  const src = readFileSync(file, 'utf8');
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true);
  const out: { at: string; text: string }[] = [];
  const add = (n: ts.Node, text: string) =>
    out.push({ at: `${file}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1}`, text });
  const visit = (n: ts.Node): void => {
    if (ts.isStringLiteralLike(n)) add(n, n.text);
    else if (ts.isTemplateExpression(n))
      add(n, n.head.text + n.templateSpans.map((s) => '{…}' + s.literal.text).join(''));
    else if (ts.isJsxText(n)) {
      const k = n.parent.children.indexOf(n);
      add(n, (k > 0 && ts.isJsxExpression(n.parent.children[k - 1]!) ? '{…}' : '') + n.text);
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}

describe('one way of writing', () => {
  const all = files('src').flatMap((f) => texts(f).map((t) => ({ ...t, file: f })));

  it('a percentage has no space before its sign', () => {
    const bad = all
      .filter((t) => !REDRAWN.includes(t.file))
      // A challenge's own words are part of its cities' hash and are tidied as they are shown.
      .filter((t) => t.file !== join('src/data', 'challenges.ts'))
      .filter((t) => /[\d}]\s%/.test(t.text));
    expect(bad.map((t) => `${t.at} ${t.text.trim().slice(0, 80)}`)).toEqual([]);
  });

  it('pavements, central strips and highways, not sidewalks, medians and motorways', () => {
    const bad = all
      // (Shaders are text too, and none of the player's.)
      .filter((t) => !t.file.startsWith(join('src', 'render')))
      // A sentence, not an id ('motorway' is the City highway's id in saves).
      .filter(
        (t) => /\s/.test(t.text.trim()) && /\b(sidewalks?|medians?|motorways?|freeways?)\b/i.test(t.text),
      )
      .filter((t) => t.file !== join('src/data', 'challenges.ts'));
    expect(bad.map((t) => `${t.at} ${t.text.trim().slice(0, 80)}`)).toEqual([]);
  });

  it('writes a share and a number of hundredths the same way', () => {
    expect(percent(0.694)).toBe('69%');
    expect(percent(0.0349, 1)).toBe('3.5%');
    expect(percent(0)).toBe('0%');
    expect(percentPoints(69.4)).toBe('69%');
    expect(percentPoints(4.5, 1)).toBe('4.5%');
  });

  it('a week’s challenge keeps the words its cities are hashed with, and shows them written like the rest', () => {
    // The definition travels in the city's options, so a reworded one would turn away every run
    // already on the week's board ("The replay came to another city").
    expect(fnv1a(JSON.stringify(Array.from({ length: 104 }, (_, w) => challengeFor(w))))).toBe('6e65c3e2');
    for (let w = 0; w < 104; w++) {
      const d = challengeFor(w);
      for (const t of [d.brief, d.blurb, ...d.goals.map((g) => g.label), d.extra.label]) {
        expect(challengeWords(t)).not.toMatch(/\s%|motorway/i);
        expect(challengeWords(challengeWords(t))).toBe(challengeWords(t));
      }
    }
    expect(challengeWords('Approval 52 % or more')).toBe('Approval 52% or more');
    expect(challengeWords(challengeFor(weekOf('noHighway')).brief)).toContain(TWIST_INFO.noHighway.line);
    expect(TWIST_INFO.noHighway.line).toBe('City highways and ramps can’t be built.');
  });
});

const weekOf = (twist: string) =>
  Array.from({ length: 104 }, (_, w) => w).find((w) => challengeFor(w).twist === twist)!;

describe('the upgrade tool', () => {
  it('says what a road becomes in a whole sentence', () => {
    expect(makeItHint('street')).toBe('Click a road to make it a street');
    expect(makeItHint('avenue')).toBe('Click a road to make it an avenue');
    expect(makeItHint('boulevard')).toBe('Click a road to make it a boulevard');
    expect(makeItHint('dirt')).toBe('Click a road to make it a dirt road');
    expect(changedTo('street')).toBe('Road changed to a street');
    expect(changedTo('avenue')).toBe('Road changed to an avenue');
  });
});
