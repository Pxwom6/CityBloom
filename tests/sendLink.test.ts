import { afterEach, describe, expect, it, vi } from 'vitest';
import { canSend, canShare, sendLink } from '../src/client/sendLink';

const hand = vi.hoisted(() => ({ touch: true }));
vi.mock('../src/client/touchWords', () => ({ touchScreen: () => hand.touch }));
const phone = (touch: boolean) => void (hand.touch = touch);
const browser = (o: object) => vi.stubGlobal('navigator', o);
afterEach(() => vi.unstubAllGlobals());

describe('a link sent by the phone’s own sheet', () => {
  it('is offered by touch, where the browser has one', () => {
    browser({ share: () => Promise.resolve() });
    phone(true);
    expect([canShare(), canSend()]).toEqual([true, true]);
    // (A computer copies it.)
    phone(false);
    expect([canShare(), canSend()]).toEqual([true, false]);
    phone(true);
    browser({});
    expect([canShare(), canSend()]).toEqual([false, false]);
  });

  it('goes with its words; closing the sheet is no fault, and a browser that won’t has it copied', async () => {
    const gone: unknown[] = [];
    const copied: string[] = [];
    const clipboard = { writeText: (t: string) => Promise.resolve(void copied.push(t)) };
    browser({ clipboard, share: (d: unknown) => Promise.resolve(void gone.push(d)) });
    expect(await sendLink('Come and build', 'https://x/?join=A')).toBe('sent');
    expect(gone).toEqual([{ text: 'Come and build', url: 'https://x/?join=A' }]);
    const refusing = (name: string) => () => Promise.reject(new DOMException('', name));
    browser({ clipboard, share: refusing('AbortError') });
    expect(await sendLink('Come', 'https://x/')).toBe('closed');
    expect(copied).toEqual([]);
    browser({ clipboard, share: refusing('NotAllowedError') });
    expect(await sendLink('Come', 'https://x/')).toBe('copied');
    expect(copied).toEqual(['https://x/']);
    browser({ share: refusing('NotAllowedError') });
    expect(await sendLink('Come', 'https://x/')).toBe('refused');
  });
});
