export function initDashboardDialog() {
  const opener = document.querySelector<HTMLButtonElement>(
    '#stock-dashboard .screen'
  );
  const dialog = document.querySelector<HTMLDialogElement>('#dashboard-dialog');
  if (!opener || !dialog || typeof dialog.showModal !== 'function') return;

  opener.addEventListener('click', () => dialog.showModal());
  dialog.addEventListener('close', () => opener.focus({ preventScroll: true }));
  opener.disabled = false;
}
