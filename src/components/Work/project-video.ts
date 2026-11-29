export function initProjectVideo() {
  const poster = document.querySelector<HTMLButtonElement>('#open-workflow');
  const dialog = document.querySelector<HTMLDialogElement>('.video-dialog');
  const video = dialog?.querySelector('video');

  if (!poster || !dialog || !video || typeof dialog.showModal !== 'function') return;

  poster.addEventListener('click', () => {
    dialog.showModal();
    void video.play().catch(() => {});
  });
  dialog.addEventListener('close', () => {
    video.pause();
    poster.focus({ preventScroll: true });
  });
  poster.disabled = false;
}
