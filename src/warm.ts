// LibreWolf loads a lazy picture only once it is on screen, so a quick scroll shows bare background.
function loadDrawnWaves(parent: ParentNode) {
  const waves = Array.from(
    parent.querySelectorAll<HTMLImageElement>('.waves img')
  ).filter((wave) => wave.getClientRects().length);
  for (const wave of waves) wave.loading = 'eager';
  return waves;
}

export function initWarm() {
  window.addEventListener('load', () => loadDrawnWaves(document));

  for (const link of document.querySelectorAll<HTMLAnchorElement>(
    '.site-nav a'
  )) {
    const firstWaves = document.querySelector(`${link.hash} .waves`);
    if (!firstWaves) continue;

    const warmWaves = () => {
      for (const wave of loadDrawnWaves(firstWaves))
        wave.decode().catch(() => {});
    };
    for (const type of ['pointerenter', 'pointerdown', 'focus'])
      link.addEventListener(type, warmWaves);
  }
}
