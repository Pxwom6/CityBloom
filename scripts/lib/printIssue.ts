import type { Issue } from '../../src/client/paper';
import { monthLabel } from '../../src/sim/time';

/** One of the town newspaper's issues as text (`scripts/dev/paper.ts`, `lifeyears.ts`). */
export function printIssue(i: Issue): void {
  const w = i.weather;
  console.log(
    [
      '',
      `═══ ${i.name} ═══ No. ${i.no}, ${monthLabel(i.month)} (${i.weight})`,
      `# ${i.lead.headline}`,
      `  ${i.lead.body}`,
      ...(i.quote ? [`  ${i.quote}`] : []),
      ...(i.caption ? [`  [${i.caption}]`] : []),
      ...i.stories.map((s) => `- ${s.headline}\n    ${s.body}`),
      ...i.letters.map((l) => `  ✉ ${l.text} — ${l.from}`),
      `  ¶ ${i.ads.join(' | ')}`,
      ...(i.correction ? [`  ✗ ${i.correction}`] : []),
      `  ☁ ${w ? `${w.high}° / ${w.low}°. ${w.words} ${w.next}` : ''}`,
      `  # ${i.figures.map((f) => `${f.label} ${f.value}`).join(' · ')}`,
    ].join('\n'),
  );
}
