// Puts a text on the clipboard. Phones allow that only right after a tap, but the message is checked first.
// So the clipboard gets a promise: the tap counts now, the text comes a moment later, or never.

/**
 * @param {Promise<string>} text  rejects if nothing may be copied
 * @returns {Promise<boolean>}  true if the text is on the clipboard
 */
export async function copy(text) {
  try {
    const later = text.then((words) => new Blob([words], { type: "text/plain" }));
    later.catch(() => {});
    await navigator.clipboard.write([new ClipboardItem({ "text/plain": later })]);
    return true;
  } catch { /* an older browser, or it doesn't take promises */ }
  const words = await text;
  try {
    await navigator.clipboard.writeText(words);
    return true;
  } catch {
    return copyTheOldWay(words);
  }
}

function copyTheOldWay(words) {
  const box = Object.assign(document.createElement("textarea"), { value: words, readOnly: true, className: "for-ears" });
  document.body.append(box);
  box.select();
  try { return document.execCommand("copy"); } catch { return false; } finally { box.remove(); }
}
