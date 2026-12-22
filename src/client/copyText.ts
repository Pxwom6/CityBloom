/**
 * Copy a line of text. Says whether it's on the clipboard, so a button never claims "Copied" when the
 * browser refused (the page isn't in front, or isn't served over https).
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (!navigator.clipboard) return false;
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
