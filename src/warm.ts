function warmWaves(section: HTMLElement) {
  const waves = section.querySelector('.waves')?.querySelectorAll('img') ?? [];

  for (const wave of waves) {
    if (!wave.getClientRects().length) continue;
    wave.loading = 'eager';
    wave.decode().catch(() => {});
  }
}

// LibreWolf loads a lazy picture only once it is on screen, so a quick scroll shows bare background.
function loadDrawnWaves() {
  for (const wave of document.querySelectorAll<HTMLImageElement>(
    '.waves img'
  )) {
    if (wave.getClientRects().length) wave.loading = 'eager';
  }
}

export function initWarm() {
  window.addEventListener('load', loadDrawnWaves);

  for (const link of document.querySelectorAll<HTMLAnchorElement>(
    '.site-nav a'
  )) {
    const section = document.querySelector<HTMLElement>(link.hash);
    if (!section) continue;

    for (const type of ['pointerenter', 'pointerdown', 'focus']) {
      link.addEventListener(type, () => warmWaves(section));
    }
  }
}
