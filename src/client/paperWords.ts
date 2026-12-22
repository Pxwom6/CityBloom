/** Numbers and lists as the town newspaper writes them (`paperNews.ts`, `paperLife.ts`). */

const SMALL = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const NTH = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
export const num = (n: number): string => Math.round(n).toLocaleString('en-US');
/** "three", "11": numbers as a newspaper writes them. */
export const inWords = (n: number): string => SMALL[n] ?? num(n);
/** "third": a place in a table. */
export const nth = (n: number): string => NTH[n] ?? '';
export const capital = (s: string): string => (s ? s[0]!.toUpperCase() + s.slice(1) : s);
export const some = (n: number, one: string, many = `${one}s`): string =>
  `${inWords(n)} ${n === 1 ? one : many}`;
/** "a", "a and b", "a, b and c". */
export const listed = (items: readonly string[]): string =>
  items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
