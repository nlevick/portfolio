const SKIP_EVENTS = ['scroll', 'click'];

const findParts = <Part extends HTMLElement>(selector: string) => [
  ...document.querySelectorAll<Part>(selector),
];

const readAnimations = (parts: HTMLElement[]) =>
  parts
    .flatMap((part) => part.getAnimations())
    .filter((animation) => animation instanceof CSSAnimation);

const waitForEnd = (parts: HTMLElement[]) =>
  Promise.allSettled(readAnimations(parts).map(({ finished }) => finished));

function endDelay(animation: Animation) {
  const { delay = 0 } = animation.effect!.getTiming();
  if (Number(animation.currentTime) < delay) animation.currentTime = delay;
}

async function playStage({
  parts,
  arrival,
}: {
  parts: HTMLElement[];
  arrival: Promise<unknown>;
}) {
  await Promise.race([arrival, waitForEnd(parts)]);
  readAnimations(parts).forEach(endDelay);
  await waitForEnd(parts);
}

export async function playEntrance(heroScript: Promise<void>) {
  const nameFont = document.fonts.load('700 1em "Barlow Condensed"');
  const name = findParts('.hero-name');
  const words = findParts('.tagline, .site-nav, .site-footer, .stars-toggle');
  const waves = findParts<HTMLImageElement>('.hero .layer');
  const sky = findParts<HTMLImageElement>('.sky');
  const stages = [
    { parts: name, files: [nameFont] },
    {
      parts: words,
      files: [heroScript, nameFont, document.fonts.load('1em Inter')],
    },
    { parts: waves, files: waves.map((image) => image.decode()) },
    { parts: sky, files: sky.map((image) => image.decode()) },
  ].map(({ parts, files }) => ({ parts, arrival: Promise.allSettled(files) }));

  const skipEntrance = () => {
    for (const animation of stages.flatMap(({ parts }) =>
      readAnimations(parts)
    ))
      animation.finish();
  };

  if (window.location.hash || window.scrollY) skipEntrance();
  for (const type of SKIP_EVENTS)
    window.addEventListener(type, skipEntrance, { passive: true });

  const [nameStage, ...laterStages] = stages;
  playStage(nameStage);
  for (const stage of laterStages) await playStage(stage);
  for (const type of SKIP_EVENTS)
    window.removeEventListener(type, skipEntrance);
  document.documentElement.setAttribute('data-entered', '');
}
