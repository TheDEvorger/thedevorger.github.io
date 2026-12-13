/** Clipboard writes happen only after the visible user action. A denied or
 * unavailable clipboard leaves a selected, readable URL for manual copying. */
export function copyLinkAction({button, input, status, url, translate:t}) {
  let ticket = 0;
  button.addEventListener('click', async () => {
    const request = ++ticket;
    const value = url();
    if (!value) return;
    input.value = value;
    try {
      if (!navigator.clipboard?.writeText) throw Error('Clipboard unavailable');
      await navigator.clipboard.writeText(value);
      if (request !== ticket) return;
      input.hidden = true;
      status.textContent = t('linkCopied');
    } catch {
      if (request !== ticket) return;
      input.hidden = false;
      status.textContent = t('linkCopyManual');
      input.focus(); input.select();
    }
  });
  return {
    clear() { ticket++; input.hidden = true; input.value = ''; status.textContent = ''; }
  };
}
