function warmWaves(section: HTMLElement) {
  const waves = section.querySelector('.waves')?.querySelectorAll('img') ?? [];

  for (const wave of waves) {
    if (!wave.getClientRects().length) continue;
    wave.loading = 'eager';
    wave.decode().catch(() => {});
  }
}

export function initWarm() {
  for (const link of document.querySelectorAll<HTMLAnchorElement>('.site-nav a')) {
    const section = document.querySelector<HTMLElement>(link.hash);
    if (!section) continue;

    for (const type of ['pointerenter', 'pointerdown', 'focus']) {
      link.addEventListener(type, () => warmWaves(section));
    }
  }
}
