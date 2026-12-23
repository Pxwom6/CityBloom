/**
 * A front page as a picture to share (City Life, feature 2): 1080 × 1350, the tallest a group chat shows
 * whole, drawn on a canvas in the clothes the page wears on the newsstand (`styles/life/paper.css`). It
 * holds what reads at a phone's width: the name, the headline, the picture, the story, two small ones, the
 * weather and an ad.
 */
import { MONTHS } from './paperNews';
import { paperStyle, type PrintedIssue } from './paper';
import { calendarMonth, calendarYear } from '../sim/time';

export const SHARE = { width: 1080, height: 1350, margin: 48 } as const;

/** What stands in for a picture nobody could take: a drawing (120 × 72), and a word about it. */
export const FROM_MEMORY = {
  path: 'M20 58h80M32 58V34l16-12 16 12v24M42 58V46h11v12M72 58V28h20v30M77 35h4M84 35h4M77 43h4M84 43h4M104 14a6 6 0 1 1-12 0a6 6 0 1 1 12 0',
  words: 'Our photographer missed it. This is from memory.',
} as const;

interface Clothes {
  paper: string;
  ink: string;
  soft: string;
  rule: string;
  accent: string;
  body: string;
  head: string;
  name: string;
}

const CLOTHES: Record<PrintedIssue['style'], Clothes> = {
  broadsheet: {
    paper: '#f6f0e1',
    ink: '#221d17',
    soft: '#5b5146',
    rule: '#9d9280',
    accent: '#221d17',
    body: `Georgia, 'Times New Roman', 'Noto Serif', serif`,
    head: `'Times New Roman', Times, 'Noto Serif', Georgia, serif`,
    name: `Didot, 'Bodoni 72', 'Playfair Display', 'Times New Roman', 'Noto Serif', serif`,
  },
  newsletter: {
    paper: '#fbf7ea',
    ink: '#27303a',
    soft: '#55606c',
    rule: '#b9bfae',
    accent: '#2f6b4f',
    body: `'American Typewriter', Rockwell, 'Roboto Slab', 'Courier Prime', Georgia, serif`,
    head: `'American Typewriter', Rockwell, 'Roboto Slab', 'Courier Prime', Georgia, serif`,
    name: `ui-rounded, 'SF Pro Rounded', 'Arial Rounded MT Bold', 'Trebuchet MS', system-ui, sans-serif`,
  },
};

/** Words into lines no wider than `width`; a word too long for a line is cut. */
export function wrapText(text: string, width: number, measure: (s: string) => number): string[] {
  const lines: string[] = [];
  let line = '';
  for (let word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (measure(next) <= width) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    while (measure(word) > width && word.length > 1) {
      let n = word.length - 1;
      while (n > 1 && measure(word.slice(0, n)) > width) n--;
      lines.push(word.slice(0, n));
      word = word.slice(n);
    }
    line = word;
  }
  if (line) lines.push(line);
  return lines;
}

/** The largest size a text fits at in this many lines, and its lines. */
export function fitText(
  text: string,
  width: number,
  most: number,
  sizes: readonly number[],
  measureAt: (size: number) => (s: string) => number,
): { size: number; lines: string[] } {
  let out = { size: sizes[sizes.length - 1]!, lines: [text] };
  for (const size of sizes) {
    const lines = wrapText(text, width, measureAt(size));
    out = { size, lines };
    if (lines.length <= most) break;
  }
  return out;
}

/** Two lines as near one length as they go, rather than a long one and a word. */
export function evenLines(lines: string[], measure: (s: string) => number): string[] {
  if (lines.length !== 2) return lines;
  const all = lines.join(' ').split(' ');
  let best = lines;
  let least = Infinity;
  for (let i = 1; i < all.length; i++) {
    const two = [all.slice(0, i).join(' '), all.slice(i).join(' ')];
    const longer = Math.max(...two.map(measure));
    if (longer < least) [best, least] = [two, longer];
  }
  return best;
}

const longDate = (month: number): string => `${MONTHS[calendarMonth(month)]}, Year ${calendarYear(month)}`;

/** The page as a PNG. */
export async function makePaperPicture(issue: PrintedIssue): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = SHARE.width;
  canvas.height = SHARE.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No canvas to print on');
  const picture = issue.picture ? await load(issue.picture).catch(() => null) : null;
  drawPage(ctx, issue, picture);
  if (picture) URL.revokeObjectURL(picture.src);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('The page would not print');
  return blob;
}

function load(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('The picture would not open'));
    img.src = URL.createObjectURL(blob);
  });
}

/** Something to go in a column: how tall it is, and how to draw it. */
interface Piece {
  h: number;
  draw: (x: number, top: number) => void;
}

/** Draw the page from the top down; what doesn't fit at the foot is left off, never cut through. */
function drawPage(
  ctx: CanvasRenderingContext2D,
  issue: PrintedIssue,
  picture: HTMLImageElement | null,
): void {
  const c = CLOTHES[issue.style];
  const look = paperStyle(issue.style);
  const news = issue.style === 'newsletter';
  const { width: W, height: H } = SHARE;
  const M: number = SHARE.margin;
  const inner = W - 2 * M;
  const font = (size: number, face: string, extra = '') => `${extra} ${size}px ${face}`.trim();
  const measureAt = (face: string, extra: string) => (size: number) => (s: string) => {
    ctx.font = font(size, face, extra);
    return ctx.measureText(s).width;
  };
  const rule = (y: number, thick = 2, color = c.ink, x0 = M, x1 = W - M) => {
    ctx.fillStyle = color;
    ctx.fillRect(x0, y, x1 - x0, thick);
  };
  const write = (
    lines: readonly string[],
    x: number,
    y: number,
    size: number,
    leading: number,
    align: CanvasTextAlign = 'left',
  ): number => {
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    lines.forEach((l, i) => ctx.fillText(l, x, y + size * 0.8 + i * leading));
    return y + lines.length * leading;
  };

  // The paper: a little darker at the edges and down the fold.
  ctx.fillStyle = c.paper;
  ctx.fillRect(0, 0, W, H);
  const worn = ctx.createLinearGradient(0, 0, W, 0);
  worn.addColorStop(0, 'rgba(90,70,30,0.10)');
  worn.addColorStop(0.1, 'rgba(90,70,30,0)');
  worn.addColorStop(0.9, 'rgba(90,70,30,0)');
  worn.addColorStop(1, 'rgba(90,70,30,0.10)');
  ctx.fillStyle = worn;
  ctx.fillRect(0, 0, W, H);

  // The ears, the name, the date.
  let y = 34;
  ctx.fillStyle = c.soft;
  ctx.font = font(24, c.body);
  write([`No. ${issue.no}`], M, y, 24, 30);
  write([look.price], W - M, y, 24, 30, 'right');
  ctx.font = font(24, c.body, 'italic');
  y = write([look.motto], W / 2, y, 24, 34, 'center');
  const name = fitText(
    issue.name,
    inner,
    1,
    [124, 116, 108, 100, 92, 84, 76, 68, 62, 56, 50, 44, 38],
    measureAt(c.name, '700'),
  );
  ctx.fillStyle = c.accent;
  ctx.font = font(name.size, c.name, '700');
  y = write(name.lines.slice(0, 1), W / 2, y + 6, name.size, name.size * 1.04, 'center') + 4;
  rule(y, news ? 4 : 3, c.accent);
  if (!news) rule(y + 6, 2, c.accent);
  y += news ? 12 : 16;
  ctx.fillStyle = c.soft;
  ctx.font = font(26, c.body);
  write([longDate(issue.month)], M, y, 26, 34);
  y = write([`${issue.population.toLocaleString('en-US')} readers, more or less`], W - M, y, 26, 34, 'right');
  rule(y, news ? 4 : 2, c.accent);
  y += 18;

  // The headline, in two lines at most.
  const big = news ? [72, 66, 60, 54, 48, 42] : [104, 96, 88, 80, 72, 64, 56, 48];
  const head = fitText(issue.lead.headline, inner, 2, big, measureAt(c.head, '700'));
  ctx.fillStyle = c.ink;
  ctx.font = font(head.size, c.head, '700');
  y =
    write(
      evenLines(head.lines, measureAt(c.head, '700')(head.size)),
      W / 2,
      y,
      head.size,
      head.size * (news ? 1.1 : 1.0),
      'center',
    ) + 14;

  // The words first, as blocks with a height each, so the picture can have all the room they leave.
  const gap = 44;
  const strip = H - 78;
  const leftW = issue.stories.length || issue.letters.length ? Math.round((inner - gap) * 0.55) : inner;
  const rightW = inner - gap - leftW;
  const x2 = M + leftW + gap;
  const text = (words: string, w: number, size: number, extra = '', face = c.body): Piece => {
    const lines = wrapText(words, w, measureAt(face, extra)(size));
    const step = Math.round(size * (face === c.head ? 1.12 : 1.3));
    return {
      h: lines.length * step,
      draw: (x, top) => {
        ctx.fillStyle = c.ink;
        ctx.font = font(size, face, extra);
        write(lines, x, top, size, step);
      },
    };
  };
  const both = (a: Piece, b: Piece, space: number): Piece => ({
    h: a.h + space + b.h,
    draw: (x, top) => {
      a.draw(x, top);
      b.draw(x, top + a.h + space);
    },
  });
  /** A small ad in its box. */
  const boxed = (words: string, w: number): Piece => {
    const inside = text(words, w - 40, 25, 'italic');
    return {
      h: inside.h + 26,
      draw: (x, top) => {
        ctx.strokeStyle = news ? '#8e9786' : c.rule;
        ctx.lineWidth = 2;
        if (news) ctx.setLineDash([9, 7]);
        ctx.strokeRect(x + 1, top, w - 2, inside.h + 24);
        ctx.setLineDash([]);
        inside.draw(x + 20, top + 14);
      },
    };
  };
  const { ads } = issue;
  const lead = [text(issue.lead.body, leftW, 29), ...(issue.quote ? [text(issue.quote, leftW, 27)] : [])];
  const extras: Piece[] = [
    ...issue.stories.map((s) =>
      both(text(s.headline, rightW, news ? 28 : 35, '700', c.head), text(s.body, rightW, 25), 6),
    ),
    ...issue.letters.map((l) => both(text(l.text, rightW, 25), text(`— ${l.from}`, rightW, 23, 'italic'), 4)),
    ...ads.slice(1).map((a) => boxed(a, rightW)),
  ];
  const SPACE = 24;
  const tall = (list: readonly Piece[]) => list.reduce((n, p) => n + p.h, 0) + SPACE * (list.length - 1);
  // The picture gives way to the first two stories, but never below a height it is worth having at.
  const pad = news ? 34 : 18;
  const room = strip - 14 - y - pad;
  const wanted = Math.max(tall(lead), extras.length ? tall(extras.slice(0, 2)) : 0);
  const ph = Math.round(Math.max(400, Math.min(600, room - wanted)));
  drawPicture(
    ctx,
    picture,
    news ? M + 14 : M,
    y + (news ? 6 : 0),
    inner - (news ? 28 : 0),
    ph,
    news,
    !!issue.solemn,
    c,
  );
  y += ph + pad;
  /** Pieces down a column while they fit; one too tall is passed over for the next. */
  const column = (list: readonly Piece[], x: number, w: number, ruled: boolean): number => {
    let at = y;
    for (const p of list) {
      const top = at === y ? y : at + SPACE;
      if (top + p.h > strip - 14) continue;
      if (ruled && at !== y) rule(top - SPACE / 2 - 1, 1.5, c.rule, x, x + w);
      p.draw(x, top);
      at = top + p.h;
    }
    return at;
  };
  column([...lead, ...(ads[0] ? [boxed(ads[0], leftW)] : [])], M, leftW, false);
  if (extras.length) {
    column(extras, x2, rightW, true);
    ctx.fillStyle = c.rule;
    ctx.fillRect(M + leftW + gap / 2 - 1, y, 1.5, strip - 14 - y);
  }

  // The weather along the foot, and where the paper is printed.
  const w = issue.weather;
  const line = w ? `${w.high}°${w.low < w.high ? ` / ${w.low}°` : ''}  ${w.words}` : '';
  rule(strip, news ? 4 : 2, c.accent);
  ctx.fillStyle = c.soft;
  ctx.font = font(24, c.body);
  if (line) write([line], M, strip + 14, 24, 30);
  ctx.font = font(24, c.body, 'italic');
  write(['Printed in Citybloom'], W - M, strip + 14, 24, 30, 'right');
}

/** The front page's picture in its place, or a drawing where there is none; a solemn page's is grey. */
export function drawPicture(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  w: number,
  h: number,
  stuck: boolean,
  solemn: boolean,
  c: Pick<Clothes, 'soft' | 'body'>,
): void {
  ctx.save();
  if (stuck) {
    // Stuck on by hand, not quite straight.
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(-0.012);
    ctx.translate(-x - w / 2, -y - h / 2);
    ctx.shadowColor = 'rgba(40,40,30,0.4)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = '#fff';
    ctx.fillRect(x, y, w, h);
    ctx.shadowColor = 'transparent';
  }
  const pad = stuck ? 14 : 0;
  const [px, py, pw, ph] = [x + pad, y + pad, w - 2 * pad, h - 2 * pad];
  ctx.fillStyle = '#d9cfb9';
  ctx.fillRect(px, py, pw, ph);
  if (img) {
    // The middle of the picture, cut to the shape there is.
    const scale = Math.max(pw / img.width, ph / img.height);
    const [sw, sh] = [pw / scale, ph / scale];
    // (Safari's canvas has no filters: there an everyday picture keeps its own colours, but for the warm
    // wash, and a solemn one has its colour taken out by a grey laid over it.)
    const filters = typeof (ctx as { filter?: string }).filter === 'string';
    ctx.filter = solemn ? 'grayscale(1) sepia(0.12)' : 'saturate(0.92) contrast(1.03) brightness(1.06)';
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, px, py, pw, ph);
    ctx.filter = 'none';
    if (solemn && !filters) {
      ctx.globalCompositeOperation = 'saturation';
      ctx.fillStyle = '#808080';
      ctx.fillRect(px, py, pw, ph);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.fillStyle = 'rgba(150,110,50,0.07)';
    ctx.fillRect(px, py, pw, ph);
  } else {
    if (stuck) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(px, py, pw, ph);
    }
    const by = ph / 110;
    ctx.save();
    ctx.translate(px + pw / 2 - 60 * by, py + ph / 2 - 46 * by);
    ctx.scale(by, by);
    ctx.strokeStyle = c.soft;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke(new Path2D(FROM_MEMORY.path));
    ctx.restore();
    ctx.fillStyle = c.soft;
    ctx.font = `italic 27px ${c.body}`;
    ctx.textAlign = 'center';
    ctx.fillText(FROM_MEMORY.words, px + pw / 2, py + ph - 50);
  }
  if (stuck)
    for (const [cx, turn] of [
      [x + 18, -0.55],
      [x + w - 18, 0.55],
    ] as const) {
      ctx.save();
      ctx.translate(cx, y + 6);
      ctx.rotate(turn);
      ctx.fillStyle = 'rgba(243,226,160,0.82)';
      ctx.fillRect(-58, -17, 116, 34);
      ctx.restore();
    }
  ctx.restore();
}
