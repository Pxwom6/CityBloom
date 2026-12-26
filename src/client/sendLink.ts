import { copyText } from './copyText';
import { touchScreen } from './touchWords';

/** Has this browser a share sheet of its own? */
export const canShare = (): boolean =>
  typeof navigator !== 'undefined' && typeof navigator.share === 'function';

/**
 * On a phone or a tablet, where a link goes to a friend by its share sheet: a message, a group chat, the phone beside
 * it. (On a computer a link copied and pasted is the shorter way.)
 */
export const canSend = (): boolean => canShare() && touchScreen();

/**
 * Hands a link to the share sheet, inside the tap that asked for it. 'copied' where the browser wouldn't and the link
 * is on the clipboard instead; closing the sheet is no fault.
 */
export async function sendLink(text: string, url: string): Promise<'sent' | 'closed' | 'copied' | 'refused'> {
  try {
    await navigator.share({ text, url });
    return 'sent';
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return 'closed';
    return (await copyText(url)) ? 'copied' : 'refused';
  }
}
