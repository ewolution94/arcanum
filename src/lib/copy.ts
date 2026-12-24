/** Copies the text, or marks it where a browser refuses, so it can be copied by hand. False when refused. */
export async function copyOr(text: string, shown: HTMLElement | undefined): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    if (shown) getSelection()?.selectAllChildren(shown);
    return false;
  }
}
